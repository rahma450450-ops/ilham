// Fasad gedung (LOD jauh dengan interior mapping), atap, papan nama, decal, kaca, air.
import { gl, INC, Prog, tex, buf, vao, st, sub, mip, setAttrs } from '../gl.js'; import * as M from '../m.js';
const TOP = '#include <frame>\n#include <util>\n';
import { STY, ST } from '../world/sty.js'; export { STY };
const f = v => Number.isInteger(v) ? v + '.' : String(v);
INC.fas = `const vec4 STA[8]=vec4[8](${ST.map(s => `vec4(${s.slice(0, 4).map(f)})`)});const ivec2 STB[8]=ivec2[8](${ST.map(s => `ivec2(${s[4]},${s[5]})`)});
int winT(int sd,int face,int i,int f,int sty,int burn){uint h=hs(sd*8+face,i,f);int u=int(h&255u),v=int((h>>8)&255u),w=int((h>>16)&255u);if(w<STB[sty].x)return 4;if(v<burn)return 5;if(u<24)return 1;if(u<(f==0?90:34))return sty==3||sty==6?1:2;if(u<150&&sty!=3&&sty!=6)return 3;return 0;}`;
const FV = TOP + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=8)in vec4 iA;layout(location=9)in vec4 iB;layout(location=10)in uvec4 iC;layout(location=11)in vec4 iD;layout(location=12)in uint iM;
#ifdef SHD
uniform mat4 uSVP;
#endif
out vec3 vR,vL;flat out vec3 vF;flat out vec4 vA,vB,vD;flat out uvec4 vC;flat out uint vM;
void main(){vA=iA;vB=iB;vC=iC;vD=iD;vM=iM;vF=aN;
#ifdef ROOF
 vec2 h=iB.xy;float o=.55,mn=min(h.x,h.y)+o;bool lx=h.x>=h.y;float lg=max(h.x,h.y)+o,s=iC.z==1u?lg-mn:lg;vec3 e=vec3(aP.x*(h.x+o),0.,aP.z*(h.y+o));if(aP.y>.5)e=lx?vec3(aP.x*s,mn*.56,0.):vec3(0.,mn*.56,aP.z*s);if(aP.y<-.5)e.y=-.16;vL=e+vec3(0,iA.w,0);if(iC.z==0u||iC.z>2u)vL=vec3(0,-50,0);
#else
 vL=vec3(aP.x*iB.x,aP.y*iA.w,aP.z*iB.y);
#endif
 vR=vL+(iA.xyz-uCam.xyz);
#ifdef SHD
 gl_Position=uSVP*vec4(vR,1.);
#else
 gl_Position=uVP*vec4(vR,1.);
#endif
}`;
const HID = `int nf_(){return 1+int((vA.w-vB.w-(vC.z==0u?1.:0.)+.02)/vB.z);}`;
const FS = `#include <geo>
#include <wallS>
#include <fas>
in vec3 vR,vL;flat in vec3 vF;flat in vec4 vA,vB,vD;flat in uvec4 vC;flat in uint vM;${HID}
vec3 room(vec2 p,vec3 v,float b,float H,uint h,out float dep){vec3 iv=1./(abs(v)+1e-4);float dx=(b*.5-p.x*sign(v.x))*iv.x,dy=(v.y>0.?H-.12-p.y:p.y-.02)*iv.y,dz=4.4*iv.z,t=min(dx,min(dy,dz));dep=t*v.z;vec3 q=vec3(p,0)+v*t,c;float a=h1(h,3),b2=h1(h,11);vec3 wl=mix(vec3(.42,.40,.34),mix(vec3(.30,.36,.36),vec3(.40,.30,.25),a),b2);
 if(t==dz){c=wl;float dr=step(abs(q.x-(a-.5)*b*.5),.45)*step(q.y,2.05);c=mix(c,vec3(.10,.065,.04),dr);float pc=step(abs(q.x-(b2-.5)*b*.6),.35)*step(abs(q.y-1.6),.25);c=mix(c,vec3(.2,.13,.1)*a+.04,pc*(1.-dr));}else if(t==dx)c=wl*.8;else c=v.y>0.?vec3(.5):mix(vec3(.16,.11,.07),vec3(.3,.29,.27),b2);
 float f1=step(q.y,.55+.5*b2)*step(abs(q.z-3.4),.9)*step(abs(q.x-(b2-.5)*b*.5),.9);if(t!=dy&&f1>0.)c=mix(vec3(.13,.09,.06),vec3(.09,.12,.15),a);return c*exp(-dep*.55)*.8;}
void main(){vec3 P=vR+uCam.xyz,V=normalize(vR),n=vF;int sty=int(vC.x&15u),fr=int(vC.x>>4),sd=int(vC.w),nf=nf_();float gh=vB.w,fh=vB.z,wear=vD.a;vec3 tn=vD.rgb*vD.rgb*2.;int burn=wear>.8?int((wear-.8)*620.):0;
 if(n.y>.5){ // atap datar dengan tembok pembatas
  if(nf<32&&((vM>>nf)&1u)!=0u)discard;vec2 p=vL.xz,hb=vB.xy-.18,e=abs(p)-hb;vec4 z=nz(P.xz*.0131+.37),y=nz(P.xz*.107);if(max(e.x,e.y)<0.&&vC.z==0u){float t=.95/max(-V.y,.03);vec2 q=p+V.xz*t,k=abs(q)-hb;if(max(k.x,k.y)>0.){vec2 s=(hb*sign(V.xz)-p)/V.xz;bool sx=s.x<s.y;n=sx?vec3(-sign(V.x),0,0):vec3(0,0,-sign(V.z));gOut(tn*.32*(.6+.5*y.r),.6,n,.92,0.);return;}
   vec2 w=q+vA.xz;y=nz(w*.107);z=nz(w*.0131+.37);vec4 a=texture(tMA,vec3(w/3.2,4.));vec3 c=a.rgb*mix(1.2,2.1,z.r);c=mix(c,vec3(.02,.022,.016),smoothstep(.55,.85,z.g)*.7);float r=mix(.9,.6,y.g);vec3 N=n;wetS(c,r,N,P,1.,uWet.x>0.?rainOcc(vR):0.,.8);gOut(c,.85,N,r,0.);return;}
  gOut(tn*.36*(.7+.4*y.r),1.,n,.9,0.);return;}
 vec3 T=vec3(n.z,0,-n.x);float hw=abs(T.x)*vB.x+abs(T.z)*vB.y,W=2.*hw,qx=dot(vL,T)+hw,qy=vL.y;int face=n.z>.5?0:n.x>.5?1:n.z<-.5?2:3,f=qy<gh?0:1+int((qy-gh)/fh);
 if(f<32&&((vM>>f)&1u)!=0u)discard;
 vec2 q=vec2(dot(P,T),P.y),uv=vec2(q.x,-q.y)/uTile[vC.y];float L=float(vC.y),r,cl=0.,ao=1.;vec4 a=texture(tMA,vec3(uv,L)),m=texture(tMN,vec3(uv,L)),z=nz(q*.0131+.37),y=nz(q*.107);vec3 c=a.rgb;r=m.b;vec2 x=m.xy*2.-1.;wallS(c,r,x,q,z,y,tn,min(wear,.8),true);
 float FH=f==0?gh:fh,fy=f==0?qy:(qy-gh)-float(f-1)*fh;vec4 S=STA[sty];int nb=max(1,int(floor(W/S.x+.5)));float b=W/float(nb);int i=clamp(int(qx/b),0,nb-1);float xx=qx-(float(i)+.5)*b,fw=max(fwidth(qx),fwidth(qy)),dt=1.-
#ifdef FWD
smoothstep(.12,.42,fw);
#else
smoothstep(.34,1.5,fw);
#endif
uint h=hs(sd*8+face,i,f);
 vec3 N=normalize(T*x.x+vec3(0,1,0)*x.y+n*sqrt(max(.04,1.-dot(x,x))));
 if(f<nf){int w=winT(sd,face,i,f,sty,burn);if(((face^fr)&1)==1&&(sty==1||(sty==4&&!(nb%2==1&&i==nb/2))))w=4;int gt=f==0?STB[sty].y:0;vec4 rc=vec4(-S.y*.5,S.z,S.y*.5,min(S.w,FH-.25));bool door=f==0&&face==fr&&i==nb/2,shop=false;if(sty==2&&f>0&&(face==fr||face==((fr+2)&3))&&(i&1)==1&&w!=4)rc.y=.08;
  if(gt==1){if(face==fr){shop=true;rc=vec4(-b*.5+.22,0.,b*.5-.22,FH-.75);}}else if(gt==2&&face==fr){rc=vec4(-b*.5+.12,.1,b*.5-.12,FH-.6);if(w>1)w=w==4?4:1;}else if(gt==3&&f==0){if(face==fr&&(i&1)==0){shop=true;rc=vec4(-2.,0.,2.,4.);}}
  if(door&&!shop){rc=vec4(-.95,0.,.95,2.4);w=6;}if(shop)w=7;
  // garis pelat lantai
  float bd=smoothstep(.15,.13,fy)*float(f>0&&sty!=0&&sty!=5);c=mix(c,vec3(.30,.29,.27)*(.6+.6*y.r),bd*.7);ao*=1.-.35*smoothstep(.0,.35,FH-fy)*smoothstep(.45,.0,FH-fy)*float(sty!=0);
  // lelehan di bawah ambang dan jelaga
  if(w!=4&&fy<rc.y&&abs(xx)<rc.z+.05){float s=nz(vec2(q.x*1.1,q.y*.04)).a;c*=1.-.5*smoothstep(.35,.9,s)*wear*smoothstep(0.,rc.y,fy);}
  if(w==5){float s=smoothstep(rc.w-.2,rc.w+.1,fy)*smoothstep(.75,.0,abs(xx)/(b*.55));c=mix(c,vec3(.012),s*(.6+.4*y.r));r=mix(r,.97,s);}if(f>0&&winT(sd,face,i,f-1,sty,burn)==5){float s=smoothstep(1.5,-.2,fy)*smoothstep(.7,.1,abs(xx)/(b*.5));c=mix(c,vec3(.014),s*(.55+.4*y.r));}
  if(w!=4&&dt>0.&&xx>rc.x&&xx<rc.z&&fy>rc.y&&fy<rc.w){vec3 v=vec3(dot(V,T),V.y,dot(V,-n));float D=.13;vec2 p=vec2(xx,fy),p1=p+v.xy/max(v.z,.06)*D*dt;
   if(p1.x<rc.x||p1.x>rc.z||p1.y<rc.y||p1.y>rc.w){bool sx=p1.x<rc.x||p1.x>rc.z;N=sx?T*-sign(v.x):vec3(0,-sign(v.y),0);c=tn*.30*(.7+.4*y.r);r=.92;ao=.65;}
   else{vec2 g=min(p1-rc.xy,rc.zw-p1);float d=min(g.x,g.y),dep=0.;vec3 al=mix(vec3(.30,.31,.32),mix(vec3(.10,.06,.035),vec3(.5,.49,.46),step(.5,h1(uint(sd)*977u,0))),step(.35,h1(uint(sd)*977u,8)));bool fm=d<.05||(w!=6&&!shop&&abs(p1.x)<.022)||(sty==3&&abs(p1.y-1.1)<.02);x=vec2(0);N=n;ao=.75;
    if(shop){float op=h1(h,5)<.28?.4+h1(h,14)*1.8:(gt==3?.0:.0);if(p1.y<op){c=room(p1,v,b,FH,h,dep)*.7;r=.9;ao=.5;}else{vec2 u=vec2(p1.x,-p1.y)/2.4;vec4 sa=texture(tMA,vec3(u,10.)),sm=texture(tMN,vec3(u,10.));float hc=h1(h,20);vec3 st=hc<.3?vec3(1.):hc<.5?vec3(.5,.75,1.1):hc<.7?vec3(.6,.95,.7):hc<.85?vec3(1.2,.75,.5):vec3(.8);c=sa.rgb*st*mix(.8,1.15,z.r);c=mix(c,vec3(.12,.055,.025),smoothstep(.62,.8,y.r*.6+z.g*.5)*.8);r=sm.b;x=sm.xy*2.-1.;N=normalize(T*x.x+vec3(0,1,0)*x.y+n*sqrt(max(.04,1.-dot(x,x))));if(d<.05)c*=.6;}}
    else if(w==2&&!fm){vec2 u=vec2(p1.x,-p1.y)*vec2(.5,.5);float pk=p1.y*4.6+h1(h,6)*3.,id=floor(pk),gp=abs(fract(pk)-.5);float tl=(h1(hs(int(h&65535u),int(id),7),4)-.5)*.12;if(gp>.46||h1(hs(int(h&65535u),int(id),3),2)<.12){c=room(p1,v,b,FH,h,dep)*.35;r=.9;}else{c=texture(tMA,vec3(u.yx+id*.31+tl*p1.x,27.)).rgb*1.1;r=.8;N=normalize(n+vec3(0,(fract(pk)-.5)*.3,0));}}
    else if(fm&&w!=5){c=al*(.7+.4*y.r);r=.5;}
    else if(w==6){vec2 u=vec2(p1.x,-p1.y)/1.6;bool gl=sty>=2;if(gl){c=room(p1,v,b,FH,h,dep)*.6;r=.08;}else{c=texture(tMA,vec3(u.yx,30.)).rgb*vec3(.55,.42,.35);r=.5;float pn=step(abs(abs(p1.x)-.45),.30)*step(abs(fract(p1.y*.9)-.5),.4);c*=1.-.25*pn;if(abs(p1.x)<.012)c*=.2;}}
    else{c=room(p1,v,b,FH,h,dep);bool br=w==1||w==5;float gd=smoothstep(.4,.95,y.g*.6+z.g*.5);if(w==5){c*=.08;r=.95;}
     else if(w==3){float k=h1(h,21),o=(.15+.8*k)*(rc.z-rc.x)*.5,ax=abs(p1.x);if(ax>o*step(.25,k)){float fo=sin(ax*38.+h1(h,2)*6.)*.5+.5;vec3 cc=mix(vec3(.42,.38,.30),mix(vec3(.12,.2,.25),vec3(.38,.13,.10),h1(h,9)),step(.55,h1(h,17)));c=cc*(.35+.4*fo);}c*=.8;r=.07;}
     else{c*=.75;r=.055;}
     if(br&&w!=5){float ck=nz(p1*.33+h1(h,3)).b*.6+length(p1-mix(rc.xy,rc.zw,vec2(.5,.55)))*.55;if(ck<.52){r=.95;}else r=.06;}
     if(r<.1){float t1=(h1(h,12)-.5)*.035,t2=(h1(h,18)-.5)*.03;N=normalize(n+T*t1+vec3(0,t2,0));c=mix(c,vec3(.13,.12,.10),gd*.35*wear);r=mix(r,.35,gd*.5);}
     if(uSky.w>.4&&(h&1023u)<5u&&f>0){gEmit(vec3(1.,.55,.22)*(.25+.5*c)*(1.6+.4*sin(uTime*7.+float(h&63u))),n);return;}}
    // jauh: rata-rata
    }}
  if(dt<1.){float ar=(rc.z-rc.x)*(rc.w-rc.y)/(b*FH);vec3 wa=a.rgb;wa=tn*vec3(lum(texture(tMA,vec3(uv,L),6.).rgb))*mix(.8,1.12,z.r);if(w!=4||true){vec3 av=mix(wa,vec3(.03,.033,.036),ar*.8);c=mix(av,c,dt);r=mix(.6,r,dt);N=normalize(mix(n,N,dt));}}
 }
 float r0=r;wetS(c,r,N,P,0.,uWet.x>0.?1.:0.,.6);r=max(r,min(r0,.44));gOut(c,ao,N,r,cl);}`;
const RF = `#include <geo>
#include <wallS>
in vec3 vR,vL;flat in vec3 vF;flat in vec4 vA,vB,vD;flat in uvec4 vC;flat in uint vM;
void main(){vec3 P=vR+uCam.xyz,n=normalize(cross(dFdx(vR),dFdy(vR)));if(dot(n,vR)>0.)n=-n;vec4 z=nz(P.xz*.0131+.37),y=nz(P.xz*.107);if(n.y<.2){vec3 c=n.y<-.5?vec3(.20,.17,.13):vD.rgb*vD.rgb*.6;gOut(c*(.7+.4*y.r),n.y<-.5?.5:1.,n,.9,0.);return;}
 vec3 T=normalize(vec3(n.z,0,-n.x)+1e-5),B=cross(n,T);bool tl=(vC.w&3u)!=0u;float L=tl?11.:9.;vec2 uv=vec2(dot(P,T),-dot(P,B))/uTile[int(L)];vec4 a=texture(tMA,vec3(uv,L)),m=texture(tMN,vec3(uv,L));vec2 x=m.xy*2.-1.;vec3 c=a.rgb;float r=m.b;uint h=hs(int(vC.w),3,7);
 if(tl)c=mix(c,vec3(lum(c))*2.*mix(vec3(.36,.13,.07),mix(vec3(.22,.17,.15),vec3(.13,.2,.18),h1(h,4)),step(.55,h1(h,12))),.55);else c*=mix(vec3(1.),vec3(.5,.7,.85),step(.6,h1(h,4)));c*=mix(.7,1.15,z.r);c=mix(c,vec3(.03,.035,.018),smoothstep(.52,.85,z.g+y.r*.15)*.7);if(!tl)c=mix(c,vec3(.13,.055,.025),smoothstep(.5,.75,y.g*.6+z.g*.45)*.8);
 vec3 N=normalize(T*x.x+B*x.y+n*sqrt(max(.04,1.-dot(x,x))));wetS(c,r,N,P,n.y*.8,uWet.x>0.?1.:0.,.8);gOut(c,1.,N,r,0.);}`;
const SHF = `in vec3 vR,vL;flat in vec3 vF;flat in vec4 vA,vB,vD;flat in uvec4 vC;flat in uint vM;${HID}void main(){if(vM!=0u){int f=vF.y>.5?nf_():(vL.y<vB.w?0:1+int((vL.y-vB.w)/vB.z));if(f<32&&((vM>>f)&1u)!=0u)discard;}}`;
export const FB = 48; // byte per gedung
export class Facade {
  constructor(r, C) { this.r = r; this.C = C; this.pg = new Prog('fasad', FV, FS); this.ps = new Prog('fasad-s', FV, SHF, { SHD: 1 }); const TF = SHF.replace('void main(){', 'uniform float uCy;out vec4 o;void main(){o=vec4(vR.y+uCy,0,0,1);'); this.pt = new Prog('fasad-atas', FV, TF, { SHD: 1 }); this.prt = new Prog('atap-atas', FV, 'in vec3 vR;uniform float uCy;out vec4 o;void main(){o=vec4(vR.y+uCy,0,0,1);}', { ROOF: 1, SHD: 1 }); this.pr = new Prog('atap', FV, RF, { ROOF: 1 }); this.prs = new Prog('atap-s', FV, 'void main(){}', { ROOF: 1, SHD: 1 });
    const P = [], N = [], I = []; for (const [n, u, v] of [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]]) { const k = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(n[0] + u[0] * a + v[0] * b, (n[1] + u[1] * a + v[1] * b) * 0.5 + 0.5, n[2] + u[2] * a + v[2] * b); N.push(...n); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    // atap: e = garis tritisan (y 0), r = bubungan (y 1), b = lis bawah (y -1)
    const R = [], q = (...v) => { for (const i of [0, 1, 2, 0, 2, 3]) R.push(...v[i]); }, e = (x, z) => [x, 0, z], rg = (x, z) => [x, 1, z], lo = (x, z) => [x, -1, z]; q(e(-1, 1), e(1, 1), rg(1, 1), rg(-1, 1)); q(e(1, -1), e(-1, -1), rg(-1, -1), rg(1, -1)); q(e(1, 1), e(1, -1), rg(1, -1), rg(1, 1)); q(e(-1, -1), e(-1, 1), rg(-1, 1), rg(-1, -1)); q(lo(-1, -1), lo(1, -1), lo(1, 1), lo(-1, 1)); q(lo(-1, 1), lo(1, 1), e(1, 1), e(-1, 1)); q(lo(1, -1), lo(-1, -1), e(-1, -1), e(1, -1)); q(lo(1, 1), lo(1, -1), e(1, -1), e(1, 1)); q(lo(-1, -1), lo(-1, 1), e(-1, 1), e(-1, -1));
    this.cap = 24576; /* harus di atas jumlah gedung (23.385) */ this.u = new Uint8Array(this.cap * FB); this.b = buf(this.u, gl.DYNAMIC_DRAW); const at = [[8, this.b, 4, gl.FLOAT, { s: FB, d: 1 }], [9, this.b, 4, gl.FLOAT, { s: FB, o: 16, d: 1 }], [10, this.b, 4, gl.UNSIGNED_BYTE, { s: FB, o: 32, i: 1, d: 1 }], [11, this.b, 4, gl.UNSIGNED_BYTE, { s: FB, o: 36, n: 1, d: 1 }], [12, this.b, 1, gl.UNSIGNED_INT, { s: FB, o: 40, i: 1, d: 1 }]];
    // atap punya penyangga sendiri: hanya gedung beratap miring (lihat pak())
    this.ur = new Uint8Array(this.cap * FB); this.br = buf(this.ur, gl.DYNAMIC_DRAW); const ar = at.map(([l, , ...r]) => [l, this.br, ...r]); this.atr = o => ar.map(([l, b, n, t, q]) => [l, b, n, t, { ...q, o: (q.o || 0) + o }]);
    this.va = vao([[0, buf(new Float32Array(P)), 3, gl.FLOAT], [1, buf(new Float32Array(N)), 3, gl.FLOAT], ...at], buf(new Uint16Array(I), undefined, gl.ELEMENT_ARRAY_BUFFER)); this.rn = R.length / 3; this.rs = 24; /* 24 titik pertama = lereng dan tebeng, tanpa lis dan sisi bawah */ this.vr = vao([[0, buf(new Float32Array(R)), 3, gl.FLOAT], ...ar]); this.G = []; this.V = []; }
  // satu blok gedung: {b aabb, u: Uint8Array(n*FB), n}
  static put(u, i, o) { const f = new Float32Array(u.buffer, u.byteOffset + i * FB, 8), a = i * FB; f[0] = o.x; f[1] = o.y; f[2] = o.z; f[3] = o.h; f[4] = o.hx; f[5] = o.hz; f[6] = o.fh; f[7] = o.gh; u.set([o.sty | (o.fr << 4), o.wl, o.rt || 0, o.seed & 255, ...o.t, o.wear ?? 110], a + 32); }
  mask(g, i, m) { new Uint32Array(g.u.buffer, g.u.byteOffset + i * FB + 40, 1)[0] = m >>> 0; }
  // siapkan blok: gedung harus sudah urut dari yang tertinggi; atap miring disalin ke daftar sendiri dengan urutan sama
  static pak(g) { const n = g.n, f = new Float32Array(g.u.buffer, g.u.byteOffset, n * FB / 4), a = []; g.h = new Float32Array(n); for (let i = 0; i < n; i++) { g.h[i] = f[i * FB / 4 + 3]; const rt = g.u[i * FB + 34]; if (rt === 1 || rt === 2) a.push(i); } g.rf = a.length; g.ur = new Uint8Array(a.length * FB); g.hr = new Float32Array(a.length); a.forEach((i, k) => { g.ur.set(g.u.subarray(i * FB, i * FB + FB), k * FB); g.hr[k] = g.h[i]; }); return g; }
  // R: radius (bayangan). Tanpa R: G-buffer, urut depan ke belakang; q.low menghilangkan gedung pendek yang jauh dan tertutup gedung lain
  fill(pl, R) {
    const c = this.r.cam.p, V = this.V, low = !R && this.r.q.low, dk = c[1] < 8, cnt = (h, n, m) => { if (!m) return n; let a = 0, b = n; while (a < b) { const k = (a + b) >> 1; if (h[k] >= m) a = k + 1; else b = k; } return a; }; V.length = 0; let n = 0, rf = 0, near = 0;
    for (const g of this.G) { const b = g.b, d = Math.hypot(Math.max(b[0] - c[0], 0, c[0] - b[3]), Math.max(b[2] - c[2], 0, c[2] - b[5])); if (d > (R || this.r.q.far || 1e9)) continue; if (!M.inBox(pl, b[0] - c[0], b[1] - c[1], b[2] - c[2], b[3] - c[0], b[4] - c[1], b[5] - c[2])) continue; g.d = d; V.push(g); }
    if (!R) V.sort((a, b) => a.d - b.d); for (const g of V) { const m = low ? g.d > (dk ? 1800 : 3000) * low ? 16 : g.d > (dk ? 900 : 1800) * low ? 9 : 0 : 0, k = cnt(g.h, g.n, m), kr = cnt(g.hr, g.rf, m); if (n + k > this.cap) break; if (k) this.u.set(k === g.n ? g.u : g.u.subarray(0, k * FB), n * FB); if (kr) this.ur.set(kr === g.rf ? g.ur : g.ur.subarray(0, kr * FB), rf * FB); n += k; rf += kr; if (g.d < 130) near = rf; }
    if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, this.u.subarray(0, n * FB), gl.DYNAMIC_DRAW); } if (rf) { gl.bindBuffer(gl.ARRAY_BUFFER, this.br); gl.bufferData(gl.ARRAY_BUFFER, this.ur.subarray(0, rf * FB), gl.DYNAMIC_DRAW); } this.rf = rf; this.near = near; return this.n = n;
  }
  walls(p, o) { p.use(o); gl.bindVertexArray(this.va); gl.drawElementsInstanced(gl.TRIANGLES, 30, gl.UNSIGNED_SHORT, 0, this.n); }
  roofs(p, o, full) { if (!this.rf) return; p.use(o); gl.bindVertexArray(this.vr); const k = full ? this.near : 0; if (k) { setAttrs(this.atr(0)); gl.drawArraysInstanced(gl.TRIANGLES, 0, this.rn, k); } if (this.rf > k) { setAttrs(this.atr(k * FB)); gl.drawArraysInstanced(gl.TRIANGLES, 0, this.rs, this.rf - k); } }
  gbuf(VP, pl) { if (!this.fill(pl)) return; this.walls(this.pg, this.C); st.cull(false); this.roofs(this.pr, this.C, 1); st.cull(true); }
  top(VP) { const uCy = this.r.cam.p[1]; if (!this.fill(M.planes(VP), 70)) return; this.walls(this.pt, { uSVP: VP, uCy }); this.roofs(this.prt, { uSVP: VP, uCy }); }
  shadow(VP, pl, i, R) { if (!this.fill(pl, i === 9 ? 45 : R * 2.4)) return; this.walls(this.ps, { uSVP: VP }); this.roofs(this.prs, { uSVP: VP }); }
}
// ---- papan nama/poster: persegi bertekstur dari atlas kanvas ----
const GV = TOP + `layout(location=8)in vec4 iP;layout(location=9)in vec4 iS;layout(location=10)in vec4 iU;out vec3 vR,vN;out vec2 vU;out vec4 vE;out vec2 vL;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float s=sin(iP.w),k=cos(iP.w);vec3 T=vec3(k,0,-s),N=vec3(s,0,k);vR=iP.xyz-uCam.xyz+T*c.x*iS.x+vec3(0,c.y*iS.y,0);vN=N;vL=c;vU=mix(iU.xy,iU.zw,vec2(c.x,-c.y)*.5+.5);vE=iS;gl_Position=uVP*vec4(vR,1.);}`;
const GF = `#include <geo>
uniform sampler2D tSg;in vec3 vR,vN;in vec2 vU,vL;in vec4 vE;void main(){vec4 a=texture(tSg,vU);if(a.a<.45)discard;vec3 P=vR+uCam.xyz,n=normalize(vN);vec4 y=nz(vec2(P.x+P.z,P.y)*.23),z=nz(vec2(P.x+P.z,P.y)*.9);vec3 c=a.rgb;float r=.45,w=vE.w;c*=1.-.5*w*smoothstep(.4,.9,y.g);c=mix(c,vec3(.10,.05,.025),smoothstep(.62,.8,y.r*.6+z.g*.4)*w*.8);r=mix(r,.9,w*y.g);if(vE.z>0.&&uSky.w>.3){gEmit(c*vE.z*4.,n);return;}wetS(c,r,n,P,0.,uWet.x>0.?1.:0.,.4);gOut(c,1.,n,r,0.);}`;
export class Signs { constructor(r, C, atlas) { this.r = r; this.C = C; this.T = atlas; this.G = new Set(); this.p = new Prog('papan', GV, GF); this.f = new Float32Array(3000 * 12); this.b = buf(this.f, gl.DYNAMIC_DRAW); this.v = vao([8, 9, 10].map((l, i) => [l, this.b, 4, gl.FLOAT, { s: 48, o: i * 16, d: 1 }])); }
  // {b, far, f: Float32Array n*12: x,y,z,yaw, hw,hh,terang,kotor, u0,v0,u1,v1}
  gbuf(VP, pl) { const c = this.r.cam.p; let n = 0; for (const g of this.G) { const b = g.b, d = Math.hypot(Math.max(b[0] - c[0], 0, c[0] - b[3]), Math.max(b[2] - c[2], 0, c[2] - b[5])); if (d > (g.far || 220) * this.r.q.dist || !g.f.length || n + g.f.length > this.f.length || !M.inBox(pl, b[0] - c[0], b[1] - c[1], b[2] - c[2], b[3] - c[0], b[4] - c[1], b[5] - c[2])) continue; this.f.set(g.f, n); n += g.f.length; } if (!n) return; gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, this.f.subarray(0, n), gl.DYNAMIC_DRAW); st.cull(false); this.p.use({ ...this.C, tSg: this.T }); gl.bindVertexArray(this.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n / 12); st.cull(true); } }
// ---- decal kotak ----
const DV = TOP + `layout(location=0)in vec3 aP;layout(location=8)in vec4 iP;layout(location=9)in vec4 iQ;layout(location=10)in vec4 iS;layout(location=11)in vec4 iU;layout(location=12)in vec4 iC;flat out vec3 vO;flat out vec4 vQ,vS,vW,vC;vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}void main(){vO=iP.xyz-uCam.xyz;vQ=iQ;vS=iS;vW=iU;vC=iC;gl_Position=uVP*vec4(vO+qr(iQ,aP*iS.xyz),1.);}`;
const DF = `#include <frame>
#include <util>
#include <depth>
uniform sampler2D tD,tDc;uniform float uPs;flat in vec3 vO;flat in vec4 vQ,vS,vW,vC;out vec4 o;vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);float d=texelFetch(tD,ip,0).r;if(d>=1.||isVM(d))discard;vec2 uv=gl_FragCoord.xy*uRes.zw;vec3 p=relPos(uv,d),l=qr(vec4(-vQ.xyz,vQ.w),p-vO)/vS.xyz;if(any(greaterThan(abs(l),vec3(1))))discard;vec3 e1=relPos(uv+vec2(uRes.z,0),texelFetch(tD,ip+ivec2(1,0),0).r)-p,e2=relPos(uv+vec2(0,uRes.w),texelFetch(tD,ip+ivec2(0,1),0).r)-p;float fn=abs(dot(normalize(cross(e1,e2)),qr(vQ,vec3(0,0,1))));
 vec2 u=mix(vW.xy,vW.zw,vec2(l.x,-l.y)*.5+.5);vec4 t=textureLod(tDc,u,clamp(log2(length(p)*uRes.w*2./(vS.y*2.)*256.),0.,5.));float a=t.a*vC.a*smoothstep(1.,.55,abs(l.z))*smoothstep(.15,.45,fn);if(a<.02)discard;if(uPs<.5)o=vec4(sqrt(t.rgb*vC.rgb),a);else o=vec4(0,0,vS.w,a);}`;
// perender HP: decal = persegi tipis di atas permukaan, langsung diterangi
const DVL = TOP + `layout(location=8)in vec4 iP;layout(location=9)in vec4 iQ;layout(location=10)in vec4 iS;layout(location=11)in vec4 iU;layout(location=12)in vec4 iC;out vec3 vR;out vec2 vU;flat out vec3 vN;flat out vec4 vS,vC;vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 p=iP.xyz-uCam.xyz+qr(iQ,vec3(c*iS.xy,0));vR=p;vU=mix(iU.xy,iU.zw,vec2(c.x,-c.y)*.5+.5);vN=qr(iQ,vec3(0,0,1));vS=iS;vC=iC;float l=length(p);gl_Position=uVP*vec4(p*(1.-min(.03,.02/l+.0012)),1.);}`;
const DFL = `#include <geo>
uniform sampler2D tDc;in vec3 vR;in vec2 vU;flat in vec3 vN;flat in vec4 vS,vC;void main(){vec4 t=textureLod(tDc,vU,clamp(log2(length(vR)*uRes.w*2./(vS.y*2.)*256.),0.,5.));float a=t.a*vC.a;if(a<.03)discard;vec3 n=normalize(vN);if(dot(n,vR)>0.)n=-n;gOut(t.rgb*vC.rgb,1.,n,mix(.8,vS.w,.7),0.);oC_.a=a;}`;
export class Decals { constructor(r, atlas, n = 700) { this.r = r; this.T = atlas; this.n = n; this.i = 0; this.c = 0; this.f = new Float32Array(n * 20); this.b = buf(this.f, gl.DYNAMIC_DRAW); this.p = r.q.fwd ? new Prog('decal', DVL, DFL) : new Prog('decal', DV, DF); const P = new Float32Array([-1, -1, -1, 1, -1, -1, 1, 1, -1, -1, 1, -1, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1]), I = new Uint16Array([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 6, 2, 3, 7, 6, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5]); this.v = vao([[0, buf(P), 3, gl.FLOAT], ...[8, 9, 10, 11, 12].map((l, i) => [l, this.b, 4, gl.FLOAT, { s: 80, o: i * 16, d: 1 }])], buf(I, undefined, gl.ELEMENT_ARRAY_BUFFER)); this.keep = new Set(); this.tmp = new Float32Array(1400 * 20); }
  // tempel di titik p dengan normal n; s = [hx,hy,hz], uv, warna, kasar, alfa
  static make(p, n, s, uv, c, rough, a, spin = 0) { const z = M.mul(n, 1), u = Math.abs(z[1]) > 0.9 ? [Math.sin(spin), 0, Math.cos(spin)] : [0, 1, 0], x = M.norm(M.cross(u, z)), y = M.cross(z, x), m = [x, y, z], t = m[0][0] + m[1][1] + m[2][2]; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m[1][2] - m[2][1]) / s, (m[2][0] - m[0][2]) / s, (m[0][1] - m[1][0]) / s, s / 4]; } else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) { const s = Math.sqrt(1 + m[0][0] - m[1][1] - m[2][2]) * 2; q = [s / 4, (m[0][1] + m[1][0]) / s, (m[2][0] + m[0][2]) / s, (m[1][2] - m[2][1]) / s]; } else if (m[1][1] > m[2][2]) { const s = Math.sqrt(1 + m[1][1] - m[0][0] - m[2][2]) * 2; q = [(m[0][1] + m[1][0]) / s, s / 4, (m[1][2] + m[2][1]) / s, (m[2][0] - m[0][2]) / s]; } else { const s = Math.sqrt(1 + m[2][2] - m[0][0] - m[1][1]) * 2; q = [(m[2][0] + m[0][2]) / s, (m[1][2] + m[2][1]) / s, s / 4, (m[0][1] - m[1][0]) / s]; }
    return [...p, 0, ...q, ...s, rough, ...uv, ...c, a]; }
  add(...a) { this.f.set(Decals.make(...a), this.i * 20); this.i = (this.i + 1) % this.n; this.c = Math.min(this.n, this.c + 1); }
  clear() { this.c = this.i = 0; }
  tempel(U) { const n = this.pilih(); if (!n) return; st.cull(false); st.blend(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(this.v); this.p.use({ ...U, tDc: this.T }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); st.blend(); }
  pilih() { const pl = this.r.pl, c = this.r.cam.p, t = this.tmp; let n = 0; const put = (f, k, R) => { for (let i = 0; i < k; i++) { const o = i * 20, x = f[o] - c[0], y = f[o + 1] - c[1], z = f[o + 2] - c[2], r = Math.hypot(f[o + 8], f[o + 9]); if (n >= 1400 || x * x + y * y + z * z > R * R || !M.inSph(pl, x, y, z, r)) continue; t.set(f.subarray(o, o + 20), n * 20); n++; } }; const jr = this.r.q.hemat ? 0.62 : 1; put(this.f, this.c, 60 * jr); for (const g of this.keep) put(g.f, g.f.length / 20, 55 * jr); if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, t.subarray(0, n * 20), gl.DYNAMIC_DRAW); } return n; }
  decal(fA, fN, U) { const n = this.pilih(); if (!n) return; st.cull(gl.FRONT); st.blend(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(this.v); const go = (F, ps) => { gl.bindFramebuffer(gl.FRAMEBUFFER, F.f); this.p.use({ tD: U.tD, tDc: this.T, uPs: ps }); gl.drawElementsInstanced(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0, n); }; gl.colorMask(true, true, true, false); go(fA, 0); gl.colorMask(false, false, true, false); go(fN, 1); gl.colorMask(true, true, true, true); st.blend(); st.cull(false); } }
// ---- kaca jendela (transparan) ----
const KV = TOP + `layout(location=8)in vec4 iP;layout(location=9)in vec4 iS;out vec3 vR;flat out vec3 vN;out vec2 vL;flat out vec4 vS;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float s=sin(iP.w),k=cos(iP.w);vec3 T=vec3(k,0,-s);vN=vec3(s,0,k);vR=iP.xyz-uCam.xyz+T*c.x*iS.x+vec3(0,c.y*iS.y,0);vL=c*iS.xy;vS=iS;gl_Position=uVP*vec4(vR,1.);}`;
const KF = `#include <frame>
#include <util>
#include <nz>
#include <sky>
#include <shadow>
#include <csh>
#include <brdf>
#include <fogf>
uniform vec4 uFLC;in vec3 vR;flat in vec3 vN;in vec2 vL;flat in vec4 vS;out vec4 o;void main(){vec3 V=normalize(vR),n=vN;if(dot(n,V)>0.)n=-n;vec3 P=vR+uCam.xyz;vec2 q=vec2(P.x+P.z,P.y);vec4 y=nz(q*.31),z=nz(q*.071);float cr=0.;if(vS.z>.5){float k=nz(vL*.33+vS.w).b,d=k*.55+length(vL-vec2(0,.08))/max(vS.x,vS.y)*.62;if(d<.5)discard;cr=smoothstep(.56,.5,d)+smoothstep(.05,.0,k)*.35;}
 float nv=sat(-dot(n,V)),F=.04+.96*pow(1.-nv,5.);vec3 rf=env(reflect(V,n),.5);float dt=smoothstep(.35,1.,y.g*.6+z.g*.55)*.30+.02+cr*.4,sh=sunS(vR,n,.5,4)*cloudSh(vR);vec3 L=env(n,5.)*.5+uSunC.rgb*sh*(max(dot(n,uSun.xyz),0.)+.25*pow(max(0.,dot(V,uSun.xyz)),8.));if(uFLP.w>0.){float d2,k=flCone(vR,d2);L+=uFLC.rgb*k*sat(-dot(n,-normalize(uFLP.xyz-vR)))/max(d2,.1);rf+=uFLC.rgb*k*pow(max(0.,dot(reflect(V,n),normalize(uFLP.xyz-vR))),200.)*3.;}
 vec3 c=rf*F*.9+L*vec3(.30,.29,.26)*dt+spec(n,-V,uSun.xyz,vec3(.04),.06)*uSunC.rgb*sh*max(dot(n,uSun.xyz),0.);float a=sat(F+dt+.04);vec4 fg=fogF(V,length(vR));o=vec4(c*fg.a+fg.rgb*a,a);
#ifdef FWD
 o=toneA(o);
#endif
}`;
export class Glass { constructor(r) { this.r = r; this.G = new Set(); this.p = new Prog('kaca', KV, KF); this.f = new Float32Array(3000 * 8); this.b = buf(this.f, gl.DYNAMIC_DRAW); this.v = vao([8, 9].map((l, i) => [l, this.b, 4, gl.FLOAT, { s: 32, o: i * 16, d: 1 }])); }
  // {b, f: x,y,z,yaw, hw,hh,pecah,acak}
  fwd(r, U) { const c = r.cam.p, pl = r.pl, t = this.f; let n = 0; for (const g of this.G) { const b = g.b; if (!M.inBox(pl, b[0] - c[0], b[1] - c[1], b[2] - c[2], b[3] - c[0], b[4] - c[1], b[5] - c[2]) || n * 8 + g.f.length > t.length) continue; t.set(g.f, n * 8); n += g.f.length / 8; } if (!n) return; gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, t.subarray(0, n * 8), gl.DYNAMIC_DRAW); bindC(r); st.depth(true, false); st.cull(false); st.blend(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthRange(0.04, 1); this.p.use({ ...U, tD: undefined }); gl.bindVertexArray(this.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.depthRange(0, 1); } }
const bindC = r => { gl.bindFramebuffer(gl.FRAMEBUFFER, r.fC.f); gl.viewport(0, 0, r.W, r.H); };
// ---- air: sungai/laut ----
const AF = `#include <geo>
in vec3 vR;void main(){vec3 P=vR+uCam.xyz;vec2 w=P.xz;float t=uTime,d=length(vR),f=1./(1.+d*.012);vec2 g=vec2(0);float a=1.;mat2 R=mat2(.8,.6,-.6,.8);vec2 q=w*.031;for(int i=0;i<4;i++){vec2 s=q+vec2(t*.011,t*.007)*(1.+float(i)*.6);float e=.004;float h=nz(s).g;g+=vec2(nz(s+vec2(e,0)).g-h,nz(s+vec2(0,e)).g-h)*a;q=R*q*2.1;a*=.62;}vec3 n=normalize(vec3(-g.x*1.5*f,1.,-g.y*1.5*f));float r=mix(.05,.2,sat(d*.0012));vec3 c=mix(vec3(.018,.030,.026),vec3(.050,.044,.026),nz(w*.0011).r);gOut(c,1.,n,r,0.);}`;
export class Water { constructor(r, C, rects) { this.r = r; this.C = C; this.p = new Prog('air', TOP + `layout(location=0)in vec3 aP;out vec3 vR;void main(){vR=aP-uCam.xyz;gl_Position=uVP*vec4(vR,1.);}`, AF); const P = []; for (const [x0, z0, x1, z1, y] of rects) for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) P.push(x, y, z); this.n = P.length / 3; this.v = vao([[0, buf(new Float32Array(P)), 3, gl.FLOAT]]); } gbuf() { if (!this.n) return; this.p.use(this.C); st.cull(false); gl.bindVertexArray(this.v); gl.drawArrays(gl.TRIANGLES, 0, this.n); st.cull(true); } }
