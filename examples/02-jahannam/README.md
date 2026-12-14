# 02 · What does Jahannam actually look like?

89 s (full) / 66 s (authentic only) · 1080×1920 · 30 fps · voice + procedural sound, no music, −14 LUFS · source: [`reels/jahannam/`](../../reels/jahannam/), engine [`src/reel/`](../../src/reel/), skill [`evidence-reel`](../../.claude/skills/evidence-reel/SKILL.md)

An Instagram Reel for a Tazkiyah page. Every claim about the Fire is shown with its evidence grade (Qur'an, sahih, weak or fabricated) and its source for as long as it's on screen. It closes on the hadith of seeking refuge three times and the du'a *Allāhumma ajirnī min an-nār*.

## Prompt

> Make the video. Use below script. […] Make it a skill. […] Objective is to make it go viral on the Tazkiyyah guide insta/threads/facebook + people understand, share, save and like. Do proper research.

The script was a 75-second beat sheet (hook, fire ×70, reins, depth, body, skin 4:56, Zaqqūm and boiling water, weak reports, a myth bust, the du'a), with a grade tag on every line.

## What the agent did

- **Checked the gradings.** Ibn Bāz's ruling on the "women hanging by their hair" story was confirmed (binbaz.org.sa fatwa 2173). The "snakes with necks like camels" report turned out to be disputed rather than plainly weak: Aḥmad's chain is weak, but al-Albānī graded Ibn Ḥibbān's version ḥasan. That line became "weak or disputed".
- **Voiced it** with ElevenLabs (eleven_v4, one documentary voice, 11 clips). The returned word timestamps drive the captions and every visual and sound mark.
- **Built a reusable engine** (`src/reel/`). Its grade bar, kinetic captions, eleven procedural scene visuals and cover still all come from one `script.json`.
- **Designed the sound** with fire rumble and crackle ducked under the voice, one impact on the FABRICATED stamp, and silence at dawn. There is no music.
- **Ran the review loop twice.** The first draft showed every spring firing a scene late, because the 60 fps library default was used on a 30 fps reel. It also showed grade pills too small to read at phone width. Both were fixed and re-checked on contact sheets.
- **Rendered two cuts** from the same timeline: full, and authentic-only (with `optional` scenes dropped).

Posting kit (caption, pinned comment, alt text, reference table, plan): [`reels/jahannam/POST.md`](../../reels/jahannam/POST.md).
