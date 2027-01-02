// Keadaan bersama antar modul, bahaya (hazard), dan kamera.
import {T,V,E,scene,cam,clamp,lerp,ss,rnd,angd,dist,TAU,POST,C} from './gfx.js';
import {FX,P} from './fx.js';
import {H} from './terrain.js';
export const G={t:0,slow:1,slowT:0,stop:0,me:null,pl:[],mobs:[],boss:null,bosses:[],host:true,hurt:()=>false,say:()=>{},toast:()=>{},float:()=>{},noJump:0,silent:0,hud:1,pause:0};
export const rng=s=>()=>{s=Math.imul(s^s>>>15,1|s);s^=s+Math.imul(s^s>>>7,61|s);return((s^s>>>14)>>>0)/4294967296};
// perlambatan dunia dan henti sesaat saat hantaman
export const hitstop=t=>{G.stop=Math.max(G.stop,t)},slowmo=(k,t)=>{G.slow=k;G.slowT=t};
// ---------- kamera
export const CAM={yaw:0,pitch:.08,dist:4.6,focus:V(),tr:0,rum:0,kx:0,ky:0,kz:0,fov:58,fovP:0,man:9,mode:'play',zoom:1,lock:null,cut:null,bossK:0,
  kick(a,d){this.tr=Math.min(1.25,this.tr+a);if(d){this.kx+=d.x*a*.9;this.ky+=(d.y||0)*a*.9;this.kz+=d.z*a*.9}},
  rumble(a){this.rum=Math.max(this.rum,a)},punch(f){this.fovP=Math.max(-16,Math.min(16,this.fovP+f))},
  // potongan adegan: f(k) -> {p,l,fov}
  scene(dur,f,end){this.cut={t:0,dur,f,end}},
  update(dt,rdt){
    const me=G.me;let c=V(),l=V(),fv=this.fov;
    if(this.cut){const q=this.cut;q.t+=rdt;const k=Math.min(1,q.t/q.dur),o=q.f(k);c.copy(o.p);l.copy(o.l);fv=o.fov||50;if(k>=1){this.cut=null;q.end?.()}}
    else if(this.mode==='free')return;
    else if(me){
      this.man+=rdt;const b=this.lock,p=me.p;this.bossK=lerp(this.bossK,b?1:0,Math.min(1,rdt*2));const k=this.bossK;
      if(b){const t=b.look||b.p;this.lt=(this.lt||t.clone()).lerp(t,Math.min(1,rdt*3));if(this.man>1.1){const w=Math.atan2(p.x-t.x,p.z-t.z);this.yaw+=angd(this.yaw,w)*Math.min(1,rdt*2.6);this.pitch=lerp(this.pitch,Math.max(b.pitch??.16,.15),Math.min(1,rdt*1.6))}}
      else if(this.man>2.2&&me.spd>2.5){this.yaw+=angd(this.yaw,me.yaw+Math.PI)*Math.min(1,rdt*.55);this.pitch=lerp(this.pitch,.07,Math.min(1,rdt*.5))}
      const f=V(p.x,p.y+1.5+k*.25,p.z);this.focus.x=lerp(this.focus.x,f.x,Math.min(1,rdt*14));this.focus.z=lerp(this.focus.z,f.z,Math.min(1,rdt*14));this.focus.y=lerp(this.focus.y,f.y,Math.min(1,rdt*(me.air?6:10)));
      const fast=clamp((me.spd-5)/5),wd=(b?lerp(4.6,5.2,k):4.3+fast*1.1)*this.zoom*(innerWidth<innerHeight?1.3:1);this.dist=lerp(this.dist,wd,Math.min(1,rdt*3.5));
      const cp=Math.cos(this.pitch),sy=Math.sin(this.yaw),cy=Math.cos(this.yaw),sh=.62*(1-k*.3);// bahu: tokoh sedikit di kiri layar
      c.set(this.focus.x+sy*cp*this.dist+cy*sh,this.focus.y+Math.sin(this.pitch)*this.dist+.1,this.focus.z+cy*cp*this.dist-sy*sh);const gy=H(c.x,c.z)+.45;if(c.y<gy)c.y=gy;
      l.set(this.focus.x+cy*sh,this.focus.y,this.focus.z-sy*sh);if(b&&k>.01){const d=Math.hypot(this.lt.x-p.x,this.lt.z-p.z),up=clamp((this.lt.y-this.focus.y)/Math.max(d,8),-.2,Math.min(b.up??.62,.13));l.x-=sy*6*k;l.z-=cy*6*k;l.y+=up*6*k}
      fv=this.fov+fast*5+k*4;
    }else return;
    this.zoom=lerp(this.zoom,1,Math.min(1,rdt*4));this.tr=Math.max(0,this.tr-rdt*1.55);const r=this.rum;this.rum=Math.max(0,this.rum-rdt*3);const s=this.tr*this.tr+r*r*.5,t=E.uT.value*1+performance.now()*.001,n=a=>Math.sin(t*a*1.1+a)+Math.sin(t*a*1.73+a*2.1)*.6;const m=this.shakeK??1;
    c.x+=n(31)*s*.26*m;c.y+=n(37)*s*.3*m;c.z+=n(29)*s*.26*m;c.x+=this.kx;c.y+=this.ky;c.z+=this.kz;const dk=Math.exp(-rdt*11);this.kx*=dk;this.ky*=dk;this.kz*=dk;
    cam.position.copy(c);E.uEye.value.set(this.focus.x,this.focus.y-.3,this.focus.z,!this.cut&&this.mode==='play'&&me?(this.lock?2.5:1.7):0);if(me?.exec){E.uEye.value.set(me.p.x,me.p.y+1,me.p.z,2.8)}cam.up.set(0,1,0);cam.lookAt(l);cam.rotateZ(n(23)*s*.018*m);this.fovP*=Math.exp(-rdt*7);const ff=(innerWidth<innerHeight?fv+14:fv)+this.fovP;if(Math.abs(cam.fov-ff)>.01){cam.fov=ff;cam.updateProjectionMatrix()}
  }};
// ---------- bahaya: dinilai di perangkat masing-masing terhadap pemain sendiri
const air=m=>m.p.y-H(m.p.x,m.p.z);
export const HZ={list:[],
  add(life,f,end){const h={t:0,life,f,end,pt:0};this.list.push(h);return h},
  update(dt){for(const h of this.list){h.pt=h.t;h.t+=dt;if(h.f?.(h.t,dt,h)===false||h.t>=h.life){h.dead=1;h.end?.()}}if(this.list.some(h=>h.dead))this.list=this.list.filter(h=>!h.dead)},
  clear(){this.list=[]},
  at(t,f){return this.add(t,null,f)},
  circle(x,z,r,dmg,o={}){const m=G.me;if(!m||m.dead)return;const d=Math.hypot(m.p.x-x,m.p.z-z);if(d<r+.3&&!(o.jump&&air(m)>1.1)&&!(o.in&&d<o.in))return G.hurt(dmg,{x,z,...o})},
  sphere(p,r,dmg,o={}){const m=G.me;if(!m||m.dead)return;if(Math.hypot(m.p.x-p.x,m.p.y+.9-p.y,m.p.z-p.z)<r+.5)return G.hurt(dmg,{x:p.x,z:p.z,...o})},
  cone(x,z,yaw,r,a,dmg,o={}){const m=G.me;if(!m||m.dead)return;const dx=m.p.x-x,dz=m.p.z-z;if(Math.hypot(dx,dz)<r&&Math.abs(angd(yaw,Math.atan2(dx,dz)))<a&&!(o.jump&&air(m)>1.1))return G.hurt(dmg,{x,z,...o})},
  line(x,z,yaw,hw,len,dmg,o={}){const m=G.me;if(!m||m.dead)return;const dx=m.p.x-x,dz=m.p.z-z,s=Math.sin(yaw),c=Math.cos(yaw),f=dx*s+dz*c,l=Math.abs(dx*c-dz*s);if(f>-.5&&f<len&&l<hw+.3&&!(o.jump&&air(m)>1.1))return G.hurt(dmg,{x:m.p.x-s,z:m.p.z-c,...o})},
  // cincin yang melebar; gap=[sudut,setengah lebar] celah aman
  ring(x,z,{v=16,r0=2,r1=34,w=1.1,dmg=100,gap,...o}){let hit=0;return this.add((r1-r0)/v,t=>{const m=G.me;if(!m||hit||m.dead)return;const r=r0+v*t,dx=m.p.x-x,dz=m.p.z-z,d=Math.hypot(dx,dz);if(Math.abs(d-r)<w&&air(m)<(o.hi||1.1)){if(gap&&gap.some(g=>Math.abs(angd(g[0],Math.atan2(dx,dz)))<g[1]))return;if(G.hurt(dmg,{x,z,...o}))hit=1}})}
};
