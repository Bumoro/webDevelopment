# Prepares the brand illustrations (art/, not committed) for the film: evens out the paper and red across plates,
# cuts the figures off their red background, and makes the paper and worn-red textures.  -> build/art
import numpy as np, sys
from PIL import Image
from scipy import ndimage as nd
from multiprocessing import Pool
PAPER, RED = np.array([250, 224, 178.]), np.array([232, 45, 58.])
SEED = {1: [(600, 100), (300, 400)], 2: [(700, 100), (900, 500), (200, 60)], 3: [(600, 100)], 4: [(400, 200), (640, 640), (900, 480)], 6: [(500, 100)], 7: [(500, 350)], 9: [(300, 400), (850, 400), (500, 760)], 10: [(700, 400)], 11: [(600, 100)], 13: [(560, 420), (620, 560)], 14: [(100, 100), (450, 200)]}
SUN = {1: (815, 228, 114), 4: (775, 175, 76), 6: (190, 199, 136), 7: (518, 590, 92), 14: (194, 176, 112)}
def load(i):
    a = np.asarray(Image.open(f'art/a{i:02d}.jpg').convert('RGB')).astype(float); q = a.reshape(-1, 3); L = q.mean(1)
    red = (q[:, 0] > 190) & (q[:, 1] < 85); pap = (q[:, 1] > 185) & (q[:, 0] > 225); p, r = np.median(q[pap], 0), np.median(q[red], 0)
    for c in range(3): lo, hi = sorted([(r[c], RED[c]), (p[c], PAPER[c])]); a[..., c] = np.interp(a[..., c], [0, max(lo[0], 1), max(hi[0], lo[0] + 2), 255], [0, lo[1], hi[1], 255]) if c else a[..., c] * PAPER[0] / p[0]
    return np.clip(a, 0, 255)
def key(i, a):
    R, G = a[..., 0], a[..., 1]; ink = R < 165; red = ~ink & (G < 125); lab, _ = nd.label(red); keep = {lab[y, x] for x, y in SEED[i]} - {0}
    n = np.bincount(lab.ravel()); bg = np.isin(lab, [k for k in range(1, len(n)) if k in keep]); hole = ~nd.binary_dilation(bg, iterations=1); hl, m = nd.label(hole); sz = np.bincount(hl.ravel())
    spk = np.isin(hl, np.where(sz < 420)[0]) & hole & ~ink; bg |= spk; bg = nd.binary_dilation(bg, iterations=2)
    if i in SUN: x, y, r = SUN[i]; yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]; bg |= ((xx - x) ** 2 + (yy - y) ** 2 < r * r) & (yy < (640 if i == 7 else 9999))
    dark = np.clip((205 - R) / 110, 0, 1); al = np.where(bg, dark, 1.); al = nd.gaussian_filter(al, .5); rgb = a.copy(); edge = bg & (dark > 0); rgb[edge] = [58, 29, 52]
    return np.dstack([rgb, al * 255])
def up(x, s=1.5): im = Image.fromarray(np.clip(x, 0, 255).astype('uint8')); return im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
def job(i):
    a = load(i); 
    if i == 8:                                                  # clear the receiving hand; the robot takes the cup in the film
        yy, xx = np.mgrid[:1358, :996]; m = ((xx > 742) & (yy > 770) | (xx > 690) & (yy > 846) & (yy < 1010) | (xx > 700) & (yy > 800) & (yy < 1010) & (xx > 742 - (yy - 800) * .5)) & (yy < 1190); m = nd.gaussian_filter(m.astype(float), 1.2)[..., None]; src = a[470:750, 905:990]; t = np.tile(np.concatenate([src, src[::-1]], 0), (3, 12, 1))[:1358, :996]; a = a * (1 - m) + t * m
    up(a).save(f'build/art/a{i:02d}.jpg', quality=93)
    if i == 5: up(a, 3).save('build/art/a05x.jpg', quality=92)
    if i in SEED: up(key(i, a)).save(f'build/art/k{i:02d}.png', compress_level=3)
def noise(h, w, s, r): return nd.gaussian_filter(r.standard_normal((h, w)), s, mode='wrap')
def textures():
    r = np.random.default_rng(7); H, W = 1920, 1080; a = load(6)[1040:1340, 30:960]; lo = nd.gaussian_filter(a, (40, 40, 0), mode='reflect'); d = a - lo; t = np.concatenate([d, d[::-1]], 0); t = np.tile(np.concatenate([t, t[:, ::-1]], 1), (4, 1, 1))[:H, :W]; n = noise(H, W, 90, r); n = n / n.std()
    pap = PAPER + t * 1.0 + n[..., None] * np.array([1.6, 2.4, 3.]); fib = noise(H, W, 1.1, r); pap -= (fib / fib.std() > 3.4)[..., None] * 16; Image.fromarray(np.clip(pap, 0, 255).astype('uint8')).save('build/art/paper.jpg', quality=93)
    g = (t.mean(2) + 128); Image.fromarray(np.clip(np.dstack([g + 122] * 3), 0, 255).astype('uint8')).save('build/art/grain.jpg', quality=92)
    big = noise(H, W, 55, r); big /= big.std(); f = noise(H, W, 1.3, r); f /= f.std(); v = nd.gaussian_filter(r.standard_normal((H, W)), (16, .8), mode='wrap'); v /= v.std(); w = np.clip((f + .55 * big - 2.75) * 2.2, 0, 1); w = np.maximum(w, np.clip((v + .7 * big - 3.1) * 2, 0, .9)); w = nd.gaussian_filter(w, .5)
    red = RED + t * .55 + n[..., None] * np.array([2, 1, 1]); red = red * (1 - w[..., None]) + PAPER * w[..., None]; Image.fromarray(np.clip(red, 0, 255).astype('uint8')).save('build/art/red.jpg', quality=93)
    Image.fromarray(np.dstack([np.full((H, W, 3), 255), np.clip(w * 255, 0, 255)]).astype('uint8')).save('build/art/wear.png', compress_level=3)
if __name__ == '__main__':
    with Pool(4) as p: r = p.apply_async(textures); p.map(job, range(1, 15), 1); r.get()
    c, m = Image.open(sys.argv[1]).convert('RGB'), Image.open(sys.argv[2]).convert('L'); c.putalpha(m); c.resize((1818, 497), Image.LANCZOS).save('build/art/logo.png')
