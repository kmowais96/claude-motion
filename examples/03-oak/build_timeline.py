"""Builds timelines/oak.json for the director's cut: cold-open hook, a cut every ~3 s
snapped to word starts, chapters, keyword stamps, per-scene moods. Times in the JSON
are on the video's clock; `clip` times (seconds from 9:41.6 of the talk) are mapped
through `main` (offset of the talk's clip on the video clock).

    python3 examples/03-oak/build_timeline.py
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(__file__))
from shots import SHOTS  # noqa: E402

FPS = 30
HOOK = (391.1, 403.95)          # "This is my Rabb. He makes something as massive as the oak ... egg of a fly."
TITLE = 2.6                     # title slam after the hook
MAIN = round(HOOK[1] - HOOK[0] + TITLE, 2)
CLIP_END = 425.4
END_CARD = 6.0

words = json.load(open("public/oak-words.json"))["words"]
starts = [w["start"] for w in words]

# focal point (x, y in 0..1) of each illustration, for punch-ins
FOCUS = [(.5,.4),(.5,.45),(.6,.4),(.6,.45),(.5,.55),(.55,.5),(.55,.6),(.5,.45),(.3,.5),(.3,.5),
         (.3,.5),(.35,.6),(.35,.5),(.6,.4),(.55,.65),(.4,.5),(.45,.62),(.4,.5),(.5,.55),(.5,.3),
         (.5,.5),(.45,.55),(.5,.65),(.5,.6),(.6,.6),(.5,.55),(.55,.5),(.45,.5),(.35,.45),(.55,.45),
         (.55,.35),(.5,.4),(.55,.35),(.45,.4),(.5,.4),(.55,.55),(.45,.5),(.4,.35),(.5,.6),(.3,.5),
         (.55,.4),(.6,.4)]
MOOD = {}
for i in [10, 11, 13, 15, 16, 17, 19]: MOOD[i] = "spray"
for i in [18, 20, 21]: MOOD[i] = "storm"
MOOD[22] = "snow"
for i in [7, 8, 9, 23, 24, 25, 26, 27, 28, 35, 36, 38, 39]: MOOD[i] = "dust"
for i in [5, 6, 40]: MOOD[i] = "leaves"
MOOD[1] = "stars"
for i in [2, 30, 31, 33, 34, 37, 41, 42]: MOOD[i] = "sparkle"
MOOD[32] = "storm"


def snap(t, lo, hi):
    c = [s for s in starts if lo + 1.6 < s < hi - 1.6]
    return min(c, key=lambda s: abs(s - t)) if c else t


cuts = []  # [start_video_time, image_index(1-based), framing, in_point_within_image]
img_start = [s[0] for s in SHOTS] + [CLIP_END + END_CARD]
for i, (s, _, _) in enumerate(SHOTS):
    e = img_start[i + 1] if i + 1 < len(SHOTS) else CLIP_END + END_CARD
    n = max(1, round((e - s) / 3.1))
    bounds = [s] + [snap(s + (e - s) * k / n, s, e) for k in range(1, n)]
    for j, b in enumerate(bounds):
        cuts.append([round(MAIN + b, 2), i + 1, 0 if j == 0 else 1 + (i + j) % 3, round(b - s, 2)])

# cold open: fast cuts over the hook
hook_imgs = [40, 8, 32, 31, 33, 34, 35, 37, 38, 41]
hl = HOOK[1] - HOOK[0]
hook = [[round(k * hl / len(hook_imgs), 2), im, 1 + k % 3, 0] for k, im in enumerate(hook_imgs)]

C = lambda t: round(MAIN + t, 2)
stamps = [  # [video time, text, kind]  kind: hero | tag
    [C(19.08), "USA · 1994–97", "tag"], [C(36.36), "MAINE", "tag"], [C(38.94), "A MOUNTAIN OF OAKS", "hero"],
    [C(62.94), "REDWOODS", "tag"], [C(67.2), "THE SECRET?", "hero"], [C(71.44), "OAK.", "hero"],
    [C(75.58), "ARABS", "tag"], [C(79.04), "NORSE", "tag"], [C(81.12), "VIKINGS", "tag"],
    [C(91.9), "BRITISH", "tag"], [C(93.68), "SPANISH", "tag"], [C(112.86), "HUGGING THE COAST", "hero"],
    [C(128.14), "TALL SHIPS", "hero"], [C(165.42), "THE CROW'S NEST", "hero"], [C(174.66), "×1000", "hero"],
    [C(186.92), "YEARS. NOT MONTHS.", "hero"], [C(199.96), "NOT A BLADE OF GRASS", "hero"],
    [C(225.42), "200 FT TALL", "hero"], [C(236.3), "COMPACTED LEAVES", "tag"], [C(279.18), "A CATERPILLAR?!", "hero"],
    [C(289.16), "A TINY FLY", "hero"], [C(297.38), "THE TERMINAL BUD", "hero"], [C(306.64), "200+ FT IN THE AIR", "hero"],
    [C(328.46), "THE BUD STOPS GROWING", "hero"], [C(333.84), "LEAVES WRAP THE EGG", "hero"],
    [C(343.44), "IT DROPS", "tag"], [C(353.2), "SAFE IN THE SHADE", "tag"], [C(364.44), "BORN INSIDE ITS FOOD", "hero"],
    [C(371.7), "CHRYSALIS → FLY", "tag"], [C(409.34), "THE WHOLE TREE CHANGES", "hero"],
]
chapters = [[C(18.16), "1", "THE FOREST"], [C(64.4), "2", "THE SHIPS"], [C(188.9), "3", "THE BERRIES"],
            [C(280.3), "4", "THE FLY"], [C(381.3), "5", "MY RABB"]]

tl = {
    "fps": FPS,
    "duration": round(MAIN + CLIP_END + END_CARD, 2),
    "hook": {"clip": list(HOOK), "len": round(hl, 2), "title": round(hl, 2)},
    "main": MAIN,
    "urdu": [C(254.3), C(263.1)],
    "rabb": [C(385.62), C(387.9)],
    "fin": {"words": C(425.2), "tasbih": C(426.3), "credit": C(427.2), "fade": round(MAIN + CLIP_END + END_CARD - 1.2, 2)},
    "focus": FOCUS,
    "mood": {str(k): v for k, v in MOOD.items()},
    "hookCuts": hook,
    "cuts": cuts,
    "stamps": stamps,
    "chapters": chapters,
    # illustrations with an animated clip (public/oak/clipNN.mp4), from clips.json: {"17": 10.0} = image 17, clip length
    "clips": json.load(open(os.path.join(os.path.dirname(__file__), "clips.json"))) if os.path.exists(os.path.join(os.path.dirname(__file__), "clips.json")) else {},
}
json.dump(tl, open("timelines/oak.json", "w"))
print(len(cuts), "cuts, avg", round((CLIP_END) / len(cuts), 2), "s; duration", tl["duration"])
