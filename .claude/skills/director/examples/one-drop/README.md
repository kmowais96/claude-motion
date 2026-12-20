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

## The voice cut (`voice/`)

The same film, re-made with an ElevenLabs voiceover (Jerry B., eleven_v4) and ElevenLabs sound effects, 25.3 s. The picture is retimed to the voice: `build_voice.py` cuts the take into lines and places each one where the beat sheet wants it, and writes `vo.json`, whose word times drive the captions. `sound_el.py` lays the room tone, drips, rush and hero plunk on the frames `cues.json` lists.

```bash
cd voice
mkdir -p out && cp -r ../fonts .                          # the same four fonts
node -e "const f=require('fs');f.writeFileSync('direction.js','window.D='+f.readFileSync('direction.json'))"
python3 build_voice.py                                    # out/voice.wav, vo.json, vo.js
node capture.cjs cues cues.json
node capture.cjs video out/one-drop-silent.mp4
python3 sound_el.py                                       # out/one-drop-el.wav
ffmpeg -y -i out/one-drop-silent.mp4 -i out/one-drop-el.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart -shortest out/one-drop.mp4
python3 ../../../scripts/scan.py out/one-drop.mp4 --direction direction.json
```

| First mix | Fix | Final |
|---|---|---|
| Drips wedged into 80 ms gaps between words ("does·nothing", "every·day"); the hook drip never registered as an onset | lines cut and moved so each drip has 0.15 s or more of air; the "every day" drips moved after the line | 7 of 7 planned hits land |
| Hero plunk was all 80–400 Hz: big on headphones, gone on a phone | a second take with 1–3 kHz splash stacked on the same transient, compressed for body, 3 s cave tail; the line before it ridden 3 dB down | the plunk peaks about 7 dB over the voice around it |
| Drips 18 dB under the voice | short hits peak 0–4 dB under the voice's peaks | |
| `scan.py` reported every onset ~48 ms early (window lag) | fixed in `scan.py` | |
| Sound placed between frames | each effect on the first frame that draws it | |

Final scan: all PASS but synchresis, a WARN at lift 1.0: with a voice over most of the film, strong onsets are mostly syllables and most counted frame changes are captions riding them. The hero hit welds to its frame exactly. The linter warns the hero sits at 48% of the runtime; the hadith needs the 8 s after it.
