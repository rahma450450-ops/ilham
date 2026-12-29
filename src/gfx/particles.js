// Partikel GPU: keadaan di tekstur float (ping-pong), angin curl, tabrakan dengan kedalaman layar. Plus hujan, cipratan, debu melayang.
import { gl, INC, Prog, tex, buf, vao, st, sub, fbo, bindF, quad } from '../gl.js'; import * as M from '../m.js';
const TOP = '#include <frame>\n#include <util>\n#include <nz>\n';
// jenis: 0 asap, 1 api, 2 percikan, 3 debu, 4 darah, 5 serpihan, 6 bara, 7 asap moncong, 8 kertas/daun, 9 kaca, 10 kabut darah, 11 kilat ledakan
export const PT = { smoke: 0, fire: 1, spark: 2, dust: 3, blood: 4, chip: 5, ember: 6, puff: 7, leaf: 8, glass: 9, mist: 10, flash: 11 };
const SIM = TOP + `#include <depth>
uniform sampler2D tP,tV,tS,tG;layout(location=0)out vec4 oP;layout(location=1)out vec4 oV;
const vec4 PH[12]=vec4[12](vec4(.55,1.1,.9,0.),vec4(1.8,2.2,.6,0.),vec4(-9.8,.35,.1,.45),vec4(.10,2.2,.7,0.),vec4(-9.8,.25,.0,-1.),vec4(-9.8,.2,.0,.32),vec4(.9,1.6,2.6,0.),vec4(.35,3.2,.8,0.),vec4(-1.1,1.7,1.7,.0),vec4(-9.8,.2,.0,.38),vec4(-1.2,3.5,.4,0.),vec4(0.,4.,0.,0.));
vec3 curl(vec3 p){vec2 e=vec2(.013,0);vec4 a=nz(p.xz*.07+p.y*.05),b=nz(p.zy*.07+17.3*.1),c=nz(p.yx*.07+.6);return vec3(a.r-b.g,(b.r-c.g)*.6,c.r-a.g)*2.;}
void main(){ivec2 i=ivec2(gl_FragCoord.xy);vec4 p=texelFetch(tP,i,0),v=texelFetch(tV,i,0);if(p.w<0.||v.w<=0.){oP=vec4(0,-1e4,0,-1);oV=vec4(0);return;}vec4 s=texelFetch(tS,i,0);int t=int(s.x+.5);vec4 h=PH[t];p.w+=uDt;if(p.w>=v.w){oP=vec4(0,-1e4,0,-1);oV=vec4(0);return;}
 v.y+=h.x*uDt*(t==0?1.-.6*p.w/v.w:1.);vec3 w=curl(p.xyz+vec3(0,-uTime*.35,0)+s.z*3.)*h.z+vec3(uWind.x,0,uWind.y)*uWind.z*h.z*.9;v.xyz=mix(v.xyz,w+vec3(0,v.y,0),1.-exp(-h.y*uDt));vec3 q=p.xyz+v.xyz*uDt;

#ifdef FWD
 if(q.y<s.w+.01&&(h.w!=0.||t==0)){if(h.w<0.)p.w=v.w;else if(h.w>0.){v.xyz=vec3(v.x,abs(v.y),v.z)*h.w;q.y=s.w+.01;if(length(v.xyz)<.6)v.xyz*=0.;}else v.y=abs(v.y)*.3;}
#else
 if(h.w!=0.||t==0){vec3 r=q-uCam.xyz;vec4 c=uVP*vec4(r,1.);if(c.w>.2&&abs(c.x)<c.w&&abs(c.y)<c.w){ivec2 g=ivec2((c.xy/c.w*.5+.5)*uRes.xy*.5);vec4 d=texelFetch(tG,g,0);if(d.x>.6&&c.w>d.x-.02&&c.w<d.x+.7+length(v.xyz)*uDt*1.5){if(h.w<0.){p.w=v.w;}else if(h.w>0.){vec3 n=octD(d.yz);v.xyz=reflect(v.xyz,n)*h.w;v.xyz+=n*.15;q=p.xyz+v.xyz*uDt;if(length(v.xyz)<.6){v.xyz*=0.;q=p.xyz;}}else v.y=abs(v.y)*.3;}}if(q.y<-1.5)p.w=v.w;}
#endif
 oP=vec4(q,p.w);oV=v;}`;
const PVS = TOP + `#include <sky>
#include <shadow>
#include <csh>
uniform sampler2D tP,tV,tS,tK;uniform int uW;uniform vec4 uFLC;out vec2 vU;out vec4 vC;out vec3 vR;flat out vec4 vS;out float vA;
void main(){int id=gl_InstanceID;ivec2 i=ivec2(id%uW,id/uW);vec4 p=texelFetch(tP,i,0);vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vU=c;if(p.w<0.){gl_Position=vec4(2,2,2,1);return;}vec4 v=texelFetch(tV,i,0),s=texelFetch(tS,i,0),k=texelFetch(tK,i,0);int t=int(s.x+.5);float a=p.w/v.w,z=s.y;vec3 r=p.xyz-uCam.xyz;float d=length(r);
 if(t==0||t==3||t==7||t==10)z*=mix(.35,1.,sqrt(a))*(t==0?1.6:1.2);else if(t==1)z*=mix(.55,1.,sat(a*4.))*(1.-a*.55);else if(t==11)z*=.6+a;
 vec3 X=vec3(uV[0][0],uV[1][0],uV[2][0]),Y=vec3(uV[0][1],uV[1][1],uV[2][1]);float an=s.z*6.28+(t==8?uTime*(2.+s.z*3.):t<2?a*(s.z-.5)*2.2:0.);vec2 q=mat2(cos(an),sin(an),-sin(an),cos(an))*c;vec3 w=r+(X*q.x+Y*q.y)*z;
 if(t==2||t==4){vec3 vd=v.xyz,u=normalize(vd+1e-4),sd=normalize(cross(u,normalize(r)));float L=clamp(length(vd)*(t==2?.018:.014),z,t==2?.6:.25);w=r-u*L*(c.y*.5+.5)+sd*z*c.x*.6;}
 if(t==8||t==5||t==9){float f=uTime*(3.+s.z*6.)*step(.05,length(v.xyz));w=r+(X*q.x+(Y*cos(f)+cross(X,Y)*sin(f))*q.y)*z;}
 vec3 L=env(vec3(0,1,0),6.)*mix(1.,.10,uMisc.y)*.9+uAmb.rgb;if(t!=1&&t!=2&&t!=6&&t!=11){float ph=hg(dot(normalize(r),uSun.xyz),.45)*6.+.45;L+=uSunC.rgb*sun1(r)*cloudSh(r)*ph*.55;if(uFLP.w>0.){float d2,f=flCone(r,d2);if(f>0.)L+=uFLC.rgb*f*flS(r,.5,1)/max(d2,.5)*.8;}for(int l=0;l<min(int(uCnt.x),6);l++){vec3 e=uLP[l].xyz-r;float d2=dot(e,e),R=uLP[l].w;if(d2<R*R)L+=uLC[l].rgb*.3*sq(1.-d2/(R*R))/(d2+1.5);}}
 float f=t==0?smoothstep(0.,.08,a)*pow(1.-a,1.3):t==1?smoothstep(0.,.1,a)*(1.-a*a):t==7||t==10?(1.-a)*(1.-a):t==3?smoothstep(0.,.2,a)*(1.-a):t==11?1.-a:smoothstep(1.,.8,a);
 vA=smoothstep(.12,.5,d);vC=vec4(k.rgb*(t==1||t==2||t==6||t==11?vec3(1):L),k.a*f*vA);vS=vec4(s.x,a,s.z,z);vR=w;gl_Position=uVP*vec4(w,1.);}`;
const PFS = TOP + `uniform sampler2D tG;in vec2 vU;in vec4 vC;in vec3 vR;flat in vec4 vS;out vec4 o;
void main(){int t=int(vS.x+.5);float a=vS.y,r=length(vU),A=vC.a;vec3 c=vC.rgb;if(r>1.&&t!=8&&t!=5&&t!=9)discard;float z=dot(vR,vec3(-uV[0][2],-uV[1][2],-uV[2][2])),g=
#ifdef FWD
 1e5;
#else
 texelFetch(tG,ivec2(gl_FragCoord.xy*.5),0).x;
#endif

 if(t==0||t==3||t==7||t==10){float n=nz(vU*.17+vS.z*7.+a*.05).r*.6+nz(vU*.42+vS.z*3.-a*.09).g*.4,f=smoothstep(1.,.15,r+(.5-n)*.75)*smoothstep(1.,.62,r);A*=f*(t==0?.8:.65);c*=.55+.7*n;c*=mix(1.12,.82,sat(-vU.y*.5+.5));A*=sat((g-z)/(vS.w*.9+.05));if(A<.004)discard;o=vec4(c*A,A);return;}
 if(t==1){vec2 u=vU;float n=nz(vec2(u.x*.19+vS.z*5.,u.y*.13-uTime*.55+vS.z*9.)).r*.6+nz(vec2(u.x*.4+vS.z,u.y*.3-uTime*.9)).g*.45,f=smoothstep(1.,.0,r*1.0+(.6-n)*1.5+a*.5)*smoothstep(1.,.5,r);float T=f*f;vec3 e=vec3(1.,.30,.045)*T*2.6+vec3(1.,.62,.22)*pow(T,3.)*4.2;A*=sat((g-z)/(vS.w*.6+.05));o=vec4(e*A*c,T*.35*A);return;}
 if(t==2||t==6){float f=pow(sat(1.-r),1.6);if(t==2)f=sat(1.-abs(vU.x))*sat(1.-abs(vU.y));if(g<z-.05)discard;o=vec4(mix(vec3(1.,.25,.03),vec3(1.,.7,.35),1.-a)*c*f*A*14.,0.);return;}
 if(t==11){float f=pow(sat(1.-r),2.)*(.6+.6*nz(vU*.5+vS.z).r);o=vec4(vec3(1.,.62,.28)*f*A*c,0.);return;}
 if(g<z-.05)discard;if(t==4){if(abs(vU.x)>.8-.5*abs(vU.y))discard;o=vec4(c,1.)*A;return;}
 if(t==8){if(abs(vU.x)>.72||abs(vU.y)>.95)discard;o=vec4(c*(.8+.3*vU.y),1.)*step(.05,A);return;}
 if(abs(vU.x)+abs(vU.y)*.8>.8+.3*sin(vS.z*40.+atan(vU.y,vU.x)*3.))discard;if(t==9){o=vec4(c*1.6,.6)*A;return;}o=vec4(c,1.)*A;}`;
// hujan (0), cipratan (1), debu melayang (2)
const RVS = TOP + `#include <sky>
#include <shadow>
#include <csh>
uniform sampler2D tOM;uniform int uMo;uniform vec4 uFLC;out vec2 vU;out vec4 vC;vec3 hh(int i,int s){uint h=hs(i,s,77);return vec3(h1(h,0),h1(h,8),h1(h,16))+vec3(h1(hs(i,s,5),4),h1(hs(i,s,6),4),h1(hs(i,s,9),4))/256.;}
float occ(vec3 r){vec2 q=(r.xz-uOcc.xy)*uOcc.z+.5;if(any(greaterThan(abs(q-.5),vec2(.49))))return -1e3;return textureLod(tOM,q,0.).r-uCam.y;}
void main(){int i=gl_InstanceID;vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vU=c;vC=vec4(0);vec3 h=hh(i,3);
 if(uMo==0){vec3 B=vec3(26,16,26);vec3 v=vec3(uWind.x*uWind.z*3.2,-(8.5+h.x*2.5),uWind.y*uWind.z*3.2),p=h*B+v*uTime;p=mod(p-uCam.xyz,B)-B*vec3(.5,.45,.5);if(p.y+.2<occ(p)){gl_Position=vec4(2,2,2,1);return;}vec3 u=normalize(v),s=normalize(cross(u,normalize(p)));float d=length(p),w=max(.0035,d*.0009);vec3 q=p+u*c.y*.24+s*c.x*w;vec3 L=env(normalize(vec3(p.x,.6,p.z)),3.)*.9+uSunC.rgb*.25;if(uFLP.w>0.){float d2,f=flCone(p,d2);L+=uFLC.rgb*f/max(d2,.6)*1.6;}for(int l=0;l<min(int(uCnt.x),4);l++){vec3 e=uLP[l].xyz-p;L+=uLC[l].rgb*.5/(dot(e,e)+.5);}vC=vec4(L,.16*smoothstep(13.,8.,d)*smoothstep(.4,1.2,d)*min(1.,.0035/w+.35));gl_Position=uVP*vec4(q,1.);}
 else if(uMo==1){float T=.32,ph=h.y+uTime/T;int n=int(floor(ph));float a=fract(ph);vec3 k=hh(i*31+n,11);vec2 x=(k.xy-.5)*22.;x+=vec2(-uV[0][2],-uV[2][2])*6.;float y=occ(vec3(x.x,0,x.y));if(y<-900.)y=-uCam.y;vec3 p=vec3(x.x,y+.01,x.y);float s=.006+.022*a*(.5+k.z);vec3 X=vec3(uV[0][0],0,uV[2][0]);vec3 q=p+X*c.x*s+vec3(0,(c.y*.5+.5)*s*1.3,0);vC=vec4(env(vec3(0,1,0),3.)*.8+uSunC.rgb*.08,(1.-a)*.22*uWet.y*smoothstep(12.,5.,length(p)));gl_Position=uVP*vec4(q,1.);}
 else{vec3 B=vec3(12,7,12);vec4 n=nz(vec2(float(i)*.0173,uTime*.006)),m=nz(vec2(uTime*.005,float(i)*.0291));vec3 p=h*B+vec3(n.r,m.g*.7,n.g)*5.+vec3(uWind.x,-.05,uWind.y)*uTime*.12*(1.-uMisc.y);p=mod(p-uCam.xyz,B)-B*.5;float d=length(p),s=max(.0022+.0025*h.z,d*.0009);vec3 q=p+vec3(uV[0][0],uV[1][0],uV[2][0])*c.x*s+vec3(uV[0][1],uV[1][1],uV[2][1])*c.y*s;float sh=sun1(p)*cloudSh(p);vec3 L=uSunC.rgb*sh*(hg(dot(normalize(p),uSun.xyz),.55)*4.+.25)+env(vec3(0,1,0),6.)*.10;if(uFLP.w>0.){float d2,f=flCone(p,d2);L+=uFLC.rgb*f*flS(p,.5,1)/max(d2,.4)*.6;}vC=vec4(L,smoothstep(6.,3.,d)*smoothstep(.25,.7,d)*.55);gl_Position=uVP*vec4(q,1.);}}`;
const RFS = `uniform int uMo;in vec2 vU;in vec4 vC;out vec4 o;void main(){float f=uMo==0?(1.-abs(vU.x))*(1.-vU.y*vU.y):uMo==1?smoothstep(1.,.5,length(vU*vec2(1,.9)))*smoothstep(.2,.7,length(vU+vec2(0,.9))):pow(max(0.,1.-length(vU)),1.5);float a=vC.a*f;if(a<.003)discard;o=vec4(vC.rgb*a,a*.5);}`;
export class Particles {
  constructor(r, C) { this.r = r; this.C = C; const w = this.w = r.q.part, N = { min: gl.NEAREST, mag: gl.NEAREST }, F = () => tex({ w, h: w, f: 'rgba32f', rt: 1, ...N }); this.S = [0, 1].map(() => { const p = F(), v = F(); return { p, v, f: fbo([p, v]) }; }); this.tS = F(); this.tK = F(); this.i = 0; this.head = 0; this.n = w * w; this.live = 0; for (const s of this.S) { bindF(s.f); gl.clearBufferfv(gl.COLOR, 0, [0, -1e4, 0, -1]); gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 0]); }
    this.Q = []; this.sim = new Prog('partikel-sim', null, SIM); const LG = f => r.q.fwd ? '#include <frame>\n#include <util>\n#include <fogf>\n' + f.replace(TOP, '#include <nz>\n').replace('float a=vC.a*f;', 'float a=vC.a*f*(uMo<2?.65:1.);').replace('void main(){', 'void main_(){') + 'void main(){main_();o=toneA(o);}' : f; this.pd = new Prog('partikel', PVS, LG(PFS)); this.pr = new Prog('hujan', RVS, LG(RFS)); this.va = vao([]); this.rainN = Math.round(9000 * r.q.dist * (r.q.fwd ? 0.6 : 1)); this.R = new M.Rng(99); this.hi = 0; }
  // satu partikel
  add(t, p, v, life, size, c, a = 1) { if (this.Q.length < 6000) this.Q.push([t, p, v, life, size, c, a]); }
  flush() { const Q = this.Q; if (!Q.length) return; const w = this.w, cur = this.S[this.i]; let k = 0; while (k < Q.length) { const x = this.head % w, y = (this.head / w) | 0, m = Math.min(Q.length - k, w - x), P = new Float32Array(m * 4), V = new Float32Array(m * 4), S = new Float32Array(m * 4), K = new Float32Array(m * 4); for (let j = 0; j < m; j++) { const [t, p, v, l, z, c, a] = Q[k + j], o = j * 4; P.set(p, o); P[o + 3] = 0.0001; V.set(v, o); V[o + 3] = l; S[o] = t; S[o + 1] = z; S[o + 2] = Math.random(); S[o + 3] = Math.min(this.y0 ?? 0, p[1] - 0.02); K.set(c, o); K[o + 3] = a; } sub(cur.p, P, x, y, m, 1); sub(cur.v, V, x, y, m, 1); sub(this.tS, S, x, y, m, 1); sub(this.tK, K, x, y, m, 1); this.hi = Math.max(this.hi, this.head + m); this.head = (this.head + m) % this.n; k += m; } Q.length = 0; this.idle = 0; }
  // efek siap pakai
  fx(k, p, d = [0, 1, 0], n = 10, s = 1) {
    const R = this.R, j = a => R.r(-a, a), V = (sp, sr) => [d[0] * sp + j(sr), d[1] * sp + j(sr), d[2] * sp + j(sr)], J = a => [p[0] + j(a), p[1] + j(a), p[2] + j(a)];
    switch (k) {
      case 'blood': for (let i = 0; i < n; i++) this.add(4, J(0.03), V(R.r(1, 4) * s, 1.3), R.r(0.5, 1.1), R.r(0.006, 0.016), [0.16, 0.008, 0.008]); for (let i = 0; i < n / 4; i++) this.add(10, J(0.05), V(R.r(0.5, 2), 0.4), R.r(0.35, 0.7), R.r(0.12, 0.3) * s, [0.35, 0.02, 0.02], 0.6); break;
      case 'spark': for (let i = 0; i < n; i++) this.add(2, [...p], V(R.r(2, 7) * s, 2.4), R.r(0.25, 0.8), R.r(0.003, 0.007), [1, 1, 1]); break;
      case 'dust': for (let i = 0; i < n; i++) this.add(3, J(0.05 * s), V(R.r(0.3, 1.6) * s, 0.5 * s), R.r(0.6, 2.2), R.r(0.12, 0.4) * s, [0.45, 0.4, 0.33], 0.55); break;
      case 'chip': for (let i = 0; i < n; i++) this.add(5, J(0.03), V(R.r(1, 4) * s, 1.4), R.r(0.8, 2), R.r(0.006, 0.02), [0.28, 0.25, 0.21]); break;
      case 'wood': for (let i = 0; i < n; i++) this.add(5, J(0.03), V(R.r(1, 3.5) * s, 1.4), R.r(0.8, 2), R.r(0.008, 0.025), [0.2, 0.12, 0.06]); break;
      case 'glass': for (let i = 0; i < n; i++) this.add(9, J(0.3 * s), V(R.r(0.5, 3), 1.2), R.r(1, 2.4), R.r(0.008, 0.03), [0.6, 0.7, 0.7]); break;
      case 'muzzle': this.add(11, [...p], [0, 0, 0], 0.05, 0.14 * s, [9, 9, 9]); for (let i = 0; i < n; i++) this.add(7, J(0.01), V(R.r(1, 3.5), 0.25), R.r(0.3, 0.8), R.r(0.05, 0.14) * s, [0.5, 0.5, 0.5], 0.3); for (let i = 0; i < 3; i++) this.add(2, [...p], V(R.r(5, 12), 1.6), R.r(0.06, 0.18), 0.003, [1, 1, 1]); break;
      case 'smoke': for (let i = 0; i < n; i++) this.add(0, J(0.25 * s), [j(0.3), R.r(0.4, 1.1), j(0.3)], R.r(3, 6.5), R.r(0.5, 1.1) * s, [0.10, 0.095, 0.09], 0.75); break;
      case 'steam': for (let i = 0; i < n; i++) this.add(0, J(0.1 * s), [j(0.2), R.r(0.3, 0.7), j(0.2)], R.r(2, 4), R.r(0.2, 0.5) * s, [0.7, 0.7, 0.72], 0.18); break;
      case 'fire': for (let i = 0; i < n; i++) this.add(1, J(0.22 * s), [j(0.25), R.r(0.4, 1.3) * s, j(0.25)], R.r(0.45, 1.05), R.r(0.22, 0.45) * s, [1, 1, 1]); if (R.ok(0.25)) this.add(6, J(0.2 * s), [j(0.5), R.r(1, 2.5), j(0.5)], R.r(1, 2.6), R.r(0.006, 0.013), [1, 1, 1]); break;
      case 'boom': this.add(11, [...p], [0, 0, 0], 0.16, 3 * s, [22, 22, 22]); for (let i = 0; i < 70; i++) { const a = M.norm([j(1), R.r(-0.1, 1), j(1)]); this.add(1, M.mad(p, a, 0.3), M.mul(a, R.r(1, 7) * s), R.r(0.4, 1), R.r(0.5, 1.2) * s, [1.4, 1.4, 1.4]); } for (let i = 0; i < 55; i++) { const a = M.norm([j(1), R.r(0, 0.9), j(1)]); this.add(0, M.mad(p, a, 0.5), M.mul(a, R.r(1, 6) * s), R.r(2.5, 6), R.r(0.9, 2) * s, [0.09, 0.085, 0.08], 0.85); } for (let i = 0; i < 90; i++) { const a = M.norm([j(1), R.r(0, 1), j(1)]); this.add(2, [...p], M.mul(a, R.r(5, 17) * s), R.r(0.5, 1.6), R.r(0.006, 0.014), [1, 1, 1]); } for (let i = 0; i < 40; i++) { const a = M.norm([j(1), R.r(0.1, 1), j(1)]); this.add(5, [...p], M.mul(a, R.r(3, 11) * s), R.r(1.5, 3), R.r(0.015, 0.05), [0.12, 0.11, 0.1]); } break;
      case 'leaf': for (let i = 0; i < n; i++) this.add(8, J(4 * s), [j(0.6), j(0.3), j(0.6)], R.r(5, 10), R.r(0.02, 0.05), R.ok(0.5) ? [0.5, 0.48, 0.42] : [0.12, 0.14, 0.04]); break;
    }
  }
  fwd(r, U) {
    this.y0 = r.lantai ?? 0; this.flush(); const dt = r.fr.get('PCam')[3]; this.idle = (this.idle || 0) + dt; const e = r.env, act = this.idle < 12 && this.hi > 0; let S = this.S[this.i]; const G = { ...U, tD: undefined, tG: U.tG };
    if (act) { const D = this.S[1 - this.i]; st.depth(false, false); st.blend(); gl.enable(gl.SCISSOR_TEST); const hh = Math.min(this.w, Math.ceil(this.hi / this.w)); gl.scissor(0, 0, this.w, hh); bindF(D.f); this.sim.use({ ...G, tP: S.p, tV: S.v, tS: this.tS }); quad(); gl.disable(gl.SCISSOR_TEST); this.i = 1 - this.i; S = D; } else { this.hi = 0; this.head = 0; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, r.fC.f); gl.viewport(0, 0, r.W, r.H); gl.depthRange(0.04, 1); st.depth(true, false); st.cull(false); st.blend(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(this.va);
    if (e.rain > 0.02) { this.pr.use({ ...G, uMo: 0 }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(this.rainN * e.rain)); this.pr.set({ uMo: 1 }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(1300 * e.rain)); } if (e.motes !== 0 && e.rain < 0.3) { this.pr.use({ ...G, uMo: 2 }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, r.q.fwd ? 260 : 700); }
    if (act) { this.pd.use({ ...G, tP: S.p, tV: S.v, tS: this.tS, tK: this.tK, uW: this.w }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.hi); } gl.depthRange(0, 1); st.blend(); }
}
