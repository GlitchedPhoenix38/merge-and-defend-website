import * as THREE from 'three';
import { mat } from '../core/lighting';
import { COLORS } from '../core/palette';
import { makeSprite, type Sprite } from './sprite';
import { towerSprite, type PathId, type TowerDef } from '../data/towers';

/**
 * A tower is a painted sprite from the game standing on a real 3D stone
 * pedestal: a dark slate octagonal plinth with a gold rim and a mint-green
 * top, echoing the base every tower sprite stands on.
 */

const plinthGeo = new THREE.CylinderGeometry(0.62, 0.72, 0.16, 8);
const rimGeo = new THREE.TorusGeometry(0.6, 0.028, 6, 24);
const topGeo = new THREE.CylinderGeometry(0.55, 0.58, 0.06, 8);

let plinthMat: THREE.MeshStandardMaterial | null = null;
let rimMat: THREE.MeshStandardMaterial | null = null;
let topMat: THREE.MeshStandardMaterial | null = null;

function sharedMats() {
  if (!plinthMat) plinthMat = mat(COLORS.plinthSlate, { roughness: 0.8 });
  if (!rimMat) rimMat = mat(COLORS.gold, { metalness: 0.75, roughness: 0.3 });
  if (!topMat) topMat = mat(COLORS.discMint, { roughness: 0.75 });
  return { plinthMat, rimMat, topMat };
}

export interface TowerModel {
  group: THREE.Group;
  sprite: Sprite;
  def: TowerDef;
  level: number;
  set(level: number, path?: PathId): void;
  setEmphasis(v: number): void;
}

export function buildTower(def: TowerDef, level = 1, path: PathId = 'base', spriteHeight = 1.7): TowerModel {
  const group = new THREE.Group();
  const { plinthMat: pm, rimMat: rm, topMat: tm } = sharedMats();

  const plinth = new THREE.Mesh(plinthGeo, pm);
  plinth.position.y = 0.08;
  plinth.castShadow = plinth.receiveShadow = true;
  const rim = new THREE.Mesh(rimGeo, rm);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.165;
  const top = new THREE.Mesh(topGeo, tm);
  top.position.y = 0.19;
  top.receiveShadow = true;
  group.add(plinth, rim, top);

  const sprite = makeSprite(towerSprite(def, level, path), spriteHeight, 0.8);
  // The sprite sits with its bottom at the top of the pedestal.
  sprite.mesh.position.y = 0.2 + spriteHeight / 2;
  sprite.mesh.name = 'sprite';
  group.add(sprite.mesh);

  const model: TowerModel = {
    group,
    sprite,
    def,
    level,
    set(level: number, path: PathId = 'base') {
      model.level = level;
      sprite.setImage(towerSprite(def, level, path));
    },
    setEmphasis(v: number) {
      sprite.setEmphasis(v);
    },
  };
  return model;
}
