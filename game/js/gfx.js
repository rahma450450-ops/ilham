// Mesin gambar: renderer, pencahayaan bersama, bayangan, pasca-proses (kilau, lensa, buram radial, kilat), material dasar.
import * as T from '../vendor/three.js';
T.ColorManagement.enabled=false; // semua warna langsung sRGB
export {T};
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
export const ss=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)},TAU=Math.PI*2;
export const angd=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const CC={};export const C=c=>c.isColor?c:CC[c]??=new T.Color(c);
const L=new T.GLTFLoader(),cache={};
// gambar dimuat lewat <img>, karena fetch ke blob: diblokir di halaman yang aturannya ketat
export const img=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});
export const load=u=>cache[u]??=L.loadAsync(u);
export let R,scene,cam;
const U=v=>({value:v});
export const E={uT:U(0),uL:U(V(.45,.8,.4).normalize()),uSun:U(new T.Color()),uAmb:U(new T.Color()),uGnd:U(new T.Color()),uFog:U(new T.Color()),uFogD:U(.0016),uS0:U(new T.Color()),uS1:U(new T.Color()),uS2:U(new T.Color()),uNight:U(0),
  uSM:U(new T.Matrix4()),uST:U(null),uSP:U(V(2048,.05,1)),uPL:U([0,1,2].map(()=>new T.Vector4(0,-999,0,1))),uPC:U([V(),V(),V()]),uNz:U(null),uAt:U(null),uHT:U(null),uCT:U(null),uHS:U(V(960,480,0)),uDim:U(1),uEye:U(new T.Vector4(0,0,0,0))};
// ---- GLSL bersama
export const SKYF=`uniform vec3 uS0,uS1,uS2,uSun,uL,uFog;uniform float uT,uNight;uniform sampler2D uNz;
vec3 skyc(vec3 d){float y=d.y;vec3 o=mix(uS2,uS1,smoothstep(-.03,.22,y));o=mix(o,uS0,smoothstep(.14,.8,y));float s=max(dot(d,uL),0.);return o+uSun*(pow(s,10.)*.22+pow(s,90.)*.35)*(1.-uNight*.75);}`;
export const LIT=`uniform float uFogD,uDim;uniform vec3 uAmb,uGnd,uSP;uniform mat4 uSM;uniform highp sampler2D uST;uniform vec4 uPL[3];uniform vec3 uPC[3];
float shd(vec3 w,vec3 n){if(uSP.z<=0.)return 1.;vec3 s=(uSM*vec4(w+n*uSP.y,1.)).xyz*.5+.5;vec2 e=abs(s.xy-.5);float m=max(e.x,e.y);if(m>.497||s.z>1.)return 1.;
 vec2 q=s.xy*uSP.x-.5,f=fract(q);q=(floor(q)+.5)/uSP.x;float t=1./uSP.x,z=s.z-.0006;
 float a=step(z,texture2D(uST,q).r),b=step(z,texture2D(uST,q+vec2(t,0.)).r),c=step(z,texture2D(uST,q+vec2(0.,t)).r),d=step(z,texture2D(uST,q+vec2(t)).r);
 return mix(mix(mix(a,b,f.x),mix(c,d,f.x),f.y),1.,smoothstep(.42,.497,m)*1.);}
vec3 pls(vec3 w,vec3 n){vec3 o=vec3(0.);for(int i=0;i<3;i++){vec3 d=uPL[i].xyz-w;float r=length(d)/uPL[i].w;if(r<1.){float k=1.-r;o+=uPC[i]*k*k*(.35+.65*max(dot(n,normalize(d)),0.));}}return o;}
vec3 fogc(vec3 c,vec3 w){vec3 v=w-cameraPosition;float d=length(v);vec3 k=v/d;float f=1.-exp(-pow(d*uFogD*(1.+.9*exp(-max(w.y,0.)*.03)),1.35));vec3 g=mix(uFog,skyc(vec3(k.x,max(k.y,.03),k.z)),.45);return mix(c,g,f);}`;
// ---- bayangan
const SH={cam:new T.OrthographicCamera(-1,1,1,-1,1,600),half:44,every:1,n:0};
const depthM=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'#include <common>\n#include <skinning_pars_vertex>\nvoid main(){\n#include <skinbase_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\n}',fragmentShader:'void main(){gl_FragColor=vec4(1.);}'});
export const cast=o=>{o.layers.enable(1);return o};
export const shadowBox=h=>{SH.half=h};
function shadowPass(f){
  if(!SH.rt)return;if(SH.n++%SH.every)return;const c=SH.cam,h=SH.hc=lerp(SH.hc??SH.half,SH.half,.08),l=E.uL.value,px=2*h/SH.rt.width;
  c.left=c.bottom=-h;c.right=c.top=h;c.far=h*5+200;c.updateProjectionMatrix();c.position.copy(f).addScaledVector(l,h*2+100);c.up.set(0,1,0);c.lookAt(f);c.updateMatrixWorld();
  const q=V(f.x,f.y,f.z).applyMatrix4(c.matrixWorldInverse),sx=q.x-Math.round(q.x/px)*px,sy=q.y-Math.round(q.y/px)*px; // kunci ke piksel agar tepi bayangan tidak bergetar
  c.position.addScaledVector(V(1,0,0).applyQuaternion(c.quaternion),sx).addScaledVector(V(0,1,0).applyQuaternion(c.quaternion),sy);c.updateMatrixWorld();
  E.uSM.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);E.uSP.value.set(SH.rt.width,px*1.6,1);
  scene.overrideMaterial=depthM;c.layers.set(1);R.setRenderTarget(SH.rt);R.clear();E.uST.value=null;R.render(scene,c);E.uST.value=SH.rt.depthTexture;scene.overrideMaterial=null;
}
// ---- pasca-proses
const quad=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)));quad.frustumCulled=false;const qs=new T.Scene();qs.add(quad);const qc=new T.Camera();
const fs=(f,u)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;'+f});
export const POST={lens:[new T.Vector4(0,0,0,0),new T.Vector4(0,0,0,0)],bh:new T.Vector4(0,0,0,0),blur:V(.5,.5,0),ca:0,des:0,flash:0,flashC:new T.Color(1,1,1),flip:0,ink:0,vig:.28,tint:new T.Color(1,1,1),glitch:0,bloom:.85,fade:0,
  rings:[], // gelombang lensa: {p,r0,r1,t,life,s}
  shock(p,r=.5,life=.5,s=.05){this.rings.push({p:p.clone(),r,life,s,t:0});if(this.rings.length>2)this.rings.shift()},
  hit(f=.5,c='#ffffff',ca=.5){this.flash=Math.max(this.flash,f);this.flashC.set(c);this.ca=Math.max(this.ca,ca)},
  update(dt){this.flash=Math.max(0,this.flash-dt*4.5);this.ca=Math.max(0,this.ca-dt*2.2);this.ink=Math.max(0,this.ink-dt*7);this.blur.z=Math.max(0,this.blur.z-dt*1.6);this.glitch=Math.max(0,this.glitch-dt*1.5);
    for(const r of this.rings)r.t+=dt;this.rings=this.rings.filter(r=>r.t<r.life);for(let i=0;i<2;i++){const r=this.rings[i],l=this.lens[i];if(!r){l.w=0;continue}const k=r.t/r.life,s=scr(r.p);l.set(s.x,s.y,r.r*(1-(1-k)**2),s.z>0?r.s*(1-k):0)}}};
export const scr=p=>{const v=p.clone().project(cam);return V(v.x*.5+.5,v.y*.5+.5,v.z<1?1:-1)};
const B={};let bright,down,up,comp;
export const Q={lv:2,dpr:1,max:1.5,ms:0};
function makePost(){
  const half=R.extensions.has('EXT_color_buffer_float')||R.extensions.has('EXT_color_buffer_half_float');Q.type=half?T.HalfFloatType:T.UnsignedByteType;
  bright=fs('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,u+p*vec2(.5,.5)).rgb+texture2D(t,u+p*vec2(-.5,.5)).rgb+texture2D(t,u+p*vec2(.5,-.5)).rgb+texture2D(t,u-p*.5).rgb;c=min(c*.25,vec3(12.));float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.86,1.5,m),1.);}',{t:U(null),p:U(new T.Vector2())});
  down=fs('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*.25;c+=(texture2D(t,u+p).rgb+texture2D(t,u-p).rgb+texture2D(t,u+vec2(p.x,-p.y)).rgb+texture2D(t,u+vec2(-p.x,p.y)).rgb)*.1875;gl_FragColor=vec4(c,1.);}',{t:U(null),p:U(new T.Vector2())});
  up=fs('uniform sampler2D t,b;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*.28;c+=(texture2D(t,u+p).rgb+texture2D(t,u-p).rgb+texture2D(t,u+vec2(p.x,-p.y)).rgb+texture2D(t,u+vec2(-p.x,p.y)).rgb)*.18;gl_FragColor=vec4(c+texture2D(b,u).rgb,1.);}',{t:U(null),b:U(null),p:U(new T.Vector2())});
  comp=fs(`uniform sampler2D t,b;uniform vec4 l[2],bh;uniform vec3 blur,fc,tint;uniform float asp,ca,des,fl,flip,ink,vig,gl,bl,fade,uT;
float h(float n){return fract(sin(n)*43758.5);}
void main(){vec2 q=u;if(flip>0.)q.x=mix(q.x,1.-q.x,flip);
 if(gl>0.){float r=floor(q.y*38.);q.x+=(h(r+floor(uT*24.))-.5)*.09*gl*step(.72,h(r*3.1+floor(uT*17.)));}
 for(int i=0;i<2;i++)if(l[i].w>0.){vec2 d=(q-l[i].xy)*vec2(asp,1.);float r=length(d);float k=(r-l[i].z)/.07;q-=normalize(d+1e-5)/vec2(asp,1.)*l[i].w*exp(-k*k)*sign(k+.001);}
 float hole=0.,hr=0.;if(bh.w>0.){vec2 d=(q-bh.xy)*vec2(asp,1.);float r=length(d)/max(bh.z,.001);float s=bh.w/(r*r+.12);q-=d/vec2(asp,1.)*min(s*.16,.9)*smoothstep(4.5,1.,r);hole=smoothstep(.62,.5,r)*bh.w;hr=exp(-pow((r-.68)*9.,2.))*bh.w;}
 vec3 c;if(blur.z>0.02){c=vec3(0.);vec2 d=(blur.xy-q)*blur.z*.16;for(int i=0;i<7;i++)c+=texture2D(t,q+d*(float(i)/6.)).rgb;c/=7.;}else c=texture2D(t,q).rgb;
 if(ca>0.02){vec2 d=(q-.5)*ca*.022;c.r=texture2D(t,q+d).r;c.b=texture2D(t,q-d).b;}
 vec3 g=texture2D(b,q).rgb;c+=g*bl;c=mix(c,vec3(0.),hole);c+=vec3(1.2,.8,1.7)*hr;
 float m=max(c.r,max(c.g,c.b));c*=m>.82?(.82+.3*(1.-exp(-(m-.82)*1.1)))/m:1.;c=mix(c,vec3(1.),smoothstep(2.2,11.,m)*.7);
 float y=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(y)*vec3(.92,.96,1.06),des);c=mix(vec3(y),c,1.+.1*(1.-des));c*=tint;
 if(ink>0.){float k=step(.34,y);c=mix(c,mix(vec3(.97),vec3(.03,.0,.06),k),min(ink*1.6,1.));}
 c=mix(c,fc,min(fl,1.)*.9);vec2 d=u-.5;c*=1.-vig*smoothstep(.25,.95,dot(d,d)*2.);c*=1.-fade;gl_FragColor=vec4(c,1.);}`,
   {t:U(null),b:U(null),l:U(POST.lens),bh:U(POST.bh),blur:U(POST.blur),fc:U(POST.flashC),tint:U(POST.tint),asp:U(1),ca:U(0),des:U(0),fl:U(0),flip:U(0),ink:U(0),vig:U(.3),gl:U(0),bl:U(.8),fade:U(0),uT:E.uT});
}
function targets(){const w=innerWidth,h=innerHeight,W=Math.round(w*Q.dpr),H=Math.round(h*Q.dpr);for(const k in B)B[k].dispose();
  const o={type:Q.type,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter};B.m=new T.WebGLRenderTarget(W,H,{...o,depthBuffer:true,samples:Q.lv>0?4:0});
  for(let i=1;i<=5;i++)B['b'+i]=new T.WebGLRenderTarget(Math.max(2,W>>i),Math.max(2,H>>i),o);for(let i=1;i<=4;i++)B['u'+i]=new T.WebGLRenderTarget(Math.max(2,W>>i),Math.max(2,H>>i),o);
  R.setPixelRatio(Q.dpr);R.setSize(w,h,false);comp.uniforms.asp.value=w/h;}
function pass(m,src,dst){m.uniforms.t.value=src.texture;m.uniforms.p?.value.set(1/src.width,1/src.height);quad.material=m;R.setRenderTarget(dst);R.render(qs,qc)}
export function resize(){if(!R)return;targets();cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
export async function init(canvas){
  R=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});R.outputColorSpace=T.LinearSRGBColorSpace;R.autoClear=true;R.info.autoReset=false;
  scene=new T.Scene();scene.matrixWorldAutoUpdate=false;cam=new T.PerspectiveCamera(55,1,.25,5200);makePost();
  const [n,a]=await Promise.all([img('assets/noise.png'),img('assets/atlas.png')]);const tx=(i,w)=>{const t=new T.Texture(i);t.wrapS=t.wrapT=w;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=2;t.needsUpdate=true;return t};E.uNz.value=tx(n,T.RepeatWrapping);E.uAt.value=tx(a,T.ClampToEdgeWrapping);
  quality(Q.lv);addEventListener('resize',resize);
}
export function quality(lv){Q.lv=lv;Q.max=[.8,1.15,1.6][lv];Q.dpr=Math.min(globalThis.devicePixelRatio||1,Q.max);const s=[1024,1536,2048][lv];SH.rt?.dispose();SH.rt=new T.WebGLRenderTarget(s,s,{depthTexture:new T.DepthTexture(s,s,T.UnsignedIntType),minFilter:T.NearestFilter,magFilter:T.NearestFilter});SH.every=lv?1:2;resize()}
// Resolusi turun sendiri bila perangkat tersendat.
let slow=0,fast=0;export function adapt(ms){Q.ms=lerp(Q.ms||ms,ms,.05);if(ms>26)slow++;else if(ms<18)fast++;if(slow>60&&Q.dpr>.6){Q.dpr=Math.max(.6,Q.dpr*.86);slow=fast=0;targets()}else if(fast>900&&Q.dpr<Math.min(devicePixelRatio,Q.max)){Q.dpr=Math.min(Q.dpr*1.1,devicePixelRatio,Q.max);slow=fast=0;targets()}if(slow+fast>1000)slow=fast=0}
export const stat={calls:0,tris:0};
export function render(focus){
  R.info.reset();scene.updateMatrixWorld();cam.updateMatrixWorld();shadowPass(focus);
  R.setRenderTarget(B.m);R.render(scene,cam);stat.calls=R.info.render.calls;stat.tris=R.info.render.triangles;
  pass(bright,B.m,B.b1);for(let i=2;i<=5;i++)pass(down,B['b'+(i-1)],B['b'+i]);let s=B.b5;for(let i=4;i>=1;i--){up.uniforms.b.value=B['b'+i].texture;pass(up,s,B['u'+i]);s=B['u'+i]}
  const u=comp.uniforms;u.b.value=s.texture;u.ca.value=POST.ca;u.des.value=POST.des;u.fl.value=POST.flash;u.flip.value=POST.flip;u.ink.value=POST.ink;u.vig.value=POST.vig;u.gl.value=POST.glitch;u.bl.value=POST.bloom*.32;u.fade.value=POST.fade;pass(comp,B.m,null);
}
// cahaya titik sesaat untuk ledakan: menerangi tanah dan tokoh
let pli=0;const pl=[0,0,0].map(()=>({t:9,l:1,i:0,c:C('#fff')}));
export function flashAt(p,c,i=2,r=14,life=.4){const k=pli=(pli+1)%3,o=pl[k];o.t=0;o.l=life;o.i=i;o.c=C(c);E.uPL.value[k].set(p.x,p.y+1,p.z,r)}
export function lights(dt){pl.forEach((o,k)=>{o.t+=dt;const a=Math.max(0,1-o.t/o.l);E.uPC.value[k].set(o.c.r,o.c.g,o.c.b).multiplyScalar(o.i*a*a);if(!a)E.uPL.value[k].y=-999})}

// ---------- material tokoh (anime) + garis luar
const sway=`attribute float _sway;uniform vec3 uVel;vec3 doSway(vec3 w){float p=w.y*3.1+w.x*2.3+w.z*1.7;float k=_sway;return w+k*vec3(.045*sin(uT*3.1+p),.02*sin(uT*4.3+p*1.3),.045*cos(uT*2.7+p))-k*uVel*.055;}`;
const fadeF='float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}';
export function toon(){
  const u={...E,uVel:U(V()),uFlash:U(0),uFlashC:U(new T.Color(1,1,1)),uAlpha:U(1),uFade:U(0),uRimC:U(new T.Color(1,1,1)),uRimK:U(.0),uBurn:U(new T.Color('#ff9a3c'))};
  const main=new T.ShaderMaterial({uniforms:u,vertexShader:`#include <common>
#include <skinning_pars_vertex>
uniform float uT;${sway}
attribute vec4 color;varying vec4 vC;varying vec3 vN,vW;
void main(){vC=color;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
vN=normalize(mat3(modelMatrix)*objectNormal);
#include <begin_vertex>
#include <skinning_vertex>
vec4 wp=modelMatrix*vec4(transformed,1.);wp.xyz=doSway(wp.xyz);vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`,
  fragmentShader:`varying vec4 vC;varying vec3 vN,vW;uniform vec3 uFlashC,uRimC,uBurn;uniform float uFlash,uAlpha,uFade,uRimK;${SKYF}${LIT}${fadeF}
void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float e=0.;if(uFade>0.){float z=texture2D(uNz,vW.xy*.35+vW.zz*.2).r*.8+hh(floor(gl_FragCoord.xy*.5))*.2;if(z<uFade)discard;e=smoothstep(uFade+.09,uFade,z);}
 vec3 b=vC.rgb*.95+.04;float d=dot(n,uL),s=shd(vW,n);float t=(smoothstep(-.06,.03,d)*.74+smoothstep(.48,.58,d)*.26)*s;
 vec3 c=b*(uAmb*(.8+.35*n.y)+uSun*t*.86);float r=pow(1.-max(dot(n,v),0.),3.);c+=(uS1*.5+uSun*.5)*smoothstep(.34,.46,r)*(.2+.55*smoothstep(-.3,.5,d)*s)*.7;c+=uRimC*smoothstep(.15,.6,r)*uRimK;
 float h=max(dot(n,normalize(uL+v)),0.);c+=uSun*smoothstep(.955,.97,h)*.22*s;c+=b*pls(vW,n);c*=uDim;
 c=mix(c,vC.rgb*2.1,vC.a);c=mix(c,uFlashC*1.6,uFlash);c=mix(c,uBurn*3.,e);gl_FragColor=vec4(fogc(c,vW),uAlpha);}`});
  const line=new T.ShaderMaterial({side:T.BackSide,uniforms:{...u,uW:U(.0024),uLine:U(new T.Color('#100a14'))},vertexShader:`#include <common>
#include <skinning_pars_vertex>
uniform float uT,uW;${sway}
attribute vec4 _on;void main(){vec3 objectNormal=_on.xyz;
#include <skinbase_vertex>
#include <skinnormal_vertex>
vec3 n=normalize(mat3(modelMatrix)*objectNormal);
#include <begin_vertex>
#include <skinning_vertex>
vec4 wp=modelMatrix*vec4(transformed,1.);wp.xyz=doSway(wp.xyz);float d=distance(cameraPosition,wp.xyz);wp.xyz+=n*uW*clamp(d,1.,14.)*.85;gl_Position=projectionMatrix*viewMatrix*wp;}`,fragmentShader:`uniform vec3 uLine,uFlashC;uniform float uFlash,uAlpha,uFade;${fadeF}void main(){if(uFade>0.)discard;gl_FragColor=vec4(mix(uLine,uFlashC*.6,uFlash),uAlpha);}`});
  return{main,line,u};
}
// ---------- material raksasa/monster/benda: batu bertekstur, retakan menyala, kilat, larut
export function body({glow='#ff8a3a',tint='#ffffff',sc=.12,crack=1,irid=0,stars=0,inst=0,rough=1,sway=0}={}){
  const u={...E,uGlow:U(new T.Color(glow)),uTint:U(new T.Color(tint)),uSc:U(sc),uCr:U(crack),uFlash:U(0),uFade:U(0),uPulse:U(0),uIr:U(irid),uStar:U(stars),uRo:U(rough),uSway:U(sway),uHurt:U(0),uMoss:U(0)};
  return Object.assign(new T.ShaderMaterial({uniforms:u,side:inst?T.DoubleSide:T.FrontSide,vertexShader:`#include <common>
#include <skinning_pars_vertex>
attribute vec4 color;varying vec4 vC;varying vec3 vN,vW,vO,vM;uniform float uT,uSway;
void main(){vC=color;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
vO=position;vM=normal;
#include <skinning_vertex>
#ifdef USE_INSTANCING
 vec4 wp=modelMatrix*instanceMatrix*vec4(transformed,1.);vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);
 if(uSway>0.){float h=max(position.y-.6,0.);wp.xz+=uSway*h*vec2(sin(uT*1.3+wp.x*.2+wp.z*.1)+.5*sin(uT*3.1+position.x*2.+wp.z),cos(uT*1.1+wp.z*.2)+.5*sin(uT*2.7+position.z*2.));}
#else
 vec4 wp=modelMatrix*vec4(transformed,1.);vN=normalize(mat3(modelMatrix)*objectNormal);
#endif
vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`,
  fragmentShader:`varying vec4 vC;varying vec3 vN,vW,vO,vM;uniform vec3 uGlow,uTint;uniform float uSc,uCr,uFlash,uFade,uPulse,uIr,uStar,uRo,uHurt;uniform vec4 uEye;${SKYF}${LIT}
vec3 tri(vec3 p,vec3 n){vec3 w=abs(n);w/=w.x+w.y+w.z;return texture2D(uNz,p.zy).rgb*w.x+texture2D(uNz,p.xz).rgb*w.y+texture2D(uNz,p.xy).rgb*w.z;}
void main(){
 // benda di antara kamera dan tokoh dibuat tembus supaya pemain selalu terlihat
 if(uEye.w>0.){vec3 a=vW-cameraPosition,h=uEye.xyz-cameraPosition;float L=length(h),q=dot(a,h)/L;if(q<L-.9){float r=length(a-h/L*q),R=uEye.w*(.25+.75*max(q,0.)/L),f=min(smoothstep(R*.75,R*1.2,r),smoothstep(.45,.85,length(a)/L));vec2 g=mod(floor(gl_FragCoord.xy),4.);float b=mod(g.x*2.+g.y*3.+mod(g.x*g.y,2.)*2.,8.)/8.+.06;if(f<b)discard;}}
 vec3 n=normalize(vN),v=normalize(cameraPosition-vW);vec3 z=tri(vO*uSc,vM),z2=tri(vO*uSc*4.3,vM);float e=0.;
 if(uFade>0.){float q=z.r*.6+z2.b*.4;if(q<uFade)discard;e=smoothstep(uFade+.07,uFade,q);}
 vec3 b=vC.rgb*uTint*(1.+uRo*((z.r-.5)*.55+(z2.b-.5)*.45))*(1.-uRo*.3*smoothstep(.3,.05,z2.g));
 n=normalize(n+uRo*(vec3(z2.r,z2.b,z.b)-.5)*.55);float d=dot(n,uL),s=shd(vW,normalize(vN));float t=(smoothstep(-.1,.14,d)*.66+smoothstep(.35,.75,d)*.34)*s;
 vec3 c=b*(mix(uGnd,uAmb,n.y*.5+.5)+uSun*t*.9);float r=pow(1.-max(dot(n,v),0.),3.);c+=(uS1*.4+uSun*.35)*r*(.25+.5*s*smoothstep(-.3,.4,d))*b*1.6;
 if(uIr>0.){vec3 rf=reflect(-v,n);float f=.25+.75*r;vec3 ir=.5+.5*cos(6.28*(vec3(0.,.33,.67)+dot(n,v)*1.1+vO.y*.07+uT*.04));c=mix(c,skyc(normalize(vec3(rf.x,abs(rf.y),rf.z)))*1.05+ir*.28,f*uIr);c+=uSun*pow(max(dot(rf,uL),0.),50.)*1.6*uIr*s;}
 if(uStar>0.){float dk=smoothstep(.34,.1,max(vC.r,max(vC.g,vC.b)))*uStar;vec3 k=normalize(vW-cameraPosition);vec2 q=vec2(atan(k.x,k.z)*9.,k.y*14.);vec2 i=floor(q*7.);float h=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5);vec2 f=fract(q*7.)-.5;float st=step(.93,h)*smoothstep(.22,.0,length(f))*(.5+.5*sin(uT*3.+h*90.));float nb=texture2D(uNz,q*.045+uT*.004).r;c=mix(c,vec3(.02,.01,.05)+vec3(.36,.12,.72)*pow(nb,3.)*1.6+st*2.2+uGlow*r*.9,dk);}
 c+=b*pls(vW,n)*1.2;float em=smoothstep(.52,.85,vC.a),cm=smoothstep(.02,.35,vC.a)*(1.-em)*uCr;float ck=smoothstep(.2,.02,min(z.g,z2.g*1.4+.06))*cm;
 c=c*uDim+uGlow*ck*(1.3+.6*sin(uT*1.7+vO.y*.3)+uPulse*3.);c=mix(c,vC.rgb*mix(vec3(1.),uGlow,.35)*(1.5+uPulse*1.5),em);c=mix(c,vec3(1.,.35,.25),uHurt*.35*(.4+r));c=mix(c,vec3(1.25),uFlash);c+=uGlow*e*4.;
 gl_FragColor=vec4(fogc(c,vW),1.);}`}),{u});
}
