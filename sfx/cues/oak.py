"""Effects for OakStory (no music); the talk's audio is mixed on top with ffmpeg. Every time comes from the timeline.

    python3 -m sfx sfx/cues/oak.py
"""

import math
import random

from sfx.synth import SR, bandnoise, blip, click, envelope, impact, pop, whoosh

TIMELINE = "timelines/oak.json"
OUT = "public/oak-sfx.wav"
TARGET_LUFS = -24.0  # effects sit well under the voice; mixed and mastered with ffmpeg (see examples/03-oak)

SEA = {"spray", "storm", "snow"}


def faded(x, a=0.6):
    n, m = len(x), int(a * SR)
    return [s * min(1, k / m, (n - k) / m) for k, s in enumerate(x)]


def sea(dur, rough):
    """Waves: low band noise swelling every few seconds; rough adds height and speed."""
    n = int(dur * SR)
    per = 5.5 - 2.5 * rough
    sw = lambda k: 0.45 + 0.55 * math.sin(math.pi * ((k / SR) % per) / per) ** 2
    x = bandnoise(n, lambda k: 380 + 260 * rough + 200 * sw(k), q=0.4)
    return faded([s * sw(k) for k, s in enumerate(x)])


def wind(dur, high=False):
    n = int(dur * SR)
    base = 900 if high else 520
    return faded(bandnoise(n, lambda k: base + 260 * math.sin(k / SR * 0.5), q=0.6))


def thunder():
    n = int(2.6 * SR)
    x = bandnoise(n, lambda k: 70 + 60 * math.exp(-k / (0.4 * SR)), q=1.0)
    return [s * (min(1, k / (0.03 * SR)) * math.exp(-k / (0.9 * SR))) for k, s in enumerate(x)]


def chirp():
    f = random.uniform(2600, 4200)
    return pop(f, f * random.uniform(1.15, 1.4), dur=0.07)


def score(mix, tl):
    dur = tl["duration"]
    mood = tl["mood"]

    # image spans: cold open, then the main cuts (an image's span runs until the next image)
    spans = []
    for cuts, end in ((tl["hookCuts"], tl["hook"]["title"]), (tl["cuts"], dur)):
        for i, (t, im, kind, _) in enumerate(cuts):
            if spans and spans[-1][2] == im and spans[-1][1] == t:
                spans[-1][1] = cuts[i + 1][0] if i + 1 < len(cuts) else end
                continue
            spans.append([t, cuts[i + 1][0] if i + 1 < len(cuts) else end, im])
    title = tl["hook"]["title"]

    for a, b, im in spans:
        m = mood.get(str(im), "dust")
        d = b - a + 0.6
        if m in SEA:
            rough = 1.0 if m == "storm" else 0.4
            mix.put(a, sea(d, rough), 0.5 if m == "storm" else 0.35, -0.2)
            mix.put(a + 0.2, sea(d, rough), 0.5 if m == "storm" else 0.35, 0.2)
            mix.put(a, wind(d, high=m == "snow"), 0.3 if m != "spray" else 0.12, 0)
            if m == "storm":
                # thunder under each lightning flash drawn in the picture (every 4.5 s of video time)
                k = math.ceil(a / 4.5)
                while k * 4.5 < b:
                    mix.put(k * 4.5 + 0.08, thunder(), 0.9, random.uniform(-0.3, 0.3))
                    k += 1
        else:
            mix.put(a, wind(d), 0.1, 0)
            for _ in range(int((b - a) / 2.2)):
                mix.put(random.uniform(a, b - 0.3), chirp(), 0.05, random.uniform(-0.7, 0.7))

    # cuts: a whoosh when a new illustration whips in, a soft tick on cuts within one
    for cuts in (tl["hookCuts"], tl["cuts"]):
        for i, (t, im, kind, _) in enumerate(cuts):
            if i == 0:
                continue
            if cuts[i - 1][1] != im:
                mix.put(t - 0.14, whoosh(0.42, 280, 2600, peak=0.6), 0.2, (-1) ** i * 0.4)
            else:
                mix.put(t, click(1500), 0.05, (-1) ** i * 0.2)

    # keyword stamps: heroes land with a thump, tags with a pop
    for i, (t, text, kind) in enumerate(tl["stamps"]):
        if kind == "hero":
            mix.put(t, [s * math.exp(-k / (0.1 * SR)) for k, s in enumerate(bandnoise(int(0.45 * SR), lambda k: 85, q=1.5))], 0.8)
            mix.put(t - 0.18, whoosh(0.3, 600, 3000, peak=0.85), 0.12)
        else:
            mix.put(t, pop(1200 + (i % 4) * 110, 500), 0.25, random.uniform(-0.2, 0.2))

    for t, n, _ in tl["chapters"]:
        mix.put(t, blip(660), 0.18, -0.4)
        mix.put(t + 0.1, blip(880), 0.14, -0.4)

    # title slam after the hook: riser out of the last hook word, impact on the title
    mix.put(title - 0.9, whoosh(0.9, 200, 4000, peak=0.95, q=0.6), 0.25)
    mix.put(title, impact(1.6), 0.9)

    # "This is my Rabb": a low swell, nothing percussive
    mix.put(tl["rabb"][0] - 0.3, whoosh(1.8, 140, 900, peak=0.6, q=0.5), 0.14)
    # the ending: a soft air swell into the closing card
    mix.put(tl["fin"]["words"] - 0.3, whoosh(1.6, 180, 1400, peak=0.7, q=0.6), 0.15)
