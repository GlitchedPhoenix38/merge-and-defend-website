import * as THREE from 'three';
import { buildTower, type TowerModel } from '../models/tower';
import { TOWERS, MAX_LEVEL, type TowerDef } from '../data/towers';
import { lerp } from '../core/math';
import type { SoundBed } from '../core/audio';

/**
 * Chapter 1, the merge board.
 *
 * Five slots in 3D, each holding a tower of the game's painted art on a stone
 * pedestal. Drag one tower onto a slot holding the same class and level and
 * the pair merges into one tower of the next level: both sprites flash, a ring
 * of sparks kicks out, and the surviving tower swaps to its higher-level art.
 *
 * The DOM slot list mirrors this state, so the board also works by keyboard.
 */

export interface MergeSlot {
  id: number;
  def: TowerDef;
  level: number;
  tower: TowerModel;
  home: THREE.Vector3;
  /** 0..1 merge flash, animated down. */
  flash: number;
}

const SLOT_POS = [-3.2, -1.6, 0, 1.6, 3.2];

export class MergeBoard {
  readonly group = new THREE.Group();
  readonly slots: MergeSlot[] = [];
  private particles: THREE.Points;
  private pUniforms: { uTime: { value: number } };
  private flash = 0;
  private highlighted: number | null = null;

  constructor(
    private sound: SoundBed,
    particleScale: number,
    private onChange: (state: { level: number; hint: string }) => void,
  ) {
    const lineup: TowerDef[] = [TOWERS[0], TOWERS[0], TOWERS[2], TOWERS[2], TOWERS[0]];
    lineup.forEach((def, i) => {
      const tower = buildTower(def, 1);
      const home = new THREE.Vector3(SLOT_POS[i], 0, 0);
      tower.group.position.copy(home);
      this.group.add(tower.group);
      this.slots.push({ id: i, def, level: 1, tower, home, flash: 0 });
    });

    // Spark particle ring, deterministic and cheap.
    const n = Math.max(24, Math.floor(110 * particleScale));
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * 0.3;
      pos[i * 3 + 1] = 0.6;
      pos[i * 3 + 2] = Math.sin(a) * 0.3;
      seed[i] = i / n;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    this.pUniforms = { uTime: { value: 0 } };
    this.particles = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        uniforms: { ...this.pUniforms, uColor: { value: new THREE.Color(0xffe8a8) } },
        vertexShader: /* glsl */ `
          uniform float uTime;
          attribute float aSeed;
          varying float vLife;
          void main() {
            float life = uTime;
            vLife = life;
            vec3 p = position;
            float a = aSeed * 6.28318;
            p += vec3(cos(a), 0.0, sin(a)) * life * 1.8;
            p.y += life * 1.6 - life * life * 2.4;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = (1.0 - life) * 12.0 * (10.0 / -mv.z);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          varying float vLife;
          void main() {
            vec2 c = gl_PointCoord - 0.5;
            if (length(c) > 0.5) discard;
            gl_FragColor = vec4(uColor, (1.0 - vLife) * smoothstep(0.5, 0.0, length(c)));
          }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.particles.position.y = 0.6;
    this.group.add(this.particles);
    this.particles.visible = false;
  }

  get maxLevel() {
    return this.slots.reduce((m, s) => Math.max(m, s.level), 1);
  }

  /** Slots as serialisable state for the DOM board. */
  state() {
    return this.slots.map((s) => ({ id: s.id, name: s.def.name, level: s.level, color: s.def.color }));
  }

  /** Called by the DOM board when the visitor drops slot a onto slot b. */
  tryMerge(a: number, b: number): boolean {
    if (a === b) return false;
    const A = this.slots[a];
    const B = this.slots[b];
    if (!A || !B || A.def.id !== B.def.id || A.level !== B.level || A.level >= MAX_LEVEL) {
      this.hint('Those do not match. Try two of the same class and level.');
      return false;
    }
    // B survives and levels up; A becomes a fresh tower of another class.
    B.level += 1;
    B.flash = 1;
    B.tower.set(B.level);

    A.flash = 1;
    const next = TOWERS[(A.id * 3 + B.level) % TOWERS.length];
    A.def = next;
    A.level = 1;
    A.tower.set(1);

    this.flash = 1;
    this.particles.position.set(B.home.x, 0.6, 0);
    this.particles.visible = true;
    this.pUniforms.uTime.value = 0;
    this.sound.play('merge');

    this.hint(B.level >= MAX_LEVEL ? `${B.def.name} reached the highest level.` : `${B.def.name} merged into level ${B.level}.`);
    return true;
  }

  private hint(text: string) {
    this.onChange({ level: this.maxLevel, hint: text });
  }

  update(t: number, dt: number, camera: THREE.Camera) {
    for (const s of this.slots) {
      s.flash = Math.max(0, s.flash - dt * 2.2);
      const bob = Math.sin(t * 1.6 + s.id * 1.1) * 0.05;
      const focus = this.highlighted === s.id ? 1 : 0;
      const pop = s.flash > 0 ? s.flash * 0.2 : 0;
      const targetScale = 1 + pop + focus * 0.06;
      s.tower.group.position.y = bob + (s.flash > 0 ? Math.sin((1 - s.flash) * Math.PI) * 0.3 : 0);
      const k = 1 - Math.exp(-12 * dt);
      s.tower.group.scale.setScalar(lerp(s.tower.group.scale.x, targetScale, k));
      s.tower.setEmphasis(Math.max(focus, s.flash));
      // Billboard the painted sprite.
      s.tower.sprite.mesh.quaternion.copy(camera.quaternion);
    }
    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt * 1.4);
      this.pUniforms.uTime.value = 1 - this.flash;
      if (this.flash <= 0) this.particles.visible = false;
    }
  }

  /** Board reset, used by the Reset button. */
  reset() {
    const lineup: TowerDef[] = [TOWERS[0], TOWERS[0], TOWERS[2], TOWERS[2], TOWERS[0]];
    this.slots.forEach((s, i) => {
      s.def = lineup[i];
      s.level = 1;
      s.flash = 0;
      s.tower.set(1);
    });
    this.onChange({ level: 1, hint: 'Board reset. Drag one tower onto another of the same class.' });
  }

  /** Highlights one slot, used while dragging or selecting from the keyboard. */
  setDragging(index: number | null) {
    this.highlighted = index;
  }
}
