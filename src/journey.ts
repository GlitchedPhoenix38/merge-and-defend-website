import { film } from './frames';
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const device = navigator as Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
};
const light =
  matchMedia('(max-width: 960px)').matches ||
  (device.deviceMemory ?? 8) <= 4 ||
  /2g|3g/.test(device.connection?.effectiveType ?? '');
const source = (n: number) => './film/' + (light ? 'mobile/' : '') + n + '.mp4';

function prepare(video: HTMLVideoElement) {
  const url = source(Number(video.dataset.shot));
  let active: AbortController | undefined, show: ((p: number) => void) | undefined;
  let target = 0,
    native = false,
    last = -1;
  function seek() {
    if (!native || video.seeking || !Number.isFinite(video.duration) || video.error) return;
    const i = Math.round(target * (video.duration * 24 - 1));
    if (i !== last) {
      last = i;
      video.currentTime = (i + 0.1) / 24;
    } else if (video.readyState >= 2) video.classList.add('decoded');
  }
  video.onloadeddata = video.onseeked = seek;
  video.onerror = () => video.classList.remove('decoded');
  function release() {
    active?.abort();
    active = undefined;
    show = undefined;
    if (native) {
      native = false;
      last = -1;
      video.classList.remove('decoded');
      video.removeAttribute('src');
      video.load();
    }
  }
  return (p: number | null) => {
    if (p === null) {
      release();
      return;
    }
    target = clamp(p);
    if (show) {
      show(target);
      return;
    }
    if (native) {
      seek();
      return;
    }
    if (active) return;
    const controller = (active = new AbortController());
    const fallback = () => {
      if (controller.signal.aborted) return;
      controller.abort();
      show = undefined;
      native = true;
      video.preload = 'auto';
      video.src = url;
    };
    if (!('VideoDecoder' in window)) {
      fallback();
      return;
    }
    film(video, url, controller.signal, fallback)
      .then((draw) => {
        if (!controller.signal.aborted) {
          show = draw;
          draw(target);
        }
      })
      .catch(fallback);
  };
}

export function journey() {
  const hero = document.querySelector<HTMLElement>('.hero')!;
  const explore = hero.querySelector<HTMLElement>('.explore')!;
  const title = hero.querySelector<HTMLElement>('.hero-actions')!;
  const vista = hero.querySelector<HTMLElement>('.vista')!;
  const header = document.querySelector('header')!;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const unsupported = !hero.querySelector('video')!.canPlayType('video/mp4; codecs="avc1.42E01E"');
  const [approach, gate, ...chapters] = Array.from(
    document.querySelectorAll<HTMLVideoElement>('[data-shot]'),
    prepare,
  );
  const scenery = new IntersectionObserver(
    (entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.removeAttribute('data-deferred');
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: '850px 0px' },
  );
  document.querySelectorAll('[data-deferred]').forEach((node) => scenery.observe(node));
  const scenes = Array.from(document.querySelectorAll<HTMLElement>('.reveal,.finale'));
  const links = Array.from(header.querySelectorAll<HTMLAnchorElement>('nav a'), (link) => ({
    link,
    chapter: document.querySelector(link.hash)!,
  }));
  let frame = 0,
    previous = 0,
    position = scrollY;
  let entered = false;
  window.addEventListener(
    'wheel',
    () => {
      entered = true;
      schedule();
    },
    { once: true, passive: true },
  );
  window.addEventListener(
    'touchstart',
    () => {
      entered = true;
      schedule();
    },
    { once: true, passive: true },
  );
  function paint(now: number) {
    frame = 0;
    if (document.hidden) return;
    const still = unsupported || motion.matches || !!device.connection?.saveData;
    document.body.classList.toggle('stills', still);
    const dt = Math.min(80, Math.max(1, now - previous));
    previous = now;
    const gap = scrollY - position;
    if (still || Math.abs(gap) < 0.8 || Math.abs(gap) > innerHeight * 0.55) position = scrollY;
    else {
      position += gap * (1 - Math.exp(-dt / 56));
      schedule();
    }
    const rect = hero.getBoundingClientRect();
    const progress = still ? 0 : clamp(position / Math.max(1, rect.height - vista.clientHeight));
    const boxes = scenes.map((s) => s.getBoundingClientRect());
    const current = links.find(({ chapter }) => {
      const r = chapter.getBoundingClientRect();
      return r.top <= innerHeight * 0.4 && r.bottom > innerHeight * 0.4;
    });
    header.classList.toggle('solid', scrollY > 35);
    for (const l of links) {
      if (l === current) l.link.setAttribute('aria-current', 'location');
      else l.link.removeAttribute('aria-current');
    }
    const inside = rect.bottom > 0 && !still;
    // Warm only the opening shot. Distant films are acquired on approach.
    approach(inside && (progress > 0 || entered) ? progress * 2 : null);
    gate(inside && progress > 0.29 ? progress * 2 - 1 : null);
    title.inert = explore.inert = progress >= 0.17;
    vista.style.setProperty('--title', String(clamp(1 - progress * 6)));
    vista.style.setProperty('--approach', String(clamp(progress * 22)));
    vista.style.setProperty('--gate', String(clamp((progress - 0.485) * 33)));
    vista.style.setProperty('--focus', 75 - 25 * clamp(progress * 2) + '%');
    boxes.forEach((box, i) => {
      const distance = innerHeight - box.top + position - scrollY;
      const span = i === 3 ? box.height : innerHeight + box.height;
      chapters[i](
        !still && box.top < innerHeight * 1.28 && box.bottom > 0 ? distance / span : null,
      );
    });
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', schedule);
  schedule();
  const dialog = document.querySelector<HTMLDialogElement>('#trailer')!;
  const movie = dialog.querySelector('video')!;
  const watch = document.querySelector<HTMLButtonElement>('#watch')!;
  watch.hidden = unsupported;
  const message = dialog.querySelector('p')!;
  movie.onerror = () => {
    if (dialog.open) message.hidden = false;
  };
  let shot = 1;
  function play() {
    movie.poster = './film/' + shot + '.webp';
    movie.src = source(shot);
    movie.play().catch(() => {
      /* Native controls remain available. */
    });
  }
  watch.onclick = () => {
    message.hidden = true;
    shot = 1;
    dialog.showModal();
    play();
  };
  movie.onended = () => {
    if (shot < 6) {
      shot++;
      play();
    } else dialog.close();
  };
  dialog.onclose = () => {
    movie.pause();
    movie.removeAttribute('src');
    movie.load();
  };
}
