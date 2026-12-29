// Atmosfer (LUT transmitansi, multi-hamburan, langit) dan awan volumetrik (noise 3D di GPU, raymarch, bayangan awan).
import { gl, INC, Prog, tex, fbo, bindF, quad, mip } from '../gl.js';
INC.cloud = `uniform sampler3D tCN,tCD;uniform vec4 uCl;uniform vec3 uCS,uCA; // uCl: tutupan, kerapatan, tipe, waktu awan; uCS warna matahari di awan; uCA ambient
const float CR=6e5,C0=1250.,C1=3300.;
float rm(float v,float a,float b){return sat((v-a)/(b-a));}
float cAlt(float h,float dy,float t){return h+t*dy+t*t*(1.-dy*dy)/(2.*CR);}
float cDens(vec2 q,float a,float lod,bool det){float hf=(a-C0)/(C1-C0);if(hf<=0.||hf>=1.)return 0.;vec3 w=vec3(q.x,a,q.y);w.xz+=uWind.xy*uCl.w*9.+uWind.xy*hf*260.;
 float we=textureLod(tCN,vec3(w.xz*1.7e-5,.37),0.).r,w2=textureLod(tCN,vec3(w.zx*4.3e-5,.71),0.).g;float cov=sat(uCl.x*1.35-.2+(we-.5)*.95+(w2-.5)*.35);if(cov<=.01)return 0.;
 vec4 n=textureLod(tCN,vec3(w.x,w.y*1.25,w.z)*1.5e-4,lod);float fb=n.g*.625+n.b*.25+n.a*.125,b=rm(n.r,fb-1.,1.),ty=mix(.35,1.,sat(uCl.z+(w2-.5)*.8));
 b*=smoothstep(0.,.1,hf)*smoothstep(ty,ty*.35,hf);float c=rm(b,1.-cov,1.)*cov;if(c<=0.)return 0.;
 if(det){vec3 dn=textureLod(tCD,w*1.25e-3,lod).rgb;float df=dn.r*.625+dn.g*.25+dn.b*.125;df=mix(df,1.-df,sat(hf*7.));c=rm(c,df*.38,1.);}return c*uCl.y;}
bool cRange(float h,float dy,out float a,out float b){float k=(CR+h)*dy,c0=(h-C0)*(2.*CR+h+C0),c1=(h-C1)*(2.*CR+h+C1),d0=k*k-c0,d1=k*k-c1;a=0.;b=0.;
 if(h<C0){if(d0<0.)return false;float g=(h+20.)*(2.*CR+h-20.);if(dy<0.&&k*k-g>0.)return false;a=-k+sqrt(d0);b=-k+sqrt(max(d1,0.));return true;}
 if(h>C1){if(d1<0.||k>0.)return false;a=-k-sqrt(d1);b=d0>0.?-k-sqrt(d0):-k+sqrt(d1);return b>0.;}
 a=0.;b=(d0>0.&&k<0.)?-k-sqrt(d0):-k+sqrt(max(d1,0.));return b>0.;}
vec4 cMarch(vec3 ro,vec3 d,float tm,float j,int N,vec3 L,out float tav){float a,b;tav=6e4;if(!cRange(ro.y,d.y,a,b)||a>tm)return vec4(0,0,0,1);b=min(b,min(tm,a+26000.));float T=1.,wt=0.,ts=0.,ds=(b-a)/float(N),t=a+ds*j,cs=dot(d,L);vec3 C=vec3(0);
 float p0=mix(hg(cs,.8),hg(cs,-.25),.35),p1=mix(hg(cs,.4),hg(cs,-.12),.35),p2=.0796;
 for(int i=0;i<N;i++){float al=cAlt(ro.y,d.y,t);vec2 q=ro.xz+d.xz*t;float dn=cDens(q,al,t>9000.?1.:0.,true);
  if(dn>.002){float od=0.,ls=70.,lt=0.;for(int k=0;k<5;k++){lt+=ls*.5;od+=cDens(q+L.xz*lt,al+L.y*lt,1.,k<2)*ls;lt+=ls*.5;ls*=1.85;}
   float se=dn*.045,o=od*.045,hf=sat((al-C0)/(C1-C0));vec3 S=uCS*(p0*exp(-o)+.55*p1*exp(-o*.35)+.32*p2*exp(-o*.12))*3.4*(1.-.6*exp(-dn*9.))+uCA*(.35+.65*hf);
   float dt=exp(-se*ds);C+=T*S*(1.-dt);float w=T*(1.-dt);wt+=w;ts+=w*t;T*=dt;if(T<.012){T=0.;break;}}t+=ds;}
 if(wt>0.)tav=ts/wt;return vec4(C,T);}`;
INC.csh = `uniform sampler2D tCSh;uniform vec4 uCSh;float cloudSh(vec3 p){vec2 q=p.xz+uCam.xz-uSun.xz*((p.y+uCam.y)/max(uSun.y,.08));q=(q-uCSh.xy)*uCSh.z+.5;return textureLod(tCSh,q,0.).r;}`;
const TR = `#include <util>
#include <atmo>
in vec2 vUv;out vec4 o;void main(){float H=sqrt(RT*RT-RG*RG),rho=H*vUv.y,r=sqrt(rho*rho+RG*RG),a=RT-r,b=rho+H,d=a+vUv.x*(b-a),mu=d<=1e-4?1.:clamp((H*H-rho*rho-d*d)/(2.*r*d),-1.,1.);vec3 p=vec3(0,r,0),q=vec3(sqrt(1.-mu*mu),mu,0),t=vec3(0);float L=hitS(p,q,RT);for(int i=0;i<40;i++){vec3 s=p+q*(float(i)+.5)/40.*L,sr,ex;float sm;med(max(0.,length(s)-RG),sr,sm,ex);t+=ex;}o=vec4(exp(-t*L/40.),1);}`;
const SCT = `uniform sampler2D tT;vec3 Tr(vec3 q,vec3 s){float r=length(q);if(hitS(q,s,RG)>0.)return vec3(0);return textureLod(tT,tUV(r,dot(q/r,s)),0.).rgb;}`;
const MS = `#include <util>
#include <atmo>
${SCT}in vec2 vUv;out vec4 o;void main(){float c=vUv.x*2.-1.,r=RG+.02+vUv.y*(RT-RG-.04);vec3 p=vec3(0,r,0),sd=vec3(sqrt(max(0.,1.-c*c)),c,0),L2=vec3(0),fm=vec3(0);for(int i=0;i<48;i++){float y=1.-2.*(float(i)+.5)/48.,a=float(i)*2.39996323,k=sqrt(1.-y*y);vec3 d=vec3(cos(a)*k,y,sin(a)*k);float g=hitS(p,d,RG),L=g>0.?g:hitS(p,d,RT);vec3 th=vec3(1);for(int j=0;j<16;j++){vec3 q=p+d*(float(j)+.5)/16.*L,sr,ex;float sm;med(max(0.,length(q)-RG),sr,sm,ex);vec3 st=exp(-ex*L/16.),sc=sr+sm,S=sc*Tr(q,sd)*.0795775;L2+=th*(S-S*st)/ex/48.;fm+=th*(sc-sc*st)/ex/48.;th*=st;}if(g>0.){vec3 q=normalize(p+d*g);L2+=th*Tr(q*(RG+.01),sd)*sat(dot(q,sd))*.08/48.;}}o=vec4(L2/(1.-fm),1);}`;
const SV = `#include <util>
#include <atmo>
${SCT}uniform sampler2D tM;uniform vec4 uS;uniform vec3 uNight;in vec2 vUv;out vec4 o; // uS: tinggi matahari (sin), tinggi kamera km, energi
void main(){float az=vUv.x*PI,v=vUv.y*2.-1.,el=sign(v)*v*v*PI*.5;vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az)),sd=vec3(sqrt(max(0.,1.-uS.x*uS.x)),uS.x,0),p=vec3(0,RG+.05+uS.y,0),th=vec3(1),l=vec3(0);float g=hitS(p,d,RG),L=g>0.?g:hitS(p,d,RT),c=dot(d,sd),pr=.0596831*(1.+c*c),pm=.119366*(1.-.64)/(2.64)*(1.+c*c)/pow(max(1e-4,1.64-1.6*c),1.5);
 for(int j=0;j<32;j++){float a=float(j)/32.,b=float(j+1)/32.;a*=a;b*=b;float dt=(b-a)*L;vec3 q=p+d*(a+b)*.5*L,sr,ex;float sm,r=length(q);med(max(0.,r-RG),sr,sm,ex);vec3 st=exp(-ex*dt),S=(sr*pr+sm*pm)*Tr(q,sd)+(sr+sm)*textureLod(tM,vec2(dot(q/r,sd)*.5+.5,(r-RG)/(RT-RG)),0.).rgb;l+=th*(S-S*st)/ex;th*=st;}
 float h=exp(-max(el,0.)*3.2);o=vec4(l*uS.z+uNight*(.35+.65*h),1);}`;
const NG = `vec3 h3(ivec3 p,int s){uint a=uint(p.x)*73856093u^uint(p.y)*19349663u^uint(p.z)*83492791u^uint(s)*2654435769u;a=(a^(a>>15))*0x2c1b3c6du;a=(a^(a>>12))*0x297a2d39u;a^=a>>15;uint b=a*1664525u+1013904223u,c=b*1664525u+1013904223u;b^=b>>16;c^=c>>16;return vec3(a&65535u,b&65535u,c&65535u)/65535.;}
float worl(vec3 p,int f){vec3 q=p*float(f);ivec3 i=ivec3(floor(q));vec3 u=q-vec3(i);float m=9.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec3 o=ivec3(x,y,z),c=(i+o+f*4)%f;vec3 r=vec3(o)+h3(c,f)-u;m=min(m,dot(r,r));}return 1.-clamp(sqrt(m),0.,1.);}
float gr(ivec3 c,vec3 d,int f){vec3 g=h3((c+f*4)%f,f+91)*2.-1.;return dot(normalize(g+1e-4),d);}
float per(vec3 p,int f){vec3 q=p*float(f);ivec3 i=ivec3(floor(q));vec3 u=q-vec3(i),w=u*u*u*(u*(u*6.-15.)+10.);
 #define G(a,b,c) gr(i+ivec3(a,b,c),u-vec3(a,b,c),f)
 return mix(mix(mix(G(0,0,0),G(1,0,0),w.x),mix(G(0,1,0),G(1,1,0),w.x),w.y),mix(mix(G(0,0,1),G(1,0,1),w.x),mix(G(0,1,1),G(1,1,1),w.x),w.y),w.z);}
float wf(vec3 p,int f){return worl(p,f)*.625+worl(p,f*2)*.25+worl(p,f*4)*.125;}`;
const N1 = NG + `uniform float uZ;in vec2 vUv;out vec4 o;void main(){vec3 p=vec3(vUv,uZ);float pf=0.,a=1.;int f=4;for(int i=0;i<4;i++){pf+=per(p,f)*a;a*=.5;f*=2;}pf=clamp(pf*.62+.5,0.,1.);float w=wf(p,4);o=vec4(clamp(w+pf*(1.-w)*1.05-.12,0.,1.),wf(p,6),wf(p,10),worl(p,24)*.7+worl(p,40)*.3);}`;
const N2 = NG + `uniform float uZ;in vec2 vUv;out vec4 o;void main(){vec3 p=vec3(vUv,uZ);o=vec4(wf(p,2),wf(p,4),wf(p,8),1);}`;
const CSH = `#include <frame>
#include <util>
#include <cloud>
uniform vec4 uCSh;in vec2 vUv;out vec4 o;void main(){vec2 p=(vUv-.5)/uCSh.z+uCSh.xy;vec3 L=vec3(uSun.x,max(uSun.y,.08),uSun.z);float od=0.;for(int i=0;i<10;i++){float a=C0+(C1-C0)*(float(i)+.5)/10.;od+=cDens(p+L.xz/L.y*a,a,1.,false);}o=vec4(mix(.004,1.,exp(-od*(C1-C0)/10.*.045*.8)),0,0,1);}`;
const ENV = `#include <frame>
#include <util>
#include <sky>
#include <cloud>
in vec2 vUv;out vec4 o;void main(){vec3 d=octD(vUv);vec3 c=skyLUT(vec3(d.x,max(d.y,.003),d.z));if(d.y>0.){float t;vec4 k=cMarch(uCam.xyz,normalize(vec3(d.x,max(d.y,.03),d.z)),1e6,.5,14,uSun.xyz,t);float f=mix(exp(-sq(t/30000.)),1.,uAmb.w);c=c*mix(1.,k.a,f)+k.rgb*f;}
 else{vec3 up=skyLUT(vec3(0,1,0));c=mix(c,(uSunC.rgb*max(uSun.y,0.)*(1.-.985*uAmb.w)+up*.8*(1.-.65*uAmb.w))*vec3(.16,.15,.135),smoothstep(0.,-.12,d.y));}o=vec4(min(c,vec3(60.)),1);}`;
INC.skydraw = `
vec3 stars(vec3 d,float k){if(k<=0.)return vec3(0);vec3 c=vec3(0);vec3 r=vec3(d.x,d.y*.8+d.z*.6,d.z*.8-d.y*.6);for(int l=0;l<2;l++){vec3 q=r*(l==0?85.:170.);ivec3 i=ivec3(floor(q));vec3 f=q-vec3(i);uint h=hs(i.x+500,i.y+500,i.z*3+l);if((h&31u)<2u){vec3 o=vec3(h1(h,8),h1(h,16),h1(h,24))*.6+.2;float a=length(f-o),b=pow(h1(h,12),6.)*2.5+.12;c+=mix(vec3(1.,.8,.6),vec3(.7,.85,1.),h1(h,20))*b*smoothstep(.14,.0,a)*(.75+.25*sin(uTime*(2.+h1(h,9)*5.)+float(h&63u)));}}
 float mw=exp(-sq(dot(r,normalize(vec3(.3,.45,-.84))))*18.);c+=vec3(.12,.14,.2)*mw*(.35+textureLod(tNz,r.xz*1.7,0.).r*textureLod(tNz,r.xy*3.1,0.).g);return c*k*smoothstep(0.,.18,d.y);}
vec3 moonD(vec3 d,vec3 M,float k){float c=dot(d,M);if(k<=0.||c<.98)return vec3(0);vec3 x=normalize(cross(vec3(0,1,0),M)),y=cross(M,x);vec2 q=vec2(dot(d,x),dot(d,y))/.0135;float r=dot(q,q);vec3 h=vec3(.55,.68,1.)*pow(max(c,0.),6000.)*.5;if(r<1.){float z=sqrt(1.-r),t=.55+.6*textureLod(tNz,q*.13+.3,1.).r-.35*textureLod(tNz,q*.07+.6,2.).g;h+=vec3(1.,.97,.9)*t*sat(z*1.2)*9.;}return h*k;}
vec3 skyBG(vec3 d){return skyLUT(d)+(stars(d,uSky.w)+moonD(d,uMoon.xyz,uMoon.w))*.02;}
// cakram & lingkar cahaya matahari: dipisah supaya tidak tembus awan tebal
vec3 sunD(vec3 d){float s=dot(d,vec3(uSky.x,uSky.z,uSky.y));return uSky.z>-.03&&d.y>-.03?uSunC.rgb*sat(uSky.z*30.+1.)*(smoothstep(.99995,.99999,s)*700.+pow(max(s,0.),1500.)*4.+pow(max(s,0.),80.)*.12):vec3(0);}`;
export class Sky {
  constructor(q) {
    const K = { f: 'rgba16f' }; this.tT = tex({ w: 256, h: 64, ...K }); this.tM = tex({ w: 32, h: 32, ...K }); this.tSky = tex({ w: 192, h: 108, ...K }); this.fT = fbo([this.tT]); this.fM = fbo([this.tM]); this.fS = fbo([this.tSky]);
    this.pT = new Prog('atmo-T', null, TR); this.pM = new Prog('atmo-M', null, MS); this.pS = new Prog('atmo-S', null, SV); this.p1 = new Prog('awan-n1', null, N1); this.p2 = new Prog('awan-n2', null, N2); this.pCS = new Prog('awan-bayang', null, CSH); this.pE = new Prog('env', null, ENV);
    const n = this.n = q.cloudN || 128; this.tCN = tex({ w: n, h: n, d: n, f: 'rgba8', mips: 3, wrap: gl.REPEAT }); this.tCD = tex({ w: 32, h: 32, d: 32, f: 'rgba8', mips: 2, wrap: gl.REPEAT }); this.slice = 0;
    this.es = q.envSize || 128; this.E = [0, 1].map(() => { const t = tex({ w: this.es, h: this.es, f: 'rgba16f', mips: true }); return { t, f: fbo([t]) }; }); this.ei = 0; this.tile = 0; this.tCSh = tex({ w: 256, h: 256, f: 'r8' }); this.fCS = fbo([this.tCSh]); this.csh = [0, 0, 1 / 8192, 0]; this.haze = [3, 1]; this.dirty = true; this.last = -9; this.night = [0, 0, 0];
  }
  // panggil berulang saat memuat; true bila noise 3D sudah selesai
  noise(k = 8) { while (k-- > 0 && this.slice < this.n + 32) { const s = this.slice++, a = s < this.n, i = a ? s : s - this.n, T = a ? this.tCN : this.tCD, f = fbo([T], null, i); bindF(f); (a ? this.p1 : this.p2).use({ uZ: (i + 0.5) / T.d }); quad(); gl.deleteFramebuffer(f.f); if (s === this.n - 1) mip(this.tCN); if (s === this.n + 31) mip(this.tCD); } return this.slice >= this.n + 32; }
  lut() { bindF(this.fT); this.pT.use({ uHaze: this.haze }); quad(); bindF(this.fM); this.pM.use({ uHaze: this.haze, tT: this.tT }); quad(); this.dirty = false; this.last = -9; }
  // sy: sin tinggi matahari
  update(sy, camY, energy) { if (this.dirty) this.lut(); const k = sy + camY * 1e-6 + this.night[2] * 3; if (Math.abs(k - this.last) > 0.0006) { this.last = k; bindF(this.fS); this.pS.use({ uHaze: this.haze, tT: this.tT, tM: this.tM, uS: [sy, camY / 1000, energy, 0], uNight: this.night }); quad(); } }
  // peta lingkungan oktahedral: satu ubin per panggilan
  env(U, tiles = 8) { const s = this.es, h = s / tiles, w = 1 - this.ei; bindF(this.E[w].f); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, this.tile * h, s, h); this.pE.use({ ...U, tSky: this.tSky, tEnv: this.E[this.ei].t }); quad(); gl.disable(gl.SCISSOR_TEST); if (++this.tile >= tiles) { this.tile = 0; mip(this.E[w].t); this.ei = w; } }
  get tEnv() { return this.E[this.ei].t; }
  shadow(U, x, z) { const s = 8192 / 256; this.csh = [Math.round(x / s) * s, Math.round(z / s) * s, 1 / 8192, 0]; bindF(this.fCS); this.pCS.use({ ...U, uCSh: this.csh }); quad(); }
}
