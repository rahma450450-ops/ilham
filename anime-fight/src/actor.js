// Actor: VRM model + mocap / key-pose tracks + IK + sword + face. All poses are pure functions of time.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
const V = (x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), Q=()=>new THREE.Quaternion();
export const BONES=['hips','spine','chest','neck','head','leftShoulder','leftUpperArm','leftLowerArm','leftHand','rightShoulder','rightUpperArm','rightLowerArm','rightHand','leftUpperLeg','leftLowerLeg','leftFoot','leftToes','rightUpperLeg','rightLowerLeg','rightFoot','rightToes'];
const PAR=[-1,0,1,2,3,2,5,6,7,2,9,10,11,0,13,14,15,0,17,18,19];
export const BI=Object.fromEntries(BONES.map((b,i)=>[b,i]));
const LIMB={RH:['rightUpperArm','rightLowerArm','rightHand'],LH:['leftUpperArm','leftLowerArm','leftHand'],RF:['rightUpperLeg','rightLowerLeg','rightFoot'],LF:['leftUpperLeg','leftLowerLeg','leftFoot']};
const D=Math.PI/180, YUP=V(0,1,0);
export const ease={lin:x=>x,in:x=>x*x*x,out:x=>1-(1-x)**3,io:x=>x*x*(3-2*x),snap:x=>1-(1-x)**6,back:x=>1+2.2*(x-1)**3+1.2*(x-1)**2,hold:x=>x<1?0:1};
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t, sstep=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const clips={};
export async function loadClips(names){ await Promise.all([...new Set(names)].map(async n=>{ if(!clips[n]){const r=await fetch('/clips/'+n+'.bin'); if(!r.ok) throw Error('clip '+n); clips[n]=new Float32Array(await r.arrayBuffer());} })); }

export class Pose{ constructor(){this.p=V();this.q=BONES.map(Q);}
  copy(o){this.p.copy(o.p);this.q.forEach((q,i)=>q.copy(o.q[i]));return this;}
  mix(o,w){this.p.lerp(o.p,w);this.q.forEach((q,i)=>q.slerp(o.q[i],w));return this;} }
const _q=Q(),_q2=Q(),_v=V();
function sample(name,ct,H,out){ const d=clips[name],W=3+84,n=d.length/W; let f=clamp(ct*60,0,n-1.001),i=Math.floor(f),k=f-i,a=i*W,b=Math.min(n-1,i+1)*W;
  out.p.set(mix(d[a],d[b],k)*H,mix(d[a+1],d[b+1],k)*H,mix(d[a+2],d[b+2],k)*H);
  for(let j=0;j<21;j++){const o=3+j*4; out.q[j].set(d[a+o],d[a+o+1],d[a+o+2],d[a+o+3]); _q.set(d[b+o],d[b+o+1],d[b+o+2],d[b+o+3]); out.q[j].slerp(_q,k);} return out; }
const yawOf=q=>{_v.set(0,0,1).applyQuaternion(q);return Math.atan2(_v.x,_v.z);};
function warp(w,t){ if(typeof w==='number') return w+t; if(t<=w[0][0]) return w[0][1]+(t-w[0][0])*(w[0][3]??0); for(let i=1;i<w.length;i++) if(t<=w[i][0]){const a=w[i-1],b=w[i];return mix(a[1],b[1],ease[b[2]||'lin']((t-a[0])/(b[0]-a[0])));} return w.at(-1)[1]+(t-w.at(-1)[0])*(w.at(-1)[3]??.25); }
const lerpA=(a,b,k)=>a.map((x,i)=>mix(x,b[i],k));
// default key pose, units: hip height = 1, root space (x left, y up, z forward)
const KP0={h:[0,.93,0],hr:[0,0,0],s:[4,0,0],c:[4,0,0],n:[0,0,0],L:[.24,1.02,.18],R:[-.24,1.02,.18],Lp:[.6,-.6,-.7],Rp:[-.6,-.6,-.7],lf:[.13,.09,.12],rf:[-.13,.09,-.12],lfp:[.15,0,1],rfp:[-.15,0,1],lfr:[0,0,0],rfr:[0,0,0],b:null,two:0,free:0};

export class Actor{
  constructor(vrm,scene){ this.vrm=vrm; this.scene=scene; vrm.scene.traverse(o=>{o.frustumCulled=false;}); scene.add(vrm.scene); vrm.scene.rotation.y=Math.PI;
    const h=this.h=vrm.humanoid; this.nodes=BONES.map(b=>h.getNormalizedBoneNode(b)); this.raw=BONES.map(b=>h.getRawBoneNode(b));
    vrm.scene.updateMatrixWorld(true); const w=this.nodes.map(n=>n?n.getWorldPosition(V()):null); if(!w[16])w[16]=w[15].clone(); if(!w[20])w[20]=w[19].clone();
    this.rest=w; this.off=w.map((p,i)=>PAR[i]<0?p.clone():p.clone().sub(w[PAR[i]])); this.H=w[0].y; this.pose=new Pose(); this.W={p:BONES.map(()=>V()),q:BONES.map(Q)};
    this.fingers=[]; for(const s of['left','right'])for(const f of['Thumb','Index','Middle','Ring','Little'])for(const g of(f==='Thumb'?['Metacarpal','Proximal','Distal']:['Proximal','Intermediate','Distal'])){const n=h.getNormalizedBoneNode(s+f+g);if(n)this.fingers.push([n,s,f,g]);}
    this.track=null; this.adds=[]; this.poseCache=new Pose(); this.tmp=new Pose(); this.tmp2=new Pose(); }
  fk(P=this.pose,W=this.W){ for(let i=0;i<21;i++){const p=PAR[i]; if(p<0){W.p[i].copy(P.p);W.q[i].copy(P.q[i]);} else {W.q[i].multiplyQuaternions(W.q[p],P.q[i]);W.p[i].copy(this.off[i]).applyQuaternion(W.q[p]).add(W.p[p]);}} return W; }
  setWorldRot(P,W,i,q){ if(PAR[i]<0)P.q[i].copy(q); else P.q[i].copy(W.q[PAR[i]]).invert().multiply(q); }
  addWorld(P,i,axis,ang){ const W=this.fk(P); _q.setFromAxisAngle(axis,ang).multiply(W.q[i]); this.setWorldRot(P,W,i,_q.clone()); }
  ik(P,limb,target,w=1,pole=null){ if(w<=0)return; const [a,b,c]=LIMB[limb].map(n=>BI[n]); const W=this.fk(P); const S=W.p[a].clone(),E=W.p[b].clone(),H=W.p[c].clone(); const T=H.clone().lerp(target,w);
    const l1=E.distanceTo(S),l2=H.distanceTo(E); const d=V().subVectors(T,S); let L=clamp(d.length(),Math.abs(l1-l2)+.01,(l1+l2)*.997); d.normalize();
    const cur=V().subVectors(E,S); let pp=cur.clone().addScaledVector(d,-cur.dot(d)); if(pole){const q=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(); pp.normalize().lerp(q,Math.max(w,.0)); } if(pp.lengthSq()<1e-6)pp.set(0,0,1); pp.normalize();
    const ca=(l1*l1+L*L-l2*l2)/(2*l1*L),sa=Math.sqrt(Math.max(0,1-ca*ca)); const E2=S.clone().addScaledVector(d,ca*l1).addScaledVector(pp,sa*l1),T2=S.clone().addScaledVector(d,L);
    const q1=Q().setFromUnitVectors(cur.normalize(),E2.clone().sub(S).normalize()).multiply(W.q[a]); this.setWorldRot(P,W,a,q1);
    const W2=this.fk(P); const q2=Q().setFromUnitVectors(W2.p[c].clone().sub(W2.p[b]).normalize(),T2.clone().sub(W2.p[b]).normalize()).multiply(W2.q[b]); this.setWorldRot(P,W2,b,q2); }
  // orient a hand so that the held blade (+Z of the hand) points along dir
  aimBlade(P,side,dir){ const s=side==='R'?-1:1,b=BI[side==='R'?'rightLowerArm':'leftLowerArm'],c=b+1; let W=this.fk(P); const f=W.p[c].clone().sub(W.p[b]).normalize(); const z=dir.clone().normalize(); const x=f.clone().addScaledVector(z,-f.dot(z)); if(x.lengthSq()<1e-3)x.set(1,0,0).cross(z); x.normalize().multiplyScalar(s); const y=V().crossVectors(z,x);
    const q=Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z)); // forearm half twist
    const rel=W.q[b].clone().invert().multiply(q); const ax=V(1,0,0); const pr=ax.dot(V(rel.x,rel.y,rel.z)); const tw=new THREE.Quaternion(pr,0,0,rel.w).normalize(); if(tw.w<0)tw.set(-tw.x,-tw.y,-tw.z,-tw.w); const half=Q().slerp(tw,.6); P.q[b].multiply(half); W=this.fk(P); this.setWorldRot(P,W,c,q); }
  keypose(kp,out,H=this.H){ const k={...KP0,...kp}; const e=(a)=>Q().setFromEuler(new THREE.Euler(a[0]*D,a[1]*D,a[2]*D,'YXZ')); out.q.forEach(q=>q.identity());
    out.p.set(...k.h).multiplyScalar(H); out.q[0].copy(e(k.hr)); out.q[1].copy(e(k.s)); out.q[2].copy(e(k.c)); out.q[3].copy(e(lerpA([0,0,0],k.n,.4))); out.q[4].copy(e(lerpA([0,0,0],k.n,.6)));
    out.q[BI.leftUpperArm].setFromEuler(new THREE.Euler(0,-.6,-.9)); out.q[BI.rightUpperArm].setFromEuler(new THREE.Euler(0,.6,.9)); out.q[BI.leftLowerArm].setFromEuler(new THREE.Euler(0,-.4,0)); out.q[BI.rightLowerArm].setFromEuler(new THREE.Euler(0,.4,0));
    out.q[BI.leftLowerLeg].setFromEuler(new THREE.Euler(.3,0,0)); out.q[BI.rightLowerLeg].setFromEuler(new THREE.Euler(.3,0,0)); out.q[BI.leftUpperLeg].setFromEuler(new THREE.Euler(-.15,0,0)); out.q[BI.rightUpperLeg].setFromEuler(new THREE.Euler(-.15,0,0));
    // hand targets: k.free=1 -> relative to the chest frame (follows torso), else root space
    const cs=(a)=>{const v=V(...a).multiplyScalar(H); if(k.free){const W=this.fk(out);const r=V(0,1.3,0).multiplyScalar(H);return v.sub(r).applyQuaternion(W.q[2]).add(W.p[3].clone().addScaledVector(V(0,1,0).applyQuaternion(W.q[2]),-.17*H));}return v;}; const dirv=a=>{const v=V(...a);if(k.free)v.applyQuaternion(this.fk(out).q[2]);return v;};
    const fv=(a)=>{const v=V(...a).multiplyScalar(H); if(k.free){return v.sub(V(0,.93*H,0)).applyQuaternion(out.q[0]).add(out.p);}return v;}; const fd=a=>{const v=V(...a);if(k.free)v.applyQuaternion(out.q[0]);return v;};
    this.ik(out,'LF',fv(k.lf),1,fd(k.lfp)); this.ik(out,'RF',fv(k.rf),1,fd(k.rfp));
    if(!k.free){let W=this.fk(out); this.setWorldRot(out,W,15,e(k.lfr)); this.setWorldRot(out,W,19,e(k.rfr));} else {out.q[15].copy(e([35,0,0]));out.q[19].copy(e([35,0,0]));}
    this.ik(out,'RH',cs(k.R),1,dirv(k.Rp)); if(k.b)this.aimBlade(out,'R',dirv(k.b));
    if(k.two&&k.b){const W=this.fk(out);const h=W.p[12].clone().addScaledVector(dirv(k.b).normalize(),-.13*H).addScaledVector(V(0,0,0),0);this.ik(out,'LH',h,1,dirv(k.Lp));this.aimBlade(out,'L',dirv(k.b));} else this.ik(out,'LH',cs(k.L),1,dirv(k.Lp)); return out; }
  kpAt(K,t){ if(typeof K==='function')return {...KP0,...K(t)}; let i=0; while(i<K.length-1&&t>=K[i+1][0])i++; const a=K[i],b=K[Math.min(i+1,K.length-1)]; const A={...KP0,...a[1]}; if(a===b||t<=a[0])return A; const B={...KP0,...b[1]}; const x=ease[b[2]||'io'](clamp((t-a[0])/(b[0]-a[0]))); const o={}; for(const k in B){const u=A[k]??B[k],w=B[k]??A[k]; o[k]=Array.isArray(w)?lerpA(u,w,x):k==='two'||k==='free'?B[k]:mix(u??0,w??0,x);} if(!A.b||!B.b){o.b=B.b||A.b;} return o; }
  local(seg,t,out){ if(seg.clip)sample(seg.clip,warp(seg.warp??0,t-seg.t0),this.H,out); else this.keypose(this.kpAt(seg.kp,t-seg.t0),out); return out; }
  place(seg,prev){ if(seg.M)return seg.M; const P=this.tmp2; const M={th:0,T:V()};
    if(seg.hit){ const h=seg.hit; const tm=h.t; this.local(seg,tm,P); const W=this.fk(P,{p:BONES.map(()=>V()),q:BONES.map(Q)}); const tip=W.p[BI[LIMB[h.limb][2]]]; const v=tip.clone().sub(W.p[0]); M.th=h.dir-Math.atan2(v.x,v.z); const tg=typeof h.on==='function'?h.on():h.on; const r=tip.clone().applyAxisAngle(YUP,M.th); M.T.set(tg.x-r.x-Math.sin(h.dir)*(h.gap??.08),0,tg.z-r.z-Math.cos(h.dir)*(h.gap??.08)); }
    else if(seg.at){ const tr=seg.t0+(seg.ref??0); this.local(seg,tr,P); const yw=seg.kp?0:yawOf(P.q[0]); M.th=(seg.yaw??0)-yw; const r=(seg.kp?V():P.p.clone()).applyAxisAngle(YUP,M.th); M.T.set(seg.at[0]-r.x,seg.y??0,seg.at[1]-r.z); }
    else { this.evalSeg(prev,seg.t0,this.tmp); const pp=this.tmp.p.clone(),py=yawOf(this.tmp.q[0]); this.local(seg,seg.t0,P); M.th=(seg.yaw??py)-yawOf(P.q[0]); const r=P.p.clone().applyAxisAngle(YUP,M.th); M.T.set(pp.x-r.x,seg.y??0,pp.z-r.z); }
    return seg.M=M; }
  evalSeg(seg,t,out){ const i=this.track.indexOf(seg); const M=this.place(seg,this.track[i-1]); this.local(seg,t,out); out.p.applyAxisAngle(YUP,M.th).add(M.T); _q.setFromAxisAngle(YUP,M.th); out.q[0].premultiply(_q);
    if(seg.mv){const d=seg.mv(t); out.p.x+=d[0]||0;out.p.y+=d[1]||0;out.p.z+=d[2]||0; if(d[3]){_q.setFromAxisAngle(d[4]||V(1,0,0),d[3]);out.q[0].premultiply(_q);}} return out; }
  // evaluate at time t -> this.pose + FK in this.W
  eval(t,out=this.pose){ const T=this.track; let i=0; while(i<T.length-1&&t>=T[i+1].t0)i++; for(let k=0;k<=i;k++)this.place(T[k],T[k-1]); const a=new Pose(); this.evalSeg(T[i],t,a); const f=T[i].fade??.12; if(i>0&&t<T[i].t0+f){const b=this.evalSeg(T[i-1],t,new Pose()); a.copy(b.mix(a,ease.io(clamp((t-T[i].t0)/f))));} for(const ad of this.adds)ad(this,a,t); out.copy(a); this.fk(out); return out; }
  bone(n){return this.W.p[BI[n]];}
  at(t,n){const P=new Pose(),W={p:BONES.map(()=>V()),q:BONES.map(Q)};this.eval(t,P);this.fk(P,W);this.fk(this.pose);return W.p[BI[n]].clone();}
  bladeAt(t,side='R',len=1.05){const P=new Pose(),W={p:BONES.map(()=>V()),q:BONES.map(Q)};this.eval(t,P);this.fk(P,W);const i=side==='R'?12:8,s=side==='R'?-1:1;const o=V(s*.07,-.02,0).applyQuaternion(W.q[i]).add(W.p[i]),z=V(0,0,1).applyQuaternion(W.q[i]);return [o.clone().addScaledVector(z,.15),o.clone().addScaledVector(z,len)];}
  // VRoid face morphs: 7 = angry brows, 16 = angry eyes, 28 = clenched teeth
  frown(f){ if(!this.mo){this.mo=[];this.vrm.scene.traverse(o=>{if(o.morphTargetInfluences?.length===39)this.mo.push(o.morphTargetInfluences);});} for(const m of this.mo){m[7]=f.angry||0;m[16]=(f.angry||0)*.8;m[28]=f.teeth||0;m[21]=f.smile||0;m[5]=(f.smile||0)*.6;} }
  apply(o){ const P=this.pose; const n0=this.nodes[0]; n0.position.set(-P.p.x,P.p.y,-P.p.z); this.nodes.forEach((n,i)=>{if(n)n.quaternion.set(-P.q[i].x,P.q[i].y,-P.q[i].z,P.q[i].w);});
    const fl=o.fistL??1,fr=o.fistR??1; for(const[n,s,f,g]of this.fingers){const c=s==='left'?fl:fr,k=s==='left'?1:-1; if(f==='Thumb')n.rotation.set(0,k*(g==='Metacarpal'?.3:.5)*c,k*(g==='Metacarpal'?.35:.1)*c);else n.rotation.set(0,0,k*(.12+c*(g==='Distal'?.9:1.45)));}
    const ex=this.vrm.expressionManager; const face=o.face||{}; for(const e of['aa','ee','oh','ih','ou','blink','happy','sad','relaxed','Surprised'])ex.setValue(e,face[e]||0); }
}
export async function loadVRM(url){ const L=new GLTFLoader(); L.register(p=>new VRMLoaderPlugin(p)); const g=await L.loadAsync(url); VRMUtils.removeUnnecessaryVertices(g.scene); VRMUtils.combineSkeletons(g.scene); return g.userData.vrm; }
// recolour a texture on the CPU: fn(r,g,b)->[r,g,b], 0..1 sRGB
export function recolor(tex,fn){ if(!tex||!tex.image)return tex; const im=tex.image,c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height),a=d.data;for(let i=0;i<a.length;i+=4){const r=fn(a[i]/255,a[i+1]/255,a[i+2]/255);a[i]=r[0]*255;a[i+1]=r[1]*255;a[i+2]=r[2]*255;}x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=tex.colorSpace;t.flipY=tex.flipY;t.wrapS=tex.wrapS;t.wrapT=tex.wrapT;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t; }

// ---- cloth: verlet grid pinned on row 0
export class Cloth{ constructor(scene,{cols,rows,w0,w1,len,mat,ox=0}){ Object.assign(this,{cols,rows,w0,w1,len}); const n=cols*rows; this.p=new Float32Array(n*3);this.o=new Float32Array(n*3); const g=this.g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3),3)); const uv=new Float32Array(n*2),ix=[]; for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){uv[(r*cols+c)*2]=cols>1?c/(cols-1):0;uv[(r*cols+c)*2+1]=r/(rows-1);if(r<rows-1&&c<cols-1){const a=r*cols+c;ix.push(a,a+cols,a+1,a+1,a+cols,a+cols+1);}} g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(ix); this.mesh=new THREE.Mesh(g,mat);this.mesh.frustumCulled=false;scene.add(this.mesh);this.fresh=true; }
  width(r){return mix(this.w0,this.w1,(r/(this.rows-1))**.7);}
  step(pins,cols,wind,t,dt=1/24,grav=9){ const{cols:C,rows:R,p,o}=this; const sub=3,h=dt/sub,sl=this.len/(R-1); 
    if(this.fresh){for(let r=0;r<R;r++)for(let c=0;c<C;c++){const i=(r*C+c)*3,q=pins[c];p[i]=o[i]=q.x+wind.x*.02*r;p[i+1]=o[i+1]=q.y-r*sl*.8;p[i+2]=o[i+2]=q.z+wind.z*.02*r;}this.fresh=false;this.lp=pins.map(q=>q.clone());}
    for(let s=1;s<=sub;s++){ for(let c=0;c<C;c++){const i=c*3,a=this.lp[c],b=pins[c],k=s/sub;p[i]=mix(a.x,b.x,k);p[i+1]=mix(a.y,b.y,k);p[i+2]=mix(a.z,b.z,k);}
      for(let r=1;r<R;r++)for(let c=0;c<C;c++){const i=(r*C+c)*3; const tb=Math.sin(t*9+r*.9+c*.6)*.5+Math.sin(t*5.3-r*.55+c*1.3)*.5; const k=3.2; for(let a=0;a<3;a++){const v=(p[i+a]-o[i+a])/h; const wv=(a===0?wind.x:a===1?wind.y:wind.z)*(1+.45*tb)+(a===0?wind.z*.3*tb:a===2?-wind.x*.3*tb:tb*.8); let acc=(wv-v)*k-(a===1?grav:0); let nv=clamp(v+acc*h,-14,14); o[i+a]=p[i+a];p[i+a]+=nv*h;}}
      for(let it=0;it<5;it++){ for(let r=1;r<R;r++)for(let c=0;c<C;c++){const i=(r*C+c)*3; con(p,i,i-C*3,sl,r===1?0:.5,1); if(c>0)con(p,i,i-3,this.width(r)/(C-1),.5,1);}
        for(const k of cols)for(let i=C*3;i<p.length;i+=3)cap(p,i,k); }
      for(let r=1;r<R;r++)for(let c=0;c<C;c++){const i=(r*C+c)*3;con(p,i,i-C*3,sl*1.03,0,1,true);if(p[i+1]<.03)p[i+1]=.03;} }
    this.lp=pins.map(q=>q.clone()); this.g.attributes.position.array.set(p);this.g.attributes.position.needsUpdate=true;this.g.computeVertexNormals(); }
}
function con(p,i,j,L,share,st,only){const x=p[i]-p[j],y=p[i+1]-p[j+1],z=p[i+2]-p[j+2],d=Math.sqrt(x*x+y*y+z*z)+1e-6;if(only&&d<L)return;const k=(d-L)/d*st;p[i]-=x*k*(1-share);p[i+1]-=y*k*(1-share);p[i+2]-=z*k*(1-share);p[j]+=x*k*share;p[j+1]+=y*k*share;p[j+2]+=z*k*share;}
function cap(p,i,[a,b,r]){const bx=b.x-a.x,by=b.y-a.y,bz=b.z-a.z,x=p[i]-a.x,y=p[i+1]-a.y,z=p[i+2]-a.z;const k=clamp((x*bx+y*by+z*bz)/(bx*bx+by*by+bz*bz+1e-6));const dx=x-bx*k,dy=y-by*k,dz=z-bz*k,d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d<r&&d>1e-5){const s=(r-d)/d;p[i]+=dx*s;p[i+1]+=dy*s;p[i+2]+=dz*s;}}
