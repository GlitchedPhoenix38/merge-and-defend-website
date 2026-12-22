"""Rebuild silent 24 fps masters and web clips from the six approved originals."""

import json
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from subprocess import PIPE, Popen, check_output, run
from tempfile import TemporaryDirectory
from time import monotonic

import cv2 as cv
import numpy as np

FSRCNN_SHA = "efd38655a815908c6c8954db6052f128e76a735f1de657894c477d0dc0b64481"
FF = ["ffmpeg", "-nostdin", "-loglevel", "error", "-xerror", "-y"]
COLOUR = [
    "-color_range",
    "tv",
    "-colorspace",
    "smpte170m",
    "-color_primaries",
    "bt709",
    "-color_trc",
    "iec61966-2-1",
]
# The originals are limited-range 4:2:0. Convert luma only for inference.
EXPAND = ((np.arange(256) - 16) * (255 / 219)).round().clip(0, 255).astype("uint8")
COMPRESS = (16 + np.arange(256) * (219 / 255)).round().astype("uint8")
X, Y = np.meshgrid(np.arange(640, dtype="float32"), np.arange(360, dtype="float32"))
# Fade previous aligned samples out at motion boundaries and occlusions.
TRUST = (0.26 * np.exp(-((np.arange(256) / 9.0) ** 2))).astype("float32")


def tag(path):
    """Ensure libx264 builds that drop sRGB tags also carry the source VUI."""
    tagged = path.with_suffix(".tagged.mp4")
    run(
        [
            "ffmpeg",
            "-nostdin",
            "-loglevel",
            "error",
            "-xerror",
            "-y",
            "-i",
            path,
            "-map",
            "0:v:0",
            "-an",
            "-c:v",
            "copy",
            "-bsf:v",
            "h264_metadata=colour_primaries=1:transfer_characteristics=13:matrix_coefficients=6",
            "-movflags",
            "+faststart",
            tagged,
        ],
        check=True,
    )
    tagged.replace(path)


def check(path, width, height, count, original=False):
    info = json.loads(check_output(["ffprobe", "-v", "error", "-show_streams", "-of", "json", path]))
    streams = info["streams"]
    v = streams[0]
    if not (
        v["codec_name"] == "h264"
        and v["pix_fmt"] == "yuv420p"
        and (v["width"], v["height"]) == (width, height)
        and v["r_frame_rate"] == v["avg_frame_rate"] == "24/1"
        and int(v["nb_frames"]) == count
        and float(v["duration"]) == count / 24
        and (original or len(streams) == 1)
    ):
        raise ValueError(f"Unexpected stream metadata for {path}")


def restore(source, master, model, count):
    """Estimate luma at 3x, with temporal noise control and a local halo guard."""
    # A new motion estimator per shot prevents temporal history across cuts.
    flow = cv.DISOpticalFlow_create(cv.DISOPTICAL_FLOW_PRESET_FAST)
    previous = None
    start = monotonic()
    decode = FF + [
        "-threads",
        "2",
        "-i",
        source,
        "-map",
        "0:v:0",
        "-an",
        "-vf",
        "hqdn3d=0.6:0.6:0:0",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "yuv420p",
        "-",
    ]
    encode = FF + [
        "-f",
        "rawvideo",
        "-pix_fmt",
        "yuv420p",
        "-s",
        "1920x1080",
        "-r",
        "24",
        "-i",
        "-",
        "-an",
        "-c:v",
        "libx264",
        "-threads",
        "3",
        "-crf",
        "12",
        "-preset",
        "fast",
        "-g",
        "48",
        *COLOUR,
        "-movflags",
        "+faststart",
        master,
    ]
    with Popen(decode, stdout=PIPE) as inp, Popen(encode, stdin=PIPE) as out:
        for i in range(count):
            frame = np.frombuffer(inp.stdout.read(640 * 360 * 3 // 2), np.uint8)
            if frame.size != 640 * 360 * 3 // 2:
                raise RuntimeError(f"Truncated frame {i} in {source}")
            current = cv.LUT(frame[: 640 * 360].reshape(360, 640), EXPAND)
            clean = current
            if previous is not None:
                offsets = flow.calc(current, previous, None)
                aligned = cv.remap(
                    previous,
                    X + offsets[:, :, 0],
                    Y + offsets[:, :, 1],
                    cv.INTER_LINEAR,
                    borderMode=cv.BORDER_REPLICATE,
                )
                delta = cv.subtract(aligned, current, dtype=cv.CV_32F)
                clean = cv.add(
                    current, delta * cv.LUT(cv.absdiff(current, aligned), TRUST), dtype=cv.CV_8U
                )
            previous = current
            # Reflect context to avoid dark model borders. Preserve local contrast,
            # but bound strong overshoot against the source's local 3x3 envelope.
            pad = cv.copyMakeBorder(clean, 8, 8, 8, 8, cv.BORDER_REFLECT101)
            y = model.upsample(pad)[24:-24, 24:-24]
            low = cv.resize(cv.subtract(cv.erode(clean, None), 2), (1920, 1080))
            high = cv.resize(cv.add(cv.dilate(clean, None), 2), (1920, 1080))
            out.stdin.write(cv.LUT(cv.min(high, cv.max(low, y)), COMPRESS).tobytes())
            for plane in frame[640 * 360 :].reshape(2, 180, 320):
                uv = cv.resize(plane, (960, 540), interpolation=cv.INTER_CUBIC)
                out.stdin.write(uv.tobytes())
            if (i + 1) % 48 == 0:
                print(source.name, i + 1, "of", count, round(monotonic() - start, 1), "s", flush=True)
        if inp.stdout.read(1):
            raise ValueError("Unexpected frames after declared end")
    if inp.returncode or out.returncode:
        raise RuntimeError(f"FFmpeg failed for {source}")


def deliver(master, output, n, count, mobile=False):
    # Closed IDR groups every 1/3 second, no reorder delay. Two passes keep
    # footage with complex camera motion inside the delivery budget.
    w, h = (640, 360) if mobile else (1920, 1080)
    kbps = ([1000, 880, 1000, 980, 1030, 740] if mobile else [3890, 3480, 3770, 3950, 3980, 3150])[n - 1]
    with TemporaryDirectory() as tmp:
        opts = FF + ["-threads", "2", "-i", master, "-map", "0:v:0", "-an"]
        if mobile:
            opts += ["-vf", "scale=640:360:flags=lanczos"]
        opts += [
            "-c:v",
            "libx264",
            "-preset",
            "fast",
            "-threads",
            "4",
            "-pix_fmt",
            "yuv420p",
            "-b:v",
            f"{kbps}k",
            "-g",
            "8",
            "-bf",
            "0",
            "-sc_threshold",
            "0",
            *COLOUR,
            "-passlogfile",
            Path(tmp) / "stats",
        ]
        run(opts + ["-pass", "1", "-f", "null", "-"], check=True)
        run(opts + ["-pass", "2", "-movflags", "+faststart", output], check=True)
        tag(output)
        verify_delivery(output, w, h, count)


def verify_delivery(path, width, height, count):
    check(path, width, height, count)
    info = json.loads(
        check_output(["ffprobe", "-v", "error", "-show_packets", "-show_streams", "-of", "json", path])
    )
    packets = info["packets"]
    stream = info["streams"][0]
    keys = [i for i, p in enumerate(packets) if "K" in p["flags"]]
    if (
        len(packets) != count
        or keys != list(range(0, count, 8))
        or stream["has_b_frames"]
        or any(abs(float(p["pts_time"]) - i / 24) > 0.00001 for i, p in enumerate(packets))
        or stream["color_transfer"] != "iec61966-2-1"
        or stream["color_primaries"] != "bt709"
        or stream["color_space"] != "smpte170m"
    ):
        raise ValueError(f"Unexpected timing, keyframes, or colour in {path}")
    print(path, path.stat().st_size, "bytes", flush=True)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("originals", type=Path)
    parser.add_argument("model", type=Path)
    parser.add_argument("masters", type=Path)
    parser.add_argument("film", type=Path)
    parser.add_argument("--shots", nargs="+", type=int, default=range(1, 7), choices=range(1, 7))
    parser.add_argument("--mode", choices=["all", "masters", "delivery", "verify"], default="all")
    args = parser.parse_args()
    if len({p.resolve() for p in (args.originals, args.masters, args.film, args.film / "mobile")}) != 4:
        parser.error("Keep original, master, and delivery folders separate")
    if args.mode == "verify":
        for n in args.shots:
            count = 240 if n == 3 else 192
            check(args.originals / f"Scene {n}.mp4", 640, 360, count, True)
            check(args.masters / f"{n}.mp4", 1920, 1080, count)
            verify_delivery(args.film / f"{n}.mp4", 1920, 1080, count)
            verify_delivery(args.film / "mobile" / f"{n}.mp4", 640, 360, count)
        return
    if sha256(args.model.read_bytes()).hexdigest() != FSRCNN_SHA:
        parser.error("Expected the verified 3x FSRCNN graph")
    cv.setNumThreads(5)
    model = cv.dnn_superres.DnnSuperResImpl_create()
    model.readModel(str(args.model))
    model.setModel("fsrcnn", 3)
    args.masters.mkdir(parents=True, exist_ok=True)
    (args.film / "mobile").mkdir(parents=True, exist_ok=True)
    for n in args.shots:
        count = 240 if n == 3 else 192
        source = args.originals / f"Scene {n}.mp4"
        master = args.masters / f"{n}.mp4"
        check(source, 640, 360, count, True)
        if args.mode != "delivery":
            restore(source, master, model, count)
            tag(master)
        check(master, 1920, 1080, count)
        if args.mode != "masters":
            deliver(master, args.film / master.name, n, count)
            deliver(master, args.film / "mobile" / master.name, n, count, True)
            if n == 2:
                run(
                    FF
                    + [
                        "-i",
                        master,
                        "-frames:v",
                        "1",
                        "-vf",
                        "scale=1280:720:flags=lanczos",
                        "-quality",
                        "85",
                        args.film / "2.webp",
                    ],
                    check=True,
                )


if __name__ == "__main__":
    main()
