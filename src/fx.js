import { THREE, G, V, Q, rnd, clamp, lerp, UP, smooth } from './core.js';
import { lightFlash } from './gfx.js'; import { sfx } from './audio.js';
// ---------- Partikel (satu draw call, premultiplied: bisa asap dan api sekaligus) ----------
let N, P, mesh, aPos, aCol, aMis, order, dist, head = 0;
function atlas() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S * 2; const x = c.getContext('2d'), im = x.createImageData(S * 2, S * 2), D = im.data;
  const pn = (seed) => { const g = [...Array(33 * 33)].map((_, i) => { const s = Math.sin((i + seed * 991) * 127.1) * 43758.5; return s - Math.floor(s); }); return (u, v, f) => { u = u * f % 32; v = v * f % 32; const a = Math.floor(u), b = Math.floor(v), s = u - a, t = v - b, p = s * s * (3 - 2 * s), q = t * t * (3 - 2 * t), h = (i, j) => g[(b + j) * 33 + a + i]; return lerp(lerp(h(0, 0), h(1, 0), p), lerp(h(0, 1), h(1, 1), p), q); }; };
  const n = pn(1), fb = (u, v) => n(u, v, 5) * .5 + n(v, u, 11) * .27 + n(u, v, 23) * .15 + n(v, u, 31) * .08;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = (i + .5) / S, v = (j + .5) / S, r = Math.hypot(u - .5, v - .5) * 2, f = fb(u, v), put = (ox, oy, l, a) => { const k = ((j + oy * S) * S * 2 + i + ox * S) * 4; D[k] = D[k + 1] = D[k + 2] = l * 255; D[k + 3] = clamp(a, 0, 1) * 255; };
    put(0, 0, .45 + f * .75, smooth(1, .15, r + (f - .5) * 1.15) * smooth(1, .75, r));
    put(1, 0, 1, Math.pow(clamp(1 - r, 0, 1), 1.8) * (.6 + f * .8)); put(0, 1, 1, Math.pow(clamp(1 - r, 0, 1), 3)); put(1, 1, .5 + f * .6, r + (f - .5) * .9 < .62 ? 1 : 0);
  }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = false; t.generateMipmaps = true; return t;
}
export function initFx() {
  N = G.q.parts; P = [...Array(N)].map(() => ({ life: 0 })); order = [...Array(N).keys()]; dist = new Float32Array(N);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const mk = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }; g.setAttribute('iPos', aPos = mk(4)); g.setAttribute('iCol', aCol = mk(4)); g.setAttribute('iMis', aMis = mk(4));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { tx: { value: atlas() }, sd: { value: V() }, sc: { value: V() }, am: { value: V() }, fc: { value: new THREE.Color() }, fd: { value: 0 } },
    vertexShader: `attribute vec4 iPos,iCol,iMis;varying vec2 q,uvv;varying vec4 c;varying vec3 mis;varying float fz;void main(){vec4 v=viewMatrix*vec4(iPos.xyz,1.);float a=iMis.x,s=sin(a),k=cos(a);vec2 p=mat2(k,s,-s,k)*position.xy*iPos.w;v.xy+=p;fz=-v.z;q=mat2(k,s,-s,k)*position.xy*2.;float f=iMis.y;uvv=(position.xy+.5)*.4961+vec2(mod(f,2.),floor(f/2.))*.5+.002;c=iCol;mis=vec3(iMis.zw,0.);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying vec2 q,uvv;varying vec4 c;varying vec3 mis;varying float fz;uniform sampler2D tx;uniform vec3 sd,sc,am,fc;uniform float fd;void main(){vec4 t=texture2D(tx,vec2(uvv.x,1.-uvv.y));float a=t.a*c.a*smoothstep(.1,.9,fz);if(a<.004)discard;vec3 col=c.rgb;if(mis.y>0.){vec3 n=normalize(vec3(q+(t.r-.8)*1.3,.75));float l=clamp(dot(n,sd)*.6+.42,0.,1.);col=mix(col,col*(am+sc*l)*t.r*1.2,mis.y);}float f=1.-exp(-fd*fd*fz*fz);col=mix(col,fc,f*mis.y);gl_FragColor=vec4(col*a,a*(1.-mis.x));}`
  });
  mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 20; G.scene.add(mesh); initDecals(); initRubble(); initTracers();
}
// o: pos, vel, life, s0, s1 (ukuran), col, col1, a, frame, add (0..1), lit, drag, grav, rv, fade
export function part(o) { let p = P[head]; for (let i = 0; i < 24 && p.life > 0 && p.keep; i++) { head = (head + 1) % N; p = P[head]; } head = (head + 1) % N; p.x = o.pos.x; p.y = o.pos.y; p.z = o.pos.z; const v = o.vel; p.vx = v ? v.x : 0; p.vy = v ? v.y : 0; p.vz = v ? v.z : 0; p.life = p.max = o.life; p.s0 = o.s0; p.s1 = o.s1 ?? o.s0; const c = o.col, d = o.col1 || c; p.r = c[0]; p.g = c[1]; p.b = c[2]; p.r1 = d[0]; p.g1 = d[1]; p.b1 = d[2]; p.a = o.a ?? 1; p.frame = o.frame ?? 0; p.add = o.add ?? 0; p.lit = o.lit ?? 0; p.drag = o.drag ?? 0; p.grav = o.grav ?? 0; p.rot = rnd(6.28); p.rv = o.rv ?? rnd(-1, 1); p.fin = o.fin ?? .08; p.fn = o.fn; p.keep = o.keep; p.hold = o.hold; p.wind = o.wind ?? 0; return p; }
const sv = V();
export function updateFx(dt) {
  const c = G.camera.position, u = mesh.material.uniforms; u.sd.value.copy(G.sunDir).transformDirection(G.camera.matrixWorldInverse); const k = G.todc; u.sc.value.set(...k.sun).multiplyScalar(k.si * .3 + (G.nukeGlow || 0)); u.am.value.set(...k.hor).multiplyScalar(.55).add(sv.set(...k.zen).multiplyScalar(.4)).addScalar(k.si > 0 ? .02 : .05); u.fc.value.copy(G.scene.fog.color); u.fd.value = G.scene.fog.density;
  let n = 0; for (let i = 0; i < N; i++) { const p = P[i]; if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0) { p.keep = false; continue; } if (p.fn) p.fn(p, dt); else { const d = Math.exp(-p.drag * dt); p.vx = p.vx * d + p.wind * dt; p.vy = p.vy * d - p.grav * dt; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } p.rot += p.rv * dt; dist[i] = (p.x - c.x) ** 2 + (p.y - c.y) ** 2 + (p.z - c.z) ** 2; order[n++] = i; }
  const act = order.slice(0, n).sort((a, b) => dist[b] - dist[a]); const A = aPos.array, C = aCol.array, M = aMis.array;
  for (let j = 0; j < n; j++) { const p = P[act[j]], t = 1 - p.life / p.max, e = 1 - (1 - t) * (1 - t), o = j * 4; A[o] = p.x; A[o + 1] = p.y; A[o + 2] = p.z; A[o + 3] = lerp(p.s0, p.s1, e); C[o] = lerp(p.r, p.r1, t); C[o + 1] = lerp(p.g, p.g1, t); C[o + 2] = lerp(p.b, p.b1, t); C[o + 3] = p.a * Math.min(1, t / p.fin) * (1 - smooth(p.hold ? .72 : .45, 1, t)); M[o] = p.rot; M[o + 1] = p.frame; M[o + 2] = p.add; M[o + 3] = p.lit; }
  for (const a of [aPos, aCol, aMis]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } mesh.geometry.instanceCount = n; G.nparts = n;
  updateRubble(dt); updateTracers(dt);
}
const dir = (s = 1) => { const a = rnd(6.283), y = rnd(-1, 1), r = Math.sqrt(1 - y * y); return V(r * Math.cos(a) * s, y * s, r * Math.sin(a) * s); };
const K = () => G.qname === 'low' ? .5 : 1;
export const fx = {
  dust(pos, k = 1, col = [.55, .5, .43], n = 6) { for (let i = 0; i < n * K(); i++) part({ pos: pos.clone().add(dir(.3 * k)), vel: dir(1.3 * k).add(V(0, .5 * k, 0)), life: rnd(.8, 1.7) * Math.sqrt(k), s0: .35 * k, s1: 2.1 * k, col, a: .42, lit: 1, drag: 1.7 }); },
  spark(pos, n, count = 8, col = [6, 3.2, 1]) { for (let i = 0; i < count; i++) part({ pos, vel: dir(rnd(2, 6)).addScaledVector(n, 3.5), life: rnd(.2, .55), s0: .06, s1: .02, col, frame: 2, add: 1, grav: 11, drag: .5 }); },
  blood(pos, d, n = 7) { if (!G.opts.blood) return fx.dust(pos, .3, [.6, .6, .6], 3); for (let i = 0; i < n; i++) part({ pos, vel: dir(rnd(.4, 1.5)).addScaledVector(d, rnd(1, 3)), life: rnd(.3, .6), s0: .06, s1: .32, col: [.24, .012, .008], a: .85, lit: .7, grav: 6, drag: 1.5 }); },
  flame(pos, k = 1) { part({ pos: pos.clone().add(dir(.22 * k)), vel: V(rnd(-.3, .3), rnd(1.1, 2.3), rnd(-.3, .3)).multiplyScalar(k), life: rnd(.35, .75), s0: .55 * k, s1: .16 * k, col: [5.5, 2.1, .4], col1: [2, .28, .04], frame: 1, add: 1, a: .75 }); if (Math.random() < .3) part({ pos: pos.clone().add(V(0, .6 * k, 0)), vel: V(rnd(-.2, .2), 1.7 * k, rnd(-.2, .2)), life: rnd(1.2, 2.4), s0: .4 * k, s1: 1.7 * k, col: [.07, .065, .06], a: .38, lit: .8, drag: .3, wind: .4 }); },
  muzzle(pos, d) { lightFlash(pos, 0xffb060, 26, 14, .06); part({ pos: pos.clone().addScaledVector(d, .08), life: .05, s0: .34, s1: .24, col: [9, 5.4, 2], frame: 1, add: 1, fin: .01 }); part({ pos, vel: d.clone().multiplyScalar(1.4), life: .5, s0: .08, s1: .5, col: [.6, .6, .6], a: .16, lit: 1, drag: 2 }); },
  smokeTrail(pos, k = 1) { part({ pos: pos.clone().add(dir(.05)), vel: dir(.25), life: rnd(1, 1.8), s0: .25 * k, s1: 1.3 * k, col: [.72, .72, .72], a: .42, lit: 1, drag: 1 }); part({ pos, life: .14, s0: .42 * k, s1: .12, col: [7, 3.4, .9], frame: 1, add: 1 }); },
  explode(pos, k = 1) {
    const g = G.map.groundY?.(pos.x, pos.z, pos.y) ?? pos.y; lightFlash(pos.clone().add(V(0, .8, 0)), 0xff9040, 520 * k, 34 * k, .32);
    part({ pos, life: .13, s0: 2.5 * k, s1: 9 * k, col: [15, 10, 5.5], frame: 1, add: 1, fin: .01 });
    for (let i = 0; i < 20 * K(); i++) { const d = dir(1); d.y = Math.abs(d.y); part({ pos: pos.clone().addScaledVector(d, .5 * k), vel: d.multiplyScalar(rnd(3, 9) * k), life: rnd(.4, .95), s0: 1.1 * k, s1: rnd(2.6, 4.2) * k, col: [7.5, 3.1, .7], col1: [.35, .06, .015], a: .95, frame: 0, add: .55, drag: 4.2, grav: -2 }); }
    for (let i = 0; i < 20 * K(); i++) { const d = dir(1); d.y = Math.abs(d.y); part({ pos: pos.clone().addScaledVector(d, .8 * k), vel: d.multiplyScalar(rnd(2, 6) * k), life: rnd(1.8, 4.2), s0: 1.2 * k, s1: rnd(4, 6.4) * k, col: [.13, .115, .1], col1: [.3, .28, .26], a: .72, lit: 1, drag: 2.3, grav: -.9, wind: .35, fin: .12 }); }
    for (let i = 0; i < 26 * K(); i++) { const d = dir(1); d.y = Math.abs(d.y) + .2; part({ pos, vel: d.multiplyScalar(rnd(8, 23) * Math.sqrt(k)), life: rnd(.5, 1.6), s0: .11, s1: .03, col: [9, 4.4, 1.2], col1: [5, 1, .1], frame: 2, add: 1, grav: 14, drag: .6 }); }
    if (pos.y - g < 4 * k) { for (let i = 0; i < 18 * K(); i++) { const a = rnd(6.283); part({ pos: V(pos.x, g + .4, pos.z), vel: V(Math.cos(a), .06, Math.sin(a)).multiplyScalar(rnd(8, 14) * k), life: rnd(1, 2.2), s0: .8 * k, s1: 3.6 * k, col: [.5, .45, .38], a: .5, lit: 1, drag: 3 }); } decal('scorch', V(pos.x, g + .03, pos.z), UP, 4.2 * k); rubble(V(pos.x, g + .4, pos.z), Math.round(7 * k), 8 * k); }
    const c = G.camera.position.distanceTo(pos); G.shake = Math.max(G.shake, clamp(1.3 * k - c / (30 * k), 0, 1.4)); G.fu.ca.value = Math.max(G.fu.ca.value, clamp(1 - c / (18 * k), 0, 1)); sfx.boom(pos, k);
  },
};
// ---------- Decal ----------
const dec = {}; const dm = new THREE.Matrix4(), dq = Q(), fz = V(0, 0, 1);
function initDecals() {
  const mk = (name, n, draw, o = {}) => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, roughness: o.r ?? .95, metalness: 0 }), n); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 1; G.scene.add(m); dec[name] = { m, n, i: 0 }; };
  const blob = (x, cx, cy, r, col, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.6, `rgba(${col},${a * .7})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  mk('hole', 90, x => { blob(x, 64, 64, 46, '120,115,108', .55); blob(x, 64, 64, 22, '10,9,8', 1); for (let i = 0; i < 9; i++) blob(x, 64 + rnd(-30, 30), 64 + rnd(-30, 30), rnd(3, 8), '30,28,26', .7); });
  mk('scorch', 30, x => { blob(x, 64, 64, 60, '8,7,6', .95); for (let i = 0; i < 46; i++) { const a = rnd(6.28), r = rnd(20, 54); blob(x, 64 + Math.cos(a) * r, 64 + Math.sin(a) * r, rnd(3, 13), '6,5,4', .6); } });
  mk('blood', 60, x => { blob(x, 64, 64, 30, '58,3,2', .95); for (let i = 0; i < 26; i++) { const a = rnd(6.28), r = rnd(8, 52); blob(x, 64 + Math.cos(a) * r, 64 + Math.sin(a) * r, rnd(2, 9), '52,2,2', .95); } }, { r: .35 });
}
export function decal(name, pos, n, size) { if (name === 'blood' && !G.opts.blood) return; const d = dec[name]; dq.setFromUnitVectors(fz, n).multiply(Q().setFromAxisAngle(fz, rnd(6.28))); dm.compose(pos, dq, V(size, size, size)); d.m.setMatrixAt(d.i, dm); d.i = (d.i + 1) % d.n; d.m.count = Math.min(d.n, d.m.count + 1); d.m.instanceMatrix.needsUpdate = true; }
export const clearDecals = () => { for (const d of Object.values(dec)) d.m.count = d.i = 0; for (const p of P) { p.life = 0; p.keep = false; } for (const r of rb) r.t = 0; };
// ---------- Puing kecil ----------
let rbm; const rb = []; const RN = 160;
function initRubble() { const g = new THREE.DodecahedronGeometry(.5, 0), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const s = 1 + Math.sin(a.getX(i) * 9 + a.getY(i) * 7) * .22; a.setXYZ(i, a.getX(i) * s, a.getY(i) * .7 * s, a.getZ(i) * s); } g.computeVertexNormals(); rbm = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0x8b857b, roughness: .95 }), RN); rbm.castShadow = true; rbm.receiveShadow = true; rbm.frustumCulled = false; G.scene.add(rbm); for (let i = 0; i < RN; i++) rb.push({ t: 0, p: V(), v: V(), q: Q(), w: V(), s: .2 }); }
let ri = 0; export function rubble(pos, n, pow) { for (let i = 0; i < n * K(); i++) { const r = rb[ri = (ri + 1) % RN]; r.t = rnd(6, 11); r.p.copy(pos).add(dir(.4)); r.v.copy(dir(pow * rnd(.4, 1))); r.v.y = Math.abs(r.v.y) + 2; r.w.copy(dir(8)); r.s = rnd(.08, .34) * (pow > 12 ? 1.8 : 1); r.rest = false; } }
const rq = Q(), rs = V(); function updateRubble(dt) { let any = false; for (let i = 0; i < RN; i++) { const r = rb[i]; if (r.t > 0) { any = true; r.t -= dt; if (!r.rest) { r.v.y -= 14 * dt; r.p.addScaledVector(r.v, dt); const g = G.map.groundY?.(r.p.x, r.p.z, r.p.y + .5) ?? -99; if (r.p.y < g + r.s * .3) { r.p.y = g + r.s * .3; r.v.y *= -.32; r.v.x *= .6; r.v.z *= .6; r.w.multiplyScalar(.5); if (r.v.lengthSq() < .6) r.rest = true; } const a = r.w.length() * dt; if (a > 1e-4) r.q.premultiply(rq.setFromAxisAngle(rs.copy(r.w).normalize(), a)); } } const s = r.t > 0 ? r.s * Math.min(1, r.t) : 0; dm.compose(r.p, r.q, rs.set(s, s, s)); rbm.setMatrixAt(i, dm); } rbm.visible = any; rbm.instanceMatrix.needsUpdate = any; }
// ---------- Jejak peluru ----------
const tr = []; function initTracers() { const g = new THREE.CylinderGeometry(.012, .012, 1, 5, 1); g.rotateX(Math.PI / 2); for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 4.4, 1.8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; m.userData.t = 0; G.scene.add(m); tr.push(m); } }
export function tracer(a, b) { const m = tr.reduce((x, y) => x.userData.t < y.userData.t ? x : y), l = a.distanceTo(b); m.userData.t = .07; m.visible = true; m.position.lerpVectors(a, b, .5); m.lookAt(b); m.scale.set(1, 1, l); }
function updateTracers(dt) { for (const m of tr) if (m.visible) { m.userData.t -= dt; m.material.opacity = m.userData.t / .07; if (m.userData.t <= 0) m.visible = false; } }
