# One drop: the ElevenLabs mix. Voice (Jerry B., eleven_v4) + ElevenLabs sound effects, no instruments.
# Every event time comes from cues.json (node capture.cjs cues cues.json) and vo.json, so sound lands on drawn frames.
#   python3 build_voice.py && python3 sound_el.py  ->  out/one-drop-el.wav  (-14 LUFS integrated, true peak <= -1 dBTP)
import json, re, subprocess, wave, numpy as np

D = json.load(open('direction.json'))
C = json.load(open('cues.json'))
SR = 48000
DUR = D['format']['duration']
N = int(DUR * SR)
t = np.arange(N) / SR
rng = np.random.default_rng(11)
db = lambda g: 10 ** (g / 20)


def load(path, af=None):
    cmd = ['ffmpeg', '-v', 'error', '-i', path] + (['-af', af] if af else []) + ['-f', 'f32le', '-ac', '2', '-ar', str(SR), '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, '<f4').reshape(-1, 2).astype(float)


def band(x, lo=None, hi=None, order=4):
    X = np.fft.rfft(x, axis=0)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if lo: m *= 1 / (1 + (lo / np.maximum(f, 1e-3)) ** order)
    if hi: m *= 1 / (1 + (f / hi) ** order)
    return np.fft.irfft(X * m[:, None], len(x), axis=0)


def cut(x, a, b, fi=0.003, fo=0.02):
    """Slice seconds a..b with short fades so a trimmed clip never clicks."""
    y = x[int(a * SR):int(b * SR)].copy()
    i, o = max(1, int(fi * SR)), max(1, int(fo * SR))
    y[:i] *= np.linspace(0, 1, i)[:, None]
    y[-o:] *= np.linspace(1, 0, o)[:, None] ** 2
    return y


def norm(x, peak_db):
    return x * db(peak_db) / np.abs(x).max()


def repitch(x, r):
    """Play faster (r > 1, higher and shorter) or slower: a smaller or bigger drop."""
    n = int(len(x) / r)
    src = np.arange(n) * r
    return np.stack([np.interp(src, np.arange(len(x)), x[:, c]) for c in range(2)], 1)


def pan(x, p):                      # p in -1..1, equal power on the mono sum
    m = x.mean(1)
    return np.stack([m * np.sqrt((1 - p) / 2), m * np.sqrt((1 + p) / 2)], 1) * 1.414


FPS = D['format']['fps']
on_frame = lambda T: np.ceil(T * FPS - 1e-6) / FPS    # the first frame that shows the landing


def put(bus, x, at, g=1.0, align=0.0):
    """Place x so its sample at `align` seconds lands on `at`."""
    i = int(round((at - align) * SR))
    j = max(0, -i); i = max(0, i)
    x = x[j:j + N - i]
    bus[i:i + len(x)] += x * g


# --- ElevenLabs clips, trimmed to one event each (offsets measured on the takes; see el/waves.png)
tick_a = norm(cut(load('el/tick_a.mp3'), 0, 0.09, 0.0005, 0.03), -4)            # single drip on stone, peak at 0.007
tick_b = norm(cut(load('el/tick_b.mp3'), 0, 0.035, 0.0005, 0.015), -4)          # tighter, brighter; the take has 3 drips
plip_a = norm(cut(load('el/plip_a.mp3'), 0, 0.7, 0.001, 0.25), -6)              # drop into water, peak at 0.054
plip_b = norm(cut(load('el/plip_b.mp3'), 0.025, 0.7, 0.004, 0.25), -6)          # pre-noise cut, peak at 0.035 after trim
# hero: two takes stacked on their transients. plunk_b is all weight (80-400 Hz) and vanishes on a phone speaker;
# plunk_a carries the bubble and splash (1-3 kHz) that a phone can play.
plunk_lo = norm(cut(load('el/plunk_b.mp3'), 0.205, 3.48, 0.003, 0.6), -3)        # transient at 0.013 after trim
plunk_hi = norm(cut(load('el/plunk_a.mp3', 'acompressor=threshold=-30dB:ratio=5:attack=3:release=300:knee=3'),
                    0.255, 3.48, 0.002, 0.6), -1)                                 # squashed so the body lasts; transient at 0.011
cave = load('el/cave.mp3')
voice = load('out/voice.wav', 'acompressor=threshold=-26dB:ratio=3:attack=4:release=90:knee=4:makeup=4')

voice_bus = np.zeros((N, 2)); bed = np.zeros((N, 2)); sfx = np.zeros((N, 2)); wet = np.zeros((N, 2)); rush = np.zeros((N, 2))
wet_hero = np.zeros((N, 2))
voice_bus[:min(N, len(voice))] = voice[:N]
bt = [b['t'] for b in D['beats']] + [DUR]
h = max(i for i, v in enumerate(bt[:-1]) if v <= C['hero'])
ride = np.interp(t, [0, bt[h] - 0.05, bt[h], bt[h + 1] - 0.05, bt[h + 1], DUR], [1, 1, db(-3), db(-3), 1, 1])
voice_bus *= ride[:, None]          # the line in the hush is a step closer and quieter; ramps sit in the voice gaps

# --- bed: the ElevenLabs cave room tone from frame 0, looped with a crossfade if the reel outruns it
L = len(cave)
if L < N:
    xf = int(0.5 * SR)
    w = np.linspace(0, 1, xf)[:, None]
    loop = np.concatenate([cave[:-xf], cave[-xf:] * (1 - w) + cave[:xf] * w, cave[xf:]])
    cave = np.concatenate([loop] * (N // len(loop) + 1))
bed[:] = cave[:N] * db(8)

# --- time-lapse rush: 4.18 s of the take stretched over the two time-lapse beats, rising, cut on one frame
r0, r1 = C['rush']
stretch = (4.6 - 0.42) / (r1 - r0)
rs = load('el/rush_b.mp3', f'atrim=0.42:4.6,asetpts=PTS-STARTPTS,atempo={stretch:.4f}')
nr = int((r1 - r0) * SR)
rs = np.vstack([rs, np.zeros((max(0, nr - len(rs)), 2))])[:nr]
u = np.arange(nr) / nr
rs = norm(rs, -8) * (0.12 + 0.88 * u ** 1.8)[:, None]
rs[:int(0.15 * SR)] *= np.linspace(0, 1, int(0.15 * SR))[:, None]
rs[-int(0.004 * SR):] *= np.linspace(1, 0, int(0.004 * SR))[:, None]           # a hard cut, not a click
put(rush, rs, r0)

# --- drops: one per landing the page drew
tl = [d for d in C['drops'] if d['kind'] == 'tl']
for d in C['drops']:
    T, k = on_frame(d['land']), d['kind']
    if k == 'dry':
        x = tick_a                                           # the bigger single drip: these three are said to land
        x = pan(x, 0.1); put(sfx, x, T, 1.0, 0.007); put(wet, x, T, 0.9, 0.007)
    elif k == 'tl':
        i = tl.index(d)
        gap = (tl[i + 1]['land'] - d['land']) if i + 1 < len(tl) else 0.06
        g = db(-14 * (1 - min(1, gap / 0.6)) - 3)                # quieter as they crowd into a patter
        if d['wet']:
            src, al = (plip_a, 0.054) if i % 2 else (plip_b, 0.035)
        else:
            src, al = (tick_a, 0.007) if i % 2 else (tick_b, 0.001)
        r = rng.uniform(0.85, 1.35)
        x = pan(repitch(src, r), rng.uniform(-0.25, 0.35))
        put(sfx, x, T, g, al / r); put(wet, x, T, g * 0.7, al / r)
    elif k == 'hero':
        lo, hi = pan(plunk_lo, 0.05), pan(plunk_hi, 0.05)
        put(sfx, lo, T, 1.0, 0.013); put(sfx, hi, T, 1.0, 0.011)
        put(wet, lo, T, 0.5, 0.013); put(wet_hero, hi, T, 1.0, 0.011)
    elif k == 'plip':
        x = pan(repitch(plip_b, 0.9), 0.1); put(sfx, x, T, db(-3), 0.035 / 0.9); put(wet, x, T, db(-3), 0.035 / 0.9)
tick_hi = norm(band(tick_b, 2500, None, 2), -4)
for T in C['counter']:
    put(sfx, pan(tick_hi, 0.45), on_frame(T + 0.01), db(-16), 0.001)

# --- the cave: 1.4 s tail, early reflections, darker as it decays; the hero gets the same cave at 3 s
def cave_ir(T60):
    n = int((T60 + 0.2) * SR); ti = np.arange(n) / SR
    ir = rng.standard_normal((n, 2)) * np.exp(-6.9 * ti / T60)[:, None]
    ir = band(ir, 120, 5000, 2) * 0.7 + band(ir, 120, 1500, 2) * 0.6 * (ti / ti[-1])[:, None]
    for dt, g in ((0.017, 0.5), (0.029, 0.35), (0.047, 0.3), (0.061, 0.22)):
        ir[int(dt * SR)] += g
    return ir / np.sqrt((ir ** 2).sum(0)).max()


def convolve(x, ir):
    M = 1 << int(np.ceil(np.log2(N + len(ir))))
    return np.stack([np.fft.irfft(np.fft.rfft(x[:, c], M) * np.fft.rfft(ir[:, c], M), M)[:N] for c in range(2)], 1)


rev = convolve(wet, cave_ir(1.4)) + convolve(wet_hero, cave_ir(3.0)) * 1.2

# --- duck the bed and the rush 6 dB under the voice (fast attack, slow release)
env = np.abs(voice_bus).max(1)
blk = 240
e = env[:N // blk * blk].reshape(-1, blk).max(1)
sm = np.empty_like(e); cur = 0.0
a_att, a_rel = np.exp(-blk / (0.02 * SR)), np.exp(-blk / (0.3 * SR))
for i, v in enumerate(e):
    cur = v + (cur - v) * (a_att if v > cur else a_rel)
    sm[i] = cur
sm = np.interp(t, (np.arange(len(sm)) + 0.5) * blk / SR, sm)
duck = 1 - (1 - db(-6)) * np.clip(sm / db(-30), 0, 1)

# --- the hush: water, rush and reverb stop on one frame; the room drops 20 dB; the voice stays
h0, h1 = C['hush']
gate = np.interp(t, [0, h0 - 0.004, h0, h1 - 0.02, h1 - 0.015, DUR], [1, 1, 0, 0, 1, 1])
room = np.interp(t, [0, h0 - 0.004, h0, h1 - 0.001, h1 + 0.05, h1 + 0.9, DUR], [1, 1, db(-20), db(-20), 0.5, 1.25, 1.0])

mix = (voice_bus
       + bed * (room * duck)[:, None]
       + rush * duck[:, None]
       + (sfx + rev * 0.5) * gate[:, None])
mix = band(mix, 30, None, 2)


# --- master: -14 LUFS integrated, true peak <= -1 dBTP
def lufs(x):
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    r = subprocess.run(['ffmpeg', '-hide_banner', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       input=pcm, capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]), float(re.findall(r'Peak:\s+(-?[\d.inf]+) dBFS', r)[-1])


def limit(x, ceil_db=-1.3):
    up = np.fft.irfft(np.fft.rfft(x, axis=0), len(x) * 4, axis=0) * 4      # 4x oversampled for true peak
    pk = np.abs(up).max(1).reshape(-1, 4).max(1)
    need = np.minimum(1, db(ceil_db) / np.maximum(pk, 1e-9))
    la = int(0.002 * SR)
    g = np.array([need[max(0, i - la):i + la].min() for i in range(0, len(need), 64)])
    g = np.repeat(g, 64)[:len(x)]
    rel = np.exp(-1 / (0.08 * SR))
    out = np.empty_like(g); cur = 1.0
    for i, v in enumerate(g):
        cur = v if v < cur else v + (cur - v) * rel
        out[i] = cur
    return x * out[:, None]


mix /= np.abs(mix).max()
for _ in range(3):
    I, _tp = lufs(mix)
    mix = limit(mix * db(-14 - I))
I, tp = lufs(mix)
print(f'integrated {I:.1f} LUFS, true peak {tp:.1f} dBTP')
pcm = np.clip(mix, -1, 1)
pcm[:int(0.003 * SR)] *= np.linspace(0, 1, int(0.003 * SR))[:, None]
pcm[-int(0.05 * SR):] *= np.linspace(1, 0, int(0.05 * SR))[:, None]
b = (pcm * 8388607).astype('<i4')
raw = np.stack([(b >> s) & 255 for s in (0, 8, 16)], -1).astype(np.uint8).reshape(-1).tobytes()
with wave.open('out/one-drop-el.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(3); w.setframerate(SR); w.writeframes(raw)
