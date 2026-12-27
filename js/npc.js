// Penduduk sekolah: jadwal, jalan (A*), duduk, ngobrol, pacaran, geng, olahraga.
"use strict";
const SIM={all:[],stu:[],tea:[],staff:[],by:{},q:[],t:0,grid:new Map(),groups:[],phase:null,pt:0,pd:60,events:[],player:null,ball:null,flying:null,maxVis:110,shadowR:20,outR:15,quiet:false};
const INDOOR=[[-32.95,-15.95,-24.2,-8.2],[-32.95,-8.2,-24.2,3.9],[-32.95,3.9,-24.2,9.95],[24.05,-15.95,32.95,0],[24.05,0,32.95,11.95]];
function roomOf(p){if(p.z>-30&&p.z<-21.5&&p.x>-15&&p.x<15)return Math.floor((p.x+15)/10)+(p.y>2.3?3:0);for(let i=0;i<5;i++){const b=INDOOR[i];if(p.x>b[0]&&p.x<b[2]&&p.z>b[1]&&p.z<b[3])return 6+i}return -1}
// ---------- emote ----------
const EMO={};let EMO_TEX=null;const EMO_KEYS=['heart','anger','sweat','zzz','seru','tanya','music','tawa','titik','bintang','sedih','ide'];
function emoteAtlas(){if(EMO_TEX)return;const S=128,c=document.createElement('canvas');c.width=S*4;c.height=S*3;const x=c.getContext('2d');
  const D={heart(){x.fillStyle='#ff4f7d';x.beginPath();x.moveTo(64,104);x.bezierCurveTo(0,62,22,18,64,44);x.bezierCurveTo(106,18,128,62,64,104);x.fill();x.fillStyle='rgba(255,255,255,.75)';x.beginPath();x.ellipse(42,48,10,7,-.6,0,TAU);x.fill()},
    anger(){x.strokeStyle='#e8302a';x.lineWidth=13;x.lineCap='round';for(let k=0;k<4;k++){x.save();x.translate(64,64);x.rotate(k*Math.PI/2);x.beginPath();x.moveTo(12,-44);x.quadraticCurveTo(14,-14,44,-12);x.stroke();x.restore()}},
    sweat(){x.fillStyle='#58b7ee';x.beginPath();x.moveTo(64,16);x.bezierCurveTo(96,64,98,106,64,108);x.bezierCurveTo(30,106,32,64,64,16);x.fill();x.fillStyle='rgba(255,255,255,.8)';x.beginPath();x.ellipse(52,82,7,13,.3,0,TAU);x.fill()},
    zzz(){x.fillStyle='#4d6fd0';x.font='900 60px "Trebuchet MS",Verdana,sans-serif';x.fillText('Z',14,108);x.font='900 44px "Trebuchet MS",Verdana,sans-serif';x.fillText('z',58,72);x.font='900 30px "Trebuchet MS",Verdana,sans-serif';x.fillText('z',90,42)},
    seru(){x.fillStyle='#ff3b30';x.beginPath();x.moveTo(48,14);x.lineTo(80,14);x.lineTo(72,78);x.lineTo(56,78);x.fill();x.beginPath();x.arc(64,100,12,0,TAU);x.fill()},
    tanya(){x.fillStyle='#f2a31b';x.font='900 112px "Trebuchet MS",Verdana,sans-serif';x.textAlign='center';x.fillText('?',64,104);x.textAlign='left'},
    music(){x.fillStyle='#8d5bd6';x.beginPath();x.ellipse(40,96,18,13,-.3,0,TAU);x.ellipse(92,84,18,13,-.3,0,TAU);x.fill();x.fillRect(50,28,8,68);x.fillRect(102,16,8,68);x.beginPath();x.moveTo(50,28);x.lineTo(110,14);x.lineTo(110,32);x.lineTo(50,46);x.fill()},
    tawa(){x.fillStyle='#ff9a1f';x.font='italic 900 42px "Trebuchet MS",Verdana,sans-serif';x.fillText('HA',10,58);x.fillText('HA',44,104)},
    titik(){x.fillStyle='#6b7280';for(const k of[30,64,98]){x.beginPath();x.arc(k,70,11,0,TAU);x.fill()}},
    bintang(){for(const[X,Y,R]of[[52,70,44],[100,34,20]]){x.fillStyle='#ffc928';x.beginPath();for(let k=0;k<8;k++){const a=k*Math.PI/4,q=k%2?R*.32:R;x.lineTo(X+Math.sin(a)*q,Y-Math.cos(a)*q)}x.fill()}},
    sedih(){x.fillStyle='#58b7ee';for(const[X,Y]of[[40,30],[84,52]]){x.beginPath();x.moveTo(X,Y);x.bezierCurveTo(X+22,Y+32,X+22,Y+54,X,Y+56);x.bezierCurveTo(X-22,Y+54,X-22,Y+32,X,Y);x.fill()}},
    ide(){x.fillStyle='#ffd23e';x.beginPath();x.arc(64,52,34,0,TAU);x.fill();x.fillStyle='#8a8f98';x.fillRect(50,84,28,20);x.fillStyle='#fff';x.beginPath();x.ellipse(52,42,8,12,.5,0,TAU);x.fill()}};
  EMO_KEYS.forEach((k,i)=>{x.save();x.translate((i%4)*S,Math.floor(i/4)*S);x.beginPath();x.rect(0,0,S,S);x.clip();x.shadowColor='#fff';x.shadowBlur=0;
    for(const[dx,dy]of[[0,0]]){x.translate(dx,dy)}x.translate(8,8);x.scale(.875,.875);x.shadowColor='rgba(255,255,255,1)';x.shadowBlur=9;for(let q=0;q<3;q++)D[k]();x.shadowBlur=0;D[k]();x.restore()});
  EMO_TEX=new THREE.CanvasTexture(c);EMO_TEX.colorSpace=THREE.SRGBColorSpace;
  EMO_KEYS.forEach((k,i)=>{const t=EMO_TEX.clone();t.repeat.set(.25,1/3);t.offset.set((i%4)*.25,1-(Math.floor(i/4)+1)/3);t.needsUpdate=true;EMO[k]=new THREE.SpriteMaterial({map:t,depthWrite:false,fog:false,toneMapped:false})})}
// ---------- NPC ----------
const SITS={kantin:'sitFwd',taman:'sitLean',koridor:'sitLean',perpus:null,guru:null,bagas:'sitLean'};
class Npc{
  constructor(d,kind,look){this.d=d;this.kind=kind;this.name=d.name||d.n;this.ch=new Char(look);this.pos=this.ch.pos;this.pos.y=.02;this.base=kind==='siswa'?TYPES[d.type].expr:d.mood||'netral';this.ch.baseExpr=this.base;
    const s=this.ch.style.walk;this.walkV=clamp(CLIP[s].s*this.ch.scale*1.32,.95,1.62)*rnd.range(.95,1.06);if(kind!=='siswa'&&this.walkV<1.2)this.walkV=1.2;this.runV=rnd.range(2.75,3.25);
    this.beh=null;this.mv=null;this.off=true;this.ch.group.visible=false;this.arr=false;this.actT=0;this.delay=0;this.next=null;this.sat=null;this.hold=0;this.fight=null;this.vis=false;this.acc=0;this.emoT=0;this.stuck=0;this.stT=0;this.lx=0;this.lz=0;this.dist=99;this.sayCd=rnd.range(2,14);this.fr=Math.floor(rnd()*8);this.prop=null;this.tag=null}
  get sis(){return this.kind==='siswa'}
  release(){if(this.claim){for(const s of this.claim)if(s.used===this)s.used=null;this.claim=null}}
  take(...s){this.release();this.claim=s;for(const q of s)q.used=this}
  // ---- perintah
  do(b,delay=0){const o=this.next;if(o){const c=o.claim||o.then&&o.then.claim;if(c)for(const s of c)if(s.used===this&&!(this.claim&&this.claim.includes(s)))s.used=null}
    const c=b.claim||b.then&&b.then.claim;if(c)for(const s of c)s.used=this;this.next=b;this.delay=delay}
  begin(b){
    if(this.off&&b.k!=='masuk'){this.off=false;this.ch.group.visible=true}
    if(this.pair&&b.k!=='gandeng')this.unpair();
    this.release();if(b.claim)this.take(...b.claim);this.beh=b;this.arr=false;this.clearPose();this.mv={st:'plan',path:null,i:0,b,wait:0};
    if(this.sat){this.mv.st='bangun';this.mv.t=.55;this.ch.sit=null}}
  clearPose(){const c=this.ch;c.pose=null;c.lookT=null;c.headPose=null;c.tilt=0;c.baseExpr=this.base;if(this.act2){c.stop(.25);this.act2=0}this.setProp(null)}
  setProp(k){if(this.propK===k)return;this.propK=k;if(this.prop){this.prop.removeFromParent();this.prop=null}if(k){this.prop=PROPS[k].clone();this.prop.scale.setScalar(1/this.ch.scale);this.ch.group.add(this.prop)}}
  say(t,d=2.6){if(SIM.quiet)return;this.ch.talk=Math.min(d,1.1+t.length*.045);SIM.events.push({k:'say',n:this,t,d});this.sayCd=rnd.range(9,22)}
  emote(k,d=1.8){if(SIM.quiet||this.dist>32||!this.vis)return;if(!this.emo){this.emo=new THREE.Sprite(EMO[k]);this.emo.raycast=()=>{};SIM.scene.add(this.emo)}this.emo.material=EMO[k];this.emoT=this.emoD=d;this.emo.visible=true}
  gest(clip,o={}){this.ch.play(clip,{upper:true,...o});this.act2=1}
  face(x,z,dt,k=7){this.ch.yaw=dampAng(this.ch.yaw,Math.atan2(x-this.pos.x,z-this.pos.z),k,dt)}
  target(){const b=this.beh;return b.s||b}
  // ---- gerak
  step(dt){
    if(this.off){if(this.next){this.delay-=dt;if(this.delay<=0){const b=this.next;this.next=null;if(b.k==='masuk'){this.off=false;this.pos.set(b.x,groundY(b.x,b.z),b.z);this.ch.yaw=b.yaw||0;this.begin(b.then)}else if(b.k!=='pulang')this.begin(b)}}return}
    if(this.fight)return;
    if(this.hold>0){this.hold-=dt;this.ch.speed=damp(this.ch.speed,0,10,dt);if(!this.sat&&this.holdP)this.face(this.holdP.x,this.holdP.z,dt);if(this.hold<=0){this.ch.lookT=null;this.holdP=null}return}
    if(this.next){this.delay-=dt;if(this.delay<=0){const b=this.next;this.next=null;this.begin(b)}}
    if(this.follow){this.stepFollow(dt);return}
    const m=this.mv,c=this.ch,p=this.pos;
    if(!m){c.speed=damp(c.speed,0,9,dt);if(this.beh)this.tick(dt);return}
    if(m.st==='bangun'){m.t-=dt;c.speed=0;if(m.t<=0){const s=this.sat;this.sat=null;m.st='keluar';m.x=s.ax;m.z=s.az;m.t=2.5}return}
    if(m.st==='keluar'){m.t-=dt;const d=this.goTo(m.x,m.z,1.15,dt);if(d<.12||m.t<=0){if(m.t<=0){p.x=m.x;p.z=m.z}m.st='plan'}return}
    if(m.st==='plan'){c.speed=damp(c.speed,0,8,dt);if(!m.asked){m.asked=true;SIM.q.push(this)}return}
    if(m.st==='jalan'){
      const w=m.path[m.i];if(!w){this.finish();return}
      const last=m.i===m.path.length-1,b=this.beh;let v=b.v||(b.run?this.runV:this.walkV);
      if(b.by!=null){const left=b.by-SIM.t,need=m.len/Math.max(3,left);if(need>this.walkV*1.02)v=clamp(need*1.08,this.walkV,3.35);if(v>1.75&&v<2.35)v=2.35}
      if(SIM.player&&!SIM.quiet){const P=SIM.player.pos,dx=P.x-p.x,dz=P.z-p.z,d=hyp(dx,dz);if(d<.95&&Math.abs(P.y-p.y)<1&&(dx*(w.x-p.x)+dz*(w.z-p.z))>0)v=Math.min(v,.75)}
      const dx=w.x-p.x,dz=w.z-p.z,d=hyp(dx,dz),r=last?.14:v>2?.42:.30;
      if(d<r){m.i++;if(m.i>=m.path.length)this.finish();return}
      c.speed=damp(c.speed,v*(last?clamp(d*1.6,.45,1):1),6,dt);const s=Math.min(d,c.speed*dt);p.x+=dx/d*s;p.z+=dz/d*s;m.len=Math.max(0,m.len-s);c.yaw=dampAng(c.yaw,Math.atan2(dx,dz),8,dt);
      if(w.l!==2)this.separate(dt,w.l,dx/d,dz/d);p.y=damp(p.y,groundY(p.x,p.z,w.l===1?W.FL1:w.l===2?p.y:0),18,dt);
      this.stT+=dt;if(this.stT>1.6){const g=hyp(p.x-this.lx,p.z-this.lz);this.lx=p.x;this.lz=p.z;this.stT=0;if(g<.3){this.stuck++;if(this.stuck>=3){p.x=w.x;p.z=w.z;this.stuck=0;SIM.unstuck=(SIM.unstuck||0)+1}else if(this.stuck===2){m.st='plan';m.asked=false}}else this.stuck=0}
      return}
    if(m.st==='masuk'){const s=this.beh.s,d=this.goTo(s.x,s.z,1.05,dt,1);m.t-=dt;if(d<.05||m.t<=0){p.x=s.x;p.z=s.z;m.st='duduk';m.t=.5}return}
    if(m.st==='duduk'){const s=this.beh.s;c.speed=damp(c.speed,0,14,dt);c.yaw=dampAng(c.yaw,s.yaw,11,dt);m.t-=dt;if(m.t<=.18&&!c.sit){c.sit={h:s.sit,wide:this.d.type==='sangar',clip:SITS[this.beh.m]||null,cross:!this.ch.cfg.female&&this.ch.id%4===1&&!s.table};this.sat=s}if(m.t<=0){c.yaw=s.yaw;p.y=s.y;this.mv=null;this.arrive()}return}
    if(m.st==='putar'){c.speed=damp(c.speed,0,12,dt);m.t-=dt;const y=this.target().yaw;if(y!=null)c.yaw=dampAng(c.yaw,y,8,dt);if(m.t<=0){this.mv=null;this.arrive()}}
  }
  goTo(x,z,v,dt,back){const p=this.pos,dx=x-p.x,dz=z-p.z,d=hyp(dx,dz);if(d>.01){const c=this.ch;c.speed=damp(c.speed,v,9,dt);const s=Math.min(d,Math.max(.3,c.speed)*dt);p.x+=dx/d*s;p.z+=dz/d*s;if(d>.12)c.yaw=dampAng(c.yaw,Math.atan2(dx,dz),9,dt)}return hyp(x-p.x,z-p.z)}
  separate(dt,l,fx,fz){const p=this.pos,k=((p.x+60)|0)*200+((p.z+60)|0);let px=0,pz=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const g=SIM.grid.get(k+i*200+j);if(g)for(const o of g){if(o===this||o===this.pair||Math.abs(o.pos.y-p.y)>1.2||o.sat)continue;let dx=p.x-o.pos.x,dz=p.z-o.pos.z,d=hyp(dx,dz);if(d>.62)continue;if(d<.01){dx=.01*(this.fr-3.5);dz=.01;d=.03}const w=(.62-d)*3.4;px+=dx/d*w;pz+=dz/d*w;const side=fx*dz-fz*dx;px+=-fz*(side>=0?1:-1)*-w*.35;pz+=fx*(side>=0?1:-1)*-w*.35}}
    const q=hyp(px,pz);if(q>1.5){px*=1.5/q;pz*=1.5/q}if(q>.001){const x=p.x+px*dt,z=p.z+pz*dt;if(navOpen(x,z,l)){p.x=x;p.z=z}}}
  finish(){const b=this.beh,s=b.s;this.stuck=0;if(b.k==='pulang'){this.off=true;this.ch.group.visible=false;this.mv=null;this.beh=null;this.release();return}
    if(s&&s.sit){this.mv={st:'masuk',t:2.2};return}this.mv={st:'putar',t:.35}}
  arrive(){this.arr=true;this.actT=rnd.range(.1,1);this.actN=0;const b=this.beh,A=ACT[b.m||b.k];if(A&&A.in)A.in(this,b);if(b.done)b.done(this)}
  tick(dt){const b=this.beh,A=ACT[b.m||b.k];this.actT-=dt;if(A&&A.tick)A.tick(this,b,dt)}
  // langsung ke tujuan (untuk muat simpanan)
  snap(){if(this.next){const b=this.next;this.next=null;if(b.k==='masuk')this.begin(b.then);else if(b.k==='pulang'){this.off=true;this.ch.group.visible=false;this.beh=null;this.mv=null;return}else this.begin(b)}
    if(!this.beh||!this.mv)return;const s=this.target(),c=this.ch;if(this.beh.k==='gandeng')return;this.pos.set(s.x,s.y!=null?s.y:groundY(s.x,s.z),s.z);if(s.yaw!=null)c.yaw=s.yaw;c.speed=0;if(s.sit){this.sat=s;c.sit={h:s.sit,wide:this.d.type==='sangar',clip:SITS[this.beh.m]||null};c.sitW=1}this.mv=null;this.arrive()}
  // ---- berpasangan
  pairUp(o){this.pair=o;o.pair=this;o.follow=this;o.mv=null;o.next=null;this.ch.pose={type:'hold',other:o.ch,side:-1};o.ch.pose={type:'hold',other:this.ch,side:1}}
  unpair(){const o=this.pair;if(!o)return;for(const q of[this,o]){q.pair=null;q.follow=null;if(q.ch.pose&&q.ch.pose.type==='hold')q.ch.pose=null}if(!o.next&&!o.mv&&o.beh&&o.beh.k==='gandeng'){o.beh={k:'diam',m:'diam'};o.arr=true}}
  stepFollow(dt){const L=this.follow,c=this.ch,p=this.pos,y=L.ch.yaw,ox=-Math.cos(y)*.60,oz=Math.sin(y)*.60;let tx=L.pos.x+ox,tz=L.pos.z+oz;const l=levelOf(p.y);if(!navOpen(tx,tz,l)){tx=L.pos.x-Math.sin(y)*.5;tz=L.pos.z-Math.cos(y)*.5}const d=hyp(tx-p.x,tz-p.z);
    if(d>.02){const v=Math.min(d*7,d>1.2?3.2:L.ch.speed+1.1),s=Math.min(d,v*dt);p.x+=(tx-p.x)/d*s;p.z+=(tz-p.z)/d*s}p.y=groundY(p.x,p.z,p.y);c.speed=damp(c.speed,d>1.4?2.6:L.ch.speed,8,dt);c.yaw=d>1?dampAng(c.yaw,Math.atan2(tx-p.x,tz-p.z),8,dt):dampAng(c.yaw,y,8,dt);if(L.ch.speed>.3&&d<.5)c.phase=L.ch.phase;this.actT-=dt;if(this.actT<0){this.actT=rnd.range(3,7);c.lookT=rnd.chance(.6)?L.pos.clone().setY(L.pos.y+1.4*L.ch.scale):null;L.ch.lookT=rnd.chance(.6)?{x:p.x,y:p.y+1.35*c.scale,z:p.z}:null;if(rnd.chance(.5))this.emote('heart',1.6);c.express(rnd.pick(['malu','cinta','senang']),3);L.ch.express(rnd.pick(['malu','cinta','senyum']),3)}}
  draw(dt,vis,upd){this.acc+=dt;const c=this.ch;if(c.group.visible!==vis)c.group.visible=vis;this.vis=vis;if(vis&&upd){c.update(Math.min(this.acc,.12));this.acc=0;if(this.prop)this.placeProp()}else if(!vis){c.dirty=false;if(this.acc>.4){c.t+=this.acc;if(c.exprT>0)c.exprT-=this.acc;this.acc=0}c.group.rotation.y=c.yaw;if(c.talk>0)c.talk-=dt;if(c.act&&(c.act.dur||!c.act.loop)){c.act.t+=dt;if(c.act.t>(c.act.dur||c.act.c.d))c.act=null}}
    if(this.emoT>0){this.emoT-=dt;const e=this.emo;c.headWorld(e.position);const a=this.emoD-this.emoT,s=.27*(a<.18?a/.18*1.15:1)*Math.min(1,this.emoT*5);e.position.y+=.36+Math.sin(a*5)*.02;e.scale.set(s,s,s);e.visible=vis&&this.emoT>0}}
  placeProp(){const c=this.ch,wp=c.wp,l=BI.handL*3,r=BI.handR*3,P=this.prop,k=this.propK;if(k==='sapu'){P.position.set((wp[l]+wp[r])/2,.0,(wp[l+2]+wp[r+2])/2+.12);P.rotation.set(-.12,0,Math.sin(c.t*2.6)*.16)}else if(k==='buku'){P.position.set((wp[l]+wp[r])/2,(wp[l+1]+wp[r+1])/2+.045,(wp[l+2]+wp[r+2])/2+.06);P.rotation.set(-.95,0,0)}else if(k==='hp'){P.position.set((wp[l]+wp[r])/2,(wp[l+1]+wp[r+1])/2+.05,(wp[l+2]+wp[r+2])/2+.05);P.rotation.set(-.5,0,0)}}
}
const PROPS={};
function buildProps(scene){SIM.scene=scene;emoteAtlas();
  const lam=(c,o={})=>new THREE.MeshLambertMaterial({color:c,...o}),bx=(w,h,d,c)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),lam(c));
  {const g=new THREE.Group(),a=bx(.15,.21,.012,'#c23b52'),b=bx(.15,.21,.012,'#c23b52'),p=bx(.27,.19,.014,'#fbf7ec');a.position.set(-.073,0,-.006);b.position.set(.073,0,-.006);a.rotation.y=.16;b.rotation.y=-.16;g.add(a,b,p);PROPS.buku=g}
  {const g=new THREE.Group(),a=bx(.072,.145,.010,'#23252b'),s=new THREE.Mesh(new THREE.PlaneGeometry(.062,.125),new THREE.MeshBasicMaterial({color:'#bfe6ff'}));s.position.z=-.0056;s.rotation.y=Math.PI;g.add(a,s);PROPS.hp=g}
  {const g=new THREE.Group(),s=new THREE.Mesh(new THREE.CylinderGeometry(.013,.013,1.25,6),lam('#b9824d')),h=new THREE.Mesh(new THREE.CylinderGeometry(.05,.17,.34,9),lam('#d9b56a'));s.position.y=.95;h.position.y=.19;g.add(s,h);PROPS.sapu=g}
  // makanan di meja kantin
  const F=W.spots.kantin,N=F.length,bw=new THREE.InstancedMesh(new THREE.CylinderGeometry(.085,.05,.06,14),lam('#f4f6f8'),N),is=new THREE.InstancedMesh(new THREE.SphereGeometry(.075,12,6),lam('#ffffff'),N),gl=new THREE.InstancedMesh(new THREE.CylinderGeometry(.032,.026,.12,10),lam('#c8773a',{transparent:true,opacity:.85}),N),M=new THREE.Matrix4(),Z=new THREE.Matrix4().makeScale(0,0,0),V=new THREE.Vector3(),QQ=new THREE.Quaternion(),S1=new THREE.Vector3(1,1,1),S2=new THREE.Vector3(1,.35,1);
  const cl=['#e8b04a','#b9502c','#e2c07a','#7a4a2a'];for(let i=0;i<N;i++)is.setColorAt(i,new THREE.Color(cl[i%4]));for(const m of[bw,is,gl]){m.frustumCulled=false;m.castShadow=false;scene.add(m)}SIM.food={on:new Uint8Array(N).fill(9),upd(){let ch=false;for(let i=0;i<N;i++){const s=F[i],u=s.used,v=u&&(u.arr||u.isP)?1:0;if(v!==this.on[i]){this.on[i]=v;ch=true;const dz=s.yaw===0?.40:-.40;if(v){V.set(s.x,s.y+.78,s.z+dz);bw.setMatrixAt(i,M.compose(V,QQ,S1));V.y=s.y+.80;is.setMatrixAt(i,M.compose(V,QQ,S2));V.set(s.x+.17,s.y+.81,s.z+dz);gl.setMatrixAt(i,M.compose(V,QQ,S1))}else{bw.setMatrixAt(i,Z);is.setMatrixAt(i,Z);gl.setMatrixAt(i,Z)}}}if(ch)for(const m of[bw,is,gl])m.instanceMatrix.needsUpdate=true}};
  // bola basket
  const bt=canvasTex(128,64,(x,w,h)=>{x.fillStyle='#e07b2e';x.fillRect(0,0,w,h);x.strokeStyle='#3a1d0c';x.lineWidth=2.4;x.beginPath();x.moveTo(0,32);x.lineTo(w,32);for(const k of[0,32,64,96]){x.moveTo(k,0);x.lineTo(k,h)}x.stroke()});const ball=new THREE.Mesh(new THREE.SphereGeometry(.122,18,12),new THREE.MeshLambertMaterial({map:bt}));ball.castShadow=true;ball.visible=false;scene.add(ball);SIM.ball={m:ball,ps:[],h:0,st:'off',t:0,v:new THREE.Vector3()};
  // titik kumpul ngobrol
  const G=[[-12,5.8],[-7,8],[6.5,7.5],[11.5,5],[1.5,12.6],[-20.2,-6],[-20.4,3],[21,-6.5],[21,3.5],[-10.5,-17.9],[4,-17.9],[15.5,-17.9],[-10,15.4],[-22.5,15],[-6,18.5],[0,-34],[13,-33],[-13,-33],[11.5,19.8],[-1,-20.0],[8.6,-20.0],[-11.4,-20.0,1],[-1.4,-20.0,1],[8.6,-20.0,1],[17.6,-22.4,1],[17.6,-23.5]];
  for(const[x,z,l=0]of G){const y=l?W.FL1:groundY(x,z),s=[];for(let i=0;i<4;i++){const a=i/4*TAU+.5+x,X=x+Math.sin(a)*.64,Z=z+Math.cos(a)*.64;if(navOpen(X,Z,l))s.push({x:X,z:Z,y,yaw:a+Math.PI,a})}if(s.length>=3)SIM.groups.push({x,z,y,l,s,mem:[],tk:null,t:0})}
}
// ---------- kegiatan saat sampai ----------
const seatDesk=(n,t)=>{n.ch.pose={type:t,h:n.sat?n.sat.table||.74:.74}};
const pick=(o)=>{let s=0;for(const k in o)s+=o[k];let r=rnd()*s;for(const k in o){r-=o[k];if(r<=0)return k}return Object.keys(o)[0]};
const CLASSW={sangar:{write:1,desk:2,sleep:2.4,chin:2,noleh:2,hp:1},baik:{write:4,desk:2,chin:1,raise:1},cantik:{write:3,desk:2,chin:2.4,raise:.5,noleh:.5},licik:{write:1.6,desk:2,noleh:3,chin:1,hp:1},imut:{write:3,desk:2,chin:1.5,raise:1,noleh:.6,sleep:.4},komedi:{write:1.4,desk:2,noleh:2.4,raise:1,sleep:1.2,tawa:1.6},kutubuku:{write:5,read:2.4,raise:2,desk:.6},atlet:{write:1.6,desk:2.4,sleep:1.2,chin:1.4,noleh:.8},pendiam:{write:3,desk:1.4,chin:3,sleep:.5,read:1}};
const ACT={
  kelas:{in(n){seatDesk(n,'desk')},tick(n,b){if(n.actT>0)return;const c=n.ch;n.actT=rnd.range(4.5,11);c.lookT=null;c.headPose=null;c.tilt=0;c.baseExpr=n.base;n.setProp(null);const w=SIM.exam?{write:8,chin:1.6,noleh:n.d.type==='licik'?5:n.d.type==='komedi'?1.5:.2}:CLASSW[n.d.type];const a=pick(w),R=ROOM_POS[n.d.cls];
    if(a==='write'){seatDesk(n,'write');c.headPose=[.42,rnd.range(-.08,.08)];if(rnd.chance(.3))c.baseExpr='serius'}
    else if(a==='read'){n.setProp('buku');seatDesk(n,'read');c.headPose=[.30,0]}
    else if(a==='chin'){seatDesk(n,'chin');c.baseExpr=rnd.pick(['ngantuk','tenang',n.base]);c.tilt=.12}
    else if(a==='sleep'){seatDesk(n,'sleep');c.headPose=[.95,.5];c.lean=0;c.baseExpr='tidur';c.sit&&(c.sit.lean=.5);n.actT=rnd.range(9,18);n.emote('zzz',3);n.slp=1;return}
    else if(a==='raise'){if(SIM.exam||n.wasR){seatDesk(n,'write');n.wasR=0}else{seatDesk(n,'raise');n.wasR=1;n.actT=rnd.range(2.5,4);c.baseExpr='senang';if(rnd.chance(.4))n.say(rnd.pick(['Saya, Pak!','Saya tahu!','Izin menjawab!']),2)}}
    else if(a==='noleh'){seatDesk(n,'desk');const s=rnd.chance(.5)?1:-1;c.headPose=[.05,s*1.1];n.actT=rnd.range(2,4.5);if(SIM.exam)c.baseExpr='licik';else if(rnd.chance(.5)){c.talk=2;c.express(rnd.pick(['senyum','licik','senang']),3)}}
    else if(a==='tawa'){seatDesk(n,'desk');c.express('ketawa',3);n.emote('tawa',2)}
    else if(a==='hp'){seatDesk(n,'desk');c.headPose=[.55,.1];c.baseExpr='licik'}
    else{seatDesk(n,'desk');c.lookT=TEA_AT[n.d.cls]?TEA_AT[n.d.cls].pos:{x:R.x0+.4,y:R.y+1.7,z:-25.7}}
    if(c.sit)c.sit.lean=a==='write'?.22:a==='chin'?.25:0}},
  kantin:{in(n){n.ch.pose={type:'eat',h:.75}},tick(n){if(n.actT>0)return;n.actT=rnd.range(4,8);const c=n.ch;c.lookT=null;if(rnd.chance(.6)){c.pose={type:'eat',h:.75};c.express(rnd.pick(['senang','senyum','imut']),3)}else{c.pose={type:'desk',h:.75};c.talk=2.5;c.headPose=null;const o=near(n,1.6);if(o)c.lookT={x:o.pos.x,y:o.pos.y+1.15,z:o.pos.z};if(rnd.chance(.25))n.say(rnd.pick(['Enaaak!','Bu, tambah sambal!','Gorengannya masih hangat.','Bagi dikit dong!']),2.2)}}},
  perpus:{in(n){n.setProp('buku');n.ch.pose={type:'read',h:.75};n.ch.headPose=[.32,0]},tick(n){if(n.actT>0)return;n.actT=rnd.range(6,12);if(rnd.chance(.3)){n.setProp(null);n.ch.pose={type:'write',h:.75};n.ch.headPose=[.4,0]}else{n.setProp('buku');n.ch.pose={type:'read',h:.75};n.ch.headPose=[.32,rnd.range(-.1,.1)]}}},
  taman:{in(n){const o=n.beh.mate;n.ch.lookT=null;if(!o)n.ch.pose=rnd.chance(.5)?{type:'phone'}:null},tick(n,b){if(n.actT>0)return;n.actT=rnd.range(3,7);const c=n.ch,o=b.mate;if(o&&o.arr&&o.beh&&o.beh.mate===n){const a=rnd();c.lookT={x:o.pos.x,y:o.pos.y+1.12*o.ch.scale,z:o.pos.z};c.express(rnd.pick(['cinta','malu','senyum','senang']),5);if(a<.35){c.pose={type:'hold',other:o.ch,side:b.side};o.ch.pose={type:'hold',other:c,side:-b.side};n.emote('heart',2.2)}else if(a<.7){c.pose=null;c.talk=2.4;if(rnd.chance(.3))n.say(rnd.pick(['Nanti pulang bareng, ya?','Kamu lucu, deh.','PR-mu sudah selesai?','Aku bawa bekal dua, buat kamu satu.']),2.6)}else c.pose=null}else{const r=rnd();n.setProp(null);if(r<.4){c.pose={type:'phone'};n.setProp('hp');c.headPose=[.42,0]}else if(r<.6){n.setProp('buku');c.pose={type:'read',h:.62};c.headPose=[.35,0]}else{c.pose=null;c.headPose=null}}}},
  koridor:{in(n){},tick(n,b,dt){ACT.taman.tick(n,b,dt)}},
  grup:{in(n,b){const g=b.g;if(!g.mem.includes(n))g.mem.push(n)},tick(n,b,dt){const g=b.g,c=n.ch;if(g.tick!==SIM.t){g.tick=SIM.t;g.t-=dt;g.mem=g.mem.filter(m=>m.beh&&m.beh.g===g&&m.arr);if(g.t<=0&&g.mem.length){g.t=rnd.range(2.6,4.6);g.tk=rnd.pick(g.mem);const T=g.tk,k=T.d.type,kom=k==='komedi';T.ch.talk=g.t*.85;if(!T.hold)T.gest(rnd.chance(.25)?'argue':T.ch.style.talk,{dur:g.t*.8,fade:.3,out:.4});T.ch.express(rnd.pick(kom?['senang','ketawa']:['senyum',T.base,'senang']),g.t);if(T.sayCd<=0&&TALK[k])T.say(rnd.pick(TALK[k].amb));for(const m of g.mem)if(m!==T&&!m.hold){m.ch.lookT={x:T.pos.x,y:T.pos.y+1.42*T.ch.scale,z:T.pos.z};if(kom&&rnd.chance(.6)){m.ch.express('ketawa',g.t);if(rnd.chance(.5))m.gest(rnd.pick(['laughA','laughB']),{dur:g.t*.7,fade:.25});if(rnd.chance(.4))m.emote('tawa',1.7)}else if(rnd.chance(.3))m.ch.express(rnd.pick(['senyum','kaget','senang','licik']),2.4)}
      const o=g.mem.find(m=>m!==T);if(o)T.ch.lookT={x:o.pos.x,y:o.pos.y+1.42*o.ch.scale,z:o.pos.z}}}n.sayCd-=dt;if(n.actT<=0){n.actT=rnd.range(5,12);if(g.tk!==n)c.pose=rnd.chance(.35)?{type:rnd.pick(['fold','hips','rest'])}:null}c.yaw=dampAng(c.yaw,b.s.yaw,5,dt)}},
  baris:{in(n){n.ch.pose={type:'attn'}},tick(n,b,dt){const c=n.ch;c.yaw=dampAng(c.yaw,b.s.yaw,6,dt);if(SIM.salute){if(!c.pose||c.pose.type!=='salute')c.pose={type:'salute'};c.baseExpr=n.d.type==='sangar'?'kesal':'serius';c.lookT={x:0,y:6,z:-15.4};c.headPose=null;return}if(c.pose&&c.pose.type==='salute')c.pose={type:'attn'};c.lookT=null;if(n.actT>0)return;n.actT=rnd.range(3,8);c.baseExpr=n.base;const t=n.d.type;c.pose={type:rnd.pick(t==='sangar'?['rest','fold','attn']:['rest','rest','attn'])};if(t==='sangar'||t==='komedi'||t==='atlet'||t==='pendiam'){const r=rnd();if(r<.25){c.express('ngantuk',4)}else if(r<.4){c.headPose=[.05,rnd.range(-.9,.9)];c.talk=1.6}else c.headPose=null}else c.headPose=null;if(rnd.chance(.08))n.emote(t==='sangar'?'anger':'sweat',1.6)}},
  gurubaris:{in(n){n.ch.pose={type:'rest'}},tick(n,b,dt){const c=n.ch;c.pose={type:SIM.salute?'salute':b.pose||'rest'};c.yaw=dampAng(c.yaw,b.s.yaw+(SIM.salute&&n.d.role?Math.PI:0),5,dt)}},
  ajar:{in(n){n.ch.pose=null},tick(n,b){if(n.actT>0)return;const c=n.ch,R=ROOM_POS[b.cls];n.actT=rnd.range(4,7.5);n.actN++;c.pose=null;c.lookT=null;const a=SIM.exam?rnd.pick(['jalan','awas','awas']):rnd.pick(['papan','jelas','jelas','jalan','tunjuk','awas']);
    if(a==='papan'){n.hop(R.x0+.78,rnd.range(-27.2,-24.4),R.y,-Math.PI/2,()=>{c.pose={type:'board'}})}
    else if(a==='jalan'){n.hop(R.x0+rnd.pick([1.5,2.2]),rnd.range(-27.4,-23.8),R.y,Math.PI/2,()=>{c.pose={type:rnd.pick(['rest','fold','hips'])}})}
    else{c.yaw=Math.PI/2+rnd.range(-.25,.25);if(a==='jelas'){n.gest(c.style.talk,{dur:4,fade:.35,out:.4});c.talk=3;if(n.dist<11)n.say(rnd.pick(TEACH_SAY),3)}else if(a==='tunjuk'){c.pose={type:'point'};c.talk=1.6;if(n.dist<11)n.say(rnd.pick(['Coba kamu, jawab.','Yang di belakang, perhatikan.','Siapa yang tahu?']),2.4)}else c.pose={type:rnd.pick(['fold','rest','hips'])}}}},
  guru:{in(n){seatDesk(n,'desk')},tick(n){if(n.actT>0)return;n.actT=rnd.range(5,11);const a=rnd.pick(['write','write','read','desk','chin']);n.setProp(a==='read'?'buku':null);seatDesk(n,a);n.ch.headPose=a==='write'?[.4,0]:a==='read'?[.3,0]:null}},
  jaga:{in(n,b){n.ch.pose={type:b.pose||'rest'}},tick(n,b){if(n.actT>0)return;n.actT=rnd.range(5,10);n.ch.pose={type:rnd.pick(['rest','hips','fold',b.pose||'rest'])};const P=SIM.player;n.ch.lookT=P&&n.dist<6?{x:P.pos.x,y:P.pos.y+1.4,z:P.pos.z}:null;if(b.say&&n.dist<9&&rnd.chance(.5)){n.say(rnd.pick(b.say),2.6);n.gest(rnd.chance(.4)?'wave':'talkA',{dur:2.2,fade:.3,out:.4})}}},
  dagang:{in(n){},tick(n,b){if(n.actT>0)return;n.actT=rnd.range(4,8);const P=SIM.player;n.ch.lookT=P&&n.dist<5?{x:P.pos.x,y:P.pos.y+1.4,z:P.pos.z}:null;if(n.dist<9&&rnd.chance(.5))n.say(rnd.pick(['Ayo, gorengan hangat!','Es teh, Nak?','Mie ayam tinggal sedikit!','Antre yang rapi, ya.']),2.4);n.gest(rnd.pick(['talkA','talkB']),{dur:2.6,fade:.3,out:.4})}},
  sapu:{in(n){n.setProp('sapu');n.ch.pose={type:'desk',h:.95}},tick(n,b,dt){n.ch.lean=damp(n.ch.lean,.16,3,dt);if(n.actT<-9){n.ch.lean=0;n.do({k:'sapu',s:rnd.pick(SWEEP)})}}},
  geng:{in(n){},tick(n,b){if(n.actT>0)return;n.actT=rnd.range(3.5,8);const c=n.ch;c.pose=null;c.lookT=null;const r=rnd();if(n.sat)c.pose=r<.5?{type:'phone'}:null;else if(r<.55)c.pose={type:rnd.pick(['fold','hips'])};else if(r<.8){n.gest('argue',{dur:3,fade:.3,out:.4});c.talk=2.4}else{n.gest('laughA',{dur:3,fade:.3});c.express('ketawa',3)}const P=SIM.player;if(P&&n.dist<7){c.lookT={x:P.pos.x,y:P.pos.y+1.45,z:P.pos.z};if(rnd.chance(.3)&&!SIM.friend[n.d.gang]){n.say(rnd.pick(TALK.sangar.amb),2.2);n.emote('anger',1.6)}}}},
  jaket:{},
  pjok:{in(n){},tick(n,b,dt){const c=n.ch,t=SIM.pt;c.yaw=dampAng(c.yaw,b.s.yaw,6,dt);const m=t<34?'jack':'twist';if(n.actT<=0){n.actT=3.2;c.play(m,{dur:4,fade:.3,out:.4,rate:rnd.range(.94,1.06)});n.act2=1;c.express(n.d.type==='atlet'?'senang':n.d.type==='sangar'?'kesal':rnd.pick(['serius','senyum','sakit']),4);if(rnd.chance(.12))n.emote('sweat',1.6)}}},
  instruktur:{in(n){},tick(n){if(n.actT>0)return;n.actT=rnd.range(3,5);const c=n.ch;c.pose=null;if(rnd.chance(.5)){c.play('jack',{dur:3.4,fade:.3,out:.4});n.act2=1}else c.pose={type:rnd.pick(['hips','clap','point'])};if(n.dist<14)n.say(rnd.pick(['Satu! Dua! Tiga!','Yang semangat!','Angkat tangannya!','Napas diatur!']),2)}},
  dojo:{in(n){},tick(n,b,dt){const c=n.ch;if(n.bagT>0){n.bagT-=dt;if(n.bagT<=0){const g=n.bagG;g.vz-=1.1;SIM.events.push({k:'sfx',s:'hit',x:g.x,z:g.z,v:.35})}}c.yaw=dampAng(c.yaw,b.s.yaw,7,dt);if(n.actT>0)return;n.actT=rnd.range(.9,1.9);c.fistT=1;const a=rnd.pick(['jab','cross','hook','kick','guard','jab']);if(a==='guard')c.play('guard',{dur:1.2,fade:.15,out:.2});else{c.play(a,{fade:.1,out:.25});if(b.s.bag){const g=W.bags.reduce((A,B)=>hyp(A.x-n.pos.x,A.z-n.pos.z)<hyp(B.x-n.pos.x,B.z-n.pos.z)?A:B);n.bagT=.24;n.bagG=g}}n.act2=1;c.baseExpr='serius'}},
  basket:{in(n){if(!SIM.ball.ps.includes(n))SIM.ball.ps.push(n)},tick(){}},
  tonton:{in(n){},tick(n,b,dt){if(n.actT>0)return;n.actT=rnd.range(2,5);const B=SIM.ball;n.ch.lookT={x:B.m.position.x,y:1.4,z:B.m.position.z};n.ch.pose=rnd.chance(.4)?{type:rnd.pick(['clap','cheer'])}:null;if(rnd.chance(.2))n.ch.express('senang',2)}},
  diam:{in(n){},tick(n){if(n.actT>0)return;n.actT=rnd.range(3,8);n.ch.pose=rnd.chance(.4)?{type:rnd.pick(['phone','rest','fold'])}:null;n.setProp(n.ch.pose&&n.ch.pose.type==='phone'?'hp':null)}},
  gandeng:{in(n,b){if(!n.wantPair)n.jalanJalan()},tick(n){if(n.actT<-22){n.wantPair=null;n.do(hangGroup(n)||{k:'diam',s:{x:n.pos.x,z:n.pos.z,y:n.pos.y}})}}},
  keliling:{in(n){n.ch.pose={type:'rest'}},tick(n,b){if(n.actT<-3){const s=rnd.pick(b.rute);n.do({k:'keliling',m:'keliling',rute:b.rute,s:{x:s[0],z:s[1],y:s[2]||0}})}}},
  kejar:{in(n,b){if(b.sampai)b.sampai(n)},tick(){}},
  antre:{in(n){n.ch.pose={type:'rest'}},tick(n,b){if(n.actT<-2.4){n.ch.pose=null;const s=freeSpot('kantin');n.do(s?{k:'spot',m:'kantin',s,claim:[s]}:hangGroup(n)||{k:'diam',s:{x:n.pos.x-3,z:n.pos.z,y:n.pos.y}})}}}
};
const SWEEP=[[-12,14.6],[-20.4,8],[2,15.5],[20,0],[-20.6,-12],[6,-17.4],[-8,-17.4],[13,12.8]].map(([x,z])=>({x,z,y:.02}));
const TEA_AT=[];
Npc.prototype.hop=function(x,z,y,yaw,fn){const b=this.beh;this.beh={...b,s:{x,z,y,yaw},done:null};this.arr=false;this.ch.lookT=null;this.mv={st:'jalan',i:0,len:hyp(x-this.pos.x,z-this.pos.z),path:[{x,z,l:levelOf(y)}]};this.beh.done=()=>{fn&&fn();this.actT=rnd.range(3.5,6)}};
Npc.prototype.jalanJalan=function(){const P=WALKS[this.wi=((this.wi==null?Math.floor(rnd()*WALKS.length):this.wi)+1)%WALKS.length];this.beh={k:'gandeng',m:'gandeng',v:.95,s:{x:P[0],z:P[1],y:.02}};this.arr=false;this.mv={st:'plan',b:this.beh}};
const WALKS=[[-10,12.7],[-9,16.5],[-20.2,12.6],[-24,14.5],[-20.4,-10],[-14,12.7],[4,12.7],[16,12.7],[20.6,8]];
function near(n,r){let b=null,bd=r;for(const o of SIM.all){if(o===n||o.off)continue;const d=hyp(o.pos.x-n.pos.x,o.pos.z-n.pos.z);if(d<bd&&Math.abs(o.pos.y-n.pos.y)<1){bd=d;b=o}}return b}
const freeSpot=k=>{const a=W.spots[k].filter(s=>!s.used);return a.length?rnd.pick(a):null};
function hangGroup(n,lvl){const need=lvl!=null?lvl:null;const G=SIM.groups.filter(g=>(need==null||g.l===need)&&g.s.some(s=>!s.used)&&g.plan!==0);if(!G.length)return null;const pr=G.filter(g=>g.s.some(s=>s.used));const g=pr.length&&rnd.chance(.78)?rnd.pick(pr):rnd.pick(G),s=rnd.pick(g.s.filter(s=>!s.used));return{k:'grup',g,s,claim:[s]}}
// ---------- mesin utama ----------
SIM.init=function(scene){this.scene=scene;buildProps(scene);this.friend={bagas:false,tolla:false}};
SIM.addStudent=function(d){const n=new Npc(d,'siswa',studentLook(d));this.scene.add(n.ch.group);this.all.push(n);this.stu.push(n);this.by[d.id]=n;return n};
SIM.addTeacher=function(T,i){const k=T.look,l=makeLook(900+i*37,{type:'baik',...k,extra:0});l.pattern=k.pattern||0;for(const f of['mustache','beard','cap','apron'])l[f]=k[f]||0;l.watch=true;l.clip=0;const n=new Npc(T,'guru',l);n.ti=i;this.scene.add(n.ch.group);this.all.push(n);this.tea.push(n);return n};
SIM.addStaff=function(T,i){const k=T.look,l=makeLook(1500+i*41,{type:'baik',...k});l.pattern=k.pattern||0;for(const f of['mustache','beard','cap','apron'])l[f]=k[f]||0;l.clip=0;const n=new Npc(T,'staf',l);n.role=T.role;this.scene.add(n.ch.group);this.all.push(n);this.staff.push(n);this.by[T.role]=n;return n};
SIM.removeStudents=function(){for(const n of this.stu){n.release();if(n.emo)n.emo.removeFromParent();n.ch.dispose();delete this.by[n.d.id]}this.all=this.all.filter(n=>!n.sis);this.stu=[];this.ball.ps=[];this.ball.st='off';for(const g of this.groups){g.mem=[];g.tk=null;for(const s of g.s)s.used=null}for(const k in W.spots){const a=W.spots[k];if(Array.isArray(a))for(const s of a)s.used=null}for(const c of W.seats)for(const s of c)s.used=null};
SIM.dress=function(dow){const u=uniformOf(dow);for(const n of this.stu){let k=u;for(let j=0;j<4;j++)if(subjAt(n.d.cls,dow,j)===PJOK)k='olahraga';if(n.dressK===k)continue;n.dressK=k;dressChar(n.ch,k,n.d.seed)}};
function dressChar(ch,k,seed){const U=UNIFORM[k];const o={shirt:U.shirt,trim:U.trim,pants:U.pants,tie:U.tie};if(k==='batik'){o.tie=U.trim}ch.setColors(o,U.pattern||0)}
SIM.seatFor=function(){ // tempat duduk tetap; kursi 9 milik pemain
  for(let c=0;c<6;c++){const L=this.stu.filter(n=>n.d.cls===c),ord={kutubuku:0,baik:1,cantik:2,imut:2.2,pendiam:3,atlet:4,licik:5,komedi:5.5,sangar:7};L.sort((a,b)=>ord[a.d.type]-ord[b.d.type]||a.d.id-b.d.id);let i=0;for(const n of L){if(c===this.pcls&&i===PSEAT)i++;n.seat=W.seats[c][i++]}}};
const PSEAT=9;
const APELX=[-12.6,-7.8,-3,3,7.8,12.6];
SIM.rowSpot=function(cls,i){const c=i%3,r=Math.floor(i/3);return{x:APELX[cls]+(c-1)*1.12,z:-8.6+r*1.12,y:.02,yaw:Math.PI}};
SIM.assignRows=function(){for(let c=0;c<6;c++){const L=this.stu.filter(n=>n.d.cls===c).sort((a,b)=>a.ch.scale-b.ch.scale);let i=0;for(const n of L){if(c===this.pcls&&i===4)i++;n.row=this.rowSpot(c,i++)}}this.prow=this.rowSpot(this.pcls,4)};
SIM.snapAll=function(){for(const n of this.all){n.snap();if(n.beh&&n.beh.k==='ajar')n.arr=true}this.q.length=0};
// kegiatan tiap fase
SIM.startPhase=function(ph,dow,o={}){
  this.phase=ph;this.pd=ph.d;this.pt=0;this.exam=!!o.exam&&ph.id==='kelas';this.salute=false;const T=this.t,R=rnd;
  for(const g of this.groups){g.t=0}this.ball.st='off';this.ball.ps=[];this.ball.m.visible=false;TEA_AT.length=0;
  const st=this.stu.filter(n=>!n.fight&&!n.locked);
  if(ph.id==='datang'){
    for(const n of st){n.release();n.off=true;n.ch.group.visible=false;n.beh=null;n.mv=null;n.sat=null;n.ch.sit=null;n.ch.sitW=0;n.pair=n.follow=null;n.ch.setBag(true);n.clearPose();const side=R.chance(.5)?1:-1,late=n.d.type==='sangar'?R.range(18,44):R.range(0,38);let then=late>26?null:R.chance(.72)?hangGroup(n,0):{k:'spot',m:'diam',s:{x:R.range(-14,14),z:R.range(4.5,8.8),y:.02}};if(!then)then={k:'baris',s:n.row,v:late>34?2.6:0};n.do({k:'masuk',x:side*R.range(9,31),z:23.3+R.range(-.6,.5),yaw:-side*Math.PI/2,then},late)}
    this.stage(dow,ph);return}
  if(ph.id==='apel'){for(const n of st){if(n.off&&n.next){n.next.then={k:'baris',s:n.row,v:2.9};n.delay=Math.min(n.delay,1)}else if(!(n.beh&&n.beh.k==='baris'))n.do({k:'baris',s:n.row,by:T+13},R.range(0,2.2))}this.stage(dow,ph);return}
  if(ph.id==='kelas'){const F=[];for(const n of st){n.ch.setBag(false);const sj=subjAt(n.d.cls,dow,ph.k);if(sj===PJOK){F.push(n);continue}
      const bolos=!this.exam&&n.d.gang&&ph.k>=2&&R.chance(n.d.boss?.45:.22);if(bolos){this.gangSpot(n);continue}
      if(n.beh&&n.beh.k==='kelas'&&n.sat===n.seat&&!n.next)continue;n.do({k:'kelas',m:'kelas',s:n.seat,claim:[n.seat],by:T+R.range(13,19)},R.range(0,1.8))}
    F.forEach((n,i)=>{const c=i%5,r=Math.floor(i/5);n.do({k:'pjok',s:{x:-6+c*1.9,z:1.6+r*1.9-3,y:.02,yaw:Math.PI},by:T+15},R.range(0,2))});this.pjokOn=F.length>0;this.stage(dow,ph);return}
  if(ph.id==='istirahat'||ph.id==='ekskul'){this.free(st,ph);this.stage(dow,ph);return}
  if(ph.id==='pulang'){for(const n of st){n.ch.setBag(true);const s=R.chance(.5)?1:-1;n.do({k:'pulang',s:{x:s*R.range(24,33),z:23.3+R.range(-.5,.5),y:.03}},R.range(0,7))}
    // pasangan pulang bareng
    for(const n of st)if(n.d.couple!=null&&n.d.id<n.d.couple){const o=this.by[n.d.couple];if(o&&!o.locked&&!n.locked){o.next=null;n.next.v=1.5;o.do({...n.next,s:{...n.next.s,x:n.next.s.x+.7}},n.delay);n.next.v=o.next.v=1.5}}
    this.stage(dow,ph)}
};
SIM.gangSpot=function(n,d){const g=n.d.gang,S=W.spots[g];let s;if(n.d.boss)s=S[0];else{const f=S.slice(1).filter(q=>!q.used);s=f.length?f[0]:null}if(!s||(s.used&&s.used!==n)){const h=hangGroup(n);n.do(h||{k:'diam',s:{x:n.pos.x,z:n.pos.z,y:n.pos.y}},1);return}s.used=n;n.do({k:'geng',m:'geng',s,claim:[s]},d!=null?d:rnd.range(0,3))};
SIM.free=function(st,ph){const R=rnd,done=new Set(),ek=ph.id==='ekskul';
  for(const n of st)if(n.sat&&ph.id!=='kelas'){}
  // pasangan
  const cp=st.filter(n=>n.d.couple!=null&&n.d.id<n.d.couple);R.shuffle(cp);for(const n of cp){const o=this.by[n.d.couple];if(!o||o.locked||o.fight)continue;const b=W.spots.taman.concat(W.spots.koridor.filter(s=>s.y<1)).find(s=>!s.used&&s.mate&&!s.mate.used);done.add(n);done.add(o);
    if(b&&R.chance(.62)){b.used=n;b.mate.used=o;const A=Math.sign((b.mate.x-b.x)*Math.cos(b.yaw)-(b.mate.z-b.z)*Math.sin(b.yaw))||1;n.do({k:'spot',m:'taman',s:b,claim:[b],mate:o,side:A},R.range(0,3));o.do({k:'spot',m:'taman',s:b.mate,claim:[b.mate],mate:n,side:-A},R.range(0,3))}
    else this.stroll(n,o)}
  // geng
  for(const n of st)if(n.d.gang&&!done.has(n)){done.add(n);this.gangSpot(n)}
  const rest=R.shuffle(st.filter(n=>!done.has(n))),B=[];
  for(const n of rest){const t=n.d.type;let b=null;
    if(t==='atlet'&&B.length<6||ek&&B.length<6&&R.chance(.3)&&(t==='komedi'||t==='baik')){B.push(n);continue}
    if((t==='kutubuku'&&R.chance(.75))||(t==='pendiam'&&R.chance(.35))||ek&&R.chance(.15)){const s=freeSpot('perpus');if(s)b={k:'spot',m:'perpus',s,claim:[s]}}
    if(!b&&ek&&R.chance(.16)){const s=freeSpot('dojo');if(s)b={k:'dojo',s,claim:[s]}}
    if(!b&&!ek&&R.chance(ph.a>=700?.55:.40)){const q=R.chance(.3)&&freeSpot('antre');if(q)b={k:'antre',m:'antre',s:q,claim:[q]};else{const s=freeSpot('kantin');if(s)b={k:'spot',m:'kantin',s,claim:[s]}}}
    if(!b&&R.chance(.16)){const s=W.spots.koridor.concat(W.spots.taman).find(s=>!s.used&&!(s.mate&&s.mate.used));if(s)b={k:'spot',m:'taman',s,claim:[s]}}
    if(!b)b=hangGroup(n)||{k:'spot',m:'diam',s:{x:R.range(-14,14),z:R.range(5,8.8),y:.02}};
    if(b.claim)for(const s of b.claim)s.used=n;n.do(b,R.range(0,3.4))}
  B.forEach((n,i)=>{const h=W.hoops[1],a=(i/Math.max(1,B.length-1)-.5)*1.7,r=i%2?4.2:5.6;n.do({k:'basket',m:'basket',s:{x:h.x-r*Math.cos(a),z:h.z+r*Math.sin(a),y:.02,yaw:Math.PI/2}},R.range(0,2))})};
SIM.stroll=function(n,o){n.do({k:'gandeng',m:'gandeng',v:.95,s:{x:-10+rnd.range(-3,3),z:12.7,y:.02}},rnd.range(0,2));n.wantPair=o;o.do({k:'temui',m:'diam',s:{x:-10.6,z:13.2,y:.02}},rnd.range(0,2))};
SIM.stage=function(dow,ph){ // guru & staf
  const T=this.t,Tn=this.tea,G=W.spots.guru,seat=(n,i)=>{const s=G.find(q=>q.used===n)||G.find(q=>!q.used);if(s){s.used=n;if(!(n.beh&&n.beh.s===s&&!n.next))n.do({k:'guru',m:'guru',s,claim:[s]},rnd.range(0,4))}else n.do({k:'jaga',s:{x:-24.85,z:-14.6+(i%6)*1.05,y:W.FL0,yaw:-Math.PI/2}},2)};
  const S=this.by;for(const n of this.staff)if(n.off){n.off=false;n.ch.group.visible=true}
  if(!S.Satpam.beh)S.Satpam.do({k:'jaga',s:W.spots.satpam,pose:'rest',say:['Selamat pagi, Nak.','Topi dan dasi dipakai, ya.','Hati-hati di jalan.']});
  if(!S['Ibu Kantin'].beh)S['Ibu Kantin'].do({k:'dagang',s:W.spots.ibukantin});
  if(!S['Petugas UKS'].beh)S['Petugas UKS'].do({k:'jaga',s:{x:-28.6,z:7.6,y:W.FL0,yaw:Math.PI/2},pose:'fold',say:['Kalau pusing, istirahat di sini.','Jangan lupa makan.']});
  if(!S['Penjaga Sekolah'].beh)S['Penjaga Sekolah'].do({k:'sapu',s:SWEEP[0]});
  const kep=S['Kepala Sekolah'],bk=S['Guru BK'];
  for(const n of Tn)if(n.off){n.off=false;n.ch.group.visible=true;const s=G.find(q=>!q.used);if(s){s.used=n;n.do({k:'guru',m:'guru',s,claim:[s]});n.snap()}else{n.pos.set(-30+n.ti*.4,W.FL0,-9.2)}}
  if(!kep.beh){kep.pos.set(-26,W.FL0,-9);bk.pos.set(-25,W.FL0,-9)}
  if(ph.id==='datang'){Tn[8].do({k:'jaga',s:{x:-3.1,z:19.4,y:.02,yaw:Math.PI/2},pose:'rest',say:['Pagi! Rapikan bajumu.','Jangan lari di gerbang!','Ayo cepat, apel sebentar lagi.']});bk.do({k:'jaga',s:{x:3.1,z:18.8,y:.02,yaw:-Math.PI/2},pose:'fold',say:['Selamat pagi!','Rambutnya dirapikan, ya.']});kep.do({k:'jaga',s:{x:-22,z:-12,y:.02,yaw:Math.PI/2},pose:'rest'},6);Tn.forEach((n,i)=>{if(i!==8)seat(n,i)});return}
  if(ph.id==='apel'){kep.do({k:'gurubaris',s:W.spots.mimbar,by:T+13},0);const L=[...Tn,bk];L.forEach((n,i)=>n.do({k:'gurubaris',s:{x:1.6+i*.98,z:-12.4,y:.02,yaw:0},by:T+15},rnd.range(0,2)));return}
  if(ph.id==='kelas'){const busy=new Set();for(let c=0;c<6;c++){const sj=subjAt(c,dow,ph.k),n=Tn[sj],R=ROOM_POS[c];busy.add(sj);if(sj===PJOK){n.do({k:'instruktur',s:{x:-2.2,z:-3.6,y:.02,yaw:0},by:T+12},0);continue}TEA_AT[c]=n;n.do({k:'ajar',m:'ajar',cls:c,s:{x:R.x0+1.3,z:-25.6,y:R.y,yaw:Math.PI/2},by:T+15},0);const B=BOARD[sj];drawBoard(c,SUBJ[sj].n+': '+(this.exam?'UJIAN':B[0]),this.exam?['Kerjakan sendiri.','Dilarang menyontek!','Baca soal dengan teliti.']:B[1])}
    let i=0;for(const n of Tn)if(!busy.has(n.ti)){if(n.ti===8)n.do({k:'keliling',m:'keliling',rute:PATROL,s:{x:0,z:-20,y:W.FL0}});else seat(n,i++)}kep.do({k:'jaga',s:{x:-23.2,z:-12.4,y:W.FL0,yaw:Math.PI/2},pose:'fold'},3);bk.do({k:'keliling',m:'keliling',rute:PATROL,s:{x:12,z:-20,y:W.FL1}},2);return}
  let i=0;for(const n of Tn){if(n.ti===8||n.ti===10&&ph.id==='ekskul'){n.do({k:'keliling',m:'keliling',rute:PATROL2,s:{x:n.ti===8?-19:19,z:-8,y:.02}},2);continue}if(n.ti===2||n.ti===9){const s=freeSpot('kantin');if(s){s.used=n;n.do({k:'spot',m:'kantin',s,claim:[s]},2);continue}}seat(n,i++)}
  bk.do({k:'keliling',m:'keliling',rute:PATROL2,s:{x:20,z:-12,y:.02}},2);kep.do({k:'jaga',s:{x:-22,z:-12,y:.02,yaw:Math.PI/2},pose:'rest'},3)};
const PATROL=[[-12,-20,.15],[0,-20,.15],[13,-20,.15],[-10,-20,3.75],[4,-20,3.75],[14,-20,3.75]],PATROL2=[[-19.6,-10],[-19.6,6],[0,12.7],[19.6,6],[20,-10],[0,-17.8],[27,-1.6,.15],[-10,13]];
SIM.step=function(dt){
  this.t+=dt;const G=this.grid;G.clear();for(const n of this.all){if(n.off)continue;const k=((n.pos.x+60)|0)*200+((n.pos.z+60)|0);let a=G.get(k);if(!a)G.set(k,a=[]);a.push(n)}
  let k=this.quiet?12:2;while(k>0&&this.q.length){const n=this.q.shift();if(n.off||!n.mv||n.mv.st!=='plan')continue;k--;const b=n.beh,s=n.target(),t=s.sit?{x:s.ax,z:s.az,y:s.y}:{x:s.x,z:s.z,y:s.y||0},p=findPath(n.pos,t);
    if(!p||!p.length){this.fail=(this.fail||0)+(p?0:1);if(!p){n.pos.set(t.x,groundY(t.x,t.z,t.y),t.z)}n.mv={st:'jalan',path:[{x:t.x,z:t.z,l:levelOf(t.y)}],i:0,len:1};continue}
    const L=p[p.length-1];if(navOpen(t.x,t.z,levelOf(t.y))||hyp(L.x-t.x,L.z-t.z)<.7){L.x=t.x;L.z=t.z}let len=0,px=n.pos.x,pz=n.pos.z;for(const w of p){len+=hyp(w.x-px,w.z-pz);px=w.x;pz=w.z}n.mv={st:'jalan',path:p,i:0,len};n.stuck=0}
  for(const n of this.all){n.step(dt);if(n.wantPair&&n.beh&&n.beh.k==='gandeng'&&!n.next){const o=n.wantPair;if(o.next&&o.next.k!=='temui'||o.fight||o.locked){n.wantPair=null}else if(o.arr&&o.beh&&o.beh.k==='temui'&&hyp(o.pos.x-n.pos.x,o.pos.z-n.pos.z)<4){n.wantPair=null;o.beh={k:'gandeng',m:'gandeng'};o.clearPose();n.clearPose();n.pairUp(o);n.jalanJalan()}}}
  this.basket(dt);if(this.food)this.food.upd()};
SIM.basket=function(dt){const B=this.ball,m=B.m;B.ps=B.ps.filter(n=>n.beh&&n.beh.k==='basket'&&n.arr&&!n.fight);if(!B.ps.length){m.visible=false;B.st='off';return}
  const H=W.hoops[1];if(B.st==='off'){B.st='bawa';B.h=0;B.t=rnd.range(1.5,3);m.visible=true}B.t-=dt;const n=B.ps[B.h%B.ps.length],c=n.ch;
  for(const q of B.ps){if(q.hold>0)continue;if(q!==n){q.ch.lookT={x:m.position.x,y:m.position.y,z:m.position.z};q.face(m.position.x,m.position.z,dt,4);if(q.actT<=0){q.actT=rnd.range(3,7);q.ch.pose=rnd.chance(.25)?{type:rnd.pick(['clap','cheer','hips'])}:null}}}
  if(B.st==='bawa'){if(!c.act||c.act.id!=='dribble')c.play('dribble',{upper:true,fade:.2,id:'dribble'});c.pose=null;n.face(H.x,H.z,dt,6);const f=(B.t*1.9%1+1)%1,y=.13+Math.abs(Math.sin(f*Math.PI))*.72*c.scale,s=Math.sin(c.yaw),k=Math.cos(c.yaw);m.position.set(n.pos.x+s*.42-k*.24,y,n.pos.z+k*.42+s*.24);m.rotation.x+=dt*4;if(B.t<=0){c.stop(.15);c.play('shoot',{from:.9,rate:1.5,fade:.15,out:.3});B.st='lempar';B.t=.62}}
  else if(B.st==='lempar'){const q={x:0,y:0,z:0};c.headWorld(q);const u=1-B.t/.62;m.position.set(q.x+Math.sin(c.yaw)*.22,lerp(n.pos.y+1.0,q.y+.32,u),q.z+Math.cos(c.yaw)*.22);if(B.t<=0){B.st='terbang';B.ok=rnd.chance(n.d.type==='atlet'?.68:.4);const T=.95,e=B.ok?0:rnd.range(.18,.34)*(rnd.chance(.5)?1:-1);B.t=T+.75;B.v.set((H.x+e*.4-m.position.x)/T,(H.y+.05-m.position.y+4.9*T*T)/T,(H.z+e-m.position.z)/T);B.who=n;B.pass=false}}
  else if(B.st==='terbang'){B.v.y-=9.8*dt;m.position.addScaledVector(B.v,dt);m.rotation.x+=dt*8;if(!B.pass&&B.t<.75){B.pass=true;B.v.x*=B.ok?.1:-.5;B.v.z*=B.ok?.1:-.6;if(!B.ok)B.v.y=Math.abs(B.v.y)*.35;const w=B.who;if(B.ok){w.ch.express('senang',2.5);w.ch.pose={type:'cheer'};w.actT=1.8;w.emote('bintang',1.6);for(const q of B.ps)if(q!==w&&rnd.chance(.6)){q.ch.pose={type:'clap'};q.actT=1.6;q.ch.express('senang',2)}SIM.events.push({k:'sfx',s:'swish',x:H.x,z:H.z,v:.5})}else{w.ch.express('sedih',2);SIM.events.push({k:'sfx',s:'bounce',x:H.x,z:H.z,v:.5})}}
    if(m.position.y<.125){m.position.y=.125;B.v.y=Math.abs(B.v.y)*.6;B.v.x*=.8;B.v.z*=.8}if(B.t<=0){B.st='oper';B.t=.55;B.h=(B.h+1)%B.ps.length;B.p0=m.position.clone()}}
  else if(B.st==='oper'){const u=sat(1-B.t/.55);m.position.set(lerp(B.p0.x,n.pos.x,u),lerp(B.p0.y,.9,u)+Math.sin(u*Math.PI)*.7,lerp(B.p0.z,n.pos.z,u));if(B.t<=0){B.st='bawa';B.t=rnd.range(1.8,3.6)}}};
// ---------- gambar & LOD ----------
const _fr=new THREE.Frustum(),_pm=new THREE.Matrix4(),_sp=new THREE.Sphere(new THREE.Vector3(),1.3);
SIM.draw=function(dt,cam,frame,Q3){const cp=cam.position,cr=roomOf(cp),A=[];_pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);_fr.setFromProjectionMatrix(_pm);
  for(const n of this.all){if(n.off){n.ch.group.visible=false;if(n.emo)n.emo.visible=false;continue}const p=n.pos;n.dist=hyp(p.x-cp.x,p.y+1.2-cp.y,p.z-cp.z);const r=roomOf(p);let v=true;if(Math.abs(p.y+.9-cp.y)<1.5&&hyp(p.x-cp.x,p.z-cp.z)<(this.near||0)&&!n.keep)v=false;else if(cr>=0&&r>=0&&r!==cr)v=false;else if(cr<0&&r>=0&&n.dist>24)v=false;else if(n.dist>85)v=false;n.rv=v;n.ch.U.uIn.value=r>=0?1:0;A.push(n)}
  A.sort((a,b)=>a.dist-b.dist);let k=0;for(const n of A){let v=n.rv&&k<this.maxVis;_sp.center.set(n.pos.x,n.pos.y+.9,n.pos.z);const inF=v&&_fr.intersectsSphere(_sp);if(v&&!inF&&n.dist>this.shadowR)v=false;if(v)k++;const d=n.dist,e=!inF?6:d<9?1:d<20?2:d<38?3:5;if(v)n.ch.setLod(d<Q3.lod||n.fight?0:1,d<this.outR&&Q3.outline,Q3.shadow&&d<this.shadowR);n.draw(dt,v,(frame+n.fr)%e===0||!n.vis)}};
