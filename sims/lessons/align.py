"""Merge a better transcript's text with another's word timings.

    python3 sims/lessons/align.py <text.txt> <timed.json> <out.json>

text.txt: lines "[start] text" (faster-whisper segments, e.g. medium.en);
timed.json: faster-whisper JSON with word timestamps (e.g. small.en).
Each text segment's words are matched to the timed words in its window
(difflib); unmatched words are spread between their matched neighbours.
Output is faster-whisper JSON (segments with words), for words.py.
"""
import difflib, json, re, sys

txt, timed, out = sys.argv[1:4]
segs = []
for line in open(txt):
    m = re.match(r'\[\s*([\d.]+)\]\s*(.*)', line)
    if m:
        segs.append((float(m.group(1)), m.group(2).strip()))
tw = [w for s in json.load(open(timed)) for w in s['words']]
norm = lambda w: re.sub(r"[^a-z0-9]", '', w.lower())
res = []
for i, (st, text) in enumerate(segs):
    nx = segs[i + 1][0] if i + 1 < len(segs) else st + 30
    win = [w for w in tw if st - 0.6 <= w[0] < nx - 0.15]
    toks = text.split()
    if not toks:
        continue
    times = [None] * len(toks)
    sm = difflib.SequenceMatcher(None, [norm(t) for t in toks], [norm(w[2]) for w in win], autojunk=False)
    for a, b, n in sm.get_matching_blocks():
        for k in range(n):
            times[a + k] = (win[b + k][0], win[b + k][1])
    t0 = win[0][0] if win else st
    t1 = win[-1][1] if win else nx - 0.2
    # fill gaps by interpolating between known neighbours
    k = 0
    while k < len(toks):
        if times[k] is None:
            j = k
            while j < len(toks) and times[j] is None:
                j += 1
            a = times[k - 1][1] if k > 0 else t0
            b = times[j][0] if j < len(toks) else t1
            if b < a:
                b = a + 0.2 * (j - k)
            step = (b - a) / (j - k)
            for q in range(k, j):
                times[q] = (a + step * (q - k), a + step * (q - k + 0.9))
            k = j
        else:
            k += 1
    res.append({'start': times[0][0], 'end': times[-1][1], 'text': text, 'words': [[a, b, ' ' + t] for t, (a, b) in zip(toks, times)]})
json.dump(res, open(out, 'w'), ensure_ascii=False)
print(len(res), 'segments')
