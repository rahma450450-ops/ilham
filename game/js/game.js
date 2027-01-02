// Simulasi permainan. Tuan rumah (atau pemain solo) menjalankan musuh; tiap perangkat menilai sendiri apakah heronya kena.
import {T,V,C,clamp,lerp,rnd,angd,dist,scene,cam,load,Actor,setArena,FX,CAM,SND,ARENA,tele,glowM} from './world.js';
import {HEROES,BOSSES} from './data.js';
import {NET} from './net.js';
export const G={on:false,players:[],enemies:[],hz:[],tasks:[],me:null,boss:null,phase:'',dt:0,now:0,slow:0,stop:0,inp:{x:0,z:0,atk:0,dodge:0,s1:0,s2:0,ult:0},ui:{},stats:{},get host(){return !NET.on||NET.host}};
const ui=(n,...a)=>G.ui[n]?.(...a),RED='#ff2255';
const TAU=Math.PI*2,dir=a=>V(Math.sin(a),0,Math.cos(a)),yawTo=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
export const after=(t,f)=>G.tasks.push({t,f});
export const tween=(d,f,end)=>G.tasks.push({t:0,d,k:0,f,end,tw:1});
const MAIN=p=>Math.hypot(p.x,p.z)<ARENA.r,COURT=p=>Math.hypot(p.x,p.z-ARENA.cz)<ARENA.cr,BR=p=>Math.abs(p.x)<ARENA.bw&&p.z>ARENA.r-3&&p.z<ARENA.cz-ARENA.cr+3;
function bound(p){ // jaga agar tetap di lantai yang terbuka
  const a=G.area;if((a!=='court'&&MAIN(p))||(a!=='main'&&COURT(p))||(a==='all'&&BR(p)))return;
  const c=[];const push=(x,z,r)=>{const d=Math.hypot(p.x-x,p.z-z)||1;c.push([x+(p.x-x)/d*(r-.02),z+(p.z-z)/d*(r-.02)])};
  if(a!=='court')push(0,0,ARENA.r);if(a!=='main')push(0,ARENA.cz,ARENA.cr);if(a==='all')c.push([clamp(p.x,-ARENA.bw+.02,ARENA.bw-.02),clamp(p.z,ARENA.r-3,ARENA.cz-ARENA.cr+3)]);
  let b=c[0];for(const q of c)if(Math.hypot(p.x-q[0],p.z-q[1])<Math.hypot(p.x-b[0],p.z-b[1]))b=q;p.x=b[0];p.z=b[1];
}
// ================= PEMAIN
export class Player{
  constructor(id,hero,lv,pts,relic,name,gltf){
    Object.assign(this,{id,hero,name,relic,H:HEROES[hero],lv});const H=this.H;this.act=new Actor(gltf,1);this.p=this.act.g.position;this.yaw=Math.PI;
    this.max=this.hp=Math.round(H.hp*(1+.09*(lv-1))*(1+.07*pts.tahan));this.atk=H.atk*(1+.085*(lv-1))*(1+.06*pts.kuat);this.spd=H.spd*(1+.02*pts.gesit);
    this.cdk=(1-.03*Math.min(12,pts.fokus))*(relic==='sunyi'?.8:1);this.dgk=(1+.05*pts.gesit)*(hero==='snc'?1.35:1);
    this.st='move';this.t=0;this.cd={s1:0,s2:0};this.cdm={s1:H.s1.cd*this.cdk,s2:H.s2.cd*this.cdk};this.ult=0;this.dg=2;this.inv=0;this.combo=0;this.idle={snc:'idle',ghost:'idle',onehit:'idle'}[hero]||'guard';this.buf={};
    this.local=false;this.net={x:0,z:0,y:0,a:0};this.act.play(this.idle);
  }
  get alive(){return this.hp>0}
  anim(n,o={}){this.act.play(n,o);if(this.local)NET.send({t:'an',n,o})}
  set(st,t){this.st=st;this.t=t;this.t0=t}
  target(r=15){let b=null,bd=r;for(const e of G.enemies){if(e.hp<=0||e.fake)continue;const d=dist(this.p,e.p)-e.rad;if(d<bd){bd=d;b=e}}return b}
  face(t){if(t)this.yaw=yawTo(this.p,t.p||t)}
  lowK(){return this.hero==='agoun'?1+1*Math.pow(1-this.hp/this.max,1.25):1}
  update(dt){
    if(!this.local){const n=this.net,k=Math.min(1,dt*12);this.p.x=lerp(this.p.x,n.x,k);this.p.z=lerp(this.p.z,n.z,k);this.p.y=lerp(this.p.y,n.y,k);this.yaw+=angd(this.yaw,n.a)*k;this.act.g.rotation.y=this.yaw;this.deco(dt);this.act.update(dt);return}
    const I=G.inp,ct=G.phase==='fight'||G.phase==='walk';
    if(G.bot&&ct)G.bot(this,I);
    for(const k of['atk','dodge','s1','s2','ult']){if(I[k]>0){I[k]-=dt;this.buf[k]=1}else this.buf[k]=0}
    for(const k in this.cd)this.cd[k]=Math.max(0,this.cd[k]-dt);this.dg=Math.min(2,this.dg+dt*.62*this.dgk);this.inv=Math.max(0,this.inv-dt);this.t-=dt;this.comboT=(this.comboT||0)-dt;
    for(const k of['phase','shield','mute','flip','prime'])if(this[k]>0)this[k]=Math.max(0,this[k]-dt);
    let mx=I.x,mz=I.z;const ml=Math.min(1,Math.hypot(mx,mz));if(this.flip>0){mx=-mx;mz=-mz}
    const cy=CAM.yaw,wx=mx*Math.cos(cy)+mz*Math.sin(cy),wz=-mx*Math.sin(cy)+mz*Math.cos(cy),want=ml>.15?Math.atan2(wx,wz):null;this.want=want;
    const slow=this.slowed?.5:1;this.slowed=false;
    if(this.hp>0&&ct){
      const free=this.st==='move',canc=this.st==='atk';
      if(this.buf.dodge&&(free||canc||(this.st==='skill'&&this.cancel))&&this.dg>=1)this.dodge(want);
      else if(free||(canc&&this.t<this.t0*.3)){
        if(this.buf.ult&&this.ult>=100&&!this.mute)this.skill('ult');
        else if(this.buf.s1&&!this.cd.s1&&!this.mute)this.skill('s1');
        else if(this.buf.s2&&!this.cd.s2&&!this.mute)this.skill('s2');
        else if(this.buf.atk)this.attack();
      }
    }
    if(this.st==='move'){
      if(this.hp>0&&want!==null&&ct){const s=this.spd*ml*slow*(this.phase>0?1.35:1);this.yaw+=angd(this.yaw,want)*Math.min(1,dt*14);this.p.x+=Math.sin(want)*s*dt;this.p.z+=Math.cos(want)*s*dt;this.loop('run',s/3.9);
        this.stepT=(this.stepT||0)-dt*s;if(this.stepT<0){this.stepT=2.1;SND.play('step',{v:.3});}}
      else if(this.hp>0){this.loop(this.idle,1);const t=this.target(9);if(t&&ct)this.yaw+=angd(this.yaw,yawTo(this.p,t.p))*Math.min(1,dt*5)}
    }else{
      if(this.mv&&this.t>this.mv.e){this.p.x+=this.mv.x*dt;this.p.z+=this.mv.z*dt}
      if(this.t<=0&&this.st!=='down'){if(this.st==='fall'){this.set('getup',.75);this.inv=1.1;this.anim('getup',{dur:.75});}else this.set('move',0);this.mv=null}
    }
    for(const e of G.enemies)if(e.hp>0&&!e.fake&&!this.ghosting){const d=dist(this.p,e.p),m=e.rad*.8+.35;if(d<m&&d>.01&&!(this.st==='dodge')){this.p.x+=(this.p.x-e.p.x)/d*(m-d);this.p.z+=(this.p.z-e.p.z)/d*(m-d)}}
    bound(this.p);this.act.g.rotation.y=this.yaw;this.deco(dt);this.act.update(dt);
    if(this.hp<=0&&this.st==='down')this.reviveTick(dt);
  }
  loop(n,sp){if(this.lp!==n||this.act.cur!==n){this.lp=n;this.act.play(n,{speed:sp,fade:.14});NET.send({t:'an',n,o:{speed:sp,fade:.14}})}else this.act.acts[n].timeScale=sp}
  deco(dt){ // tampilan status
    const al=this.phase>0?.38:this.alphaT??1;this.act.alpha(al);
    if(this.hero==='agoun'&&this.hp>0&&this.hp<this.max*.5&&Math.random()<.35)FX.p(V(this.p.x+rnd(-.4,.4),rnd(.2,1.7),this.p.z+rnd(-.4,.4)),V(0,rnd(1.5,3),0),'#ff3b30',.5,.16,0);
    if(this.shield>0){if(!this.dome){this.dome=new T.Mesh(new T.SphereGeometry(1.15,20,14),glowM('#3ff0d6'));scene.add(this.dome)}this.dome.position.set(this.p.x,1,this.p.z);this.dome.material.uniforms.a.value=.35+.1*Math.sin(G.now*6)}else if(this.dome){scene.remove(this.dome);this.dome=null}
  }
  attack(){
    const H=this.H;if(this.comboT<=0)this.combo=0;const c=H.combo[this.combo%H.combo.length];this.combo=(this.combo+1)%H.combo.length;const t=this.target(c.range+5);
    if(t)this.face(t);else if(this.want!==null)this.yaw=this.want;
    this.set('atk',c.dur);this.comboT=c.dur+.45;let st=c.step;if(t){const d=dist(this.p,t.p)-t.rad-.9;st=clamp(d,0,Math.max(c.step,Math.min(3.6,c.step+2.4)))}
    const dv=dir(this.yaw).multiplyScalar(st/c.hit);this.mv={x:dv.x,z:dv.z,e:c.dur-c.hit};this.anim(c.anim,{dur:c.dur*1.12,fade:.06});SND.play(c.slash?'slash':'whoosh',{v:.55,r:c.big?.85:1.1});
    const yaw=this.yaw,id=this.atkId=(this.atkId||0)+1;
    after(c.hit,()=>{if(this.atkId!==id||this.st!=='atk')return;cast(this,'swing',{i:H.combo.indexOf(c),y:+yaw.toFixed(2)})});
  }
  dodge(want){
    this.dg--;this.atkId++;this.perf=0;const back=want===null;const t=this.target(12);if(back&&t)this.face(t);else if(!back)this.yaw=want;
    const D=(this.hero==='snc'?6.4:5.1)*(back?.8:1),dur=this.hero==='snc'?.44:.52,d=dir(back?this.yaw+Math.PI:this.yaw).multiplyScalar(D/dur*1.05);this.set('dodge',dur);this.dgT=G.now;this.inv=Math.max(this.inv,dur*.78);this.mv={x:d.x,z:d.z,e:.03};
    this.anim(back?'flip':'roll',{dur:dur*1.25,fade:.05,from:back?.05:.02});SND.play('dodge',{v:.7});for(let i=0;i<7;i++)FX.p(V(this.p.x+rnd(-.3,.3),.15,this.p.z+rnd(-.3,.3)),V(-d.x*.15,rnd(.3,1.4),-d.z*.15),'#cfd4e6',.4,.25,0);
  }
  skill(k){
    const t=this.target(18);if(t)this.face(t);else if(this.want!==null)this.yaw=this.want;this.atkId++;this.cancel=false;
    if(k==='ult'){this.ult=0;this.inv=2;G.stats.ult=(G.stats.ult||0)+1;ui('cutin',this.hero,this.H.ult.name);SND.play('ult',{v:.9});CAM.zoom=.72;after(.75,()=>CAM.zoom=1);if(!NET.on)G.slow=Math.max(G.slow,.55)}
    else this.cd[k]=this.cdm[k];
    const q=t?t.p:dir(this.yaw).multiplyScalar(6).add(this.p);cast(this,this.hero+'_'+k,{x:+q.x.toFixed(2),z:+q.z.toFixed(2),y:+this.yaw.toFixed(2),i:t?t.id:0,lk:+this.lowK().toFixed(2)});
  }
  lock(t,o={}){if(!this.local)return;this.set('skill',t);this.mv=null;if(o.inv)this.inv=Math.max(this.inv,o.inv);this.cancel=!!o.cancel}
  goTo(x,z,d,o={}){if(!this.local)return;const sx=this.p.x,sz=this.p.z;this.ghosting=1;tween(d,k=>{const e=o.lin?k:1-(1-k)**2;this.p.x=lerp(sx,x,e);this.p.z=lerp(sz,z,e);this.p.y=o.h?Math.sin(k*Math.PI)*o.h:0;bound(this.p)},()=>{this.ghosting=0;this.p.y=0})}
  hurt(d,h={}){ // dipanggil hanya untuk hero lokal
    if(this.hp<=0||G.phase!=='fight')return false;
    if(this.counter>G.now){this.counter=0;const t=this.target(20);this.inv=1;cast(this,'onehit_counter',{x:t?t.p.x:this.p.x,z:t?t.p.z:this.p.z,i:t?t.id:0});return false}
    if(this.inv>0||this.phase>0){if(this.st==='dodge'&&!this.perf&&G.now-this.dgT<(this.relic==='waktu'?.42:.3)){this.perf=1;this.perfect(d)}return false}
    if(this.hero==='ghost'&&Math.random()<.12){ui('pop',this.p,'TEMBUS','#c9a8ff');this.inv=.3;return false}
    if(this.shield>0){this.shield=0;this.inv=.6;SND.play('glass');FX.burst(V(this.p.x,1,this.p.z),'#3ff0d6',20,6);ui('pop',this.p,'TERTAHAN','#3ff0d6');return false}
    if(this.hold){this.hold.d+=d;d*=.2}
    d=Math.round(d*rnd(.94,1.06));this.hp=Math.max(0,this.hp-d);G.stats.taken=(G.stats.taken||0)+d;this.act.flash=1;this.act.m.u.uFlashC.value.set('#ff3048');ui('pop',this.p,'-'+d,'#ff5a6a');ui('hurt',d/this.max);CAM.kick(.35+d/this.max);SND.play('hurt',{v:.8});SND.play('hit2',{v:.8});this.inv=.55;
    if(this.hp<=0){this.down();return true}
    if(!this.hold&&this.st!=='skill'){this.atkId++;if(d>this.max*.2||h.kb){this.set('fall',.62);this.anim('fall',{dur:.75,fade:.06});const a=h.x!==undefined?yawTo(h,this.p):this.yaw+Math.PI,v=dir(a).multiplyScalar(5);this.yaw=a+Math.PI;this.mv={x:v.x,z:v.z,e:.25};this.inv=1.5}else{this.set('hit',.24);this.act.flinch=1;this.mv=null}}
    return true;
  }
  perfect(d){
    G.stats.perf=(G.stats.perf||0)+1;this.addUlt(12);this.dg=Math.min(2,this.dg+1);this.inv=Math.max(this.inv,.5);if(!NET.on)G.slow=this.relic==='waktu'?1.25:.8;SND.play('perfect',{v:.9,r:1.3});SND.play('parry',{v:.35,r:1.5});ui('perfect');
    FX.shock(this.p,'#bfe8ff',4,.5);if(this.hero==='onehit'){this.prime=4;ui('pop',this.p,'SIAP 3x','#ffd15c')}if(this.relic==='cermin'){const t=this.target(20);if(t)damage(this,t,this.atk*2.2,{c:'#ff8ae2'})}
  }
  addUlt(v){this.ult=Math.min(100,this.ult+v*(this.relic==='hampa'?1.4:1))}
  heal(v){if(this.hp<=0)return;const q=Math.round(Math.min(v,this.max-this.hp));this.hp+=q;if(q){ui('pop',this.p,'+'+q,'#5dffa0');FX.burst(V(this.p.x,.5,this.p.z),'#5dffa0',16,2.5,{lift:3,grav:0});SND.play('heal',{v:.7})}}
  down(){this.set('down',99);this.anim('fall',{dur:1.1,fade:.08});this.rev=0;this.hold=null;G.stats.down=(G.stats.down||0)+1;if(!NET.on){G.slow=1.2;after(1.1,()=>G.lose())}else{ui('note','Kamu tumbang. Teman bisa membangkitkanmu dengan berdiri di dekatmu.');netP(true)}}
  reviveTick(dt){if(!NET.on)return;const n=G.players.some(q=>q!==this&&q.hp>0&&dist(q.p,this.p)<2.4);this.rev=clamp((this.rev||0)+(n?dt/3:-dt/4),0,1);ui('revive',this.rev);if(this.rev>=1){this.hp=Math.round(this.max*.4);this.set('getup',.9);this.inv=2.2;this.anim('getup',{dur:.9});ui('revive',0);SND.play('heal');netP(true)}}
  dispose(){if(this.dome)scene.remove(this.dome);this.act.dispose()}
}
// ================= KERUSAKAN
export function damage(p,e,d,o={}){
  if(e.hp<=0||e.fake)return;let crit=Math.random()<.1;if(p.prime>0&&!o.multi){d*=3;p.prime=0;crit=true}d*=p.lowK?.()??1;if(crit)d*=1.6;if(e.stag>0&&p.relic==='berat')d*=1.35;d=Math.round(d*rnd(.93,1.07));
  p.addUlt(d/p.atk*1.05);const at=V(e.p.x,(e.boss?1.9:1.1)+rnd(-.2,.3),e.p.z),c=o.c||p.H.color;FX.burst(at,c,o.big?18:9,o.big?8:5.5);FX.burst(at,'#ffffff',4,4,{size:.14});ui('dmg',e,d*(e.stag>0?1.5:1),crit,c);
  SND.play(o.snd||(['snc','ghost','onehit'].includes(p.hero)?rnd()<.5?'cut':'cut2':'hit'+(1+Math.random()*3|0)),{v:o.big?1:.75,pos:e.p});if(!NET.on)G.stop=Math.max(G.stop,o.big?.085:.035);CAM.kick(o.big?.45:.14);G.stats.dmg=(G.stats.dmg||0)+d;G.stats.hits=(G.stats.hits||0)+1;G.combo=(G.combo||0)+1;G.comboT=2.2;
  const m={t:'hit',e:e.id,d,s:+(d/p.atk*(o.st||1)).toFixed(2),x:+p.p.x.toFixed(1),z:+p.p.z.toFixed(1),b:o.big?1:0};if(G.host)applyHit(m);else{e.act.flash=.7;NET.send(m)}
}
export function applyHit(m){const e=G.enemies.find(q=>q.id===m.e);if(!e||e.hp<=0||e.inv>0)return;e.hp=Math.max(0,e.hp-m.d*(e.stag>0?1.5:1));e.act.flash=.8;
  if(!e.boss){if(m.b||!e.armor){const a=yawTo(m,e.p),k=m.b?2.4:.7;tween(.18,(q,dt)=>{e.p.x+=Math.sin(a)*k*dt/.18;e.p.z+=Math.cos(a)*k*dt/.18;bound(e.p)});e.act.flinch=1}if(m.b&&e.hp>0){e.run=e.ai(.9);eAnim(e,'fall',{dur:.5});after(.5,()=>e.hp>0&&eAnim(e,'getup',{dur:.5}))}}
  else if(e.stag<=0){e.poise-=m.s;if(e.poise<=0)stagger(e)}
  if(e.hp<=0)die(e);}
function area(p,x,z,r,k,o={}){if(!p.local)return 0;let n=0;for(const e of[...G.enemies])if(e.hp>0&&Math.hypot(e.p.x-x,e.p.z-z)<r+e.rad){damage(p,e,p.atk*k,o);n++}return n}
function lineHit(p,x,z,a,l,w,k,o){if(!p.local)return;const s=Math.sin(a),c=Math.cos(a);for(const e of[...G.enemies]){if(e.hp<=0)continue;const dx=e.p.x-x,dz=e.p.z-z,u=dx*s+dz*c,v=Math.abs(dx*c-dz*s);if(u>-e.rad&&u<l+e.rad&&v<w+e.rad)damage(p,e,p.atk*k,o)}}
function cone(p,a,r,h,k,o){if(!p.local)return;for(const e of[...G.enemies]){if(e.hp<=0)continue;const d=dist(p.p,e.p)-e.rad;if(d<r&&(h>=Math.PI||d<.6||Math.abs(angd(a,yawTo(p.p,e.p)))<h+.25))damage(p,e,p.atk*k,o)}}
// ================= JURUS: dijalankan di semua perangkat, kerusakan hanya oleh pemiliknya
export function cast(p,n,a){SK[n](p,a);if(p.local)NET.send({t:'cast',n,a})}
const at=(p,y=1.1)=>V(p.p.x,y,p.p.z);
const SK={
  swing(p,a){const c=p.H.combo[a.i],col=p.H.color;
    if(c.slash)FX.slash(at(p,1.15),a.y,col,{r:c.range*.95,dir:c.slash,tilt:c.big?.55:.28,life:c.big?.28:.2,w:c.big?.75:.5});
    else if(c.stretch){const f=p.act.bone(c.stretch>1?p.act.handR:c.anim==='jab'?p.act.handL:p.act.handR),e=dir(a.y).multiplyScalar(c.range).add(at(p,1.25));FX.beam(f,e,col,c.stretch>1?.2:.13,.2);FX.ball(e,col,c.stretch>1?.55:.36,.2,1.4)}
    else FX.slash(at(p,1.2),a.y,col,{r:c.range*.8,dir:1,tilt:.15,life:.16,w:.4});
    if(p.local){const b=c.anim!=='x'&&p.hero;cone(p,a.y,c.range,c.arc/2,c.dmg,{big:c.big,st:c.big?1.3:1})}
    if(c.boom){FX.boom(at(p,.6),col,3.2);SND.play('boomS',{pos:p.p});CAM.kick(.5)}else if(c.big)FX.shock(at(p,0),col,c.range,.35)},
  agoun_s1(p,a){p.lock(.66,{inv:.3});if(p.local)p.anim('jumpkick',{dur:.72,fade:.05});const f=p.act.bone(p.act.handR);FX.beam(f,V(a.x,1.2,a.z),'#c8cfe0',.07,.3);SND.play('whoosh2');const d=Math.min(7.5,Math.max(0,Math.hypot(a.x-p.p.x,a.z-p.p.z)-1.7)),v=dir(a.y);p.goTo(p.p.x+v.x*d,p.p.z+v.z*d,.3);
    after(.34,()=>{const q=dir(a.y).multiplyScalar(1.2).add(p.p);FX.boom(V(q.x,.6,q.z),'#ff3b30',2.6);SND.play('slam',{pos:p.p});CAM.kick(.5);area(p,q.x,q.z,2.6,2.7,{big:1,st:2.2});if(G.host)for(const e of G.enemies)if(!e.boss&&dist(e.p,p.p)<7)tween(.25,(k,dt)=>{e.p.x=lerp(e.p.x,q.x,dt*8);e.p.z=lerp(e.p.z,q.z,dt*8)})})},
  agoun_s2(p){p.lock(1.6,{});p.hold={d:0};if(p.local)p.anim('charge',{});SND.play('charge');tween(1.6,()=>{if(Math.random()<.6)FX.p(V(p.p.x+rnd(-1.6,1.6),rnd(.1,2),p.p.z+rnd(-1.6,1.6)),V(0,rnd(1,3),0),'#ff3b30',.4,.2,0)},()=>{if(!p.hold)return;const s=p.hold.d;p.hold=null;if(p.hp<=0)return;if(p.local)p.anim('tornado',{dur:.6});FX.boom(at(p,.5),'#ff3b30',4.6);SND.play('boom',{pos:p.p});CAM.kick(.8);area(p,p.p.x,p.p.z,4.6,2.2+Math.min(9,s/p.atk*1.6),{big:1,st:1.6})})},
  agoun_ult(p,a){p.lock(1.5,{inv:1.9});if(p.local){p.anim('charge',{});p.heal(p.max*.2)}SND.play('charge');tween(.6,()=>FX.burst(at(p,.3),'#ff3b30',3,4,{lift:5,grav:0}));
    after(.62,()=>{if(p.local)p.anim('cross',{dur:.6,fade:.04});const d=Math.max(0,Math.hypot(a.x-p.p.x,a.z-p.p.z)-1.6),v=dir(a.y);FX.beam(at(p,1.1),V(a.x,1.1,a.z),'#ff3b30',.9,.5);p.goTo(p.p.x+v.x*d,p.p.z+v.z*d,.16);SND.play('beam',{r:.7})});
    after(.84,()=>{FX.boom(V(a.x,.8,a.z),'#ff3b30',6);FX.pillar(V(a.x,0,a.z),'#ff6a3a',2.6,11,.7);ui('impact');SND.play('impact');SND.play('boom');CAM.kick(1.1);area(p,a.x,a.z,5,10.5*Math.max(1,a.lk*.8),{big:1,st:2})})},
  bigbom_s1(p,a){p.lock(.55);if(p.local)p.anim('throw',{dur:.62});SND.play('whoosh2',{r:.8});for(let i=0;i<3;i++)after(.24+i*.07,()=>{const f=at(p,1.6),g=V(a.x+(i?rnd(-2,2):0),0,a.z+(i?rnd(-2,2):0)),m=new T.Mesh(new T.SphereGeometry(.24,10,8),new T.MeshBasicMaterial({color:'#2a2830'}));scene.add(m);tween(.55,k=>{m.position.set(lerp(f.x,g.x,k),lerp(f.y,0,k)+Math.sin(k*Math.PI)*3,lerp(f.z,g.z,k));FX.p(m.position,V(0,1,0),'#ffc928',.25,.22,0)},()=>{scene.remove(m);FX.boom(g,'#ff8a1e',2.9);SND.play('boomS',{pos:g});CAM.kick(.45);area(p,g.x,g.z,2.7,1.55,{big:i===0,st:1.1})})})},
  bigbom_s2(p,a){p.lock(.8,{inv:.95});if(p.local)p.anim('flip',{dur:.8,fade:.05});FX.boom(at(p,.3),'#ff8a1e',3.2);SND.play('boomS');area(p,p.p.x,p.p.z,3,1.3,{st:1});const l=p.local&&p.want!==null?p.want:a.y,d=Math.min(8,Math.max(3,Math.hypot(a.x-p.p.x,a.z-p.p.z)-1)),v=dir(p.local&&p.want!==null?l:a.y);p.goTo(p.p.x+v.x*d,p.p.z+v.z*d,.66,{h:3,lin:1});after(.68,()=>{FX.boom(at(p,.3),'#ffb020',4);SND.play('slam');SND.play('boom',{v:.6});CAM.kick(.7);area(p,p.p.x,p.p.z,3.8,2.3,{big:1,st:1.6})})},
  bigbom_ult(p){p.lock(1.5,{inv:2});if(p.local)p.anim('charge',{});SND.play('charge',{r:.8});tween(.9,()=>{const h=rnd(TAU),r=rnd(3,6);FX.p(V(p.p.x+Math.sin(h)*r,rnd(.2,3),p.p.z+Math.cos(h)*r),V(-Math.sin(h)*r*2.4,0,-Math.cos(h)*r*2.4),'#ffb020',.4,.3,0)},()=>{if(p.local)p.anim('bat',{dur:.7});ui('impact');FX.boom(at(p,.8),'#ff8a1e',11);FX.pillar(p.p,'#ffc928',5,16,.9);for(let i=0;i<7;i++)after(i*.06,()=>FX.boom(V(p.p.x+rnd(-7,7),.4,p.p.z+rnd(-7,7)),'#ff5a1e',3.4));SND.play('boom',{r:.75});SND.play('impact');CAM.kick(1.1);area(p,p.p.x,p.p.z,10.5,11.5,{big:1,st:2})})},
  paslacti_s1(p,a){p.lock(.62);if(p.local)p.anim('cross',{dur:.66,fade:.05});SND.play('whoosh2',{r:.7});after(.18,()=>{const L=11.5,v=dir(a.y),m=new T.Mesh(new T.CylinderGeometry(.13,.16,1,10),new T.MeshBasicMaterial({color:'#ff8fc0'})),f=new T.Mesh(new T.SphereGeometry(.48,14,10),new T.MeshBasicMaterial({color:'#19c3b8'}));scene.add(m,f);lineHit(p,p.p.x,p.p.z,a.y,L,.8,2,{big:1,st:1.3});SND.play('slam',{v:.5});
      tween(.34,k=>{const s=p.act.bone(p.act.handR),l=Math.sin(Math.min(1,k*1.05)*Math.PI)**.6*L,e=V(p.p.x+v.x*l,1.25,p.p.z+v.z*l),d=e.clone().sub(s);f.position.copy(e);m.position.copy(s).addScaledVector(d,.5);m.scale.y=Math.max(.01,d.length());m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());if(k<.5)FX.p(e,V(rnd(-2,2),1,rnd(-2,2)),'#ff4f9a',.3,.2)},()=>{scene.remove(m,f);lineHit(p,p.p.x,p.p.z,a.y,L,.8,.9,{multi:1})})})},
  paslacti_s2(p){p.lock(.5);if(p.local)p.anim('rise',{dur:.6});SND.play('heal',{r:.8});FX.shock(at(p,0),'#3ff0d6',6.5,.6);FX.ball(at(p,1),'#3ff0d6',1.2,.5,4);const me=G.me;if(p===me||dist(p.p,me.p)<6.5)me.shield=7;for(const q of G.players)if(q!==me&&dist(q.p,p.p)<6.5)q.shield=3},
  paslacti_ult(p,a){p.lock(1.5,{inv:2});if(p.local)p.anim('rise',{dur:.9});SND.play('charge',{r:.7});const g=new T.Group(),M=glowM('#ff4f9a');M.uniforms.a.value=.95;const add=(x,y,z,s)=>{const m=new T.Mesh(new T.SphereGeometry(1,16,12),M);m.position.set(x,y,z);m.scale.set(...s);g.add(m)};add(0,1.6,0,[2.1,1.9,1.7]);for(let i=0;i<4;i++)add(-1.4+i*.93,.1,.5,[.62,.85,1.1]);add(2,1,.7,[.7,.7,1.2]);add(0,5,0,[1.2,3,1.2]);g.position.set(a.x,22,a.z);g.visible=false;scene.add(g);FX.shock(V(a.x,0,a.z),'#ff4f9a',6,.9);
    after(.7,()=>{g.visible=true;tween(.24,k=>g.position.y=lerp(20,.9,k*k),()=>{ui('impact');FX.boom(V(a.x,.5,a.z),'#ff4f9a',8);FX.shock(V(a.x,0,a.z),'#ffffff',10,.7);SND.play('slam',{r:.7});SND.play('boom');SND.play('impact');CAM.kick(1.1);area(p,a.x,a.z,6.4,11.5,{big:1,st:2.2});tween(.5,k=>M.uniforms.a.value=.95*(1-k),()=>scene.remove(g))})})},
  snc_s1(p,a){p.lock(.66,{inv:.75});p.alphaT=.45;const e=G.enemies.find(q=>q.id===a.i);for(let i=0;i<4;i++)after(.02+i*.15,()=>{const c=e&&e.hp>0?e.p:{x:a.x,z:a.z},r=(e?e.rad:.6)+1.5,h=a.y+(i%2?0:Math.PI)+(i-1.5)*.5,f=at(p,1.1);if(p.local)p.anim(['cut','sweepL','rise','sweepR'][i],{dur:.24,fade:.03});const x=c.x-Math.sin(h)*r*-1,z=c.z+Math.cos(h)*r;p.goTo(x,z,.1,{lin:1});after(.1,()=>{FX.beam(f,at(p,1.1),'#36c9ff',.1,.25);if(p.local)p.face(c);FX.slash(V(c.x,1.3,c.z),h+1.57,'#8fe9ff',{r:2.6,tilt:rnd(-.8,.8),life:.22});SND.play('slash',{r:1.3,v:.6});area(p,c.x,c.z,1.6,.9,{multi:1,big:i===3})})});after(.68,()=>p.alphaT=1)},
  snc_s2(p,a){p.lock(.55);if(p.local)p.anim('cast',{dur:.62,from:.3});after(.2,()=>{SND.play('beam',{r:1.4});SND.play('impact',{v:.5,r:1.5});for(let i=0;i<5;i++)after(i*.05,()=>{const d=dir(a.y).multiplyScalar(1.6+i*1.8).add(p.p);const m=FX.shock(V(d.x,1.2,d.z),'#36c9ff',1+i*.55,.35,.4);m.mesh.rotation.set(Math.PI/2,0,0);m.mesh.rotation.order='YXZ';m.mesh.rotation.y=a.y});CAM.kick(.5);cone(p,a.y,9.5,.75,1.9,{big:1,st:4})})},
  snc_ult(p,a){p.lock(1.5,{inv:2.1});p.alphaT=.15;const e=G.enemies.find(q=>q.id===a.i);SND.play('dodge',{r:.7});for(let i=0;i<10;i++)after(.25+i*.085,()=>{const c=e?e.p:{x:a.x,z:a.z},h=i*2.4,r=4.5,A=V(c.x+Math.sin(h)*r,rnd(.4,2.6),c.z+Math.cos(h)*r),B=V(c.x-Math.sin(h)*r,rnd(.4,2.6),c.z-Math.cos(h)*r);FX.beam(A,B,i%2?'#ffffff':'#36c9ff',.13,.32);FX.slash(V(c.x,1.4,c.z),h,'#8fe9ff',{r:3.4,tilt:rnd(-1,1),life:.2});SND.play(i%2?'slash':'slash2',{r:1.4,v:.6});if(p.local){p.p.x=B.x;p.p.z=B.z;bound(p.p)}area(p,c.x,c.z,2.2,.95,{multi:1})});
    after(1.2,()=>{p.alphaT=1;const c=e?e.p:{x:a.x,z:a.z};if(p.local){p.face(c);p.anim('sweepR',{dur:.5})}ui('impact');FX.boom(V(c.x,1,c.z),'#36c9ff',5);SND.play('impact');CAM.kick(.9);area(p,c.x,c.z,3.5,3,{big:1,st:2.5})})},
  ghost_s1(p,a){p.lock(.5);if(p.local)p.anim('sweepR',{dur:.56,fade:.05});SND.play('slash2',{r:.8});after(.2,()=>{const v=dir(a.y),q=at(p,1.1),hit=new Set(),m=FX.slash(q,a.y,'#a56bff',{r:2.3,tilt:.1,life:.95,w:.8});m.f=()=>{m.mesh.material.uniforms.k.value=.62};tween(.9,(k,dt)=>{q.addScaledVector(v,19*dt);m.mesh.position.copy(q);FX.p(V(q.x+rnd(-1,1),rnd(.6,1.6),q.z+rnd(-1,1)),V(),'#c9a8ff',.4,.2,0);if(p.local)for(const e of[...G.enemies])if(e.hp>0&&!hit.has(e)&&Math.hypot(e.p.x-q.x,e.p.z-q.z)<e.rad+2){hit.add(e);damage(p,e,p.atk*3,{big:1,st:1.2})}})})},
  ghost_s2(p){p.phase=2.2;SND.play('glitch');SND.play('perfect',{r:.7,v:.5});FX.ball(at(p,1),'#a56bff',1,.5,2.5);FX.burst(at(p,1),'#c9a8ff',26,5,{grav:0})},
  ghost_ult(p,a){p.lock(1.2,{inv:2});if(p.local)p.anim('cast',{dur:1.1});SND.play('gravity');const c=V(a.x,1.7,a.z),m=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshBasicMaterial({color:'#05020c'})),h=new T.Mesh(new T.SphereGeometry(1,24,16),glowM('#a56bff'));m.position.copy(c);h.position.copy(c);scene.add(m,h);let n=0;
    after(.45,()=>tween(2.5,(k,dt)=>{const s=1.7*Math.min(1,k*6)*(k>.92?(1-k)/.08:1);m.scale.setScalar(s+.01);h.scale.setScalar(s*1.35+.01);for(let i=0;i<3;i++){const g=rnd(TAU),r=rnd(3,7);FX.p(V(c.x+Math.sin(g)*r,rnd(.2,4),c.z+Math.cos(g)*r),V(-Math.sin(g+.6)*r*2,0,-Math.cos(g+.6)*r*2),i?'#a56bff':'#ff6ad5',.45,.22,0)}if(G.host)for(const e of G.enemies)if(!e.boss&&e.hp>0){e.p.x=lerp(e.p.x,c.x,dt*2);e.p.z=lerp(e.p.z,c.z,dt*2)}n+=dt;if(n>.3){n=0;area(p,c.x,c.z,5.5,1.05,{multi:1});CAM.kick(.3);SND.play('beam',{v:.3,r:.6})}},()=>{scene.remove(m,h);ui('impact');FX.boom(c,'#a56bff',7);FX.shock(V(c.x,0,c.z),'#ffffff',9,.6);SND.play('boom');SND.play('impact');CAM.kick(1.1);area(p,c.x,c.z,6.5,5,{big:1,st:2.5})}))},
  onehit_s1(p,a){p.lock(.95,{inv:.1});if(p.local)p.anim('slashB',{dur:1.05,fade:.1});SND.play('charge',{r:1.6,v:.5});tween(.45,()=>FX.p(V(p.p.x+rnd(-1,1),rnd(.2,1.8),p.p.z+rnd(-1,1)),V(0,1,0),'#ffd15c',.3,.12,0));after(.5,()=>{if(p.hp<=0)return;const v=dir(a.y),s=at(p,1.1),e=s.clone().addScaledVector(v,13);FX.beam(s,e,'#ffffff',.12,.5);FX.beam(s,e,'#ffd15c',.45,.28);FX.slash(at(p,1.2),a.y,'#ffd15c',{r:4,tilt:.7,life:.3,w:.8});SND.play('slash2',{r:.8});SND.play('parry',{v:.5});CAM.kick(.6);lineHit(p,p.p.x,p.p.z,a.y,13,1.1,4.4,{big:1,st:1.6})})},
  onehit_s2(p){p.lock(.95,{});if(p.local){p.anim('idle',{});p.counter=G.now+.95}FX.shock(at(p,0),'#ffd15c',1.8,.9);SND.play('tick',{r:1.5})},
  onehit_counter(p,a){if(p.local){p.set('skill',.6);p.anim('slashA',{dur:.6,from:.25,fade:.03});p.face(a);if(!NET.on)G.slow=.7;G.stats.perf=(G.stats.perf||0)+1;p.addUlt(10);const e=G.enemies.find(q=>q.id===a.i);if(e)damage(p,e,p.atk*6,{big:1,st:3})}SND.play('parry');ui('impact');FX.beam(at(p,1.1),V(a.x,1.3,a.z),'#ffffff',.16,.4);FX.slash(V(a.x,1.4,a.z),p.yaw,'#ffd15c',{r:3.6,tilt:.9,life:.35,w:.8});CAM.kick(.8)},
  onehit_ult(p,a){p.lock(2,{inv:2.5});if(p.local)p.anim('charge',{});ui('ink',1.35);SND.muffle(300,.05);SND.play('tick',{r:.8});after(1,()=>{if(p.local)p.anim('slashB',{dur:.7,from:.42,fade:.03});const v=dir(a.y),s=at(p,1.3),e=s.clone().addScaledVector(v,30);FX.beam(s.addScaledVector(v,-6),e,'#ffffff',.22,.7);SND.play('slash2',{r:.6})});after(1.35,()=>{SND.muffle(20000,.05);ui('impact');FX.boom(V(a.x,1,a.z),'#ffd15c',6);FX.slash(V(a.x,1.6,a.z),a.y,'#ffffff',{r:7,tilt:.9,life:.5,w:.9});SND.play('impact');SND.play('boom',{r:1.3});CAM.kick(1.1);lineHit(p,p.p.x,p.p.z,a.y,30,1.8,16.5,{big:1,st:2.5})})}
};
// ================= MUSUH
let eid=1;const HITF={bat:.47,slashA:.5,slashB:.56,sweepL:.66,sweepR:.68,rise:.5,cast:.64,throw:.6,tornado:.55,jumpkick:.55,thrust:.55,cut:.45,spinkick:.5,cross:.4};
export const eAnim=(e,n,o={})=>{if(!n)return;if(!o.dur&&e.lp===n)return;e.lp=o.dur?null:n;e.act.play(n,o);if(G.host)NET.send({t:'ea',i:e.id,n,o})};
export class Enemy{
  constructor(o,gltf){Object.assign(this,o);const B=this.B=BOSSES[o.st];this.boss=o.k==='boss';this.act=new Actor(gltf,this.boss?B.scale:o.k==='e'?1.22:1,this.boss?null:[B.tint,o.k==='r'?'#ffffff':B.glow]);this.p=this.act.g.position;this.p.set(o.x,0,o.z);this.yaw=this.act.g.rotation.y=o.a||0;this.rad=this.boss?.62*B.scale:.5;this.max=o.hp;this.stag=0;this.inv=0;this.poiseM=this.boss?34+6*o.st:0;this.poise=this.poiseM;this.net={x:o.x,z:o.z,a:this.yaw};this.wait=0;this.idle=this.boss?B.idle:'guard';this.act.play(this.idle);if(G.host)this.run=this.boss?null:this.ai(rnd(.5,1.4));
    this.act.fade(1);tween(.6,k=>this.act.fade(1-k),()=>this.act.fade(0))}
  tgt(){let b=null,bd=1e9;for(const q of G.players)if(q.hp>0){const d=dist(q.p,this.p)+(this.boss&&q===this.lastT?2:0);if(d<bd){bd=d;b=q}}this.lastT=b;return b}
  turn(a,k){this.yaw+=angd(this.yaw,a)*k}
  update(dt){
    if(!G.host){const n=this.net,k=Math.min(1,dt*10);if(!this.tw){this.p.x=lerp(this.p.x,n.x,k);this.p.z=lerp(this.p.z,n.z,k)}this.yaw+=angd(this.yaw,n.a)*k}
    else if(this.hp>0){
      if(this.stag>0){this.stag-=dt;if(this.stag<=0){this.poise=this.poiseM;eAnim(this,'getup',{dur:.9});this.run=this.ai(1)}}
      else if(this.run&&G.phase==='fight'){this.wait-=dt;let n=0;while(this.wait<=0&&this.run&&n++<20){const r=this.run.next();if(r.done){this.run=null;break}if(!r.value){this.wait=0;break}this.wait+=r.value}}
    }
    this.inv=Math.max(0,this.inv-dt);this.act.g.rotation.y=this.yaw;this.act.update(dt);
    if(this.boss&&this.stag>0&&Math.random()<.2)FX.p(V(this.p.x+rnd(-1,1),2.5,this.p.z+rnd(-1,1)),V(0,1,0),'#ffe27a',.5,.2,0);
  }
  *walk(r,maxT,sp){let t=0;while(t<maxT){const q=this.tgt();if(!q)return;const d=dist(q.p,this.p);this.turn(yawTo(this.p,q.p),Math.min(1,G.dt*6));if(d<r)break;const s=sp*G.dt;this.p.x+=Math.sin(this.yaw)*s;this.p.z+=Math.cos(this.yaw)*s;sep(this);bound(this.p);eAnim(this,sp>3.6?'run':'walk',{speed:sp/(sp>3.6?3.8:1.6)/this.act.scale});t+=G.dt;yield 0}eAnim(this,this.idle)}
  *ai(w0){
    yield w0||.3;
    if(this.boss){yield* bossAI(this);return}
    while(true){const q=this.tgt();if(!q){eAnim(this,this.idle);yield .5;continue}const s=1+.07*this.st;
      if(this.k==='r'){const d=dist(q.p,this.p);if(d<5){const a=yawTo(q.p,this.p);let t=0;while(t<.7){this.p.x+=Math.sin(a)*3*G.dt;this.p.z+=Math.cos(a)*3*G.dt;bound(this.p);this.turn(a,.2);eAnim(this,'run',{speed:.8});t+=G.dt;yield 0}}this.turn(yawTo(this.p,q.p),1);eAnim(this,'cast',{dur:1.1});yield .62;const a=yawTo(this.p,q.p);this.yaw=a;for(const o of this.st>1?[-.16,.16]:[0])spawn({k:'proj',x:this.p.x,z:this.p.z,a:a+o,spd:9+this.st,r:.34,life:2.4,dmg:70*s,t:0,c:this.B.glow});yield .6;eAnim(this,this.idle);yield rnd(1.2,2.4)}
      else{const e=this.k==='e',r=e?3.1:2.2;yield* this.walk(r,4,e?3:4.1);const q2=this.tgt();if(!q2||dist(q2.p,this.p)>r+1.5)continue;this.turn(yawTo(this.p,q2.p),1);const t=e?.85:.68;act(this,e?'bat':'slashA',t);spawn({k:'cone',x:this.p.x,z:this.p.z,a:this.yaw,r:r+1.1,ang:e?1.25:.8,t,dmg:(e?125:82)*s});yield t+.55;eAnim(this,this.idle);yield rnd(.5,1.5)}}
  }
  dispose(){this.act.dispose()}
}
const sep=e=>{for(const q of G.enemies)if(q!==e&&q.hp>0){const d=dist(q.p,e.p),m=q.rad+e.rad+.25;if(d<m&&d>.01){e.p.x+=(e.p.x-q.p.x)/d*(m-d)*.5;e.p.z+=(e.p.z-q.p.z)/d*(m-d)*.5}}};
const act=(e,n,t,o={})=>eAnim(e,n,{dur:t/HITF[n],fade:.1,...o});
function stagger(e){e.stag=4.2;e.run=null;e.wait=0;e.p.y=0;eAnim(e,'fall',{dur:1.1});ev('stag',{i:e.id})}
function die(e){e.run=null;ev('die',{i:e.id})}
// kejadian: jalankan di sini dan kirim ke semua
export function ev(n,a={}){EV[n](a);if(G.host)NET.send({t:'ev',n,a})}
const E=i=>G.enemies.find(e=>e.id===i);
export const EV={
  stag({i}){const e=E(i);if(!e)return;e.stag=Math.max(e.stag,4.2);SND.play('glass',{r:.6});SND.play('slam');FX.shock(e.p,'#ffe27a',7,.6);CAM.kick(.7);ui('note','GOYAH! Serang sekarang!',1.6);if(!NET.on)G.slow=Math.max(G.slow,.35)},
  die({i}){const e=E(i);if(!e||e.dying)return;e.hp=0;e.dying=1;e.act.play('fall',{dur:.8});FX.burst(V(e.p.x,1.2,e.p.z),e.B.glow,26,6);G.stats.kills=(G.stats.kills||0)+1;
    if(!e.boss){SND.play('boomS',{v:.6,pos:e.p});after(.75,()=>tween(.6,k=>e.act.fade(k),()=>{e.dispose();G.enemies=G.enemies.filter(q=>q!==e)}))}
    else{for(const h of G.hz)endHz(h);G.hz=[];if(!NET.on)G.slow=2;ui('impact');SND.play('roar',{r:.7});SND.play('impact');SND.muffle(20000,.1);for(let k=0;k<9;k++)after(.2+k*.17,()=>{FX.boom(V(e.p.x+rnd(-2,2),rnd(.5,3),e.p.z+rnd(-2,2)),e.B.color,3);SND.play('boomS');CAM.kick(.5)});after(1.7,()=>{FX.boom(V(e.p.x,1,e.p.z),'#ffffff',9);SND.play('boom',{r:.7});CAM.kick(1);tween(1,k=>e.act.fade(k),()=>{e.act.g.visible=false})})}},
  spawn({l}){for(const o of l){const g=G.gl[o.k==='boss'?BOSSES[o.st].id:'penjaga'];const e=new Enemy(o,g);G.enemies.push(e);if(e.boss)G.boss=e;FX.pillar(e.p,e.B.glow,e.boss?3:.9,e.boss?14:5,.6);FX.shock(e.p,e.B.glow,e.boss?7:2)}SND.play('glitch',{r:.7})},
  mute({d}){SND.muffle(220,.15);ui('dark',1,d);after(d,()=>{SND.muffle(20000,.3)})},
  flip({d}){G.me.flip=d;ui('note','ARAH TERBALIK',d);SND.play('glitch',{r:.6});ui('flip',d)},
  bell(){SND.play('bell')},sfx({n,r,v}){SND.play(n,{r:r||1,v:v||1})},
  say({s}){ui('law',s)},
  crystal({x,z}){const m=new T.Group(),a=new T.Mesh(new T.OctahedronGeometry(.42),glowM('#5dffa0'));a.scale.y=1.6;m.add(a);m.position.set(x,1,z);scene.add(m);G.items.push({m,x,z,t:0})},
  clones({l,d,i}){const e=E(i);if(!e)return;for(const[x,z,a]of l){const c=new Actor(G.gl[e.B.id],e.B.scale);c.g.position.set(x,0,z);c.g.rotation.y=a;c.last.set(x,0,z);c.alpha(.82);c.play('thrust',{dur:d/.55});const o={act:c,t:0};G.ghosts.push(o);tween(d+.3,(k,dt)=>{c.update(dt);if(k>.78){c.g.position.x+=Math.sin(a)*dt*38;c.g.position.z+=Math.cos(a)*dt*38;c.alpha(.82*(1-(k-.78)/.22))}},()=>{c.dispose();G.ghosts=G.ghosts.filter(q=>q!==o)})}},
  phase2({i}){const e=E(i);if(!e)return;e.inv=2.2;SND.play('roar',{r:.6});SND.play('gravity');ui('impact');CAM.kick(1);FX.boom(V(e.p.x,1,e.p.z),e.B.color,8);ui('note','Nihil melepaskan semua Hukum',2.5)},
};
// ================= BAHAYA DI LANTAI
export function spawn(h){NET.send({t:'hz',h});addHz(h)}
const cA=V(),inv=['proj'];
export function addHz(h){h.age=0;h.hit=false;h.t??=0;G.hz.push(h);const P=(k,p,c=RED)=>{h.m=tele(k,p,c);h.m.position.x=h.x;h.m.position.z=h.z;if(h.a)h.m.rotation.y=h.a;if(h.f)h.m.material.uniforms.a.value=h.f};
  if(h.k==='circ')P(0,[h.r]);else if(h.k==='cone')P(1,[h.r,h.ang]);else if(h.k==='line')P(2,[h.w,h.len]);else if(h.k==='ring')P(3,[h.r,h.w]);else if(h.k==='zone'){P(4,[h.r,h.e==='pull'?-9:4],h.e==='pull'?'#8a5cff':h.e==='silence'?'#9fe3ff':'#ffcf5a')}
  else if(h.k==='safe'){h.ms=h.l.map(([x,z])=>{const m=tele(5,[h.r],'#5dffa0');m.position.x=x;m.position.z=z;return m});ui('dark',2,h.t);ui('note','Masuk ke lingkaran hijau!',h.t)}
  else if(h.k==='spin'){h.ms=[];for(let i=0;i<h.n;i++){const m=tele(2,[h.w,h.r]);m.position.x=h.x;m.position.z=h.z;h.ms.push(m)}}
  else if(h.k==='proj'){const c=h.c||RED,g=new T.Group(),a=new T.Mesh(new T.IcosahedronGeometry(h.r*.62,1),new T.MeshBasicMaterial({color:'#ffffff'})),b=new T.Mesh(new T.IcosahedronGeometry(h.r*1.35,2),glowM(c));g.add(a,b);g.position.set(h.x,1,h.z);scene.add(g);h.m=g;if(h.t>0)a.scale.setScalar(.4)}
}
function endHz(h){h.dead=1;for(const m of[h.m,...(h.ms||[])])if(m){scene.remove(m);m.material?.dispose()}}
const inHz=(h,p)=>{const dx=p.x-h.x,dz=p.z-h.z,d=Math.hypot(dx,dz);
  if(h.k==='circ')return d<h.r+.15;if(h.k==='cone')return d<h.r+.2&&(d<.8||Math.abs(angd(h.a,Math.atan2(dx,dz)))<h.ang+.05);
  const u=dx*Math.sin(h.a)+dz*Math.cos(h.a),v=Math.abs(dx*Math.cos(h.a)-dz*Math.sin(h.a));if(h.k==='line')return u>-.2&&u<h.len&&v<h.w+.15;return false};
G.danger=(p,look=.5)=>G.hz.some(h=>['circ','cone','line'].includes(h.k)?h.t-h.age<look&&inHz(h,p):h.k==='ring'&&h.age>h.t&&Math.abs(Math.hypot(p.x-h.x,p.z-h.z)-(h.age-h.t)*h.spd)<1.7||h.k==='proj'&&h.age>h.t&&Math.hypot(p.x-h.m.position.x,p.z-h.m.position.z)<1.8||h.k==='spin'&&h.age>h.t&&h.near);
function stepHz(h,dt){
  h.age+=dt;const me=G.me,p=me.p,c=h.c||G.B.color,hurt=(o={})=>{if(me.hp>0)return me.hurt(h.dmg*G.dmgK,{x:h.x,z:h.z,kb:h.kb,...o})};
  if(h.k==='circ'||h.k==='cone'||h.k==='line'){
    const k=Math.min(1,h.age/h.t);h.m.material.uniforms.k.value=k;
    if(h.age>=h.t){if(!h.hit){h.hit=1;if(h.dmg&&inHz(h,p))hurt();
        if(h.k==='circ'){FX.boom(V(h.x,.3,h.z),c,h.r*.95);FX.pillar(h,c,h.r*.6,5,.35);SND.play(h.snd||(h.r>3.5?'slam':'boomS'),{pos:h,v:.75});if(h.r>3.5&&dist(h,p)<14)CAM.kick(.5)}
        else if(h.k==='cone'){FX.slash(V(h.x,1.1,h.z),h.a,c,{r:h.r,tilt:.12,life:.26,w:.8,dir:h.d||1});SND.play(h.snd||'whoosh2',{pos:h,r:.7});}
        else{const a=V(h.x,.9,h.z),b=dir(h.a).multiplyScalar(h.len).add(a);FX.beam(a,b,c,h.w*.75,.35);SND.play(h.snd||'beam',{pos:h,v:.6,r:.9});}}
      h.m.material.uniforms.a.value=Math.max(0,1-(h.age-h.t)*6)*(h.f||1);if(h.age>h.t+.18)endHz(h)}
  }else if(h.k==='ring'){const R=(h.age-h.t)*h.spd;h.m.visible=R>0;h.m.material.uniforms.k.value=Math.max(0,R/h.r);if(R>0){if(Math.random()<.9)for(let i=0;i<3;i++){const g=rnd(TAU);FX.p(V(h.x+Math.sin(g)*R,.1,h.z+Math.cos(g)*R),V(0,rnd(1,3),0),c,.35,.22,0)}
      const d=dist(h,p);if(!h.hit&&Math.abs(d-R)<h.w*.5+.1){if(me.inv>0||me.phase>0){hurt();h.hit=me.st==='dodge'}else{hurt();h.hit=1}}if(R>h.r)endHz(h)}}
  else if(h.k==='zone'){const on=h.age>h.t;h.m.material.uniforms.a.value=(on?1:.4)*Math.min(1,(h.t+h.dur-h.age)*2);const d=dist(h,p);if(on&&d<h.r&&me.hp>0){if(h.e==='slow')me.slowed=true;else if(h.e==='silence')me.mute=.25;else if(h.e==='pull'&&d>.5&&me.st!=='dodge'){const s=(h.s||3.4)*dt;p.x-=(p.x-h.x)/d*s;p.z-=(p.z-h.z)/d*s}if(h.dmg&&(h.tk=(h.tk||0)-dt)<0&&d<(h.ir||h.r)){h.tk=.7;hurt()}}
      if(h.e==='pull'&&Math.random()<.7){const g=rnd(TAU),r=rnd(h.r*.5,h.r);FX.p(V(h.x+Math.sin(g)*r,.3,h.z+Math.cos(g)*r),V(-Math.sin(g)*r*1.6,.3,-Math.cos(g)*r*1.6),c,.55,.2,0)}if(h.age>h.t+h.dur)endHz(h)}
  else if(h.k==='safe'){for(const m of h.ms)m.material.uniforms.k.value=h.age/h.t;if(h.age>=h.t){if(!h.l.some(([x,z])=>Math.hypot(p.x-x,p.z-z)<h.r+.2))hurt({x:0,z:0});ui('impact');SND.play('gravity',{r:1.4});SND.play('boom');CAM.kick(1);FX.shock(V(0,0,0),c,20,.9);for(let i=0;i<40;i++){const g=rnd(TAU),r=rnd(16);FX.p(V(Math.sin(g)*r,.1,Math.cos(g)*r),V(0,rnd(4,10),0),c,.7,.4,0)}endHz(h)}}
  else if(h.k==='spin'){const on=h.age>h.t,q=h.age-h.t;let a=h.a;if(on){const half=h.dur/2;a+=h.rev?(q<half?q*h.v:(half-(q-half))*h.v):q*h.v}h.near=false;h.fx=(h.fx||0)+1;for(let i=0;i<h.n;i++){const b=a+i*TAU/h.n;h.ms[i].rotation.y=b;h.ms[i].material.uniforms.k.value=on?1:h.age/h.t;if(on){if((h.fx+i)%2===0){const s=V(h.x,.3,h.z);FX.beam(s,dir(b).multiplyScalar(h.r).add(s),c,h.w*.6,.07)}const dx=p.x-h.x,dz=p.z-h.z,u=dx*Math.sin(b)+dz*Math.cos(b),v=Math.abs(dx*Math.cos(b)-dz*Math.sin(b));if(u>0&&v<1.6)h.near=true;if(u>1&&v<h.w+.12)hurt()}}if(on&&(h.sn=(h.sn||0)-dt)<0){h.sn=1;SND.play('tick',{v:.8})}if(q>h.dur)endHz(h)}
  else if(h.k==='proj'){if(h.age<h.t){h.m.children[0].scale.setScalar(.4+.6*h.age/h.t);return}if(!h.go){h.go=1;SND.play('shot',{v:.35,pos:h})}const m=h.m.position,s=h.spd*dt;if(h.home){const q=G.players.find(q=>q.id===h.home);if(q&&h.age-h.t<1.3)h.a+=clamp(angd(h.a,yawTo(m,q.p)),-dt*1.3,dt*1.3)}m.x+=Math.sin(h.a)*s;m.z+=Math.cos(h.a)*s;h.m.rotation.y+=dt*6;if(Math.random()<.6)FX.p(m,V(rnd(-.5,.5),rnd(-.2,.5),rnd(-.5,.5)),c,.35,h.r*.6,0);
      const l=Math.hypot(m.x,m.z);if(h.b>0&&l>ARENA.r){const nx=m.x/l,nz=m.z/l,vx=Math.sin(h.a),vz=Math.cos(h.a),k=2*(vx*nx+vz*nz);if(k>0){h.a=Math.atan2(vx-k*nx,vz-k*nz);h.b--;FX.burst(m,c,8,4);SND.play('glass',{v:.25,r:1.8,pos:m})}}
      if(!h.hit&&me.hp>0&&Math.hypot(m.x-p.x,m.z-p.z)<h.r+.34&&p.y<1.4){if(me.inv>0||me.phase>0){me.hurt(h.dmg*G.dmgK)}else{h.hit=1;me.hurt(h.dmg*G.dmgK,{x:m.x,z:m.z});FX.burst(m,c,12,5);endHz(h);return}}if(h.age>h.t+h.life)endHz(h)}
}
// ================= POLA BOS
const fast=e=>e.p2?.8:1;const face=(e,q)=>{if(q)e.yaw=yawTo(e.p,q.p)};
function glide(e,x,z,d,h=0){const sx=e.p.x,sz=e.p.z;tween(d,k=>{if(e.hp<=0||e.stag>0)return;const s=k*k*(3-2*k);e.p.x=lerp(sx,x,s);e.p.z=lerp(sz,z,s);e.p.y=Math.sin(k*Math.PI)*h;bound(e.p)},()=>{e.p.y=0;ev('sfx',{n:'step'})})}
const say=s=>ev('say',{s}),D=e=>e.B.dmg;
const LOW={
  *swing(e,n=1,o={}){for(let i=0;i<n;i++){const q=e.tgt();if(!q)return;face(e,q);const t=(o.t||.78)*fast(e)*(i?.82:1);act(e,(o.an||['bat','sweepL','sweepR'])[i%(o.an||[1,2,3]).length],t);spawn({k:'cone',x:e.p.x,z:e.p.z,a:e.yaw,r:(o.r||4.2)+e.rad,ang:o.ang||1.05,t,dmg:D(e),f:o.f,d:i%2?-1:1});yield t+.2;if(i<n-1){const s=dir(e.yaw).multiplyScalar(1.2);glide(e,e.p.x+s.x,e.p.z+s.z,.25)}}yield .35},
  *slam(e,ring=1){const q=e.tgt();if(!q)return;face(e,q);const t=1.05*fast(e),x=q.p.x,z=q.p.z;act(e,'slashB',t);spawn({k:'circ',x,z,r:3.9,t,dmg:D(e)*1.15,kb:1,snd:'slam'});glide(e,x-Math.sin(e.yaw)*1.4,z-Math.cos(e.yaw)*1.4,t,3.4);yield t+.05;if(ring)spawn({k:'ring',x,z,r:13,w:.9,spd:9,dmg:D(e)*.8});yield .9},
  *dash(e,n=1,an='thrust'){for(let i=0;i<n;i++){const q=e.tgt();if(!q)return;face(e,q);const t=(i?.55:.8)*fast(e),L=Math.min(15,dist(q.p,e.p)+5);act(e,an,t+.1);spawn({k:'line',x:e.p.x,z:e.p.z,a:e.yaw,len:L,w:1.25,t,dmg:D(e),snd:'whoosh2'});yield t-.04;const d=dir(e.yaw).multiplyScalar(L-1.5).add(e.p);glide(e,d.x,d.z,.2);yield .42}yield .3},
  *fan(e,n=5,w=2,sp=10){for(let j=0;j<w;j++){const q=e.tgt();if(!q)return;face(e,q);const t=.7*fast(e);act(e,'cast',t);yield t;for(let i=0;i<n;i++)spawn({k:'proj',x:e.p.x+Math.sin(e.yaw)*1.5,z:e.p.z+Math.cos(e.yaw)*1.5,a:e.yaw+(i-(n-1)/2)*.24+(j%2?.12:0),spd:sp,r:.36,life:2.6,dmg:D(e)*.7,c:e.B.glow});yield .25}yield .5}
};
const ABS={
  *rain(e,n=9){say('Hujan Beban');eAnim(e,'charge',{});ev('sfx',{n:'gravity'});yield .4;for(let i=0;i<n;i++){for(const q of G.players)if(q.hp>0){const g=rnd(TAU),r=i%3?rnd(0,3):0;spawn({k:'circ',x:q.p.x+Math.sin(g)*r,z:q.p.z+Math.cos(g)*r,r:2.5,t:1*fast(e),dmg:D(e)*.85})}yield .3*fast(e)}yield 1;eAnim(e,e.idle)},
  *pull(e){say('Tarikan Inti');eAnim(e,'charge',{});ev('sfx',{n:'gravity',r:.8});spawn({k:'zone',e:'pull',x:e.p.x,z:e.p.z,r:16,t:.2,dur:2.5,s:3.7});spawn({k:'circ',x:e.p.x,z:e.p.z,r:7,t:2.6,dmg:D(e)*1.5,kb:1});yield 2.1;act(e,'slashB',.5);yield .55;spawn({k:'ring',x:e.p.x,z:e.p.z,r:18,w:.9,spd:11,dmg:D(e)*.8});yield 1.2},
  *waves(e,n=3){say('Gelombang Berat');for(let i=0;i<n;i++){const t=.75*fast(e);act(e,'slashB',t);yield t;ev('sfx',{n:'slam'});spawn({k:'ring',x:e.p.x,z:e.p.z,r:19,w:1,spd:8.5+i,dmg:D(e)*.9});yield .28}yield 1},
  *hush(e,n=4){say('Hening Total');ev('mute',{d:n*1.5+.6});yield .7;for(let i=0;i<n;i++){const q=e.tgt();if(!q)return;const g=rnd(TAU);e.p.x=q.p.x+Math.sin(g)*4.4;e.p.z=q.p.z+Math.cos(g)*4.4;bound(e.p);e.act.last.copy(e.p);ev('sfx',{n:'ice',v:.5});yield .22;yield* LOW.swing(e,1,{t:.72,r:4.6,ang:.95,f:.34,an:['sweepL','sweepR']})}yield .4},
  *seal(e){say('Segel Sunyi');act(e,'cast',.7);yield .7;const o=rnd(TAU);for(let i=0;i<4;i++)spawn({k:'zone',e:'silence',x:Math.sin(o+i*TAU/4)*8,z:Math.cos(o+i*TAU/4)*8,r:4.1,t:.8,dur:8});for(let i=0;i<5;i++){for(const q of G.players)if(q.hp>0)spawn({k:'circ',x:q.p.x,z:q.p.z,r:2.3,t:.95,dmg:D(e)*.8,c:e.B.glow,snd:'ice'});yield .55}yield .6},
  *bell(e,n=3){say('Nada Terakhir');for(let j=0;j<n;j++){eAnim(e,'charge',{});ev('bell');const a=j*Math.PI/n+rnd(.3),t=1.35*fast(e);for(let i=-2;i<=2;i++){const o=i*5.4+(j%2?2.2:0),c=Math.cos(a),s=Math.sin(a);spawn({k:'line',x:o*c-s*17,z:-o*s-c*17,a,len:34,w:1.15,t,dmg:D(e)*.95,c:e.B.glow})}yield t+.15}eAnim(e,e.idle);yield .8},
  *clock(e,n=2,d=6){say('Jarum Jam');glide(e,0,0,.6,1);yield .7;eAnim(e,'charge',{});const q=e.tgt(),a=(q?yawTo(e.p,q.p):0)+Math.PI/n;spawn({k:'spin',x:0,z:0,n,a,r:17,w:.55,t:1.3,dur:d,v:.62/fast(e),rev:1,dmg:D(e)*.9});yield 1.3+d*.5;if(e.p2)for(let i=0;i<4;i++){const q=e.tgt();if(q)spawn({k:'circ',x:q.p.x,z:q.p.z,r:2.2,t:1,dmg:D(e)*.7});yield d/9}else yield d*.5;eAnim(e,e.idle);yield .6},
  *echo(e){say('Gema Masa Lalu');act(e,'cast',.6);ev('sfx',{n:'tick'});yield .5;for(let i=0;i<11;i++){for(const q of G.players)if(q.hp>0)spawn({k:'circ',x:q.p.x,z:q.p.z,r:2.1,t:1.35,dmg:D(e)*.8,c:e.B.glow});yield .3;if(i===4)yield* LOW.dash(e,1)}yield 1},
  *freeze(e,n=14){say('Detik Membeku');act(e,'cast',.7);yield .6;const q=e.tgt()||{p:V()};spawn({k:'zone',e:'slow',x:q.p.x,z:q.p.z,r:5,t:.3,dur:3.4});const o=rnd(TAU);for(let i=0;i<n;i++){const a=o+i*TAU/n,r=i%2?12:8.5,x=clamp(q.p.x,-6,6)+Math.sin(a)*r,z=clamp(q.p.z,-6,6)+Math.cos(a)*r;spawn({k:'proj',x,z,a:a+Math.PI+(i%2?.12:0),spd:12,r:.4,life:2.6,t:2+(i%2)*.55,dmg:D(e)*.75,c:e.B.glow})}ev('sfx',{n:'tick',r:.6});yield 2;ev('sfx',{n:'tick'});yield 1.6},
  *mirror(e,m=3){say('Seribu Aku');for(let j=0;j<(e.p2?2:2);j++){const q=e.tgt();if(!q)return;const c=q.p.clone(),o=rnd(TAU),t=1.15*fast(e),l=[],r=7.2,k=Math.random()*(m+1)|0;for(let i=0;i<=m;i++){const a=o+i*TAU/(m+1),x=c.x+Math.sin(a)*r,z=c.z+Math.cos(a)*r,y=a+Math.PI;if(i===k){e.p.set(x,0,z);bound(e.p);e.act.last.copy(e.p);e.yaw=yawTo(e.p,c)}else l.push([x,z,y]);spawn({k:'line',x,z,a:y,len:r*2,w:1.05,t,dmg:D(e)*.9,c:e.B.glow,snd:'glass'})}ev('clones',{l,d:t,i:e.id});act(e,'thrust',t);yield t-.02;const d=dir(e.yaw).multiplyScalar(r*1.7).add(e.p);glide(e,d.x,d.z,.24);yield .75}yield .6},
  *bounce(e,n=9){say('Cahaya Memantul');act(e,'cast',.7);yield .7;const o=rnd(TAU);for(let i=0;i<n;i++){spawn({k:'proj',x:e.p.x,z:e.p.z,a:o+i*TAU/n,spd:8.5,r:.42,life:6,b:3,dmg:D(e)*.7,c:i%2?'#6fe6ff':'#ff8ae2'});yield .05}yield 1;yield* LOW.dash(e,2);yield .8},
  *flip(e){say('Arah Terbalik');act(e,'cast',.7);yield .7;ev('flip',{d:5});for(let i=0;i<4;i++){for(const q of G.players)if(q.hp>0)spawn({k:'circ',x:q.p.x,z:q.p.z,r:2.8,t:1.15,dmg:D(e)*.8,c:e.B.glow});yield .9}yield .4},
  *erase(e){say('Penghapusan');glide(e,0,0,.6,2);yield .6;eAnim(e,'charge',{});const o=rnd(TAU),l=[];const n=e.p2?2:3;for(let i=0;i<n;i++){const a=o+i*TAU/n,r=rnd(6,12);l.push([+(Math.sin(a)*r).toFixed(1),+(Math.cos(a)*r).toFixed(1)])}ev('sfx',{n:'charge',r:.5});spawn({k:'safe',x:0,z:0,l,r:2.5,t:3.1*fast(e),dmg:D(e)*2.6,kb:1});yield 3.1*fast(e)+.4;eAnim(e,e.idle);yield 1},
  *holes(e){say('Lubang Tanpa Dasar');act(e,'cast',.7);yield .6;const o=rnd(TAU);for(let i=0;i<3;i++)spawn({k:'zone',e:'pull',x:Math.sin(o+i*TAU/3)*8.5,z:Math.cos(o+i*TAU/3)*8.5,r:6.2,t:.8,dur:6,s:3.6,dmg:D(e)*.55,ir:1.6,c:'#8a5cff'});yield 1;yield* ABS.waves0(e);yield* LOW.fan(e,7,2,11)},
  *waves0(e){for(let i=0;i<2;i++){spawn({k:'ring',x:e.p.x,z:e.p.z,r:19,w:1,spd:9,dmg:D(e)*.8});yield .9}},
  *all(e){say('Semua Hukum');const L=[()=>ABS.rain(e,7),()=>ABS.bell(e,2),()=>ABS.clock(e,3,4.5),()=>ABS.freeze(e,16),()=>ABS.mirror(e,4)];const a=Math.random()*5|0;yield* L[a]();if(e.p2)yield* L[(a+1+Math.random()*4|0)%5]()}
};
const PAT=[
  {low:[e=>LOW.swing(e,1,{r:5}),e=>LOW.slam(e)],abs:[e=>ABS.rain(e),e=>ABS.pull(e),e=>ABS.waves(e)]},
  {low:[e=>LOW.swing(e,2,{an:['sweepL','sweepR'],t:.68}),e=>LOW.fan(e,5,2)],abs:[e=>ABS.hush(e),e=>ABS.seal(e),e=>ABS.bell(e)]},
  {low:[e=>LOW.swing(e,3,{an:['sweepL','sweepR','slashB'],t:.66}),e=>LOW.dash(e,2)],abs:[e=>ABS.clock(e),e=>ABS.echo(e),e=>ABS.freeze(e)]},
  {low:[e=>LOW.dash(e,3),e=>LOW.fan(e,9,2,11)],abs:[e=>ABS.mirror(e),e=>ABS.bounce(e),e=>ABS.flip(e)]},
  {low:[e=>LOW.swing(e,3,{r:5,t:.7}),function*(e){yield* LOW.dash(e,2,'sweepR');yield* LOW.slam(e)}],abs:[e=>ABS.erase(e),e=>ABS.holes(e),e=>ABS.all(e)]},
];
function* bossAI(e){const P=PAT[e.st];e.n??=0;
  while(true){
    if(!e.tgt()){eAnim(e,e.idle);yield .5;continue}
    if(e.st===4&&!e.p2&&e.hp<e.max*.5){e.p2=1;eAnim(e,'rise',{dur:1.6});ev('phase2',{i:e.id});yield 2.2}
    yield* e.walk(e.rad+3.2,e.st<1?1.6:1.3,e.B.spd*(e.p2?1.25:1));
    const i=e.n++;if(G.forceAbs!==undefined)yield* P.abs[G.forceAbs](e);else if(i%2===0)yield* P.low[(i/2|0)%2](e);else yield* P.abs[(i>>1)%3](e);
    eAnim(e,e.idle);yield (1.15-.1*e.st)*fast(e);
  }
}
// ================= ALUR
const hpB=()=>1+.72*(G.players.length-1);
export function spawnWave(w){const s=G.stage,B=BOSSES[s],n=G.players.length-1,l=[],hp=Math.round((300+75*s)*(1+.4*n)*(1+.2*s)),c=w===0?{x:0,z:ARENA.cz-3}:{x:0,z:-4},R=w===0?5.5:9,k=(w===0?['m','m','m','r']:['m','m','e','r','r','m']).concat(Array(n*2).fill('m'));k.forEach((t,i)=>{const a=Math.PI+(i-(k.length-1)/2)*.62;l.push({id:eid++,k:t,st:s,x:c.x+Math.sin(a)*R,z:c.z+Math.cos(a)*R,hp:t==='e'?hp*2.4:hp,a:0})});ev('spawn',{l})}
export function spawnBoss(){const B=BOSSES[G.stage];ev('spawn',{l:[{id:eid++,k:'boss',st:G.stage,x:0,z:-7,hp:Math.round(B.hp*hpB()),a:0}]})}
export function bossGo(){if(G.boss)G.boss.run=G.boss.ai(.8)}
export async function begin(stage,roster,meId){
  end();const B=BOSSES[stage];G.stage=stage;G.B=B;G.dmgK=1;G.items=[];G.ghosts=[];G.stats={t0:G.now};G.combo=0;
  const need=[...new Set([...roster.map(r=>r.hero),B.id,'penjaga'])],gl=await Promise.all(need.map(n=>load(`assets/${n}.glb`)));G.gl=Object.fromEntries(need.map((n,i)=>[n,gl[i]]));await setArena(B);
  G.players=roster.map((r,i)=>{const p=new Player(r.id,r.hero,r.lv,r.pts,r.relic,r.name,G.gl[r.hero]);p.p.set((i-(roster.length-1)/2)*1.8,0,ARENA.cz+6);p.net.x=p.p.x;p.net.z=p.p.z;p.net.a=Math.PI;p.act.last.copy(p.p);if(r.id===meId){p.local=true;G.me=p}return p});
  G.area='court';G.boss=null;G.phase='wait';G.slow=G.stop=0;CAM.mode='play';CAM.yaw=0;CAM.focus.copy(G.me.p);CAM.zoom=1;G.on=true;G.marks={};
}
export function end(){for(const p of G.players)p.dispose();for(const e of G.enemies)e.dispose();for(const g of G.ghosts||[])g.act.dispose();for(const h of G.hz)if(!h.dead)endHz(h);for(const i of G.items||[])scene.remove(i.m);G.tasks=[];G.players=[];G.enemies=[];G.hz=[];G.items=[];G.ghosts=[];G.boss=null;G.me=null;G.on=false;FX.clear();SND.muffle(20000,.05)}
// potong kembali ke awal pertarungan bos
export function retryBoss(){for(const e of G.enemies)e.dispose();G.enemies=[];for(const h of G.hz)if(!h.dead)endHz(h);G.hz=[];for(const i of G.items)scene.remove(i.m);G.items=[];G.tasks=[];G.marks={};G.boss=null;for(const p of G.players){p.hp=p.max;p.st='move';p.hold=null;p.alphaT=1;p.ghosting=0;p.ult=Math.max(p.ult,40);p.inv=1;p.flip=p.mute=0;if(p.local){p.p.set((G.players.indexOf(p)-(G.players.length-1)/2)*1.8,0,9)}}SND.muffle(20000,.05);G.slow=0}
G.lose=()=>{};
export function netP(force){const p=G.me;if(!p||!NET.on)return;const now=performance.now();if(!force&&now-(G.npt||0)<70)return;G.npt=now;NET.send({t:'p',x:+p.p.x.toFixed(2),z:+p.p.z.toFixed(2),y:+p.p.y.toFixed(1),a:+p.yaw.toFixed(2),h:p.hp,m:p.max,f:p.phase>0?1:0});
  if(NET.host)NET.send({t:'e',l:G.enemies.filter(e=>e.hp>0).map(e=>[e.id,+e.p.x.toFixed(2),+e.p.z.toFixed(2),+e.yaw.toFixed(2),Math.round(e.hp),+e.p.y.toFixed(1),Math.round(e.poise||0)])})}
export function step(real){
  if(!G.on)return;let dt=Math.min(real,.05);if(G.stop>0){G.stop-=dt;dt*=.06}else if(G.slow>0){G.slow-=real;dt*=.32}G.dt=dt;G.now+=dt;if((G.comboT-=dt)<0)G.combo=0;
  const ts=G.tasks;G.tasks=[];for(const t of ts){if(t.tw){t.k=Math.min(1,t.k+dt/t.d);t.f(t.k,dt);if(t.k>=1)t.end?.();else G.tasks.push(t)}else if((t.t-=dt)<=0)t.f();else G.tasks.push(t)}
  if(!G.on)return;
  for(const p of G.players)p.update(dt);for(const e of[...G.enemies])e.update(dt);
  if(G.phase==='fight'||G.phase==='walk')for(const h of[...G.hz])if(!h.dead)stepHz(h,dt);G.hz=G.hz.filter(h=>!h.dead);
  const me=G.me;for(const i of[...G.items]){i.t+=dt;i.m.rotation.y+=dt*2;i.m.position.y=1+Math.sin(i.t*2.5)*.15;if(me.hp>0&&Math.hypot(me.p.x-i.x,me.p.z-i.z)<1.2){me.heal(me.max*.35);scene.remove(i.m);G.items=G.items.filter(q=>q!==i)}}
  if(G.boss&&G.host&&G.boss.hp>0)for(const k of[.7,.4,.18])if(G.boss.hp<G.boss.max*k&&!G.marks[k]){G.marks[k]=1;const a=rnd(TAU);ev('crystal',{x:+(Math.sin(a)*9).toFixed(1),z:+(Math.cos(a)*9).toFixed(1)})}
  netP();
}
