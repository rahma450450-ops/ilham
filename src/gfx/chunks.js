// Potongan GLSL bersama: UBO bingkai, utilitas, langit, bayangan, ray tracing BVH, BRDF.
import { INC, gl } from '../gl.js';
export const NL = 16; // lampu lokal maksimum
const FIELDS = [['V', 1], ['P', 1], ['VP', 1], ['IVP', 1], ['PVP', 1], ['VM', 1], ['IVM', 1], ['SM', 4], ['FL', 1],
  ...['Cam', 'PCam', 'Res', 'Jit', 'Sun', 'SunC', 'Moon', 'Sky', 'Amb', 'Fog', 'Fog2', 'Split', 'FLP', 'FLD', 'Wet', 'Wind', 'Misc', 'BO', 'VK', 'Cnt', 'Occ'].map(n => [n, 0, 1]), ['LP', 0, NL], ['LC', 0, NL]];
export const OFF = {}; let size = 0, decl = ''; for (const [n, m, v] of FIELDS) { OFF[n] = size; const c = m || v; size += (m ? 16 : 4) * c; decl += `${m ? 'mat4' : 'vec4'} u${n}${c > 1 ? `[${c}]` : ''};`; }
// UBO bingkai: data ditulis lewat fr.set('Cam', [...])
export class Frame { constructor() { this.d = new Float32Array(size); this.b = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, this.b); gl.bufferData(gl.UNIFORM_BUFFER, size * 4, gl.DYNAMIC_DRAW); }
  set(n, v, i = 0) { this.d.set(v, OFF[n] + i); } get(n) { return this.d.subarray(OFF[n], OFF[n] + 4); }
  up() { gl.bindBuffer(gl.UNIFORM_BUFFER, this.b); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, this.d); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.b); } }

/* Isi UBO:
   semua posisi RELATIF KAMERA. V: rotasi view. PVP: relatif-sekarang -> klip bingkai lalu (tanpa jitter). VM/IVM: proyeksi model tangan.
   Cam xyz+waktu, PCam xyz+dt, Res w,h,1/w,1/h, Jit xy, Sun arah cahaya utama + ukuran sudut, SunC warna (iluminansi/pi), Moon arah bulan + terang, Sky: matahari asli (x, z, y) + malam 0..1
   Fog: warna tambahan + kerapatan; Fog2: falloff tinggi, anisotropi, debu dalam ruang, kabut volumetrik; Split: radius kaskade; FLP posisi senter + terang; FLD arah + cos kerucut
   Wet: basah, hujan, genangan, kilat; Wind xz kuat fase; Misc: bingkai, dalam-ruang, jumlah node BVH, bendera; BO: kamera - jangkar BVH; VK: konstanta kedalaman A,B dunia, A,B tangan; Cnt: jumlah lampu,...; Occ: peta hujan (pusat rel xz, 1/ukuran), w = panjang rentang kedalaman bayangan (m) */
INC.frame = `layout(std140) uniform F{${decl}};\n#define uTime uCam.w\n#define uDt uPCam.w\n#define uFrame int(uMisc.x)\n`;
INC.util = `
#define PI 3.14159265
#define sat(x) clamp(x,0.,1.)
#ifdef FWD
#define FRD 0.
#else
#define FRD float(uFrame%8)
#endif
const float ZV=.04; // rentang kedalaman khusus model tangan
vec2 octE(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 e=n.y>=0.?n.xz:(1.-abs(n.zx))*vec2(n.x>=0.?1.:-1.,n.z>=0.?1.:-1.);return e*.5+.5;}
vec3 octD(vec2 e){e=e*2.-1.;vec3 n=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y);float t=max(-n.y,0.);n.x+=n.x>=0.?-t:t;n.z+=n.z>=0.?-t:t;return normalize(n);}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float sq(float x){return x*x;}
uint hs(int a,int b,int c){uint h=uint(a)*374761393u^uint(b)*668265263u^uint(c)*607000170u;h=(h^(h>>13))*1274126177u;h=(h^(h>>15))*0x2c1b3c6du;return h^(h>>16);}
float h1(uint h,int s){return float((h>>s)&255u)/255.;}
float hf(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
mat3 basis(vec3 n){float s=n.z>=0.?1.:-1.,a=-1./(s+n.z),b=n.x*n.y*a;return mat3(vec3(1.+s*n.x*n.x*a,s*b,-s*n.x),vec3(b,s+n.y*n.y*a,-n.y),n);}
float hg(float c,float g){float k=1.-g*g;return k/(4.*PI*pow(max(1e-4,1.+g*g-2.*g*c),1.5));}`;
INC.bn = `uniform sampler2D tBN;vec4 bn(ivec2 p,int s){return fract(texelFetch(tBN,(p+ivec2(s*17,s*29))&63,0)+float((uFrame+s*7)&1023)*vec4(.61803399,.75487767,.56984029,.8191725));}`;
INC.depth = `
bool isVM(float d){return d<ZV;}
vec3 relPos(vec2 uv,float d){vec4 c=d<ZV?uIVM*vec4(uv*2.-1.,d/ZV*2.-1.,1.):uIVP*vec4(uv*2.-1.,(d-ZV)/(1.-ZV)*2.-1.,1.);return c.xyz/c.w;}
float linZ(float d){return d<ZV?uVK.w/(d/ZV*2.-1.+uVK.z):uVK.y/((d-ZV)/(1.-ZV)*2.-1.+uVK.x);}
vec3 vdir(vec2 uv){vec4 c=uIVP*vec4(uv*2.-1.,1.,1.);return normalize(c.xyz);}
vec2 prevUV(vec3 p,out float w){vec4 c=uPVP*vec4(p,1.);w=c.w;return c.xy/max(c.w,1e-4)*.5+.5;}`;
INC.gout = `layout(location=0)out vec4 oA;layout(location=1)out vec4 oN;
void gOut(vec3 a,float ao,vec3 n,float r,float c){oA=vec4(sqrt(sat(a)),ao);oN=vec4(octE(n),sat(r),c/3.);}
void gEmit(vec3 c,vec3 n){float m=max(max(c.r,c.g),max(c.b,1e-4));oA=vec4(sqrt(c/m),1.);oN=vec4(octE(n),sat(log2(m*16.+1.)/12.),1.);}`;
INC.gin = `float emitK(float r){return (exp2(r*12.)-1.)/16.;}`;
// ---- langit: LUT ----
INC.atmo = `
const float RG=6360.,RT=6460.;uniform vec2 uHaze; // pengali mie, ozon
void med(float h,out vec3 sr,out float sm,out vec3 ex){float r=exp(-h/8.),m=exp(-h/1.2)*uHaze.x;sr=vec3(5.802e-3,13.558e-3,33.1e-3)*r;sm=3.996e-3*m;ex=sr+4.44e-3*m+vec3(.65e-3,1.881e-3,.085e-3)*max(0.,1.-abs(h-25.)/15.)*uHaze.y;}
float hitS(vec3 o,vec3 d,float R){float b=dot(o,d),c=dot(o,o)-R*R,k=b*b-c;if(k<0.)return -1.;k=sqrt(k);float t=-b-k;return t>0.?t:(-b+k);}
vec2 tUV(float r,float mu){float H=sqrt(RT*RT-RG*RG),rho=sqrt(max(0.,r*r-RG*RG)),k=r*r*(mu*mu-1.)+RT*RT,d=max(0.,-r*mu+sqrt(max(0.,k))),a=RT-r,b=rho+H;return vec2((d-a)/(b-a),rho/H);}`;
INC.sky = `uniform sampler2D tSky,tEnv;
vec3 skyLUT(vec3 d){float l=asin(clamp(d.y,-1.,1.));vec2 a=normalize(d.xz+1e-5),s=normalize(uSky.xy+vec2(1e-5,0));float az=acos(clamp(dot(a,s),-1.,1.))/PI;return textureLod(tSky,vec2(az,.5+.5*sign(l)*sqrt(abs(l)/(PI*.5))),0.).rgb;}
vec3 env(vec3 d,float m){return textureLod(tEnv,octE(d),m).rgb;}`;
// ---- bayangan matahari & senter ----
INC.shadow = `uniform sampler2DArrayShadow tSM;uniform sampler2DArray tSMz;uniform sampler2DShadow tFL;
const float GA=2.39996323;
float smTap(vec3 s,int i){return texture(tSM,vec4(s.xy,float(i),s.z));}
float sun1(vec3 p){for(int i=0;i<4;i++){vec3 s=(uSM[i]*vec4(p,1.)).xyz;if(all(lessThan(abs(s.xy-.5),vec2(.495))))return smTap(vec3(s.xy,s.z-.0006),i);}return 1.;}
#ifdef FWD
float sunS(vec3 p,vec3 n,float nz,int N){float ndl=dot(n,uSun.xyz);for(int i=0;i<4;i++){float R=uSplit[i],tx=2.*R/float(textureSize(tSM,0).x);vec3 s=(uSM[i]*vec4(p+n*tx*(1.3+2.4*(1.-ndl)),1.)).xyz;vec2 e=abs(s.xy-.5);if(max(e.x,e.y)>.49)continue;s.z-=.00006;if(i>1)return smTap(s,i);
 float r=max(tx,i==0?.018:0.)/(2.*R);vec2 d=vec2(.92,.38)*r,q=vec2(-d.y,d.x);return(smTap(vec3(s.xy+d,s.z),i)+smTap(vec3(s.xy-d,s.z),i)+smTap(vec3(s.xy+q,s.z),i)+smTap(vec3(s.xy-q,s.z),i))*.25;}return 1.;}
#elif defined(RINGAN)
float sunS(vec3 p,vec3 n,float nz,int N){float ndl=dot(n,uSun.xyz);for(int i=0;i<4;i++){float R=uSplit[i],tx=2.*R/float(textureSize(tSM,0).x);vec3 s=(uSM[i]*vec4(p+n*tx*(1.2+2.2*(1.-ndl)),1.)).xyz;vec2 e=abs(s.xy-.5);if(max(e.x,e.y)>(i<3?.475+.02*nz:.495))continue;
 float a=nz*6.2831853,r=max(1.25*tx,i==0?.022:0.)/(2.*R);vec2 d=vec2(cos(a),sin(a))*r,q=vec2(-d.y,d.x);s.z-=.00004;return(smTap(vec3(s.xy+d,s.z),i)+smTap(vec3(s.xy-d,s.z),i)+smTap(vec3(s.xy+q*.55,s.z),i)+smTap(vec3(s.xy-q*.55,s.z),i))*.25;}return 1.;}
#else
float sunS(vec3 p,vec3 n,float nz,int N){float ndl=dot(n,uSun.xyz);for(int i=0;i<4;i++){float R=uSplit[i],tx=2.*R/float(textureSize(tSM,0).x);vec3 s=(uSM[i]*vec4(p+n*tx*(1.2+2.2*(1.-ndl)),1.)).xyz;vec2 e=abs(s.xy-.5);float lim=i<3?.475+.02*nz:.495;if(max(e.x,e.y)>lim)continue;
 float r=1.3*tx,ph=nz*6.2831853;if(i<3){float bz=0.,bc=0.,sr=min(.35,R*.06);for(int k=0;k<6;k++){float a=float(k)*GA+ph,q=sqrt((float(k)+.5)/6.)*sr/(2.*R);float z=textureLod(tSMz,vec3(s.xy+vec2(cos(a),sin(a))*q,float(i)),0.).r;if(z<s.z-.00012){bz+=z;bc++;}}if(bc<.5)return 1.;r=clamp((s.z-bz/bc)*uOcc.w*uSun.w,1.1*tx,sr);}
 float v=0.;for(int k=0;k<N;k++){float a=float(k)*GA+ph,q=sqrt((float(k)+.5)/float(N))*r/(2.*R);v+=smTap(vec3(s.xy+vec2(cos(a),sin(a))*q,s.z-.00004),i);}return v/float(N);}return 1.;}
#endif
float flCone(vec3 p,out float d2){vec3 l=p-uFLP.xyz;d2=dot(l,l);float c=dot(l,uFLD.xyz)/sqrt(d2);d2+=uFLP.w;float a=sat((c-uFLD.w)/(1.-uFLD.w));return a*a*(3.-2.*a)*(.55+.45*smoothstep(.5,1.,a))*(1.-.35*smoothstep(.86,.93,a)*(1.-smoothstep(.95,.985,a)));}
float flS(vec3 p,float nz,int N){vec4 c=uFL*vec4(p,1.);if(c.w<=0.)return 0.;vec3 s=c.xyz/c.w;float v=0.,R=.0016+.0045*sat(c.w*.06);
#ifdef RINGAN
 N=min(N,4);
#endif
 for(int k=0;k<N;k++){float a=float(k)*GA+nz*6.28,q=sqrt((float(k)+.5)/float(N))*R;v+=texture(tFL,vec3(s.xy+vec2(cos(a),sin(a))*q,s.z-.00025/c.w-.00002));}return v/float(N);}`;
// ---- ray tracing: BVH kotak berarah, pointer lompat ----
INC.rt = `uniform sampler2D tBV,tBL;struct Hit{float t;vec3 n,c;float e;};
vec3 safeInv(vec3 d){return 1./(mix(vec3(-1),vec3(1),step(0.,d))*max(abs(d),vec3(1e-6)));}
bool boxT(vec3 o,vec3 id,vec3 mn,vec3 mx,float tm){vec3 a=(mn-o)*id,b=(mx-o)*id,u=min(a,b),v=max(a,b);float n=max(max(u.x,u.y),u.z),f=min(min(v.x,v.y),v.z);return f>=max(n,0.)&&n<tm;}
ivec2 bvU(int i){return ivec2((i&511)<<1,i>>9);}ivec2 blU(int i){return ivec2((i&255)*3,i>>8);}
bool trace(vec3 o,vec3 d,float tm,out Hit h){vec3 id=safeInv(d);int N=int(uMisc.z),i=0,bl=-1;float best=tm;vec3 bn=vec3(0);h.t=tm;h.n=vec3(0,1,0);h.c=vec3(0);h.e=0.;
 for(int s=0;s<RTS;s++){if(i>=N)break;ivec2 q=bvU(i);vec4 a=texelFetch(tBV,q,0),b=texelFetch(tBV,q+ivec2(1,0),0);if(!boxT(o,id,a.xyz,b.xyz,best)){i=int(a.w);continue;}
  if(b.w>=0.){int L=int(b.w);ivec2 lq=blU(L);vec4 c=texelFetch(tBL,lq,0),e=texelFetch(tBL,lq+ivec2(1,0),0);vec3 p=o-c.xyz;float cs=c.w,sn=e.w;vec3 lo=vec3(cs*p.x-sn*p.z,p.y,sn*p.x+cs*p.z),ld=vec3(cs*d.x-sn*d.z,d.y,sn*d.x+cs*d.z),li=safeInv(ld);
   vec3 t0=(-e.xyz-lo)*li,t1=(e.xyz-lo)*li,u=min(t0,t1),v=max(t0,t1);float n=max(max(u.x,u.y),u.z),f=min(min(v.x,v.y),v.z);
   if(f>=max(n,0.)&&n<best){if(n<0.){if(texelFetch(tBL,lq+ivec2(2,0),0).w>=0.){h.t=0.;h.n=-d;return true;}}else{best=n;bl=L;vec3 m=step(vec3(n),u)*-sign(ld);bn=vec3(cs*m.x+sn*m.z,m.y,-sn*m.x+cs*m.z);}}}
  i++;}
 if(bl<0)return false;vec4 c=texelFetch(tBL,blU(bl)+ivec2(2,0),0);h.t=best;h.n=normalize(bn);h.c=c.rgb;h.e=max(0.,c.w);return true;}
bool occl(vec3 o,vec3 d,float tm){vec3 id=safeInv(d);int N=int(uMisc.z),i=0;for(int s=0;s<RTS;s++){if(i>=N)break;ivec2 q=bvU(i);vec4 a=texelFetch(tBV,q,0),b=texelFetch(tBV,q+ivec2(1,0),0);if(!boxT(o,id,a.xyz,b.xyz,tm)){i=int(a.w);continue;}
  if(b.w>=0.){ivec2 lq=blU(int(b.w));vec4 c=texelFetch(tBL,lq,0),e=texelFetch(tBL,lq+ivec2(1,0),0);vec3 p=o-c.xyz;float cs=c.w,sn=e.w;vec3 lo=vec3(cs*p.x-sn*p.z,p.y,sn*p.x+cs*p.z),ld=vec3(cs*d.x-sn*d.z,d.y,sn*d.x+cs*d.z);vec3 li=safeInv(ld),t0=(-e.xyz-lo)*li,t1=(e.xyz-lo)*li,u=min(t0,t1),v=max(t0,t1);float n=max(max(u.x,u.y),u.z),f=min(min(v.x,v.y),v.z);if(f>=max(n,0.)&&n<tm&&n>0.)return true;}
  i++;}return false;}`;
INC.brdf = `
float dGGX(float nh,float a){float k=nh*nh*(a*a-1.)+1.;return a*a/(PI*k*k);}
float vSm(float nv,float nl,float a){float k=a*.5+.0625;return .25/((nv*(1.-k)+k)*(nl*(1.-k)+k));}
vec3 fSch(vec3 f0,float c){float k=1.-c;k*=k*k*k*k;k=pow(1.-c,5.);return f0+(1.-f0)*k;}
vec3 spec(vec3 n,vec3 v,vec3 l,vec3 f0,float r){vec3 h=normalize(v+l);float a=max(r*r,.002);return min(vec3(60.),dGGX(sat(dot(n,h)),a)*vSm(sat(dot(n,v))+1e-3,sat(dot(n,l))+1e-3,a)*fSch(f0,sat(dot(v,h))));}
vec3 envB(vec3 f0,float r,float nv){vec4 q=r*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 k=vec2(-1.04,1.04)*a+q.zw;return f0*k.x+k.y;}`;
// ---- noda, basah, genangan (dipakai semua shader G-buffer) ----
INC.nz = `uniform sampler2D tNz;vec4 nz(vec2 p){return texture(tNz,p);}`;
INC.wet = `uniform sampler2D tOM;
float rainOcc(vec3 p){vec3 q=vec3((p.xz-uOcc.xy)*uOcc.z+.5,p.y);if(any(greaterThan(abs(q.xy-.5),vec2(.49))))return 1.;return smoothstep(-.6,-.1,p.y+uCam.y-textureLod(tOM,q.xy,0.).r);}
float ripple(vec2 p,out vec2 g){g=vec2(0);float s=0.;for(int i=0;i<2;i++){vec2 q=p*(3.+float(i)*1.7)+float(i)*7.3,c=floor(q),f=fract(q)-.5;float h=hf(c+float(i)*31.),t=fract(uTime*(1.1+h*.5)+h);vec2 o=(vec2(hf(c+3.1),hf(c+7.7))-.5)*.5;f-=o;float d=length(f),w=sin(31.*(d-t*.45))*smoothstep(.09,0.,abs(d-t*.45))*(1.-t);g+=f/(d+1e-3)*w;s+=w;}return s;}
// a albedo, r kasar, n normal, w posisi dunia, up normal geometri y, ex paparan hujan 0..1, po keropos 0..1
float gPd=0.; // genangan di titik ini
void wetS(inout vec3 a,inout float r,inout vec3 n,vec3 w,float up,float ex,float po){float k=uWet.x*ex;if(k<=.001)return;vec4 z=nz(w.xz*.021);float pd=0.;if(up>.993){float h=z.r*.65+nz(w.xz*.0067).g*.35;pd=smoothstep(.62-.2*uWet.z,.68-.2*uWet.z,h)*sat(uWet.z*3.)*ex*smoothstep(.9945,.9985,up);}
 a*=mix(1.,mix(.86,.5,po),k*(.55+.45*z.g));r=mix(r,mix(r*.55,.13,k),k*.85);gPd=pd;if(pd>0.){vec2 g;vec3 q=n;ripple(w.xz,g);r=mix(r,.035,pd);n=normalize(mix(n,vec3(g.x*.22*uWet.y,1.,g.y*.22*uWet.y),pd));a*=mix(1.,.72,pd);}}`;
