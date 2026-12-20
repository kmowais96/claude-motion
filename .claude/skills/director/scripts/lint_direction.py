#!/usr/bin/env python3
"""Check a beat sheet (direction.json) before any picture is built.

    python3 lint_direction.py direction.json

A model left alone fills every undecided choice with the safest average. This
script finds those gaps: lanes left empty or "default", adjectives standing in
for decisions, text that cannot be read in the time it is on screen, a flat
intensity curve, motifs planted and never paid off. Exit code 1 on errors.
"""
import json
import re
import sys

LANES = ["picture", "movement", "light", "camera", "sound", "type"]
DEFAULTS = {"", "-", "...", "default", "defaults", "none", "n/a", "na", "tbd", "todo", "same",
            "same as before", "as before", "standard", "normal", "auto", "basic", "generic", "usual"}
DELIBERATE = re.compile(r"^(hold|silence|still|off|none|nothing|static|locked)\b\s*[:(—–-]\s*\S", re.I)
VAGUE = ["cinematic", "epic", "smooth", "dynamic", "beautiful", "engaging", "modern", "sleek", "nice",
         "cool", "professional", "high quality", "high-quality", "4k", "stunning", "amazing", "awesome",
         "premium", "polished", "vibes", "aesthetic", "eye-catching", "catchy", "fancy"]
LIGHT_WORDS = ["dark", "dim", "light up", "lights up", "bright", "glow", "shadow", "flare", "silhouette",
               "spot", "rim", "dawn", "dusk", "night", "lit"]
ANTICIPATION = ["wind", "anticip", "counter", "crouch", "pull back", "coil", "squash"]
FOLLOW = ["settle", "overshoot", "follow", "lag", "tail", "overlap", "drag", "bounce", "ripple"]


class Lint:
    def __init__(self):
        self.errors, self.warns = [], []

    def e(self, where, msg):
        self.errors.append(f"ERROR {where}: {msg}")

    def w(self, where, msg):
        self.warns.append(f"WARN  {where}: {msg}")


def words(s):
    return re.findall(r"[\w'’]+", s or "")


def caption_text(c):
    if isinstance(c, dict):
        return " ".join(str(v) for v in c.values())
    return c or ""


def lane_ok(v):
    if not isinstance(v, str):
        return False
    s = v.strip().lower().rstrip(".")
    return s not in DEFAULTS


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    d = json.load(open(sys.argv[1]))
    L = Lint()

    # ---------------------------------------------------------- the film
    for k in ["idea", "feel", "send_to", "world", "hero_object", "key_light"]:
        if not str(d.get(k, "")).strip():
            L.e("film", f"'{k}' is empty. Decide it before any beat.")
    if len(words(d.get("idea", ""))) > 30:
        L.w("film", "the idea runs past 30 words. If it needs more than one sentence, it is two videos.")
    pal = d.get("palette", {})
    if not pal.get("accent"):
        L.e("film", "palette has no accent. One accent colour, and it must mean something.")
    if len([v for v in pal.values() if v]) > 6:
        L.w("film", "more than 6 palette colours. Dominant, secondary, accent, text, emphasis is enough.")
    fams = {str(v).split()[0].lower() for v in d.get("fonts", {}).values() if v}
    if len(fams) > 3:
        L.e("film", f"{len(fams)} font families {sorted(fams)}. Three at most.")
    fmt = d.get("format", {})
    dur = float(fmt.get("duration") or 0)
    beats = d.get("beats", [])
    if not beats:
        L.e("film", "no beats.")
        report(L, d)
        return
    if not dur:
        dur = beats[-1]["t"] + beats[-1].get("dur", 0)
        L.w("film", f"format.duration missing; using {dur:.2f} s from the beats.")

    # ---------------------------------------------------------- beats
    t_expect = 0.0
    motif_hits = {m: 0 for m in d.get("motifs", [])}
    sound_named, silence_beats, light_changes = 0, 0, 0
    cams = []
    ant, fol = False, False
    for i, b in enumerate(beats):
        where = f"beat {i + 1} @{b.get('t', '?')}s ({b.get('act', '')})"
        t, bd = b.get("t"), b.get("dur")
        if t is None or bd is None:
            L.e(where, "needs t and dur.")
            continue
        if abs(t - t_expect) > 0.05:
            L.e(where, f"starts at {t} but the previous beat ends at {t_expect:.2f}. Beats must tile the timeline.")
        t_expect = t + bd
        for lane in LANES:
            v = b.get(lane)
            if not lane_ok(v):
                L.e(where, f"'{lane}' is {v!r}. An undecided lane is a safe guess; write the decision"
                           " (or 'hold: <why>' / 'silence: <why>' if nothing happening is the decision).")
            elif not DELIBERATE.match(v):
                vague = [x for x in VAGUE if re.search(rf"\b{re.escape(x)}\b", v.lower())]
                if vague and not re.search(r"\d", v):
                    L.w(where, f"'{lane}' leans on {vague}. Replace adjectives with decisions:"
                               " which curve, how many frames, which direction, which sound.")
        text = " ".join(str(b.get(k, "")) for k in LANES + ["caption", "vo", "transition"])
        low = text.lower()
        for m in motif_hits:
            if m.lower() in low:
                motif_hits[m] += 1
        snd = str(b.get("sound", "")).lower()
        if lane_ok(b.get("sound")) and not snd.startswith("none"):
            sound_named += 1
        if any(x in snd for x in ["silence", "drop", "cut out", "cuts out", "dry voice", "bed out", "mute"]):
            silence_beats += 1
        if any(x in str(b.get("light", "")).lower() for x in LIGHT_WORDS):
            light_changes += 1
        cams.append(str(b.get("camera", "")).strip().lower())
        mv = str(b.get("movement", "")).lower()
        ant = ant or any(x in mv for x in ANTICIPATION)
        fol = fol or any(x in mv for x in FOLLOW)

        cap = caption_text(b.get("caption", ""))
        plain = cap.replace("*", "")
        if plain.strip():
            cps = len(plain) / max(bd, 0.01)
            nw = len(words(plain))
            # text that echoes the voice is read with the ear's help; text alone is not
            warn_at, err_at = (24, 30) if b.get("vo") else (15, 20)
            if cps > err_at:
                L.e(where, f"caption runs {cps:.1f} chars/s{' with voice' if b.get('vo') else ' with no voice'}. "
                           "Nobody can read that; give it more time or cut words.")
            elif cps > warn_at:
                L.w(where, f"caption runs {cps:.1f} chars/s (aim under {warn_at} "
                           f"{'when it echoes the voice' if b.get('vo') else 'when there is no voice'}).")
            if nw >= 3 and bd < 1.0:
                L.w(where, f"{nw} words held {bd:.2f} s. A readable state needs at least 1 s.")
            n_emph = len(re.findall(r"\*[^*]+\*", cap)) if isinstance(b.get("caption"), str) else 1
            if str(b.get("emphasis", "")).lower().startswith("none"):
                n_emph = 1
            if n_emph == 0:
                L.w(where, "caption has no *payoff word*. Mark the one word that carries the point.")
            elif n_emph > 1:
                L.w(where, f"caption has {n_emph} emphasised spans. One per caption, or none of them lands.")
        vo = b.get("vo", "")
        if vo:
            wpm = len(words(vo)) / max(bd, 0.01) * 60
            if wpm > 280:
                L.w(where, f"{len(words(vo))} spoken words in {bd:.1f} s ({wpm:.0f} wpm). Give the line more room.")
        if bd > 4.0 and not b.get("hold"):
            L.w(where, f"{bd:.1f} s with no 'hold': true. Something should change at least every ~3 s.")
        if b.get("hits"):
            bad = [h for h in b["hits"] if not (t - 0.01 <= h <= t + bd + 0.01)]
            if bad:
                L.e(where, f"hits {bad} fall outside the beat.")

    all_vo = sum(len(words(b.get("vo", ""))) for b in beats)
    if all_vo and all_vo / dur * 60 > 175:
        L.w("voice", f"{all_vo / dur * 60:.0f} wpm across the video. Reels that land sit around 130-170.")
    if abs(t_expect - dur) > 0.2:
        L.e("film", f"beats end at {t_expect:.2f} s but the duration is {dur:.2f} s.")

    # ---------------------------------------------------------- shape
    first = beats[0]
    if first.get("dur", 0) > 3.0:
        L.w("hook", f"the first beat lasts {first['dur']} s. The hook should land and pay off inside ~2-3 s.")
    if len(words(caption_text(first.get("caption", "")).replace("*", ""))) > 9:
        L.w("hook", "hook caption over 9 words. It must read in one second.")
    ints = [b.get("intensity") for b in beats]
    if all(isinstance(x, (int, float)) for x in ints):
        mean = sum(ints) / len(ints)
        sd = (sum((x - mean) ** 2 for x in ints) / len(ints)) ** 0.5
        if sd < 1.2:
            L.w("shape", f"intensity barely moves (sd {sd:.1f}). A flat curve plays as monotone.")
        if first.get("intensity", 0) < 6:
            L.w("hook", "hook intensity under 6. The first beat is a peak, not a warm-up.")
        hero = d.get("hero_moment")
        if hero is not None:
            hb = next((b for b in beats if b["t"] <= hero < b["t"] + b["dur"]), None)
            if hb is None:
                L.e("shape", f"hero_moment {hero} s is not inside any beat.")
            else:
                if hb.get("intensity", 0) < max(ints):
                    L.w("shape", f"the hero beat ({hb['t']} s) is not the most intense beat. Spend everything there.")
                pre = [b.get("intensity", 0) for b in beats if b["t"] < hb["t"] and b["t"] > 3.0]
                if pre and min(pre) > hb.get("intensity", 0) - 3:
                    L.w("shape", "no dip of 3+ before the hero beat. Give the audience a breath so the peak can rise.")
                if not (0.5 * dur <= hero <= 0.9 * dur):
                    L.w("shape", f"hero moment at {hero / dur:.0%} of the runtime. It usually lands at 55-85%.")
        else:
            L.e("film", "no hero_moment. Pick the one moment the whole video builds to.")
    else:
        L.w("shape", "give every beat an intensity 1-10, so the curve can be planned and measured.")

    last = beats[-1]
    if last.get("act", "").lower() != "cta":
        L.w("ending", "the last beat is not marked act 'cta'.")
    elif motif_hits and not any(m.lower() in " ".join(str(last.get(k, "")) for k in LANES + ["caption"]).lower()
                                for m in motif_hits):
        L.w("ending", "the CTA uses none of the motifs. Make the call to action the final state of a motif.")
    for m, n in motif_hits.items():
        if n < 2:
            L.w("motifs", f"'{m}' appears in {n} beat(s). Plant it early, pay it off later, or cut it.")
    if not motif_hits:
        L.w("motifs", "no motifs. One object or device that recurs and changes is what makes it feel designed.")
    if sound_named / len(beats) < 0.7:
        L.w("sound", f"only {sound_named}/{len(beats)} beats name a sound. Plan sound with the picture, not after.")
    if silence_beats == 0:
        L.w("sound", "no silence beat. One planned drop (bed out, dry voice or true silence) is the loudest cue.")
    if light_changes == 0:
        L.w("light", "light never changes. Let light carry at least one turn of the story.")
    if len(set(cams)) <= 1:
        L.w("camera", "the camera does the same thing in every beat.")
    if not ant:
        L.w("movement", "no anticipation anywhere (wind-up, counter-move). Big actions need a wind-up.")
    if not fol:
        L.w("movement", "no follow-through anywhere (settle, overshoot, lagging parts).")
    house(L, d, beats)
    report(L, d)


def house(L, d, beats):
    """The Tazkiyyah Guide's standing rules, when the sheet says "channel": "tazkiyyah"."""
    if str(d.get("channel", "")).lower() != "tazkiyyah":
        return
    instruments = ["music", "instrumental", "piano", "guitar", "drum", "strings", "synth", "beat drop", "808"]
    for i, b in enumerate(beats):
        snd = str(b.get("sound", "")).lower()
        hit = [x for x in instruments if x in snd]
        if hit:
            L.w(f"beat {i + 1} @{b.get('t')}s", f"sound names {hit}. House rule: no instruments; use voice, "
                                               "recitation, foley and ambience.")
    text = " ".join(str(b.get(k, "")) for b in beats for k in ["vo", "caption", "picture"]).lower()
    if any(x in text for x in ["hadith", "narrated", "prophet", "ﷺ", "sahih", "sunan", "qur", "ayah", "surah"]) \
            and not d.get("sources"):
        L.e("sources", "the script cites the Quran, a hadith or the Prophet ﷺ but 'sources' is empty. "
                       "Every quote needs collection, number and grading.")
    for i, b in enumerate(beats):
        pic = str(b.get("picture", "")).lower()
        if any(x in pic for x in ["prophet", "companion", "sahab"]) and \
                any(x in pic for x in ["face", "figure", "character", "person", "man ", "woman", "portrait"]):
            L.e(f"beat {i + 1} @{b.get('t')}s", "the picture may depict a Prophet or Companion. "
                                               "Tell it through objects, places and light instead.")
    if not any("tazkiyyah" in str(b.get(k, "")).lower() for b in beats[-2:] for k in ["caption", "picture", "type"]):
        L.w("ending", "the end card does not show @TheTazkiyyahGuide.")


def report(L, d):
    for line in L.errors + L.warns:
        print(line)
    print(f"\n{len(L.errors)} error(s), {len(L.warns)} warning(s) in '{d.get('title', 'untitled')}'.")
    sys.exit(1 if L.errors else 0)


if __name__ == "__main__":
    main()
