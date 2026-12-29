(function () {
  const { COLS, ROWS, SCATTER, WILD, BASE_MULT, FREE_MULT } = Slot;
  const $ = (id) => document.getElementById(id);
  const BETS = [200, 400, 1000, 2000, 4000, 10000, 20000];
  const START = 1000000;
  const fmt = (n) => Math.round(n).toLocaleString('id-ID');

  const blank = { bal: START, bet: 2, spins: 0, wagered: 0, won: 0, refills: 0, ms: 0, music: true, sfx: true, free: null };
  let st;
  try { st = Object.assign({}, blank, JSON.parse(localStorage.getItem('ubinNaga') || '{}')); }
  catch (e) { st = Object.assign({}, blank); }
  const save = () => { try { localStorage.setItem('ubinNaga', JSON.stringify(st)); } catch (e) {} };

  let busy = false, auto = false, turbo = false;
  // putaran gratis yang belum selesai ikut disimpan
  let { left: freeLeft, bet: freeBet, total: freeTotal } = st.free || { left: 0, bet: 0, total: 0 };
  const saveFree = () => { st.free = freeLeft > 0 ? { left: freeLeft, bet: freeBet, total: freeTotal } : null; save(); };
  const wait = (ms) => new Promise((r) => setTimeout(r, turbo ? ms * .4 : ms));

  // ---------- gambar ubin ----------
  const TW = 100, TH = 124;
  function tileImage(s, gold) {
    const c = document.createElement('canvas');
    c.width = TW; c.height = TH;
    const g = c.getContext('2d');
    const rr = (x, y, w, h, r, fill) => {
      g.beginPath(); g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
      g.closePath();
      if (fill) { g.fillStyle = fill; g.fill(); }
    };
    const grad = (a, b) => { const l = g.createLinearGradient(0, 0, 0, TH); l.addColorStop(0, a); l.addColorStop(1, b); return l; };
    rr(3, 6, 94, 116, 14, gold ? '#8a5a00' : '#0c6b45');
    rr(3, 3, 94, 110, 14, gold ? grad('#fff3b0', '#d79b16') : s === SCATTER ? grad('#e8392b', '#8d0f0a') :
      s === WILD ? grad('#ffe680', '#e08a00') : grad('#fffdf4', '#e6dcc4'));
    g.strokeStyle = '#ffffffaa'; g.lineWidth = 2; rr(7, 7, 86, 102, 11); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const text = (t, x, y, size, color) => {
      g.font = `bold ${size}px serif`; g.fillStyle = color; g.fillText(t, x, y);
    };
    const dot = (x, y, r, color) => {
      g.lineWidth = r * .35; g.strokeStyle = color;
      g.beginPath(); g.arc(x, y, r * .82, 0, 7); g.stroke();
      g.beginPath(); g.arc(x, y, r * .35, 0, 7); g.fillStyle = color === '#c0261c' ? '#14613f' : '#c0261c'; g.fill();
    };
    const stick = (x, y, h, color) => {
      rr(x - 6, y - h / 2, 12, h, 6, color);
      g.fillStyle = '#ffffffcc';
      g.fillRect(x - 6, y - 2, 12, 3); g.fillRect(x - 1, y - h / 2 + 4, 2, h - 8);
    };
    const R = '#c0261c', G = '#14613f', B = '#16467f';
    if (s === 0) text('中', 50, 59, 66, R);
    else if (s === 1) text('發', 50, 59, 66, G);
    else if (s === 2) { g.strokeStyle = B; g.lineWidth = 6; rr(24, 22, 52, 72, 6); g.stroke(); g.lineWidth = 2; rr(32, 30, 36, 56, 4); g.stroke(); }
    else if (s === 3) { text('八', 50, 36, 40, B); text('萬', 50, 82, 44, R); }
    else if (s === 4) [[30, 32, B], [70, 32, G], [50, 58, R], [30, 84, G], [70, 84, B]].forEach(([x, y, k]) => dot(x, y, 15, k));
    else if (s === 5) [[28, 36, G], [72, 36, B], [50, 59, R], [28, 82, B], [72, 82, G]].forEach(([x, y, k]) => stick(x, y, 36, k));
    else if (s === 6) [[28, 30, B], [50, 58, R], [72, 86, G]].forEach(([x, y, k]) => dot(x, y, 16, k));
    else if (s === 7) { dot(50, 34, 21, G); dot(50, 83, 21, B); }
    else if (s === 8) { stick(50, 34, 40, G); stick(50, 83, 40, B); }
    else if (s === SCATTER) { text('胡', 50, 50, 58, '#ffe27a'); text('SCATTER', 50, 96, 16, '#fff'); }
    else { text('龍', 50, 48, 58, '#a3150c'); text('WILD', 50, 94, 22, '#7a2400'); }
    return c;
  }
  const art = {};
  for (let s = 0; s <= WILD; s++) { art[s] = tileImage(s, false); if (s < SCATTER) art['g' + s] = tileImage(s, true); }

  // ---------- papan ----------
  const cv = $('cv'), g = cv.getContext('2d');
  let tw = 70, th = 87;
  let tiles = [], sparks = [];
  function resize() {
    const box = $('board'), dpr = window.devicePixelRatio || 1;
    tw = Math.floor(Math.min((box.clientWidth - 18) / COLS, (box.clientHeight - 10) / ROWS * (TW / TH)));
    th = tw * TH / TW;
    cv.style.width = tw * COLS + 6 + 'px';
    cv.style.height = th * ROWS + 6 + 'px';
    cv.width = tw * COLS * dpr; cv.height = th * ROWS * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);

  function draw(now) {
    g.clearRect(0, 0, tw * COLS, th * ROWS);
    for (const t of tiles) {
      let y = t.y;
      if (t.anim) {
        const p = Math.max(0, Math.min(1, (now - t.anim.start) / t.anim.dur));
        const e = 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2); // jatuh lalu memantul
        y = t.anim.from + (t.y - t.anim.from) * e;
        if (p >= 1) t.anim = null;
      }
      const img = art[t.gold ? 'g' + t.s : t.s];
      const x = t.c * tw;
      g.globalAlpha = t.dim ? .35 : 1;
      if (t.hit) {
        const k = 1 + .07 * Math.sin(now / 70);
        g.shadowColor = '#ffd000'; g.shadowBlur = 18;
        g.drawImage(img, x + tw * (1 - k) / 2, y * th + th * (1 - k) / 2, tw * k, th * k);
        g.shadowBlur = 0;
      } else g.drawImage(img, x, y * th, tw, th);
    }
    g.globalAlpha = 1;
    sparks = sparks.filter((p) => p.life > 0);
    for (const p of sparks) {
      p.x += p.vx; p.y += p.vy; p.vy += .35; p.life -= .025;
      g.globalAlpha = Math.max(0, p.life);
      g.fillStyle = p.color;
      g.fillRect(p.x, p.y, p.size, p.size);
    }
    g.globalAlpha = 1;
    requestAnimationFrame(draw);
  }

  function setTiles(grid) {
    tiles = [];
    grid.forEach((col, c) => col.forEach((cell, r) => tiles.push({ c, y: r, s: cell.s, gold: cell.gold })));
  }

  async function dropIn(grid) {
    const now = performance.now(), dur = turbo ? 180 : 360, gap = turbo ? 40 : 130;
    setTiles(grid);
    for (const t of tiles) t.anim = { from: t.y - ROWS - .5, start: now + t.c * gap + (ROWS - 1 - t.y) * 25, dur };
    for (let c = 0; c < COLS; c++) setTimeout(() => Sound.play('stop'), c * gap + dur * .75);
    await new Promise((r) => setTimeout(r, COLS * gap + dur + 100));
  }

  function burst(c, r) {
    for (let i = 0; i < 12; i++) sparks.push({
      x: (c + .5) * tw, y: (r + .5) * th, vx: (Math.random() - .5) * 8, vy: -Math.random() * 7,
      life: 1, size: 3 + Math.random() * 5, color: ['#ffe27a', '#ffb300', '#fff', '#ff5a36'][i % 4],
    });
  }

  // ---------- tampilan ----------
  function setMults(free, active) {
    const list = free ? FREE_MULT : BASE_MULT;
    $('mults').innerHTML = list.map((m, i) => `<span class="${i === active ? 'on' : ''}">×${m}</span>`).join('');
  }
  function hud() {
    $('vBal').textContent = fmt(st.bal);
    $('vBet').textContent = fmt(BETS[st.bet]);
    const lock = busy || freeLeft > 0;
    $('bMinus').disabled = lock || st.bet === 0;
    $('bPlus').disabled = lock || st.bet === BETS.length - 1;
    $('spin').disabled = busy;
    $('bAuto').classList.toggle('on', auto);
    $('bTurbo').classList.toggle('on', turbo);
    $('bMusic').classList.toggle('off', !st.music);
    $('bSfx').classList.toggle('off', !st.sfx);
  }
  const banner = (t) => { $('banner').textContent = t; };

  let closeBig = null;
  function popup(title, value, autoClose) {
    $('bigTitle').textContent = title;
    $('bigValue').textContent = value;
    $('big').classList.add('show');
    return new Promise((resolve) => {
      const done = () => { clearTimeout(timer); $('big').classList.remove('show'); closeBig = null; resolve(); };
      const timer = autoClose ? setTimeout(done, autoClose) : 0;
      closeBig = done;
    });
  }
  $('bigOk').onclick = () => { Sound.play('tap'); if (closeBig) closeBig(); };

  function countUp(el, from, to, ms) {
    const start = performance.now();
    let lastTick = 0;
    return new Promise((resolve) => {
      (function step(now) {
        const p = Math.min(1, (now - start) / ms);
        el.textContent = fmt(from + (to - from) * p);
        if (now - lastTick > 70 && p < 1) { Sound.play('coin'); lastTick = now; }
        if (p < 1) requestAnimationFrame(step); else resolve();
      })(start);
    });
  }

  // ---------- satu putaran ----------
  async function play() {
    if (busy) return;
    const free = freeLeft > 0;
    const bet = free ? freeBet : BETS[st.bet];
    if (!free && st.bal < bet) {
      auto = false;
      if (st.bal >= BETS[0]) { banner('Koin kurang, turunkan taruhan'); hud(); return; }
      st.bal += START; st.refills++; save(); hud();
      banner('Koin mainan diisi ulang, gratis');
      Sound.play('gold');
      return;
    }
    busy = true;
    if (free) freeLeft--;
    else { st.bal -= bet; st.wagered += bet; st.spins++; }
    const res = Slot.spin(bet, free);
    // hasil dicatat dulu supaya tidak hilang kalau aplikasi ditutup di tengah animasi
    st.bal += res.total; st.won += res.total;
    if (res.freeSpins && !free) { freeBet = bet; freeTotal = 0; }
    if (free) freeTotal += res.total;
    freeLeft += res.freeSpins;
    saveFree();
    const shownBal = st.bal - res.total;

    $('vWin').textContent = '0';
    $('vBal').textContent = fmt(shownBal);
    $('spin').disabled = true; $('bMinus').disabled = true; $('bPlus').disabled = true;
    setMults(free, 0);
    banner(free ? `PUTARAN GRATIS · sisa ${freeLeft - res.freeSpins}` : 'Semoga hoki!');
    Sound.play('spin');
    await dropIn(res.first);

    let sum = 0;
    for (let k = 0; k < res.steps.length; k++) {
      const s = res.steps[k];
      setMults(free, Math.min(k, 3));
      if (k) Sound.play('mult');
      tiles.forEach((t) => { const hit = s.cells.has(t.c * ROWS + t.y); t.hit = hit; t.dim = !hit; });
      Sound.play('win' + Math.min(k, 5));
      sum += s.win;
      banner(`Menang ${fmt(s.win)}  (×${s.mult})`);
      $('vWin').textContent = fmt(sum);
      await wait(800);

      Sound.play('shatter');
      let turned = false;
      for (const t of tiles) {
        if (!t.hit) continue;
        if (t.gold) turned = true; else burst(t.c, t.y);
      }
      if (turned) Sound.play('gold');
      // susun ubin berikutnya dengan asal jatuhnya
      const now = performance.now(), dur = turbo ? 200 : 380;
      tiles = [];
      s.next.forEach((col, c) => col.forEach((cell, r) => {
        const t = { c, y: r, s: cell.s, gold: cell.gold };
        if (cell.from !== r) t.anim = { from: cell.from, start: now, dur };
        tiles.push(t);
      }));
      await wait(420);
      Sound.play('stop');
      await wait(160);
    }

    $('vBal').textContent = fmt(st.bal);
    banner(sum ? `Total menang ${fmt(sum)}` : free ? `Sisa ${freeLeft - res.freeSpins} putaran gratis` : 'Belum beruntung');

    if (sum >= bet * 10) {
      const title = sum >= bet * 50 ? 'MENANG SUPER!' : sum >= bet * 25 ? 'MENANG BESAR!' : 'MENANG!';
      Sound.duck(3.5); Sound.play('bigwin');
      const shown = popup(title, '0', auto || free ? 4200 : 0);
      countUp($('bigValue'), 0, sum, 2400);
      await shown;
    }

    if (res.freeSpins) {
      tiles.forEach((t) => { t.hit = t.s === SCATTER; t.dim = t.s !== SCATTER; });
      Sound.duck(3); Sound.play('scatter');
      await wait(900);
      Sound.play('freestart');
      await popup(free ? 'TAMBAH PUTARAN!' : 'PUTARAN GRATIS!', `+${res.freeSpins}`, 3200);
      Sound.music('free');
    } else if (free && freeLeft === 0) {
      Sound.play('bigwin');
      await popup('Total putaran gratis', fmt(freeTotal), 4200);
      Sound.music('base');
      setMults(false, -1);
    }
    busy = false;
    hud();
    if (auto || freeLeft > 0) setTimeout(() => { if (!busy && (auto || freeLeft > 0) && !document.hidden) play(); }, turbo ? 200 : 600);
  }

  // ---------- tombol ----------
  const unlock = () => Sound.init();
  document.addEventListener('pointerdown', unlock, { once: true });
  $('spin').onclick = () => { Sound.init(); play(); };
  $('bAuto').onclick = () => { Sound.init(); Sound.play('tap'); auto = !auto; hud(); if (auto) play(); };
  $('bTurbo').onclick = () => { Sound.play('tap'); turbo = !turbo; hud(); };
  $('bMinus').onclick = () => { Sound.play('tap'); st.bet = Math.max(0, st.bet - 1); save(); hud(); };
  $('bPlus').onclick = () => { Sound.play('tap'); st.bet = Math.min(BETS.length - 1, st.bet + 1); save(); hud(); };
  $('bMusic').onclick = () => { Sound.init(); st.music = !st.music; Sound.setMusic(st.music); save(); hud(); };
  $('bSfx').onclick = () => { Sound.init(); st.sfx = !st.sfx; Sound.setSfx(st.sfx); Sound.play('tap'); save(); hud(); };

  function showStats() {
    const net = st.won - st.wagered;
    const rows = [
      ['Waktu bermain', `${Math.floor(st.ms / 60000)} menit`],
      ['Jumlah putaran', fmt(st.spins)],
      ['Total dipertaruhkan', fmt(st.wagered)],
      ['Total dimenangkan', fmt(st.won)],
      ['Isi ulang koin', `${st.refills}×`],
      [net < 0 ? 'Kalau ini Rupiah, kamu rugi' : 'Selisih saat ini (untung)', `Rp ${fmt(Math.abs(net))}`],
    ];
    $('statTable').innerHTML = rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');
    $('stats').classList.add('show');
  }
  $('bStats').onclick = () => { Sound.play('tap'); auto = false; hud(); showStats(); };
  $('statClose').onclick = () => { Sound.play('tap'); $('stats').classList.remove('show'); };

  let last = Date.now();
  setInterval(() => {
    const now = Date.now();
    if (!document.hidden) st.ms += Math.min(now - last, 2000);
    last = now; save();
  }, 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { auto = false; hud(); Sound.suspend(); }
    else { Sound.resume(); if (freeLeft > 0 && !busy) play(); }
  });

  Sound.setMusic(st.music); Sound.setSfx(st.sfx);
  setMults(false, -1);
  hud();
  resize();
  setTiles(Slot.newGrid(Math.random));
  if (freeLeft > 0) {
    setMults(true, -1);
    Sound.music('free');
    banner(`Lanjutkan ${freeLeft} putaran gratis`);
  }
  requestAnimationFrame(draw);
})();
