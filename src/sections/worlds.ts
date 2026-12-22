import * as THREE from 'three';
import { buildBiome, type Biome } from '../models/biome';
import { REGIONS } from '../data/regions';

/**
 * Chapter 3, four worlds.
 *
 * Four diorama islands in a row, each with its region's painted art as a framed
 * backdrop, a 3D terrain island with biome-specific flora, water shader and
 * particles. The camera slides across the row as the visitor scrolls, and the
 * legend on the page lights the region currently in view.
 */
export class FourWorlds {
  readonly group = new THREE.Group();
  readonly biomes: Biome[] = [];
  readonly centres: number[] = [];

  constructor(particleScale: number, private onFocus: (index: number) => void, rowOffsetX = 0) {
    REGIONS.forEach((region, i) => {
      const b = buildBiome(region, i, particleScale);
      this.biomes.push(b);
      this.group.add(b.group);
      this.centres.push(rowOffsetX + i * 17);
    });
  }

  focusX(index: number) {
    return this.centres[Math.max(0, Math.min(this.centres.length - 1, Math.round(index)))];
  }

  update(t: number, u: number) {
    for (const b of this.biomes) b.update(t);
    const i = Math.round(u * (this.biomes.length - 1));
    this.onFocus(Math.max(0, Math.min(this.biomes.length - 1, i)));
  }
}
