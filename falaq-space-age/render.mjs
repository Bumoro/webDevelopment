// node render.mjs            -> build/frames/*.jpg (every frame, parallel workers)
// node render.mjs 1.5 12 34  -> build/stills/*.jpg at those seconds.   --from=N --to=M limits the frame range
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import os from 'os'; import { fileURLToPath } from 'url'; import { buildSync } from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.dirname(fileURLToPath(import.meta.url)), FONTS = process.env.FALAQ_FONTS || path.resolve(root, '../../falaq-website/assets/fonts'), T = JSON.parse(fs.readFileSync(path.join(root, 'timing.json')));
buildSync({ entryPoints: [path.join(root, 'src/film.js')], bundle: true, format: 'iife', outfile: path.join(root, 'build/film.js'), logLevel: 'error' });
const b64 = f => fs.readFileSync(path.join(FONTS, f)).toString('base64'), arg = k => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a && Number(a.split('=')[1]); };
const assets = { bold: b64('29LTIdrisFlat-Bold.otf'), regular: b64('29LTIdrisFlat-Regular.otf'), logoSvg: fs.readFileSync(path.join(root, 'src/logo.svg'), 'utf8').replace(/<\?xml.*?\?>/, ''), mouth: JSON.parse(fs.readFileSync(path.join(root, 'build/mouth.json'))) };
const total = Math.round(T.bars * 240 / T.bpm * T.fps), stills = process.argv.slice(2).filter(x => !x.startsWith('--')).map(Number), out = path.join(root, 'build', stills.length ? 'stills' : 'frames'); fs.mkdirSync(out, { recursive: true });
const from = arg('from') ?? 0, to = arg('to') ?? total, jobs = stills.length ? stills.map(s => Math.round(s * T.fps)) : Array.from({ length: to - from }, (_, i) => from + i), t0 = Date.now(); let done = 0;
const N = Math.min(jobs.length, os.cpus().length), chunks = []; for (let i = 0; i < jobs.length; i += 24) chunks.push(jobs.slice(i, i + 24)); if (stills.length) chunks.splice(0, chunks.length, ...jobs.map(j => [j]));
await Promise.all(Array.from({ length: N }, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => { console.error(e); process.exit(1); }); p.on('console', m => { if (m.type() === 'error') console.error(m.text().slice(0, 600)); });
  await p.goto('file://' + path.join(root, 'src/film.html')); await p.evaluate(a => boot(a), assets);
  while (chunks.length) for (const n of chunks.shift()) { const d = await p.evaluate(([n, q]) => { frame(n); return document.getElementById('c').toDataURL('image/jpeg', q); }, [n, stills.length ? .9 : .96]); fs.writeFileSync(path.join(out, String(n).padStart(4, '0') + '.jpg'), Buffer.from(d.split(',')[1], 'base64')); if (++done % 100 === 0) console.log(done, ((Date.now() - t0) / 1000).toFixed(0) + 's'); }
  await b.close(); }));
console.log('rendered', done, 'in', ((Date.now() - t0) / 1000).toFixed(1) + 's');
