"""Ambient beds for Lesson 4 (sims/lesson-04): no music. Lesson 3's beds plus the
room at sunrise (still air, birds outside the window). Times come from
timelines/lesson-04.json.

    python3 -m sfx.chunks sfx/cues/lesson-04.py
"""

import importlib.util
import os

TIMELINE = "timelines/lesson-04.json"
OUT = "public/lesson-04-sfx.wav"
TARGET_LUFS = -24.0
XF = 1.4

_spec = importlib.util.spec_from_file_location("l3", os.path.join(os.path.dirname(__file__), "lesson-03.py"))
l3 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(l3)
l1 = l3.l1


def score(mix, tl):
    rest = []
    for s in tl["shots"]:
        a, b = max(0, s["t"] - XF / 2), s["end"] + XF / 2
        if s["set"] == "room":
            mix.put(a, l1.room(b - a, 170), 0.05)
            l1.birds(mix, a, b, 3.8, 0.015)
        else:
            rest.append(s)
    # lesson 3's score also taps the keys of its own phone; here nothing is typed
    for s in rest:
        if s["set"] == "phone":
            a, b = max(0, s["t"] - XF / 2), s["end"] + XF / 2
            mix.put(a, l1.room(b - a, 150), 0.05)
    l3.l2.score(mix, {**tl, "shots": [s for s in rest if s["set"] not in ("phone",)]})
    lamps = [s for s in rest if s["set"] == "lamps"]
    for s in lamps:
        a, b = max(0, s["t"] - XF / 2), s["end"] + XF / 2
        l1.crickets(mix, a, b, 0.01)
        mix.put(a, l1.wind(b - a, 340), 0.05)
