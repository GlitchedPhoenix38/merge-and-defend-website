/** Seeded randomness and small math helpers. Every random value in the site is deterministic. */

export type Rng = (() => number) & { in: (lo: number, hi: number) => number; pick: <T>(a: T[]) => T };

const rotl = (x: number, k: number) => (x << k) | (x >>> (32 - k));

const hash = (s: string): number => {
  let h = 0x9e3779b1;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 0x85ebca6b);
    h ^= h >>> 13;
  }
  return h >>> 0;
};

/** Deterministic xoshiro-style generator seeded by a number or a string. */
export const rng = (seed: number | string): Rng => {
  const s = typeof seed === 'number' ? seed >>> 0 : hash(seed);
  let a = (s ^ 0xa5a5a5a5) >>> 0;
  let b = Math.imul(s, 0x27d4eb2d) >>> 0 || 1;
  let c = (0x165667b1 ^ s) >>> 0;
  let d = rotl(s, 7) >>> 0 || 7;
  const r = (() => {
    const res = Math.imul(rotl(Math.imul(b, 5), 7), 9) >>> 0;
    const t = b << 9;
    c ^= a;
    d ^= b;
    b ^= c;
    a ^= d;
    c ^= t;
    d = rotl(d, 11);
    return res / 4294967296;
  }) as Rng;
  for (let i = 0; i < 8; i++) r();
  r.in = (lo, hi) => lo + r() * (hi - lo);
  r.pick = <T>(arr: T[]): T => arr[(r() * arr.length) | 0];
  return r;
};

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

/** 0..1 progress of t across [a, b], clamped. */
export const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a || 1e-6));

export const ease = {
  outCubic: (u: number) => 1 - Math.pow(1 - u, 3),
  inOutCubic: (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  outBack: (u: number, s = 1.7) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2)),
  outExpo: (u: number) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u)),
};

/** Frame-rate independent exponential approach. */
export const damp = (cur: number, target: number, lambda: number, dt: number) =>
  lerp(cur, target, 1 - Math.exp(-lambda * dt));

/** Smooth 1D value noise in roughly -1..1, deterministic per seed. */
export const noise1 = (seed: number | string) => {
  const r = rng(seed);
  const v = Float32Array.from({ length: 256 }, () => r() * 2 - 1);
  return (x: number) => {
    const i = Math.floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);
    return lerp(v[i & 255], v[(i + 1) & 255], u);
  };
};
