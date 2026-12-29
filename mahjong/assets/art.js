/* Semua gambar ubin & latar dilukis lewat kode. */
(function () {
  'use strict';
  var P = {}, img = {}, k;
  for (k in DATA.glyph) P[k] = new Path2D(DATA.glyph[k]);
  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function lin(c, x0, y0, x1, y1, stops) { var g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(function (s, i) { if (Array.isArray(s)) g.addColorStop(s[0], s[1]); else g.addColorStop(i / (stops.length - 1), s); }); return g; }
  function rad(c, x, y, r, stops) { var g = c.createRadialGradient(x, y, 0, x, y, r); stops.forEach(function (s, i) { g.addColorStop(i / (stops.length - 1), s); }); return g; }
  var GOLD = ['#fff6c4', '#f6cf63', '#b9791c', '#ffe79a', '#a4630f'];
  function make(w, h, scale, fn) {
    var cv = document.createElement('canvas'); cv.width = Math.ceil(w * scale); cv.height = Math.ceil(h * scale);
    var c = cv.getContext('2d'); c.scale(scale, scale); fn(c); return cv;
  }
  function glyph(c, name, x, y, size, col) {
    c.save(); c.translate(x, y); c.scale(size / 100, size / 100);
    c.translate(1.2, 1.8); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill(P[name]); c.translate(-1.2, -1.8);
    c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 3.4; c.lineJoin = 'round'; c.fill(P[name]); c.stroke(P[name]); c.restore();
  }
  function dot(c, x, y, r, a, b) {
    function ring(q, f) { c.beginPath(); c.arc(x, y, r * q, 0, 7); c.fillStyle = f; c.fill(); }
    ring(1.04, 'rgba(255,255,255,.7)'); ring(1, a); ring(0.8, '#fbf5e3'); ring(0.7, a);
    c.fillStyle = '#fbf5e3';
    for (var i = 0; i < 8; i++) { c.beginPath(); c.arc(x + Math.cos(i * Math.PI / 4) * r * 0.52, y + Math.sin(i * Math.PI / 4) * r * 0.52, r * 0.1, 0, 7); c.fill(); }
    ring(0.34, '#fbf5e3'); ring(0.24, b);
  }
  function bamboo(c, x, y, w, h, a, dark) {
    c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [dark, a, a, dark]);
    [[-0.5, 0.31], [-0.155, 0.31], [0.19, 0.31]].forEach(function (s) { rr(c, x - w * 0.36, y + h * s[0], w * 0.72, h * s[1], w * 0.2); c.fill(); });
    [-0.5, -0.17, 0.17, 0.5].forEach(function (s) { rr(c, x - w / 2, y + h * s - w * 0.13, w, w * 0.26, w * 0.12); c.fill(); });
    c.fillStyle = 'rgba(255,255,255,.45)';
    [-0.42, -0.08, 0.26].forEach(function (s) { rr(c, x - w * 0.14, y + h * s, w * 0.12, h * 0.16, w * 0.05); c.fill(); });
  }
  var RED = '#c3201f', GREEN = '#0d7a3e', BLUE = '#1b4b9b', INK = '#1c2b52';
  function lotus(c, x, y, r) {
    c.save(); c.translate(x, y);
    for (var ring = 0; ring < 2; ring++) for (var i = 0; i < 8; i++) {
      c.save(); c.rotate(i * Math.PI / 4 + ring * Math.PI / 8); var q = r * (ring ? 0.72 : 1);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(q * 0.42, -q * 0.35, q * 0.24, -q * 0.8, 0, -q); c.bezierCurveTo(-q * 0.24, -q * 0.8, -q * 0.42, -q * 0.35, 0, 0);
      c.fillStyle = lin(c, 0, 0, 0, -q, ring ? ['#c9861f', '#fff3b8'] : ['#8c4c08', '#f3bf4a']); c.fill(); c.strokeStyle = '#7a3d05'; c.lineWidth = r * 0.025; c.stroke(); c.restore();
    }
    c.beginPath(); c.arc(0, 0, r * 0.24, 0, 7); c.fillStyle = rad(c, -r * 0.06, -r * 0.08, r * 0.3, ['#fff', '#ff6a4d', '#a80f0f']); c.fill(); c.strokeStyle = '#ffe9a0'; c.lineWidth = r * 0.05; c.stroke(); c.restore();
  }
  function symbol(c, s, w, h) { // titik (0,0) = tengah muka ubin
    var u = w / 100;
    if (s === 0) glyph(c, 'fa', 0, 0, 82 * u, GREEN);
    else if (s === 1) glyph(c, 'zhong', 0, 0, 90 * u, RED);
    else if (s === 2) {
      var bw = 62 * u, bh = 82 * u; c.strokeStyle = BLUE; c.lineJoin = 'round';
      c.lineWidth = 7 * u; rr(c, -bw / 2, -bh / 2, bw, bh, 6 * u); c.stroke(); c.lineWidth = 2.6 * u; rr(c, -bw / 2 + 10 * u, -bh / 2 + 10 * u, bw - 20 * u, bh - 20 * u, 3 * u); c.stroke();
      c.fillStyle = BLUE; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { c.beginPath(); c.arc(p[0] * (bw / 2 - 18 * u), p[1] * (bh / 2 - 18 * u), 4 * u, 0, 7); c.fill(); });
    } else if (s === 3) { glyph(c, 'ba', 0, -29 * u, 44 * u, INK); glyph(c, 'wan', 0, 22 * u, 52 * u, RED); }
    else if (s === 4) { var a = 23 * u, b = 32 * u, q = 16.5 * u; dot(c, -a, -b, q, BLUE, GREEN); dot(c, a, -b, q, GREEN, RED); dot(c, 0, 0, q, RED, BLUE); dot(c, -a, b, q, GREEN, RED); dot(c, a, b, q, BLUE, GREEN); }
    else if (s === 5) { [[-24, -25], [24, -25], [-24, 25], [24, 25]].forEach(function (p) { bamboo(c, p[0] * u, p[1] * u, 17 * u, 42 * u, '#17a052', '#075c2b'); }); bamboo(c, 0, 0, 17 * u, 44 * u, '#e23b30', '#8e1010'); }
    else if (s === 6) { dot(c, 0, -25 * u, 22 * u, GREEN, RED); dot(c, 0, 25 * u, 22 * u, BLUE, RED); }
    else if (s === 7) { bamboo(c, 0, -25 * u, 25 * u, 44 * u, '#17a052', '#075c2b'); bamboo(c, 0, 25 * u, 25 * u, 44 * u, '#2d6fd0', '#123a80'); }
    else if (s === 8) lotus(c, 0, 0, 46 * u);
    else { // hu
      c.beginPath(); c.arc(0, 0, 43 * u, 0, 7); c.fillStyle = rad(c, 0, 0, 43 * u, ['#ff7b3a', '#c81414', '#7c0606']); c.fill();
      c.lineWidth = 5 * u; c.strokeStyle = lin(c, 0, -43 * u, 0, 43 * u, GOLD); c.stroke();
      c.save(); c.scale(58 * u / 100, 58 * u / 100); c.lineJoin = 'round'; c.strokeStyle = '#6b1503'; c.lineWidth = 13; c.stroke(P.hu); c.fillStyle = lin(c, 0, -50, 0, 50, ['#fffbe0', '#ffd75e', '#f0a020']); c.strokeStyle = c.fillStyle; c.lineWidth = 4; c.stroke(P.hu); c.fill(P.hu); c.restore();
    }
  }
  // Ubin 3D: punggung giok, badan gading, muka mengilap.
  function tile(c, w, h, s, gold) {
    var m = w * 0.022, r = w * 0.115, d = h * 0.085, fw = w - 2 * m, fh = h - 2 * m - d, wild = s === 8, hu = s === 9;
    c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = w * 0.05; c.shadowOffsetY = w * 0.03 * 2;
    rr(c, m, m + d, fw, fh, r); c.fillStyle = lin(c, 0, h * 0.6, 0, h, gold || wild ? ['#d18a1e', '#6d3a05'] : hu ? ['#a01212', '#4a0303'] : ['#1f9a58', '#075030']); c.fill(); c.restore();
    rr(c, m, m + d * 0.55, fw, fh, r); c.fillStyle = lin(c, 0, h * 0.7, 0, h, gold || wild || hu ? ['#ffe9a8', '#c98a25'] : ['#f3ead0', '#b9a87e']); c.fill();
    rr(c, m, m, fw, fh, r);
    c.fillStyle = wild ? lin(c, 0, 0, w * 0.4, h, ['#e8392b', '#b01313', '#7d0707']) : hu ? lin(c, 0, 0, w * 0.4, h, ['#fff2c0', '#f7c64c', '#d68d1c']) : gold ? lin(c, 0, 0, w * 0.5, h, ['#fff7d2', '#ffdf83', '#f3b83e', '#ffe9a6']) : lin(c, 0, 0, w * 0.5, h, ['#ffffff', '#fbf6e6', '#efe5c9']);
    c.fill();
    c.lineWidth = w * (gold || wild || hu ? 0.035 : 0.014); var q = c.lineWidth / 2; rr(c, m + q, m + q, fw - 2 * q, fh - 2 * q, r - q);
    c.strokeStyle = gold || wild || hu ? lin(c, 0, 0, w, h, GOLD) : 'rgba(255,255,255,.95)'; c.stroke();
    if (gold) { c.lineWidth = w * 0.01; rr(c, m + w * 0.06, m + w * 0.06, fw - w * 0.12, fh - w * 0.12, r * 0.6); c.strokeStyle = 'rgba(150,80,5,.55)'; c.stroke(); }
    c.save(); c.translate(w / 2, m + fh / 2); symbol(c, s, w * 0.9, h); c.restore();
    c.save(); rr(c, m, m, fw, fh, r); c.clip(); c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.62, 0); c.lineTo(0, h * 0.44); c.closePath(); c.fillStyle = 'rgba(255,255,255,.17)'; c.fill(); c.restore();
  }
  function blur(src, scale) {
    var cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; var c = cv.getContext('2d');
    c.globalAlpha = 0.17; for (var i = -5; i <= 5; i++) c.drawImage(src, 0, i * src.height * 0.028); return cv;
  }
  function wood(c, x, y, w, h, r) {
    c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 24; c.shadowOffsetY = 10; rr(c, x, y, w, h, r); c.fillStyle = lin(c, 0, y, 0, y + h, ['#a8241c', '#6d0f0c', '#430706']); c.fill(); c.restore();
    c.lineWidth = 7; c.strokeStyle = lin(c, x, y, x + w, y + h, GOLD.concat(GOLD)); rr(c, x + 3, y + 3, w - 6, h - 6, r - 3); c.stroke();
  }
  function cloud(c, x, y, s, col) {
    c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = col; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath();
    c.arc(0, 0, 10, 0.4, 5.6); c.arc(4, 0, 22, 5.6, 2.6, true); c.moveTo(24, 6); c.bezierCurveTo(50, 22, 70, 0, 52, -10); c.bezierCurveTo(42, -14, 36, -4, 44, 0); c.moveTo(-20, 10); c.bezierCurveTo(-44, 26, -66, 8, -52, -4); c.stroke(); c.restore();
  }
  function background(c, L, free) {
    var W = 1080, H = L.H;
    c.fillStyle = lin(c, 0, 0, 0, H, free ? ['#3d0716', '#8c1a1f', '#5a0b12', '#230308'] : ['#06231d', '#0f4b3a', '#0a3529', '#041511']); c.fillRect(0, 0, W, H);
    c.fillStyle = rad(c, W / 2, L.top, 900, free ? ['rgba(255,190,80,.5)', 'rgba(255,120,50,.12)', 'rgba(0,0,0,0)'] : ['rgba(255,214,120,.38)', 'rgba(90,190,130,.1)', 'rgba(0,0,0,0)']); c.fillRect(0, 0, W, H);
    var col = free ? 'rgba(255,205,120,.13)' : 'rgba(180,240,205,.09)';
    for (var y = 60, i = 0; y < H; y += 130, i++) for (var x = (i % 2) * 130 + 30; x < W + 60; x += 260) cloud(c, x, y, 1.15, col);
    // atap pagoda + papan pengali
    var ty = L.top, th = L.roofH;
    c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 26; c.shadowOffsetY = 12;
    c.beginPath(); c.moveTo(-10, ty + 34); c.quadraticCurveTo(90, ty + 26, 190, ty - 22); c.lineTo(890, ty - 22); c.quadraticCurveTo(990, ty + 26, 1090, ty + 34); c.lineTo(1050, ty + 66); c.lineTo(30, ty + 66); c.closePath();
    c.fillStyle = lin(c, 0, ty - 22, 0, ty + 66, ['#2b8e63', '#0f5b3d', '#063323']); c.fill(); c.restore();
    c.strokeStyle = 'rgba(0,25,15,.45)'; c.lineWidth = 5; for (x = 60; x < 1040; x += 38) { c.beginPath(); c.moveTo(540 + (x - 540) * 0.74, ty - 20); c.lineTo(x, ty + 62); c.stroke(); }
    c.fillStyle = lin(c, 0, 0, W, 0, GOLD.concat(GOLD)); rr(c, 180, ty - 32, 720, 16, 8); c.fill(); rr(c, 24, ty + 58, 1032, 13, 6); c.fill();
    wood(c, 40, ty + 68, 1000, th - 74, 20);
    // bingkai gulungan
    var fx = L.rx - 22, fy = L.ry - 20, fw = L.tw * 5 + 44, fh = L.th * 4 + 40;
    wood(c, fx, fy, fw, fh, 26);
    rr(c, L.rx - 6, L.ry - 6, L.tw * 5 + 12, L.th * 4 + 12, 14); c.fillStyle = lin(c, 0, L.ry, 0, L.ry + L.th * 4, free ? ['#4a0a10', '#7a1a1a', '#3c070c'] : ['#063324', '#0f6a48', '#052a1d']); c.fill();
    c.strokeStyle = 'rgba(255,225,140,.16)'; c.lineWidth = 2; for (i = 1; i < 5; i++) { c.beginPath(); c.moveTo(L.rx + L.tw * i, L.ry); c.lineTo(L.rx + L.tw * i, L.ry + L.th * 4); c.stroke(); }
    // panel bawah
    var py = L.winY - 12; c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 30; c.shadowOffsetY = -6;
    rr(c, -20, py + 46, W + 40, H - py + 40, 46); c.fillStyle = lin(c, 0, py, 0, H, ['#3a0b0c', '#1c0506', '#0b0202']); c.fill(); c.restore(); c.lineWidth = 5; c.strokeStyle = lin(c, 0, 0, W, 0, GOLD.concat(GOLD)); c.stroke();
    wood(c, 150, L.winY, 780, 104, 52); rr(c, 168, L.winY + 16, 744, 72, 36); c.fillStyle = 'rgba(20,0,0,.62)'; c.fill();
    [[44, 0], [566, 0]].forEach(function (p) { rr(c, p[0], L.infoY, 470, 76, 38); c.fillStyle = 'rgba(0,0,0,.55)'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(240,190,90,.55)'; c.stroke(); });
  }
  function lantern(c, lit) { // 170 x 210
    c.strokeStyle = '#5a3208'; c.lineWidth = 4; c.beginPath(); c.moveTo(85, 0); c.lineTo(85, 26); c.stroke();
    if (lit) { c.fillStyle = rad(c, 85, 95, 84, ['rgba(255,170,60,.75)', 'rgba(255,90,30,.25)', 'rgba(255,60,20,0)']); c.fillRect(0, 10, 170, 170); }
    c.beginPath(); c.ellipse(85, 96, 68, 60, 0, 0, 7); c.fillStyle = lit ? rad(c, 85, 96, 70, ['#ffe9a0', '#ff8a35', '#cf1b17']) : rad(c, 85, 90, 70, ['#33302f', '#201d1d', '#0e0c0c']); c.fill();
    c.lineWidth = 2.5; c.strokeStyle = lit ? 'rgba(120,10,5,.4)' : 'rgba(120,110,105,.25)'; [16, 42].forEach(function (rx) { c.beginPath(); c.ellipse(85, 96, rx, 60, 0, 0, 7); c.stroke(); });
    c.fillStyle = lit ? lin(c, 45, 0, 125, 0, GOLD) : '#3b342a'; rr(c, 52, 26, 66, 16, 6); c.fill(); rr(c, 52, 150, 66, 16, 6); c.fill();
    c.strokeStyle = lit ? '#ffc04a' : '#3b342a'; c.lineWidth = 3; for (var i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(85 + i * 4, 166); c.lineTo(85 + i * 6, 202); c.stroke(); }
  }
  function load() {
    var jobs = Object.keys(DATA.icon).map(function (n) { return new Promise(function (ok) { var i = img[n] = new Image(); i.onload = i.onerror = ok; i.src = DATA.icon[n]; }); });
    if (window.FontFace) jobs.push(new FontFace('Num', 'url(' + DATA.font + ')').load().then(function (f) { document.fonts.add(f); }, function () { }));
    return Promise.all(jobs);
  }
  // Bayangan hitam ikon: "bekas" barang yang sudah hilang.
  function shadowOf(n, col) { return make(128, 128, 2, function (c) { c.drawImage(img[n], 0, 0, 128, 128); c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, 128, 128); }); }
  window.Art = { make: make, tile: tile, blur: blur, background: background, lantern: lantern, load: load, img: img, rr: rr, lin: lin, rad: rad, GOLD: GOLD, path: P, shadowOf: shadowOf };
})();
