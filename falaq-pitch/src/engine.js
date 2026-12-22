/* Block-print engine: everything on screen is drawn by this file and scenes.js.
   No images except the master logo. Deterministic: frame n always renders the same. */
const W = 1920, H = 1080, FPS = 30, DUR = 60;
const C = {
  sand: '#F5D9B0', cream: '#FFF5E3', blush: '#FFEDE0', clay: '#CD8568', terra: '#DA8057',
  brick: '#BA4631', teal: '#009CBD', red: '#ED3541', ink: '#3E2E11', gold: '#E8BF83',
  night: '#143A44', night2: '#0D2A33', dusk: '#1E4C55', soot: '#1C1308', char: '#2B2827', earth: '#2B1D0D',
};
let g, T = 0, BOIL = 0;               // context, current time, texture "boil" step

/* ---------- maths ---------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const prog = (t0, d, t = T) => clamp((t - t0) / d);
const eo = k => 1 - Math.pow(1 - k, 3);
const eio = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const ei = k => k * k * k;
const back = k => { const c = 1.6; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const fract = x => x - Math.floor(x);
const hash = n => fract(Math.sin(n * 127.1 + 11.7) * 43758.5453);
const vn = (x, s = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i + s * 57.3), hash(i + 1 + s * 57.3), u) * 2 - 1; };
const TAU = Math.PI * 2;

/* ---------- ink & paper textures ---------- */
const TILE = 512, tiles = {};
function noiseGrid(px, py, seed) {     // tileable value noise
  const r = new Float32Array(px * py); for (let i = 0; i < r.length; i++) r[i] = hash(i * 1.37 + seed * 91.7);
  return (u, v) => { const x = u * px, y = v * py, x0 = Math.floor(x), y0 = Math.floor(y);
    let fx = x - x0, fy = y - y0; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = (i, j) => r[((j % py + py) % py) * px + (i % px + px) % px];
    return lerp(lerp(a(x0, y0), a(x0 + 1, y0), fx), lerp(a(x0, y0 + 1), a(x0 + 1, y0 + 1), fx), fy); };
}
function field(kind) {
  const f = new Float32Array(TILE * TILE), wood = kind === 'wood';
  const a = wood ? noiseGrid(4, 64, 3) : noiseGrid(8, 8, 5), b = wood ? noiseGrid(10, 170, 7) : noiseGrid(48, 48, 9),
        c = wood ? noiseGrid(40, 256, 8) : noiseGrid(190, 190, 2);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) { const u = x / TILE, v = y / TILE;
    f[y * TILE + x] = a(u, v) * .28 + b(u, v) * .34 + c(u, v) * .38; }
  return f;
}
const fields = {};
/* kind: flat = opaque block print, wood = woodcut grain, ink = speckled so paper shows through */
function tex(col, kind = 'flat') {
  const key = col + kind; if (tiles[key]) return tiles[key];
  const base = kind === 'wood' ? 'wood' : 'flat'; const f = fields[base] || (fields[base] = field(base));
  const cv = new OffscreenCanvas(TILE, TILE), x = cv.getContext('2d'), im = x.createImageData(TILE, TILE);
  const n = parseInt(col.slice(1), 16), R = n >> 16, G = n >> 8 & 255, B = n & 255, pale = R + G + B > 600 ? .55 : 1;
  for (let i = 0; i < f.length; i++) {
    const v = f[i], fine = hash(i * .77 + 3) - .5; let k = (v - .5) * (kind === 'wood' ? .46 : .2) + fine * .05, al = 255;
    if (v > (kind === 'wood' ? .655 : .69)) k += kind === 'wood' ? .13 : .10;       // dry patches
    if (v < .3) k -= .06;
    if (kind === 'ink') { al = v > .67 ? 95 : v > .635 ? 185 : 255; k *= .6; } if (kind === 'fine') { al = v > .68 ? 205 : 255; k *= .5; }
    const m = (c, w) => clamp(k > 0 ? c + (255 - c) * k * .75 : c * (1 + k * pale * w), 0, 255);      // darks lean warm, never grey
    im.data[i * 4] = m(R, .7); im.data[i * 4 + 1] = m(G, 1); im.data[i * 4 + 2] = m(B, 1.5); im.data[i * 4 + 3] = al;
  }
  x.putImageData(im, 0, 0);
  return tiles[key] = g.createPattern(cv, 'repeat');
}
let paperCv;
function makePaper() {                 // fibre + vignette, multiplied over every frame
  paperCv = new OffscreenCanvas(W, H); const x = paperCv.getContext('2d'), im = x.createImageData(W, H);
  const a = noiseGrid(9, 6, 21), b = noiseGrid(620, 360, 22), c = noiseGrid(90, 420, 23);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = i / W, v = j / H;
    const d = Math.hypot((u - .5) * 1.05, (v - .5) * 1.0), vig = clamp((d - .42) * 1.1, 0, .3);
    const l = 1 - (a(u, v) * .05 + b(u, v) * .075 + c(u, v) * .04) - vig * .55, o = (j * W + i) * 4;
    im.data[o] = 255 * clamp(l + .025); im.data[o + 1] = 255 * clamp(l + .008); im.data[o + 2] = 255 * clamp(l - .02); im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0);
}

/* ---------- geometry ---------- */
const circ = (x, y, r, n = 40, ry = r, a0 = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(a0 + i / n * TAU) * r, y + Math.sin(a0 + i / n * TAU) * ry]);
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
function rrect(x, y, w, h, r) { const p = [], q = (cx, cy, a) => { for (let i = 0; i <= 6; i++) p.push([cx + Math.cos(a + i / 6 * Math.PI / 2) * r, cy + Math.sin(a + i / 6 * Math.PI / 2) * r]); };
  q(x + r, y + r, Math.PI); q(x + w - r, y + r, -Math.PI / 2); q(x + w - r, y + h - r, 0); q(x + r, y + h - r, Math.PI / 2); return p; }
function arch(x, y, w, h) { const r = w / 2, p = [[x, y + h]]; for (let i = 0; i <= 18; i++) { const a = Math.PI + i / 18 * Math.PI; p.push([x + r + Math.cos(a) * r, y + r + Math.sin(a) * r]); } p.push([x + w, y + h]); return p; }
function spline(c, n = 14, closed = false) { const o = [], L = c.length, at = i => closed ? c[(i + L) % L] : c[clamp(i, 0, L - 1)];
  for (let i = 0; i < (closed ? L : L - 1); i++) { const [a, b, d, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t;
      o.push([0, 1].map(m => .5 * (2 * b[m] + (d[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * d[m] - e[m]) * t2 + (3 * b[m] - a[m] - 3 * d[m] + e[m]) * t3))); } }
  if (!closed) o.push(c[L - 1]); return o; }
function resample(p, step, closed) { const o = [], L = p.length;
  for (let i = 0; i < (closed ? L : L - 1); i++) { const a = p[i], b = p[(i + 1) % L], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / step));
    for (let k = 0; k < n; k++) o.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); }
  if (!closed) o.push(p[L - 1]); return o; }
/* hand-cut edge: resample, then push every vertex by low-frequency noise */
function cutPath(pts, seed = 1, amp = 1.8, closed = true) { const q = resample(pts, 15, closed), P = new Path2D(), s = seed + BOIL * .013;
  q.forEach((p, i) => { const x = p[0] + vn(i * .55, s) * amp, y = p[1] + vn(i * .55 + 40, s) * amp; i ? P.lineTo(x, y) : P.moveTo(x, y); });
  if (closed) P.closePath(); return P; }

/* ---------- marks ---------- */
/* fill printed slightly out of register with its key line, like a two-colour block */
function shape(pts, fill, o = {}) {
  const { lw = 5, stroke = C.ink, off = 3, seed = 1, amp = 1.8, kind = 'flat', closed = true } = o, P = cutPath(pts, seed, amp, closed);
  if (fill) { g.save(); if (lw && off) g.translate(off, off * .8); g.fillStyle = tex(fill, kind); g.fill(P); g.restore(); }
  if (lw && stroke) { g.strokeStyle = tex(stroke); g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; g.stroke(P); }
}
function blob(pts, fill, o = {}) { shape(pts, fill, { lw: 0, ...o }); }
/* a brushed line of uneven weight, drawn from p0 to p of its length; returns the tip */
function ink(pts, w, col, o = {}) {
  const { p = 1, p0 = 0, seed = 1, step = 7, wob = .8 } = o, q = resample(pts, step, false), n = q.length - 1, a = p0 * n, b = p * n; if (b - a < .5) return q[Math.round(a)];
  const L = [], R = [], s = seed + BOIL * .017; let tip;
  const at = f => { const i = clamp(Math.floor(f), 0, n - 1), k = f - i; return [lerp(q[i][0], q[i + 1][0], k), lerp(q[i][1], q[i + 1][1], k)]; };
  for (let f = a; ; f = Math.min(b, f + 1)) { const c = at(f), e = at(clamp(f + .6, 0, n)), d = at(clamp(f - .6, 0, n));
    let nx = -(e[1] - d[1]), ny = e[0] - d[0]; const m = Math.hypot(nx, ny) || 1; nx /= m; ny /= m;
    const h = w / 2 * (1 + vn(f * .16, s) * .2), j = vn(f * .11, s + 5) * wob; const x = c[0] + nx * j, y = c[1] + ny * j;
    L.push([x + nx * h, y + ny * h]); R.push([x - nx * h, y - ny * h]); tip = [x, y]; if (f >= b) break; }
  const P = new Path2D(); L.concat(R.reverse()).forEach((v, i) => i ? P.lineTo(...v) : P.moveTo(...v)); P.closePath();
  g.fillStyle = tex(col); g.fill(P); g.beginPath(); g.arc(tip[0], tip[1], w * .5, 0, TAU); g.fill(); g.beginPath(); const st = at(a); g.arc(st[0], st[1], w * .46, 0, TAU); g.fill();
  return tip;
}
const line = (x1, y1, x2, y2, w = 5, col = C.ink, o = {}) => ink([[x1, y1], [x2, y2]], w, col, o);
function at(x, y, s, r, fn) { g.save(); g.translate(x, y); if (r) g.rotate(r); if (Array.isArray(s)) g.scale(s[0], s[1]); else if (s !== 1) g.scale(s, s); fn(); g.restore(); }
function pop(t0, x, y, fn, d = .3, r = 0) { const k = prog(t0, d); if (k <= 0) return; at(x, y, Math.max(.001, back(k)), r * (1 - eo(k)), fn); }

/* ---------- type: 29LT Idris Flat, stamped word by word ---------- */
const isAr = s => /[\u0600-\u06FF]/.test(s);
function font(size, w = 700) { g.font = `${w} ${size}px Idris`; }
function say(str, x, y, size, t0, o = {}) {
  const { col = C.ink, align = 'left', w = 700, t1 = 1e9, gap = .075, track = 0, d = .2, hi = {} } = o; if (T < t0 || T > t1 + .25) return 0;
  g.save(); const ga = g.globalAlpha; font(size, w); g.textBaseline = 'alphabetic'; g.letterSpacing = track + 'px';
  const ar = isAr(str), words = str.split(' '), sp = g.measureText(' ').width, ws = words.map(s => g.measureText(s).width);
  const tot = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1), out = prog(t1, .22);
  let cx = align === 'center' ? x - tot / 2 : align === 'right' ? x - tot : x; if (ar) cx += tot;
  g.textAlign = 'left'; g.direction = ar ? 'rtl' : 'ltr';
  words.forEach((s, i) => { const k = prog(t0 + i * gap, d), ww = ws[i], wx = ar ? cx - ww : cx;
    if (k > 0) { g.save(); const e = eo(k); g.translate(wx + ww / 2, y - size * .3 + out * 14); const sc = lerp(1.22, 1, e); g.scale(sc, sc);
      const fc = hi[i] || col, hard = size >= 64 && fc !== C.ink; g.globalAlpha = ga * clamp(k * 2.4) * (1 - out); g.textAlign = 'center';
      if (hard) { g.fillStyle = tex(C.char); for (let q = 1; q <= 3; q++) g.fillText(s, size * .017 * q, size * (.3 + .017 * q)); }          // Falaq's hard-shadow headline
      g.fillStyle = tex(fc, size > 70 && !hard ? 'ink' : 'fine'); g.fillText(s, 0, size * .3); g.restore(); }
    cx += ar ? -(ww + sp) : ww + sp; });
  g.restore(); return tot;
}
function measure(s, size, w = 700, track = 0) { g.save(); font(size, w); g.letterSpacing = track + 'px'; const m = g.measureText(s).width; g.restore(); return m; }
function label(s, x, y, size, col = C.ink, align = 'center', w = 700, track = 0, kind = 'flat') { g.save(); font(size, w); g.textAlign = align; g.letterSpacing = track + 'px'; g.direction = isAr(s) ? 'rtl' : 'ltr'; g.fillStyle = tex(col, kind); g.fillText(s, x, y); g.restore(); }

/* ---------- grounds ---------- */
function ground(col, kind = 'flat') { g.fillStyle = tex(col, kind); g.fillRect(-60, -60, W + 120, H + 120); }
function gridPaper(col = C.cream) { ground(col); g.save(); g.globalAlpha = .1; g.strokeStyle = C.ink; g.lineWidth = 1.5; g.beginPath();
  for (let x = 24; x < W; x += 72) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 36; y < H; y += 72) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke(); g.restore(); }
/* sheet of paper with a torn leading edge slides across the frame */
function sheet(p, dir, fn, edge = C.ink) { if (p <= 0) return; if (p >= 1) return fn(); const P = new Path2D(), pts = []; const m = 70;
  if (dir === 'up') { const y = lerp(H + m, -m, p); for (let x = -40; x <= W + 40; x += 22) pts.push([x, y + vn(x * .02, 3) * 26 + vn(x * .11, 4) * 9]); pts.push([W + 40, H + 90], [-40, H + 90]); }
  else { const x = dir === 'left' ? lerp(W + m, -m, p) : lerp(-m, W + m, p), f = dir === 'left' ? W + 90 : -90; for (let y = -40; y <= H + 40; y += 22) pts.push([x + vn(y * .02, 5) * 26 + vn(y * .11, 6) * 9, y]); pts.push([f, H + 40], [f, -40]); }
  pts.forEach((v, i) => i ? P.lineTo(...v) : P.moveTo(...v)); P.closePath();
  g.save(); g.fillStyle = tex(edge); g.translate(dir === 'left' ? -9 : dir === 'right' ? 9 : 0, dir === 'up' ? -9 : 0); g.fill(P); g.restore(); g.save(); g.clip(P); fn(); g.restore(); }
/* double-ruled print border, as on Falaq's Instagram posts */
function frameCard() { const m = 40, inner = resample(rect(m, m, W - 2 * m, H - 2 * m), 13, true), P = new Path2D(); P.rect(-5, -5, W + 10, H + 10);
  inner.reverse().forEach((p, i) => { const x = p[0] + vn(i * .7, 31) * 1.6, y = p[1] + vn(i * .7 + 90, 31) * 1.6; i ? P.lineTo(x, y) : P.moveTo(x, y); }); P.closePath(); g.fillStyle = tex(C.sand); g.fill(P, 'evenodd');
  g.strokeStyle = tex(C.char); g.lineJoin = 'miter'; g.lineWidth = 5; g.stroke(cutPath(rect(17, 17, W - 34, H - 34), 41, .6)); g.lineWidth = 2.5; g.stroke(cutPath(rect(30, 30, W - 60, H - 60), 42, .6)); }

/* ---------- Instagram kit: torn halftone sheet, numbered paper strip, tilted stamp ---------- */
let dots;
function torn(x, y, w, h, col = C.red, o = {}) { const { seed = 1, amp = 9, half = true, shade = true } = o, P = new Path2D(), q = resample(rect(x, y, w, h), 17, true);
  q.forEach((p, i) => { const a = p[0] + vn(i * .9, seed) * amp + (hash(i + seed * 9) - .5) * amp * .7, b = p[1] + vn(i * .9 + 50, seed) * amp + (hash(i * 2 + seed * 5) - .5) * amp * .7; i ? P.lineTo(a, b) : P.moveTo(a, b); }); P.closePath();
  if (shade) { g.save(); g.translate(9, 11); g.fillStyle = 'rgba(28,19,8,.34)'; g.fill(P); g.restore(); } g.fillStyle = tex(col); g.fill(P);
  if (half) { if (!dots) { const c = new OffscreenCanvas(18, 18), z = c.getContext('2d'); z.fillStyle = 'rgba(110,14,24,.42)'; for (const [a, b] of [[4.5, 4.5], [13.5, 13.5]]) { z.beginPath(); z.arc(a, b, 2.7, 0, TAU); z.fill(); } dots = g.createPattern(c, 'repeat'); } g.fillStyle = dots; g.fill(P); } }
/* strip anchored at its left middle; two = Arabic on its own line */
function strip(n, en, ar, x, y, t0, o = {}) { const { rot = 0, two = false, size = 40, align = 'left' } = o, as = size * .86, we = measure(en, size), wa = measure(ar, as), h = two ? size * 2.55 : size * 1.75, sq = size * 1.25;
  const w = sq + 50 + (two ? Math.max(we, wa) : we + 26 + wa) + 4, k = prog(t0, .26); if (k <= 0) return w; const x0 = align === 'right' ? x - w : x, d = (1 - back(k)) * (align === 'right' ? -70 : 70);
  g.save(); g.globalAlpha *= clamp(k * 3); at(x0 + w / 2 + d, y, 1, rot, () => { const P = cutPath(rect(-w / 2, -h / 2, w, h), n + 3, 1.6); g.save(); g.translate(6, 8); g.fillStyle = 'rgba(28,19,8,.45)'; g.fill(P); g.restore(); g.fillStyle = tex(C.cream); g.fill(P);
    blob(rect(-w / 2 + 14, -sq / 2, sq, sq), C.red, { seed: n, amp: 1 }); label(String(n), -w / 2 + 14 + sq / 2, size * .33, size * .95, C.cream); const tx = -w / 2 + sq + 32;
    if (two) { label(en, tx, -size * .12, size, C.char, 'left'); label(ar, tx, size * .92, as, C.brick, 'left'); } else { label(en, tx, size * .32, size, C.char, 'left'); label(ar, w / 2 - 18, size * .3, as, C.brick, 'right'); } }); g.restore(); return w; }
function stampBox(en, ar, x, y, t0, o = {}) { const { size = 42, rot = -.035, col = C.teal, align = 'left' } = o, we = measure(en, size), wa = ar ? measure(ar, size) + 26 : 0, w = we + wa + 52, h = size * 1.75, k = prog(t0, .18); if (k <= 0) return;
  g.save(); g.globalAlpha *= clamp(k * 2.5); at(align === 'right' ? x - w / 2 : x + w / 2, y, lerp(1.5, 1, eo(k)), rot, () => { g.strokeStyle = tex(col); g.lineWidth = 6; g.lineJoin = 'miter'; g.stroke(cutPath(rect(-w / 2, -h / 2, w, h), 5, .8)); label(en, -w / 2 + 26, size * .32, size, col, 'left', 700, 0, 'fine'); if (ar) label(ar, w / 2 - 26, size * .3, size, col, 'right', 700, 0, 'fine'); }); g.restore(); }
