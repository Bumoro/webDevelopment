/* 96 BPM: one bar = 2.5 s, so 24 bars = 60 s. Every cut lands on a bar line. */
const beat = .625;
let logo, SADU;
const LOGO_AR = 1100 / 307;
function drawLogo(cx, cy, w, t0) {     // master artwork, untouched: revealed right-to-left like Arabic is written
  const k = eio(prog(t0, .95)); if (k <= 0) return; const h = w / LOGO_AR, x = cx - w / 2, y = cy - h / 2;
  g.save(); g.beginPath(); const e = x + w * (1 - k); g.moveTo(x + w + 9, y - 9); for (let i = 0; i <= 12; i++) g.lineTo(k < 1 ? e + vn(i * .9, 6) * 10 : x - 9, y - 9 + i * (h + 18) / 12); g.lineTo(x + w + 9, y + h + 9); g.clip(); g.drawImage(logo, x, y, w, h); g.restore(); }

/* 1 — night: spend goes out, sales stay flat (0–5) */
function s1() {
  const z = ei(prog(4.15, .85)), cam = 1 + T * .008; g.save(); g.translate(960, 640); g.scale(cam, cam); g.translate(-960, -640);
  const dz = 1 + z * 15; g.translate(648, 865); g.scale(dz, dz); g.translate(-648, -865);
  ground(C.night, 'wood'); for (let i = 0; i < 60; i++) { const k = hash(i + 200), sx = hash(i) * W, sy = hash(i + 70) * 560 + 30; if (sx > 500 && sx < 1420 && sy < 430) continue; star(sx, sy, 5 + k * 9 + Math.sin(T * 3 + i) * 2, k); }
  g.save(); g.beginPath(); g.rect(200, 60, 300, 300); g.arc(372, 192, 68, 0, TAU, true); g.clip('evenodd'); blob(circ(338, 210, 78), C.sand); g.restore();
  town(NIGHT, true); shop(NIGHT, false, true); man(860, 972, .98, { arm: .35 + .65 * Math.abs(Math.sin(T / beat * Math.PI / 2)), robe: '#C9B28C', ghutra: '#B79F7A', st: '#120B04', skin: '#8A5439' });
  const tip = ink([[-20, 470], [W + 20, 470]], 9, C.red, { p: eio(prog(.2, 1.9)), step: 12, wob: 2 }); if (T < 2.2) blob(circ(tip[0], tip[1], 13), C.red);
  if (T > .3) for (let i = 0; i < 12; i++) { const t0 = .5 + i * beat / 2, k = (T - t0) / 1.5; if (k < 0 || k > 1) continue; const x = 925 + k * (330 + hash(i) * 260), y = 800 - 560 * k * (1 - k) * (1 + hash(i + 5) * .4) + k * k * 170; g.save(); g.globalAlpha = clamp((1 - k) * 2.6); coin(x, y, 19, T * 9 + i); g.restore(); }
  g.save(); g.globalAlpha = 1 - z; label('Sales', 110, 446, 42, C.red, 'left', 700, 1); label('المبيعات', 236, 446, 42, C.red, 'left'); g.restore();
  g.restore();
  say('تصرف على الإعلانات…', 960, 190, 92, .55, { col: C.sand, align: 'center', t1: 4.1 }); say('والبيع نفسه؟', 960, 296, 92, 1.9, { col: C.red, align: 'center', t1: 4.1 });
  say('You spend on ads. Sales stay flat.', 960, 388, 54, 2.5, { col: C.cream, align: 'center', t1: 4.1 });
}

/* 2 — the leaking jar from Falaq's own Instagram: صلّح قبل ما تصرف (5–12.5) */
const LEAKS = [[-150, -46, -1, 'Slow site', 'موقع بطيء'], [152, -120, 1, 'Surprise fees', 'رسوم مفاجئة'], [-112, 150, -1, 'Few ways to pay', 'خيارات دفع قليلة'], [128, 108, 1, 'No trust', 'ما في ثقة']];
function drop(x, y, r) { shape([[x, y - r * 1.7], [x + r * .62, y - r * .5], [x + r * .95, y + r * .2], [x + r * .62, y + r * .85], [x, y + r], [x - r * .62, y + r * .85], [x - r * .95, y + r * .2], [x - r * .62, y - r * .5]], C.teal, { stroke: C.char, lw: 4, off: 0, amp: .5 }); }
function s2() {
  const jx = 1270, jy = 575; ground(C.char, 'wood'); const sk = eo(prog(4.95, .35)); at(jx, 545, [lerp(.86, 1, sk), lerp(.9, 1, sk)], lerp(-.05, 0, sk), () => torn(-400, -425, 800, 850, C.red, { seed: 6, amp: 13 }));
  const lost = clamp((T - 7.6) / 3.2), pud = eo(prog(5.1, .4)); if (pud > 0) shape(circ(jx, jy + 318, (190 + lost * 95) * pud, 44, 26 + lost * 9), C.teal, { stroke: C.char, lw: 5, off: 0, seed: 4 });
  for (let i = 0; i < 40; i++) { const t0 = 5.1 + i * .16, k = (T - t0) / .5; if (k > 0 && k < 1 && t0 < 11.9) coin(jx + (hash(i) - .5) * 90, -40 + k * k * 330, 24, T * 7 + i); }
  const sh = T > 7.5 && T < 10.1 ? Math.sin(T * 60) * 3 * (1 - fract((T - 7.5) / beat)) : 0;
  at(jx + sh, jy, back(prog(5, .4)) || .001, 0, () => {
    const R = [[112, -296], [86, -262], [78, -236], [112, -190], [184, -96], [196, 10], [160, 150], [112, 250], [96, 312]], body = spline(R.map(p => [-p[0], p[1]]).concat(R.slice().reverse()), 9, true), out = cutPath(body, 9, 1.4);
    g.save(); g.translate(12, 14); g.strokeStyle = 'rgba(28,19,8,.4)'; g.lineWidth = 30; g.lineJoin = 'round'; g.stroke(out); g.restore(); g.strokeStyle = tex(C.cream); g.lineWidth = 32; g.lineJoin = 'round'; g.stroke(out); g.fillStyle = tex(C.sand); g.fill(out);      // cut-out sticker edge
    g.save(); g.clip(out); const band = (y, h) => { g.fillStyle = tex(C.red); g.beginPath(); g.moveTo(-220, y); g.quadraticCurveTo(0, y + 26, 220, y); g.lineTo(220, y + h); g.quadraticCurveTo(0, y + h + 26, -220, y + h); g.closePath(); g.fill(); }, sag = x => 13 * (1 - (x / 220) ** 2);
    band(-206, 11); band(-4, 48); band(214, 11); band(238, 11); for (const [y, h, n] of [[-128, 44, 9], [118, 36, 9]]) { band(y, 9); const d = 420 / n; for (let i = 0; i < n; i++) { const x = -210 + i * d; blob([[x, y + sag(x) + 7], [x + d / 2, y + sag(x + d / 2) + h], [x + d, y + sag(x + d) + 7]], C.red, { amp: 1 }); } }
    g.strokeStyle = 'rgba(43,40,39,.62)'; for (let i = 0; i < 78; i++) { const y = -290 + i * 7.8, l = 46 + hash(i) * 66, m = 22 + hash(i + 90) * 44, c = q => y + 13 * (1 - (q / 200) ** 2); g.lineWidth = 1.5 + hash(i + 7) * 1.3; g.beginPath(); g.moveTo(200, c(200)); g.lineTo(200 - l * .5, c(200 - l * .5)); g.lineTo(200 - l, c(200 - l)); if (i % 2) { g.moveTo(-200, c(200)); g.lineTo(-200 + m, c(200 - m)); } g.stroke(); }      // engraver's hatching
    g.restore(); g.strokeStyle = tex(C.char); g.lineWidth = 6; g.stroke(out); shape(circ(0, -296, 112, 40, 20), C.gold, { stroke: C.char, lw: 6, off: 0, seed: 10 }); blob(circ(0, -293, 84, 36, 11), C.char);
    LEAKS.forEach((L, n) => { const k = eo(prog(7.5 + n * beat, .16)); if (!k) return; const x = L[0] * .86, y = L[1], s = -L[2]; ink([[x, y], [x + s * 22, y - 22], [x + s * 10, y - 46], [x + s * 38, y - 80]], 8, C.char, { p: k }); ink([[x, y], [x + s * 26, y + 20], [x + s * 14, y + 44], [x + s * 40, y + 70]], 8, C.char, { p: k }); ink([[x + s * 22, y - 22], [x + s * 56, y - 30], [x + s * 70, y - 12]], 4, C.char, { p: k }); blob(circ(x, y, 12 * k), C.char);
      const m = prog(10.3 + n * .3, .4); if (m > 0) for (let i = 0; i < 6; i++) { const q = clamp(m * 6 - i); if (q > 0) { const cx = x + s * (18 + Math.abs(i - 2.5) * 6), cy = y - 72 + i * 27; ink([[cx - 24, cy - 7], [cx + 24, cy + 7]], 9, C.teal, { p: q }); } } }); });
  LEAKS.forEach((L, n) => { const on = 7.5 + n * beat, off = 10.3 + n * .3; for (let i = 0; i < 30; i++) { const t0 = on + .08 + i * .19, k = T - t0; if (t0 > off || k < 0) continue; const x = jx + L[0] + L[2] * k * (90 + hash(i + n) * 60), y = jy + L[1] - 30 * k + 620 * k * k; if (y < jy + 318) drop(x, y, 14 + hash(i) * 5); } });
  LEAKS.forEach((L, n) => { const t0 = 7.5 + n * beat, k = eo(prog(t0, .3)); if (!k) return; const x = jx + L[0] + L[2] * 40, y = jy + L[1], ex = jx + L[2] * 290; line(x, y, lerp(x, ex, k), y, 5, C.cream); strip(n + 1, L[3], L[4], ex, y, t0 + .06, { rot: [-.03, .025, .02, -.03][n], two: true, size: 38, align: L[2] > 0 ? 'left' : 'right' }); });
  say('It’s rarely', 110, 215, 122, 5.35, { col: C.sand, t1: 9.85 }); say('the ads.', 110, 335, 122, 5.6, { col: C.sand, t1: 9.85 }); say('It’s the leaks.', 110, 455, 104, 6.4, { col: C.red, t1: 9.85 });
  say('صلّح قبل', 760, 205, 160, 10.0, { col: C.sand, align: 'right' }); say('ما تصرف.', 760, 355, 160, 10.3, { col: C.red, align: 'right' }); say('Fix before you spend.', 760, 440, 60, 10.75, { col: C.cream, align: 'right' });
  const d = prog(12.05, .42); if (d > 0) { g.fillStyle = `rgba(18,11,4,${d})`; g.fillRect(-60, -60, W + 120, H + 120); }
}

/* 3 — falaq: the dark splits (12.5–20) */
const CR = Array.from({ length: 49 }, (_, i) => [clamp(i * 40 + (hash(i + 9) - .5) * 30, i ? 0 : 0, W), 560 + (hash(i * 3 + 1) - .5) * 74 + vn(i * .3, 2) * 34]);
function dawnSky() {
  ground(C.cream); const r = T * .055; rays(960, 430, 300, 1500, 18, r, C.sand, { fat: .25 }); rays(960, 430, 380, 600, 18, r + TAU / 36, C.terra, { fat: .12, rag: .2 }); rays(960, 430, 380, 520, 36, r + TAU / 72, C.red, { fat: .06, rag: .2 });
  const y = lerp(260, 0, eo(prog(15, 1.4))); g.save(); g.translate(0, y); blob(spline([[-80, 940], [300, 850], [700, 915], [1150, 840], [1600, 905], [2000, 850]], 10).concat([[2000, 1200], [-80, 1200]]), C.gold, { amp: 3 }); palm(240, 905, 270, DAY); palm(345, 925, 190, DAY); palm(1660, 920, 290, DAY);
  blob(spline([[-80, 990], [420, 925], [900, 985], [1400, 915], [2000, 975]], 10).concat([[2000, 1200], [-80, 1200]]), C.terra, { amp: 3 }); blob(spline([[-80, 1045], [600, 985], [1200, 1040], [2000, 1000]], 10).concat([[2000, 1200], [-80, 1200]]), C.brick, { amp: 3 }); g.restore();
  const k = back(prog(15.05, .55)); if (k > 0) { at(960, 430, k, 0, () => shape(circ(0, 0, 366, 90), C.cream, { lw: 9, seed: 8, off: 0, amp: 3 })); }
  drawLogo(960, 372, 560, 15.62); say('Your growth partner', 960, 535, 50, 17.2, { align: 'center' }); say('in Kuwait + the GCC', 960, 596, 50, 17.5, { align: 'center' }); say('شريك نمو في الكويت والخليج', 960, 664, 42, 17.95, { align: 'center', col: C.brick });
}
function half(top, dy, rot) { const P = new Path2D(), e = CR.map((p, i) => [p[0], p[1] + (top ? -1 : 1) * 2]); g.save(); g.translate(960, dy); g.rotate(rot); g.translate(-960, 0);
  const edge = o => { const Q = new Path2D(); e.forEach((p, i) => { const x = p[0], y = p[1] + o + vn(i * 1.7, 12) * (o ? 9 : 0); i ? Q.lineTo(x, y) : Q.moveTo(x, y); }); Q.lineTo(W + 200, top ? -400 : H + 400); Q.lineTo(-200, top ? -400 : H + 400); Q.closePath(); return Q; };
  g.fillStyle = tex(C.sand); g.fill(edge(top ? 20 : -20)); g.fillStyle = tex(C.soot, 'wood'); const q = edge(0); g.fill(q); g.save(); g.clip(q);
  if (top) { say('فَلَق', 960, 420, 250, 12.75, { col: C.sand, align: 'center' }); } else { say('falaq  (n.)  daybreak', 960, 742, 72, 13.3, { col: C.cream, align: 'center', gap: .1 }); say('the moment the dark splits open', 960, 822, 46, 14.0, { col: C.gold, align: 'center', gap: .07 }); }
  g.restore(); g.restore(); }
function s3() {
  const k = ei(prog(15, .75)), c = prog(13.75, 1.25), shake = T > 13.75 && T < 15.3 ? vn(T * 40, 1) * 5 * (T < 15 ? c : 1) : 0; g.save(); g.translate(shake, shake * .6);
  if (T > 13.7) dawnSky(); if (k < 1) { const gap = c * c * 14; half(true, -gap - k * 900, -k * .1); half(false, gap + k * 900, k * .1);
    if (T < 15) { const cover = T < 13.76 ? 0 : ei(prog(13.75, 1.2)); const pts = CR.map(p => [p[0], p[1]]); if (cover < 1) { g.fillStyle = tex(C.soot, 'wood'); const x = 960 * (1 - cover); g.fillRect(-60, 470, x + 60, 180); g.fillRect(W - x, 470, x + 60, 180); }
      g.save(); g.globalAlpha = 1 - prog(14.2, .6); ink([[0, 560], [W, 560]], 9, C.red, { step: 12, wob: 2 }); g.restore(); if (cover > 0) { g.save(); g.globalAlpha = 1 - prog(14.8, .2); const half = cover * .5; ink(pts, 10, C.red, { p0: .5 - half, p: .5 + half }); g.restore(); } } }
  g.restore();
}

/* 4 — six services woven into one system (20–27.5) */
const SVC = [['Strategy', 'الاستراتيجية', C.red], ['Marketing', 'التسويق', C.teal], ['SEO', 'الظهور في البحث', C.terra], ['Shopify', 'المتجر', C.ink], ['Conversion', 'التحويل', C.brick], ['Dashboard', 'لوحة البيانات', C.clay]];
function s4() {
  const z = ei(prog(26.6, .9)); g.save(); g.translate(1420, 600); g.scale(1 + z * 3.4, 1 + z * 3.4); g.translate(-1420, -600); gridPaper();
  const x0 = 870, y0 = 300, th = 600, w = clamp(Math.floor((T - 21.4) / (beat / 4)) / 30) * 1100, fx = x0 + 26 + w;
  for (let i = 0; i < 6; i++) { const t0 = 20.4 + i * beat / 2, k = eio(prog(t0 + .1, .7)), y = 330 + i * 108; const e = y0 + 50 + i * 100, c = SVC[i][2]; if (k > 0) for (let j = -2; j <= 2; j++) ink(spline([[470, y], [650, y + j * 3], [760, e + j * 19], [x0, e + j * 19], [W + 40, e + j * 19]], 12), 5, c, { p: k, seed: i * 5 + j, step: 14 });
    strip(i + 1, SVC[i][0], SVC[i][1], [104, 132, 92, 120, 100, 126][i], y, t0, { rot: [-.022, .018, -.012, .02, -.02, .014][i], size: 40 }); }
  if (w > 0) { g.save(); const P = cutPath(rect(x0 + 26, y0, w, th), 4, 2); g.clip(P); g.drawImage(SADU, x0 + 26, y0); g.restore(); line(fx, y0 - 2, fx, y0 + th + 2, 6); }
  const bk = back(prog(20.2, .45)); if (bk > 0) at(x0, 600, [1, bk], 0, () => { shape(rrect(-20, -362, 44, 724, 12), C.brick, { seed: 60, lw: 7, kind: 'wood' }); shape(rrect(-34, -384, 72, 36, 10), C.clay, { seed: 61, lw: 6 }); shape(rrect(-34, 348, 72, 36, 10), C.clay, { seed: 62, lw: 6 }); });
  if (T > 21.4 && T < 26.3) { const s = (T - 21.4) / (beat / 2), d = Math.abs(s % 2 - 1), y = lerp(y0 + 40, y0 + th - 40, eio(d)); at(fx + 22, y, 1, Math.PI / 2, () => { shape(spline([[-72, 0], [-30, -17], [30, -17], [72, 0], [30, 17], [-30, 17]], 5, true), C.gold, { lw: 5, seed: 63 }); line(-26, 0, 26, 0, 9, SVC[Math.floor(s) % 6][2]); }); }
  say('Six services. One growth system.', 110, 172, 66, 20.35, { hi: { 2: C.red } }); say('ست خدمات. نظام نمو واحد.', 1810, 172, 60, 21.6, { align: 'right', col: C.brick }); g.restore();
}
function curtain() { const k = eio(prog(27.5, .85)); if (k >= 1) return; const y = -k * (H + 160); g.save(); g.translate(0, y); g.drawImage(SADU, 0, 60, 640, 360, -20, -20, W + 40, H + 40); for (let i = 0; i < 49; i++) { const x = i * 40, s = Math.sin(T * 9 + i * .4) * 10 * k; ink([[x, H + 14], [x + s, H + 82]], 13, [C.red, C.ink, C.cream][i % 3], { seed: i }); } line(-20, H + 16, W + 20, H + 16, 14, C.ink); g.restore(); }

/* 5 — The Tallow, published case study (27.5–37.5) */
function stall() {
  const b = i => Math.max(0, Math.sin((T / beat + i * .5) * Math.PI)) * 7; const x = 120, gy = 930; blob(rect(-60, gy, W + 120, 240), C.gold, { amp: 3, kind: 'wood' }); line(-20, gy, W + 20, gy, 6, C.ink, { wob: 3, step: 14 });
  pop(27.75, 470, gy, () => { g.translate(-470, -gy); shape(rect(x + 36, 330, 22, 600), C.brick, { seed: 70, kind: 'wood' }); shape(rect(x + 642, 330, 22, 600), C.brick, { seed: 71, kind: 'wood' }); shape(rect(x + 20, 560, 660, 22), C.clay, { seed: 72, kind: 'wood' });
    shape(rect(x, 742, 700, 188), C.terra, { seed: 73, kind: 'wood' }); g.save(); g.beginPath(); g.rect(x + 4, 780, 692, 96); g.clip(); g.drawImage(SADU, 0, 0, 1700, 600, x, 778, 283 * 2.5, 100); g.restore(); line(x + 4, 778, x + 696, 778, 6); line(x + 4, 878, x + 696, 878, 6); }, .45);
  pop(28.1, 470, 340, () => awning(-385, -88, 770, 92, 11, C.red, C.cream), .35);
  pop(28.4, 260, 560, () => { tin(0, -b(0), 1.9); }, .3); pop(28.55, 440, 560, () => bottle(0, -b(1), 1.05), .3); pop(28.7, 640, 560, () => { jar2(0, -b(0), 1.05, C.gold); }, .3); pop(28.85, 300, 742, () => pot(0, -b(1) * .5, 1.05), .3); pop(29.0, 625, 742, () => loaf(0, -b(0) * .5, 1.15), .3);
  pop(29.3, 470, 210, () => { shape(rrect(-210, -48, 420, 92, 16), C.ink, { lw: 0, off: 0, seed: 74, kind: 'wood' }); label('The Tallow', 0, 20, 58, C.cream); }, .35, -.12);
}
function stat(t0, t1, val, fmt, en, ar, src, col, art) { if (T < t0 || T > t1 + .25) return; const X = 960, k = eo(prog(t0, .75)), out = prog(t1, .22); g.save(); g.globalAlpha = 1 - out; g.translate(0, out * -30);
  const s = back(prog(t0, .3)); const bw = measure(fmt(val), 236, 700, -4) + 100; at(X + bw / 2 - 48, 322, [s, 1], (1 - eo(prog(t0, .3))) * -.05, () => torn(-bw / 2, -118, bw, 236, col, { seed: val, amp: 10 })); at(X, 400, s, 0, () => { for (let q = 1; q <= 4; q++) label(fmt(val * k), q * 3, q * 3, 236, C.char, 'left', 700, -4); label(fmt(val * k), 0, 0, 236, C.sand, 'left', 700, -4, 'fine'); }); say(en, X, 512, 54, t0 + .22); say(ar, X, 576, 46, t0 + .4, { col: C.brick }); say(src, X, 1004, 29, t0 + .5, { gap: .015 }); art(t0); g.restore(); }
function s5() {
  ground(C.sand); rays(470, 560, 60, 1700, 16, T * .02, C.cream, { fat: .16 }); stall();
  stampBox('Our work', 'أعمالنا', 1800, 134, 27.95, { align: 'right', size: 44, rot: .03 });
  if (T < 30.1) { say('A Kuwait food brand.', 960, 330, 76, 28.05, { t1: 29.85 }); say('Store, SEO, content and ads,', 960, 420, 52, 28.3, { t1: 29.85 }); say('run as one system.', 960, 482, 52, 28.55, { t1: 29.85, hi: { 2: C.red } }); say('علامة غذائية كويتية', 960, 580, 56, 28.75, { t1: 29.85, col: C.brick }); }
  stat(30, 32.26, 174, v => '+' + Math.round(v) + '%', 'total sales in 12 months', 'إجمالي المبيعات خلال ١٢ شهراً', 'Shopify Analytics, 1 Dec 2025 – 27 Nov 2026 vs prior year', C.red, t0 => {       // 1 tin = 25 points: 100 vs 274
    for (let i = 0; i < 4; i++) pop(t0 + .3 + i * .05, 1030 + (i % 2) * 86, 916 - Math.floor(i / 2) * 58, () => tin(0, 0, 1.08, C.clay), .2); for (let i = 0; i < 11; i++) pop(t0 + .55 + i * .08, 1320 + (i % 3) * 86, 916 - Math.floor(i / 3) * 58, () => tin(0, 0, 1.08, C.red), .2);
    say('before', 1073, 780, 38, t0 + .5, { align: 'center' }); say('after', 1363, 664, 38, t0 + 1.2, { align: 'center', col: C.red }); });
  stat(32.5, 34.76, 7.1, v => v.toFixed(1) + '×', 'back for every 1 spent on Meta ads', 'عائد إعلانات Meta', 'Platform-reported ROAS, Dec 2025 – Nov 2026. Prior year: 4.9×', C.teal, t0 => {
    pop(t0 + .3, 1015, 760, () => coin(0, 0, 52, 0, C.clay), .25); if (T > t0 + .5) { ink([[1095, 760], [1185, 760]], 8, C.ink, { p: eo(prog(t0 + .5, .25)) }); if (T > t0 + .7) ink([[1163, 738], [1188, 760], [1163, 782]], 8, C.ink); }
    for (let i = 0; i < 7; i++) pop(t0 + .75 + i * .11, 1265 + (i % 4) * 128, 700 + Math.floor(i / 4) * 124, () => coin(0, 0, 52, Math.max(0, 1 - prog(t0 + .75 + i * .11, .4)) * 3), .25);
    if (T > t0 + 1.55) { const w = [[1610, 860]]; for (let a = 0; a <= 4; a++) w.push([1610 + Math.cos(-1.57 + a * .157) * 52, 860 + Math.sin(-1.57 + a * .157) * 52]); shape(w, C.gold, { lw: 6, off: 2, amp: .4 }); } });
  stat(35, 37.6, 298, v => String(Math.round(v)), 'citations in AI answers', 'اقتباس في إجابات الذكاء الاصطناعي', 'Ahrefs, 27 Nov 2026, across 86 pages. Top three sources shown.', C.red, t0 => {
    [['Google AI Overviews', 0, 1210, 705, C.teal], ['Gemini', 0, 1620, 735, C.red], ['Google AI Mode', 0, 1310, 848, C.ink]].forEach((b, i) => pop(t0 + .4 + i * beat / 2, b[2], b[3], () => { const w = measure(b[0], 44) + 64; shape([...rrect(-w / 2, -48, w, 96, 26).slice(0, 21), [-w / 2 + 84, 48], [-w / 2 + 44, 84], [-w / 2 + 46, 48], ...rrect(-w / 2, -48, w, 96, 26).slice(21)], b[4], { lw: 5, seed: i }); label(b[0], 0, 15, 44, C.cream); }, .3, .1)); });
}

/* 6 — 30+ duplicates pulled into one signal (37.5–42.5) */
const ART = Array.from({ length: 30 }, (_, i) => [860 + (i % 6) * 178 + hash(i) * 60 - 20, 210 + Math.floor(i / 6) * 172 + hash(i + 40) * 50 - 20, (hash(i + 80) - .5) * .8]);
const TANGLE = spline(ART.map((_, i) => ART[(i * 11 + 3) % 30]).map(p => [p[0], p[1]]), 12);
function s6() {
  gridPaper(); const k = eio(prog(40, .6)), z = [1250, 640];
  ART.forEach((p, i) => { if (k > .97 && i % 5 !== 4) return; const t0 = 37.65 + i * .042, e = eo(prog(t0, .3)), wob = Math.sin(T * 5 + i) * .025; if (e > 0) article(lerp(p[0], z[0] + (i - 15) * .9, k), lerp(lerp(p[1] - 700, p[1], e), z[1] - (i - 15) * 1.6, k), lerp(p[2] + wob, 0, k), lerp(.78, 1.9, k), i); });
  if (k < 1) { g.save(); g.globalAlpha = 1 - prog(40.3, .25); const s = 1 - k; const pts = TANGLE.map((p, i) => [lerp(700 + i / TANGLE.length * 1300, p[0], s), lerp(640, p[1], s)]); ink(pts, 8, C.red, { p: eio(prog(38.2, 1.5)), step: 11 }); g.restore(); }
  if (T > 40.3) { line(800, 640, 1640, 640, 13, C.red, { p: eio(prog(40.3, .6)), step: 12 }); pop(40.75, 1250, 640, () => { shape(circ(0, 0, 78), C.teal, { lw: 8, seed: 6 }); label('1', 0, 34, 100, C.cream); }, .3);
    pop(40.9, 1690, 640, () => { ink([[62, 62], [128, 128]], 30, C.ink); shape(circ(0, 0, 88, 50), C.cream, { lw: 16, seed: 4, off: 0 }); ink([[-36, 2], [-8, 30], [42, -30]], 15, C.red, { p: eo(prog(41.15, .3)) }); }, .3); }
  stampBox('SEO rescue', '', 112, 150, 37.7, { size: 44 });
  say('30+ duplicate', 110, 330, 92, 37.85, { t1: 39.8, hi: { 0: C.red } }); say('articles, one', 110, 430, 92, 38.15, { t1: 39.8 }); say('split signal.', 110, 530, 92, 38.45, { t1: 39.8 }); say('٣٠+ مقالاً مكرّراً', 110, 640, 62, 38.8, { t1: 39.8, col: C.brick });
  say('One clear', 110, 330, 110, 40.1); say('signal.', 110, 446, 110, 40.35, { col: C.red }); say('2,800+ monthly', 110, 560, 54, 40.8); say('clicks kept.', 110, 624, 54, 41.0); say('إشارة واحدة واضحة', 110, 720, 56, 41.1, { col: C.brick });
  say('Kuwait client, name withheld. Q1 2026, Search Console.', 110, 1004, 29, 38.4, { gap: .015 });
}

/* 7 — Falaq OS (42.5–47.5) */
function s7() {
  ground(C.teal, 'wood'); const x = 800, y = 190, w = 1010, h = 720, k = back(prog(42.7, .5)); if (k > 0) at(x + w / 2, y + h / 2, k, 0, () => { g.translate(-x - w / 2, -y - h / 2);
    blob(rrect(x + 16, y + 18, w, h, 30), C.earth, { amp: 1.5 }); shape(rrect(x, y, w, h, 30), C.cream, { lw: 9, off: 0, seed: 2 }); shape(rrect(x, y, 200, h, 30), C.ink, { lw: 0, off: 0 }); blob(rect(x + 150, y, 50, h), C.ink); label('Falaq', x + 100, y + 72, 42, C.cream); label('OS', x + 100, y + 116, 42, C.red);
    ['Marketing', 'Sales', 'Shopify', 'SEO', 'Tasks'].forEach((s, i) => { const on = Math.floor((T - 43.6) / beat) % 5 === i && T > 43.6; if (on) blob(rrect(x + 18, y + 170 + i * 74, 164, 52, 12), C.red, { amp: 1 }); label(s, x + 36, y + 206 + i * 74, 28, on ? C.cream : C.gold, 'left'); });
    [['18×', 'peak ROAS', C.red, C.cream], ['500+', 'pieces shipped', C.sand, C.ink], ['27.6%', 'repeat buyers', C.gold, C.ink]].forEach((c, i) => pop(43.125 + i * beat / 2, x + 332 + i * 254, y + 118, () => { shape(rrect(-116, -78, 232, 156, 18), c[2], { lw: 6, seed: i }); label(c[0], 0, 14, 74, c[3]); label(c[1], 0, 54, 30, c[3], 'center'); }, .3));
    shape(rrect(x + 226, y + 232, 750, 446, 18), C.blush, { lw: 5, off: 0, seed: 5 }); g.save(); g.setLineDash([12, 12]); g.strokeStyle = C.gold; g.lineWidth = 3; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x + 250, y + 232 + i * 88); g.lineTo(x + 950, y + 232 + i * 88); g.stroke(); } g.restore();
    const c = spline([[x + 262, y + 630], [x + 370, y + 560], [x + 480, y + 490], [x + 570, y + 530], [x + 660, y + 440], [x + 750, y + 360], [x + 830, y + 400], [x + 925, y + 282]], 14); const p = eio(prog(43.75, 1.9)); if (p > 0) { const tip = ink(c, 14, C.red, { p }); shape(circ(tip[0], tip[1], 19), C.teal, { lw: 6, off: 0 }); } });
  say('See the numbers', 110, 320, 86, 42.85, { col: C.cream }); say('behind the', 110, 414, 86, 43.15, { col: C.cream }); say('business.', 110, 508, 86, 43.35, { col: C.sand }); say('شاهد الأرقام', 110, 620, 64, 43.9, { col: C.cream }); say('التي خلف نشاطك.', 110, 700, 64, 44.1, { col: C.cream });
  say('+ Falaq Pixel', 110, 818, 48, 45, { col: C.sand }); say('+ Shopify Apps', 110, 882, 48, 45.3, { col: C.sand }); say('Selected signals across Falaq client work, Q1 2026. Chart is illustrative.', 110, 1004, 29, 43.6, { col: C.cream, gap: .015 });
}

/* 8 — Analyze. Plan. Launch. Track. (47.5–52.5) */
const PAN = [['Analyze.', 'نحلّل.', C.sand, C.ink, C.brick], ['Plan.', 'نخطّط.', C.terra, C.ink, C.cream], ['Launch.', 'نطلق.', C.teal, C.cream, C.sand], ['Track.', 'نقيس.', C.red, C.cream, C.sand]];
function panelArt(i, t0) { const u = T - t0, cy = 430;
  if (i === 0) { for (let b = 0; b < 4; b++) shape(rect(-130 + b * 66, cy + 130 - [70, 120, 60, 190][b], 46, [70, 120, 60, 190][b]), b === 2 ? C.red : C.clay, { seed: b }); const a = u * 1.5, mx = 10 + Math.cos(a) * 46, my = cy + 40 + Math.sin(a) * 34; ink([[mx + 72, my + 72], [mx + 150, my + 150]], 34, C.ink); g.save(); g.globalAlpha = .55; blob(circ(mx, my, 96), C.cream); g.restore(); g.strokeStyle = tex(C.ink); g.lineWidth = 17; g.stroke(cutPath(circ(mx, my, 100, 50), 4)); ink(spline([[mx - 62, my - 14], [mx - 46, my - 46], [mx - 14, my - 62]], 6), 9, C.cream); }
  if (i === 1) { at(0, cy, 1, -.05, () => { for (let f = 0; f < 3; f++) shape([[-165 + f * 110, -140 + (f % 2) * 24], [-55 + f * 110, -116 - (f % 2) * 24], [-55 + f * 110, 144 - (f % 2) * 24], [-165 + f * 110, 120 + (f % 2) * 24]], f % 2 ? C.sand : C.cream, { seed: f }); const r = spline([[-130, 90], [-70, 20], [-10, 60], [40, -20], [110, -66]], 12), n = 13, k = clamp(u / .8); for (let d = 0; d < n * k; d++) { const p = r[Math.floor(d / n * (r.length - 1))]; blob(circ(p[0], p[1], 8, 10), C.ink, { amp: .5 }); } if (k >= 1) { ink([[88, -92], [134, -44]], 14, C.red); ink([[134, -92], [88, -44]], 14, C.red); } }); }
  if (i === 2) { rays(0, cy - 30, 0, 190, 12, u * .3, C.sand, { fat: .16 }); dhow(-30 + u * 16, cy + 110 + Math.sin(T * 4) * 8, .95, Math.sin(T * 4 + 1) * .04); g.save(); g.beginPath(); g.rect(-240, 0, 480, 1080); g.clip(); for (let r = 0; r < 3; r++) { const o = (T * 70 * (r % 2 ? 1 : -1)) % 80; ink(spline(Array.from({ length: 16 }, (_, j) => [-340 + j * 40 + o, cy + 128 + r * 30 + (j % 2 ? 9 : -9)]), 5), 9, C.cream, { seed: r }); } g.restore(); }
  if (i === 3) { shape(circ(0, cy, 165, 60), C.cream, { lw: 12, seed: 3 }); shape(circ(0, cy, 128, 50), C.sand, { lw: 4, off: 0, seed: 4 }); for (let d = 0; d < 12; d++) { const a = d / 12 * TAU; line(Math.cos(a) * 134, cy + Math.sin(a) * 134, Math.cos(a) * 154, cy + Math.sin(a) * 154, d % 3 ? 5 : 10); } const n = -2.35 + 3.1 * (back(clamp(u / .75)) ) + Math.sin(T * 6) * .04; at(0, cy, 1, n, () => { shape([[0, -18], [116, 0], [0, 18]], C.red, { lw: 5, off: 0 }); shape([[0, -18], [-116, 0], [0, 18]], C.ink, { lw: 0, off: 0 }); blob(circ(0, 0, 14), C.gold); }); } }
function s8() { PAN.forEach((p, i) => { const t0 = 47.5 + i * beat * 2, inn = eo(prog(t0 - .16, .22)), out = ei(prog(52.35 + i * .06, .42)), d = i % 2 ? 1 : -1; if (inn <= 0 || out >= 1) return; const y = d * ((1 - inn) * -(H + 80) + out * (H + 80)); at(i * 480 + 240, y, 1, 0, () => { blob(rect(-246, -40, 494, H + 80), p[2], { seed: i, amp: 3, kind: 'wood' }); line(242, -40, 242, H + 40, 8, C.ink, { step: 16, wob: 2 }); panelArt(i, t0); say(p[0], 0, 790, 92, t0 + .05, { col: p[3], align: 'center' }); say(p[1], 0, 898, 82, t0 + .22, { col: p[4], align: 'center' }); }); }); }

/* 9 — the same street by day (52.5–60) */
function s9() {
  ground(C.cream); rays(960, 640, 0, 1700, 22, T * .03, C.sand, { fat: .25 }); const rise = eo(prog(52.5, 1.6));
  g.save(); g.translate(960, 1080); g.scale(.82, .82); g.translate(-960, -1080 + (1 - rise) * 120); const sy = lerp(900, 700, rise); shape(circ(960, sy, 210, 70), C.terra, { lw: 8, seed: 5 }); town(DAY, false); shop(DAY, true, false);
  const b = i => Math.max(0, Math.sin((T / beat + i) * Math.PI)) * 6; man(862, 972, .98, { arm: .55 + .35 * Math.sin(T * 4), bob: b(0) }); woman(955, 985, .95, { flip: -1, bob: b(1) }); man(1052, 990, .95, { flip: -1, robe: C.sand, ghutra: C.cream, bob: b(0) }); woman(1150, 1000, .92, { flip: -1, robe: C.brick, scarf: C.sand, bag: C.teal, bob: b(1) }); woman(330, 992, .95, { bob: b(1), scarf: C.red, bag: C.gold }); man(205, 1000, .95, { robe: C.blush, bob: b(0) });
  const up = spline([[-280, 760], [40, 700], [300, 610], [520, 560], [820, 590], [1150, 520], [1430, 380], [1700, 210], [2220, -140]], 16); ink(up, 12, C.red, { p: eio(prog(52.9, 2.2)), step: 12, wob: 1.5 });
  for (let i = 0; i < 26; i++) { const t0 = 53.6 + i * beat / 2, k = (T - t0) / .9; if (k > 0 && k < 1) coin(lerp(960 + (i % 4) * 60, 690, k), 800 - 420 * k * (1 - k), 17, T * 9 + i); } g.restore();
  drawLogo(960, 190, 620, 53.9); say('ننمّي أعمالك معك.', 960, 388, 76, 55.0, { align: 'center', col: C.red }); say('We grow your business with you.', 960, 462, 50, 55.5, { align: 'center' });
  pop(56.875, 960, 542, () => { const s = 1 + .025 * Math.max(0, Math.sin((T - 57.5) / beat * TAU / 2)); g.scale(s, s); torn(-350, -46, 700, 92, C.red, { seed: 3, amp: 6 }); for (const [c, o] of [[C.char, 3], [C.cream, 0]]) { const a = measure('Start your brief', 46), z = (a + 44 + measure('أرسل ملخّصك', 46)) / 2; label('Start your brief', o - z, 16 + o, 46, c, 'left'); label('أرسل ملخّصك', o + z, 15 + o, 46, c, 'right'); } }, .35);
  if (T > 57.4) { pop(57.5, 960, 630, () => { const w = measure('falaq.solutions   ·   @withfalaq', 38) + 60; shape(rrect(-w / 2, -32, w, 62, 14), C.cream, { lw: 5, seed: 9 }); label('falaq.solutions   ·   @withfalaq', 0, 12, 38, C.ink); }, .3); }
  if (T > 58) stampBox('Made in Kuwait', 'صُنع في الكويت', 1800, 978, 58.125, { align: 'right', size: 38, rot: -.03 });
}

function frame(n) {
  T = n / FPS; BOIL = Math.floor(T * 7.5) % 4; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; ground(C.soot);
  if (T < 5) s1(); else if (T < 12.5) s2(); else if (T < 20) s3(); else if (T < 27.5) { if (T < 20.5) s3(); sheet(eio(prog(20, .5)), 'up', s4); } else if (T < 37.5) { s5(); curtain(); }
  else if (T < 42.5) { if (T < 38.1) s5(); sheet(eio(prog(37.5, .5)), 'left', s6); } else if (T < 47.34) { if (T < 43.1) s6(); sheet(eio(prog(42.5, .5)), 'right', s7); } else { if (T < 51.9) s7(); else s9(); s8(); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; frameCard(); g.globalCompositeOperation = 'multiply'; g.drawImage(paperCv, 0, 0);
  g.globalCompositeOperation = 'source-over'; const f = 1 - prog(0, .5); if (f > 0) { g.fillStyle = `rgba(18,11,4,${f})`; g.fillRect(0, 0, W, H); }
}
async function boot({ bold, regular, logoSvg }) {
  for (const [w, b] of [[700, bold], [400, regular]]) { const f = new FontFace('Idris', `url(data:font/otf;base64,${b})`, { weight: String(w) }); await f.load(); document.fonts.add(f); }
  const cv = document.getElementById('c'); cv.width = W; cv.height = H; g = cv.getContext('2d', { willReadFrequently: true }); makePaper(); SADU = sadu();
  const svg = logoSvg.replace(/viewBox="[^"]*"/, 'viewBox="450 844 1100 307" width="2200" height="614"'); logo = new Image(); logo.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await logo.decode();
}
