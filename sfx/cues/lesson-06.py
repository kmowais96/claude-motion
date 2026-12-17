"""Ambient beds for Lesson 6 (sims/lesson-06): no music. Lesson 5's beds plus the
merchant's counter: still air in the shop and the soft scratch of each tally stroke
(shop.js: one stroke every 1.6 s on the set's clock, up to 125). Times come from
timelines/lesson-06.json.

    python3 -m sfx.chunks sfx/cues/lesson-06.py
"""

import importlib.util
import math
import os

from sfx.synth import scratch

TIMELINE = "timelines/lesson-06.json"
OUT = "public/lesson-06-sfx.wav"
TARGET_LUFS = -24.0
XF = 1.4

_spec = importlib.util.spec_from_file_location("l5", os.path.join(os.path.dirname(__file__), "lesson-05.py"))
l5 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(l5)
l1 = l5.l1


def score(mix, tl):
    rest = []
    for s in tl["shots"]:
        a, b, st, shot = max(0, s["t"] - XF / 2), s["end"] + XF / 2, s["set"], s["shot"]
        if st == "shop":
            mix.put(a, l1.room(b - a, 150), 0.05)
            if shot == "ledger":
                k = max(1, math.ceil((s["t"] - s["toff"]) / 1.6))
                while k <= 125 and k * 1.6 + s["toff"] < s["end"]:
                    mix.put(k * 1.6 + s["toff"], scratch(0.18), 0.05)
                    k += 1
        else:
            rest.append(s)
    l5.score(mix, {**tl, "shots": rest})
