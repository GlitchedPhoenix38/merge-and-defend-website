// Only for our single-track, contiguous, constant-rate AVC encodes (tools/restore.py).
// The sample-size table lets the decoder jump to an eight-frame group without a seek.
function samples(buffer: ArrayBuffer) {
  const data = new Uint8Array(buffer),
    view = new DataView(buffer);
  const header = new TextDecoder('latin1').decode(data.subarray(0, 4096));
  function box(name: string) {
    const offset = header.indexOf(name);
    if (offset < 4) throw Error('Unexpected film header');
    return offset;
  }
  const avc = box('avcC'),
    sizes = box('stsz'),
    sync = box('stss');
  const description = data.slice(avc + 4, avc + view.getUint32(avc - 4) - 4);
  const codec =
    'avc1.' + Array.from(description.slice(1, 4), (v) => v.toString(16).padStart(2, '0')).join('');
  const count = view.getUint32(sizes + 12);
  if (![192, 240].includes(count) || view.getUint32(sync + 8) !== count / 8)
    throw Error('Unexpected timing');
  let offset = box('mdat') + 4;
  const packets = Array.from({ length: count }, (_, i) => {
    if (i % 8 === 0 && view.getUint32(sync + 12 + i / 2) !== i + 1)
      throw Error('Unexpected keyframe');
    const start = offset;
    offset += view.getUint32(sizes + 16 + 4 * i);
    return data.subarray(start, offset);
  });
  if (offset !== data.length) throw Error('Incomplete film');
  return { packets, description, codec };
}

export async function film(
  video: HTMLVideoElement,
  src: string,
  signal: AbortSignal,
  fail: () => void,
) {
  const response = await fetch(src, { signal });
  if (!response.ok) throw Error('Unavailable');
  const { packets, description, codec } = samples(await response.arrayBuffer());
  const config = { codec, description, optimizeForLatency: true };
  if (!(await VideoDecoder.isConfigSupported(config)).supported) throw Error('Codec');
  signal.throwIfAborted();
  const canvas = document.createElement('canvas');
  canvas.className = 'frames' + (video.dataset.shot === '2' ? ' gate' : '');
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw Error('Canvas');
  video.after(canvas);
  const cache = new Map<number, VideoFrame>();
  let target = 0,
    last = -1,
    direction = 1,
    busy = false,
    raf = 0;
  const decoder = new VideoDecoder({
    output(frame) {
      const index = Math.round((frame.timestamp * 24) / 1e6);
      cache.get(index)?.close();
      cache.set(index, frame);
      if (!raf) raf = requestAnimationFrame(paint);
    },
    error: fail,
  });
  function paint() {
    raf = 0;
    if (last === target || signal.aborted) return;
    let nearest = last;
    for (const i of cache.keys()) {
      if (nearest < 0 || Math.abs(target - i) < Math.abs(target - nearest)) nearest = i;
    }
    const frame = cache.get(nearest);
    if (!frame || nearest === last) return;
    if (!canvas.classList.contains('decoded')) {
      canvas.width = frame.displayWidth;
      canvas.height = frame.displayHeight;
      canvas.classList.add('decoded');
    }
    ctx!.drawImage(frame, 0, 0);
    last = nearest;
  }
  // Bound both decoded surfaces and queued work. A direction change supersedes
  // pending requests. Keep only the current group and one neighbor.
  async function fill() {
    if (busy || signal.aborted) return;
    const group = target - (target % 8);
    const next = group + direction * 8;
    const start = cache.has(target) ? next : group;
    if (start < 0 || start >= packets.length || cache.has(start)) return;
    busy = true;
    for (const [i, frame] of cache) {
      if (i < group || i >= group + 8) {
        frame.close();
        cache.delete(i);
      }
    }
    try {
      for (let i = start; i < start + 8; i++) {
        decoder.decode(
          new EncodedVideoChunk({
            type: i === start ? 'key' : 'delta',
            timestamp: Math.round((i * 1e6) / 24),
            data: packets[i],
          }),
        );
      }
      await decoder.flush();
      busy = false;
      if (!signal.aborted) void fill();
    } catch {
      if (!signal.aborted) fail();
    }
  }
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(raf);
      if (decoder.state !== 'closed') decoder.close();
      cache.forEach((f) => f.close());
      cache.clear();
      canvas.remove();
    },
    { once: true },
  );
  decoder.configure(config);
  return (p: number) => {
    const i = Math.round(p * (packets.length - 1));
    if (target !== i) direction = Math.sign(i - target);
    target = i;
    if (!raf) paint();
    void fill();
  };
}
