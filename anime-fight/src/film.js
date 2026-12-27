import * as THREE from 'three';
import { Actor, Cloth, loadVRM, loadClips, recolor, ease, clamp, mix, sstep, BI } from './actor.js';
import { buildWorld, U, toonMat, rng } from './world.js';
import { FX, Post, C } from './fx.js';
export const FPS=24, V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), HP=Math.PI/2, PI=Math.PI, UP=V(0,1,0);
const S={}; export { S };
// ------------------------------------------------------------------ setup
export async function init(W,H,ss=1){
  const r=S.r=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'}); r.setSize(W,H); r.outputColorSpace=THREE.LinearSRGBColorSpace; document.body.appendChild(r.domElement); S.W=W;S.H=H;
  const sc=S.scene=new THREE.Scene(); S.cam=new THREE.PerspectiveCamera(35,W/H,.05,900); S.sun=new THREE.DirectionalLight(0xffffff,3); S.amb=new THREE.AmbientLight(0xffffff,1); sc.add(S.sun,S.sun.target,S.amb);
  S.world=buildWorld(sc); S.xp=[0,3].map(i=>{const p=S.world.pillars[i].clone();sc.add(p);return p;}); S.fx=new FX(sc); S.post=new Post(r,W,H,ss);
  const names=[]; for(const s of SHOTS){for(const T of[s.A,s.B])if(T)for(const g of T)if(g.clip)names.push(g.clip);}
  const [va,vb]=await Promise.all([loadVRM('/models/HairSample_Male.vrm'),loadVRM('/models/Sakurada_Fumiriya.vrm'),loadClips(names)]);
  S.A=new Actor(va,sc); S.B=new Actor(vb,sc); S.A.name='A';S.B.name='B';
  const lum=(r,g,b)=>.3*r+.59*g+.11*b, memo=new Map(), rc=(m,k,fn,fn2)=>{if(fn2)m.userData.alt={};for(const n of['map','shadeMultiplyTexture','emissiveMap']){const t=m[n];if(!t)continue;const key=t.uuid+k;if(!memo.has(key))memo.set(key,recolor(t,fn));if(fn2){const k2=key+'G';if(!memo.has(k2))memo.set(k2,recolor(t,fn2));m.userData.alt[n]=[memo.get(key),memo.get(k2)];}m[n]=memo.get(key);}};
  S.mats={A:[],B:[]};
  for(const m of S.A.vrm.materials){ const n=m.name; m.userData.k=/HAIR/.test(n)?'hair':/Iris/.test(n)?'iris':/Tops/.test(n)?'tops':/Bottoms/.test(n)?'bot':/Shoes/.test(n)?'shoe':/FACE|EYE/.test(n)?'face':'skin'; const k=m.userData.k;
    if(k==='iris')rc(m,'i',(r,g,b)=>{const l=lum(r,g,b);return[l*.35,l*1.15+.06,Math.min(1,l*1.7+.12)];},(r,g,b)=>{const l=lum(r,g,b);return[Math.min(1,l*2.6+.3),Math.min(1,l*1.7+.12),l*.35];}); if(k==='hair')rc(m,'g',(r,g,b)=>[r,g,b],(r,g,b)=>{const l=Math.min(1,lum(r,g,b)*2.4);return[Math.min(1,.86+l*.3),.55+l*.42,.1+l*.5];}); if(k==='bot')rc(m,'b',(r,g,b)=>{const l=lum(r,g,b);return[l*.55,l*.7,l*1.25+.03];}); if(k==='shoe')rc(m,'s',(r,g,b)=>{const l=lum(r,g,b);return[Math.min(1,l*2.2+.25),l*.5,l*.45];}); S.mats.A.push(m); }
  for(const m of S.B.vrm.materials){ const n=m.name; m.userData.k=/HAIR/.test(n)?'hair':/Iris/.test(n)?'iris':/Tops|Neck/.test(n)?'tops':/Bottoms/.test(n)?'bot':/Shoes/.test(n)?'shoe':/FACE|EYE/.test(n)?'face':'skin'; const k=m.userData.k;
    if(k==='hair')rc(m,'h',(r,g,b)=>{const l=Math.min(1,lum(r,g,b)*1.12+.2);return[l*.95,l*.96,Math.min(1,l*1.06)];}); if(k==='iris')rc(m,'i',(r,g,b)=>{const l=lum(r,g,b);return[Math.min(1,l*1.9+.2),l*.28,l*.3];}); if(/Brow/.test(n))rc(m,'w',(r,g,b)=>[.45,.45,.52]);
    if(k==='tops')rc(m,'t',(r,g,b)=>{const s=Math.max(r,g,b)-Math.min(r,g,b),l=lum(r,g,b);return s>.35?[.8,.06,.1]:l>.45?[l*.42,l*.1,l*.14]:[l*.75+.02,l*.6,l*.8+.02];}); if(k==='bot')rc(m,'b',(r,g,b)=>{const l=lum(r,g,b);return[l*.75,l*.6,l*.8];}); S.mats.B.push(m); }
  for(const a of['A','B'])for(const m of S.mats[a]){ if(m.userData.k==='hair'&&a==='B'){m.color?.setRGB(1,1,1.04);m.shadeColorFactor?.setRGB(.52,.5,.68);}if(m.userData.k==='hair'&&a==='A'){m.color?.setRGB(.8,.86,1.15);}m.userData.c0=m.color?.clone(); if(m.rimLightingMixFactor!==undefined)m.rimLightingMixFactor=0; if(m.parametricRimFresnelPowerFactor!==undefined){m.parametricRimFresnelPowerFactor=4.5;m.parametricRimLiftFactor=0;} }
  const cloth=(a,b,edge)=>toonMat(`alb=gl_FrontFacing?${a}:${b};float e=min(min(vUv.x,1.-vUv.x)*${edge[1]},(1.-vUv.y)*${edge[2]});alb=mix(${edge[0]},alb,step(.055,e));alb*=mix(.25,1.,step(.02,e));occ=1.;alb*=.9+.1*step(.5,fract(vUv.x*3.+.2));`,{},{side:THREE.DoubleSide,mask:1});
  const red=cloth('vec3(.78,.05,.07)','vec3(.62,.03,.06)',['vec3(1.,.62,.2)','.35','1.2']);
  S.scarf=[new Cloth(sc,{cols:3,rows:16,w0:.1,w1:.2,len:1.25,mat:red}),new Cloth(sc,{cols:3,rows:12,w0:.09,w1:.17,len:.85,mat:red})];
  const wg=new THREE.TorusGeometry(.092,.042,8,26).rotateX(HP).scale(1,1.15,.95);{const p=wg.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getX(i),p.getZ(i));p.setY(i,p.getY(i)+Math.cos(a)*-.022+Math.sin(a*3)*.006);}wg.computeVertexNormals();} S.wrap=new THREE.Mesh(wg,toonMat(`alb=vec3(.75,.05,.07)*(.8+.2*step(.35,fract(vUv.y*3.+vUv.x*2.)));`,{},{mask:1}));sc.add(S.wrap);
  const cp=cloth('vec3(.5,.02,.05)','vec3(.055,.045,.075)',['vec3(.75,.55,.25)','1.','1.']); S.cape=new Cloth(sc,{cols:11,rows:15,w0:.5,w1:1.35,len:1.3,mat:cp});
  const cg=new THREE.CylinderGeometry(.125,.09,.13,24,1,true,PI*.22,PI*1.56);S.collar=new THREE.Mesh(cg,toonMat('alb=gl_FrontFacing?vec3(.07,.05,.09):vec3(.55,.03,.06);alb=mix(alb,vec3(.75,.55,.25),step(.9,vUv.y));',{},{side:THREE.DoubleSide,mask:1}));sc.add(S.collar);
  S.sword={};for(const[k,col]of[['A',[.35,1.1,2.]],['B',[2.,.2,.2]]]){const g=new THREE.Group();const s=new THREE.Shape();const L=.98;for(let i=0;i<=10;i++){const z=i/10*L,c=.05*(z/L)**2;s[i?'lineTo':'moveTo'](z,c+.0);}for(let i=10;i>=0;i--){const z=i/10*L,c=.05*(z/L)**2;s.lineTo(z-(i===10?.05:0),c+.034);}const bg=new THREE.ExtrudeGeometry(s,{depth:.008,bevelEnabled:false}).rotateY(-HP).translate(.004,-.017,.12);const bm=new THREE.MeshBasicMaterial();bm.color.setRGB(col[0]*.8+.5,col[1]*.8+.5,col[2]*.8+.5);const b=new THREE.Mesh(bg,bm);const hd=new THREE.Mesh(new THREE.CylinderGeometry(.013,.014,.26,8).rotateX(HP),toonMat(`alb=mix(vec3(.08),vec3(.5,.42,.25),step(.5,fract(vUv.y*9.)));`));hd.position.z=-.02;const gd=new THREE.Mesh(new THREE.CylinderGeometry(.042,.042,.012,12).rotateX(HP),toonMat('alb=vec3(.72,.55,.25);'));gd.position.z=.11;g.add(b,hd,gd);sc.add(g);S.sword[k]={g,b,col};}
  let t=0;for(const s of SHOTS){s.t0=t;t+=s.dur;} S.total=t; return {total:t,n:SHOTS.length};
}
// ------------------------------------------------------------------ moods
const c3=(a)=>new THREE.Color(...a);
const MOOD={
 night:{top:[.006,.01,.05],mid:[.022,.028,.13],low:[.15,.085,.26],orb:[.86,.86,1.05],ok:0,size:.24,stars:1,cloud:.45,fog:[.075,.055,.17],sun:[.78,.82,1.02],amb:[.24,.25,.46],storm:0,rim:[.35,.5,1.1]},
 red:{top:[.018,.003,.012],mid:[.11,.01,.028],low:[.5,.07,.04],orb:[1.2,.22,.14],ok:0,size:.24,stars:.3,cloud:.85,fog:[.17,.022,.035],sun:[.95,.62,.58],amb:[.34,.17,.25],storm:1,rim:[1.2,.2,.12]},
 clash:{top:[.006,.006,.035],mid:[.045,.018,.095],low:[.3,.08,.13],orb:[1.0,.42,.3],ok:0,size:.24,stars:.2,cloud:.9,fog:[.09,.03,.09],sun:[.95,.74,.6],amb:[.27,.2,.36],storm:1.5,rim:[1.2,.7,.2]},
 dawn:{top:[.045,.11,.36],mid:[.33,.24,.42],low:[.86,.36,.17],orb:[1.5,.9,.42],ok:1,size:.085,stars:.12,cloud:.5,fog:[.42,.21,.22],sun:[1.0,.78,.6],amb:[.33,.29,.44],storm:0,rim:[1.3,.75,.35]} };
const mm=(a,b,k)=>{const o={};for(const n in a)o[n]=Array.isArray(a[n])?a[n].map((x,i)=>mix(x,b[n][i],k)):n==='ok'?(k<.5?a[n]:b[n]):mix(a[n],b[n],k);return o;};
// ------------------------------------------------------------------ choreography helpers
const deg=x=>x*PI/180;
const recoil=(s0,dir,st=1)=>(a,P,t)=>{const x=t-s0;if(x<0||x>1.6)return;const e=st*Math.exp(-x*4.2)*(1-Math.exp(-x*45));const ax=V(0,1,0).cross(V(Math.sin(dir),0,Math.cos(dir)));a.addWorld(P,1,ax,.32*e);a.addWorld(P,2,ax,.42*e);a.addWorld(P,3,ax,.4*e);a.addWorld(P,4,ax,.55*e);P.p.x+=Math.sin(dir)*.18*e;P.p.z+=Math.cos(dir)*.18*e;P.p.y-=.05*e;};
const reach=(limb,s0,tg,w=.1,hold=.06)=>(a,P,t)=>{const k=t<s0?sstep(s0-w,s0,t):1-sstep(s0+hold,s0+hold+.18,t);if(k>0)a.ik(P,limb,tg(),k);};
const look=(tg,w=.7)=>(a,P,t)=>{const W=a.fk(P);const h=W.p[4].clone().add(V(0,.06,0));const d=tg(t).clone().sub(h).normalize();const f=V(0,0,1).applyQuaternion(W.q[4]);const q=new THREE.Quaternion().setFromUnitVectors(f,d);const ang=2*Math.acos(clamp(Math.abs(q.w)));const k=Math.min(1,1/(ang+1e-4))*w;const id=new THREE.Quaternion();const h1=id.clone().slerp(q,k*.4),h2=id.clone().slerp(q,k*.6);a.setWorldRot(P,W,3,h1.multiply(W.q[3]));const W2=a.fk(P);a.setWorldRot(P,W2,4,h2.multiply(W2.q[4]));};
const guard=(w)=>(a,P,t)=>{const k=w(t);if(k<=0)return;const W=a.fk(P);const q=W.q[2],o=W.p[3];const f=(x,y,z)=>V(x,y,z).multiplyScalar(a.H).applyQuaternion(q).add(o);a.ik(P,'LH',f(.02,.09,.3),k,V(.5,-1,.1).applyQuaternion(q));a.ik(P,'RH',f(-.02,.03,.36),k,V(-.5,-1,.1).applyQuaternion(q));};
const cross=(w)=>(a,P,t)=>{const k=w(t);if(k<=0)return;const W=a.fk(P);const q=W.q[2],o=W.p[3];const f=(x,y,z)=>V(x,y,z).multiplyScalar(a.H).applyQuaternion(q).add(o);a.ik(P,'LH',f(-.13,.1,.3),k,V(.7,-1,.2).applyQuaternion(q));a.ik(P,'RH',f(.13,.1,.35),k,V(-.7,-1,.2).applyQuaternion(q));};
const jit=(t,a,s=1)=>[Math.sin(t*61*s)*a,Math.sin(t*47*s+1)*a,Math.sin(t*53*s+2)*a];
// key poses (root space, hip height = 1, facing +z, +x = left)
const K={
 stand:{h:[0,.985,0],lf:[.1,.085,.05],rf:[-.1,.085,-.03],L:[.3,.95,.02],R:[-.3,.95,.02],Lp:[.4,0,-1],Rp:[-.4,0,-1],s:[1,0,0],c:[1,0,0]},
 stanceA:{h:[0,.84,-.02],hr:[6,-32,0],s:[7,6,0],c:[7,10,0],n:[2,18,0],lf:[.14,.085,.34],rf:[-.18,.085,-.34],lfr:[0,10,0],rfr:[0,-50,0],L:[.1,1.3,.46],R:[-.14,1.2,.2],Lp:[.7,-1,0],Rp:[-.7,-1,0]},
 stanceB:{h:[0,.9,-.02],hr:[2,28,0],s:[3,-4,0],c:[3,-8,0],n:[0,-16,0],lf:[.16,.085,-.3],rf:[-.12,.085,.28],lfr:[0,50,0],rfr:[0,-8,0],L:[.2,1.02,.12],R:[-.12,1.22,.42],Lp:[.7,-1,-.3],Rp:[-.7,-1,0]},
 duck:{h:[0,.5,-.06],hr:[24,-22,0],s:[22,0,0],c:[16,8,0],n:[-26,12,0],lf:[.2,.085,.36],rf:[-.22,.12,-.34],lfr:[0,14,0],rfr:[30,-40,0],L:[.12,.86,.42],R:[-.2,.7,.2]},
 slide:{h:[.05,.42,-.12],hr:[22,28,6],s:[14,-6,0],c:[10,-14,0],n:[-26,-14,0],lf:[.3,.085,-.38],rf:[-.18,.085,.42],lfr:[0,60,0],rfr:[0,0,0],L:[.34,.09,.26],R:[-.34,.95,-.26],Lp:[.6,.3,-1],Rp:[-.4,-.2,-1]},
 knock:{free:1,h:[0,1,0],hr:[-58,0,0],s:[24,0,0],c:[22,0,0],n:[24,0,0],L:[.32,1.42,.62],R:[-.36,1.32,.62],Lp:[1,-.6,0],Rp:[-1,-.6,0],lf:[.16,.42,.62],rf:[-.16,.26,.56]},
 tumble:{free:1,h:[0,1,0],hr:[-100,0,0],s:[-14,0,0],c:[-14,0,0],n:[-20,0,0],L:[.72,1.5,-.1],R:[-.72,1.6,.05],lf:[.2,.2,.1],rf:[-.16,.42,.42]},
 dash:{free:1,h:[0,.86,0],hr:[62,0,0],s:[-4,0,0],c:[-6,0,0],n:[-46,0,0],L:[.36,.92,-.34],R:[-.36,.92,-.34],Lp:[.6,0,-1],Rp:[-.6,0,-1],lf:[.12,.1,-.06],rf:[-.1,.42,.3]},
 wind:{h:[0,.7,-.12],hr:[4,-62,0],s:[8,-14,0],c:[6,-20,0],n:[-2,70,0],lf:[.16,.085,.4],rf:[-.24,.085,-.4],lfr:[0,20,0],rfr:[0,-70,0],L:[.16,1.2,.5],R:[-.42,1.02,-.42],Rp:[-.5,.1,-1]},
 smash:{h:[.02,.78,.22],hr:[14,34,0],s:[10,12,0],c:[8,22,0],n:[-6,-44,0],lf:[.18,.085,.5],rf:[-.18,.16,-.5],lfr:[0,0,0],rfr:[40,-10,0],L:[.34,1.05,-.12],R:[-.02,1.36,1.0],Rp:[-1,-.3,0]},
 kneel:{h:[0,.5,-.05],hr:[16,0,0],s:[18,0,0],c:[14,0,0],n:[14,0,0],lf:[.16,.085,.3],rf:[-.14,.12,-.36],rfr:[60,0,0],L:[.18,.62,.32],R:[-.26,.1,.22],Rp:[-.6,.3,-1]},
 charge:{h:[0,.66,-.1],hr:[4,-52,0],s:[8,-12,0],c:[8,-14,0],n:[-2,66,0],lf:[.2,.085,.42],rf:[-.26,.085,-.36],lfr:[0,10,0],rfr:[0,-70,0],L:[-.34,.94,-.2],R:[-.38,.86,-.26],Lp:[.4,-1,.6],Rp:[-1,0,-.8]},
 fire:{h:[0,.7,.08],hr:[8,-8,0],s:[8,0,0],c:[4,4,0],n:[-8,4,0],lf:[.18,.085,.48],rf:[-.22,.085,-.46],lfr:[0,8,0],rfr:[0,-45,0],L:[.06,1.36,.62],R:[-.06,1.3,.62],Lp:[1,-.6,0],Rp:[-1,-.6,0]},
 float:{free:1,h:[0,1,0],hr:[-6,0,0],s:[-4,0,0],c:[-6,0,0],n:[14,0,0],L:[.5,1.1,.14],R:[-.5,1.1,.14],lf:[.09,.08,-.04],rf:[-.08,.2,.1]},
 raise:{free:1,h:[0,1,0],hr:[-8,0,0],s:[-8,0,0],c:[-10,0,0],n:[6,0,0],L:[.32,1.98,.1],R:[-.32,1.98,.1],Lp:[1,-.2,-.3],Rp:[-1,-.2,-.3],lf:[.09,.08,-.04],rf:[-.08,.24,.14]},
 hurl:{free:1,h:[0,1,0],hr:[30,0,0],s:[14,0,0],c:[14,0,0],n:[-24,0,0],L:[.18,1.3,.62],R:[-.18,1.3,.62],Lp:[1,-.5,0],Rp:[-1,-.5,0],lf:[.1,.16,-.3],rf:[-.1,.3,-.1]},
 scream:{h:[0,.8,0],hr:[-4,0,0],s:[-10,0,0],c:[-14,0,0],n:[-22,0,0],lf:[.24,.085,.08],rf:[-.24,.085,-.08],lfr:[0,30,0],rfr:[0,-30,0],L:[.44,1.02,.1],R:[-.44,1.02,.1],Lp:[1,-.3,-.6],Rp:[-1,-.3,-.6]},
 hand:{h:[0,.94,.02],hr:[10,-10,0],s:[8,0,0],c:[8,0,0],n:[8,8,0],lf:[.12,.085,.2],rf:[-.12,.085,-.16],L:[.28,.92,.04],R:[-.08,.98,.82],Rp:[-.8,-1,0]},
 sit:{h:[0,.24,-.1],hr:[-16,0,0],s:[12,0,0],c:[14,0,0],n:[-4,0,0],lf:[.2,.085,.62],rf:[-.16,.085,.72],lfr:[-10,10,0],rfr:[-10,-10,0],L:[.36,.08,-.32],R:[-.26,.46,.3],Lp:[.5,0,-1],Rp:[-1,-.2,0]},
 // sword
 sw0:{two:1,h:[0,.84,-.02],hr:[5,-26,0],s:[6,4,0],c:[5,8,0],n:[0,14,0],lf:[.14,.085,.32],rf:[-.17,.085,-.34],rfr:[0,-50,0],R:[-.06,1.06,.36],Rp:[-1,-.8,0],b:[.12,.7,.7]},
 swHi:{two:1,h:[0,.9,-.06],hr:[-4,-34,0],s:[-6,-4,0],c:[-8,-8,0],n:[6,28,0],lf:[.14,.085,.34],rf:[-.17,.085,-.3],rfr:[0,-50,0],R:[-.12,1.78,.02],Rp:[-1,.2,.2],b:[-.15,.55,-.85]},
 swDn:{two:1,h:[0,.68,.12],hr:[18,14,0],s:[14,4,0],c:[14,8,0],n:[-18,-12,0],lf:[.17,.085,.52],rf:[-.17,.12,-.46],rfr:[25,-20,0],R:[0,.92,.62],Rp:[-1,-.4,0],b:[.05,-.35,1]},
 swMid:{two:1,h:[0,.78,.06],hr:[8,0,0],s:[8,0,0],c:[8,0,0],n:[-6,0,0],lf:[.16,.085,.44],rf:[-.17,.085,-.42],rfr:[0,-35,0],R:[-.03,1.22,.52],Rp:[-1,-.6,0],b:[.25,.75,.62]},
 swR:{two:1,h:[0,.8,-.04],hr:[4,-52,0],s:[6,-14,0],c:[6,-16,0],n:[0,66,0],lf:[.16,.085,.4],rf:[-.2,.085,-.36],rfr:[0,-70,0],R:[-.42,1.22,-.12],Rp:[-1,-.3,-.6],b:[-.6,.3,-.75]},
 swL:{two:1,h:[0,.76,.1],hr:[8,42,0],s:[6,14,0],c:[6,16,0],n:[0,-58,0],lf:[.2,.085,.4],rf:[-.16,.12,-.44],rfr:[25,-10,0],R:[.34,1.18,.34],Rp:[-.6,-1,0],b:[.95,.12,.2]},
 swLo:{two:1,h:[0,.66,-.02],hr:[16,38,0],s:[14,14,0],c:[8,14,0],n:[-14,-50,0],lf:[.2,.085,.3],rf:[-.18,.12,-.44],rfr:[25,-10,0],R:[.34,.72,.16],Rp:[-.6,-1,0],b:[.75,-.5,-.4]},
 swUp:{two:1,h:[0,.92,.1],hr:[-8,-24,0],s:[-8,-10,0],c:[-8,-12,0],n:[-4,34,0],lf:[.16,.085,.38],rf:[-.17,.14,-.4],rfr:[25,-20,0],R:[-.26,1.7,.42],Rp:[-1,-.2,0],b:[-.5,.8,.35]},
 swHold:{h:[0,.92,0],hr:[0,-30,0],s:[2,0,0],c:[2,4,0],n:[4,22,0],lf:[.16,.085,.2],rf:[-.18,.085,-.24],rfr:[0,-45,0],L:[.32,.95,.02],R:[-.36,.95,.08],Rp:[-1,0,-.8],b:[-.35,-.62,.7]},
};
const wob=(k,a=.012,f=2.2)=>(t)=>({...k,h:[k.h[0],k.h[1]+Math.sin(t*f)*a,k.h[2]],c:[(k.c||[4,0,0])[0]+Math.sin(t*f+.6)*1.6,(k.c||[4,0,0])[1],0]});
const free=(k)=>({...k,free:1,lf:k.lf&&[k.lf[0],k.lf[1]+.12,k.lf[2]*.8],rf:k.rf&&[k.rf[0],k.rf[1]+.3,k.rf[2]*.7]});
const A=()=>S.A,B=()=>S.B; const at=(a,s,b)=>()=>a().at(s,b);
const P0=(x,y,z)=>()=>V(x,y,z);
const orbit=(c,r,a,y)=>[c[0]+Math.sin(a)*r,y,c[2]+Math.cos(a)*r];
const L3=(a,b,k)=>a.map((x,i)=>mix(x,b[i],k));
const track=(a,b,off)=>{const p=a().bone(b);return[p.x+off[0],p.y+off[1],p.z+off[2]];};
export const lib={K,MOOD,mm,recoil,reach,look,guard,cross,jit,wob,free,A,B,at,P0,orbit,L3,track,deg,C,ease,clamp,mix,sstep,rng,V,HP,PI,UP,THREE,S,BI};
import { makeShots } from './shots.js';
export const SHOTS=makeShots(lib);
// ------------------------------------------------------------------ per-frame evaluation
function sOf(sh,t){let s=sh.s0||0,r=1;if(!sh.sp)return s+t;for(const[d,v]of sh.sp){r=v;if(t<=d)return s+t*v;s+=d*v;t-=d;}return s+t*r;}
function tOf(sh,s){let x=s-(sh.s0||0),t=0,r=1;if(!sh.sp)return x;for(const[d,v]of sh.sp){r=v;if(x<=d*v)return t+x/v;x-=d*v;t+=d;}return t+x/r;}
const restPt=(a,i,p)=>p.clone().sub(a.rest[i]).applyQuaternion(a.W.q[i]).add(a.W.p[i]);
const PINS=(()=>{const o=[];for(let i=0;i<11;i++){const a=PI*(i/10)*1.12-.06*PI;o.push([Math.cos(a)*.185,0,-Math.sin(a)*.105]);}return o;})();
function caps(a){const w=a.W.p,h=a.H;const hd=w[4].clone().add(V(0,.09*h,0).applyQuaternion(a.W.q[4]));return[[w[0],w[2],.135*h],[w[2],w[3],.125*h],[hd,hd,.115*h],[w[6],w[7],.055*h],[w[7],w[8],.045*h],[w[10],w[11],.055*h],[w[11],w[12],.045*h],[w[13],w[14],.085*h],[w[14],w[15],.06*h],[w[17],w[18],.085*h],[w[18],w[19],.06*h],[w[15],w[16],.045*h]];}
let last=null;
function pose(sh,s,t){ for(const k of['A','B']){const a=S[k];const T=sh[k]; a.vrm.scene.visible=!!T; if(!T)continue; a.track=T;a.adds=(sh[k+'add']||[]);} for(const k of['A','B'])if(sh[k])S[k].eval(s); }
function simulate(sh,s,t,dt,first){ const w=sh.wind||[1.6,.25,.5]; const wA=typeof w==='function'?V(...w(s,t)):V(...w),wB=sh.windB?V(...sh.windB):wA;let wv=wA;
  for(const k of['A','B']){const a=S[k],T=sh[k];if(!T)continue;wv=k==='A'?wA:wB;const ex=sh[k+'x']?sh[k+'x'](s,t):{};a.apply({face:ex.face,fistL:ex.fistL,fistR:ex.fistR}); if(first){a.vrm.humanoid.update();a.vrm.scene.updateMatrixWorld(true);a.vrm.springBoneManager?.reset();} for(const j of a.vrm.springBoneManager?.joints||[]){j.settings.gravityDir.set(wv.x*.09,-1*(j.settings._g0??=j.settings.gravityPower)+wv.y*.09,wv.z*.09);j.settings._l??=j.settings.gravityDir.length;const L=j.settings.gravityDir.length();j.settings.gravityPower=L;j.settings.gravityDir.normalize();} a.vrm.update(dt);a.frown(ex.face||{});}
  const st=sh.A?S.A:null; for(const c of S.scarf)c.mesh.visible=!!st; S.wrap.visible=!!st; if(st){ const n=st.rest[3]; const w0=wA.clone(); if(first)S.scarf.forEach(c=>c.fresh=true); const cc=caps(st).slice(0,3).concat(caps(st).slice(7,11)); [[.045,-.085],[-.05,-.08]].forEach(([x,z],i)=>{const pins=[-1,0,1].map(j=>restPt(st,2,n.clone().add(V(x+j*.045,.012,z))));S.scarf[i].step(pins,cc,w0.clone().multiplyScalar(i?1.15:1),t+i*3.1,dt,7);}); S.wrap.position.copy(restPt(st,2,n.clone().add(V(0,.022,.008))));S.wrap.quaternion.copy(st.W.q[2]); }
  const sb=sh.B?S.B:null; S.cape.mesh.visible=S.collar.visible=!!sb&&!sh.nocape; if(sb){ if(first)S.cape.fresh=true; const n=sb.rest[3]; const pins=PINS.map(p=>restPt(sb,2,n.clone().add(V(p[0],p[1]-.045+Math.abs(p[0])*-.12,p[2]+.005)))); S.cape.step(pins,caps(sb),wB.clone().multiplyScalar(1.05),t,dt,8); S.collar.position.copy(restPt(sb,2,n.clone().add(V(0,.035,-.012))));S.collar.quaternion.copy(sb.W.q[2]).multiply(new THREE.Quaternion().setFromAxisAngle(UP,PI*0)); } }
function sideFx(k,s,t,sh){ const a=S[k],x=sh[k+'x']?sh[k+'x'](s,t):{}; const sw=S.sword[k]; const on=sh[k]&&x.sword>0; sw.g.visible=!!on; if(on){const i=BI.rightHand;const q=a.W.q[i];sw.g.quaternion.copy(q);sw.g.position.copy(V(-.075,-.022,0).multiplyScalar(a.H).applyQuaternion(q).add(a.W.p[i]));sw.b.scale.z=clamp(x.sword,.01);const z=V(0,0,1).applyQuaternion(q);const col=x.gold?C.gold:k==='A'?C.cy:C.red;const mid=sw.g.position.clone().addScaledVector(z,.12+.49*x.sword);S.fx.quad(mid,1,.075,.6*x.sword,col,.55,0,z);S.fx.quad(mid,0,.22,.62*x.sword,col,.3,0,z);}
  // materials
  const g=x.gold||0; for(const m of S.mats[k]){const u=m.userData;if(!m.parametricRimColorFactor)continue;const rm=x.rim||S.mood.rim;const f=u.k==='face'?0:u.k==='skin'?.45:u.k==='hair'?.5:.8;m.parametricRimColorFactor.setRGB(rm[0]*f,rm[1]*f,rm[2]*f);if(u.k==='hair'){m.color.copy(u.c0);const on=g>=.5;if(u.alt)for(const n in u.alt)m[n]=u.alt[n][on?1:0];if(on)m.color.setRGB(1.15,1.05,.95);if(k==='A')m.shadeColorFactor?.setRGB(on?.95:.45,on?.52:.45,on?.22:.6);m.emissive?.setRGB(on?.1:0,on?.05:0,0);}if(u.k==='iris'){const e=x.eye||0;if(u.alt)for(const n in u.alt)m[n]=u.alt[n][g>.3?1:0];m.emissive?.setRGB(...(k==='A'?(g>.3?[.9*e,.6*e,.05*e]:[.05*e,.45*e,.8*e]):[.9*e,.03*e,.05*e]));}}
  if(x.aura)S.fx.aura(a,t,x.aura,...(x.gold>.4?[C.gold,C.orange]:k==='A'?[C.blue,C.cy]:[C.red,C.vio])); if(x.arcs)S.fx.arcs(a,t,x.arcs,x.gold>.4?C.gold:k==='A'?C.cy:C.red);
  if(x.eyeGlow){for(const e of[.032,-.032]){const p=restPt(a,4,a.rest[4].clone().add(V(e*a.H,.062*a.H,.085*a.H)));const d=clamp(p.distanceTo(S.cam.position)*.03,.02,.22);const cc=k==='A'?(g>.3?C.gold:C.cy):C.red;S.fx.quad(p,6,d*1.5*x.eyeGlow,d*1.5*x.eyeGlow,cc,.7,0);S.fx.glow(p,d*.3,cc,.35*x.eyeGlow);}}
}
export function events(){const E=[];for(const sh of SHOTS){for(const h of sh.hits||[])E.push({t:sh.t0+tOf(sh,h.s),k:h.k||'hit',pw:h.pw||1,imp:h.imp||0});for(const e of sh.snd||[])E.push({t:sh.t0+e[0],k:e[1],pw:e[2]??1,d:e[3]});E.push({t:sh.t0,k:'cut',pw:0,d:sh.dur,n:sh.n});}return E.sort((a,b)=>a.t-b.t);}
export function frame(f,noRender){ const T=(f+.5)/FPS; let i=0;while(i<SHOTS.length-1&&T>=SHOTS[i+1].t0-1e-6)i++; const sh=SHOTS[i],t=T-sh.t0,s=sOf(sh,t); const dt=1/FPS; const cont=last&&last.f===f-1&&last.i===i; S.fx.begin(S.cam);
  if(!cont){ // warm up cloth & hair from the shot start
    const n0=Math.max(0,Math.round(t*FPS)); const W0=54; for(let k=0;k<W0+n0;k++){const tt=k<W0?0:(k-W0)/FPS; const ss=sOf(sh,tt);pose(sh,ss,tt);simulate(sh,ss,tt+(k<W0?(k-W0)*dt:0),dt,k===0);} }
  last={f,i}; pose(sh,s,t); simulate(sh,s,t,dt,false);
  // mood
  let m=typeof sh.mood==='function'?sh.mood(s,t):MOOD[sh.mood||'night']; S.mood=m; for(const[u,k]of[['skyTop','top'],['skyMid','mid'],['skyLow','low'],['orbCol','orb'],['fogCol','fog'],['sunCol','sun'],['ambCol','amb']])U[u].value.setRGB(...m[k]);U.orbKind.value=m.ok;U.orbSize.value=m.size;U.stars.value=m.stars;U.cloud.value=m.cloud;U.storm.value=m.storm; U.orbDir.value.set(...(sh.orb||(m.ok?[.12,.07,-1]:[0,.27,-1]))).normalize(); U.sunDir.value.set(...(sh.sun||[-.45,.62,.6])).normalize(); S.sun.position.copy(U.sunDir.value).multiplyScalar(10);S.sun.color.setRGB(...m.sun);S.sun.intensity=2.9;S.amb.color.setRGB(...m.amb);S.amb.intensity=1.15;
  S.world.update(T); const cr=sh.craters||[];U.crater.value.forEach((v,j)=>{const c=cr[j];if(c){const g=c[4]===undefined?1:ease.out(clamp((t-tOf(sh,c[4]))/.16));v.set(c[0],c[1],c[2]*Math.max(g,.001),c[3]*g);}else v.set(0,0,0,0);}); U.crackCol.value.setRGB(...(sh.crack?sh.crack(s,t):[0,0,0]));
   S.xp.forEach((p,j)=>{const q=(sh.xp||[])[j];p.visible=!!q&&t<tOf(sh,q[2]);if(q)p.position.set(q[0],0,q[1]);}); S.world.torii.visible=!sh.notorii; for(let j=0;j<3;j++){U.pl.value[j].w=0;} let np=0;const light=(p,c,w)=>{if(np<3&&w>0){U.pl.value[np].set(p.x,p.y,p.z,w*.5);U.plc.value[np].setRGB(...c);np++;}};
  // shadows
  for(let j=0;j<24;j++)U.cap.value[j].set(0,-99,0,.01),U.capB.value[j].set(0,-99,0,.01); [S.A,S.B].forEach((a,k)=>{if(!sh[k?'B':'A']){U.actC.value[k].set(999,0,999);return;}U.actC.value[k].copy(a.W.p[0]);caps(a).forEach((c,j)=>{U.cap.value[k*12+j].set(c[0].x,c[0].y,c[0].z,c[2]);U.capB.value[k*12+j].set(c[1].x,c[1].y,c[1].z,0);});});
  // camera
  const c=sh.cam(s,t),cam=S.cam; cam.fov=c.f||35; const hs=(c.h??.012); cam.position.set(c.p[0]+Math.sin(T*1.7)*hs,c.p[1]+Math.sin(T*2.3+1)*hs,c.p[2]+Math.sin(T*1.3+2)*hs); if(!c.under)cam.position.y=Math.max(cam.position.y,.1);
  let po={bloom:.8,rad:0,chr:0,sl:0,flash:0,imp:0,fade:0,vig:.38,sat:1.1,bar:0,slc:[1,1,1],cen:null,flashc:[1,1,1],tint:[1,1,1],fadec:[0,0,0],impc:[.9,.05,.08],...(sh.post?sh.post(s,t):{})}; let shake=(c.sh||0);
  S.world.pillars.forEach((p,j)=>p.visible=!(sh.broken||[]).includes(j)&&Math.hypot(p.position.x-cam.position.x,p.position.z-cam.position.z)>(sh.clr||4)); cam.updateMatrixWorld(); const FXx=S.fx;
  FXx.keep=[];for(const k of['A','B'])if(sh[k]&&!sh.nokeep)for(const b of['head','chest','hips'])FXx.keep.push(S[k].bone(b).clone()); let focus=null; const hits=(sh.hits||[]).map((h,j)=>{const th=tOf(sh,h.s),x=t-th;return{h,j,x,xs:s-h.s};});
  for(const{h,j,x,xs}of hits){ if(x<-.001)continue; const pw=h.pw||1; const p=h._p??=(h.on?h.on():V()); const xx=.4*x+.6*xs+.012; const seed=(sh.t0*7+j*3.7)%50+1; const col=h.col||C.white; if(!h.quiet){FXx.impact(p,xx,pw,col,seed,h.dir&&V(...h.dir),h.k==='jab'); shake+=pw*.055*Math.exp(-x*7);po.rad+=(h.k==='jab'?.04:.11)*Math.min(pw,2)*Math.exp(-x*9);po.chr+=.0014*Math.min(pw,2)*Math.exp(-x*10);if(x<.07&&h.k!=='jab')po.flash=Math.max(po.flash,.35*Math.min(1,pw*.6)*(1-x/.07)); light(p,col,2.2*pw*Math.exp(-x*9));focus=focus||(x<.35?p:null);} const fr=Math.floor(x*FPS+.01); if(h.imp&&fr<h.imp){po.imp=fr%4<2?1:2;if(h.impRed)po.imp=3;po.seed=fr+j*3;focus=p;} if(h.dust)FXx.dust(V(p.x,h.gy??0,p.z),xx,h.dust,seed,{dir:h.ddir&&V(...h.ddir),col:h.dcol,up:h.up,life:h.life,n:h.dn}); if(h.deb)FXx.debris(V(p.x,h.gy??0,p.z),xx,h.deb,seed+2,{h:h.dh,dir:h.ddir&&V(...h.ddir)}); if(h.ring){const k=x/.7;if(k<1){const rr=h.ring*ease.out(k);FXx.ball(p,rr,col,(1-k)*.9,2);}} if(h.gring){const k=x/.6;if(k<1){const rr=h.gring*ease.out(k);const pts=[];for(let q=0;q<=48;q++){const a=q/48*2*PI;pts.push(V(p.x+Math.cos(a)*rr,.08,p.z+Math.sin(a)*rr));}FXx.line(pts,.09*(1-k)+.02,col,1-k,false);}} }
  // trails
  for(const tr of sh.tr||[]){ if(s<tr.s0||s>tr.s1+.12)continue; const a=S[tr.a]; const al=(tr.al||1)*(s>tr.s1?1-(s-tr.s1)/.12:1); const col=tr.col||(tr.a==='A'?C.cy:C.red); if(tr.b==='blade')FXx.swordTrail(a,s,tr.d||.13,col,al,'R',tr.len||1.05);else FXx.limbTrail(a,s,tr.d||.14,tr.b,tr.w||.09,col,al*.8); }
  pose(sh,s,t); for(const k of['A','B']){S.sword[k].g.visible=false;if(sh[k])sideFx(k,s,t,sh);}
  if(sh.fx)sh.fx(s,t,FXx,light);
  const sk=(n)=>(Math.sin(T*97+n*3.1)+Math.sin(T*151+n*1.7))*.5*shake; cam.up.set(0,1,0);cam.lookAt(c.l[0]+sk(1),c.l[1]+sk(2),c.l[2]+sk(3)); cam.position.x+=sk(4)*.6;cam.position.y+=sk(5)*.6; cam.rotateZ((c.r||0)+sk(6)*.12); cam.updateProjectionMatrix();cam.updateMatrixWorld();
  FXx.end(); if(noRender)return; if(po.imp)po.flash=0,po.chr=0; const u=S.post.u; for(const k of['bloom','rad','chr','sl','flash','imp','fade','vig','sat','bar'])u[k].value=po[k]; u.slc.value.setRGB(...po.slc);u.flashc.value.setRGB(...po.flashc);u.tint.value.setRGB(...po.tint);u.fadec.value.setRGB(...po.fadec);u.impc.value.setRGB(...po.impc);u.seed.value=(po.seed??Math.floor(f/2))%97;u.time.value=T; const cn=po.cen||focus; if(cn){const q=(cn.isVector3?cn.clone():V(...cn)).project(cam);u.cen.value.set(clamp(q.x*.5+.5,.1,.9),clamp(q.y*.5+.5,.1,.9));}else u.cen.value.set(.5,.5);
  if(sh.text){const x=S.post.tx;x.clearRect(0,0,S.W,S.H);sh.text(x,s,t,S.W,S.H);S.post.tt.needsUpdate=true;u.txa.value=1;}else u.txa.value=0;
  S.post.render(S.scene,cam); return sh.n; }
Object.assign(window,{init,frame,events,S,SHOTS});
