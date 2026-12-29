// Pecah biaya bingkai preset hp per bagian (SwiftShader, hanya untuk perbandingan): node test/bagian.cjs [tempat] [query tambahan]
const { chromium, devices } = require('playwright'), serve = require('./serve.cjs'); const [, , n = 'jalan2', ex = ''] = process.argv;
const tempat = { kamar: [[-919.99, 19.7, 433.43], -1.03], balkon: [[-916.4, 19.7, 436.07], -1.5], jalan2: [[-890, 0.15, 470], 0.6], mini: [[-926, 0.15, 357.4], -1.2] };
(async () => {
  const s = await serve(0), b = await chromium.launch(), c = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 800, height: 360 }, deviceScaleFactor: 2 }), p = await c.newPage(); p.on('pageerror', e => console.log(String(e).slice(0, 200)));
  await p.goto(`http://localhost:${s.port}/index.html?uji&dyn=0&q=hp&s=0.6${ex}`); await p.waitForFunction(() => window.DONE === 1, null, { timeout: 110000 }); await p.evaluate(() => { window.R = r.render; r.render = () => { }; ui.set.dyn = 0; }); await p.click('#bm'); await p.waitForFunction(() => { if (g.story.buka === 1) inp.I.skip = true; return g.lock === 0 && g.t > 1; }, null, { timeout: 60000 });
  console.log(n, ex, JSON.stringify(await p.evaluate(async ([pos, yaw]) => {
    g.wx.fixed = 1; g.wx.tod = 8.5; g.pl.spawn(pos, yaw, -0.03); await g.world.settle(pos, null, 25); for (let i = 0; i < 30; i++) g.tick(1 / 30); r.reset = 1; for (let i = 0; i < 9; i++) R.call(r, 1 / 30); const px = new Uint8Array(4), L = [...r.layers], O = { WH: [r.W, r.H] }, nm = r.layers.map(l => l.constructor.name);
    const ukur = (k, f) => { const a = []; f?.(); for (let i = 0; i < 12; i++) { const t = performance.now(); R.call(r, 1 / 30); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); a.push(performance.now() - t); } O[k] = Math.round(a.reduce((x, y) => x + y) / a.length); };
    ukur('semua'); const sp = r.shadowPass, aw = r.awan, rm = r.rainMap; ukur('tanpa bayangan', () => { r.shadowPass = () => { }; }); r.shadowPass = sp; ukur('tanpa awan', () => { r.awan = () => { }; }); r.awan = aw; ukur('tanpa env', () => { r.sky.env = () => { }; }); delete r.sky.env; L.forEach((l, i) => ukur('tanpa ' + nm[i], () => { r.layers = L.filter(x => x !== l); })); ukur('kosong', () => { r.layers = []; }); r.layers = L; return O;
  }, tempat[n]))); await b.close(); process.exit(0);
})().catch(e => { console.log('GAGAL', e.message.slice(0, 400)); process.exit(1); });
