"""Ambient beds for Lesson 10 (sims/lesson-10): no music. Lesson 9's beds; the
desert at dawn ("ddawn") takes Lesson 1's dawn wind. Times come from
timelines/lesson-10.json.

    python3 -m sfx.chunks sfx/cues/lesson-10.py
"""

import importlib.util
import os

TIMELINE = "timelines/lesson-10.json"
OUT = "public/lesson-10-sfx.wav"
TARGET_LUFS = -24.0

_spec = importlib.util.spec_from_file_location("l9", os.path.join(os.path.dirname(__file__), "lesson-09.py"))
l9 = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(l9)


def score(mix, tl):
    shots = [{**s, "set": "dawn"} if s["set"] == "ddawn" else s for s in tl["shots"]]
    l9.score(mix, {**tl, "shots": shots})
