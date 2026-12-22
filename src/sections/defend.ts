import * as THREE from 'three';
import { buildEnemy, type EnemyModel } from '../models/enemy';
import { buildTower, type TowerModel } from '../models/tower';
import { DEMO_ENEMIES, type CreatureDef } from '../data/creatures';
import { TOWER_BY_ID, type TowerId, type PathId } from '../data/towers';
import { clamp } from '../core/math';
import type { SoundBed } from '../core/audio';

/**
 * Chapter 4, a small defence demo.
 *
 * This is NOT the game. Enemies walk a short path toward the gate, the
 * visitor picks a tower and taps a pad to place it, and towers shoot the
 * enemy furthest along the path that is in range. Kingdom HP drains when an
 * enemy reaches the gate. Rules are deliberately simplified and the page says so.
 *
 * Tower stats and wave rules here are demo-only numbers, not the game's balance.
 */

interface DemoEnemy {
  model: EnemyModel;
  def: CreatureDef;
  hp: number;
  maxHp: number;
  u: number;
  dead: boolean;
}

interface DemoTower {
  model: TowerModel;
  id: TowerId;
  pos: THREE.Vector3;
  cooldown: number;
  range: number;
  rate: number;
}

interface Shot {
  mesh: THREE.Mesh;
  from: THREE.Vector3;
  to: THREE.Vector3;
  life: number;
}

const PATH: [number, number][] = [
  [-10, -3], [-6.5, -2], [-3.5, -3], [-1, -1.2], [1.5, 0.6], [4, -0.4], [6.2, 1.6], [9, 1.0], [10.6, 2.6],
];
const PAD_POSITIONS = [new THREE.Vector3(-4.8, 0, 1.4), new THREE.Vector3(0, 0, 3.4), new THREE.Vector3(4.8, 0, 3.2)];
const DEMO_STATS: Record<TowerId, { range: number; rate: number; dmg: number; color: number }> = {
  archer: { range: 4.8, rate: 0.9, dmg: 1, color: 0xd8c48a },
  cannon: { range: 4.0, rate: 1.7, dmg: 2.6, color: 0xf0903a },
  'ice-mage': { range: 4.4, rate: 1.3, dmg: 1.2, color: 0x9ff2f6 },
  'fire-mage': { range: 4.2, rate: 1.1, dmg: 1.6, color: 0xffb44a },
  lightning: { range: 4.8, rate: 1.4, dmg: 1.8, color: 0xd0b0ff },
  sniper: { range: 7.2, rate: 2.2, dmg: 3.2, color: 0xfff0c0 },
  poison: { range: 4.2, rate: 1.5, dmg: 1.1, color: 0xb6f08a },
  laser: { range: 4.6, rate: 0.7, dmg: 1.4, color: 0x66f2f4 },
};

export class DefenceDemo {
  readonly group = new THREE.Group();
  private pathCurve: THREE.CatmullRomCurve3;
  private enemies: DemoEnemy[] = [];
  private towers: DemoTower[] = [];
  private shots: Shot[] = [];
  private pads: THREE.Mesh[] = [];
  private gate: THREE.Group;
  private hp = 100;
  private wave = 1;
  private spawnClock = 0;
  private spawned = 0;
  private toSpawn = 6;
  private elapsed = 0;
  private nextId = 0;
  selected: TowerId = 'archer';
  onDefeat?: () => void;
  private active = false;
  private onStats: (s: { wave: number; enemies: number; hp: number }) => void;

  constructor(
    private sound: SoundBed,
    onStats: (s: { wave: number; enemies: number; hp: number }) => void,
  ) {
    this.onStats = onStats;
    this.pathCurve = new THREE.CatmullRomCurve3(PATH.map(([x, z]) => new THREE.Vector3(x, 0, z)));

    // Path ribbon
    const ribbonGeo = new THREE.TubeGeometry(this.pathCurve, 64, 0.42, 4, false);
    ribbonGeo.scale(1, 0.08, 1);
    const ribbon = new THREE.Mesh(ribbonGeo, new THREE.MeshStandardMaterial({ color: 0xd9b98a, roughness: 0.95, flatShading: true }));
    ribbon.receiveShadow = true;
    this.group.add(ribbon);

    // Turf pads
    PAD_POSITIONS.forEach((p, i) => {
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.7, 0.12, 8),
        new THREE.MeshStandardMaterial({ color: 0x8fd0a4, roughness: 0.7, flatShading: true }),
      );
      pad.position.copy(p);
      pad.position.y = 0.06;
      pad.userData.pad = i;
      pad.receiveShadow = true;
      this.pads.push(pad);
      this.group.add(pad);
    });

    // The gate at the end of the path
    this.gate = new THREE.Group();
    const g1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.6, 0.5), new THREE.MeshStandardMaterial({ color: 0xd8d2c0, flatShading: true }));
    g1.position.set(-0.9, 0.8, 0);
    const g2 = g1.clone();
    g2.position.x = 0.9;
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 0.6), new THREE.MeshStandardMaterial({ color: 0x2f8a7a, flatShading: true }));
    top.position.y = 1.75;
    this.gate.add(g1, g2, top);
    this.gate.position.set(11.2, 0, 2.7);
    this.group.add(this.gate);

    this.emitStats();
  }

  setActive(on: boolean) {
    this.active = on;
    if (on && this.enemies.length === 0 && this.spawned === 0) this.startWave();
  }

  select(id: TowerId) {
    this.selected = id;
  }

  /** Places the selected tower on a pad (index 0..2), replacing whatever is there. */
  place(padIndex: number) {
    const p = PAD_POSITIONS[padIndex];
    const existing = this.towers.findIndex((tw) => tw.pos.distanceTo(p) < 0.01);
    if (existing >= 0) {
      this.releaseTower(this.towers[existing].model);
      this.towers.splice(existing, 1);
    }
    const def = TOWER_BY_ID[this.selected];
    const model = buildTower(def, 1, 'base' as PathId, 2.1);
    model.group.position.copy(p);
    model.group.scale.setScalar(0.001);
    model.group.userData.grow = 0;
    this.group.add(model.group);
    const st = DEMO_STATS[this.selected];
    this.towers.push({ model, id: this.selected, pos: p.clone(), cooldown: 0, range: st.range, rate: st.rate });
    this.sound.play('place');
  }

  private startWave() {
    this.spawned = 0;
    this.toSpawn = 5 + this.wave;
    this.spawnClock = 0;
  }

  private releaseTower(model: TowerModel) {
    model.group.removeFromParent();
    model.sprite.mesh.geometry.dispose();
    (model.sprite.mesh.material as THREE.Material).dispose();
  }

  private release(node: THREE.Object3D) {
    node.removeFromParent();
    node.traverse(child => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        child.material.dispose();
      }
    });
  }

  reset() {
    for (const e of this.enemies) this.release(e.model.group);
    for (const tw of this.towers) this.releaseTower(tw.model);
    for (const s of this.shots) this.release(s.mesh);
    this.enemies = [];
    this.towers = [];
    this.shots = [];
    this.hp = 100;
    this.wave = 1;
    this.spawned = 0;
    this.elapsed = 0;
    this.startWave();
    this.emitStats();
  }

  private emitStats() {
    const alive = this.enemies.filter((e) => !e.dead).length + (this.toSpawn - this.spawned);
    this.onStats({ wave: this.wave, enemies: Math.max(0, alive), hp: Math.max(0, Math.round(this.hp)) });
  }

  update(t: number, dt: number, camera: THREE.Camera) {
    if (!this.active) return;
    this.elapsed += dt;

    // Spawning
    if (this.spawned < this.toSpawn) {
      this.spawnClock -= dt;
      if (this.spawnClock <= 0) {
        this.spawnClock = 1.15;
        const def = DEMO_ENEMIES[(this.nextId + this.wave) % DEMO_ENEMIES.length];
        const e = buildEnemy(def, 1.65);
        e.group.position.copy(this.pathCurve.getPointAt(0));
        this.group.add(e.group);
        const hp = def.hp + this.wave;
        this.enemies.push({ model: e, def, hp, maxHp: hp, u: 0, dead: false });
        this.nextId++;
        this.spawned++;
      }
    }

    // Walk
    for (const e of this.enemies) {
      if (e.dead) continue;
      const speed = 0.032 * e.def.speed * (1 + this.wave * 0.04);
      e.u += speed * dt;
      const pt = this.pathCurve.getPointAt(clamp(e.u));
      e.model.group.position.set(pt.x, 0, pt.z);
      e.model.animate(t, e.def.speed);
      e.model.sprite.mesh.quaternion.copy(camera.quaternion);
      if (e.u >= 1) {
        e.dead = true;
        this.hp -= 8;
        this.sound.play('hit', 1.4);
        this.release(e.model.group);
      }
    }
    const before = this.enemies.length;
    this.enemies = this.enemies.filter((e) => !e.dead);
    if (this.enemies.length !== before) this.emitStats();

    // Towers
    for (const tw of this.towers) {
      tw.cooldown -= dt;
      const m = tw.model;
      const grow = (m.group.userData.grow as number) ?? 0;
      if (grow < 1) {
        const g = Math.min(1, grow + dt * 3);
        m.group.userData.grow = g;
        m.group.scale.setScalar(0.001 + g * 0.999);
      }
      m.sprite.mesh.quaternion.copy(camera.quaternion);

      // Target the enemy furthest along the path that is in range
      let target: DemoEnemy | null = null;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const d = e.model.group.position.distanceTo(tw.pos);
        if (d < tw.range && (!target || e.u > target.u)) target = e;
      }
      if (target) {

        if (tw.cooldown <= 0) {
          tw.cooldown = tw.rate;
          const st = DEMO_STATS[tw.id];
          const from = tw.pos.clone().add(new THREE.Vector3(0, 1.3, 0));
          const to = target.model.group.position.clone().add(new THREE.Vector3(0, 0.8, 0));
          const mesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.19, 6, 5),
            new THREE.MeshBasicMaterial({ color: st.color, toneMapped: false }),
          );
          mesh.position.copy(from);
          this.group.add(mesh);
          this.shots.push({ mesh, from, to, life: 1 });
          target.hp -= st.dmg;
          this.sound.play(tw.id === 'archer' ? 'arrow' : 'shot', 1);
          if (target.hp <= 0) {
            target.dead = true;
            this.release(target.model.group);
            this.sound.play('hit');
          }
        }
      }
    }

    // Shots travel from tower to target
    for (const s of this.shots) {
      s.life = Math.max(0, s.life - dt * 3.2);
      const k = 1 - s.life;
      s.mesh.position.lerpVectors(s.from, s.to, Math.min(1, k));
      s.mesh.scale.setScalar(0.6 + s.life * 0.8);
      if (s.life <= 0) this.release(s.mesh);
    }
    this.shots = this.shots.filter((s) => s.life > 0);

    // Wave end
    if (this.spawned >= this.toSpawn && this.enemies.length === 0) {
      if (this.elapsed > 3) {
        this.wave += 1;
        this.elapsed = 0;
        this.spawned = 0;
        this.startWave();
        this.emitStats();
      }
    }
    if (this.hp <= 0) {
      this.reset();
      this.onDefeat?.();
    }
  }
}
