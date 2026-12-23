# A road through the kingdom

The production journey uses the game's owned paintings and sprites rather than generated video. Continuous CSS transforms provide the camera movement, keeping edges stable and avoiding watermark, interpolation and low-resolution source problems.

The opening keeps the game's emerald crest at left against the open valley, with the road and keep unobstructed at right. On phones the crest sits above the road. The crown, cut brass edges, Cinzel lettering and painted illustrations carry through from the original menus. Warm ivory text on deep pine, Source Sans 3 for instructions. Keep movement tied to a player's action. No ambient confetti, fake 3D or auto-playing soundtrack.

| Beat | Artwork and handoff |
| --- | --- |
| Opening | Pan and push through the original realm title artwork, then dissolve into the Enchanted Forest painting. |
| Training | Hold the forest behind the real merge interaction. |
| Arsenal | Compose three level-five tower sprites on a restrained heraldic field. |
| Worlds | Move the four campaign paintings as one connected atlas wall. |
| Defend | Push into the forest battlefield with Archer and Cannon silhouettes framing the road. |
| Finale | Return to the realm artwork and the game entrance. |

Normal document scrolling drives camera progress. Chapter links jump directly to each interactive section. Reduced-motion users receive the same compositions without parallax. Environmental noise remains separate and opt-in.

## Interaction decisions

The original interface combined detached green platforms with a painted landscape. In the new board the roads exist entirely in the illustration. The geometry is used only for movement, collision and target placement. The Arsenal replaces the rotating primitive studies with the game's own tower silhouettes against a separate workbench. The silhouette, level, specialization effect and thumbnail change together. The guide lets the visitor select an individual enemy. The Legacy section pairs one open topic with its artwork.

Use a native sticky opening and normal chapter anchors. Each animation frame reads the section bounds together, then updates the header, focus and dissolve. A short time constant eases the painted camera while large jumps skip the easing. No scroll hijacking or extra animation framework.

The journey updates a small set of CSS custom properties in one animation frame and lets the browser composite image transforms. Distant artwork remains lazy-loaded. Canvas 2D handles only dynamic battle sprites and effects above fixed map art. The battle stops ticking outside the viewport and when the document is hidden.

## Design and technical references

- [Ironhide's game presentation](https://www.ironhidegames.com/Games/kingdom-rush-alliance) and [Awwwards presentation](https://assets.awwwards.com/awards/gallery/2020/09/live-presentation-jonas-bruno.pdf) informed the focus on game art and early interaction.
- [Frontend design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) and [UI Anti Slop](https://github.com/victorbenazzi/ui-anti-slop-codex) informed the composition and screenshot review. No third-party game art was imported.
- [Animation performance](https://web.dev/articles/animations-and-performance) and [motion accessibility](https://web.dev/learn/accessibility/motion) informed the native scheduling, compositing and reduced-motion behavior.
