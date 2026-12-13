# BookReel: one command from a script to a finished Reel

A vertical 1080×1920, 30 fps template for narrated book Reels: stills that move,
word-by-word captions on cream paper labels, one line of Arabic, an end card and a cover.

```bash
python3 scripts/bookreel.py <reel-folder> --draft   # half size, about a minute
python3 scripts/bookreel.py <reel-folder>           # final mp4 + cover, copied back into the folder
python3 scripts/bookreel.py <reel-folder> --prepare # only write the timeline, then `npm run studio`
```

Needs Node 20+, Python 3 and ffmpeg. Stills are found under `$BOOKREEL_STILLS`
(or `--stills`) as `batch-NN/MM-*.png` for a pick written `NN-MM`.

## The Reel folder

| File | What it is |
|---|---|
| `day.json` | number, page, hook, action, scenes |
| `words.json` | `{"duration": 38.35, "words": [["There's", 0.0], ["a", 0.24], …]}`: every spoken word and its start time, from any speech-to-text with word timestamps |
| narration audio | the path in `day.json` → `narration` |

Each scene in `day.json`:

```json
{"still": "02-12", "y": 800,
 "arabic": {"kind": "ayah", "text": "…", "ref": "AL-BAQARAH 2:187", "y": 500, "at": "so"},
 "text": "Allah says: / so now, be with your wives / and *seek* what Allah has *written for you.*"}
```

- `text` is the narration for that picture, word for word. `/` starts a new caption card, `*…*` makes big gold words, `_…_` puts a red squiggle under them.
- An honorific can be shown in Arabic while the voice says it aloud: write `ﷺ` or `رضي~الله~عنه` (`~` keeps the words on one card) and leave the transliteration out of `text`; it appears with the word before it.
- `y` is the centre of the caption card (safe area is 270–1500). Pick it so the card misses the subject of the still.
- `arabic` is optional: `kind` is `ayah` (Amiri Quran, in brackets) or `his` (the author's words, Amiri Bold); `at` is the spoken word it appears on.
  A long line can set `size` (font px, default 58 for an ayah, 72 otherwise) so it fits the 960 px card on one line.
- `lights` (optional) puts moving points of light on a drawn perspective bridge (B29): a list of
  `{"kind": "sun"|"star"|"lamp"|"flicker", "d": metres from the camera, "v": metres a second away, "lat", "h", "scale", "every", "at": word}`.
  Each appears on its `at` word. The still must be drawn with the camera in `view` (`{"hor": horizon y, "camH": metres}`);
  the geometry is in `BridgeLights.tsx`. A light faster than 10 m/s draws a streak.
  `"snag": d, "hold": s` catches a moving light at `d` metres and holds it there, shaking and dimmed, for `s` seconds before it
  goes on (B30's hooks); `"out": word` makes a light sputter out for good on that word.
- `"hook": true` on the first scene shows the on-screen hook instead of captions, readable from frame 0.
- `"turn": true` marks the scene where the answer lands and the sound swells. With `"badge": true` at the top of `day.json` a gold "?" sits next to the tag until the turn; it is off by default (Reel 01 used it, later Reels do not).

Every time in the video comes from `words.json`. The build stops with a clear message if a scene's text does not match the narration.

## What the build does

1. Aligns scene text to the spoken words and writes `public/bookreel/<id>/timeline.json` (also the props for `BookReel` and `BookCover`).
2. Renders the sound bed (`sfx/cues/bookreel.py`: air on cuts, one low swell at the turn, room tone; no instruments, no bells), mixes it under the narration and sets the whole mix to −14 LUFS.
3. Renders the picture, muxes, renders the cover.

Palette, fonts and the safe area live in `theme.ts`.
