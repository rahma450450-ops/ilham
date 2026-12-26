// Modul dunia 3D: ruang toko, perabot, pelanggan, cahaya siang-malam, dan kamera.
import * as T from '../lib/three.module.min.js';
import { G, bus, clamp } from './state.js';
import { NPC, RACK_X } from './npc.js';
import { CFG } from './storage.js';
import { drawCard, drawPack, mix } from './art.js';

export const W = { ok: false, scene: null, cam: null, r: null, canvas: null, custom: null };
const lam = (c, o = {}) => new T.MeshLambertMaterial({ color: c, ...o });
const vmat = new T.MeshLambertMaterial({ vertexColors: true });
let root, people = new Map(), slots = [], sun, hemi, lamps = [], bulbs = [], skyMat, winMat, keeper, ray = new T.Raycaster(), picks = [];
const view = { az: 0.1, pol: 0.98, dist: 1, taz: 0.1, tpol: 0.98, tdist: 1, drag: null, moved: 0, x: 0, tx: 0 };

// Menggabung banyak bentuk sederhana jadi satu geometri berwarna, supaya hemat draw call di HP.
class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const h = g.index ? g.toNonIndexed() : g, m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
    h.applyMatrix4(m); const k = new T.Color(col), a = h.attributes.position.array, b = h.attributes.normal.array;
    for (let i = 0; i < a.length; i += 3) { this.p.push(a[i], a[i + 1], a[i + 2]); this.n.push(b[i], b[i + 1], b[i + 2]); this.c.push(k.r, k.g, k.b); } return this;
  }
  box(w, h, d, col, x, y, z, ry = 0, rx = 0, rz = 0) { return this.add(new T.BoxGeometry(w, h, d), col, x, y, z, rx, ry, rz); }
  cyl(r1, r2, h, col, x, y, z, s = 12, rx = 0, rz = 0) { return this.add(new T.CylinderGeometry(r1, r2, h, s), col, x, y, z, rx, 0, rz); }
  ball(r, col, x, y, z, sx = 1, sy = 1, sz = 1, s = 12) { return this.add(new T.SphereGeometry(r, s, Math.max(6, s * 0.7 | 0)), col, x, y, z, 0, 0, 0, sx, sy, sz); }
  mesh(m = vmat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; }
}
export function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
const sign = (text, w, h, bg, fg, x, y, z, ry = 0) => {
  const t = canvasTex(512, Math.round(512 * h / w), (c, W_, H) => { c.fillStyle = bg; c.fillRect(0, 0, W_, H); c.strokeStyle = fg; c.lineWidth = 8; c.strokeRect(12, 12, W_ - 24, H - 24); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; let s = H * 0.56; do { c.font = `${s}px "Lilita One", sans-serif`; s -= 2; } while (c.measureText(text).width > W_ - 64); c.fillText(text, W_ / 2, H / 2 + 3); });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.28 })); m.position.set(x, y, z); m.rotation.y = ry; return m;
};
const tag = (o, act) => { o.userData.act = act; picks.push(o); return o; };
const hitbox = (w, h, d, x, y, z, act) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); root.add(tag(m, act)); };

export function initWorld(canvas) {
  W.canvas = canvas;
  try { W.r = new T.WebGLRenderer({ canvas, antialias: CFG.quality !== 'rendah', powerPreference: 'high-performance' }); } catch { return false; }
  W.scene = new T.Scene(); W.cam = new T.PerspectiveCamera(38, 1, 0.1, 80); W.ok = true;
  hemi = new T.HemisphereLight(0xfff4e0, 0x6a5a4a, 1.5); W.scene.add(hemi);
  sun = new T.DirectionalLight(0xfff0d0, 2); sun.position.set(6, 10, 7); sun.shadow.camera.left = -8; sun.shadow.camera.right = 8; sun.shadow.camera.top = 8; sun.shadow.camera.bottom = -8; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.03; W.scene.add(sun);
  root = new T.Group(); W.scene.add(root);
  build(); applyQuality(); controls(canvas); resize();
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  bus.on('shelf', refreshShelf); bus.on('upgrade', rebuild); bus.on('cfg', applyQuality);
  return true;
}
export function applyQuality() {
  if (!W.ok) return; const q = CFG.quality, dpr = window.devicePixelRatio || 1;
  W.r.setPixelRatio({ rendah: Math.min(dpr, 1) * 0.8, sedang: Math.min(dpr, 1.5), tinggi: Math.min(dpr, 2.2) }[q]);
  const sh = q === 'tinggi'; if (W.r.shadowMap.enabled !== sh) { W.r.shadowMap.enabled = sh; W.r.shadowMap.type = T.PCFSoftShadowMap; sun.castShadow = sh; W.scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); }
  for (const l of lamps) l.visible = q !== 'rendah'; resize();
}
export function resize() { if (!W.ok) return; const w = innerWidth, h = innerHeight; W.r.setSize(w, h, false); for (const c of [W.cam, W.custom?.cam]) if (c) { c.aspect = w / h; c.updateProjectionMatrix(); } }

// ---------- Ruang toko ----------
const PAL = { wall: '#2a9490', wall2: '#e9d9b6', wood: '#b9773f', wood2: '#8a5430', dark: '#4a2f22', coral: '#ee5a41', cream: '#fff1d6', teal: '#0f5557' };
function build() {
  const up = G.s?.up || { rak: 2, bengkel: 2, kasir: 1, dekor: 3, arena: 1 }, k = new Kit(); picks = []; lamps = []; bulbs = [];
  // luar
  const ground = new T.Mesh(new T.PlaneGeometry(90, 60), lam('#9fb59a')); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.22; ground.receiveShadow = true; root.add(ground);
  k.box(40, 0.12, 3.6, '#c9c2b4', 0, -0.17, 6.3); k.box(60, 0.05, 6, '#5b6066', 0, -0.2, 11.2); for (let i = -6; i < 7; i++) k.box(1.6, 0.06, 0.16, '#f4e9c8', i * 4, -0.19, 11.2);
  for (const [x, z, s] of [[-9.5, 3.8, 1.2], [9.4, 3.4, 1], [-10.5, -3, 1.5], [10.5, -4, 1.4], [-4.5, -8, 1.6], [5, -8.4, 1.8]]) { k.cyl(0.14 * s, 0.2 * s, 1.6 * s, PAL.wood2, x, 0.6 * s, z, 7); k.ball(1.05 * s, '#4f9a52', x, 2 * s, z, 1, 0.9, 1, 9); k.ball(0.7 * s, '#66b35a', x + 0.5 * s, 2.5 * s, z + 0.3, 1, 0.9, 1, 8); }
  // lantai papan
  k.box(12.2, 0.2, 8.6, PAL.dark, 0, -0.12, 0); for (let i = 0; i < 12; i++) k.box(0.98, 0.05, 8.4, i % 2 ? '#c98a52' : '#c0814a', -5.5 + i, 0, 0);
  k.box(3.6, 0.02, 2.4, PAL.coral, 0.2, 0.035, 0.1); k.box(3.2, 0.022, 2, '#ffd27a', 0.2, 0.037, 0.1); k.box(2.9, 0.024, 1.7, PAL.coral, 0.2, 0.039, 0.1);
  k.box(1.7, 0.03, 0.8, '#3a6a68', 2, 0.04, 3.7);
  // dinding belakang dengan lis dan dinding samping rendah
  k.box(12.2, 3.9, 0.2, PAL.wall, 0, 1.95, -4.2); k.box(12.2, 1.05, 0.06, PAL.wall2, 0, 0.52, -4.07); k.box(12.2, 0.1, 0.12, PAL.wood, 0, 1.08, -4.05); k.box(12.2, 0.18, 0.3, PAL.wood2, 0, 3.92, -4.18);
  for (const d of [-1, 1]) { k.box(0.2, 3.9, 3, PAL.wall, d * 6.05, 1.95, -2.7); k.box(0.2, 1.1, 5.4, PAL.wall2, d * 6.05, 0.55, 1.5); k.box(0.3, 0.1, 5.5, PAL.wood2, d * 6.05, 1.14, 1.5); k.box(0.28, 0.12, 3.1, PAL.wood2, d * 6.05, 3.92, -2.7); }
  // batik kawung sederhana pada panel bawah
  for (let i = 0; i < 24; i++) for (const y of [0.32, 0.72]) k.add(new T.CircleGeometry(0.11, 4), i % 2 ? '#d98a5a' : '#c9a76a', -5.75 + i * 0.5, y, -4.03);
  // meja kasir
  k.box(1, 0.95, 2.7, PAL.coral, -3.6, 0.5, 0.7); k.box(1.2, 0.1, 2.9, PAL.cream, -3.6, 1.02, 0.7); k.box(0.06, 0.5, 2.3, '#d6432c', -3.07, 0.5, 0.7); for (let i = 0; i < 5; i++) k.box(0.02, 0.36, 0.36, '#ffd27a', -3.03, 0.5, -0.2 + i * 0.45, 0, Math.PI / 4);
  k.box(0.5, 0.22, 0.44, '#2f3a40', -3.75, 1.17, 1.25); k.box(0.06, 0.34, 0.44, '#24464a', -3.62, 1.44, 1.25, 0, 0, 0.3); k.box(0.3, 0.14, 0.4, '#f4c542', -3.6, 1.14, 0.1); k.box(0.24, 0.1, 0.34, '#5fb4d8', -3.6, 1.26, 0.1, 0.3);
  root.add(sign('KASIR', 1.5, 0.42, '#0f5557', '#fff1d6', -3.05, 0.62, 2.02 + 0.06)); hitbox(1.4, 1.6, 3.1, -3.6, 0.8, 0.7, 'kasir');
  // rak
  for (let r = 0; r < up.rak; r++) {
    const x = RACK_X[r]; k.box(2.35, 2.5, 0.12, '#8a4f2c', x, 1.35, -3.9); k.box(0.1, 2.6, 0.62, PAL.wood2, x - 1.2, 1.3, -3.66); k.box(0.1, 2.6, 0.62, PAL.wood2, x + 1.2, 1.3, -3.66); k.box(2.5, 0.12, 0.7, PAL.coral, x, 2.62, -3.64); k.box(2.35, 0.55, 0.6, PAL.wood, x, 0.3, -3.62);
    for (const y of [0.62, 1.56]) { k.box(2.32, 0.07, 0.62, PAL.wood, x, y, -3.62); k.box(2.32, 0.12, 0.03, '#ffd27a', x, y - 0.02, -3.3); }
    root.add(sign(['RAK A', 'RAK B', 'RAK C', 'RAK D'][r], 1, 0.3, '#ee5a41', '#fff1d6', x, 2.86, -3.6)); hitbox(2.5, 2.8, 0.9, x, 1.4, -3.5, 'rak:' + r);
  }
  // bengkel: meja dan mesin cetak
  k.box(1.1, 0.85, 2.4, PAL.wood, 5.2, 0.45, -1.9); k.box(1.25, 0.09, 2.55, PAL.cream, 5.2, 0.92, -1.9); const lv = up.bengkel, mc = ['#8fa3a6', '#5fa7c4', '#9a6fd0', '#e8a12a', '#e0445f'][lv - 1];
  k.box(0.86, 0.5 + lv * 0.06, 0.95, mc, 5.25, 1.24 + lv * 0.03, -2.45); k.box(0.7, 0.1, 0.8, '#2f3a40', 5.2, 1.55 + lv * 0.06, -2.45); k.box(0.36, 0.04, 0.6, '#fffaf0', 4.75, 1.06, -2.45); k.box(0.1, 0.1, 0.1, '#ff5a4a', 4.8, 1.38, -2.2); k.box(0.1, 0.1, 0.1, '#7fe08a', 4.8, 1.38, -2.4);
  k.cyl(0.1, 0.1, 0.26, '#e8502e', 5.45, 1.1, -1.5, 9); k.cyl(0.1, 0.1, 0.26, '#2f97cf', 5.45, 1.1, -1.24, 9); k.cyl(0.1, 0.1, 0.26, '#ffc93c', 5.45, 1.1, -0.98, 9); k.box(0.5, 0.02, 0.36, '#fffaf0', 5, 0.98, -1.2, 0.3); k.box(0.5, 0.02, 0.36, '#ffe6c0', 5.05, 1, -1.05, -0.2);
  root.add(sign('BENGKEL', 1.7, 0.42, '#0f5557', '#ffd27a', 5.92, 2.35, -1.9, -Math.PI / 2)); hitbox(1.4, 1.8, 2.7, 5.2, 0.9, -1.9, 'bengkel');
  // pemasok: tumpukan kardus
  for (const [x, y, z, s, r, c] of [[-5.1, 0.35, 3.3, 0.7, 0.1, '#c79a5f'], [-4.35, 0.3, 3.5, 0.6, -0.2, '#d6ab70'], [-5, 0.98, 3.3, 0.56, 0.35, '#d6ab70'], [-5.3, 0.3, 2.6, 0.6, -0.1, '#b98a50']]) { k.box(s, s, s, c, x, y, z, r); k.box(s * 0.2, s * 1.01, s * 1.01, '#f0dcae', x, y, z, r); }
  root.add(sign('PEMASOK', 1.3, 0.34, '#ee5a41', '#fff1d6', -4.75, 1.62, 3.4)); hitbox(1.7, 1.9, 1.6, -4.8, 0.9, 3.2, 'pemasok');
  // meja arena
  const ac = ['#7a4f34', '#3a5fa0', '#8a2f4a'][up.arena]; k.cyl(1.02, 0.94, 0.12, ac, 3.9, 0.86, 1.4, 20); k.cyl(0.88, 0.88, 0.03, ['#4f8a6a', '#5fb4d8', '#ffc93c'][up.arena], 3.9, 0.93, 1.4, 20); k.cyl(0.2, 0.42, 0.8, PAL.dark, 3.9, 0.4, 1.4, 10); k.box(0.02, 0.02, 1.6, '#fff', 3.9, 0.955, 1.4); for (const [x, z, r] of [[3.55, 1.15, 0.1], [3.55, 1.5, -0.1], [4.25, 1.2, 0.05], [4.25, 1.6, 0.1]]) k.box(0.2, 0.02, 0.28, x < 3.9 ? '#ee5a41' : '#2f97cf', x, 0.96, z, r);
  for (const [x, z] of [[2.55, 1.4], [5.25, 1.4]]) { k.cyl(0.32, 0.32, 0.09, PAL.coral, x, 0.55, z, 12); k.cyl(0.05, 0.05, 0.5, PAL.dark, x, 0.26, z, 6); k.cyl(0.25, 0.25, 0.04, PAL.dark, x, 0.03, z, 10); }
  root.add(sign('ARENA', 1.1, 0.34, '#0f5557', '#fff1d6', 3.9, 0.42, 2.0)); hitbox(3.2, 1.3, 2, 3.9, 0.65, 1.4, 'arena');
  // lampu gantung
  for (const [x, z] of [[-3, 0.4], [0.4, -1.4], [3.8, 0.6]]) { k.cyl(0.015, 0.015, 1.1, '#2a2a2a', x, 3.55, z, 5); k.cyl(0.1, 0.38, 0.28, PAL.coral, x, 2.95, z, 14); const b = new T.Mesh(new T.SphereGeometry(0.13, 10, 8), new T.MeshBasicMaterial({ color: '#fff2c0' })); b.position.set(x, 2.82, z); root.add(b); bulbs.push(b); const l = new T.PointLight(0xffc27a, 0, 7.5, 1.6); l.position.set(x, 2.6, z); root.add(l); lamps.push(l); }
  // jendela di dinding belakang kiri/kanan
  winMat = new T.MeshBasicMaterial({ color: '#bfe8f5' }); for (const x of [-0.1 + 0]) if (up.rak < 3) { k.box(1.9, 1.35, 0.08, PAL.wood2, 4.3, 2.35, -4.08); const w = new T.Mesh(new T.PlaneGeometry(1.65, 1.1), winMat); w.position.set(4.3 + x * 0, 2.35, -4.03); root.add(w); k.box(0.07, 1.1, 0.04, PAL.wood2, 4.3, 2.35, -4.0); k.box(1.65, 0.07, 0.04, PAL.wood2, 4.3, 2.35, -4.0); }
  if (up.rak < 4) { k.box(1.9, 1.35, 0.08, PAL.wood2, -4.2, 2.35, -4.08); const w = new T.Mesh(new T.PlaneGeometry(1.65, 1.1), winMat); w.position.set(-4.2, 2.35, -4.03); root.add(w); k.box(0.07, 1.1, 0.04, PAL.wood2, -4.2, 2.35, -4.0); k.box(1.65, 0.07, 0.04, PAL.wood2, -4.2, 2.35, -4.0); }
  // dekorasi bertingkat
  if (up.dekor > 0) { for (const [x, z, s] of [[5.55, 3.2, 1], [-5.6, -3.4, 0.9], [2.95, -3.75, 0.7]]) { k.cyl(0.24 * s, 0.17 * s, 0.42 * s, '#d9723f', x, 0.22 * s, z, 10); for (let i = 0; i < 7; i++) k.add(new T.ConeGeometry(0.1 * s, 0.9 * s, 4), i % 2 ? '#4f9a52' : '#6cbf5e', x + Math.cos(i) * 0.16 * s, 0.82 * s, z + Math.sin(i) * 0.16 * s, Math.sin(i) * 0.5, 0, -Math.cos(i) * 0.5); } }
  if (up.dekor > 1) for (let i = 0; i < 26; i++) { const x = -5.8 + i * 0.465; k.add(new T.CircleGeometry(0.17, 3), ['#ee5a41', '#ffd27a', '#fff1d6', '#5fb4d8'][i % 4], x, 3.55 - Math.abs(Math.sin(i * 0.42)) * 0.22, -3.96, 0, 0, -Math.PI / 2); }
  root.add(k.mesh());
  if (up.dekor > 1) for (const [x, y, id, rz] of [[5.94, 2.3, 'suryakala~n', 1], [-5.94, 2.4, 'samudrala~n', -1]]) { if (x > 0) continue; const t = canvasTex(300, 420, c => drawCard(c, id)); const m = new T.Mesh(new T.PlaneGeometry(1.3, 1.82), lam('#fff', { map: t })); m.position.set(x, y, -2.6); m.rotation.y = -rz * Math.PI / 2; root.add(m); }
  if (up.dekor > 2) { const n = sign(G.s?.shop?.toUpperCase().slice(0, 18) || 'KEDAI ARKANA', 4.2, 0.62, '#12302f', '#ff8f6a', 0.1, 3.4, -4.0); n.material.emissiveIntensity = 0.95; root.add(n); }
  // langit
  skyMat = new T.Color('#bfe8f5'); W.scene.background = skyMat; W.scene.fog = new T.Fog(skyMat, 24, 52);
  // penjaga toko dan kasir pembantu
  keeper = person(['#c98d5e', '#2a1a14', '#ee5a41', '#24464a', 'short', 'apron'], 1); keeper.position.set(-4.65, 0.03, 0.5); keeper.rotation.y = Math.PI / 2; root.add(keeper);
  if (up.kasir) { const h = person(['#dba980', '#2b1712', '#2f97cf', '#24464a', 'bun', 'apron'], 0.96); h.position.set(-4.65, 0.03, 1.5); h.rotation.y = Math.PI / 2; root.add(h); }
  slots = []; for (let i = 0; i < up.rak * 6; i++) { const r = Math.floor(i / 6), g = new T.Group(); g.position.set(RACK_X[r] + ((i % 3) - 1) * 0.74, (i % 6 < 3 ? 1.6 : 0.66), -3.5); root.add(g); slots.push(g); }
  slots.forEach((_, i) => refreshShelf(i));
}
function dispose(o) { o.traverse(m => { if (m.geometry && !m.geometry.userData.keep) m.geometry.dispose(); if (m.material) for (const x of [].concat(m.material)) { x.map?.dispose(); if (x !== vmat) x.dispose(); } }); }
export function rebuild() { if (!W.ok) return; for (const [, p] of people) W.scene.remove(p); people.clear(); W.scene.remove(root); dispose(root); root = new T.Group(); W.scene.add(root); build(); applyQuality(); }
const texC = new Map();
function slotTex(x) { const id = x.kind + x.key; if (!texC.has(id)) { if (texC.size > 60) { const k = texC.keys().next().value; texC.get(k).dispose(); texC.delete(k); } texC.set(id, x.kind === 'pack' ? canvasTex(200, 280, c => drawPack(c, x.key)) : canvasTex(225, 315, c => { c.scale(0.75, 0.75); drawCard(c, x.key); })); } return texC.get(id); }
const cardG = new T.PlaneGeometry(0.52, 0.73), packG = new T.PlaneGeometry(0.5, 0.7); cardG.userData.keep = packG.userData.keep = 1; const backG = new T.BoxGeometry(0.5, 0.7, 1); backG.userData.keep = 1;
export function refreshShelf(i) {
  const g = slots[i]; if (!g) return; g.children.slice().forEach(c => { g.remove(c); c.material.dispose(); }); const x = G.s?.shelf[i]; if (!x) return;
  const d = Math.min(0.24, 0.02 + x.qty * 0.03), b = new T.Mesh(backG, lam(x.kind === 'pack' ? '#d8d8d8' : '#f7ecd2')); b.scale.set(1, 1, d); b.position.set(0, 0.38, -d / 2 - 0.005); b.rotation.x = -0.12;
  const f = new T.Mesh(x.kind === 'pack' ? packG : cardG, new T.MeshLambertMaterial({ map: slotTex(x), transparent: true, alphaTest: 0.3 })); f.position.set(0, 0.38, 0.004); f.rotation.x = -0.12; g.add(b, f);
}

// ---------- Orang ----------
function person(l, size) {
  const [sk, hr, sh, pt, st, ex] = l, k = new Kit(), g = new T.Group(), ink = '#1f2a2c';
  k.cyl(0.19, 0.25, 0.56, sh, 0, 0.88, 0, 12); k.ball(0.19, sh, 0, 1.15, 0, 1.12, 0.6, 0.9); k.cyl(0.24, 0.22, 0.14, pt, 0, 0.6, 0, 12); if (ex === 'apron') { k.box(0.3, 0.46, 0.06, '#fff1d6', 0, 0.84, 0.21); k.box(0.12, 0.12, 0.04, '#ee5a41', 0, 0.86, 0.25); } if (ex === 'tie') k.box(0.07, 0.34, 0.04, '#b3303a', 0, 0.98, 0.21); if (ex === 'bag') k.box(0.32, 0.42, 0.18, '#7a4a2a', 0, 0.94, -0.28);
  k.cyl(0.07, 0.08, 0.12, sk, 0, 1.26, 0, 8); k.ball(0.235, sk, 0, 1.5, 0, 1, 1.06, 0.96, 16); for (const d of [-1, 1]) { k.ball(0.034, ink, d * 0.085, 1.51, 0.212, 1, 1.3, 0.6, 7); k.ball(0.04, sk, d * 0.235, 1.48, 0, 0.6, 1, 1, 6); k.box(0.075, 0.018, 0.02, hr === '#cfcac4' ? '#8a8580' : hr, d * 0.088, 1.585, 0.21, 0, 0, d * -0.12); } k.box(0.09, 0.018, 0.02, '#7a3a2a', 0, 1.405, 0.215); k.ball(0.028, mix(sk, '#5a2f1a', 0.18), 0, 1.46, 0.232, 1, 1, 1, 6); if (ex === 'glasses') for (const d of [-1, 1]) k.add(new T.TorusGeometry(0.056, 0.011, 5, 12), ink, d * 0.086, 1.51, 0.228);
  const scarf = hr === '#5a4a44' ? '#d98a5a' : '#4f7fb0';
  if (st === 'hijab') { k.ball(0.27, scarf, 0, 1.54, -0.045, 1, 1.06, 0.95, 14); k.cyl(0.2, 0.32, 0.36, scarf, 0, 1.2, -0.03, 12); k.ball(0.205, sk, 0, 1.495, 0.075, 1, 1.05, 0.8, 14); }
  else { k.ball(0.25, hr, 0, 1.56, -0.04, 1.02, 0.95, 0.98, 14); if (st === 'long') k.box(0.42, 0.5, 0.14, hr, 0, 1.33, -0.17); if (st === 'bun') k.ball(0.12, hr, 0, 1.83, -0.08); if (st === 'pigtail') for (const d of [-1, 1]) k.ball(0.11, hr, d * 0.3, 1.48, -0.04, 1, 1.3, 1); if (st === 'spiky') for (let i = 0; i < 7; i++) k.add(new T.ConeGeometry(0.08, 0.2, 5), hr, Math.cos(i * 0.9) * 0.14, 1.78 - (i % 2) * 0.03, Math.sin(i * 0.9) * 0.14 - 0.03, Math.sin(i * 0.9) * 0.6, 0, -Math.cos(i * 0.9) * 0.6); }
  if (ex === 'cap') { k.ball(0.265, '#e8502e', 0, 1.6, -0.02, 1, 0.82, 1, 14); k.box(0.3, 0.035, 0.22, '#c23a22', 0, 1.6, 0.27); } if (ex === 'peci') k.cyl(0.2, 0.235, 0.22, '#22262e', 0, 1.76, -0.02, 14);
  g.add(k.mesh()); g.userData.limbs = [];
  const limb = (c1, c2, w, h, x, y) => { const q = new Kit(); q.cyl(w, w * 0.88, h, c1, 0, -h / 2, 0, 8); c2 === 'shoe' ? q.box(w * 2, 0.09, w * 3.2, ink, 0, -h, 0.04) : q.ball(w * 1.05, c2, 0, -h, 0, 1, 1, 1, 7); const m = q.mesh(); m.position.set(x, y, 0); g.add(m); g.userData.limbs.push(m); };
  limb(pt, 'shoe', 0.095, 0.5, -0.115, 0.56); limb(pt, 'shoe', 0.095, 0.5, 0.115, 0.56); limb(sh, sk, 0.062, 0.44, -0.27, 1.13); limb(sh, sk, 0.062, 0.44, 0.27, 1.13);
  g.userData.limbs[2].rotation.z = -0.12; g.userData.limbs[3].rotation.z = 0.12;
  const s = new T.Mesh(new T.CircleGeometry(0.34, 16), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.2, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.position.y = 0.045; g.add(s); g.scale.setScalar(size); return g;
}
function syncPeople(t, dt) {
  const live = new Set();
  for (const c of NPC.list) {
    live.add(c.id); let p = people.get(c.id);
    if (!p) { p = person(c.look, c.size); p.userData.cid = c.id; p.traverse(m => { m.userData.act = 'npc:' + c.id; }); p.rotation.y = c.dir; W.scene.add(p); people.set(c.id, p); }
    p.position.set(c.x, 0.03 + (c.moving ? Math.abs(Math.sin(t * 9 + c.id)) * 0.035 : 0), c.z); let d = c.dir - p.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); p.rotation.y += d * Math.min(1, dt * 9);
    const L = p.userData.limbs, a = c.moving ? Math.sin(t * 9 + c.id) * 0.62 : 0; L[0].rotation.x = a; L[1].rotation.x = -a; L[2].rotation.x = -a * 0.8 + (c.st === 'browse' ? -0.7 : 0); L[3].rotation.x = a * 0.8;
  }
  for (const [id, p] of people) if (!live.has(id)) { W.scene.remove(p); dispose(p); people.delete(id); }
}

// ---------- Cahaya mengikuti jam ----------
const KEYS = [[480, '#cfeaf2', '#ffe2b0', 2.2, 2.3, 0], [720, '#a9ddf5', '#fff6e4', 2.5, 2.5, 0], [930, '#bfe0ee', '#fff0d0', 2.3, 2.3, 0.1], [1050, '#ffb27a', '#ff9a5a', 1.9, 1.7, 0.7], [1125, '#5a4a7a', '#c08ad0', 0.8, 1.3, 1], [1200, '#1a2747', '#7a90d0', 0.5, 1.05, 1], [1320, '#0f1830', '#6a80c0', 0.4, 0.95, 1]];
const cA = new T.Color(), cB = new T.Color();
function daylight(m) {
  let i = 0; while (i < KEYS.length - 2 && m > KEYS[i + 1][0]) i++; const a = KEYS[i], b = KEYS[i + 1], f = clamp((m - a[0]) / (b[0] - a[0]), 0, 1), L = (x, y) => x + (y - x) * f;
  skyMat.copy(cA.set(a[1])).lerp(cB.set(b[1]), f); W.scene.fog.color.copy(skyMat); winMat.color.copy(skyMat); sun.color.copy(cA.set(a[2])).lerp(cB.set(b[2]), f); sun.intensity = L(a[3], b[3]); hemi.intensity = L(a[4], b[4]) + (CFG.quality === 'rendah' ? L(a[5], b[5]) * 0.5 : 0); const n = L(a[5], b[5]);
  for (const l of lamps) l.intensity = n * 16; for (const l of bulbs) l.material.color.set(n > 0.3 ? '#fff2c0' : '#d8cfc0'); sun.position.set(8 - (m - 480) / 60, 9, 6);
}

// ---------- Kamera & sentuhan ----------
function controls(el) {
  const pts = new Map(); let pinch = 0;
  el.addEventListener('pointerdown', e => { el.setPointerCapture?.(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); view.moved = 0; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  el.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); view.moved += Math.abs(dx) + Math.abs(dy);
    if (W.custom) return; if (pts.size === 1) { view.taz = clamp(view.taz - dx * 0.0045, -0.85, 0.85); view.tpol = clamp(view.tpol - dy * 0.004, 0.55, 1.32); } else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.tdist = clamp(view.tdist * pinch / d, 0.5, 1.25); pinch = d; view.tx = clamp(view.tx - dx * 0.006, -4, 4); }
  });
  const up = e => { const had = pts.delete(e.pointerId); if (had && e.type === 'pointerup' && view.moved < 9 && !pts.size) tap(e.clientX, e.clientY); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { e.preventDefault(); view.tdist = clamp(view.tdist * (1 + e.deltaY * 0.0009), 0.5, 1.25); }, { passive: false });
}
function tap(px, py) {
  if (W.custom || !G.playing) return; ray.setFromCamera(new T.Vector2(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2), W.cam);
  const list = [...picks]; for (const p of people.values()) list.push(p.children[0]); const h = ray.intersectObjects(list, false)[0]; if (h) bus.emit('tap3d', h.object.userData.act);
}
export function camPreset(x, d, az, pol) { view.tx = x; view.tdist = d; view.taz = az; view.tpol = pol; }
export function resetCam() { camPreset(0, 1, 0.1, 0.98); }
const V = new T.Vector3();
export function project(x, y, z) { V.set(x, y, z).project(W.cam); return [(V.x + 1) / 2 * innerWidth, (1 - V.y) / 2 * innerHeight, V.z < 1]; }

let t = 0;
export function render(dt, menu) {
  if (!W.ok) return; t += dt;
  if (W.custom) { W.custom.update(dt, t); W.r.render(W.custom.scene, W.custom.cam); return; }
  if (menu) { view.taz = Math.sin(t * 0.12) * 0.35; view.tpol = 1.12; view.tdist = 0.92; }
  const k = 1 - Math.exp(-dt * 7); for (const [a, b] of [['az', 'taz'], ['pol', 'tpol'], ['dist', 'tdist'], ['x', 'tx']]) view[a] += (view[b] - view[a]) * k;
  const as = innerWidth / innerHeight, base = as > 1.5 ? 12.4 : as > 1 ? 12.4 * 1.5 / as : clamp(17 / as, 17, 27), r = base * view.dist, ty = menu ? 1.5 : as > 1 ? 0.35 : 0.4;
  W.cam.position.set(view.x + Math.sin(view.az) * Math.sin(view.pol) * r, ty + Math.cos(view.pol) * r, Math.cos(view.az) * Math.sin(view.pol) * r - 0.4); W.cam.lookAt(view.x, ty, -0.4);
  daylight(G.s && G.playing ? G.s.min : 1040); if (keeper) { const q = Math.sin(t * 2) * 0.02; keeper.scale.set(1, 1 + q, 1); }
  syncPeople(t, dt); W.r.render(W.scene, W.cam);
}
export { T, Kit, vmat };
