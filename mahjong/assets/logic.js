/* Aturan permainan murni (tanpa grafis), bisa diuji lewat node. */
(function (root) {
  'use strict';
  var COLS = 5, ROWS = 4, WILD = 8, SCAT = 9, ITEMS = 6;
  // 0 發, 1 中, 2 白, 3 八萬, 4 lima lingkaran, 5 lima bambu, 6 dua lingkaran, 7 dua bambu
  var PAY = [[15, 60, 100], [10, 40, 80], [8, 20, 60], [6, 15, 40], [4, 10, 20], [4, 10, 20], [2, 5, 10], [2, 5, 10]];
  var WEIGHT = [5, 6, 7, 9, 12, 12, 15, 15];
  var WSUM = WEIGHT.reduce(function (a, b) { return a + b; }, 0);
  var MULT = [1, 2, 3, 5], FMULT = [2, 4, 6, 10];
  var BETS = [10, 20, 50, 100, 200];
  var START = 1000, REFILL = 500, FREE = 10;

  function cell(c, rnd, noScat) {
    if (!noScat && rnd() < 0.016) return { s: SCAT, g: false };
    var r = rnd() * WSUM, s = 0;
    while (s < 7 && (r -= WEIGHT[s]) >= 0) s++;
    return { s: s, g: c > 0 && c < 4 && rnd() < 0.13 };
  }
  function countScat(grid) {
    var n = 0;
    grid.forEach(function (col) { col.forEach(function (x) { if (x.s === SCAT) n++; }); });
    return n;
  }
  function makeGrid(rnd, scat) {
    var g = [], c, r;
    for (c = 0; c < COLS; c++) { g[c] = []; for (r = 0; r < ROWS; r++) g[c][r] = cell(c, rnd, scat !== undefined); }
    if (scat) {
      var cols = [0, 1, 2, 3, 4];
      while (scat-- > 0) { c = cols.splice(Math.floor(rnd() * cols.length), 1)[0]; g[c][Math.floor(rnd() * ROWS)] = { s: SCAT, g: false }; }
    }
    return g;
  }
  // Menang = simbol sama di minimal 3 gulungan berurutan dari kiri; semua kombinasi dihitung.
  function evaluate(grid) {
    var pay = 0, hit = {}, wins = [];
    for (var s = 0; s < 8; s++) {
      var ways = 1, n = 0, cells = [];
      for (var c = 0; c < COLS; c++) {
        var k = 0;
        for (var r = 0; r < ROWS; r++) if (grid[c][r].s === s || grid[c][r].s === WILD) { k++; cells.push([c, r]); }
        if (!k) break;
        ways *= k; n++;
      }
      if (n >= 3) {
        pay += PAY[s][n - 3] * ways; wins.push({ s: s, n: n, ways: ways });
        cells.forEach(function (p) { hit[p[0] + ',' + p[1]] = 1; });
      }
    }
    return { pay: pay, hit: hit, wins: wins };
  }
  // Ubin menang pecah; ubin emas berubah jadi liar; sisanya jatuh. `from` = baris asal untuk animasi.
  function collapse(grid, hit, rnd) {
    var out = [];
    for (var c = 0; c < COLS; c++) {
      var keep = [];
      for (var r = 0; r < ROWS; r++) {
        var x = grid[c][r];
        if (!hit[c + ',' + r]) keep.push({ s: x.s, g: x.g, from: r });
        else if (x.g) keep.push({ s: WILD, g: false, from: r });
      }
      var add = ROWS - keep.length, col = [];
      for (r = 0; r < add; r++) { var y = cell(c, rnd); y.from = r - add; col.push(y); }
      out[c] = col.concat(keep);
    }
    return out;
  }
  function play(rnd, bet, free, scat) {
    var grid = makeGrid(rnd, scat), steps = [], total = 0, table = free ? FMULT : MULT;
    for (var i = 0; i < 40; i++) {
      var e = evaluate(grid), m = Math.min(i, 3);
      var gain = Math.round(e.pay * table[m] * bet / 100);
      steps.push({ grid: grid, hit: e.hit, wins: e.wins, gain: gain, m: m });
      if (!e.pay) break;
      total += gain;
      grid = collapse(grid, e.hit, rnd);
    }
    return { steps: steps, total: total, scat: countScat(grid) };
  }

  function Game(rnd) {
    this.rnd = rnd || Math.random;
    this.bal = START; this.bet = 50; this.items = ITEMS; this.spins = 0; this.free = 0;
    this.hook = 9 + Math.floor(this.rnd() * 6);
    this.hist = [{ v: START, g: 1, lost: 0 }];
  }
  // Inilah "rahasia bandar": peluang menang diatur, manis di awal lalu makin pelit.
  Game.prototype.luck = function () {
    var n = this.spins, g = n < 18 ? 1 : Math.max(0.3, 0.72 - (n - 18) * 0.0045);
    if (n >= 18 && this.bal > 2000) g *= Math.max(0.35, 2000 / this.bal);
    return g;
  };
  Game.prototype.canSpin = function () { return this.free > 0 || this.bal >= this.bet; };
  Game.prototype.spin = function () {
    var free = this.free > 0, rnd = this.rnd, g = this.luck(), res, i;
    if (free) this.free--; else { this.bal -= this.bet; this.spins++; }
    if (!free && this.spins === this.hook) res = play(rnd, this.bet, false, 3);
    else {
      res = play(rnd, this.bet, free);
      if (this.spins < 18 && !free && !res.total && rnd() < 0.4) res = play(rnd, this.bet, free);
      if ((res.total || res.scat > 2) && rnd() > g) {
        // Dibuat kalah; kadang "nyaris" dengan dua simbol hu.
        var near = rnd() < 0.22 ? 2 : 0;
        for (i = 0; i < 400; i++) { res = play(rnd, this.bet, free, near); if (!res.total && res.scat < 3) break; }
      }
    }
    res.free = free;
    res.award = res.scat >= 3 ? FREE + (res.scat - 3) * 2 : 0;
    this.free += res.award;
    this.bal += res.total;
    this.hist.push({ v: this.bal, g: g, lost: ITEMS - this.items });
    return res;
  };
  Game.prototype.pawn = function () {
    if (this.items <= 0) return false;
    this.items--; this.bal += REFILL;
    if (this.bet > this.bal) this.bet = BETS.filter(function (b) { return b <= REFILL; }).pop();
    this.hist.push({ v: this.bal, g: this.luck(), lost: ITEMS - this.items });
    return true;
  };
  var api = { COLS: COLS, ROWS: ROWS, WILD: WILD, SCAT: SCAT, ITEMS: ITEMS, PAY: PAY, MULT: MULT, FMULT: FMULT, BETS: BETS, START: START,
    evaluate: evaluate, collapse: collapse, play: play, cell: cell, Game: Game };
  if (typeof module !== 'undefined') module.exports = api; else root.Logic = api;
})(this);
