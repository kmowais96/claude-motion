"""Ambient beds for Lesson 5 (sims/lesson-05): no music. Lesson 4's beds plus the
river, the desert of the caravan (wind, the scholar's fire), and the lane: at night
crickets and the drop falling into the basin (lane.js: it lands whenever the set's
clock passes a multiple of 3.2 s); at noon still, hot air. Times come from
timelines/lesson-05.json.

    python3 -m sfx.chunks sfx/cues/lesson-05.py
"""

import importlib.util
import math
import os
import random

from sfx.synth import SR, bandnoise, pop

TIMELINE = "timelines/lesson-05.json"
OUT = "public/lesson-05-sfx.wav"
TARGET_LUFS = -24.0
XF = 1.4

_spec = importlib.util.spec_from_file_location("l4", os.path.join(os.path.dirname(__file__), "lesson-04.py"))
l4 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(l4)
l1 = l4.l1
l2 = l4.l3.l2
faded, wind, birds, room, crickets = l1.faded, l1.wind, l1.birds, l1.room, l1.crickets


def river(dur):
    """A broad river: a low rushing band that slowly swells and settles."""
    return faded(bandnoise(int(dur * SR), lambda k: 520 + 140 * math.sin(k / SR * 0.4), q=0.5))


def crackle(mix, a, b, gain):
    """A small fire: irregular dry snaps over a soft low roar."""
    mix.put(a, faded(bandnoise(int((b - a) * SR), lambda k: 240, q=0.6)), gain * 2.5)
    t = a + 0.2
    while t < b - 0.2:
        f = random.uniform(900, 2600)
        mix.put(t, pop(f, f * 0.7, dur=random.uniform(0.012, 0.03)), gain * random.uniform(0.5, 1.4), random.uniform(-0.3, 0.3))
        t += random.expovariate(5.0)


def score(mix, tl):
    rest = []
    for s in tl["shots"]:
        a, b, st, shot = max(0, s["t"] - XF / 2), s["end"] + XF / 2, s["set"], s["shot"]
        d = b - a
        if st == "river":
            near = shot in ("bank", "flow")
            mix.put(a, river(d), 0.22 if near else 0.12, -0.2)
            mix.put(a + 0.4, river(d), 0.22 if near else 0.12, 0.2)
            if near:
                mix.put(a, l2.stream(d), 0.1, 0.3)
            birds(mix, a, b, 2.6, 0.035)
        elif st == "caravan":
            mix.put(a, wind(d, 420 if shot != "fire" else 300), 0.12 if shot in ("line", "wide") else 0.07)
            if shot == "fire":
                crackle(mix, a, b, 0.05)
        elif st == "lanen":
            mix.put(a, wind(d, 330), 0.05)
            crickets(mix, a, b, 0.012)
            if shot == "ewer":
                # each drop lands on a multiple of 3.2 s on the set's clock (t - toff)
                k = math.ceil((a - s["toff"]) / 3.2)
                while k * 3.2 + s["toff"] < b:
                    t = k * 3.2 + s["toff"]
                    mix.put(t, pop(1400, 520, dur=0.06), 0.16)
                    mix.put(t + 0.05, pop(900, 1500, dur=0.04), 0.05)
                    k += 1
        elif st == "laned":
            mix.put(a, wind(d, 700, 0.3), 0.06)
            mix.put(a, room(d, 180), 0.03)
        else:
            rest.append(s)
    l4.score(mix, {**tl, "shots": rest})
