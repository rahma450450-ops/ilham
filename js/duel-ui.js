// Antarmuka duel & turnamen: menghubungkan mesin battle.js dengan panggung arena.js.
import { G, bus } from './state.js';
import { Battle } from './battle.js';
import { ELEMENTS, FLAWS, describeFx, cardName, defOf } from './cards.js';
import { money, rp, rep } from './economy.js';
import { spend } from './time.js';
import * as Ev from './events.js';
import { Arena } from './arena.js';
import { W } from './world.js';
import { play, setMode } from './audio.js';
import { $, esc, em, ic, modal, closeModal, confirmBox, closePanel, cardPic, pic, hydrate, openPanel } from './ui.js';

let S = null, fast = false;
const later = ms => new Promise(r => setTimeout(r, ms));

export function startDuel(o) { // o: {foe, name, ai, prize, rival, onEnd}
  closePanel(true); while (!$('#modal').hidden) closeModal(); const b = new Battle(G.s.deck, o.foe, { ai: o.ai, name: o.name }); G.duel = true; $('#hud').hidden = true; setMode('duel');
  S = { b, o, busy: true, ar: W.ok ? new Arena(b) : null }; if (S.ar) { W.custom = S.ar; S.ar.fast = fast; } $('#duel').hidden = false; frame(b.snap());
  log(`${o.name} menantangmu!`); setTimeout(() => { if (S) { S.busy = false; acts(); log('Pilih aksimu.'); } }, 900);
}
const pips = n => Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
function frame(sn) {
  $('#duel').innerHTML = `${S.ar ? '' : '<div class="flat"></div>'}<div class="dtop"><button class="chip q" data-a="d_fast" aria-label="Kecepatan animasi" id="d-f"><b>${fast ? '2x' : '1x'}</b></button><button class="chip q" data-a="d_help" aria-label="Info kartu">${ic('help')}</button><button class="chip" data-a="d_quit">Menyerah</button></div><div class="dlog" id="d-log"></div><div class="dn z" id="d-1"></div><div class="dn a" id="d-0"></div><div class="acts" id="d-act"></div>`; stat(sn);
}
function stat(sn) {
  sn.forEach((p, i) => {
    const u = p.u[p.a], d = S.b.s[i].u[p.a], r = u.hp / u.max, e = $('#d-' + i); if (!e) return; const id = i + '' + p.a;
    if (e.dataset.id !== id) { e.dataset.id = id; e.innerHTML = `<h3>${em(d.el)}<span>${esc(d.name)}</span><b data-h></b></h3><div class="hp"><i></i><u></u></div><div class="en"><span>Energi</span><span data-e class="en"></span><span class="tm"></span></div><div data-s class="mut" style="font-size:13px;min-height:18px"></div>`; if (!S.ar) flat(); }
    e.querySelector('[data-h]').textContent = `${u.hp}/${u.max}`; const h = e.querySelector('.hp i'); h.style.width = r * 100 + '%'; h.className = r < 0.35 ? 'lo' : ''; e.querySelector('.hp u').style.width = Math.min(100, u.sh / u.max * 100) + '%'; e.querySelector('[data-e]').innerHTML = pips(p.en); e.querySelector('.tm').innerHTML = p.u.map(x => `<i class="${x.hp > 0 ? '' : 'x0'}"></i>`).join('');
    e.querySelector('[data-s]').textContent = [u.sh && 'Perisai ' + u.sh, u.rf && 'Pantul', u.stun && 'Pusing', u.dot && 'Luka elemen', u.up && 'Menguat', u.dn && 'Melemah'].filter(Boolean).join(', ') || `Lemah: ${ELEMENTS[d.d.weak].n}`;
  });
}
function flat() { const f = $('#duel .flat'); if (!f) return; f.innerHTML = [0, 1].map(i => pic('card:' + S.b.cur(i).key, '')).join(''); hydrate(f); }
const log = t => { const e = $('#d-log'); if (e) e.textContent = t; };
function num(side, t, cls = '') { let x, y; if (S.ar) [x, y] = S.ar.screen(side); else [x, y] = [innerWidth * (side ? 0.7 : 0.3), innerHeight * 0.4]; const n = document.createElement('div'); n.className = 'num ' + cls; n.textContent = t; n.style.left = x + (Math.random() - 0.5) * 50 + 'px'; n.style.top = Math.max(60, y + 24) + 'px'; $('#duel').append(n); setTimeout(() => n.remove(), 950); }
function acts() {
  const b = S.b, u = b.cur(0), c = b.cost(u), en = b.s[0].en, el = b.elemMul(u, b.cur(1)), est = Math.round(b.estimate(0, 1)), can = b.legal(0).some(a => a.k === 'swap');
  $('#d-act').innerHTML = `<button class="b p" data-a="d_atk">Serang<small>sekitar ${est}${el > 1 ? ', efektif' : el < 1 ? ', kurang' : ''}</small></button><button class="b t" data-a="d_abl" ${en >= c ? '' : 'disabled'}>${esc(u.d.ab.n)}<small>${c} energi${en < c ? ', belum cukup' : ''}</small></button><button class="b" data-a="d_def">Bertahan<small>+1 energi</small></button><button class="b" data-a="d_swap" ${can ? '' : 'disabled'}>Ganti<small>${b.alive(0) - 1} cadangan</small></button>`;
  $('#d-act').style.visibility = 'visible';
}
async function run(evs) {
  S.busy = true; $('#d-act').style.visibility = 'hidden'; const me = S;
  for (const e of evs) {
    if (S !== me) return; if (e.text) log(e.text); if (e.t === 'hit') { num(e.side, e.n, e.crit ? 'c' : ''); if (e.weak) num(e.side, 'Efektif!', 'w'); else if (e.crit) num(e.side, 'Kritis!', 'w'); } if (e.t === 'dot') num(e.side, e.n); if (e.t === 'miss') num(e.side, 'Meleset', 'w'); if (e.t === 'heal' && (e.idx == null || e.idx === e.snap[e.side].a)) num(e.side, '+' + e.n, 'h');
    if (['round', 'ready', 'end'].includes(e.t)) { stat(e.snap); continue; } if (e.t !== 'move') stat(e.snap); if (S.ar) await S.ar.play(e); else await later(260);
    if (e.text && ['buff', 'debuff', 'stunned', 'ko', 'swap'].includes(e.t)) await later(fast ? 180 : 380);
  }
  if (S !== me) return; const b = S.b;
  if (b.win != null) { await later(500); return finish(b.win === 0); } S.busy = false; if (b.need) return chooseNext(true); acts(); log('Pilih aksimu.');
}
function turn(a) { if (!S || S.busy) return; const foe = S.b.choose(1); run(S.b.play(a, foe)); }
function chooseNext(force) {
  const p = S.b.s[0]; modal(`<h2>${force ? 'Kartumu tumbang. Siapa berikutnya?' : 'Ganti ke siapa?'}</h2><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(110px,150px));justify-content:center">${p.u.map((u, i) => i !== p.a && u.hp > 0 ? `<button class="cd" data-a="p:${i}">${cardPic(u.key)}<span>${esc(u.name)}</span><b>HP ${u.hp}/${u.max}</b></button>` : '').join('')}</div>${force ? '' : '<div class="row e"><button class="b" data-a="mclose">Batal</button></div>'}`, { p: i => { closeModal(); if (force) run(S.b.replace(+i)); else turn({ k: 'swap', i: +i }); } }, { lite: 1 });
}
function finish(won) {
  const o = S.o; play(won ? 'win' : 'lose'); if (won) G.s.stats.wins++; else G.s.stats.losses++;
  const done = () => { end(); o.onEnd?.(won); bus.emit('duelend', won); };
  if (o.onEnd) return modal(`<h2>${won ? 'Menang!' : 'Kalah'}</h2><p>${won ? `Kamu mengalahkan ${esc(o.name)}.` : `${esc(o.name)} lebih unggul kali ini.`}</p><div class="row e"><button class="b p" data-a="ok" id="dok">Lanjut</button></div>`, { ok: () => { closeModal(); done(); } }, { lite: 1 });
  G.s.duelDay[o.rival.id] = won ? 2 : 1; if (won) { money(o.prize, 'Menang duel lawan ' + o.name, 'duel'); rep(2 + o.rival.rep); } else rep(0.5); spend(30);
  modal(`<h2>${won ? 'Menang!' : 'Kalah'}</h2><p>${won ? `${esc(o.name)} menyerahkan ${rp(o.prize)}. Reputasimu naik.` : 'Coba susun dek yang elemennya menjadi kelemahan lawan, lalu tantang lagi besok.'}</p><div class="row e"><button class="b p" data-a="ok" id="dok">Kembali ke toko</button></div>`, { ok: () => { closeModal(); done(); } }, { lite: 1 });
}
function end() { if (S?.ar) { W.custom = null; S.ar.end(); } S = null; G.duel = false; $('#duel').hidden = true; $('#duel').innerHTML = ''; $('#hud').hidden = false; bus.emit('mode'); }
export const duelActions = {
  d_atk: () => turn({ k: 'atk' }), d_abl: () => turn({ k: 'abl' }), d_def: () => turn({ k: 'def' }), d_swap: () => S && !S.busy && chooseNext(false),
  d_fast: () => { fast = !fast; if (S?.ar) S.ar.fast = fast; $('#d-f b').textContent = fast ? '2x' : '1x'; },
  d_quit: () => { if (S && !S.busy) confirmBox('Menyerah?', 'Duel ini dihitung kalah.', 'Menyerah', () => finish(false), 1); },
  d_help: () => { if (!S) return; modal(`<h2>Kartu di arena</h2>${[0, 1].map(i => { const u = S.b.cur(i), k = n => Math.round(S.b.stat(u, n, i)); return `<div class="it"><div style="width:84px">${cardPic(u.key)}</div><div class="tx"><h3>${i ? esc(S.o.name) + ': ' : 'Kamu: '}${esc(cardName(u.key))}</h3><p>ATK ${k('atk')}, DEF ${k('def')}, SPD ${k('spd')}. Lemah terhadap ${ELEMENTS[u.d.weak].n}.</p><p><b>${esc(u.d.ab.n)}.</b> ${describeFx(u.d.ab.fx)}</p><p class="mut">${FLAWS[u.d.flaw][0]}. ${FLAWS[u.d.flaw][1]}</p></div></div>`; }).join('')}<div class="row e"><button class="b" data-a="mclose">Tutup</button></div>`, {}, { w: 1 }); },
};

// ---------- Turnamen ----------
export function startTournament() {
  const t = Ev.startTour(); if (!t) return; closePanel(true); spend(60); board(t);
}
function board(t) {
  const cols = [0, 1, 2, 3].map(r => { const list = t.rounds[r] || Array(8 >> r).fill(null), nx = t.rounds[r + 1]; return `<div>${list.map(p => `<span class="${p?.you ? 'you' : ''} ${p && nx && !nx.includes(p) ? 'no' : ''}">${p ? esc(p.n) : '&nbsp;'}</span>`).join('')}</div>`; }).join('');
  if (t.done) { play(t.place === 1 ? 'level' : 'good'); return modal(`<h2>${t.place === 1 ? 'Juara turnamen!' : t.place === 2 ? 'Juara dua' : t.place === 4 ? 'Sampai semifinal' : 'Gugur di perempat final'}</h2><div class="br" style="min-height:200px">${cols}</div><p style="margin-top:12px">${t.prize ? `Hadiah ${rp(t.prize)}.` : 'Belum ada hadiah, tapi reputasimu tetap naik.'}</p>${t.card ? `<div style="width:120px;margin:10px auto">${cardPic(t.card)}</div><p style="text-align:center">Kartu hadiah: ${esc(cardName(t.card))}</p>` : ''}<div class="row e"><button class="b p" id="tdone" data-a="mclose">Selesai</button></div>`, {}, { w: 1 }); }
  const f = Ev.tourFoe(t); modal(`<h2>${Ev.ROUND_NAMES[t.round]}</h2><div class="br" style="min-height:200px">${cols}</div><div class="it" style="margin-top:12px"><div class="tx"><h3>Lawanmu: ${esc(f.n)}</h3><p class="mut">Elemen dek: ${f.team.map(k => ELEMENTS[defOf(k).el].n).join(', ')}</p></div>${f.team.map(k => em(defOf(k).el)).join('')}</div><div class="row e"><button class="b" data-a="deck">Ubah dek</button><button class="b p" id="tgo" data-a="go">Mulai babak ini</button></div>`, {
    deck: () => { closeModal(); openPanel('duel'); const off = bus.on('panelclose', () => { off(); board(t); }); },
    go: () => { if (!G.s.deck.every(k => k)) return; closeModal(); startDuel({ foe: f.team, name: f.n, ai: f.ai, onEnd: w => { Ev.tourResult(t, w); board(t); } }); },
  }, { w: 1 });
}
