# Project status

**23 December 2026 · `fix/owned-smooth-cinematics` · local review branch**

- Replaced the visible 360p generated-film journey and trailer with the game's owned realm, region, tower and battlefield paintings. Scroll motion now uses continuous CSS transforms driven by `src/journey.ts`; reduced-motion remains static.
- Removed the retired film delivery files and decoder from the build. The merge lesson, 88-form Arsenal, four campaign regions, five-wave demo, bestiary, legacy and opt-in non-musical sound remain intact.
- `npm run typecheck` and `npm run build` pass. The installed local Chromium wrapper is incomplete and browser binaries cannot be downloaded through this environment, so visual viewport review still needs a working browser or preview deployment.
- **Next** · Review desktop, portrait and landscape output in a browser; correct any composition issues; then merge and deploy only with authorization. The game and shared playbook remain unchanged.
