// Uji logika tanpa browser: node tests/logic.mjs
import assert from 'node:assert/strict';
import { G, bus, newState, seeded, setRng, pick } from '../js/state.js';
import { CHARACTERS, FLAWS, ELEMENTS, TIERS, PACKS, PATTERNS, describeFx, rollPack, makeKey, statCost, BODIES } from '../js/cards.js';
import * as E from '../js/economy.js';
import * as I from '../js/inventory.js';
import * as N from '../js/npc.js';
import * as T from '../js/time.js';
import * as V from '../js/events.js';
import { Battle, simulate } from '../js/battle.js';
import { migrate, exportCode, importCode } from '../js/storage.js';

const verbose = process.argv.includes('-v');
const t = (n, f) => { f(); console.log('ok  ' + n); };
setRng(seeded(42));

t('64 karakter, semua unik', () => {
  assert.equal(CHARACTERS.length, 64);
  const uniq = (f, n) => { const m = {}; for (const c of CHARACTERS) { const k = f(c); assert(!m[k], `${n} sama: ${m[k]} & ${c.id} (${k})`); m[k] = c.id; } };
  uniq(c => c.id, 'id'); uniq(c => c.name, 'nama'); uniq(c => [c.hp, c.atk, c.def, c.spd].join(), 'statistik');
  uniq(c => c.ab.n, 'nama kemampuan'); uniq(c => JSON.stringify(c.ab.fx), 'efek'); uniq(c => c.weak + c.flaw, 'kelemahan'); uniq(c => c.lore, 'kisah');
  uniq(c => c.body + JSON.stringify(c.look), 'gambar');
  for (const c of CHARACTERS) {
    assert(ELEMENTS[c.weak] && c.weak !== c.el && FLAWS[c.flaw], c.id); assert(!describeFx(c.ab.fx).includes('undefined'), c.id);
    const b = statCost(c), B = TIERS[c.tier].budget; assert(Math.abs(b - B) <= 14, `${c.id} poin ${b} dari ${B}`);
  }
});
t('peluang paket berjumlah 100% dan isinya sesuai', () => {
  for (const [id, p] of Object.entries(PACKS)) { assert(Math.abs(p.odds.reduce((a, b) => a + b) - 100) < 1e-6, id); for (let i = 0; i < 200; i++) { const r = rollPack(id); assert.equal(r.length, 5); if (p.el) for (const k of r) assert(p.el.includes(CHARACTERS.find(c => k.startsWith(c.id + '~')).el)); } }
});
t('nilai isi paket terhadap harganya', () => {
  G.s = newState();
  for (const id in PACKS) { let v = 0; const n = 4000; for (let i = 0; i < n; i++) for (const k of rollPack(id)) v += E.marketPrice(k); const r = v / n / PACKS[id].cost; if (verbose) console.log('   ', id, r.toFixed(2)); assert(r > 0.95 && r < 1.9, `${id} ${r}`); }
});
t('alur inti: rancang, cetak, pajang, jual, beli paket, simpan', () => {
  G.s = newState('Uji'); const m0 = G.s.money;
  const d = I.createDesign({ name: 'Naga Uji', el: 'api', tier: 0, hp: 90, atk: 30, def: 22, spd: 24, body: 'dragon', look: { c: ['#f00', '#ff0', '#300'], acc: 'crown' }, pattern: 'hantam', weak: 'air', flaw: 'rapuh' }, 5, 'n');
  assert(d && I.count(makeKey(d.id)) === 5 && G.s.mats.paper === 7 && G.s.money === m0 - 8000);
  assert.equal(I.createDesign({ tier: 1 }, 1, 'n'), null, 'tier terkunci harus ditolak');
  assert(I.buyPack('rintis', 1)); assert.equal(I.openPack('rintis').length, 5); assert.equal(I.openPack('rintis'), null);
  assert(I.placeOnShelf(0, 'card', makeKey(d.id), 5)); assert.equal(I.count(makeKey(d.id)), 0); I.setPrice(0, 3000);
  T.openShop(); G.scripted = true; const c = N.spawn({ kind: 'buy', name: 'Bu Ratna' }); let n = 0;
  while (!N.atCounter() && n++ < 600) T.tick(0.1);
  assert.equal(N.atCounter(), c); const before = G.s.money, q = c.deal.qty; N.talk(c); assert(N.choose(c, c.deal.offer ? 'deal' : 'sell').ok); assert(G.s.money > before); assert.equal(G.s.shelf[0].qty, 5 - q); G.scripted = false;
  const back = importCode(exportCode(G.s)); assert.deepEqual(back.cards, G.s.cards); assert.equal(back.customs[0].name, 'Naga Uji');
  assert.throws(() => importCode('KKA1.abc')); assert.throws(() => migrate({}));
});
t('duel selalu selesai, keunggulan tier dan elemen terasa', () => {
  const by = q => CHARACTERS.filter(c => c.tier === q).map(c => makeKey(c.id)); const team = q => [pick(by(q)), pick(by(q)), pick(by(q))];
  const wr = (a, b, x = 3, y = 3) => { let w = 0; for (let i = 0; i < 300; i++) w += simulate(team(a), team(b), x, y) === 0; return w / 300; };
  const r = [wr(0, 0), wr(1, 0), wr(2, 1), wr(4, 2), wr(1, 1, 5, 0)]; if (verbose) console.log('   ', r.map(x => x.toFixed(2)).join(' '));
  assert(r[0] > 0.38 && r[0] < 0.62); assert(r[1] > 0.6); assert(r[1] < 0.95); assert(r[2] > 0.58); assert(r[3] > 0.8); assert(r[4] > 0.6);
  let rounds = 0; for (let i = 0; i < 200; i++) { const b = new Battle(team(0), team(0)); while (b.win == null) { b.play(b.choose(0), b.choose(1)); if (b.need) b.replace(b.bestReplace(0)); } rounds += b.round; } if (verbose) console.log('    ronde rata-rata', rounds / 200); assert(rounds / 200 > 6 && rounds / 200 < 18);
});
t('turnamen dan pameran', () => {
  G.s = newState(); G.s.day = 3; assert.equal(V.eventOf(3).id, 'turnamen'); assert.equal(V.eventOf(4).id, 'pameran'); assert.equal(V.dayName(1), 'Kamis');
  const tr = V.startTour(); assert(tr); assert.equal(V.startTour(), null); for (let i = 0; i < 3; i++) { assert(V.tourFoe(tr).team.length === 3); V.tourResult(tr, true); } assert(tr.done && tr.place === 1 && tr.card);
  G.s.day = 4; const ex = V.runExpo(['baraku~n', 'tetesa~n']); assert(ex.place >= 1 && ex.board.length === 4); assert.equal(V.runExpo(['baraku~n']), null);
});
t('bot bermain 28 hari tanpa macet dan toko tumbuh wajar', () => {
  G.s = newState('Bot', { tutorial: false }); T.resetTime(); N.resetNpcs(); const kinds = {}; const rows = [];
  for (let d = 0; d < 28; d++) {
    const s = G.s;
    for (const k of ['rak', 'bengkel', 'kasir', 'dekor']) if (E.upCost(k) && s.money > E.upCost(k) * 1.8) E.buyUpgrade(k);
    const pid = ['mahkota', 'purnama', 'badai', 'belantara', 'rintis'].find(p => E.repLevel() >= PACKS[p].lvl && s.money > E.packCost(p) * 6) || 'rintis';
    let q = 0; while (s.money > E.packCost(pid) * 1.6 && q++ < 6) I.buyPack(pid, 1);
    if (s.packs[pid] > 2) for (let i = 0; i < 2; i++) I.openPack(pid); else if (s.packs[pid]) I.openPack(pid);
    if (s.money < 60000) for (const k of I.cardKeys()) if (!s.deck.includes(k) && I.count(k) > 2) I.sellBulk(k, I.count(k) - 2);
    I.autoFill(); T.openShop(); let g = 0, done = false; const off = bus.on('dayclosed', () => { done = true; });
    while (!done && g++ < 6000) {
      T.tick(0.1); const c = N.atCounter(); if (!c || g % 8) continue;
      const k = N.talk(c); kinds[c.kind] = (kinds[c.kind] || 0) + 1;
      if (c.kind === 'buy') N.choose(c, c.deal.offer ? 'deal' : 'sell'); else if (k.cards?.length) N.choose(c, 'offer', k.cards[0]);
      else if (c.kind === 'duel') { N.choose(c, 'duel'); N.duelDone(c, Math.random() < 0.5); }
      else { const ch = k.choices.find(x => x.good && !x.off) || k.choices.at(-1); N.choose(c, ch.id); }
      I.autoFill();
      for (const o of [...s.orders]) { const m = I.cardKeys().find(k => N.matches(k, o.want)); if (m) N.deliver(o.id, m); }
    }
    off(); assert(done, 'hari harus berakhir'); const h = s.history.at(-1); rows.push(`h${h.day} ${V.dayName(h.day)} uang ${E.rpShort(s.money)} rep ${s.rep} lv${E.repLevel()} dilayani ${h.served}/${h.visitors} rak ${s.shelf.length}`);
    E.nextDay(); N.expireOrders(); assert(Number.isFinite(G.s.money));
  }
  if (verbose) console.log('    ' + rows.join('\n    '), kinds);
  assert(G.s.money > 300000, 'uang ' + G.s.money); assert(E.repLevel() >= 4);
});
console.log('\nSemua uji logika lulus.');
