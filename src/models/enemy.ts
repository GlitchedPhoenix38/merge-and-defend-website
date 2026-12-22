import * as THREE from 'three';
import { makeSprite, type Sprite } from './sprite';
import type { CreatureDef } from '../data/creatures';

/**
 * A creature: the game's painted sprite bobbing above a small soft shadow
 * disc on the ground, so it reads as a figure standing in the scene.
 */

let shadowTex: THREE.Texture | null = null;
function shadowTexture() {
  if (shadowTex) return shadowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(20,14,8,0.5)');
  g.addColorStop(0.6, 'rgba(20,14,8,0.18)');
  g.addColorStop(1, 'rgba(20,14,8,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  shadowTex = new THREE.CanvasTexture(c);
  return shadowTex;
}

export interface EnemyModel {
  group: THREE.Group;
  sprite: Sprite;
  def: CreatureDef;
  /** Current world position of the creature's feet. */
  baseY: number;
  animate(t: number, speed: number): void;
}

export function buildEnemy(def: CreatureDef, height = 1.25): EnemyModel {
  const group = new THREE.Group();

  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9 * def.scale, 0.9 * def.scale),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.02;
  group.add(sh);

  const sprite = makeSprite(def.src, height * def.scale, 0.85);
  const baseY = def.flying ? 1.0 : 0.05;
  sprite.mesh.position.y = baseY + (height * def.scale) / 2;
  group.add(sprite.mesh);

  const animate = (t: number, speed: number) => {
    const bob = Math.sin(t * 5 * speed) * 0.06;
    sprite.mesh.position.y = baseY + (height * def.scale) / 2 + bob;
    sprite.mesh.rotation.z = Math.sin(t * 5 * speed) * 0.05;
  };

  return { group, sprite, def, baseY, animate };
}
