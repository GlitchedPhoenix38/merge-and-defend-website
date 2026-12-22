/**
 * Optional, non-musical sound: wind, fire, stone, mechanical tower movement.
 * The halal constraint for this project forbids music and instruments, so this
 * module only ever produces environmental and interaction noise, and the
 * context is not created until the visitor turns sound on.
 */

import { rng } from './math';

type Kind =
  | 'wind'
  | 'fire'
  | 'stone'
  | 'place'
  | 'merge'
  | 'shot'
  | 'hit'
  | 'arrow'
  | 'ui'
  | 'select';

export class SoundBed {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private wind: { src: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode } | null = null;
  enabled = false;

  /** Called from the mute button only. */
  async toggle(): Promise<boolean> {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(this.ctx.destination);
      this.noise = this.makeNoise();
    }
    await this.ctx.resume();
    this.enabled = !this.enabled;
    const now = this.ctx.currentTime;
    this.master!.gain.cancelScheduledValues(now);
    this.master!.gain.linearRampToValueAtTime(this.enabled ? 0.5 : 0, now + 0.4);
    if (this.enabled) this.startWind();
    return this.enabled;
  }

  private makeNoise() {
    const ctx = this.ctx!;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    const r = rng('wind');
    let last = 0;
    for (let i = 0; i < len; i++) {
      // Brownish noise reads as wind rather than hiss.
      const white = r() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      d[i] = last * 3.2;
    }
    return buf;
  }

  private startWind() {
    if (!this.ctx || !this.master || !this.noise || this.wind) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.4;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    gain.gain.linearRampToValueAtTime(0.16, this.ctx.currentTime + 2);
    this.wind = { src, gain, filter };
  }

  /** Adjusts the wind with the scroll position so later regions sound different. */
  setDepth(u: number) {
    if (!this.wind || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.wind.filter.frequency.setTargetAtTime(340 + u * 520, now, 0.6);
    this.wind.gain.gain.setTargetAtTime(0.1 + u * 0.1, now, 0.8);
  }

  play(kind: Kind, intensity = 1) {
    if (!this.enabled || !this.ctx || !this.master || !this.noise) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    switch (kind) {
      case 'wind':
        this.burst(t, 1.2, 320, 900, 0.09 * intensity, 'lowpass');
        break;
      case 'fire':
        this.burst(t, 0.5, 900, 2600, 0.08 * intensity, 'bandpass');
        break;
      case 'stone':
        this.thump(t, 96, 0.22, 0.22 * intensity);
        this.burst(t, 0.16, 1400, 600, 0.1 * intensity, 'lowpass');
        break;
      case 'place':
        this.thump(t, 140, 0.18, 0.26 * intensity);
        this.burst(t + 0.02, 0.12, 2200, 1200, 0.06 * intensity, 'bandpass');
        break;
      case 'merge':
        this.thump(t, 180, 0.3, 0.2);
        this.chime(t + 0.06, 660);
        this.chime(t + 0.16, 990);
        break;
      case 'shot':
        this.burst(t, 0.12, 1800, 700, 0.08 * intensity, 'bandpass');
        break;
      case 'arrow':
        this.burst(t, 0.09, 3200, 1600, 0.05 * intensity, 'highpass');
        break;
      case 'hit':
        this.thump(t, 120, 0.1, 0.1 * intensity);
        break;
      case 'ui':
        this.click(t);
        break;
      case 'select':
        this.chime(t, 520);
        break;
    }
  }

  private burst(t: number, dur: number, f0: number, f1: number, level: number, type: BiquadFilterType) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master!);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  private thump(t: number, hz: number, dur: number, level: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(hz * 0.5, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  /** A soft stone-on-stone chime, not a musical note. */
  private chime(t: number, hz: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(hz, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.07, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + 0.55);
  }

  private click(t: number) {
    this.burst(t, 0.05, 2600, 1200, 0.05, 'bandpass');
  }
}
