# Restoring the six kingdom shots

> **Retired pipeline.** These generated 640×360 sources and their upscaled derivatives are no longer used or shipped by the website. The live journey now uses owned game paintings with browser-rendered motion. This document remains only to preserve provenance for the removed files.

The source is the owner's approved `Merge_and_Defend_Originals.zip`. Each original has H.264 video at 640×360 and 24 fps plus AAC. The six video streams run exactly 50 seconds. All 1,200 frames retain their order and timing. Only video enters the pipeline.

## Decisions

- I compared bicubic, [ESPCN](https://github.com/fannymonori/TF-ESPCN) and [FSRCNN](https://arxiv.org/abs/1608.00367) at 3× on the first castle shot. ESPCN took about 55 ms per frame and FSRCNN 91 ms on this CPU with five OpenCV threads, averaging 20 warmed-up single-image passes each. These are offline processing times. FSRCNN gave the cleaner roof and wall edges in that comparison.
- The runner had no GPU device. I reviewed [Video2X](https://github.com/k4yt3x/video2x), [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN) and [RealBasicVSR](https://github.com/ckkelvinchan/RealBasicVSR). I chose a compact 3× CPU model and conservative motion compensation to keep the architecture and palette close to the originals. Only FSRCNN and ESPCN were benchmarked.
- A short test of 48 fps motion interpolation on the opening gate softened the moving door edges. Keeping 24 fps also halves the frame count compared with the interpolation trial.

## Processing

1. FFmpeg decodes the originals with light HQDN3D noise reduction. OpenCV DIS optical flow aligns the preceding source luma plane with each new frame. A confidence weight limits its contribution to 26% and falls rapidly when the samples disagree, which protects occlusions and moving edges.
2. [OpenCV DNN Super Resolution](https://docs.opencv.org/4.10.0/d9/de0/group__dnn__superres.html) runs the pretrained [Saafke FSRCNN 3× graph](https://github.com/Saafke/FSRCNN_Tensorflow) on reflected, padded luminance. A local intensity envelope reduces ringing. Chroma uses bicubic enlargement. The neural network operates on individual frames, with motion alignment applied before inference. No invented intermediate frames or colour grade.
3. Silent 1920×1080 H.264 masters use CRF 12. Both web variants use two-pass H.264, 4:2:0, fast-start, no B frames and a keyframe every eight frames (333 ms). A seek therefore needs at most seven predictive frames after the preceding keyframe. The 640×360 variant is downsampled from the restored master. Both preserve the original colour tags.
4. Only the delivery clips and posters belong in `public/film/`. Keep masters, input videos, dependencies and model weights outside the repository.

## Verification

| Scene | Frames | Source | Previous 15 fps | Master | Desktop | Mobile | Desktop SSIM |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 192 | 3,953,590 | 1,447,380 | 27,751,187 | 3,914,392 | 997,580 | 0.976063 |
| 2 | 192 | 3,129,152 | 1,094,602 | 22,546,263 | 3,523,304 | 885,522 | 0.981265 |
| 3 | 240 | 5,338,649 | 2,073,416 | 40,226,366 | 4,708,885 | 1,251,579 | 0.968720 |
| 4 | 192 | 4,535,425 | 1,606,047 | 31,949,610 | 3,939,361 | 976,457 | 0.971268 |
| 5 | 192 | 4,410,190 | 1,655,768 | 33,452,450 | 3,972,775 | 1,029,266 | 0.969771 |
| 6 | 192 | 3,090,220 | 1,186,641 | 20,311,597 | 3,141,861 | 746,680 | 0.976587 |
| **Total** | **1,200** | 24,457,226 | 9,063,854 | 176,237,473 | 23,200,578 | 5,887,084 | — |

Values are bytes. SSIM compares encoded 1080p delivery with its corresponding restored master. It measures encoding loss only. The underlying scene detail is limited by the 360p capture. Distant flags and textures remain soft, especially during movement.

FFprobe checks covered frame counts and rates, stream types and dimensions. All 12 delivery files have regularly spaced timestamps, a keyframe every eight frames and no B frames. All 18 derivatives have one video stream and no audio. Full decodes with FFmpeg found no black intervals at the 40 ms threshold. Freeze detection at −50 dB flagged three 125 ms low-motion intervals in the final second of the mobile closing shot. All 192 decoded frames of that clip had distinct checksums. Those automated checks cannot detect every visual defect. I examined matching detail crops and the opening, midpoint and closing frames of each desktop shot. The roofline, arch joints and cannon rim looked cleaner. No individual frames were regenerated.

## Reproduce

Run from the website root with Python 3.12 and FFmpeg 7.1 with libx264 and libwebp. Place the extracted `Scene 1.mp4` through `Scene 6.mp4` in `../originals`. The program checks the model SHA-256 before inference. The commands below overwrite derivatives. Use a different final directory for a test.

```sh
python3 -m venv ../film-env
. ../film-env/bin/activate
python -m pip install opencv-contrib-python-headless==4.12.0.88 numpy==2.2.6
curl -fL https://raw.githubusercontent.com/Saafke/FSRCNN_Tensorflow/master/models/FSRCNN_x3.pb -o ../FSRCNN_x3.pb
python tools/restore.py ../originals ../FSRCNN_x3.pb ../masters public/film
python tools/restore.py ../originals ../FSRCNN_x3.pb ../masters public/film --mode verify
```

Use `--shots 2` for a single shot, `--mode masters` for the first stage, or `--mode delivery` to encode from existing masters. The script also exports the gate's opening frame to `2.webp`. Exact bytes may vary by CPU, library version and encoder build.
