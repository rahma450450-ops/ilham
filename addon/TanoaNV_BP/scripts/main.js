// Tanoa (tanpa Vibrant Visuals): bayangan matahari dihitung skrip lalu digambar sebagai partikel rebah di tanah.
import { world, system, MolangVariableMap, CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, GameMode } from "@minecraft/server";

const MODE = { mati: null, ringan: { dekat: 0, jauh: 1, sinar: 45, mob: 8 }, sedang: { dekat: 1, jauh: 2, sinar: 110, mob: 16 }, tinggi: { dekat: 2, jauh: 3, sinar: 220, mob: 28 } };
const SIKLUS = 80, PUDAR = 12, SIAP = 16, PETAK = 8;   // tick; PETAK = lebar petak dalam blok
let mode = "sedang", hujan = false;

/** arah ke matahari/bulan, kekuatan bayangan (0 = tidak ada), dan panjang bayangan per blok tinggi */
export function langit(t) {
  const d = (((t / 24000 - 0.25) % 1) + 1) % 1, a = (d + (0.5 - Math.cos(d * Math.PI) / 2 - d) / 3) * 2 * Math.PI;
  let x = -Math.sin(a), y = Math.cos(a); const malam = y < 0; if (malam) { x = -x; y = -y; } if (Math.abs(x) < 1e-3) x = 0;   // nilai nyaris nol menggagalkan raycast mesin game
  const z = 0.3, n = Math.hypot(x, y, z), k = Math.min(1, Math.max(0, (y - 0.1) / 0.2));
  return { x: x / n, y: y / n, z: z / n, a: k * (malam ? 0.16 : 0.44), tan: Math.min(3.2, Math.hypot(x, z) / Math.max(y, 0.1)) };
}
const KACA = /glass|barrier|light_block|structure_void|^minecraft:(web|ice|beacon)$|slime$|honey_block/;
const sinar = { includeLiquidBlocks: false, includePassableBlocks: false };
function teduh(dim, p, s, jauh = 32) {
  let o = p;
  for (let i = 0; i < 3; i++) {   // tembus kaca paling banyak 2 lapis
    const h = dim.getBlockFromRay(o, s, { ...sinar, maxDistance: jauh });
    if (!h) return false;
    if (!KACA.test(h.block.typeId)) return true;
    const b = h.block.location, m = Math.min(...["x", "y", "z"].map((c) => (s[c] > 0 ? (b[c] + 1 - o[c]) / s[c] : s[c] < 0 ? (b[c] - o[c]) / s[c] : 99)));
    o = { x: o.x + s.x * (m + 0.01), y: o.y + s.y * (m + 0.01), z: o.z + s.z * (m + 0.01) };
  }
  return false;
}
/** gua & ruang tertutup sudah gelap; dibandingkan dengan langit terbuka karena angkanya ikut turun saat malam */
const gelap = (dim, p) => dim.getSkyLightLevel(p) < dim.getSkyLightLevel({ x: p.x, y: dim.heightRange.max - 2, z: p.z }) * 0.4;
/** permukaan tanah di kolom (x,z) yang terlihat dari ketinggian y; undefined bila tidak ada */
function tanah(dim, x, y, z) {
  for (let i = 0; i < 4; i++) {
    const o = { x, y: y + i * 2, z }, b = dim.getBlock(o); if (!b) return;
    const h = dim.getBlockFromRay(o, { x: 0, y: -1, z: 0 }, { ...sinar, maxDistance: 14 + i * 2 });
    if (!h) return;
    if (h.block.y === b.y && !b.isAir && h.faceLocation.y > 0.95 && o.y % 1 < 0.95) continue;   // mulai di dalam blok: naik
    const at = h.block.above(); if (!at || at.isLiquid) return;
    return h.block.y + (h.faceLocation.y > 0.001 ? h.faceLocation.y : 1);
  }
}
/** hitung satu petak; hasil: daftar persegi {x,y,z,w,l} */
function* petak(dim, tx, tz, mata, halus, s) {
  const n = halus ? 2 : 1, N = PETAK * n, g = new Array(N * N).fill(0), hasil = [];
  for (let i = 0; i < PETAK; i++) for (let j = 0; j < PETAK; j++) {
    const x = tx * PETAK + i, z = tz * PETAK + j; yield 1;
    const y = tanah(dim, x + 0.5, mata, z + 0.5); if (y === undefined) continue;
    let langitCek = false;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      yield 1;
      if (!teduh(dim, { x: x + (a + 0.5) / n, y: y + 0.06, z: z + (b + 0.5) / n }, s)) continue;
      if (!langitCek) { if (gelap(dim, { x, y: Math.floor(y + 0.1), z })) { a = n; break; } langitCek = true; }
      g[(i * n + a) * N + j * n + b] = y;
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {   // gabungkan jadi persegi besar supaya partikelnya sedikit
    const y = g[i * N + j]; if (!y) continue;
    let l = 1; while (j + l < N && g[i * N + j + l] === y) l++;
    let w = 1; for (; i + w < N; w++) { let ok = true; for (let k = 0; k < l; k++) if (g[(i + w) * N + j + k] !== y) { ok = false; break; } if (!ok) break; }
    for (let p = 0; p < w; p++) for (let k = 0; k < l; k++) g[(i + p) * N + j + k] = 0;
    hasil.push({ x: tx * PETAK + (i + w / 2) / n, y: y + 0.02, z: tz * PETAK + (j + l / 2) / n, w: w / n / 2, l: l / n / 2 });
  }
  return hasil;
}

const jadwal = new Map();   // "tx,tz" -> tick siklus berikutnya
let kerja = null, antre = [];
function pilih(now, m) {
  let best, bd = 1e9; const pakai = new Set();
  for (const p of world.getPlayers()) {
    if (p.dimension.id !== "minecraft:overworld") continue;
    const l = p.location, px = Math.floor(l.x / PETAK), pz = Math.floor(l.z / PETAK);
    for (let a = -m.jauh; a <= m.jauh; a++) for (let b = -m.jauh; b <= m.jauh; b++) {
      const k = `${px + a},${pz + b}`, r = Math.max(Math.abs(a), Math.abs(b)); pakai.add(k);
      const due = jadwal.get(k) ?? 0; if (due - SIAP > now) continue;
      const d = r + (due ? 0 : 0.5); if (d < bd) { bd = d; best = { k, tx: px + a, tz: pz + b, mata: l.y + 1.3, halus: r <= m.dekat, due, dim: p.dimension }; }
    }
  }
  if (!best) for (const [k, v] of jadwal) if (!pakai.has(k) && v < now) jadwal.delete(k);
  return best;
}
function gambarPetak(now) {
  const sisa = [];
  for (const q of antre) {
    if (q.pada > now) { sisa.push(q); continue; }
    for (const r of q.r) try {
      const v = new MolangVariableMap(); v.setFloat("variable.w", r.w); v.setFloat("variable.l", r.l); v.setFloat("variable.a", q.a); v.setFloat("variable.u", (SIKLUS + PUDAR) / 20); v.setFloat("variable.f", PUDAR / 20);
      q.dim.spawnParticle("tanoa:bayang_tanah", r, v);
    } catch { /* potongan dunia belum termuat */ }
  }
  antre = sisa;
}

// ---------- pemain & mob ----------
const ORANG = /player|zombie|skeleton|stray|husk|drowned|villager|trader$|witch|pillager|vindicator|evoc|piglin|pigman|enderman|golem|creeper|armor_stand|bogged|parched|warden|vex|allay/;
const KAKI4 = /cow|mooshroom|pig$|sheep|wolf|cat$|ocelot|fox|horse|donkey|mule|goat|llama|camel|panda|bear|hoglin|zoglin|ravager|sniffer|armadillo/;
const BUKAN = ["item", "xp_orb", "arrow", "snowball", "egg", "painting", "fishing_hook", "leash_knot", "lightning_bolt", "area_effect_cloud", "falling_block", "tnt", "fireworks_rocket", "ender_pearl", "thrown_trident"].map((n) => "minecraft:" + n);
const ingat = new Map();   // id -> {t, teduh}
function gambarMob(now, m, s) {
  const sudah = new Set(); let sisa = m.mob;
  for (const p of world.getPlayers()) {
    if (p.dimension.id !== "minecraft:overworld") continue;
    for (const e of p.dimension.getEntities({ location: p.location, maxDistance: 16, excludeTypes: BUKAN, closest: m.mob })) {
      if (sisa <= 0) return; if (sudah.has(e.id)) continue; sudah.add(e.id);
      try {
        if (e.isInWater || e.isSwimming || e.isGliding || e.isSleeping || e.getEffect("invisibility") || e.typeId.startsWith("ilham:")) continue;
        if (e.typeId === "minecraft:player" && e.getGameMode() === GameMode.Spectator) continue;
        const l = e.location, ex = e.getAABB().extent, h = ex.y * 2; if (h < 0.3) continue;
        const g = p.dimension.getBlockFromRay({ x: l.x, y: l.y + 0.3, z: l.z }, { x: 0, y: -1, z: 0 }, { ...sinar, maxDistance: 6 }); if (!g) continue;
        const y = g.block.y + (g.faceLocation.y > 0.001 ? g.faceLocation.y : 1), jatuh = Math.max(0, l.y - y);
        let c = ingat.get(e.id); if (!c || now - c.t > 9) { c = { t: now, teduh: teduh(p.dimension, { x: l.x, y: l.y + h * 0.6, z: l.z }, s) || gelap(p.dimension, { x: l.x, y: l.y + 0.2, z: l.z }) }; ingat.set(e.id, c); }
        if (c.teduh) continue;
        const n = Math.hypot(s.x, s.z), sx = -s.x / n, sz = -s.z / n, k = Math.max(0.35, s.tan), L = h * k, v = e.getVelocity(), laju = Math.hypot(v.x, v.z);
        const jenis = ORANG.test(e.typeId) ? 0 : KAKI4.test(e.typeId) ? 2 : 4, jalan = laju > 0.03 && e.isOnGround && Math.floor(now / 5) % 2 ? 1 : 0;
        const q = new MolangVariableMap(); q.setFloat("variable.w", jenis === 0 ? h / 2 * 0.62 : jenis === 2 ? h / 2 * 1.3 : ex.x * 1.1); q.setFloat("variable.l", L / 2); q.setFloat("variable.a", s.a);
        q.setFloat("variable.r", Math.atan2(-sx, -sz) * 180 / Math.PI); q.setFloat("variable.n", jenis === 4 ? 4 : jenis + jalan);
        q.setFloat("variable.dx", laju > 0.001 ? v.x / laju : 1); q.setFloat("variable.dz", laju > 0.001 ? v.z / laju : 0); q.setFloat("variable.v", laju * 20);
        sisa--; p.dimension.spawnParticle("tanoa:bayang_mob", { x: l.x + sx * (jatuh * k + L / 2), y: y + 0.03, z: l.z + sz * (jatuh * k + L / 2) }, q);
      } catch { /* entitas hilang di tengah jalan */ }
    }
  }
}

system.runInterval(() => {
  const now = system.currentTick, m = MODE[mode]; gambarPetak(now);
  if (!m || hujan) { kerja = null; antre = []; return; }
  const s = langit(world.getTimeOfDay()); if (s.a < 0.02) { kerja = null; return; }
  if (now % 2 === 0) gambarMob(now, m, s);
  if (now % 200 === 0) for (const [k, c] of ingat) if (now - c.t > 200) ingat.delete(k);
  for (let i = m.sinar; i > 0; i--) {
    if (!kerja) { const q = pilih(now, m); if (!q) return; kerja = { q, s, it: petak(q.dim, q.tx, q.tz, q.mata, q.halus, s) }; jadwal.set(q.k, now + SIKLUS * 2); }
    try {
      const r = kerja.it.next(); if (!r.done) continue;
      const { q } = kerja, pada = Math.max(now, q.due); jadwal.set(q.k, pada + SIKLUS); if (r.value.length) antre.push({ pada, r: r.value, a: kerja.s.a, dim: q.dim });
    } catch { jadwal.set(kerja.q.k, now + 40); }   // tepi dunia yang belum termuat: coba lagi nanti
    kerja = null;
  }
}, 1);

world.afterEvents.weatherChange.subscribe((e) => { if (e.dimension === "minecraft:overworld" || e.dimension === "overworld") hujan = e.newWeather !== "Clear"; });
world.afterEvents.worldLoad.subscribe(() => { const m = world.getDynamicProperty("tanoa:mode"); if (typeof m === "string" && m in MODE) mode = m; });
system.beforeEvents.startup.subscribe((e) => {
  e.customCommandRegistry.registerEnum("tanoa:mode", Object.keys(MODE));
  e.customCommandRegistry.registerCommand({ name: "tanoa:bayangan", description: "Atur bayangan Tanoa: mati, ringan, sedang, tinggi", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false, mandatoryParameters: [{ name: "tanoa:mode", type: CustomCommandParamType.Enum }] },
    (_, m) => { system.run(() => { mode = m; jadwal.clear(); kerja = null; world.setDynamicProperty("tanoa:mode", m); }); return { status: CustomCommandStatus.Success, message: `Bayangan Tanoa: ${m}` }; });
});
