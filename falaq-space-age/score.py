"""Soundtrack: original electro-swing in D, 132 BPM, 26 bars. Notes are written here, played by fluidsynth with the MIT-licensed
MuseScore General soundfont, then joined by a synthesised oud, theremin, effects and the robot narrator. The picture follows this grid."""
import hashlib, json, os, subprocess, sys, numpy as np, mido
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d, uniform_filter1d
T = json.load(open('timing.json')); BPM = T['bpm']; Q = 60 / BPM; BAR = 4 * Q; DUR = T['bars'] * BAR; SR = 48000; TAU = 2 * np.pi
N = int(round(DUR * SR)); M = N + 3 * SR; rng = np.random.default_rng(11); SF = '/usr/share/sounds/sf3/MuseScore_General_Full.sf3'
sw = lambda b: np.floor(b) + (lambda f: f / .5 * .63 if f <= .5 else .63 + (f - .5) / .5 * .37)(b - np.floor(b))
sec = lambda bar, beat=0: bar * BAR + sw(beat) * Q
# ---------------------------------------------------------------- note writing
ST = {}
def nt(stem, prog, bar, beat, p, d=.5, v=90, pan=64, hum=.004):
    ST.setdefault((stem, prog, pan), []).append((max(0, sec(bar, beat) + rng.normal(0, hum)), max(.05, d * Q), p, int(np.clip(v + rng.normal(0, 4), 1, 127))))
def ch(stem, prog, bar, beat, ps, d=.4, v=90, pan=64):
    for p in ps: nt(stem, prog, bar, beat, p, d, v, pan)
n = lambda s: {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[s[0]] + (1 if '#' in s else -1 if 'b' in s else 0) + 12 * (int(s[-1]) + 1)
V = {'D69': 'F#3 A3 B3 E4 A4', 'B7b9': 'D#3 A3 C4 F#4 B4', 'Em9': 'G3 B3 D4 F#4 B4', 'A13': 'G3 C#4 F#4 A4 B4', 'Gmaj9': 'F#3 B3 D4 A4', 'Gm6': 'E3 Bb3 D4 G4', 'F#m7': 'E3 A3 C#4 F#4', 'Bm7': 'D3 A3 D4 F#4 A4',
     'D13': 'F#3 C4 E4 B4', 'F13': 'A3 Eb4 G4 D5', 'Ab13': 'C4 F#4 Bb4 F5', 'B13': 'D#4 A4 C#5 G#5', 'A7#5': 'C#4 G4 B4 F5', 'Bb7': 'D3 Ab3 C4 E4', 'Dm6': 'F3 A3 B3 D4'}
V = {k: [n(x) for x in s.split()] for k, s in V.items()}
ROOT = dict(D69='D2', B7b9='B1', Em9='E2', A13='A1', Gmaj9='G1', Gm6='G1', Bm7='B1', D13='D2', F13='F2', Ab13='G#1', B13='B1', Bb7='A#1', Dm6='D2'); ROOT.update({'F#m7': 'F#2', 'A7#5': 'A1'}); ROOT = {k: n(v) for k, v in ROOT.items()}
third = lambda c: 3 if c in ('Em9', 'Gm6', 'F#m7', 'Bm7', 'Dm6') else 4
DR = lambda bar, beat, p, v=90, pan=64: nt('drums', -1, bar, beat, p, .2, v, pan)
KICK, SN, RIM, HH, OH, RIDE, CR, CR2, TL, TM, TH, TAMB, COW = 36, 38, 37, 42, 46, 51, 49, 57, 43, 47, 50, 54, 56
def walk(bar, c, nxt, v=100):
    r, t = ROOT[c], third(c); a = ROOT[nxt] + (1 if ROOT[nxt] < r else -1); line = [r, r + t, r + 7, a if abs(a - r) < 13 else r + 9]
    for i, p in enumerate(line): nt('bass', 32, bar, i, p, .92, v if i % 2 == 0 else v - 8)
    nt('bass', 32, bar, 3.5, line[3] - 1 if bar % 2 else r + 7, .3, v - 25)
def swing(bar, v=1., four=True):
    for b in range(4):
        if four: DR(bar, b, KICK, 92 * v)
        DR(bar, b, RIDE, (78 if b % 2 else 66) * v, 84)
        if b % 2: DR(bar, b + .5, RIDE, 58 * v, 84); DR(bar, b, SN, 92 * v); DR(bar, b, HH, 60 * v, 40)
        else: DR(bar, b + .5, HH, 52 * v, 40)
    DR(bar, 2.5, SN, 34 * v); DR(bar, 1.5, SN, 28 * v)
def stab(bar, beat, c, d=.28, v=108, fall=False):
    ch('brass', 61, bar, beat, V[c], d, v, 50); ch('brass', 57, bar, beat, [p - 12 for p in V[c][:3]], d, v - 6, 80); ch('brass', 56, bar, beat, [p + 12 for p in V[c][-2:]], d, v - 4, 58)
    ch('brass', 65, bar, beat, V[c][1:4], d, v - 18, 90)
def mel(bar, notes, v=100, oct=0, stems=(('lead', 56, 54, 0), ('keys', 11, 74, 0), ('lead', 65, 84, -12))):
    for b, s, d in notes:
        for st, pr, pan, o in stems: nt(st, pr, bar, b, n(s) + oct + o, d * .92, v - (12 if pr != 56 else 0), pan)
def fill(bar, start=2., v=1.):
    k = 0; b = start
    while b < 4 - 1e-6: DR(bar, np.floor(b) + (b % 1) * 1, [SN, SN, TH, TH, TM, TM, TL, KICK][int((b - start) / (4 - start) * 7.99)], (70 + 45 * (b - start) / (4 - start)) * v); b += .25; k += 1
THEME = [[(0, 'A4', .5), (.5, 'B4', .5), (1, 'D5', 1), (2, 'F#5', 1.4), (3.5, 'E5', .5)], [(0, 'D#5', 1), (1, 'F#5', .5), (1.5, 'A5', 1.4), (3, 'F#5', .5), (3.5, 'D#5', .5)],
         [(0, 'G5', 1.4), (1.5, 'F#5', .5), (2, 'E5', 1), (3, 'B4', .5), (3.5, 'D5', .5)], [(0, 'C#5', 1), (1, 'E5', .5), (1.5, 'F#5', 1.6), (3.5, 'A4', .5)]]
# --- bars 0-2: the hook. One big stab, then a spy bass and a ticking clock, then nothing but the clock
stab(0, 0, 'D69', .5, 120); DR(0, 0, CR, 115); DR(0, 0, KICK, 120)
for b in range(2):
    for i, p in enumerate([38, 38, 41, 43, 44, 43, 41, 36] if b == 0 else [38, 38, 41, 43, 44, 45, 46, 45]):
        nt('bass', 32, b, i * .5, p, .42, 104 if i % 2 == 0 else 88)
    for i in range(8): DR(b, i * .5, HH, 74 if i % 2 == 0 else 50, 40)
    for i in (1, 3): DR(b, i, RIM, 88); ch('str', 45, b, i, V['Dm6'], .2, 78, 60)
ch('brass', 61, 1, 3.5, V['A7#5'], .25, 98, 60)
for i in range(4): DR(2, i, COW if i == 9 else RIM, 70)
for i in range(10): DR(2, 3 + i / 10, SN, 40 + 7 * i)
DR(2, 3, CR2, 35)
# --- bars 3-6: drop
for b, c in zip(range(3, 7), ('D69', 'B7b9', 'Em9', 'A13')):
    walk(b, c, {3: 'B7b9', 4: 'Em9', 5: 'A13', 6: 'Gmaj9'}[b]); swing(b); mel(b, THEME[b - 3], 104)
    for bt in (1.5, 3) if b % 2 else (.5, 2.5): stab(b, bt, c, .25, 88)
DR(3, 0, CR, 120); stab(3, 0, 'D69', .4, 118); fill(6, 3)
# --- bars 7-10: the old days. Lounge trio, oud (added below), no kick
for b, cs in zip(range(7, 11), (('Gmaj9', 'Gmaj9'), ('Gm6', 'Gm6'), ('F#m7', 'B7b9'), ('Em9', 'A7#5'))):
    for h, c in enumerate(cs):
        nt('bass', 32, b, h * 2, ROOT[c], 1.5, 92); nt('bass', 32, b, h * 2 + 1.5, ROOT[c] + 7, .5, 76)
        for bt in (.5, 1.5): ch('keys', 11, b, h * 2 + bt, V[c], .5, 66, 76)
        ch('str', 48, b, h * 2, [p + 12 for p in V[c][-3:]], 2, 46, 40)
    for bt in range(4): DR(b, bt, RIDE, 50, 84); DR(b, bt + .5, HH, 38, 40)
    for bt in (1, 3): DR(b, bt, RIM, 62)
mel(7, [(0, 'F#5', 2.6), (3, 'D5', .9)], 74, 0, (('str', 73, 90, 0),)); mel(8, [(0, 'E5', 2.6), (3, 'Bb4', .9)], 74, 0, (('str', 73, 90, 0),)); mel(9, [(0, 'C#5', 1.8), (2, 'D#5', 1.8)], 74, 0, (('str', 73, 90, 0),)); mel(10, [(0, 'D5', 1.8), (2, 'F5', 1.8)], 78, 0, (('str', 73, 90, 0),))
fill(10, 3, .8)
# --- bars 11-18: the machines. Low riff, then four hits climbing in minor thirds
for b in range(11, 13):
    for i, p in enumerate([38, None, 38, 41, None, 38, 44, 43]):
        if p: nt('bass', 32, b, i * .5, p, .42, 106); nt('brass', 57, b, i * .5, p + 12, .25, 84, 80); nt('brass', 67, b, i * .5, p + 12, .25, 88, 44)
    swing(b, .9); DR(b, 0, TL, 90)
stab(12, 3, 'A7#5', .2, 100); stab(12, 3.5, 'A7#5', .2, 108); DR(11, 0, CR, 100)
for k, (s, c) in enumerate(zip(T['products'], ('D13', 'F13', 'Ab13', 'B13'))):
    for i in range(6):
        ab = s * 4 + i; b, bt = int(ab // 4), ab % 4
        if ab >= 74: c = 'A7#5'
        r = ROOT[c]; nt('bass', 32, b, bt, [r, r + 7, r + 9 if c != 'A7#5' else r + 8, r + 10, r + 9 if c != 'A7#5' else r + 8, r + 7][i] + (12 if r < 31 else 0), .85, 104); DR(b, bt, KICK, 100)
        if i % 2: DR(b, bt, SN, 100); DR(b, bt + .5, OH, 58, 40)
        else: DR(b, bt + .5, HH, 60, 40)
        for z in range(4): nt('blip', 80, b, bt, 1, .01, 1) if False else None
    b, bt = int(s), (s % 1) * 4; stab(b, bt, ('D13', 'F13', 'Ab13', 'B13')[k], .3, 120); DR(b, bt, CR if k % 2 == 0 else CR2, 112); a = s * 4 + 3.5; stab(int(a // 4), a % 4, ('D13', 'F13', 'Ab13', 'A7#5')[k], .2, 92)
    a = s * 4 + 4.5
    if k < 3: mel(int(a // 4), [((a % 4) + z * .5, ['A4', 'C5', 'D5'][z] if k == 0 else ['C5', 'D5', 'F5'][z] if k == 1 else ['F5', 'F#5', 'G#5'][z], .4) for z in range(3) if (a % 4) + z * .5 < 4], 92)
# --- bar 19: lift-off. Chromatic climb and a roll into the number
for i in range(16):
    p = 45 + i; nt('bass', 32, 19, i / 4 * 1., p - 9 if p - 9 < 50 else 50, .22, 90 + i)
    ch('brass', 61, 19, i * .25, [p + 12, p + 16, p + 20], .22, 56 + 4 * i, 60); DR(19, i * .25, SN, 42 + 5 * i); ch('str', 48, 19, i * .25, [p + 24, p + 28], .3, 50 + 4 * i, 40)
for i in range(4): DR(19, i, KICK, 80 + 10 * i)
# --- bars 20-22: shout chorus
stab(20, 0, 'D69', .9, 125); DR(20, 0, CR, 127); DR(20, 0, CR2, 110)
for b, c, nx in ((20, 'D69', 'Bm7'), (21, 'Bm7', 'Gmaj9'), (22, 'Gm6', 'A13')):
    walk(b, c, nx, 106); swing(b, 1.05); ch('str', 48, b, 0, [p + 12 for p in V[c][-3:]], 3.8, 66, 40)
for bt in (1.5, 3, 3.5): stab(20, bt, 'D69', .22, 86)
for bt in (0, 1.5, 3): stab(21, bt, 'Bm7', .25, 100)
for bt in (0, 1.5): stab(22, bt, 'Gm6', .25, 104)
stab(22, 3, 'A13', .25, 112); fill(22, 2)
mel(21, [(0, 'F#5', .5), (.5, 'A5', .5), (1, 'B5', 1.5), (3, 'A5', .5), (3.5, 'F#5', .5)], 104); mel(22, [(0, 'E5', .5), (.5, 'G5', .5), (1, 'Bb5', 1.5), (3, 'A5', .9)], 106)
# --- bars 23-25: sign-off
for b, c, nx in ((23, 'D69', 'Em9'), (24, 'Em9', 'D69')): walk(b, c, nx, 100); swing(b, .95)
DR(23, 0, CR, 115); stab(23, 0, 'D69', .4, 112); mel(23, THEME[0], 88); mel(24, [(0, 'G5', 1), (1, 'F#5', .5), (1.5, 'E5', 1), (3, 'C#5', .5), (3.5, 'E5', .5)], 92); stab(24, 3, 'A13', .3, 100); fill(24, 3)
stab(25, 0, 'D69', .35, 124); DR(25, 0, CR, 120); DR(25, 0, KICK, 120); nt('bass', 32, 25, 0, 38, 1.6, 115); ch('keys', 11, 25, 0, [n('A5'), n('B5'), n('E6')], 3, 90, 74)
stab(25, 1.5, 'D69', .2, 118); DR(25, 1.5, SN, 115)
# ---------------------------------------------------------------- render stems
def render(stem):
    mf = mido.MidiFile(ticks_per_beat=960); us = 500000; tk = lambda s: int(round(s * 1920)); chn = 0
    for (st, pr, pan), ev in ST.items():
        if st != stem: continue
        c = 9 if pr == -1 else chn; chn += (pr != -1) + (chn == 8); tr = mido.MidiTrack(); mf.tracks.append(tr); msgs = [(0, -1, mido.Message('control_change', channel=c, control=10, value=pan))]
        if pr == -1: msgs += [(0, -2, mido.Message('program_change', channel=9, program=32))]
        else: msgs.append((0, -2, mido.Message('program_change', channel=c, program=pr)))
        for t, d, p, v in ev: msgs += [(tk(t), 1, mido.Message('note_on', channel=c, note=int(p), velocity=v)), (tk(t + d), 0, mido.Message('note_off', channel=c, note=int(p)))]
        last = 0
        for t, _, m in sorted(msgs, key=lambda q: (q[0], q[1])): tr.append(m.copy(time=t - last)); last = t
    mf.save(f'build/st/{stem}.mid'); h = hashlib.md5(open(f'build/st/{stem}.mid', 'rb').read()).hexdigest(); hf = f'build/st/{stem}.md5'
    if not (os.path.exists(hf) and open(hf).read() == h): subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '.5', '-r', str(SR), '-O', 'float', '-T', 'wav', '-F', f'build/st/{stem}.wav', SF, f'build/st/{stem}.mid'], check=True, capture_output=True); open(hf, 'w').write(h)
    x = subprocess.run(['sox', f'build/st/{stem}.wav', '-t', 'f32', '-'], capture_output=True).stdout; x = np.frombuffer(x, np.float32).reshape(-1, 2).astype(float); o = np.zeros((M, 2)); k = min(M, len(x)); o[:k] = x[:k]; return stem, o
stems = ['drums', 'bass', 'brass', 'lead', 'keys', 'str']
with ThreadPoolExecutor(4) as p: S = dict(p.map(render, stems))
def flt(x, f, kind='low', o=2): return sosfilt(butter(o, np.array(f) / (SR / 2), kind, output='sos'), x, axis=0)
def norm(x, r): e = np.abs(x).max(); return x * r / e
mus = np.zeros((M, 2)); send = np.zeros((M, 2)); fx = np.zeros((M, 2)); fsend = np.zeros((M, 2))
G = dict(drums=.9, bass=.72, brass=.62, lead=.5, keys=.42, str=.34); RV = dict(drums=.10, bass=.02, brass=.2, lead=.24, keys=.3, str=.4)
for k in stems:
    x = norm(S[k], 1.); x = np.tanh(x * 1.5) / 1.1 if k in ('drums', 'brass') else x; x = flt(x, 140, 'high') if k in ('brass', 'lead', 'keys', 'str') else x; mus += x * G[k]; send += x * G[k] * RV[k]
# ---------------------------------------------------------------- synthesised players
def put(x, t, v=1., pan=0., rv=.2, bus=None, sb=None):
    bus, sb = (fx, fsend) if bus is None else (bus, sb); i = int(round(t * SR))
    if i < 0: x = x[-i:]; i = 0
    s = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * v * 1.3; e = min(M, i + len(s)); bus[i:e] += s[:e - i]; sb[i:e] += s[:e - i] * rv
tt = lambda d: np.arange(int(d * SR)) / SR
def string(f, d, bright=.5, damp=.9962, pick=.18):
    m0 = int(d * SR); L = int(SR / f); r = f * (L + .5) / SR; m = int(m0 * r) + 2 * L; ex = flt(np.tile(rng.uniform(-1, 1, L + 1), 3), 1500 + 6500 * bright)[L + 1:2 * L + 2]; ex = ex - np.roll(ex, max(1, int(pick * L)))
    buf = np.zeros(m + L + 2); buf[:L + 1] = ex; pos = L + 1
    while pos < len(buf): k = min(L, len(buf) - pos); buf[pos:pos + k] = damp * .5 * (buf[pos - L - 1:pos - L - 1 + k] + buf[pos - L:pos - L + k]); pos += k
    i = np.arange(m0); return np.interp(i * r, np.arange(len(buf)), buf) * np.minimum(1, i / 60) * np.minimum(1, (m0 - i) / 900)
def oud(t, p, d=1., v=.5, pan=-.25, bright=.6):
    f = 440 * 2 ** ((p - 69) / 12); x = string(f, d, bright) + .8 * string(f * 1.0022, d, bright * .8) + .25 * string(f / 2, d, .3); put(flt(x, [170, 420], 'band') * 1.1 + flt(x, [500, 1500], 'band') * .5 + x * .5, t, v, pan, .25, mus, send)
def oudline(bar, notes, v=.5):
    for b, p, d in notes: oud(sec(bar, b), p, d * Q + .5, v * rng.uniform(.9, 1.08))
oudline(1, [(2, 62, .5), (2.5, 63.5, .5), (3, 66, .5), (3.5, 69, .5)], .5)
oudline(2, [(3.25, 57, .25), (3.5, 60.5, .25), (3.75, 61, .25)], .6)
# the old days: an oud taqsim-ish line; neutral second and sixth give it the Gulf colour
oudline(7, [(0, 69, .5), (.5, 71, .5), (1, 74, .7), (1.75, 74, .25), (2, 73, .5), (2.5, 71, .5), (3, 69, .7), (3.75, 67, .25)], .62)
oudline(8, [(0, 70, .5), (.5, 69, .5), (1, 67, .7), (1.75, 67, .25), (2, 65.5, .5), (2.5, 67, .5), (3, 70, .9)], .62)
oudline(9, [(0, 69, .5), (.5, 73, .5), (1, 76, .7), (1.75, 74, .25), (2, 75, .5), (2.5, 72, .5), (3, 69, .5), (3.5, 71, .5)], .62)
oudline(10, [(0, 67, .5), (.5, 71, .5), (1, 74, .5), (1.5, 78, .5), (2, 77, .5), (2.5, 73, .5), (3, 71, .25), (3.25, 73, .25), (3.5, 74, .25), (3.75, 75, .25)], .62)
for b in (11, 12): oudline(b, [(0, 50, .5), (1, 50, .5), (1.5, 53, .5), (2.5, 50, .5), (3, 56, .5), (3.5, 55, .5)], .4)
def theremin(t, notes, v=.12, pan=.35):
    d = sum(x[1] for x in notes); x = tt(d + .3); p = np.zeros(len(x)); a = 0
    for m, l in notes: p[int(a * SR):] = m; a += l
    k = int(.09 * SR); p = uniform_filter1d(uniform_filter1d(p, k, mode='nearest'), k, mode='nearest'); p += .28 * np.sin(TAU * 5.8 * x) * np.minimum(1, x / .25); ph = TAU * np.cumsum(440 * 2 ** ((p - 69) / 12)) / SR
    y = np.sin(ph) + .3 * np.sin(2 * ph) + .14 * np.sin(3 * ph) + .05 * np.sin(4 * ph); put(y * np.minimum(1, x / .08) * np.minimum(1, (d + .3 - x) / .3), t, v, pan, .5, mus, send)
theremin(sec(4, 0), [(78, 2 * Q), (81, 2 * Q), (79, 3 * Q), (78, Q), (76, 2 * Q), (78, 2 * Q)], .085)
theremin(sec(19), [(57 + i, Q / 4) for i in range(12)] + [(69 + 2 * i, Q / 4) for i in range(4)] + [(78, .5 * Q)], .13); theremin(sec(20, 2), [(81, 2 * Q), (78, 2 * Q), (81, 2 * Q), (79, 2 * Q), (82, 2 * Q)], .085)
theremin(sec(25, 1.6), [(81, .2), (86, .25), (74, .35)], .1)
nz = lambda d: rng.normal(0, 1, int(d * SR))
def clap(t, v=.3):
    for k in range(4): x = nz(.16); y = np.arange(len(x)) / SR; put(flt(x, (900, 3600), 'band') * np.exp(-y / (.02 if k < 3 else .05)), t + k * .009, v, rng.uniform(-.4, .4), .25, mus, send)
for b in range(7, 11):
    for bt in (0, .75, 1.5, 2, 2.75, 3.5): clap(b * BAR + bt * Q, .13 if bt % 1 else .2)          # khaleeji 3-3-2 hand claps, straight against the swing
for b in list(range(3, 7)) + list(range(11, 19)) + [20, 21, 22, 23, 24]:
    for bt in range(4):                                                                             # the modern half: a sub kick and a tight clap under the band
        x = tt(.32); put(np.sin(TAU * (46 * x + 2.3 * (1 - np.exp(-x * 34)))) * np.exp(-x / .13), b * BAR + bt * Q, .62, 0, 0, mus, send)
        if bt % 2: clap(b * BAR + bt * Q, .2)
P16 = {0: [62, 66, 69, 74], 1: [65, 69, 72, 77], 2: [68, 72, 75, 80], 3: [71, 75, 78, 83]}
for k, s in enumerate(T['products']):                                                                # computer arpeggio
    for i in range(24):
        x = tt(.1); f = 440 * 2 ** ((P16[k][[0, 2, 1, 3, 2, 3, 1, 2][i % 8]] + 12 - 69) / 12); y = np.sign(np.sin(TAU * f * x)) * .5 + np.sin(TAU * f * x); put(flt(y, 5200) * np.exp(-x / .035), s * BAR + i * Q / 4, .055, .6 * np.sin(i), .35, mus, send)
# ---------------------------------------------------------------- effects
def sweep(t, d, f0, f1, v, shape=1., p0=0, p1=0, rv=.2):
    x = nz(d + .1); m = int(d * SR); out = np.zeros(m + 4096); w = np.hanning(2048)
    for i in range(0, m, 1024):
        g = x[i:i + 2048]; g = np.pad(g, (0, 2048 - len(g))); f = f0 * (f1 / f0) ** (i / m); q = np.fft.rfftfreq(2048, 1 / SR); out[i:i + 2048] += np.fft.irfft(np.fft.rfft(g * w) * np.exp(-(np.log2((q + 1) / f) / .55) ** 2))
    k = np.linspace(0, 1, m); y = out[:m] * (k ** shape if shape > 0 else (1 - k) ** -shape) * np.minimum(1, (1 - k) * 25) * np.minimum(1, k * 60); y = y / (np.abs(y).max() + 1e-9); pan = p0 + (p1 - p0) * k
    s = np.stack([y * np.cos((pan + 1) * np.pi / 4), y * np.sin((pan + 1) * np.pi / 4)], 1) * v; i = max(0, int(t * SR)); e = min(M, i + m); fx[i:e] += s[:e - i]; fsend[i:e] += s[:e - i] * rv
def bubble(t, d, v=.12, p0=-1, p1=1, base=210):                       # flying dhow: a warm two-stroke hum with a wobbling whistle
    x = tt(d); k = x / d; dop = base * (1.25 - .5 / (1 + np.exp(-(k - .5) * 14))); ph = TAU * np.cumsum(dop) / SR; am = .55 + .45 * np.sin(TAU * 13 * x); y = (np.sin(ph) + .5 * np.sin(2 * ph + np.sin(TAU * 7 * x)) + .3 * np.sin(5.02 * ph)) * am + .35 * np.sin(4 * ph + 3 * np.sin(TAU * 6 * x)); y *= np.sin(np.pi * k) ** .8; pan = p0 + (p1 - p0) * k
    s = np.stack([y * np.cos((pan + 1) * np.pi / 4), y * np.sin((pan + 1) * np.pi / 4)], 1) * v; i = int(t * SR); e = min(M, i + len(s)); fx[i:e] += s[:e - i]; fsend[i:e] += s[:e - i] * .3
def beep(t, f0, f1, d=.09, v=.12, pan=0): x = tt(d); ph = TAU * np.cumsum(np.linspace(f0, f1, len(x))) / SR; put((np.sin(ph) + .3 * np.sin(3 * ph)) * np.sin(np.pi * x / d) ** .5, t, v, pan, .3)
def click(t, v=.2, f=1900, pan=0): x = tt(.05); put(np.sin(TAU * f * x) * np.exp(-x / .004) + flt(nz(.05), 2500, 'high') * np.exp(-x / .003) * .7 + np.sin(TAU * f * .31 * x) * np.exp(-x / .01), t, v, pan, .08)
def coin(t, v=.12, pan=0):
    x = tt(.6); f = rng.uniform(2500, 3400); put(sum(np.sin(TAU * f * r * x) * np.exp(-x / d) * a for r, a, d in ((1, 1, .13), (1.51, .7, .1), (2.33, .5, .06), (3.1, .3, .04))), t, v, pan, .25)
def bell(t, f=1318, v=.2, d=.8): x = tt(d * 2); put(sum(np.sin(TAU * f * r * x) * np.exp(-x / (d * q)) * a for r, a, q in ((1, 1, 1), (2.76, .5, .5), (5.4, .3, .25), (8.9, .15, .12))), t, v, .1, .4)
def zap(t, v=.2, pan=0, f0=2600, f1=180, d=.28): x = tt(d); ph = TAU * np.cumsum(f1 + (f0 - f1) * np.exp(-x * 16)) / SR; put((np.sin(ph) + .4 * np.sin(2 * ph)) * np.exp(-x / .1), t, v, pan, .35)
def boom(t, v=.8): x = tt(1.6); put(np.sin(TAU * (40 * x + 3 * (1 - np.exp(-x * 15)))) * np.exp(-x / .4) + flt(nz(1.6), 800) * np.exp(-x / .06) * .5, t, v, 0, .12)
def pop(t, v=.25, f=300, pan=0): x = tt(.09); put(np.sin(TAU * (f * x + 4200 * x ** 2)) * np.exp(-x / .025), t, v, pan, .15)
boom(0, .7); sweep(0, .5, 5000, 400, .3, -1.2)
for i in range(22): click(.12 + i * .062 * (1 + i * .012), .13, 1700 + 30 * (i % 5), rng.uniform(-.4, .4))
for i in range(14): coin(.25 + i * .19, .05, rng.uniform(-.7, .7))
bell(sec(1, 3.2), 1568, .16, .5); sweep(sec(2, 0) - .25, .3, 700, 4000, .12, 2)
for i in range(4): click(sec(2, i), .3, 900 if i % 2 else 1200)
beep(sec(2, 3.1), 700, 1500, .08, .14); sweep(sec(2, 2), 2 * Q, 250, 7000, .42, 2.5); boom(sec(3), .85); bubble(sec(3) - .1, 2.4, .17, -1, 1); bubble(sec(4, 2), 2.6, .09, 1, -1, 280); bubble(sec(6), 2.0, .1, -1, .6, 240)
sweep(sec(7) - .45, .5, 3500, 300, .26, 1.5)
def pour(t, d, v=.1):                                                  # coffee into a finjan: bubbles rising in pitch as the cup fills
    k = 0
    while k < d: x = tt(.05); f = 500 + 900 * k / d + rng.uniform(-120, 160); put(np.sin(TAU * (f * x + 1800 * x ** 2)) * np.exp(-x / .012), t + k, v * rng.uniform(.4, 1), .2, .2); k += rng.uniform(.012, .035)
    x = nz(d); put(flt(x, (1500, 5000), 'band') * np.hanning(len(x)), t, v * .35, .2, .1)
pop(sec(7, .3), .2, 240); pour(sec(8, 1.6), 1.5, .16); bell(sec(8, 3.8), 2350, .05, .25); pop(sec(9, 2.4), .2, 300)
for i in range(6): click(sec(9, 3) + i * .09, .13, 1400 + 120 * i, .3)
bell(sec(10, 1.6), 1760, .13, .4); coin(sec(10, 1.6), .1)
sweep(sec(11) - .3, .35, 400, 5000, .28, 2); boom(sec(11), .5)
for i in range(7): beep(sec(12, 2.2) + i * .055, 500 + 160 * i, 700 + 190 * i, .05, .07, .3)
for k, s in enumerate(T['products']): t = s * BAR; sweep(t - .28, .3, 600, 6000, .26, 2.2, -.8 if k % 2 else .8, 0); boom(t, .5); zap(t + .02, .12, .5 if k % 2 else -.5); pop(t + .16, .2, 260 + 60 * k); [beep(t + BAR * .8 + i * .07, 900 + 200 * (i * (k + 1) % 4), 1000 + 160 * i, .05, .06, .4) for i in range(5)]
t = sec(19); x = tt(BAR); r = flt(nz(BAR), 420) * 3 + flt(nz(BAR), (500, 2600), 'band') * .7; put(r * (x / BAR) ** 1.4, t, .22, 0, .2)
for i in range(46): click(t + BAR * (1 - (1 - i / 46) ** 1.7) * .98, .08 + .1 * i / 46, 1300 + 24 * i, .3 * np.sin(i))
sweep(sec(19, 1), 3 * Q, 200, 9000, .34, 2.4); boom(sec(20), 1.); bell(sec(20), 1174.7, .2, 1.2); bell(sec(20) + .07, 1760, .16, 1.); [coin(sec(20) + .05 + i * .06 + rng.uniform(0, .04), .07, rng.uniform(-.8, .8)) for i in range(34)]
for a in (21.75, 22.4): pop(a * BAR, .24, 280); bell(a * BAR, 1568, .07, .3)
sweep(sec(23) - .35, .4, 500, 5000, .24, 2); bubble(sec(23, 2), 2.4, .08, 1, -1, 260); pop(sec(24, 1.5), .2); zap(sec(25, 1.5), .13, 0, 1200, 2400, .16)
beep(sec(25, 2.6), 880, 1320, .09, .13); beep(sec(25, 2.95), 1320, 1760, .13, .13); sweep(sec(25, 3.1), .9 * Q, 250, 5000, .2, 2.5, -.6, .6)
# ---------------------------------------------------------------- narrator and mix
vo = np.zeros(M); vs = np.zeros((M, 2))
for k, b in T['vo']:
    sr, y = wavfile.read(f'build/v/{k}.wav'); y = y.astype(float) / 32768; i = int(b * BAR * SR); vo[i:i + len(y)] += y; vs[i:i + len(y)] += y[:, None] * .1
vo *= .8; g = maximum_filter1d(np.abs(vo), int(.16 * SR)); g = uniform_filter1d((g > .03).astype(float), int(.09 * SR))
def ir(d, pre, hi, seed):
    r = np.random.default_rng(seed); x = np.arange(int(d * 3 * SR)) / SR; y = np.stack([flt(r.normal(0, 1, len(x)), hi), flt(r.normal(0, 1, len(x)), hi)], 1) * np.exp(-x / (d / 3))[:, None]; y = np.concatenate([np.zeros((int(pre * SR), 2)), y]); return y / np.sqrt((y ** 2).sum(0))
rev = lambda s, d, hi, sd: flt(np.stack([fftconvolve(s[:, c], ir(d, .018, hi, sd)[:, c])[:M] for c in (0, 1)], 1), 200, 'high')
mus = mus + rev(send, 1.7, 6500, 1); fxm = fx + rev(fsend, 1.5, 7000, 2) + rev(vs, .8, 5000, 3) * .8
# the old days play through an old radio: band-limited with light crackle, opening back up at bar 11
a, b = int(7 * BAR * SR), int(11 * BAR * SR); w = np.zeros(M); w[a:b] = 1; w = uniform_filter1d(w, int(.05 * SR)); old = flt(flt(mus, 3600), 170, 'high') * 1.35; mus = mus * (1 - .62 * w[:, None]) + old * .62 * w[:, None]
cr = np.zeros(M); ix = rng.integers(a, b, 150); cr[ix] = rng.uniform(-1, 1, 150); cr = flt(cr, (1200, 7000), 'band'); fxm += (cr / np.abs(cr).max() * .05 * w)[:, None]
mid = flt(mus, (900, 4200), 'band'); mus = (mus - mid * .6 * g[:, None]) * (1 - .4 * g[:, None]); fxm = (fxm - flt(fxm, (800, 4500), 'band') * .55 * g[:, None]) * (1 - .35 * g[:, None])                     # duck under the voice, deepest where speech lives
k = np.zeros(M)                                                                                                     # light pump from the four-on-the-floor
for br in list(range(3, 7)) + list(range(11, 19)) + [20, 21, 22, 23, 24]:
    for bt in range(4): i = int((br * BAR + bt * Q) * SR); L = int(.2 * SR); k[i:i + L] = np.maximum(k[i:i + L], np.linspace(1, 0, L) ** 1.5)
mus *= (1 - .13 * k)[:, None]
mix = mus * .5 + fxm * .82 + vo[:, None] * .95
env = np.sqrt(uniform_filter1d((mix ** 2).mean(1), int(.05 * SR)) + 1e-9); mix *= (np.minimum(1, (.24 / env)) ** .35)[:, None]                 # glue
mix = mix[:N]; f = int(.18 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
def limit(x, g):
    y = x * g; c = .84; p = maximum_filter1d(np.abs(y).max(1), 481); gr = np.minimum(1, c / np.maximum(p, 1e-9)); return y * uniform_filter1d(gr, 241)[:, None]
def lufs(x):
    wavfile.write('build/tmp.wav', SR, x.astype(np.float32)); r = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'build/tmp.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; return float(r.rsplit('I:', 1)[1].split('LUFS')[0])
g = 1.
for _ in range(4): g *= 10 ** ((-13.8 - lufs(limit(mix, g))) / 20)
mix = limit(mix, g); print('LUFS', lufs(mix), 'peak', np.abs(mix).max().round(3), 'len', len(mix) / SR); wavfile.write(sys.argv[1] if len(sys.argv) > 1 else 'build/score.wav', SR, (mix * 32767).astype(np.int16))
wavfile.write('build/vo_only.wav', SR, (vo[:N] * 32767).astype(np.int16)); wavfile.write('build/bed.wav', SR, (np.clip((mus * .5 + fxm * .82)[:N] * g, -1, 1) * 32767).astype(np.int16))
# drive data for lip-sync and beat-reactive picture, one value per frame
F = T['fps']; e = [float(np.sqrt((vo[int(i * SR / F):int((i + 1) * SR / F)] ** 2).mean())) for i in range(int(round(DUR * F)))]; m = max(e); json.dump([round(min(1, x / m * 1.5), 3) for x in e], open('build/mouth.json', 'w'))
