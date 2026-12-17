"""Ambient beds for Lesson 1 (sims/lesson-01): no music, no whooshes, nothing on cuts.
Each set gets its own bed, crossfaded over the dissolve; the oak film's sets keep the
oak film's beds, and thunder sits under its lightning. Times come from
timelines/lesson-01.json (sims/lessons/export-timeline.mjs).

    python3 -m sfx sfx/cues/lesson-01.py
"""

import importlib.util
import math
import os
import random

from sfx.synth import SR, bandnoise, pop

TIMELINE = "timelines/lesson-01.json"
OUT = "public/lesson-01-sfx.wav"
TARGET_LUFS = -24.0  # under the voice
XF = 1.4

_spec = importlib.util.spec_from_file_location("oakcues", os.path.join(os.path.dirname(__file__), "oak-film.py"))
oak = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(oak)
faded, sea, wind, thunder, birds, buzz = oak.faded, oak.sea, oak.wind, oak.thunder, oak.birds, oak.buzz

OAK_SETS = {"sea", "yard", "storm", "rough", "ice", "night", "gall", "bud", "dew", "forest", "oak", "land"}
# the oak film's lightning, in its own video seconds
OAK_FLASHES = [155, 159.3, 170.6, 179.8, 186.4, 193.6]


def room(dur, base=160):
    """Still air in a room: a very low, soft band of noise."""
    return faded(bandnoise(int(dur * SR), lambda k: base, q=0.5))


def crickets(mix, a, b, gain):
    """Night insects: short trains of high pips."""
    t = a
    while t < b - 0.5:
        f = random.uniform(4200, 5200)
        for i in range(random.randint(3, 6)):
            mix.put(t + i * 0.045, pop(f, f * 1.02, dur=0.025), gain, random.uniform(-0.8, 0.8))
        t += random.uniform(0.5, 1.4)


def engine(dur, passby=None):
    """A car far off: a low hum; passby (seconds into the bed) swells and drops in pitch."""
    n = int(dur * SR)

    def f(k):
        if passby is None:
            return 95
        x = (k / SR - passby) / 1.2
        return 95 + 35 * (-math.tanh(x))

    x = bandnoise(n, f, q=1.2)
    if passby is not None:
        x = [s * (0.15 + 0.85 * math.exp(-(((k / SR) - passby) / 1.6) ** 2)) for k, s in enumerate(x)]
    return faded(x, 0.8)


def score(mix, tl):
    for s in tl["shots"]:
        a, b, st, shot = max(0, s["t"] - XF / 2), s["end"] + XF / 2, s["set"], s["shot"]
        d = b - a
        if st in ("black", "cosmos"):
            continue  # silence: the title, and space
        if st in OAK_SETS:
            if st in ("sea", "yard"):
                if st == "sea":
                    mix.put(a, sea(d, 0.3), 0.32, -0.2)
                    mix.put(a + 0.3, sea(d, 0.3), 0.32, 0.2)
                mix.put(a, wind(d, 600), 0.1)
                birds(mix, a, b, 4.5, 0.03)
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
                if st == "bud" or shot == "emerge":
                    mix.put(a + 0.5, buzz(d - 1), 0.04)
            else:
                mix.put(a, wind(d, 520), 0.1)
                birds(mix, a, b, 2.4 if st != "land" else 3.5, 0.045)
        elif st == "masjid":
            if shot in ("approach", "dusk"):
                mix.put(a, wind(d, 420), 0.08)
                birds(mix, a, b, 3.5, 0.025)
            else:
                mix.put(a, room(d, 140), 0.06)
        elif st == "horizon":
            if shot.startswith("sunset"):
                mix.put(a, sea(d, 0.25), 0.26, -0.2)
                mix.put(a + 0.3, sea(d, 0.25), 0.26, 0.2)
            else:
                mix.put(a, wind(d, 500), 0.1)
                birds(mix, a, b, 3.0, 0.035)
        elif st in ("study", "mushaf"):
            mix.put(a, room(d, 150), 0.05)
        elif st in ("lantern", "house"):
            mix.put(a, wind(d, 360), 0.05)
            crickets(mix, a, b, 0.012)
        elif st == "dnight":
            mix.put(a, wind(d, 340), 0.07)
        elif st == "dawn":
            mix.put(a, wind(d, 460), 0.08)
        elif st == "deep":
            mix.put(a, faded(bandnoise(int(d * SR), lambda k: 110, q=0.4)), 0.12)
        elif st == "larks":
            mix.put(a, wind(d, 560), 0.08)
            birds(mix, a, b, 1.8, 0.04)
        elif st == "palms":
            mix.put(a, wind(d, 640), 0.1)
            birds(mix, a, b, 3.2, 0.03)
        elif st == "road":
            mix.put(a, wind(d, 380), 0.07)
            crickets(mix, a, b, 0.008)
            if shot == "pass":
                # road.js: the car is level with the camera at 1.36 s on the set's clock (t - toff)
                at_cam = 1.36 - (s["t"] - s["toff"])
                mix.put(a, engine(d, passby=at_cam + (s["t"] - a)), 0.5)
            elif shot == "follow":
                mix.put(a, engine(d), 0.18)

    toff = next((s["toff"] for s in tl["shots"] if s["set"] == "storm"), None)
    if toff is None:
        return
    for f in OAK_FLASHES:
        if 0 <= f + toff < tl["duration"]:
            mix.put(f + toff + 0.12, thunder(), 0.85, random.uniform(-0.3, 0.3))
