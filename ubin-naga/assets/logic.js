// Aturan slot Ubin Naga. Murni logika, bisa dijalankan di Node untuk simulasi.
(function (root) {
  const COLS = 5, ROWS = 4;
  const SCATTER = 9, WILD = 10;
  // indeks: 0 naga merah, 1 naga hijau, 2 naga putih, 3 delapan wan,
  // 4 lima dot, 5 lima bambu, 6 tiga dot, 7 dua dot, 8 dua bambu
  // bayaran per "way" untuk 3 / 4 / 5 kolom, dalam satuan taruhan/20
  const PAY = [
    [10, 25, 50], [8, 20, 40], [6, 15, 30], [5, 10, 15], [3, 5, 12],
    [3, 5, 12], [2, 4, 10], [1, 3, 6], [1, 3, 6],
  ];
  const WEIGHT = [5, 6, 7, 8, 10, 10, 11, 12, 12];
  const SCATTER_WEIGHT = 1.9;
  const GOLD_CHANCE = 0.14;
  const PAY_SCALE = 0.456; // penyetel RTP
  const BASE_MULT = [1, 2, 3, 5];
  const FREE_MULT = [2, 4, 6, 10];
  const MAX_WIN_X = 5000;

  function makeCell(col, rng) {
    const total = WEIGHT.reduce((a, b) => a + b, 0) + SCATTER_WEIGHT;
    let r = rng() * total, s = SCATTER;
    for (let i = 0; i < WEIGHT.length; i++) {
      if (r < WEIGHT[i]) { s = i; break; }
      r -= WEIGHT[i];
    }
    const gold = s !== SCATTER && col >= 1 && col <= 3 && rng() < GOLD_CHANCE;
    return { s, gold };
  }

  function newGrid(rng) {
    return Array.from({ length: COLS }, (_, c) =>
      Array.from({ length: ROWS }, () => makeCell(c, rng)));
  }

  function evaluate(grid) {
    const wins = [], cells = new Set();
    for (let s = 0; s < PAY.length; s++) {
      let ways = 1, n = 0;
      const hit = [];
      for (let c = 0; c < COLS; c++) {
        let k = 0;
        for (let r = 0; r < ROWS; r++) {
          const v = grid[c][r].s;
          if (v === s || v === WILD) { k++; hit.push(c * ROWS + r); }
        }
        if (!k) break;
        ways *= k; n++;
      }
      if (n >= 3) {
        wins.push({ s, n, ways, units: PAY[s][n - 3] * ways });
        hit.forEach((i) => cells.add(i));
      }
    }
    return { wins, cells };
  }

  // Menghapus ubin menang; ubin emas berubah jadi WILD dan tetap tinggal.
  function cascade(grid, cells, rng) {
    return grid.map((col, c) => {
      const keep = [];
      col.forEach((cell, r) => {
        if (!cells.has(c * ROWS + r)) keep.push({ s: cell.s, gold: cell.gold, from: r });
        else if (cell.gold) keep.push({ s: WILD, gold: false, from: r });
      });
      const need = ROWS - keep.length;
      const fresh = Array.from({ length: need }, (_, i) =>
        Object.assign(makeCell(c, rng), { from: i - need }));
      return fresh.concat(keep);
    });
  }

  // Satu putaran penuh. Mengembalikan daftar langkah untuk dianimasikan.
  function spin(bet, free, rng) {
    rng = rng || Math.random;
    const mults = free ? FREE_MULT : BASE_MULT;
    let grid = newGrid(rng);
    const first = grid, steps = [];
    let total = 0, k = 0;
    for (;;) {
      const ev = evaluate(grid);
      if (!ev.wins.length) break;
      const mult = mults[Math.min(k, mults.length - 1)];
      const units = ev.wins.reduce((a, w) => a + w.units, 0);
      let win = Math.round(units * PAY_SCALE * (bet / 20) * mult);
      win = Math.min(win, bet * MAX_WIN_X - total);
      total += win;
      const next = cascade(grid, ev.cells, rng);
      steps.push({ grid, wins: ev.wins, cells: ev.cells, mult, win, next });
      grid = next; k++;
      if (total >= bet * MAX_WIN_X) break;
    }
    let scatters = 0;
    grid.forEach((col) => col.forEach((cell) => { if (cell.s === SCATTER) scatters++; }));
    const freeSpins = scatters >= 3 ? 10 + 2 * (scatters - 3) : 0;
    return { first, steps, final: grid, total, scatters, freeSpins };
  }

  const api = { COLS, ROWS, SCATTER, WILD, BASE_MULT, FREE_MULT, spin, newGrid, evaluate };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Slot = api;
})(this);
