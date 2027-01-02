// Dunia terbuka: waktu, penjelajahan, alur lima Penguasa, eksekusi, simpanan, dan sinkron mabar.
import {T,V,E,clamp,lerp,rnd,pick,ss,TAU,angd,dist,scene,cam,load,POST,Q,render,lights,shadowBox,flashAt,init,adapt} from './gfx.js';
import {H,REG,AR,regOf,ENV,WATER,buildTerrain,buildProps,worldTick,place,pushGrass,ensure,collide,cull} from './terrain.js';
import {P,SPR,FX,DEB,initFX,boom,slam,fire,sparks,smoke,implode,glow,DUST} from './fx.js';
import {G,HZ,CAM,rng,hitstop,slowmo} from './state.js';
import {initBosses,DEF} from './boss.js';
import {Hero,Actor,loadMoves,KEL,SK} from './hero.js';
import {loadMobs,buildCamps,CAMPS,spawnCamp,dropCamp} from './mobs.js';
import {EL,deal} from './combat.js';
import {kf,ease} from './rig.js';
import {HEROES,BOSSES,STORY,RELICS} from './data.js';
import {NET} from './net.js';
import {SND} from './snd.js';
const PI=Math.PI,at2=Math.atan2;
// ---------- simpanan
const S0={v:2,x:3,z:-37,party:['agoun','snc','bigbom','onehit'],cur:0,lv:1,xp:0,pts:3,stats:{kuat:0,tahan:0,fokus:0,gesit:0},done:[],wp:[0],ch:[],raja:[],seen:[],name:'',vol:{sfx:.9,mus:.5},q:-1,h:8.5,started:0,shake:1};
export let S;try{S={...S0,...JSON.parse(localStorage.hukum6||'{}')};S.stats={...S0.stats,...S.stats}}catch{S={...S0}}
let noSave=0;export const save=()=>{if(noSave)return;if(G.me&&!NET.on){S.x=+G.me.p.x.toFixed(1);S.z=+G.me.p.z.toFixed(1);S.h=+ENV.h.toFixed(2)}try{localStorage.hukum6=JSON.stringify(S)}catch{}};
export const fresh=()=>{const k={name:S.name,vol:S.vol,q:S.q,shake:S.shake};S=JSON.parse(JSON.stringify({...S0,...k}));save()};
export const need=l=>90+55*l;
const done=i=>G.prog.done.includes(i),cleared=()=>G.prog.done.length;
G.prog=S;G.save={get rel(){return S.done.map(i=>RELICS[i].id)}};
// ---------- tim
export const PT=[];// {id,hp,mhp,en}
const stat=id=>{const h=HEROES[id],k=1+.085*(S.lv-1);return{hp:Math.round(h.hp*k*(1+.07*S.stats.tahan)),atk:h.atk*k*(1+.06*S.stats.kuat)}};
export const heroStat=stat;
export function mkParty(full=1){const o=Object.fromEntries(PT.map(p=>[p.id,p]));PT.length=0;for(const id of S.party){const s=stat(id),q=o[id];PT.push({id,mhp:s.hp,hp:q&&!full?Math.min(s.hp,q.hp/q.mhp*s.hp):s.hp,en:q?.en??30})}S.cur=clamp(S.cur,0,PT.length-1);G.stats={dmg:1,def:1};const m=G.me;if(m){m.cdK=(1-.03*S.stats.fokus)*(S.done.includes(1)?.8:1);m.enK=S.done.includes(4)?1.4:1;m.stM=100+6*S.stats.gesit;G.relT=S.done.includes(2)}}
const pull=()=>{const p=PT[S.cur],m=G.me;if(!p||!m)return;p.hp=m.hp;p.en=m.en};
const pushP=()=>{const p=PT[S.cur],m=G.me,s=stat(p.id);m.hp=p.hp;m.mhp=p.mhp;m.en=p.en;m.atk=s.atk};
let swT=0;export async function swap(i,force){const m=G.me;if(i===S.cur&&!force||!PT[i]||PT[i].hp<=0||m.locked>0&&!force||(swT>0&&!force)||m.act?.k==='q')return;if(!force)pull();S.cur=i;swT=1;const c=EL[KEL[PT[i].id]];await m.hero(PT[i].id);pushP();m.dead=0;m.stag=0;const q=m.p.clone().add(V(0,1,0));P.e(40,{p:q,box:[.4,.9,.4],c:'#ffffff',c2:c.c,up:.6,v:[1,5],l:[.3,.8],s:[.2,.03],i:2.2,sw:{p:m.p,w:5}});FX.ring(m.p,c.c,2.6,.4);flashAt(q,c.c,1,7,.3);SND.play('swap',{v:.7});m.inv=Math.max(m.inv,.45);G.ui?.party();NET.on&&NET.send({t:'sw',h:PT[i].id})}
G.down=m=>{pull();PT[S.cur].hp=0;m.hp=0;m.dead=1;m.deT=0;m.end();SND.play('down',{v:1});slowmo(.3,.7);G.ui?.party();const n=PT.findIndex(p=>p.hp>0);G.later(1.3,()=>{if(!m.dead)return;if(n>=0){swap(n,1)}else wipe()})};
function wipe(){SND.play('lose');SND.music('');G.ui.wipe?.();if(NET.on){G.later(5,()=>{if(!G.me.dead)return;const b=G.boss;if(b&&G.pl.some(p=>p!==G.me&&!p.dead)){mkParty(1);PT.forEach(p=>p.hp=p.mhp*.5);S.cur=0;swap(0,1);G.me.p.copy(edge(b));G.me.inv=3}else{if(G.host&&b)bossReset();respawn()}});return}
  G.later(2.6,()=>{if(G.boss)bossReset();respawn()})}
const edge=b=>{const c=b.home,a=at2(-c.x,-c.z);return V(c.x+Math.sin(a)*50,H(c.x+Math.sin(a)*50,c.z+Math.cos(a)*50),c.z+Math.cos(a)*50)};
export function respawn(){let b=WP[0],bd=1e9;for(const i of S.wp){const d=dist(WP[i],G.me.p);if(d<bd){bd=d;b=WP[i]}}mkParty(1);S.cur=0;swap(0,1);warpTo(b.x,b.z+3);POST.fade=1}
export function warpTo(x,z){const m=G.me;m.end();m.p.set(x,H(x,z),z);m.air=m.vy=0;m.push.set(0,0,0);m.trail=[];CAM.focus.copy(m.p);CAM.lock=null;POST.fade=1;m.inv=1.5;for(const c of CAMPS)if(c.on&&dist(c,m.p)>140&&!NET.on)dropCamp(c)}
// ---------- pengalaman
export function addXp(n){S.xp+=Math.round(n);let u=0;while(S.xp>=need(S.lv)&&S.lv<40){S.xp-=need(S.lv);S.lv++;S.pts+=2;u=1}if(u){pull();mkParty(0);PT.forEach(p=>{if(p.hp>0)p.hp=p.mhp});pushP();SND.play('level',{v:.9});const m=G.me;FX.pillar(m.p,'#ffe9a0',1.6,12,1.2,{c2:'#ffb03a'});FX.rune(m.p,'#ffe9a0',4,1.6);G.toast(`Naik level ${S.lv}. Ada poin latihan baru di Menu.`);G.ui?.party()}save()}
export function spend(k){if(S.pts<1)return;S.pts--;S.stats[k]++;pull();mkParty(0);pushP();save()}
// ---------- jadwal memakai waktu nyata
const jobs=[];G.later=(t,f)=>jobs.push({t,f});
// ---------- isi dunia
export const WP=[],CH=[];let wayM=[];
function content(){
  REG.forEach((r,i)=>{const l=Math.hypot(r.x,r.z)||1,k=i?(l-AR-15)/l:0,x=i?r.x*k:6,z=i?r.z*k:26;WP.push({i,x,z,name:i?r.name:'Menara Enam'});place('way',x,z,1.25,at2(-x,-z));const m=new T.Mesh(new T.CylinderGeometry(.5,.9,16,12,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color('#ff5a4a')},uT:E.uT,uNz:E.uNz},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform vec3 c;uniform float uT;uniform sampler2D uNz;void main(){float n=texture2D(uNz,vec2(u.x*2.,u.y*.6-uT*.25)).r;gl_FragColor=vec4(c*(1.-u.y)*(1.-u.y)*(.25+n)*.9,1.);}'}));m.position.set(x,H(x,z)+8,z);m.renderOrder=11;scene.add(m);wayM.push(m)});
  const R=rng(4242);const add=(x,z,o={})=>{const y=R()*TAU;place('chest',x,z,1,y,undefined,{col:.7});const l=place('lid',x,z,1,y,undefined,{col:0});CH.push({i:CH.length,x,z,l,...o})};
  for(const c of CAMPS)add(c.x+1,c.z-1,{camp:c});
  for(let i=0,n=0;n<22&&i<900;i++){const q=n%6,r=REG[q],a=R()*TAU,d=(q?AR+18:48)+R()*(q?88:130),x=r.x+Math.sin(a)*d,z=r.z+Math.cos(a)*d;if(Math.hypot(x,z)>410)continue;const h=H(x,z);if(h<1.2||Math.abs(H(x+2,z)-h)>1.4||Math.abs(H(x,z+2)-h)>1.4||CAMPS.some(c=>dist(c,{x,z})<26))continue;n++;add(x,z)}
  for(const c of CH)if(S.ch.includes(c.i))c.l.rx=-1.9;
}
const openC=(c,own)=>{if(c.op)return;c.op=1;c.l.rx=-1.9;cull(1);const p=V(c.x,H(c.x,c.z)+.8,c.z);SND.play('chest',{pos:p,v:1});P.e(70,{p,c:'#fff0b0',c2:'#ffae3a',up:1.6,v:[1,6],l:[.6,1.6],s:[.16,.03],k:[9,0],i:2.2,g:4});FX.pillar(p,'#ffe6a0',.8,7,1.2,{c2:'#ffb03a'});if(own){if(!S.ch.includes(c.i))S.ch.push(c.i);const x=c.camp?c.camp.raja?320:110:65;addXp(x);heal(.3);G.float('+'+x+' pengalaman',p,'#ffe28a',1.1);if(R0()<.4||c.camp?.raja){S.pts++;G.toast('Poin latihan +1')}}};
const R0=Math.random;
export function heal(k){const m=G.me;if(m.dead)return;pull();for(const p of PT)if(p.hp>0)p.hp=Math.min(p.mhp,p.hp+p.mhp*k);const o=m.hp;m.hp=PT[S.cur].hp;if(m.hp-o>1)G.float('+'+Math.round(m.hp-o),m.p.clone().add(V(0,2.1,0)),'#7dffa0',1);P.e(16,{p:m.p.clone().add(V(0,.5,0)),r:.6,c:'#9dffb8',up:1.4,v:[.5,2],l:[.5,1.1],s:[.12,.02],i:1.8});G.ui?.party()}
// ---------- interaksi terdekat
export function near(){const m=G.me;if(!m||m.dead||G.boss?.awake||G.talk)return null;for(const w of WP)if(dist(w,m.p)<4.5)return S.wp.includes(w.i)?{n:'Teleport',k:'way',w}:{n:'Nyalakan',k:'light',w};for(const c of CH)if(!c.op&&!S.ch.includes(c.i)&&dist(c,m.p)<2.9){if(c.camp&&!c.camp.clear)return{n:'Terkunci',k:'lock'};return{n:'Buka peti',k:'chest',c}}for(const b of G.bosses)if(!b.dead&&!G.boss&&dist(b.home,m.p)<AR-4){if(NET.on&&!G.host)return{n:'Tunggu tuan rumah',k:'lock'};if(b.i===4&&cleared()<4)return{n:'Empat Hukum belum kembali',k:'lock'};return{n:'Hadapi '+BOSSES[b.i].name,k:'boss',b}}return null}
export function interact(n){if(!n)return;if(n.k==='way')G.ui.map(1);else if(n.k==='light')light(n.w);else if(n.k==='chest'){openC(n.c,1);NET.on&&NET.send({t:'ch',i:n.c.i});save()}else if(n.k==='boss')bossIntro(n.b)}
function light(w){S.wp.push(w.i);const p=V(w.x,H(w.x,w.z),w.z);SND.play('waypoint',{v:1});FX.ring(p,'#7fd8ff',12,.9);FX.pillar(p,'#a8e8ff',2,24,1.6,{c2:'#3a8aff'});FX.rune(p,'#7fd8ff',5,2);heal(1);addXp(40);G.toast(`Titik teleport ${w.name} menyala`);save()}
// ================= alur bos
const mulB=()=>1+.7*(G.pl.length-1);G.mobLv=()=>(1+.34*cleared())*(1+.45*(G.pl.length-1));
export function bossIntro(b,remote){if(G.boss)return;const m=G.me,B=BOSSES[b.i];G.boss=b;b.st='intro';b.tg=m;b.fin=0;HZ.clear();m.end();m.dodge=0;G.talk=1;for(const c of CAMPS)if(c.on&&dist(c,b.home)<AR+30&&!NET.on)dropCamp(c);if(dist(m.p,b.home)>AR-4)m.p.copy(edge(b)).add(V(rnd(-3,3),0,rnd(-3,3)));
  if(!remote)NET.on&&NET.send({t:'bs',i:b.i});b.hpK=(1+.42*cleared())*mulB();b.mhp=b.hp=Math.round(DEF[b.i].hp*b.hpK);b.d.dmg=DEF[b.i].dmg*(1+.1*cleared());b.pm=(540+50*b.i)*(1+.5*(G.pl.length-1));
  const c=b.home,a=at2(m.p.x-c.x,m.p.z-c.z);b.yaw=a;if(!b.d.fly)b.place(c.x,H(c.x,c.z),c.z,a);b.feet?.reset(b);SND.music('');SND.play(['roar_g','choir','gear','dragon','void_roar'][b.i],{v:1.3});SND.play('quake',{v:.8});CAM.lock=null;const pf=m.p.clone(),L=V();
  const big=[40,30,60,18,82][b.i];CAM.scene(5.2,k=>{const t=b.d.fly?b.h:b.w(b.d.core[0]),q=ease.io(k),s=Math.sin(a+.5-.9*q),cz=Math.cos(a+.5-.9*q),r=lerp(big*.55+10,big*.95+12,q);if(k<.5)CAM.rumble(.5);L.copy(t);L.y=lerp(H(c.x,c.z)+big*.1,t.y+(b.d.fly?0:big*.08),ease.out(Math.min(1,k*1.5)));const x=c.x+s*r,z=c.z+cz*r;return{p:V(x,H(x,z)+1.5+big*.03,z),l:L,fov:62}},()=>{if(remote)return;const go=()=>{NET.on&&NET.send({t:'bg',i:b.i});bossGo(b)};if(NET.on||S.seen.includes('b'+b.i))go();else{S.seen.push('b'+b.i);G.ui.dialog(STORY[b.i].boss,go,b)}});
  CAM.yaw=a;CAM.pitch=.02;G.ui.card(B,b.d.tall);G.later(.5,()=>CAM.kick(.9))}
export function bossGo(b){G.talk=0;b.start();b.tg=G.me;G.ui.boss(b);SND.music(b.i===4?'m_final':'m_boss');for(const o of G.bosses)if(o!==b&&o.ti)o.hideT=1;if(!S.seen.includes('tip')){S.seen.push('tip');G.toast('Tanda menyala di tanah berarti bahaya. Tekan HINDAR tepat sebelum kena.')}}
export function bossReset(){const b=G.boss;if(!b)return;b.reset();HZ.clear();FX.clear();G.boss=null;CAM.lock=null;G.talk=0;G.ui.boss(null);SND.music('m_stage');for(const o of G.bosses)o.hideT=0;if(NET.on&&G.host)NET.send({t:'bx'})}
// bos menerima kerusakan (hanya di tuan rumah)
function bossDamage(b,m){if(!b.awake)return;b.hp-=m.d;if(b.st==='fight'){b.poise-=Math.max(m.po/b.pm,m.d/b.mhp*1.8);if(b.poise<=0){b.poise=0;b.fin=0;b.stunned(b.i===3?6:7.5);NET.on&&NET.send({t:'bk'});G.ui.stun?.()}}const f=b.hp/b.mhp,ph=f<.33?2:f<.68?1:0;if(ph>b.ph){b.ph=ph;phase(b);NET.on&&NET.send({t:'bf',p:ph})}if(b.hp<=0){bossDie(b);NET.on&&NET.send({t:'bd'})}}
function phase(b){const p=b.corePos();SND.play(['roar_g','choir','chime','dragon','void_roar'][b.i],{v:1.3,r:.9});POST.shock(p,1,.9,.1);POST.hit(.3,b.d.glow,1);FX.ball(p,b.d.glow,9*b.s,.7,{rim:1,i:1.2});CAM.kick(1);b.u.uCr.value*=1.35;b.cnt=2;G.ui.note?.(['','Penguasa mulai serius','Penguasa mengamuk'][b.ph])}
function bossDie(b){if(b.dying)return;b.end();b.dying=.001;b.st='dead';b.from=b.P;b.bl=0;b.warp=b.want=null;HZ.clear();slowmo(.25,1.6);SND.music('');SND.play('boss_die',{v:1.3});const c=b.corePos();POST.hit(.6,'#ffffff',1);CAM.kick(1.2);G.talk=1;G.noJump=G.silent=G.flipT=0;G.me.inv=9;
  const a=CAM.yaw,big=[40,30,60,18,82][b.i];CAM.lock=null;CAM.scene(6.4,k=>{const r=big*.75+12+k*8,y=a+k*.5,x=b.home.x+Math.sin(y)*r,z=b.home.z+Math.cos(y)*r,q=b.corePos();return{p:V(x,H(x,z)+3+big*.12,z),l:k<.55?q:V(lerp(q.x,cam.position.x-Math.sin(a)*100,0),lerp(q.y,q.y+big*.5,ss(.55,.9,k)),q.z),fov:60}},()=>{b.dead=1;b.dying=0;b.g.visible=false;bossEnd(b)});
  for(let i=0;i<9;i++)G.later(.5+i*.34,()=>{const q=b.hitPts()[i%b.d.hits.length]?.p||c;boom(q,b.d.glow,5+rnd(4),{deb:6,ground:0});SND.play(pick(['boom1','boom2','boomS']),{pos:q,v:.9});CAM.kick(.4)});G.later(3.9,()=>{b.skyDead=1;SND.play('sky_break',{v:1.3});POST.hit(.5,b.d.glow,1);const d=b.corePos();P.e(160,{p:d,r:8*b.s,c:'#ffffff',c2:b.d.glow,up:.8,v:[2,16],l:[1.2,3],s:[.9,.05],k:[0,9],i:2,g:-3});FX.ring(d,b.d.glow,60,1.6)})}
function bossEnd(b){for(const o of G.bosses)o.hideT=0;G.boss=null;G.ui.boss(null);SND.music('m_stage');const i=b.i,first=!S.done.includes(i);if(first&&!(NET.on&&!G.host&&0)){S.done.push(i)}const end=()=>{G.talk=0;G.me.inv=2;addXp(260+180*cleared());if(first){const r=RELICS[i];S.pts+=3;G.ui.reward(r,b);}mkParty(1);pushP();save();if(G.prog!==S&&!G.prog.done.includes(i))G.prog.done.push(i)};if(NET.on)end();else G.ui.dialog(STORY[i].end,end)}
export function applyBossDone(){for(const b of G.bosses){const d=done(b.i);b.dead=d?1:0;b.st=d?'dead':'sleep';if(b.ti){b.ti.visible=!d;b.ti.material.uniforms.uFade.value=0;b.skyDead=0}if(!d){b.hp=b.mhp;b.g.visible=true}}}
// bos memilih serangan (tuan rumah)
function bossAi(b){if(b.st!=='fight'||b.act||!G.host)return;const al=G.pl.filter(p=>!p.dead);if(!al.length)return;if(b.cd<=0){b.tg=pick(al);const n=b.choose();const o={s:1+Math.random()*1e6|0,x:b.tg.p.x,z:b.tg.p.z,tg:b.tg};b.begin(n,o);if(NET.on)NET.send({t:'ba',n,s:o.s,x:+o.x.toFixed(1),z:+o.z.toFixed(1),bx:+b.pos.x.toFixed(1),bz:+b.pos.z.toFixed(1),by:+b.yaw.toFixed(2),g:b.tg.nid||0})}}
G.abs=(b,n,s)=>G.ui?.law(BOSSES[b.i].law,n,s,b.d.glow);
// ================= eksekusi: naik ke tubuh raksasa dan menghancurkan intinya
export const canExec=()=>{const b=G.boss,m=G.me;return b&&b.st==='stun'&&!b.fin&&b.sT>.7&&b.sT<b.sD-.6&&!m.dead&&!m.locked&&dist(b.corePos(),m.p)<19*Math.max(1,b.s*.8)};
export function exec(){const b=G.boss,m=G.me;if(!canExec())return;b.fin=1;if(G.host)b.sD=Math.max(b.sD,b.sT+3.4);m.end();m.dodge=0;const p0=m.p.clone(),dur=3,el=EL[m.el];let t=0;m.exec=1;m.inv=4;SND.play('exec',{v:1.1});SND.muffle(20000,.1);NET.on&&NET.send({t:'ex'});
  const aim=()=>{const c=b.corePos(),d=V(p0.x-c.x,0,p0.z-c.z).normalize();return{c,d,s:c.clone().addScaledVector(d,2.2*Math.max(1,b.s*.7)).add(V(0,-.9,0))}};
  const hit=(k,pw)=>{const{c}=aim();hitstop(pw?.24:.1);CAM.kick(pw?1.2:.55);CAM.punch(pw?-12:-5);deal(m,{p:c,r:1,e:b,m:1},{dmg:1,el:null,hv:2,q:c,po:0,soft:0,poise:0,en:0,tag:el.c});const d=Math.round(b.mhp*(pw?.085:.018));if(G.host)b.damage({d,po:0});else NET.send({t:'dm',b:1,d,po:0});G.float(d,c.clone().add(V(0,2,0)),'#fff2b0',pw?2.2:1.5);if(pw){boom(c,el.c,8,{c2:el.c2,deb:16,ground:0});FX.ball(c,'#ffffff',6,.45,{c2:el.c,i:.7});FX.ring(c,el.c,26,.9);POST.shock(c,1,.7,.12);POST.hit(.28,'#ffffff',1);SND.play('boom2',{v:1.3});SND.play('exec_hit',{v:1.3})}else{FX.slash(c,rnd(TAU),el.c,{r:5,tilt:rnd(-1.2,1.2),life:.3,c2:el.c2});SND.play('heavy',{v:1});SND.play(pick(['cut1','cut2','punch1']),{v:1})}};
  let h1=0,h2=0,h3=0;const side=Math.random()<.5?1:-1;m.step=dt=>{t+=dt;const A=aim();m.locked=.2;m.inv=1;if((m.fl=(m.fl||0)-dt)<=0&&t<2.2){m.fl=.12;flashAt(m.p.clone().addScaledVector(A.d,2),el.c,1.1,15,.5)}if(t<.55){const k=ease.io(t/.55);m.p.lerpVectors(p0,A.s,k);m.p.y+=Math.sin(k*PI)*5;m.at('jump',lerp(.3,.75,k));m.yaw=at2(-A.d.x,-A.d.z)}else if(t<2.15){m.p.copy(A.s);m.yaw=at2(-A.d.x,-A.d.z);const c=m.kit.c;m.at(t<1?c[0].c:t<1.4?c[1].c:m.kit.h.c,t<1?kf(t,[[.55,c[0].k[0]],[.72,c[0].k[1]-.08],[.78,c[0].k[1]+.06],[1,c[0].k[2]]]):t<1.4?kf(t,[[1,c[1].k[0]],[1.16,c[1].k[1]-.08],[1.22,c[1].k[1]+.06],[1.4,c[1].k[2]]]):kf(t,[[1.4,m.kit.h.k[0]],[1.95,m.kit.h.k[1]-.1,'out'],[2.02,m.kit.h.k[1]+.06,'in'],[2.15,m.kit.h.k[1]+.1]]));m.an.add.y=t<1.4?kf(t,[[.55,0],[.72,-.8],[.78,.8,'snap'],[1,0],[1.16,.8],[1.22,-.8,'snap'],[1.4,0]]):0;if(t>1.45&&t<1.95)implode(A.c,el.c,6,7,[.3,.6]);if(t>.77&&!h1){h1=1;hit(0)}if(t>1.21&&!h2){h2=1;hit(0)}if(t>2&&!h3){h3=1;hit(0,1)}}
    else if(t<dur){const k=(t-2.15)/(dur-2.15),q=p0.clone();q.y=H(q.x,q.z);m.p.lerpVectors(A.s,q,ease.out(k));m.p.y+=Math.sin(k*PI)*2.5;m.at('flip',lerp(.3,1.5,k))}else{m.p.copy(p0);m.p.y=H(p0.x,p0.z);m.step=null;m.exec=0;m.locked=0;m.air=0;slam(m.p,3,{c:el.c,deb:0});if(G.host&&b.st==='stun')b.sD=b.sT+1}};
  CAM.scene(dur,k=>{const A=aim(),y=at2(A.d.x,A.d.z)+side*(.95-k*.5),d=k<.2?lerp(9,5.2,k*5):k<.72?5.2-(k-.2)*1.6:lerp(5,20,ss(.72,.9,k)),p=m.p;const q=V(p.x+Math.sin(y)*d,p.y+1.2+d*.1,p.z+Math.cos(y)*d);q.y=Math.max(q.y,H(q.x,q.z)+.6);return{p:q,l:V(lerp(p.x,A.c.x,.45),lerp(p.y+1,A.c.y,.5),lerp(p.z,A.c.z,.45)),fov:k<.72?52:62}})}
// ================= putaran
export const IN={x:0,y:0};let lockO={p:V(),look:V(),dist:8,up:.5,fov:8,pitch:.1};let ptT=0,enT=0,bsT=0,saveT=0,ambT=0;
G.hurt=(d,o)=>G.me&&!G.talk&&!G.me.exec?G.me.hurt(d,o):false;
G.perf=()=>{if(S.done.includes(3)){const b=G.boss;if(b?.awake)deal(G.me,{p:b.corePos(),r:1,e:b,m:1},{dmg:3,el:null,poise:20,tag:'#ffb0f0'})}};
G.mobDead=m=>{addXp((m.raja?170:m.kind==='raksasa'?38:12)*(1+.25*cleared()));if(NET.on&&G.host)NET.send({t:'mk',i:m.id});heal(m.raja?.6:.05);const c=m.camp;if(c&&c.on&&!G.mobs.some(q=>q.camp===c&&!q.dead)){c.clear=1;c.on=0;c.rt=G.t;if(c.raja&&!S.raja.includes(c.i))S.raja.push(c.i);SND.play('clear',{v:.9});G.ui.note?.(c.raja?`${m.name} TUMBANG`:'Kemah dibersihkan. Peti terbuka.');if(NET.on&&G.host)NET.send({t:'cc',i:c.i})}};
function camps(){if(!G.host)return;for(const c of CAMPS){let d=1e9;for(const p of G.pl)d=Math.min(d,dist(p.p,c));if(!c.on&&d<85&&!G.boss&&!(c.clear&&(G.t-c.rt<300))){if(c.raja&&S.raja.includes(c.i)&&!c.rt){c.clear=1;c.rt=G.t;continue}c.clear=0;spawnCamp(c);NET.on&&NET.send({t:'cs',i:c.i})}else if(c.on&&d>135){dropCamp(c);NET.on&&NET.send({t:'cd',i:c.i})}}}
export let paused=0;export const setPause=v=>{paused=v};
export function tick(r){r=Math.min(r,.05);G.rdt=r;G.frame++;const m=G.me;let k=1;if(G.slowT>0){G.slowT-=r;k=G.slow}else G.slow=1;const cine=G.cine>0;if(cine){G.cine-=r;if(!NET.on)k*=.06}const st=G.stop>0;if(st){G.stop-=r;k*=.045}if(paused&&!NET.on)k=0;const dt=r*k;G.t+=dt;E.uT.value+=dt;
  if(k>0){for(const j of jobs)j.t-=r;for(let i=jobs.length-1;i>=0;i--)if(jobs[i].t<=0){const[j]=jobs.splice(i,1);j.f()}}
  const hd=k===0?0:st?dt:cine?r:Math.min(r,dt*1.8);
  if(swT>0)swT-=r;if(G.noJump>0)G.noJump-=dt;G.silent=Math.max(0,G.silent-dt*1.5);if(G.freeze>0){G.freeze-=dt;if(m)m.locked=Math.max(m.locked,.06)}if(G.flipT>0)G.flipT-=dt;POST.flip=lerp(POST.flip,G.flipT>0?1:0,Math.min(1,r*9));if(POST.flip<.004)POST.flip=0;ENV.dark=Math.max(0,ENV.dark-dt*.8);POST.des=Math.max(0,POST.des-r*1.6);POST.fade=Math.max(0,POST.fade-r*1.3);
  if(m&&G.play){const z=G.talk||paused||CAM.cut&&!cine?{x:0,y:0}:IN;if(m.step){m.step(hd);m.anim(hd)}else m.update(hd,z);if(!m.dead){pull();if(!(m.fight>0)&&!G.boss)for(const p of PT)if(p.hp>0)p.hp=Math.min(p.mhp,p.hp+p.mhp*.022*dt);m.hp=PT[S.cur].hp}for(const p of G.pl)if(p!==m)p.update(dt,null);pushGrass(0,m.p,1.1);G.pl.filter(p=>p!==m).slice(0,2).forEach((p,i)=>pushGrass(i+1,p.p,1.1));camps()}
  for(const q of G.mobs)q.update(dt);if(G.mobs.some(q=>q.gone)){for(const q of G.mobs)if(q.gone)q.dispose();G.mobs=G.mobs.filter(q=>!q.gone)}
  const b=G.boss;for(const q of G.bosses){const far=dist(q.home,cam.position);q.sm.layers[far<150?'enable':'disable'](1);if(!q.dead||q.skyDead)q.update(dt);if(q.dead&&!q.skyDead)q.g.visible=false;const a=Math.abs(angd(at2(-Math.sin(CAM.yaw),-Math.cos(CAM.yaw)),at2(q.home.x-cam.position.x,q.home.z-cam.position.z)));if(q.ti&&!done(q.i)||q.skyDead){const u=q.ti.material.uniforms;u.uHide&&(u.uHide.value=lerp(u.uHide.value,q.hideT?.8:0,r*1.5));const c2=Math.sin(q.sky.dir),cz=-Math.cos(q.sky.dir),f=V(0,0,-1).applyQuaternion(cam.quaternion);if(!(q.skyDead&&u.uFade.value>=.98))q.ti.visible=(c2*f.x+cz*f.z)>-.25&&!(Q.lv===0&&q.hideT)}q.sm.visible=far<(Q.lv?900:420)&&(!CAM.cut?a<1.9||far<100:true);if(q.dying){q.u.uFade.value=ss(3.6,5.8,q.dying)}else if(q.u.uFade.value&&!q.dead)q.u.uFade.value=0}
  if(b){bossAi(b);if(b.awake||b.st==='intro'){const c=b.d.look,w=b.d.fly?b.h.clone().add(V(0,1,0)):b.toW(c[0],c[1],c[2]);lockO.p.copy(b.d.fly?b.h:b.pos);lockO.look.copy(w);const cz=b.d.cam;lockO.dist=cz.dist;lockO.up=cz.up;lockO.fov=cz.fov;lockO.pitch=cz.pitch;CAM.lock=lockO;if(b.i===4&&b.ph>1)POST.des=Math.max(POST.des,.35+.2*Math.sin(G.t*.7))}}else CAM.lock=null;
  shadowBox(b?.awake?64:CAM.cut&&b?70:Q.lv?42:30);HZ.update(dt);FX.update(dt);DEB.update(dt);POST.update(r);lights(dt);P.flush();CAM.update(dt,r);
  const f=CAM.cut||CAM.mode==='free'?cam.position:m?m.p:cam.position;worldTick(r,G.play&&m?m.p:cam.position);SND.listen?.(CAM.focus);ambient(r,f);wayM.forEach((w,i)=>w.material.uniforms.c.value.set(S.wp.includes(i)?'#5ac8ff':'#ff5a4a'));
  const g=REG[ENV.cur];DUST.c=g.dust;
  if(NET.on)netTick(r);else if((saveT+=r)>12){saveT=0;if(G.play&&!G.boss&&!m.dead)save()}
  const fo=b?.awake?V(lerp(m.p.x,b.pos.x,.5),m.p.y,lerp(m.p.z,b.pos.z,.5)):CAM.cut&&b?b.home:m&&G.play?m.p.clone().addScaledVector(V(-Math.sin(CAM.yaw),0,-Math.cos(CAM.yaw)),(Q.lv?42:30)*.55):V(cam.position.x,H(cam.position.x,cam.position.z),cam.position.z);if(!G.noDraw)render(fo)}
// butiran udara tiap wilayah
function ambient(r,f){if((ambT-=r)>0)return;ambT=.1;const n=E.uNight.value;const q=ENV.cur,o=()=>V(f.x+rnd(-22,22),f.y+rnd(0,9),f.z+rnd(-22,22));const A=[()=>n>.5?P.e(1,{p:o(),c:'#d8ff8a',v:[.1,.6],l:[2,4],s:[.07,.03],i:2.4,tb:1,k:0}):P.e(1,{p:o(),c:'#ffffff',add:.3,v:[.2,.7],l:[3,6],s:[.05,.04],tb:1,k:11,spin:1}),()=>P.e(2,{p:o(),c:'#ffb04a',c2:'#ff3a12',v:[.3,1],up:1,l:[2,4],s:[.07,.02],i:2.2,tb:1.2}),()=>P.e(5,{p:o().add(V(0,7,0)),box:[20,3,20],c:'#ffffff',add:0,v:[.1,.4],l:[4,7],s:[.09,.07],g:.35,tb:.8,k:15,i:1.25}),()=>P.e(2,{p:o(),box:[18,2,18],c:'#f0d8a0',add:0,add3:V(3.5,.1,1.5),v:[.1,.5],l:[2,4],s:[.05,.6],k:12}),()=>P.e(2,{p:o(),box:[18,4,18],c:'#3a3448',add:0,v:[.1,.3],l:[3,6],s:[.1,.02],g:-.5,k:7,spin:1}),()=>P.e(2,{p:o().add(V(0,4,0)),box:[18,4,18],c:'#ffb0e8',add:.1,v:[.2,.7],l:[4,7],s:[.11,.09],g:.4,tb:1.2,k:11,spin:2,i:1.2})];A[q]()}
// ================= mulai
export async function boot(canvas,prog){const mem=navigator.deviceMemory||4,touch=matchMedia('(pointer:coarse)').matches;Q.lv=S.q>=0?S.q:touch?(mem<=3?0:1):2;await init(canvas);prog(.05,'Menyalakan mesin');await buildTerrain(k=>prog(.05+k*.3,'Membentuk dunia'));buildCamps();content();await buildProps();prog(.45,'Menanam pohon');await Promise.all([initFX(),loadMobs(),loadMoves()]);prog(.6,'Memanggil monster');await initBosses(k=>prog(.6+k*.3,'Membangunkan Penguasa'));for(const b of G.bosses){b.damage=m=>bossDamage(b,m);b.hitFx=()=>{}}ENV.h=S.h||8.5;applyBossDone();
  const m=G.me=new Hero();m.nid=0;G.pl=[m];mkParty(1);await m.hero(PT[S.cur].id);pushP();prog(1,'Siap');for(const p of S.party)load(`assets/${p}.glb`)}
export async function enter(){G.play=1;CAM.mode='play';S.started=1;const m=G.me;m.p.set(S.x,H(S.x,S.z),S.z);mkParty(1);await m.hero(PT[S.cur].id);pushP();m.an.show(true);m.yaw=S.x===3&&S.z===-37?PI:at2(-S.x,-S.z);CAM.yaw=m.yaw+PI;CAM.focus.copy(m.p);SND.music('m_stage');for(const id of S.party)load(`assets/${id}.glb`)}
// ================= mabar: tuan rumah memegang dunia
const peer=f=>G.pl.find(p=>p.nid===f);
export async function addPeer(f,o){let p=peer(f);if(p)return p;p=new Hero(1);p.nid=f;p.name=String(o.n||'Teman').slice(0,14);p.p.set(S.x,0,S.z);G.pl.push(p);p.mhp=p.hp=1000;p.an=null;await p.hero(HEROES[o.h]?o.h:'agoun');G.ui?.team();return p}
export function dropPeer(f){const p=peer(f);if(!p)return;p.dispose();G.pl=G.pl.filter(q=>q!==p);G.ui?.team()}
G.send=o=>{if(NET.on)NET.send(o)};
export const hello=()=>({t:'hl',n:S.name||'Teman',h:PT[S.cur].id});
function netTick(r){const m=G.me;if((ptT+=r)>.066){ptT=0;NET.send({t:'p',x:+m.p.x.toFixed(2),y:+m.p.y.toFixed(2),z:+m.p.z.toFixed(2),w:+m.yaw.toFixed(2),s:+m.spd.toFixed(1),g:m.glide?1:0,m:m.swim?1:0,h:+(m.hp/m.mhp).toFixed(2),d:m.dead?1:0})}if(!G.host)return;if((enT+=r)>.125){enT=0;const l=G.mobs.filter(q=>!q.dead).slice(0,40).map(q=>[q.id,+q.p.x.toFixed(1),+q.p.z.toFixed(1),+q.yaw.toFixed(2),+(q.hp/q.mhp).toFixed(3)]);NET.send({t:'en',l})}const b=G.boss;if(b&&(bsT+=r)>.2){bsT=0;NET.send({t:'bp',h:Math.round(b.hp),m:b.mhp,p:+b.poise.toFixed(3),x:+b.pos.x.toFixed(1),z:+b.pos.z.toFixed(1),y:+b.yaw.toFixed(2)})}}
const fin=(...a)=>a.every(Number.isFinite);
export const ON={
  p:(o,f)=>{const p=peer(f);if(!p||!fin(o.x,o.y,o.z,o.w,o.s))return;p.nt=o;p.hp=o.h*p.mhp;p.dead=o.d?1:0;if(!p.dead)p.deT=0},
  sw:(o,f)=>{const p=peer(f);if(p&&HEROES[o.h])p.hero(o.h)},
  an:(o,f)=>{const p=peer(f);if(!p?.an)return;if(fin(o.y))p.yaw=o.y;const K=p.kit;if(o.k==='atk'&&K.c[o.i])p.begin({k:'atk',i:o.i,a:K.c[o.i]});else if(o.k==='heavy')p.begin({k:'heavy',a:K.h});else if(o.k==='plunge')p.begin({k:'plunge',a:K.h});else if(o.k==='e'||o.k==='q')p.begin({k:o.k,sk:SK[p.id][o.k]});else if(o.k==='roll'){p.end();p.dodge=p.dT=.5;p.back=o.b}else if(o.k==='hit'){p.end();p.an.flash=1;if(o.h)p.kd=1.1,p.kt=0;else p.stag=.3}},
  dm:o=>{if(!G.host||!fin(o.d))return;const d={...o,d:clamp(o.d,0,2e5),po:clamp(o.po||0,0,200),kx:clamp(o.kx||0,-30,30),kz:clamp(o.kz||0,-30,30),up:clamp(o.up||0,0,20)};const e=o.b?G.boss:G.mobs.find(m=>m.id===o.i);if(e&&!e.dead)e.damage(d)},
  en:o=>{if(G.host||!Array.isArray(o.l))return;for(const[i,x,z,w,h]of o.l){let m=G.mobs.find(q=>q.id===i);if(!m){const c=CAMPS[Math.floor(i/10)];if(c&&!c.on)spawnCamp(c);m=G.mobs.find(q=>q.id===i)}if(m&&!m.dead){m.nt={x,z,w,h};m.seen=G.t}}for(const m of G.mobs)if(!m.dead&&G.t-(m.seen??=G.t)>1.6)m.die(0)},
  ma:o=>{const m=G.mobs.find(q=>q.id===o.i);if(m&&!m.dead&&m.k.atk.includes(o.n))m.begin(o.n,{...o,tg:peer(o.g)||G.me})},
  mk:o=>{const m=G.mobs.find(q=>q.id===o.i);if(m&&!m.dead){m.die();addXp((m.raja?170:m.kind==='raksasa'?38:12)*(1+.25*cleared()));heal(m.raja?.6:.05)}},
  cs:o=>{const c=CAMPS[o.i];if(c&&!G.host)spawnCamp(c)},cd:o=>{const c=CAMPS[o.i];if(c&&!G.host)dropCamp(c)},cc:o=>{const c=CAMPS[o.i];if(c){c.clear=1;c.on=0;c.rt=G.t;SND.play('clear')}},
  ch:o=>{const c=CH[o.i];if(c)openC(c,0)},
  bs:o=>{const b=G.bosses[o.i];if(b&&!G.host)bossIntro(b,1)},bg:o=>{const b=G.bosses[o.i];if(b&&!G.host){CAM.cut=null;G.boss=b;bossGo(b)}},
  bp:o=>{const b=G.boss;if(!b||G.host||!fin(o.h,o.m,o.p))return;b.hp=o.h;b.mhp=o.m;b.poise=o.p;if(b.st==='fight'&&!b.act&&!b.d.fly&&fin(o.x,o.z,o.y)){b.pos.x=lerp(b.pos.x,o.x,.3);b.pos.z=lerp(b.pos.z,o.z,.3)}},
  ba:o=>{const b=G.boss;if(!b||G.host||!b.atks[o.n]||!fin(o.s,o.x,o.z,o.bx,o.bz,o.by))return;if(b.st!=='fight')b.st='fight';b.tg=peer(o.g)||G.me;b.begin(o.n,{...o,tg:b.tg})},
  bk:()=>{const b=G.boss;if(b&&!G.host){b.fin=0;b.stunned(b.i===3?6:7.5);G.ui.stun?.()}},bf:o=>{const b=G.boss;if(b&&!G.host){b.ph=o.p;phase(b)}},bd:()=>{if(G.boss&&!G.host)bossDie(G.boss)},bx:()=>{if(!G.host)bossReset()},ex:()=>{if(G.boss)G.boss.fin=1;if(G.host&&G.boss)G.boss.sD=Math.max(G.boss.sD,G.boss.sT+3.4)},
  st:async(o,f)=>{if(G.host||o.to!==NET.id||!Array.isArray(o.done))return;G.prog={done:o.done.filter(i=>i>=0&&i<5)};applyBossDone();if(fin(o.h))ENV.h=o.h;if(fin(o.x,o.z)&&G.play)warpTo(o.x,o.z);if(o.b>=0&&G.bosses[o.b]&&!G.boss){G.boss=G.bosses[o.b];G.me.p.copy(edge(G.boss));bossGo(G.boss)}}
};
export const worldState=to=>({t:'st',to,done:S.done,h:+ENV.h.toFixed(2),x:+(G.me.p.x+2).toFixed(1),z:+(G.me.p.z+2).toFixed(1),b:G.boss?.awake?G.boss.i:-1});
export const leaveNet=()=>{for(const p of[...G.pl])if(p!==G.me)dropPeer(p.nid);G.prog=S;if(G.boss)bossReset();for(const c of CAMPS)if(c.on)dropCamp(c);applyBossDone()};
export const quest=()=>{const P0=G.prog;if(G.boss?.awake)return{t:'Kalahkan '+BOSSES[G.boss.i].name,p:null};const l=[0,1,2,3].filter(i=>!P0.done.includes(i));const i=l.length?(S.trk!==undefined&&l.includes(S.trk)?S.trk:l[0]):P0.done.includes(4)?-1:4;if(i<0)return{t:'Lima Hukum telah kembali. Jelajahi dunia dengan bebas.',p:null};const b=G.bosses[i],w=WP[i+1],r=REG.find(r=>r.id===BOSSES[i].id),idx=REG.indexOf(r),wp=WP[idx];return S.wp.includes(idx)?{t:`Hadapi ${BOSSES[i].name} di ${r.name}`,p:b.home,i}:{t:`Nyalakan titik teleport di ${r.name}`,p:wp,i}};
G.S=()=>S;
export {G,NET,SND,CAM,REG,CAMPS,BOSSES,HEROES,H};
