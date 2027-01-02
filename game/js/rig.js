// Kerangka raksasa: tulang kaku, IK dua ruas, langkah kaki, serta wujud langit yang memakai rangka yang sama.
import {T,V,C,E,SKYF,scene,cam,cast,body,clamp,lerp,ss,TAU,load} from './gfx.js';
import {H,CLOUD} from './terrain.js';
const q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),qp=new T.Quaternion(),e1=new T.Euler(),v1=V(),v2=V(),v3=V(),v4=V(),pa=V(),sc=V();
export const quat=(x,y=0,z=0,o=new T.Quaternion())=>o.setFromEuler(e1.set(x,y,z,'YXZ'));
export const ease={in:t=>t*t*t,out:t=>1-(1-t)**3,io:t=>t*t*(3-2*t),lin:t=>t,back:t=>1+2.7*(t-1)**3+1.7*(t-1)**2,snap:t=>t**5,el:t=>t===0||t===1?t:2**(-9*t)*Math.sin((t*8-.75)*TAU/3)+1};
// nilai pada waktu t dari daftar [waktu, nilai, ease]
export function kf(t,K){if(t<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(t<K[i][0]){const a=K[i-1],b=K[i],k=(ease[b[2]||'io'])((t-a[0])/(b[0]-a[0]));return Array.isArray(a[1])?a[1].map((x,j)=>x+(b[1][j]-x)*k):a[1]+(b[1]-a[1])*k}return K[K.length-1][1]}
// wujud langit: siluet 100.000 km, menyatu dengan warna langit, mata dan inti tetap menyala
function titanMat(glow,star){return new T.ShaderMaterial({uniforms:{...E,uX:{value:new T.Matrix4()},uGlow:{value:C(glow).clone()},uFade:{value:0},uWake:{value:0},uStar:{value:star},uHide:{value:0}},vertexShader:`#include <common>
#include <skinning_pars_vertex>
attribute vec4 color;uniform mat4 uX;varying vec4 vC;varying vec3 vN,vW,vO;void main(){vC=color;vO=position;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 w=uX*modelMatrix*vec4(transformed,1.);vN=mat3(uX)*mat3(modelMatrix)*objectNormal;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec4 vC;varying vec3 vN,vW,vO;uniform vec3 uGlow;uniform float uFade,uWake,uStar,uHide;${SKYF}${CLOUD}
float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5);}
void main(){vec3 d=normalize(vW-cameraPosition),n=normalize(vN);float z=texture2D(uNz,vO.xy*.03+vO.z*.01).r;if(uFade>0.&&z<uFade)discard;vec3 s=skyc(d);float y=d.y;
 float rim=pow(1.-abs(dot(n,-d)),2.2),li=max(dot(n,uL),0.);vec3 b=mix(s*.62,uS0*.55+vC.rgb*.16,.45);vec3 c=mix(b,s,.34)+uSun*li*.1+(uS2*.5+uGlow*.35)*rim*.55;
 vec2 q=vec2(atan(d.x,d.z)*60.,y*90.),f=fract(q)-.5;float st=step(.94,h(floor(q)))*smoothstep(.3,.02,length(f))*(.6+.4*sin(uT*2.+q.x));c+=st*(.35+uNight*.9+uStar*.4)*(1.-rim);c+=uGlow*pow(z,4.)*(.25+uStar*.5);
 float ck=smoothstep(.16,.02,texture2D(uNz,vO.xy*.035+vO.z*.02).g)*smoothstep(.02,.3,vC.a);c+=uGlow*ck*(.35+uWake);
 float em=smoothstep(.52,.85,vC.a);c=mix(c,mix(vC.rgb,uGlow,.5)*(1.35+uWake*1.6),em);float cl=cld(d);c=mix(c,mix(s,uS2,.5),cl*.55*(1.-em));
 c=mix(c,s,max(smoothstep(.16,-.02,y),uHide));c+=uGlow*smoothstep(uFade+.08,uFade,z)*step(.001,uFade)*3.;gl_FragColor=vec4(c,1.);}`})}
export class Giant{
  constructor(gltf,{s=1,glow='#fff',tint='#fff',mat={},titan=0,skyS=1,skyY=0,dir=0}={}){
    this.s=s;const m=this.model=T.cloneSkinned(gltf.scene);this.g=new T.Group();this.g.add(m);this.g.scale.setScalar(s);let sm;this.b={};this.r={};m.traverse(o=>{if(o.isSkinnedMesh)sm=o;else if(o.isBone){this.b[o.name]=o;this.r[o.name]=o.position.clone()}});
    this.sm=sm;sm.material=this.m=body({glow,tint,...mat});sm.frustumCulled=false;cast(sm);this.u=this.m.u;scene.add(this.g);this.pos=V();this.yaw=0;this.glow=glow;
    if(titan){const t=this.ti=new T.SkinnedMesh(sm.geometry,titanMat(glow,mat.stars||0));t.bind(sm.skeleton,sm.bindMatrix);t.frustumCulled=false;t.renderOrder=-15;sm.parent.add(t);this.sky={dir,s:skyS,y:skyY};this.tm=new T.Matrix4();}
  }
  place(x,y,z,yaw){this.g.position.set(x,y,z);this.g.rotation.y=yaw;this.pos.copy(this.g.position);this.yaw=yaw;this.g.updateMatrixWorld(true)}
  rot(n,x,y=0,z=0){const b=this.b[n];if(b)quat(x,y,z,b.quaternion)}
  off(n,x,y,z){const b=this.b[n],r=this.r[n];b.position.set(r.x+x,r.y+y,r.z+z)}
  toW(x,y,z,o=V()){return o.set(x,y,z).applyMatrix4(this.g.matrixWorld)}
  w(n,x=0,y=0,z=0,o=V()){const b=this.b[n];b.updateWorldMatrix(true,false);return o.set(x,y,z).applyMatrix4(b.matrixWorld)}
  worldRot(n,q){const b=this.b[n];b.parent.updateWorldMatrix(true,false);b.parent.matrixWorld.decompose(v1,qp,sc);b.quaternion.copy(qp.invert().multiply(q))}
  // IK: a,b tulang atas/bawah; ra,rb arah istirahat; tujuan & arah siku di dunia; qe rotasi dunia ujung
  ik(a,b,c,tgt,pole,qe,re){
    const A=this.b[a],B=this.b[b],ra=this.r[b],rb=re||this.r[c];A.parent.updateWorldMatrix(true,false);A.parent.matrixWorld.decompose(v1,qp,sc);pa.copy(A.position).applyMatrix4(A.parent.matrixWorld);
    const l1=ra.length()*this.s,l2=rb.length()*this.s;v1.copy(tgt).sub(pa);let L=clamp(v1.length(),Math.abs(l1-l2)*1.04+.01,(l1+l2)*.998);v1.normalize();const ca=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),sa=Math.sqrt(1-ca*ca);
    v2.copy(pole).addScaledVector(v1,-pole.dot(v1));if(v2.lengthSq()<1e-4)v2.set(0,1,0);v2.normalize();v3.copy(v1).multiplyScalar(ca).addScaledVector(v2,sa);// arah ruas atas
    v4.copy(v1).multiplyScalar(L).addScaledVector(v3,-l1).normalize();
    q1.setFromUnitVectors(sc.copy(ra).normalize().applyQuaternion(qp),v3).multiply(qp);A.quaternion.copy(q2.copy(qp).invert().multiply(q1));
    q2.setFromUnitVectors(sc.copy(rb).normalize().applyQuaternion(q1),v4).multiply(q1);B.quaternion.copy(q3.copy(q1).invert().multiply(q2));
    if(qe&&c)this.b[c].quaternion.copy(q3.copy(q2).invert().multiply(qe));
  }
  yawQ(x,y,z,o=new T.Quaternion()){return quat(x,y,z,o).premultiply(q3.setFromAxisAngle(v1.set(0,1,0),this.yaw))}
  // letakkan wujud langit di kejauhan, mengikuti kamera agar selalu tampak
  skyUpdate(face=0){const t=this.sky;if(!t||!this.ti.visible)return;const D=3000,x=cam.position.x+Math.sin(t.dir)*D,z=cam.position.z-Math.cos(t.dir)*D;this.tm.compose(v1.set(x,t.y,z),q1.setFromAxisAngle(v2.set(0,1,0),-t.dir+face),v3.setScalar(t.s/this.s));v4.copy(this.g.position);q2.copy(this.g.quaternion).invert();
    const m=this.ti.material.uniforms.uX.value;m.makeRotationFromQuaternion(q2).multiply(new T.Matrix4().makeTranslation(-v4.x,-v4.y,-v4.z)).premultiply(this.tm)}
}
// kaki yang menapak: melangkah hanya bila badan sudah bergeser jauh
export class Feet{
  constructor(homes,{len=6,dur=.8,h=3,pair=1,land}={}){this.f=homes.map(h=>({h,p:null,t:1,a:V(),b:V()}));Object.assign(this,{len,dur,hi:h,pair,land})}
  reset(G){for(const f of this.f){f.p=G.toW(...f.h);f.p.y=H(f.p.x,f.p.z);f.t=1}}
  update(G,dt,vel){if(!this.f[0].p)this.reset(G);let busy=this.f.filter(f=>f.t<1).length,best=null,bd=this.len;
    for(const f of this.f){if(f.t<1){f.t=Math.min(1,f.t+dt/this.dur);const k=f.t,e=k<.75?ease.io(k/.75)*.9:.9+.1*((k-.75)/.25);f.p.lerpVectors(f.a,f.b,e);f.p.y=lerp(f.a.y,f.b.y,e)+this.hi*(k<.62?ease.out(k/.62):1-ease.in((k-.62)/.38));if(f.t>=1){f.p.copy(f.b);this.land?.(f.p,f)}}
      else{const w=G.toW(...f.h);const d=Math.hypot(w.x-f.p.x,w.z-f.p.z);if(d>bd){bd=d;best=f}}}
    if(best&&busy<this.pair){const w=G.toW(...best.h);best.a.copy(best.p);best.b.copy(w).addScaledVector(vel||V(),this.dur*.9);best.b.y=H(best.b.x,best.b.z);best.t=0}
    return this.f.reduce((s,f)=>s+(f.t<1?Math.sin(f.t*Math.PI):0),0)}
}
