import * as THREE from 'three';
import { mat } from '../core/lighting';
import { COLORS } from '../core/palette';
import { rng } from '../core/math';

/**
 * The opening shot's centrepiece: a keep on a green hill with curtain walls,
 * round towers with teal cone roofs, golden finials and green pennants (the
 * colours of the game's castle art), surrounded by pines, boulders and a
 * winding cobbled path to the gate. Built entirely from primitives.
 */

export interface Kingdom {
  group: THREE.Group;
  pennants: THREE.Group[];
  update(t: number): void;
}

const WALL = 0xd8d2c0;
const WALL_DARK = 0xbfb8a4;
const ROOF = 0x2f8a7a;
const FLAG_GREEN = 0x2f9a4f;

function block(w: number, h: number, d: number, color: number, x: number, y: number, z: number, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, { roughness: 0.82 }));
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

function roundTower(r: number, h: number, x: number, y: number, z: number, roofH = 1.5) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, h, 10), mat(WALL, { roughness: 0.85 }));
  body.position.y = h / 2;
  body.castShadow = body.receiveShadow = true;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.16, r * 1.16, 0.22, 10), mat(WALL_DARK, { roughness: 0.85 }));
  collar.position.y = h - 0.1;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.3, roofH, 10), mat(ROOF, { roughness: 0.55 }));
  roof.position.y = h + roofH / 2;
  roof.castShadow = true;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 8, 6), mat(COLORS.gold, { metalness: 0.8, roughness: 0.25 }));
  finial.position.y = h + roofH + r * 0.12;
  g.add(body, collar, roof, finial);
  g.position.set(x, y, z);
  return g;
}

/** A waving pennant on a pole. */
function pennant(color = FLAG_GREEN, h = 1.3, w = 0.7) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, h, 5), mat(0x8a6a2a, { metalness: 0.5, roughness: 0.4 }));
  pole.position.y = h / 2;
  const flagGeo = new THREE.PlaneGeometry(w, h * 0.42, 8, 1);
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.7 }));
  flag.position.set(w / 2 + 0.02, h - h * 0.22, 0);
  g.add(pole, flag);
  g.userData.flag = flag;
  g.userData.w = w;
  return g;
}

export function buildKingdom(shadows: boolean): Kingdom {
  const group = new THREE.Group();
  const r = rng('kingdom');

  // Layered hill: grassy mound with soft terraces.
  const hillCols = [0x6aa650, 0x74b058, 0x7fb860, 0x8ac068];
  for (let i = 0; i < 5; i++) {
    const rad = 12 - i * 1.7;
    const hill = new THREE.Mesh(
      new THREE.CylinderGeometry(rad, rad + 1.0, 0.75, 14),
      mat(hillCols[i % hillCols.length], { roughness: 0.95 }),
    );
    hill.position.y = i * 0.5 - 0.35;
    hill.receiveShadow = true;
    group.add(hill);
  }

  const baseY = 2.05;

  // Curtain wall with crenellations
  group.add(block(9.4, 1.25, 0.65, WALL, 0, baseY + 0.62, 3.6));
  for (let x = -4.6; x <= 4.6; x += 0.84) {
    group.add(block(0.52, 0.38, 0.7, WALL, x, baseY + 1.42, 3.6));
  }
  group.add(block(0.65, 1.25, 7.2, WALL, -4.7, baseY + 0.62, 0));
  group.add(block(0.65, 1.25, 7.2, WALL, 4.7, baseY + 0.62, 0));

  // Gatehouse, arched oak door, banners
  group.add(block(2.5, 2.1, 1.1, WALL_DARK, 0, baseY + 1.05, 3.6));
  const doorFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.2, 12, 1, false, 0, Math.PI), mat(0xe6dfc8));
  doorFrame.rotation.x = Math.PI / 2;
  doorFrame.position.set(0, baseY + 1.15, 4.16);
  group.add(doorFrame);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.18), mat(0x7a4a24));
  door.position.set(0, baseY + 0.6, 4.1);
  group.add(door);
  for (const sx of [-0.85, 0.85]) {
    const banner = block(0.28, 0.9, 0.05, 0x2f8a4f, sx, baseY + 1.2, 4.23, false);
    group.add(banner);
  }

  // Round towers
  group.add(roundTower(0.95, 2.9, -4.7, baseY, 3.6, 1.7));
  group.add(roundTower(0.95, 2.9, 4.7, baseY, 3.6, 1.7));
  group.add(roundTower(0.85, 2.4, -4.7, baseY, -3.4, 1.5));
  group.add(roundTower(0.85, 2.4, 4.7, baseY, -3.4, 1.5));

  // Central keep with teal roof and taller flanking turrets
  group.add(block(5.0, 4.0, 4.4, WALL, 0, baseY + 2.0, -0.4));
  for (let x = -2.2; x <= 2.2; x += 0.88) {
    group.add(block(0.52, 0.42, 0.52, WALL, x, baseY + 4.2, 1.8));
  }
  const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(3.7, 2.8, 4), mat(ROOF, { roughness: 0.55 }));
  keepRoof.position.set(0, baseY + 6.2, -0.4);
  keepRoof.rotation.y = Math.PI / 4;
  keepRoof.castShadow = true;
  group.add(keepRoof);
  group.add(roundTower(0.78, 4.9, -2.1, baseY, 1.5, 1.5));
  group.add(roundTower(0.78, 4.9, 2.1, baseY, 1.5, 1.5));

  // Warm glowing windows
  const winMat = new THREE.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xffb048, emissiveIntensity: 0.9, roughness: 0.4 });
  for (const [x, y] of [[-1.3, baseY + 2.4], [1.3, baseY + 2.4], [0, baseY + 3.3], [-0.9, baseY + 1.2], [0.9, baseY + 1.2]]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.55, 0.1), winMat);
    w.position.set(x, y, 1.82);
    group.add(w);
  }

  // Waving pennants
  const pennants: THREE.Group[] = [];
  const spots: [number, number, number, number][] = [
    [0, baseY + 7.6, -0.4, 1.5],
    [-4.7, baseY + 4.7, 3.6, 1.1],
    [4.7, baseY + 4.7, 3.6, 1.1],
  ];
  spots.forEach(([x, y, z, h]) => {
    const p = pennant(FLAG_GREEN, h);
    p.position.set(x, y, z);
    group.add(p);
    pennants.push(p);
  });

  // Path from the gate down the hill
  const pathPts = [
    new THREE.Vector3(0, baseY + 0.05, 5.0),
    new THREE.Vector3(0.6, 1.6, 7.6),
    new THREE.Vector3(-0.3, 0.6, 10.5),
    new THREE.Vector3(1.2, 0.1, 14.5),
  ];
  const pathCurve = new THREE.CatmullRomCurve3(pathPts);
  const pathGeo = new THREE.TubeGeometry(pathCurve, 32, 0.55, 4, false);
  pathGeo.scale(1, 0.08, 1);
  const pathMesh = new THREE.Mesh(pathGeo, mat(0xd2b88a, { roughness: 1 }));
  pathMesh.receiveShadow = true;
  group.add(pathMesh);

  // Pine forest and round trees, kept clear of the path and front.
  for (let i = 0; i < 46; i++) {
    const a = r.in(-Math.PI, Math.PI);
    const rad = r.in(8.2, 17);
    const x = Math.cos(a) * rad;
    const z = Math.sin(a) * rad - 2.5;
    if (z > 6 && Math.abs(x) < 3.5) continue;
    const kind = r();
    const y = Math.max(0, 1.4 - rad * 0.13);
    if (kind > 0.45) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.7, 5), mat(0x5c3a24));
      trunk.position.set(x, y + 0.3, z);
      const h = r.in(1.5, 2.6);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r.in(0.55, 0.85), h, 6), mat(kind > 0.75 ? 0x2f6e3a : 0x3f8a48, { roughness: 0.9 }));
      cone.position.set(x, y + 0.6 + h / 2 - 0.2, z);
      cone.castShadow = true;
      group.add(trunk, cone);
    } else {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.6, 5), mat(0x6a4a2a));
      trunk.position.set(x, y + 0.3, z);
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r.in(0.55, 0.9), 0), mat(kind > 0.2 ? 0x8fbe4a : 0xd8a03a, { roughness: 0.9 }));
      crown.position.set(x, y + 1.1, z);
      crown.castShadow = true;
      group.add(trunk, crown);
    }
  }

  // Boulders and flower dots
  for (let i = 0; i < 14; i++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r.in(0.18, 0.42), 0), mat(0x9aa39a, { roughness: 0.95 }));
    rock.position.set(r.in(-9, 9), 0.25, r.in(-1, 9));
    rock.castShadow = true;
    group.add(rock);
  }
  for (let i = 0; i < 30; i++) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 5, 4), mat(r() > 0.5 ? 0xf5e98a : 0xf0a8c0, { roughness: 0.8 }));
    fl.position.set(r.in(-8, 8), 0.12, r.in(2, 10));
    group.add(fl);
  }

  if (!shadows) group.traverse((o: THREE.Object3D) => ((o as THREE.Mesh).castShadow = false));

  const update = (t: number) => {
    pennants.forEach((p, i) => {
      const f = p.userData.flag as THREE.Mesh;
      const pos = f.geometry.attributes.position as THREE.BufferAttribute;
      for (let v = 0; v < pos.count; v++) {
        const x = pos.getX(v);
        pos.setZ(v, Math.cos(x * 5 - t * (3.2 + i * 0.4)) * 0.1 * (x + (p.userData.w as number) * 0.5));
      }
      pos.needsUpdate = true;
    });
  };

  return { group, pennants, update };
}
