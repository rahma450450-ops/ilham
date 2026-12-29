const assert = require('assert'), L = require('../assets/logic.js');
const G = rows => [0,1,2,3,4].map(c => rows.map(r => ({ s: r[c], g: false })));
// 3 gulungan 發, 2x1x1 jalur
let e = L.evaluate(G([[0,0,0,1,2],[0,3,4,5,6],[3,5,6,7,1],[4,6,7,2,3]]));
assert.equal(e.pay, 15 * 2); assert.equal(Object.keys(e.hit).length, 4);
// Liar menggantikan simbol lain
e = L.evaluate(G([[0,8,0,0,0],[1,2,3,4,5],[1,2,3,4,5],[2,3,4,5,6]]));
assert.equal(e.wins.find(w => w.s === 0).n, 5);
// Tidak mulai dari kiri = tidak menang
assert.equal(L.evaluate(G([[1,0,0,0,0],[2,3,4,5,6],[2,4,3,5,6],[3,5,7,6,1]])).wins.some(w => w.s === 0), false);
// Ubin emas menjadi liar, isi kolom tetap 4
let g = G([[0,0,0,1,2],[1,3,4,5,6],[3,5,6,7,1],[4,6,7,2,3]]); g[1][0].g = true;
let n = L.collapse(g, L.evaluate(g).hit, Math.random);
assert.equal(n[1][0].s, L.WILD); n.forEach(c => assert.equal(c.length, 4));
// Simulasi permainan penuh
const N = 1500, t0 = Date.now(), spins = [], peak = [], profit18 = []; let win = 0, bet = 0;
for (let i = 0; i < N && Date.now() - t0 < 30000; i++) {
  const k = new L.Game(); let p = k.bal, k18 = null;
  while (k.spins < 5000) {
    if (!k.canSpin()) { if (!k.pawn()) break; continue; }
    const before = k.bal, free = k.free, r = k.spin();
    assert.equal(k.bal, before - (free ? 0 : k.bet) + r.total); assert(k.bal >= 0);
    win += r.total; if (!free) bet += k.bet; p = Math.max(p, k.bal);
    if (k18 === null && k.spins === 20 && !k.free) k18 = k.bal;
  }
  assert.equal(k.items, 0, 'pada akhirnya selalu habis');
  spins.push(k.spins); peak.push(p); if (k18 !== null) profit18.push(k18);
}
const q = (a, x) => a.sort((m, n) => m - n)[Math.floor(a.length * x)];
console.log('games', spins.length, 'RTP', (win / bet).toFixed(3), 'spins p10/50/90', q(spins,.1), q(spins,.5), q(spins,.9),
  'peak p10/50/90', q(peak,.1), q(peak,.5), q(peak,.9), 'saldo@20', q(profit18,.1), q(profit18,.5), q(profit18,.9));
let w=0,h=0; for(let i=0;i<60000;i++){const r=L.play(Math.random,20,false);w+=r.total;h+=r.total>0} console.log('RTP alami dasar',(w/60000/20).toFixed(3),'hit',(h/60000).toFixed(3), (Date.now()-t0)+'ms');
