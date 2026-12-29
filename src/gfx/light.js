// Pass pencahayaan layar: half-G, GTAO, GI ray trace, pantulan ray trace, volumetrik, deferred.
import { INC } from '../gl.js';
const H = '#include <frame>\n#include <util>\n#include <depth>\n';
INC.fogf = `vec4 fogF(vec3 rd,float L){float ds=min(L,30000.),k=uFog2.x*.35,dy=rd.y*ds,h=exp(-max(uCam.y,0.)*k)*(abs(dy*k)>1e-3?(1.-exp(-dy*k))/(dy*k):1.),T=exp(-uFog.x*ds*min(h,4.));vec3 hz=skyLUT(vec3(rd.x,max(rd.y,.015),rd.z))+uSunC.rgb*(pow(max(0.,dot(rd,uSun.xyz)),12.)*.10)*uFog.y;if(uAmb.w>0.)hz=mix(hz,env(vec3(0,1,0),5.)*.92,uAmb.w);return vec4(hz*uFog.z*(1.-T),T);}`;
INC.vpos = `vec3 vpos(vec2 uv,float z){return vec3((uv*2.-1.-uJit.zw)*vec2(1./uP[0][0],1./uP[1][1])*z,-z);}vec2 huv(ivec2 p){return (vec2(p)*2.+.5)*uRes.zw;}`;
export const HALF = H + `uniform sampler2D tD,tN;out vec4 o;void main(){ivec2 p=min(ivec2(gl_FragCoord.xy)*2,ivec2(uRes.xy)-1);float d=texelFetch(tD,p,0).r;if(d>=1.){o=vec4(6e4,.5,1.,1.);return;}vec4 n=texelFetch(tN,p,0);o=vec4(linZ(d),n.xy,n.z);}`;
export const GTAO = H + `#include <bn>
#include <vpos>
uniform sampler2D tG;out vec4 o;void main(){ivec2 ip=ivec2(gl_FragCoord.xy);vec4 g=texelFetch(tG,ip,0);if(g.x>5e4){o=vec4(1);return;}vec2 hs=uRes.xy*.5,uv=huv(ip);vec3 P=vpos(uv,g.x),N=normalize(mat3(uV)*octD(g.yz)),V=normalize(-P);const float R=.6;float rp=clamp(R/g.x*uP[1][1]*.5*hs.y,3.,56.);vec4 b=bn(ip,3);float vis=0.;
 
#ifdef RINGAN
 const int NS=1;
#else
 const int NS=2;
#endif
 for(int s=0;s<NS;s++){float ph=(float(s)+b.x)*PI/float(NS);vec2 dr=vec2(cos(ph),sin(ph));vec3 D=vec3(dr,0),ax=normalize(cross(D,V)),pn=N-ax*dot(N,ax),oD=D-dot(D,V)*V;float l=length(pn),cn=clamp(dot(pn,V)/max(l,1e-4),-1.,1.),n=sign(dot(oD,pn))*acos(cn);float hc[2];hc[0]=-1.;hc[1]=-1.;
  for(int k=0;k<2;k++){float sg=k==0?1.:-1.;for(int j=0;j<4;j++){float t=(float(j)+b.y)/4.;vec2 of=dr*sg*(1.+t*t*rp);ivec2 sp=ip+ivec2(round(of));if(any(lessThan(sp,ivec2(0)))||any(greaterThanEqual(sp,ivec2(hs))))break;float z=texelFetch(tG,sp,0).x;vec3 S=vpos(huv(sp),z)-P;float d2=dot(S,S),iv=inversesqrt(d2+1e-8),c=dot(S,V)*iv,f=sat(1.6-1.6*sqrt(d2)/R);hc[k]=max(hc[k],mix(-1.,c,f));}}
  float a=n+max(-acos(hc[1])-n,-PI*.5),c=n+min(acos(hc[0])-n,PI*.5);vis+=l*(.5/float(NS))*(-cos(2.*a-n)+cn+2.*a*sin(n)-cos(2.*c-n)+cn+2.*c*sin(n));}
 o=vec4(sat(vis*.5),g.x,0,1);}`;
// penghalus AO 5x5: bobot = jarak ke bidang permukaan titik tengah (r = AO, g = kedalaman)
export const AOB = H + `#include <vpos>
uniform sampler2D tG,tC;out vec4 o;

#ifdef RINGAN
const int K=1;
#else
const int K=2;
#endif
void main(){ivec2 ip=ivec2(gl_FragCoord.xy),hs=ivec2(uRes.xy*.5);vec4 g=texelFetch(tG,ip,0);if(g.x>5e4){o=vec4(1,6e4,1,1);return;}vec3 N=normalize(mat3(uV)*octD(g.yz)),P=vpos(huv(ip),g.x);float dp=dot(P,N)-1e-5,S=0.,W=0.,q=1./(.006*g.x+.004);
 for(int y=-K;y<=K;y++)for(int x=-K;x<=K;x++){ivec2 e=ip+ivec2(x,y);if(any(lessThan(e,ivec2(0)))||any(greaterThanEqual(e,hs)))continue;vec2 a=texelFetch(tC,e,0).rg;float r=dot(vpos(huv(e),1.),N),w=(x==0&&y==0?1.:exp(-min(abs(a.g-dp/(abs(r)<1e-5?-1e-5:r))*q,40.)))*(1.-.09*float(x*x+y*y));S+=a.r*w;W+=w;}
 o=vec4(S/W,g.x,0,1);}`;
// pemantul sinar di layar: maju linear di ruang layar pada kedalaman separuh
INC.ssr = `uniform sampler2D tG,tPG,tPC;
bool ssm(vec3 p,vec3 d,float md,int N,float j,bool ref,out vec3 hp){vec4 a=uVP*vec4(p,1.),b=uVP*vec4(p+d*md,1.);if(b.w<.12){float t=(a.w-.12)/(a.w-b.w);b=mix(a,b,t*.98);md*=t*.98;}vec3 s0=vec3(a.xy/a.w*.5+.5,1./a.w),s1=vec3(b.xy/b.w*.5+.5,1./b.w);float pt=0.,pz=a.w;hp=vec3(0);ivec2 hs=ivec2(uRes.xy*.5);
 for(int i=0;i<N;i++){float t=(float(i)+j+.15)/float(N);t*=mix(t,1.,.35);vec3 s=mix(s0,s1,t);if(any(lessThan(s.xy,vec2(0)))||any(greaterThan(s.xy,vec2(1))))return false;float z=1./s.z,g=texelFetch(tG,min(ivec2(s.xy*vec2(hs)),hs-1),0).x,th=.1+z*.012+abs(z-pz)*1.2;
  if(g<z-.012*(1.+z*.1)&&g>z-th&&g>.6){if(ref){float lo=pt,hi=t;for(int k=0;k<5;k++){float m=(lo+hi)*.5;vec3 q=mix(s0,s1,m);float gz=texelFetch(tG,min(ivec2(q.xy*vec2(hs)),hs-1),0).x;if(gz<1./q.z)hi=m;else lo=m;}t=hi;s=mix(s0,s1,t);z=1./s.z;}
   float tw=t*s1.z/mix(s0.z,s1.z,t);hp=p+d*md*tw;return true;}pt=t;pz=z;}return false;}
bool prevCol(vec3 q,out vec3 c){float w;vec2 u=prevUV(q,w);c=vec3(0);if(w<.1||any(lessThan(u,vec2(.004)))||any(greaterThan(u,vec2(.996))))return false;float z=textureLod(tPG,u,0.).x;if(abs(z-w)>.035*w+.07)return false;c=textureLod(tPC,u,0.).rgb;return true;}`;
INC.hitl = `uniform vec4 uFLC;uniform sampler2D tAv;
vec3 hitL(vec3 q,vec3 n,vec3 al){vec3 c;if(prevCol(q,c))return c;vec4 av=textureLod(tAv,vec2(.5),5.);vec3 L=mix(env(n,5.)*.45,env(n,5.)*.04+av.rgb/max(av.a,.03)*1.15,uMisc.y);float nl=dot(n,uSun.xyz);if(nl>0.)L+=uSunC.rgb*nl*sun1(q+n*.03)*cloudSh(q);if(uFLP.w>0.){float d2,k=flCone(q,d2);if(k>0.)L+=uFLC.rgb*k*flS(q+n*.02,.5,1)*sat(dot(n,normalize(uFLP.xyz-q)))/max(d2,.05);}return al*L;}`;
export const GI = H + `#include <bn>
#include <vpos>
#include <sky>
#include <shadow>
#include <csh>
#include <rt>
#include <ssr>
#include <hitl>
uniform sampler2D tD;out vec4 o;
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);vec4 g=texelFetch(tG,ip,0);if(g.x>5e4){o=vec4(0);return;}vec2 uv=huv(ip);vec3 p=relPos(uv,texelFetch(tD,ip*2,0).r),n=octD(g.yz);float ds=length(p);vec4 b=bn(ip,0),b2=bn(ip,11);
 float a=b.x*2.*PI,z=b.y*2.-1.,k=sqrt(max(0.,1.-z*z));vec3 d=normalize(n*1.001+vec3(cos(a)*k,z,sin(a)*k)),o0=p+n*(.012+ds*.0016),L,hp;Hit h;
 if(ssm(o0,d,.9+ds*.05,7,b.z,false,hp)&&prevCol(hp,L)){}
 else if(trace(o0+uBO.xyz,d,uBO.w,h)){L=h.t<=0.?textureLod(tAv,vec2(.5),5.).rgb*.5:hitL(o0+d*h.t,h.n,h.c)+h.c*h.e;}
 else L=env(d,1.);
 int N=int(uCnt.x);if(N>0){float w=0.,r=b2.x,wk=0.;int id=-1;for(int i=0;i<N;i++){if(uLC[i].w>.5)continue;vec3 l=uLP[i].xyz-p;float d2=dot(l,l),R=uLP[i].w;if(d2>R*R)continue;float wi=lum(uLC[i].rgb)*max(.02,dot(n,l)*inversesqrt(d2))*sq(sat(1.-sq(d2/(R*R))))/(d2+.04);if(wi<=0.)continue;w+=wi;float q=wi/w;if(r<q){id=i;wk=wi;r/=q;}else r=(r-q)/(1.-q);}
  if(id>=0){vec3 t=uLP[id].xyz+(b2.yzw-.5)*.16,l=t-o0;float dl=length(l);l/=dl;float nl=dot(n,l);if(nl>0.&&!occl(o0+uBO.xyz,l,dl-.12))L+=uLC[id].rgb*nl*sq(sat(1.-sq(dl*dl/sq(uLP[id].w))))/(dl*dl+.04)*(w/wk);}}
 float m=lum(L),cl=uFog2.z;if(m>cl)L*=cl/m;o=vec4(L,1);}`;
export const GIT = H + `#include <vpos>
uniform sampler2D tG,tPG,tC,tH,tD;uniform float uMax;layout(location=0)out vec4 o;
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);vec4 g=texelFetch(tG,ip,0);if(g.x>5e4){o=vec4(0);return;}vec3 n=octD(g.yz),c=texelFetch(tC,ip,0).rgb;vec2 uv=huv(ip);float dp=texelFetch(tD,ip*2,0).r,w=g.x;vec2 pu=isVM(dp)?uv:prevUV(relPos(uv,dp),w)+uJit.xy;vec2 f=(pu*uRes.xy-.5)*.5;ivec2 b=ivec2(floor(f)),hs=ivec2(uRes.xy*.5);f-=vec2(b);vec4 h=vec4(0);float s=0.;
 if(w>0.)for(int i=0;i<4;i++){ivec2 e=ivec2(i&1,i>>1),q=b+e;if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,hs)))continue;vec4 r=texelFetch(tPG,q,0);float k=(e.x==1?f.x:1.-f.x)*(e.y==1?f.y:1.-f.y);if(abs(r.x-w)>.05*w+.02||dot(octD(r.yz),n)<.85)continue;h+=texelFetch(tH,q,0)*k;s+=k;}
 float len=1.;if(s>.02){h/=s;len=min(h.a+1.,uMax);}else h.rgb=c;o=vec4(mix(h.rgb,c,1./len),len);}`;
// probe cahaya ruangan: 32x32 sinar ke segala arah dari mata, dirata-rata lewat mip. Dipakai untuk sinar yang mengenai benda di luar layar
export const PRB = H + `#include <bn>
#include <vpos>
#include <sky>
#include <shadow>
#include <csh>
#include <rt>
#include <ssr>
#include <hitl>
uniform float uK;out vec4 o;
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);vec4 b=bn(ip,37);float z=1.-(float(ip.y)+b.x)/16.,a=(float(ip.x)+b.y)*PI/16.,k=sqrt(max(0.,1.-z*z));vec3 d=vec3(cos(a)*k,z,sin(a)*k),L=vec3(0),c;Hit h;vec4 p=texelFetch(tAv,ip,0);
 if(trace(uBO.xyz,d,uBO.w,h)){if(h.t<=0.)L=p.a>.5?p.rgb:env(vec3(0,1,0),6.)*.2;else{vec3 q=d*h.t;if(prevCol(q,c))L=c;else{L=hitL(q,h.n,h.c)+h.c*h.e;q+=h.n*.02;for(int i=0;i<int(uCnt.x);i++){if(uLC[i].w>.5)continue;vec3 l=uLP[i].xyz-q;float d2=dot(l,l),R=uLP[i].w,dl=sqrt(d2);if(d2>R*R)continue;l/=dl;float nl=dot(h.n,l);if(nl>0.&&!occl(q+uBO.xyz,l,dl-.12))L+=h.c*uLC[i].rgb*nl*sq(sat(1.-sq(d2/(R*R))))/(d2+.04);}}}}else L=env(d,1.);
 float m=lum(L),cl=uFog2.z;if(m>cl)L*=cl/m;o=p.a>.5&&uK<1.?mix(p,vec4(L,1),uK):vec4(L,1);}`;
export const ATR = H + `#include <vpos>
uniform sampler2D tG,tC;uniform float uSt,uPhi;out vec4 o;
void main(){ivec2 ip=ivec2(gl_FragCoord.xy),hs=ivec2(uRes.xy*.5);vec4 g=texelFetch(tG,ip,0);if(g.x>5e4){o=vec4(0);return;}vec4 c=texelFetch(tC,ip,0);vec3 wn=octD(g.yz),n=mat3(uV)*wn,P=vpos(huv(ip),g.x);float lc=lum(c.rgb),W=1.,ps=uPhi*(1.+6./c.a);vec3 S=c.rgb;int st=int(uSt);
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){if(x==0&&y==0)continue;ivec2 q=ip+ivec2(x,y)*st;if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,hs)))continue;vec4 e=texelFetch(tG,q,0);if(e.x>5e4)continue;vec4 v=texelFetch(tC,q,0);float dn=max(0.,dot(octD(e.yz),wn)),k=(x==0||y==0?.6:.36);dn*=dn;dn*=dn;dn*=dn;float w=k*dn*dn*exp(-abs(dot(vpos(huv(q),e.x)-P,n))/(.012*g.x+.012)-abs(lum(v.rgb)-lc)/(ps*(lc+lum(v.rgb))*.5+.004));S+=v.rgb*w;W+=w;}
 o=vec4(S/W,c.a);}`;
export const REFL = H + `#include <bn>
#include <vpos>
#include <sky>
#include <shadow>
#include <csh>
#include <rt>
#include <ssr>
#include <hitl>
uniform sampler2D tD;out vec4 o;
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);vec4 g=texelFetch(tG,ip,0);float r=g.w;if(g.x>5e4||r>.52){o=vec4(0);return;}vec2 uv=huv(ip);vec3 p=relPos(uv,texelFetch(tD,ip*2,0).r),n=octD(g.yz),V=normalize(p);float ds=length(p),a=r*r;vec4 b=bn(ip,21);vec3 h=n;
 if(r>.045){mat3 T=basis(n);vec3 v=-V*T;vec3 vh=normalize(vec3(a*v.xy,max(v.z,.02)));float q=sqrt(b.x*.92),ph=b.y*2.*PI,s=.5*(1.+vh.z);mat3 B=basis(vh);vec2 t=vec2(cos(ph),sin(ph))*q;t.y=mix(sqrt(max(0.,1.-t.x*t.x)),t.y,s);vec3 nh=B*vec3(t,sqrt(max(0.,1.-dot(t,t))));h=T*normalize(vec3(a*nh.xy,max(1e-3,nh.z)));}
 vec3 d=reflect(V,h);if(dot(d,n)<.01)d=normalize(d+n*(.02-dot(d,n)));vec3 o0=p+n*(.012+ds*.0016),L,hp;float ht=80.;Hit hh;
 if(ssm(o0,d,4.+ds*1.2,SSN,b.z,true,hp)&&prevCol(hp,L))ht=length(hp-o0);
 else if(trace(o0+uBO.xyz,d,220.,hh)){ht=hh.t;L=hh.t<=0.?textureLod(tAv,vec2(.5),5.).rgb*.5:hitL(o0+d*hh.t,hh.n,hh.c)+hh.c*hh.e;}
 else L=env(d,r*3.);
 float m=lum(L),cl=uFog2.z*2.;if(m>cl)L*=cl/m;o=vec4(L,ht);}`;
// alfa keluaran = AO yang sudah dihaluskan, supaya deferred tidak butuh tekstur ke-17 (batas banyak GPU: 16)
export const RFT = H + `#include <vpos>
uniform sampler2D tG,tPG,tC,tH,tD,tAO;layout(location=0)out vec4 o;
void main(){ivec2 ip=ivec2(gl_FragCoord.xy),hs=ivec2(uRes.xy*.5);vec4 g=texelFetch(tG,ip,0);float ao=texelFetch(tAO,ip,0).r;if(g.x>5e4||g.w>.52){o=vec4(0,0,0,ao);return;}vec4 c0=texelFetch(tC,ip,0);vec3 m=vec3(0),m2=vec3(0),S=vec3(0);float W=0.,k=0.,sg=.25+g.w*4.;vec3 n=octD(g.yz);
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 q=clamp(ip+ivec2(x,y),ivec2(0),hs-1);vec4 e=texelFetch(tG,q,0);if(e.w>.52||e.x>5e4)continue;vec3 v=texelFetch(tC,q,0).rgb;v/=1.+lum(v);m+=v;m2+=v*v;k++;float w=exp(-float(x*x+y*y)/sg)*step(abs(e.x-g.x),.05*g.x)*sq(max(0.,dot(octD(e.yz),n)));S+=v*w;W+=w;}
 m/=k;m2=sqrt(max(vec3(0),m2/k-m*m));vec3 c=S/max(W,1e-4);float dp=texelFetch(tD,ip*2,0).r,w=g.x;vec2 uv=huv(ip),pu=uv;if(!isVM(dp)){vec3 p=relPos(uv,dp);float vz=c0.a*sat(1.-g.w*3.5);pu=prevUV(p+normalize(p)*vz,w)+uJit.xy;prevUV(p,w);}
 float al=1.;vec3 h=c;if(all(greaterThan(pu,vec2(0)))&&all(lessThan(pu,vec2(1)))){float z=textureLod(tPG,pu,0.).x;if(abs(z-w)<.08*w+.05||c0.a>5.){h=textureLod(tH,(pu*uRes.xy-.5)*.5/vec2(hs)+.5/vec2(hs),0.).rgb;h/=1.+lum(h);h=clamp(h,m-m2*1.6,m+m2*1.6);al=.09;}}
 c=mix(h,c,al);o=vec4(c/max(1e-3,1.-lum(c)),ao);}`;
export const VOL = H + `#include <bn>
#include <sky>
#include <shadow>
#include <csh>
#include <nz>
uniform sampler2D tD;uniform float uVS;uniform vec4 uFLC;out vec4 o;
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);vec4 bj=bn(ip,37);ivec2 fp=min(ivec2((vec2(ip)+bj.xy)*uVS),ivec2(uRes.xy)-1);vec2 uv=(vec2(fp)+.5)*uRes.zw;float d=texelFetch(tD,fp,0).r;vec3 p=d>=1.?vdir(uv)*1e4:relPos(uv,d);float L=length(p);vec3 rd=p/L;L=min(L,uFog.w);vec4 b=bn(ip,31);float T=1.;vec3 C=vec3(0);float cs=dot(rd,uSun.xyz),ph=mix(hg(cs,uFog2.y),.0796,.25),lt=0.;vec3 am=env(vec3(0,1,0),6.)*mix(1.,.05,uMisc.y);
 for(int i=0;i<VN;i++){float a=float(i)/float(VN),e=float(i+1)/float(VN);a*=a;e*=e;float t=mix(a,e,b.x)*L,dt=(e-a)*L;vec3 q=rd*t;float y=q.y+uCam.y,den=uFog2.w*exp(-max(y,0.)*uFog2.x)*(.55+.9*nz((q.xz+uCam.xz)*.013+uWind.xy*uTime*.004+y*.02).g);
  vec3 S=uSunC.rgb*PI*(sun1(q)*ph*cloudSh(q))+am*.08*PI;if(uFLP.w>0.){float d2,k=flCone(q,d2);if(k>0.)S+=uFLC.rgb*k*flS(q,b.y,1)*(.35+hg(dot(rd,uFLD.xyz),.3)*2.)/max(d2,.8)*.13;}
  for(int l=0;l<min(int(uCnt.x),4);l++){vec3 v=uLP[l].xyz-q;float d2=dot(v,v),R=uLP[l].w;if(d2<R*R)S+=uLC[l].rgb*sq(1.-d2/(R*R))/(d2+.15)*(uLC[l].w>.3&&uLC[l].w<.5?.012:.25);}
  float st=exp(-den*dt);C+=T*S*(1.-st);T*=st;}
 o=vec4(C,T);}`;
export const VOLT = H + `uniform sampler2D tD,tC,tH;uniform float uVS;out vec4 o;
void main(){ivec2 ip=ivec2(gl_FragCoord.xy),hs=textureSize(tC,0);vec4 c=vec4(0),mn=vec4(1e4),mx=vec4(-1e4);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec4 v=texelFetch(tC,clamp(ip+ivec2(x,y),ivec2(0),hs-1),0);c+=v*(x==0&&y==0?.25:(x==0||y==0?.125:.0625));mn=min(mn,v);mx=max(mx,v);}
 vec2 uv=(vec2(ip)+.5)/vec2(hs);float d=texelFetch(tD,min(ivec2(uv*uRes.xy),ivec2(uRes.xy)-1),0).r;float w;vec3 p=d>=1.?vdir(uv)*uFog.w*.5:relPos(uv,d);float l=length(p);vec2 pu=prevUV(p*min(1.,uFog.w*.4/l),w);if(all(greaterThan(pu,vec2(0)))&&all(lessThan(pu,vec2(1)))){vec4 h=clamp(textureLod(tH,pu,0.),mn,mx);c=mix(h,c,.1);}o=c;}`;
export const CLOUD = H + `#include <bn>
#include <cloud>
uniform sampler2D tD;uniform float uCS_;layout(location=0)out vec4 o;layout(location=1)out vec4 o2;
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);vec2 uv=(vec2(ip)+.5)*uCS_*uRes.zw;ivec2 fp=min(ivec2(uv*uRes.xy),ivec2(uRes.xy)-1);float d=min(min(texelFetch(tD,fp,0).r,1.),1.),m=0.;for(int y=-2;y<3;y++)for(int x=-2;x<3;x++)m=max(m,texelFetch(tD,clamp(fp+ivec2(vec2(x,y)*uCS_*.55),ivec2(0),ivec2(uRes.xy)-1),0).r);if(m<1.&&uCam.y<C0){o=vec4(0,0,0,1);o2=vec4(6e4,0,0,1);return;}
 float ta;o=cMarch(uCam.xyz,vdir(uv),m>=1.?1e6:length(relPos(uv,d)),bn(ip,5).x,CN,uSun.xyz,ta);float f=mix(exp(-sq(ta/42000.)),1.,uAmb.w);o=vec4(o.rgb*f,mix(1.,o.a,f));o2=vec4(ta,0,0,1);}`;
export const CLOUDT = H + `uniform sampler2D tC,tCz,tH;uniform float uRst;out vec4 o;
void main(){ivec2 ip=ivec2(gl_FragCoord.xy),hs=textureSize(tC,0);vec4 c=texelFetch(tC,ip,0),m=vec4(0),v=vec4(0);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec4 k=texelFetch(tC,clamp(ip+ivec2(x,y)*2,ivec2(0),hs-1),0);m+=k;v+=k*k;}m/=9.;v=sqrt(max(vec4(0),v/9.-m*m));vec2 uv=(vec2(ip)+.5)/vec2(hs);float w;vec2 pu=prevUV(vdir(uv)*min(texelFetch(tCz,ip,0).r,5e4),w);if(uRst<.5&&w>0.&&all(greaterThan(pu,vec2(0)))&&all(lessThan(pu,vec2(1)))){vec4 h=textureLod(tH,pu,0.);h=clamp(h,m-v*2.2-.01,m+v*2.2+.01);c=mix(h,c,.07);}o=c;}`;
export const LIT = H + `#include <bn>
#include <vpos>
#include <gin>
#include <nz>
#include <sky>
#include <skydraw>
#include <shadow>
#include <csh>
#include <brdf>
#include <fogf>
uniform sampler2D tD,tA,tN,tVol,tCl;
#ifndef RINGAN
uniform sampler2D tG;
#endif
#ifdef ADA_RT
uniform sampler2D tGI;
#endif
#ifdef ADA_RF
uniform sampler2D tRf;
#else
uniform sampler2D tAO;
#endif
uniform vec4 uFLC;uniform vec4 uOpt;out vec4 o; // uOpt: RT, pantulan, awan, volumetrik
#ifdef RINGAN
#define CTN 4
#define CTZ 12.
#else
#define CTN 8
#define CTZ 40.
#endif
float contact(vec3 p,vec3 l,float j){vec4 a=uVP*vec4(p,1.),b=uVP*vec4(p+l*(.22+.012*a.w),1.);vec3 s0=vec3(a.xy/a.w*.5+.5,1./a.w),s1=vec3(b.xy/b.w*.5+.5,1./b.w);for(int i=0;i<CTN;i++){vec3 s=mix(s0,s1,(float(i)+j)/float(CTN));float z=1./s.z,g=linZ(texelFetch(tD,ivec2(s.xy*uRes.xy),0).r);if(g<z-.006-z*.002&&g>z-.12-z*.01&&g>.5)return smoothstep(.55,1.,float(i)/float(CTN));}return 1.;}
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);vec2 uv=gl_FragCoord.xy*uRes.zw;float d=texelFetch(tD,ip,0).r;vec4 bl=bn(ip,41);vec3 c,rd,sd=vec3(0);float L;
 if(d>=1.){rd=vdir(uv);L=1e5;c=skyBG(rd);sd=sunD(rd);}
 else{vec3 p=relPos(uv,d);L=length(p);rd=p/L;vec4 A=texelFetch(tA,ip,0),G=texelFetch(tN,ip,0);vec3 al=A.rgb*A.rgb,n=octD(G.xy),V=-rd;float r=max(G.z,.03),z=linZ(d);int cl=int(G.w*3.+.5);bool vm=isVM(d);
  if(cl==3)c=al*emitK(G.z);
  else{float mt=cl==1?1.:0.;vec3 F0=mix(vec3(.04),al,mt),df=al*(1.-mt);float nv=max(dot(n,V),1e-3);
   // naik-sampel setengah resolusi
   vec2 f=(uv*uRes.xy-.5)*.5;ivec2 b=ivec2(floor(f)),hs=ivec2(uRes.xy*.5);f-=vec2(b);vec3 gi=vec3(0),rf=vec3(0);float ao=0.,W=0.,Wr=0.;
#ifdef RINGAN
   for(int i=0;i<4;i++){ivec2 e=ivec2(i&1,i>>1);vec2 g=texelFetch(tAO,clamp(b+e,ivec2(0),hs-1),0).rg;float k=((e.x==1?f.x:1.-f.x)*(e.y==1?f.y:1.-f.y)+.02)*(exp(-abs(g.y-z)/(.012*z+.01))+1e-4);ao+=g.x*k;W+=k;}
#else
   for(int i=0;i<4;i++){ivec2 e=ivec2(i&1,i>>1),q=clamp(b+e,ivec2(0),hs-1);vec4 g=texelFetch(tG,q,0);float k=((e.x==1?f.x:1.-f.x)*(e.y==1?f.y:1.-f.y)+.02)*(exp(-abs(g.x-z)/(.012*z+.01))+1e-4),dn=max(0.,dot(octD(g.yz),n));k*=dn*dn*dn*dn+1e-3;W+=k;
#ifdef ADA_RT
   gi+=texelFetch(tGI,q,0).rgb*k;
#endif
#ifdef ADA_RF
   vec4 v=texelFetch(tRf,q,0);ao+=v.a*k;if(g.w<=.52){rf+=v.rgb*k;Wr+=k;}
#else
   ao+=texelFetch(tAO,q,0).r*k;
#endif
   }
#endif

   gi/=W;ao/=W;if(uOpt.x<.5)gi=mix(env(n,5.)*A.a,mix(env(vec3(0,1,0),6.),env(n,5.),.35)*.10,uMisc.y)+uAmb.rgb;else gi=gi*mix(1.,1.3,uMisc.y)+uAmb.rgb;ao=pow(ao,1.25);
   float nl=dot(n,uSun.xyz),sh=0.,kl=0.;if(nl>0.||cl==2){sh=cloudSh(p);kl=smoothstep(.02,.3,sh);if(sh>.01)sh*=sunS(p,n,bl.x,z<14.?10:6);if(sh>.01&&z<CTZ&&!vm)sh*=contact(p+n*(.006+z*.0012),uSun.xyz,bl.y);}
   c=vec3(0);if(sh>0.){c+=(df*max(nl,0.)+(nl>0.?spec(n,V,uSun.xyz,F0,max(r,.05))*(nl*PI*kl):vec3(0)))*uSunC.rgb*sh;if(cl==2)c+=df*uSunC.rgb*sh*(sat(-nl)*.75+sat(1.-abs(nl))*.12)*vec3(1.05,1.1,.6);}
   if(uFLP.w>0.){float d2,k=flCone(p,d2);if(k>.001){vec3 l=normalize(uFLP.xyz-p);float q=dot(n,l);if(cl==2)q=max(abs(q)*.7,q);if(q>0.){k*=vm?.0:flS(p+n*(.01+z*.002),bl.z,8);c+=(df+spec(n,V,l,F0,max(r,.08))*PI)*uFLC.rgb*(k*q/(d2*.85+.55));}}}
   if(vm&&uFLP.w>0.)c+=(df*.6+al*mt*.5)*uFLC.rgb*.035*(.6+.4*n.y);
   int N=int(uCnt.x);for(int i=0;i<N;i++){if(uOpt.x>.5&&uLC[i].w<.5&&r>.5)continue;vec3 l=uLP[i].xyz-p;float d2=dot(l,l),R=uLP[i].w;if(d2>R*R)continue;l*=inversesqrt(d2);float q=dot(n,l);if(q<=0.)continue;float at=sq(1.-sq(d2/(R*R)))/(d2+.04);vec3 s=spec(n,V,l,F0,max(r,.12))*PI;c+=((uOpt.x>.5&&uLC[i].w<.5?vec3(0):df)+s*.7)*uLC[i].rgb*(at*q);}
   vec3 sp;if(uOpt.y>.5)sp=Wr>0.&&r<.52?mix(rf/Wr,gi,smoothstep(.36,.52,r)):gi;else sp=mix(env(reflect(rd,n),min(6.,r*7.))*(uOpt.x<.5?A.a:sat(lum(gi)/(lum(env(n,5.))+1e-4))),gi,smoothstep(.45,.8,r));
   c+=df*gi*ao+sp*envB(F0,r,nv)*mix(1.,ao,.6);if(uOpt.x<.5&&cl==2)c+=df*env(-n,5.)*A.a*.3;}
  }
 // kabut jarak + perspektif udara
 if(d<1.){vec4 fg=fogF(rd,L);c=c*fg.a+fg.rgb;}
 if(uOpt.z>.5&&(d>=1.||uCam.y>1200.)){vec4 k=textureLod(tCl,uv,0.);c=(c+sd*smoothstep(.06,.6,k.a))*k.a+k.rgb;}else c+=sd;
 if(d>=1.&&rd.y<.2){vec4 fg=mix(vec4(0,0,0,1),fogF(rd,3e4),smoothstep(.2,0.,rd.y));c=c*fg.a+fg.rgb;}
 
#ifdef RINGAN
 if(uOpt.w>.5&&!isVM(d)){vec4 v=textureLod(tVol,uv,0.);c=c*v.a+v.rgb;}
#else
 if(uOpt.w>.5&&!isVM(d)){vec2 vs=vec2(textureSize(tVol,0)),g=uv*vs-.5;ivec2 b=ivec2(floor(g));g-=vec2(b);vec4 v=vec4(0);float W=0.,z=d>=1.?1e4:linZ(d);for(int i=0;i<4;i++){ivec2 e=ivec2(i&1,i>>1),q=clamp(b+e,ivec2(0),ivec2(vs)-1);float qd=texelFetch(tD,min(ivec2((vec2(q)+.5)/vs*uRes.xy),ivec2(uRes.xy)-1),0).r,zz=qd>=1.?1e4:linZ(qd),w=((e.x==1?g.x:1.-g.x)*(e.y==1?g.y:1.-g.y)+.01)/(.04+abs(min(zz,uFog.w)-min(z,uFog.w))/min(z,uFog.w));v+=texelFetch(tVol,q,0)*w;W+=w;}v/=W;c=c*v.a+v.rgb;}
#endif
 o=vec4(min(c,vec3(3000.)),1);}`;
