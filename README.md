# Merge & Defend

[Explore the kingdom](https://merge-and-defend-website.vercel.app/) · [Play the full game](https://merge-defend-game.vercel.app/) · [Handoff](PROJECT_STATUS.md)

A standalone promotional site built with Vite, TypeScript, HTML and Canvas 2D. The game and shared playbook are separate repositories. No WebGL dependency, runtime analytics or remote fonts.

## Run locally

Use Node 22 and npm. Run `npm ci`, then `npm run dev`. For the release build run `npm run typecheck`, `npm run build` and `npm run preview`. Publish `dist/` on Vercel via the linked website repository. Serve over HTTP on localhost or HTTPS in production for WebCodecs.

## Tour

- Scroll in either direction or jump to chapters. The opening and chapter transitions move the game's owned paintings with continuous browser transforms; no generated video footage is loaded. Reduced motion leaves the interactive chapters intact without parallax.
- Select matching towers by tapping, dragging or keyboard to reach level five. The lesson supplies a replacement to keep a pair available.
- Swipe the workbench, use its arrows or pick one of eight classes. Preview all five levels. At level three choose a specialization. Use left and right arrows in each control group.
- Explore four campaign regions, then defend the keep. Choose one of four towers and build on a hammer to begin. Tap the same type again to merge up to level three. A different type replaces it. Defend two roads through five waves. Pause, restart or replay. Free reinforcements, damage, wave timing and health are simplified for this demo. The full game has its own economy and saves.
- Inspect the nineteen creatures in the Bestiary. Open a chapter of Your Legacy to view modes, the market, relics or achievements.
- Sound starts off. The speaker enables only filtered noise for wind and physical interactions.

## Maintenance

See [AGENTS.md](AGENTS.md), [cinematic plan](CINEMATIC_PLAN.md), [asset manifest](ASSET_MANIFEST.md) and [test notes](QA.md). [RESTORATION.md](RESTORATION.md) records the retired generated-film pipeline for provenance only.

- `src/journey.ts` maps native scrolling to the owned realm, region, tower and battlefield paintings with GPU-friendly CSS variables and transforms.
- `src/main.ts` connects the lesson, atlas, navigation, field guide and legacy panels. `src/sections/` contains the Arsenal and combat. `src/styles/` contains responsive CSS. Keep game art paths and names consistent with `src/data/`.
- Keep cinematic artwork local, owned and free of generator watermarks. Review real desktop and mobile output before delivery.
