/**
 * The eight tower classes, with the specialization paths documented by the
 * game's own artwork file names (assets/towers/<Class>/<Class>-Level-N-*).
 *
 * Paths branch at level 3 and continue through level 5. Each class has:
 *   Level 1-5 Base, and levels 3-5 with Path A and Path B art.
 * Colour swatches are sampled from the painted sprites.
 */

export type TowerId =
  | 'archer'
  | 'cannon'
  | 'ice-mage'
  | 'fire-mage'
  | 'lightning'
  | 'sniper'
  | 'poison'
  | 'laser';

export interface TowerDef {
  id: TowerId;
  name: string;
  /** Folder name inside public/assets/towers */
  folder: string;
  role: string;
  element: string;
  /** Primary body colour, sampled from the game art. */
  color: number;
  /** Accent colour, sampled from the game art. */
  accent: number;
  /** Effect colour used by projectiles and particles. */
  fx: number;
  /** Specialization names, exactly as in the game's tower art files. */
  paths: [string, string];
}

export const TOWERS: TowerDef[] = [
  { id: 'archer', name: 'Archer', folder: 'Archer', role: 'Ranged single target, steady pressure', element: 'Wood', color: 0x8a5a3b, accent: 0x6fae7a, fx: 0xd8c48a, paths: ['Deadeye', 'Multishot'] },
  { id: 'cannon', name: 'Cannon', folder: 'Cannon', role: 'Heavy splash damage, slow reload', element: 'Powder', color: 0x31363c, accent: 0xc9a227, fx: 0xf0903a, paths: ['Demolition', 'Siege'] },
  { id: 'ice-mage', name: 'Ice Mage', folder: 'Ice-Mage', role: 'Slows enemies in an area', element: 'Frost', color: 0x7fe6ea, accent: 0xd6f4f8, fx: 0x9ff2f6, paths: ['Frost Control', 'Frozen Execution'] },
  { id: 'fire-mage', name: 'Fire Mage', folder: 'Fire-Mage', role: 'Burns enemies over time', element: 'Ember', color: 0xf0832c, accent: 0xf5e34a, fx: 0xffb44a, paths: ['Inferno', 'Fireburst'] },
  { id: 'lightning', name: 'Lightning', folder: 'Lightning', role: 'Chains between close enemies', element: 'Storm', color: 0xa678e8, accent: 0xf5e34a, fx: 0xd0b0ff, paths: ['Chain', 'Overcharge'] },
  { id: 'sniper', name: 'Sniper', folder: 'Sniper', role: 'Very long range, single shot', element: 'Iron', color: 0x2a3038, accent: 0xb98a5a, fx: 0xfff0c0, paths: ['Executioner', 'Piercing Shot'] },
  { id: 'poison', name: 'Poison', folder: 'Poison', role: 'Damage over time, lingering', element: 'Venom', color: 0x7ac04a, accent: 0xe8e07a, fx: 0xb6f08a, paths: ['Plague', 'Corrosion'] },
  { id: 'laser', name: 'Laser', folder: 'Laser', role: 'Continuous beam, focused', element: 'Light', color: 0xe8b64c, accent: 0x46e8ea, fx: 0x66f2f4, paths: ['Beam Mastery', 'Overload'] },
];

export const TOWER_BY_ID = Object.fromEntries(TOWERS.map((t) => [t.id, t])) as Record<TowerId, TowerDef>;

/** Five tower levels exist in the game. */
export const MAX_LEVEL = 5;

/** Specializations branch at level 3. */
export const BRANCH_LEVEL = 3;

export type PathId = 'base' | 'A' | 'B';

/**
 * URL of a tower's painted sprite.
 * base:  <folder>-Level-<n>-Base.webp
 * path:  <folder>-Level-<n>-Path-<A|B>-<Path Name>.webp (levels 3-5 only)
 */
export function towerSprite(def: TowerDef, level: number, path: PathId = 'base'): string {
  const l = Math.max(1, Math.min(MAX_LEVEL, Math.round(level)));
  if (path !== 'base' && l < BRANCH_LEVEL) path = 'base';
  const base = `./assets/towers/${def.folder}/${def.folder}-Level-${l}-`;
  if (path === 'base') return `${base}Base.webp`;
  const idx = path === 'A' ? 0 : 1;
  return `${base}Path-${path}-${def.paths[idx].replace(/ /g, '-')}.webp`;
}
