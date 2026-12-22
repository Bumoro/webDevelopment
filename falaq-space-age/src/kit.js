// Small toolkit: maths, toon materials, ink outlines (inverted hull) and canvas textures.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };
export const W = 1080, H = 1920, TAU = Math.PI * 2;
export const C = { cream: '#f9e6cc', sand: '#f5d9b0', sand2: '#e6bd85', teal: '#009cbd', deep: '#0a5469', red: '#ed3541', ink: '#131313', mus: '#f4ab3c', mint: '#93d3ba', white: '#fff7e8', brown: '#7a4a2b', grey: '#b8a994', brass: '#e2a23b', night: '#0d2b3a', pink: '#f59a83' };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
export const eo = k => 1 - Math.pow(1 - k, 3), eio = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, ei = k => k * k * k;
export const back = k => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
export const fract = x => x - Math.floor(x), hash = n => fract(Math.sin(n * 127.1 + 11.7) * 43758.5453);
const ramp = new THREE.DataTexture(new Uint8Array([105, 170, 255, 255]), 4, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const mats = new Map();
export function toon(col, o = {}) {
  const k = JSON.stringify([col, o.map?.uuid, o.em, o.ds, o.op]); if (mats.has(k)) return mats.get(k);
  const m = new THREE.MeshToonMaterial({ color: col, gradientMap: ramp, map: o.map || null, side: o.ds ? THREE.DoubleSide : THREE.FrontSide }); if (o.em) { m.emissive = new THREE.Color(col); m.emissiveIntensity = o.em; if (o.map) m.emissiveMap = o.map; }
  if (o.op) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; } mats.set(k, m); return m;
}
export const fogU = { fcol: { value: new THREE.Color('#f5d9b0') }, f0: { value: 60 }, f1: { value: 200 } }, wU = { value: 1 };
const inkMats = {};
function inkMat(w) {
  return inkMats[w] ||= new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { w: { value: w }, k: wU, ...fogU },
    vertexShader: `uniform float w,k; varying float d; void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
#endif
vec4 mv=modelViewMatrix*p; d=-mv.z; vec4 c=projectionMatrix*mv; vec2 r=vec2(${W}.,${H}.); vec2 q=(projectionMatrix*vec4(normalize(normalMatrix*n),0.)).xy*r; q=normalize(q+vec2(1e-5)); c.xy+=q*w*k*clamp(26./d,.3,1.25)*2./r*c.w; gl_Position=c; }`,
    fragmentShader: `uniform vec3 fcol; uniform float f0,f1; varying float d; void main(){ gl_FragColor=vec4(mix(vec3(.006),fcol,.8*smoothstep(f0,f1,d)),1.); 
#include <colorspace_fragment>
}` });
}
const hullCache = new WeakMap();
function hull(geo) { if (hullCache.has(geo)) return hullCache.get(geo); let g = new THREE.BufferGeometry(); g.setAttribute('position', geo.attributes.position.clone()); if (geo.index) g.setIndex(geo.index.clone()); g = mergeVertices(g, 1e-3); g.computeVertexNormals(); hullCache.set(geo, g); return g; }
export function M(geo, col, o = {}) {                      // a toon mesh plus its ink line
  const m = new THREE.Mesh(geo, col.isMaterial ? col : toon(col, o)); if (o.w !== 0) { const h = new THREE.Mesh(hull(geo), inkMat(o.w || 5)); h.isInk = true; m.add(h); }
  if (o.p) m.position.set(...o.p); if (o.r) m.rotation.set(...o.r); if (o.s) Array.isArray(o.s) ? m.scale.set(...o.s) : m.scale.setScalar(o.s); return m;
}
export function inst(geo, col, list, o = {}) {             // [[x,y,z, sx,sy,sz, ry]]
  const g = new THREE.Group(), d = new THREE.Object3D(), a = new THREE.InstancedMesh(geo, toon(col, o), list.length), b = o.w === 0 ? null : new THREE.InstancedMesh(hull(geo), inkMat(o.w || 4), list.length);
  list.forEach((l, i) => { d.position.set(l[0], l[1], l[2]); d.scale.set(l[3] ?? 1, l[4] ?? l[3] ?? 1, l[5] ?? l[3] ?? 1); d.rotation.set(0, l[6] || 0, 0); d.updateMatrix(); a.setMatrixAt(i, d.matrix); b?.setMatrixAt(i, d.matrix); });
  a.frustumCulled = false; g.add(a); if (b) { b.frustumCulled = false; g.add(b); } return g;
}
export const G = (...c) => { const g = new THREE.Group(); c.forEach(x => x && g.add(x)); return g; };
export const lathe = (pts, n = 40) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(.0001, p[0]), p[1])), n); return g; };
export const slathe = (pts, n = 44, m = 40) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1]))).getPoints(m).map(p => new THREE.Vector2(Math.max(.0001, p.x), p.y)), n);
export const cyl = (a, b, h, n = 32, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open), box = (x, y, z) => new THREE.BoxGeometry(x, y, z), sph = (r, a = 28, b = 18) => new THREE.SphereGeometry(r, a, b), tor = (R, r, n = 48) => new THREE.TorusGeometry(R, r, 12, n);
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const tube = (pts, r, n = 40, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => v3(...p)), closed), n, r, 12, closed);
export function ct(w, h, fn, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } t.g = g; return t; }
export function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
export const rshape = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
export const ext = (s, d, b = .04) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 10 });
export function panel(w, h, tex, o = {}) { const g = new THREE.PlaneGeometry(w, h), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: !!o.alpha, alphaTest: o.alpha ? .03 : 0, side: THREE.DoubleSide, fog: false })); if (o.p) m.position.set(...o.p); if (o.r) m.rotation.set(...o.r); return m; }
export function lights(sc, key = 2.6, hemi = 1.5, dir = [-6, 10, 9], sky = '#fff3dc', gnd = '#e0a884') { const h = new THREE.HemisphereLight(sky, gnd, hemi), d = new THREE.DirectionalLight('#fff4e0', key); d.position.set(...dir); sc.add(h, d); return { h, d }; }
export function sadu(g, w, h, bg = C.red) {                 // woven band pattern
  g.fillStyle = bg; g.fillRect(0, 0, w, h); const u = h / 12, tri = (x, y, s, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - s, y + s); g.lineTo(x, y - s); g.lineTo(x + s, y + s); g.fill(); };
  for (const [y, c] of [[0, C.ink], [1.1, C.cream], [10.4, C.cream], [11.2, C.ink]]) { g.fillStyle = c; g.fillRect(0, y * u, w, u * .55); }
  for (let x = 0; x <= w; x += u * 3) { g.fillStyle = C.ink; g.beginPath(); g.moveTo(x, u * 2.4); g.lineTo(x + u * 1.5, u * 6); g.lineTo(x, u * 9.6); g.lineTo(x - u * 1.5, u * 6); g.fill(); g.fillStyle = C.cream; g.beginPath(); g.moveTo(x, u * 3.9); g.lineTo(x + u * .85, u * 6); g.lineTo(x, u * 8.1); g.lineTo(x - u * .85, u * 6); g.fill(); g.fillStyle = C.mus; g.fillRect(x - u * .3, u * 5.7, u * .6, u * .6); tri(x + u * 1.5, u * 3, u * .55, C.mus); tri(x + u * 1.5, u * 9, u * .55, C.mus); }
}
