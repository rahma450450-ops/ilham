// Mesin tampilan: renderer, aktor beranimasi, arena, langit, efek, kamera, suara.
import * as T from '../vendor/three.js';
import {toon,clock,light} from './toon.js';
export {T};
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const angd=(a,b)=>{let d=(b-a)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d};
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const L=new T.GLTFLoader(),cache={};
// gambar dimuat lewat <img>, karena fetch ke blob: diblokir di halaman yang aturannya ketat
L.register(p=>{p.textureLoader={load(u,ok,_,no){const i=new Image();i.onload=()=>{const t=new T.Texture(i);t.needsUpdate=true;ok(t)};i.onerror=no;i.src=u}};return{name:'img'}});
export const load=u=>cache[u]??=L.loadAsync(u);
export let R,scene,cam;const clips={};
export const ARENA={r:16.6,cz:39,cr:10.1,bw:2.7};

export function init(canvas){
  R=new T.WebGLRenderer({canvas,antialias:(devicePixelRatio||1)<2.5,powerPreference:'high-performance'});R.outputColorSpace=T.LinearSRGBColorSpace;R.autoClear=true;
  scene=new T.Scene();cam=new T.PerspectiveCamera(52,1,.1,260);FX.init();resize();addEventListener('resize',resize);
}
let dpr=Math.min(globalThis.devicePixelRatio||1,1.75),slow=0,fast=0;
export function resize(){const w=innerWidth,h=innerHeight;R.setPixelRatio(dpr);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?66:50;cam.updateProjectionMatrix();}
// Resolusi turun sendiri bila HP tersendat.
export function adapt(ms){if(ms>24)slow++;else if(ms<17.5)fast++;if(slow>50&&dpr>.75){dpr=Math.max(.75,dpr*.85);slow=fast=0;resize()}if(slow+fast>400)slow=fast=0;}
export async function loadAnims(){const g=await load('assets/anims.glb');for(const c of g.animations)clips[c.name]=c;}
export const clipDur=n=>clips[n].duration;

// ---------- aktor
const shadowMat=()=>new T.ShaderMaterial({transparent:true,depthWrite:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{uL:light.dir,uA:{value:.38}},vertexShader:`
#include <common>
#include <skinning_pars_vertex>
uniform vec3 uL;
void main(){
#include <skinbase_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 wp=modelMatrix*vec4(transformed,1.); float h=max(wp.y,0.); wp.xz-=uL.xz/uL.y*h*.8; wp.y=.03; gl_Position=projectionMatrix*viewMatrix*wp; }`,fragmentShader:`uniform float uA; void main(){gl_FragColor=vec4(.03,.02,.08,uA);}`});
export class Actor{
  constructor(gltf,scale=1,tint){
    this.g=new T.Group();const m=T.cloneSkinned(gltf.scene);this.model=m;this.m=toon();let sm;m.traverse(o=>{if(o.isSkinnedMesh)sm=o});
    this.sm=sm;sm.material=this.m.main;this.sh=shadowMat();
    for(const mat of[this.m.line,this.sh]){const o=new T.SkinnedMesh(sm.geometry,mat);o.bind(sm.skeleton,sm.bindMatrix);o.frustumCulled=false;o.renderOrder=mat===this.sh?1:0;sm.parent.add(o);if(mat===this.sh)this.shm=o;}
    sm.frustumCulled=false;if(tint){this.m.u.uTint.value.set(tint[0]);this.m.u.uGlow.value.set(tint[1]);}
    m.scale.setScalar(scale);this.scale=scale;this.g.add(m);this.mx=new T.AnimationMixer(m);this.acts={};this.cur=null;this.flash=0;this.flinch=0;this.last=V();this.vel=V();
    this.spine=m.getObjectByName('spine_02');this.handR=m.getObjectByName('hand_r');this.handL=m.getObjectByName('hand_l');this.head=m.getObjectByName('Head');this.chest=m.getObjectByName('spine_03');
    scene.add(this.g);
  }
  // dur: lama main (detik); tanpa dur = putaran berulang
  play(n,{dur,fade=.1,speed=1,hold=false,again=true,from=0}={}){
    if(this.cur===n&&!dur){this.acts[n].timeScale=speed;return}
    if(this.cur===n&&!again)return;
    const a=this.acts[n]??=this.mx.clipAction(clips[n]);a.reset();a.enabled=true;a.setEffectiveWeight(1);
    if(dur){a.setLoop(T.LoopOnce);a.clampWhenFinished=true;a.timeScale=clips[n].duration*(1-from)/dur;a.time=clips[n].duration*from}else{a.setLoop(T.LoopRepeat);a.timeScale=speed}
    const p=this.acts[this.cur];a.play();if(p&&p!==a)p.crossFadeTo(a,fade,false);this.cur=n;
  }
  update(dt){
    this.mx.update(dt);
    if(this.flinch>0){this.flinch=Math.max(0,this.flinch-dt*5);const k=Math.sin(this.flinch*Math.PI)*.45;this.spine.rotation.x-=k;this.spine.rotation.y+=k*.5;}
    if(dt>0){const v=this.g.position.clone().sub(this.last).divideScalar(dt);this.last.copy(this.g.position);if(v.length()<40)this.vel.lerp(v,Math.min(1,dt*9));this.m.u.uVel.value.copy(this.vel).clampLength(0,9);}
    this.flash=Math.max(0,this.flash-dt*7);this.m.u.uFlash.value=Math.min(1,this.flash)*.85;
  }
  alpha(a){const t=a<1;for(const m of[this.m.main,this.m.line]){if(m.transparent!==t){m.transparent=t;m.needsUpdate=true}}this.m.u.uAlpha.value=a;this.sh.uniforms.uA.value=.38*a;}
  fade(k){this.m.u.uFade.value=k;this.shm.visible=k<.5;}
  bone(b,o=V()){b.updateWorldMatrix(true,false);return o.setFromMatrixPosition(b.matrixWorld)}
  dispose(){scene.remove(this.g);this.m.main.dispose();this.m.line.dispose();this.sh.dispose();this.sm.skeleton.dispose()}
}

// ---------- arena & langit
let arena=null,sky=null,dyn=[];
export async function setArena(b){
  const g=await load(`assets/arena_${b.id}.glb`);if(arena)scene.remove(arena);arena=g.scene;dyn=[];
  arena.traverse(o=>{if(o.isMesh){if(o.material.map){o.material.map.anisotropy=4;o.material.map.colorSpace=T.NoColorSpace;if(!o.material.isMeshBasicMaterial)o.material=new T.MeshBasicMaterial({map:o.material.map});}
    if(/^(bob|spin)/.test(o.name)){o.userData.y??=o.position.y;const a=o.userData.ax;if(Array.isArray(a))o.userData.ax=V(...a).normalize();else o.userData.ax??=V(0,1,0);dyn.push(o)}}});
  scene.add(arena);scene.fog=new T.Fog(b.fog,34,120);
  light.sun.value.set(b.sun).multiplyScalar(1.02);light.shade.value.set(b.shade);light.rim.value.set(b.rim);
  if(!sky){sky=new T.Mesh(new T.SphereGeometry(200,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new T.Color()},b:{value:new T.Color()},c:{value:new T.Color()},uT:clock,k:{value:0}},
    vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 p;uniform vec3 a,b,c;uniform float uT,k;
float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5);}float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float y=p.y;vec3 o=mix(c,b,smoothstep(-.12,.16,y));o=mix(o,a,smoothstep(.1,.75,y));vec2 q=p.xz/(abs(y)+.25);float m=n(q*2.+uT*.02)*.6+n(q*5.-uT*.03)*.4;
m=smoothstep(.5,.62,m)*smoothstep(.02,.3,abs(y));o=mix(o,mix(b,c,.7),m*.38*(1.-k));float s=step(.9965,h(floor(p.xz/(y+.35)*70.)))*smoothstep(.15,.5,y)*(1.-k);o+=s*.8;gl_FragColor=vec4(o,1.);}`}));sky.renderOrder=-10;scene.add(sky);}
  const u=sky.material.uniforms;u.a.value.set(b.sky[0]);u.b.value.set(b.sky[1]);u.c.value.set(b.sky[2]);u.k.value=b.id==='nihil'?1:0;
  FX.ambient(b);
}
function animArena(dt){const t=clock.value;for(const o of dyn){if(o.name[0]==='b'){const k=+o.name.split('_')[1]||0;o.position.y=o.userData.y+Math.sin(t*.5+k*1.7)*.7;}else o.rotateOnAxis(o.userData.ax,dt*.25*(/[02468]$/.test(o.name)?1:-1))}}

// ---------- efek
const quad=new T.PlaneGeometry(1,1);
export const FX={
  list:[],
  init(){
    const N=this.N=1400,g=new T.BufferGeometry();this.pi=0;const A=(n,s)=>{const b=new T.BufferAttribute(new Float32Array(N*s),s);b.setUsage(T.DynamicDrawUsage);g.setAttribute(n,b);return b.array};
    this.pa={position:A('position',3),vel:A('vel',3),col:A('col',3),info:A('info',4)};
    this.pg=g;const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{uT:this.t={value:0},uH:{value:500}},vertexShader:`
attribute vec3 vel,col;attribute vec4 info;uniform float uT,uH;varying vec3 c;varying float a;
void main(){float t=uT-info.x,l=info.y;float k=t/l;a=(k<0.||k>1.)?0.:1.-k;c=col;float g=fract(info.w)*20.;float dr=1.-.5*k;vec3 p=position+vel*t*dr;p.y-=g*t*t*.5;p.y=max(p.y,.04);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=a>0.?info.z*uH*(.35+.65*a)/-v.z:0.;}`,
      fragmentShader:`varying vec3 c;varying float a;void main(){vec2 q=gl_PointCoord-.5;float d=abs(q.x)+abs(q.y);if(d>.5||a<=0.)discard;float k=smoothstep(.5,.15,d);gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.22,.0,d)*.7)*k*a*1.4,k*a*.35);}`});
    this.pts=new T.Points(g,m);this.pts.frustumCulled=false;scene.add(this.pts);
  },
  p(pos,vel,color,life=.5,size=.2,grav=.4){const i=this.pi=(this.pi+1)%this.N,a=this.pa,c=color.isColor?color:C(color);a.position.set([pos.x,pos.y,pos.z],i*3);a.vel.set([vel.x,vel.y,vel.z],i*3);a.col.set([c.r,c.g,c.b],i*3);a.info.set([this.t.value,life,size,clamp(grav,0,.99)],i*4);this.dirty=true},
  burst(pos,color,n=14,sp=6,o={}){for(let i=0;i<n;i++){const h=rnd(6.283),u=rnd(-.3,1),s=sp*rnd(.35,1);this.p(pos,V(Math.cos(h)*s*(1-u*u*.4),u*s*(o.up||.8)+(o.lift||0),Math.sin(h)*s),color,(o.life||.5)*rnd(.6,1.2),(o.size||.2)*rnd(.6,1.3),o.grav??.35)}},
  add(mesh,life,f){scene.add(mesh);const e={mesh,t:0,life,f};this.list.push(e);f(mesh,0,0);return e},
  kill(e){if(e&&!e.dead){e.dead=1;scene.remove(e.mesh);e.mesh.traverse?.(o=>{if(o.material&&!o.material.keep)o.material.dispose()})}},
  // gelombang kejut datar
  shock(pos,color,r=4,life=.45,w=.35,y=.06){const m=new T.Mesh(ringG,ringM(color));m.position.set(pos.x,pos.y>0.3?pos.y:y,pos.z);return this.add(m,life,(o,k)=>{const e=1-(1-k)**3;o.scale.set(r*e+.01,1,r*e+.01);o.material.uniforms.a.value=(1-k)*1.2;o.material.uniforms.w.value=w*(1-k*.6)})},
  // tebasan bulan sabit
  slash(pos,yaw,color,{r=2,tilt=.2,dir=1,life=.2,arc=2.6,w=.5}={}){const m=new T.Mesh(arcG,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{c:{value:C(color).clone()},k:{value:0},d:{value:dir},w:{value:w}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 u;uniform vec3 c;uniform float k,d,w;void main(){float x=d>0.?u.x:1.-u.x;float hd=k*1.6;float t=smoothstep(hd-.75,hd,x)*step(x,hd);float th=w*(.25+.75*sin(3.14*clamp(x,0.,1.)));float b=smoothstep(1.-th,1.-th*.25,u.y);float e=smoothstep(.93,1.,u.y);float a=t*b*(1.-k*.5);gl_FragColor=vec4(mix(c,vec3(1.),e*.8+b*.25)*a*1.5,a);}'}));
    m.position.set(pos.x,pos.y,pos.z);m.rotation.order='YXZ';m.rotation.set(0,yaw,tilt*dir);m.scale.setScalar(r);return this.add(m,life,(o,k)=>o.material.uniforms.k.value=k)},
  // sinar/garis silinder dari A ke B
  beam(a,b,color,r=.25,life=.3){const m=new T.Mesh(cylG,glowM(color));const d=b.clone().sub(a),l=d.length();m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return this.add(m,life,(o,k)=>{const s=r*(1-k)**.6;o.scale.set(s,l,s);o.material.uniforms.a.value=1-k*k})},
  ball(pos,color,r=1,life=.35,grow=1.5){const m=new T.Mesh(sphG,glowM(color));m.position.copy(pos);return this.add(m,life,(o,k)=>{o.scale.setScalar(r*(1+(grow-1)*(1-(1-k)**2)));o.material.uniforms.a.value=(1-k)**1.5})},
  boom(pos,color,r=3){const p=V(pos.x,Math.max(.4,pos.y||0),pos.z);this.ball(p,'#ffffff',r*.35,.14,1.6);this.ball(p,color,r*.5,.38,1.7);this.shock(pos,color,r*1.25,.5);this.burst(p,color,Math.min(34,12+r*5),r*2.6,{life:.7,size:.28,lift:2});this.burst(p,'#3a2f3a',8,r*1.4,{life:.9,size:.5,lift:3,grav:.1})},
  pillar(pos,color,r,h=5,life=.4){const m=new T.Mesh(cylG,glowM(color));m.position.set(pos.x,h/2,pos.z);return this.add(m,life,(o,k)=>{o.scale.set(r*(1-k*.5),h*(.4+.6*Math.min(1,k*4)),r*(1-k*.5));o.material.uniforms.a.value=(1-k)**1.3*.75})},
  ambient(b){this.amb=b;this.ambT=0},
  update(dt,focus){
    this.t.value+=dt;this.pts.material.uniforms.uH.value=R.domElement.height*.9;
    const b=this.amb;if(b){this.ambT+=dt;while(this.ambT>.06){this.ambT-=.06;const h=rnd(6.283),r=rnd(3,20),p=V(focus.x+Math.cos(h)*r,rnd(.2,7),focus.z+Math.sin(h)*r);
      if(b.amb==='snow')this.p(p,V(rnd(-.4,.4),rnd(-1,-.4),rnd(-.4,.4)),'#ffffff',4,.07,0);else if(b.amb==='ash')this.p(p,V(rnd(-.3,.3),rnd(.3,1),rnd(-.3,.3)),'#6a5a90',3.5,.08,0);else this.p(p,V(rnd(-.5,.5),rnd(.3,1.4),rnd(-.5,.5)),b.glow,3,b.amb==='shard'?.11:.07,0)}}
    if(this.dirty){for(const k in this.pa)this.pg.attributes[k].needsUpdate=true;this.dirty=false}
    for(const e of this.list){if(e.dead)continue;e.t+=dt;if(e.t>=e.life)this.kill(e);else e.f(e.mesh,e.t/e.life,dt)}
    if(this.list.length)this.list=this.list.filter(e=>!e.dead);
  },
  clear(){for(const e of this.list)this.kill(e);this.list=[]}
};
const CC={};export const C=c=>c.isColor?c:CC[c]??=new T.Color(c);
const ringG=(()=>{const g=new T.PlaneGeometry(2,2);g.rotateX(-Math.PI/2);return g})(),cylG=new T.CylinderGeometry(1,1,1,16,1,true),sphG=new T.IcosahedronGeometry(1,3);
const arcG=(()=>{const g=new T.BufferGeometry(),n=24,p=[],u=[],ix=[];for(let i=0;i<=n;i++){const a=(i/n-.5)*3;for(const r of[.45,1]){p.push(Math.sin(a)*r,0,Math.cos(a)*r);u.push(i/n,r===1?1:0)}if(i<n)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);return g})();
const vs='varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}';
const ringM=c=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{c:{value:C(c)},a:{value:1},w:{value:.3}},vertexShader:vs,fragmentShader:'varying vec2 u;uniform vec3 c;uniform float a,w;void main(){float d=length(u-.5)*2.;float k=smoothstep(1.-w,.97,d)*smoothstep(1.,.97,d);gl_FragColor=vec4(mix(c,vec3(1.),k*k*.5)*k*a,k*a);}'});
export const glowM=c=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{c:{value:C(c)},a:{value:1}},vertexShader:vs,fragmentShader:'varying vec3 n,v;uniform vec3 c;uniform float a;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(mix(c,vec3(1.),pow(f,3.)*.75)*a*(.35+f),a);}'});

// ---------- tanda bahaya di lantai
const teleM=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},vertexShader:'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'});
// jenis: 0 lingkaran, 1 kerucut, 2 garis(p: lebar,panjang), 3 cincin, 4 zona, 5 aman(lubang)
export function tele(kind,p,color='#ff2255'){
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,uniforms:{c:{value:C(color).clone()},k:{value:0},a:{value:1},p:{value:new T.Vector4(...p,0,0,0).fromArray([...p,0,0,0,0].slice(0,4))},uT:clock},defines:{K:kind},vertexShader:teleM.vertexShader.replace('q=position.xz','q=(modelMatrix*vec4(position,1.)).xz-(modelMatrix*vec4(0.,0.,0.,1.)).xz;vec3 ax=normalize((modelMatrix*vec4(1.,0.,0.,0.)).xyz);vec3 az=normalize((modelMatrix*vec4(0.,0.,1.,0.)).xyz);q=vec2(dot(q,ax.xz),dot(q,az.xz))'),
    fragmentShader:`varying vec2 q;uniform vec3 c;uniform float k,a,uT;uniform vec4 p;
void main(){float e=0.,f=0.,s;
#if K==0
 float d=length(q)/p.x;if(d>1.)discard;e=smoothstep(1.-.16/p.x*1.2,1.,d);f=step(d,k)*.5+.16;
#elif K==1
 float d=length(q)/p.x;float h=abs(atan(q.x,q.y));if(d>1.||h>p.y)discard;e=max(smoothstep(1.-.18/p.x,1.,d),smoothstep(p.y-.09/max(d*p.x,.3),p.y,h));f=step(d,k)*.5+.16;
#elif K==2
 if(abs(q.x)>p.x||q.y<0.||q.y>p.y)discard;e=smoothstep(p.x-.14,p.x,abs(q.x));f=step(abs(q.x)/p.x,k)*.5+.16;
#elif K==3
 float d=length(q);s=abs(d-k*p.x);if(s>p.y)discard;e=smoothstep(p.y,0.,s);f=.15+e*.5;e=e*e;
#elif K==4
 float d=length(q)/p.x;if(d>1.)discard;float w=sin(d*p.x*5.+uT*p.y)*.5+.5;e=smoothstep(.94,1.,d);f=.22+.28*w*(1.-d*.5);
#else
 float d=length(q);f=.5*k+.12;float m=1.;
 if(d>p.x)discard;e=smoothstep(p.x-.25,p.x,d);f=.15+.2*sin(uT*9.);
#endif
 float o=clamp(e*.95+f,0.,1.)*a;gl_FragColor=vec4(mix(c,vec3(1.),e*.6),o);}`});
  const g=new T.Mesh(teleG,m);const S=kind===2?[p[0]*2+1,p[1]*2+1]:kind===3?[(p[0]+p[1])*2+1,(p[0]+p[1])*2+1]:[p[0]*2+.5,p[0]*2+.5];g.scale.set(S[0],1,S[1]);g.renderOrder=2;g.position.y=.045;scene.add(g);return g;}
const teleG=(()=>{const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);return g})();

// ---------- kamera
export const CAM={yaw:Math.PI,pitch:.34,dist:7,focus:V(),shake:0,man:0,zoom:1,mode:'play',
  kick(s){this.shake=Math.min(1.1,Math.max(this.shake,s))},
  update(dt,p,tgt,boss){
    if(this.mode==='free')return;
    this.man=Math.max(0,this.man-dt);let want=this.yaw,d=5.4,h=1.9;
    if(tgt&&this.man<=0){want=Math.atan2(p.x-tgt.x,p.z-tgt.z);const s=dist(p,tgt);if(s>1.6)this.yaw+=angd(this.yaw,want)*Math.min(1,dt*(boss?3.4:1.7));d=(boss?6.3:5.4)+Math.min(s,14)*.2;h=(boss?2.3:1.9)+Math.min(s,14)*.11}
    if(innerWidth<innerHeight){d*=1.25}
    d*=this.zoom;const f=V(p.x,1.25+p.y*.5,p.z);if(tgt){const s=dist(p,tgt);f.lerp(V(tgt.x,boss?2.1:1.3,tgt.z),clamp(.34-.006*s,.18,.34))}
    this.focus.lerp(f,Math.min(1,dt*9));this.dist=lerp(this.dist,d,Math.min(1,dt*4));this.h=lerp(this.h??h,h,Math.min(1,dt*4));
    const c=V(this.focus.x+Math.sin(this.yaw)*this.dist,this.focus.y+this.h,this.focus.z+Math.cos(this.yaw)*this.dist);
    const sh=this.shake;this.shake=Math.max(0,this.shake-dt*2.6);const t=clock.value*38;c.x+=Math.sin(t)*sh*.22;c.y+=Math.sin(t*1.31)*sh*.2;c.z+=Math.cos(t*.9)*sh*.22;
    cam.position.copy(c);cam.lookAt(this.focus);
  }};

// ---------- suara
export const SND={ctx:null,buf:{},vol:{sfx:.9,mus:.55},names:'whoosh whoosh2 slash slash2 hit1 hit2 hit3 cut cut2 dodge perfect boom boom2 boomS charge ult impact beam shot slam warn roar roar2 glass tick bell gravity ui start level win lose heal parry step hurt glitch ice'.split(' '),
  raw:{},
  async fetch(){await Promise.all([...this.names,'m_menu','m_stage','m_boss','m_final'].map(async n=>{try{this.raw[n]=await(await fetch(`sfx/${n}.mp3`)).arrayBuffer()}catch{}}))},
  unlock(){if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return}try{this.ctx=new(window.AudioContext||webkitAudioContext)()}catch{return}
    const c=this.ctx;this.lp=c.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=20000;this.g=c.createGain();this.mg=c.createGain();this.sg=c.createGain();this.mg.connect(this.lp);this.sg.connect(this.lp);this.lp.connect(this.g);
    const k=c.createDynamicsCompressor();this.g.connect(k);k.connect(c.destination);this.setVol();
    for(const n in this.raw)c.decodeAudioData(this.raw[n].slice(0)).then(b=>{this.buf[n]=b;if(n===this.want)this.music(n,true)}).catch(()=>{})},
  setVol(){if(this.ctx){this.mg.gain.value=this.vol.mus*.55;this.sg.gain.value=this.vol.sfx}},
  last:{},
  play(n,{v=1,r=1,pos}={}){const c=this.ctx,b=this.buf[n];if(!c||!b||c.state!=='running')return;const t=c.currentTime;if(t-(this.last[n]||-1)<.035)return;this.last[n]=t;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=r*rnd(.94,1.06);let k=v;if(pos)k*=clamp(1.15-dist(pos,CAM.focus)/32,.12,1);g.gain.value=k;s.connect(g);g.connect(this.sg);s.start()},
  music(n,force){if(this.want===n&&!force)return;this.want=n;const c=this.ctx;if(!c)return;if(this.cur){const o=this.cur,v=o.g.gain.value;o.g.gain.cancelScheduledValues(0);o.g.gain.setValueAtTime(v,c.currentTime);o.g.gain.linearRampToValueAtTime(0,c.currentTime+.8);o.s.stop(c.currentTime+.9);this.cur=null}
    const b=this.buf[n];if(!b)return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.loop=true;s.loopStart=.03;s.loopEnd=b.duration-.06;g.gain.setValueAtTime(0,c.currentTime);g.gain.linearRampToValueAtTime(n==='m_boss'?2:1,c.currentTime+.7);s.connect(g);g.connect(this.mg);s.start();this.cur={s,g}},
  muffle(f,t=.3){if(this.ctx)this.lp.frequency.setTargetAtTime(f,this.ctx.currentTime,t)}
};
export function renderWorld(dt){clock.value+=dt;animArena(dt);if(sky)sky.position.copy(cam.position);R.render(scene,cam)}
export const tickArena=animArena;
