# Merge & Defend: Interactive 3D Website

A cinematic, scroll-driven 3D promotional site for **Merge & Defend**, a fantasy tower defense game.
Built with **TypeScript, Vite and Three.js**: your game's own hand-painted tower and creature art is
placed in a real-time 3D world on procedural stone pedestals, islands and a hilltop keep, with custom
GLSL shaders for water, particles and ground.

- Live game: https://merge-defend-game.vercel.app
- Source: https://github.com/GlitchedPhoenix38/tower_defence

## What is inside

| Section | What you can do |
| --- | --- |
| **Opening** | A 3D keep with teal roofs, green pennants, pines, boulders and a meadow, a scroll-driven camera with mouse parallax, and the game key art as the backdrop |
| **Chapter 1: The Art of Merging** | Drag (or keyboard: Enter, then Enter on the matching tower) one tower onto its twin and it merges to the next level (levels 1-5) with sparks and a sprite change |
| **Chapter 2: Explore the Arsenal** | Pick any of the 8 classes, levels 1-5, and from level 3 a specialization path — all 88 of your tower art files are used. Drag the canvas to turn the pedestal |
| **Chapter 3: Four Worlds** | Scroll across four diorama islands (Enchanted Forest, Venom Marshes, Emberlands, Shadowfall Kingdom), each under its own painted region art, with 3D terrain, water shader, particles and the five level names per region |
| **Chapter 4: Defend the Kingdom** | Tap a glowing pad to place Archer, Cannon, Ice Mage or Fire Mage. The painted enemies walk the path, towers shoot them, wave/HP counters update. Clearly labelled as a demo, not the game. Below it: the bosses and regional creatures bestiary |
| **Chapter 5: Build Your Legacy** | Campaign, Infinite, Royal Market, Relics and Achievements with your UI art |
| **Finale** | Call to action to play the real game |

The painted background cross-fades between key art and the four region paintings as you scroll.

## Your artwork, and how it is used

All visual 3D subjects come from the artwork you supplied:

- **Towers (88 files)**: `public/assets/towers/<Class>/<Class>-Level-N-Base.webp` and `-Path-A-*` /
  `-Path-B-*` for levels 3-5. Specialization names (Deadeye/Multishot, Demolition/Siege, Frost Control/
  Frozen Execution, Inferno/Fireburst, Chain/Overcharge, Executioner/Piercing Shot, Plague/Corrosion,
  Beam Mastery/Overload) are taken straight from your file names.
- **Creatures (19 files)**: `public/assets/creatures/{bosses,enemies,regional-enemies}/*.webp`.
- **UI art**: `public/assets/ui/` (realm key art, PLAY button, campaign/infinite cards, crowns, badges,
  frames, relics, merchant, etc.) and `public/assets/art/` (the four region paintings, cut from your
  world atlas).
- **Brand**: `favicon.svg` from your game, plus `og-card.webp` (a 1200x630 social card made from your
  key art and PLAY button).
- **3D environment** (castle, hill, pedestals, islands, path, pillars) is built in code from Three.js
  primitives in the colours of your art.
- **Fonts**: Cinzel, Spectral, Inter (Google Fonts, with system fallbacks).
- **Libraries**: Three.js 0.160 (MIT), Vite (MIT), TypeScript (Apache-2.0).

## Project structure

```
merge-defend-site/
├─ index.html              page markup, SEO + Open Graph metadata
├─ package.json            scripts and dependencies
├─ vite.config.ts          Vite config (relative base)
├─ tsconfig.json           strict TypeScript config
├─ public/assets/
│  ├─ towers/              88 tower sprites (8 classes x 11)
│  ├─ creatures/           19 creature sprites (5 bosses, 8 enemies, 6 regional)
│  ├─ art/                  four region paintings
│  ├─ ui/                   painted UI art, badges, relics, frames
│  └─ brand/               favicon.svg, og-card.webp
└─ src/
   ├─ main.ts              boots the scene, wires DOM controls to the 3D sections
   ├─ styles/site.css      parchment / gold / wood design system, responsive + reduced-motion
   ├─ core/
   │  ├─ math.ts           seeded rng, easing, noise (no Math.random anywhere)
   │  ├─ capabilities.ts   device detection: quality tiers (high / medium / low / fallback)
   │  ├─ stage.ts          Three.js renderer, scene, camera
   │  ├─ camera.ts         scroll-driven camera path with pointer parallax, narrow-screen fit
   │  ├─ scroll.ts         scroll mapping and section helpers
   │  ├─ lighting.ts       hemisphere + key + rim + warm fill, PBR material helper
   │  ├─ audio.ts          optional non-musical sounds (wind, stone, shots, merge)
   │  └─ palette.ts        colours sampled from your art
   ├─ data/
   │  ├─ towers.ts         the 8 classes, 5 levels, path names, sprite URL builder
   │  ├─ creatures.ts      bosses, enemies, regional enemies
   │  └─ regions.ts        the 4 regions and 20 campaign level names
   ├─ models/
   │  ├─ sprite.ts         painted-sprite helper (billboards, cached textures)
   │  ├─ tower.ts          tower sprite + 3D pedestal, level/path setter
   │  ├─ enemy.ts          creature sprite + ground shadow
   │  ├─ kingdom.ts        the opening castle and landscape
   │  └─ biome.ts          four region dioramas (terrain, path, water, flora, paintings, particles)
   ├─ sections/
   │  ├─ merge.ts          merge board logic
   │  ├─ arsenal.ts        tower inspector
   │  ├─ worlds.ts         four worlds controller
   │  └─ defend.ts         battle demo (enemies, targeting, projectiles, waves)
   └─ shaders/index.ts     GLSL: ground gradient, water, embers, motes, merge sparks
```

## Install and run

Needs **Node.js 18+** (Node 20 or 22 recommended) and npm.

```bash
cd merge-defend-site
npm install
npm run dev        # dev server at http://localhost:5173
npm run build     # type-check + production build into dist/
npm run preview   # serve the production build locally
npm run typecheck # TypeScript check only
```

## Deploy

The build is a static site with relative paths, so any static host works:

- **Vercel**: import the folder, Framework Preset "Vite", Build Command `npm run build`, Output Directory `dist`.
- **Netlify / Cloudflare Pages**: build command `npm run build`, publish directory `dist`.
- **GitHub Pages**: `npm run build` then publish `dist/`.
- Any server: upload the contents of `dist/`.

Keep this project as a separate repository or folder. It does **not** touch the game repo, its branches, or the CrazyGames branch.

## Audio

Sound is **off** until the visitor presses the speaker button. It only ever makes non-musical environmental and
interaction sounds (wind, stone, tower placement, merge, shots). There is no background music and no instrument
texture, to respect the halal audio requirement.

## Data honesty notes

- Tower class names, the 20 campaign level names, the 4 region names, the specialization path names and the
  19 creature names come directly from your artwork and `CAMPAIGN_ROUTE_GALLERY.png`.
- Tower colours are sampled from the PNGs.
- Tower role sentences ("Ranged single target, steady pressure" etc.), demo stats and demo wave rules are
  placeholders written for this site, clearly marked as demo-only in code (`src/sections/defend.ts`) and on the page.
- The Defend chapter is labelled on-page as a promotional demonstration, not the game.

## What still needs external creation (optional)

1. Real 3D GLTF exports of your game models, if you ever want exact likeness instead of the painted sprites on 3D bases.
2. Official demo numbers (tower damage/range/fire-rate) if you want the demo to mirror real balance.

## Testing checklist

**This project was NOT run in a browser during development.** The build environment had no browser, so the code was
type-checked with the real Three.js type definitions and logic-tested only. Run these checks on your machine:

1. `npm install && npm run dev`, open http://localhost:5173
2. **Opening**: the key-art backdrop shows, the 3D kingdom keep stands on the hill, the camera moves gently with the mouse.
   Play Now opens the live game.
3. **Scroll** slowly down: backdrop fades as the camera travels to the merge board (Chapter 1). Five towers on pedestals,
   the painted sprites facing you.
4. **Merge**: drag a tower onto a matching one, level increases, hint text updates, Reset board works; keyboard
   (Tab to a slot, Enter, Enter on another) works.
5. **Arsenal**: all 8 class buttons swap the tower art; levels 1-5 swap the art; from level 3 the two path buttons
   unlock and change the art; dragging the canvas turns the gold-ringed pedestal.
6. **Four Worlds**: scrolling through the chapter crosses four islands in order (Enchanted Forest, Venom Marshes,
   Emberlands, Shadowfall Kingdom); the legend highlights each region and the backdrop switches to its painting.
7. **Defend**: tapping a green pad places the selected tower; creatures spawn, walk the path, take hits, explode into
   nothing; Wave / Enemies / Kingdom HP update; New wave resets. The bestiary rows show bosses and regional creatures.
8. **Legacy**: all five images load (check the browser network tab for 404s).
9. **Finale**: Play button works.
10. **Top bar**: chapter links jump to sections; speaker button toggles sound (nothing plays before that).
11. **Mobile**: DevTools device mode (e.g. 390x844): text readable, the camera pulls back so content fits, touch drag works.
12. **Reduced motion**: with `prefers-reduced-motion: reduce` the camera snaps, parallax is off, CSS animations stop.
13. **No WebGL / Save-Data**: with WebGL disabled the fallback image, text and Play button appear.
14. **Console**: no errors; Performance panel should stay smooth (60 fps on desktop, >=30 on phone).
15. **Build**: `npm run build && npm run preview` and repeat the key checks above.


## AI project handoff

Read [AGENTS.md](AGENTS.md) and [PROJECT_STATUS.md](PROJECT_STATUS.md) before changing this site. Shared cross-project workflow rules are in the [AI Project Playbook](https://github.com/GlitchedPhoenix38/ai-project-playbook/blob/main/UNIVERSAL_INSTRUCTIONS.md). Keep this repo focused on the promotional website; the game source is maintained separately.
