"""Effects for ElephantBrief (non-musical); the narration is mixed on top with ffmpeg. Every time comes from the timeline.

    python3 -m sfx sfx/cues/elephant.py
"""

import math
import random

from sfx.synth import SR, bandnoise, click, envelope, pop, whoosh

TIMELINE = "timelines/elephant.json"
OUT = "public/elephant-sfx.wav"
TARGET_LUFS = -24.0  # effects only; voice is mixed and mastered with ffmpeg (see examples/02-elephant)


def wind(dur):
    """Soft savanna air: low band noise drifting slowly."""
    n = int(dur * SR)
    return bandnoise(n, lambda k: 420 + 180 * math.sin(k / SR * 0.35), q=0.5)


def rumble(dur):
    n = int(dur * SR)
    env = [math.sin(math.pi * k / n) ** 2 for k in range(n)]
    return [s * e for s, e in zip(bandnoise(n, lambda k: 55, q=1.2), env)]


def score(mix, tl):
    dur = tl["duration"]
    fin = tl["fin"]

    # air bed through the whole piece, a little louder at the sunset ending (no music)
    bed = wind(dur)
    vol = envelope([(0, 0), (1.0, 1), (fin["gold"], 1), (fin["ayah"], 1.6), (dur - 2.5, 1.6), (dur, 0)])
    mix.put(0, [s * vol(k / SR) for k, s in enumerate(bed)], 0.05, -0.15)
    mix.put(0.3, [s * vol(k / SR) for k, s in enumerate(wind(dur - 0.3))], 0.05, 0.15)

    # cuts between illustrations
    for i, s in enumerate(tl["shots"][1:]):
        mix.put(s - 0.12, whoosh(0.55, 300, 2400, peak=0.55), 0.16, (-1) ** i * 0.35)

    # fact stamps land with a pop; hero stamps get a low thump under it
    for i, (t, text, hero) in enumerate(tl["stamps"]):
        mix.put(t, pop(1300 + (i % 4) * 90, 420), 0.32, random.uniform(-0.2, 0.2))
        if hero:
            mix.put(t, [s * math.exp(-k / (0.09 * SR)) for k, s in enumerate(bandnoise(int(0.4 * SR), lambda k: 90, q=1.5))], 0.9)

    # rule pills
    for a, b, _ in tl["rules"]:
        mix.put(a, click(2200), 0.25)
        mix.put(a + 0.06, click(1700), 0.18)

    # feet listen: ground rumble
    mix.put(tl["r1"]["rumble"], rumble(3.4), 0.9)

    # water in the skin cracks: drips
    for k in range(7):
        t = tl["r3"]["drips"] + k * 0.32 + random.uniform(-0.05, 0.05)
        mix.put(t, pop(2600 - k * 120, 900, dur=0.09), 0.14, random.uniform(-0.6, 0.6))

    # opening title: a soft swell under the surah name
    mix.put(tl["open"]["title"] - 0.3, whoosh(1.4, 160, 1200, peak=0.7, q=0.6), 0.16)

    # checklist ticks
    for i, t in enumerate(tl["all"]["ticks"]):
        mix.put(t, click(1800 + i * 200), 0.35, -0.3 + i * 0.2)
        mix.put(t + 0.01, pop(1100 + i * 120, 600), 0.2, -0.3 + i * 0.2)

    # the ending: one long, soft air swell into the ayah, nothing percussive under it
    mix.put(fin["gold"] - 0.2, whoosh(1.6, 180, 1400, peak=0.7, q=0.6), 0.18)
