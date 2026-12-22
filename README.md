# Merge & Defend promotional website

[Website](https://merge-and-defend-website.vercel.app/) · [Play the game](https://merge-defend-game.vercel.app/) · [Game source](https://github.com/GlitchedPhoenix38/tower_defence)

Six silent scenes follow the road into the kingdom. The site uses the game’s original crest, Play button, tower art and campaign maps. Vite builds the static site. TypeScript drives the controls, and Three.js loads as the arsenal or battle approaches the viewport.

## Website tour

- Scroll to approach the gate, jump to a chapter or open Watch trailer. Reduced motion and Save-Data use stills until an explicit trailer request.

- Merge matching towers by tapping, dragging, or using Enter or Space. The tutorial supplies another matching tower after each merge so visitors can reach level five.
- Inspect eight classes with five levels and two paths from level three. Drag or use the arrow keys to turn a base model. Switch to game art to compare. Upgrades show the painted art.
- Select a region to see its painted map and five campaign stages.
- Choose a tower and a build spot in the promotional battle. The same spot can be used to replace a tower. The first placement starts the wave. Reset demo clears all placements and waits for another placement.
- Browse the bestiary, modes, Royal Market, relics and achievements.

## Source

- [Cinematic plan](CINEMATIC_PLAN.md) and [asset manifest](ASSET_MANIFEST.md) cover the six source clips, derivatives and motion direction.
- `src/journey.ts` handles scroll seeking and trailer controls. `src/models/miniature.ts` builds the eight base models.

- `index.html` and `src/styles/site.css` provide the page, responsive layout and metadata.
- `src/main.ts` connects the controls, tutorial, map, audio and fallback behavior.
- `src/display.ts` sets up the two local 3D views, backed by `src/sections/arsenal.ts` and `src/sections/defend.ts`. Rendering pauses offscreen.
- `src/data/` describes the artwork in `public/assets/`. The realm and Play images come from the game's `public/royal/` directory.

## Install and run

Needs **Node.js 18+** (Node 20 or 22 recommended) and npm.

```bash
cd merge-and-defend-website
npm ci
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

## Testing checklist

Run `npm run build` and `npm run preview`. Check each chapter on narrow portrait, landscape and laptop screens. Confirm that the game links open, the audio toggle starts off, and all images load. Try keyboard and touch merging, every class and path, all regions, build spots, tower replacement and reset. Check reduced motion and WebGL disabled. Without WebGL2 or with Save-Data enabled the arsenal uses static art and the battle links to the game.

## AI project handoff

Read [AGENTS.md](AGENTS.md) and [PROJECT_STATUS.md](PROJECT_STATUS.md) before changing this site. Shared cross-project workflow rules are in the [AI Project Playbook](https://github.com/GlitchedPhoenix38/ai-project-playbook/blob/main/UNIVERSAL_INSTRUCTIONS.md). Keep this repo focused on the promotional website; the game source is maintained separately.
