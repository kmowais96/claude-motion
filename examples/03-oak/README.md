# 03 · The Oak and the Fly

7:11 · 1920×1080 · 30 fps · stereo, −14 LUFS · source: [`src/oak/OakVideo.tsx`](../../src/oak/OakVideo.tsx), timeline [`timelines/oak.json`](../../timelines/oak.json)

An illustrated version of a story told by Shaikh Mirza Yawar Baig in his talk *10 Lessons From My Life* (9:41.6 – 16:46.9): an oak forest in Maine, the tall ships oak made possible, and a tiny fly whose egg makes the oak's terminal bud stop growing and wrap it in leaves — "He makes something as massive as the oak subservient to the needs of the egg of a fly."

## Prompt

> From 9:50, Shaikh Yawar Baig talks about the oak and stuff.. make a video for the audio and let it run for the length till the complete story is finished. Let me know how long would it be.

Choices made in a follow-up: the full story (7:05 of audio), landscape 16:9. Revision: "Give it a more detailed description based on your understanding of the complete clip" — the first set of illustrations was replaced with one prompted per story beat from the full transcript.

## Pipeline

1. Transcript: `faster-whisper` (`medium.en`, beam 5) over the clip → word timings, hand-corrected (Allah Subhanahu wa Ta'ala, Rabb, tall ship) → `public/oak-words.json`. The Urdu aside (≈4:14–4:23 into the clip) is not captioned; a "(speaking in Urdu)" tag sits there instead.
2. Art: 42 illustrations, one per beat, prompts in [`shots.py`](shots.py) with the clip time each one starts at. Generated in Canva, exported at 1920×1080 → `public/oak/shot01..42.jpg`. People appear only from behind or turned away; no faces.
3. Picture: `npx remotion render OakStory out/oak-silent.mp4`.
4. Sound: the talk's own audio, no music or effects. Cut 581.6–1007.0 s, high-pass 70 Hz, two-pass `loudnorm` to −14 LUFS, then a 4× oversampled limiter → `public/oak.wav` (−2.9 dBTP).
5. Mux: `ffmpeg -i out/oak-silent.mp4 -i public/oak.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart -shortest out/oak.mp4`.
