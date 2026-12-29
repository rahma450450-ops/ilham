// node test/shot.cjs <halaman?query> <keluaran.png> [w] [h] [timeout detik]
const { chromium } = require('playwright'), serve = require('./serve.cjs');
(async () => {
  const [, , page, out, w = 1280, h = 720, to = 100] = process.argv, s = await serve(0), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h } }); let bad = 0; p.on('console', m => { const t = m.text(); if (/GPU stall|swiftshader/i.test(t)) return; console.log(`[${m.type()}]`, t.slice(0, 1500)); if (m.type() === 'error') bad++; }); let die; const dead = new Promise(r => die = r); p.on('pageerror', e => { console.log('[galat]', String(e.stack || e).slice(0, 1500)); bad++; setTimeout(die, 300); });
  const t0 = Date.now(); await p.goto(`http://localhost:${s.port}/${page}`); try { await Promise.race([dead, p.waitForFunction('window.DONE', null, { timeout: +to * 1000, polling: 100 })]); } catch (e) { console.log('TIMEOUT', e.message.slice(0, 100)); bad++; }
  const d = await p.evaluate('typeof window.DONE==="object"?JSON.stringify(window.DONE):String(window.DONE)'); await p.screenshot({ path: out, type: out.endsWith('.jpg') ? 'jpeg' : 'png', quality: out.endsWith('.jpg') ? 88 : undefined }); console.log('selesai', d, ((Date.now() - t0) / 1000).toFixed(1) + 's'); await b.close(); s.close(); process.exit(bad ? 1 : 0);
})();
