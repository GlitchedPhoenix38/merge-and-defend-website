# Project status

- **Milestone** — Responsive website overhaul on main, based on f37ccbf. Original game and playbook unchanged.
- **Completed** — Restored corrupt realm art and original Play graphic. Replaced the full-page camera with responsive chapters, a touch and keyboard merge tutorial, a 3D tower inspector, selectable maps and a dedicated 3D defense demo. Audio remains opt-in and non-musical.
- **Checks** — Production build including strict TypeScript, diff check, Chromium with mobile emulation and laptop layout, keyboard and touch, region and class controls, battle reset, audio toggle and WebGL fallback.
- **Production** — Commit 9fde031 on main deployed to https://merge-and-defend-website.vercel.app/. Live Chromium checks at 390×844 and 1366×768 passed merging, tower selection, region switching, placement and reset. All 42 rendered images decoded in each run. Both JS bundles and the two restored images matched the local build byte for byte. All 111 data-driven art paths exist in dist.
- **Next** — Check physical phones and Safari when available.
- **Blockers** — None for publishing. Demo balance is illustrative.
