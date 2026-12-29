// Uji permainan di Chromium dengan jembatan Native tiruan.
const { chromium } = require('playwright');
const assert = require('assert');
const out = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 360, height: 700 }, deviceScaleFactor: 2 });
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(() => { window.Native = { deviceId: () => 'ABCDEF0123', verify: () => true, copy() {}, openUrl() {} }; });
  await p.goto('file://' + __dirname + '/../app/assets/index.html');
  await p.screenshot({ path: out + '/menu.png' });
  for (const level of [0, 1, 2]) {
    await p.click(`[data-level="${level}"]`);
    if (level === 2) await p.screenshot({ path: out + '/sulit.png' });
    const r = await p.evaluate(() => {
      // main sampai habis; bila buntu, acak (koin diisi untuk uji)
      let moves = 0, shuffles = 0;
      const total = _test.state().tiles.length;
      while (_test.state().tiles.some(t => !t.gone) && moves < 500) {
        const pair = _test.findPair();
        document.getElementById('modal').hidden = true;
        if (pair) { _test.tap(pair[0]); _test.tap(pair[1]); moves++; }
        else { const s = JSON.parse(localStorage.getItem('mahjong') || '{}'); if (++shuffles > 20) break; document.getElementById('redeem'); document.getElementById('code').value = 'MJ1.350.s' + Math.random().toString(36).slice(2) + '.x'; document.getElementById('redeem').click(); document.getElementById('modal').hidden = true; document.getElementById('shuffle').click(); }
      }
      return { total, moves, shuffles, left: _test.state().tiles.filter(t => !t.gone).length, msg: document.getElementById('msg').textContent };
    });
    console.log('level', level, JSON.stringify(r));
    assert.strictEqual(r.left, 0);
    await p.click('#ok');
  }
  // taruhan poin: poin berkurang, bantuan mati, menang menggandakan
  await p.click('[data-go="bet"]');
  const before = Number(await p.textContent('#points'));
  await p.click('[data-stake="100"]');
  assert(await p.isDisabled('#hint') && await p.isDisabled('#shuffle'));
  await p.screenshot({ path: out + '/taruhan.png' });
  await p.click('#back');
  await p.click('[data-go="bet"]');
  assert.strictEqual(Number(await p.textContent('#points')), before - 100);
  // toko: kode yang sama ditolak kedua kali
  await p.click('#back'); await p.click('[data-go="shop"]');
  for (const expected of ['ditambahkan', 'sudah pernah']) {
    await p.fill('#code', 'MJ1.50.serialuji.abc'); await p.click('#redeem');
    assert((await p.textContent('#msg')).includes(expected)); await p.click('#ok');
  }
  await p.screenshot({ path: out + '/toko.png' });
  assert.deepStrictEqual(errors, []);
  console.log('LULUS permainan');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
