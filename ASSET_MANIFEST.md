# Website assets

## Cinematic artwork

The live journey uses only the game's owned artwork. `public/assets/ui/realm.webp` supplies the opening and finale; the four region paintings supply the campaign transition; tower sprites supply the Arsenal composition; and the forest painting supplies training and defense. CSS transforms create the camera movement without synthesizing or decoding video frames.

The previous 360p generated-film derivatives were removed from `public/film/` because upscaling did not restore real detail and the source contained generator provenance concerns. [Restoration](RESTORATION.md) is retained only as a historical record of that rejected pipeline.

## Artwork and sound

- `public/assets/ui/realm.webp` contains the original realm title artwork. `public/assets/ui/` also contains the crown, Play control, mode and market illustrations, medal and relic frame.
- The existing painted assets in `public/assets/towers/` cover eight families with 40 base and 48 specialized forms. The class and path names follow the game catalog. The **empty workshop backdrop** at `public/assets/arsenal/workbench.webp` was generated for this site. The tower and all readable controls are separate layers.
- `public/assets/art/` contains the four original region paintings. The battle uses the forest's 880 × 443 coordinate system. The keep, open gate, closed gate and pad in `public/assets/battle/` are copies of fort3, gate, closed and pad from the owner's game public/royal directory. Build targets and enemies are positioned in those same map coordinates. `public/assets/creatures/` holds the original 5 bosses, 6 regional creatures and 8 ordinary enemies.
- Cinzel and Source Sans 3 ship locally through Fontsource. See `public/fonts-licenses.txt` for the OFL notices.
- `src/core/audio.ts` creates filtered noise on demand. No music, tonal notification samples, instruments, singing or Flow audio.
