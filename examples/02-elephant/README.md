# 02 · The Elephant Brief

80 s · 1080×1920 · 30 fps · stereo, −14 LUFS · source: [`src/elephant/ElephantVideo.tsx`](../../src/elephant/ElephantVideo.tsx), timeline [`timelines/elephant.json`](../../timelines/elephant.json)

An Islamic short explainer: the elephant as a design brief with four rules (silent feet, a boneless trunk, skin that cools itself, a nose and memory that find water), ending on Surah Luqman 31:11 — "This is the creation of Allah. So show Me what those besides Him have created."

## Prompt

The agent got a reference short (an animal "can you build this?" explainer) and:

> Need you to build this for my audience. Islamic touch.

Choices made in a follow-up: elephant, English, AI narration (ElevenLabs), ayah as on-screen text only. Revisions: open on Surah Al-Fil ("the Elephant", chapter 105) as a hook; redraw the trunk-and-leaf shot, whose first version had a spanner-shaped tip; match the reference's bright sky/savanna colours; the first, code-drawn art was rejected as flat, so the frames were regenerated as illustrations.

## Pipeline

1. Narration: ElevenLabs, the opening line (`public/voice-intro.mp3`) then 0.4 s of silence and the main take (`public/voice.mp3`); the whole timeline starts the main take at 9.6 s (voice "Magellan – Deep Documentary Narrator"), transcribed with word timings → `public/elephant-words.json`. Captions and beats are driven from those timings.
2. Art: 11 illustrations generated in Canva (one per beat), exported at 1080×1920 → `public/elephant/shot01..11.png`.
3. Picture: `npx remotion render ElephantBrief out/elephant-silent.mp4`.
4. Sound: effects only, no music — `python3 -m sfx sfx/cues/elephant.py` → `public/elephant-sfx.wav`. The voice is compressed (`public/voice-proc.wav`), mixed with the effects 8 dB down, and loudness-normalised to −14 LUFS / −1.5 dBTP with a two-pass `loudnorm` → `public/elephant.wav`.
5. Mux: `ffmpeg -i out/elephant-silent.mp4 -i public/elephant.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart -shortest out/elephant.mp4`.
