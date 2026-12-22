# Release checks

Local release build, 23 December 2026. The tests used headless browser engines and emulated viewports. Physical iOS and Android devices, external trackpads and sustained high-refresh displays remain untested.

## Interaction checks

Chromium 158, Firefox 153 and WebKit 26.5. At 320×568, 360×800, 390×844, 430×932, 768×1024, 844×390, 1366×768, 1440×900 and 1920×1080 the document and chapters fit horizontally. Checked the five pad centers against their hit targets. Reviewed every section visually at desktop and narrow portrait width. Tested touch selection, level-five tutorial, specialization, atlas, creature and legacy controls, trailer start and exit, resets and reduced motion. The Firefox audio context remained suspended in this headless setup. A timeout now gives explicit unavailable feedback. Chromium and WebKit toggled sound successfully.

Additional Chromium checks covered all 88 tower forms, dragging and keyboard merges, every trailer transition using accelerated end seeks, native video fallback, unsupported H.264, Save-Data, no WebGL, two full traversals of both delivery tiers, victory with five upgraded towers, defeat with one basic Archer and replay. At most two journey canvases coexisted during the traversal. This checks release behavior, not a long-session memory profile.

## Motion and load

On local Chromium, scroll from 0 to 46% of the sticky opening's travel and back over five seconds using animation frames. Disable CSS smooth scrolling for this drive. Instrument native requestVideoFrameCallback and seeked, Canvas 2D drawImage on the film canvases, and VideoDecoder.decode. Test a production build of each version through Vite preview.

| Observation | 3442bc9 | Overhaul |
| --- | ---: | ---: |
| Source frames per second on site | 15 | 24 |
| Completed seeks | 209 | 0 |
| Native video presentation callbacks | 203 | Not used |
| Film canvas draws | Not used | 280 |
| Browser-reported decoded video frames / submitted decoder packets | 1,905 | 368 |
| Animation frame callbacks | 301 | 291 |
| 95th percentile interval | 16.7 ms | 16.8 ms |
| Intervals over 25 ms | 0 | 6 |

The new path delivers more camera updates with substantially less repeated decoding. A draw submission is not proof of a displayed frame. UI cadence fell slightly to about 58 fps in this run. The old video counter reported zero dropped frames. WebCodecs has no equivalent compositor drop count here. Neither measurement establishes a guarantee for another device.

An unthrottled local Chromium pass observed LCP 208 ms, cumulative unexpected layout shifts 0.00064 and a longest observed interaction event duration of 96 ms. No MP4 was requested on initial load. This is a lab sample. Event duration is not field INP. No field data or production percentile claims.

## Production review and follow-up

Vercel deployed `2edc34b` from main. Chromium checked the public URL at 1366×768 and 390×844 including trailer controls, sound state, forward and reverse travel, merging, tower paths, region selection, placements, reset, creature and legacy selection. No broken images in those checks. All 37 sampled production files matched the local build byte for byte, including HTML, JS, CSS, fonts, all twelve videos, posters and new art. The game link returned HTTP 200.

Public Chromium over the runner's proxy recorded LCP 6.05 seconds, CLS 0.014 and longest observed interaction event 128 ms. Separate cold requests showed 8.86–9.50 seconds waiting for the first HTML byte and 316–412 ms from first byte to LCP. The 2.5-second target was missed in those runs. Recheck on a normal connection before attributing the wait to hosting or the network. No field INP was measured.

The follow-up prioritizes the valley and title, reserves image dimensions and defers six sections' background images until they approach the viewport. Opening resources fell to about 545 kB excluding HTML on the local preview. A subsequent local Chromium sample recorded LCP 140 ms and CLS 0.00125. Longest interaction event in that run reached 200 ms. The fallback when audio output is unavailable was exercised separately in Firefox along with the rest of the chapter controls.
