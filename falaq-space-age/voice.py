"""Robot narrator. flite (cmu rms) speaks, WORLD re-tunes it to chord tones of the score, then a tin-can treatment."""
import subprocess, json, numpy as np, pyworld as pw, soundfile as sf
from concurrent.futures import ProcessPoolExecutor
from scipy.signal import butter, sosfilt, resample_poly
SR = 48000
F = ('p', 'pau f ae l aa k pau')                                   # فلق, spelled in phones so it is not "Fal-ick"
N = json.load(open('figures.json'))
L = {'a': [N['sayHook']], 'b': ['Guess what came back.'], 'c': ['Welcome to', F],
     'd': ['Old school values.'], 'e': ['Space age tools.'], 'f': ['Our word, is our bond.'], 'g': ['The coffee is always hot.'],
     'h': ['And the books are always honest.'], 'i': ['But the machines?'], 'j': ['We build those ourselves.'],
     'k': [F, 'O. S.'], 'l': [F, 'Pixel.'], 'm': ['Kuwait Delivery Manager.'], 'n': [F, 'Cockpit.'],
     'o': [N['saySales']], 'p': [F, 'We grow your business, with you.']}
SPEED = dict(a=1.2, b=1.0, c=1.1, h=1.1, j=1.12, m=1.18, o=1.12, p=1.12)
SCALE = [0, 2, 4, 7, 9]                                            # D major pentatonic keeps every line consonant with the band
def trim(x, sr):
    e = np.convolve(np.abs(x), np.ones(400) / 400, 'same'); k = np.where(e > .006)[0]; return x[max(0, k[0] - 200):k[-1] + 900]
def say(p, f):
    a = ['-p', p[1]] if isinstance(p, tuple) else ['-t', p]
    subprocess.run(['flite', '-voice', 'rms', *a, '-o', f], check=True); x, sr = sf.read(f); return trim(x, sr), sr
def make(k):
    seg = []
    for i, p in enumerate(L[k]):
        x, sr = say(p, f'build/v/raw_{k}{i}.wav'); x = x / np.abs(x).max() * .6; seg += [x, np.zeros(int(sr * (.09 if i < len(L[k]) - 1 else .02)))]
    x = np.concatenate(seg).astype(np.float64); f0, t = pw.harvest(x, sr); sp = pw.cheaptrick(x, f0, t, sr); ap = pw.d4c(x, f0, t, sr)
    v = f0 > 0; m = 12 * np.log2(np.where(v, f0, 1) / 146.83); mm = np.median(m[v]); m = (m - mm) * 1.7 + 4       # wider melody, brighter register
    tones = np.array([o * 12 + s for o in range(-2, 4) for s in SCALE]); q = tones[np.abs(m[:, None] - tones).argmin(1)].astype(float)
    hold = 11                                                       # ~55 ms steps: audible notes, no warble
    for i in range(0, len(q), hold): q[i:i + hold] = np.median(q[i:i + hold])
    q = np.convolve(np.pad(q, 2, 'edge'), np.ones(5) / 5, 'valid'); f = np.where(v, 146.83 * 2 ** (q / 12), 0)
    s = SPEED.get(k, 1.05); idx = np.clip(np.round(np.arange(0, len(f), s)).astype(int), 0, len(f) - 1); ax = np.arange(sp.shape[1]); w = np.clip(ax / 1.06, 0, sp.shape[1] - 1)
    sp2 = np.stack([np.interp(w, ax, r) for r in sp[idx]]); y = pw.synthesize(f[idx], np.ascontiguousarray(sp2), np.ascontiguousarray(ap[idx] * .75), sr)
    y = resample_poly(y, SR, sr); n = np.arange(len(y)) / SR
    y = y / np.abs(y).max(); ring = y * np.sin(2 * np.pi * 73.4 * n); d = int(.0068 * SR); comb = y.copy(); comb[d:] += .42 * y[:-d]
    y = .8 * comb + .2 * ring; hp = sosfilt(butter(2, [190 / 24000, 9500 / 24000], 'band', output='sos'), y); pres = sosfilt(butter(2, [2200 / 24000, 5200 / 24000], 'band', output='sos'), y)
    y = np.tanh((hp + .7 * pres) * 1.9); e = np.sqrt(np.convolve(y ** 2, np.ones(2400) / 2400, 'same') + 1e-4); y = y / e ** .45; y = y / np.abs(y).max() * .9
    y[:200] *= np.linspace(0, 1, 200); y[-400:] *= np.linspace(1, 0, 400); sf.write(f'build/v/{k}.wav', y, SR); return k, len(y) / SR
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as p: d = dict(p.map(make, L))
    T = json.load(open('timing.json')); bar = 240 / T['bpm']; vo = T['vo']
    json.dump(d, open('build/vo.json', 'w'))
    for i, (k, b) in enumerate(vo):
        end = b + d[k] / bar; nx = vo[i + 1][1] if i + 1 < len(vo) else T['bars']; print(f'{k} {b:6.2f} -> {end:6.2f}  {d[k]:.2f}s gap {nx - end:+.2f} bars', '  <<< OVERLAP' if end > nx else '')
