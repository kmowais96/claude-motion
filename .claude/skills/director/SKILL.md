---
name: director
description: Direct a short-form video (Reel, Short, animated explainer, remake) the way a film director would, before and while it is built. One idea, one world and hero object, a beat sheet that decides movement, light, camera, sound and type for every beat, then a measured review of the render. Use whenever you plan, script, build, remake or review a video, or when asked for something "directed", "cinematic", "a solid 10", "award-level" or "not cheap".
---

# Director

A model that is not told what to do fills every open choice with the safest average: centred subject, linear motion, flat light, no camera, no sound. A thousand safe guesses make one forgettable video. **Direction is deciding, on purpose, what every beat does in every lane, and making each decision serve one idea.** A longer prompt full of adjectives ("cinematic, 4k, epic, smooth") is not direction. Decisions are.

This skill is the chair above the craft skills. If the repo has them, `motion-design` holds easing and spring numbers, `sound-design` the sfx engine, `web-sims` the HTML capture pipeline and `review-loop` the render-and-look loop. This skill decides *what* they are used for.

## Kit

Paths are relative to this skill's folder. Copies live in `/mnt/project-files/director-skill/` and in `kmowais96/claude-motion` at `.claude/skills/director/`. Needs ffmpeg, numpy and Pillow.

| File | Use |
|---|---|
| `templates/treatment.md` | one-page treatment: steps 1 to 3 below |
| `templates/direction.template.json` | the beat sheet skeleton |
| `scripts/lint_direction.py direction.json` | finds undecided lanes, unreadable captions, a flat curve, motifs never paid off |
| `scripts/scan.py video.mp4 --direction direction.json` | measures the render: frame 0, hook density, dead air, cuts, brightest point, palette, loudness, silence beat, sound-picture sync, planned hits; writes `report.md`, `chart.png`, `sheet.jpg`, `hook.jpg` |
| `examples/koi-direction.json` | a whole directed reel written as a beat sheet (lints clean) |
| `examples/one-drop/` | a 20.6 s test reel built with this skill end to end: treatment, beat sheet, canvas page, capture, sound, scan report |
| `references/lanes.md` | the craft of each lane in depth, with canvas/Remotion techniques |
| `references/playbook.md` | where every rule comes from (Murch, Block, Thomas & Johnston, Hitchcock, Mamet, Lumet, Deakins, Chion, Thom, Pixar, platform data) |
| `references/koi-teardown.md` | the reference reel dissected beat by beat, with measurements |

## The method

1. **Find the film**: one sentence, one turn of feeling, one send (§1).
2. **Choose the world, the hero object and the contrast pair** (§2).
3. **Design the hook**: frame 0 to 2.5 s (§3).
4. **Write the beat sheet**: every beat times five lanes, with intensity. Lint it (§4).
5. **Build lane by lane** with the numbers in §5 and `references/lanes.md`.
6. **Measure, look, score, fix**: scan, sheets, rubric, repeat (§6).
7. **Deliver** with a director's report (§8).

No canvas or component code before steps 1 to 4 exist on disk as `treatment.md` and `direction.json`. When the brief leaves room for a check-in, show the treatment first. When it doesn't, carry on and put the treatment in the report.

## 1. Find the film

Write these in `treatment.md` before anything else:

- **The one sentence.** Sidney Lumet's question: what is this film *about*? Every later choice (colour, lens, sound, pace) is judged against it. 25 words at most. If it needs two sentences, it is two videos.
- **The turn.** The viewer starts feeling X and ends feeling Y. One turn per short.
- **The send.** Who would forward this, to whom, and the exact words they would type. Sends per reach is one of the three ranking signals Instagram's head has named, and the one that matters most for reaching people who don't follow you. No sendable message, no send.
- **The protagonist and the want** (Mamet). Even an explainer has one: the viewer with a problem, or an object that wants something. Every beat should move that want forward.
- **The proof.** The one thing on screen that proves the claim: a demonstration, a source card, a before and after. If a line only *says* something, find the picture that *shows* it.

## 2. World, hero object, contrast pair

- **One world** the whole film lives in: a pond, a desk at night, a paper map, a courtyard at dawn. Jumping between unrelated looks is what reads as assembled rather than directed.
- **One hero object** that carries the idea and changes state as the idea develops. The koi starts grey and still and earns colour and life. The lamp's oil runs low and it still burns at dawn. It must be concrete, drawable, visibly able to change, and familiar to this audience.
- **The contrast pair** (Bruce Block's contrast and affinity). Describe the *before* and the *after* in every lane. The koi reel's before: centred, upright, symmetric, flat orange, grey slab, unlit, silent. After: diagonal, S-curved, red and white with a contact shadow, a sun-glint key light, caustics, ripples, a sound bed with hits. The story is the journey from one state to the other. Put maximum contrast at the hero moment and keep calm passages alike (affinity).
- **Two to four motifs**: devices that come back and change meaning. In the koi reel the prompt pill appears four times (buzzwords, one line, the idea, the CTA), ripple rings mark every turn, and a four-lane timeline fills up as each lane is taught. Plant early, pay off late, and make the CTA the motif's final state.
- **One hero moment**, at 55 to 85% of the runtime. Spend everything there: the one hard cut, the biggest light change, the single impact, the one elastic spring, with a silence or a dip right before it.
- **A colour script.** One strip showing the colour and brightness of each act, before any build (Pixar works this way). Saturation follows emotion: it drains in loss and comes back with hope.

## 3. The hook (0 to 2.5 s)

- **Frame 0 is a finished picture** with the hook text already readable. Never black, never a fade-in, never a logo. Reels autoplay muted, and frame 0 is the first impression and the fallback thumbnail.
- Motion within 0.3 s, sound within 0.2 s, and at least 3 distinct visual events in the first 3 s.
- **Open mid-move.** Frame 0 can be the middle of a camera move or an action already under way. A still frame with one small mover fails the motion check: the One drop test measured motion at 1.03 s until its camera was already easing out on frame 0.
- **Hook line**: 9 words at most, second person, with one pain or curiosity word set as the payoff word.
- **Show the problem and the payoff at once** (split screen, before and after, a contradiction, a number that should not be true), then pay the visual promise off by about 2 to 3 s. The koi reel opens on a split of "one prompt" against "directed" and wipes to the directed side at 2.0 s.
- **It must work muted.** Captions carry the meaning, sound carries the feeling.

Patterns: before/after split · "It's not X. It's Y." · an impossible number · a question the picture half answers · open mid-action · the hero object in trouble.

## 4. The beat sheet (`direction.json`)

Copy `templates/direction.template.json`. The top level holds the film (idea, feel, send_to, world, hero_object, contrast, key_light, palette, fonts, motifs, hero_moment, sources, channel). Each beat holds `t`, `dur`, `act`, `intensity` (1 to 10), `vo`, `caption` (mark the payoff word with `*asterisks*`), `picture`, the five lanes `movement`, `light`, `camera`, `sound`, `type`, plus `transition`, optional `hits` (exact seconds where a sound must land on a visual event) and `hold: true` for a planned stillness.

**Write decisions, not adjectives.** "Ease-out 0.5 s, overshoot 5%, settles in 8 frames", not "smooth". "Key from top right, subject a stop brighter than the room", not "cinematic lighting". When nothing is the decision, say why: `"hold: let the recitation breathe"`, `"silence: bed cuts out under 'no weight'"`. An empty, `default` or `same` lane is a safe guess, and the linter rejects it.

Pacing numbers:

- Something new on screen every 1.5 to 3 s. Holds of 2.5 s or more are marked `hold: true` and still keep idle life (§5).
- Voiceover around 130 to 170 words a minute overall, in lines of 2 to 7 words, one idea per line.
- Captions: 2 lines at most, about 28 characters a line at 1080 px wide, at least 1 s on screen; at most 24 characters a second when they echo the voice and 15 when text stands alone.
- Intensity: the hook is 7 or more; there is at least one dip of 3 or more before the hero; the hero beat is the peak; resolve fast; the CTA takes 2.5 to 5 s.
- The hero must also be the biggest change on screen and in the mix. A busy middle (a time-lapse, a montage, light sweeping the whole frame) can out-shout it; the energy lane of `chart.png` shows it. The scan's felt curve measures energy, not tension, so a quiet, tense hook reads low there: explain it, don't inflate it.
- Hard cuts are punctuation. A continuous-world piece uses 0 to 3 cuts in 40 s, each with a reason (the koi reel has exactly one, plunging into darkness for "light"). A cut-based piece averages 1.5 to 3.5 s a shot, cuts on action, and starts each shot's focal point where the eye already is.

Run `python3 scripts/lint_direction.py direction.json`. Fix every ERROR. Fix or justify every WARN in the treatment.

## 5. The five lanes

Depth, techniques and code patterns are in `references/lanes.md`. The short form:

| Lane | Rules | Numbers | The cheap version |
|---|---|---|---|
| **Movement** | Ease anything that starts or stops. Anticipation before big actions, follow-through after. Organic paths arc. One primary mover at a time. Nothing is ever dead still. | Entrances 0.4–0.8 s, exits 0.5–0.7× the entrance. Anticipation: a counter-move of 10–20% of the action, lasting ⅓–½ of its time. Trailing parts lag 2–6 frames. Overshoot 3–8%. Stagger 0.05–0.09 s a word, 0.15–0.25 s an item. Idle breathing 1–2% at 0.2–0.4 Hz. | Linear moves, everything at once, the same duration everywhere, dead stops, frozen holds |
| **Light** | One motivated key light, same direction all film. The brightest spot is the focal point (squint test). Light changes with the story, driven by story state, not time. Contact shadows give weight. | Subject about a stop (2×) brighter than its surroundings at the focal moment. Text contrast at least 4.5:1. Contact shadow opacity 0.25–0.45, offset away from the key. Vignette 15–30%, grain 3–6%. Lights-out of 0.8–1.5 s before a reveal. | Flat even light, glow on everything, no shadows, highlights that disagree |
| **Camera** | Choose a lens and position per beat, even in 2D. Size in frame follows importance right now (Hitchcock). Moves need a motive. Depth from parallax and foreground framing. Compose on thirds and diagonals; centre only on purpose. | Push-in 3–8% over 2–5 s. Drift up to 6 px/s at 1080. Parallax speeds about 0.4 / 1 / 1.6. Safe zones at 1080×1920: top 14% (270 px), bottom 35% (670 px), sides 6%, and the right 21% of the lower 40% is the action rail. Cover text inside the centre 1080×1440 (the 3:4 grid crop). | A centred, static, symmetric subject; random zooms; preset spins and wipes |
| **Sound** | Designed with the picture, not after (Randy Thom). Hits weld to frames (Chion's synchresis). Weight comes from the low end. One planned silence. A bed under everything. One musical key. | Hits within ±1 frame. At most one accent every 1–3 s. Effects at least 6 dB under the voice, bed ducked 6–10 dB under speech. Master to −14 LUFS ±1 integrated, true peak at or under −1 dBTP. | Silence, digital silence at cuts, an effect on every motion, tones in clashing keys |
| **Type** | Setup line plain, payoff word in the accent italic. Captions live in one fixed zone. The key word acts out its meaning (light lights up, cheap glitches, 1,000 counts up). Three families at most. Sources as small mono footnotes. | One emphasised span per caption. Word reveals synced to the voice within ±2 frames. Exits faster than entrances. Caption zone at 15–30% of the height, under the top UI band. Body captions at least 44 px at 1080 wide, hero words 64–96 px. | Centred paragraphs, several emphasis colours, all caps everywhere, text that says what the picture should show |

Five devices that make it feel designed rather than generated:

1. **Teach by subtraction.** Show what a lane does by removing it: lights out before the light, the sound bed cut under "no weight".
2. **Demonstrate the claim in the same frame.** An easing curve while the koi eases, a ripple ring while it winds up, a source card while the source is quoted.
3. **A progress device.** The koi reel's four-lane timeline fills as each lane is taught, so the viewer always knows where they are and what is left.
4. **Callbacks.** The grey koi that the tile grid collapses into echoes the cheap fish of the hook. Plant an image and bring it back changed.
5. **Juxtaposition** (Mamet, Kuleshov). Meaning comes from two plain images placed side by side or one after another, not from narration on top of one.

## 6. Review like a director

You cannot watch the film, so measure it and look at frames.

1. Render a draft.
2. `python3 scripts/scan.py draft.mp4 --direction direction.json`. Read `report.md`, then open `chart.png`, `sheet.jpg` and `hook.jpg`. Every FAIL gets fixed. Every WARN gets fixed or explained.
3. **Squint pass**: on the sheet, where does the eye land in each tile? It should be the subject or the payoff word. **Phone pass**: shrink a tile to 360 px wide; the key words must still read.
4. **Safe-guess audit**: list every element still on a default (linear ease, centred static subject, flat light, uniform timing, silent cut, default font). Each one is a defect.
5. Score the rubric. Fix the lowest score first. When fixes conflict, protect them in Walter Murch's order: emotion, then story, then rhythm, then eye-trace, then the flat plane of the screen, then 3D space.
6. Repeat until every rubric line is 8 or more and the scan shows no FAIL. Never report a fix you have not re-rendered and looked at.

| Rubric | A 10 | A 5 |
|---|---|---|
| Idea | one sentence, every beat serves it | a topic, not a point |
| Hook | frame 0 is a full statement; payoff by 2–3 s | fades in; the point arrives at 5 s |
| World and metaphor | one world, a hero object that changes state | stock images strung together |
| Movement | anticipation, follow-through, one lead mover, nothing frozen | linear tweens, all at once |
| Light | one key, one bright spot, light turns with the story | flat, even, glows everywhere |
| Camera and composition | size follows importance, motivated moves, safe zones | centred and static, or random zooms |
| Sound | hits on frames, one silence, a bed, mastered | silent stretches or wall-to-wall effects |
| Type | setup plus payoff word, fixed zone, readable on a phone | paragraphs, several accent colours |
| Rhythm | intensity rises, dips, peaks at the hero, resolves | monotone, or everything at 10 |
| Send and CTA | an obvious person to send it to; CTA is a motif's last state | "follow for more" pasted on |

**Voice plus effects** (learned on the One drop voice cut, `examples/one-drop/README.md`):

- Give every designed hit its own air: at least 0.15 s clear of a word on both sides. A drip wedged into an 80 ms gap between two words fuses with them and nobody hears it. Cut the take into lines and move the line, not the hit.
- Place each effect on the first frame that draws the event (`ceil(t * fps) / fps`), not on the physical time between frames. Sound slightly late reads as real; sound early reads as wrong.
- Check each stock or generated effect's spectrum. An impact that lives under 400 Hz disappears on a phone speaker: stack a take with 1–3 kHz content (splash, bubble, click) on the same transient.
- Short hits (drips, ticks, impacts) need peaks within 0 to 4 dB of the voice's peaks to read as events at all; being short, their loudness still sits well over 6 dB under the voice. The bed sits 18–24 dB under the voice and ducks 6 dB more while it speaks. Ride a line in a hush 3 dB down so the hit after it is the loudest thing in the beat.

`scan.py` cannot judge meaning, taste, whether a line lands, Arabic correctness or how the voice sounds. Say plainly what you could not check, and where (for example: "listen at 0:15, a cut sits there").

## 7. House rules: The Tazkiyyah Guide

These apply to every video for this channel. Put `"channel": "tazkiyyah"` in `direction.json` so the linter checks them.

- **Audience**: English-speaking Muslim youth, about 15 to 35. Format: 1080×1920, 30 fps, captions inside the safe zones, cover readable inside the 3:4 crop.
- **Adab**: never depict a Prophet ﷺ or a Companion: no faces, no figures, no silhouettes standing in for them. Tell their stories through objects, places, light and empty space. Honorifics spoken and written (ﷺ, رضي الله عنه/عنها). Gentle wording around death.
- **Sources**: every Quran verse, hadith or scholar's line on screen carries its reference (collection, number, grading where it applies) and is listed in `sources` and in `script-and-sources.md`. Arabic must be checked against a real text, never retyped from memory.
- **Sound**: no musical instruments by default. Use voice, recitation, foley, ambience and silence; a vocal-only nasheed bed only when the user asks for one. Nothing is laid over Quran recitation.
- **Originality**: remakes of other people's clips must be transformed (your own visuals, your own words and structure) and credit the original speaker or creator. Since 30 April 2026 Instagram stops recommending accounts that mostly repost unoriginal content to non-followers.
- **End card**: @TheTazkiyyahGuide.
- **Pipeline**: one HTML page per video with a pure `window.render(t)`, `window.READY` and `window.DUR`, captured by `capture.cjs`; `sound.py` builds the mix; ffmpeg muxes. Let the page publish its own event list (`window.CUES`, written out by `node capture.cjs cues cues.json`) and have `sound.py` read it, so generated events such as a time-lapse land on the frames that drew them. Keep `direction.json` next to `index.html`, wrap it as `direction.js` (`window.D = {...}`, because a `file://` page cannot fetch) and read every beat time from it, so picture, `sound.py` and `scan.py` share one clock.

## 8. Deliver

Report to the user, in this order:

1. The one sentence and the hero moment (time and what happens).
2. What the scan measured on the final file (the PASS/WARN/FAIL table, condensed).
3. Rubric scores, with the reason for anything under 9.
4. What changed in the last pass.
5. What you could not check, with timestamps.

Attach the video, the cover, `script-and-sources.md` and `direction.json`.

## Why it looks cheap

- Everything moves at once, for the same duration, on linear curves.
- The subject sits dead centre, upright and symmetric, with a locked camera (unless that stillness is the point).
- Flat light: no key direction, no contact shadow, no single bright spot.
- Generic gradient backgrounds, glow on everything, more than one accent colour.
- Text that explains what the picture should be showing.
- Adjectives (cinematic, epic, smooth) in place of decisions.
- Cuts without motivation, and preset transitions not tied to an object on screen.
- Silent frames, digital silence at cuts, an effect on every motion, effects in clashing keys.
- A hook that starts with a fade from black, a logo, a greeting or a title card.
- A call to action unrelated to the story.
