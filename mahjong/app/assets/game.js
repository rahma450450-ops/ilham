(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var native = window.Native || null;

  // ---------- simpanan ----------
  var save = { koin: 30, poin: 500, hari: "", terpakai: [], tema: ["hijau"], aktif: "hijau", suara: true };
  try { Object.assign(save, JSON.parse(localStorage.getItem("mahjong") || "{}")); } catch (e) {}
  function persist() { localStorage.setItem("mahjong", JSON.stringify(save)); header(); }

  // ---------- wajah ubin (digambar sendiri) ----------
  function svg(body) { return '<svg viewBox="0 0 40 50">' + body + "</svg>"; }
  function text(s, y, size, color) {
    return '<text x="20" y="' + y + '" font-size="' + size + '" text-anchor="middle" font-weight="bold" fill="' + color + '">' + s + "</text>";
  }
  var SPOTS = [[[20,25]],[[20,14],[20,36]],[[10,12],[20,25],[30,38]],[[11,14],[29,14],[11,36],[29,36]],
    [[11,12],[29,12],[20,25],[11,38],[29,38]],[[12,11],[28,11],[12,25],[28,25],[12,39],[28,39]],
    [[9,9],[20,13],[31,17],[12,29],[28,29],[12,42],[28,42]],[[12,8],[28,8],[12,19],[28,19],[12,31],[28,31],[12,42],[28,42]],
    [[9,10],[20,10],[31,10],[9,25],[20,25],[31,25],[9,40],[20,40],[31,40]]];
  var FACES = [];
  var NUM = "一二三四五六七八九";
  SPOTS.forEach(function (spots, i) {
    FACES.push(svg(text(NUM[i], 23, 21, "#1b2a6b") + text("萬", 44, 18, "#b32020")));
    FACES.push(svg(spots.map(function (p, j) {
      return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i === 0 ? 12 : 4.8) + '" fill="' + (j % 2 ? "#b32020" : "#14639c") + '"/>';
    }).join("")));
    FACES.push(svg(spots.map(function (p, j) {
      return '<rect x="' + (p[0] - 2.5) + '" y="' + (p[1] - 6) + '" width="5" height="12" rx="2.5" fill="' + (j % 3 === 1 ? "#b32020" : "#17733a") + '"/>';
    }).join("")));
  });
  [["東","#222"],["南","#222"],["西","#222"],["北","#222"],["中","#b32020"],["發","#17733a"],["福","#b32020"],["★","#d08a00"],["♥","#c2185b"]]
    .forEach(function (f) { FACES.push(svg(text(f[0], 35, 28, f[1]))); });

  // ---------- tata letak (satuan setengah ubin) ----------
  function block(z, x0, y0, cols, rows) {
    var out = [];
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) out.push({ x: x0 + c * 2, y: y0 + r * 2, z: z });
    return out;
  }
  var LEVELS = [
    function () { return block(0, 0, 0, 6, 8).concat(block(1, 2, 4, 4, 4)); },
    function () { return block(0, 0, 0, 8, 9).concat(block(1, 2, 3, 6, 6), block(2, 6, 5, 2, 4)); },
    function () { return block(0, 0, 0, 8, 10).concat(block(1, 2, 2, 6, 8), block(2, 4, 6, 4, 4)); }
  ];

  function isFree(t, list) {
    var left = false, right = false;
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      if (o === t || o.gone) continue;
      var dx = o.x - t.x, dy = Math.abs(o.y - t.y);
      if (o.z > t.z && Math.abs(dx) < 2 && dy < 2) return false;
      if (o.z === t.z && dy < 2) { if (dx === -2) left = true; if (dx === 2) right = true; }
    }
    return !(left && right);
  }

  // Bagikan wajah dengan mensimulasikan pengambilan pasangan, sehingga papan pasti bisa diselesaikan.
  function deal(list, faces) {
    for (var attempt = 0; attempt < 300; attempt++) {
      var rest = list.slice(), pool = shuffled(faces.slice()), k = 0;
      list.forEach(function (t) { t.gone = false; });
      while (rest.length) {
        var free = shuffled(rest.filter(function (t) { return isFree(t, list); }));
        if (free.length < 2) break;
        // utamakan lapisan atas agar tidak buntu di akhir
        free.sort(function (a, b) { return (b.z - a.z) * (Math.random() < 0.7 ? 1 : 0); });
        var a = free[0], b = free[1];
        a.face = b.face = pool[k++];
        a.gone = b.gone = true;
        rest.splice(rest.indexOf(a), 1);
        rest.splice(rest.indexOf(b), 1);
      }
      if (!rest.length) { list.forEach(function (t) { t.gone = false; }); return true; }
    }
    list.forEach(function (t) { t.gone = false; });
    return false;
  }
  function shuffled(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function pairFaces(n) {
    var order = shuffled(FACES.map(function (_, i) { return i; })), out = [];
    for (var i = 0; i < n; i++) out.push(order[i % order.length]);
    return out;
  }

  // ---------- suara ----------
  var audio;
  function beep(freq) {
    if (!save.suara) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      var o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = freq; g.gain.value = 0.08; o.connect(g); g.connect(audio.destination);
      o.start(); o.stop(audio.currentTime + 0.08);
    } catch (e) {}
  }

  // ---------- layar ----------
  var screen = "menu", game = null, timer = null, afterOk = null;
  function show(name) {
    screen = name;
    ["menu", "bet", "shop", "game"].forEach(function (s) { $(s).hidden = s !== name; });
    $("back").hidden = name === "menu";
    if (name === "bet") { refill(); $("points").textContent = save.poin; }
    if (name === "shop") shop();
    if (name !== "game") { clearInterval(timer); game = null; }
    header();
  }
  function header() {
    $("wallet").textContent = "🪙 " + save.koin;
    $("sound").textContent = "Suara: " + (save.suara ? "Nyala" : "Mati");
    var info = "";
    if (game) {
      info = "Sisa " + game.tiles.filter(function (t) { return !t.gone; }).length;
      if (game.stake) info += " · " + Math.floor(game.left / 60) + ":" + ("0" + (game.left % 60)).slice(-2);
    }
    $("info").textContent = info;
    document.body.className = save.aktif;
  }
  function modal(msg, then) { $("msg").textContent = msg; $("modal").hidden = false; afterOk = then || null; }
  function refill() {
    var today = new Date().toDateString();
    if (save.hari !== today && save.poin < 100) { save.poin = 500; save.hari = today; persist(); }
  }

  // ---------- permainan ----------
  function start(level, stake) {
    var tiles = LEVELS[level]();
    deal(tiles, pairFaces(tiles.length / 2));
    show("game");
    game = { tiles: tiles, sel: null, history: [], stake: stake || 0, left: 180 };
    $("hint").disabled = $("shuffle").disabled = !!stake;
    if (stake) {
      save.poin -= stake; persist();
      timer = setInterval(function () {
        game.left--; header();
        if (game.left <= 0) { clearInterval(timer); modal("Waktu habis. " + game.stake + " poin hangus.", function () { show("bet"); }); }
      }, 1000);
    }
    draw();
  }

  function draw() {
    var board = $("board"), tiles = game.tiles;
    board.innerHTML = "";
    var maxX = 0, maxY = 0;
    tiles.forEach(function (t) { maxX = Math.max(maxX, t.x + 2); maxY = Math.max(maxY, t.y + 2); });
    var w = Math.min((board.clientWidth - 16) / (maxX / 2), (board.clientHeight - 16) / (maxY / 2) / 1.28), h = w * 1.28;
    var offX = (board.clientWidth - w * maxX / 2) / 2, offY = (board.clientHeight - h * maxY / 2) / 2;
    tiles.slice().sort(function (a, b) { return a.z - b.z || a.y - b.y || a.x - b.x; }).forEach(function (t) {
      if (t.gone) return;
      var el = document.createElement("div");
      el.className = "tile" + (isFree(t, tiles) ? "" : " blocked") + (game.sel === t ? " sel" : "") + (t.tip ? " tip" : "");
      el.style.cssText = "width:" + (w - 2) + "px;height:" + (h - 2) + "px;left:" + (offX + t.x * w / 2 - t.z * 3) + "px;top:" + (offY + t.y * h / 2 - t.z * 4) + "px";
      el.innerHTML = FACES[t.face];
      el.onclick = function () { tap(t); };
      board.appendChild(el);
    });
    header();
  }

  function findPair() {
    var seen = {}, free = game.tiles.filter(function (t) { return !t.gone && isFree(t, game.tiles); });
    for (var i = 0; i < free.length; i++) {
      if (seen[free[i].face]) return [seen[free[i].face], free[i]];
      seen[free[i].face] = free[i];
    }
    return null;
  }

  function tap(t) {
    if (!isFree(t, game.tiles)) { beep(160); return; }
    var s = game.sel;
    if (s && s !== t && s.face === t.face) {
      s.gone = t.gone = true; s.tip = t.tip = false;
      game.history.push([s, t]); game.sel = null; beep(880);
    } else { game.sel = s === t ? null : t; beep(440); }
    draw();
    check();
  }

  function check() {
    if (game.tiles.every(function (t) { return t.gone; })) {
      clearInterval(timer);
      if (game.stake) {
        var win = game.stake * 2; save.poin += win; persist();
        modal("Menang! Kamu dapat " + win + " poin.", function () { show("bet"); });
      } else modal("Selamat, papan bersih!", function () { show("menu"); });
    } else if (!findPair()) {
      modal(game.stake ? "Tidak ada pasangan. Tekan Urungkan untuk mencoba jalan lain." : "Tidak ada pasangan. Pakai Acak atau Urungkan.");
    }
  }

  function pay(cost) {
    if (save.koin < cost) { modal("Koin kurang. Isi koin di menu toko."); return false; }
    save.koin -= cost; persist(); return true;
  }
  $("hint").onclick = function () {
    var p = findPair();
    if (!p) return modal("Tidak ada pasangan yang bebas.");
    if (p[0].tip && p[1].tip) return;
    if (!pay(10)) return;
    p[0].tip = p[1].tip = true; draw();
  };
  $("shuffle").onclick = function () {
    if (!pay(25)) return;
    var rest = game.tiles.filter(function (t) { return !t.gone; });
    var faces = [], count = {};
    rest.forEach(function (t) { count[t.face] = (count[t.face] || 0) + 1; if (count[t.face] % 2 === 0) faces.push(t.face); });
    if (!deal(rest, faces)) {
      // susunan menumpuk yang mustahil: ratakan jadi satu lapis
      rest.forEach(function (t, i) { t.x = (i % 6) * 2; t.y = Math.floor(i / 6) * 2; t.z = 0; });
      deal(rest, faces);
    }
    rest.forEach(function (t) { t.tip = false; });
    game.sel = null; game.history = []; draw();
  };
  $("undo").onclick = function () {
    var p = game.history.pop();
    if (!p) return;
    p[0].gone = p[1].gone = false; game.sel = null; draw();
  };

  // ---------- toko ----------
  var THEMES = [["hijau", "Hijau Klasik", 0], ["laut", "Biru Laut", 100], ["senja", "Senja", 200]];
  function rupiah(n) { return "Rp" + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function button(parent, label, fn) {
    var b = document.createElement("button"); b.textContent = label; b.onclick = fn; parent.appendChild(b); return b;
  }
  function deviceId() { return native ? native.deviceId() : "UJICOBA1"; }
  function shop() {
    var ready = CONFIG.nomor && CONFIG.whatsapp;
    $("device").textContent = deviceId();
    $("packs").innerHTML = "";
    CONFIG.paket.forEach(function (p) {
      button($("packs"), p.koin + " koin · " + rupiah(p.harga), function () {
        if (!ready) return modal("Pembayaran belum diatur oleh pemilik aplikasi.");
        var msg = "Halo, saya mau isi " + p.koin + " koin (" + rupiah(p.harga) + "). ID: " + deviceId() + ". Berikut bukti transfernya.";
        native && native.openUrl("https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(msg));
      });
    });
    $("pay").textContent = ready
      ? "1) Transfer ke " + CONFIG.metode + " " + CONFIG.nomor + " a.n. " + CONFIG.atasNama + ". 2) Tekan paket, kirim bukti lewat WhatsApp. 3) Tempel kode yang dikirim penjual."
      : "Pembayaran belum diatur oleh pemilik aplikasi.";
    $("themes").innerHTML = "";
    THEMES.forEach(function (t) {
      var own = save.tema.indexOf(t[0]) >= 0;
      button($("themes"), t[1] + (save.aktif === t[0] ? " ✓" : own ? "" : " · 🪙 " + t[2]), function () {
        if (!own) { if (!pay(t[2])) return; save.tema.push(t[0]); }
        save.aktif = t[0]; persist(); shop();
      });
    });
  }
  // Format kode: MJ1.<koin>.<nomor seri>.<tanda tangan>
  $("redeem").onclick = function () {
    var p = $("code").value.replace(/\s+/g, "").split(".");
    if (p.length !== 4 || p[0] !== "MJ1" || !/^[1-9]\d{0,5}$/.test(p[1])) return modal("Kode tidak valid.");
    if (save.terpakai.indexOf(p[2]) >= 0) return modal("Kode sudah pernah dipakai.");
    if (!native || !native.verify("MJ1|" + deviceId() + "|" + p[1] + "|" + p[2], p[3])) return modal("Kode tidak valid untuk perangkat ini.");
    save.koin += Number(p[1]); save.terpakai.push(p[2]); persist();
    $("code").value = ""; modal(p[1] + " koin ditambahkan. Terima kasih!");
  };
  $("copyId").onclick = function () { native && native.copy(deviceId()); modal("ID disalin."); };

  // ---------- navigasi ----------
  [].forEach.call(document.querySelectorAll("[data-level]"), function (b) { b.onclick = function () { start(Number(b.getAttribute("data-level"))); }; });
  [].forEach.call(document.querySelectorAll("[data-go]"), function (b) { b.onclick = function () { show(b.getAttribute("data-go")); }; });
  [].forEach.call(document.querySelectorAll("[data-stake]"), function (b) {
    b.onclick = function () {
      var n = Number(b.getAttribute("data-stake"));
      if (save.poin < n) return modal("Poin tidak cukup.");
      start(0, n);
    };
  });
  $("sound").onclick = function () { save.suara = !save.suara; persist(); };
  $("ok").onclick = function () { $("modal").hidden = true; var f = afterOk; afterOk = null; if (f) f(); };
  $("back").onclick = function () { show("menu"); };
  window.onBack = function () { if (screen === "menu") return false; $("modal").hidden = true; show("menu"); return true; };
  window.onresize = function () { if (game) draw(); };
  window._test = { findPair: function () { return game && findPair(); }, tap: tap, state: function () { return game; } };
  show("menu");
})();
