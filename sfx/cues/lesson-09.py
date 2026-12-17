"""Ambient beds for Lesson 9 (sims/lesson-09): no music. Lesson 8's beds plus the
hourglass on the desk at night: still room air and the faint hiss of running sand,
under a lamp's soft flutter. Times come from timelines/lesson-09.json.

    python3 -m sfx.chunks sfx/cues/lesson-09.py
"""

import importlib.util
import os

from sfx.synth import SR, bandnoise

TIMELINE = "timelines/lesson-09.json"
OUT = "public/lesson-09-sfx.wav"
TARGET_LUFS = -24.0
XF = 1.4

_spec = importlib.util.spec_from_file_location("l8", os.path.join(os.path.dirname(__file__), "lesson-08.py"))
l8 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(l8)
l1 = l8.l1


def sand(dur):
    return l1.faded(bandnoise(int(dur * SR), lambda k: 5200.0, q=1.2))


def score(mix, tl):
    rest = []
    for s in tl["shots"]:
        a, b, st = max(0, s["t"] - XF / 2), s["end"] + XF / 2, s["set"]
        if st == "hourglass":
            mix.put(a, l1.room(b - a, 150), 0.05)
            mix.put(a, sand(b - a), 0.012)
        else:
            rest.append(s)
    l8.score(mix, {**tl, "shots": rest})
