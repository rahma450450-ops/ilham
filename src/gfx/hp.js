// Perender HP ("langsung"): sekali gambar ke layar dengan MSAA. Bayangan -> benda (diterangi di shader materialnya) -> decal -> langit -> kaca & partikel.
// Tidak ada G-buffer, TAA, bloom, AO, atau kabut volumetrik. Dipilih lewat preset `hp` (q.fwd); shader material sama, hanya gOut yang berbeda.
import { gl, INC, DEFS, Prog, tex, fbo, bindF, quad, st } from '../gl.js';
import * as M from '../m.js'; import { Renderer } from './renderer.js';
// aktifkan sebelum shader mana pun dibuat
export function pasangHP() {
  DEFS.FWD = 1; DEFS.RINGAN = 1;
  // kabut: warna cakrawala dari peta arah 32x32 (tanpa trigonometri per piksel), tertutup penuh di uEx.w meter
  INC.fogf = `uniform sampler2D tHz;uniform vec4 uEx; // paparan, jenuh, pisah warna, jarak kabut
vec3 hzC(vec3 d){return textureLod(tHz,d.xz*(.47/max(length(d.xz),1e-4))+.5,0.).rgb;}
vec4 fogF(vec3 rd,float L){float T=exp(-uFog.x*L)*(1.-smoothstep(.22,1.,L/uEx.w));return vec4(hzC(rd)*(1.-T),T);}
vec3 tone(vec3 c){c*=uEx.x*1.55;c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);
 float l=lum(c);c=mix(vec3(l),c,uEx.y);c=mix(c,c*vec3(.90,1.,1.07)+vec3(-.0006,.0004,.0016),(1.-smoothstep(0.,.45,l))*uEx.z);c=mix(c,c*vec3(1.07,1.,.9),smoothstep(.35,.95,l)*uEx.z);
 vec2 q=gl_FragCoord.xy*uRes.zw-.5;c=max(c,vec3(1e-5))*(1.-smoothstep(.14,.80,dot(q,q)*1.35)*.36);return max(12.92*c*step(c,vec3(.0031)),(1.055*pow(c,vec3(.41667))-.055)*step(vec3(.0031),c));}
// campuran berpremultiplikasi HDR -> warna layar
vec4 toneA(vec4 o){float k=max(o.a,min(1.,max(o.r,max(o.g,o.b))*uEx.x*1.5));return k<.002?vec4(0):vec4(tone(o.rgb/k)*k,o.a);}`;
  INC.gout = `#include <sky>
#include <shadow>
#include <csh>
#include <brdf>
#include <fogf>
uniform vec4 uFLC;layout(location=0)out vec4 oC_;
vec3 lit(vec3 p,vec3 al,float ao,vec3 n,float r,float cf){float L=length(p);vec3 rd=p/L,V=-rd;r=clamp(r,.05,1.);bool ml=cf>.5&&cf<1.5,dn=cf>1.5;vec3 F0=ml?al:vec3(.04),df=ml?vec3(0):al,eN=env(n,5.),gi=mix(eN*ao,mix(env(vec3(0,1,0),6.),eN,.35)*.10,uMisc.y)*.9+uAmb.rgb,c=vec3(0);float nv=max(dot(n,V),1e-3),nl=dot(n,uSun.xyz);
 if(nl>0.||dn){float sh=cloudSh(p);if(sh>.01)sh*=sunS(p,n,.5,4);if(sh>.002){c+=(df*max(nl,0.)+(nl>0.&&r<.85?spec(n,V,uSun.xyz,F0,r)*(nl*PI):vec3(0)))*uSunC.rgb*sh;if(dn)c+=df*uSunC.rgb*sh*(sat(-nl)*.75+sat(1.-abs(nl))*.12)*vec3(1.05,1.1,.6);}}
 if(uFLP.w>0.){
#ifdef VMD
  c+=(df*.6+al*(ml?.5:0.))*uFLC.rgb*.035*(.6+.4*n.y);
#else
  float d2,k=flCone(p,d2);if(k>.001){vec3 l=normalize(uFLP.xyz-p);float q=dot(n,l);if(dn)q=max(abs(q)*.7,q);if(q>0.){k*=flS(p+n*(.01+L*.002),.13,4);c+=(df+spec(n,V,l,F0,max(r,.08))*PI)*uFLC.rgb*(k*q/(d2*.85+.55));}}
#endif
 }
 int N=int(uCnt.x);for(int i=0;i<N;i++){vec3 l=uLP[i].xyz-p;float d2=dot(l,l),R=uLP[i].w;if(d2>R*R)continue;l*=inversesqrt(d2);float q=dot(n,l),qs=max(q,0.)+.035;c+=(df+(r<.7&&q>0.?spec(n,V,l,F0,max(r,.12))*(PI*.7):vec3(0)))*uLC[i].rgb*(sq(1.-sq(d2/(R*R)))/(d2+.04)*qs);}
 vec3 sp=r<.7?mix(env(reflect(rd,n),min(6.,r*7.))*ao*mix(1.,.45,uMisc.y),gi,smoothstep(.45,.7,r)):gi;c+=df*gi+sp*envB(F0,r,nv);if(dn)c+=df*env(-n,5.)*ao*.3;
 return c;}
vec4 akhir(vec3 p,vec3 c){float L=length(p);
#ifdef VMD
 return vec4(tone(c),1);
#else
 vec3 rd=p/L;vec4 f=fogF(rd,L);if(rd.y>.015&&f.a<.95)f.rgb=mix(f.rgb,env(rd,1.)*(1.-f.a),smoothstep(.015,.15,rd.y)*(1.-smoothstep(.002,.006,uFog.x)));return vec4(tone(c*f.a+f.rgb),1);
#endif
}
#define gOut(a,ao,n,r,c) oC_=akhir(vR,lit(vR,sat(a),ao,n,r,c))
#define gEmit(c,n) oC_=akhir(vR,c)`;
}
const HZ = `#include <frame>
#include <util>
#include <sky>
in vec2 vUv;out vec4 o;void main(){vec2 q=(vUv-.5)/.47;vec3 d=normalize(vec3(q.x,.03,q.y)+vec3(1e-4,0,0)),h=skyLUT(d);h+=uSunC.rgb*(pow(max(0.,dot(d,uSun.xyz)),10.)*.10)*uFog.y;h=mix(h,env(vec3(0,1,0),5.)*.92,uAmb.w);o=vec4(min(h*uFog.z,vec3(60)),1);}`;
// panorama awan setengah bola (oktahedral), digambar sepetak demi sepetak
const PAN = `#include <frame>
#include <util>
#include <bn>
#include <sky>
#include <cloud>
in vec2 vUv;out vec4 o;void main(){vec2 e=vUv*2.-1.;e=vec2(e.x+e.y,e.x-e.y)*.5;vec3 d=normalize(vec3(e.x,max(1.-abs(e.x)-abs(e.y),.004),e.y));float t;vec4 k=cMarch(vec3(uCam.x,2.,uCam.z),d,1e6,bn(ivec2(gl_FragCoord.xy),5).x,CN,uSun.xyz,t);float f=mix(exp(-sq(t/42000.)),1.,uAmb.w);k=vec4(k.rgb*f,mix(1.,k.a,f));o=vec4(min(skyLUT(d)*k.a+k.rgb,vec3(200.)),k.a);}`;
const SKV = `#include <frame>
out vec3 vD;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;vec4 c=uIVP*vec4(p,1.,1.);vD=c.xyz/c.w;gl_Position=vec4(p,1.,1.);}`;
const SKF = `#include <frame>
#include <util>
#include <nz>
#include <sky>
#include <skydraw>
#include <fogf>
uniform sampler2D tP0,tP1;uniform float uK,uFl;in vec3 vD;out vec4 o;void main(){vec3 d=normalize(vD),a=vec3(d.x,max(d.y,.002),d.z);a/=abs(a.x)+a.y+abs(a.z);vec2 u=vec2(a.x+a.z,a.x-a.z)*.5+.5;vec4 k=mix(textureLod(tP0,u,0.),textureLod(tP1,u,0.),uK);vec3 c=k.rgb+uFl*vec3(.5,.55,.7);
 if(uSky.w>.01)c+=(stars(d,uSky.w)+moonD(d,uMoon.xyz,uMoon.w))*.02*k.a;c+=sunD(d)*smoothstep(.06,.6,k.a)*k.a;c=mix(c,hzC(d),max(smoothstep(.15,.015,d.y)*.97,smoothstep(.0015,.006,uFog.x)*.95*exp(-max(d.y,0.)*.8)));o=vec4(tone(c),1);}`;
const OVF = `uniform vec4 uM,uO;uniform sampler2D tNz;out vec4 o;void main(){vec2 uv=gl_FragCoord.xy*uO.zw,q=uv-.5;float r2=dot(q,q),h=textureLod(tNz,uv*vec2(1.6,.9),0.).g,m=uM.x>0.?smoothstep(.16,.62,r2*1.5+uM.x*.30+h*.12-.12)*uM.x*.8:0.;vec4 c=vec4(vec3(.30,.015,.01)*m,m);c=mix(c,vec4(.30,.29,.28,1),uM.w*.35);c=mix(c,vec4(1),uM.z);c=mix(c,vec4(0,0,0,1),1.-pow(max(0.,1.-uM.y),.45));o=c;}`;
const NP = 768, NT = 16;
export class RendererHP extends Renderer {
  siapkan() { const q = this.q, p = (n, v, f) => new Prog(n, v, f, { CN: q.cn, RTS: 8, SSN: 8, VN: 6 }); this.pr = { hz: p('cakrawala', null, HZ), pan: p('awan-panorama', null, PAN), sky: p('langit', SKV, SKF), ov: p('lapis', null, OVF) };
    this.tHz = tex({ w: 32, h: 32, f: 'rgba16f' }); this.fHz = fbo([this.tHz]); this.pan = [0, 1, 2].map(() => { const t = tex({ w: NP, h: NP, f: 'rgba16f' }); return { t, f: fbo([t]) }; }); this.pi = 0; this.pn = 0; this.pk = null; this.ev = 0.5; this.expo = 0; this.fC = { f: null }; this.noJit = 1; this.fFLon = 0; }
  resize(w, h) { const k = this.scale; w = Math.max(160, Math.round(w * k / 2) * 2); h = Math.max(90, Math.round(h * k / 2) * 2); this.W = w; this.H = h; if (this.cv.width !== w) this.cv.width = w; if (this.cv.height !== h) this.cv.height = h; }
  setLite(l) { this.lite = l; const k = [1, 0.85, 0.7][Math.min(l, 2)]; this.q.dist = this.dist0 * k; this.q.far = this.far0 * [1, 0.92, 0.8][Math.min(l, 2)]; }
  get far0() { return this._f0 ||= this.q.far; }
  jadwal() { return this.lite > 1 ? [[3, 6, 24, 48], [0, 1, 4, 10]] : [[2, 4, 16, 48], [0, 1, 3, 7]]; }
  // satu petak panorama; tiga penyangga: dua dicampur di layar, satu sedang digambar
  awan(U) {
    const P = this.pan, e = this.env, s = NP / NT, key = [...this.sunDir, e.cover, this.night], jump = !this.pk || Math.max(...key.map((v, i) => Math.abs(v - this.pk[i]))) > 0.12, gbr = (t, x, y, w, h) => { bindF(t.f); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, w, h); this.pr.pan.use(U); quad(); gl.disable(gl.SCISSOR_TEST); };
    if (jump) { for (const t of P) gbr(t, 0, 0, NP, NP); this.pi = 0; this.pn = 0; this.pk = key; return; }
    const n = this.pn++, i = n * 27 % (NT * NT); gbr(P[(this.pi + 2) % 3], i % NT * s, (i / NT | 0) * s, s, s); if (this.pn >= NT * NT) { this.pn = 0; this.pi = (this.pi + 1) % 3; this.pk = key; }
  }
  // terang langit rata-rata, dibaca tanpa menunggu GPU
  ukur() {
    const isi = d => { const v = d[0] * 0.2126 + d[1] * 0.7152 + d[2] * 0.0722; if (v > 0 && v < 1e4) this.ev = v; }, d = this.pd ||= new Float32Array(4), t = this.sky.tEnv, ikat = () => { this.fe ||= new Map(); if (!this.fe.has(t)) this.fe.set(t, fbo([t], null, 0, t.lv - 1)); bindF(this.fe.get(t)); };
    if (this.reset) { if (this.fc) { gl.deleteSync(this.fc); this.fc = null; } ikat(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, d); isi(d); return; }
    if (this.fc) { const s = gl.clientWaitSync(this.fc, 0, 0); if (s === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(this.fc); this.fc = null; if (s !== gl.WAIT_FAILED) { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pb); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, d); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); isi(d); } return; }
    if (this.frame % 30 !== 7) return; if (!this.pb) { this.pb = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pb); gl.bufferData(gl.PIXEL_PACK_BUFFER, 16, gl.STREAM_READ); } ikat(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pb); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); this.fc = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  }
  // perkiraan terang rata-rata gambar (dicocokkan dengan pengukur di perender penuh), lalu rumus paparan yang sama
  paparan(dt) {
    const e = this.env, L = c => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, E = this.exp, sun = L(this.sunCol) * Math.max(this.sunDir[1], 0.3) * Math.max(0, 1 - 1.9 * e.cover), lain = this.fl.on > 0 ? 0.0006 * Math.min(1, this.fl.on / 4) : 0; let lp = 0; for (const l of this.lights) if (M.dist(l.p, this.cam.p) < l.r) lp += L(l.c) / (M.dist(l.p, this.cam.p) ** 2 + 4) * 0.05;
    const luar = this.ev * 0.25 + sun * 0.045, dalam = this.ev * 0.07 + sun * 0.004 + 0.0004, a = Math.max(1e-5, M.lerp(luar, dalam, e.indoor) + lain + lp); this.lumA = a; const t = Math.min(E[1], Math.max(E[0], E[2] * a ** -0.82)); this.expo = !this.expo || this.reset ? t : this.expo + (t - this.expo) * (1 - Math.exp(-dt * 2.2));
  }
  render(dt) {
    const q = this.q, R = this.pr, F = this.fr, S = this.sky, e = this.env; this.camSetup(dt); if (this.lights.length > 4) this.lights = [...this.lights].sort((a, b) => M.dist(a.p, this.cam.p) - a.r - M.dist(b.p, this.cam.p) + b.r).slice(0, 4); this.sunSetup(); const todo = this.cascades(); F.set('FL', M.m4()); st.blend(); S.update(e.sun[1] / M.len(e.sun), this.cam.p[1], 20 / Math.PI);
    F.up(); this.rainMap(); this.shadowPass(todo); F.up(); const U = this.U = { ...this.cu, tBN: this.tBN, tNz: this.tNz, tSky: S.tSky, tEnv: S.tEnv, tSM: this.tSM, tFL: this.tFL, tCSh: S.tCSh, uCSh: S.csh, tOM: this.tOM, uFLC: this.flc };
    st.depth(false, false); st.cull(false); gl.disable(gl.DITHER); if (this.frame % 150 === 1 || this.reset) S.shadow(U, this.cam.p[0], this.cam.p[2]); U.uCSh = S.csh; if (!this.env0) { this.env0 = 1; S.tile = 0; S.env({ ...U, tEnv: this.black }, 1); } else if (this.reset) { S.tile = 0; S.env({ ...U, tEnv: this.black }, 1); } else if (this.frame % 2) S.env({ ...U, tEnv: this.black }); U.tEnv = S.tEnv; if (this.frame % 6 === 2 || this.reset) { bindF(this.fHz); R.hz.use(U); quad(); } this.awan(U); this.ukur(); this.paparan(dt);
    U.tHz = this.tHz; U.uEx = [this.expo, this.grade[1], this.grade[2], (q.far || 330) * 0.93]; Object.assign(this.C, U);
    // layar: model tangan dulu (menutup piksel di belakangnya), lalu dunia dari yang terdekat
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.W, this.H); gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.colorMask(true, true, true, true); st.depth(true); st.cull(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.depthRange(0, 0.04); for (const l of this.layers) l.view?.(); gl.depthRange(0.04, 1); for (const l of this.layers) l.gbuf?.(this.VP, this.pl);
    st.depth(true, false); st.cull(false); for (const l of this.layers) l.tempel?.(U); st.blend(); R.sky.use({ ...U, tP0: this.pan[this.pi].t, tP1: this.pan[(this.pi + 1) % 3].t, uK: this.pn / (NT * NT), uFl: e.flash * (this.night > 0.5 ? 1 : 0.4) * 0.3 }); st.depth(true, false); quad(); gl.depthRange(0, 1);
    for (const l of this.layers) l.fwd?.(this, U); st.depth(false, false); st.cull(false); const o = this.over; if (o[0] > 0.003 || o[1] > 0.003 || o[2] > 0.003 || o[3] > 0.003) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.W, this.H); st.blend(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); R.ov.use({ uM: o, uO: [this.W, this.H, 1 / this.W, 1 / this.H], tNz: this.tNz }); quad(); } st.blend(); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH]); this.reset = 0;
  }
}
