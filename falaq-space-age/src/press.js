// The print shop: paper, red, type, logo, brand illustrations (bendable), and engraved 3D objects, all placed through one camera (V).
import { THREE, W, H, TAU, INK, PAPER, RED, hU, wU, G, hash, lerp, clamp } from './kit.js';
import L from '../build/layers.json';
export const P = { x: 44, y: 214, w: 992, h: 1662 }, im = {}, V = { k: 1, x: 0, y: 0 }; export let g, cv, lg, R; let lay, cam, flat, fcam; const U = 100;
const canvas = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export async function open(a) {
  for (const [w, k] of [['700', 'bold'], ['400', 'regular']]) { const f = new FontFace('Idris', `url(data:font/otf;base64,${a[k]})`, { weight: w }); await f.load(); document.fonts.add(f); }
  await Promise.all(a.images.map(async n => { const i = new Image(); i.src = '../build/art/' + n; await i.decode(); im[n.split('.')[0]] = i; })); cv = document.getElementById('c'); lay = canvas(); lg = lay.getContext('2d'); target(cv);
  R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H, false); R.setClearColor(0, 0); cam = new THREE.PerspectiveCamera(20, W / H, 1, 400); flat = new THREE.Scene(); fcam = new THREE.OrthographicCamera(0, W, 0, H, -10, 10);
  const c = im.wearP = canvas(), x = c.getContext('2d'); x.drawImage(im.wear, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = PAPER; x.fillRect(0, 0, W, H);
}
export function target(c) { g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingQuality = 'high'; return g; }
export const buffer = () => canvas();
// ---- camera: zoom z about (fx,fy) plus a slide; every layer follows it by its own depth d
export const C0 = { z: 1, fx: 540, fy: 960, dx: 0, dy: 0 };
export function depth(d) { V.k = 1 + (C0.z - 1) * d; V.x = C0.fx * (1 - V.k) + C0.dx * d; V.y = C0.fy * (1 - V.k) + C0.dy * d; }
export function camera(o = {}) { Object.assign(C0, { z: 1, fx: 540, fy: 960, dx: 0, dy: 0 }, o); depth(1); }
export const X = x => V.x + x * V.k, Y = y => V.y + y * V.k;
// ---- printing
export function press(c, wear = .8, on = g) { if (wear) { c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = wear; c.drawImage(im.wearP, 0, 0); c.restore(); } const t = press.t ||= canvas(), x = t.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(im.grain, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(c.canvas, 0, 0); on.drawImage(c.canvas, 0, 0); on.save(); on.globalCompositeOperation = 'multiply'; on.drawImage(t, 0, 0); on.restore(); }
export const at = (x, y, s, o, r = [0, 0, 0], z = 0) => { const q = G(o); q.position.set((X(x) - W / 2) / U, (H / 2 - Y(y)) / U, z); q.scale.setScalar(s * V.k / U); o.rotation.set(...r); return q; };
const wipe = () => { lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalAlpha = 1; lg.clearRect(0, 0, W, H); };
function shoot(sc, o) { hU.value = o.sp || 9; wU.value = o.lw || 1; R.render(sc, cam); wipe(); lg.drawImage(R.domElement, 0, 0); press(lg, o.wear ?? .7); }
export function three(objs, o = {}) { const sc = new THREE.Scene(); objs.forEach(x => x && sc.add(x)); cam.fov = 20; cam.position.set(0, 0, H / U / 2 / Math.tan(10 * Math.PI / 180)); cam.rotation.set(0, 0, 0); cam.updateProjectionMatrix(); shoot(sc, o); }
export function shot3(sc, pos, look, fov, o = {}) { cam.fov = fov; cam.position.set(...pos); cam.up.set(o.roll || 0, 1, 0); cam.lookAt(...look); cam.updateProjectionMatrix(); shoot(sc, o); }
export const paper = (x = 0, y = 0, w = W, h = H) => g.drawImage(im.paper, x, y, w, h, x, y, w, h);
export const red = (x = P.x, y = P.y, w = P.w, h = P.h) => g.drawImage(im.red, x, y, w, h, x, y, w, h);
export const clip = (y = P.y, h) => { g.save(); g.beginPath(); g.rect(P.x, y, P.w, h ?? P.y + P.h - y); g.clip(); };
export function rag(y, h = 30) { g.beginPath(); g.moveTo(P.x, P.y + P.h); for (let i = 0; i <= 110; i++) { const u = i / 110; g.lineTo(P.x + P.w * u, y + h * (.55 * Math.sin(u * 9 + 1) + .5 * hash(i) + .5 * hash(Math.floor(i / 7)))); } g.lineTo(P.x + P.w, P.y + P.h); g.clip(); }
export function disc(c, x, y, r, rough = 1) { c.beginPath(); for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, q = r * (1 + rough * (.012 * (hash(i) - .5) + .008 * Math.sin(a * 7))); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
export function sun(x, y, r, col = 'paper') { g.save(); disc(g, X(x), Y(y), r * V.k); g.clip(); g.drawImage(im[col], 0, 0); g.restore(); }
// ---- brand illustrations on a mesh: each pin turns, shifts or scales the area around it. [cx, cy, rx, ry, {rot, dx, dy, s, sy, px, py, in}]
const mats = {}, geos = {};
function mat(id) { if (mats[id]) return mats[id]; const t = new THREE.Texture(im[id]); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.flipY = false; t.needsUpdate = true; return mats[id] = new THREE.ShaderMaterial({ uniforms: { t: { value: t } }, transparent: true, depthTest: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 u; void main(){ gl_FragColor=texture2D(t,u,-.6); }' }); }
const smooth = x => x * x * (3 - 2 * x);
export function art(id, s = 1, x = 0, y = 0, pins = [], o = {}) {
  const b = L[id] || [0, 0, 996, 1358]; if (!pins.length && !o.map) { g.save(); if (o.alpha) g.globalAlpha = o.alpha; g.drawImage(im[id], X(x + b[0] * s), Y(y + b[1] * s), b[2] * s * V.k, b[3] * s * V.k); g.restore(); return; }
  const nx = Math.ceil(b[2] / 18), ny = Math.ceil(b[3] / 18), k = id + nx, ge = geos[k] ||= (() => { const q = new THREE.PlaneGeometry(1, 1, nx, ny), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); return q; })(), p = ge.attributes.position, uv = ge.attributes.uv;
  for (let i = 0; i < p.count; i++) { let ax = b[0] + uv.getX(i) * b[2], ay = b[1] + uv.getY(i) * b[3], ox = 0, oy = 0; if (o.map) { [ax, ay] = o.map(uv.getX(i), uv.getY(i)); }
    for (const [cx, cy, rx, ry, q] of pins) { const d = Math.hypot((ax - cx) / rx, (ay - cy) / ry), n = q.in ?? .45; if (d >= 1) continue; const w = d <= n ? 1 : smooth((1 - d) / (1 - n)), px = q.px ?? cx, py = q.py ?? cy, a = q.rot || 0, sx = q.s ?? 1, sy = q.sy ?? sx, X0 = (ax - px) * sx, Y0 = (ay - py) * sy, c = Math.cos(a), n1 = Math.sin(a); ox += w * (px + X0 * c - Y0 * n1 + (q.dx || 0) - ax); oy += w * (py + X0 * n1 + Y0 * c + (q.dy || 0) - ay); }
    p.setXYZ(i, X(x + (ax + ox) * s), Y(y + (ay + oy) * s), 0); }
  p.needsUpdate = true; const m = new THREE.Mesh(ge, mat(id)); m.frustumCulled = false; flat.clear(); flat.add(m); R.render(flat, fcam); g.drawImage(R.domElement, 0, 0);
}
// a cut-out moved as one piece: anchor in art units, then turn and scale about it
export function piece(id, s, x, y, ax, ay, o = {}) { const b = L[id]; g.save(); g.translate(X(x + (ax + (o.dx || 0)) * s), Y(y + (ay + (o.dy || 0)) * s)); g.rotate(o.rot || 0); g.scale(V.k * s * (o.s ?? 1), V.k * s * (o.sy ?? o.s ?? 1)); if (o.alpha !== undefined) g.globalAlpha = o.alpha; g.drawImage(im[id], b[0] - ax, b[1] - ay, b[2], b[3]); g.restore(); }
// ---- type: sentence case, hard ink shadow, letterpress grain (as in the Falaq proposal). Set once, then reused as a printed block
const blocks = {}, ar = s => /[\u0600-\u06FF]/.test(s), font = (c, s, w = 700) => { c.font = `${w} ${s}px Idris`; };
function set(key, w, h, draw) { return blocks[key] ||= (() => { const c = canvas(Math.ceil(w), Math.ceil(h)), x = c.getContext('2d'); draw(x); const t = canvas(c.width, c.height), y = t.getContext('2d'); y.drawImage(im.grain, 0, 0); y.globalCompositeOperation = 'destination-in'; y.drawImage(c, 0, 0); x.globalCompositeOperation = 'multiply'; x.drawImage(t, 0, 0); return c; })(); }
export function type(s, x, y, size, o = {}) {
  const c = lg; wipe(); font(c, size, o.w || 700); c.letterSpacing = (o.ls || 0) + 'px'; let w = c.measureText(s).width; if (o.maxW && w > o.maxW) { size *= o.maxW / w; font(c, size, o.w || 700); w = c.measureText(s).width; } c.letterSpacing = '0px'; const d = o.d ?? size * .045, m = Math.ceil(size * .5), al = o.al || 'left';
  const b = set([s, size, o.col, o.sh, d, o.w, o.ls].join('|'), w + m * 2 + d, size * 1.9 + d, x => { font(x, size, o.w || 700); x.letterSpacing = (o.ls || 0) + 'px'; x.textBaseline = 'alphabetic'; x.direction = ar(s) ? 'rtl' : 'ltr'; x.textAlign = 'left'; if (d) { x.fillStyle = o.sh || INK; for (let i = 1; i <= 8; i++) x.fillText(s, m + d * i / 8, size * 1.25 + d * i / 8); } x.fillStyle = o.col || RED; x.fillText(s, m, size * 1.25); });
  const k = o.k ?? 1; if (k <= 0) return w; const left = al === 'right' ? x - w : al === 'center' ? x - w / 2 : x, cx = x, cy = y - size * .32; g.save(); if (o.alpha !== undefined) g.globalAlpha = clamp(o.alpha); if (o.rise !== undefined) { g.beginPath(); g.rect(0, y - size * 1.05, W, size * 1.42); g.clip(); g.translate(0, size * 1.4 * (1 - o.rise)); } g.translate(cx, cy); g.rotate(o.rot || 0); g.scale(k, k); g.drawImage(b, left - m - cx, y - size * 1.25 - cy); g.restore(); return w;
}
export const plain = (s, x, y, size, o = {}) => type(s, x, y, size, { d: 0, col: INK, w: 700, ...o });
export const caps = (s, x, y, o = {}) => plain(s.toUpperCase(), x, y, o.size || 27, { ls: 4, col: RED, ...o });
export const rule = (y, x0 = P.x, x1 = P.x + P.w, lw = 4, col = INK) => { g.fillStyle = col; g.fillRect(x0, y - lw / 2, x1 - x0, lw); };
// split-flap counter: '#' cells roll; value in dollars
export function counter(cells, x, y, size, o = {}) {
  const cw = size * .68, sm = size * .3, wd = cells.map(c => c === ',' ? sm : cw), tot = wd.reduce((a, b) => a + b, 0) + (cells.length - 1) * 8, c = lg; let cx = x - tot / 2; wipe(); if (o.k) { c.translate(x, y); c.scale(o.k, o.k); c.translate(-x, -y); }
  const bx = (m, col) => { c.fillStyle = col; c.fillRect(x - tot / 2 - 18 + m, y - size * .72 + m, tot + 36 - 2 * m, size * 1.44 - 2 * m); }; bx(0, INK); bx(6, PAPER); bx(10, INK);
  cells.forEach((ch, i) => { const w = wd[i]; c.textAlign = 'center'; c.textBaseline = 'middle'; font(c, size); if (ch === ',') { c.fillStyle = PAPER; c.fillText(ch, cx + w / 2, y + size * .06); } else { c.save(); c.fillStyle = PAPER; c.fillRect(cx, y - size * .58, w, size * 1.16); c.beginPath(); c.rect(cx, y - size * .58, w, size * 1.16); c.clip(); c.fillStyle = RED; if (typeof ch === 'number') { const a = Math.floor(ch), f = ch - a; c.fillText(String(a % 10), cx + w / 2, y + size * (.05 - f * 1.16)); if (f > .001) c.fillText(String((a + 1) % 10), cx + w / 2, y + size * (.05 + (1 - f) * 1.16)); } else c.fillText(ch, cx + w / 2, y + size * .05); c.restore(); c.fillStyle = INK; c.fillRect(cx, y - 1.5, w, 3); for (let k = 0; k < 5; k++) c.fillRect(cx, y + size * .58 - 4 - k * 7, w, 2.5 - k * .4); } cx += w + 8; }); press(c, .4);
}
export function dollars(v) { const n = Math.max(6, String(Math.floor(v)).length), out = []; for (let i = 0; i < n; i++) { const p = 10 ** i, q = v / p, a = Math.floor(q + 1e-9), low = i ? (v % p) / p : 0, f = i ? clamp((low - .9) / .1) : q - a; out.unshift(a % 10 + (f > .999 ? 0 : f)); if (i % 3 === 2 && i < n - 1) out.unshift(','); } return ['$', ...out]; }
// ---- the page. The logo is the supplied artwork: one colour, one place, never redrawn and never moved
export function page(sec, no, o = {}) { last = [sec, no, o]; g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(22, 22, W - 44, H - 44); g.lineWidth = 2; g.strokeRect(31, 31, W - 62, H - 62); if (!o.cover) { g.drawImage(im.logo, 54, 96, 300, 82); caps(sec, 936, 160, { al: 'right', col: INK, size: 25 }); g.lineWidth = 3; g.strokeRect(958, 128, 72, 46); plain(String(no).padStart(2, '0'), 994, 161, 27, { al: 'center' }); rule(196); } }
let last = ['', 0, {}];
export function margins() { const y = last[2].cover ? 0 : 198; paper(0, 0, P.x, H); paper(P.x + P.w, 0, W - P.x - P.w, H); paper(0, P.y + P.h, W, H - P.y - P.h); if (y) paper(0, 0, W, y); page(...last); }
export function feather(y, h) { const c = lg; wipe(); c.drawImage(im.paper, 0, 0); c.globalCompositeOperation = 'destination-in'; const q = c.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; g.drawImage(c.canvas, 0, y - 60, W, h + 60, 0, y - 60, W, h + 60); }
export const bigLogo = (y, w) => g.drawImage(im.logo, W / 2 - w / 2, y, w, w * 497 / 1818);
export function ink() { g.save(); g.fillStyle = INK; g.fillRect(P.x, P.y, P.w, P.h); g.globalAlpha = .1; g.globalCompositeOperation = 'screen'; g.drawImage(im.grain, P.x, P.y, P.w, P.h, P.x, P.y, P.w, P.h); g.restore(); }
export function stroke(pts, w, col = INK) { g.strokeStyle = col; g.lineWidth = w * V.k; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); g.stroke(); }
export function burst(x, y, r0, r1, n, w, col, a0 = 0) { if (r1 <= r0) return; g.save(); g.strokeStyle = col; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, j = .8 + .4 * hash(i + n); g.lineWidth = w * V.k * (i % 2 ? .6 : 1); g.beginPath(); g.moveTo(X(x + Math.cos(a) * r0), Y(y + Math.sin(a) * r0)); g.lineTo(X(x + Math.cos(a) * r1 * j), Y(y + Math.sin(a) * r1 * j)); g.stroke(); } g.restore(); }
export { lerp, clamp, hash };
