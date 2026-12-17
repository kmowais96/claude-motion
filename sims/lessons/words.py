"""Talk transcript (faster-whisper JSON) → caption words for one lesson.

    python3 sims/lessons/words.py <transcript.json> <t0> <t1> <out.json> [fixes.json]

Words keep talk-time stamps (the film adds its own offset). Fixes are
[[regex, replacement], ...] applied to the joined text of each segment before
it is split back into words, so names and Arabic terms are spelled properly.
Timing of a rewritten segment is spread over its new words in proportion to length.
"""
import json, re, sys

src, t0, t1, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
fixes = json.load(open(sys.argv[5])) if len(sys.argv) > 5 else []
res = []
for seg in json.load(open(src)):
    ws = [w for w in seg['words'] if t0 <= w[0] < t1]
    if not ws:
        continue
    text = ' '.join(w[2].strip() for w in ws)
    new = text
    for a, b in fixes:
        new = re.sub(a, b, new)
    if new == text:
        res += [{'start': round(w[0], 3), 'end': round(w[1], 3), 'text': w[2].strip()} for w in ws]
        continue
    toks = new.split()
    a, b = ws[0][0], ws[-1][1]
    tot = sum(len(t) + 1 for t in toks)
    c = a
    for t in toks:
        d = (b - a) * (len(t) + 1) / tot
        res.append({'start': round(c, 3), 'end': round(c + d * 0.92, 3), 'text': t})
        c += d
json.dump(res, open(out, 'w'), ensure_ascii=False)
print(len(res), 'words')
