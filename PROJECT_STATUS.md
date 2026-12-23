# Project status

**23 December 2026 · `fix/owned-smooth-cinematics` · [draft PR #1](https://github.com/GlitchedPhoenix38/merge-and-defend-website/pull/1)**

- `8aba229` replaced the generated film with owned paintings, scroll-driven transforms and a reduced-motion fallback. This follow-up fixes cropped portrait titles, separates the opening links and positions the closing invitation below the painted logo. No new assets, dependencies or audio changes.
- Local production build passed typecheck, build and diff checks. Headless Chromium 133 checked nine viewports from 320×568 through 1440×900, including 568×320 and 844×390. No horizontal overflow, broken images or site console errors observed. Reviewed chapter screenshots, forward/reverse dissolve and reduced motion. Emulated touch opened the menu and merged two Archers at 390×844 and 844×390.
- A four-second scripted forward/reverse opening scroll at 390×844 produced 240 animation-frame intervals, p95 16.7 ms. This measures local callback timing only. QA.md film measurements concern the retired implementation.
- **Next** · Check the [branch preview](https://merge-and-defend-website-git-fix-owne-f62f5c-pvtabdullah99-4750.vercel.app/) on a physical phone in both orientations, including slow drags, fast flicks and browser bar resizing. Vercel redirected unauthenticated requests to sign-in. Keep the PR draft and preview only until explicit owner approval to merge and publish. Verify the live site after authorized deployment.
