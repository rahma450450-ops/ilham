// Pohon: pemindaian batang + tajuk, animasi rebah, tabrakan, dan peletakan kayu di tanah
import { world, system, BlockVolume, BlockPermutation, BlockTypes, ItemStack, MolangVariableMap } from "@minecraft/server";
import { LOGS, LEAVES } from "./data.js";

const MC = "minecraft:", D2R = Math.PI / 180, POTONG = 0.375; // tinggi tunggul dalam blok
const PASS = /(^|:|_)(air|water|lava|flowing_water|flowing_lava|fire|soul_fire|snow_layer|vine|vines|web|sapling|torch|rail|tripwire|trip_wire|roots|sprouts|fungus|carpet|button|lever|wheat|carrots|potatoes|beetroot|reeds|bush|flower|tulip|orchid|allium|bluet|daisy|cornflower|lily_of_the_valley|dandelion|poppy|fern|short_grass|tallgrass|tall_grass|seagrass|kelp|lichen|petals|litter|sunflower|lilac|rose_bush|peony|wither_rose|torchflower|propagule|redstone_wire|wildflowers|eyeblossom|waterlily|brown_mushroom|red_mushroom|light_block(_\d+)?|structure_void|bubble_column|double_plant|crop|melon_stem|pumpkin_stem|dripleaf_stem|hanging_roots|sugar_cane|dry_grass|firefly_bush|cocoa|moss_carpet|hanging_moss)$/;
const memo = new Map();
const lewat = (id) => { let r = memo.get(id); if (r === undefined) memo.set(id, r = PASS.test(id)); return r; };
const jenisLog = (id) => LOGS.findIndex((n) => id === `${MC}${n}_log`);
export const isDaun = (id) => /leaves/.test(id);
export const isKayu = (id) => /(_log|_wood|_stem|_hyphae)$/.test(id) && !/(mushroom|melon|pumpkin|dripleaf)/.test(id);
export const warnaDaun = (id) => (LEAVES[id.slice(MC.length)] ?? [0, 0.3, 0.5, 0.14]).slice(1);
export const ARAH = [{ x: 1, z: 0, yaw: -90, n: "Timur" }, { x: -1, z: 0, yaw: 90, n: "Barat" }, { x: 0, z: 1, yaw: 0, n: "Selatan" }, { x: 0, z: -1, yaw: 180, n: "Utara" }];
export const arahPandang = (v) => (Math.abs(v.x) > Math.abs(v.z) ? (v.x > 0 ? 0 : 1) : v.z > 0 ? 2 : 3);
const K = (x, y, z) => `${x},${y},${z}`;
export const ambil = (dim, x, y, z) => { try { return dim.getBlock({ x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) }); } catch { return undefined; } };
/** padat = menahan kayu; blok yang belum termuat dianggap padat supaya kayu tidak hilang */
const padat = (b) => { if (!b) return true; const id = b.typeId; return !(lewat(id) || (isDaun(id) && !b.permutation.getState("persistent_bit"))); };
const kosongkan = (b) => b.setType(b.isWaterlogged ? "water" : "air");
export const partikel = (dim, id, p, m) => { try { dim.spawnParticle(id, p, m); } catch { /* chunk belum dimuat */ } };
let tipe;
const daftar = () => tipe ??= { log: LOGS.map((n) => `${MC}${n}_log`).filter((n) => BlockTypes.get(n)), daun: Object.keys(LEAVES).map((n) => MC + n).filter((n) => BlockTypes.get(n)) };

/** Irisan batang setinggi blok yang digergaji (pohon 1x1, 2x2, ...). */
export function irisan(dim, b) {
  const id = b.typeId, out = [], seen = new Set([K(b.x, b.y, b.z)]), q = [b];
  while (q.length && out.length < 10) {
    const c = q.shift(); out.push({ x: c.x, y: c.y, z: c.z });
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = K(c.x + dx, c.y, c.z + dz); if (seen.has(k)) continue; seen.add(k);
      const n = ambil(dim, c.x + dx, c.y, c.z + dz); if (n?.typeId === id && n.permutation.getState("pillar_axis") === "y") q.push(n);
    }
  }
  return out;
}
/** Pindai pohon di atas titik potong. Hasil null bila bukan pohon (tanpa tajuk alami), mis. tiang rumah. */
export function pindai(dim, b) {
  const jenis = jenisLog(b.typeId); if (jenis < 0 || b.permutation.getState("pillar_axis") !== "y") return null;
  const alas = irisan(dim, b); if (alas.length > 9) return null;
  const R = 11, top = Math.min(b.y + 46, dim.heightRange.max - 1);
  const vol = new BlockVolume({ x: b.x - R, y: b.y, z: b.z - R }, { x: b.x + R, y: top, z: b.z + R });
  const cari = (t) => { const s = new Map(); if (t.length) for (const p of dim.getBlocks(vol, { includeTypes: t }, true).getBlockLocationIterator()) s.set(K(p.x, p.y, p.z), { x: p.x, y: p.y, z: p.z }); return s; };
  const sama = cari([b.typeId]), lain = cari(daftar().log.filter((t) => t !== b.typeId)), daun = cari(daftar().daun);
  // batang lain yang berdiri sendiri di ketinggian potong ikut berebut dahan, supaya pohon tetangga tidak ikut tumbang
  const milik = new Map(), q = []; for (const c of alas) { milik.set(K(c.x, c.y, c.z), 1); q.push(c); }
  for (const [k, c] of sama) if (c.y === b.y && !milik.has(k)) { milik.set(k, 2); q.push(c); }
  for (let i = 0; i < q.length; i++) {
    const c = q[i], o = milik.get(K(c.x, c.y, c.z));
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const k = K(c.x + dx, c.y + dy, c.z + dz), n = sama.get(k); if (n && !milik.has(k)) { milik.set(k, o); q.push(n); }
    }
  }
  const logs = q.filter((c) => c.y > b.y && milik.get(K(c.x, c.y, c.z)) === 1);
  // daun: dibagi ke batang terdekat
  const own = new Map(), dq = []; const seed = (c, o) => { own.set(K(c.x, c.y, c.z), o); dq.push({ ...c, o, d: 0 }); };
  for (const c of [...alas, ...logs]) seed(c, 1);
  for (const [k, c] of sama) if (!own.has(k)) seed(c, 2);
  for (const c of lain.values()) seed(c, 2);
  const daunKu = [];
  for (let i = 0; i < dq.length; i++) {
    const c = dq[i]; if (c.d >= 7) continue;
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      const k = K(c.x + dx, c.y + dy, c.z + dz), n = daun.get(k); if (!n || own.has(k)) continue;
      own.set(k, c.o); dq.push({ ...n, o: c.o, d: c.d + 1 }); if (c.o === 1) daunKu.push(n);
    }
  }
  const leaves = [];
  for (const c of daunKu) { const p = dim.getBlock(c)?.permutation; if (p && !p.getState("persistent_bit")) leaves.push({ ...c, id: p.type.id, p }); }
  if (leaves.length < 4) return null;
  return { jenis, id: b.typeId, y: b.y, alas, logs, leaves, tinggi: Math.max(b.y, ...logs.map((c) => c.y)) - b.y + 1 };
}

/** Kelompokkan sel ke potongan 6x6x6 -> satu entitas per potongan. */
function potongan(cells, org) {
  if (!cells.length) return [];
  const mn = ["x", "y", "z"].map((a) => Math.min(...cells.map((c) => c[a]))), m = new Map();
  for (const c of cells) {
    const i = c.x - mn[0], j = c.y - mn[1], k = c.z - mn[2], a = [i, j, k].map((v) => Math.floor(v / 6)), key = a.join();
    let g = m.get(key); if (!g) m.set(key, g = { b: new Array(12).fill(0), n: 0, o: a.map((v, t) => mn[t] + v * 6 - org[t]) });
    const n = i % 6 + 6 * (j % 6) + 36 * (k % 6); g.b[Math.floor(n / 18)] |= 1 << (n % 18); g.n++;
  }
  return [...m.values()];
}
const jatuhan = (id) => { const n = id.slice(MC.length).replace("_leaves", ""); return /poplar/.test(n) ? "poplar_sapling" : n === "mangrove" ? "mangrove_propagule" : /azalea/.test(n) ? (n.includes("flowered") ? "flowering_azalea" : "azalea") : `${n}_sapling`; };
const jatuhkan = (dim, id, n, p) => { try { dim.spawnItem(new ItemStack(id, n), p); } catch { /* item tidak ada di versi ini */ } };
export function rontok(dim, id, p) {
  const r = Math.random(); if (r < 0.05) jatuhkan(dim, MC + jatuhan(id), 1, p); else if (r < 0.08) jatuhkan(dim, "minecraft:stick", 1, p); else if (r < 0.086 && /[:_]oak_leaves/.test(id)) jatuhkan(dim, "minecraft:apple", 1, p);
}

/** Tumbangkan pohon hasil pindai() ke arah a (0..3). Mengembalikan Promise yang selesai setelah kayu tergeletak. */
export async function tumbang(dim, t, a) {
  const d = ARAH[a], ax = t.alas.map((c) => c.x), az = t.alas.map((c) => c.z);
  const org = [d.x > 0 ? Math.max(...ax) + 1 : Math.min(...ax), t.y, d.z > 0 ? Math.max(...az) + 1 : Math.min(...az)];
  const engsel = { x: org[0], y: t.y + POTONG, z: org[2] }, L = t.tinggi, mid = { x: Math.min(...ax) + (Math.max(...ax) - Math.min(...ax) + 1) / 2, y: engsel.y, z: Math.min(...az) + (Math.max(...az) - Math.min(...az) + 1) / 2 };
  // ---- entitas visual ----
  const ents = [], spawn = (g, jenis, pangkal) => {
    try {
      const e = dim.spawnEntity("ilham:pohon", engsel), s = (k, v) => e.setProperty("ilham:" + k, v); ents.push(e);
      g.b.forEach((v, i) => s("b" + i, v)); s("ox", g.o[0]); s("oy", g.o[1]); s("oz", g.o[2]); s("jenis", jenis); s("arah", a); if (pangkal) s("pangkal", true);
    } catch (e) { console.warn("[senso] visual pohon: " + e); }
  };
  for (const g of potongan(t.alas, org)) spawn(g, t.jenis, true);
  for (const g of potongan(t.logs, org)) spawn(g, t.jenis);
  const per = new Map(); for (const c of t.leaves) { const i = LEAVES[c.id.slice(MC.length)][0]; per.has(i) ? per.get(i).push(c) : per.set(i, [c]); }
  const lg = []; for (const [i, cs] of per) for (const g of potongan(cs, org)) lg.push([g, i]);
  lg.sort((p, q) => q[0].n - p[0].n).slice(0, 40).forEach(([g, i]) => spawn(g, i));
  await system.waitTicks(2); // beri waktu klien menampilkan pohon tiruan sebelum blok aslinya hilang
  for (const c of [...t.logs, ...t.leaves]) { const b = ambil(dim, c.x, c.y, c.z); if (b) kosongkan(b); }
  const tung = BlockPermutation.resolve("ilham:tunggul", { "ilham:jenis": t.jenis });
  for (const c of t.alas) ambil(dim, c.x, c.y, c.z)?.setPermutation(tung);
  // ---- fisika rebah: batang berputar di engsel ----
  const rel = (c, y0 = 0.5) => ({ s: (c.x + 0.5 - org[0]) * d.x + (c.z + 0.5 - org[2]) * d.z, h: c.y + y0 - engsel.y, l: d.x ? c.z + 0.5 : c.x + 0.5 });
  const dunia = (s, h, l) => (d.x ? { x: org[0] + s * d.x, y: engsel.y + h, z: l } : { x: l, y: engsel.y + h, z: org[2] + s * d.z });
  const putar = (r, th) => { const c = Math.cos(th * D2R), n = Math.sin(th * D2R); return { s: r.s * c + r.h * n, h: r.h * c - r.s * n, l: r.l }; };
  // dahan (di luar batang utama) boleh patah di tanah, tapi tetap tertahan bangunan
  const x0 = Math.min(...ax) - 1, x1 = Math.max(...ax) + 1, z0 = Math.min(...az) - 1, z1 = Math.max(...az) + 1, dahan = (c) => c.x < x0 || c.x > x1 || c.z < z0 || c.z > z1;
  const kayu = [...t.alas.map((c) => rel(c, 0.69)), ...t.logs.map((c) => ({ ...rel(c), dahan: dahan(c) }))]; // potongan pangkal: pusatnya di 11/16
  const uji = kayu.filter((_, i) => kayu.length <= 90 || i % Math.ceil(kayu.length / 90) === 0);
  const stump = new Set(t.alas.map((c) => K(c.x, c.y, c.z)));
  const kena = (th) => { const c = Math.cos(th * D2R), n = Math.sin(th * D2R);
    for (const r of uji) { const p = putar(r, th), w = dunia(p.s + 0.44 * c, p.h - 0.44 * n, p.l); if (stump.has(K(Math.floor(w.x), Math.floor(w.y), Math.floor(w.z)))) continue; const b = ambil(dim, w.x, w.y, w.z);
      if (padat(b)) { if (r.dahan && w.y < t.y) continue; return true; } if (b && isDaun(b.typeId)) { partikel(dim, "ilham:daun", w, warna(...warnaDaun(b.typeId))); kosongkan(b); } } return false; };
  const [cr, cg, cb] = LEAVES[t.leaves[0].id.slice(MC.length)].slice(1), wd = warna(cr, cg, cb), luka = new Set(), g = 1.5 * 14 / Math.max(L, 3), dt = 0.05;
  dim.playSound("ilham.pohon.retak", mid, { volume: 1, pitch: Math.max(0.75, 1.15 - L * 0.012) });
  for (const p of dim.getPlayers({ location: mid, maxDistance: L + 12 })) p.onScreenDisplay.setActionBar(`§c§lAWAS KI'! §r§ePohon tumbang ke ${d.n}`);
  let th = 0.6, w = 0, tk = 0;
  while (th < 96 && tk < 400) {
    w += g * Math.sin(th * D2R) * dt; w *= 0.996; const nx = Math.min(96, th + w * dt / D2R);
    if (kena(nx)) { let lo = th, hi = nx; for (let i = 0; i < 4; i++) { const m = (lo + hi) / 2; kena(m) ? hi = m : lo = m; } th = lo; break; }
    th = nx; for (const e of ents) if (e.isValid) e.setProperty("ilham:sudut", th);
    if (tk % 4 === 0) { const c = t.leaves[Math.floor(Math.random() * t.leaves.length)], p = putar(rel(c), th); partikel(dim, "ilham:daun", dunia(p.s, p.h, p.l), wd); }
    if (th > 35) timpa(dim, engsel, d, mid, L, th, luka);
    tk++; await system.waitTicks(1);
  }
  for (const e of ents) if (e.isValid) e.setProperty("ilham:sudut", th);
  timpa(dim, engsel, d, mid, L, th, luka, true);
  // ---- cari tempat jatuh tiap batang ----
  const tc = th > 80 ? 90 : th, axis = tc > 30 ? (d.x ? "x" : "z") : "y", isi = new Set(), taruh = []; let turun = 0;
  const urut = kayu.map((r) => putar(r, tc)).sort((p, q) => p.h - q.h || p.s - q.s);
  const bebas = (x, y, z) => !isi.has(K(x, y, z)) && !padat(ambil(dim, x, y, z));
  for (const p of urut) {
    const o = dunia(p.s, p.h, p.l), x = Math.floor(o.x), z = Math.floor(o.z), y0 = Math.floor(o.y + 0.01); let y = y0, n = 0;
    while (n++ < 24 && !bebas(x, y, z)) y++;
    if (!bebas(x, y, z)) { jatuhkan(dim, t.id, 1, { x: mid.x, y: mid.y + 0.5, z: mid.z }); continue; } // tidak ada ruang: jadi item, kayu tidak hilang
    for (n = 0; n < 90 && bebas(x, y - 1, z); n++) { const air = /water/.test(ambil(dim, x, y, z).typeId); if (air) break; y--; } // kayu mengapung di permukaan air
    isi.add(K(x, y, z)); taruh.push([x, y, z]); turun += o.y - 0.5 - y;
  }
  turun = Math.max(0, turun / Math.max(1, taruh.length));
  const nt = Math.min(14, Math.ceil(Math.sqrt(2 * turun / 22) * 20)); for (let i = 1; i <= nt; i++) { const v = Math.min(64, turun * (i / nt) ** 2); for (const e of ents) if (e.isValid) e.setProperty("ilham:turun", v); await system.waitTicks(1); }
  // ---- hantaman ----
  const tengah = dunia(L * 0.5 * Math.sin(th * D2R), L * 0.5 * Math.cos(th * D2R) - turun, d.x ? mid.z : mid.x);
  dim.playSound("ilham.pohon.roboh", tengah, { volume: Math.min(2, 0.8 + L * 0.05), pitch: Math.max(0.7, 1.12 - L * 0.014) });
  for (const p of dim.getPlayers({ location: tengah, maxDistance: 14 + L })) { const j = Math.hypot(p.location.x - tengah.x, p.location.z - tengah.z); try { p.runCommand(`camerashake add @s ${Math.max(0.06, 0.05 * Math.min(L, 14) * (1 - j / (15 + L))).toFixed(2)} 0.45 positional`); } catch { /* abaikan */ } }
  const perm = BlockPermutation.resolve(t.id, { pillar_axis: axis });
  for (const [x, y, z] of taruh) { const b = ambil(dim, x, y, z); if (b) b.setPermutation(perm); else jatuhkan(dim, t.id, 1, { x: mid.x, y: mid.y + 0.5, z: mid.z }); if ((x + y + z) % 2 === 0) partikel(dim, "ilham:debu", { x: x + 0.5, y: y + 0.15, z: z + 0.5 }, warna(0.62, 0.54, 0.42)); }
  // tajuk ikut rebah: daun yang muat tetap menempel, sisanya hancur
  const geser = Math.round(turun); let np = 0;
  for (const c of t.leaves) {
    const p = putar(rel(c), tc), o = dunia(p.s, p.h, p.l), x = Math.floor(o.x), y = Math.floor(o.y + 0.01) - geser, z = Math.floor(o.z), b = ambil(dim, x, y, z);
    if (b?.isAir && !isi.has(K(x, y, z)) && Math.random() > 0.12) b.setPermutation(c.p);
    else { const q = { x: o.x, y: Math.max(o.y - turun, tengah.y - 0.4), z: o.z }; if (np++ < 40) partikel(dim, "ilham:daun", q, wd); rontok(dim, c.id, q); }
  }
  await system.waitTicks(2); for (const e of ents) if (e.isValid) e.remove();
  return { sudut: th, kayu: taruh.length };
}
export function warna(r, g, b) { const m = new MolangVariableMap(); m.setFloat("variable.cr", r); m.setFloat("variable.cg", g); m.setFloat("variable.cb", b); return m; }
/** makhluk di jalur batang kena hantam */
function timpa(dim, e, d, mid, L, th, luka, akhir) {
  const n = Math.sin(th * D2R), c = Math.cos(th * D2R);
  for (const m of dim.getEntities({ location: mid, maxDistance: L + 3, excludeFamilies: ["inanimate", "ilham_senso"], excludeTypes: ["minecraft:item", "minecraft:xp_orb"] })) {
    if (luka.has(m.id)) continue; const p = m.location, s = (p.x - e.x) * d.x + (p.z - e.z) * d.z, l = d.x ? p.z - mid.z : p.x - mid.x, h = p.y + 1 - e.y; if (s < 0.2 || Math.abs(l) > 1.2) continue;
    const u = s * n + h * c; if (u < 0 || u > L + 0.5) continue; const jarak = h * n - s * c; // jarak tegak lurus ke batang
    if (jarak < (akhir ? -2 : -1) || jarak > 1.3) continue;
    luka.add(m.id); try { m.applyDamage(Math.min(24, 5 + L)); m.applyKnockback({ x: (d.x ? 0 : Math.sign(l) || 1) * 0.7, z: (d.x ? Math.sign(l) || 1 : 0) * 0.7 }, 0.25); } catch { /* tidak bisa dilukai */ }
  }
}
// bersihkan sisa visual bila dunia ditutup saat pohon sedang jatuh
world.afterEvents.entityLoad.subscribe(({ entity: e }) => { if (e.isValid && (e.typeId === "ilham:pohon" || e.typeId === "ilham:takik")) e.remove(); });
