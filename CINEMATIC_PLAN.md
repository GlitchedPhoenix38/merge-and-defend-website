# A road through the kingdom

The opening keeps the game's emerald crest at left against the open valley, with the road and keep unobstructed at right. On phones the crest sits above the road. The crown, cut brass edges, Cinzel lettering and painted illustrations carry through from the original menus. Warm ivory text on deep pine, Source Sans 3 for instructions. Keep movement tied to a player's action. No ambient confetti, fake 3D or auto-playing soundtrack.

| Shot | Duration | Light, staging and handoff |
| --- | --- | --- |
| 1 | 8 s | Morning sun. Move from valley to stone bridge as the title recedes. |
| 2 | 8 s | Dissolve across the matched bridge. Follow the opening gate into a bright practice court. Stop at the first pair of archers. |
| 3 | 10 s | Sweep past ramparts into the training yard. The towers in the shot give way to painted tower inspection. |
| 4 | 8 s | Lift out of the yard and follow the river into the hills. Explore the regions through the game's painted maps. |
| 5 | 8 s | Follow the invading column into crossfire. Hand over to the independent playable board. |
| 6 | 8 s | Late sun on the mountains and castle. Hold the title and game entrance against the valley. |

Normal document scrolling drives camera progress. Chapter links bypass the films. Separate opt-in environmental noise from silent clips. Provide a still composition when motion, data or codec constraints apply. Trailer playback is always a visitor choice.

## Interaction decisions

The original interface combined detached green platforms with a painted landscape. In the new board the roads exist entirely in the illustration. The geometry is used only for movement, collision and target placement. The Arsenal replaces the rotating primitive studies with the game's own tower silhouettes against a separate workbench. The silhouette, level, specialization effect and thumbnail change together. The guide lets the visitor select an individual enemy. The Legacy section pairs one open topic with its artwork.

Use a native sticky opening and normal chapter anchors. Each animation frame reads the section bounds together, then updates the header, focus and dissolve. A 56 ms time constant eases the film camera. Large jumps skip the easing. No scroll hijacking or extra animation framework. More than 960 CSS pixels with sufficient reported memory and network quality gets the HD tier. Smaller screens, up to 4 GB reported device memory or reported 2G/3G get the lightweight tier.

WebCodecs decodes one group at a time. Keep at most two groups of eight decoded frames per active shot. Predict one group ahead or behind, discard superseded work, explicitly close frames and cancel fetches offscreen. A native video fallback coalesces requests while seeking. Save-Data, reduced motion and missing H.264 support use posters. Canvas 2D handles only dynamic battle sprites and effects above fixed map art. The battle stops ticking outside the viewport and when the document is hidden.

## Design and technical references

- [Ironhide's game presentation](https://www.ironhidegames.com/Games/kingdom-rush-alliance) and [Awwwards presentation](https://assets.awwwards.com/awards/gallery/2020/09/live-presentation-jonas-bruno.pdf) informed the focus on game art and early interaction.
- [Frontend design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) and [UI Anti Slop](https://github.com/victorbenazzi/ui-anti-slop-codex) informed the composition and screenshot review. No third-party game art was imported.
- [VideoDecoder](https://developer.mozilla.org/en-US/docs/Web/API/VideoDecoder), [animation performance](https://web.dev/articles/animations-and-performance), [ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) and [WebGL guidance](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) informed the native scheduling and rendering choices.
