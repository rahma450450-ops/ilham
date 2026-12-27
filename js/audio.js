// Semua suara dibuat langsung oleh kode (WebAudio), tanpa berkas audio.
"use strict";
const SND={ctx:null,vol:.8,mus:.5,on:false,L:{x:0,z:0,yaw:0},mode:'pagi'};
SND.init=function(){if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});return}
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{this.ctx=new A()}catch(e){return}const c=this.ctx;this.out=c.createDynamicsCompressor();this.out.threshold.value=-16;this.out.ratio.value=5;this.m=c.createGain();this.m.gain.value=this.vol;this.out.connect(this.m);this.m.connect(c.destination);
  this.mg=c.createGain();this.mg.gain.value=this.mus*.5;this.mg.connect(this.out);const n=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.nz=n;
  // gema pendek
  this.rv=c.createConvolver();const L=c.sampleRate*1.3,b=c.createBuffer(2,L,c.sampleRate);for(let k=0;k<2;k++){const q=b.getChannelData(k);for(let i=0;i<L;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/L,3.2)}this.rv.buffer=b;const rg=c.createGain();rg.gain.value=.35;this.rv.connect(rg);rg.connect(this.out);
  // suasana: gumam ramai + angin
  const mk=(f,q,g)=>{const s=c.createBufferSource();s.buffer=n;s.loop=true;const F=c.createBiquadFilter();F.type='bandpass';F.frequency.value=f;F.Q.value=q;const G=c.createGain();G.gain.value=0;s.connect(F);F.connect(G);G.connect(this.out);s.start(0,Math.random());return G};this.cr=[mk(420,2.2),mk(760,3),mk(1250,4)];this.wd=mk(240,.6);this.on=true;this.nt=c.currentTime+.2;this.st=0;c.resume&&c.resume().catch(()=>{})};
SND.setVol=function(v,m){this.vol=v;this.mus=m;if(this.ctx){this.m.gain.value=v;this.mg.gain.value=m*.5}};
SND.tone=function(f,t0,d,type='sine',g=.2,o={}){const c=this.ctx,s=c.createOscillator(),G=c.createGain();s.type=type;s.frequency.setValueAtTime(f,t0);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t0+d);G.gain.setValueAtTime(0,t0);G.gain.linearRampToValueAtTime(g,t0+(o.a||.006));G.gain.exponentialRampToValueAtTime(.0008,t0+d);s.connect(G);let e=G;if(o.lp){const F=c.createBiquadFilter();F.type='lowpass';F.frequency.value=o.lp;G.connect(F);e=F}e.connect(o.dst||this.out);if(o.rv)e.connect(this.rv);s.start(t0);s.stop(t0+d+.05)};
SND.noise=function(t0,d,f,q,g,o={}){const c=this.ctx,s=c.createBufferSource(),F=c.createBiquadFilter(),G=c.createGain();s.buffer=this.nz;F.type=o.type||'bandpass';F.frequency.setValueAtTime(f,t0);if(o.to)F.frequency.exponentialRampToValueAtTime(o.to,t0+d);F.Q.value=q;G.gain.setValueAtTime(g,t0);G.gain.exponentialRampToValueAtTime(.0008,t0+d);s.connect(F);F.connect(G);G.connect(o.dst||this.out);if(o.rv)G.connect(this.rv);s.start(t0,Math.random());s.stop(t0+d+.03)};
SND.play=function(k,v=1,x,z){if(!this.on||v<=0)return;const c=this.ctx,t=c.currentTime+.005;if(x!=null){const d=hyp(x-this.L.x,z-this.L.z);v*=clamp(1.15-d/22,0,1);if(v<.02)return}
  switch(k){
    case'bel':for(let r=0;r<2;r++)[[659,0],[523,.42],[587,.84],[392,1.26]].forEach(([f,d])=>{const T=t+d+r*2.0;this.tone(f,T,1.5,'sine',.20*v,{rv:1});this.tone(f*2,T,.9,'sine',.07*v,{rv:1});this.tone(f*3.01,T,.4,'sine',.03*v)});break;
    case'belpendek':[784,659].forEach((f,i)=>{this.tone(f,t+i*.28,1.1,'sine',.18*v,{rv:1});this.tone(f*2,t+i*.28,.6,'sine',.05*v)});break;
    case'langkah':this.noise(t,.07,rnd.range(260,420),1.1,.10*v);this.tone(rnd.range(70,95),t,.06,'sine',.08*v);break;
    case'hit':this.noise(t,.10,900,.8,.5*v,{to:240});this.tone(150,t,.14,'sine',.5*v,{to:52});break;
    case'keras':this.noise(t,.16,1500,.6,.6*v,{to:200});this.tone(120,t,.24,'triangle',.7*v,{to:38});break;
    case'swing':this.noise(t,.16,700,1.4,.16*v,{to:2100});break;
    case'hindar':this.noise(t,.24,1600,1.2,.17*v,{to:420});break;
    case'sempurna':[988,1319,1760].forEach((f,i)=>this.tone(f,t+i*.045,.5,'triangle',.14*v,{rv:1}));break;
    case'jatuh':this.tone(90,t,.3,'sine',.6*v,{to:34});this.noise(t,.2,300,.7,.4*v);break;
    case'klik':this.tone(720,t,.06,'triangle',.12*v,{to:980});break;
    case'buka':this.tone(520,t,.09,'triangle',.11*v,{to:780});break;
    case'koin':this.tone(1175,t,.09,'square',.05*v);this.tone(1568,t+.07,.28,'square',.05*v);break;
    case'benar':[659,784,1047].forEach((f,i)=>this.tone(f,t+i*.08,.34,'triangle',.16*v,{rv:1}));break;
    case'salah':this.tone(233,t,.22,'sawtooth',.09*v,{lp:900});this.tone(185,t+.15,.34,'sawtooth',.09*v,{lp:800});break;
    case'hati':this.tone(880,t,.2,'sine',.14*v);this.tone(1175,t+.12,.34,'sine',.14*v,{rv:1});break;
    case'misi':[523,659,784,1047,1319].forEach((f,i)=>this.tone(f,t+i*.09,.5,'triangle',.15*v,{rv:1}));break;
    case'swish':this.noise(t,.22,3200,.9,.22*v,{to:1500});break;
    case'bounce':this.tone(130,t,.12,'sine',.4*v,{to:70});this.noise(t,.05,500,1,.2*v);break;
    case'peluit':this.tone(2350,t,.5,'square',.05*v);this.tone(2480,t,.5,'square',.04*v);break;
    case'makan':for(let i=0;i<3;i++)this.noise(t+i*.18,.07,1400,1.6,.14*v);break;
    case'sorak':for(let i=0;i<14;i++){const T=t+Math.random()*.9,f=rnd.range(260,620);this.tone(f,T,rnd.range(.3,.8),'sawtooth',.02*v,{to:f*1.3,lp:1500,a:.08})}this.noise(t,1.8,1300,.5,.12*v);break;
    case'kicau':{const f=rnd.range(2600,3900),n=rnd.int(2,5);for(let i=0;i<n;i++)this.tone(f*rnd.range(.92,1.1),t+i*.13,.09,'sine',.035*v,{to:f*rnd.range(1.1,1.35)});break}
  }};
// musik: akor lembut + melodi pentatonik; ketukan masuk saat bertarung
const CH={pagi:[[0,4,7,11],[9,12,16,19],[5,9,12,16],[7,11,14,17]],kelas:[[0,4,7,11],[5,9,12,16]],laga:[[9,12,16],[5,9,12],[7,11,14],[4,8,11]],lulus:[[0,4,7,12],[7,11,14,19],[9,12,16,21],[5,9,12,17]]};
SND.tick=function(dt,o){if(!this.on)return;const c=this.ctx;if(c.state!=='running')return;const g=(p,v,k=.6)=>p.gain.setTargetAtTime(v,c.currentTime,k);const w=.55+.45*Math.sin(c.currentTime*1.7)*Math.sin(c.currentTime*.63);g(this.cr[0],o.crowd*.075*w);g(this.cr[1],o.crowd*.05*(1.3-w));g(this.cr[2],o.crowd*.022*w);g(this.wd,o.out?.03:.008);
  if(o.out&&Math.random()<dt*.35)this.play('kicau',.8);
  if(this.mus<=.01||o.mute){this.nt=Math.max(this.nt,c.currentTime+.1);return}
  const M=o.mode||'pagi';if(M!==this.mode){this.mode=M;this.st=0;this.nt=Math.max(this.nt,c.currentTime+.25)}
  const bpm=M==='laga'?148:M==='kelas'?74:M==='lulus'?92:96,sp=60/bpm/2;if(this.nt<c.currentTime-.5)this.nt=c.currentTime+.05;
  while(this.nt<c.currentTime+.22){const t=this.nt,s=this.st,bar=Math.floor(s/8),C=CH[M]||CH.pagi,ch=C[bar%C.length],b=261.63*Math.pow(2,(M==='laga'?-3:2)/12),f=n=>b*Math.pow(2,n/12),D={dst:this.mg};const r=RNG(bar*97+s*13+(M.length*7));
    if(M==='laga'){if(s%8===0||s%8===3||s%8===6)this.tone(f(ch[0]-24),t,sp*1.7,'sawtooth',.26,{...D,lp:420});if(s%2===0)this.tone(130,t,.14,'sine',.55,{...D,to:42});if(s%4===2)this.noise(t,.13,1900,.7,.34,D);this.noise(t,.035,7500,.8,.10,D);if(r()<.62)this.tone(f(ch[r.int(0,2)]+12),t,sp*.9,'square',.055,{...D,lp:2400})}
    else{if(s%8===0)for(const n of ch)this.tone(f(n-12),t,sp*8.4,'triangle',M==='kelas'?.05:.075,{...D,a:.25,lp:1300});if(M!=='kelas'&&s%4===0)this.tone(f(ch[0]-24),t,sp*3.4,'sine',.20,{...D,a:.02});const p=[0,2,4,7,9,12,14,16];if(r()<(M==='kelas'?.22:.46)){const n=r()<.55?ch[r.int(0,ch.length-1)]:p[r.int(0,7)];this.tone(f(n+(r()<.3?12:0)),t,sp*3,'sine',.10,{...D,rv:1});this.tone(f(n+12),t,sp*1.1,'triangle',.028,D)}if(M==='lulus'||M==='pagi'){if(s%4===2)this.noise(t,.05,5200,.8,.035,D)}}
    this.nt+=sp;this.st++}};
