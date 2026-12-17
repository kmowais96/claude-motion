"""Ambient beds for Lesson 2 (sims/lesson-02): no music, nothing on cuts. Reuses
Lesson 1's beds and adds the open country of the paths and the stream by the
field book. Times come from timelines/lesson-02.json.

    python3 -m sfx.chunks sfx/cues/lesson-02.py
"""

import importlib.util
import os

from sfx.synth import SR, bandnoise

TIMELINE = "timelines/lesson-02.json"
OUT = "public/lesson-02-sfx.wav"
TARGET_LUFS = -24.0
XF = 1.4

_spec = importlib.util.spec_from_file_location("l1", os.path.join(os.path.dirname(__file__), "lesson-01.py"))
l1 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(l1)
faded, wind, birds, room = l1.faded, l1.wind, l1.birds, l1.room


def stream(dur):
    """Shallow water over stones: a bright band of noise, gently wandering."""
    return faded(bandnoise(int(dur * SR), lambda k: 1800 + 500 * ((k // 3000) % 7) / 7, q=0.8))


def score(mix, tl):
    rest = []
    for s in tl["shots"]:
        a, b, st = max(0, s["t"] - XF / 2), s["end"] + XF / 2, s["set"]
        d = b - a
        if st == "paths":
            mix.put(a, wind(d, 540), 0.1)
            birds(mix, a, b, 2.8, 0.035)
        elif st == "fieldbook":
            mix.put(a, stream(d), 0.07, 0.35)
            mix.put(a, wind(d, 600), 0.06)
            birds(mix, a, b, 3.4, 0.03)
        else:
            rest.append(s)
    l1.score(mix, {**tl, "shots": rest})
