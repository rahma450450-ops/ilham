// Pasca-proses: TAA, bloom, exposure otomatis, tone mapping + grading.
const H = '#include <frame>\n#include <util>\n#include <depth>\n';
export const TAA = H + `uniform sampler2D tD,tC,tH;uniform float uRst;out vec4 o;
vec3 yc(vec3 c){c/=1.+lum(c);return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0,-.5)),dot(c,vec3(-.25,.5,-.25)));}
vec3 cy(vec3 c){vec3 r=max(vec3(0),vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z));return r/max(1e-3,1.-lum(r));}
vec3 cat(sampler2D t,vec2 uv,vec2 s){vec2 p=uv*s,q=floor(p-.5)+.5,f=p-q,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,a=(q-1.)/s,b=(q+w2/w)/s,c=(q+2.)/s;vec3 r=textureLod(t,vec2(b.x,a.y),0.).rgb*w.x*w0.y+textureLod(t,vec2(a.x,b.y),0.).rgb*w0.x*w.y+textureLod(t,b,0.).rgb*w.x*w.y+textureLod(t,vec2(c.x,b.y),0.).rgb*w3.x*w.y+textureLod(t,vec2(b.x,c.y),0.).rgb*w.x*w3.y;return max(vec3(0),r/(w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y));}
void main(){ivec2 ip=ivec2(gl_FragCoord.xy),lim=ivec2(uRes.xy)-1;vec2 uv=gl_FragCoord.xy*uRes.zw;float dm=1.;ivec2 bo=ivec2(0);vec3 m=vec3(0),m2=vec3(0),c=vec3(0);

#ifdef RINGAN
 const ivec2 E[5]=ivec2[5](ivec2(0),ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));const float NS=5.;for(int i=0;i<5;i++){int x=E[i].x,y=E[i].y;
#else
 const float NS=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){
#endif
  ivec2 e=ivec2(x,y),q=clamp(ip+e,ivec2(0),lim);float d=texelFetch(tD,q,0).r;if(d<dm){dm=d;bo=e;}vec3 v=yc(texelFetch(tC,q,0).rgb);m+=v;m2+=v*v;if(x==0&&y==0)c=v;}
 m/=NS;m2=sqrt(max(vec3(0),m2/NS-m*m));vec2 hu=uv;float w=1.;if(!isVM(dm)){vec2 u2=(vec2(ip+bo)+.5)*uRes.zw;vec3 p=dm>=1.?vdir(u2)*3e4:relPos(u2,dm);hu=prevUV(p,w)+uJit.xy-(u2-uv);}
 float sp=length((hu-uv)*uRes.xy);if(uRst>.5||w<=0.||any(lessThan(hu,vec2(0)))||any(greaterThan(hu,vec2(1)))){o=vec4(cy(c),1);return;}
 vec3 h=yc(cat(tH,hu,uRes.xy));float g=mix(1.35,.85,sat(sp*.06));vec3 a=m-m2*g,b=m+m2*g,ce=(a+b)*.5,ex=(b-a)*.5+1e-4,v=h-ce,k=abs(v/ex);float mk=max(k.x,max(k.y,k.z));if(mk>1.)h=ce+v/mk;
 float al=isVM(dm)?.16:mix(.06,.12,sat(sp*.05));o=vec4(cy(mix(h,c,al)),1);}`;
// salin apa adanya (untuk campuran saat naik)
export const CP = `uniform sampler2D tC;in vec2 vUv;out vec4 o;void main(){o=vec4(max(textureLod(tC,vUv,0.).rgb,vec3(0)),1);}`;
export const BDR = `uniform sampler2D tC;uniform vec2 uT;in vec2 vUv;out vec4 o;void main(){o=vec4(max((textureLod(tC,vUv+uT,0.).rgb+textureLod(tC,vUv-uT,0.).rgb+textureLod(tC,vUv+vec2(uT.x,-uT.y),0.).rgb+textureLod(tC,vUv+vec2(-uT.x,uT.y),0.).rgb)*.25,vec3(0)),1);}`;
export const BUR = `uniform sampler2D tC;uniform vec2 uT;in vec2 vUv;out vec4 o;void main(){vec2 t=uT*.75;o=vec4((textureLod(tC,vUv+t,0.).rgb+textureLod(tC,vUv-t,0.).rgb+textureLod(tC,vUv+vec2(t.x,-t.y),0.).rgb+textureLod(tC,vUv+vec2(-t.x,t.y),0.).rgb)*.25,1);}`;
export const BD = `uniform sampler2D tC;uniform vec2 uT;uniform float uK;in vec2 vUv;out vec4 o;vec3 t(float x,float y){vec3 c=textureLod(tC,vUv+vec2(x,y)*uT,0.).rgb;return uK>0.?c/(1.+max(c.r,max(c.g,c.b))*uK):c;}
void main(){vec3 c=t(0.,0.)*.125+(t(-1.,-1.)+t(1.,-1.)+t(-1.,1.)+t(1.,1.))*.125+(t(-2.,-2.)+t(2.,-2.)+t(-2.,2.)+t(2.,2.))*.03125+(t(0.,-2.)+t(0.,2.)+t(-2.,0.)+t(2.,0.))*.0625;o=vec4(max(c,vec3(0)),1);}`;
export const BU = `uniform sampler2D tC;uniform vec2 uT;in vec2 vUv;out vec4 o;void main(){vec3 c=vec3(0);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=textureLod(tC,vUv+vec2(x,y)*uT,0.).rgb*float((2-abs(x))*(2-abs(y)))/16.;o=vec4(c,1);}`;
export const LUM = `uniform sampler2D tC;in vec2 vUv;out vec4 o;void main(){vec3 c=textureLod(tC,vUv,0.).rgb;vec2 q=vUv-.5;float w=1.2-dot(q,q)*1.6;o=vec4(log2(max(dot(c,vec3(.2126,.7152,.0722)),1e-5))*w,w,0,1);}`;
export const ADA = `uniform sampler2D tC,tH;uniform vec4 uE;out vec4 o;void main(){vec2 l=textureLod(tC,vec2(.5),16.).rg;float a=exp2(l.x/max(l.y,1e-3)),e=clamp(uE.z*pow(a/uE.z*.0+a,-.82),uE.x,uE.y),h=texelFetch(tH,ivec2(0),0).r;if(!(h>0.)||uE.w>=1.)h=e;o=vec4(mix(h,e,uE.w),a,0,1);}`;
// uM: luka, gelap, silau, sakit; uG: seni warna
export const FIN = `#include <frame>
#include <util>
uniform sampler2D tC,tB,tE,tBN2,tNz;uniform vec4 uM,uG;uniform vec2 uOut;in vec2 vUv;out vec4 o;
vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
vec3 S(vec2 u){vec3 c=textureLod(tC,u,0.).rgb;return c/(1.+lum(c));}
void main(){vec2 uv=vUv,px=uRes.zw,q=uv-.5;float r2=dot(q,q);vec3 c;
 float ca=(.0004*r2*4.+uM.x*.004*r2*4.);c=S(uv);vec3 n=S(uv+vec2(0,px.y)),s=S(uv-vec2(0,px.y)),e=S(uv+vec2(px.x,0)),w=S(uv-vec2(px.x,0)),mn=min(c,min(min(n,s),min(e,w))),mx=max(c,max(max(n,s),max(e,w)));vec3 am=sqrt(sat(min(mn,1.-mx)/max(mx,vec3(1e-4))));vec3 k=-am*uG.w;c=sat((c+(n+s+e+w)*k)/(1.+4.*k));
#ifdef RINGAN
 ca=uM.x>.05?ca:0.;
#endif
 if(ca>1e-4){c.r=mix(c.r,S(uv+q*ca*2.).r,.8);c.b=mix(c.b,S(uv-q*ca*2.).b,.8);}
 c=c/max(1e-3,1.-lum(c));vec3 b=textureLod(tB,uv,0.).rgb;c=mix(c,b,uG.x);float ex=texelFetch(tE,ivec2(0),0).r;c*=ex;
 c=aces(c*1.55);float l=lum(c);c=mix(vec3(l),c,uG.y);c=mix(c,c*vec3(.90,1.,1.07)+vec3(-.0006,.0004,.0016),(1.-smoothstep(0.,.45,l))*uG.z);c=mix(c,c*vec3(1.07,1.,.9),smoothstep(.35,.95,l)*uG.z);
 float vg=1.-smoothstep(.14,.80,r2*1.35)*.36;c*=vg;
 if(uM.x>0.){float h=textureLod(tNz,uv*vec2(1.6,.9),0.).g;float m=smoothstep(.16,.62,r2*1.5+uM.x*.30+h*.12-.12)*uM.x;c=mix(c,c*vec3(.75,.05,.03)+vec3(.09,0,0)*m,m*.85);}
 c=mix(c,vec3(lum(c))*vec3(1.05,.98,.95),uM.w*.7);c=mix(c,vec3(1),uM.z);c*=1.-uM.y;
 vec4 g=texelFetch(tBN2,(ivec2(gl_FragCoord.xy)+ivec2(uFrame*13,uFrame*29))&63,0);c=sat(c);c=mix(12.92*c,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));o=vec4(c+(g.r+g.g-1.)*(.013-.007*l)+(g.a-.5)/255.,1);}`;
