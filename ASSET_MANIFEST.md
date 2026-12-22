# Cinematic assets

Approved Flow sources are identified by their original filename or unique suffix. The website ships only the optimized derivatives in `public/film/`. The original uploads remain in the owner's Library.

| MP4 | Source | Still |
| --- | --- | --- |
| 1 | e991655b.mp4 | Golden Alpine Castle and Waterfall |
| 2 | asdasfdsdfsdf.mp4 | Continuous bridge approach, shares the opening fallback |
| 3 | a13e9000.mp4 | First courtyard frames of the corrected 10-second take |
| 4 | d3a9197f.mp4 | Valley at 7.8 s |
| 5 | b9534e93.mp4 | Battle at 4 s |
| 6 | f6cc3297.mp4 | Sunlit Emerald Castle Valley |

The original game title was masked from `public/assets/ui/realm.webp` as `crest.webp`. The Play control and painted tower, region and enemy illustrations are the existing game assets. The level-one 3D studies in `src/models/miniature.ts` are made for this site. The footage illustrates the setting, not captured gameplay.

The 640×360 sources were lightly denoised, sharpened and color adjusted, then encoded for short seeks. No generated audio tracks are shipped. Reproduce each MP4 with FFmpeg, substituting the approved input and output filenames.

```sh
ffmpeg -i input.mp4 -an -vf 'fps=15,hqdn3d=1.1:0.8:2:1.5,unsharp=5:5:0.5:3:3:0,eq=contrast=1.035:saturation=1.08' -c:v libx264 -preset medium -threads 4 -crf 25 -g 12 -bf 2 -pix_fmt yuv420p -movflags +faststart output.mp4
```

For higher resolution replacements, retain the framing, update the poster and review the bridge cut and mobile crops. Check for a video-only stream with ffprobe.
