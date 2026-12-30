// Potret halaman uji: node tools/shot.mjs keluar.png lebar tinggi "url" [tunggu]
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url), { chromium } = require('playwright'); const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.bin': 'application/octet-stream', '.css': 'text/css', '.woff2': 'font/woff2' };
export const serve = () => new Promise(ok => { const s = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, () => ok([s, s.address().port])); });
export const launch = () => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const jobs = []; for (let i = 2; i < process.argv.length; i += 4) jobs.push(process.argv.slice(i, i + 4)); const [s, port] = await serve(), b = await launch();
  await Promise.all(jobs.map(async ([out, w, h, url]) => { const p = await b.newPage({ viewport: { width: +w, height: +h } }); const er = []; p.on('console', m => m.type() === 'error' && er.push(m.text())); p.on('pageerror', e => er.push(e.message + (e.stack || '').split('\n').slice(0, 3).join(' '))); await p.goto(`http://localhost:${port}/${url}`); try { await p.waitForFunction('window.done', null, { timeout: +(process.env.TO || 40000) }); console.log(out, JSON.stringify(await p.evaluate('window.done'))); } catch (e) { console.log(out, 'TIMEOUT'); } if (er.length) console.log(er.slice(0, 5).join('\n').slice(0, 2500)); await p.screenshot({ path: out }); await p.close(); }));
  await b.close(); s.close();
}
