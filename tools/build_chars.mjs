// node tools/build_chars.mjs <scratch>  -> assets/chars.{bin,json}, assets/ch/*.webp
import { load, worlds, samplePose, gather, merge, weld, simplify, Pack, rgba, webp, T, fs } from './lib.mjs';
import { BONES, PARENT, mapBones, canon } from './humanoid.mjs';
const S = process.argv[2] || '/tmp/scratch', OUT = 'assets/ch/', TX = 1024; fs.mkdirSync(OUT, { recursive: true });
const RB = 'Microsoft Rocketbox (MIT)';
const Z = (id, n) => ({ id: n, file: `rb/${id}.web.glb`, rig: 'rb', src: id });
const LIST = [
  Z('delivery-male-01', 'ojol'), Z('construction-male-07', 'tukang'), Z('medical-female-01', 'perawat'), Z('medical-male-04', 'bedah'), Z('police-male-01', 'polisi'),
  Z('business-male-07', 'kantoran'), Z('female-adult-01', 'ibu1'), Z('female-adult-03', 'ibu2'), Z('male-adult-07', 'bapak1'), Z('male-adult-10', 'bapak2'),
  Z('male-adult-13', 'bapak3'), Z('male-adult-16', 'mas1'), Z('sports-male-04', 'olahraga'), Z('military-male-04', 'tentara'),
  Z('military-male-01', 'npc_bagas'), Z('female-adult-06', 'npc_ratna'), Z('male-adult-14', 'npc_harun'), Z('female-adult-12', 'npc_dinda'),
  { id: 'ghoul', file: 'glb2/f37f43b23fd541df8a2926571acfce70.glb', raw: 'glb/f37f43b23fd541df8a2926571acfce70.glb', rig: 'gh', t: 0, h: 1.86, skin: 1 },
  { id: 'kurus', raw: 'glb/73ef58af341e46afba1da53366ed79cf.glb', rig: 'bh', h: 1.8, skin: 1 },
  { id: 'raksasa', raw: 'glb/a024c6592c85493ea36f66e74903736f.glb', rig: 'mx', h: 2.45, skin: 0.7 },
  { id: 'penjerit', raw: 'glb/d2f9be4f379a410f8c88745921bde6a0.glb', rig: 'mx', h: 1.95, skin: 1 },
];
const only = process.argv[3] ? new Set(process.argv[3].split(',')) : null;
const pack = new Pack(), chars = [], tiles = []; let layer = 0, tileLayer = -1, tileN = 4;
const K = { pos: 3, nor: 3, uv: 2, lay: 1, jig: 1, bi: 4, bw: 4 };
const newTile = () => { if (tileN >= 4) { tileLayer = layer++; tileN = 0; tiles.push({ L: tileLayer, a: Buffer.alloc(TX * TX * 4), n: Buffer.alloc(TX * TX * 4, 128) }); } const t = tileN++; return { buf: tiles.at(-1), L: tileLayer, x: t & 1, y: t >> 1 }; };
const blit = (dst, src, x0, y0, s) => { for (let y = 0; y < s; y++) src.copy(dst, ((y0 + y) * TX + x0) * 4, y * s * 4, (y + 1) * s * 4); };
// tekstur normal: A = masker kulit (warna kulit di ruang YCbCr), B = roughness
async function maps(m, s, ro, forceSkin) {
  const a = await rgba(m.getBaseColorTexture(), s, s), n = await rgba(m.getNormalTexture(), s, s, [128, 128, 255, 255]), r = m.getMetallicRoughnessTexture() ? await rgba(m.getMetallicRoughnessTexture(), s, s) : null;
  for (let i = 0; i < s * s * 4; i += 4) {
    const R = a[i], G = a[i + 1], B = a[i + 2], cb = 128 - 0.169 * R - 0.331 * G + 0.5 * B, cr = 128 + 0.5 * R - 0.419 * G - 0.081 * B, y = 0.3 * R + 0.59 * G + 0.11 * B;
    const sk = Math.min(1, Math.max(0, 1 - Math.hypot((cb - 108) / 16, (cr - 150) / 13)) * 2.2) * Math.min(1, y / 60);
    n[i + 2] = r ? r[i + 1] : Math.min(255, Math.max(60, ro * 255 + (110 - y) * 0.18)); n[i + 3] = forceSkin !== undefined ? forceSkin * 255 : sk * 255; if (m.getAlphaMode() === 'OPAQUE') a[i + 3] = 255;
  }
  return [a, n];
}
for (const c of LIST) {
  if (only && !only.has(c.id)) continue;
  const doc = await load(`${S}/${c.raw || c.file}`), root = doc.getRoot(), skin = root.listSkins()[0], joints = skin.listJoints();
  const map = mapBones(joints, c.rig); let pose = c.t !== undefined ? samplePose(root.listAnimations()[0], c.t) : new Map();
  if (c.rig === 'rb') for (const j of joints) { const m = /([LR]) Finger(\d)(\d?)$/.exec(j.getName()); if (m) { const thumb = m[2] === '0', a = thumb ? 0.18 : m[3] ? 0.62 : 0.42; pose.set(j, { r: new T.Quaternion(...j.getRotation()).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -a)).toArray() }); } }
  if (c.rig === 'rb') pose.set(map.jaw, { r: new T.Quaternion(...map.jaw.getRotation()).toArray() });
  const W = worlds(doc, pose), C = canon(map, W), parts = gather(doc, W, p => p.getAttribute('JOINTS_0'));
  let y0 = 1e9, y1 = -1e9; for (const p of parts) for (let i = 1; i < p.pos.length; i += 3) { y0 = Math.min(y0, p.pos[i]); y1 = Math.max(y1, p.pos[i]); }
  const sc = c.h ? c.h / (y1 - y0) : 1, fix = v => v.sub(new T.Vector3(C.center.x, y0, C.center.z)).applyQuaternion(C.face).multiplyScalar(sc);
  const P = BONES.map(b => C.P[b].clone().setY(C.P[b].y - y0).multiplyScalar(sc));
  // joint asal -> tulang kanonik (leluhur terdekat)
  const inv = new Map(Object.entries(map).filter(([k]) => BONES.includes(k)).map(([k, n]) => [n, BONES.indexOf(k)]));
  const j2c = skin.listJoints().map(j => { for (let n = j; n && n.getParentNode; n = n.getParentNode()) if (inv.has(n)) return inv.get(n); return 0; });
  const mats = [...new Set(parts.map(p => p.mat))], ti = new Map();
  for (const m of mats) {
    const nm = m.getName(), isBody = c.rig !== 'rb' || /body/i.test(nm);
    if (isBody) { const L = layer++; const [a, n] = await maps(m, TX, 0.82, c.skin); ti.set(m, { L, x: 0, y: 0, s: 1 }); await webp(a, TX, TX, 4, `${OUT}${String(L).padStart(2, '0')}_a.webp`, 80); await webp(n, TX, TX, 4, `${OUT}${String(L).padStart(2, '0')}_n.webp`, 82, 60); }
    else { const t = newTile(), h = TX / 2, [a, n] = await maps(m, h, /head/i.test(nm) ? 0.56 : 0.6); blit(t.buf.a, a, t.x * h, t.y * h, h); blit(t.buf.n, n, t.x * h, t.y * h, h); ti.set(m, { L: t.L, x: t.x * 0.5, y: t.y * 0.5, s: 0.5 }); }
  }
  const v = new T.Vector3();
  for (const p of parts) {
    const n = p.pos.length / 3, t = ti.get(p.mat); p.lay = new Float32Array(n).fill(t.L); p.jig = new Float32Array(n); p.bi = new Float32Array(n * 4); p.bw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      fix(v.fromArray(p.pos, i * 3)).toArray(p.pos, i * 3); v.fromArray(p.nor, i * 3).applyQuaternion(C.face).toArray(p.nor, i * 3);
      const e = t.s === 1 ? 0 : 0.002; p.uv[i * 2] = t.x + Math.min(1 - e, Math.max(e, t.s === 1 ? p.uv[i * 2] : p.uv[i * 2] - Math.floor(p.uv[i * 2] - 1e-6))) * t.s; p.uv[i * 2 + 1] = t.y + Math.min(1 - e, Math.max(e, t.s === 1 ? p.uv[i * 2 + 1] : p.uv[i * 2 + 1] - Math.floor(p.uv[i * 2 + 1] - 1e-6))) * t.s;
      const w = new Float32Array(BONES.length); for (let k = 0; k < 4; k++) w[j2c[p.ji[i * 4 + k]]] += p.jw[i * 4 + k];
      if (!map.upper) { const y = p.pos[i * 3 + 1], f = Math.min(1, Math.max(0, (y - P[2].y) / (P[4].y - P[2].y) * 1.3)); w[3] += w[2] * f; w[2] *= 1 - f; }
      const top = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4), s = top.reduce((q, k) => q + w[k], 0) || 1; top.forEach((k, q) => { p.bi[i * 4 + q] = k; p.bw[i * 4 + q] = w[k] / s; });
      const lim = (...b) => b.reduce((q, k) => q + w[BONES.indexOf(k)], 0);
      p.jig[i] = Math.min(1, lim('head', 'neck', 'jaw', 'lHand', 'rHand', 'lFore', 'rFore') + 0.75 * lim('lArm', 'rArm', 'lCalf', 'rCalf') + 0.3 * lim('upper', 'lClav', 'rClav'));
      if (c.skin) p.jig[i] = 1;
    }
  }
  let g = weld(merge(parts, K), K); const full = g.idx.length / 3, L0 = c.rig === 'rb' ? 5200 : Math.min(full, 6200);
  const lods = [simplify(g, K, L0, { err: 0.02 }), simplify(g, K, 1700, { err: 0.08 }), simplify(g, K, 640, { err: 0.25, sloppy: true })];
  const r3 = q => q.toArray().map(x => +x.toFixed(5));
  chars.push({ id: c.id, src: c.src || c.id, h: +((c.h || y1 - y0)).toFixed(3), P: P.flatMap(r3), A: BONES.flatMap(b => r3(C.A[b])), off: C.off.flatMap(o => r3(o.multiplyScalar(sc))), hip: +((C.hip - y0) * sc).toFixed(4), skin: c.skin ?? -1, lods: lods.map(l => pack.geom(l)) });
  console.log(c.id, full + 't ->', lods.map(l => l.idx.length / 3 + 't/' + l.pos.length / 3 + 'v').join(' '), 'tinggi', chars.at(-1).h, 'pinggul', chars.at(-1).hip);
}
for (const t of tiles) { const f = OUT + String(t.L).padStart(2, '0'); await webp(t.a, TX, TX, 4, f + '_a.webp', 82, 90); await webp(t.n, TX, TX, 4, f + '_n.webp', 84, 60); }
pack.save('assets/chars', { bones: BONES, parent: PARENT, layers: layer, chars });
