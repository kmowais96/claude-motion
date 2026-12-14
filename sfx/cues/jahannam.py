"""Sound for the Jahannam evidence reel: voiceover on top, fire underneath, no music.

    python3 -m sfx sfx/cues/jahannam.py                         full cut
    python3 -m sfx sfx/cues/jahannam.py --timeline reels/jahannam/timeline.short.json --out public/jahannam-short.wav

Every time comes from the timeline written by scripts/reel-prep.mjs.
"""

import random
import wave

from sfx.synth import bubble, click, crackle, envelope, ignite, impact, rumble, whoosh

TIMELINE = "reels/jahannam/timeline.json"
OUT = "public/jahannam.wav"
TARGET_LUFS = -14.0


def load_wav(path):
    with wave.open(path) as w:
        raw = w.readframes(w.getnframes())
    return [int.from_bytes(raw[i:i + 2], "little", signed=True) / 32768 for i in range(0, len(raw), 2)]


def score(mix, tl):
    put = mix.put
    dur = tl["duration"]
    sc = {s["id"]: s for s in tl["scenes"]}
    voiced = [(s["start"], s["end"]) for s in tl["scenes"]]

    # the bed: hot through the fire scenes, gone by dawn, always ducked under the voice
    dawn = sc["hadith"]["start"]
    heat = envelope([(0, 0.6), (2, 1), (dawn - 1, 1), (dawn + 4, 0.0), (dur, 0.0)])

    def under_voice(t):
        for a, b in voiced:
            if a - 0.15 <= t <= b + 0.1:
                return 0.55
        return 1.0

    put(0, rumble(dur, lambda t: heat(t) * under_voice(t)), 0.05)
    put(0, crackle(dur, 5.0, lambda t: heat(t) * under_voice(t)), 0.05, 0.25)

    # the voice
    for s in tl["scenes"]:
        put(s["start"], load_wav(s["vo"]), 0.92)

    m = lambda sid, k: sc[sid]["marks"][k] if sid in sc else None

    put(0.05, ignite(1.2), 0.22)
    put(m("hook", "sandals"), ignite(0.9), 0.18, -0.2)
    put(m("hook", "sandals") + 0.12, ignite(0.9), 0.16, 0.2)
    put(m("hook", "boil"), whoosh(1.0, 160, 900, peak=0.3), 0.10)

    put(sc["fire"]["start"], ignite(1.0), 0.14)
    for i in range(10):
        put(m("fire", "seventy") - 0.2 + i * 0.12, click(900 + i * 60, 0.04), 0.05, -0.8 + i * 0.18)
    put(m("fire", "others"), whoosh(1.4, 120, 1800, peak=0.4), 0.14)

    put(m("reins", "reins") - 0.6, whoosh(2.0, 90, 600, peak=0.7), 0.16)
    put(m("reins", "angels"), whoosh(0.9, 300, 2600, peak=0.35), 0.10)

    put(m("depth", "drop"), whoosh(2.4, 2200, 140, peak=0.15), 0.18)
    put(m("depth", "years"), whoosh(2.0, 900, 120, peak=0.5, q=1.2), 0.08)
    put(m("depth", "bottom"), impact(0.8), 0.14)

    put(m("body", "grow"), whoosh(2.2, 80, 420, peak=0.6), 0.14)
    put(m("body", "uhud") - 0.3, whoosh(1.0, 120, 500, peak=0.6), 0.12)
    put(m("body", "skin"), ignite(1.0), 0.14)

    put(m("skin", "burn"), ignite(1.4), 0.20)
    put(m("skin", "renew"), whoosh(1.4, 2600, 600, peak=0.4), 0.08)

    random.seed(5)
    t = m("food", "drink")
    while t < sc["food"]["end"] + 0.3:
        put(t, bubble(), random.uniform(0.04, 0.09), random.uniform(-0.6, 0.6))
        t += random.uniform(0.07, 0.22)

    if "weak" in sc:
        put(sc["weak"]["start"] + 0.5, click(700, 0.06), 0.14)
        put(m("weak", "fall"), whoosh(0.8, 1800, 200, peak=0.2), 0.08)
    if "myth" in sc:
        put(m("myth", "stamp") - 0.18, whoosh(0.2, 600, 3000, peak=0.9), 0.14)
        put(m("myth", "stamp"), impact(1.2), 0.34)

    put(dawn, whoosh(3.5, 200, 1400, peak=0.7, q=0.5), 0.06)
    three = m("hadith", "three")
    for i in range(3):
        put(three + i * 0.22, click(1500 + i * 200, 0.05), 0.06)
    d = m("dua", "dua")
    for i in range(3):
        put(min(d + 0.4 + i * 1.3, dur - 1.2), click(1300, 0.05), 0.05)
