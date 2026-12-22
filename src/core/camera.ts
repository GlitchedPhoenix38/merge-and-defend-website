import * as THREE from 'three';
import { clamp, damp, lerp } from './math';

export interface CamKey {
  /** Scroll position (0..1 over the whole page) of this key. */
  at: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov?: number;
}

/**
 * A scroll-driven camera that travels along keyframes.
 * The pointer adds a small parallax offset, which is the "mouse-responsive
 * perspective" of the opening shot. With reduced motion the parallax is off
 * and the camera snaps rather than eases.
 */
export class CameraRig {
  private keys: CamKey[] = [];
  private look = new THREE.Vector3();
  private targetPos = new THREE.Vector3();
  private targetLook = new THREE.Vector3();
  private curPos = new THREE.Vector3();
  private curLook = new THREE.Vector3();
  private pointer = new THREE.Vector2();
  private scroll = 0;
  private fov = 42;
  private baseFov = 42;
  /** Extra FOV for narrow portrait screens, set by the stage on resize. */
  fovBoost = 1;
  /** Pulls the camera back on narrow screens so wide compositions still fit. */
  distanceScale = 1;
  private initialized = false;

  constructor(
    private camera: THREE.PerspectiveCamera,
    private reducedMotion: boolean,
  ) {}

  setKeys(keys: CamKey[]) {
    this.keys = [...keys].sort((a, b) => a.at - b.at);
  }

  setPointer(x: number, y: number) {
    this.pointer.set(clamp(x, -1, 1), clamp(y, -1, 1));
  }

  setScroll(u: number) {
    this.scroll = clamp(u);
  }

  /** Called each frame; returns nothing, mutates the camera. */
  update(dt: number) {
    if (!this.keys.length) return;
    const u = this.scroll;
    let i = 0;
    while (i < this.keys.length - 1 && u > this.keys[i + 1].at) i++;
    const a = this.keys[i];
    const b = this.keys[Math.min(i + 1, this.keys.length - 1)];
    const span = Math.max(1e-6, b.at - a.at);
    const raw = clamp((u - a.at) / span);
    // Ease within each leg so the camera settles at each chapter.
    const k = raw * raw * (3 - 2 * raw);

    this.targetPos.set(
      lerp(a.pos[0], b.pos[0], k),
      lerp(a.pos[1], b.pos[1], k),
      lerp(a.pos[2], b.pos[2], k),
    );
    this.targetLook.set(
      lerp(a.look[0], b.look[0], k),
      lerp(a.look[1], b.look[1], k),
      lerp(a.look[2], b.look[2], k),
    );
    // Pull back along the view direction on narrow screens.
    if (this.distanceScale !== 1) {
      this.targetPos.sub(this.targetLook).multiplyScalar(this.distanceScale).add(this.targetLook);
    }
    this.fov = lerp(a.fov ?? this.baseFov, b.fov ?? this.baseFov, k);

    if (!this.initialized) {
      this.curPos.copy(this.targetPos);
      this.curLook.copy(this.targetLook);
      this.initialized = true;
    }

    const lambda = this.reducedMotion ? 1000 : 3.2;
    this.curPos.x = damp(this.curPos.x, this.targetPos.x, lambda, dt);
    this.curPos.y = damp(this.curPos.y, this.targetPos.y, lambda, dt);
    this.curPos.z = damp(this.curPos.z, this.targetPos.z, lambda, dt);
    this.curLook.x = damp(this.curLook.x, this.targetLook.x, lambda, dt);
    this.curLook.y = damp(this.curLook.y, this.targetLook.y, lambda, dt);
    this.curLook.z = damp(this.curLook.z, this.targetLook.z, lambda, dt);

    const par = this.reducedMotion ? 0 : 1;
    this.camera.position.set(
      this.curPos.x + this.pointer.x * 1.6 * par,
      this.curPos.y + this.pointer.y * 0.9 * par,
      this.curPos.z,
    );
    this.look.copy(this.curLook);
    this.camera.lookAt(this.look);
    const wantFov = this.fov * this.fovBoost;
    if (Math.abs(this.camera.fov - wantFov) > 0.01) {
      this.camera.fov = damp(this.camera.fov, wantFov, 4, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  /** Where the camera currently looks, useful for the world groups. */
  get focus() {
    return this.curLook;
  }
}
