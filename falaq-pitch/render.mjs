// node render.mjs            -> build/frames/*.jpg (all 1800 frames, parallel workers)
// node render.mjs 1.5 12 34  -> build/stills/*.jpg at those seconds
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import os from 'os'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.dirname(fileURLToPath(import.meta.url)), FONTS = process.env.FALAQ_FONTS || path.resolve(root, '../../falaq-website/assets/fonts');
const b64 = f => fs.readFileSync(path.join(FONTS, f)).toString('base64');
const assets = { bold: b64('29LTIdrisFlat-Bold.otf'), regular: b64('29LTIdrisFlat-Regular.otf'), logoSvg: fs.readFileSync(path.join(root, 'src/logo.svg'), 'utf8').replace(/<\?xml.*?\?>/, '') };
const stills = process.argv.slice(2).map(Number), out = path.join(root, 'build', stills.length ? 'stills' : 'frames'); fs.mkdirSync(out, { recursive: true });
const jobs = stills.length ? stills.map(s => Math.round(s * 30)) : Array.from({ length: 1800 }, (_, i) => i), t0 = Date.now(); let done = 0;
await Promise.all(Array.from({ length: Math.min(jobs.length, os.cpus().length) }, async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => { console.error(e); process.exit(1); });
  await p.goto('file://' + path.join(root, 'src/film.html')); await p.evaluate(a => boot(a), assets);
  while (jobs.length) { const n = jobs.shift(), q = stills.length ? .9 : .97;
    const d = await p.evaluate(([n, q]) => { frame(n); return document.getElementById('c').toDataURL('image/jpeg', q); }, [n, q]);
    fs.writeFileSync(path.join(out, String(n).padStart(4, '0') + '.jpg'), Buffer.from(d.split(',')[1], 'base64')); if (++done % 200 === 0) console.log(done, ((Date.now() - t0) / 1000).toFixed(0) + 's'); }
  await b.close(); }));
console.log('rendered', done, 'in', ((Date.now() - t0) / 1000).toFixed(1) + 's');
