"""Ambient beds for Lesson 8 (sims/lesson-08): no music. Lesson 7's beds plus:
the golf green at sunset (evening birds, a soft wind, and a low clunk each time a
ball drops into the cup: green.js sends one every 7 s on the set's clock, rolling
4.2 s from t = 7i + 1), the empty floodlit field (the lamps' electric hum, a cold
wind), and Wilpattu (warm wind over the scrub, birds over the water).
Times come from timelines/lesson-08.json.

    python3 -m sfx.chunks sfx/cues/lesson-08.py
"""

import importlib.util
import os
import random

from sfx.synth import SR, bandnoise, pop

TIMELINE = "timelines/lesson-08.json"
OUT = "public/lesson-08-sfx.wav"
TARGET_LUFS = -24.0
XF = 1.4

_spec = importlib.util.spec_from_file_location("l7", os.path.join(os.path.dirname(__file__), "lesson-07.py"))
l7 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(l7)
l1 = l7.l1
random.seed(8)


def hum(dur):
    return l1.faded(bandnoise(int(dur * SR), lambda k: 120.0, q=6.0))


def score(mix, tl):
    rest = []
    for s in tl["shots"]:
        a, b, st, shot = max(0, s["t"] - XF / 2), s["end"] + XF / 2, s["set"], s["shot"]
        if st == "golf":
            mix.put(a, l1.wind(b - a, 420), 0.05)
            l1.birds(mix, a, b, 2.2, 0.035)
            near = 0.09 if shot == "cup" else 0.035
            for i in range(200):  # ball i drops at 7i + 5.2 on the set clock (12-ball cycle of 84 s)
                t = s["toff"] + (i // 12) * 84 + (i % 12) * 7 + 5.2
                if s["t"] <= t < s["end"]:
                    mix.put(t, pop(260, 140, 0.14), near)
        elif st == "field":
            mix.put(a, l1.wind(b - a, 300), 0.06)
            mix.put(a, hum(b - a), 0.05 if shot == "lights" else 0.025)
        elif st == "villu":
            mix.put(a, l1.wind(b - a, 380), 0.06)
            l1.birds(mix, a, b, 1.6, 0.04)
        else:
            rest.append(s)
    l7.score(mix, {**tl, "shots": rest})
