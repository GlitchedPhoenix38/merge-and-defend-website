/** Detects what this device can do, so the site can pick a quality tier or fall back gracefully. */

export type QualityTier = 'high' | 'medium' | 'low' | 'none';

export interface Capabilities {
  webgl: boolean;
  tier: QualityTier;
  pixelRatio: number;
  reducedMotion: boolean;
  touch: boolean;
  saveData: boolean;
  smallScreen: boolean;
}

export function detectCapabilities(): Capabilities {
  const canvas = document.createElement('canvas');
  let webgl = false;
  try {
    webgl = !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    webgl = false;
  }

  const nav = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };
  const saveData = !!nav.connection?.saveData || nav.connection?.effectiveType === 'slow-2g';
  const touch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const smallScreen = Math.min(window.innerWidth, window.innerHeight) < 700;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = window.devicePixelRatio || 1;

  let tier: QualityTier = 'none';
  if (webgl && !saveData) {
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    const cores = navigator.hardwareConcurrency || 4;
    if (smallScreen || touch || cores <= 4 || memory <= 4) tier = 'medium';
    else tier = 'high';
    if (cores <= 2 || memory <= 2) tier = 'low';
  }

  return {
    webgl,
    tier,
    pixelRatio: Math.min(dpr, tier === 'high' ? 2 : 1.5),
    reducedMotion,
    touch,
    saveData,
    smallScreen,
  };
}

/** Quality presets: shadows, post effects and particle budgets per tier. */
export const QUALITY = {
  high: { shadows: true, shadowSize: 2048, particles: 1, dprCap: 2, antialias: true, detail: 1 },
  medium: { shadows: true, shadowSize: 1024, particles: 0.6, dprCap: 1.5, antialias: true, detail: 0.8 },
  low: { shadows: false, shadowSize: 512, particles: 0.3, dprCap: 1, antialias: false, detail: 0.6 },
  none: { shadows: false, shadowSize: 512, particles: 0, dprCap: 1, antialias: false, detail: 0 },
} as const;

export type QualityPreset = (typeof QUALITY)[QualityTier];
