#!/usr/bin/env python3
"""Watch a render the way a director would, with numbers instead of eyes.

    python3 scan.py VIDEO [--direction direction.json] [--out DIR]

Writes to DIR (default: <video name>-scan/ next to the video):
    report.md     the diagnosis: every check with PASS / WARN / FAIL and a note
    report.json   every number behind it
    chart.png     the director's timeline: thumbnails, visual energy against the
                  planned intensity, cuts, light, loudness, sound hits and sync
    sheet.jpg     one frame per beat (from direction.json) or per second
    hook.jpg      the first 2.4 s at 10 fps

Needs ffmpeg/ffprobe, numpy and Pillow. Runs in well under a minute for a 60 s reel.
"""
import argparse
import json
import math
import os
import re
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

AW = 144            # analysis width in px; area-downscaling also averages away grain
TOL = 0.07          # sync tolerance in s (about 2 frames at 30 fps)


# ---------------------------------------------------------------- media io

def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-print_format", "json",
                          "-show_streams", "-show_format", path],
                         capture_output=True, text=True, check=True).stdout
    j = json.loads(out)
    v = next(s for s in j["streams"] if s["codec_type"] == "video")
    a = next((s for s in j["streams"] if s["codec_type"] == "audio"), None)
    num, den = map(int, v["r_frame_rate"].split("/"))
    return {"w": int(v["width"]), "h": int(v["height"]), "fps": num / den,
            "duration": float(j["format"]["duration"]), "audio": a is not None}


def frames(path, fps, w, h, pix):
    ch = 1 if pix == "gray" else 3
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf",
                          f"fps={fps},scale={w}:{h}:flags=area",
                          "-f", "rawvideo", "-pix_fmt", pix, "-"],
                         capture_output=True, check=True).stdout
    n = len(raw) // (w * h * ch)
    a = np.frombuffer(raw[:n * w * h * ch], dtype=np.uint8)
    return a.reshape((n, h, w) if ch == 1 else (n, h, w, 3))


def audio_mono(path, sr=16000):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr),
                          "-f", "s16le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def grab(path, t, width):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{max(t, 0):.3f}", "-i", path,
                          "-frames:v", "1", "-vf", f"scale={width}:-2", "-f", "image2pipe",
                          "-vcodec", "png", "-"], capture_output=True).stdout
    if not raw:
        return None
    from io import BytesIO
    return Image.open(BytesIO(raw)).convert("RGB")


# ---------------------------------------------------------------- helpers

def smooth(x, n):
    if n <= 1 or len(x) == 0:
        return x.astype(np.float64)
    k = np.ones(n) / n
    pad = np.pad(x.astype(np.float64), (n // 2, n - 1 - n // 2), mode="edge")
    return np.convolve(pad, k, mode="valid")


def spans(mask, dt, min_len):
    """[(start_s, end_s)] of runs of True lasting at least min_len seconds."""
    out, start = [], None
    for i, m in enumerate(list(mask) + [False]):
        if m and start is None:
            start = i
        elif not m and start is not None:
            if (i - start) * dt >= min_len:
                out.append((round(start * dt, 2), round(i * dt, 2)))
            start = None
    return out


def peaks(x, thr, min_gap):
    """Indices of local maxima above thr (array or scalar), at least min_gap apart."""
    thr = np.broadcast_to(thr, x.shape)
    idx = [i for i in range(1, len(x) - 1)
           if x[i] > thr[i] and x[i] >= x[i - 1] and x[i] > x[i + 1]]
    keep = []
    for i in sorted(idx, key=lambda i: -x[i]):
        if all(abs(i - j) >= min_gap for j in keep):
            keep.append(i)
    return sorted(keep)


def norm01(x):
    if len(x) == 0:
        return x
    lo, hi = np.percentile(x, 5), np.percentile(x, 95)
    return np.clip((x - lo) / (hi - lo + 1e-9), 0, 1)


# ---------------------------------------------------------------- picture

def cuts(path, threshold=10.0):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-vf",
                          f"scale=320:-2,scdet=threshold={threshold}", "-an", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    out = []
    for m in re.finditer(r"lavfi\.scd\.score:\s*([\d.]+),?\s*lavfi\.scd\.time:\s*([\d.]+)", err):
        out.append({"t": round(float(m.group(2)), 3), "score": round(float(m.group(1)), 1)})
    return out


def picture(path, meta):
    fps = min(30.0, meta["fps"])
    h = int(round(AW * meta["h"] / meta["w"] / 2) * 2)
    g = frames(path, fps, AW, h, "gray")
    dt = 1 / fps
    # share of the frame (in %) that changed by more than 6 grey levels: a small
    # subject moving registers even when the mean difference is tiny
    d = np.abs(g[1:].astype(np.int16) - g[:-1].astype(np.int16))
    area = (d > 6).mean(axis=(1, 2)) * 100
    area = np.concatenate([[area[0] if len(area) else 0], area])
    energy = smooth(area, max(1, int(round(0.5 * fps))))

    # visual hits: a burst of change well above the local median
    w = max(3, int(round(0.75 * fps)))
    med = np.array([np.median(area[max(0, i - w):i + w + 1]) for i in range(len(area))])
    hit_idx = peaks(area, np.maximum(med * 1.6, med + 0.6), max(2, int(round(0.15 * fps))))
    hits = [round(i * dt, 3) for i in hit_idx]
    diff = area

    # light, focus and color on 2 samples a second
    step = max(1, int(round(fps / 2)))
    rgb = frames(path, fps / step, AW, h, "rgb24")
    light = []
    r = 0.16 * AW
    yy, xx = np.mgrid[0:h, 0:AW]
    for k, f in enumerate(rgb):
        img = Image.fromarray(f)
        lum = np.asarray(img.convert("L"), dtype=np.float32)
        blur = np.asarray(img.convert("L").filter(ImageFilter.GaussianBlur(AW * 0.05)), dtype=np.float32)
        exc = np.clip(blur - blur.mean(), 0, None)
        tot = exc.sum() + 1e-6
        py, px = np.unravel_index(np.argmax(blur), blur.shape)
        focus = float(exc[(yy - py) ** 2 + (xx - px) ** 2 <= r * r].sum() / tot)
        hsv = np.asarray(img.convert("HSV"), dtype=np.float32)
        sat = (hsv[..., 1] > 64) & (hsv[..., 2] > 50)
        hist = np.bincount((hsv[..., 0][sat] / 256 * 12).astype(int), minlength=12)[:12]
        share = hist / max(1, sat.sum())
        R, G, B = (f[..., i].astype(np.float32) for i in range(3))
        rg, yb = R - G, 0.5 * (R + G) - B
        colorful = math.hypot(rg.std(), yb.std()) + 0.3 * math.hypot(rg.mean(), yb.mean())
        light.append({
            "t": round(k * step * dt, 2),
            "luma": round(float(lum.mean()), 1),
            "contrast": round(float(lum.std()), 1),
            "focus": round(focus, 3),
            "spot": [round(px / AW, 2), round(py / h, 2)],
            "hue_families": int((share > 0.05).sum()),
            "saturated_share": round(float(sat.mean()), 3),
            "colorfulness": round(colorful, 1),
        })
    first = g[0].astype(np.float32)
    return {"fps": fps, "dt": dt, "diff": diff, "energy": energy, "hits": hits,
            "light": light, "frame0": {"luma": round(float(first.mean()), 1),
                                       "contrast": round(float(first.std()), 1)}}


# ---------------------------------------------------------------- sound

def loudness(path):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-loglevel", "verbose", "-i", path, "-vn", "-af",
                          "ebur128=peak=true:framelog=verbose", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    mom, short = [], []
    for m in re.finditer(r"t:\s*([\d.]+)\s+TARGET:.*?M:\s*([-\d.]+)\s+S:\s*([-\d.]+)", err):
        t, mv, sv = float(m.group(1)), float(m.group(2)), float(m.group(3))
        if mv > -70 and t >= 0.4:           # the 400 ms window is still filling before that
            mom.append((t, mv))
        if sv > -70 and t >= 3.0:           # the 3 s window is still filling before that
            short.append((t, sv))
    summ = err[err.rfind("Summary:"):]
    get = lambda pat: (float(re.search(pat, summ).group(1)) if re.search(pat, summ) else None)
    return {"integrated": get(r"I:\s*([-\d.]+) LUFS"), "lra": get(r"LRA:\s*([-\d.]+) LU"),
            "true_peak": get(r"Peak:\s*([-\d.]+) dBFS"), "momentary": mom, "short": short}


def onsets(x, sr=16000):
    n, hop = 1024, 256
    if len(x) < n * 2:
        return [], np.zeros(0), hop / sr
    frames_ = np.lib.stride_tricks.sliding_window_view(x, n)[::hop] * np.hanning(n)
    mag = np.log1p(20 * np.abs(np.fft.rfft(frames_, axis=1)))
    flux = np.maximum(np.diff(mag, axis=0), 0).sum(axis=1)
    flux = np.concatenate([[0], flux])
    flux /= flux.max() + 1e-9
    dt = hop / sr
    w = int(0.5 / dt)
    med = np.array([np.median(flux[max(0, i - w):i + w + 1]) for i in range(len(flux))])
    mad = np.array([np.median(np.abs(flux[max(0, i - w):i + w + 1] - med[i])) for i in range(len(flux))])
    idx = peaks(flux, np.maximum(med + 3.0 * mad * 1.4826, 0.06), int(0.08 / dt))
    # flux peaks when a transient reaches the steepest part of the Hann window, 3/4 of the way in;
    # frame i starts at i*dt, so add that lag or every onset reads ~48 ms early
    lag = 0.75 * n / sr
    return [(round(i * dt + lag, 3), round(float(flux[i]), 3)) for i in idx], flux, dt


def sound(path, dur):
    x = audio_mono(path)
    sr = 16000
    lo = loudness(path)
    ons, flux, fdt = onsets(x, sr)
    # silence beats: the floor (quietest 50 ms in each 0.6 s) drops far below the
    # piece's usual floor, e.g. the bed cut out under a line, or true silence
    win = int(0.05 * sr)
    nwin = len(x) // win
    rms = np.sqrt((x[:nwin * win].reshape(nwin, win) ** 2).mean(axis=1)) if nwin else np.zeros(0)
    db = 20 * np.log10(rms + 1e-9)
    k = 6
    floor = np.array([db[max(0, i - k):i + k + 1].min() for i in range(len(db))])
    silence = []
    if len(floor):
        typical = np.median(floor)
        silence = [sp for sp in spans((floor < typical - 18) & (np.arange(len(floor)) * 0.05 < dur - 0.6), 0.05, 0.25)
                   if sp[0] >= 0.3]
    # digital silence (true zeros) inside the piece: exposed gaps at cuts
    peak = np.abs(x[:nwin * win]).reshape(nwin, win).max(axis=1) if nwin else np.zeros(0)
    dead = [s for s in spans(peak < 1e-4, 0.05, 0.1) if 0.2 < s[0] < dur - 0.6]
    first_sound = next((i * 0.05 for i, p in enumerate(peak) if p > 0.01), None)
    return {"loudness": lo, "onsets": ons, "silence": silence, "digital_silence": dead,
            "first_sound": None if first_sound is None else round(first_sound, 2)}


def sync(hits, ons, dur, tol=TOL, trials=300):
    """Share of visual hits that land on a sound onset, and how that compares to chance."""
    if not hits or not ons:
        return None
    # strong onsets only: syllables of a voiceover are dense and would weld to
    # anything by chance; designed hits stand out of the flux
    o = np.array([t for t, st in ons if st >= 0.4])
    if len(o) < 3:
        return None
    h = np.array(hits)

    def rate(arr):
        return float(np.mean([np.min(np.abs(arr - t)) <= tol for t in h]))

    actual = rate(o)
    rng = np.random.default_rng(7)
    chance = np.mean([rate(np.mod(o + rng.uniform(1.0, max(1.5, dur - 1.0)), dur))
                      for _ in range(trials)])
    return {"hit_rate": round(actual, 3), "chance": round(float(chance), 3),
            "lift": round(actual / chance, 2) if chance > 0 else None,
            "onsets_per_s": round(len(ons) / dur, 2), "hits_per_s": round(len(hits) / dur, 2)}


# ---------------------------------------------------------------- plan

def load_direction(path):
    if not path:
        return None
    with open(path) as f:
        d = json.load(f)
    return d


def planned_curve(d, t_axis):
    beats = d.get("beats", [])
    out = np.full(len(t_axis), np.nan)
    for b in beats:
        if "intensity" not in b:
            continue
        t0, t1 = b["t"], b["t"] + b.get("dur", 0)
        out[(t_axis >= t0) & (t_axis < t1)] = b["intensity"]
    return out


# ---------------------------------------------------------------- report

def verdict(ok, warn):
    return "PASS" if ok else ("WARN" if warn else "FAIL")


def build_checks(meta, pic, snd, cut_list, syn, plan_cmp, d):
    dur = meta["duration"]
    checks = []

    def add(name, status, value, note):
        checks.append({"check": name, "status": status, "value": value, "note": note})

    f0 = pic["frame0"]
    add("Frame 0 is a picture", verdict(f0["luma"] >= 16 and f0["contrast"] >= 6, False),
        f"luma {f0['luma']}, contrast {f0['contrast']}",
        "Frame 0 is the thumbnail and the first impression. No fade from black, no empty frame.")

    e = pic["energy"]
    dt = pic["dt"]
    moving = np.where(pic["diff"] > 0.5)[0]
    t_move = round(moving[0] * dt, 2) if len(moving) else None
    add("Motion starts at once", verdict(t_move is not None and t_move <= 0.3,
                                         t_move is not None and t_move <= 0.8),
        f"{t_move} s", "Something should move in the first 0.3 s, or the swipe wins.")

    early = [t for t in pic["hits"] if t <= 3.0]
    add("Hook density (0-3 s)", verdict(len(early) >= 3, len(early) >= 2), f"{len(early)} visual events",
        "Three or more distinct visual events in the first 3 s (text in, subject move, reveal).")

    still = spans(e < 0.4, dt, 2.5)
    holds = []
    if d:
        holds = [(b["t"], b["t"] + b.get("dur", 0)) for b in d.get("beats", []) if b.get("hold")]
    unplanned = [s for s in still if not any(h0 - 0.3 <= s[0] and s[1] <= h1 + 0.3 for h0, h1 in holds)]
    longest = max([s[1] - s[0] for s in unplanned], default=0)
    add("No dead air", verdict(longest == 0, longest <= 4.0),
        f"{len(unplanned)} still span(s), longest {longest:.1f} s" + (f" at {unplanned}" if unplanned else ""),
        "A frame that does not change for 2.5 s reads as frozen unless it is a planned hold.")

    n_cut = len(cut_list)
    shots = np.diff([0] + [c["t"] for c in cut_list] + [dur])
    add("Cuts", "INFO", f"{n_cut} hard cut(s), average shot {np.mean(shots):.1f} s",
        "Report only. A continuous world with few cuts is a choice; many cuts need motivation each.")

    foc = [x["focus"] for x in pic["light"]]
    med_focus = float(np.median(foc)) if foc else 0
    cells = [("top", "middle", "bottom")[min(2, int(x["spot"][1] * 3))] + "-"
             + ("left", "centre", "right")[min(2, int(x["spot"][0] * 3))] for x in pic["light"]]
    top = max(set(cells), key=cells.count) if cells else "-"
    share = cells.count(top) / max(1, len(cells))
    add("Where the brightest point sits", "PASS" if med_focus >= 0.15 else "WARN",
        f"{top} in {share:.0%} of frames, median focus {med_focus:.2f}",
        "Squint test. The eye goes to the brightest blob: it should be the subject or the key word, "
        "or a motivated light source. Focus under 0.15 means brightness is scattered.")

    fam = [x["hue_families"] for x in pic["light"]]
    med_fam = float(np.median(fam)) if fam else 0
    add("Palette discipline", verdict(med_fam <= 3, med_fam <= 4), f"median {med_fam:.0f} hue families per frame",
        "Dominant, secondary, one accent. More hue families than that reads as unplanned.")

    if snd:
        lo = snd["loudness"]
        I, tp = lo["integrated"], lo["true_peak"]
        add("Loudness", verdict(I is not None and -15.0 <= I <= -13.0, I is not None and -16.5 <= I <= -12.0),
            f"{I} LUFS integrated, LRA {lo['lra']} LU", "Target -14 LUFS for Reels and Shorts.")
        add("True peak", verdict(tp is not None and tp <= -1.0, tp is not None and tp <= -0.1), f"{tp} dBTP",
            "Keep at or under -1 dBTP so the platform's encode does not clip.")
        fs = snd["first_sound"]
        add("Sound at frame 0", verdict(fs is not None and fs <= 0.2, fs is not None and fs <= 0.6), f"{fs} s",
            "The ear hooks as fast as the eye. First sound within 0.2 s.")
        add("No exposed digital silence", verdict(not snd["digital_silence"], len(snd["digital_silence"]) <= 1),
            f"{snd['digital_silence']}", "True zeros mid-piece sound like a broken file. Keep a room tone or bed under cuts.")
        add("A deliberate silence beat", "PASS" if snd["silence"] else "WARN", f"{snd['silence']}",
            "One drop of the sound floor (bed out, near silence) before or on the most important line is the loudest cue you have.")
        if syn:
            add("Sound lands on picture (synchresis)", verdict(syn["lift"] and syn["lift"] >= 1.4,
                                                               syn["lift"] and syn["lift"] >= 0.9),
                f"{int(syn['hit_rate'] * 100)}% of visual hits have a strong onset within {int(TOL * 1000)} ms "
                f"(chance {int(syn['chance'] * 100)}%, lift {syn['lift']})",
                "Visual events should weld to a sound far more often than chance. Dense voiceover lowers the lift; check the green dots at the hero moments.")
    if d and snd:
        planned = [t for b in d.get("beats", []) for t in b.get("hits", [])]
        if planned:
            on = np.array([t for t, _ in snd["onsets"]]) if snd["onsets"] else np.zeros(0)
            missed = [t for t in planned if not len(on) or np.min(np.abs(on - t)) > TOL]
            add("Planned sound hits landed", verdict(not missed, len(missed) <= max(1, len(planned) // 5)),
                f"{len(planned) - len(missed)}/{len(planned)} landed" + (f", missed {missed}" if missed else ""),
                "Every hit written in the beat sheet needs an onset within 70 ms of its frame.")
    if plan_cmp:
        add("Felt intensity follows the plan", verdict(plan_cmp["r"] >= 0.35, plan_cmp["r"] >= 0.15),
            f"r = {plan_cmp['r']}", "Rough proxy: planned beat intensity against measured frame change + loudness. "
            "Read the mismatch list below, not just r.")
    return checks


def write_report(out, meta, checks, extra):
    lines = [f"# Director scan: {os.path.basename(extra['video'])}", "",
             f"{meta['w']}x{meta['h']}, {meta['fps']:.0f} fps, {meta['duration']:.1f} s"
             + (", with audio" if meta["audio"] else ", no audio"), "",
             "| Check | Result | Measured | Why it matters |", "|---|---|---|---|"]
    for c in checks:
        lines.append(f"| {c['check']} | {c['status']} | {c['value']} | {c['note']} |")
    if extra.get("mismatch"):
        lines += ["", "## Where the felt intensity misses the plan", ""]
        for m in extra["mismatch"]:
            lines.append(f"- {m['t']:.1f} s ({m.get('act', '')}): planned {m['planned']}/10, measured {m['felt']}/10")
    lines += ["", "## Timeline", "",
              f"- Cuts: {[c['t'] for c in extra['cuts']]}",
              f"- Silence beats: {extra.get('silence')}",
              f"- Visual hits: {len(extra['hits'])} ({extra['hits'][:40]}{' ...' if len(extra['hits']) > 40 else ''})",
              "", "Look at chart.png, sheet.jpg and hook.jpg before trusting any number here."]
    with open(os.path.join(out, "report.md"), "w") as f:
        f.write("\n".join(lines) + "\n")


# ---------------------------------------------------------------- images

def font(size):
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()


def chart(out, path, meta, pic, snd, cut_list, plan, felt_t, felt):
    W, L = 1800, 70
    dur = meta["duration"]
    X = lambda t: L + (W - L - 20) * t / dur
    rows = [("frames", 170), ("energy", 190), ("light", 110), ("sound", 170)]
    H = sum(h for _, h in rows) + 60
    im = Image.new("RGB", (W, H), (14, 17, 20))
    dr = ImageDraw.Draw(im)
    f12, f14 = font(12), font(14)
    y = 10
    tops = {}
    for name, h in rows:
        tops[name] = (y, h)
        dr.text((8, y + 4), name, fill=(150, 160, 170), font=f14)
        dr.line([(L, y + h - 1), (W - 20, y + h - 1)], fill=(40, 46, 52))
        y += h

    # thumbnails
    y0, h = tops["frames"]
    th = h - 14
    tw = int(th * meta["w"] / meta["h"])
    n = max(1, int((W - L - 20) // (tw + 6)))
    for i in range(n):
        t = (i + 0.5) * dur / n
        fr = grab(path, t, tw * 2)
        if fr:
            im.paste(fr.resize((tw, th)), (int(X(t) - tw / 2), y0 + 6))

    # energy + plan
    y0, h = tops["energy"]
    e = pic["energy"]
    emax = max(3.0, float(np.percentile(e, 99)) * 1.1)
    pts = [(X(i * pic["dt"]), y0 + h - 8 - (h - 20) * min(1, v / emax)) for i, v in enumerate(e)]
    dr.polygon([(X(0), y0 + h - 8)] + pts + [(X(dur), y0 + h - 8)], fill=(40, 110, 105))
    if felt is not None:
        dr.line([(X(t), y0 + h - 8 - (h - 20) * v) for t, v in zip(felt_t, felt)], fill=(120, 200, 190), width=2)
    if plan is not None:
        prev = None
        for t, v in zip(felt_t, plan):
            if np.isnan(v):
                prev = None
                continue
            p = (X(t), y0 + h - 8 - (h - 20) * (v / 10))
            if prev:
                dr.line([prev, p], fill=(232, 184, 74), width=3)
            prev = p
    for t in pic["hits"]:
        dr.line([(X(t), y0 + h - 8), (X(t), y0 + h - 18)], fill=(240, 240, 240))
    for c in cut_list:
        dr.line([(X(c["t"]), y0), (X(c["t"]), y0 + h)], fill=(232, 69, 44), width=2)
    dr.text((L + 4, y0 + 4), "fill: frame change   teal line: felt intensity   gold: planned   red: hard cut   ticks: visual hits",
            fill=(150, 160, 170), font=f12)

    # light
    y0, h = tops["light"]
    lt = pic["light"]
    if lt:
        dr.line([(X(p["t"]), y0 + h - 6 - (h - 16) * p["luma"] / 255) for p in lt], fill=(230, 220, 160), width=2)
        dr.line([(X(p["t"]), y0 + h - 6 - (h - 16) * min(1, p["focus"] / 0.6)) for p in lt], fill=(232, 69, 44), width=2)
    dr.text((L + 4, y0 + 4), "cream: mean brightness   red: focus (one bright spot)", fill=(150, 160, 170), font=f12)

    # sound
    y0, h = tops["sound"]
    if snd and snd["loudness"]["momentary"]:
        lo = snd["loudness"]
        Y = lambda db: y0 + h - 8 - (h - 20) * np.clip((db + 45) / 42, 0, 1)
        for a, b in snd["silence"]:
            dr.rectangle([X(a), y0, X(b), y0 + h], fill=(50, 40, 70))
        dr.line([(X(t), Y(v)) for t, v in lo["momentary"]], fill=(180, 190, 255), width=1)
        dr.line([(X(t), Y(v)) for t, v in lo["short"]], fill=(240, 240, 255), width=2)
        if lo["integrated"] is not None:
            dr.line([(L, Y(lo["integrated"])), (W - 20, Y(lo["integrated"]))], fill=(232, 184, 74))
        for t, s in snd["onsets"]:
            dr.line([(X(t), y0 + h - 8), (X(t), y0 + h - 8 - 30 * s)], fill=(255, 140, 120))
        hits = np.array(pic["hits"]) if pic["hits"] else np.zeros(0)
        on = np.array([t for t, _ in snd["onsets"]])
        for t in hits:
            if len(on) and np.min(np.abs(on - t)) <= TOL:
                dr.ellipse([X(t) - 3, y0 + 8, X(t) + 3, y0 + 14], fill=(120, 230, 140))
        dr.text((L + 4, y0 + 18), "white: short-term LUFS   blue: momentary   gold: integrated   pink: onsets   "
                "purple: silence beats   green dots: visual hit welded to a sound", fill=(150, 160, 170), font=f12)

    # axis
    yax = H - 40
    step = 1 if dur <= 20 else (2 if dur <= 45 else 5)
    for s in range(0, int(dur) + 1, step):
        dr.line([(X(s), yax), (X(s), yax + 6)], fill=(120, 130, 140))
        dr.text((X(s) - 6, yax + 8), f"{s}", fill=(150, 160, 170), font=f12)
    im.save(os.path.join(out, "chart.png"))


def sheet(out, path, meta, times, labels, name="sheet.jpg", width=270, cols=6):
    tiles = []
    for t, lab in zip(times, labels):
        fr = grab(path, t, width)
        if fr is None:
            continue
        d = ImageDraw.Draw(fr)
        d.rectangle([0, 0, fr.width, 22], fill=(0, 0, 0))
        d.text((4, 3), lab[:44], fill=(255, 220, 90), font=font(14))
        tiles.append(fr)
    if not tiles:
        return
    tw, th = tiles[0].size
    rows = math.ceil(len(tiles) / cols)
    im = Image.new("RGB", (cols * tw, rows * th), (0, 0, 0))
    for i, tl in enumerate(tiles):
        im.paste(tl, ((i % cols) * tw, (i // cols) * th))
    im.save(os.path.join(out, name), quality=88)


# ---------------------------------------------------------------- main

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video")
    ap.add_argument("--direction", help="direction.json with beats (t, dur, intensity, hold)")
    ap.add_argument("--out")
    ap.add_argument("--no-images", action="store_true")
    a = ap.parse_args()

    meta = probe(a.video)
    out = a.out or os.path.splitext(a.video)[0] + "-scan"
    os.makedirs(out, exist_ok=True)
    d = load_direction(a.direction)

    pic = picture(a.video, meta)
    cut_list = cuts(a.video)
    snd = sound(a.video, meta["duration"]) if meta["audio"] else None
    syn = sync(pic["hits"], snd["onsets"], meta["duration"]) if snd else None

    # felt intensity: frame change + loudness, sampled every 0.25 s. Loudness is the momentary (400 ms) curve,
    # moved back 0.2 s to centre its window and smoothed over 1 s; the 3 s short-term curve smears a 1 s silence away.
    dur = meta["duration"]
    ft = np.arange(0, dur, 0.25)
    e_idx = np.clip((ft / pic["dt"]).astype(int), 0, len(pic["energy"]) - 1)
    e_s = smooth(pic["energy"], max(1, int(round(1.0 / pic["dt"]))))[e_idx]
    felt = norm01(e_s)
    if snd and snd["loudness"]["momentary"]:
        mo = np.array(snd["loudness"]["momentary"])
        grid = np.arange(0, dur, 0.05)
        loud = smooth(np.interp(grid, mo[:, 0] - 0.2, np.maximum(mo[:, 1], -60)), 20)
        felt = 0.6 * felt + 0.4 * norm01(np.interp(ft, grid, loud))
    plan = planned_curve(d, ft) if d else None
    plan_cmp, mismatch = None, []
    if plan is not None and np.isfinite(plan).sum() > 4:
        ok = np.isfinite(plan)
        r = float(np.corrcoef(plan[ok], felt[ok])[0, 1]) if np.std(plan[ok]) > 0 else 0.0
        plan_cmp = {"r": round(r, 2)}
        for b in d.get("beats", []):
            if "intensity" not in b:
                continue
            m = (ft >= b["t"]) & (ft < b["t"] + b.get("dur", 0))
            if m.any():
                mismatch.append({"t": b["t"], "act": b.get("act", ""), "planned": b["intensity"],
                                 "felt": round(float(felt[m].mean()) * 10, 1)})
        mismatch = sorted(mismatch, key=lambda m: -abs(m["planned"] - m["felt"]))[:5]

    checks = build_checks(meta, pic, snd, cut_list, syn, plan_cmp, d)
    extra = {"video": a.video, "cuts": cut_list, "hits": pic["hits"], "mismatch": mismatch,
             "silence": snd["silence"] if snd else None}
    write_report(out, meta, checks, extra)

    rep = {"meta": meta, "checks": checks, "cuts": cut_list, "visual_hits": pic["hits"],
           "frame0": pic["frame0"], "light": pic["light"],
           "energy_per_s": [round(float(v), 2) for v in pic["energy"][::max(1, int(round(1 / pic["dt"])))]],
           "felt_intensity": [round(float(v), 2) for v in felt[::4]], "sync": syn, "plan": plan_cmp,
           "mismatch": mismatch}
    if snd:
        lo = snd["loudness"]
        rep["sound"] = {"integrated": lo["integrated"], "lra": lo["lra"], "true_peak": lo["true_peak"],
                        "first_sound": snd["first_sound"], "silence": snd["silence"],
                        "digital_silence": snd["digital_silence"], "onsets": snd["onsets"]}
    with open(os.path.join(out, "report.json"), "w") as f:
        json.dump(rep, f, indent=1)

    if not a.no_images:
        chart(out, a.video, meta, pic, snd, cut_list, plan, ft, felt)
        if d and d.get("beats"):
            ts = [min(dur - 0.05, b["t"] + min(0.6, b.get("dur", 1) * 0.6)) for b in d["beats"]]
            labs = [f"{b['t']:.1f}s {b.get('act', '')}" for b in d["beats"]]
        else:
            ts = list(np.arange(0.0, dur, 1.0 if dur <= 40 else 1.5))
            labs = [f"{t:.1f}s" for t in ts]
        sheet(out, a.video, meta, ts, labs)
        hs = list(np.arange(0, min(2.4, dur), 0.1))
        sheet(out, a.video, meta, hs, [f"{t:.1f}s" for t in hs], name="hook.jpg", width=180, cols=12)

    for c in checks:
        print(f"{c['status']:5} {c['check']}: {c['value']}")
    print(f"\n-> {out}/report.md, chart.png, sheet.jpg, hook.jpg")


if __name__ == "__main__":
    main()
