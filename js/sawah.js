'use strict';
// Sawah kerja: dua hamparan (lembah dan bukit), banyak petak luas dan sempit. Bebas digarap di mana saja.
// Bentuk tanah disimpan dua kali: kasar di CPU (injakan roda, hitungan selesai) dan halus di tekstur GPU (alur bajak ±6 cm).
const gelL = x => 1.6 * Math.sin((x - 104) * .05) + .4 * Math.sin((x - 104) * .19), gelB = z => 1.5 * Math.sin((z + 257) * .07);
// arah 0: memanjang timur-barat (lembah), 1: memanjang utara-selatan (bukit)
const pt = (blok, cx, cz, hx, hz, y, nama) => ({ blok, cx, cz, hx, hz, y, nama, luas: Math.round(4 * hx * hz), arah: blok });
const PETAK = [
  pt(0, 110, -331, 8, 4.7, 16.4, 'dekat pondok'), pt(0, 150, -331, 23, 4.2, 16.4, 'panjang'),
  pt(0, 119, -318.6, 19, 6.3, 15.8, 'luas'), pt(0, 158, -318.6, 16, 6.3, 15.8, 'luas'),
  pt(0, 117, -307.4, 18, 2.7, 15.2, 'sempit'), pt(0, 156, -307.4, 18, 2.7, 15.2, 'sempit'),
  pt(0, 121, -294, 22, 8.6, 14.6, 'paling luas'), pt(0, 161, -294, 14, 8.6, 14.6, 'luas'),
  pt(0, 115, -279.4, 16, 3.9, 14, 'panjang'), pt(0, 152, -279.4, 17, 3.9, 14, 'panjang'),
  pt(1, -23, -257, 3.1, 25, 26, 'bukit atas'), pt(1, -14.9, -270, 2.5, 12, 25, 'sempit di bukit'), pt(1, -14.9, -244, 2.5, 12, 25, 'sempit di bukit'),
  pt(1, -6, -257, 3.6, 25, 24, 'bukit tengah'), pt(1, 2.8, -271, 2.4, 11, 23, 'paling sempit'), pt(1, 2.8, -244, 2.4, 13, 23, 'paling sempit'),
  pt(1, 12.4, -257, 4.5, 25, 22, 'bukit lebar'), pt(1, 23, -257, 3.5, 24, 21, 'bukit bawah')
];
const jl = (x, za, ya, zb, yb) => [[x, za + gelL(x), ya], [x, zb + gelL(x), yb]], jd = (x0, x1, z, y) => [[x0, z + gelL(x0), y], [x1, z + gelL(x1), y]], jb = (z, xa, ya, xb, yb) => [[xa + gelB(z), z, ya], [xb + gelB(z), z, yb]];
const RAMP = [MASUK, MASUK2, jl(112, -328, 16.4, -323, 15.8), jl(150, -328.5, 16.4, -323, 15.8), jd(136, 144, -318.6, 15.8), jl(106, -314, 15.8, -309, 15.2), jl(160, -314, 15.8, -309, 15.2), jd(133, 140, -307.4, 15.2), jl(128, -306, 15.2, -301, 14.6), jl(166, -306, 15.2, -301, 14.6), jd(141, 149, -294, 14.6), jl(108, -287, 14.6, -282, 14), jl(156, -287, 14.6, -282, 14), jd(129, 137, -279.4, 14),
  jb(-250, -21.5, 26, -16, 25), jb(-274, -21.5, 26, -16, 25), jb(-264, -13.8, 25, -8, 24), jb(-238, -13.8, 25, -8, 24), jb(-252, -4, 24, 1.8, 23), jb(-276, -4, 24, 1.8, 23), jb(-266, 3.8, 23, 9.5, 22), jb(-236, 3.8, 23, 9.5, 22), jb(-246, 15, 22, 21, 21), jb(-272, 15, 22, 21, 21)];
const ALATNO = { salaga: 0, rakkala: 1, bingkung: 2, roda: 3 }, NAMAALAT = ['salaga', 'rakkala', 'bingkung'];
const LEBAR = { salaga: [-1.07, 1.07], rakkala: [-.24, .64], bingkung: [-.5, .5], roda: [-.17, .17] };   // kiri..kanan dari garis tengah alat

/* ---------- Cap alur di GPU ---------- */
const CAP_V = 'attribute vec4 d; varying vec4 v; uniform vec4 uB; void main(){ v=d; gl_Position=vec4((position.x-uB.x)/uB.z*2.-1.,(position.z-uB.y)/uB.w*2.-1.,0.,1.); }';
const DERAU = 'float hs(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}';
// v: x jarak melintang (kanan positif), y jarak tempuh, z jenis alat, w keadaan tanah (untuk bekas roda)
const CAP_F = `varying vec4 v; ${DERAU}
void main(){ float u=v.x,s=v.y,h,st,k=0.,a; 
 if(v.z<.5){ h=-.035+.016*sin(u*56.6)+.05*smoothstep(.93,1.03,abs(u))*ns(vec2(s*4.,u)); st=.5; a=smoothstep(1.07,1.,abs(u)); }
 else if(v.z<1.5){ float g=ns(vec2(s*2.6,7.))*.45+ns(vec2(s*6.,u*7.))*.55, par=smoothstep(-.2,-.14,u)*(1.-smoothstep(.08,.22,u)), gul=smoothstep(.1,.3,u)*(1.-smoothstep(.43,.64,u));
  float pecah=smoothstep(.12,.0,abs(fract(s*1.7+ns(vec2(s*.5,2.))*.8)-.5)*.5)*gul;
  float bk=abs(ns(vec2(s*9.,u*11.))-.5)*2.; h=-.13*par+.185*gul*(.5+.85*g)-.1*pecah+(.075*gul+.012)*(bk-.45)+.022*(ns(vec2(s*21.,u*19.))-.5); k=gul*(1.-pecah); st=1.; a=smoothstep(-.24,-.18,u)*(1.-smoothstep(.55,.64,u)); }
 else if(v.z<2.5){ float g=ns(vec2(s*6.,u*6.))*.6+ns(vec2(s*14.,u*14.))*.4; h=-.06+.2*g; st=1.; a=smoothstep(.5,.34,abs(u)+.1*ns(vec2(s*5.,u*5.))); }
 else { float t=fract(s/.215); h=-.05-.045*smoothstep(.0,.12,t)*smoothstep(.45,.3,t)+.035*smoothstep(.5,.7,t)*smoothstep(1.,.85,t); st=v.w; a=.85*smoothstep(.17,.13,abs(u)); }
 gl_FragColor=vec4(h,st,k,a); }`;

class Hamparan {
  constructor(no, r) { Object.assign(this, { no, r, S: .25, W: (r.x1 - r.x0) * 4 + 1, H: (r.z1 - r.z0) * 4 + 1, antri: [], ubin: [] }); this.ids = PETAK.map((p, i) => i).filter(i => PETAK[i].blok === no); }
  dalam(x, z, m = 0) { const r = this.r; return x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m; }
  tinggi(x, z) {
    const u = clamp((x - this.r.x0) * 4, 0, this.W - 1.001), v = clamp((z - this.r.z0) * 4, 0, this.H - 1.001), i = u | 0, j = v | 0, f = u - i, t = v - j, o = j * this.W + i, h = this.h;
    let y = lerp(lerp(h[o], h[o + 1], f), lerp(h[o + this.W], h[o + this.W + 1], f), t);
    for (const b of sawah.batuDekat(x, z)) { const d = Math.hypot(b.x - x, b.z - z); if (d < b.r) y = Math.max(y, b.y + b.t * Math.sqrt(1 - (d / b.r) ** 2)); } return y;
  }
  bikin(scene, T) {
    const { W, H, S, r } = this, N = W * H, sz = [r.x1 - r.x0, r.z1 - r.z0]; Object.assign(this, { h: new Float32Array(N), h0: new Float32Array(N), st: new Uint8Array(N), id: new Int8Array(N).fill(-1), tepi: new Float32Array(N), skip: new Uint8Array(N) });
    const B = this.B = new Uint16Array(N * 4), C = new Uint8Array(N * 4), cc = new THREE.Color(), g1 = new THREE.Color('#98a65a'), g2 = new THREE.Color('#b9b070'), tn = new THREE.Color('#fff'), hf = THREE.DataUtils.toHalfFloat, rp = this.rp = [], jr = [], R = acak(12 + this.no), dk = RAMP.filter(q => q.some(p => this.dalam(p[0], p[1], 6)));
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const o = j * W + i, x = r.x0 + i * S, z = r.z0 + j * S, tepi = Math.min(x - r.x0, r.x1 - x, z - r.z0, r.z1 - z); let a = 0, b = 0, m = 1e9, mk = 0, s = .1; const sd = [];
      for (const k of this.ids) { const d = sawah.sd(k, x, z); sd.push(d); const w = 1 / Math.max(d, .25) ** 2; a += w * w * PETAK[k].y; b += w * w; if (d < m) { m = d; mk = k; } }
      let y = lerp(gridH(x, z), a / b, smooth(0, 4, tepi)) + (fbm(x * .5, z * .5, 2) - .5) * .16 * smooth(.5, 1.5, m), yp = y;
      if (m < 0) { this.id[o] = mk; this.tepi[o] = -m; yp = PETAK[mk].y; y = yp + .03 + (fbm(x * 1.4, z * 1.4, 3) - .5) * .17 - .05 * smooth(.5, 0, -m); }
      else { this.ids.forEach((k, q) => { const d = sd[q]; if (d < 1.1) { const bd = PETAK[k].y + .2 + .05 * noise(x * 1.3, z * 1.3); y = Math.max(y, lerp(PETAK[k].y - .02, bd, smooth(0, .22, d)) - 1.1 * smooth(.55, 1.1, d)); s = Math.max(s, .5 - d); } }); for (const q of dk) { const p = jalurMasuk(x, z, q); if (p.d < 2.2) { y = lerp(p.y, y, smooth(1.3, 2.2, p.d)); s = Math.max(s, smooth(2, 1.2, p.d)); } } yp = y; }
      this.h0[o] = y; cc.copy(g1).lerp(g2, fbm(x * .3, z * .3, 2)).lerp(tn, clamp(s) * .6); C.set([cc.r * 255, cc.g * 255, cc.b * 255, clamp(s + .1) * 255], o * 4); B.set([hf(y), hf(yp), hf(m < 0 ? 1 : 0), hf(1)], o * 4);
      const px = x + (R() - .5) * .25, pz = z + (R() - .5) * .25; if (m < -.15) { if (R() < .36) jr.push({ x: px, z: pz, y: yp - .02, r: R() * 3, s: .6 + R() * .7, c: new THREE.Color().setScalar(.75 + R() * .4) }); }
      else if (m >= 0 && (m < .75 ? R() < .42 : R() < .13) && (!dk.some(q => jalurMasuk(x, z, q).d < 1.9) || R() < .06)) rp.push({ x: px, z: pz, y: y - .03, r: R() * 3, s: .4 + R() * .55, c: new THREE.Color().setHSL(.19 + R() * .06, .16, .74 + R() * .24) });
    }
    const dt = (a, t) => { const q = new THREE.DataTexture(a, W, H, THREE.RGBAFormat, t); q.minFilter = q.magFilter = THREE.LinearFilter; q.needsUpdate = true; return q; }; this.tB = dt(B, THREE.HalfFloatType); this.tC = dt(C, THREE.UnsignedByteType);
    this.rt = new THREE.WebGLRenderTarget(Math.round(sz[0] * 16), Math.round(sz[1] * 16), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.u = { tB: { value: this.tB }, tC: { value: this.tC }, tD: { value: this.rt.texture }, tG: { value: T.rumput }, tS: { value: T.tanah }, tL: { value: T.lumpur }, tN: { value: T.lumpur_n }, uR: { value: new THREE.Vector4(r.x0, r.z0, ...sz) }, uG: { value: new THREE.Vector2(W, H) }, uC: sawah.uC };
    const mat = this.bahan(false), n = 52, nx = Math.ceil((W - 1) / n), nz = Math.ceil((H - 1) / n);
    for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) { const gs = [1, 4].map(st => this.jaring(a * n, Math.min(W - 1, a * n + n), b * n, Math.min(H - 1, b * n + n), st)), m = new THREE.Mesh(gs[0], mat); m.receiveShadow = true; m.userData.geo = gs; m.userData.batas = 12; m.boundingSphere = gs[0].boundingSphere; dunia.lodGeo.push(m); scene.add(m); }
    // genangan air tipis
    const P = [], ix = [], peta = new Map(), v = (i, j, y) => { const k = j * W + i; if (!peta.has(k)) { peta.set(k, P.length / 3); P.push(r.x0 + i * S, y, r.z0 + j * S); } return peta.get(k); };
    for (let j = 0; j + 2 < H; j += 2) for (let i = 0; i + 2 < W; i += 2) { const q = [j * W + i, j * W + i + 2, (j + 2) * W + i, (j + 2) * W + i + 2].map(k => this.id[k]), k = Math.max(...q); if (k < 0) continue; const y = PETAK[k].y + .02, a = v(i, j, y), b = v(i + 2, j, y), c = v(i, j + 2, y), d = v(i + 2, j + 2, y); ix.push(a, c, b, b, c, d); }
    const wg = new THREE.BufferGeometry(), nv = P.length / 3; wg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); wg.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: nv * 3 }, (_, i) => i % 3 === 1 ? 1 : 0), 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: nv * 2 }, (_, i) => P[(i >> 1) * 3 + (i % 2) * 2] * .55), 2)); wg.setIndex(ix); wg.computeBoundingSphere();
    const wm = new THREE.Mesh(wg, sawah.matAir); wm.renderOrder = 2; wm.receiveShadow = true; scene.add(wm); this.jr = jr;
  }
  jaring(i0, i1, j0, j1, st) {   // jaring datar; tingginya dibaca dari tekstur di kartu grafis, tepinya punya rok supaya tidak ada celah
    const I = [], J = [], r = this.r; for (let i = i0; i < i1; i += st) I.push(i); I.push(i1); for (let j = j0; j < j1; j += st) J.push(j); J.push(j1); const A = [I[0], ...I, i1], B = [J[0], ...J, j1], P = [], ix = [], V = A.length;
    B.forEach((j, b) => A.forEach((i, a) => { P.push(r.x0 + i * .25, a && b && a < V - 1 && b < B.length - 1 ? 0 : -.7, r.z0 + j * .25); if (a < V - 1 && b < B.length - 1) { const k = b * V + a; ix.push(k, k + V, k + 1, k + 1, k + V, k + V + 1); } }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); const cx = r.x0 + (i0 + i1) / 8, cz = r.z0 + (j0 + j1) / 8; g.boundingSphere = new THREE.Sphere(V3(cx, this.tinggi0(cx, cz), cz), Math.hypot(i1 - i0, j1 - j0) / 8 + 1.5); return g;
  }
  tinggi0(x, z) { return this.h0[clamp(Math.round((z - this.r.z0) * 4), 0, this.H - 1) * this.W + clamp(Math.round((x - this.r.x0) * 4), 0, this.W - 1)]; }
  // Satu bahan untuk pematang dan lumpur. dekat = lempeng rapat yang mengikuti traktor.
  bahan(dekat) {
    const m = new THREE.MeshStandardMaterial({ roughness: 1 }), u = this.u; m.customProgramCacheKey = () => 'tanah' + dekat;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); const fn = `uniform sampler2D tB,tD; uniform vec4 uR; uniform vec2 uG; uniform vec3 uC;
        vec4 dasar(vec2 p){ return texture2D(tB,((p-uR.xy)*4.+.5)/uG); } vec4 garap(vec2 p){ return texture2D(tD,(p-uR.xy)/uR.zw); }
        float tg(vec2 p){ vec4 b=dasar(p),d=garap(p); return mix(b.r,mix(b.r,b.g,smoothstep(.1,.45,d.g))+d.r,b.b); }`;
      s.vertexShader = `varying vec3 vW; ${fn}\n` + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>', `vec2 q=position.xz${dekat ? '+uC.xy' : ''}; q=clamp(q,uR.xy,uR.xy+uR.zw); vec3 transformed=vec3(q.x,tg(q)+position.y,q.y); vW=transformed;`);
      s.fragmentShader = `uniform sampler2D tC,tG,tS,tL,tN; varying vec3 vW; float gM,gA1,gA2; vec4 gD; ${fn} ${DERAU}\n` + s.fragmentShader
        .replace('#include <clipping_planes_fragment>', `${dekat ? '' : 'if(all(lessThan(abs(vW.xz-uC.xy),vec2(uC.z)))) discard;'}`)
        .replace('#include <map_fragment>', `vec2 p=vW.xz; vec4 b0=dasar(p),c0=texture2D(tC,((p-uR.xy)*4.+.5)/uG); gD=garap(p); gM=smoothstep(.35,.65,b0.b); gA1=smoothstep(.12,.42,gD.g); gA2=smoothstep(.6,.92,gD.g);
          vec3 g1=texture2D(tG,p*.27).rgb,g2=texture2D(tG,p.yx*.043).rgb,so=texture2D(tS,p*.33).rgb; float k=smoothstep(.3,.7,c0.a+(g1.g-.32)*.9),l1=dot(g1,vec3(.3,.6,.1)),l2=dot(g2,vec3(.3,.6,.1));
          vec3 pem=c0.rgb*mix(mix(l1*vec3(1.08,1.,.72),g1,.35)*(.5+l2*2.6)*vec3(1.62,1.72,1.2),so*2.5,k);
          float lm=dot(texture2D(tL,p*.42).rgb,vec3(.33)),lk=dot(texture2D(tL,p*1.9).rgb,vec3(.33)),lb=dot(texture2D(tL,p*.097).rgb,vec3(.33)),l=lm*(.55+lb*3.2);
          vec3 mentah=vec3(.74,.49,.27)*(l*3.+.03),halus=vec3(.43,.27,.145)*(l*1.5+.1),balik=mix(vec3(.40,.225,.12),vec3(.56,.335,.185),ns(p*.7))*(l*2.1+lk*1.1+.02);
          balik=mix(balik,vec3(.40,.235,.13)*(l*1.2+.1),gD.b*.55); balik*=1.+clamp(gD.r*5.,-.62,.42);
          diffuseColor.rgb=mix(pem,mix(mix(mentah,halus,gA1),balik,gA2),gM);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(1.,mix(mix(.95,.32,gA1),mix(.8,.36,gD.b),gA2),gM);')
        .replace('#include <normal_fragment_maps>', `{ vec2 p=vW.xz; float e=.25,f=.07; vec2 gb=vec2(dasar(p-vec2(e,0.)).r-dasar(p+vec2(e,0.)).r,dasar(p-vec2(0.,e)).r-dasar(p+vec2(0.,e)).r)/(2.*e)*mix(1.,1.-gA1,gM);
          vec2 gd=vec2(garap(p-vec2(f,0.)).r-garap(p+vec2(f,0.)).r,garap(p-vec2(0.,f)).r-garap(p+vec2(0.,f)).r)/(2.*f)*gM;
          vec2 mk=(texture2D(tN,p*.42).xy*2.-1.)*mix(mix(.9,.25,gA1),.75-.45*gD.b,gA2)+(texture2D(tN,p*1.7).xy*2.-1.)*gA2*(.5-.3*gD.b);
          vec3 wn=normalize(vec3(gb.x+gd.x,1.,gb.y+gd.y)+vec3(mk.x,0.,-mk.y)*gM); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }`)
        .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#ifdef USE_ENVMAP\n irradiance-=getIBLIrradiance(geometryNormal)*(1.-gM); radiance*=gM;\n#endif\n');
    };
    return m;
  }
  ulang() { this.h.set(this.h0); this.st.fill(0); this.skip.fill(0); this.antri.length = 0; this.bersih = true; for (let o = 0; o < this.h.length; o++) { const k = this.id[o]; if (k < 0) continue; const x = this.r.x0 + (o % this.W) * .25, z = this.r.z0 + (o / this.W | 0) * .25; if (sawah.batuDekat(x, z).some(b => Math.hypot(b.x - x, b.z - z) < b.r + .3)) this.skip[o] = 1; else sawah.total[k]++; } }
  setSt(o, s) { const k = this.id[o], a = this.st[o]; if (s <= a) return 0; this.st[o] = s; if (!this.skip[o]) { if (a < 1) sawah.n1[k]++; if (s === 2) sawah.n2[k]++; } return 1; }
  garap(x, z, yaw, len, alat) {
    const s = Math.sin(yaw), c = Math.cos(yaw), [ki, ka] = LEBAR[alat], S = .25, W = this.W, R = Math.max(-ki, ka) + len, { x0, z0 } = this.r; let baru = 0, kena = 0;
    for (let j = Math.max(0, Math.floor((z - R - z0) * 4)); j <= Math.min(this.H - 1, Math.ceil((z + R - z0) * 4)); j++) for (let i = Math.max(0, Math.floor((x - R - x0) * 4)); i <= Math.min(W - 1, Math.ceil((x + R - x0) * 4)); i++) {
      const o = j * W + i, k = this.id[o]; if (k < 0) continue; const dx = x0 + i * S - x, dz = z0 + j * S - z, f = dx * s + dz * c, u = -(dx * c - dz * s); if (Math.abs(f) > len / 2 + .07 || u < ki + .02 || u > ka - .02) continue; kena++; const y = PETAK[k].y;
      if (alat === 'salaga') { baru += this.setSt(o, 1); this.h[o] = y - .03; } else { baru += this.setSt(o, 2); this.h[o] = y + (alat === 'rakkala' ? (u < .12 ? -.1 : .07) : .02); }
    }
    return { baru, kena };
  }
}
const sawah = {
  siap: false, blok: [], batu: [], uC: { value: new THREE.Vector3(0, 0, 6.2) }, rek: [], rekS: '', total: [], n1: [], n2: [], cel: new Map(),
  sd(i, x, z) { const p = PETAK[i], r = 1.3, gx = p.arah ? gelB(z) : 0, gz = p.arah ? 0 : gelL(x), qx = Math.abs(x - p.cx - gx) - p.hx + r, qz = Math.abs(z - p.cz - gz) - p.hz + r; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r; },
  di(x, z) { return this.blok.find(b => b.dalam(x, z)); },
  petakDi(x, z) { const b = this.di(x, z); if (b) for (const i of b.ids) if (this.sd(i, x, z) < 0) return i; return -1; },
  luar(x, z) { const b = this.di(x, z); return b ? Math.min(...b.ids.map(i => this.sd(i, x, z))) : 9; },
  diRamp(x, z) { return RAMP.some(r => jalurMasuk(x, z, r).d < 1.9); },
  diPematang(x, z) { const s = this.luar(x, z); return s > .12 && s < .5 && !this.diRamp(x, z); },
  tinggi(x, z) { return this.di(x, z).tinggi(x, z); },
  batuDekat(x, z) { return this.cel.get(Math.floor(x / 2) + ',' + Math.floor(z / 2)) || []; },
  bikin(scene, T) {
    this.riak = riakAir(); this.matAir = new THREE.MeshStandardMaterial({ color: '#6b4d2c', roughness: .1, transparent: true, opacity: .45, normalMap: this.riak, normalScale: new THREE.Vector2(.12, .12), depthWrite: false });
    this.blok = BLOK.map((r, i) => new Hamparan(i, r)); for (const b of this.blok) b.bikin(scene, T); this.siap = true;
    // lempeng rapat di sekitar traktor: 9 cm per ruas supaya bongkahan tanah terlihat bentuknya
    const n = 140, L = 6.3, P = [], ix = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { P.push((i / n * 2 - 1) * L, 0, (j / n * 2 - 1) * L); if (i < n && j < n) { const k = j * (n + 1) + i; ix.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); this.matDekat = this.blok.map(b => b.bahan(true)); this.dekat = new THREE.Mesh(g, this.matDekat[0]); this.dekat.frustumCulled = false; this.dekat.receiveShadow = true; scene.add(this.dekat);
    const bg = THREE.mergeVertices(new THREE.IcosahedronGeometry(1, 3).deleteAttribute('uv').deleteAttribute('normal')), q = bg.attributes.position; for (let i = 0; i < q.count; i++) { const v = V3().fromBufferAttribute(q, i), k = .74 + .5 * fbm(v.x * 1.6 + 5, v.y * 1.6 + v.z * 1.9, 3); q.setXYZ(i, v.x * k, v.y * k * .8, v.z * k); } bg.computeVertexNormals();
    const u = new Float32Array(q.count * 2); for (let i = 0; i < q.count; i++) u.set([q.getX(i) * .8 + q.getY(i) * .3, q.getZ(i) * .8 + q.getY(i) * .5], i * 2); bg.setAttribute('uv', new THREE.BufferAttribute(u, 2));
    this.bm = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ map: T.batu, color: '#d6d2c6', roughness: .8 }), 120); this.bm.castShadow = this.bm.receiveShadow = true; this.bm.frustumCulled = false; scene.add(this.bm);
    // alat cap
    const cg = this.cg = new THREE.BufferGeometry(); this.cN = 500; cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.cN * 12), 3)); cg.setAttribute('d', new THREE.BufferAttribute(new Float32Array(this.cN * 16), 4)); cg.setIndex(Array.from({ length: this.cN * 6 }, (_, i) => (i / 6 | 0) * 4 + [0, 1, 2, 2, 1, 3][i % 6]));
    this.cm = new THREE.ShaderMaterial({ vertexShader: CAP_V, fragmentShader: CAP_F, uniforms: { uB: { value: new THREE.Vector4() } }, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
    this.cs = new THREE.Scene(); const cM = new THREE.Mesh(cg, this.cm); cM.frustumCulled = false; this.cs.add(cM); this.ck = new THREE.OrthographicCamera(); this.ulang(1);
  },
  // jerami: hilang sendiri begitu tanahnya digarap
  jerami(scene, dasar, geo) { for (const b of this.blok) { const m = dasar.clone(), lama = dasar.onBeforeCompile; m.customProgramCacheKey = () => 'jerami'; m.onBeforeCompile = s => { lama(s); Object.assign(s.uniforms, { tD: b.u.tD, uR: b.u.uR }); s.vertexShader = 'uniform sampler2D tD; uniform vec4 uR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed*=1.-smoothstep(.1,.3,texture2D(tD,(instanceMatrix[3].xz-uR.xy)/uR.zw).g);'); }; sebar(scene, geo, m, b.jr, 13, { jauh: 34 }); b.jr = null; } },
  ulang(n) {
    const R = acak(100 + n * 7); this.batu = []; this.cel.clear(); this.rek = []; this.rekS = ''; this.ak = {}; this.total = PETAK.map(() => 0); this.n1 = PETAK.map(() => 0); this.n2 = PETAK.map(() => 0);
    PETAK.forEach((p, i) => { let k = Math.min(7, Math.round(p.luas / 150 + n * .7)); for (let t = 0; k > 0 && t < 300 && this.batu.length < 118; t++) { const x = p.cx + (R() - .5) * 2 * p.hx + (p.arah ? 0 : 0), z = p.cz + (R() - .5) * 2 * p.hz; if (this.sd(i, x, z) > -.7 || this.batu.some(b => Math.hypot(b.x - x, b.z - z) < 4) || RAMP.some(r => jalurMasuk(x, z, r).d < 3)) continue; const r = .22 + R() * .2; this.batu.push({ x, z, r, i, y: p.y - .03, t: r * (.45 + R() * .4), a: R() * 6 }); k--; } });
    const M = new THREE.Matrix4(); this.bm.count = this.batu.length; this.batu.forEach((b, i) => { this.bm.setMatrixAt(i, M.compose(V3(b.x, b.y, b.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, b.a, 0)), V3(b.r * 1.12, b.t * 1.45, b.r * 1.12))); const s = new Set(); for (const dx of [-1, 1]) for (const dz of [-1, 1]) s.add(Math.floor((b.x + dx) / 2) + ',' + Math.floor((b.z + dz) / 2)); for (const k of s) (this.cel.get(k) || this.cel.set(k, []).get(k)).push(b); }); this.bm.instanceMatrix.needsUpdate = true; for (const b of this.blok) b.ulang();
  },
  // Satu titik garapan. Titik berurutan disambung jadi pita; mulai=true memutus sambungan.
  garis(alat, x, z, yaw, mulai, rekam = true, st = 0) {
    const b = this.di(x, z), n = ALATNO[alat], kunci = alat + (st === 0 ? '' : st > 0 ? 'L' : 'R'); if (!b) return null; const A = this.ak[kunci]; let d = A && !mulai && A.b === b ? Math.hypot(x - A.x, z - A.z) : 9; if (d > 1.2) { mulai = true; d = 0; } const c = Math.cos(yaw), s = Math.sin(yaw), [ki, ka] = LEBAR[alat], tepi = u => [x - u * c, z + u * s], P = { b, x, z, yaw, s: mulai ? Math.random() * 90 : A.s + d, L: tepi(ki), R: tepi(ka) }; this.ak[kunci] = P;
    if (alat === 'bingkung') { const f = .42; b.antri.push([[x - ki * c - s * f, z + ki * s - c * f], [x - ka * c - s * f, z + ka * s - c * f], [x - ki * c + s * f, z + ki * s + c * f], [x - ka * c + s * f, z + ka * s + c * f], ki, ka, P.s, P.s + .84, n, 1]); }
    else if (!mulai) b.antri.push([A.L, A.R, P.L, P.R, ki, ka, A.s, P.s, n, alat === 'roda' ? Math.abs(st) - 1 : 1]);
    if (alat === 'roda') return null; if (rekam) { this.rekS += `${n + (mulai ? 3 : 0)}${[x, z].map(v => (Math.round(v * 20) + 12000).toString(36).padStart(3, '0')).join('')}${Math.round((sudut(yaw) + 3.2) * 100).toString(36).padStart(2, '0')}`; }
    return b.garap(x, z, yaw, alat === 'bingkung' ? .8 : Math.max(.2, d), alat);
  },
  sudah(x, z) { const b = this.di(x, z); return !b || b.st[Math.round((z - b.r.z0) * 4) * b.W + Math.round((x - b.r.x0) * 4)] > 0; },
  cap(R) {   // tuangkan antrean cap ke tekstur
    for (const b of this.blok) {
      if (!b.antri.length && !b.bersih) continue; const t0 = R.getRenderTarget(), ac = R.autoClear; R.autoClear = false; R.setRenderTarget(b.rt); if (b.bersih) { const c = R.getClearColor(new THREE.Color()), a = R.getClearAlpha(); R.setClearColor(0, 0); R.clear(); R.setClearColor(c, a); b.bersih = false; }
      this.cm.uniforms.uB.value.copy(b.u.uR.value); const P = this.cg.attributes.position, D = this.cg.attributes.d;
      while (b.antri.length) { const L = b.antri.splice(0, this.cN); L.forEach((q, i) => { for (let v = 0; v < 4; v++) { P.array.set([q[v][0], 0, q[v][1]], (i * 4 + v) * 3); D.array.set([v % 2 ? q[5] : q[4], v < 2 ? q[6] : q[7], q[8], q[9]], (i * 4 + v) * 4); } }); P.needsUpdate = D.needsUpdate = true; this.cg.setDrawRange(0, L.length * 6); R.render(this.cs, this.ck); }
      R.setRenderTarget(t0); R.autoClear = ac;
    }
  },
  ikuti(x, z) { const b = this.di(x, z) || this.blok.find(b => b.dalam(x, z, 8)); this.dekat.visible = !!b; this.uC.value.z = b ? 6.2 : 0; if (b) { this.dekat.material = this.matDekat[b.no]; this.uC.value.x = Math.round(x * 4) / 4; this.uC.value.y = Math.round(z * 4) / 4; } },
  jejak(x, z, yaw, sisi) { const b = this.di(x, z); if (!b) return; const o = Math.round((z - b.r.z0) * 4) * b.W + Math.round((x - b.r.x0) * 4), A = this.ak['roda' + (sisi > 0 ? 'L' : 'R')]; if (b.id[o] < 0) { delete this.ak['roda' + (sisi > 0 ? 'L' : 'R')]; return; } const t = PETAK[b.id[o]].y - (b.st[o] ? .09 : .05); if (b.h[o] > t) b.h[o] = Math.max(t, b.h[o] - .05); if (!A || Math.hypot(A.x - x, A.z - z) > .1) this.garis('roda', x, z, yaw, false, false, sisi * (1 + b.st[o] / 2)); },
  persen(i, k = 2) { return this.total[i] ? (k === 1 ? this.n1 : this.n2)[i] / this.total[i] : 0; },
  cariSudut(x, z, tr) {
    const b = this.di(x, z); if (!b) return null; let q = -1, m = 1e9; for (let o = 0; o < b.st.length; o += 3) { const k = b.id[o]; if (k < 0 || b.st[o] === 2 || b.skip[o] || b.tepi[o] > .85) continue; const px = b.r.x0 + (o % b.W) * .25, pz = b.r.z0 + (o / b.W | 0) * .25; if (Math.hypot(px - tr.x, pz - tr.z) < 3.2) continue; const d = Math.hypot(px - x, pz - z) + b.tepi[o] * 2; if (d < m) { m = d; q = o; } }
    return q < 0 ? null : { x: b.r.x0 + (q % b.W) * .25, z: b.r.z0 + (q / b.W | 0) * .25 };
  },
  simpan() { return this.rekS; },
  muat(s) { this.rekS = s; for (let i = 0; i + 9 <= s.length; i += 9) { const n = +s[i], f = (a, l) => parseInt(s.substr(i + a, l), 36); this.garis(NAMAALAT[n % 3], (f(1, 3) - 12000) / 20, (f(4, 3) - 12000) / 20, f(7, 2) / 100 - 3.2, n > 2, false); } this.ak = {}; }
};
function riakAir() {
  const N = 128, u = new Uint8Array(N * N * 4), h = (x, y) => { let s = 0; for (const [a, b, c, p] of [[1, 2, 1, 0], [3, -1, .6, 2], [-2, 4, .5, 4], [5, 3, .3, 1], [-4, 5, .28, 5]]) s += Math.sin((a * x + b * y) / N * 6.2832 + p) * c; return s; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = h(x - 1, y) - h(x + 1, y), dy = h(x, y - 1) - h(x, y + 1), l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4; u[i] = (dx / l * .5 + .5) * 255; u[i + 1] = (dy / l * .5 + .5) * 255; u[i + 2] = (1 / l * .5 + .5) * 255; u[i + 3] = 255; }
  const t = new THREE.DataTexture(u, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
