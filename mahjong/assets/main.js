(function () {
  'use strict';
  var A = Art, S = Snd, L = {}, W = 1080, cv = document.getElementById('c'), g = cv.getContext('2d');
  var GOLD = A.GOLD, rr = A.rr, lin = A.lin, rad = A.rad, img = A.img;
  var THINGS = ['phone', 'moto', 'school', 'house', 'family', 'heart']; // urutan hilang
  var game, view, scale = 1, ox = 0, oy = 0, clock = 0, last = 0, spr = {}, bg = {}, lan = {}, ghost = {}, trace = {};
  var tweens = [], parts = [], buttons = [], pressed = null, turbo = false, auto = false, busy = false, quick = false;
  var modal = null, shake = 0, session = 0;

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function outBack(t) { var q = t - 1; return 1 + 2.2 * q * q * q + 1.2 * q * q; }
  function outCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function bounce(t) { return t < 0.72 ? Math.pow(t / 0.72, 2) : 1 - 0.09 * Math.sin((t - 0.72) / 0.28 * Math.PI); }
  function tween(ms, fn) { return new Promise(function (ok) { tweens.push({ t: 0, d: Math.max(1, ms), fn: fn, ok: ok, s: session }); }); }
  function wait(ms) { return tween(ms, null); }
  function sp(ms) { return ms * (turbo || quick ? 0.5 : 1); }

  /* ---------- tata letak ---------- */
  function layout() {
    var iw = innerWidth, ih = innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 3);
    var H = clamp(ih / iw * W, 1880, 2440), s = Math.min(iw / W, ih / H), px = s * dpr, extra = H - 1880;
    if (px > 1.34) { dpr *= 1.34 / px; px = 1.34; }
    cv.width = Math.round(iw * dpr); cv.height = Math.round(ih * dpr); cv.style.width = iw + 'px'; cv.style.height = ih + 'px';
    scale = px; ox = (cv.width - W * px) / 2; oy = (cv.height - H * px) / 2; L.css = s; L.cx = (iw - W * s) / 2; L.cy = (ih - H * s) / 2;
    L.H = H; L.top = 236 + extra * 0.16; L.roofH = 160; L.tw = 200; L.th = 220 + Math.min(extra * 0.15, 46); L.rx = 40; L.ry = L.top + L.roofH + 24;
    L.winY = L.ry + L.th * 4 + 32; L.infoY = L.winY + 118; var rest = H - L.infoY - 76; L.spinR = clamp(rest * 0.29, 100, 118); L.btnY = L.infoY + 76 + rest * mix(0.335, 0.42, clamp((rest - 354) / 250, 0, 1)); L.miniY = H - 58 - extra * 0.03;
    var syms = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]; spr = {};
    syms.forEach(function (n) { [0, 1].forEach(function (gold) { if (gold && n > 7) return; var c = A.make(L.tw, L.th, px, function (c) { A.tile(c, L.tw, L.th, n, !!gold); }); spr[n + '_' + gold] = c; spr['b' + n + '_' + gold] = A.blur(c); }); });
    bg = { base: A.make(W, H, px, function (c) { A.background(c, L, false); }), free: A.make(W, H, px, function (c) { A.background(c, L, true); }) };
    lan = { on: A.make(170, 210, px, function (c) { A.lantern(c, true); }), off: A.make(170, 210, px, function (c) { A.lantern(c, false); }) };
  }
  function reset() {
    session++; tweens = []; parts = []; modal = null; auto = false; busy = false; quick = false; shake = 0;
    game = new Logic.Game();
    view = { grid: null, cols: null, hit: null, hitT: 0, drop: 1, prev: null, mult: 0, multT: 1, win: 0, winShow: 0, bal: game.bal, balShow: game.bal, free: false, freeLeft: 0, freeT: 0, pop: null, lost: 0, lostFx: 0, gloom: 0, big: null };
    var r = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 8, 0], [7, 6, 5, 4], [3, 2, 1, 0]];
    view.grid = r.map(function (c, i) { return c.map(function (s) { return { s: s, g: s < 8 && i > 0 && i < 4 && Math.random() < 0.3 }; }); });
    S.mood(0, false);
  }

  /* ---------- partikel ---------- */
  function burst(x, y, n, kind) {
    if (parts.length > 320) return;
    for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, v = 120 + Math.random() * 520; parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 180, r: Math.random() * 6, w: (Math.random() - 0.5) * 14, s: kind === 'shard' ? 8 + Math.random() * 20 : 4 + Math.random() * 8, k: kind, t: 0, d: 0.5 + Math.random() * 0.5, c: kind === 'shard' ? ['#fffaf0', '#efe3c4', '#1f9a58', '#ffd766'][i % 4] : ['#fff3b0', '#ffc845', '#ff8a35'][i % 3] }); }
  }
  function petals(n) { for (var i = 0; i < n; i++) parts.push({ x: Math.random() * W, y: -40 - Math.random() * 700, vx: (Math.random() - 0.5) * 120, vy: 380 + Math.random() * 380, r: Math.random() * 6, w: (Math.random() - 0.5) * 8, s: 14 + Math.random() * 18, k: 'petal', t: 0, d: 4.5, c: ['#ffd24a', '#ff6b4a', '#fff0b8', '#e8392b'][i % 4] }); }
  function drawParts(dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.t += dt; if (p.t > p.d || p.y > L.H + 60) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; if (p.k !== 'petal') p.vy += 1400 * dt; p.r += p.w * dt;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = clamp((p.d - p.t) * 3, 0, 1); g.fillStyle = p.c;
      if (p.k === 'shard') { g.beginPath(); g.moveTo(-p.s / 2, -p.s / 2); g.lineTo(p.s / 2, -p.s / 3); g.lineTo(p.s / 4, p.s / 2); g.closePath(); g.fill(); }
      else if (p.k === 'petal') { g.beginPath(); g.ellipse(0, 0, p.s, p.s * 0.5 * Math.abs(Math.cos(p.t * 5 + p.s)) + 2, 0, 0, 7); g.fill(); }
      else { g.beginPath(); g.arc(0, 0, p.s, 0, 7); g.fill(); }
      g.restore();
    }
  }

  /* ---------- alat gambar ---------- */
  function num(txt, x, y, size, align, style, edge) {
    g.font = '900 ' + size + 'px Num, serif'; g.textAlign = align || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (edge !== 0) { g.strokeStyle = edge || '#4a1002'; g.lineWidth = size * 0.17; g.strokeText(txt, x, y); }
    g.fillStyle = style || lin(g, 0, y - size / 2, 0, y + size / 2, ['#fffde6', '#ffdf6e', '#e8941a']); g.fillText(txt, x, y);
  }
  function drawTile(x, y, t, blurred, sc, alpha) {
    var im = spr[(blurred ? 'b' : '') + t.s + '_' + (t.g ? 1 : 0)]; if (!im) return; sc = sc || 1;
    if (alpha !== undefined) g.globalAlpha = alpha;
    g.drawImage(im, x + L.tw * (1 - sc) / 2, y + L.th * (1 - sc) / 2, L.tw * sc, L.th * sc);
    if (alpha !== undefined) g.globalAlpha = 1;
  }
  function icon(n, x, y, s, a) { if (a !== undefined) g.globalAlpha = a; g.drawImage(img[n], x - s / 2, y - s / 2, s, s); g.globalAlpha = 1; }
  function button(id, x, y, r, face, draw, on) {
    var down = pressed === id, k = down ? 0.92 : 1; buttons.push({ id: id, x: x, y: y, r: r * 1.12 });
    g.save(); g.translate(x, y); g.scale(k, k);
    g.beginPath(); g.arc(0, 6, r, 0, 7); g.fillStyle = 'rgba(0,0,0,.5)'; g.fill();
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = lin(g, -r, -r, r, r, GOLD); g.fill();
    g.beginPath(); g.arc(0, 0, r * 0.87, 0, 7); g.fillStyle = rad(g, 0, -r * 0.4, r * 1.4, face); g.fill();
    if (on) { g.beginPath(); g.arc(0, 0, r * 1.08, 0, 7); g.strokeStyle = 'rgba(255,240,150,' + (0.6 + 0.3 * Math.sin(clock * 6)) + ')'; g.lineWidth = r * 0.12; g.stroke(); }
    g.strokeStyle = g.fillStyle = '#fff4cf'; g.lineCap = g.lineJoin = 'round'; draw(r); g.restore();
  }
  var REDF = ['#ff5a45', '#b81414', '#5c0505'], GREENF = ['#48c986', '#0f7a46', '#053c22'], DARKF = ['#6b3a22', '#3a1a10', '#1c0a06'];
  function loop(r, spin) { g.save(); g.rotate(spin || 0); g.lineWidth = r * 0.14; for (var i = 0; i < 2; i++) { g.rotate(Math.PI); g.beginPath(); g.arc(0, 0, r * 0.47, 0.35, 2.75); g.stroke(); g.save(); g.rotate(2.85); g.translate(r * 0.47, 0); g.beginPath(); g.moveTo(-r * 0.2, -r * 0.03); g.lineTo(r * 0.2, -r * 0.03); g.lineTo(0, r * 0.25); g.closePath(); g.fill(); g.restore(); } g.restore(); }
  function exitIcon(r) { // orang berjalan keluar pintu
    g.lineWidth = r * 0.1; g.strokeRect(-r * 0.08, -r * 0.5, r * 0.52, r); g.beginPath(); g.arc(-r * 0.26, -r * 0.36, r * 0.12, 0, 7); g.fill();
    g.lineWidth = r * 0.12; g.beginPath(); g.moveTo(-r * 0.26, -r * 0.18); g.lineTo(-r * 0.28, r * 0.12); g.lineTo(-r * 0.12, r * 0.46); g.moveTo(-r * 0.28, r * 0.12); g.lineTo(-r * 0.46, r * 0.44); g.moveTo(-r * 0.48, r * 0.04); g.lineTo(-r * 0.26, -r * 0.13); g.lineTo(-r * 0.06, r * 0.02); g.stroke();
  }
  function chartIcon(r) { g.lineWidth = r * 0.13; g.beginPath(); g.moveTo(-r * 0.48, r * 0.05); g.lineTo(-r * 0.18, -r * 0.4); g.lineTo(r * 0.08, 0); g.lineTo(r * 0.46, r * 0.42); g.stroke(); g.beginPath(); g.moveTo(r * 0.5, r * 0.12); g.lineTo(r * 0.48, r * 0.46); g.lineTo(r * 0.14, r * 0.46); g.stroke(); }
  function soundIcon(r) { g.beginPath(); g.moveTo(-r * 0.46, -r * 0.16); g.lineTo(-r * 0.22, -r * 0.16); g.lineTo(r * 0.04, -r * 0.4); g.lineTo(r * 0.04, r * 0.4); g.lineTo(-r * 0.22, r * 0.16); g.lineTo(-r * 0.46, r * 0.16); g.closePath(); g.fill(); g.lineWidth = r * 0.1; if (S.on) { [0.22, 0.42].forEach(function (q) { g.beginPath(); g.arc(r * 0.08, 0, r * q, -0.8, 0.8); g.stroke(); }); } else { g.beginPath(); g.moveTo(r * 0.2, -r * 0.18); g.lineTo(r * 0.52, r * 0.18); g.moveTo(r * 0.52, -r * 0.18); g.lineTo(r * 0.2, r * 0.18); g.stroke(); } }

  /* ---------- layar utama ---------- */
  function drawLanterns() {
    THINGS.forEach(function (n, i) {
      var lost = i < view.lost, x = 105 + i * 174, sway = Math.sin(clock * 1.1 + i * 1.3) * (lost ? 0.015 : 0.045), y = -14 + (L.top - 236) * 0.5;
      g.save(); g.translate(x, y); g.rotate(sway); g.strokeStyle = '#3a1c06'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -200); g.lineTo(0, 4); g.stroke();
      g.globalAlpha = lost ? 1 : 0.93 + 0.07 * Math.sin(clock * 9 + i * 5); g.drawImage(lost ? lan.off : lan.on, -85, 0, 170, 210); g.globalAlpha = 1;
      if (lost) { g.globalAlpha = 0.5; g.drawImage(ghost[n], -38, 58, 76, 76); g.globalAlpha = 1; g.strokeStyle = '#d3302a'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-26, 70); g.lineTo(26, 122); g.moveTo(26, 70); g.lineTo(-26, 122); g.stroke(); }
      else icon(n, 0, 96, 84);
      g.restore();
    });
  }
  function drawMult() {
    var t = view.free ? Logic.FMULT : Logic.MULT, y = L.top + 68 + (L.roofH - 74) / 2;
    for (var i = 0; i < 4; i++) {
      var x = 165 + i * 250, on = i === view.mult, k = on ? 1 + 0.25 * (1 - clamp(view.multT, 0, 1)) + 0.03 * Math.sin(clock * 5) : 1;
      g.save(); g.translate(x, y); g.scale(k, k);
      if (on) { g.fillStyle = rad(g, 0, 0, 120, ['rgba(255,225,110,.85)', 'rgba(255,120,30,.35)', 'rgba(255,60,0,0)']); g.fillRect(-125, -100, 250, 200); num('×' + t[i], 0, 4, 72); }
      else num('×' + t[i], 0, 4, 54, 'center', '#a8754a', '#2a0503');
      g.restore();
    }
  }
  function drawReels() {
    var x0 = L.rx, y0 = L.ry, c, r, tw = L.tw, th = L.th;
    g.save(); g.beginPath(); g.rect(x0 - 8, y0 - 6, tw * 5 + 16, th * 4 + 12); g.clip();
    if (view.cols) for (c = 0; c < 5; c++) {
      var k = view.cols[c];
      if (k.tease && !k.done) { g.fillStyle = lin(g, x0 + c * tw, 0, x0 + (c + 1) * tw, 0, ['rgba(255,210,80,0)', 'rgba(255,220,110,' + (0.4 + 0.25 * Math.sin(clock * 14)) + ')', 'rgba(255,210,80,0)']); g.fillRect(x0 + c * tw, y0, tw, th * 4); }
      var from = Math.max(0, Math.floor(k.shift)); for (r = from; r < Math.min(k.strip.length, from + 6); r++) drawTile(x0 + c * tw, y0 + (r - k.shift) * th, k.strip[r], k.v > 9);
    } else for (c = 0; c < 5; c++) for (r = 0; r < 4; r++) {
      var t = view.grid[c][r], y = r, sc = 1, a; if (!t) continue;
      if (view.drop < 1 && t.from !== undefined) { var q = clamp(view.drop * 1.45 - c * 0.07 - (3 - r) * 0.03, 0, 1); y = mix(t.from, r, t.from === r ? 1 : bounce(q)); }
      var hit = view.hit && view.hit[c + ',' + r];
      if (view.hit && hit && view.hitT > 0.86) sc = Math.max(0, 1 - (view.hitT - 0.86) / 0.14);
      if (hit) continue; drawTile(x0 + c * tw, y0 + y * th, t);
      if (view.hit) { rr(g, x0 + c * tw + 4, y0 + y * th + 4, tw - 8, th - 8, 24); g.fillStyle = 'rgba(0,20,12,' + 0.55 * clamp(view.hitT * 6, 0, 1) + ')'; g.fill(); }
    }
    g.restore();
    if (view.hit && !view.cols) for (c = 0; c < 5; c++) for (r = 0; r < 4; r++) if (view.hit[c + ',' + r]) {
      t = view.grid[c][r]; var h = view.hitT, X = x0 + c * tw, Y = y0 + r * th, s = 1 + 0.07 * Math.sin(clamp(h * 4, 0, 1) * Math.PI / 2) + 0.025 * Math.sin(clock * 16);
      if (h > 0.88 && !t.g) continue;
      g.fillStyle = rad(g, X + tw / 2, Y + th / 2, tw * 0.95, ['rgba(255,235,130,.9)', 'rgba(255,170,40,.45)', 'rgba(255,120,0,0)']); g.fillRect(X - tw * 0.4, Y - th * 0.4, tw * 1.8, th * 1.8);
    }
    if (view.hit && !view.cols) for (c = 0; c < 5; c++) for (r = 0; r < 4; r++) if (view.hit[c + ',' + r]) {
      t = view.grid[c][r]; h = view.hitT; X = x0 + c * tw; Y = y0 + r * th; s = 1 + 0.06 * Math.sin(clamp(h * 4, 0, 1) * Math.PI / 2) + 0.02 * Math.sin(clock * 16);
      if (h > 0.88) { if (t.g) drawTile(X, Y, { s: Logic.WILD }, false, s); continue; }
      if (t.g && h > 0.6) { var f = (h - 0.6) / 0.28; g.save(); g.translate(X + tw / 2, 0); g.scale(Math.max(0.02, Math.abs(Math.cos(f * Math.PI))), 1); drawTile(-tw / 2, Y, f < 0.5 ? t : { s: Logic.WILD }, false, s); g.restore(); }
      else drawTile(X, Y, t, false, s);
      rr(g, X + 6, Y + 5, tw - 12, th - 22, 24); g.strokeStyle = 'rgba(255,214,70,' + (0.7 + 0.3 * Math.sin(clock * 16)) + ')'; g.lineWidth = 7; g.stroke();
    }
    if (view.hu) for (c = 0; c < 5; c++) for (r = 0; r < 4; r++) if (view.grid[c][r].s === Logic.SCAT) { X = x0 + c * tw; Y = y0 + r * th; g.fillStyle = rad(g, X + tw / 2, Y + th / 2, tw, ['rgba(255,240,150,1)', 'rgba(255,120,30,.5)', 'rgba(255,60,0,0)']); g.fillRect(X - 90, Y - 90, tw + 180, th + 180); drawTile(X, Y, view.grid[c][r], false, 1.12 + 0.07 * Math.sin(clock * 9)); }
    if (view.pop) { var p = view.pop, z = outBack(clamp(p.t * 4, 0, 1)); g.save(); g.globalAlpha = clamp((1 - p.t) * 5, 0, 1); g.translate(540, y0 + th * 2 - p.t * 40); g.scale(z, z); num('+' + p.v, 0, 0, 150); g.restore(); }
  }
  function drawHud() {
    num(String(Math.round(view.winShow)), 540, L.winY + 54, 66, 'center', view.winShow ? undefined : '#8a5a35');
    var y = L.infoY + 38, poor = game.bal < game.bet * 3 && !view.free;
    icon('gem', 92, y, 60); num(String(Math.max(0, Math.round(view.balShow))), 290, y + 3, 50, 'center', poor && Math.sin(clock * 8) > 0 ? '#ff5a45' : '#fff1c4', 0);
    for (var i = 0; i < 1 + Logic.BETS.indexOf(game.bet); i++) { g.save(); g.translate(590 + i * 7, y - 26 + (i % 2) * 3); g.drawImage(spr['8_0'], 0, 0, 44, 50); g.restore(); }
    num(String(game.bet), 815, y + 3, 50, 'center', '#fff1c4', 0);
    var by = L.btnY, dim = busy ? 0.6 : 1;
    button('spin', 540, by, L.spinR, auto ? REDF : GREENF, function (r) {
      if (view.free) num(String(view.freeLeft), 0, 4, 110);
      else if (auto) { rr(g, -r * 0.3, -r * 0.3, r * 0.6, r * 0.6, 12); g.fill(); }
      else { g.globalAlpha = dim; loop(r, busy ? clock * 7 : Math.sin(clock * 1.5) * 0.1); g.globalAlpha = 1; }
    }, !busy && !modal);
    button('minus', 318, by, 58, DARKF, function (r) { g.globalAlpha = dim; rr(g, -r * 0.42, -r * 0.09, r * 0.84, r * 0.18, 5); g.fill(); g.globalAlpha = 1; });
    button('plus', 762, by, 58, DARKF, function (r) { g.globalAlpha = dim; rr(g, -r * 0.42, -r * 0.09, r * 0.84, r * 0.18, 5); g.fill(); rr(g, -r * 0.09, -r * 0.42, r * 0.18, r * 0.84, 5); g.fill(); g.globalAlpha = 1; });
    button('turbo', 140, by, 70, DARKF, function (r) { g.fillStyle = turbo ? '#ffe04a' : '#d8b98a'; g.beginPath(); g.moveTo(r * 0.12, -r * 0.56); g.lineTo(-r * 0.36, r * 0.1); g.lineTo(-r * 0.03, r * 0.1); g.lineTo(-r * 0.12, r * 0.56); g.lineTo(r * 0.36, -r * 0.12); g.lineTo(r * 0.04, -r * 0.12); g.closePath(); g.fill(); }, turbo);
    button('auto', 940, by, 70, DARKF, function (r) { loop(r, auto ? clock * 3 : 0); g.beginPath(); g.moveTo(-r * 0.12, -r * 0.2); g.lineTo(r * 0.22, 0); g.lineTo(-r * 0.12, r * 0.2); g.closePath(); g.fill(); }, auto);
    button('exit', 380, L.miniY, 44, GREENF, exitIcon); button('chart', 540, L.miniY, 44, DARKF, chartIcon); button('sound', 700, L.miniY, 44, DARKF, soundIcon);
  }

  /* ---------- grafik saldo ---------- */
  function drawChart(x, y, w, h, prog) {
    var H = game.hist, n = H.length, max = Logic.START * 1.15, i; H.forEach(function (p) { max = Math.max(max, p.v * 1.12); });
    g.save(); rr(g, x, y, w, h, 34); g.fillStyle = 'rgba(12,6,8,.94)'; g.fill(); g.lineWidth = 6; g.strokeStyle = lin(g, x, y, x + w, y + h, GOLD); g.stroke();
    var px = x + 50, pw = w - 100, py = y + 60, sh = 38, ph = h - 215, N = Math.max(1, n - 1), m = Math.max(1, Math.floor(N * prog));
    function X(q) { return px + pw * q / N; } function Y(v) { return py + ph - ph * v / max; }
    g.strokeStyle = 'rgba(255,220,150,.13)'; g.lineWidth = 2; for (i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(px, py + ph * i / 4); g.lineTo(px + pw, py + ph * i / 4); g.stroke(); }
    g.setLineDash([12, 12]); g.strokeStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(px, Y(Logic.START)); g.lineTo(px + pw, Y(Logic.START)); g.stroke(); g.setLineDash([]);
    if (n > 1) {
      g.beginPath(); g.moveTo(X(0), py + ph); for (i = 0; i <= m; i++) g.lineTo(X(i), Y(H[i].v)); g.lineTo(X(m), py + ph); g.closePath(); g.fillStyle = lin(g, px, 0, px + pw, 0, ['rgba(80,220,130,.35)', 'rgba(255,190,60,.28)', 'rgba(230,40,40,.4)']); g.fill();
      g.beginPath(); for (i = 0; i <= m; i++) g.lineTo(X(i), Y(H[i].v)); g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = lin(g, px, 0, px + pw, 0, ['#5df09a', '#ffd04a', '#ff3b30']); g.stroke();
      for (i = 1; i <= m; i++) if (H[i].lost > H[i - 1].lost) { var ix = clamp(X(i), px + 30, px + pw - 30), up = H[i].lost % 2; g.strokeStyle = 'rgba(255,80,70,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(i), Y(H[i].v)); g.lineTo(X(i), py + (up ? 30 : 100)); g.stroke(); icon(THINGS[H[i].lost - 1], ix, py + (up ? 20 : 90), 62); }
    }
    // Jalur bawah: peluang yang diatur mesin (hijau = dibuat gampang, merah = dibuat susah).
    var sy = py + ph + 46;
    for (i = 0; i < m; i++) { var lk = H[i + 1] ? H[i + 1].g : 1, hue = clamp((lk - 0.3) / 0.7, 0, 1) * 130; g.fillStyle = 'hsl(' + hue + ',75%,48%)'; g.fillRect(X(i), sy, pw / N + 1, sh); }
    var gx = X(m), gy = sy + sh + 34; g.save(); g.translate(clamp(gx, px + 40, px + pw - 40), gy); g.scale(0.5, 0.5); // mata yang mengawasi
    g.beginPath(); g.moveTo(-60, 0); g.quadraticCurveTo(0, -52, 60, 0); g.quadraticCurveTo(0, 52, -60, 0); g.fillStyle = '#fff4d0'; g.fill(); g.beginPath(); g.arc(Math.sin(clock * 1.4) * 16, 0, 23, 0, 7); g.fillStyle = '#c41414'; g.fill(); g.beginPath(); g.arc(Math.sin(clock * 1.4) * 16, 0, 10, 0, 7); g.fillStyle = '#000'; g.fill(); g.restore();
    g.restore();
  }

  /* ---------- adegan akhir ---------- */
  function person(x, y, s) { // duduk memeluk lutut
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#05070c'; g.strokeStyle = '#05070c'; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-74, 0); g.bezierCurveTo(-96, -60, -78, -132, -34, -158); g.bezierCurveTo(-6, -168, 18, -150, 20, -124); g.lineTo(-4, -30); g.lineTo(60, 0); g.closePath(); g.fill();
    g.lineWidth = 36; g.beginPath(); g.moveTo(-40, -18); g.lineTo(44, -98); g.lineTo(62, -14); g.stroke(); g.lineWidth = 24; g.beginPath(); g.moveTo(58, -11); g.lineTo(92, -11); g.stroke();
    g.lineWidth = 25; g.beginPath(); g.moveTo(-16, -132); g.lineTo(24, -72); g.lineTo(66, -84); g.stroke();
    g.beginPath(); g.ellipse(22, -168, 33, 38, 0.55, 0, 7); g.fill(); g.beginPath(); g.moveTo(-10, -168); g.quadraticCurveTo(-8, -212, 34, -208); g.quadraticCurveTo(56, -200, 52, -178); g.fill();
    g.strokeStyle = 'rgba(255,120,90,.55)'; g.lineWidth = 4; g.beginPath(); g.moveTo(54, -176); g.quadraticCurveTo(56, -150, 42, -134); g.moveTo(58, -104); g.lineTo(78, -22); g.stroke(); g.restore();
  }
  function sceneBad(t) {
    var H = L.H, fl = H * 0.56, a = clamp(t / 1.2, 0, 1), flick = Math.sin(clock * 23) * Math.sin(clock * 7) > 0.55 ? 0.35 : 1; g.globalAlpha = a;
    g.fillStyle = lin(g, 0, 0, 0, fl, ['#0b0f18', '#1b2230']); g.fillRect(0, 0, W, fl); g.fillStyle = lin(g, 0, fl, 0, H, ['#14151b', '#050507']); g.fillRect(0, fl, W, H - fl);
    // jendela hujan
    var wx = 90, wy = H * 0.12, ww = 300, wh = 360; g.fillStyle = lin(g, 0, wy, 0, wy + wh, ['#1d3150', '#3a5170']); g.fillRect(wx, wy, ww, wh); g.beginPath(); g.arc(wx + 215, wy + 90, 40, 0, 7); g.fillStyle = 'rgba(225,235,255,.6)'; g.fill();
    g.strokeStyle = 'rgba(190,215,255,.5)'; g.lineWidth = 3; for (var i = 0; i < 26; i++) { var rx = wx + (i * 71) % ww, ry = wy + ((i * 97 + clock * 720) % (wh - 40)); g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 5, ry + 34); g.stroke(); }
    g.strokeStyle = '#07090e'; g.lineWidth = 16; g.strokeRect(wx, wy, ww, wh); g.lineWidth = 10; g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke();
    // bohlam berkedip
    g.lineWidth = 5; g.beginPath(); g.moveTo(560, 0); g.lineTo(560, H * 0.1); g.stroke(); g.fillStyle = rad(g, 560, H * 0.11, 620, ['rgba(255,214,140,' + 0.42 * flick + ')', 'rgba(255,180,90,' + 0.1 * flick + ')', 'rgba(0,0,0,0)']); g.fillRect(0, 0, W, H); g.beginPath(); g.arc(560, H * 0.108, 21, 0, 7); g.fillStyle = flick > 0.5 ? '#ffeab0' : '#7a6440'; g.fill();
    // bekas barang yang hilang
    [['phone', 500, fl - 60, 110], ['moto', 640, fl + 30, 230], ['school', 500, H * 0.24, 130], ['house', 690, H * 0.24, 170], ['family', 690, fl - 190, 230]].forEach(function (o, k) {
      var q = clamp((t - 1.2 - k * 0.45) / 0.8, 0, 1), v = 1 - q; if (v > 0) icon(o[0], o[1], o[2] - q * 60, o[3], a * v); g.globalAlpha = a * q * 0.4; g.drawImage(trace[o[0]], o[1] - o[3] / 2, o[2] - o[3] / 2, o[3], o[3]); g.globalAlpha = a;
    });
    // mesin: satu-satunya yang menyala
    var sx = 890, sy = fl + 20, glow = 0.55 + 0.25 * Math.sin(clock * 5); g.fillStyle = rad(g, sx, sy, 330, ['rgba(255,50,40,' + glow + ')', 'rgba(255,30,20,.14)', 'rgba(255,0,0,0)']); g.fillRect(sx - 340, sy - 340, 680, 680); icon('slot', sx, sy, 270, a);
    g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.ellipse(330, fl + 122, 150, 20, 0, 0, 7); g.fill(); person(320, fl + 122, 1.35);
    var hb = clamp((t - 4) / 0.8, 0, 1); if (hb < 1) { icon('heart', 350, fl - 210 - hb * 80, 90 * (1 + 0.14 * Math.max(0, Math.sin(clock * 6))), a * (1 - hb)); }
    var bn = clamp((t - 4.8) / 0.45, 0, 1); if (bn > 0) icon('ban', sx, sy, 380 * (2.2 - 1.2 * outBack(bn)), clamp(bn * 2, 0, 1)); g.globalAlpha = 1;
  }
  function sceneGood(t) {
    var H = L.H, fl = H * 0.42, a = clamp(t / 1, 0, 1), i, sy = mix(fl + 160, fl - 190, outCubic(clamp(t / 3, 0, 1))); g.globalAlpha = a;
    g.fillStyle = lin(g, 0, 0, 0, fl, ['#3f8fd8', '#a8dcf2', '#ffe3a8']); g.fillRect(0, 0, W, fl + 70); g.save(); g.translate(540, sy); g.rotate(clock * 0.06);
    for (i = 0; i < 14; i++) { g.rotate(Math.PI / 7); g.beginPath(); g.moveTo(0, 0); g.lineTo(-90, -1000); g.lineTo(90, -1000); g.closePath(); g.fillStyle = 'rgba(255,246,190,.2)'; g.fill(); } g.restore();
    g.beginPath(); g.arc(540, sy, 120, 0, 7); g.fillStyle = rad(g, 540, sy, 120, ['#fffbe0', '#ffe27a', '#ffb93a']); g.fill();
    g.fillStyle = lin(g, 0, fl, 0, H, ['#7ccf5c', '#2f8a3c', '#14502a']); g.beginPath(); g.moveTo(0, fl + 20); g.quadraticCurveTo(300, fl - 60, 620, fl + 10); g.quadraticCurveTo(880, fl + 50, W, fl - 20); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    var has = function (n) { return THINGS.indexOf(n) >= view.lost; }, bob = Math.sin(clock * 2.4) * 6;
    [['house', 270, fl - 20, 380], ['family', 590, fl + 120 + bob, 290], ['moto', 860, fl + 130, 240], ['school', 590, fl - 70 + bob, 130], ['phone', 160, fl + 210, 110], ['heart', 760, fl - 90 - bob, 130 + bob]].forEach(function (o) { if (has(o[0])) icon(o[0], o[1], o[2], o[3], a); else { g.globalAlpha = 0.22 * a; g.drawImage(ghost[o[0]], o[1] - o[3] / 2, o[2] - o[3] / 2, o[3], o[3]); g.globalAlpha = a; } });
    g.globalAlpha = 1; if (Math.random() < 0.25) petals(1);
  }
  function drawModal(dt) {
    if (!modal) return; var m = modal, H = L.H; m.t += dt; buttons = [];
    if (m.k === 'pawn') {
      g.fillStyle = 'rgba(4,2,4,' + 0.82 * clamp(m.t * 3, 0, 1) + ')'; g.fillRect(0, 0, W, H); var z = outBack(clamp(m.t * 2.4, 0, 1)), y = H * 0.4;
      g.save(); g.translate(540, y); g.scale(z, z); g.fillStyle = rad(g, -250, 0, 280, ['rgba(255,200,90,.55)', 'rgba(255,120,30,.14)', 'rgba(0,0,0,0)']); g.fillRect(-540, -290, 580, 580);
      icon(THINGS[view.lost], -250, Math.sin(clock * 3) * 10, 300); g.lineWidth = 26; g.strokeStyle = '#ff5a45'; g.lineCap = g.lineJoin = 'round'; var ax = Math.sin(clock * 5) * 10; g.beginPath(); g.moveTo(-40 + ax, 0); g.lineTo(60 + ax, 0); g.moveTo(24 + ax, -40); g.lineTo(66 + ax, 0); g.lineTo(24 + ax, 40); g.stroke();
      [[230, -40, 130], [330, 20, 120], [210, 60, 110]].forEach(function (q) { icon('gem', q[0], q[1], q[2]); }); g.restore();
      if (m.t > 0.5) { button('trade', 300, H * 0.68, 112, REDF, function (r) { loop(r, clock); }); button('stop', 780, H * 0.68, 132, GREENF, exitIcon, true); }
    } else if (m.k === 'eat') {
      g.fillStyle = 'rgba(4,2,4,' + 0.82 * (1 - clamp(m.t / 1.2, 0, 1)) + ')'; g.fillRect(0, 0, W, H); var q = clamp(m.t / 1, 0, 1), e = q * q;
      g.save(); g.translate(mix(290, 540, e), mix(H * 0.4, L.ry + L.th * 2, e)); g.rotate(e * 9); g.scale(1 - e * 0.95, 1 - e * 0.95); icon(m.n, 0, 0, 300); g.restore();
    } else if (m.k === 'chart') { g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(0, 0, W, H); drawChart(50, H * 0.2, 980, H * 0.44, outCubic(clamp(m.t / 1.1, 0, 1))); button('close', 540, H * 0.75, 86, REDF, function (r) { g.lineWidth = r * 0.17; g.beginPath(); g.moveTo(-r * 0.32, -r * 0.32); g.lineTo(r * 0.32, r * 0.32); g.moveTo(r * 0.32, -r * 0.32); g.lineTo(-r * 0.32, r * 0.32); g.stroke(); }); }
    else if (m.k === 'free') {
      g.fillStyle = 'rgba(60,4,4,' + 0.75 * clamp(m.t * 4, 0, 1) * clamp((m.d - m.t) * 4, 0, 1) + ')'; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = clamp((m.d - m.t) * 4, 0, 1); g.translate(540, H * 0.4); g.rotate(clock * 0.3);
      for (var i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-70, -720); g.lineTo(70, -720); g.closePath(); g.fillStyle = 'rgba(255,215,100,.16)'; g.fill(); } g.restore();
      g.save(); g.globalAlpha = clamp((m.d - m.t) * 4, 0, 1); g.translate(540, H * 0.4); z = outBack(clamp(m.t * 2, 0, 1)); g.scale(z, z); g.drawImage(spr['9_0'], -170, -330, 340, 340 * L.th / L.tw); num('×' + m.n, 0, 190, 210); g.restore();
    } else if (m.k === 'big') {
      g.fillStyle = 'rgba(20,4,0,' + 0.72 * clamp(m.t * 4, 0, 1) * clamp((m.d - m.t) * 4, 0, 1) + ')'; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = clamp((m.d - m.t) * 4, 0, 1); g.translate(540, H * 0.42); g.save(); g.rotate(-clock * 0.35);
      for (i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(0, 0); g.lineTo(-60, -900); g.lineTo(60, -900); g.closePath(); g.fillStyle = 'rgba(255,205,80,' + (i % 2 ? 0.2 : 0.09) + ')'; g.fill(); } g.restore();
      z = outBack(clamp(m.t * 2, 0, 1)) * (1 + 0.04 * Math.sin(clock * 8)); g.scale(z, z); for (i = 0; i < m.lv + 2; i++) { var an = (i - (m.lv + 1) / 2) * 0.24; g.save(); g.rotate(an); g.drawImage(spr['8_0'], -80, -440, 160, 176); g.restore(); }
      var vv = String(Math.round(m.v * outCubic(clamp(m.t / (m.d - 0.9), 0, 1)))); num(vv, 0, 0, Math.min(250, 1250 / vv.length)); g.restore();
    } else if (m.k === 'bad' || m.k === 'good') {
      if (m.k === 'bad') sceneBad(m.t); else sceneGood(m.t); var st = m.k === 'bad' ? 6 : 2.6, up = clamp((m.t - st) / 0.7, 0, 1);
      if (up > 0) { var top = mix(H, H * 0.665, outCubic(up)), ch = H * 0.215 + 60; drawChart(50, top - 20, 980, ch, outCubic(clamp((m.t - st - 0.5) / 2.2, 0, 1))); if (m.t > st + 1.5) button('again', 540, H - 82, 66, GREENF, function (r) { loop(r, 0); }, true); }
    }
  }

  /* ---------- alur permainan ---------- */
  function rndTile(c) { return Logic.cell(c, Math.random, false); }
  function spinCols(next) {
    var old = view.grid, seen = 0; view.hit = null; view.pop = null; view.hu = false; view.drop = 1;
    var jobs = []; view.cols = []; S.whirl();
    var extra = 0;
    next.forEach(function (col, c) {
      var tease = seen >= 2 && !quick, n; if (tease) extra += turbo ? 700 : 1300;
      var dur = sp(720 + c * 170) + extra, i; n = Math.round(dur / 60);
      var strip = [rndTile(c)].concat(col); for (i = 0; i < n; i++) strip.push(rndTile(c)); strip = strip.concat(old[c]);
      var end = strip.length - 4, k = { strip: strip, shift: end, v: 0, tease: tease, done: false }, hu = col.some(function (x) { return x.s === Logic.SCAT; }); view.cols[c] = k;
      var order = seen + 1; if (hu) seen++;
      if (tease) wait(dur - (turbo ? 700 : 1300)).then(function () { S.tease(); });
      jobs.push(tween(dur, function (t) {
        var ta = 130 / dur, e = t < ta ? t * t / (2 * ta) : t - ta / 2, s = mix(end, 1, clamp(e / (1 - ta / 2), 0, 1)); k.v = t > ta && t < 1 - 60 / dur ? (end - 1) / dur * 1000 : 0; k.shift = Math.max(1, s);
      }).then(function () { k.done = true; if (hu) { S.hu(order); burst(L.rx + (c + 0.5) * L.tw, L.ry + L.th * 2, 14, 'spark'); } else S.clack(c); return tween(sp(170), function (t) { k.shift = 1 - 0.1 * Math.sin(t * Math.PI); }); }));
    });
    return Promise.all(jobs).then(function () { view.cols = null; view.grid = next; });
  }
  function setMult(i) { if (view.mult !== i) { view.mult = i; view.multT = 0; tween(300, function (t) { view.multT = t; }); } }
  function countTo(key, to, ms) { var from = view[key]; return tween(ms, function (t) { view[key] = mix(from, to, t); }); }
  function playStep(res, i) {
    var st = res.steps[i]; if (!st.gain && !Object.keys(st.hit).length) return Promise.resolve();
    setMult(st.m); view.hit = st.hit; view.hitT = 0; view.win += st.gain; S.win(st.m); view.pop = { v: st.gain, t: 0 };
    var popped = false, flipped = false; countTo('winShow', view.win, sp(420)); if (navigator.vibrate) navigator.vibrate(18 + st.m * 10);
    tween(sp(1050), function (t) { if (view.pop) view.pop.t = t; });
    return tween(sp(980), function (t) {
      view.hitT = t;
      if (t > 0.6 && !flipped) { flipped = true; Object.keys(st.hit).some(function (k) { var p = k.split(','); if (st.grid[p[0]][p[1]].g) { S.gold(); return true; } }); }
      if (t > 0.88 && !popped) { popped = true; S.shatter(st.m); if (st.m > 1) shake = 0.25; Object.keys(st.hit).forEach(function (k) { var p = k.split(','); burst(L.rx + (+p[0] + 0.5) * L.tw, L.ry + (+p[1] + 0.5) * L.th, st.grid[p[0]][p[1]].g ? 8 : 10, st.grid[p[0]][p[1]].g ? 'spark' : 'shard'); }); }
    }).then(function () {
      var nx = res.steps[i + 1]; view.hit = null; if (!nx) return; view.grid = nx.grid; view.drop = 0; var hit = [];
      return tween(sp(470), function (t) { view.drop = t; for (var c = 0; c < 5; c++) if (!hit[c] && t > 0.5 + c * 0.07) { hit[c] = 1; if (nx.grid[c].some(function (x, r) { return x.from !== r; })) S.clack(c); } }).then(function () { return wait(sp(90)); }).then(function () { return playStep(res, i + 1); });
    });
  }
  function doSpin() {
    if (busy || modal) return; if (!game.canSpin()) { auto = false; openPawn(); return; }
    busy = true; quick = false; var before = game.bal, res = game.spin(), my = session; view.win = 0; view.winShow = 0; view.freeLeft = game.free - res.award; setMult(0);
    view.balShow = before - (res.free ? 0 : game.bet);
    spinCols(res.steps[0].grid).then(function () { return playStep(res, 0); }).then(function () {
      countTo('balShow', game.bal, 350); var x = res.total / game.bet; if (x < 8) return;
      var lv = x >= 40 ? 3 : x >= 18 ? 2 : 1, d = 2.2 + lv * 0.8; S.big(); petals(30 + lv * 30); shake = 0.5; modal = { k: 'big', t: 0, d: d, v: res.total, lv: lv }; return wait(d * 1000).then(function () { modal = null; });
    }).then(function () {
      if (!res.award) return; view.hu = true; S.hu(4); return wait(900).then(function () { S.big(); petals(40); modal = { k: 'free', t: 0, d: 2.4, n: res.award }; return wait(1200); }).then(function () { view.free = true; view.freeLeft = game.free; view.hu = false; return wait(1200); }).then(function () { modal = null; });
    }).then(function () { return wait(sp(res.total ? 260 : 160)); }).then(function () {
      if (my !== session) return; busy = false;
      if (view.free && !game.free) view.free = false; S.mood(view.lost, view.free);
      if (game.free) return doSpin(); if (!game.canSpin()) { auto = false; wait(450).then(openPawn); } else if (auto) doSpin();
    });
  }
  function openPawn() {
    if (modal || busy) return; if (game.items <= 0) return ending(false);
    modal = { k: 'pawn', t: 0 }; S.heart();
  }
  function trade() {
    var n = THINGS[view.lost]; busy = true; modal = { k: 'eat', t: 0, n: n }; S.lost();
    wait(1000).then(function () { shake = 0.6; if (navigator.vibrate) navigator.vibrate([80, 60, 160]); burst(540, L.ry + L.th * 2, 40, 'spark'); game.pawn(); view.lost++; S.mood(view.lost, false); countTo('balShow', game.bal, 700); return wait(500); }).then(function () { modal = null; busy = false; });
  }
  function ending(good) { auto = false; busy = true; modal = { k: good ? 'good' : 'bad', t: 0 }; S.mood(good ? 0 : 6, false); if (good) S.dawn(); else { S.thunder(); [1.6, 2.6, 3.6].forEach(function (s) { wait(s * 1000).then(S.heart); }); } }
  function press(id) {
    if (id !== 'spin') S.btn();
    if (id === 'spin') { if (view.free) { quick = true; return; } if (auto) { auto = false; S.btn(); return; } if (busy) { quick = true; return; } S.btn(); doSpin(); }
    else if (id === 'auto') { auto = !auto; if (auto && !busy) doSpin(); }
    else if (id === 'turbo') turbo = !turbo;
    else if (id === 'minus' || id === 'plus') { if (busy) return; var i = Logic.BETS.indexOf(game.bet) + (id === 'plus' ? 1 : -1); if (i >= 0 && i < Logic.BETS.length) game.bet = Logic.BETS[i]; }
    else if (id === 'sound') S.toggle();
    else if (id === 'chart') { if (!busy) { auto = false; modal = { k: 'chart', t: 0 }; } }
    else if (id === 'close') modal = null;
    else if (id === 'trade') trade();
    else if (id === 'stop') ending(true);
    else if (id === 'exit') { if (!busy) ending(true); else auto = false; }
    else if (id === 'again') reset();
  }

  /* ---------- masukan & putaran gambar ---------- */
  function hitTest(e) { var x = (e.clientX - L.cx) / L.css, y = (e.clientY - L.cy) / L.css, b = null; buttons.forEach(function (q) { if (Math.hypot(q.x - x, q.y - y) <= q.r) b = q.id; }); return b; }
  cv.addEventListener('pointerdown', function (e) { S.init(); pressed = hitTest(e); });
  addEventListener('pointerup', function (e) { var b = hitTest(e); if (b && b === pressed) press(b); pressed = null; });
  addEventListener('pointercancel', function () { pressed = null; });
  addEventListener('contextmenu', function (e) { e.preventDefault(); });
  addEventListener('resize', layout);

  function step(dt) {
    clock += dt; var run = tweens; tweens = [];
    run.forEach(function (w) { w.t += dt * 1000; var q = Math.min(1, w.t / w.d); if (w.fn) w.fn(q); if (q < 1) tweens.push(w); else w.ok(); });
  }
  function draw(dt) {
    buttons = []; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#050907'; g.fillRect(0, 0, cv.width, cv.height);
    g.save(); g.beginPath(); g.rect(ox, oy, W * scale, L.H * scale); g.clip(); shake = Math.max(0, shake - dt); var q = shake * 34; g.setTransform(scale, 0, 0, scale, ox + (Math.random() - 0.5) * q, oy + (Math.random() - 0.5) * q);
    view.freeT = clamp(view.freeT + (view.free ? dt : -dt) * 2, 0, 1); view.gloom += (view.lost - view.gloom) * Math.min(1, dt * 2);
    if (!(modal && (modal.k === 'bad' || modal.k === 'good') && modal.t > 1.3)) {
      g.drawImage(bg.base, 0, 0, W, L.H); if (view.freeT > 0) { g.globalAlpha = view.freeT; g.drawImage(bg.free, 0, 0, W, L.H); g.globalAlpha = 1; }
      drawLanterns(); drawMult();
      if (view.gloom > 0.02) { g.fillStyle = 'rgba(3,4,12,' + view.gloom * 0.085 + ')'; g.fillRect(0, 0, W, L.H); }
      drawReels(); drawHud();
    }
    if (modal && modal.k !== 'big' && modal.k !== 'good') { drawParts(dt); drawModal(dt); } else { drawModal(dt); drawParts(dt); }
    g.restore();
  }
  function frame(now) { var dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; step(dt); draw(dt); requestAnimationFrame(frame); }

  A.load().then(function () {
    THINGS.forEach(function (n) { ghost[n] = A.shadowOf(n, '#000'); trace[n] = A.shadowOf(n, '#5d7296'); }); reset(); layout(); requestAnimationFrame(frame);
    window.MJ = { get game() { return game; }, get view() { return view; }, get busy() { return busy; }, get modal() { return modal; }, get buttons() { return buttons.map(function (b) { return { id: b.id, x: b.x * L.css + L.cx, y: b.y * L.css + L.cy }; }); }, press: press, ff: function (ms) { for (var i = 0; i < ms; i += 40) step(0.04); if (modal) modal.t += ms / 1000; } };
  });
})();
