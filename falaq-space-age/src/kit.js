// Small toolkit: maths, toon materials, ink outlines (inverted hull) and canvas textures.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };
export const W = 1080, H = 1920, TAU = Math.PI * 2;
export const C = { cream: '#fae0b2', sand: '#f3d3a0', sand2: '#d9b27c', teal: '#5d3a50', deep: '#3a1d34', red: '#ed3541', ink: '#3a1d34', mus: '#efc588', mint: '#e6c593', white: '#fff0cf', brown: '#8a5a48', grey: '#b59a80', brass: '#dcb274', night: '#3a1d34', pink: '#e9bd90' };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
export const eo = k => 1 - Math.pow(1 - k, 3), eio = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, ei = k => k * k * k;
export const back = k => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
export const fract = x => x - Math.floor(x), hash = n => fract(Math.sin(n * 127.1 + 11.7) * 43758.5453);
// Every surface is printed: lit tone picks between paper, red and ink, and the shading is cut as engraved lines
export const INK = '#3a1d34', PAPER = '#fae0b2', RED = '#ed3541';
const mats = new Map(), glc = h => { const n = parseInt(h.slice(1), 16); return `vec3(${[n >> 16, n >> 8 & 255, n & 255].map(v => (v / 255).toFixed(4)).join(',')})`; };
export const light = { value: new THREE.Vector3(-.55, .62, .56).normalize() }, wU = { value: 1 }, hU = { value: 9 }, fogU = { fcol: { value: new THREE.Color(PAPER) }, f0: { value: 1e5 }, f1: { value: 2e5 } };
const VERT = `varying vec3 vN; varying vec2 vU; varying vec4 vO, vC; void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vec4 o=vec4(0.,0.,0.,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p; n=mat3(instanceMatrix)*n; o=instanceMatrix*o;
#endif
vN=normalMatrix*n; vU=uv; vO=projectionMatrix*modelViewMatrix*o; gl_Position=projectionMatrix*modelViewMatrix*p; vC=gl_Position; }`;
const FRAG = `uniform vec3 col, key; uniform sampler2D map; uniform float useMap, em, sp, op; varying vec3 vN; varying vec2 vU; varying vec4 vO, vC;
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float cut(vec2 p,vec2 d,float s,float amt,float bend){ float ph=(dot(p,d)+bend+4.*(ns(p*.02)-.5))/s, l=abs(fract(ph)-.5)*2., a=2.2/s; amt=clamp(amt+.34*(ns(p*vec2(.05,.05)+d*9.)-.5)*step(.02,amt),0.,1.); return amt<=.03?0.:smoothstep(1.-amt-a,1.-amt+a,l); }
void main(){ vec3 c=col; if(useMap>.5) c*=texture2D(map,vU).rgb; c=pow(max(c,vec3(0.)),vec3(1./2.2)); float L=dot(c,vec3(.3,.59,.11)); bool red=c.r-max(c.g,c.b)>.32&&c.r>.55;
vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; float T=dot(N,key)*.5+.5; T=mix(T,1.,em); vec2 p=gl_FragCoord.xy-(vO.xy/vO.w*.5+.5)*vec2(${W}.,${H}.); float bend=(N.x*26.+N.y*16.);
vec3 base=red?${glc(RED)}:${glc(PAPER)}; float body=red?0.:clamp((.80-L)*1.25,0.,.8); float sh=clamp((.60-T)*1.75,0.,.92); float a1=clamp(sh+body*.75,0.,.93);
float k=cut(p,vec2(.53,.85),sp,a1,bend); k=max(k,cut(p,vec2(-.62,.78),sp*1.05,clamp((sh-.42)*1.3+(body-.45)*.7,0.,.8),-bend)); vec3 q=mix(base,${glc(INK)},k);
if(L<.17){ q=${glc(INK)}; float hi=cut(p,vec2(.53,.85),sp*1.2,clamp((T-.80)*2.4,0.,.42)*(1.-em),bend); q=mix(q,${glc(PAPER)},hi); }
if(red){ float hi=cut(p,vec2(.53,.85),sp*1.2,clamp((T-.90)*4.,0.,.4)*(1.-em),bend); q=mix(q,${glc(PAPER)},hi); }
gl_FragColor=vec4(q,op); }`;
export function toon(col, o = {}) {
  const k = JSON.stringify([col, o.map?.uuid, o.em, o.ds, o.op]); if (mats.has(k)) return mats.get(k);
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: o.ds ? THREE.DoubleSide : THREE.FrontSide, uniforms: { col: { value: new THREE.Color(col) }, key: light, map: { value: o.map || null }, useMap: { value: o.map ? 1 : 0 }, em: { value: Math.min(1, o.em || 0) }, op: { value: o.op || 1 }, sp: hU } });
  if (o.op) { m.transparent = true; m.depthWrite = false; } mats.set(k, m); return m;
}
const inkMats = {};
function inkMat(w) {
  return inkMats[w] ||= new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { w: { value: w }, k: wU },
    vertexShader: `uniform float w,k; void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
#endif
vec4 c=projectionMatrix*modelViewMatrix*p; vec2 r=vec2(${W}.,${H}.); vec2 q=(projectionMatrix*vec4(normalize(normalMatrix*n),0.)).xy*r; q=normalize(q+vec2(1e-5)); float b=.8+.45*sin(position.y*7.+position.x*5.); c.xy+=q*w*k*b*.85*2./r*c.w; gl_Position=c; }`, fragmentShader: `void main(){ gl_FragColor=vec4(${glc(INK)},1.); }` });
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
