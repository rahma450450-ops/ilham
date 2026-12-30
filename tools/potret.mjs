// node tools/potret.mjs folder "kueri1" "kueri2" ... : simpan gambar JPEG dari tools/potret.html
import fs from 'fs'; import { serve, launch } from './shot.mjs';
const [dir, ...Q] = process.argv.slice(2), [s, port] = await serve(), b = await launch(); fs.mkdirSync(dir, { recursive: true });
await Promise.all(Q.map(async q => { const p = await b.newPage(); p.on('pageerror', e => console.log('GALAT', e.message)); p.on('console', m => m.type() === 'error' && console.log('konsol', m.text())); await p.goto(`http://127.0.0.1:${port}/tools/potret.html?${q}`); await p.waitForFunction(() => window.done, null, { timeout: 90000 }); const r = await p.evaluate(() => window.hasil); for (const [n, d] of Object.entries(r)) { const x = Buffer.from(d.split(',')[1], 'base64'); fs.writeFileSync(`${dir}/${n}.jpg`, x); console.log(n, x.length); } }));
await b.close(); s.close();
