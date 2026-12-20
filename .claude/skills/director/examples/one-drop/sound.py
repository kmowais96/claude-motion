# One drop: sound. No instruments: cave air, water, stone. Every event time comes from cues.json,
# which the page writes (node capture.cjs cues cues.json), so the sound lands on the frames that drew it.
#   python3 sound.py  ->  out/one-drop.wav  (mastered to -14 LUFS, true peak <= -1 dBTP)
import json, re, subprocess, wave, numpy as np

D = json.load(open('direction.json'))
C = json.load(open('cues.json'))
SR = 48000
DUR = D['format']['duration']
N = int(DUR * SR)
rng = np.random.default_rng(7)
dry = np.zeros((N, 2))
wet = np.zeros((N, 2))          # reverb send: the cave
tt = lambda d: np.arange(int(d * SR)) / SR


def band(x, lo=None, hi=None, order=4):
    """Zero-phase band-limit by FFT mask. Fine for noise and short events."""
    X = np.fft.rfft(x, axis=0)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if lo: m *= 1 / (1 + (lo / np.maximum(f, 1e-3)) ** order)
    if hi: m *= 1 / (1 + (f / hi) ** order)
    return np.fft.irfft(X * (m[:, None] if x.ndim == 2 else m), len(x), axis=0)


def pan(x, p):
    return np.stack([x * np.sqrt((1 - p) / 2), x * np.sqrt((1 + p) / 2)], 1) * 1.414


def put(bus, x, t, g=1.0):
    i = int(round(t * SR))
    if i >= N: return
    x = x[:N - i]
    bus[i:i + len(x)] += x * g


def chirp(f0, f1, glide, decay, d):
    t = tt(d)
    f = f1 + (f0 - f1) * np.exp(-t / glide)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / decay) * np.minimum(1, t / 0.0015)


def tick(f=2300, d=0.06):           # a drop on dry stone: hard, short, bright
    t = tt(d)
    click = band(rng.standard_normal(len(t)), 1500, 9000) * np.exp(-t / 0.0025)
    ping = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.009)
    return (click * 0.8 + ping * 0.6) * np.minimum(1, t / 0.0004)


def plip(f0=900, f1=1700, d=0.18):  # a drop into water: the rising bubble (Minnaert) chirp
    x = chirp(f0, f1, 0.012, 0.03, d)
    c = tick(3200, 0.02); x[:len(c)] += 0.15 * c
    return x


def plunk():                        # the hero: deep bubble, a body thump for weight, a splash, droplets falling back
    out = np.zeros(int(1.6 * SR))
    out[:int(0.6 * SR)] += chirp(330, 820, 0.035, 0.11, 0.6) * 0.9
    b2 = chirp(560, 1150, 0.02, 0.06, 0.4) * 0.45
    i = int(0.035 * SR); out[i:i + len(b2)] += b2
    t = tt(0.7)
    thump = np.sin(2 * np.pi * np.cumsum(55 + 35 * np.exp(-t / 0.06)) / SR) * np.exp(-t / 0.16) * np.minimum(1, t / 0.003)
    out[:len(thump)] += thump * 1.1
    t = tt(0.8)
    splash = band(rng.standard_normal(len(t)), 1200, 7000) * np.minimum(1, t / 0.006) * np.exp(-t / 0.13)
    out[:len(splash)] += splash * 0.35
    for k in range(9):
        p = plip(rng.uniform(1800, 2900), rng.uniform(3000, 4200), 0.08) * rng.uniform(0.06, 0.16)
        i = int(rng.uniform(0.16, 0.75) * SR); out[i:i + len(p)] += p
    return out


def ui_tick():                      # the day counter: small, dry, to the right
    t = tt(0.03)
    return np.sin(2 * np.pi * 3400 * t) * np.exp(-t / 0.004) * 0.5


# --- bed: cave air from frame 0; drops 20 dB for the hush, swells back on the hero
air = band(rng.standard_normal((N, 2)), 40, 420, 2) * 0.9 + band(rng.standard_normal((N, 2)), 2500, 9000, 2) * 0.03
air[:, 1] = 0.75 * air[:, 1] + 0.25 * air[:, 0]
t = np.arange(N) / SR
breath = 1 + 0.18 * np.sin(2 * np.pi * t / 7.3) + 0.1 * np.sin(2 * np.pi * t / 3.1 + 1)
h0, h1 = C['hush']
lvl = np.interp(t, [0, h0 - 0.001, h0 + 0.01, h1 - 0.001, h1 + 0.05, h1 + 0.9, DUR],
                   [1, 1, 0.1, 0.1, 0.5, 1.3, 1.0])
dry += air * (breath * lvl)[:, None] * 0.11

# --- time-lapse rush: band noise that rises in pitch and level, cut on one frame
r0, r1 = C['rush']
nr = int((r1 - r0) * SR)
u = np.arange(nr) / nr
layers = [band(rng.standard_normal((nr, 2)), lo, lo * 2.2, 2) for lo in (250, 550, 1200, 2600)]
rush = sum(L * np.clip(1 - abs(u * 3 - k), 0, 1)[:, None] for k, L in enumerate(layers))
rush *= ((u ** 2.2) * 0.9 + 0.02)[:, None]
rush[-int(0.004 * SR):] *= np.linspace(1, 0, int(0.004 * SR))[:, None]   # a hard cut, not a click
put(dry, rush, r0, 0.32)

# --- drops
tl = [d for d in C['drops'] if d['kind'] == 'tl']
for d in C['drops']:
    T, k = d['land'], d['kind']
    if k == 'dry':
        x = tick(rng.uniform(2100, 2500)); put(dry, pan(x, 0.1), T, 0.55); put(wet, pan(x, 0.1), T, 0.6)
    elif k == 'tl':
        i = tl.index(d)
        gap = (tl[i + 1]['land'] - T) if i + 1 < len(tl) else 0.06
        g = 0.18 + 0.32 * min(1, gap / 0.6)           # quieter as they crowd into a patter
        x = plip(rng.uniform(800, 1300), rng.uniform(1500, 2300)) if d['wet'] else tick(rng.uniform(1900, 2800))
        p = rng.uniform(-0.1, 0.3)
        put(dry, pan(x, p), T, g); put(wet, pan(x, p), T, g * 0.8)
    elif k == 'hero':
        x = plunk(); put(dry, pan(x, 0.1), T, 0.9); put(wet, pan(x, 0.1), T, 0.8)
        bloom = band(rng.standard_normal((int(2.2 * SR), 2)), 60, 900, 2) * (np.minimum(1, tt(2.2) / 0.25) * np.exp(-tt(2.2) / 0.8))[:, None]
        put(dry, bloom, T, 0.22)
    elif k == 'plip':
        x = plip(rng.uniform(700, 950), rng.uniform(1400, 1800), 0.25); put(dry, pan(x, 0.1), T, 0.5); put(wet, pan(x, 0.1), T, 0.55)
for T in C['counter']:
    put(dry, pan(ui_tick(), 0.45), T + 0.01, 0.35)

# --- the cave: 1.4 s tail, early reflections, darker as it decays
n = int(1.6 * SR); ti = np.arange(n) / SR
ir = rng.standard_normal((n, 2)) * np.exp(-6.9 * ti / 1.4)[:, None]
ir = band(ir, 120, 5000, 2) * 0.7 + band(ir, 120, 1500, 2) * 0.6 * (ti / 1.6)[:, None]
for dt, g in ((0.017, 0.5), (0.029, 0.35), (0.047, 0.3), (0.061, 0.22)):
    ir[int(dt * SR)] += g
ir /= np.sqrt((ir ** 2).sum(0)).max()
M = 1 << int(np.ceil(np.log2(N + n)))
rev = np.stack([np.fft.irfft(np.fft.rfft(wet[:, c], M) * np.fft.rfft(ir[:, c], M), M)[:N] for c in range(2)], 1)
hush = np.interp(t, [0, h0 - 0.001, h0 + 0.005, h1 - 0.001, h1], [1, 1, 0, 0, 1])   # the cave goes quiet on one frame, tails too
mix = band(dry + rev * 0.55 * hush[:, None], 30, None, 2)


# --- master: -14 LUFS integrated, true peak <= -1 dBTP
def lufs(x):
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    r = subprocess.run(['ffmpeg', '-hide_banner', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       input=pcm, capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]), float(re.findall(r'Peak:\s+(-?[\d.inf]+) dBFS', r)[-1])


def limit(x, ceil_db=-1.3):
    up = np.fft.irfft(np.fft.rfft(x, axis=0), len(x) * 4, axis=0) * 4      # 4x oversampled for true peak
    pk = np.abs(up).max(1).reshape(-1, 4).max(1)
    need = np.minimum(1, 10 ** (ceil_db / 20) / np.maximum(pk, 1e-9))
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
    mix = limit(mix * 10 ** ((-14 - I) / 20))
I, tp = lufs(mix)
print(f'integrated {I:.1f} LUFS, true peak {tp:.1f} dBTP')
pcm = np.clip(mix, -1, 1)
pcm[:int(0.003 * SR)] *= np.linspace(0, 1, int(0.003 * SR))[:, None]
pcm[-int(0.05 * SR):] *= np.linspace(1, 0, int(0.05 * SR))[:, None]
b = (pcm * 8388607).astype('<i4')
raw = np.stack([(b >> s) & 255 for s in (0, 8, 16)], -1).astype(np.uint8).reshape(-1).tobytes()
with wave.open('out/one-drop.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(3); w.setframerate(SR); w.writeframes(raw)
