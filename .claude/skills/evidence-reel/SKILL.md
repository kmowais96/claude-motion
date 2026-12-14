---
name: evidence-reel
description: Make a vertical Islamic reminder reel (Instagram Reels, Threads, Facebook) where every claim carries an on-screen evidence grade — Qur'an, sahih hadith, weak, fabricated — from a script to a posted-ready mp4, cover, caption and posting plan. Use when the user gives a reel script with hadith/ayat, asks for a Tazkiyyah-style reminder video, or wants another reel in the Jahannam reel's style.
---

# Evidence reel

A 9:16 reel built from code: a persistent **grade bar** (four pills — QUR'AN · SAHIH · WEAK · FABRICATED — the current one lit, its exact source underneath), big kinetic captions for sound-off viewers, one procedural visual per claim, a calm documentary voice, and fire-and-air sound design with **no music**. The reference piece is `reels/jahannam/` (88.6 s full cut, 66 s "authentic only" cut).

Read `motion-design`, `review-loop` and `sound-design` too; this skill adds the reel-specific rules on top.

## 0. Sourcing rules (non-negotiable)

The grade bar is the channel's credibility. A wrong grade is worse than no video.

- Never invent, paraphrase into quotes, or "improve" an ayah or hadith. Arabic on screen is copied from the user's script or a mushaf/hadith edition, never typed from memory unless you are certain, and flagged for the user to check either way.
- Every scene has `grade` and `src` (collection + number, or sūrah:āyah). Show numbers only when you're confident; otherwise the collection name alone and a note to the user.
- Grades follow the scholar the user names. Where gradings genuinely differ (e.g. a narration weak in Aḥmad's chain but ḥasan via Ibn Ḥibbān per al-Albānī), say "weak or disputed" on screen and tell the user — don't silently pick one.
- Weak/fabricated material is drawn differently from authentic material: dashed amber "ghost" outlines and a REPORTED ONLY stamp for weak, a struck-through forwarded message and a red FABRICATED stamp for fabricated. Authentic claims are solid.
- Before posting, the user verifies every reference on sunnah.com / quran.com. List them in your report.

## 1. Files

```
reels/<name>/script.json      the source of truth: lines, grades, sources, captions, marks
reels/<name>/vo/*.mp3         one voice clip per scene (ElevenLabs, or the user's own recording)
reels/<name>/timeline*.json   written by reel-prep — absolute seconds, never edit by hand
sfx/cues/<name>.py            sound: voice + fire bed + hits, all times from the timeline
src/reel/                     the engine: Reel.tsx (grade bar, captions, backdrop, outro),
                              visuals.tsx (scene visuals by key), Cover.tsx, theme.ts (palette R, fonts RF)
src/Root.tsx                  register Reel-<name>, Reel-<name>-short, Cover-<name>
```

`script.json` scene fields: `id`, `vo`, `visual` (a key in `VISUALS`), `grade` (`quran|sahih|weak|fabricated`), `src`, optional `arabic`/`arabic2`, `optional: true` (dropped from the short cut), `say` (the TTS prompt, with phonetic spellings: *Zaqqoom*, *Allaahumma ajirnee minan-naar*), `captions` as `[secondsInClip, "text with *accent* words"]`, and `marks` (named moments in clip seconds that visuals and sound hang off). Top level: `tempo` (VO speed-up, 1.12 = tighter without sounding rushed), `gap` between lines, `lead`, `outro` hold, `cta`, `caption`.

## 2. Workflow

1. **Script check.** Read every claim against §0. Report problems before spending credits.
2. **Voice.** One clip per scene. Default voice: ElevenLabs *Steven – Deep Documentary Narrator* (`VMCgCMbBs53ElBxVD4VB`), model `eleven_v4`, one take each, a short direction tag (`[calm, measured]`, `[warm, gentle]` for the close). Say ﷺ as "peace be upon him". The generation returns word timestamps: use them for caption and mark times. Save clips as `reels/<name>/vo/vNN.mp3`.
3. **Prep.** `node scripts/reel-prep.mjs <name>` → tempo-adjusted WAVs + `timeline.json` + `timeline.short.json`.
4. **Visuals.** Reuse a key from `VISUALS` or add one: a component `({s, t, frame})` that reads only `s.start`, `s.end`, `s.marks.*`. One focal point, inside the stage (y ≈ 400–1200). Springs via `rsp` (30 fps), never lib's `sp` directly.
5. **Register** the compositions in `src/Root.tsx` (import the two timelines, cast `as unknown as Timeline`).
6. **Review loop.** `node scripts/reel-build.mjs <name> --draft`, then `node scripts/sheet.mjs --video out/<name>-draft.mp4 --every 2.5 --cols 6 --size 300`. Look at every sheet: grade pill matches the claim on screen, nothing in the IG safe zones, no caption clipped, text holds long enough.
7. **Sound.** Copy `sfx/cues/jahannam.py`. Voice at 0.92, the `rumble` + `crackle` bed at ~0.05 ducked under voice, one `impact` (the myth-bust stamp) as the hero hit. Bed fades to silence at dawn. No `pad()`, no melodic instruments: much of this audience avoids music, and silence-plus-voice reads as more sincere.
8. **Build.** `node scripts/reel-build.mjs <name>` (and `--short`). Output `out/<name>.mp4`, `out/<name>-cover.png`, a loudness report (−14 LUFS, true peak ≤ −1 dBTP).
9. **Deliver** the mp4s, cover, caption, hashtags, posting plan (§4), and the reference list to verify.

## 3. Layout (1080×1920)

| Zone | y | What |
|---|---|---|
| IG top chrome | 0–140 | nothing |
| Grade bar | 150–340 | brand kicker, four pills (26 px mono), source line (33 px) |
| Stage | 400–1200 | the scene visual, Arabic ayah at ~420 |
| Captions | 1240–1500 | Cormorant Garamond 600, 84 px, one phrase at a time, accent words ember italic |
| IG bottom chrome | 1500–1920 | nothing that matters (username, caption, audio row) |

Keep 60 px side margins; the right ~120 px sits under the like/comment/share column. Cover: everything that must read inside the centre 1080×1440 (the 3:4 profile-grid crop).

## 4. Instagram / Threads / Facebook playbook

What the reel is built to win. Adam Mosseri has reportedly named watch time, likes per reach and sends per reach as the top Reels signals, with saves close behind; specific weightings come from marketing blogs, so treat them as estimates:

- **Frame 0 is the hook**, already on screen, no fade-in: the first caption is visible at frame 0 and the voice starts by 0.35 s. A question plus a concrete, surprising image ("the *lightest* punishment").
- **A number on screen every few seconds** (×70, 70,000 × 70,000, YEAR 01→70, 3×). Numbers stop the scroll and get screenshotted.
- **The grade bar is the share reason.** People send what makes them look careful. "Sorted by evidence" and the myth-bust are the parts people forward to the friend who shared the fake story.
- **End on an action, not a summary:** say the du'a now, three beads that fill as you say it, then "Share this so someone else says it too" — a send prompt with a reason (the reward of the person who repeats it).
- **Loop:** the last frame (dawn, du'a) sits well before a replay; don't add an end card that kills the loop.
- **Length:** the full cut is ~89 s. Post the full cut on Instagram and Facebook; if three-second hold or completion looks weak after 24–48 h, post the 66 s authentic-only cut as a fresh reel a week later rather than re-uploading.
- **Caption:** first line repeats the hook as a question; the grade legend; the du'a in transliteration; sources. 3–5 specific hashtags, no tag-stuffing. Add alt text.
- **Posting:** cover from `Cover-<name>`; share to the main grid; cross-post to Facebook Reels; on Threads post the mp4 with a one-line question ("Which of these had you heard as hadith?") to drive replies. Reply to early comments in the first hour; pin a comment with the full reference list.
- **Audio:** keep the original audio (voice + sound). No trending music track.

## 5. Running it on your own computer

Requirements: Node 20+, Python 3, ffmpeg, a Chromium (Remotion downloads one if none is found; set `REMOTION_BROWSER` to use your own).

```bash
npm install
node scripts/reel-build.mjs jahannam          # → out/jahannam.mp4 + cover
node scripts/reel-build.mjs jahannam --short  # → out/jahannam-short.mp4
npm run studio                                # live preview, scrub any frame
```

To voice a new reel without Claude: record or generate one clip per scene into `reels/<name>/vo/`, fill the caption times from any word-timestamp tool, then run the build.

## 6. Carousels (same sourcing rules)

`node scripts/sketch-carousel.mjs <name>` renders `carousels/<name>/sketch.json` into 1080×1350 PNGs in `carousels/<name>/sketch/`: one hand-drawn metaphor per slide (roughjs ink on white, one yellow accent, Kalam lettering, faceless stick figures only, never a depiction of the Prophet ﷺ or a Companion). Scenes are functions in the script; add one per new idea.

- One idea per slide: a headline of at most ~8 words, one drawing, one short quote with its source and grade underneath. If a slide needs a paragraph, split it or cut it.
- Slide 1 is the promise, slide 2 is a second hook (Instagram re-shows it), the last two are a save-worthy checklist and a send/du'a CTA.
- Avoid the generated-design defaults (all-caps eyebrows, mono labels, `·` meta, one accented word, glows, 01/02 markers on unordered lists): see the `avoid-ai-design` catalog.
- `scripts/carousel.mjs` is an alternative paper-cut renderer (flat colour grounds from `slides.json`).
- Write `POST.md` with the reference table, caption, pinned comment and alt text.
