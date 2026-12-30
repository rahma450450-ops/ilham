// Senso Sulawesi Selatan: kendali gergaji mesin
import { world, system, ItemStack, GameMode } from "@minecraft/server";
import { BBM } from "./data.js";
import { ARAH, ambil, arahPandang, isDaun, isKayu, partikel, pindai, rontok, tumbang, warna, warnaDaun } from "./pohon.js";

const OFF = "ilham:senso", ON = "ilham:senso_on", SERBUK = [0.80, 0.62, 0.38];
const sesi = new Map(), takik = new Map(); let now = 0;
const S = (p) => { let s = sesi.get(p.id); if (!s) sesi.set(p.id, s = { pakai: false, gas: 0, start: 0, jaga: 0, pakaiBbm: 0, bunyi: "", next: 0, hud: 0, anim: 0, pegang: "" }); return s; };
const tas = (p) => p.getComponent("minecraft:inventory")?.container;
const tangan = (p) => tas(p)?.getItem(p.selectedSlotIndex);
const kreatif = (p) => p.getGameMode() === GameMode.Creative;
const boleh = (p) => { const m = p.getGameMode(); return m === GameMode.Creative || m === GameMode.Survival; };
const layar = (p, t) => p.onScreenDisplay.setActionBar(t);
const dur = (i) => i.getComponent("minecraft:durability");
const persen = (i) => Math.round(100 * (1 - dur(i).damage / BBM));

function ganti(c, slot, id) {
  const a = c.getItem(slot), b = new ItemStack(id); dur(b).damage = dur(a).damage; if (a.nameTag) b.nameTag = a.nameTag; c.setItem(slot, b);
}
/** tulis pemakaian bensin ke item; jangan saat gas ditekan karena mengubah item membatalkan pemakaian */
function catat(p, s) {
  const n = Math.floor(s.pakaiBbm); if (n < 1) return; s.pakaiBbm -= n; if (kreatif(p)) return;
  const c = tas(p), i = c?.getItem(p.selectedSlotIndex); if (i?.typeId !== ON) return; const d = dur(i); d.damage = Math.min(BBM - 1, d.damage + n); c.setItem(p.selectedSlotIndex, i);
}
const habis = (p, s, i) => !kreatif(p) && dur(i).damage + s.pakaiBbm >= BBM - 1;
function matikan(p, s, pesan) {
  catat(p, s); const c = tas(p), slot = p.selectedSlotIndex; if (c?.getItem(slot)?.typeId === ON) ganti(c, slot, OFF);
  s.pakai = false; s.gas = 0; s.bunyi = ""; s.jaga = now + 15; p.dimension.playSound("ilham.senso.mati", p.location); if (pesan) layar(p, pesan);
}
function tarik(p, s, i) {
  if (s.start || now < s.jaga) { if (!s.start) s.jaga = now + 8; return; }
  if (!kreatif(p) && dur(i).damage >= BBM - 1) { s.jaga = now + 16; p.dimension.playSound("ilham.senso.tarik", p.location); return layar(p, "§cBensin habis. §7Pegang Jerigen Bensin lalu pakai."); }
  s.start = now + 32; p.dimension.playSound("ilham.senso.hidup", p.location); layar(p, "§6Tarik tali...");
}
function isi(p) {
  const c = tas(p); let best = -1, dm = 0; for (let k = 0; k < c.size; k++) { const i = c.getItem(k); if ((i?.typeId === OFF || i?.typeId === ON) && dur(i).damage > dm) { best = k; dm = dur(i).damage; } }
  if (best < 0) return layar(p, "§7Tidak ada senso yang perlu diisi.");
  const i = c.getItem(best); dur(i).damage = 0; c.setItem(best, i); p.dimension.playSound("bucket.empty_water", p.location, { pitch: 1.3 }); layar(p, "§aTangki penuh.");
  if (!kreatif(p)) { const j = tangan(p); if (j.amount > 1) { j.amount--; c.setItem(p.selectedSlotIndex, j); } else c.setItem(p.selectedSlotIndex, undefined); }
}
world.afterEvents.itemUse.subscribe(({ source: p, itemStack: i }) => {
  if (i.typeId === OFF) tarik(p, S(p), i); else if (i.typeId === "ilham:jerigen") isi(p);
});
world.afterEvents.itemStartUse.subscribe(({ source: p, itemStack: i }) => {
  if (i.typeId !== ON) return; const s = S(p);
  if (p.isSneaking && !kayuDepan(p)) return void system.run(() => matikan(p, s, "§7Mesin mati."));
  s.pakai = true;
});
const lepas = ({ source: p }) => { const s = sesi.get(p.id); if (s) s.pakai = false; };
world.afterEvents.itemStopUse.subscribe(lepas); world.afterEvents.itemReleaseUse.subscribe(lepas); world.afterEvents.itemCompleteUse.subscribe(lepas);
// tahan-hancurkan (klik kiri / tekan lama di HP) juga menarik gas
world.afterEvents.playerSwingStart.subscribe(({ player: p, heldItemStack: i }) => { if (i?.typeId === ON) S(p).gas = now + 9; });
world.afterEvents.playerLeave.subscribe(({ playerId }) => sesi.delete(playerId));
// kayu hanya terpotong lewat gergajian, bukan pukulan item
world.beforeEvents.playerBreakBlock.subscribe((e) => { const t = e.itemStack?.typeId; if ((t === ON || t === OFF) && isKayu(e.block.typeId)) e.cancel = true; });

const bidik = (p) => { try { return p.getBlockFromViewDirection({ maxDistance: 4.6, includeLiquidBlocks: false, includePassableBlocks: false }); } catch { return undefined; } };
const kayuDepan = (p) => { const b = bidik(p)?.block; return b && (isKayu(b.typeId) || isDaun(b.typeId) || b.typeId === "ilham:tunggul"); };

/** satu garis potong; kemajuan bertahan walau gas dilepas */
function mulai(p, b) {
  const dim = p.dimension, tunggul = b.typeId === "ilham:tunggul", pohon = tunggul ? null : pindai(dim, b), a = arahPandang(p.getViewDirection()), d = ARAH[a];
  const sel = pohon?.alas ?? [{ x: b.x, y: b.y, z: b.z }], axis = tunggul ? "y" : b.permutation.getState("pillar_axis") ?? "y", xs = sel.map((c) => c.x), zs = sel.map((c) => c.z), x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, z0 = Math.min(...zs), z1 = Math.max(...zs) + 1;
  const tegak = axis !== "y", pos = tegak ? { x: b.x + 0.5, y: b.y + 1.01, z: b.z + 0.5 } : { x: d.x > 0 ? x0 - 0.01 : d.x < 0 ? x1 + 0.01 : (x0 + x1) / 2, y: b.y + (pohon ? 0.375 : tunggul ? 0.2 : 0.5), z: d.z > 0 ? z0 - 0.01 : d.z < 0 ? z1 + 0.01 : (z0 + z1) / 2 };
  const n = sel.length, t = { dim, id: b.typeId, sel, a, pohon: !!pohon, tinggi: pohon?.tinggi ?? 0, tunggul, tegak, axis, pos, maju: 0, perlu: pohon ? 26 + 22 * n ** 0.8 : tunggul ? 16 : 20, pakai: now, lebar: tegak ? 1 : d.x ? z1 - z0 : x1 - x0, panjang: tegak ? 1 : d.x ? x1 - x0 : z1 - z0, selesai: false };
  try { const e = t.e = dim.spawnEntity("ilham:takik", pos); e.setProperty("ilham:yaw", tegak ? (axis === "x" ? -90 : 0) : d.yaw); e.setProperty("ilham:tegak", tegak); e.setProperty("ilham:lebar", Math.min(4, t.lebar)); e.setProperty("ilham:panjang", Math.min(4, t.panjang)); } catch { /* visual saja */ }
  for (const c of sel) takik.set(kunci(dim, c), t); return t;
}
const kunci = (dim, c) => `${dim.id}|${c.x},${c.y},${c.z}`;
function hapus(t) { for (const c of t.sel) takik.delete(kunci(t.dim, c)); if (t.e?.isValid) t.e.remove(); }
function gergaji(p, s, b) {
  let t = takik.get(kunci(p.dimension, b)); if (t && t.id !== b.typeId) { hapus(t); t = undefined; } t ??= mulai(p, b); if (t.selesai) return;
  t.maju++; t.pakai = now; const f = Math.min(1, t.maju / t.perlu), papan = p.isSneaking && !t.pohon && !t.tunggul;
  if (t.e?.isValid && t.maju % 2 === 0) t.e.setProperty("ilham:maju", f);
  if (t.maju % 2 === 0) { // serbuk menyembur dari celah potong ke arah operator
    const d = ARAH[t.a], q = t.tegak ? { x: t.pos.x, y: t.pos.y - f * 0.9, z: t.pos.z } : { x: t.pos.x + d.x * 0.03, y: t.pos.y, z: t.pos.z }, m = warna(...SERBUK), v = p.getViewDirection();
    if (t.tegak) { q.x -= v.x * 0.55; q.z -= v.z * 0.55; } m.setFloat("variable.dx", -v.x * 0.9 + v.z * 0.5); m.setFloat("variable.dy", 0.25); m.setFloat("variable.dz", -v.z * 0.9 - v.x * 0.5); partikel(p.dimension, "ilham:serbuk", q, m);
  }
  if (t.pohon && f > 0.7 && !t.retak) { t.retak = true; p.dimension.playSound("ilham.pohon.retak", t.pos, { volume: 0.6, pitch: 1.25 }); }
  if (t.maju % 3 === 0 || f === 1) { const n = Math.round(f * 12), bar = `§6${"█".repeat(n)}§8${"█".repeat(12 - n)}§r`; layar(p, t.pohon ? `${bar} §fTebang §7rebah ke §e${ARAH[t.a].n} §7±${t.tinggi} blok` : t.tunggul ? `${bar} §fBongkar tunggul` : papan ? `${bar} §fBelah papan` : `${bar} §fPotong kayu §8(jongkok: belah papan)`); }
  if (f < 1) return;
  t.selesai = true; const dim = p.dimension;
  if (t.pohon) {
    const c = ambil(dim, t.sel[0].x, t.sel[0].y, t.sel[0].z), h = c && c.typeId === t.id ? pindai(dim, c) : null; hapus(t);
    s.kunci = true; if (h) tumbang(dim, h, t.a).catch((e) => console.warn("[senso] " + e + e.stack)); return;
  }
  hapus(t); const q = { x: b.x + 0.5, y: b.y + 0.4, z: b.z + 0.5 }, id = b.typeId; b.setType(b.isWaterlogged ? "water" : "air"); partikel(dim, "ilham:debu", q, warna(...SERBUK));
  const drop = (i, n) => { try { dim.spawnItem(new ItemStack(i, n), q); } catch { /* tidak ada di versi ini */ } };
  if (t.tunggul) drop("minecraft:stick", 3); else if (papan) drop(id.replace("stripped_", "").replace(/_(log|wood|stem|hyphae)$/, "_planks"), 5); else drop(id, 1);
}

function bunyi(p, s, k) { if (s.bunyi === k && now < s.next) return; s.bunyi = k; s.next = now + 20; const v = p.getVelocity(), l = p.location; p.dimension.playSound("ilham.senso." + k, { x: l.x + v.x * 8, y: l.y + 1.1, z: l.z + v.z * 8 }); }
function tik(p) {
  const i = tangan(p), id = i?.typeId, s = sesi.get(p.id);
  if (id !== OFF && id !== ON) { if (s) { if (s.pegang === ON || s.start) simpan(p, s); s.pegang = id ?? ""; s.start = 0; s.pakai = false; } return; }
  const q = s ?? S(p);
  if (q.pegang !== id) { if (id === OFF && q.pegang === ON) simpan(p, q); if (id === OFF && now > q.jaga) layar(p, `§fPakai §7= tarik mesin   §8bensin ${persen(i)}%`); q.pegang = id; q.anim = 0; }
  if (now >= q.anim) { q.anim = now + 50; try { p.playAnimation("animation.ilham.senso.pegang", { blendOutTime: 0.2, controller: "ilham.senso", stopExpression: "!q.is_item_name_any('slot.weapon.mainhand', 'ilham:senso', 'ilham:senso_on')" }); } catch { /* visual saja */ } }
  if (id === OFF) { if (q.start && now >= q.start) { q.start = 0; ganti(tas(p), p.selectedSlotIndex, ON); q.pegang = ON; q.bunyi = "langsam"; q.next = now + 26; q.hud = now + 100; } return; }
  if (habis(p, q, i)) return matikan(p, q, "§cBensin habis! §7Isi pakai Jerigen Bensin.");
  if (p.isInWater && ambil(p.dimension, p.location.x, p.location.y + 1, p.location.z)?.isLiquid) return matikan(p, q, "§cMesin kemasukan air.");
  const gas = q.pakai || now < q.gas; q.pakaiBbm += gas ? 1 / 6 : 1 / 40; let k = "langsam";
  if (!gas) q.kunci = false;
  if (gas) {
    k = "gas"; const b = boleh(p) ? bidik(p)?.block : undefined;
    if (b && !q.kunci && (isKayu(b.typeId) || b.typeId === "ilham:tunggul")) { k = "potong"; gergaji(p, q, b); }
    else if (b && isDaun(b.typeId) && now % 2 === 0) { const c = { x: b.x + 0.5, y: b.y + 0.5, z: b.z + 0.5 }, l = b.typeId; b.setType(b.isWaterlogged ? "water" : "air"); partikel(p.dimension, "ilham:daun", c, warna(...warnaDaun(l))); rontok(p.dimension, l, c); }
    if (now % 8 === 0) for (const { entity: e } of p.getEntitiesFromViewDirection({ maxDistance: 2.6, excludeFamilies: ["inanimate"] })) if (e.typeId !== "minecraft:player" && e.typeId !== "minecraft:item") { try { e.applyDamage(5, { cause: "entityAttack", damagingEntity: p }); } catch { /* kebal */ } }
  } else { if (q.pakaiBbm > 4) catat(p, q); if (now < q.hud && now % 10 === 0) layar(p, "§fTahan pakai §7= gas & potong   §fJongkok+pakai §7= matikan"); }
  bunyi(p, q, k);
  if (now % (gas ? 3 : 7) === 0) { const v = p.getViewDirection(), l = p.location; partikel(p.dimension, "ilham:asap", { x: l.x + v.x * 0.75 - v.z * 0.25, y: l.y + 1.05, z: l.z + v.z * 0.75 + v.x * 0.25 }); }
}
/** senso yang tidak lagi dipegang otomatis mati */
function simpan(p, s) {
  const c = tas(p); let ada = false; for (let k = 0; k < (c?.size ?? 0); k++) if (k !== p.selectedSlotIndex && c.getItem(k)?.typeId === ON) { ganti(c, k, OFF); ada = true; }
  if (ada) p.dimension.playSound("ilham.senso.mati", p.location); s.pakaiBbm = 0; s.bunyi = "";
}
system.runInterval(() => {
  now++; for (const p of world.getAllPlayers()) if (p) try { tik(p); } catch (e) { console.warn("[senso] " + e + e.stack); }
  if (now % 100 === 0) for (const t of new Set(takik.values())) if (now - t.pakai > 1200 || ambil(t.dim, t.sel[0].x, t.sel[0].y, t.sel[0].z)?.typeId !== t.id) hapus(t);
}, 1);
