import * as THREE from 'three';
import { mat } from '../core/lighting';
import { rng } from '../core/math';
import type { RegionDef } from '../data/regions';
import { loadTexture } from './sprite';
import { emberFrag, emberVert, moteFrag, moteVert, waterFrag, waterVert } from '../shaders';

/**
 * A miniature diorama for each region: a round island of terrain with a
 * winding path, scattered flora built per biome, water, and a landmark.
 * The four islands sit side by side and the camera travels between them.
 */

export interface Biome {
  group: THREE.Group;
  region: RegionDef;
  update(t: number): void;
}

const ISLAND_R = 7;

function terrainIsland(region: RegionDef) {
  const g = new THREE.Group();
  const r = rng(region.id + 'terrain');

  // Layered earth: grass cap, soil, rock underside.
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(ISLAND_R, ISLAND_R * 0.96, 0.9, 14), mat(region.ground, { roughness: 0.95 }));
  cap.position.y = -0.45;
  cap.receiveShadow = true;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(ISLAND_R * 0.96, ISLAND_R * 0.8, 1.1, 14), mat(0x7a5a3c, { roughness: 1 }));
  soil.position.y = -1.4;
  const rock = new THREE.Mesh(new THREE.ConeGeometry(ISLAND_R * 0.8, 2.6, 12), mat(0x6a6560, { roughness: 1 }));
  rock.position.y = -3.2;
  rock.rotation.x = Math.PI;
  g.add(cap, soil, rock);

  // Gentle grassy mounds
  for (let i = 0; i < 10; i++) {
    const a = r.in(0, Math.PI * 2), rad = r.in(1.4, ISLAND_R - 0.8);
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r.in(0.4, 1.0), 0), mat(region.ground, { roughness: 1 }));
    m.position.set(Math.cos(a) * rad, 0.05, Math.sin(a) * rad);
    m.scale.y = r.in(0.25, 0.5);
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

/** A winding path across the island, drawn as a flattened tube following a seeded curve. */
function pathRibbon(region: RegionDef) {
  const r = rng(region.id + 'path');
  const pts: THREE.Vector3[] = [];
  let a = r.in(0, Math.PI * 2);
  for (let i = 0; i < 6; i++) {
    const rad = 1.2 + i * 1.05;
    a += r.in(-0.6, 0.6);
    pts.push(new THREE.Vector3(Math.cos(a) * rad, 0.02, Math.sin(a) * rad));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 48, 0.38, 4, false);
  geo.scale(1, 0.12, 1);
  const mesh = new THREE.Mesh(geo, mat(region.path, { roughness: 1 }));
  mesh.position.y = 0.05;
  mesh.receiveShadow = true;
  return mesh;
}

function water(region: RegionDef, t0: number) {
  const uniforms = {
    uTime: { value: t0 },
    uShallow: { value: new THREE.Color(region.water).offsetHSL(0, 0, 0.08) },
    uDeep: { value: new THREE.Color(region.water) },
    uOpacity: { value: region.id === 'shadow' ? 0.55 : 0.75 },
  };
  const geo = new THREE.PlaneGeometry(5, 2.6, 24, 16);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: waterVert, fragmentShader: waterFrag, uniforms, transparent: true }));
  m.position.set(1.5, 0.12, -2.0);
  return { mesh: m, uniforms };
}

function forestFlora(g: THREE.Group) {
  const r = rng('forest');
  for (let i = 0; i < 26; i++) {
    const a = r.in(0, Math.PI * 2), rad = r.in(1.5, ISLAND_R - 0.6);
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    const kind = r();
    if (kind > 0.55) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.6, 5), mat(0x6a4a2a));
      trunk.position.set(x, 0.3, z);
      const cone1 = new THREE.Mesh(new THREE.ConeGeometry(r.in(0.35, 0.6), r.in(0.8, 1.3), 6), mat(0x4f8a3f, { roughness: 0.9 }));
      cone1.position.set(x, 1.0, z);
      cone1.castShadow = true;
      g.add(trunk, cone1);
    } else if (kind > 0.3) {
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r.in(0.3, 0.55), 0), mat(0x77b04f, { roughness: 0.9 }));
      crown.position.set(x, 0.5, z);
      crown.castShadow = true;
      g.add(crown);
    } else {
      const flower = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 4), mat(0xf0d060));
      flower.position.set(x, 0.1, z);
      g.add(flower);
    }
  }
}

function marshFlora(g: THREE.Group) {
  const r = rng('marsh');
  for (let i = 0; i < 22; i++) {
    const a = r.in(0, Math.PI * 2), rad = r.in(1.6, ISLAND_R - 0.6);
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    if (r() > 0.5) {
      const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, r.in(0.6, 1.4), 4), mat(0x5f8a4a));
      reed.position.set(x, 0.6, z);
      reed.rotation.z = r.in(-0.2, 0.2);
      g.add(reed);
    } else {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(r.in(0.2, 0.4), r.in(0.2, 0.4), 0.04, 8), mat(0x6fae5c));
      pad.position.set(x, 0.08, z);
      g.add(pad);
    }
  }
  // Crooked trees
  for (let i = 0; i < 5; i++) {
    const a = r.in(0, Math.PI * 2), rad = r.in(3, ISLAND_R - 1);
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 1.2, 5), mat(0x4a3d2a));
    trunk.position.set(x, 0.6, z);
    trunk.rotation.z = r.in(-0.15, 0.15);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r.in(0.5, 0.8), 0), mat(0x4a7a4a));
    crown.position.set(x, 1.4, z);
    crown.scale.y = 0.6;
    g.add(trunk, crown);
  }
}

function emberFlora(g: THREE.Group) {
  const r = rng('ember');
  for (let i = 0; i < 18; i++) {
    const a = r.in(0, Math.PI * 2), rad = r.in(1.6, ISLAND_R - 0.6);
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    if (r() > 0.4) {
      const obsidian = new THREE.Mesh(new THREE.ConeGeometry(r.in(0.15, 0.35), r.in(0.5, 1.2), 5), mat(0x2a2226, { roughness: 0.4, metalness: 0.2 }));
      obsidian.position.set(x, 0.4, z);
      obsidian.rotation.z = r.in(-0.2, 0.2);
      obsidian.castShadow = true;
      g.add(obsidian);
    } else {
      const deadTree = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.1, r.in(0.8, 1.4), 4), mat(0x3a2a24));
      deadTree.position.set(x, 0.6, z);
      deadTree.rotation.z = r.in(-0.3, 0.3);
      g.add(deadTree);
    }
  }
  // A small volcano
  const volcano = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.6, 8), mat(0x3a2620, { roughness: 0.9 }));
  cone.position.y = 0.8;
  cone.castShadow = true;
  const lava = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0xff7a2a, emissive: 0xff5a1a, emissiveIntensity: 1.6, flatShading: true }));
  lava.position.y = 1.6;
  volcano.add(cone, lava);
  volcano.position.set(-2.5, 0, -1.5);
  g.add(volcano);
}

function shadowFlora(g: THREE.Group) {
  const r = rng('shadow');
  for (let i = 0; i < 16; i++) {
    const a = r.in(0, Math.PI * 2), rad = r.in(1.6, ISLAND_R - 0.6);
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    const kind = r();
    if (kind > 0.6) {
      const tomb = new THREE.Mesh(new THREE.BoxGeometry(0.5, r.in(0.5, 0.9), 0.22), mat(0x8a88a0, { roughness: 0.9 }));
      tomb.position.set(x, 0.3, z);
      tomb.rotation.y = r.in(-0.4, 0.4);
      g.add(tomb);
    } else if (kind > 0.25) {
      const dead = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, r.in(0.9, 1.5), 4), mat(0x2a2a3a));
      dead.position.set(x, 0.6, z);
      dead.rotation.z = r.in(-0.25, 0.25);
      g.add(dead);
    } else {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), new THREE.MeshStandardMaterial({ color: 0x8ff0ff, emissive: 0x46e8ea, emissiveIntensity: 1.4 }));
      lamp.position.set(x, 0.4, z);
      g.add(lamp);
    }
  }
}

/** Landmark: a keep silhouette that changes with the region. */
function landmark(region: RegionDef) {
  const g = new THREE.Group();
  const col = region.id === 'shadow' ? 0x5a5a7a : region.id === 'ember' ? 0x4a3230 : 0xc4bda8;
  const roof = region.id === 'shadow' ? 0x6a4aa8 : region.id === 'ember' ? 0x8a3a2a : region.id === 'marsh' ? 0x4a6a52 : 0x5a78b8;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 1.8, 6), mat(col, { roughness: 0.85 }));
  body.position.y = 0.9;
  body.castShadow = true;
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.3, 6), mat(roof, { roughness: 0.6 }));
  top.position.y = 2.4;
  top.castShadow = true;
  g.add(body, top);
  g.position.set(-3.2, 0, 2.0);
  return g;
}

function particles(region: RegionDef, count: number) {
  const r = rng(region.id + 'motes');
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = r.in(0, Math.PI * 2), rad = r.in(0.5, ISLAND_R);
    pos[i * 3] = Math.cos(a) * rad;
    pos[i * 3 + 1] = r.in(0, 3);
    pos[i * 3 + 2] = Math.sin(a) * rad;
    seed[i] = r();
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const ember = region.id === 'ember';
  const uniforms = {
    uTime: { value: 0 },
    uSize: { value: ember ? 2.2 : 1.6 },
    uColor: { value: new THREE.Color(ember ? 0xff9a4a : region.id === 'shadow' ? 0x9ab8ff : 0xfff2c0) },
  };
  const m = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: ember ? emberVert : moteVert, fragmentShader: ember ? emberFrag : moteFrag, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  return { points: m, uniforms };
}

/** The region's painted art as a large framed backdrop behind the diorama. */
function regionPainting(region: RegionDef) {
  const g = new THREE.Group();
  const tex = loadTexture(region.art);
  const paint = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 13.1),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }),
  );
  paint.position.set(0, 4.5, -14);
  g.add(paint);
  // A thin gold frame around the painting, as in the game's ornate frames.
  const frameMat = mat(0xd9a83a, { metalness: 0.7, roughness: 0.35 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(26.6, 0.3, 0.3), frameMat);
  top.position.set(0, 11.2, -13.9);
  const bot = top.clone();
  bot.position.y = -2.2;
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.3, 13.7, 0.3), frameMat);
  left.position.set(-13.15, 4.5, -13.9);
  const right = left.clone();
  right.position.x = 13.15;
  g.add(top, bot, left, right);
  return g;
}

export function buildBiome(region: RegionDef, index: number, particleScale: number): Biome {
  const group = new THREE.Group();
  group.add(regionPainting(region));
  group.add(terrainIsland(region));
  group.add(pathRibbon(region));
  const w = water(region, index);
  group.add(w.mesh);
  group.add(landmark(region));

  if (region.id === 'forest') forestFlora(group);
  else if (region.id === 'marsh') marshFlora(group);
  else if (region.id === 'ember') emberFlora(group);
  else shadowFlora(group);

  const count = Math.max(24, Math.floor(180 * particleScale));
  const p = particles(region, count);
  group.add(p.points);

  group.position.x = index * 17;

  const update = (t: number) => {
    w.uniforms.uTime.value = t + index;
    p.uniforms.uTime.value = t;
  };

  return { group, region, update };
}
