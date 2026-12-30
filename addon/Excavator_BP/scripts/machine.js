// Satu ekskavator: gerak rantai, lengan (IK), gali, timbun, ratakan, bikin jalan
import { world, ItemStack, BlockPermutation, MolangVariableMap } from "@minecraft/server";
import { RIG } from "./rig.js";
import { D2R, clamp, norm360, wrap, fwd, left, yawOf, isPass, isLocked, isContainer, isNatural, isRoad, isSlab, isLiquid, dustColor } from "./util.js";

const { P0, L1, L2, L3, KNEE } = RIG;
export const DEFAULTS = { mode: "gali", size: 1, drive: 0, fast: true, width: 1, grade: 0, straight: true, demolish: false, autoAim: true };
export const SIZES = ["1x1 (presisi)", "3x3 (normal)", "3x3x2 (besar)"];
export const WIDTHS = [3, 5, 7];
const AIR = "minecraft:air";
const LIM = { boom: [-50, 72], stick: [-158, -8], bucket: [-168, 60] };
const REACH = L1 + L2 + L3 + P0[0] - 0.35;
const TRACK = []; // tepi rantai (depan, kiri), dicek setinggi badan
for (const l of [-1.42, 0, 1.42]) for (const f of [-2.05, 2.05]) TRACK.push([f, l]);
for (const f of [-1.1, 0, 1.1]) for (const l of [-1.42, 1.42]) TRACK.push([f, l]);
const UPPER = []; // badan atas ikut berputar
for (const [f, l] of [[-1.85, 0], [-1.85, 0.95], [-1.85, -0.95], [-1.4, 1.32], [-1.4, -1.32], [0, 1.36], [0, -1.32], [1.2, 1.36], [1.2, 0.5], [1.2, -1.3]]) UPPER.push([f, l]);
const key = (x, y, z) => x + "," + y + "," + z;

export class Machine {
  constructor(entity) {
    this.e = entity; this.id = entity.id;
    const p = (n) => entity.getProperty("ilham:" + n);
    this.heading = p("heading"); this.cab = p("cab"); this.boom = p("boom"); this.stick = p("stick"); this.bucket = p("bucket"); this.tilt = p("tilt");
    this.vl = 0; this.vr = 0; this.speed = 0; this.turn = 0; this.act = null; this.road = null; this.idle = 0; this.stuck = 0; this.t = 0; this.airTicks = 0;
    this.load = p("load"); this.hyd = 0; this.sent = {}; this.msg = null; this.driver = null; this.cache = new Map();
    this.cfg = { ...DEFAULTS };
    try { Object.assign(this.cfg, JSON.parse(entity.getDynamicProperty("ilham:cfg") ?? "{}")); } catch { /* setelan lama rusak: pakai bawaan */ }
  }
  saveCfg() { this.e.setDynamicProperty("ilham:cfg", JSON.stringify(this.cfg)); }
  prop(n, v) { if (typeof v === "number") v = Math.round(v * 100) / 100; if (this.sent[n] !== v) { this.sent[n] = v; this.e.setProperty("ilham:" + n, v); } }
  say(text, hold = 40) { this.msg = { text, until: this.t + hold }; }
  sound(id, loc, o) { try { this.dim.playSound(id, loc, o); } catch { /* di luar area termuat */ } }
  get inv() { return this.e.getComponent("minecraft:inventory")?.container; }

  // ---------- akses blok ----------
  block(x, y, z) { try { return this.dim.getBlock({ x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) }); } catch { return undefined; } }
  typeAt(x, y, z) {
    x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); const k = key(x, y, z); let v = this.cache.get(k);
    if (v === undefined) { v = this.block(x, y, z)?.typeId ?? "?"; this.cache.set(k, v); } // "?" = belum termuat -> dianggap padat
    return v;
  }
  solid(x, y, z) { const t = this.typeAt(x, y, z); if (isPass(t)) return false; return !(isSlab(t) && y - Math.floor(y) > 0.55 && isRoad(t)); }
  touch(x, y, z) { this.cache.delete(key(x, y, z)); }

  // ---------- tabrakan ----------
  /** jumlah titik badan yang menembus blok padat pada posisi/arah tertentu */
  bodyHits(pos, heading, cab) {
    let n = 0; const base = pos.y + 1.12; const f = fwd(heading), l = left(heading), cf = fwd(cab), cl = left(cab);
    for (const [a, b] of TRACK) if (this.solid(pos.x + f.x * a + l.x * b, base, pos.z + f.z * a + l.z * b)) n++;
    for (const [a, b] of UPPER) for (const h of [1.25, 2.6]) if (this.solid(pos.x + cf.x * a + cl.x * b, pos.y + h, pos.z + cf.z * a + cl.z * b)) n++;
    return n;
  }
  /** titik bidang lengan (depan r, atas y) -> dunia, termasuk kemiringan mesin */
  toWorld(pos, cab, r, y) {
    const rel = wrap(cab - this.heading) * D2R, t = this.tilt * D2R; const f0 = r * Math.cos(rel), l = -r * Math.sin(rel);
    const f = f0 * Math.cos(t) - y * Math.sin(t), up = f0 * Math.sin(t) + y * Math.cos(t); const a = fwd(this.heading), b = left(this.heading);
    return { x: pos.x + a.x * f + b.x * l, y: pos.y + up, z: pos.z + a.z * f + b.z * l };
  }
  /** dunia -> {yaw kabin, r, y} */
  toArm(pos, p) {
    const dx = p.x - pos.x, dy = p.y - pos.y, dz = p.z - pos.z, a = fwd(this.heading), b = left(this.heading), t = this.tilt * D2R;
    const f0 = dx * a.x + dz * a.z, l = dx * b.x + dz * b.z; const f = f0 * Math.cos(t) + dy * Math.sin(t), y = -f0 * Math.sin(t) + dy * Math.cos(t);
    return { cab: norm360(this.heading - Math.atan2(l, f) / D2R), r: Math.hypot(f, l), y };
  }
  joints(o) {
    const b = o.boom * D2R, s = b + o.stick * D2R, k = s + o.bucket * D2R; const S = [P0[0] + L1 * Math.cos(b), P0[1] + L1 * Math.sin(b)];
    const Wp = [S[0] + L2 * Math.cos(s), S[1] + L2 * Math.sin(s)]; const K = [P0[0] + KNEE[0] * Math.cos(b) - KNEE[1] * Math.sin(b), P0[1] + KNEE[0] * Math.sin(b) + KNEE[1] * Math.cos(b)];
    const E = [S[0] - 0.8 * Math.cos(s) - 0.2 * Math.sin(s), S[1] - 0.8 * Math.sin(s) + 0.2 * Math.cos(s)];
    return { K, S, E, W: Wp, T: [Wp[0] + L3 * Math.cos(k), Wp[1] + L3 * Math.sin(k)], M: [Wp[0] + 0.7 * Math.cos(k) - 0.4 * Math.sin(k), Wp[1] + 0.7 * Math.sin(k) + 0.4 * Math.cos(k)] };
  }
  /** jumlah titik lengan yang menembus blok padat; sel yang sedang digali dikecualikan */
  armHits(pos, o) {
    const j = this.joints(o), free = this.act?.free; let n = 0;
    const seg = (a, b, c) => { for (let i = 1; i <= c; i++) { const u = i / c, p = this.toWorld(pos, o.cab, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); if (free?.has(key(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)))) continue; if (this.solid(p.x, p.y, p.z)) n++; } };
    seg(P0, j.K, 3); seg(j.K, j.S, 4); seg(j.S, j.E, 1); seg(j.S, j.W, 4); if (!free) { seg(j.W, j.M, 2); seg(j.W, j.T, 3); }
    return n;
  }
  /** IK dua batang + sudut bucket absolut phi (derajat, -90 = ke bawah) */
  solve(r, y, phi) {
    const wr = r - L3 * Math.cos(phi * D2R) - P0[0], wy = y - L3 * Math.sin(phi * D2R) - P0[1]; const d = clamp(Math.hypot(wr, wy), 2.45, L1 + L2 - 0.03);
    const a = Math.atan2(wy, wr) / D2R + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)) / D2R; const s = Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)) / D2R - 180;
    const boom = clamp(a, ...LIM.boom), stick = clamp(s, ...LIM.stick); let k = wrap(phi - boom - stick); if (k > 90) k -= 360; return { boom, stick, bucket: clamp(k, ...LIM.bucket) };
  }
  /** gerakkan sendi menuju sasaran dengan kecepatan terbatas; tolak gerakan yang menembus objek */
  moveArm(pos, want, rate = 1) {
    const st = (c, w, max, ang) => { const d = ang ? wrap(w - c) : w - c; return c + clamp(d * 0.32, -max * rate, max * rate); };
    const cur = { cab: this.cab, boom: this.boom, stick: this.stick, bucket: this.bucket };
    const nx = { cab: norm360(st(cur.cab, want.cab, 4.2, true)), boom: st(cur.boom, want.boom, 2.4), stick: st(cur.stick, want.stick, 3.6), bucket: st(cur.bucket, want.bucket, 7) };
    const now = this.armHits(pos, cur), body0 = this.bodyHits(pos, this.heading, cur.cab), lift = clamp(cur.boom + 2.2, ...LIM.boom);
    const tries = [nx, { ...nx, cab: cur.cab }, { ...cur, boom: lift, cab: nx.cab }, { ...cur, boom: lift }, { ...cur, bucket: nx.bucket }];
    let ok = null, i = 0; for (; i < tries.length; i++) { const o = tries[i]; if (this.armHits(pos, o) <= now && (o.cab === cur.cab || this.bodyHits(pos, this.heading, o.cab) <= body0)) { ok = o; break; } }
    ok ??= cur; this.blocked = i > 0 ? (this.blocked ?? 0) + 1 : 0; this.cab = ok.cab; this.boom = ok.boom; this.stick = ok.stick; this.bucket = ok.bucket;
    const mv = Math.abs(ok.boom - cur.boom) + Math.abs(ok.stick - cur.stick) + Math.abs(ok.bucket - cur.bucket) + Math.abs(wrap(ok.cab - cur.cab)); if (mv > 1.2) this.hyd = 6; else if (this.hyd > 0) this.hyd--;
    return Math.abs(want.boom - this.boom) + Math.abs(want.stick - this.stick) + Math.abs(wrap(want.cab - this.cab)) * 1.5;
  }

  // ---------- jalan (rantai) ----------
  groundAt(x, y, z) { for (let h = Math.floor(y + 1.05); h >= Math.floor(y) - 2; h--) { const t = this.typeAt(x, h, z); if (!isPass(t)) return h + (isSlab(t) ? 0.5 : 1); } return Math.floor(y) - 2; }
  drive(pos, inp) {
    const c = this.cfg, max = (this.road ? 0.11 : c.fast ? 0.21 : 0.11); let v = 0, w = 0; const mag = Math.min(1, Math.hypot(inp.mx, inp.my));
    if (mag > 0.15) {
      if (c.drive === 1) { v = clamp(inp.my, -1, 1) * max; w = clamp(-inp.mx, -1, 1) * 3.2; if (Math.abs(inp.my) > 0.2) w *= 0.7; }
      else { // mode mudah: dorong stik = mesin berjalan ke arah itu (relatif kamera)
        let dir = inp.yaw - Math.atan2(inp.mx, inp.my) / D2R; const back = inp.my < -0.3; if (this.road && c.straight) dir = Math.round(dir / 90) * 90;
        let d = wrap(dir - this.heading); let s = 1; if (Math.abs(d) > (back ? 80 : 125)) { d = wrap(d + 180); s = -1; }
        w = clamp(d * 0.3, -3.6, 3.6); const al = clamp(1 - Math.abs(d) / 42, 0, 1); v = s * max * mag * al;
      }
    }
    this.speed += clamp(v - this.speed, -0.028, 0.018); if (v === 0 && Math.abs(this.speed) < 0.012) this.speed = 0; this.turn += clamp(w - this.turn, -0.7, 0.7); if (w === 0 && Math.abs(this.turn) < 0.3) this.turn = 0;
    // putar di tempat hanya bila tidak menabrak
    const h0 = this.bodyHits(pos, this.heading, this.cab); this.bump = false;
    if (this.turn !== 0) { const nh = norm360(this.heading + this.turn); if (this.bodyHits(pos, nh, this.cab) <= h0) this.heading = nh; else { this.turn = 0; this.bump = true; } }
    let vx = 0, vz = 0;
    if (this.speed !== 0) {
      const f = fwd(this.heading), look = Math.sign(this.speed) * 0.45; const np = { x: pos.x + f.x * look, y: pos.y, z: pos.z + f.z * look };
      const arm = { cab: this.cab, boom: this.boom, stick: this.stick, bucket: this.bucket };
      if (this.road?.stop && this.speed > 0) { this.speed = 0; this.bump = true; }
      else if (this.bodyHits(np, this.heading, this.cab) > h0) { this.speed = 0; this.bump = true; this.say("§c✖ Terhalang objek"); }
      else if (this.armHits(np, arm) > this.armHits(pos, arm)) { this.speed *= 0.4; this.raise = 12; if (this.stuck++ > 25) this.say("§e⚠ Lengan terhalang objek"); }
      else this.stuck = 0;
      vx = f.x * this.speed; vz = f.z * this.speed;
    }
    const cv = this.e.getVelocity(); if (Math.hypot(vx - cv.x, vz - cv.z) > 0.001) this.e.applyImpulse({ x: vx - cv.x, y: 0, z: vz - cv.z });
    const tw = this.turn * D2R * 1.2; this.vl = this.speed + tw; this.vr = this.speed - tw; // yaw + = belok kanan -> rantai kiri maju
    // kemiringan mengikuti tanah
    const f = fwd(this.heading); const hf = Math.max(...[-1, 1].map((s) => { const l = left(this.heading); return this.groundAt(pos.x + f.x * 1.9 + l.x * s * 1.1, pos.y, pos.z + f.z * 1.9 + l.z * s * 1.1); }));
    const hb = Math.max(...[-1, 1].map((s) => { const l = left(this.heading); return this.groundAt(pos.x - f.x * 1.9 + l.x * s * 1.1, pos.y, pos.z - f.z * 1.9 + l.z * s * 1.1); }));
    const want = clamp(Math.atan2(clamp(hf - pos.y, -1, 1) - clamp(hb - pos.y, -1, 1), 3.8) / D2R, -13, 13); const nt = this.tilt + clamp(want - this.tilt, -1.1, 1.1); this.tilt = Math.abs(nt) < 0.05 ? 0 : nt;
    if (this.speed < -0.04 && this.t % 22 === 0) this.sound("ilham.excavator.beep", { x: pos.x - f.x * 2, y: pos.y + 1.5, z: pos.z - f.z * 2 });
  }

  // ---------- bidikan ----------
  aim(pos, inp) {
    const h = this.dim.getBlockFromRay(inp.head, inp.dir, { maxDistance: 16, includeLiquidBlocks: false, includePassableBlocks: false }); if (!h) return null;
    const b = h.block, fl = h.faceLocation, n = { Up: [0, 1, 0], Down: [0, -1, 0], North: [0, 0, -1], South: [0, 0, 1], East: [1, 0, 0], West: [-1, 0, 0] }[h.face] ?? [0, 1, 0];
    const p = { x: b.x + 0.5 + n[0] * 0.5, y: b.y + 0.5 + n[1] * 0.5, z: b.z + 0.5 + n[2] * 0.5 }; if (this.cfg.size === 0) { /* presisi: tengah blok */ } else if (fl) { if (!n[0]) p.x = b.x + clamp(fl.x, 0, 1); if (!n[1]) p.y = b.y + clamp(fl.y, 0, 1); if (!n[2]) p.z = b.z + clamp(fl.z, 0, 1); }
    const a = this.toArm(pos, p); return { b: { x: b.x, y: b.y, z: b.z }, n, p, r: a.r, type: b.typeId, ok: a.r <= REACH - 0.4 && a.r >= 2.7 && a.y > -5.6 && a.y < 6.5 };
  }
  cells(tg) {
    const o = [], s = this.cfg.size === 0 ? 0 : 1, dep = this.cfg.size === 2 ? 2 : 1, n = tg.n;
    for (let d = 0; d < dep; d++) for (let a = -s; a <= s; a++) for (let b = -s; b <= s; b++) { const u = n[1] ? [a, 0, b] : n[0] ? [0, a, b] : [a, b, 0]; o.push({ x: tg.b.x + u[0] - n[0] * d, y: tg.b.y + u[1] - n[1] * d, z: tg.b.z + u[2] - n[2] * d }); }
    return o;
  }
  /** blok penopang mesin sendiri tidak boleh digali */
  underSelf(pos, c) { const dx = c.x + 0.5 - pos.x, dz = c.z + 0.5 - pos.z, f = fwd(this.heading), l = left(this.heading); return c.y < pos.y && c.y > pos.y - 3 && Math.abs(dx * f.x + dz * f.z) < 2.3 && Math.abs(dx * l.x + dz * l.z) < 1.8; }

  // ---------- muatan ----------
  store(items, at) { const inv = this.inv; for (const it of items ?? []) { let rest = it; try { rest = inv?.addItem(it); } catch { /* penuh */ } if (rest && at) try { this.dim.spawnItem(rest, at); } catch { /* tak termuat */ } } }
  used() { const i = this.inv; return i ? i.size - i.emptySlotsCount : 0; }
  dig(c, keep = true) {
    const b = this.block(c.x, c.y, c.z); if (!b || b.isAir || b.isLiquid) return false; const id = b.typeId; if (isLocked(id) || isContainer(id)) return false;
    let loot; if (keep) try { loot = world.getLootTableManager().generateLootFromBlock(b, new ItemStack("minecraft:diamond_pickaxe")); } catch { /* blok tanpa tabel loot */ }
    if (keep && !loot && !isPass(id)) { const it = b.getItemStack(1); loot = it ? [it] : []; }
    b.setType(AIR); this.touch(c.x, c.y, c.z); this.store(loot, keep ? { x: c.x + 0.5, y: c.y + 0.5, z: c.z + 0.5 } : null); this.dug = (this.dug ?? 0) + 1; return id;
  }
  fx(id, p) { const [r, g, b] = dustColor(id), m = new MolangVariableMap(); m.setFloat("variable.cr", r); m.setFloat("variable.cg", g); m.setFloat("variable.cb", b); try { this.dim.spawnParticle("ilham:dust", p, m); this.dim.spawnParticle("ilham:chunk", p, m); } catch { /* tak termuat */ } }
  /** ambil 1 blok bangunan dari muatan */
  takeBlock() {
    const inv = this.inv; if (!inv) return null;
    for (let i = 0; i < inv.size; i++) {
      const it = inv.getItem(i); if (!it || isPass(it.typeId) || isContainer(it.typeId) || /door|gate|fence|wall|pane|stairs|slab|plate|trapdoor/.test(it.typeId)) continue; let perm; try { perm = BlockPermutation.resolve(it.typeId); } catch { continue; }
      if (it.amount > 1) { it.amount--; inv.setItem(i, it); } else inv.setItem(i, undefined); return perm;
    }
    return null;
  }
  occupied(c) { return this.dim.getEntities({ location: { x: c.x + 0.5, y: c.y, z: c.z + 0.5 }, maxDistance: 1.3, excludeTypes: ["minecraft:item", "ilham:excavator"] }).length > 0; }

  // ---------- aksi bucket ----------
  start(pos, tg) {
    if (this.act) return; const m = this.cfg.mode; if (m === "jalan") return;
    if (!tg) return this.say("§eArahkan pandangan ke tanah / dinding yang mau digarap");
    if (!tg.ok) return this.say(tg.r < 2.7 ? "§e⚠ Terlalu dekat, mundur sedikit" : "§e⚠ Di luar jangkauan, majukan mesin");
    if (m === "gali") {
      const all = this.cells(tg).filter((c) => { const t = this.typeAt(c.x, c.y, c.z); return t !== AIR && t !== "?" && !isLiquid(t); }); const cells = all.filter((c) => { const t = this.typeAt(c.x, c.y, c.z); return !isLocked(t) && !isContainer(t) && !this.underSelf(pos, c); });
      if (!cells.length) return this.say(all.some((c) => this.underSelf(pos, c)) ? "§e⚠ Itu pijakan mesin sendiri" : "§c✖ Blok ini tidak bisa digali", 40);
      const D = pos; cells.sort((a, b) => Math.hypot(b.x + 0.5 - D.x, b.z + 0.5 - D.z) - Math.hypot(a.x + 0.5 - D.x, a.z + 0.5 - D.z)); this.act = { kind: "gali", tg, cells, free: new Set(cells.map((c) => key(c.x, c.y, c.z))), ph: 0, t: 0 };
    } else if (m === "timbun") {
      if (this.used() === 0) return this.say("§eMuatan kosong, gali dulu untuk mengisi bucket"); this.act = { kind: "timbun", tg, ph: 0, t: 0 };
    } else this.act = { kind: "rata", tg, ph: 0, t: 0 };
  }
  runAct(pos) {
    const a = this.act, tg = a.tg, n = tg.n; a.t++; const pull = fwd(this.cab); const at = (k, up, back = 0) => ({ x: tg.p.x + n[0] * k - pull.x * back, y: tg.p.y + n[1] * k + up, z: tg.p.z + n[2] * k - pull.z * back });
    const go = (p, phi, rate) => { const q = this.toArm(pos, p); return this.moveArm(pos, { cab: q.r > 2.2 ? q.cab : this.cab, ...this.solve(q.r, q.y, phi) }, rate); };
    const next = () => { a.ph++; a.t = 0; }; const cancel = (s) => { this.say(s); this.act = null; };
    if (this.blocked > 18) { this.blocked = 0; return cancel("§e⚠ Lengan terhalang objek, pindah posisi atau lebarkan galian"); }
    if (a.kind === "gali") {
      const bite = (k) => { let id; for (let i = 0; i < k && a.cells.length; i++) id = this.dig(a.cells.shift()) || id; if (id) { this.fx(id, at(-0.2, 0.2)); this.load = clamp(this.load + 0.34, 0, 1); } };
      if (a.ph === 0) { const e = go(at(0.35, 0), n[1] ? -78 : -45, 1.5); if (e < 7 || (a.t > 26 && e < 40)) next(); else if (a.t > 50) cancel("§e⚠ Bucket tidak bisa mencapai titik itu"); }
      else if (a.ph === 1) { go(at(-0.6, 0), n[1] ? -98 : -70, 1.5); if (a.t === 2) this.sound("ilham.excavator.dig", tg.p, { pitch: 0.92 + Math.random() * 0.16 }); if (a.t >= 3) bite(Math.ceil(a.cells.length / Math.max(1, 6 - a.t))); if (a.t >= 6) next(); }
      else if (a.ph === 2) { go(at(-0.35, 0.15, 0.8), -165, 1.6); bite(9); if (a.t >= 7) next(); }
      else { go(at(1.3, 0.4, 0.7), -178, 1.4); if (a.t >= 5) { bite(99); this.act = null; } }
    } else if (a.kind === "timbun") {
      if (a.ph === 0) { const e = go(at(0.6, 1.6), -165, 1.5); if (e < 9 || a.t > 40) next(); }
      else if (a.ph === 1) { go(at(0.6, 1.9), -58, 1.6); if (a.t === 6) this.place(pos, tg); if (a.t >= 12) this.act = null; }
    } else {
      if (a.ph === 0) { const e = go(at(0.1, 0.1, -1.6), -92, 1.5); if (e < 8 || a.t > 34) next(); }
      else { go(at(0.1, 0.1, -1.6 + a.t * 0.22), -100, 1.6); if (a.t === 3) this.sound("ilham.excavator.dig", tg.p); if (a.t % 3 === 0) this.levelStep(pos, tg, a.t / 3 - 1); if (a.t >= 15) this.act = null; }
    }
  }
  place(pos, tg) {
    const s = this.cfg.size === 0 ? 0 : 1, want = this.cfg.size === 0 ? 1 : 9; const o = { x: tg.b.x + tg.n[0], y: tg.b.y + tg.n[1], z: tg.b.z + tg.n[2] }; const cols = [];
    for (let a = -s; a <= s; a++) for (let b = -s; b <= s; b++) cols.push([a, b]); cols.sort((p, q) => Math.hypot(...p) - Math.hypot(...q)); let done = 0, id;
    for (const [a, b] of cols) {
      if (done >= want) break; const x = o.x + a, z = o.z + b; let y = o.y; if (!isPass(this.typeAt(x, y, z))) continue; for (let k = 0; k < 6 && isPass(this.typeAt(x, y - 1, z)); k++) y--;
      if (Math.hypot(x + 0.5 - pos.x, z + 0.5 - pos.z) < 2.6 || this.occupied({ x, y, z })) continue; const bl = this.block(x, y, z); if (!bl) continue; const perm = this.takeBlock(); if (!perm) break; bl.setPermutation(perm); this.touch(x, y, z); id = perm.type.id; done++;
    }
    if (done) { this.sound("ilham.excavator.dump", tg.p); this.fx(id, { x: o.x + 0.5, y: o.y + 0.8, z: o.z + 0.5 }); this.load = this.used() ? 0.35 : 0; } else this.say(this.used() ? "§e⚠ Tidak ada tempat untuk menuang di situ" : "§eTidak ada blok tanah/batu di muatan");
  }
  /** meratakan 5x5 setinggi pijakan rantai, baris demi baris dari jauh ke dekat */
  levelStep(pos, tg, row) {
    const L = Math.floor(pos.y + 0.05) - 1, f = fwd(this.cab), l = left(this.cab), seen = new Set(); let id, saved = false; const dist = 2.0 - row;
    for (let s = -2; s <= 2; s += 0.5) for (const e of [0, 0.5]) {
      const x = Math.floor(tg.p.x + f.x * (dist - e) + l.x * s), z = Math.floor(tg.p.z + f.z * (dist - e) + l.z * s), k = x + "," + z; if (seen.has(k)) continue; seen.add(k);
      for (let y = L + 6; y > L; y--) { const t = this.typeAt(x, y, z); if (t === AIR || t === "?" || isLiquid(t)) continue; if (isLocked(t) || isContainer(t) || (!isNatural(t) && !this.cfg.demolish)) { saved = true; continue; } id = this.dig({ x, y, z }) || id; }
      let d = L; while (d > L - 4 && isPass(this.typeAt(x, d, z))) d--; for (let y = d + 1; y <= L && d > L - 4; y++) { const bl = this.block(x, y, z), pm = bl && this.takeBlock(); if (!pm) break; bl.setPermutation(pm); this.touch(x, y, z); id = pm.type.id; }
    }
    if (saved) this.say("§eBangunan dilewati (aman)"); if (id) { this.fx(id, { x: tg.p.x + f.x * dist, y: L + 1.2, z: tg.p.z + f.z * dist }); this.load = clamp(this.load + 0.2, 0, 1); }
  }

  // ---------- pembuat jalan ----------
  toggleRoad(pos) {
    if (this.road) { this.road = null; this.say("§7Mode jalan: §cBERHENTI"); return; }
    this.act = null; this.road = { top: Math.round(pos.y * 2) / 2, axis: null, done: new Map(), stop: false, len: 0 }; this.say("§aMode jalan AKTIF§f, dorong maju untuk mengaspal", 60); this.sound("ilham.excavator.clank", pos);
  }
  roadTop(r, along) { // ketinggian permukaan (kelipatan setengah blok)
    if (!this.cfg.grade || r.axis === null) return r.top; const k = Math.max(0, Math.floor((along - r.from) / 3)); return r.top + (this.cfg.grade === 1 ? 0.5 : -0.5) * k;
  }
  stepRoad(pos) {
    const r = this.road, hw = (WIDTHS[this.cfg.width] - 1) / 2, near = Math.round(this.heading / 90) * 90, sq = Math.abs(wrap(this.heading - near)) < 7, ax = sq ? norm360(near) : null; r.stop = false;
    const f = fwd(ax ?? this.heading), l = left(ax ?? this.heading); f.x = ax === null ? f.x : Math.round(f.x); f.z = ax === null ? f.z : Math.round(f.z); if (ax !== null) { l.x = Math.round(l.x); l.z = Math.round(l.z); }
    const along0 = pos.x * f.x + pos.z * f.z;
    if (ax !== r.axis) { // belok: mulai ruas baru setinggi posisi sekarang
      r.top = Math.round(pos.y * 2) / 2; r.axis = ax; r.from = along0 + 3; r.mid = Math.floor(pos.x * Math.abs(l.x) + pos.z * Math.abs(l.z));
    }
    if (this.speed <= 0) { if (r.len && this.speed < 0) r.from = Math.max(r.from, along0 + 3); if (r.len) return; }
    let budget = 18; const queue = [];
    if (ax !== null) {
      const sgn = f.x + f.z, a0 = Math.floor(Math.abs(f.x) ? pos.x : pos.z);
      for (let s = r.len ? 0 : -2; s <= 5; s++) for (let i = -hw; i <= hw; i++) { const a = a0 + s * sgn, x = f.x ? a : r.mid + i, z = f.x ? r.mid + i : a; queue.push({ x, z, s, i, along: (a + 0.5) * sgn, line: i === 0 ? (((a % 4) + 4) % 4 < 2 ? "dash" : "") : Math.abs(i) === hw ? "edge" : "", face: i === 0 ? (f.x ? "east" : "north") : f.x ? (i < 0 ? "north" : "south") : i < 0 ? "west" : "east" }); }
    } else for (let s = r.len ? 0 : -2; s <= 5; s += 0.5) for (let i = -hw - 0.2; i <= hw + 0.2; i += 0.5) queue.push({ x: Math.floor(pos.x + f.x * s + l.x * i), z: Math.floor(pos.z + f.z * s + l.z * i), s, i, along: along0 + s, line: "" });
    for (const c of queue) {
      const k = c.x + "," + c.z, prev = r.done.get(k); if (prev === "x") { if (c.s <= 4) { r.stop = true; break; } continue; } if (prev !== undefined) continue; if (budget-- <= 0) break;
      const ok = this.roadColumn(c, this.roadTop(r, c.along)); if (ok === null) break; r.done.set(k, ok ? 1 : "x"); if (!ok) { r.stop = c.s <= 4; this.say(`§c✖ Ada ${this.obst} di jalur, jalan dihentikan`, 60); break; }
    }
    if (r.stop) { this.say(`§c✖ Ada ${this.obst ?? "objek"} di jalur, jalan dihentikan`, 20); if (this.t % 40 === 0) r.done.forEach((v, k) => v === "x" && r.done.delete(k)); }
    r.len = 1; if (r.done.size > 600) for (const k of r.done.keys()) { if (r.done.size <= 400) break; r.done.delete(k); }
  }
  roadColumn(c, top) {
    const half = top % 1 !== 0, y0 = Math.floor(top), surf = half ? y0 : y0 - 1; const probe = this.block(c.x, surf, c.z); if (!probe) return null; let cut;
    for (let y = surf; y <= surf + 7; y++) { const t = this.typeAt(c.x, y, c.z); if (isPass(t) || isRoad(t)) continue; if (isLocked(t) || isContainer(t) || (y > surf && !isNatural(t) && !this.cfg.demolish)) { this.obst = isLocked(t) || isContainer(t) ? "blok terlindungi" : "bangunan"; return false; } }
    for (let y = surf + 7; y > surf; y--) { const t = this.typeAt(c.x, y, c.z); if (t === AIR) continue; const b = this.block(c.x, y, c.z); if (!b) continue; if (b.isLiquid) { b.setType(AIR); this.touch(c.x, y, c.z); continue; } cut = this.digQuiet({ x: c.x, y, z: c.z }) || cut; }
    const id = "ilham:asphalt" + (c.line ? "_" + c.line : "") + (half ? "_slab" : ""); let perm = BlockPermutation.resolve(id); if (c.line) perm = perm.withState("minecraft:cardinal_direction", c.face); 
    const under = this.typeAt(c.x, surf, c.z); if (!isPass(under) && !isRoad(under)) this.digQuiet({ x: c.x, y: surf, z: c.z }); probe.setPermutation(perm); this.touch(c.x, surf, c.z);
    for (let y = surf - 1; y > surf - 7; y--) { const t = this.typeAt(c.x, y, c.z); if (!isPass(t)) break; const b = this.block(c.x, y, c.z); if (!b) break; b.setType(y === surf - 1 ? "minecraft:gravel" : "minecraft:dirt"); this.touch(c.x, y, c.z); if (y === surf - 6) b.setType("minecraft:cobblestone"); }
    const g = this.block(c.x, surf - 1, c.z); if (g?.typeId === "minecraft:gravel" && isPass(this.typeAt(c.x, surf - 2, c.z))) g.setType("minecraft:cobblestone"); // pondasi tidak jatuh
    if (cut && Math.random() < 0.35) { this.fx(cut, { x: c.x + 0.5, y: surf + 1.3, z: c.z + 0.5 }); if (this.t - (this.lastDig ?? -99) > 14) { this.lastDig = this.t; this.sound("ilham.excavator.dig", { x: c.x, y: surf + 1, z: c.z }, { volume: 0.7 }); } }
    return true;
  }
  /** hasil potongan masuk muatan; kelebihannya dibuang supaya tidak ada item berserakan */
  digQuiet(c) { const b = this.block(c.x, c.y, c.z); if (!b || b.isAir) return false; const id = b.typeId; if (this.used() < 54 && !isPass(id)) { let loot; try { loot = world.getLootTableManager().generateLootFromBlock(b, new ItemStack("minecraft:diamond_pickaxe")); } catch { /* tanpa loot */ } this.store(loot, null); } b.setType(AIR); this.touch(c.x, c.y, c.z); return id; }

  // ---------- satu tick ----------
  tick(inp) {
    if (!this.e.isValid) return; this.t++; this.cache.clear(); this.dim = this.e.dimension; const pos = this.e.location; this.tg = null;
    if (inp) {
      this.idle = 0; if (!this.act || this.act.kind === "x") this.drive(pos, inp); else this.drive(pos, { ...inp, mx: 0, my: 0 }); const moving = Math.abs(this.speed) > 0.02 || Math.abs(this.turn) > 0.5; if (this.road) this.stepRoad(pos);
      const tg = this.tg = this.aim(pos, inp); if (this.raise > 0) this.raise--;
      if (inp.use && !this.act) this.start(pos, tg);
      if (this.act) this.runAct(pos);
      else if (this.raise > 0) this.moveArm(pos, { cab: this.cab, boom: 66, stick: -150, bucket: -40 });
      else if (this.road) { const w = Math.sin(this.t * 0.13); this.moveArm(pos, { cab: this.heading, ...this.solve(4.7 + w * 0.6, 0.55 + Math.max(0, w) * 0.25, -105 - w * 25) }); }
      else if (moving && this.moveT > 8) this.moveArm(pos, { cab: inp.yaw, ...this.solve(4.4, 2.3, -150) });
      else if (tg && tg.r < REACH + 3 && tg.r > 2.2) { const p = { x: tg.p.x + tg.n[0] * 0.9, y: tg.p.y + tg.n[1] * 0.9 + 0.25, z: tg.p.z + tg.n[2] * 0.9 }, q = this.toArm(pos, p); this.moveArm(pos, { cab: q.cab, ...this.solve(clamp(q.r, 3, REACH - 0.3), clamp(q.y, -5, 6), this.load > 0 ? -165 : -100) }); }
      else this.moveArm(pos, { cab: inp.yaw, ...this.solve(5.6, 1.6, this.load > 0 ? -165 : -110) });
      this.moveT = moving ? (this.moveT ?? 0) + 1 : 0; this.prop("engine", moving || this.act || this.hyd > 0 ? 2 : 1); this.prop("vl", clamp(this.vl, -1, 1)); this.prop("vr", clamp(this.vr, -1, 1));
    } else {
      this.idle++; this.road = null; this.act = null; this.speed = 0; this.turn = 0; if (this.idle > 60) { this.prop("engine", 0); this.prop("hyd", false); return; } // mesin mati, hemat performa
      const v = this.e.getVelocity(); if (Math.hypot(v.x, v.z) > 0.003) this.e.applyImpulse({ x: -v.x, y: 0, z: -v.z }); this.prop("vl", 0); this.prop("vr", 0); this.moveArm(pos, { cab: this.cab, ...this.solve(5.2, 0.12, -112) }, 0.7); this.prop("engine", this.idle < 50 ? 1 : 0);
    }
    this.e.setRotation({ x: 0, y: wrap(this.cab) }); this.prop("heading", this.heading); this.prop("cab", this.cab); this.prop("boom", this.boom); this.prop("stick", this.stick); this.prop("bucket", this.bucket); this.prop("tilt", this.tilt); this.prop("load", this.load); this.prop("hyd", this.hyd > 0);
  }
}
