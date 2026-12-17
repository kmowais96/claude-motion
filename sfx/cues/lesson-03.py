"""Ambient beds for Lesson 3 (sims/lesson-03): no music. Lesson 2's beds, plus the
night courtyard of the lamps and the desk with the phone, where each typed key
gets a soft tap (times from sims/lesson-03/phone.json, in talk seconds).

    python3 -m sfx.chunks sfx/cues/lesson-03.py
"""

import importlib.util
import json
import os
import random

from sfx.synth import pop

TIMELINE = "timelines/lesson-03.json"
OUT = "public/lesson-03-sfx.wav"
TARGET_LUFS = -24.0
XF = 1.4

_spec = importlib.util.spec_from_file_location("l2", os.path.join(os.path.dirname(__file__), "lesson-02.py"))
l2 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(l2)
l1 = l2.l1
TL = json.load(open("sims/lesson-03/timeline.json"))
EV = json.load(open("sims/lesson-03/phone.json"))
V = lambda talk: talk - TL["T0"] + TL["OFF"]  # talk seconds → video seconds


def tap(mix, t, gain):
    mix.put(t, pop(random.uniform(2600, 3200), 1800, dur=0.03), gain, 0.1)


def score(mix, tl):
    rest = []
    for s in tl["shots"]:
        a, b, st = max(0, s["t"] - XF / 2), s["end"] + XF / 2, s["set"]
        d = b - a
        if st == "lamps":
            l1.crickets(mix, a, b, 0.01)
            mix.put(a, l1.wind(d, 340), 0.05)
        elif st == "phone":
            mix.put(a, l1.room(d, 150), 0.05)
        else:
            rest.append(s)
    l2.score(mix, {**tl, "shots": rest})
    for m in EV["msgs"]:
        for _, k in m["keys"]:
            tap(mix, V(k), 0.12)
        tap(mix, V(m["send"]), 0.09)
