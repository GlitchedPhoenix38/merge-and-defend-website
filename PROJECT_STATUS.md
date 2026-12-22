# Project status

- **Milestone** — Cinematic website deployed from `main` at `4aa5a4d` on [Vercel](https://merge-and-defend-website.vercel.app/). Direct delivery, no PR. The game and playbook repositories remain unchanged.
- **Complete** — Six scroll-controlled scenes and a trailer, independent crest and controls, eight rotatable level-one models, original upgrade artwork, animated merging and first-placement battle start. Audio is opt-in. All six MP4s contain video only. See [cinematic plan](CINEMATIC_PLAN.md) and [asset manifest](ASSET_MANIFEST.md).
- **Validation** — Production build with strict TypeScript, staged diff check and ffprobe passed. Live and local Chromium at 1366×768 and touch-emulated 390×844 covered scrolling in both directions, trailer, audio switch, level-five merge, tower models and paths, all regions and battle reset. Layout checked at 320×568, 768×1024 and 844×390. Reduced motion, Save-Data, drag merging and no-WebGL fallback tested locally. All 12 live film assets and three bundles matched the local build.
- **Next** — Check sustained scroll performance on physical phones and Safari. If higher-resolution originals become available, prioritize the castle approach and gate.
- **Limits** — Motion is sourced from 360p. The 3D studies are promotional, and the demo has simplified combat. No publishing blocker.
