import * as THREE from 'three';
import type { Capabilities } from './capabilities';

/**
 * Shared lighting for the whole journey. A warm key from the upper right,
 * a cool sky fill and a soft ground bounce, matching the soft studio look
 * of the game's own low-poly art.
 */
export function buildLighting(scene: THREE.Scene, caps: Capabilities, shadows: boolean) {
  const hemi = new THREE.HemisphereLight(0xf6fbf4, 0xc8b494, 1.15);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff2dc, 2.35);
  key.position.set(9, 14, 8);
  if (shadows && caps.tier !== 'low') {
    key.castShadow = true;
    key.shadow.mapSize.set(caps.tier === 'high' ? 2048 : 1024, caps.tier === 'high' ? 2048 : 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 60;
    const d = 22;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.03;
  }
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xbfd8ff, 1.1);
  rim.position.set(-8, 6, -10);
  scene.add(rim);

  const warm = new THREE.PointLight(0xffb060, 0.55, 26, 2);
  warm.position.set(-4, 2.5, 6);
  scene.add(warm);

  return { key, rim, hemi, warm };
}

/** Soft blob shadow texture, drawn once. Used where real shadows are off. */
let blobTex: THREE.CanvasTexture | null = null;
export function blobShadowTexture() {
  if (blobTex) return blobTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(40,30,20,0.42)');
  g.addColorStop(0.55, 'rgba(40,30,20,0.16)');
  g.addColorStop(1, 'rgba(40,30,20,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  blobTex = new THREE.CanvasTexture(c);
  blobTex.colorSpace = THREE.SRGBColorSpace;
  return blobTex;
}

/** Convenience: a PBR standard material with sane fantasy-art defaults. */
export function mat(color: number, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.62,
    metalness: 0.05,
    flatShading: true,
    ...opts,
  });
}
