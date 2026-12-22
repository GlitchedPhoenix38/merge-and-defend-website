# Website assets

## Films

The owner's approved archive contains Scene 1 through Scene 6. The originals and private high-bitrate masters stay outside this repository. [Restoration](RESTORATION.md) records sizes, sampling and regeneration.

| Shot | Purpose | Poster in public/film |
| --- | --- | --- |
| 1 | Approach | 1.webp, original golden valley |
| 2 | Bridge and gate | 2.webp, restored opening frame used behind training |
| 3 | Courtyard | 3.webp |
| 4 | Atlas reveal | 4.webp |
| 5 | Defenses | 5.webp |
| 6 | Sunset | 6.webp |

Each shot has a silent full HD MP4 in `public/film/` and a 640×360 copy in `public/film/mobile/`. Both are 24 fps H.264. Use a single contiguous video track, one mdat, fast-start metadata, eight-frame closed GOPs, no B frames, 192 samples (240 for shot 3). The custom reader checks that layout and falls back to native video. The cinematic shots depict the setting. The playable board runs separately.

## Artwork and sound

- The site's game crest in `public/film/crest.webp` comes from the realm title. `public/assets/ui/` contains the original crown, Play control, mode and market illustrations, medal and relic frame.
- The existing painted assets in `public/assets/towers/` cover eight families with 40 base and 48 specialized forms. The class and path names follow the game catalog. The **empty workshop backdrop** at `public/assets/arsenal/workbench.webp` was generated for this site. The tower and all readable controls are separate layers.
- `public/assets/art/` contains the four original region paintings. The battle uses the forest's 880 × 443 coordinate system. The keep, open gate, closed gate and pad in `public/assets/battle/` are copies of fort3, gate, closed and pad from the owner's game public/royal directory. Build targets and enemies are positioned in those same map coordinates. `public/assets/creatures/` holds the original 5 bosses, 6 regional creatures and 8 ordinary enemies.
- Cinzel and Source Sans 3 ship locally through Fontsource. See `public/fonts-licenses.txt` for the OFL notices.
- `src/core/audio.ts` creates filtered noise on demand. No music, tonal notification samples, instruments, singing or Flow audio.
