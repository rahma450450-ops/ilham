// Anime avatars: toon-shaded skin/hair/face with physically shaded sportswear.
import * as THREE from 'three';

export const lightEnv = { amb: { value: new THREE.Color(0.24, 0.27, 0.32) }, rim: { value: new THREE.Color(0.5, 0.45, 0.4) }, fade: { value: 0 } };
const ramp = (() => {
  const n = 64, d = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const t = i / (n - 1), v = THREE.MathUtils.smoothstep(t, 0.47, 0.60) * 0.86 + 0.14 * t; d.set([v * 255, v * 255, v * 255, 255], i * 4); }
  const t = new THREE.DataTexture(d, n, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();

const texLoader = new THREE.TextureLoader();
const texCache = new Map();
export function loadTex(url, { srgb = true, repeat = false, aniso = 4 } = {}) {
  const k = url + srgb + repeat;
  if (!texCache.has(k)) texCache.set(k, new Promise((ok, no) => texLoader.load(url, t => {
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; ok(t);
  }, undefined, () => no(new Error('Gagal memuat ' + url)))));
  return texCache.get(k);
}

const assets = new Map();
export function loadCharacter(id) {
  if (!assets.has(id)) assets.set(id, (async () => {
    const base = 'assets/chars/' + id;
    const buf = await fetch(base + '.bin').then(r => { if (!r.ok) throw new Error(base + ' ' + r.status); return r.arrayBuffer(); });
    const hl = new DataView(buf).getUint32(4, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))), o = 8 + hl;
    const geo = {};
    for (const [name, e] of Object.entries(meta.meshes)) {
      const g = new THREE.BufferGeometry(), n = e.n, A = (T, off, k) => new T(buf, o + off, n * k);
      g.setAttribute('position', new THREE.BufferAttribute(A(Float32Array, e.P, 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(A(Int8Array, e.N, 3), 3, true));
      g.setAttribute('uv', new THREE.BufferAttribute(A(Float32Array, e.U, 2), 2));
      g.setAttribute('skinIndex', new THREE.BufferAttribute(A(Uint8Array, e.J, 4), 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(A(Uint8Array, e.W, 4), 4, true));
      g.setAttribute('mask', new THREE.BufferAttribute(A(Uint8Array, e.C, 3), 3, true));
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, o + e.F, e.t * 3), 1));
      if (e.L) { const l = g.lod = new THREE.BufferGeometry(); for (const k in g.attributes) l.setAttribute(k, g.attributes[k]); l.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, o + e.L[0], e.L[1] * 3), 1)); l.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 2.2); }
      if (e.M) {
        g.morphTargetsRelative = true; g.morphAttributes.position = [];
        for (const [k, [off, sc]] of Object.entries(e.M)) {
          const s = A(Int16Array, off, 3), f = new Float32Array(n * 3); for (let i = 0; i < f.length; i++) f[i] = s[i] / 32767 * sc;
          const a = new THREE.BufferAttribute(f, 3); a.name = k; g.morphAttributes.position.push(a);
        }
      }
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2);
      geo[name] = g;
    }
    const flip = t => (t.flipY = false, t.needsUpdate = true, t);
    const [face, hair, body, acc] = await Promise.all([loadTex(base + '_face.webp'), loadTex(base + '_hair.webp', { srgb: false, repeat: true }), loadTex(`assets/chars/body_${meta.male ? 'm' : 'f'}.webp`), geo.acc ? loadTex(base + '_acc.webp') : null]);
    [face, hair, body, acc].forEach(t => t && flip(t));
    return { meta, geo, face, hair, body, acc };
  })());
  return assets.get(id);
}

// ---- materials ----
function toon(params, u, kind) {
  const m = new THREE.MeshToonMaterial({ gradientMap: ramp, ...params });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uAmb: lightEnv.amb, uRim: lightEnv.rim, ...u });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mask; varying vec3 vMask;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMask = mask;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMask; uniform vec3 uAmb, uRim, uTint, uShade; uniform float uPale;`)
      .replace('#include <map_fragment>', kind === 'hair' ? `
        float hl = texture2D(map, vMapUv).r; hl *= 1.25;
        diffuseColor.rgb = uTint * (0.35 + 0.75 * hl) + pow(max(hl - .72, 0.), 1.4) * .30;` : kind === 'face' ? `
        #include <map_fragment>
        if (vMask.r > .5) diffuseColor.rgb *= uTint; else if (vMask.g < .5) diffuseColor.rgb *= uShade;` : `
        #include <map_fragment>
        diffuseColor.rgb *= uShade;`)
      .replace('#include <emissivemap_fragment>', `
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))) * vec3(.9,.95,1.05) + .12, uPale);
        float ndv = 1. - saturate(dot(normalize(vNormal), normalize(vViewPosition)));
        vec3 shadeC = ${kind === 'hair' ? 'mix(vec3(1.), vec3(.86,.86,1.08), .8)' : 'vec3(1.06,.93,.90)'};
        totalEmissiveRadiance += diffuseColor.rgb * uAmb * shadeC;
        totalEmissiveRadiance += uRim * pow(ndv, 4.) * ${kind === 'face' ? '.10' : '.35'} * (vMask.g > .5 ? 0. : 1.);`);
  };
  m.customProgramCacheKey = () => 'toon' + kind;
  return m;
}
const pale = { value: 0 };
function gearMat(pal, fabric) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, normalMap: fabric, normalScale: new THREE.Vector2(.55, .55), side: THREE.DoubleSide, envMapIntensity: .9 });
  m.onBeforeCompile = s => {
    s.uniforms.uPal = { value: pal };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mask; varying vec3 vMask;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMask = mask;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMask; uniform vec3 uPal[8];')
      .replace('#include <map_fragment>', 'int pi = int(vMask.r * 255. / 32. + .5); diffuseColor.rgb = uPal[pi];');
  };
  m.customProgramCacheKey = () => 'gear';
  return m;
}
function jerseyMat(map, trim, fabric) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: .78, normalMap: fabric, normalScale: new THREE.Vector2(.7, .7), side: THREE.DoubleSide, envMapIntensity: .9 });
  m.onBeforeCompile = s => {
    s.uniforms.uTrim = { value: trim };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mask; varying vec3 vMask;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMask = mask;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMask; uniform vec3 uTrim;').replace('#include <map_fragment>', '#include <map_fragment>\nif (vMask.r > .5) diffuseColor.rgb = uTrim;');
  };
  m.customProgramCacheKey = () => 'jersey';
  return m;
}
export const PAL_SLOTS = ['shorts', 'stripe', 'shoe', 'sole', 'pad', 'padEdge', 'sock', 'accent'];

const M4 = new THREE.Matrix4(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion();

export class Avatar {
  /** opts: jersey (texture), pal {slot:color}, hair, skin, height */
  constructor(asset, opts) {
    this.asset = asset; const { meta, geo } = asset;
    this.root = new THREE.Group(); this.opts = opts;
    this.scale = opts.height / meta.height; this.root.scale.setScalar(this.scale);
    const bones = meta.bones.map(n => { const b = new THREE.Bone(); b.name = n; return b; });
    this.bones = bones; this.b = {}; this.rest = meta.pos.map(p => new THREE.Vector3(...p));
    bones.forEach((b, i) => {
      this.b[b.name] = b; const p = meta.parent[i];
      if (p >= 0) { bones[p].add(b); b.position.copy(this.rest[i]).sub(this.rest[p]); } else { this.root.add(b); b.position.copy(this.rest[i]); }
    });
    this.hipRest = this.b.hips.position.clone();
    const sk = new THREE.Skeleton(bones, this.rest.map(p => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)));
    this.skeleton = sk; this.uPale = { value: 0 };
    const hairC = opts.hair ? new THREE.Color(opts.hair) : new THREE.Color().setRGB(...meta.hair, THREE.SRGBColorSpace), skinC = new THREE.Color(opts.skin ?? '#ffffff');
    const sb = asset.skinBase ||= [0.98, 0.80, 0.70]; const fs = meta.skin;
    const bodyTint = skinC.clone().multiply(new THREE.Color((fs[0] / sb[0]) ** 1.6, (fs[1] / sb[1]) ** 1.6, (fs[2] / sb[2]) ** 1.6));
    const uf = { uTint: { value: hairC.clone().lerp(new THREE.Color(1, 1, 1), .25) }, uShade: { value: skinC }, uPale: this.uPale }, ub = { uTint: { value: hairC }, uShade: { value: bodyTint }, uPale: this.uPale }, uh = { uTint: { value: hairC }, uShade: { value: skinC }, uPale: this.uPale };
    this.mats = {
      face: toon({ map: asset.face, alphaTest: .4 }, uf, 'face'),
      faceT: toon({ map: asset.face, transparent: true, depthWrite: false, side: THREE.DoubleSide, alphaTest: .02 }, uf, 'face'),
      body: toon({ map: asset.body }, ub, 'body'),
      hair: toon({ map: asset.hair, side: THREE.DoubleSide }, uh, 'hair'),
      acc: asset.acc && toon({ map: asset.acc, side: THREE.DoubleSide }, uh, 'acc'),
      jersey: jerseyMat(opts.jersey, new THREE.Color(opts.pal.stripe), opts.fabric),
      gear: gearMat(PAL_SLOTS.map(k => new THREE.Color(opts.pal[k] || '#fff')), opts.fabric)
    };
    this.meshes = {}; this.morphs = {};
    for (const k of Object.keys(geo)) {
      const m = new THREE.SkinnedMesh(geo[k], this.mats[k]); m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; m.name = k;
      m.castShadow = k !== 'faceT' && k !== 'acc'; m.receiveShadow = k !== 'faceT';
      if (k === 'faceT') m.renderOrder = 2;
      this.root.add(m); this.meshes[k] = m;
    }
    geo.face.morphAttributes.position.forEach((a, i) => { this.morphs[a.name] = i; });
    this.mTarget = {}; this.mCur = {};
    this.initHair();
    this.blinkT = 1 + Math.random() * 4; this.talk = 0; this.time = Math.random() * 9;
  }
  // ---- face ----
  setExpr(o, dur) { if (o.extra && !('extra' in this.morphs)) o = { ...o, joy: .9, browSad: 1, mAngry: .5 }; this.mTarget = o; this.exprT = dur ?? Infinity; }
  updateFace(dt) {
    this.time += dt; if ((this.exprT -= dt) < 0) { this.mTarget = this.baseExpr || {}; this.exprT = Infinity; }
    const inf1 = this.meshes.face.morphTargetInfluences, inf2 = this.meshes.faceT.morphTargetInfluences, k = 1 - Math.exp(-dt * 16);
    this.blinkT -= dt; let blink = 0; if (this.blinkT < .14) { blink = Math.sin(Math.max(0, this.blinkT) / .14 * Math.PI); if (this.blinkT <= 0) this.blinkT = 1.5 + Math.random() * 4; }
    const T = this.mTarget, noBlink = T.extra || T.joy > .5 || T.surprised > .5 || T.blink;
    for (const n in this.morphs) {
      let t = T[n] || 0; if (n === 'blink' && !noBlink) t = Math.max(t, blink);
      if (n === 'a' && this.talk > 0) t = Math.max(t, .25 + .55 * Math.abs(Math.sin(this.time * 13)) * (0.6 + .4 * Math.sin(this.time * 5.3)));
      const fast = n === 'blink' || n === 'a' || n === 'extraOn'; const c = this.mCur[n] = fast ? t : (this.mCur[n] || 0) + (t - (this.mCur[n] || 0)) * k;
      inf1[this.morphs[n]] = inf2[this.morphs[n]] = c;
    }
    if (this.talk > 0) this.talk -= dt;
  }
  // ---- hair springs ----
  initHair() {
    const { meta } = this.asset; this.hj = [];
    const kids = {}; meta.parent.forEach((p, i) => (kids[p] ||= []).push(i));
    for (let i = 0; i < meta.bones.length; i++) if (meta.bones[i][0] === 'h' && /^h\d/.test(meta.bones[i])) {
      const c = kids[i]?.[0]; const tail = c !== undefined ? this.rest[c].clone().sub(this.rest[i]) : (meta.parent[i] >= 54 ? this.rest[i].clone().sub(this.rest[meta.parent[i]]) : new THREE.Vector3(0, -.08, 0));
      if (tail.length() < .01) tail.set(0, -.05, 0);
      this.hj.push({ b: this.bones[i], tail, len: tail.length(), cur: null, prev: new THREE.Vector3() });
    }
  }
  updateHair(dt, wind) {
    dt = Math.min(dt, 1 / 30); const s = this.scale;
    for (const h of this.hj) {
      const par = h.b.parent; h.b.quaternion.identity(); h.b.updateWorldMatrix(false, false);
      const m = h.b.matrixWorld, o = V1.setFromMatrixPosition(m), rest = V2.copy(h.tail).applyMatrix4(m);
      if (!h.cur || h.cur.distanceToSquared(rest) > 1) { h.cur = rest.clone(); h.prev.copy(rest); }
      const nx = V3.copy(h.cur).sub(h.prev).multiplyScalar(.86).add(h.cur); h.prev.copy(h.cur);
      nx.lerp(rest, 1 - Math.exp(-dt * 13)); nx.y -= dt * dt * 5; if (wind) nx.addScaledVector(wind, dt * h.len * 1.6);
      nx.sub(o).setLength(h.len * s).add(o); h.cur.copy(nx);
      const from = rest.sub(o).normalize(), to = nx.sub(o).normalize(); Q1.setFromUnitVectors(from, to);
      par.getWorldQuaternion(Q2); Q3.copy(Q2).invert(); h.b.quaternion.copy(Q3).multiply(Q1).multiply(Q2); h.b.updateWorldMatrix(false, false);
    }
  }
  setLod(far) { if (this.far === far) return; this.far = far; for (const k in this.meshes) { const g = this.asset.geo[k]; if (g.lod) this.meshes[k].geometry = far ? g.lod : g; } }
  setPale(v) { this.uPale.value = v; }
  shadows(on) { for (const k of ['body', 'jersey', 'gear', 'hair', 'face']) if (this.meshes[k]) this.meshes[k].castShadow = on; }
  dispose() { this.root.removeFromParent(); this.skeleton.dispose(); Object.values(this.mats).forEach(m => m && m.dispose()); }
}
