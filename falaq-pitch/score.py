"""Original score and sound design for the Falaq film. Every sound is synthesised here: no samples.
96 BPM, 24 bars, 60.000 s. Night is maqam Bayati on D; after the 15 s split it turns to Rast on D."""
import numpy as np, sys
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR, DUR, B = 48000, 60, .625
rng = np.random.default_rng(7)
N = SR * DUR; dry = np.zeros((N + SR * 6, 2)); wet = np.zeros_like(dry)
def flt(x, f, kind='low', o=2): return sosfilt(butter(o, np.array(f) / (SR / 2), kind, output='sos'), x)
def env(n, a, d): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def put(x, t, v=1., pan=0., rv=.2):
    i = int(round(t * SR)); 
    if i < 0 or i >= N: return
    st = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * v * 1.2; e = min(len(dry), i + len(st)); dry[i:e] += st[:e - i]; wet[i:e] += st[:e - i] * rv
hz = lambda s, base=146.83: base * 2 ** (s / 12)
def string(f, d, bright=.5, damp=.996, pick=.18):                 # Karplus-Strong, then resampled to the exact pitch
    n = int(d * SR); L = int(SR / f); r = f * (L + .5) / SR; m = int(n * r) + 2 * L
    ex = flt(np.tile(rng.uniform(-1, 1, L + 1), 3), 1500 + 6500 * bright)[L + 1:2 * L + 2]; ex = ex - np.roll(ex, max(1, int(pick * L)))
    buf = np.zeros(m + L + 2); buf[:L + 1] = ex; pos = L + 1
    while pos < len(buf):                                          # one period at a time
        k = min(L, len(buf) - pos); buf[pos:pos + k] = damp * .5 * (buf[pos - L - 1:pos - L - 1 + k] + buf[pos - L:pos - L + k]); pos += k
    i = np.arange(n); return np.interp(i * r, np.arange(len(buf)), buf) * np.minimum(1, i / 60) * np.minimum(1, (n - i) / 900)
cache = {}
def oud(t, s, d=1.1, v=.5, pan=-.15, bright=.5, rv=.25):
    key = (round(s, 2), d, bright)
    if key not in cache:
        f = hz(s); x = string(f, d, bright) + .8 * string(f * 1.0022, d, bright * .8); body = flt(x, [170, 420], 'band') * 1.1 + flt(x, [500, 1500], 'band') * .5 + x * .55; cl = flt(rng.normal(0, 1, 900) * np.linspace(1, 0, 900) ** 3, 2600); body[:900] += cl * .35; cache[key] = body / np.max(np.abs(body))
    put(cache[key], t, v * rng.uniform(.9, 1.06), pan, rv)
def bass(t, s, d=.55, v=.5):
    n = int(d * SR); tt = np.arange(n) / SR; f = hz(s, 73.42); x = np.sin(TAU * f * tt) + .35 * np.sin(2 * TAU * f * tt) * np.exp(-tt * 7) + .12 * np.sin(3 * TAU * f * tt) * np.exp(-tt * 12); put(x * env(n, .006, d * .55) * np.minimum(1, (n - np.arange(n)) / 1500), t, v, 0, .04)
TAU = 2 * np.pi
def dum(t, v=.8, f=62, d=.3):
    n = int(.8 * SR); tt = np.arange(n) / SR; x = np.sin(TAU * (f * tt + 60 / 28 * (1 - np.exp(-tt * 28)) * .9)) * np.exp(-tt / d); x[:700] += flt(rng.normal(0, 1, 700), 1300) * np.linspace(1, 0, 700) ** 2 * .8; put(x, t, v, 0, .12)
def tek(t, v=.35, pan=.25, f=(1700, 6200)): n = int(.12 * SR); x = flt(rng.normal(0, 1, n), f, 'band') * env(n, .0005, .018) * 1.8 + np.sin(TAU * 820 * np.arange(n) / SR) * env(n, .0005, .02) * .45; put(x, t, v, pan, .22)
def clap(t, v=.4, pan=0):
    for k in range(4): n = int(.16 * SR); put(flt(rng.normal(0, 1, n), (900, 3600), 'band') * env(n, .0008, .02 if k < 3 else .05), t + k * .009 + rng.uniform(0, .004), v, pan + rng.uniform(-.35, .35), .4)
def shaker(t, v=.1, pan=.4): n = int(.09 * SR); put(flt(rng.normal(0, 1, n), 6000, 'high') * env(n, .012, .022), t, v, pan, .1)
def coin(t, v=.12, pan=0):
    n = int(.5 * SR); tt = np.arange(n) / SR; f = rng.uniform(2500, 3600); put(sum(np.sin(TAU * f * r * tt) * np.exp(-tt / d) * a for r, a, d in ((1, 1, .11), (1.51, .7, .08), (2.33, .5, .05), (3.1, .3, .03))), t, v, pan, .35)
def drip(t, v=.1, pan=0): n = int(.12 * SR); tt = np.arange(n) / SR; f = rng.uniform(420, 620); put(np.sin(TAU * (f * tt + 3600 * tt ** 2)) * np.minimum(1, tt / .002) * np.exp(-tt / .028), t, v, pan, .5)
def wood(t, v=.3, f=420, pan=0): n = int(.2 * SR); tt = np.arange(n) / SR; put(np.sin(TAU * f * tt) * np.exp(-tt / .03) + .6 * np.sin(TAU * f * 2.7 * tt) * np.exp(-tt / .014) + flt(rng.normal(0, 1, n), 3000) * np.exp(-tt / .006), t, v, pan, .15)
def stamp(t, v=.22): n = int(.25 * SR); tt = np.arange(n) / SR; put(np.sin(TAU * (95 * tt)) * np.exp(-tt / .05) + flt(rng.normal(0, 1, n), 900) * np.exp(-tt / .018), t, v, 0, .12)
def crack(t, v=.4, pan=0):
    for k in range(7): n = int(.05 * SR); put(flt(rng.normal(0, 1, n), (700, 5200), 'band') * env(n, .0003, .006), t + k * rng.uniform(.004, .014), v * (1 - k * .11), pan, .3)
    wood(t, v * .8, 240, pan)
def sweep(t, d, f0, f1, v, shape=1., pan0=0, pan1=0, rv=.2):       # moving band of noise: wind, paper, whoosh
    n = int(d * SR); x = rng.normal(0, 1, n + 1024); out = np.zeros(n + 2048); w = np.hanning(2048)
    for i in range(0, n - 1024, 1024): k = i / n; f = f0 * (f1 / f0) ** k; seg = np.fft.rfft(x[i:i + 2048] if len(x[i:i + 2048]) == 2048 else np.pad(x[i:], (0, 2048 - len(x[i:])))); q = np.fft.rfftfreq(2048, 1 / SR); out[i:i + 2048] += np.fft.irfft(seg * np.exp(-(np.log(np.maximum(q, 1) / f) / .55) ** 2)) * w
    k = np.linspace(0, 1, n); put(out[:n] * (k ** shape if shape > 0 else (1 - k) ** -shape) * np.minimum(1, (1 - k) * 30), t, v * 4, (pan0 + pan1) / 2, rv)
def drone(t, d, notes, v, cut=500, a=1., r=1.):
    n = int(d * SR); tt = np.arange(n) / SR
    for ch in (-1, 1):
        x = np.zeros(n)
        for s in notes:
            for det in (-.06, .05): f = hz(s + det * ch * 1.1); ph = rng.uniform(); x += sum(np.sin(TAU * (f * h * tt + ph * h)) / h ** 1.15 for h in range(1, 9))
        put(flt(x, cut) * np.minimum(1, tt / a) * np.minimum(1, (d - tt) / r) * (1 + .12 * np.sin(TAU * .4 * tt)), t, v / len(notes), .7 * ch, .35)
def ney(t, s, d, v=.2, pan=.2):
    n = int(d * SR); tt = np.arange(n) / SR; vib = .16 * np.sin(TAU * 5.2 * tt) * np.minimum(1, tt / .35); f = hz(s + vib - .7 * np.exp(-tt / .035)); ph = np.cumsum(f) / SR; br = flt(rng.normal(0, 1, n), (hz(s) * .9, hz(s) * 3.2), 'band')
    x = np.sin(TAU * ph) + .42 * np.sin(2 * TAU * ph) + .22 * np.sin(3 * TAU * ph) + .07 * np.sin(4 * TAU * ph) + br * .55; put(x * np.minimum(1, tt / .07) * np.minimum(1, (d - tt) / .12), t, v, pan, .55)
def boom(t, v=.9): n = int(2.6 * SR); tt = np.arange(n) / SR; put(np.sin(TAU * (38 * tt + 3.2 * (1 - np.exp(-tt * 14)))) * np.exp(-tt / .62) + flt(rng.normal(0, 1, n), 700) * np.exp(-tt / .07) * .6, t, v, 0, .3)

bar = lambda n: n * 4 * B
def groove(n, v=1., claps=True, full=True):                        # khaleeji 3-3-2 over sixteenth-note teks
    t = bar(n); s = B / 4
    for i in (0, 6, 8, 14) if full else (0, 8): dum(t + i * s, .78 * v)
    for i, a in ((3, .5), (4, .28), (7, .42), (10, .34), (11, .5), (13, .28), (15, .4)): tek(t + i * s + rng.uniform(-.003, .003), a * .62 * v, .3 if i % 2 else -.1)
    for i in range(16): shaker(t + i * s, (.13 if i % 4 == 2 else .07) * v)
    if claps:
        for i in (4, 12): clap(t + i * s, .36 * v)
        clap(t + 15 * s, .16 * v)
def riff(n, notes, v=.5, oct=0, bright=.6):
    for i, s in enumerate(notes):
        if s is not None: oud(bar(n) + i * B / 2, s + oct, 1.0, v * (1.12 if i % 4 == 0 else .92), bright=bright)
        if s is not None and i in (3, 7): oud(bar(n) + (i + .5) * B / 2, s + oct, .5, v * .42, bright=.4)       # risha up-stroke
def low(n, roots, v=.55):
    for i, r in zip((0, 3, 4, 7), roots): bass(bar(n) + i * B / 2, r, .5, v)
A1 = [0, None, 2, 3.5, 5, 3.5, 2, 3.5]; A2 = [5, None, 7, 5, 3.5, 2, 0, None]; B1 = [7, None, 7, 9, 7, 5, 3.5, 5]; B2 = [7, 9, 10.5, 9, 7, 5, 3.5, 2]; C1 = [12, None, 10.5, 9, 7, None, 9, 7]; C2 = [5, 7, 5, 3.5, 2, 3.5, 0, None]
D, G, A = [0, 0, 0, 7], [5, 5, 0, 5], [7, 7, 5, 2]

# 0-5 night
sweep(0, 5.2, 260, 420, .10, .4); drone(0, 13.6, (-12, -5), .13, 360, 1.5, .5)
for t, s, v in ((.25, 0, .5), (.95, 1.5, .4), (1.25, 3, .46), (1.9, 1.5, .42), (2.5, 5, .5), (2.8, 3, .38), (3.12, 1.5, .4), (3.75, 0, .5), (4.06, -2, .34), (4.38, 0, .42)): oud(t, s, 1.9, v, rv=.5, bright=.4)
for i in range(12): coin(.5 + i * B / 2, .055, .1 + i * .06)
for t in (0, 1.25, 2.5, 3.75): dum(t, .42, 54, .4)
sweep(4.1, .95, 300, 2600, .16, 2)
# 5-12.5 the jar
for n in (2, 3, 4):
    t = bar(n)
    for i in (0, 6, 8): dum(t + i * B / 4, .5, 58)
    for i in (3, 11, 14): tek(t + i * B / 4, .2)
    riff(n, [[0, None, 1.5, 3, 5, 3, 1.5, 3], [5, None, 5, 7, 8, 7, 5, 3], [7, None, 5, 3, 1.5, 3, 0, None]][n - 2], .4, bright=.45); low(n, [0, 0, -2, -2] if n == 3 else D, .4)
for i in range(38): coin(5.62 + i * .16, .035, rng.uniform(-.2, .5))
for n in range(4):
    crack(7.5 + n * B, .62, (-.3, .35, -.3, .35)[n]); dum(7.5 + n * B, .5, 50)
    for i in range(int((10.3 - 7.5 - n * B) / .17) + 2): drip(8.25 + n * B + i * .19, .085, rng.uniform(-.6, .8))
    for i in range(6): wood(10.3 + n * .3 + i * .065, .09, 900 + n * 90, .2)
sweep(11.9, .6, 1800, 200, .10, -1)
# 12.5-15 the word, the held breath, the thread
boom(12.5, .5); stamp(12.75, .5); oud(12.75, -12, 2.4, .5, rv=.8, bright=.3); stamp(13.3, .3); oud(13.75, -5, 1.5, .32, rv=.8, bright=.3)
sweep(13.7, 1.3, 180, 5200, .34, 2.6); drone(13.6, 1.42, (-12, -11.5, -5, 0), .26, 900, 1.35, .02)
for i in range(26): crack(13.8 + 1.18 * (i / 26) ** .7, .05 + .012 * i, rng.uniform(-.7, .7))
# 15 falaq
boom(15, 1.0); sweep(15, .9, 5200, 700, .55, -1.4); clap(15, .8); 
for s in (0, 7, 12, 15.5): oud(15 + s * .001, s - 12, 2.6, .5, bright=.8, rv=.6)
drone(15, 5.2, (-12, -5, 0, 7), .15, 900, .1, 1.); 
for t, s, d in ((15.31, 7, .6), (15.94, 9, .3), (16.25, 12, 1.2), (17.5, 10.5, .31), (17.81, 9, .31), (18.12, 7, .62), (18.75, 5, .3), (19.06, 3.5, .9)): ney(t, s + 12, d, .13)
for n, r, b in ((6, A1, D), (7, A2, G)): groove(n, .9); riff(n, r, .5); low(n, b)
for i in range(6): wood(15.62 + i * .15, .05, 1300)
# 20-27.5 the loom
for n, r, b in ((8, A1, D), (9, B1, G), (10, B2, A)): groove(n, .78 + .1 * (n - 8), n > 8); riff(n, r, .46); low(n, b)
for i in range(16): wood(21.5625 + i * B / 2, .26 if i % 2 else .2, 330 if i % 2 else 430, .5 if i % 2 else -.5)
for i in range(6): stamp(20.4 + i * B / 2, .26); oud(20.4 + i * B / 2, [0, 2, 3.5, 5, 7, 9][i] + 12, .9, .22, .4)
sweep(26.6, 1., 400, 3000, .16, 2)
# 27.5-37.5 the work
for n, r, b in ((11, C1, D), (12, C2, G), (13, C1, A), (14, B2, D)): groove(n); riff(n, r, .52); low(n, b)
drone(27.5, 10, (-12, -5, 0), .08, 700, .5, .5)
for t in (30, 32.5, 35): boom(t, .5); [oud(t, s, 1.6, .28, .3, .8, .5) for s in (0, 7, 12)]; stamp(t + .22, .3); sweep(t - .05, .22, 4200, 1500, .2, -1)
for i in range(11): stamp(30.55 + i * .08, .16); wood(30.55 + i * .08, .06, 500 + i * 45, .4)
for i in range(7): coin(33.25 + i * .11, .10, .1 + i * .08)
for i in range(3): wood(35.4 + i * B / 2, .2, 620 + i * 120, .4)
for i in range(6): stamp(27.75 + i * .15, .2)
# 37.5-42.5 the tangle, then one line
sweep(37.4, .5, 3000, 600, .2, -1)
for i in range(30): tek(37.65 + i * .042, .13, rng.uniform(-.2, .8), (2600, 7500))
for i in range(8): dum(37.5 + i * B / 2, .34 if i % 2 else .5, 56); oud(37.5 + i * B / 2, [0, 1, 0, 3, 1, 0, 6, 5][i], .4, .34, .3, .35)
for i in range(16): shaker(37.5 + i * B / 4, .08)
sweep(39.3, 1., 300, 4000, .2, 2.2); boom(40.3125, .55); oud(40.3125, 0, 2, .5); oud(40.3125, 12, 2, .4, .3, .8)
for t, s, d in ((40.31, 7, .6), (40.94, 9, .3), (41.25, 12, .95)): ney(t, s + 12, d, .11)
for i in (2, 3, 5, 6, 7): oud(40 + i * B / 2, [0, 0, 3.5, 5, 7, 9, 10.5, 12][i], .8, .36)
for t in (40.31, 40.94, 41.25, 41.875): dum(t, .5)
for i in range(6): clap(41.5625 + i * B / 4, .1 + i * .035)
# 42.5-47.5 Falaq OS
for n, r, b in ((17, A1, D), (18, B1, G)): groove(n, .92); riff(n, r, .5); low(n, b)
for i in range(3): stamp(43.125 + i * B / 2, .4); oud(43.125 + i * B / 2, [12, 15.5, 19][i], 1, .26, .4)
for i in range(16): wood(43.75 + i * B / 4, .05, 1500 + (i % 4) * 160, .5)
# 47.5-52.5 four panels
for i, s in enumerate((0, 5, 7, 12)):
    t = 47.5 + i * 2 * B; sweep(t - .16, .3, 700, 3200, .2, .6); boom(t, .55); clap(t, .5); [oud(t, s + k, 1.2, .34, 0, .8, .4) for k in (-12, 0, 7)]; bass(t, s % 12, .9, .55)
    for k, a in ((3, .3), (4, .4), (6, .3), (7, .4)): tek(t + k * B / 4, a); 
    dum(t + 3 * B / 2 * 1, .5)
for i in range(8): dum(51.875 + i * B / 8, .25 + i * .05, 70); tek(51.875 + i * B / 8, .16 + i * .03)
sweep(51.7, .8, 400, 5000, .26, 2.2)
# 52.5-60 home
boom(52.5, .8); drone(52.5, 6.6, (-12, -5, 0, 7), .13, 1000, .1, 1.4)
for n, r, b in ((21, C1, D), (22, C2, G)): groove(n, 1.02); riff(n, r, .5); riff(n, r, .2, 12); low(n, b)
for t, s, d in ((52.5, 12, .6), (53.12, 10.5, .3), (53.44, 9, .3), (53.75, 7, .6), (54.37, 9, .3), (54.69, 7, .31), (55, 5, .31), (55.31, 7, .31), (55.62, 5, .31), (55.94, 3.5, .31), (56.25, 2, .31), (56.56, 3.5, .31), (56.87, 0, .6)): ney(t, s + 12, d, .115)
for i in range(12): coin(54.5 + i * B / 2, .05, .2)
stamp(56.875, .5); boom(57.5, .85); clap(57.5, .5)
for i, s in enumerate((-12, -5, 0, 3.5, 7, 12)): oud(57.5 + i * .028, s, 2.5, .42, -.3 + i * .12, .7, .7)
for t, s in ((58.12, 7), (58.44, 9), (58.75, 12)): oud(t, s + 12, 1.4, .22, .3, .5, .8)

n = int(2.3 * SR); tt = np.arange(n) / SR; ir = np.stack([flt(rng.normal(0, 1, n), 5200 - 0) * np.exp(-tt / .48) for _ in range(2)], 1); ir[:int(.018 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
rev = np.stack([fftconvolve(flt(wet[:, c], 180, 'high'), ir[:, c])[:len(wet)] for c in range(2)], 1)
mix = (dry + rev * .95)[:N]; mix = np.stack([flt(mix[:, c], 28, 'high') for c in range(2)], 1)
mix /= np.percentile(np.abs(mix), 99.7); mix = np.tanh(mix * .85); mix[-int(.35 * SR):] *= np.linspace(1, 0, int(.35 * SR))[:, None] ** 2; mix *= .89 / np.max(np.abs(mix))
wavfile.write(sys.argv[1], SR, (mix * 32767).astype(np.int16))
for a in range(0, 60, 5): print(a, round(20 * np.log10(np.sqrt((mix[a * SR:(a + 5) * SR] ** 2).mean()) + 1e-9), 1), end=' | ')
