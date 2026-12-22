# Merge & Defend

[Explore the kingdom](https://merge-and-defend-website.vercel.app/) · [Play the full game](https://merge-defend-game.vercel.app/) · [Handoff](PROJECT_STATUS.md)

A standalone promotional site built with Vite, TypeScript, HTML and Canvas 2D. The game and shared playbook are separate repositories. No WebGL dependency, runtime analytics or remote fonts.

## Run locally

Use Node 22 and npm. Run `npm ci`, then `npm run dev`. For the release build run `npm run typecheck`, `npm run build` and `npm run preview`. Publish `dist/` on Vercel via the linked website repository. Serve over HTTP on localhost or HTTPS in production for WebCodecs.

## Tour

- Scroll in either direction or jump to chapters. Watch trailer plays the six films in order. Escape closes the player. Reduced motion and Save-Data leave the interactive chapters intact.
- Select matching towers by tapping, dragging or keyboard to reach level five. The lesson supplies a replacement to keep a pair available.
- Swipe the workbench, use its arrows or pick one of eight classes. Preview all five levels. At level three choose a specialization. Use left and right arrows in each control group.
- Explore four campaign regions, then defend the keep. Choose one of four towers and build on a hammer to begin. Tap the same type again to merge up to level three. A different type replaces it. Defend two roads through five waves. Pause, restart or replay. Free reinforcements, damage, wave timing and health are simplified for this demo. The full game has its own economy and saves.
- Inspect the nineteen creatures in the Bestiary. Open a chapter of Your Legacy to view modes, the market, relics or achievements.
- Sound starts off. The speaker enables only filtered noise for wind and physical interactions. The clips and trailer have no audio tracks.

## Maintenance

See [AGENTS.md](AGENTS.md), [cinematic plan](CINEMATIC_PLAN.md), [asset manifest](ASSET_MANIFEST.md), [restoration procedure](RESTORATION.md) and [test notes](QA.md).

- `src/journey.ts` maps native scrolling to six shots. `src/frames.ts` reads only the controlled H.264 format described in the manifest. Unrecognized files use native playback.
- `src/main.ts` connects the lesson, atlas, navigation, field guide and legacy panels. `src/sections/` contains the Arsenal and combat. `src/styles/` contains responsive CSS. Keep game art paths and names consistent with `src/data/`.
- To change a film, regenerate both variants together. Keep the raw inputs, model weights and high-bitrate masters out of Git.
