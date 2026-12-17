"""Ambient beds for Lesson 7 (sims/lesson-07): no music. Lesson 6's beds plus the
potter's workshop: room tone and the low rumble of the turning wheel, which swells
once a turn (potter.js: the head turns at 6 rad/s). Times come from
timelines/lesson-07.json.

    python3 -m sfx.chunks sfx/cues/lesson-07.py
"""

import importlib.util
import math
import os

import numpy as np

from sfx.synth import SR, bandnoise

TIMELINE = "timelines/lesson-07.json"
OUT = "public/lesson-07-sfx.wav"
TARGET_LUFS = -24.0
XF = 1.4

_spec = importlib.util.spec_from_file_location("l6", os.path.join(os.path.dirname(__file__), "lesson-06.py"))
l6 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(l6)
l1 = l6.l1


def wheel(dur, t0):
    n = int(dur * SR)
    hum = bandnoise(n, lambda k: 95.0, q=2.5)
    t = t0 + np.arange(n) / SR
    swell = 0.75 + 0.25 * np.cos(t * 6.0)
    return l1.faded(hum * swell, 0.8)


def score(mix, tl):
    rest = []
    for s in tl["shots"]:
        a, b, st, shot = max(0, s["t"] - XF / 2), s["end"] + XF / 2, s["set"], s["shot"]
        if st == "potter":
            mix.put(a, l1.room(b - a, 160), 0.05)
            mix.put(a, wheel(b - a, a - s["toff"]), 0.09 if shot == "wheel" else 0.045)
        else:
            rest.append(s)
    l6.score(mix, {**tl, "shots": rest})
