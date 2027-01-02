// Elemen, reaksi, sasaran, kerusakan.
import {T,V,C,clamp,lerp,rnd,pick,TAU,angd,dist,POST,flashAt,ss} from './gfx.js';
import {H} from './terrain.js';
import {P,SPR,FX,DEB,sparks,smoke,dust,fire,glow,chunks,boom,DUST} from './fx.js';
import {G,CAM,hitstop,slowmo} from './state.js';
import {SND} from './snd.js';
export const EL={api:{n:'Api',c:'#ff7a2e',c2:'#ff2408'},bumi:{n:'Bumi',c:'#ffc24a',c2:'#b06a1e'},air:{n:'Air',c:'#45c4ff',c2:'#1f5cff'},angin:{n:'Angin',c:'#8dffe0',c2:'#2fc8b0'},bayang:{n:'Bayang',c:'#b57aff',c2:'#4a1fb8'},petir:{n:'Petir',c:'#ffe866',c2:'#ff9a1e'},es:{n:'Es',c:'#bfeaff',c2:'#5a9aff'}};
// percikan khas tiap elemen
export function impact(p,el,k=1,dir){const e=EL[el]||EL.api,d=dir||V(0,.3,0);glow(p,e.c,.6*k,.1,1.6);sparks(p,'#fff4d8',6+8*k,7+6*k,{d,sp:.75});flashAt(p,e.c,.45*k,4+2*k,.18);
  if(el==='api')fire(p,5+7*k,.4+.25*k,e.c,e.c2,{d,sp:.8,v:[1,5*k+2]});
  else if(el==='bumi'){chunks(p,'#a88a5a',5+5*k,6,.13*k+.06);smoke(p,DUST.c,3+3*k,.5*k+.2)}
  else if(el==='air'){P.e(14+16*k,{p,c:'#dff6ff',c2:e.c2,i:1.5,v:[3,9+4*k],d,sp:.9,up:.5,l:[.25,.6],s:[.1,.03],k:1,str:26,g:16});P.e(3*k,{p,c:e.c,v:[0,.5],l:[.2,.35],s:[.4*k,1.3*k],k:8,i:1.4})}
  else if(el==='angin')P.e(8+8*k,{p,c:'#e8fff8',c2:e.c,i:1.5,v:[3,9],d,sp:.8,l:[.25,.55],s:[.34*k,.05],k:SPR.feather,spin:9,dr:2});
  else if(el==='bayang'){smoke(p,e.c,4+4*k,.55*k+.2,{add:.7,c2:e.c2});P.e(8*k,{p,c:'#ffffff',c2:e.c,i:2,v:[1,6],l:[.3,.7],s:[.14,.02],k:9,spin:3})}
  else if(el==='petir'){for(let i=0;i<1+k;i++)FX.bolt(p,V(p.x+rnd(-1,1)*1.6*k,p.y+rnd(-.9,1.5)*k,p.z+rnd(-1,1)*1.6*k),e.c,{w:.05+.02*k,life:.16,br:1})}}
// daftar yang bisa diserang
export function targets(){const o=[];for(const m of G.mobs)if(!m.dead)o.push({p:m.mid,r:m.rad,hh:m.hgt*.5,e:m,m:1});const b=G.boss;if(b&&b.awake)for(const h of b.hitPts())o.push({p:h.p,r:h.r,hh:h.r,e:b,m:h.m,part:h.b});return o}
export function nearest(p,yaw,max=9){let b=null,bs=1e9;for(const t of targets()){const dx=t.p.x-p.x,dz=t.p.z-p.z,d=Math.hypot(dx,dz)-t.r;if(d>max||Math.abs(t.p.y-p.y-1)>t.hh+3.4)continue;const s=d+Math.abs(angd(yaw,Math.atan2(dx,dz)))*1.7-(t.m>1?2:0);if(s<bs){bs=s;b=t}}return b}
// ayunan jarak dekat. mengembalikan jumlah yang kena
export function strike(h,a){const best=new Map(),reach=a.range+(h.reach||0);for(const t of targets()){const dx=t.p.x-h.p.x,dz=t.p.z-h.p.z,d=Math.hypot(dx,dz),e=d-t.r;if(e>reach||Math.abs(t.p.y-h.p.y-1.1)>t.hh+(a.vr||1.7))continue;if(a.arc<6&&e>.5&&Math.abs(angd(h.yaw,Math.atan2(dx,dz)))>a.arc/2+Math.atan2(t.r,d))continue;const o=best.get(t.e);if(!o||t.m>o.m||(t.m===o.m&&e<o.ee)){t.ee=e;best.set(t.e,t)}}
  for(const t of best.values()){const d=V(h.p.x-t.p.x,0,h.p.z-t.p.z),l=Math.max(.01,d.length());const q=V(t.p.x+d.x/l*Math.min(t.r,l)*.9,clamp(h.p.y+1.15,t.p.y-t.hh*.9,t.p.y+t.hh*.9),t.p.z+d.z/l*Math.min(t.r,l)*.9);deal(h,t,{...a,q})}return best.size}
export function area(h,p,r,a){const best=new Map();for(const t of targets()){const d=Math.hypot(t.p.x-p.x,t.p.z-p.z)-t.r;if(d>r||t.p.y-t.hh-p.y>(a.vr||r)+2||p.y-t.p.y-t.hh>(a.vr||r)+2)continue;const o=best.get(t.e);if(!o||t.m>o.m)best.set(t.e,t)}for(const t of best.values())deal(h,t,{...a,from:p});return best.size}
export function ray(h,p,yaw,len,w,a){const s=Math.sin(yaw),c=Math.cos(yaw),best=new Map();for(const t of targets()){const dx=t.p.x-p.x,dz=t.p.z-p.z,f=dx*s+dz*c,l=Math.abs(dx*c-dz*s);if(f<-t.r||f>len+t.r||l>w+t.r||Math.abs(t.p.y-p.y-1)>t.hh+2.4)continue;const o=best.get(t.e);if(!o||t.m>o.m)best.set(t.e,t)}for(const t of best.values())deal(h,t,a);return best.size}
const REL=id=>G.save?.rel?.includes(id);
// reaksi dua elemen
function react(h,e,el,p){if(!el)return 1;const now=G.t,o=e.el&&now<e.elT?e.el:null;let k=1;
  const say=(n,c)=>G.float(n,V(p.x,p.y+1.1,p.z),c,1.25);
  if(o&&o!==el&&!(e.rcd>now)){e.rcd=now+.6;const has=(a,b)=>(o===a&&el===b)||(o===b&&el===a),E1=EL[o];
    if(el==='angin'){say('PUSARAN '+E1.n.toUpperCase(),EL.angin.c);FX.tornado(V(p.x,H(p.x,p.z),p.z),E1.c,3.6,5,1,{c2:EL.angin.c,w:3});P.e(40,{p,ring:3,c:E1.c,c2:EL.angin.c,up:.3,v:[0,2],l:[.5,1],s:[.3,.05],i:1.8,sw:{p,w:7},k:SPR.feather});for(const m of G.mobs)if(!m.dead&&m.s<3&&dist(m.p,p)<7)m.pull?.(p,7);later(.12,()=>area(h,p,6,{dmg:.9,el:null,poise:6,tag:E1.c,q:null}))}
    else if(el==='bumi'){say('KRISTAL',EL.bumi.c);h.shield=Math.max(h.shield||0,h.mhp*.18);h.shT=10;FX.dome(h.p.clone().add(V(0,1,0)),E1.c,1.5,.9);P.e(14,{p,c:E1.c,v:[2,6],up:.8,l:[.5,1],s:[.3,.12],k:SPR.glass,spin:8,g:9,i:1.8});SND.play('glass1',{v:.6,pos:p})}
    else if(el==='bayang'||o==='bayang'){say('KIKIS',EL.bayang.c);e.weak=now+8;FX.ball(p,EL.bayang.c,1.8,.5,{rim:1,c2:'#1a0a3a'})}
    else if(has('api','air')){say('UAP',"#ffe0c0");k=1.8;smoke(p,'#ffffff',16,1.3,{v:[1,5]});SND.play('steam',{v:.8,pos:p})}
    else if(has('api','petir')){say('LEDAKAN','#ff9a6a');later(.05,()=>{boom(p,'#ffb04a',4.2,{c2:'#ff3a6a',deb:4});SND.play('boomS',{v:1,pos:p});CAM.kick(.35);area(h,p,4.6,{dmg:1.5,el:null,poise:16,kb:9,up:6,tag:'#ff9a6a'})})}
    else if(has('air','petir')){say('SENGATAN','#b59aff');const L=[e,...G.mobs.filter(m=>m!==e&&!m.dead&&dist(m.p,p)<9).slice(0,3)];let q=p;L.forEach((m,i)=>later(i*.07,()=>{const t=m.mid||p;FX.bolt(q,t,'#c9b0ff',{w:.1,life:.22});SND.play('zap1',{v:.7,pos:t});q=t.clone();m.stun?.(1);if(m!==G.boss)deal(h,{p:t,r:1,e:m,m:1},{dmg:.8,el:null,poise:10,tag:'#c9b0ff'})}))}
    if(el==='angin'||el==='bumi')e.el=null;else if(k===1&&el!=='bayang'&&o!=='bayang')e.el=null;if(k>1)e.el=null;
  }else if(el!=='angin'&&el!=='bumi'){e.el=el;e.elT=now+7}
  return k}
const later=(t,f)=>FX.later(t,f);export {later};
/* a: dmg pengali, el, poise, kb dorong, up angkat, hv 0..2, q titik kena, tag warna angka */
export function deal(h,t,a){if(h.remote||a.ghost)return;const e=t.e,p=a.q||V(t.p.x,t.p.y,t.p.z),boss=e===G.boss;const k=react(h,e,a.el,p),cr=Math.random()<.14+(h.crit||0);let d=h.atk*a.dmg*t.m*k*rnd(.94,1.06)*(cr?1.6:1)*(h.dmgK?.()??1);if(e.weak>G.t)d*=1.25;if(boss&&e.st==='stun')d*=REL('berat')?1.9:1.55;d=Math.max(1,Math.round(d));
  const dx=t.p.x-(a.from||h.p).x,dz=t.p.z-(a.from||h.p).z,l=Math.max(.01,Math.hypot(dx,dz)),kx=dx/l,kz=dz/l;
  G.float(d,V(p.x+rnd(-.5,.5),p.y+.6+rnd(.5),p.z+rnd(-.5,.5)),a.tag||(a.el||k>1?EL[a.el||h.el]?.c:'#fff'),cr||k>1?1.35:a.hv?1.15:1);
  if(!a.soft)impact(p,a.el||h.el,a.hv===2?2:a.hv?1.4:1,V(kx*.6,.45,kz*.6));
  if(boss){const em=e.u;em.uFlash.value=Math.max(em.uFlash.value,a.hv?.16:.08);if(!a.soft&&a.hv)chunks(p,'#8a7a70',5,7,.2)}
  e.hitFx?.(a);h.gain?.((boss?1.5:1)*(a.en??(a.hv?3.4:2)));h.combo?.();
  const m={d,po:a.poise??(a.hv===2?16:a.hv?9:5),kx:kx*(a.kb||0),kz:kz*(a.kb||0),up:a.up||0,hv:a.hv||0};
  if(G.host)e.damage(m);else{G.send?.({t:'dm',b:boss?1:0,i:e.id,...m,el:a.el});e.hp=Math.max(1,e.hp-d)}return d}
