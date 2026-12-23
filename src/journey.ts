const clamp = (n: number) => Math.max(0, Math.min(1, n));

/**
 * Drives the cinematic tour with the game's owned paintings. Movement is made
 * from browser transforms rather than decoded AI-video frames, so it remains
 * crisp, continuous and inexpensive on both desktop and mobile.
 */
export function journey() {
  const hero = document.querySelector<HTMLElement>('.hero')!;
  const vista = hero.querySelector<HTMLElement>('.vista')!;
  const explore = hero.querySelector<HTMLElement>('.explore')!;
  const actions = hero.querySelector<HTMLElement>('.hero-actions')!;
  const header = document.querySelector<HTMLElement>('header')!;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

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
    chapter: document.querySelector<HTMLElement>(link.hash)!,
  }));

  let frame = 0;
  let previous = 0;
  let position = scrollY;

  function paint(now: number) {
    frame = 0;
    if (document.hidden) return;

    const reduced = motion.matches;
    document.body.classList.toggle('reduced-journey', reduced);
    const dt = Math.min(80, Math.max(1, now - previous));
    previous = now;
    const gap = scrollY - position;
    if (reduced || Math.abs(gap) < 0.5 || Math.abs(gap) > innerHeight * 0.65) position = scrollY;
    else {
      position += gap * (1 - Math.exp(-dt / 72));
      schedule();
    }

    const travel = Math.max(1, hero.offsetHeight - vista.clientHeight);
    const heroTop = hero.getBoundingClientRect().top + scrollY;
    const progress = reduced ? 0 : clamp((position - heroTop) / travel);
    const detail = clamp((progress - 0.34) / 0.42);
    const title = clamp(1 - progress * 4.5);

    vista.style.setProperty('--journey-progress', progress.toFixed(4));
    vista.style.setProperty('--detail-progress', detail.toFixed(4));
    vista.style.setProperty('--title', title.toFixed(4));
    actions.inert = explore.inert = progress >= 0.22;

    for (const scene of scenes) {
      const sceneTop = scene.getBoundingClientRect().top + scrollY - position;
      const sceneProgress = clamp((innerHeight - sceneTop) / (innerHeight + scene.offsetHeight));
      scene.style.setProperty('--scene-progress', sceneProgress.toFixed(4));
    }

    const current = links.find(({ chapter }) => {
      const box = chapter.getBoundingClientRect();
      return box.top <= innerHeight * 0.4 && box.bottom > innerHeight * 0.4;
    });
    header.classList.toggle('solid', scrollY > 35);
    for (const item of links) {
      if (item === current) item.link.setAttribute('aria-current', 'location');
      else item.link.removeAttribute('aria-current');
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', schedule);
  schedule();
}
