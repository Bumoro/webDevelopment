# Cuts the prepared brand illustrations into moving parts for the film, and repairs the paper behind each part.  build/art -> build/art/l_*  (run after art.py)
import numpy as np, json
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from art import key
K, D = 1.5, 'build/art/'; info = {}
def load(i): return np.asarray(Image.open(f'{D}a{i:02d}.jpg').convert('RGB')).astype(float)
def poly(shape, *ps, f=.8):
    m = Image.new('L', (shape[1], shape[0]), 0); d = ImageDraw.Draw(m)
    for p in ps: d.polygon([(x * K, y * K) for x, y in p], fill=255)
    return nd.gaussian_filter(np.asarray(m).astype(float) / 255, f)
def box(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def grow(m, n): return np.clip(nd.gaussian_filter(nd.grey_dilation(m, size=(n, n)), 1.5), 0, 1)
def shift(a, dx, dy):                                       # the picture as seen dx,dy further along
    h, w = a.shape[:2]; y = np.clip(np.arange(h) + int(dy * K), 0, h - 1); x = np.clip(np.arange(w) + int(dx * K), 0, w - 1); return a[y][:, x]
def fill(a, m, src): return a * (1 - m[..., None]) + src * m[..., None]
def save(n, rgb, al):                                       # cropped, straight alpha
    y, x = np.where(al > .01); x0, x1, y0, y1 = x.min(), x.max() + 1, y.min(), y.max() + 1; Image.fromarray(np.clip(np.dstack([rgb, al * 255])[y0:y1, x0:x1], 0, 255).astype('uint8')).save(f'{D}l_{n}.png', compress_level=3); info['l_' + n] = [x0 / K, y0 / K, (x1 - x0) / K, (y1 - y0) / K]
def full(n, a): Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(f'{D}l_{n}.png' if a.shape[2] == 4 else f'{D}l_{n}.jpg', **({'compress_level': 3} if a.shape[2] == 4 else {'quality': 93})); info['l_' + n] = [0, 0, a.shape[1] / K, a.shape[0] / K]
def keyed(i, a):                                            # art.key works at the original size
    s = np.asarray(Image.fromarray(np.clip(a, 0, 255).astype('uint8')).resize((996, 1358), Image.LANCZOS)).astype(float); al = np.asarray(Image.fromarray(np.clip(key(i, s)[..., 3], 0, 255).astype('uint8')).resize((a.shape[1], a.shape[0]), Image.BICUBIC)).astype(float); rgb = a.copy(); soft = (al < 250) & (a[..., 0] - a[..., 1] > 90); rgb[soft] = [58, 29, 52]; return np.dstack([rgb, al])
red = np.asarray(Image.open(D + 'red.jpg')).astype(float); red = np.concatenate([red, red[:, ::-1]], 1); red = np.concatenate([red, red[::-1]], 0)
# 1: the man on the sand, with his shadow
a = load(1); man = [(576,724),(588,716),(602,722),(607,735),(608,762),(621,769),(627,785),(637,850),(637,866),(632,871),(630,890),(622,891),(617,882),(616,905),(610,983),(599,985),(599,994),(589,1004),(576,1007),(572,997),(577,985),(562,977),(558,905),(556,889),(546,881),(543,870),(539,858),(545,800),(548,782),(560,771),(567,762),(573,740)]
sh = [(396,1042),(396,1018),(480,998),(560,986),(580,986),(590,1006),(570,1012),(470,1034)]; m = poly(a.shape, man, sh); save('man', a, m)
b = fill(a, grow(poly(a.shape, man), 9), shift(a, 100, 0)); b = fill(b, grow(poly(a.shape, sh), 13), shift(a, 60, 75)); full('k01', keyed(1, b))
# 3: lighthouse and sea without the beam or the boat; the boat on its own
a = load(3); boat = [(713,751),(722,749),(760,776),(768,752),(800,700),(822,664),(830,668),(858,640),(884,622),(925,606),(966,590),(948,618),(925,662),(914,700),(908,740),(908,785),(918,788),(912,806),(900,822),(764,824),(745,798),(733,775)]; save('boat3', a, poly(a.shape, boat))
b = fill(a, poly(a.shape, box(735, 796, 925, 832), f=3), shift(a, -210, 14)); q = keyed(3, b); keep = poly(a.shape, [(0,1358),(0,640),(20,640),(38,425),(27,405),(30,362),(50,350),(58,318),(46,300),(66,262),(90,224),(120,224),(146,262),(162,304),(150,318),(152,350),(176,366),(182,402),(172,424),(186,650),(238,668),(262,722),(354,742),(394,797),(996,797),(996,1358)], f=.6); hot = (b[..., 0] > 190) & (b[..., 1] < 95) & (np.arange(b.shape[0])[:, None] < 797 * K); q[..., 3] = np.minimum(q[..., 3], keep * 255); q[..., 3][hot] = 0; full('k03', q)
# 4: the hammer arm, the man with the plank
a = load(4); arm = [(212,755),(222,742),(278,731),(292,742),(290,752),(262,762),(284,790),(300,798),(316,800),(326,812),(334,830),(330,850),(318,856),(306,850),(296,826),(270,798),(250,764),(240,776),(222,778)]; walk = [(762,903),(885,884),(893,832),(888,800),(896,778),(910,770),(930,774),(948,795),(968,850),(966,872),(996,868),(996,1112),(812,1112),(810,1084),(850,1058),(872,995),(890,945),(764,948)]
save('arm', a, poly(a.shape, arm)); save('walker', a, poly(a.shape, walk)); b = fill(a, grow(poly(a.shape, [p for p in arm if p[0] < 312] + [(306, 840)]), 9), shift(a, -92, -14)); b = fill(b, grow(poly(a.shape, walk), 11), shift(a, -30, 245)); full('k04', keyed(4, b))
# 6: the sailing dhow
a = load(6); boat = [(110,898),(118,882),(150,884),(160,872),(180,846),(188,820),(184,785),(170,758),(150,742),(160,740),(200,756),(240,786),(262,806),(268,798),(274,800),(272,814),(290,840),(312,880),(322,880),(312,892),(284,926),(132,926)]; save('boat6', a, poly(a.shape, boat)); b = fill(a, grow(poly(a.shape, boat, box(112, 872, 322, 930)), 9), shift(a, 250, 0)); y = np.arange(a.shape[0])[:, None] / K; m = grow(poly(a.shape, boat), 9) * (y < 866); b = fill(b, m, red[:a.shape[0], :a.shape[1]]); full('k06', keyed(6, b))
# 7: door leaves, flattened, and the wall behind them
im = Image.open(D + 'a07.jpg')
for n, q in (('doorL', [(200,330),(58,245),(55,1303),(194,1218)]), ('doorR', [(783,325),(962,238),(964,1318),(788,1218)])): im.transform((480, 1400), Image.QUAD, [v * K for p in (q[0], q[3], q[2], q[1]) for v in p], Image.BICUBIC).save(D + f'l_{n}.jpg', quality=93); info['l_' + n] = [0, 0, 320, 1400 / K]
a = load(7); m = poly(a.shape, [(36,240),(204,328),(198,1222),(36,1306)], [(780,322),(972,232),(978,1322),(784,1222)]); full('k07', keyed(7, fill(a, m, np.array([58, 29, 52.]))))
# 8: the cup, and the sleeve and paper without cup or stream
a = load(8); cup = [(625,775),(640,767),(690,763),(726,767),(742,775),(738,787),(728,800),(722,818),(712,836),(700,847),(690,853),(659,851),(653,842),(645,832),(640,818),(636,800),(631,787)]; save('cup', a, poly(a.shape, cup))
b = fill(a, grow(poly(a.shape, [(646,668),(660,660),(684,704),(694,764),(668,764),(660,715)]), 5), shift(a, 62, -130)); full('a08', fill(b, grow(poly(a.shape, box(622, 758, 756, 892), f=2), 5), shift(b, 62, -130)))
# 10: an empty table
a = load(10); b = fill(a, poly(a.shape, box(676, 470, 960, 706), f=2), shift(a, 0, -238)); b = fill(b, poly(a.shape, box(676, 698, 960, 772), f=2), shift(a, 0, -300)); full('a10', fill(b, poly(a.shape, box(685, 766, 775, 794), f=1.5), shift(a, -88, 1)))
# 12: every tool off the red, then a clean red sheet
a = load(12); H, W = a.shape[:2]; R, G = a[..., 0], a[..., 1]; isred = (R > 165) & (G < 125); sheet = nd.binary_closing(np.pad(isred, 90, mode='edge'), iterations=1)[90:-90, 90:-90]; clean = fill(a, nd.gaussian_filter(nd.binary_opening(sheet, iterations=2).astype(float), .8), red[:H, :W])
for n, bx in dict(hammer=(4,70,276,676), chisel=(270,116,410,630), ruler=(424,84,574,692), divider=(588,90,858,584), plane=(30,660,646,982)).items():
    m = poly(a.shape, box(*bx), f=0) > .5; ob = nd.binary_opening(~isred, iterations=1) & m; ob = nd.binary_fill_holes(nd.binary_dilation(ob, iterations=3)) & m; lab, k = nd.label(ob); sz = np.bincount(lab.ravel()); big = np.isin(lab, [i for i in range(1, k + 1) if sz[i] > 9000]); big = nd.binary_erosion(big, iterations=2)
    if n == 'divider': big &= ~(isred & nd.binary_opening(isred, iterations=4))
    al = nd.gaussian_filter(big.astype(float), .8); save(n, a, al); clean = fill(clean, grow(big.astype(float), 9), red[:H, :W])
full('a12', clean)
# 14: the young palm
a = load(14); palm = [(234,922),(262,905),(255,880),(300,872),(330,905),(400,868),(448,880),(420,930),(484,985),(478,1012),(400,1012),(352,1050),(350,1192),(302,1192),(302,1064),(246,1052),(232,1034),(262,985),(228,952)]; pap = np.asarray(Image.open(D + 'paper.jpg').resize((1620, 2880), Image.LANCZOS)).astype(float)[:a.shape[0], :a.shape[1]]; m = poly(a.shape, palm); save('palm', a, m); full('k14', keyed(14, fill(a, grow(m, 5), pap)))
json.dump(info, open('build/layers.json', 'w'))
