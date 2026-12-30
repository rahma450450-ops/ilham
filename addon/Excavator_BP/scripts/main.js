import { world, system, ItemStack, ItemLockMode, MolangVariableMap } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { Machine, SIZES, WIDTHS } from "./machine.js";

const TYPE = "ilham:excavator";
const KIT = ["gali", "timbun", "rata", "jalan", "panel"];
const NAMES = { gali: "§6⛏ GALI", timbun: "§e▼ TIMBUN", rata: "§b▬ RATAKAN", jalan: "§a▲ JALAN" };
const machines = new Map(); // id entity -> Machine
const drivers = new Map();  // id player -> { m, moved, slot, use }

export function machineOf(e) { let m = machines.get(e.id); if (!m || !m.e.isValid) { m = new Machine(e); machines.set(e.id, m); } return m; }
const mount = (p) => { try { const e = p.getComponent("minecraft:riding")?.entityRidingOn; return e?.typeId === TYPE ? e : undefined; } catch { return undefined; } };

// ---------- perlengkapan kontrol di hotbar ----------
function giveKit(p) {
  const c = p.getComponent("minecraft:inventory").container, moved = [];
  for (let i = 0; i < KIT.length; i++) {
    const old = c.getItem(i);
    if (old) { let to = -1; for (let s = 9; s < c.size; s++) if (!c.getItem(s)) { to = s; break; } if (to < 0) { p.sendMessage("§e[Ekskavator] Inventori penuh. Tombol lompat tetap bisa dipakai untuk menggali."); break; } c.moveItem(i, to, c); moved.push([i, to, old.typeId, old.amount]); }
    const it = new ItemStack("ilham:ctl_" + KIT[i]); it.lockMode = ItemLockMode.slot; it.keepOnDeath = false; c.setItem(i, it);
  }
  p.selectedSlotIndex = 0; return moved;
}
function takeKit(p, moved = []) {
  try {
    const c = p.getComponent("minecraft:inventory")?.container; if (!c) return;
    for (let i = 0; i < c.size; i++) if (c.getItem(i)?.typeId.startsWith("ilham:ctl_")) c.setItem(i, undefined);
    for (const [from, to, id, n] of moved) { const it = c.getItem(to); if (it?.typeId === id && it.amount === n && !c.getItem(from)) c.moveItem(to, from, c); }
  } catch { /* pemain sudah keluar */ }
}

function readInput(p, d) {
  const v = p.inputInfo.getMovementVector(), r = p.getRotation(); const jump = p.inputInfo.getButtonState("Jump") === "Pressed"; const use = jump || d.use > 0; if (d.use > 0) d.use--;
  return { mx: v.x, my: v.y, yaw: r.y, head: p.getHeadLocation(), dir: p.getViewDirection(), use, jump };
}
function marker(p, m) {
  const t = m.tg; if (!t || m.act || m.road) return; const v = new MolangVariableMap(), col = !t.ok ? [1, 0.25, 0.2] : m.cfg.mode === "timbun" ? [1, 0.85, 0.3] : [0.3, 1, 0.45];
  v.setFloat("variable.cr", col[0]); v.setFloat("variable.cg", col[1]); v.setFloat("variable.cb", col[2]); v.setFloat("variable.size", m.cfg.mode === "rata" ? 2.5 : m.cfg.size === 0 ? 0.5 : 1.5);
  try { p.spawnParticle("ilham:aim_" + (t.n[1] ? "y" : t.n[0] ? "x" : "z"), { x: t.b.x + 0.5 + t.n[0] * 0.53, y: t.b.y + 0.5 + t.n[1] * 0.53, z: t.b.z + 0.5 + t.n[2] * 0.53 }, v); } catch { /* tak termuat */ }
}
function hud(p, m) {
  const c = m.cfg; if (m.msg && m.msg.until > m.t) return p.onScreenDisplay.setActionBar(m.msg.text);
  const ex = c.mode === "jalan" ? `${WIDTHS[c.width]} blok ${["datar", "menanjak", "menurun"][c.grade]} ${m.road ? "§a[AKTIF]" : "§7[mati]"}` : c.mode === "rata" ? "5x5" : SIZES[c.size].split(" ")[0]; const s = Math.abs(m.speed * 72).toFixed(0);
  p.onScreenDisplay.setActionBar(`${NAMES[c.mode]} §f${ex} §8| §fMuatan ${m.used()}/54 §8| §f${s} km/j`);
}

// ---------- panel ----------
async function panel(p, m) {
  const f = await new ActionFormData().title("Panel Ekskavator EX-200").body(`Muatan: ${m.used()}/54 slot`).button("Ambil semua muatan").button("Setelan").button("Klakson").button("Cara pakai").button("Kemas jadi item").show(p);
  if (f.canceled || !m.e.isValid) return; const e = m.e;
  if (f.selection === 0) {
    const a = m.inv, b = p.getComponent("minecraft:inventory").container; let left = 0; for (let i = 0; i < a.size; i++) if (a.getItem(i)) { a.transferItem(i, b); if (a.getItem(i)) left++; }
    m.load = left ? 0.4 : 0; p.sendMessage(left ? `§e[Ekskavator] Inventori penuh, sisa ${left} slot di mesin.` : "§a[Ekskavator] Semua muatan dipindahkan.");
  } else if (f.selection === 1) {
    const c = m.cfg, r = await new ModalFormData().title("Setelan Ekskavator").dropdown("Gaya kemudi", ["Mudah (ikut arah pandang)", "Realistis (rantai kiri/kanan)"], { defaultValueIndex: c.drive }).toggle("Kecepatan tinggi", { defaultValue: c.fast })
      .dropdown("Ukuran bucket", SIZES, { defaultValueIndex: c.size }).dropdown("Lebar jalan", WIDTHS.map((w) => w + " blok"), { defaultValueIndex: c.width }).dropdown("Kemiringan jalan", ["Datar (potong bukit, isi lubang)", "Menanjak", "Menurun"], { defaultValueIndex: c.grade })
      .toggle("Jalan lurus otomatis (90°)", { defaultValue: c.straight }).toggle("Izinkan bongkar bangunan", { defaultValue: c.demolish }).show(p);
    if (r.canceled || !e.isValid) return; const v = r.formValues; Object.assign(c, { drive: v[0], fast: v[1], size: v[2], width: v[3], grade: v[4], straight: v[5], demolish: v[6] }); if (m.road) m.road.axis = undefined; m.saveCfg(); m.say("§aSetelan disimpan");
  } else if (f.selection === 2) m.sound("ilham.excavator.horn", e.location);
  else if (f.selection === 3) new ActionFormData().title("Cara Pakai").body("§6Jalan:§r stik / WASD\n§6Arah lengan:§r lihat ke titik yang mau digarap\n§6Gali:§r pilih ikon Gali, tahan LOMPAT atau pakai item\n§6Timbun:§r menuang isi muatan di titik bidik\n§6Ratakan:§r meratakan 5x5 setinggi rantai\n§6Bikin Jalan:§r pakai item untuk ON/OFF, lalu dorong maju\n§6Turun:§r jongkok\n\nKotak bidik §ahijau§r = terjangkau, §cmerah§r = terlalu jauh / dekat.").button("Mengerti").show(p);
  else if (f.selection === 4) { const at = p.location, inv = m.inv; for (let i = 0; i < inv.size; i++) { const it = inv.getItem(i); if (it) { inv.setItem(i, undefined); e.dimension.spawnItem(it, at); } } machines.delete(m.id); e.getComponent("minecraft:rideable")?.ejectRiders(); e.dimension.spawnItem(new ItemStack("ilham:excavator_spawn_egg"), at); e.remove(); }
}

world.afterEvents.itemUse.subscribe(({ source: p, itemStack: it }) => {
  if (!it.typeId.startsWith("ilham:ctl_")) return; const d = drivers.get(p.id); if (!d) return; const k = it.typeId.slice(10), m = d.m;
  if (k === "panel") panel(p, m).catch(() => { /* UI sibuk */ }); else if (k === "jalan") { if (system.currentTick - (d.last ?? -99) > 8) m.toggleRoad(m.e.location); d.last = system.currentTick; } else d.use = 6;
});

function tickPlayer(p, seen) {
  const e = mount(p); let d = drivers.get(p.id);
  if (d && (!e || d.m.id !== e.id)) { drivers.delete(p.id); takeKit(p, d.moved); d = undefined; }
  if (!e) return; const m = machineOf(e); if (!d) { takeKit(p); d = { m, moved: giveKit(p), use: 0, slot: -1 }; drivers.set(p.id, d); m.say("§aLihat titiknya, tahan LOMPAT / pakai item untuk bekerja", 80); }
  d.m = m; const slot = p.selectedSlotIndex; if (slot !== d.slot) { d.slot = slot; const k = p.getComponent("minecraft:inventory").container.getItem(slot)?.typeId; const n = k?.startsWith("ilham:ctl_") ? k.slice(10) : undefined; if (n && n !== "panel" && n !== m.cfg.mode) { m.cfg.mode = n; m.saveCfg(); if (n !== "jalan") m.road = null; } }
  const inp = readInput(p, d); if (m.cfg.mode === "jalan" && inp.jump && !d.jump) m.toggleRoad(e.location); d.jump = inp.jump; seen.add(m.id); m.tick(inp);
  if (m.t % 2 === 0) marker(p, m); if (m.t % 4 === 0) hud(p, m);
}
system.runInterval(() => {
  const seen = new Set();
  for (const p of world.getAllPlayers()) if (p) try { tickPlayer(p, seen); } catch (err) { console.warn("[Ekskavator] " + err + "\n" + err?.stack); }
  for (const [id, m] of machines) { if (seen.has(id)) continue; if (!m.e.isValid) { machines.delete(id); continue; } if (m.idle <= 61) try { m.tick(null); } catch (err) { console.warn("[Ekskavator] " + err); } }
}, 1);
world.afterEvents.playerSpawn.subscribe(({ player }) => { if (!mount(player)) takeKit(player); });
world.afterEvents.playerLeave.subscribe(({ playerId }) => drivers.delete(playerId));
world.afterEvents.entityRemove.subscribe(({ removedEntityId }) => machines.delete(removedEntityId));
