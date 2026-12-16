"""Ambient beds for the code-made oak film (sims/oak-film): no whooshes, no hits, nothing on cuts.
Each set gets its own bed, crossfaded over the dissolve; thunder sits under each drawn lightning flash.
Times come from timelines/oak-film.json (exported from sims/oak-film/shots.js).

    python3 -m sfx sfx/cues/oak-film.py
"""

import math
import random

from sfx.synth import SR, bandnoise, pop

TIMELINE = "timelines/oak-film.json"
OUT = "public/oak-film-sfx.wav"
TARGET_LUFS = -24.0  # under the voice; mixed and mastered with ffmpeg (see examples/03-oak)
XF = 1.4  # matches the picture's dissolve


def faded(x, a=XF):
    n, m = len(x), int(a * SR)
    return [s * min(1, k / m, (n - k) / m) for k, s in enumerate(x)]


def sea(dur, rough):
    n = int(dur * SR)
    per = 6.0 - 2.8 * rough
    sw = lambda k: 0.45 + 0.55 * math.sin(math.pi * ((k / SR) % per) / per) ** 2
    x = bandnoise(n, lambda k: 340 + 260 * rough + 200 * sw(k), q=0.4)
    return faded([s * sw(k) for k, s in enumerate(x)])


def wind(dur, base=520, q=0.6):
    n = int(dur * SR)
    return faded(bandnoise(n, lambda k: base + 0.5 * base * math.sin(k / SR * 0.37), q=q))


def thunder():
    n = int(3.2 * SR)
    x = bandnoise(n, lambda k: 60 + 70 * math.exp(-k / (0.5 * SR)), q=1.0)
    return [s * min(1, k / (0.06 * SR)) * math.exp(-k / (1.1 * SR)) for k, s in enumerate(x)]


def chirp():
    f = random.uniform(2600, 4200)
    return pop(f, f * random.uniform(1.15, 1.4), dur=0.07)


def buzz(dur):
    """A wasp far off: a soft low hum with slow wobble."""
    n = int(dur * SR)
    return faded([0.5 * math.sin(2 * math.pi * (190 * k / SR + 1.5 * math.sin(k / SR * 3.1))) *
                  (0.6 + 0.4 * math.sin(k / SR * 7.3)) for k in range(n)], 0.8)


def birds(mix, a, b, every, gain):
    for _ in range(int((b - a) / every)):
        mix.put(random.uniform(a, b - 0.3), chirp(), gain, random.uniform(-0.7, 0.7))


def score(mix, tl):
    for s in tl["shots"]:
        a, b, st, shot = s["t"] - XF / 2, s["end"] + XF / 2, s["set"], s["shot"]
        a = max(0, a)
        d = b - a
        if st == "black":
            continue
        if st in ("sea", "yard"):
            if st == "sea":
                mix.put(a, sea(d, 0.3), 0.32, -0.2)
                mix.put(a + 0.3, sea(d, 0.3), 0.32, 0.2)
            mix.put(a, wind(d, 600), 0.1)
            birds(mix, a, b, 4.5, 0.03)  # gulls/shore birds, sparse
        elif st == "storm":
            mix.put(a, sea(d, 1.0), 0.45, -0.25)
            mix.put(a + 0.2, sea(d, 1.0), 0.45, 0.25)
            mix.put(a, wind(d, 900, 0.5), 0.3)
        elif st == "rough":
            mix.put(a, sea(d, 0.7), 0.42, -0.2)
            mix.put(a + 0.2, sea(d, 0.7), 0.42, 0.2)
            mix.put(a, wind(d, 750), 0.18)
        elif st == "ice":
            mix.put(a, wind(d, 1300, 0.8), 0.26)
            mix.put(a, sea(d, 0.2), 0.2)
        elif st == "night":
            mix.put(a, wind(d, 380), 0.08)
        elif st in ("gall", "bud", "dew"):
            mix.put(a, wind(d, 450), 0.05)
            birds(mix, a, b, 5.0, 0.02)
            if st == "bud" or shot in ("emerge",):
                mix.put(a + 0.5, buzz(d - 1), 0.04)
        else:  # forest, oak, land
            mix.put(a, wind(d, 520), 0.1)
            birds(mix, a, b, 2.4 if st != "land" else 3.5, 0.045)

    for t in tl["flashes"]:
        mix.put(t + 0.12, thunder(), 0.85, random.uniform(-0.3, 0.3))
