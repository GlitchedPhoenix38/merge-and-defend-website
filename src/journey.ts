// Scroll is the timeline. Never queue a backlog of seeks on slower decoders.
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const source = (n: number) => './film/' + n + '.mp4';

function prepare(video: HTMLVideoElement) {
  const n = Number(video.dataset.shot);
  let target = 0;
  function seek() {
    if (!Number.isFinite(video.duration) || video.seeking || video.error) return;
    const next = target * Math.max(0, video.duration - 1 / 15);
    if (Math.abs(video.currentTime - next) >= 0.033) video.currentTime = next;
    else if (video.readyState >= 2) video.classList.add('decoded');
  }
  video.onloadedmetadata = video.onloadeddata = video.onseeked = seek;
  video.onerror = () => video.classList.remove('decoded');
  return (progress: number) => {
    target = clamp(progress);
    if (!video.hasAttribute('src')) {
      video.preload = 'auto';
      video.src = source(n);
    }
    seek();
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
  const data = (navigator as Navigator & { connection?: { saveData: boolean } }).connection;
  const [approach, gate, ...chapters] = Array.from(document.querySelectorAll<HTMLVideoElement>('[data-shot]'), prepare);
  const scenes = Array.from(document.querySelectorAll<HTMLElement>('.reveal, .finale'));
  const links = Array.from(header.querySelectorAll('nav a'), a => ({
    link: a, chapter: document.querySelector(a.getAttribute('href')!)!,
  }));
  let frame = 0;
  function paint() {
    frame = 0;
    const still = unsupported || motion.matches || !!data?.saveData;
    document.body.classList.toggle('stills', still);
    const rect = hero.getBoundingClientRect();
    const progress = still ? 0 : clamp(-rect.top / Math.max(1, rect.height - vista.clientHeight));
    header.classList.toggle('solid', scrollY > 35);
    for (const {link, chapter} of links) {
      const box = chapter.getBoundingClientRect();
      if (box.top <= innerHeight * .4 && box.bottom > innerHeight * .4) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    if (rect.bottom > 0 && !still) {
      if (progress > 0) approach(progress * 2);
      if (progress > .3) gate(progress * 2 - 1);
    }
    title.inert = explore.inert = progress >= .2;
    vista.style.setProperty('--title', String(clamp(1 - progress * 5)));
    vista.style.setProperty('--approach', String(clamp(progress * 18)));
    vista.style.setProperty('--gate', String(clamp((progress - .49) * 50)));
    vista.style.setProperty('--focus', (75 - 25 * clamp(progress * 2)) + '%');
    if (still) return;
    scenes.forEach((scene, i) => {
      const box = scene.getBoundingClientRect();
      if (box.top > innerHeight || box.bottom < 0) return;
      const p = (innerHeight - box.top) / innerHeight;
      chapters[i](i === 1 ? p * 1.45 : p);
    });
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  motion.addEventListener('change', schedule);
  paint();

  const dialog = document.querySelector<HTMLDialogElement>('#trailer')!;
  const movie = dialog.querySelector('video')!;
  const watch = document.querySelector<HTMLButtonElement>('#watch')!;
  watch.hidden = unsupported;
  const message = dialog.querySelector('p')!;
  movie.onerror = () => { if (dialog.open) message.hidden = false; };
  let shot = 1;
  function play() {
    movie.src = source(shot);
    movie.play().catch(() => { /* Native controls remain available. */ });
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
