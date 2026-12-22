import * as THREE from 'three';

/**
 * Painted sprites: an image plane that always faces the camera, placed in the
 * 3D scene above real geometry. This lets the game's own hand-painted art
 * carry the look while the pedestals, ground, lighting and effects stay true 3D.
 */

const texCache = new Map<string, THREE.Texture>();

export function loadTexture(url: string): THREE.Texture {
  let tex = texCache.get(url);
  if (tex) return tex;
  tex = new THREE.TextureLoader().load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  texCache.set(url, tex);
  return tex;
}

export interface Sprite {
  mesh: THREE.Mesh;
  /** Changes the sprite image. Keeps the plane's height, matching the new image's aspect. */
  setImage(url: string): void;
  /** Hover / selected pulse, 0..1. */
  setEmphasis(v: number): void;
}

/**
 * A billboard sprite.
 * @param url   image URL
 * @param height world height of the plane
 * @param aspect initial width/height guess (corrected once the image loads)
 */
export function makeSprite(url: string, height = 1.6, aspect = 0.8): Sprite {
  const tex = loadTexture(url);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.04,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const geo = new THREE.PlaneGeometry(1, 1);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;

  if(tex.image) aspect=tex.image.width/tex.image.height;
  let curHeight = height;
  let curAspect = aspect;
  const apply = () => {
    mesh.scale.set(curHeight * curAspect, curHeight, 1);
  };
  apply();

  const setImage = (newUrl: string) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalHeight) {
        curAspect = img.naturalWidth / img.naturalHeight;
        apply();
      }
    };
    img.src = newUrl;
    const newTex = loadTexture(newUrl);
    mat.map = newTex;
    mat.needsUpdate = true;
  };

  const setEmphasis = (v: number) => {
    const s = 1 + v * 0.06;
    mesh.scale.set(curHeight * curAspect * s, curHeight * s, 1);
  };

  setImage(url);
  return { mesh, setImage, setEmphasis };
}

/** Keeps a group of sprites facing the camera. */
export function billboard(sprites: THREE.Mesh[], camera: THREE.Camera) {
  for (const m of sprites) m.quaternion.copy(camera.quaternion);
}
