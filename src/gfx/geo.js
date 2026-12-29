// Lapisan geometri G-buffer: dunia statis, kotak dinamis, fasad gedung, properti, karakter, model tangan, decal, kaca, air.
import { gl, INC, Prog, tex, buf, vao, setAttrs, st, sub, mip, fbo, bindF, quad } from '../gl.js';
import * as M from '../m.js'; import { mesh, inst } from '../assets.js'; import { BW } from '../anim.js';
INC.nmap = `vec3 nmap(vec3 wp,vec2 t,vec3 n,vec2 x,float s){vec3 e1=dFdx(wp),e2=dFdy(wp);vec2 d1=dFdx(t),d2=dFdy(t);vec3 r1=cross(e2,n),r2=cross(n,e1),T=r1*d1.x+r2*d2.x,B=r1*d1.y+r2*d2.y;float k=inversesqrt(max(dot(T,T),dot(B,B))+1e-12);return normalize(T*k*x.x-B*(k*x.y*s)+n*sqrt(max(.0,1.-dot(x,x))));}`;
INC.geo = '#include <frame>\n#include <util>\n#include <nz>\n#include <wet>\n#include <gout>\n'; const TOP = '#include <frame>\n#include <util>\n';
// jenis (K): 0 umum, 1 jalan bermarka, 2 dinding luar, 3 tanah, 4 emisif, 5 kaca gelap, 6 logam, 7 kain, 8 dinding dalam, 9 zebra, 10 medan
import { K } from '../world/kinds.js'; export { K }; import { HILLRD } from '../world/plan.js';
const RD = HILLRD.slice(1).map((b, i) => { const a = HILLRD[i]; return `vec4(${[a[0], a[1], b[0] - a[0], b[1] - a[1]].map(v => v.toFixed(2)).join()})`; }); // ruas jalan bukit: awal, arah
export const VS = 24; // byte per titik dunia
INC.wallS = `uniform sampler2DArray tMA,tMN;uniform float uTile[40];
// kotoran, lelehan, jamur, plester lepas pada dinding. q: (mendatar, tinggi) dunia
void wallS(inout vec3 c,inout float r,inout vec2 x,vec2 q,vec4 z,vec4 y,vec3 t,float wear,bool ou){float o=ou?1.:.45,eo=ou?1.:0.;c=mix(c,vec3(lum(c)),.35)*t*mix(.80,1.12,z.r);float s=nz(vec2(q.x*.37,q.y*.021)).g,s2=nz(vec2(q.x*1.7,q.y*.05)).a,dn=exp(-max(q.y,0.)*1.5)*eo;
 float lk=smoothstep(.50,.92,s*.7+s2*.42)*wear*o;c*=1.-.46*lk;r=mix(r,.96,lk);float ml=smoothstep(.60,.86,z.g+dn*.35)*wear*o;c=mix(c,vec3(.030,.034,.020)*(.6+y.r),ml*.42);c=mix(c,vec3(.075,.060,.042),dn*(.4+.6*y.g)*.8);
 float pl=smoothstep(.775,.79,nz(q*.063+.11).r*.8+y.a*.2+wear*.17-.02*(1.-eo))*step(.35,wear);if(pl>0.){vec2 b=vec2(q.x,-q.y)/uTile[8];vec4 br=textureLod(tMA,vec3(b,8.),1.),bn=textureLod(tMN,vec3(b,8.),1.);c=mix(c,(br.rgb*1.5+.05)*(.75+.6*y.r),pl);r=mix(r,.93,pl);x=mix(x,bn.xy*2.-1.,pl);float ed=pl*(1.-pl)*4.;c*=1.-.5*ed;x+=ed*vec2(.0,.7);}}`;
INC.wmat = `#include <wallS>
const vec4 RD[${RD.length}]=vec4[${RD.length}](${RD.join()});
uniform sampler2DArray tLb;
in vec3 vR,vN,vT;in vec4 vC;flat in uvec4 vM;in vec2 vUV;in float vS;
float ln(float d,float h,float a){return sat((h-abs(d))/a+.5)*min(1.,2.*h/a);}
void main(){uint K=vM.y;vec3 P=vR+uCam.xyz,n=normalize(vN),T=normalize(vT-n*dot(vT,n)),B=cross(n,T);float L=float(vM.x),wear=float(vM.z)/255.,pr=float(vM.w)/255.,ex=vS;
 if(K==4u){gEmit(vC.rgb*vC.rgb*(pr*pr*60.+.02),n);return;}
 // kemasan: vS = u label (negatif: sisi polos), vC.a = v, vM.w = lapisan | kelas<<6
 if(K==11u){uint id=vM.w&63u,cs=vM.w>>6u;vec3 c=vC.rgb*vC.rgb*2.,N=n;vec4 lb=texture(tLb,vec3(max(vS,0.),1.-vC.a,float(id))),y=nz(P.xz*.83+P.y*vec2(.61,.37));float r=cs==0u?.58:cs==1u?.36:cs==2u?.30:.20,cl=0.;
  if(vS>=0.)c=lb.rgb*.8;else if(cs==0u&&id<28u&&n.y<.5){vec2 u=vec2(-vS,vC.a),e=smoothstep(vec2(.10),vec2(.12),u)*smoothstep(vec2(.10),vec2(.12),vec2(1.,.72)-u);float k=e.x*e.y,f=u.y*22.;c=mix(c,vec3(.62,.61,.57),k*.9);c=mix(c,vec3(.10),k*.55*step(.55,fract(f))*step(u.x,.5+.38*fract(floor(f)*.618))*sat(1.5-fwidth(f)*2.));}
  if(cs==1u&&(vS<-.6||vC.a>.955||vC.a<.045)){c=vec3(.58,.58,.56);cl=1.;r=.34;}
  if(cs==2u&&vS>-.45){vec4 w=nz(P.xy*1.9+P.z*1.3);N=normalize(n+T*(w.r-.5)*.55+B*(w.g-.5)*.55);}
  float du=sat((.10+.62*sat(n.y)+.42*smoothstep(.45,.8,y.b)+.30*smoothstep(.5,.9,y.r))*wear*1.5);c=mix(c,vec3(.150,.135,.110),du);r=mix(r,.9,du);gOut(c,.74,N,r,cl);return;}
 bool gr=abs(n.y)>.7;vec2 q=gr?P.xz:vec2(dot(P,T),P.y),uv=vUV;vec4 a=texture(tMA,vec3(uv,L)),m=texture(tMN,vec3(uv,L)),z=nz(q*.0131+.37),y=nz(q*.107);float ao=vC.a,po=.75,cl=0.;
 if(K==1u||K==3u||K==9u||K==10u){vec2 u2=mat2(.8,.6,-.6,.8)*uv*.79+.37;vec4 a2=texture(tMA,vec3(u2,L));float k=smoothstep(.40,.60,z.g*.75+y.r*.25);a=mix(a,a2,k);
#ifndef RINGAN
 vec4 m2=texture(tMN,vec3(u2,L));m=mix(m,vec4((mat2(.8,-.6,.6,.8)*(m2.xy*2.-1.))*.5+.5,m2.zw),k);
#endif
 }
 vec3 c=a.rgb;float r=m.b;vec2 x=m.xy*2.-1.;
 if(K==3u||K==9u){float fj=smoothstep(12.,75.,length(vR));x*=1.-.75*fj;c=mix(c,mix(c,textureLod(tMA,vec3(uv,L),5.).rgb,.8)*mix(.80,1.16,nz(P.xz*.019+.6).g),fj);} // jauh: pola ulang diredam, diganti noda besar
 if(K==10u){vec3 w=vC.rgb;vec2 ux=vUV*uTile[vM.x];vec4 t;float h=lum(c)*2.;
  if(w.r>.01){t=texture(tMA,vec3(ux/uTile[21],21.));float k=smoothstep(.35,.65,w.r+(y.g-.5)*.7);c=mix(c,t.rgb,k);r=mix(r,.92,k);}
  if(w.g>.01){t=texture(tMA,vec3(ux/uTile[22],22.));float k=smoothstep(.35,.65,w.g+(y.r-.5)*.7);c=mix(c,t.rgb,k);r=mix(r,.95,k);x=mix(x,texture(tMN,vec3(ux/uTile[22],22.)).xy*2.-1.,k);}
  if(w.b>.01){vec2 ur=abs(n.x)>abs(n.z)?P.zy:P.xy;ur=n.y>.8?P.xz:ur;ur/=uTile[24];vec2 u2=mat2(.62,.785,-.785,.62)*ur*.43+.29;t=mix(texture(tMA,vec3(ur,24.)),texture(tMA,vec3(u2,24.)),smoothstep(.35,.65,z.a*.6+y.b*.4));float k=smoothstep(.35,.62,w.b+(y.a-.5)*.4);c=mix(c,t.rgb*mix(.72,1.18,nz(P.xz*.021+P.y*.013).g),k);r=mix(r,.8,k);vec2 m2=texture(tMN,vec3(u2,24.)).xy*2.-1.;x=mix(x,(texture(tMN,vec3(ur,24.)).xy*2.-1.)*.55+(mat2(.62,-.785,.785,.62)*m2)*.55,k);}
  // bahu tanah jalan ke menara: dihitung per piksel supaya tegas dari dekat dan tetap terbaca dari jauh
  float rk=0.;if(P.z<-1630.&&P.z>-2240.&&P.x>-790.&&P.x<-400.){float e=1e3;for(int i=0;i<RD.length();i++){vec2 b=RD[i].zw,p=P.xz-RD[i].xy;e=min(e,length(p-b*sat(dot(p,b)/dot(b,b))));}
   if(e<8.){rk=smoothstep(5.8,4.3,e+(y.r-.5)*2.2+(z.g-.5)*1.4);t=texture(tMA,vec3(P.xz/2.6,21.));c=mix(c,mix(vec3(lum(t.rgb)),t.rgb,.55)*vec3(1.30,1.12,1.),rk);r=mix(r,.93,rk);x=mix(x,texture(tMN,vec3(P.xz/2.6,21.)).xy*2.-1.,rk*.8);}}
  x*=mix(1.,.30,smoothstep(12.,90.,length(vR)));
  c*=mix(vec3(.72,.78,.66),vec3(1.12,1.05,.98),z.r);float fd=smoothstep(55.,240.,length(vR))*(1.-w.b)*smoothstep(-1.,4.,P.y);vec4 fz=nz(P.xz*.0031);c=mix(c,mix(vec3(.030,.046,.015),vec3(.058,.072,.024),fz.g)*(.65+.7*y.g),fd*max(w.g,.55+.45*fz.r)*(1.-rk*.8));}
 else if(K==1u||K==9u){float w=vC.g*63.75,u=(vC.r-.5)*w,v=vC.a<.5?P.x:P.z,au=fwidth(u)+1e-3,av=fwidth(v)+1e-3;ao=1.;float k=0.,yl=0.;int t=int(vC.b*255.+.5);float e=w*.5;
  if(K==9u){float s=abs(fract(u/1.1)-.5)*1.1;k=ln(s,.27,au);}
  else{if(t==1){float d=abs(mod(v,9.)-4.5);k=ln(u,.07,au)*sat((2.-d)/av+.5);k=max(k,ln(abs(u)-e+.32,.06,au));}
   if(t==2){k=ln(abs(u)-.18,.07,au);float d=abs(mod(v,11.)-5.5);k=max(k,ln(abs(u)-e*.5,.07,au)*sat((2.-d)/av+.5));k=max(k,ln(abs(u)-e+.4,.08,au));yl=smoothstep(.5,.3,abs(u));}}
  c*=mix(.72,1.18,z.r);float tr=.5+.5*cos(clamp(abs(abs(u)-e*(t==2?.25:.5))-.85,-.6,.6)*5.2);c*=1.-.13*tr*float(t>0); // jalur ban
  float cr=smoothstep(.055,.0,nz(P.xz*.047+y.rg*.02).b)*smoothstep(.52,.72,z.g);c*=1.-.6*cr;r=mix(r,.95,cr);
  float ps=smoothstep(.70,.72,nz(floor(P.xz*.31)*.137+.21).a)*step(.35,z.a);c=mix(c,c*.62,ps*.8); // tambalan
  float ol=smoothstep(.80,.93,nz(P.xz*.21).r);c*=1.-.5*ol;r=mix(r,.42,ol*.6);
  k*=smoothstep(.16,.44,y.a*.55+a.g*2.2+(1.-wear)*.35)*(1.-cr);c=mix(c,mix(vec3(.50,.50,.47),vec3(.52,.34,.05),yl),k*.85);r=mix(r,.62,k);po=.9;}
 else{vec3 t=vC.rgb*vC.rgb*2.;
  if(K==2u||K==8u)wallS(c,r,x,q,z,y,t,wear,K==2u);
  else{c*=t*mix(.84,1.10,z.r);float d=smoothstep(.55,.95,y.g*.6+z.g*.55)*wear;c=mix(c,c*vec3(.45,.40,.33),d);r=mix(r,.9,d*.8);}
  if(K==5u){c=vec3(.012,.015,.017);r=.05+.25*smoothstep(.4,.9,y.g)*wear;x*=0.;po=0.;}
  if(K==6u)cl=1.;if(K==7u)cl=2.;if(K==3u)po=.95;}
 vec3 N=normalize(T*x.x+B*x.y+n*sqrt(max(.04,1.-dot(x,x))));if(ex>.02){wetS(c,r,N,P,n.y,ex*(uWet.x>0.?rainOcc(vR+n*.15):0.),po);if(K==10u||K==3u)r=mix(max(r,.58),r,gPd*smoothstep(170.,60.,length(vR)));}gOut(c,ao,N,r,cl);}`;
const V0 = `uniform float uTile_[40];out vec3 vR,vN,vT;out vec4 vC;flat out uvec4 vM;out vec2 vUV;out float vS;vec3 tg(vec3 n){return abs(n.y)>.999?vec3(1,0,0):normalize(vec3(n.z,0,-n.x));}`;
const WV = TOP + V0 + `layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in uvec4 aM;layout(location=3)in vec4 aC;uniform vec3 uO,uW;void main(){vR=aP+uO;vN=aN.xyz;vC=aC;vM=aM;vS=aN.w;vec3 n=normalize(vN);if(aM.y==10u||aM.y==3u)n=vec3(0,1,0);vec3 T=tg(n),B=cross(n,T);vT=T;float tl=1./uTile_[aM.x];vUV=vec2(dot(aP,T),-dot(aP,B))*tl+fract(vec2(dot(uW,T),-dot(uW,B))*tl);gl_Position=uVP*vec4(vR,1.);}`;
const BV = TOP + V0 + `layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=8)in vec4 iP;layout(location=9)in vec4 iQ;layout(location=10)in vec4 iH;layout(location=11)in uvec4 iM;layout(location=12)in vec4 iC;vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vec3 l=aP*iH.xyz,n=aN.xyz,T=tg(n),B=cross(n,T);vR=iP.xyz+qr(iQ,l);vN=qr(iQ,n);vT=qr(iQ,T);vC=iC;vM=iM;vS=iH.w;vUV=vec2(dot(l,T),-dot(l,B))/uTile_[iM.x]+iP.w;gl_Position=uVP*vec4(vR,1.);}`;
const WF = '#include <geo>\n#include <wmat>';
const NOF = 'void main(){}', WS = `layout(location=0)in vec3 aP;uniform vec3 uO;uniform mat4 uSVP;uniform float uZb;void main(){gl_Position=uSVP*vec4(aP+uO,1.);gl_Position.z+=uZb;}`, WT = `layout(location=0)in vec3 aP;uniform vec3 uO;uniform mat4 uSVP;out float vY;uniform float uCy;void main(){vec3 p=aP+uO;vY=p.y+uCy;gl_Position=uSVP*vec4(p,1.);}`;
const BSs = `layout(location=0)in vec3 aP;layout(location=8)in vec4 iP;layout(location=9)in vec4 iQ;layout(location=10)in vec4 iH;uniform mat4 uSVP;vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}void main(){gl_Position=uSVP*vec4(iP.xyz+qr(iQ,aP*iH.xyz),1.);}`;
const f8 = (b, n, s, o) => [b, n, gl.UNSIGNED_BYTE, { n: 1, s, o }], cube = () => { const P = [], N = [], I = [], F = [[1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0]]; F.forEach((f, k) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(f[0] + f[3] * a + f[6] * b, f[1] + f[4] * a + f[7] * b, f[2] + f[5] * a + f[8] * b); N.push(f[0] * 127, f[1] * 127, f[2] * 127, 127); } I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); }); return { p: buf(new Float32Array(P)), n: buf(new Int8Array(N)), i: buf(new Uint16Array(I), undefined, gl.ELEMENT_ARRAY_BUFFER) }; };
export function merge(L) { let nv = 0, ni = 0; for (const m of L) { nv += m.v.byteLength; ni += m.i.length; } const v = new Uint8Array(nv), f = new Float32Array(v.buffer), I = new Uint32Array(ni), o = L[0].o, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; let p = 0, q = 0; for (const m of L) { const k = p / VS, e = p + m.v.byteLength, d = [m.o[0] - o[0], m.o[1] - o[1], m.o[2] - o[2]]; v.set(new Uint8Array(m.v.buffer || m.v, m.v.byteOffset || 0, m.v.byteLength), p); for (let a = p / 4; a < e / 4; a += VS / 4) { f[a] += d[0]; f[a + 1] += d[1]; f[a + 2] += d[2]; } for (let a = 0; a < m.i.length; a++) I[q++] = m.i[a] + k; p = e; for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], m.b[a]); b[a + 3] = Math.max(b[a + 3], m.b[a + 3]); } } return { ...L[0], v: v.buffer, i: I, o, b }; }
const distB = (c, b) => Math.hypot(Math.max(b[0] - c[0], 0, c[0] - b[3]), Math.max(b[1] - c[1], 0, c[1] - b[4]), Math.max(b[2] - c[2], 0, c[2] - b[5]));
export class Statics {
  constructor(r, C) { this.r = r; this.C = C; this.L = new Set(); this.pg = new Prog('dunia', WV, WF, { RINGAN: !!r.q.hemat }); this.ps = new Prog('dunia-s', WS, NOF); this.pt = new Prog('dunia-atas', WT, 'in float vY;out vec4 o;void main(){o=vec4(vY,0,0,1);}'); }
  // m: {v: ArrayBuffer, i: Uint32Array|Uint16Array, o: asal [x,y,z], b: aabb dunia, far, near, sh}
  add(m) { const b = buf(m.v), ix = buf(m.i, gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER), o = { ...m, buf: b, ix, n: m.i.length, ty: m.i.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, bytes: m.v.byteLength + m.i.byteLength, on: true, v: null, i: null }; if (this.r.occN > 20) this.r.occN = 20; o.va = vao([[0, b, 3, gl.FLOAT, { s: VS }], [1, b, 4, gl.BYTE, { s: VS, o: 12, n: 1 }], [2, b, 4, gl.UNSIGNED_BYTE, { s: VS, o: 16, i: 1 }], [3, b, 4, gl.UNSIGNED_BYTE, { s: VS, o: 20, n: 1 }]], ix); this.L.add(o); return o; }
  del(o) { if (!o || !this.L.delete(o)) return; gl.deleteVertexArray(o.va); gl.deleteBuffer(o.buf); gl.deleteBuffer(o.ix); }
  draw(p, list, c, zb) { for (const o of list) { if (zb !== undefined) p.u.uZb(o.tr ? zb : 0); p.u.uO([o.o[0] - c[0], o.o[1] - c[1], o.o[2] - c[2]]); p.u.uW?.(o.o); gl.bindVertexArray(o.va); gl.drawElements(gl.TRIANGLES, o.n, o.ty, 0); } }
  pick(pl, c, R, sh) { const q = [], ds = this.r.q.dist; for (const o of this.L) { if (!o.on || (sh && o.sh === false)) continue; const b = o.b, d = distB(c, b); if (d > (this.r.q.far || 1e9) || d > (o.far || 1e9) * ds || (sh && d > R) || d < (o.near || 0) * ds) continue; if (!M.inBox(pl, b[0] - c[0], b[1] - c[1], b[2] - c[2], b[3] - c[0], b[4] - c[1], b[5] - c[2])) continue; o.d = d; q.push(o); } return sh ? q : q.sort((a, b) => a.d - b.d); }
  gbuf(VP, pl) { const c = this.r.cam.p; this.pg.use(this.C); this.draw(this.pg, this.pick(pl, c), c); }
  shadow(VP, pl, i, R) { const c = this.r.cam.p; this.ps.use({ uSVP: VP }); this.draw(this.ps, this.pick(pl, c, R * 2.2, true), c, i < 4 ? 2 * 1.4 / 900 : 0); } // medan digeser 1,4 m menjauhi matahari agar segitiga kasarnya tidak membayangi diri sendiri
  top(VP) { const c = this.r.cam.p; this.pt.use({ uSVP: VP, uCy: c[1] }); this.draw(this.pt, this.pick(M.planes(VP), c, 70, true), c); }
}
// kotak dinamis (pintu, papan, puing): objek {p,q,h,l,k,t,sky,wear,on}
export class Boxes {
  constructor(r, C) { this.r = r; this.C = C; this.L = new Set(); this.pg = new Prog('kotak', BV, WF); this.ps = new Prog('kotak-s', BSs, NOF); this.c = cube(); this.cap = 2048; this.f = new Float32Array(this.cap * 14); this.u = new Uint8Array(this.f.buffer); this.b = buf(this.f, gl.DYNAMIC_DRAW); const s = 56, F = (l, o) => [l, this.b, 4, gl.FLOAT, { s, o, d: 1 }]; this.va = vao([[0, this.c.p, 3, gl.FLOAT], [1, this.c.n, 4, gl.BYTE, { n: 1 }], F(8, 0), F(9, 16), F(10, 32), [11, this.b, 4, gl.UNSIGNED_BYTE, { s, o: 48, i: 1, d: 1 }], [12, this.b, 4, gl.UNSIGNED_BYTE, { s, o: 52, n: 1, d: 1 }]], this.c.i); }
  fill(pl, R) { const c = this.r.cam.p, f = this.f, u = this.u; let n = 0; for (const o of this.L) { if (o.on === false || n >= this.cap) continue; const x = o.p[0] - c[0], y = o.p[1] - c[1], z = o.p[2] - c[2], h = o.h, rr = Math.hypot(h[0], h[1], h[2]); if (x * x + y * y + z * z > R * R || !M.inSph(pl, x, y, z, rr)) continue; const k = n * 14, j = k * 4; f[k] = x; f[k + 1] = y; f[k + 2] = z; f[k + 3] = o.s || 0; f.set(o.q, k + 4); f[k + 8] = h[0]; f[k + 9] = h[1]; f[k + 10] = h[2]; f[k + 11] = o.sky ?? 0; u[j + 48] = o.l; u[j + 49] = o.k || 0; u[j + 50] = o.wear ?? 90; u[j + 51] = o.pr || 0; const t = o.t || [180, 180, 180]; u[j + 52] = t[0]; u[j + 53] = t[1]; u[j + 54] = t[2]; u[j + 55] = 255; n++; } if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, f.subarray(0, n * 14), gl.DYNAMIC_DRAW); } return n; }
  go(p, o, pl, R) { const n = this.fill(pl, R); if (!n) return; p.use(o); gl.bindVertexArray(this.va); gl.drawElementsInstanced(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0, n); }
  gbuf(VP, pl) { this.go(this.pg, this.C, pl, 90 * this.r.q.dist); } shadow(VP, pl, i, R) { if (i !== 3) this.go(this.ps, { uSVP: VP }, pl, Math.min(60, R)); }
}
// ---- properti instanced ----
const PU = 'uniform vec4 uB[3];\n#define b0 uB[0].xyz\n#define be uB[1].xyz\n#define uv vec2(uB[0].w,uB[1].w)\n#define uVg uB[2].xy\n#define uL uB[2].z\n#define uNS uB[2].w\n'; // satu kiriman per benda
const PV = TOP + `#include <nz>
layout(location=0)in uvec4 aP;layout(location=1)in vec4 aN;layout(location=2)in vec2 aU;layout(location=8)in vec4 iP;layout(location=9)in vec4 iQ;layout(location=10)in vec4 iT;layout(location=11)in vec4 iE;
${PU}#ifdef SHD
uniform mat4 uSVP;
#else
out vec3 vN,vR;out vec4 vT,vE;
#endif
out vec2 vU;vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vec3 p=b0+vec3(aP.xyz)/65535.*be;vU=uv.x+aU*uv.y;vec3 w=qr(iQ,p*iP.w)+iP.xyz;if(uVg.x>0.){float h=p.y/uVg.y,f=uWind.w*1.6+iE.z*6.28;vec2 a=vec2(sin(f+w.x*.35),cos(f*.83+w.z*.35))*.5+uWind.xy*(.5+.5*sin(f*.47));float k=h*h*uWind.z*(uVg.x>1.5?.22:.30);w.xz+=a*k;w+=vec3(sin(f*5.+p.x*7.+p.y*3.),sin(f*6.+p.z*8.),cos(f*5.5+p.x*6.))*.018*uWind.z*min(1.,length(p.xz))*(1.+uVg.x);}
#ifdef SHD
gl_Position=uSVP*vec4(w,1.);}
#else
vR=w;vN=qr(iQ,aN.xyz);vT=iT;vE=iE;gl_Position=uVP*vec4(w,1.);}
#endif`;
const PF = `#include <geo>
#include <nmap>
uniform sampler2DArray tA,tN_;
${PU}in vec3 vN,vR;in vec4 vT,vE;in vec2 vU;void main(){vec4 a=texture(tA,vec3(vU,uL));bool vg=uVg.x>0.;if(a.a<(vg?.42:.35))discard;if(vE.w<.99&&hf(gl_FragCoord.xy+FRD*5.3)>vE.w)discard;vec4 m=texture(tN_,vec3(vU,uL));vec3 n=normalize(vN),P=vR+uCam.xyz;if(!gl_FrontFacing)n=-n;n=nmap(vR,vU,n,m.xy*2.-1.,uNS);vec3 c=a.rgb*vT.rgb*vT.rgb*2.;float r=m.b,cl=m.a>.5&&!vg?1.:0.;
 if(vg){cl=2.;c*=mix(.75,1.2,nz(P.xz*.02).r);r=max(r,.55);n=normalize(n+vec3(0,.35,0));}
 else{vec4 z=nz(vec2(P.x+P.z,P.y)*.31+vE.z);float d=smoothstep(.45,.95,z.g*.6+z.r*.5)*vE.y;c=mix(c,vec3(.085,.068,.05),d*.55);r=mix(r,.92,d*.7);if(vT.a>0.){float b=smoothstep(.0,.6,vT.a+(z.r-.5)*.5);c=mix(c,mix(vec3(.018),vec3(.11,.045,.02),smoothstep(.5,.7,z.g)),b*.93);r=mix(r,.9,b);if(b>.4)cl=0.;}}
 if(vE.x>.02)wetS(c,r,n,P,vg?0.:n.y*.95,vE.x*(uWet.x>0.?rainOcc(vR+vec3(0,.2,0)):0.),vg?.2:.5);if(vg)r=max(r,.5);gOut(c,1.,n,r,cl);}`;
const PSF = `uniform sampler2DArray tA;
${PU}in vec2 vU;void main(){if(uVg.x>0.&&texture(tA,vec3(vU,uL)).a<.4)discard;}`;
const IMPF = `#include <util>
#include <nmap>
uniform sampler2DArray tA,tN_;
${PU}in vec3 vN,vR;in vec4 vT,vE;in vec2 vU;layout(location=0)out vec4 o0;layout(location=1)out vec4 o1;void main(){vec4 a=texture(tA,vec3(vU,uL));if(a.a<.4)discard;vec4 m=texture(tN_,vec3(vU,uL));vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;n=nmap(vR,vU,n,m.xy*2.-1.,uNS);o0=vec4(sqrt(a.rgb),1);o1=vec4(n*.5+.5,1);}`;
const BBV = TOP + `layout(location=8)in vec4 iP;layout(location=9)in vec4 iX;uniform mat4 uSVP;uniform vec2 uSz[12];uniform float uSh;uniform vec3 uFc;out vec3 vU,vR;out vec4 vE;out vec2 vA;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);int t=int(iX.x);vec2 s=uSz[t]*iP.w;vec3 f=uSh>.5?uFc:normalize(-iP.xyz*vec3(1,0,1));vec2 rt=normalize(vec2(f.z,-f.x));vec3 p=iP.xyz+vec3(rt.x,0,rt.y)*(c.x*2.-1.)*s.x+vec3(0,c.y*s.y,0);vU=vec3(iX.y>.5?1.-c.x:c.x,c.y,iX.x);vR=p;vE=iX;vA=rt*(iX.y>.5?-1.:1.);gl_Position=(uSh>.5?uSVP:uVP)*vec4(p,1.);}`;
const BBF = `#include <frame>
#include <util>
#include <gout>
uniform sampler2DArray tIA,tIN;in vec3 vU,vR;in vec4 vE;in vec2 vA;void main(){vec4 a=texture(tIA,vU);if(a.a<.42)discard;vec3 m=texture(tIN,vU).rgb*2.-1.;vec3 n=normalize(vec3(vA.x,0,vA.y)*m.x+vec3(0,m.y+.35,0)+vec3(-vA.y,0,vA.x)*m.z);gOut(a.rgb*a.rgb*mix(.75,1.15,vE.z),.85,n,.75,2.);}`, BBS = `uniform sampler2DArray tIA;in vec3 vU;void main(){if(texture(tIA,vU).a<.4)discard;}`;
export class Props {
  constructor(r, C, pk, ns) {
    this.r = r; this.C = C; this.T = {}; this.G = new Set(); this.D = new Set(); this.S = []; this.imp = []; pk.props.forEach((p, i) => { const L = p.lods.map(g => { const m = mesh(pk.bin, g); return { m, v: vao(m.at, m.ix) }; }), b = p.lods[0].b, e = [b[3] - b[0], b[4] - b[1], b[5] - b[2]]; const t = this.T[p.k] = { i, k: p.k, c: p.c, L: p.L, col: p.col, veg: p.veg || 0, b, e, r: Math.hypot(Math.max(-b[0], b[3]), Math.max(-b[1], b[4]), Math.max(-b[2], b[5])), size: Math.max(...e), lods: L, ns: ns.pr.includes(p.k) ? -1 : 1, q: [[], [], []] }; if (t.veg === 1 && t.e[1] > 5) { t.im = this.imp.length; this.imp.push(t); } this.S[i] = t; });
    this.pg = new Prog('prop', PV, PF); this.ps = new Prog('prop-s', PV, PSF, { SHD: 1 }); this.pc = new Prog('impostor-ambil', PV, IMPF); this.pb = new Prog('impostor', BBV, BBF); this.pbs = new Prog('impostor-s', BBV, BBS); this.cap = 24000; this.f = new Float32Array(this.cap * 8); this.b = buf(this.f, gl.DYNAMIC_DRAW); this.bf = new Float32Array(16384 * 8); this.bb = buf(this.bf, gl.DYNAMIC_DRAW); this.bva = vao([[8, this.bb, 4, gl.FLOAT, { s: 32, d: 1 }], [9, this.bb, 4, gl.FLOAT, { s: 32, o: 16, d: 1 }]]);
    for (const t of this.S) for (const l of t.lods) { gl.bindVertexArray(l.v); for (const a of [8, 9, 10, 11]) { gl.enableVertexAttribArray(a); gl.vertexAttribDivisor(a, 1); } } gl.bindVertexArray(null);
  }
  setTex(X) { this.X = X; } // [{a,n}] per kelas
  static row(f, o, x, y, z, s, q, t, e) { const u = new Uint8Array(f.buffer), h = new Int16Array(f.buffer); f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = s; const j = o * 2 + 8; h[j] = q[0] * 32767; h[j + 1] = q[1] * 32767; h[j + 2] = q[2] * 32767; h[j + 3] = q[3] * 32767; const k = o * 4 + 24; for (let i = 0; i < 4; i++) { u[k + i] = t[i]; u[k + 4 + i] = e[i]; } }
  // kelompok statis: {o asal, items:[{k,p,q,s,t:[r,g,b,bakar],sky,dirt,far}]} -> disusun per tipe
  group(items, o, b) { const by = new Map(); for (const it of items) { const t = this.T[it.k]; if (!t) { console.warn('prop?', it.k); continue; } if (!by.has(t)) by.set(t, []); by.get(t).push(it); } const g = { o, b, on: true, sets: [], items }; for (const [t, L] of by) { const f = new Float32Array(L.length * 8), id = []; L.forEach((it, i) => { it.gi = i; Props.row(f, i * 8, it.p[0] - o[0], it.p[1] - o[1], it.p[2] - o[2], it.s || 1, it.q || [0, 0, 0, 1], it.t || [180, 180, 180, 0], [(it.sky ?? 1) * 255, (it.dirt ?? 0.4) * 255, M.hash(it.p[0] * 100, it.p[2] * 100, i) & 255, it.hide ? 0 : 255]); id.push(it); }); g.sets.push({ t, f, L: id, n: L.length, far: L[0].far }); } this.G.add(g); return g; }
  static uB(t, m, veg) { return new Float32Array([...m.b0, m.uv[0], ...m.be, m.uv[1], veg, t.e[1], t.L, t.ns]); }
  drop(g) { this.G.delete(g); }
  hide(g, it, v) { for (const s of g.sets) if (s.L[it.gi] === it) { new Uint8Array(s.f.buffer)[it.gi * 32 + 31] = v ? 0 : 255; } }
  // dinamis: {k,p,q,s,t,sky,dirt,on}
  gather(pl, R, sh, imp) {
    const c = this.r.cam.p, ds = this.r.q.dist, f = this.f, zoom = 72 / this.r.cam.fov, S = this.S, FAR = this.r.q.far || 1e9; for (const t of S) for (const q of t.q) q.length = 0; let bn = 0; const bf = this.bf;
    const put = (t, F, i, x, y, z, far, sc) => { const d2 = x * x + y * y + z * z, d = Math.sqrt(d2), r = t.r * sc; let mx = far || (t.veg === 1 ? (t.im !== undefined ? 95 : 70) : t.veg === 2 ? 45 : t.size > 6 ? 420 : t.size > 2.4 ? 190 : t.size > 1 ? 95 : t.size > 0.5 ? 55 : 28); mx *= ds * (sh ? 1 : zoom); if (sh) { if (d > R + r) return; if (t.size < 0.45 && R > 12) return; if (t.size < 1.2 && R > 40) return; if (t.im === undefined && d > mx) return; } else if (d - r > mx && t.im === undefined) return; const ey = y + (t.b[1] + t.b[4]) * 0.5 * sc; if (!M.inSph(pl, x, ey, z, r)) return;
      if (t.im !== undefined && d > mx) { if (d > FAR) return; if (bn < 16384) { const o = bn++ * 8; bf[o] = x; bf[o + 1] = y; bf[o + 2] = z; bf[o + 3] = sc; bf[o + 4] = t.im; bf[o + 5] = i & 1; bf[o + 6] = (i * 37 % 64) / 64; } return; }
      const k = d * (sh ? 1.6 : 1 / zoom) / (r * ds); let l = k < 7 ? 0 : k < 22 ? 1 : 2; if (sh && R > 14) l = Math.max(l, 1); l = Math.min(l, t.lods.length - 1); t.q[l].push(F, i, x, y, z, sh ? 1 : M.clamp((mx - d + r) / (mx * 0.12))); };
    for (const g of this.G) { if (!g.on) continue; const b = g.b; if (b) { if (!M.inBox(pl, b[0] - c[0], b[1] - c[1], b[2] - c[2], b[3] - c[0], b[4] - c[1], b[5] - c[2])) continue; const d = distB(c, b); if (sh && d > R) continue; if (g.far && d > g.far * ds) continue; } const ox = g.o[0] - c[0], oy = g.o[1] - c[1], oz = g.o[2] - c[2]; for (const s of g.sets) { const F = s.f, t = s.t; for (let i = 0; i < s.n; i++) { const o = i * 8; put(t, F, i, F[o] + ox, F[o + 1] + oy, F[o + 2] + oz, s.far, F[o + 3]); } } }
    if (this.D.size) { const F = this.df ||= new Float32Array(1024 * 8); let i = 0; for (const o of this.D) { if (o.on === false || i >= 1024) continue; Props.row(F, i * 8, o.p[0], o.p[1], o.p[2], o.s || 1, o.q || [0, 0, 0, 1], o.t || [180, 180, 180, 0], [(o.sky ?? 1) * 255, (o.dirt ?? 0.3) * 255, 7, 255]); const t = this.T[o.k]; put(t, F, i, o.p[0] - c[0], o.p[1] - c[1], o.p[2] - c[2], o.far, o.s || 1); i++; } }
    // salin ke buffer
    const U = this.fu ||= new Uint32Array(f.buffer), B = this.fb ||= new Uint8Array(f.buffer); let n = 0; const J = []; for (const t of S) for (let l = 0; l < 3; l++) { const q = t.q[l]; if (!q.length) continue; const a = n; for (let i = 0; i < q.length && n < this.cap; i += 6) { const F = q[i], o = q[i + 1] * 8, k = n * 8, u = F.u32 ||= new Uint32Array(F.buffer, F.byteOffset, F.length); f[k] = q[i + 2]; f[k + 1] = q[i + 3]; f[k + 2] = q[i + 4]; f[k + 3] = F[o + 3]; U[k + 4] = u[o + 4]; U[k + 5] = u[o + 5]; U[k + 6] = u[o + 6]; U[k + 7] = u[o + 7]; const v = k * 4 + 31; if (B[v] === 0) continue; B[v] = q[i + 5] * 255; n++; } if (n > a) J.push([t, l, a, n - a]); }
    if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, f.subarray(0, n * 8), gl.DYNAMIC_DRAW); } this.bn = bn; if (bn) { gl.bindBuffer(gl.ARRAY_BUFFER, this.bb); gl.bufferData(gl.ARRAY_BUFFER, bf.subarray(0, bn * 8), gl.DYNAMIC_DRAW); } J.sort((a, b) => a[0].c - b[0].c); return J;
  }
  run(p, J, c0, sh) { p.use(c0); let cl = -1, two = null; this.tris = 0; for (const [t, l, a, n] of J) { if (t.c !== cl && (!sh || t.veg)) { cl = t.c; const X = this.X[cl]; p.set({ tA: X.a, tN_: X.n }); } const L = t.lods[l], m = L.m; if (!sh && two !== !!t.veg) { two = !!t.veg; st.cull(!two); } p.u.uB(L.u ||= Props.uB(t, m, t.veg)); gl.bindVertexArray(L.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); const s = 32, o = a * 32; gl.vertexAttribPointer(8, 4, gl.FLOAT, false, s, o); gl.vertexAttribPointer(9, 4, gl.SHORT, true, s, o + 16); gl.vertexAttribPointer(10, 4, gl.UNSIGNED_BYTE, true, s, o + 24); gl.vertexAttribPointer(11, 4, gl.UNSIGNED_BYTE, true, s, o + 28); gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.ty, 0, n); this.tris += m.n / 3 * n; } if (!sh) st.cull(true); }
  gbuf(VP, pl) { if (!this.X) return; this.run(this.pg, this.gather(pl, 0, false), this.C); if (this.bn && this.tIA) { st.cull(false); this.pb.use({ ...this.C, tIA: this.tIA, tIN: this.tIN, uSz: this.sz, uSh: 0 }); gl.bindVertexArray(this.bva); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.bn); st.cull(true); } }
  shadow(VP, pl, i, R) { if (!this.X) return; this.run(this.ps, this.gather(pl, i === 9 ? 45 : R * 2, true), { uSVP: VP, tNz: this.C.tNz }, true); if (this.bn && this.tIA && i !== 9) { const s = this.r.sunDir, h = Math.hypot(s[0], s[2]) || 1; this.pbs.use({ tIA: this.tIA, uSz: this.sz, uSh: 1, uSVP: VP, uFc: [s[0] / h, 0, s[2] / h] }); gl.bindVertexArray(this.bva); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.bn); } }
  capture(z = 256) { // potret pohon untuk jarak jauh
    const n = this.imp.length; this.tIA = tex({ w: z, h: z, d: n, arr: true, f: 'rgba8', mips: 5 }); this.tIN = tex({ w: z, h: z, d: n, arr: true, f: 'rgba8', mips: 5 }); const D = tex({ w: z, h: z, f: 'd24' }); this.sz = new Float32Array(24); const fr = this.r.fr, s = fr.d.slice(), f = new Float32Array(8); Props.row(f, 0, 0, 0, 0, 1, [0, 0, 0, 1], [180, 180, 180, 0], [255, 0, 0, 255]); const b = buf(f); st.depth(true); st.cull(false); fr.d.fill(0);
    this.imp.forEach((t, i) => { const w = Math.max(-t.b[0], t.b[3]) * 1.03, h = t.e[1] * 1.02; this.sz.set([w, h], i * 2); fr.set('VP', M.mortho(M.m4(), -w, w, 0, h, -30, 30)); fr.up(); const F = fbo([this.tIA, this.tIN], null, i); gl.bindFramebuffer(gl.FRAMEBUFFER, F.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, D.t, 0); gl.viewport(0, 0, z, z); gl.clearColor(0.16, 0.2, 0.08, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const L = t.lods[0], m = L.m, X = this.X[t.c]; this.pc.use({ tNz: this.C.tNz, tA: X.a, tN_: X.n, uB: Props.uB(t, m, 0) }); gl.bindVertexArray(L.v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(8, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(9, 4, gl.SHORT, true, 32, 16); gl.vertexAttribPointer(10, 4, gl.UNSIGNED_BYTE, true, 32, 24); gl.vertexAttribPointer(11, 4, gl.UNSIGNED_BYTE, true, 32, 28); gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.ty, 0, 1); gl.deleteFramebuffer(F.f); }); mip(this.tIA); mip(this.tIN); gl.deleteTexture(D.t); gl.deleteBuffer(b); fr.d.set(s); fr.up();
  }
}
// ---- karakter ----
const CV = TOP + `layout(location=0)in uvec4 aP;layout(location=1)in vec4 aN;layout(location=2)in vec2 aU;layout(location=3)in uvec4 aJ;layout(location=4)in vec4 aW;layout(location=8)in float iR;uniform vec3 b0,be;uniform vec2 uv;uniform sampler2D tB;
#ifdef SHD
uniform mat4 uSVP;
#else
out vec3 vN,vR,vU,vB;flat out int vI;out float vK;
#endif
void main(){vec3 p=b0+vec3(aP.xyz)/65535.*be;int r=int(iR+.5);mat4 S=mat4(0);for(int k=0;k<4;k++){int j=int(aJ[k])*3;S+=aW[k]*mat4(texelFetch(tB,ivec2(j,r),0),texelFetch(tB,ivec2(j+1,r),0),texelFetch(tB,ivec2(j+2,r),0),vec4(0,0,0,1));}vec3 w=(vec4(p,1)*S).xyz;
#ifdef SHD
gl_Position=uSVP*vec4(w,1.);}
#else
vN=aN.xyz*mat3(S);vU=vec3(uv.x+aU*uv.y,float(aP.w));vR=w;vB=p;vI=r;vK=aN.w;gl_Position=uVP*vec4(w,1.);}
#endif`;
// baris data: 63 = busuk, darah, basah, benih; 64 = warna, kilau mata; 65.. = luka (xyz bind, jari-jari)
const CF = `#include <geo>
#include <nmap>
uniform sampler2DArray tA,tN_;uniform sampler2D tB;uniform int uNF;uniform vec3 uJw;in vec3 vN,vR,vU,vB;flat in int vI;in float vK;
void main(){vec4 a=texture(tA,vU);if(a.a<.45)discard;vec4 m=texture(tN_,vU);int L=int(vU.z+.5);vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec4 e=texelFetch(tB,ivec2(63,vI),0),t=texelFetch(tB,ivec2(64,vI),0);float s=((uNF>>L)&1)==1?-1.:1.,sk=sat(m.a*vK*1.6),sd=e.w*7.;vec3 c=a.rgb*t.rgb;float r=m.b;vec2 x=m.xy*2.-1.;
 vec4 z=nz(vB.xy*.55+vB.z*.41+sd),y=nz(vec2(vB.x+vB.z,vB.y)*1.9+sd);
 if(e.x>0.){float l=lum(c);vec3 dd=l*mix(vec3(.82,.86,.62),vec3(.62,.66,.70),z.r)*1.05;float k=sk*e.x;c=mix(c,dd,k*.78);float vn=smoothstep(.11,.0,nz(vB.xy*2.3+z.rg*.12+vB.z).b);c=mix(c,vec3(.05,.035,.06),vn*k*.42*step(.4,y.g));float br=smoothstep(.55,.85,y.r)*k;c=mix(c,c*vec3(.55,.35,.40),br);r=mix(r,.42+.3*y.g,k*.6);float dt=(1.-sk)*e.x*smoothstep(.35,.9,z.g+.25*exp(-vB.y*2.2));c=mix(c,vec3(.07,.055,.04),dt*.62);r=mix(r,.93,dt);}
 float b=0.;if(e.y>0.){float mo=exp(-dot(vB-uJw,vB-uJw)*95.)*1.1,ch=exp(-sq((vB.y-uJw.y+.32)*3.6))*step(0.,vB.z)*.55,hd=smoothstep(.55,.75,abs(vB.x))*.6;b=smoothstep(.62,.80,y.g*.5+z.g*.42+(mo+ch+hd)*e.y*.62+e.y*.05-.12);}
 float ho=0.;for(int i=65;i<72;i++){vec4 w=texelFetch(tB,ivec2(i,vI),0);if(w.w<=0.)continue;float d=length(vB-w.xyz)/w.w;b=max(b,smoothstep(1.,.35,d+(y.g-.5)*.9));ho=max(ho,smoothstep(.32,.2,d+(y.r-.5)*.12));}
 b*=e.z>=0.?1.:0.;if(b>0.){c=mix(c,mix(vec3(.16,.008,.006),vec3(.045,.003,.004),z.r),b*.93);r=mix(r,mix(.2,.5,y.r),b);x*=1.-.5*b;}c=mix(c,vec3(.018,.002,.002),ho);
 n=nmap(vR,vU.xy,n,x,s);float up=max(0.,n.y);if(abs(e.z)>0.){float w=abs(e.z);c*=1.-.35*w*(1.-sk);r=mix(r,.28,w*.7);}
 gOut(c,1.,n,r,0.);}`;
const CSF = `uniform sampler2DArray tA;void main(){}`;
export class Chars {
  constructor(r, C, pk, T, ns) { this.r = r; this.C = C; this.T = T; this.mask = ns.ch; this.ch = {}; for (const c of pk.chars) this.ch[c.id] = { ...c, i: Object.keys(this.ch).length, lod: c.lods.map(g => { const m = mesh(pk.bin, g), v = vao(m.at, m.ix); gl.bindVertexArray(v); gl.enableVertexAttribArray(8); gl.vertexAttribDivisor(8, 1); gl.bindVertexArray(null); return { m, v }; }), jaw: c.P.slice(18, 21) }; this.max = 160; this.d = new Float32Array(BW * 4 * this.max); this.tB = tex({ w: BW, h: this.max, f: 'rgba32f', min: gl.NEAREST, mag: gl.NEAREST }); this.n = 0; this.A = []; this.pg = new Prog('orang', CV, CF); this.ps = new Prog('orang-s', CV, NOF, { SHD: 1 }); this.b = buf(new Float32Array(this.max * 4), gl.DYNAMIC_DRAW); }
  begin() { this.n = 0; this.A.length = 0; }
  // siapkan baris: a={ch, p (dunia), r jari-jari} -> kembalikan offset float untuk Pose.write (posisi relatif kamera!)
  row(a) { if (this.n >= this.max) return -1; const i = this.n++; a.row = i; this.A.push(a); return i * BW * 4; }
  end() { if (this.n) sub(this.tB, this.d.subarray(0, this.n * BW * 4), 0, 0, BW, this.n); }
  run(p, U, pl, R, sh) { if (!this.n) return; const c = this.r.cam.p, by = new Map(); for (const a of this.A) { const x = a.p[0] - c[0], y = a.p[1] - c[1], z = a.p[2] - c[2], d = Math.hypot(x, y, z), s = a.ch.h || 1.8; if (sh && d > R) continue; if (!M.inSph(pl, x, y + s * 0.5, z, s * 0.75)) continue; const k = d * (sh ? 2 : this.r.cam.fov / 72); let l = k < 9 ? 0 : k < 28 ? 1 : 2; const key = a.ch.i * 4 + l; let q = by.get(key); if (!q) by.set(key, q = { c: a.ch, l: a.ch.lod[l], r: [] }); q.r.push(a.row); } if (!by.size) return; const f = new Float32Array(this.n + 8); let n = 0; for (const q of by.values()) { q.o = n; f.set(q.r, n); n += q.r.length; } gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, f, gl.DYNAMIC_DRAW); p.use(U); st.cull(false); for (const q of by.values()) { const m = q.l.m; p.set({ b0: m.b0, be: m.be, uv: m.uv, uJw: q.c.jaw }); gl.bindVertexArray(q.l.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.vertexAttribPointer(8, 1, gl.FLOAT, false, 4, q.o * 4); gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.ty, 0, q.r.length); } if (!sh) st.cull(true); }
  gbuf(VP, pl) { this.run(this.pg, { ...this.C, tA: this.T.a, tN_: this.T.n, tB: this.tB, uNF: this.mask }, pl, 0, false); }
  shadow(VP, pl, i, R) { if (i !== 3) this.run(this.ps, { uSVP: VP, tB: this.tB }, pl, i === 9 ? 45 : Math.min(R * 2, 110), true); }
}
// ---- model tangan ----
const VV = TOP + `layout(location=0)in uvec4 aP;layout(location=1)in vec4 aN;layout(location=2)in vec2 aU;layout(location=3)in uvec4 aJ;layout(location=4)in vec4 aW;uniform vec3 b0,be;uniform vec2 uv;uniform sampler2D tB;uniform mat4 uM;out vec3 vN,vR,vU;void main(){vec3 p=b0+vec3(aP.xyz)/65535.*be;mat4 S=mat4(0);for(int k=0;k<4;k++){int j=int(aJ[k])*3;S+=aW[k]*mat4(texelFetch(tB,ivec2(j,0),0),texelFetch(tB,ivec2(j+1,0),0),texelFetch(tB,ivec2(j+2,0),0),vec4(0,0,0,1));}vec4 w=uM*vec4((vec4(p,1)*S).xyz,1);vN=mat3(uM)*(aN.xyz*mat3(S));vU=vec3(uv.x+aU*uv.y,float(aP.w));vR=w.xyz;gl_Position=uVM*w;}`;
const VF = `#include <geo>
#include <nmap>
uniform sampler2DArray tA,tN_;uniform vec4 uBl;in vec3 vN,vR,vU;void main(){vec4 a=texture(tA,vU),m=texture(tN_,vU);vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;n=nmap(vR,vU.xy,n,m.xy*2.-1.,-1.);vec3 c=a.rgb;float r=max(m.b,.16);vec4 z=nz(vU.xy*2.3+uBl.w),y=nz(vU.xy*7.);float b=smoothstep(.62,.72,z.g*.6+y.r*.3+uBl.x*.5-.16)*step(.01,uBl.x);c=mix(c,vec3(.12,.006,.005),b*.9);r=mix(r,.3,b);if(uBl.y>0.){r=mix(r,.2,uBl.y*.6);c*=1.-.25*uBl.y;}gOut(c,1.,n,r,m.a>.5&&b<.5?1.:0.);}`;
const VPV = TOP + `layout(location=0)in uvec4 aP;layout(location=1)in vec4 aN;layout(location=2)in vec2 aU;uniform vec3 b0,be;uniform vec2 uv;uniform mat4 uM;uniform float uL;out vec3 vN,vR,vU;void main(){vec4 w=uM*vec4(b0+vec3(aP.xyz)/65535.*be,1);vN=mat3(uM)*aN.xyz;vU=vec3(uv.x+aU*uv.y,uL);vR=w.xyz;gl_Position=uVM*w;}`;
export class View {
  constructor(r, C, F, props) { this.r = r; this.C = C; this.F = F; this.props = props; this.pg = new Prog('tangan', VV, VF, { VMD: 1 }); this.pp = new Prog('tangan-prop', VPV, VF, { VMD: 1 }); this.tB = tex({ w: 192, h: 1, f: 'rgba32f', min: gl.NEAREST, mag: gl.NEAREST }); this.d = new Float32Array(192 * 4); this.on = false; this.bl = [0, 0, 0, 0]; }
  // W: senjata, M: matriks model->relatif kamera dunia, add: {k, m} properti yang dipegang
  set(W, m, add) { this.W = W; this.m = m; this.add = add; this.on = true; sub(this.tB, this.d, 0, 0, 192, 1); }
  view() { if (!this.on || !this.W) return; const { T } = this.F, d = (m, v) => { this.pg.set({ b0: m.b0, be: m.be, uv: m.uv }); gl.bindVertexArray(v); gl.drawElements(gl.TRIANGLES, m.n, m.ty, 0); }; this.pg.use({ ...this.C, tB: this.tB, uM: this.m, tA: T.a, tN_: T.n, uBl: this.bl }); st.cull(false); d(this.W.arm.m, this.W.arm.v); if (this.W.gun && !this.add) d(this.W.gun.m, this.W.gun.v); if (this.add) { const t = this.props.T[this.add.k], l = t.lods[0], X = this.props.X[t.c]; this.pp.use({ ...this.C, uM: this.add.m, tA: X.a, tN_: X.n, uL: t.L, uBl: this.bl, b0: l.m.b0, be: l.m.be, uv: l.m.uv }); gl.bindVertexArray(l.v); for (const a of [8, 9, 10, 11]) gl.disableVertexAttribArray(a); gl.drawElements(gl.TRIANGLES, l.m.n, l.m.ty, 0); for (const a of [8, 9, 10, 11]) gl.enableVertexAttribArray(a); } st.cull(true); }
}
