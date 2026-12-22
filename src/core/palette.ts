/** Palette sampled from the game's artwork: pastel low-poly models and hand-painted gold-and-wood UI. */

/** Numeric colours for three.js materials. */
export const COLORS = {
  // Model colours (from the tower sprites and shared bases)
  discMint: 0x8fd0a4,
  discMintDeep: 0x5f9a74,
  plinthSlate: 0x5d6b73,
  plinthLight: 0x93a3ac,
  stone: 0xc9c4b4,
  wood: 0x8a5a3b,
  woodDark: 0x5c3a24,
  gold: 0xd9a83a,
  goldLight: 0xf5d98a,
  goldDark: 0x8a6420,
  emerald: 0x3fa86a,
  ruby: 0xc8384f,
  amethyst: 0x8a5ac8,
  sapphire: 0x3f7fc8,
  parchment: 0xf2e7cd,
  ink: 0x2b2318,
  // Region tints
  forest: 0x4f8a3f,
  marsh: 0x3a5f45,
  ember: 0x5a2f28,
  shadow: 0x2a2a4a,
} as const;

/** CSS strings for the DOM side. */
export const PALETTE = {
  parchment: '#f2e7cd',
  parchmentDeep: '#e6d5b0',
  ink: '#2b2318',
  inkSoft: '#5b4c38',
  gold: '#d9a83a',
  goldLight: '#f5d98a',
  goldDark: '#8a6420',
  emerald: '#3fa86a',
  ruby: '#c8384f',
  amethyst: '#8a5ac8',
  sapphire: '#3f7fc8',
} as const;

/** Display and text typefaces. Loaded from Google Fonts in site.css with local fallbacks. */
export const FONTS = {
  display: '"Cinzel", "Trajan Pro", Georgia, serif',
  body: '"Spectral", Georgia, serif',
  ui: '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif',
} as const;
