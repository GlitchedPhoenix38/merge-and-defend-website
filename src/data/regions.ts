/**
 * The four documented regions and the twenty campaign levels.
 * Level names and region assignments come from CAMPAIGN_ROUTE_GALLERY.png.
 * Region art is cut from the game's world atlas (royal/atlas.webp).
 */

export interface RegionDef {
  id: 'forest' | 'marsh' | 'ember' | 'shadow';
  name: string;
  levels: string[];
  /** Painted region art. */
  art: string;
  /** Colours sampled from the campaign route gallery. */
  ground: number;
  path: number;
  water: number;
  fog: number;
  sky: number;
  /** One line of atmosphere, written for this site. */
  mood: string;
}

export const REGIONS: RegionDef[] = [
  {
    id: 'forest',
    name: 'Enchanted Forest',
    levels: ['Woodland Bend', 'Crossroads of Ash', 'Ancient Spiral', 'Twin Bridges', 'Five Gate Clearing'],
    art: './assets/art/enchanted-forest.webp',
    ground: 0x4f8a3f,
    path: 0xd9b98a,
    water: 0x5aa8d8,
    fog: 0xa8c8a0,
    sky: 0xbfe0d8,
    mood: 'Sunlit canopy, old stone bridges, and a river that will not be reasoned with.',
  },
  {
    id: 'marsh',
    name: 'Venom Marshes',
    levels: ['Siltwater Causeway', 'Sunken Fork', 'Witchwater Loops', 'Blackwater Bridges', 'Drowned Bastion'],
    art: './assets/art/venom-marshes.webp',
    ground: 0x3a5f45,
    path: 0xc4a878,
    water: 0x6fa84f,
    fog: 0x8aa888,
    sky: 0x9cb8a8,
    mood: 'Green water, drowned walls, and creatures that like it that way.',
  },
  {
    id: 'ember',
    name: 'Emberlands',
    levels: ['Fireglass Ridge', 'Cinder Split', 'Furnace Confluence', 'Obsidian Gorge', 'Scorched Citadel'],
    art: './assets/art/emberlands.webp',
    ground: 0x5a2f28,
    path: 0xc49a78,
    water: 0xe8642a,
    fog: 0xc08868,
    sky: 0xd8a880,
    mood: 'Molten seams under black rock. The air itself is hot.',
  },
  {
    id: 'shadow',
    name: 'Shadowfall Kingdom',
    levels: ['Fallen Gate', 'Haunted Orchard', 'Crypt Spiral', 'Ruin of Three Kings', 'Shadowfall Keep'],
    art: './assets/art/shadowfall-kingdom.webp',
    ground: 0x2a2a4a,
    path: 0x9a9ac0,
    water: 0x7f8fd8,
    fog: 0x8a88a8,
    sky: 0x6a6a98,
    mood: 'Cold ruins under a violet moon. The last region, and the hardest.',
  },
];

export const CAMPAIGN_LEVELS = REGIONS.reduce((n, r) => n + r.levels.length, 0);
