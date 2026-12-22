import * as THREE from 'three';
import type { Capabilities, QualityPreset } from './capabilities';
import { QUALITY } from './capabilities';

/**
 * Owns the WebGL renderer, the scene, the camera and the render loop.
 * One scene for the whole site: each chapter brings its own group and
 * the camera travels between them, so the scroll feels like one journey.
 */
export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly caps: Capabilities;
  readonly quality: QualityPreset;
  readonly clock = new THREE.Clock();
  /** Groups registered per chapter id. */
  readonly chapters = new Map<string, THREE.Group>();
  private updateFns: ((t: number, dt: number) => void)[] = [];
  private running = false;
  private resizeFns: (() => void)[] = [];

  constructor(canvas: HTMLCanvasElement, caps: Capabilities) {
    this.caps = caps;
    this.quality = QUALITY[caps.tier === 'none' ? 'low' : caps.tier];

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: this.quality.antialias,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(caps.pixelRatio);
    this.renderer.shadowMap.enabled = this.quality.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xdfe9e4);
    // Distance fog keeps only the current chapter crisp; the next one fades in
    // as the camera travels, which gives each chapter a clean backdrop.
    this.scene.fog = new THREE.Fog(0xdfe9e4, 18, 40);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 260);
    this.camera.position.set(0, 6, 16);

    this.resize();
    window.addEventListener('resize', this.resize);
    window.addEventListener('orientationchange', this.resize);
  }

  private resize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Portrait screens need a wider field of view so the composition still fits.
    this.camera.fov = this.camera.aspect < 0.8 ? 54 : 42;
    this.camera.updateProjectionMatrix();
    this.resizeFns.forEach((f) => f());
  };

  onResize(fn: () => void) {
    this.resizeFns.push(fn);
  }

  /** Registers a chapter group under an id. */
  chapter(id: string) {
    let g = this.chapters.get(id);
    if (!g) {
      g = new THREE.Group();
      g.name = id;
      this.scene.add(g);
      this.chapters.set(id, g);
    }
    return g;
  }

  onUpdate(fn: (t: number, dt: number) => void) {
    this.updateFns.push(fn);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.clock.start();
    const loop = () => {
      if (!this.running) return;
      requestAnimationFrame(loop);
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const t = this.clock.elapsedTime;
      for (const f of this.updateFns) f(t, dt);
      this.renderer.render(this.scene, this.camera);
    };
    requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
  }

  dispose() {
    this.stop();
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('orientationchange', this.resize);
    this.renderer.dispose();
  }
}
