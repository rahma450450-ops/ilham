// Outdoor venues: photo panoramas projected on the ground, painted court, net, stands and crowd.
import * as THREE from 'three';
import { loadTex, lightEnv, Avatar } from './avatar.js';
import { Animator, C } from './anim.js';
export const NET = 2.35, HALF = 9, SIDE = 4.5, BALL_R = .105;
export const VENUES = {
  kampung: { file: 'netball_court', name: 'Lapangan Tua Kampung Senja', sun: 2.1, sunC: '#ffd0a6', sunEl: .50, bg: 1.4, env: 1.1, amb: ['#a9b8cf', .30], turn: .10, court: ['#2f6f9e', '#24506b', '#1f3f52'], grass: null, wind: 'city-distant', h: 5 },
  taman: { file: 'rooitou_park', name: 'Taman Rooi, sore hari', sun: 3.4, sunC: '#ffe0b0', sunEl: .52, bg: 1.35, env: .95, amb: ['#b9cce6', .30], turn: -.12, court: ['#c9643c', '#2c7a5a', '#b3522e'], grass: ['#5f8a1e', '#9cb83a'], wind: 'forest-morning', h: 5 },
  kota: { file: 'green_point_park', name: 'Taman Kota Green Point', sun: 3.0, sunC: '#fff1dc', sunEl: .8, bg: 1.35, env: 1, amb: ['#c4d2e8', .32], turn: .2, court: ['#d8a13a', '#35557d', '#c98d28'], grass: ['#4d7a22', '#7da238'], wind: 'wind-open', h: 5 },
  stadion: { file: 'stadium_01', name: 'Stadion Langit Terbuka', sun: 2.9, sunC: '#fff4e2', sunEl: .85, bg: 1.15, env: 1, amb: ['#c9d6ea', .34], turn: 0, court: ['#d9582b', '#1d5f8a', '#c64a20'], grass: ['#2f9e22', '#55bd35'], wind: 'wind-trees', h: 7 }
};
const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const cyl = (r, h, m, x, y, z, r2 = r) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, h, 14), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };

export class World {
  constructor(renderer, scene) {
    this.r = renderer; this.scene = scene; this.group = new THREE.Group(); scene.add(this.group); this.pm = new THREE.PMREMGenerator(renderer);
    const s = this.sun = new THREE.DirectionalLight('#fff', 3); s.castShadow = true; const c = s.shadow.camera; c.left = -13; c.right = 13; c.top = 15; c.bottom = -15; c.near = 1; c.far = 60; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -.0003; s.shadow.normalBias = .025; s.shadow.radius = 2.5; s.layers.enableAll(); scene.add(s, s.target); const fl = this.fill = new THREE.DirectionalLight('#fff3e4', 0); fl.layers.enableAll(); scene.add(fl, fl.target);
    this.time = { value: 0 }; this.cheer = { value: 0 }; this.shake = { value: new THREE.Vector4(0, 0, 0, 0) }; this.wind = new THREE.Vector3(.5, 0, .25);
  }
  async load(id, teams) {
    const V = VENUES[id]; this.id = id; this.v = V; this.clear();
    const info = (await (this.info ||= fetch('assets/env/env.json').then(r => r.json())))[V.file];
    const [bin, bg, wear, rn, rd, wn] = await Promise.all([fetch(`assets/env/${V.file}.bin`).then(r => r.arrayBuffer()), loadTex(`assets/env/${V.file}.jpg`, { aniso: 4 }), loadTex('assets/tex/wear.webp', { srgb: false, repeat: true }), loadTex('assets/tex/rubberized_track_nor_gl.webp', { srgb: false, repeat: true, aniso: 8 }), loadTex('assets/tex/wood_planks_grey_diff.webp', { repeat: true }), loadTex('assets/tex/wood_planks_grey_nor_gl.webp', { srgb: false, repeat: true })]);
    // light map (half float), rotated by `turn`
    const { w, h } = info, src = new Uint16Array(bin), dst = new Uint16Array(w * h * 4), sh = Math.round(V.turn * w), one = THREE.DataUtils.toHalfFloat(1), H = THREE.DataUtils; let sum = 0;
    for (let y = 0; y < h / 2; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 3; sum += H.fromHalfFloat(src[i]) + H.fromHalfFloat(src[i + 1]) + H.fromHalfFloat(src[i + 2]); }
    const k = V.env * .62 / (sum / (w * h * 1.5));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + (x + sh + w) % w) * 3, o = ((h - 1 - y) * w + x) * 4; for (let c = 0; c < 3; c++) dst[o + c] = H.toHalfFloat(H.fromHalfFloat(src[i + c]) * k); dst[o + 3] = one; }
    const eq = new THREE.DataTexture(dst, w, h, THREE.RGBAFormat, THREE.HalfFloatType); eq.mapping = THREE.EquirectangularReflectionMapping; eq.minFilter = eq.magFilter = THREE.LinearFilter; eq.wrapS = THREE.RepeatWrapping; eq.needsUpdate = true;
    const rt = this.pm.fromEquirectangular(eq); eq.dispose(); this.envRT?.dispose(); this.envRT = rt; this.scene.environment = rt.texture;
    // sun
    const ph = (info.sun[0] - V.turn - .5) * Math.PI * 2, el = V.sunEl; const dir = this.sunDir = new THREE.Vector3(Math.cos(ph) * Math.cos(el), Math.sin(el), Math.sin(ph) * Math.cos(el));
    this.sun.position.copy(dir).multiplyScalar(30); this.sun.color.set(V.sunC); this.sun.intensity = V.sun; lightEnv.amb.value.set(V.amb[0]).multiplyScalar(V.amb[1]); lightEnv.rim.value.set(V.sunC).multiplyScalar(.55);
    // backdrop sphere with a flat floor
    const R = 90, hh = V.h, g = new THREE.SphereGeometry(R, 96, 72); g.scale(1, 1, -1); const p = g.attributes.position, t = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { t.fromBufferAttribute(p, i); if (t.y < 0) { const y1 = -hh * 1.5, f = t.y < y1 ? -hh / t.y : 1 - t.y * t.y / (3 * y1 * y1); t.multiplyScalar(f); p.setXYZ(i, t.x, t.y, t.z); } }
    if (this.bg && this.bg !== bg) this.bg.dispose(); this.bg = bg; bg.wrapS = THREE.RepeatWrapping; bg.offset.x = V.turn; bg.needsUpdate = true;
    const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: bg, color: new THREE.Color(V.bg, V.bg, V.bg), depthWrite: false, fog: false })); sky.position.y = hh - .03; sky.renderOrder = -10; sky.frustumCulled = false; this.group.add(sky);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: .42 })); sg.rotation.x = -Math.PI / 2; sg.position.y = -.005; sg.receiveShadow = true; this.group.add(sg);
    this.buildCourt(V, wear, rn); this.buildNet(); this.buildProps(V, rd, wn, teams); if (V.grass) this.buildGrass(V);
  }
  clear() { this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.group.clear(); this.crowd = null; }
  buildCourt(V, wear, rn) {
    rn.repeat.set(12, 20); const m = new THREE.MeshStandardMaterial({ roughness: .72, normalMap: rn, normalScale: new THREE.Vector2(.55, .55), envMapIntensity: .8 }), col = V.court.map(c => new THREE.Color(c));
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uC: { value: col }, uWear: { value: wear } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW; uniform vec3 uC[3]; uniform sampler2D uWear; float gWear;
        float band(float d, float w, float a) { return 1. - smoothstep(w - a, w + a, abs(d)); }`)
        .replace('#include <map_fragment>', `
        vec2 q = vW.xz, aq = abs(q); vec2 fw = fwidth(q) * .75 + .0008;
        float w1 = texture2D(uWear, q * .11).r, w2 = texture2D(uWear, q.yx * .37 + .3).r, w3 = texture2D(uWear, q * 1.9).r; gWear = w1 * .5 + w2 * .3 + w3 * .2;
        float inX = 1. - smoothstep(4.5 - fw.x, 4.5 + fw.x, aq.x), inZ = 1. - smoothstep(9. - fw.y, 9. + fw.y, aq.y), att = 1. - smoothstep(3. - fw.y, 3. + fw.y, aq.y);
        vec3 c = mix(uC[1], mix(uC[0], uC[2], att), inX * inZ);
        c *= .80 + .40 * gWear; float scuff = smoothstep(.62, .8, w2) * .18; c = mix(c, c * .72 + .05, scuff);
        float L = 0.; L = max(L, band(aq.x - 4.475, .025, fw.x) * inZ); L = max(L, band(aq.y - 8.975, .025, fw.y) * (1. - smoothstep(4.5 - fw.x, 4.5 + fw.x, aq.x)));
        L = max(L, band(aq.y - 2.975, .025, fw.y) * inX); L = max(L, band(q.y, .025, fw.y) * inX);
        L = max(L, band(aq.x - 4.475, .025, fw.x) * band(aq.y - 9.3, .075, fw.y));
        c = mix(c, vec3(.86, .87, .85) * (.86 + .2 * w3), L * (.96 - .35 * smoothstep(.66, .8, w2)));
        diffuseColor.rgb = c;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness - .22 * (1. - gWear) + .1, .3, 1.);');
    };
    const slab = new THREE.Mesh(new THREE.BoxGeometry(16.4, .06, 28), [m, m, m, m, m, m]); slab.position.y = -.03; slab.receiveShadow = true;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 28), m); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; const curb = new THREE.MeshStandardMaterial({ color: '#b9b6ae', roughness: .9 });
    this.group.add(top, box(.12, .09, 28.24, curb, 8.26, -.03, 0), box(.12, .09, 28.24, curb, -8.26, -.03, 0), box(16.4, .09, .12, curb, 0, -.03, 14.06), box(16.4, .09, .12, curb, 0, -.03, -14.06));
  }
  buildNet() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.clearRect(0, 0, 128, 128); g.strokeStyle = '#1b1c1f'; g.lineWidth = 9; g.strokeRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(95, 10); t.anisotropy = 16; t.colorSpace = THREE.SRGBColorSpace;
    const sh = this.shake, inj = m => { m.onBeforeCompile = s => { s.uniforms.uS = sh; s.uniforms.uT = this.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uS; uniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec2 w = (modelMatrix * vec4(position, 1.)).xy; float d = distance(w, uS.xy); float e = smoothstep(4.75, 4., abs(w.x)); transformed.z += e * (uS.z * exp(-d * d * .7) * cos(uS.w * 22. - d * 3.) + .008 * sin(uT * 1.7 + w.x * 2.) * (NETTOP - w.y)); }`.replace('NETTOP', NET.toFixed(2))); }; return m; };
    const net = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 1, 60, 8), inj(new THREE.MeshStandardMaterial({ map: t, transparent: true, side: THREE.DoubleSide, roughness: 1, alphaTest: .05, depthWrite: false }))); net.position.set(0, NET - .5, 0); net.renderOrder = 1;
    const tape = inj(new THREE.MeshStandardMaterial({ color: '#f5f4ee', roughness: .85, side: THREE.DoubleSide })); const b1 = new THREE.Mesh(new THREE.BoxGeometry(9.5, .07, .012, 60, 1, 1), tape), b2 = new THREE.Mesh(new THREE.BoxGeometry(9.5, .05, .012, 60, 1, 1), tape); b1.position.y = NET - .035; b2.position.y = NET - 1; b1.castShadow = true;
    const met = new THREE.MeshStandardMaterial({ color: '#d9dde2', roughness: .35, metalness: .9 }), foam = new THREE.MeshStandardMaterial({ color: '#1c4f8f', roughness: .7 }); this.group.add(net, b1, b2);
    for (const s of [1, -1]) {
      this.group.add(cyl(.05, NET + .12, met, s * 5.1, (NET + .12) / 2, 0), cyl(.13, 1.75, foam, s * 5.1, .9, 0), cyl(.2, .05, met, s * 5.1, .025, 0)); for (const y of [NET - .03, NET - 1]) { const w = cyl(.006, .4, met, s * 4.92, y, 0); w.rotation.z = Math.PI / 2; this.group.add(w); }
      for (let i = 0; i < 9; i++) this.group.add(cyl(.011, .2, new THREE.MeshStandardMaterial({ color: i % 2 ? '#fff' : '#e0232e', roughness: .5 }), s * 4.5, NET - .9 + i * .2, 0));
    }
  }
  netHit(x, y, a) { this.shake.value.set(x, y, a, 0); }
  buildProps(V, wood, woodN, teams) {
    const g = this.group, met = new THREE.MeshStandardMaterial({ color: '#c9ced4', roughness: .4, metalness: .85 }), dark = new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: .6, metalness: .3 }), wd = new THREE.MeshStandardMaterial({ map: wood, normalMap: woodN, roughness: .85, color: '#d9c7a6' }); wood.repeat.set(1, 6); woodN.repeat.set(1, 6);
    // referee stand
    for (const [x, z] of [[-5.75, .32], [-5.75, -.32], [-6.45, .32], [-6.45, -.32]]) g.add(cyl(.025, 1.35, met, x, .67, z)); g.add(box(.85, .05, .75, wd, -6.1, 1.2, 0)); for (let i = 1; i < 4; i++) g.add(box(.05, .03, .6, met, -6.48 - .0, i * .3, 0));
    g.add(box(.03, .03, .7, met, -5.72, 2.15, 0)); for (const z of [.35, -.35]) g.add(cyl(.018, .95, met, -5.72, 1.68, z));
    // benches + ball cart
    for (const z of [6, -6]) { g.add(box(.42, .05, 4, wd, -7.6, .45, z)); for (const d of [-1.7, 0, 1.7]) g.add(box(.36, .44, .06, met, -7.6, .22, z + d)); }
    // bleachers both sides
    const seats = []; for (const s of [1, -1]) for (let r = 0; r < 4; r++) { const x = s * (10.6 + r * .85), y = .35 + r * .42; if (s < 0 && V === VENUES.kampung && r > 1) continue; g.add(box(.42, .05, 19, wd, x, y + .4, 0), box(.5, .04, 19, met, x - s * .42, y, 0)); for (let z = -9; z <= 9; z += 3) g.add(box(.05, y + .4, .05, met, x, (y + .4) / 2, z)); for (let z = -9.1; z < 9.2; z += .62) if (Math.random() < .86) seats.push([x - s * .30 + Math.random() * .08, y, z + Math.random() * .2 - .1]); }
    this.seats = seats;
    // ad boards
    const bc = document.createElement('canvas'); bc.width = 2048; bc.height = 128; const b = bc.getContext('2d'); const txt = ['PIALA LANGIT TERBUKA', 'SKYBALL', teams ? teams[0].name.toUpperCase() : 'GARUDA', 'SERVIS 21 METER', teams ? teams[1].name.toUpperCase() : 'RIVAL'], cl = ['#0f3d5c', '#e8452c', '#f4f1e8', '#f0b429', '#0f3d5c'];
    b.font = '800 italic 78px "Barlow Condensed",sans-serif'; b.textAlign = 'center'; b.textBaseline = 'middle'; txt.forEach((s, i) => { b.fillStyle = cl[i]; b.fillRect(i * 410, 0, 410, 128); b.fillStyle = i === 2 || i === 3 ? '#13212e' : '#fff'; b.fillText(s, i * 410 + 205, 68, 380); });
    const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 8; const bm = new THREE.MeshStandardMaterial({ map: bt, roughness: .55 }); for (const s of [1, -1]) { const o = new THREE.Mesh(new THREE.BoxGeometry(15.6, .75, .06), [dark, dark, dark, dark, bm, bm]); o.position.set(0, .42, s * 13.4); o.castShadow = true; g.add(o); }
    // scoreboard
    const sc = this.sc = document.createElement('canvas'); sc.width = 512; sc.height = 256; this.scTex = new THREE.CanvasTexture(sc); this.scTex.colorSpace = THREE.SRGBColorSpace; const sb = new THREE.Mesh(new THREE.BoxGeometry(3, 1.5, .12), [dark, dark, dark, dark, new THREE.MeshBasicMaterial({ map: this.scTex, toneMapped: true }), dark]); sb.position.set(9.0, 2.6, -11.5); sb.rotation.y = -.75; sb.castShadow = true; g.add(sb, cyl(.05, 2, met, 8.2, 1, -12.2), cyl(.05, 2, met, 9.8, 1, -10.8));
    // light masts
    for (const [x, z] of [[10, 13], [-10, 13], [10, -13], [-10, -13]]) { g.add(cyl(.09, 9, met, x, 4.5, z, .14)); const h = box(1.5, .7, .18, dark, x, 9, z); h.lookAt(0, 0, 0); g.add(h); const lamp = new THREE.Mesh(new THREE.PlaneGeometry(1.35, .56), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.1, 1.8) })); lamp.position.copy(h.position); lamp.lookAt(0, 0, 0); lamp.translateZ(.1); g.add(lamp); }
  }
  score(a, b, na, nb, ca, cb) {
    if (!this.sc) return; const g = this.sc.getContext('2d'); g.fillStyle = '#0a0d12'; g.fillRect(0, 0, 512, 256); g.textAlign = 'center'; g.font = '700 38px "Barlow Condensed",sans-serif'; g.fillStyle = '#dfe6ee'; g.fillText(na.toUpperCase(), 130, 52, 230); g.fillText(nb.toUpperCase(), 382, 52, 230); g.font = '800 160px "Barlow Condensed",sans-serif'; g.fillStyle = '#ffb52e'; g.fillText(a, 130, 208); g.fillText(b, 382, 208); g.fillStyle = '#41505f'; g.fillRect(252, 90, 8, 110); this.scTex.needsUpdate = true;
  }
  buildGrass(V) {
    const n = 5200, bl = new THREE.BufferGeometry(); bl.setAttribute('position', new THREE.Float32BufferAttribute([-.012, 0, 0, .012, 0, 0, .004, .13, .02], 3)); bl.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); bl.setIndex([0, 1, 2]);
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uT = this.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 o = instanceMatrix[3].xyz; transformed.x += position.y * .5 * sin(uT * 2.2 + o.x * 1.3 + o.z * .7); }'); };
    const I = new THREE.InstancedMesh(bl, m, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c1 = new THREE.Color(V.grass[0]), c2 = new THREE.Color(V.grass[1]), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const d = Math.random() ** 2 * 2.2, per = Math.random() * 2 * (16.6 + 28.2); let x, z; if (per < 16.6) { x = per - 8.3; z = 14.15 + d; } else if (per < 33.2) { x = per - 24.9; z = -14.15 - d; } else if (per < 61.4) { z = per - 47.3; x = 8.35 + d; } else { z = per - 75.5; x = -8.35 - d; } const s = .5 + Math.random() * .9; M.compose(new THREE.Vector3(x, -.03, z), q.setFromEuler(e.set((Math.random() - .5) * .8, Math.random() * 6.3, (Math.random() - .5) * .8)), new THREE.Vector3(s * 1.6, s, s)); I.setMatrixAt(i, M); I.setColorAt(i, c.copy(c1).lerp(c2, Math.random())); }
    I.receiveShadow = true; this.group.add(I);
  }
  /** Spectators are billboards baked from the real character models */
  buildCrowd(assets, mk, density = 1) {
    const poses = [[C.emo.cross, .2], [C.emo.cheer, .31], [C.emo.pump, .25], [C.emo.sad, .4]], n = assets.length, W = 128, H = 224, rt = new THREE.WebGLRenderTarget(W * n, H * poses.length, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 });
    const sc = new THREE.Scene(); sc.environment = this.scene.environment; const L = new THREE.DirectionalLight(this.sun.color, this.sun.intensity * .8); L.position.set(1, 2, 2.5); sc.add(L); const cam = new THREE.OrthographicCamera(-.62, .62, 2.17, 0, .1, 10); cam.position.z = 4; const r = this.r, old = r.getRenderTarget(), oa = r.getClearAlpha(), oc = new THREE.Color(); r.getClearColor(oc);
    r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); const tm = r.toneMapping, ac = r.autoClear; r.autoClear = false; r.toneMapping = THREE.NoToneMapping; rt.scissorTest = true;
    assets.forEach((a, i) => { const av = new Avatar(a, mk(i, a)); av.shadows(false); const an = new Animator(av); sc.add(av.root); poses.forEach(([cl, t], j) => { an.clip = cl; an.ct = t; an.update(1e-4, { x: 0, z: 0 }); av.root.updateMatrixWorld(true); av.updateHair(.01); av.setExpr(j === 3 ? { sorrow: 1 } : j ? { joy: 1, a: .6 } : {}); av.updateFace(.5); rt.viewport.set(i * W, j * H, W, H); rt.scissor.set(i * W, j * H, W, H); r.setRenderTarget(rt); r.render(sc, cam); }); av.dispose(); });
    r.autoClear = ac; r.toneMapping = tm; r.setRenderTarget(old); r.setClearColor(oc, oa);
    const seats = this.seats.filter(() => Math.random() < density), g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1.24, 2.17); pl.translate(0, 1.085, 0); g.index = pl.index; g.attributes.position = pl.attributes.position; g.attributes.uv = pl.attributes.uv;
    const o = new Float32Array(seats.length * 3), d = new Float32Array(seats.length * 3); seats.forEach((s, i) => { o.set(s, i * 3); d.set([Math.floor(Math.random() * n), Math.random(), .9 + Math.random() * .16], i * 3); }); g.setAttribute('off', new THREE.InstancedBufferAttribute(o, 3)); g.setAttribute('dat', new THREE.InstancedBufferAttribute(d, 3)); g.instanceCount = seats.length;
    const m = new THREE.ShaderMaterial({ uniforms: { map: { value: rt.texture }, uT: this.time, uC: this.cheer, n: { value: n }, uL: { value: 1.0 } }, side: THREE.DoubleSide, vertexShader: `attribute vec3 off, dat; uniform float uT, uC, n; varying vec2 vU; varying float vS;
      void main() { float ph = dat.y * 6.28, act = step(dat.y, uC), pose = act * (1. + step(.5, fract(dat.y * 7.3))); if (uC < -.01) pose = step(dat.y, -uC) * 3.;
        float hop = act * abs(sin(uT * (6. + dat.y * 3.) + ph)) * .16 + sin(uT * 1.5 + ph) * .008; vec3 r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0]));
        vec3 p = off + r * position.x * dat.z + vec3(0., position.y * dat.z * (1. + .015 * sin(uT * 2. + ph)) + hop, 0.); vU = vec2((dat.x + uv.x) / n, (pose + uv.y) / 4.); vS = .72 + .28 * smoothstep(0., 1.2, position.y); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vU; varying float vS; uniform float uL; void main() { vec4 c = texture2D(map, vU); if (c.a < .5) discard; gl_FragColor = vec4(c.rgb / c.a * vS * uL, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; this.group.add(mesh); this.crowd = mesh; this.crowdRT?.dispose(); this.crowdRT = rt;
  }
  update(dt) {
    this.time.value += dt; const s = this.shake.value; s.w += dt; s.z *= Math.exp(-dt * 2.6); const t = this.cheerT || 0; this.cheer.value += (t - this.cheer.value) * Math.min(1, dt * 5); if (this.cheerD > 0 && (this.cheerD -= dt) <= 0) this.cheerT = .05;
  }
  /** soft frontal light for close-ups so faces never drown in shadow */
  fillFrom(cam, k) { const f = this.fill; f.intensity += (k - f.intensity) * .2; f.target.position.copy(cam.position); cam.getWorldDirection(f.position).multiplyScalar(-6); f.position.y = Math.max(f.position.y, 0) + 2.2; f.position.add(cam.position); }
  excite(v, d) { this.cheerT = v; this.cheerD = d; }
}
