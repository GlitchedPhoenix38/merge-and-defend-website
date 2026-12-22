/**
 * The bestiary, from the game's creature artwork.
 * Group names follow the art folders: bosses, enemies, regional enemies.
 */

export interface CreatureDef {
  id: string;
  name: string;
  group: 'boss' | 'enemy' | 'regional';
  /** URL of the painted sprite. */
  src: string;
  /** Colour sampled from the sprite, used for effects. */
  color: number;
  /** Rough relative strength used only by the site's demo (not game balance). */
  hp: number;
  speed: number;
  flying: boolean;
  scale: number;
}

const base = { hp: 3, speed: 1, flying: false, scale: 1 };

export const BOSSES: CreatureDef[] = [
  { id: 'gorlak', name: 'Gorlak', group: 'boss', src: './assets/creatures/bosses/Gorlak.webp', color: 0x7a8a4a, ...base, hp: 26, speed: 0.5, scale: 1.5 },
  { id: 'venomia', name: 'Venomia', group: 'boss', src: './assets/creatures/bosses/Venomia.webp', color: 0x3f8a5a, ...base, hp: 26, speed: 0.5, scale: 1.5 },
  { id: 'pyrrhus', name: 'Pyrrhus', group: 'boss', src: './assets/creatures/bosses/Pyrrhus.webp', color: 0xe8622a, ...base, hp: 28, speed: 0.45, scale: 1.55 },
  { id: 'mortis', name: 'Mortis', group: 'boss', src: './assets/creatures/bosses/Mortis.webp', color: 0x8a6ad0, ...base, hp: 28, speed: 0.5, scale: 1.5 },
  { id: 'skarn', name: 'Skarn', group: 'boss', src: './assets/creatures/bosses/Skarn.webp', color: 0x3a8a9a, ...base, hp: 30, speed: 0.55, flying: true, scale: 1.5 },
];

export const ENEMIES: CreatureDef[] = [
  { id: 'goblin-grunt', name: 'Goblin Grunt', group: 'enemy', src: './assets/creatures/enemies/Goblin-Grunt.webp', color: 0x7ab04a, ...base, hp: 3, speed: 1.1 },
  { id: 'imp-sprinter', name: 'Imp Sprinter', group: 'enemy', src: './assets/creatures/enemies/Imp-Sprinter.webp', color: 0xf07a3a, ...base, hp: 2, speed: 1.9, scale: 0.85 },
  { id: 'iron-knight', name: 'Iron Knight', group: 'enemy', src: './assets/creatures/enemies/Iron-Knight.webp', color: 0x8a9ab0, ...base, hp: 7, speed: 0.8, scale: 1.1 },
  { id: 'stone-golem', name: 'Stone Golem', group: 'enemy', src: './assets/creatures/enemies/Stone-Golem.webp', color: 0x8a9a78, ...base, hp: 12, speed: 0.55, scale: 1.25 },
  { id: 'storm-harpy', name: 'Storm Harpy', group: 'enemy', src: './assets/creatures/enemies/Storm-Harpy.webp', color: 0x9a7ad0, ...base, hp: 3, speed: 1.5, flying: true, scale: 1.0 },
  { id: 'bog-shaman', name: 'Bog Shaman', group: 'enemy', src: './assets/creatures/enemies/Bog-Shaman.webp', color: 0x6a9a5a, ...base, hp: 5, speed: 0.9, scale: 1.0 },
  { id: 'gelatinous-slime', name: 'Gelatinous Slime', group: 'enemy', src: './assets/creatures/enemies/Gelatinous-Slime.webp', color: 0x4ac09a, ...base, hp: 6, speed: 0.7, scale: 1.05 },
  { id: 'grave-wraith', name: 'Grave Wraith', group: 'enemy', src: './assets/creatures/enemies/Grave-Wraith.webp', color: 0x5a6a9a, ...base, hp: 4, speed: 1.2, flying: true, scale: 1.05 },
];

export const REGIONAL_ENEMIES: CreatureDef[] = [
  { id: 'acorn-courier', name: 'Acorn Courier', group: 'regional', src: './assets/creatures/regional-enemies/Acorn-Courier.webp', color: 0xd08a4a, ...base, hp: 3, speed: 1.3, scale: 0.9 },
  { id: 'briarback', name: 'Briarback', group: 'regional', src: './assets/creatures/regional-enemies/Briarback.webp', color: 0x5a4a9a, ...base, hp: 8, speed: 0.75, scale: 1.1 },
  { id: 'bellcap-hopper', name: 'Bellcap Hopper', group: 'regional', src: './assets/creatures/regional-enemies/Bellcap-Hopper.webp', color: 0xe85a5a, ...base, hp: 4, speed: 1.0, scale: 1.0 },
  { id: 'kiln-moth', name: 'Kiln Moth', group: 'regional', src: './assets/creatures/regional-enemies/Kiln-Moth.webp', color: 0xe89a3a, ...base, hp: 4, speed: 1.4, flying: true, scale: 1.05 },
  { id: 'hollow-bell', name: 'Hollow Bell', group: 'regional', src: './assets/creatures/regional-enemies/Hollow-Bell.webp', color: 0x9a7a5a, ...base, hp: 6, speed: 0.85, flying: true, scale: 1.1 },
  { id: 'moonveil-stag', name: 'Moonveil Stag', group: 'regional', src: './assets/creatures/regional-enemies/Moonveil-Stag.webp', color: 0x6a6ad0, ...base, hp: 7, speed: 1.2, scale: 1.15 },
];

export const ALL_CREATURES: CreatureDef[] = [...BOSSES, ...ENEMIES, ...REGIONAL_ENEMIES];

/** Enemies that walk the demo path (ground + flying mix). */
export const DEMO_ENEMIES: CreatureDef[] = [
  ENEMIES[0],
  ENEMIES[1],
  ENEMIES[2],
  ENEMIES[4],
  ENEMIES[7],
  ENEMIES[3],
];
