// Titik masuk: menu utama, putaran permainan, pelayanan pelanggan, laporan harian, pengaturan, simpan/muat.
import { G, bus, newState } from './state.js';
import { PACKS, ELEMENTS, FLAWS, defOf, cardName, statsOf } from './cards.js';
import { rp, rpShort, nextDay, repLevel, REP_NAMES } from './economy.js';
import { NPC, atCounter, talk, choose, duelDone, resetNpcs, expireOrders, TYPES, relOf } from './npc.js';
import { openShop, closeShop, tick, resetTime, phase } from './time.js';
import { dayName, eventOf } from './events.js';
import * as Store from './storage.js';
import { CFG } from './storage.js';
import { initWorld, resize, render, rebuild, resetCam, W } from './world.js';
import * as Au from './audio.js';
import { $, esc, ic, em, pic, cardPic, hydrate, toast, modal, closeModal, modalOpen, confirmBox, openPanel, closePanel, renderPanel, current, PANELS, actions, wire, buildHud, updateHud, updateLabels } from './ui.js';
import './panels.js';
import { startDuel, duelActions } from './duel-ui.js';
import { startTutorial, next, skip, updateTutorial, tutOn } from './tutorial.js';

const play = Au.play; Store.loadCfg(); let last = null, dl = null;

// ---------- Menu utama ----------
async function showMenu() {
  G.playing = false; G.panel = false; $('#hud').hidden = true; $('#coach').hidden = true; $('#menu').hidden = false; last = await Store.latest(); if (last) try { G.s = Store.migrate(last.s); } catch { last = null; } if (!last) G.s = newState();
  const s = last?.s; $('#menu').innerHTML = `<div><h1>Kedai Kartu Arkana</h1><p class="tag">Rancang kartumu, kelola kedainya, menangkan duelnya.</p><div class="mbtn">
    <button class="b ${last ? 'p' : ''}" data-a="cont" id="m-cont" ${last ? '' : 'disabled'}>${ic('play')}<span>Continue<small>${last ? `${esc(s.shop)}, hari ${s.day}, ${rpShort(s.money)}` : 'Belum ada simpanan'}</small></span></button>
    <button class="b ${last ? '' : 'p'}" data-a="newgame" id="m-new">${ic('shop')}<span>New Game</span></button><button class="b" data-a="panel:koleksi">${ic('book')}<span>Collection</span></button><button class="b" data-a="panel:atur">${ic('gear')}<span>Settings</span></button><button class="b" data-a="panel:simpan">${ic('save')}<span>Save/Load</span></button></div></div>
    <div class="fan" aria-hidden="true">${['samudrala~n', 'suryakala~n', 'kawahendra~n'].map((k, i) => `<img alt="" src="data:," data-pic="card:${k}" style="transform:translateX(-50%) rotate(${(i - 1) * 15}deg)">`).join('')}</div>`;
  hydrate($('#menu')); if (W.ok) rebuild(); Au.setMode('sore');
}
function enter(state, slot) {
  G.s = state; G.slot = slot; G.playing = true; G.panel = false; G.duel = false; resetNpcs(); resetTime(); closePanel(true); while (modalOpen()) closeModal();
  if (state.reported) { nextDay(); expireOrders(); state.reported = 0; }
  $('#menu').hidden = true; $('#menu').innerHTML = ''; $('#hud').hidden = false; buildHud(); updateHud(); if (W.ok) { rebuild(); resetCam(); } mode(); startTutorial(); greet();
}
const mode = () => Au.setMode(phase(G.s.min)); bus.on('mode', mode); bus.on('phase', p => { Au.setMode(p); toast({ pagi: 'Pagi, keluarga dan pekerja mulai lewat.', siang: 'Siang, giliran pelajar dan wisatawan.', sore: 'Sore, anak sekolah pulang.', malam: 'Malam, kolektor dan duelis berdatangan.' }[p]); });
const greet = () => { const e = eventOf(G.s.day); if (e.id && !tutOn()) toast(`<b>${e.n}</b> ${e.main}`, 'gift'); };
actions.newgame = () => {
  const b = modal(`<h2>Kedai baru</h2><label class="f"><span>Nama kedai</span><input type="text" id="ng-n" maxlength="18" value="Kedai Arkana"></label><label class="row" style="min-height:44px;font-weight:800"><input type="checkbox" id="ng-t" checked style="width:24px;height:24px;accent-color:var(--coral)"> Mainkan tutorial singkat</label>${last ? '<p class="mut">Autosave lama akan tertimpa. Simpanan di Slot 1 sampai 3 tetap aman.</p>' : ''}<div class="row e"><button class="b" data-a="mclose">Batal</button><button class="b p" data-a="go" id="ng-go">Buka kedai</button></div>`, { go: async () => { const st = newState(b.querySelector('#ng-n').value.trim() || 'Kedai Arkana', { tutorial: b.querySelector('#ng-t').checked }); closeModal(); enter(st, 'auto'); await Store.save('auto'); } });
};
actions.cont = async () => { const l = await Store.latest(); if (l) try { enter(Store.migrate(l.s), l.slot); } catch (e) { toast(esc(e.message), 'bad'); } };
actions.panel = id => { if (G.duel) return; if (id === 'koleksi' || id === 'atur' || id === 'simpan' || G.playing) openPanel(id); };
Object.assign(actions, duelActions, { tutnext: next, tutskip: () => confirmBox('Lewati tutorial?', 'Panduan lengkap tetap bisa dibaca di Menu.', 'Lewati', skip) });

// ---------- Toko berjalan ----------
actions.open = () => { if (G.s.shelf.every(x => !x)) return confirmBox('Rak masih kosong', 'Pelanggan tidak bisa membeli apa pun. Tetap buka toko?', 'Tetap buka', () => { openShop(); play('bell'); }); openShop(); play('bell'); toast('Toko dibuka. Selamat bekerja!', 'plus'); };
actions.speed = () => { G.s.speed = { 1: 2, 2: 3, 3: 1 }[G.s.speed] || 1; };
actions.serve = () => { const c = atCounter(); if (c && !G.duel) serve(c); };
function serve(c, note) {
  const t = talk(c); c.hold = true; const rel = relOf(c.name);
  modal(`<div class="talk">${pic('npc:' + c.name, 'av')}<div><h3>${esc(c.name)} <span class="mut" style="font:700 14px Nunito,sans-serif">${TYPES[c.type].n}${rel > 4 ? ', langganan' : ''}</span></h3><p class="say2" style="margin-top:6px">${esc(note || t.text)}</p>
    ${t.item ? `<div class="row" style="margin-top:10px;flex-wrap:nowrap"><div style="width:84px;flex:none">${t.item.kind === 'pack' ? pic('pack:' + t.item.key, 'pic') : cardPic(t.item.key)}</div><div><b>${esc(t.item.kind === 'pack' ? PACKS[t.item.key].n : cardName(t.item.key))}${t.item.qty > 1 ? `, ${t.item.qty} buah` : ''}</b><p class="mut">Harga pasar ${rp(t.market || t.item.mk)}</p>${t.item.kind === 'card' ? `<p class="mut">${ELEMENTS[defOf(t.item.key).el].n}, ATK ${statsOf(t.item.key).atk}, HP ${statsOf(t.item.key).hp}</p>` : ''}</div></div>` : ''}
    ${t.team ? `<div class="row" style="margin-top:10px"><span>Dek lawan</span>${t.team.map(k => em(defOf(k).el)).join('')}</div>` : ''}</div></div>
    ${t.cards?.length ? `<p style="margin:12px 0 6px">Tawarkan salah satu, langsung terjual pada harga tertera:</p><div class="grid">${t.cards.map((x, i) => `<button class="cd" data-a="o:${i}">${cardPic(x.key)}<span>${esc(cardName(x.key))}</span><b class="g">${rp(x.price)}</b></button>`).join('')}</div>` : ''}
    <div class="ch">${t.choices.map(x => `<button class="b ${x.good ? 'p' : ''}" data-a="${x.id === 'sell' ? 'sell' : 'c:' + x.id}" ${x.off ? 'disabled' : ''}><span>${esc(x.t)}${x.sub ? `<small>${x.sub}</small>` : ''}</span></button>`).join('')}</div>`,
  { c: id => act(id), sell: () => act('sell'), o: i => act('offer', t.cards[+i]) }, { lite: 1, onClose: () => { c.hold = false; } });
  const act = (id, x) => {
    if (id === 'duel') { const D = G.s.deck; if (!D.every(k => k && defOf(k)) || !deckOk()) { closeModal(); return toast('Dekmu belum lengkap. Susun di menu Duel.', 'bad'); } }
    closeModal(); const r = choose(c, id, x); if (r.duel) { c.hold = true; return startDuel({ foe: c.team, name: c.name, ai: Math.min(4, 1 + Math.floor(repLevel() / 2)), onEnd: w => duelDone(c, w) }); }
    if (!r.end) return serve(c, r.text); if (r.text) toast(`${esc(c.name)}: ${esc(r.text)}`); if (current()) renderPanel();
  };
}
const deckOk = () => { const u = {}; return G.s.deck.every(k => (u[k] = (u[k] || 0) + 1) <= (G.s.cards[k] || 0)); };
bus.on('tap3d', a => {
  if (G.panel || G.duel) return; const [k, v] = a.split(':');
  if (k === 'npc') { const c = NPC.list.find(c => c.id === +v), f = atCounter(); if (c && c === f) serve(c); else if (c) toast(`${esc(c.name)}, ${TYPES[c.type].n.toLowerCase()}. ${c.st === 'browse' ? 'Sedang melihat rak.' : c.then === 'gone' ? 'Mau pulang.' : c.st === 'queue' ? 'Sedang antre.' : 'Baru datang.'}`); }
  else if (k === 'kasir') { if (atCounter()) actions.serve(); else toast('Belum ada pelanggan di kasir.'); } else openPanel({ rak: 'rak', bengkel: 'bengkel', pemasok: 'pemasok', arena: 'duel' }[k]);
});
bus.on('money', (a, n, k) => { if (!G.playing || k === 'biaya') return; toast(`<b>${a > 0 ? '+' : ''}${rp(a)}</b> ${esc(n)}`, a > 0 ? 'plus' : 'min'); if (a > 0) play('coin'); });
bus.on('note', (t, k) => { if (G.playing) toast(esc(t), k); if (k === 'bad') play('bad'); });
bus.on('npcin', () => play('bell')); bus.on('order', o => toast(`Pesanan ${esc(o.n)} dicatat. Tenggat hari ke-${o.due}.`, 'gift'));
bus.on('levelup', l => { if (!G.playing) return; play('level'); const p = Object.values(PACKS).filter(p => p.lvl === l).map(p => p.n); toast(`<b>Reputasi naik: ${REP_NAMES[l - 1]}</b>${p.length ? ` ${p.join(', ')} kini tersedia di Pemasok.` : ' Pelanggan makin ramai.'}`, 'gift'); });
bus.on('dayclosed', r => {
  G.s.reported = G.s.day; if (CFG.autosave !== 'mati') Store.save('auto'); const show = () => {
    if (G.duel || modalOpen()) return setTimeout(show, 400); closePanel(true); const n = r.income - r.expense; play(n > 0 ? 'good' : 'bad'); const nx = eventOf(r.day + 1);
    modal(`<h2>Hari ${r.day} selesai</h2><div class="tr" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr))"><div>Pemasukan<span class="sp"></span><b class="g">${rp(r.income)}</b></div><div>Pengeluaran<span class="sp"></span><b class="r">${rp(r.expense)}</b></div><div>Pelanggan<span class="sp"></span><b>${r.visitors}</b></div><div>Terlayani<span class="sp"></span><b>${r.served}</b></div><div>Batal<span class="sp"></span><b>${r.lost}</b></div><div>Reputasi<span class="sp"></span><b class="${r.rep < 0 ? 'r' : 'g'}">${r.rep > 0 ? '+' : ''}${String(r.rep).replace('.', ',')}</b></div></div>
      <p style="margin-top:12px;font:400 26px/1.2 var(--d)" class="${n < 0 ? 'r' : 'g'}">${n < 0 ? 'Rugi' : 'Laba'} ${rp(Math.abs(n))}</p><p class="mut">Sudah termasuk ${Object.entries(r.costs).map(([k, v]) => `${k.toLowerCase()} ${rp(v)}`).join(', ')}.${r.best ? ` Penjualan terbaik: ${esc(r.best.n)}, ${rp(r.best.p)}.` : ''}</p>
      <p style="margin-top:10px">Besok ${dayName(r.day + 1)}${nx.id ? `: <b>${nx.n}</b>. ${nx.main}` : ', hari biasa.'}</p><div class="row e"><button class="b p" data-a="nx" id="nextday">Hari berikutnya</button></div>`, { nx: () => { closeModal(); G.s.reported = 0; nextDay(); expireOrders(); mode(); greet(); if (CFG.autosave !== 'mati') Store.save('auto'); } });
  }; show();
});

// ---------- Panel sistem ----------
PANELS.jeda = {
  title: 'Menu', html: () => `<div class="mbtn" style="margin:auto;width:min(420px,100%)"><button class="b p" data-a="close">${ic('play')}<span>Lanjut bermain</span></button><button class="b" data-a="panel:simpan">${ic('save')}<span>Save/Load</span></button><button class="b" data-a="panel:atur">${ic('gear')}<span>Settings</span></button><button class="b" data-a="panel:panduan">${ic('help')}<span>Panduan bermain</span></button>${G.s.open ? `<button class="b" data-a="shut">${ic('shop')}<span>Tutup toko lebih awal<small>Langsung ke laporan harian</small></span></button>` : ''}<button class="b" data-a="exit">${ic('x')}<span>Kembali ke menu utama<small>Permainan disimpan dulu</small></span></button></div>`,
  on: { shut: () => { closePanel(); closeShop(); }, exit: async () => { closePanel(true); await Store.save('auto'); G.playing = false; resetNpcs(); showMenu(); } },
};
PANELS.panduan = {
  title: 'Panduan bermain', html: () => `<h3>Alur sehari</h3><p>Sebelum toko buka, waktu berhenti. Cetak kartu, buka paket, isi rak, dan susun dek dengan tenang. Setelah buka, toko berjalan pukul 08.00 sampai 22.00. Waktu berhenti selama kamu membuka panel atau bertarung.</p>
    <h3 style="margin-top:14px">Harga</h3><p>Harga pasar bergantung pada tier, lapisan, tren elemen, dan jumlah yang baru kamu jual. Di atas 120% pasar banyak pelanggan mundur. Di bawah 92% reputasi naik lebih cepat.</p>
    <h3 style="margin-top:14px">Siapa yang datang</h3>${Object.values(TYPES).map(t => { const h = t.h.indexOf(Math.max(...t.h)); return `<p><b>${t.n}.</b> Ramai ${['pagi', 'siang', 'sore', 'malam'][h]}, belanja ${rpShort(t.bud[0])} sampai ${rpShort(t.bud[1])}.</p>`; }).join('')}
    <h3 style="margin-top:14px">Duel</h3><p>Tiap ronde pilih Serang, Kemampuan, Bertahan, atau Ganti. Kartu dengan SPD lebih tinggi bertindak lebih dulu. Serangan dengan elemen yang menjadi kelemahan lawan memberi kerusakan 1,5 kali, sedangkan elemen yang sama hanya 0,75 kali. Energi bertambah 1 tiap ronde, dan Bertahan menambah 1 lagi.</p>
    <h3 style="margin-top:14px">Sifat lemah</h3>${Object.values(FLAWS).map(([n, d]) => `<p><b>${n}.</b> ${d}</p>`).join('')}<h3 style="margin-top:14px">Akhir pekan</h3><p>Jumat adalah Malam Duel, Sabtu Turnamen Kartu, dan Minggu Pameran Kolektor. Ikuti dari panel Acara.</p>`,
};
const sg = (k, l) => `<div class="seg">${l.map(([v, n]) => `<button data-a="cfg:${k}:${v}" aria-pressed="${CFG[k] === v}">${n}</button>`).join('')}</div>`;
PANELS.atur = {
  title: 'Settings', html: () => `<div style="max-width:640px;margin:auto"><label class="f"><span>Kualitas grafis</span>${sg('quality', [['rendah', 'Rendah'], ['sedang', 'Sedang'], ['tinggi', 'Tinggi']])}<small class="mut">Rendah untuk HP yang tersendat. Tinggi menyalakan bayangan.</small></label><label class="f"><span>Efek visual</span>${sg('fx', [['mati', 'Mati'], ['sedikit', 'Sedikit'], ['penuh', 'Penuh']])}<small class="mut">Partikel duel, guncangan kamera, dan kilau foil.</small></label><label class="f"><span>Volume musik <b id="s-m">${CFG.music}</b></span><input type="range" id="r-m" min="0" max="100" value="${CFG.music}"></label><label class="f"><span>Volume efek suara <b id="s-s">${CFG.sfx}</b></span><input type="range" id="r-s" min="0" max="100" value="${CFG.sfx}"></label><label class="f"><span>Autosave</span>${sg('autosave', [['mati', 'Mati'], ['hari', 'Tiap hari'], ['menit', 'Tiap menit']])}</label><div class="row"><button class="b" data-a="full">${ic('full')} Layar penuh</button>${G.playing ? '<button class="b" data-a="cam">Kamera ke posisi awal</button>' : ''}</div><p class="mut" style="margin-top:14px">Penyimpanan: ${Store.storageMode()}.${Store.storageMode() === 'memori' ? ' Browser memblokir penyimpanan, jadi pakai kode simpanan di Save/Load.' : ''}</p></div>`,
  after: b => { for (const [r, k, o] of [['#r-m', 'music', '#s-m'], ['#r-s', 'sfx', '#s-s']]) { const e = b.querySelector(r); e.oninput = () => { CFG[k] = +e.value; b.querySelector(o).textContent = e.value; Au.vol(); }; e.onchange = () => { Store.saveCfg(); play('coin'); }; } },
  on: { cfg: (k, v) => { CFG[k] = v; Store.saveCfg(); renderPanel(); }, cam: () => { resetCam(); closePanel(); }, full: async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen(); await screen.orientation?.lock?.('landscape').catch(() => { }); } } catch { toast('Layar penuh tidak diizinkan di sini.', 'bad'); } } },
};
let slots = {};
PANELS.simpan = {
  title: 'Save/Load', html: () => `${Store.SLOTS.map(k => { const x = slots[k], s = x?.s; return `<div class="it"><div class="tx"><h3>${Store.slotName(k)}</h3><p class="mut">${s ? `${esc(s.shop)}, hari ${s.day}, ${rp(s.money)}. Disimpan ${new Date(x.at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}` : 'Kosong'}</p></div>${G.playing ? `<button class="b s p" data-a="save:${k}">Simpan</button>` : ''}${s ? `<button class="b s t" data-a="load:${k}">Muat</button><button class="b s" data-a="del:${k}">Hapus</button>` : ''}</div>`; }).join('')}
    <h3 style="margin:18px 0 6px">Pindah perangkat atau akun</h3><p class="mut" style="margin-bottom:8px">Salin kode ini, lalu tempel di perangkat lain untuk melanjutkan permainan yang sama.</p><textarea id="code" rows="3" placeholder="Tempel kode simpanan di sini" aria-label="Kode simpanan"></textarea><div class="row" style="margin-top:8px">${G.playing || last ? `<button class="b" data-a="exp">Buat dan salin kode</button>${dl ? '<button class="b" data-a="down">Unduh berkas</button>' : ''}` : ''}<button class="b t" data-a="imp">Muat dari kode</button><label class="b" style="cursor:pointer">Muat dari berkas<input type="file" id="imp-f" accept=".txt,.json,text/plain" hidden></label></div>`,
  after: b => { b.querySelector('#imp-f').onchange = async e => { const f = e.target.files[0]; if (f) { $('#code').value = await f.text(); PANELS.simpan.on.imp(); } }; if (!PANELS.simpan.fresh) { PANELS.simpan.fresh = 1; Store.listSlots().then(s => { slots = s; if (current()?.id === 'simpan') renderPanel(); }); } }, close: () => { PANELS.simpan.fresh = 0; if (!G.playing) showMenu(); },
  on: {
    save: k => { const go = async () => { if (await Store.save(k)) { play('good'); toast(`Tersimpan di ${Store.slotName(k)}.`, 'plus'); } slots = await Store.listSlots(); renderPanel(); }; if (slots[k] && k !== 'auto') confirmBox('Timpa simpanan?', `${Store.slotName(k)} berisi ${esc(slots[k].s.shop)}, hari ${slots[k].s.day}.`, 'Timpa', go, 1); else go(); },
    load: k => { const go = async () => { const x = await Store.readSlot(k); try { const s = Store.migrate(x.s); PANELS.simpan.fresh = 0; const c = PANELS.simpan.close; PANELS.simpan.close = null; closePanel(true); PANELS.simpan.close = c; enter(s, k); toast('Permainan dimuat.', 'plus'); } catch (e) { toast(esc(e.message), 'bad'); } }; if (G.playing) confirmBox('Muat simpanan ini?', 'Kemajuan yang belum disimpan akan hilang.', 'Muat', go, 1); else go(); },
    del: k => confirmBox('Hapus simpanan?', `${Store.slotName(k)} tidak bisa dikembalikan.`, 'Hapus', async () => { await Store.removeSlot(k); slots = await Store.listSlots(); renderPanel(); }, 1),
    exp: async () => { const t = Store.exportCode(G.playing ? G.s : last.s); $('#code').value = t; $('#code').select(); try { await navigator.clipboard.writeText(t); toast('Kode disalin.', 'plus'); } catch { toast('Kode sudah dipilih. Salin secara manual.'); } },
    down: async () => { try { await dl(`kedai-kartu-hari-${(G.playing ? G.s : last.s).day}.txt`, Store.exportCode(G.playing ? G.s : last.s)); } catch { toast('Unduhan dibatalkan.'); } },
    imp: () => { try { const s = Store.importCode($('#code').value); confirmBox('Muat kode ini?', `${esc(s.shop)}, hari ${s.day}, ${rp(s.money)}. Autosave akan memakai permainan ini.`, 'Muat', async () => { const c = PANELS.simpan.close; PANELS.simpan.close = null; closePanel(true); PANELS.simpan.close = c; PANELS.simpan.fresh = 0; enter(s, 'auto'); await Store.save('auto'); }); } catch (e) { toast(esc(e.message), 'bad'); } },
  },
};

// ---------- Putaran utama ----------
let t0 = 0, acc = 0, hud = 0;
function loop(t) {
  requestAnimationFrame(loop); const dt = Math.min(0.1, (t - t0) / 1000 || 0); t0 = t;
  if (G.playing) { if (!G.panel && !G.duel) { tick(dt); G.s.playSec += dt; } if ((hud += dt) > 0.1) { hud = 0; updateHud(); } updateLabels(); updateTutorial(dt); if (CFG.autosave === 'menit' && !G.duel && (acc += dt) > 60) { acc = 0; Store.save('auto'); } }
  // Panel penuh menutupi dunia 3D, jadi tidak perlu digambar tiap bingkai.
  if (!current() || G.duel) render(dt, !G.playing);
}
const quick = () => { if (G.playing && CFG.autosave !== 'mati') Store.save('auto'); };
document.addEventListener('visibilitychange', () => { if (document.hidden) quick(); }); addEventListener('pagehide', quick);
addEventListener('resize', resize); addEventListener('pointerdown', Au.unlock, true); addEventListener('keydown', Au.unlock, true);
addEventListener('contextmenu', e => { if (!/INPUT|TEXTAREA/.test(e.target.tagName)) e.preventDefault(); });

async function setupDownload() {
  try { if (self.claude?.use) { const d = await claude.use('downloads'); if (d) dl = (filename, data) => d.save({ filename, data }); return; } } catch { return; }
  if (self.top === self) dl = async (n, t) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/plain' })); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
}
(async () => {
  wire(); await Promise.all([Store.initStorage(), Promise.race([Promise.all(['24px "Lilita One"', '600 16px Nunito', '800 16px Nunito'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 3000))])]);
  G.s = newState(); if (!initWorld($('#gl'))) toast('Perangkat ini tidak mendukung WebGL. Game tetap bisa dimainkan tanpa tampilan 3D.', 'bad');
  await showMenu(); requestAnimationFrame(loop); setupDownload(); self.__game = { G, NPC, W, Store };
})();
