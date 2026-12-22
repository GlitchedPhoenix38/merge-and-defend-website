import * as THREE from 'three';
import { buildTower, type TowerModel } from '../models/tower';
import { TOWERS, MAX_LEVEL, BRANCH_LEVEL, type TowerDef, type PathId } from '../data/towers';
import { miniature } from '../models/miniature';
import type { SoundBed } from '../core/audio';

/**
 * Chapter 2, the arsenal.
 *
 * One tower from the game's tower art on a rotating stone pedestal. The visitor
 * picks a class, a level (1 to 5) and, from level 3 up, a specialization path.
 * Drag on the canvas to turn the 3D pedestal; the painted tower sprite follows.
 */
export class Arsenal {
  readonly group = new THREE.Group();
  readonly pedestal = new THREE.Group();
  private current: TowerModel | null = null;
  private outgoing: TowerModel | null = null;
  private swap = 1;
  private spin = .6;
  private studies = new Map<string, THREE.Group>();
  private study?: THREE.Group;
  showModel = true;
  turn(amount: number) { this.spin += amount; }
  private dragging = false;
  private lastX = 0;
  def: TowerDef = TOWERS[0];
  level = 1;
  path: PathId = 'base';
  private onSelect: (def: TowerDef, level: number, path: PathId) => void;

  constructor(
    private sound: SoundBed,
    onSelect: (def: TowerDef, level: number, path: PathId) => void,
  ) {
    this.onSelect = onSelect;
    // Ornate stone-and-gold pedestal
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 0.24, 12), new THREE.MeshStandardMaterial({ color: 0x566a62, roughness: 0.8, flatShading: true }));
    plinth.position.y = 0.12;
    plinth.receiveShadow = true;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.16, 0.2, 12), new THREE.MeshStandardMaterial({ color: 0x8fd0a4, roughness: 0.7, flatShading: true }));
    disc.position.y = 0.34;
    disc.castShadow = disc.receiveShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.045, 6, 40), new THREE.MeshStandardMaterial({ color: 0xd9a83a, metalness: 0.75, roughness: 0.3 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.26;
    this.pedestal.add(plinth, disc, ring);
    this.group.add(this.pedestal);

    this.mount(TOWERS[0], 1, 'base');
  }

  private release(model: TowerModel) {
    model.group.removeFromParent();
    model.sprite.mesh.geometry.dispose();
    (model.sprite.mesh.material as THREE.Material).dispose();
  }

  private mount(def: TowerDef, level: number, path: PathId) {
    if (this.outgoing) {
      this.release(this.outgoing);
      this.outgoing = null;
    }
    if (this.current) {
      this.outgoing = this.current;
      this.swap = 0;
    }
    const m = buildTower(def, level, path, 2.0);
    m.group.scale.setScalar(this.outgoing ? 0.001 : 1);
    this.group.add(m.group);
    this.current = m;
    if (this.study) this.study.visible = false;
    if (!this.studies.has(def.id)) {
      const study = miniature(def.id);
      this.pedestal.add(study);
      this.studies.set(def.id, study);
    }
    this.study = this.studies.get(def.id);
    this.def = def;
    this.level = level;
    this.path = path;
  }

  select(def: TowerDef, level = this.level, path: PathId = this.path) {
    if (this.current && def.id === this.def.id && level === this.level && path === this.path) return;
    this.mount(def, level, path);
    this.onSelect(def, level, path);
    this.sound.play('select');
  }

  setLevel(level: number, path: PathId = this.path) {
    const effPath: PathId = level < BRANCH_LEVEL ? 'base' : path;
    if (level === this.level && effPath === this.path) return;
    this.mount(this.def, level, effPath);
    this.onSelect(this.def, level, effPath);
    this.sound.play('ui');
  }

  setPath(path: PathId) {
    const effPath: PathId = this.level < BRANCH_LEVEL ? 'base' : path;
    if (effPath === this.path) return;
    this.mount(this.def, this.level, effPath);
    this.onSelect(this.def, this.level, effPath);
    this.sound.play('ui');
  }

  beginDrag(x: number) {
    this.dragging = true;
    this.lastX = x;

  }

  drag(x: number) {
    if (!this.dragging) return;
    const dx = x - this.lastX;
    this.lastX = x;
    this.turn(dx * 0.018);
  }

  endDrag() {
    this.dragging = false;
  }

  update(t: number, dt: number, camera: THREE.Camera) {
    this.swap = dt === 0 ? 1 : Math.min(1, this.swap + dt * 2.6);
    const s = this.swap;
    if (this.current) {
      const sc = this.outgoing ? THREE.MathUtils.smoothstep(s, 0.25, 1) : 1;
      this.current.group.scale.setScalar(Math.max(0.001, sc));
      this.current.sprite.mesh.quaternion.copy(camera.quaternion);
    }
    if (this.outgoing) {
      const out = 1 - s;
      this.outgoing.group.scale.setScalar(Math.max(0.001, out));
      this.outgoing.group.position.y = (1 - out) * 0.6;
      if (s >= 1) {
        this.release(this.outgoing);
        this.outgoing = null;
      }
    }

    const showingStudy = this.level === 1 && this.showModel;
    if (this.study) this.study.visible = showingStudy;
    if (this.current) this.current.group.visible = !showingStudy;
    if (this.outgoing && showingStudy) this.outgoing.group.visible = false;
    if (!this.dragging) this.spin += .16 * dt;
    this.pedestal.rotation.y = this.spin;
    this.pedestal.position.y = Math.sin(t * 0.9) * 0.03;
  }

  dispose() {
    this.current?.group.removeFromParent();
    this.outgoing?.group.removeFromParent();
  }

  get maxLevel() {
    return MAX_LEVEL;
  }
}
