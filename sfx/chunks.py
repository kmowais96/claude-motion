"""Render a long cue sheet in overlapping chunks (the Mix keeps whole buffers as
Python lists, which runs out of memory past ~10 minutes), then join and set the
level of the whole once.

    python3 -m sfx.chunks sfx/cues/<name>.py [--chunk 300] [--pre 12]

Each chunk renders [t0 - pre, t1) with every shot shifted by -(t0 - pre), so beds
that started earlier are already up to level when the kept part begins. The joined
mix is gain-set (not compressed) to the cue sheet's TARGET_LUFS.
"""
import argparse
import json
import math
import wave

import numpy as np

from .__main__ import load_cues
from .loudness import integrated_lufs
from .mix import Mix
from .synth import SR


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cues")
    ap.add_argument("--chunk", type=float, default=300)
    ap.add_argument("--pre", type=float, default=12)
    a = ap.parse_args()
    cues = load_cues(a.cues)
    tl = json.load(open(cues.TIMELINE))
    dur = tl["duration"]
    parts = []
    t0 = 0.0
    while t0 < dur:
        t1 = min(dur, t0 + a.chunk)
        s0 = max(0.0, t0 - a.pre)
        sub = dict(tl)
        sub["duration"] = t1 - s0
        sub["shots"] = [dict(s, t=s["t"] - s0, end=s["end"] - s0, toff=s.get("toff", 0) - s0) for s in tl["shots"] if s["end"] > s0 - 2 and s["t"] < t1 + 2]
        mix = Mix(sub["duration"], seed=getattr(cues, "SEED", 11) + int(t0))
        cues.score(mix, sub)
        k = int((t0 - s0) * SR)
        parts.append(np.stack([np.array(mix.left[k:], np.float32), np.array(mix.right[k:], np.float32)]))
        print(f"chunk {t0:.0f}–{t1:.0f}: {mix.count} sounds", flush=True)
        del mix
        t0 = t1
    x = np.concatenate(parts, axis=1)
    lufs = integrated_lufs(x[0][::1].tolist(), x[1].tolist()) if x.shape[1] < SR * 120 else _lufs_np(x)
    g = 10 ** ((cues.TARGET_LUFS - lufs) / 20)
    x *= g
    pk = float(np.abs(x).max())
    if pk > 0.89:
        x *= 0.89 / pk
    with wave.open(cues.OUT, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(x.T, -1, 1) * 32767).astype("<i2").tobytes())
    print(f"wrote {cues.OUT}: {x.shape[1] / SR:.1f}s, {lufs:.1f} → {cues.TARGET_LUFS} LUFS (gain {20 * math.log10(g):.1f} dB)")


def _lufs_np(x):
    """Integrated loudness, measured on 60 s slices with the sfx meter and power-averaged (gating per slice)."""
    vals = []
    for i in range(0, x.shape[1], SR * 60):
        sl = x[:, i:i + SR * 60]
        if sl.shape[1] < SR * 5:
            continue
        v = integrated_lufs(sl[0].tolist(), sl[1].tolist())
        if v > -70:
            vals.append(v)
    return 10 * math.log10(sum(10 ** (v / 10) for v in vals) / len(vals))


if __name__ == "__main__":
    main()
