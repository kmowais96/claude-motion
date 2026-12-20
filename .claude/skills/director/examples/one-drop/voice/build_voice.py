# Cut the ElevenLabs take into lines and place each on the timeline, so pauses are directed, not left to the take.
# Writes out/voice.wav (48 kHz stereo, full length) and vo.json / vo.js (global word times, read by the page for captions).
#   python3 build_voice.py
import json, subprocess, numpy as np, wave

D = json.load(open('direction.json'))
SR, DUR = 48000, D['format']['duration']
words = json.load(open('voice/take-a.words.json'))
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice/take-a.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                     capture_output=True, check=True).stdout
take = np.frombuffer(raw, np.float32).astype(np.float64)
beat = {b['act'] + str(i): b for i, b in enumerate(D['beats'])}
B = lambda act, k=0: [b for b in D['beats'] if b['act'] == act][k]
HERO = D['hero_moment']

# (cut in, cut out) in the take, where the cut's first word must land on the timeline
LINES = [
    ((0.20, 1.095), 0.12),                             # One drop does  (ends 0.18 s before the 1.08 s drip, which finishes the sentence)
    ((1.095, 2.07), B('hook')['hits'][0] + 0.30),      # nothing.  (after a 0.3 s pause; cut in the take's quiet 1.09-1.11 s)
    ((2.07, 3.50), B('repeat')['t']),                # Do it every day.
    ((3.50, 4.79), B('time-lapse', 0)['t']),           # For months.  (each new beat starts on its line)
    ((4.79, 6.13), B('time-lapse', 1)['t']),           # For years.
    ((6.13, 7.25), B('hero')['t'] + 0.05),             # The stone...  (in the hush, before the hit)
    ((7.25, 8.45), HERO + 0.30),                       # gives way.  (0.3 s after the hit)
    ((8.50, 11.30), B('source')['t']),                 # The Prophet ﷺ said:
    ((11.30, 16.0), B('source')['t'] + 2.99),          # the most beloved deeds ... even if small.  (0.25 s more pause, for the plip)
    ((16.0, 17.70), B('cta')['t']),                    # Pick one small deed.
    ((17.70, 18.64), B('cta')['t'] + 1.88),            # Start tonight.  (0.12 s more pause, for the drip)
]
out = np.zeros(int(DUR * SR))
placed = []
for (a, b), first in LINES:
    inside = [w for w in words if w[1] >= a and w[2] <= b + 0.1 and not w[0].startswith('[') and not w[0].endswith(']')]
    off = first - inside[0][1]
    seg = take[int(a * SR):int(b * SR)].copy()
    f = int(0.01 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
    i = int(round((a + off) * SR)); out[i:i + len(seg)] += seg[:len(out) - i]
    placed += [{'w': w[0], 't0': round(w[1] + off, 3), 't1': round(w[2] + off, 3)} for w in inside]
# a gentle high-pass for the voice; levels are set in the mix
X = np.fft.rfft(out); fq = np.fft.rfftfreq(len(out), 1 / SR); X *= 1 / (1 + (80 / np.maximum(fq, 1e-3)) ** 4)
out = np.fft.irfft(X, len(out))
pcm = (np.clip(np.stack([out, out], 1), -1, 1) * 32767).astype('<i2')
with wave.open('out/voice.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
json.dump({'words': placed}, open('vo.json', 'w'), ensure_ascii=False, indent=0)
open('vo.js', 'w').write('window.VO=' + json.dumps({'words': placed}, ensure_ascii=False))
for p in placed: print(f"{p['t0']:6.2f} {p['t1']:6.2f} {p['w']}")
