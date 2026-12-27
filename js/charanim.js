// Animasi karakter: sampling motion capture, blending, IK lengan, ekspresi wajah, pegas rambut.
"use strict";
const CLIP={};
(function(){for(const k in MOCAP){const c=MOCAP[k],b=atob(c.q),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);const s=new Int16Array(u.buffer),W=NM*4+3,n=c.n,q=new Float32Array(n*NM*4),p=new Float32Array(n*3);
  for(let f=0;f<n;f++){for(let j=0;j<NM*4;j++)q[f*NM*4+j]=s[f*W+j]/32767;for(let j=0;j<3;j++)p[f*3+j]=s[f*W+NM*4+j]/8000}CLIP[k]={n,d:c.d,loop:c.l,s:c.s,q,p,name:k}}})();
function sampleClip(c,t,oq,op){let f,i,j;if(c.loop){t=((t%c.d)+c.d)%c.d;f=t/c.d*c.n;i=Math.floor(f)%c.n;j=(i+1)%c.n;f-=Math.floor(f)}else{f=clamp(t/c.d,0,1)*(c.n-1);i=Math.floor(f);j=Math.min(c.n-1,i+1);f-=i}
  const a=i*NM*4,b=j*NM*4;for(let k=0;k<NM*4;k+=4)Q.nlerp(oq,k,c.q,a+k,c.q,b+k,f);for(let k=0;k<3;k++)op[k]=lerp(c.p[i*3+k],c.p[j*3+k],f)}
const UPPER=new Float32Array(NM);for(let i=1;i<13;i++)UPPER[i]=i===1?.55:i===2?.9:1;
const STYLES={ // gaya gerak tiap kepribadian
  normal:{walk:'wNormal',idle:'iNormal',talk:'talkA'},casual:{walk:'wCasual',idle:'iStand',talk:'talkB'},teen:{walk:'wTeen',idle:'iTeen',talk:'talkB'},grace:{walk:'wGrace',idle:'iGrace',talk:'talkA'},
  strong:{walk:'wStrong',idle:'iStrong',talk:'argue'},swag:{walk:'wSwag',idle:'iStrong',talk:'argue'},cool:{walk:'wCool',idle:'iTeen',talk:'talkB'},happy:{walk:'wCasual',idle:'iNormal',talk:'talkA'},
  bounce:{walk:'wBounce',idle:'iGrace',talk:'talkA'},sneak:{walk:'wSneak',idle:'iTeen',talk:'talkB'},old:{walk:'wOld',idle:'iOld',talk:'talkB'},stern:{walk:'wStern',idle:'iStand',talk:'argue'},sad:{walk:'wSad',idle:'iStand',talk:'talkB'}};
const EXPR={ // mata, mulut, sudut alis, tinggi alis, rona, iris, airmata
  netral:['open','flat',.06,0,.22,1,0],senyum:['open','smile',.08,.002,.35,1,0],senang:['happy','laugh',.10,.005,.55,1,0],ketawa:['happy','shout',.12,.006,.55,1,0],marah:['angry','teeth',-.42,-.007,.15,.86,0],kesal:['angry','frown',-.32,-.005,.12,.9,0],
  sedih:['sad','frown',.42,.003,.25,1.04,0],nangis:['pain','wail',.42,.003,.6,1,1],kaget:['wide','o',.16,.011,.2,.72,0],takut:['wide','wail',.40,.007,.05,.62,0],licik:['half','smirk',-.20,-.002,.15,.92,0],cinta:['open','cat',.18,.004,1,1.12,0],malu:['sad','pout',.30,.003,1,1.02,0],
  ngantuk:['half','flat',.16,-.001,.2,.95,0],tidur:['shut','flat',.14,0,.2,1,0],sakit:['pain','teeth',.30,-.002,.4,1,0],serius:['open','flat',-.16,-.004,.12,.94,0],bangga:['shut','smile',-.08,.002,.3,1,0],imut:['open','cat',.14,.004,.7,1.1,0],pusing:['pain','wail',.3,.002,.4,.6,0],tenang:['half','smile',.10,.001,.3,1,0]};
const _v=[0,0,0],_t1=new Float32Array(4),_t2=new Float32Array(4),_a=new Float32Array(NM*4),_ap=new Float32Array(3),_b=new Float32Array(NM*4),_bp=new Float32Array(3);
const IDQ=new Float32Array([0,0,0,1]);
function basisQ(o,xx,xy,xz,yx,yy,yz,zx,zy,zz){const t=xx+yy+zz;let s;if(t>0){s=.5/Math.sqrt(t+1);o[3]=.25/s;o[0]=(yz-zy)*s;o[1]=(zx-xz)*s;o[2]=(xy-yx)*s}else if(xx>yy&&xx>zz){s=2*Math.sqrt(1+xx-yy-zz);o[3]=(yz-zy)/s;o[0]=.25*s;o[1]=(yx+xy)/s;o[2]=(zx+xz)/s}else if(yy>zz){s=2*Math.sqrt(1+yy-xx-zz);o[3]=(zx-xz)/s;o[0]=(yx+xy)/s;o[1]=.25*s;o[2]=(zy+yz)/s}else{s=2*Math.sqrt(1+zz-xx-yy);o[3]=(xy-yx)/s;o[0]=(zx+xz)/s;o[1]=(zy+yz)/s;o[2]=.25*s}}
let CHAR_ID=0;
class Char{
  constructor(cfg){
    this.cfg=cfg;this.id=CHAR_ID++;this.scale=cfg.height/1.70;this.style={...STYLES[cfg.style||'normal']};this.off=boneOffsets(cfg.body);
    const hs=cfg.body.head,col=x=>new THREE.Color(x);const P=cfg.colors,pal=[P.skin,P.hair,P.hairDark||P.hair,P.shirt,P.trim,P.pants,P.shoe,P.sock,P.tie,P.belt||'#1c1a1f',P.badge||'#caa02a',P.bag||'#29406b',P.metal||'#22242c',P.ribbon||'#c23b52','#f3efe6','#1d1d28',P.skin,'#f6f4ee'].map(col);
    this.U={uPal:{value:pal},uFace:{value:faceAtlas()},uHead:{value:new THREE.Vector4(1.45+.098*hs,.012,hs,0)},uEyeS:{value:new THREE.Vector4(cfg.eyeStyle,0,cfg.irisStyle,1)},uEyeP:{value:new THREE.Vector4(cfg.eyeX,cfg.eyeY,cfg.eyeSize,cfg.irisSize)},
      uBrow:{value:new THREE.Vector4(.05,cfg.browY,cfg.browT,.0165)},uMouth:{value:new THREE.Vector4(0,0,cfg.female?.064:.070,1)},uFx:{value:new THREE.Vector4(.2,0,0,0)},uPat:{value:new THREE.Vector4(cfg.pattern||0,cfg.plaid||0,cfg.hair==='hijab'||cfg.hair==='bald'?0:1,0)},uIris:{value:col(P.iris)},uHideHead:{value:0},uHit:{value:0},uIn:{value:0}};
    const ucfg={...cfg,U:this.U},geo=buildCharacterGeometry(cfg);cfg.fr=geo.userData.front;
    const bones=[];for(let i=0;i<NB;i++)bones.push(new THREE.Bone());this.skel=new THREE.Skeleton(bones,bones.map(()=>new THREE.Matrix4()));
    this.skel.update=()=>{if(this.dirty&&this.skel.boneTexture){this.skel.boneTexture.needsUpdate=true;this.dirty=false}};
    const mk=(g,m,sh)=>{const s=new THREE.SkinnedMesh(g,m);s.bindMode='detached';s.bind(this.skel,new THREE.Matrix4());s.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,0),1.25);s.castShadow=sh;s.receiveShadow=sh;s.matrixAutoUpdate=false;return s};
    this.group=new THREE.Group();this.mesh=mk(geo,charMaterial(ucfg),true);this.outline=mk(geo,outlineMaterial(ucfg),false);this.group.add(this.mesh,this.outline);this.group.scale.setScalar(this.scale);this.mk=mk;LODQ=1;this.far=mk(buildCharacterGeometry({...cfg}),this.mesh.material,true);LODQ=0;this.far.visible=false;this.group.add(this.far);
    this.pos=this.group.position;this.yaw=0;this.speed=0;this.phase=rnd();this.t=rnd()*50;this.idleT=rnd()*9;
    this.q=new Float32Array(NB*4);this.wq=new Float32Array(NB*4);this.wp=new Float32Array(NB*3);for(let i=0;i<NB;i++)this.q[i*4+3]=1;this.rp=new Float32Array([0,.93,0]);
    // pose bind
    this.bq=new Float32Array(NB*4);this.bp=new Float32Array(NB*3);const lq=new Float32Array(NB*4);for(let i=0;i<NB;i++)lq[i*4+3]=1;Q.euler(lq,BI.armL*4,0,0,-BIND_A);Q.euler(lq,BI.armR*4,0,0,BIND_A);this.fk(lq,this.bq,this.bp,[0,.93,0]);
    this.act=null;this.old=null;this.sitW=0;this.sit=null;this.pose=null;this.poseW=0;this.expr=null;this.exprT=0;this.baseExpr='netral';this.curEye='open';this.eyeOpen=1;this.blinkT=rnd.range(1,4);this.blink=0;this.brow=[.05,0];this.blush=.2;this.look=[0,0];this.lookT=null;this.gaze=[0,0];this.saccT=1;
    this.fist=0;this.fistT=0;this.lean=0;this.flX=0;this.flZ=0;this.flVX=0;this.flVZ=0;this.hx=0;this.hz=0;this.hvx=0;this.hvz=0;this.talk=0;this.down=0;this.downT=0;this.dirty=true;this.lodSkip=0;this.acc=0;this.ik={L:0,R:0,tL:[0,0,0],tR:[0,0,0]};this.act2=null;this.crouch=0;this.handHold=null;this.px=0;this.pz=0;this.vx=0;this.vz=0;
  }
  setLod(l,ol,sh){this.mesh.visible=l<1;this.far.visible=l>=1;this.outline.visible=ol&&l<1;this.mesh.castShadow=this.far.castShadow=sh}
  dispose(){this.mesh.geometry.dispose();this.far.geometry.dispose();this.mesh.material.dispose();this.outline.material.dispose();this.skel.dispose();if(this.bag)this.bag.geometry.dispose();if(this.toga)this.toga.geometry.dispose();this.group.removeFromParent()}
  setBag(v){if(v&&!this.bag){this.bag=this.mk(buildBag(this.cfg),this.mesh.material,true);this.group.add(this.bag)}if(this.bag)this.bag.visible=!!v}
  setToga(v){if(v&&!this.toga){this.toga=this.mk(buildToga(this.cfg),this.mesh.material,true);this.group.add(this.toga)}if(this.toga)this.toga.visible=!!v}
  setColors(o,pattern){const P=this.U.uPal.value;for(const k in o)if(PAL[k]!=null)P[PAL[k]].set(o[k]);if(pattern!=null)this.U.uPat.value.x=pattern}
  fk(lq,wq,wp,root){for(let i=0;i<NB;i++){const p=BPAR[i],o=this.off[i];if(p<0){for(let k=0;k<4;k++)wq[i*4+k]=lq[i*4+k];wp[0]=root[0];wp[1]=root[1];wp[2]=root[2]}else{Q.mul(wq,i*4,wq,p*4,lq,i*4);Q.rot(_v,wq,p*4,o[0],o[1],o[2]);wp[i*3]=wp[p*3]+_v[0];wp[i*3+1]=wp[p*3+1]+_v[1];wp[i*3+2]=wp[p*3+2]+_v[2]}}}
  play(name,o={}){const c=CLIP[name];this.old=this.act;if(this.old){this.old.out=o.fade||.14;this.old.ow=this.old.w}this.act={c,t:o.from||0,w:0,in:o.fade||.12,outT:o.out||.18,rate:o.rate||1,upper:!!o.upper,loop:!!c.loop&&!o.once,dur:o.dur||0,mir:o.mirror,id:o.id||name,max:o.weight||1};return this.act}
  stop(f=.2){if(this.act){this.old=this.act;this.old.out=f;this.old.ow=this.old.w;this.act=null}}
  express(e,dur=2){this.expr=e;this.exprT=dur}
  flinch(dx,dz,k=1){const c=Math.cos(-this.yaw),s=Math.sin(-this.yaw);const lx=dx*c+dz*s,lz=-dx*s+dz*c;this.flVX+=lz*9*k;this.flVZ+=-lx*9*k;this.U.uHit.value=1}
  // --- hitung pose
  update(dt,cam){
    this.t+=dt;const S=this.style,q=this.q,idle=CLIP[S.idle],walk=CLIP[S.walk],run=CLIP[S.run||'jog'],sp=this.speed/this.scale;
    this.idleT+=dt;const ww=smooth(.04,.55,sp),rw=smooth(1.9,2.9,sp);
    const rate=lerp(clamp(sp/walk.s,.45,1.9)/walk.d,clamp(sp/run.s,.7,1.6)/run.d,rw);this.phase=(this.phase+dt*rate)%1;
    const rp=this.rp;
    if(ww<1){sampleClip(idle,this.idleT,_a,_ap)}
    if(ww>0){if(rw<1)sampleClip(walk,this.phase*walk.d,_b,_bp);if(rw>0){if(rw>=1)sampleClip(run,this.phase*run.d,_b,_bp);else{sampleClip(run,this.phase*run.d,q,rp);for(let i=0;i<NM*4;i+=4)Q.nlerp(_b,i,_b,i,q,i,rw);for(let k=0;k<3;k++)_bp[k]=lerp(_bp[k],rp[k],rw)}}
      if(ww<1){for(let i=0;i<NM*4;i+=4)Q.nlerp(q,i,_a,i,_b,i,ww);for(let k=0;k<3;k++)rp[k]=lerp(_ap[k],_bp[k],ww)}else{q.set(_b);rp.set(_bp)}}
    else{q.set(_a);rp.set(_ap)}
    // duduk
    const sT=this.sit?1:0;this.sitW=clamp(this.sitW+(sT?dt:-dt)/.85,0,1);const sw=this.sitW*this.sitW*(3-2*this.sitW);
    if(this.sit)this.lastSit=this.sit;const sit=this.lastSit;
    if(sw>0&&sit)this.sitPose(q,rp,sw,sit);
    // lapisan aksi
    for(const A of[this.old,this.act]){if(!A)continue;A.t+=dt*A.rate;
      if(A===this.old){A.w-=dt/A.out*A.ow;if(A.w<=0){this.old=null;continue}}
      else{A.w=Math.min(1,A.w+dt/A.in);if(!A.loop&&A.t>=A.c.d-A.outT||A.dur&&A.t>A.dur){this.old=A;A.out=A.outT;A.ow=A.w;this.act=null}}
      sampleClip(A.c,A.t,_a,_ap);const w=A.w*A.w*(3-2*A.w)*A.max;for(let j=0;j<NM;j++){const k=A.upper?w*UPPER[j]:w;if(k>0)Q.nlerp(q,j*4,q,j*4,_a,j*4,k)}if(!A.upper)for(let k=0;k<3;k++)rp[k]=lerp(rp[k],_ap[k],w)}
    this.additive(dt,q,rp,sw);
    this.fk(q,this.wq,this.wp,rp);
    this.armIK(dt,sw);
    this.face(dt);
    // matriks tulang
    const m=this.skel.boneMatrices,wq=this.wq,wp=this.wp,bq=this.bq,bp=this.bp;
    for(let i=0;i<NB;i++){const i4=i*4,i3=i*3;_t1[0]=-bq[i4];_t1[1]=-bq[i4+1];_t1[2]=-bq[i4+2];_t1[3]=bq[i4+3];Q.mul(_t2,0,wq,i4,_t1,0);const x=_t2[0],y=_t2[1],z=_t2[2],w=_t2[3],x2=x+x,y2=y+y,z2=z+z,xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2,o=i*16,a=bp[i3],b=bp[i3+1],c=bp[i3+2];
      const m0=1-yy-zz,m1=xy+wz,m2=xz-wy,m4=xy-wz,m5=1-xx-zz,m6=yz+wx,m8=xz+wy,m9=yz-wx,m10=1-xx-yy;
      m[o]=m0;m[o+1]=m1;m[o+2]=m2;m[o+3]=0;m[o+4]=m4;m[o+5]=m5;m[o+6]=m6;m[o+7]=0;m[o+8]=m8;m[o+9]=m9;m[o+10]=m10;m[o+11]=0;
      m[o+12]=wp[i3]-(m0*a+m4*b+m8*c);m[o+13]=wp[i3+1]-(m1*a+m5*b+m9*c);m[o+14]=wp[i3+2]-(m2*a+m6*b+m10*c);m[o+15]=1}
    this.dirty=true;this.group.rotation.y=this.yaw;
  }
  sitPose(q,rp,w,s){ // tungkai prosedural, badan atas dari mocap duduk/idle
    const F=this.cfg.female,t=this.t,k=this.id,sway=Math.sin(t*.5+k)*.03;
    const ph=[[BI.thighL,1],[BI.thighR,-1]];const knee=F?.03:s.wide?.36:.17;
    const back=.10+.05*Math.sin(k*3.1);
    Q.euler(_t1,0,-.06-(s.lean||0)*.3,0,0);Q.nlerp(q,0,q,0,_t1,0,w);
    for(const[b,d]of ph){const ex=(s.cross&&d===1)?.22:0;Q.euler(_t1,0,-1.50+(s.lean||0)*.3-ex,d*(knee+sway*.6)-(s.cross?d*.10:0),(F?-d*.02:0));Q.nlerp(q,b*4,q,b*4,_t1,0,w);
      Q.euler(_t1,0,1.46+(d*((k%2)*2-1)>0?back*1.6:back*.2)-(s.cross&&d===1?.45:0),0,0);Q.nlerp(q,(b+1)*4,q,(b+1)*4,_t1,0,w);Q.euler(_t1,0,(d*((k%2)*2-1)>0?-back*1.2:0)+.02,0,0);Q.nlerp(q,(b+2)*4,q,(b+2)*4,_t1,0,w)}
    if(s.clip){sampleClip(CLIP[s.clip],this.idleT,_a,_ap);for(let j=1;j<13;j++)Q.nlerp(q,j*4,q,j*4,_a,j*4,w)}
    else for(const b of[1,2,3,4]){Q.euler(_t1,0,(b===1?.05+(s.lean||0)*.5:b===2?.04+(s.lean||0)*.5:0)+Math.sin(t*.7+k+b)*.012,Math.sin(t*.31+k*2+b)*.03,0);Q.nlerp(q,b*4,q,b*4,_t1,0,w*.85)}
    const hy=(s.h||.45)/this.scale+.085;const bump=Math.sin(Math.PI*w);rp[0]*=1-w;rp[2]=rp[2]*(1-w)-bump*.05;rp[1]=lerp(rp[1],hy,w);
    if(bump>.01){Q.euler(_t1,0,bump*.35,0,0);Q.mul(q,4,q,4,_t1,0);Q.euler(_t1,0,bump*.25,0,0);Q.mul(q,8,q,8,_t1,0)}
  }
  additive(dt,q,rp,sw){
    const c=this.cfg,t=this.t,add=(b,x,y,z)=>{Q.euler(_t1,0,x,y,z);Q.mul(q,b*4,q,b*4,_t1,0)};
    // napas + postur
    const br=Math.sin(t*1.7+this.id)*.012*(1+(this.exert||0)*1.8),hu=c.hunch||0;add(BI.chest,br+hu*.5,0,0);add(BI.spine,hu*.55+this.lean,0,0);add(BI.neck,-br*.8-hu*.35,0,0);if(c.chestOut){add(BI.chest,-c.chestOut,0,0);add(BI.head,c.chestOut*.7,0,0)}
    // guncangan pukulan (pegas teredam)
    this.flVX+=(-120*this.flX-11*this.flVX)*dt;this.flVZ+=(-120*this.flZ-11*this.flVZ)*dt;this.flX=clamp(this.flX+this.flVX*dt,-.7,.7);this.flZ=clamp(this.flZ+this.flVZ*dt,-.7,.7);
    if(Math.abs(this.flX)+Math.abs(this.flZ)>.002){add(BI.spine,this.flX*.6,0,this.flZ*.6);add(BI.chest,this.flX*.5,0,this.flZ*.5);add(BI.head,this.flX*.9,0,this.flZ*.9)}
    this.U.uHit.value=Math.max(0,this.U.uHit.value-dt*6);
    // pandangan
    let ty=0,tp=0;const hb=BI.head*4;Q.rot(_v,this.wq,hb,0,0,1);const ay=Math.atan2(_v[0],_v[2])-this.look[0]*.93,ap=-Math.asin(clamp(_v[1],-1,1))-this.look[1]*.95;if(!(this.act&&!this.act.upper)&&this.t>.1)tp=-(ap-.04)*.6;if(this.lookT){const L=this.lookT,dx=L.x-this.pos.x,dz=L.z-this.pos.z,dy=(L.y||this.pos.y+1.45*this.scale)-(this.pos.y+(sw>.5?1.15:1.5)*this.scale),a=angDiff(this.yaw,Math.atan2(dx,dz));if(Math.abs(a)<1.9){ty=clamp(a-clamp(ay,-.7,.7),-1.15,1.15);tp=clamp(-Math.atan2(dy,hyp(dx,dz))-clamp(ap,-.6,.6),-.75,.6)}}
    if(this.headPose){tp=0;ty+=this.headPose[1];tp+=this.headPose[0]}
    this.look[0]=damp(this.look[0],ty,5,dt);this.look[1]=damp(this.look[1],tp,5,dt);const lk=(this.act&&!this.act.upper)?.35:1;add(BI.neck,this.look[1]*.35*lk,this.look[0]*.38*lk,0);add(BI.head,this.look[1]*.6*lk,this.look[0]*.55*lk,this.tilt||0);if(Math.abs(this.look[0])>.5)add(BI.chest,0,this.look[0]*.16*lk,0);
    // jari
    this.fist=damp(this.fist,this.fistT,14,dt);const f1=lerp(.22,1.45,this.fist),f2=lerp(.30,1.55,this.fist);Q.euler(q,BI.fingL*4,0,0,-f1);Q.euler(q,BI.fing2L*4,0,0,-f2);Q.euler(q,BI.fingR*4,0,0,f1);Q.euler(q,BI.fing2R*4,0,0,f2);
    // rambut: inersia + gravitasi
    const vx=(this.pos.x-this.px)/Math.max(dt,.001),vz=(this.pos.z-this.pz)/Math.max(dt,.001);this.px=this.pos.x;this.pz=this.pos.z;const cy=Math.cos(this.yaw),sy=Math.sin(this.yaw),lz=clamp(vx*sy+vz*cy,-5,5),lx=clamp(vx*cy-vz*sy,-5,5);
    const bob=Math.sin(this.phase*TAU*2)*smooth(.1,1,this.speed)*.10;const tx=clamp(lz*.085,-.2,.45)+bob+Math.sin(t*1.1+this.id)*.02-this.look[1]*.9,tz=clamp(-lx*.07,-.3,.3)+Math.sin(this.phase*TAU)*smooth(.1,1,this.speed)*.07+Math.sin(t*.9+this.id*2)*.015;
    this.hvx+=((tx-this.hx)*70-this.hvx*7)*dt;this.hvz+=((tz-this.hz)*70-this.hvz*7)*dt;this.hx=clamp(this.hx+this.hvx*dt,-.6,.8);this.hz=clamp(this.hz+this.hvz*dt,-.6,.6);Q.euler(q,BI.hair1*4,this.hx,0,this.hz);Q.euler(q,BI.hair2*4,this.hx*.9+this.hvx*.02,0,this.hz*.9+this.hvz*.02);
    // jatuh / KO
    const dT=this.downT;this.down=dT>this.down?Math.min(dT,this.down+dt/.55):Math.max(dT,this.down-dt/.9);
    if(this.down>0){const d=this.down,e=d<.8?(d/.8)**2:1-Math.sin((d-.8)/.2*Math.PI)*.04,s=this.downDir||-1;Q.euler(_t1,0,s*e*1.5,0,0);Q.mul(q,0,_t1,0,q,0);rp[1]=lerp(rp[1],.13,e);rp[2]=lerp(rp[2],s*.35*-1,e);
      const L=(b,x,y,z)=>{Q.euler(_t1,0,x,y,z);Q.nlerp(q,b*4,q,b*4,_t1,0,e*.85)};L(BI.thighL,-.35,0,.12);L(BI.shinL,.6,0,0);L(BI.thighR,-.05,0,-.16);L(BI.shinR,.12,0,0);L(BI.armL,.1,0,-.55);L(BI.armR,-.1,0,.75);L(BI.foreL,0,-.5,0);L(BI.foreR,0,.7,0);L(BI.spine,.05,0,0);L(BI.chest,.05,0,0);L(BI.head,.12,.3,0)}
  }
  setIK(side,w,x,y,z,pole,hand){const k=this.ik;k[side]=w;const T=side==='L'?k.tL:k.tR;T[0]=x;T[1]=y;T[2]=z;k['p'+side]=pole;k['h'+side]=hand}
  armIK(dt,sw){
    const k=this.ik,t=this.t,D=this.deskMode;let wL=0,wR=0;const sc=1/this.scale;
    // sasaran tangan di ruang model, menurut kegiatan
    const P=this.pose;this.poseW=clamp(this.poseW+(P?dt:-dt)/.32,0,1);const pw=smooth(0,1,this.poseW);if(P)this.lastPose=P;const LP=this.lastPose;
    if(pw>0&&LP){const h=(LP.h||.74)*sc,L=k.tL,R=k.tR,i=this.id;k.hL=k.hR=null;k.pL=[.5,-.8,-.4];k.pR=[-.5,-.8,-.4];const set=(T,x,y,z)=>{T[0]=x;T[1]=y;T[2]=z};
      switch(LP.type){
        case'write':{const c=(t*.35+i*.37)%1,ln=Math.floor(t*.35+i*.37)%5;set(R,-.13+c*.13+Math.sin(t*17)*.004,h+.045+Math.abs(Math.sin(t*15))*.004,.36-ln*.012);set(L,.16,h+.035,.35);wL=wR=1;k.hL=k.hR='down';break}
        case'desk':set(L,.10,h+.04,.36);set(R,-.10,h+.04,.33+Math.sin(t*.4+i)*.01);wL=wR=1;k.hL=k.hR='in';break;
        case'chin':{const hd=this.wp,b=BI.head*3;set(L,hd[b]+.045,hd[b+1]-.012,hd[b+2]+.085);set(R,-.08,h+.04,.34);k.hL='up';k.hR='down';k.pL=[.45,-1,.3];wL=wR=1;break}
        case'sleep':set(L,-.05,h+.05,.42);set(R,.06,h+.045,.38);wL=wR=1;k.hL=k.hR='in';break;
        case'raise':set(R,-.17,2.0-.93+(this.sit?.30:.62)+Math.sin(t*5)*.012,.06);k.pR=[-.6,-.2,-.6];k.hR='sky';wR=1;if(this.sit){set(L,.12,h+.04,.34);wL=1;k.hL='down'}break;
        case'read':{const y=this.sit?h+.17:1.13;set(L,.105,y,.33);set(R,-.105,y,.33);wL=wR=1;k.hL=k.hR='book';break}
        case'eat':{const c=(t*.42+i*.31)%1,m=smooth(.05,.25,c)*(1-smooth(.42,.62,c)),hd=this.wp,b=BI.head*3;set(R,lerp(-.12,hd[b]-.02,m),lerp(h+.06,hd[b+1]+.035,m),lerp(.36,hd[b+2]+.13,m));set(L,.14,h+.05,.34);wL=wR=1;k.hR=k.hL='in';this.chew=c>.4?1:0;break}
        case'salute':{const hd=this.wp,b=BI.head*3;set(R,hd[b]-.095,hd[b+1]+.145,hd[b+2]+.075);k.pR=[-1,-.25,.15];k.hR='salute';wR=1;break}
        case'attn':set(L,.185,.80,.0);set(R,-.185,.80,.0);k.pL=[.4,0,-1];k.pR=[-.4,0,-1];wL=wR=.85;break;
        case'rest':set(L,.03,.96,-.16);set(R,-.03,.94,-.18);k.pL=[1,.0,-.5];k.pR=[-1,.0,-.5];wL=wR=1;break;
        case'phone':set(R,-.05,1.14,.27);set(L,.05,1.12,.28);wL=wR=1;k.hL=k.hR='book';break;
        case'fold':set(L,-.10,1.13,.17);set(R,.10,1.10,.19);k.pL=[1,-.7,.1];k.pR=[-1,-.7,.1];wL=wR=1;k.hL=k.hR='in';break;
        case'hips':set(L,.185,.99,.045);set(R,-.185,.99,.045);k.pL=[1,.0,-.7];k.pR=[-1,.0,-.7];wL=wR=1;break;
        case'board':{const c=t*1.3;set(R,-.16+Math.sin(c)*.16,1.42+Math.sin(c*2.3)*.06,.40);k.pR=[-.8,-.8,0];k.hR='sky';wR=1;break}
        case'point':{set(R,-.12,1.30,.48);k.pR=[-.6,-.8,0];wR=1;break}
        case'pray':case'salim':set(L,.012,1.12,.22);set(R,-.012,1.12,.22);k.pL=[1,-.8,0];k.pR=[-1,-.8,0];wL=wR=1;k.hL=k.hR='sky';break;
        case'cheer':{const y=1.62+Math.sin(t*9+i)*.07;set(L,.17,y,.10);set(R,-.17,y+Math.sin(t*9+1)*.03,.10);k.pL=[1,-.3,-.3];k.pR=[-1,-.3,-.3];wL=wR=1;k.hL=k.hR='sky';break}
        case'clap':{const d=.03+Math.abs(Math.sin(t*9+i))*.10;set(L,d,1.16,.27);set(R,-d,1.16,.27);k.pL=[1,-.8,0];k.pR=[-1,-.8,0];wL=wR=1;k.hL=k.hR='sky';break}
        case'hold':{ // gandengan tangan: titik tengah dua orang (ruang dunia)
          const o=LP.other,sd=LP.side;if(o){const mx=(this.pos.x+o.pos.x)/2-this.pos.x,mz=(this.pos.z+o.pos.z)/2-this.pos.z,c=Math.cos(this.yaw),s=Math.sin(this.yaw),lx=(mx*c-mz*s)*sc,lz=(mx*s+mz*c)*sc,y=.77*Math.min(this.scale,o.scale)*sc+Math.sin(this.phase*TAU)*.02;set(sd>0?L:R,clamp(lx,-.55,.55),y,clamp(lz,-.3,.3)+Math.sin(this.phase*TAU)*.06*smooth(.1,1,this.speed));if(sd>0)wL=1;else wR=1}break}
      }
      wL*=pw;wR*=pw}
    if(wL>0)this.solveArm(1,k.tL,wL,k.pL,k.hL);if(wR>0)this.solveArm(-1,k.tR,wR,k.pR,k.hR);
  }
  solveArm(s,T,w,pole,hand){
    const A=s>0?BI.armL:BI.armR,E=A+1,H=A+2,wq=this.wq,wp=this.wp,L1=.26,L2=.24,sx=wp[A*3],sy=wp[A*3+1],sz=wp[A*3+2];let dx=T[0]-sx,dy=T[1]-sy,dz=T[2]-sz,d=hyp(dx,dy,dz)||1e-4;dx/=d;dy/=d;dz/=d;d=clamp(d,.09,.496);
    let[px,py,pz]=pole||[s*.5,-.8,-.4];const dt=px*dx+py*dy+pz*dz;px-=dx*dt;py-=dy*dt;pz-=dz*dt;let l=hyp(px,py,pz)||1;px/=l;py/=l;pz/=l;
    const a=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-a*a)),ex=dx*a+px*h,ey=dy*a+py*h,ez=dz*a+pz*h,ux=ex/L1,uy=ey/L1,uz=ez/L1,fx=(dx*d-ex)/L2,fy=(dy*d-ey)/L2,fz=(dz*d-ez)/L2;
    let yx=(fy*uz-fz*uy)*s,yy=(fz*ux-fx*uz)*s,yz=(fx*uy-fy*ux)*s;l=hyp(yx,yy,yz);if(l<1e-4){yx=0;yy=1;yz=0;l=1}yx/=l;yy/=l;yz/=l;
    const put=(b,X,Y,Z,ax,ay,az)=>{const zx=Y*az-Z*ay,zy=Z*ax-X*az,zz=X*ay-Y*ax;basisQ(_t1,X,Y,Z,ax,ay,az,zx,zy,zz);Q.nlerp(wq,b*4,wq,b*4,_t1,0,w)};
    put(A,ux*s,uy*s,uz*s,yx,yy,yz);Q.rot(_v,wq,A*4,this.off[E][0],0,0);wp[E*3]=sx+_v[0];wp[E*3+1]=sy+_v[1];wp[E*3+2]=sz+_v[2];
    put(E,fx*s,fy*s,fz*s,yx,yy,yz);Q.rot(_v,wq,E*4,this.off[H][0],0,0);wp[H*3]=wp[E*3]+_v[0];wp[H*3+1]=wp[E*3+1]+_v[1];wp[H*3+2]=wp[E*3+2]+_v[2];
    // orientasi telapak: arah jari (f) dan punggung tangan (n)
    let f=null,n=null;switch(hand){case'down':f=[-s*.25,-.05,1];n=[0,1,.1];break;case'in':f=[-s*.75,-.05,.6];n=[s*.3,1,.2];break;case'up':f=[-s*.25,1,.1];n=[s*.6,-.2,.8];break;case'sky':f=[0,1,.12];n=[s*.4,0,-1];if(this.pose&&(this.pose.type==='salim'||this.pose.type==='clap')){f=[0,.8,.6];n=[s,0,0]}break;case'book':f=[-s*.3,.45,.8];n=[s*.8,-.5,.3];break;case'salute':f=[.80,.50,-.05];n=[-.35,.5,.8];break}
    if(f){let q=hyp(...f);f=f.map(v=>v/q);const o=f[0]*n[0]+f[1]*n[1]+f[2]*n[2];n=n.map((v,i)=>v-f[i]*o);q=hyp(...n);n=n.map(v=>v/q);put(H,f[0]*s,f[1]*s,f[2]*s,n[0],n[1],n[2])}
    else Q.mul(wq,H*4,wq,E*4,this.q,H*4);
    const F=s>0?BI.fingL:BI.fingR;for(const b of[F,F+1]){const p=BPAR[b],o=this.off[b];Q.mul(wq,b*4,wq,p*4,this.q,b*4);Q.rot(_v,wq,p*4,o[0],o[1],o[2]);for(let k=0;k<3;k++)wp[b*3+k]=wp[p*3+k]+_v[k]}
  }
  face(dt){
    const U=this.U,c=this.cfg;if(this.exprT>0){this.exprT-=dt;if(this.exprT<=0)this.expr=null}
    const X=EXPR[this.expr||this.baseExpr]||EXPR.netral;
    this.blinkT-=dt;if(this.blinkT<=0){this.blinkT=rnd.range(1.6,5);this.blink=.16}if(this.blink>0)this.blink-=dt;
    if(this.curEye!==X[0]){this.eyeOpen-=dt*14;if(this.eyeOpen<=.12){this.curEye=X[0];this.eyeOpen=.12}}else this.eyeOpen=Math.min(1,this.eyeOpen+dt*9);
    const closed=X[0]==='happy'||X[0]==='shut'||X[0]==='pain',bl=this.blink>0?Math.abs(this.blink-.08)/.08:1;let eye=EYES[this.curEye],op=this.eyeOpen;if(!closed&&this.curEye===X[0]){op=Math.min(op,Math.max(.1,bl));if(bl<.25){eye=EYES.shut;op=1}}
    if(closed)op=Math.max(op,.5);U.uEyeS.value.y=eye;U.uEyeS.value.w=op;
    this.brow[0]=damp(this.brow[0],X[2],12,dt);this.brow[1]=damp(this.brow[1],X[3],12,dt);U.uBrow.value.x=-(this.brow[0]+c.browA);U.uBrow.value.y=c.browY+this.brow[1];
    let m=MOUTH[X[1]];if(this.talk>0){this.talk-=dt;const n=Math.sin(this.t*13+this.id)+Math.sin(this.t*21.7);m=n>.7?(X[1]==='laugh'?MOUTH.laugh:MOUTH.talk):n>-.3?MOUTH.o:(X[1]==='laugh'?MOUTH.smile:m)}else if(this.pose&&this.pose.type==='eat'&&this.chew)m=Math.sin(this.t*9)>0?MOUTH.flat:MOUTH.pout;U.uMouth.value.x=m;
    this.blush=damp(this.blush,X[4]+(c.blushAdd||0),4,dt);U.uFx.value.x=this.blush;U.uFx.value.w=X[6];this.iris=damp(this.iris||1,X[5],10,dt);U.uEyeP.value.w=c.irisSize*this.iris;
    this.saccT-=dt;if(this.saccT<=0){this.saccT=rnd.range(.5,2.6);const f=this.lookT?.35:1;this.gz=[rnd.range(-1,1)*f,rnd.range(-.5,.4)*f]}
    const g=this.gz||[0,0];let tx=g[0],ty=g[1];if(this.lookT)tx+=clamp(angDiff(this.look[0],clamp(angDiff(this.yaw,Math.atan2(this.lookT.x-this.pos.x,this.lookT.z-this.pos.z)),-1.4,1.4))*2,-1,1);if(this.pose&&(this.pose.type==='write'||this.pose.type==='read'||this.pose.type==='phone'))ty=-.8;
    this.gaze[0]=damp(this.gaze[0],clamp(tx,-1,1),18,dt);this.gaze[1]=damp(this.gaze[1],clamp(ty,-1,1),18,dt);U.uFx.value.y=this.gaze[0];U.uFx.value.z=this.gaze[1];
  }
  headWorld(o){const i=BI.head*3,c=Math.cos(this.yaw),s=Math.sin(this.yaw),x=this.wp[i]*this.scale,y=(this.wp[i+1]+.10)*this.scale,z=this.wp[i+2]*this.scale;o.x=this.pos.x+x*c+z*s;o.y=this.pos.y+y;o.z=this.pos.z-x*s+z*c;return o}
}
