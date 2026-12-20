# One drop: the director skill's test piece

A 20.6 s, 1080×1920, 30 fps reel for The Tazkiyyah Guide, built with this skill from treatment to scan. `treatment.md` and `direction.json` came first; `index.html` reads every time and colour from `direction.json`.

## Build

```bash
node -e "const f=require('fs');f.writeFileSync('direction.js','window.D='+f.readFileSync('direction.json'))"
mkdir -p out
node capture.cjs stills 0,1,11.5,20.5 out/stills     # look before you render
node capture.cjs video out/one-drop-silent.mp4       # about 1 minute
node capture.cjs cues cues.json                      # the page's own event list, for the sound
python3 sound.py                                     # out/one-drop.wav, -14 LUFS, true peak <= -1 dBTP
ffmpeg -y -i out/one-drop-silent.mp4 -i out/one-drop.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart -shortest out/one-drop.mp4
python3 ../../scripts/scan.py out/one-drop.mp4 --direction direction.json
```

Needs Node with Playwright and a Chromium, Python 3 with numpy, and ffmpeg. Fonts go in `fonts/` (not committed): `Inter-SemiBold.otf`, `eb-garamond-latin-600-italic.woff2`, `DejaVuSansMono.ttf`, `amiri-arabic-400-normal.woff2` (all open licences; the same files are in the Tazkiyyah project folders).

## What the scan caught, and the fixes

| First draft | Fix | Final |
|---|---|---|
| Motion started at 1.03 s (only a small drop moved) | the camera starts tight and high and is already easing out on frame 0 | motion at 0.0 s, 5 events in 3 s |
| Light sweeps in the time-lapse were the biggest change in the film, bigger than the hero | sweeps dimmed and smeared sooner; wider bloom and a camera kick on the hit | felt intensity r 0.01 to 0.38 |
| The silence started 0.8 s late: the cave reverb kept ringing | reverb return gated with the bed on the same frame | silence 9.55 to 11.75 s |
| Payoff words glued to the setup, a one-word last line | payoff on its own line; balanced wrapping | |

Final scan: every check PASS. −14.3 LUFS, −1.0 dBTP, 7 of 7 planned hits landed, synchresis lift 2.2.
