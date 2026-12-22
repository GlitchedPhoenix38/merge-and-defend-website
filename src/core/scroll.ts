/** Scroll position, mapped to 0..1 across the whole journey. */

export class ScrollDriver {
  private listeners: ((u: number, y: number) => void)[] = [];
  private raf = 0;
  private last = -1;

  constructor() {
    window.addEventListener('scroll', this.schedule, { passive: true });
    window.addEventListener('resize', this.schedule);
    this.schedule();
  }

  private schedule = () => {
    if (this.raf) return;
    this.raf = requestAnimationFrame(this.measure);
  };

  private measure = () => {
    this.raf = 0;
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    const y = window.scrollY || doc.scrollTop;
    const u = Math.min(1, Math.max(0, y / max));
    if (Math.abs(u - this.last) < 0.0001) return;
    this.last = u;
    for (const l of this.listeners) l(u, y);
  };

  on(fn: (u: number, y: number) => void) {
    this.listeners.push(fn);
    fn(Math.max(0, this.last), window.scrollY);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  /** Pixel offset of an element from the top of the page. */
  static offsetOf(el: HTMLElement) {
    return el.getBoundingClientRect().top + window.scrollY;
  }

  /** Scrolls smoothly to an element, respecting reduced motion. */
  static to(el: HTMLElement, smooth = true) {
    const y = ScrollDriver.offsetOf(el);
    window.scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' });
  }

  dispose() {
    window.removeEventListener('scroll', this.schedule);
    window.removeEventListener('resize', this.schedule);
  }
}
