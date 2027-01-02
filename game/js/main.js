// Layar, HUD, kontrol sentuh, alur cerita, simpanan, dan ruang mabar.
import {T,V,R,scene,cam,init,load,loadAnims,Actor,setArena,CAM,SND,FX,ARENA,renderWorld,adapt,clamp,rnd,lerp} from './world.js';
import {HEROES,ORDER,RANKC,BOSSES,RELICS,STATS,STORY,TIPS} from './data.js';
import {G,begin,end,step,spawnWave,spawnBoss,bossGo,retryBoss,applyHit,EV,ev,cast,addHz,after,eAnim,netP} from './game.js';
import {NET} from './net.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),pic=id=>`assets/p_${id}.webp`;
// ---------- simpanan
const S0={lv:1,xp:0,hero:'agoun',pts:{},rel:{},own:[],clear:0,best:{},name:'',vol:{sfx:.9,mus:.55}};
let S;try{S={...S0,...JSON.parse(localStorage.hukum5||'{}')}}catch{S={...S0}}
const save=()=>{try{localStorage.hukum5=JSON.stringify(S)}catch{}};
const pts=h=>({kuat:0,tahan:0,fokus:0,gesit:0,...S.pts[h]}),left=h=>S.lv-1-Object.values(pts(h)).reduce((a,b)=>a+b,0),need=l=>60+30*l;
const mine=()=>({hero:S.hero,lv:S.lv,pts:pts(S.hero),relic:S.rel[S.hero]||'',name:S.name||HEROES[S.hero].name});
// ---------- ikon
const IC={atk:'M20 4h-4L7.5 12.5l4 4L20 8zM5 12l7 7M8 16l-4 4',dg:'M4 12h9M10 7l5 5-5 5M16 6l5 6-5 6',fist:'M7 11V7a2 2 0 0 1 4 0v3M11 9V6a2 2 0 0 1 4 0v4M15 9V7a2 2 0 0 1 4 0v6a7 7 0 0 1-14 0v-2a2 2 0 0 1 4 0v2',shield:'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',bomb:'M10 21a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM14 9l3-3M17 6c1-3 4-2 4 0',jump:'M12 21V8M6 13l6-6 6 6M5 3h14',wave:'M5 8a6 6 0 0 1 0 8M10 5a11 11 0 0 1 0 14M15 2a17 17 0 0 1 0 20',dash:'M3 8h8M3 16h8M6 12h15M16 7l5 5-5 5',moon:'M20 14A9 9 0 1 1 10 4a7 7 0 0 0 10 10z',phase:'M12 3a7 7 0 0 1 7 7v11l-3-2-2 2-2-2-2 2-2-2-3 2V10a7 7 0 0 1 7-7zM9 11h.1M15 11h.1',blade:'M4 20 20 4M20 4l-1 6M20 4l-6 1M6 14l4 4',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',ult:'M12 2l2.6 6.8L22 9l-5.8 4.6L18 21l-6-4.2L6 21l1.8-7.4L2 9l7.4-.2z'};
const SI={agoun:['fist','shield'],bigbom:['bomb','jump'],paslacti:['fist','shield'],snc:['dash','wave'],ghost:['moon','phase'],onehit:['blade','eye']};
const svg=k=>`<svg viewBox="0 0 24 24"><path d="${IC[k]}"/></svg>`;
// ---------- layar
const scr=$('#scr');let act={},screen='';
function show(cls,html,acts={}){screen=cls;scr.hidden=false;scr.className=cls;scr.innerHTML=html;act=acts}
function hide(){screen='';scr.hidden=true;scr.innerHTML=''}
scr.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;SND.unlock();SND.play('ui');const[a,...r]=b.dataset.a.split(':');act[a]?.(...r)});
const tip=()=>TIPS[Math.random()*TIPS.length|0];
const loading=(t='Memuat markas')=>show('load',`<div class="ld"><h1>${t}</h1><p>${tip()}</p></div>`);
// ---------- panggung menu: hero berdiri di halaman markas
let stand=[],stageMode='';
async function diorama(mode,hero){
  const key=mode+(hero||'');if(stageMode===key)return;stageMode=key;for(const a of stand)a.dispose();stand=[];
  await setArena(BOSSES[Math.min(4,S.clear)]);if(stageMode!==key)return;CAM.mode='free';SND.music('m_menu');
  const ids=mode==='line'?ORDER:[hero];const gl=await Promise.all(ids.map(h=>load(`assets/${h}.glb`)));if(stageMode!==key)return;
  gl.forEach((g,i)=>{const a=new Actor(g);const id=ids[i];if(mode==='line'){const o=[[-.2,0],[2.25,-1.2],[-1.9,-.6],[1.15,-.5],[-1.05,-1.5],[3.2,-.2]][i];a.g.position.set(o[0],0,o[1])}a.g.rotation.y=mode==='line'?-.1+a.g.position.x*-.1:.15;a.last.copy(a.g.position);a.play({snc:'idle',ghost:'idle',onehit:'idle'}[id]||'guard',{});a.mx.update(i*.37);stand.push(a)});
}
function clearStand(){for(const a of stand)a.dispose();stand=[];stageMode=''}
function menuCam(t){const w=innerWidth,h=innerHeight,p=w<h;if(stageMode==='line'){const a=.1*Math.sin(t*.25),d=p?9.5:5;cam.position.set(Math.sin(a)*d+(p?0:.8),p?2.15:1.1,Math.cos(a)*d);cam.lookAt(p?.6:.95,p?.2:.86,0)}else{const d=p?8:4.5;cam.position.set(Math.sin(t*.0)*d,1.5,d);cam.lookAt(p?0:.18,p?-1.75:.98,0);for(const a of stand)a.g.rotation.y=.15+Math.sin(t*.5)*.35}}
function title(){G.on&&end();$('#hud').hidden=true;G.phase='';diorama('line');
  show('title',`<div><h1>Hukum<br>Kelima</h1><p>Enam petarung. Lima Penguasa. Rank terendah berdiri paling depan.</p></div><div class="men"><button class="btn hot" data-a="play">${S.clear?'Lanjutkan':'Mulai'}</button><button class="btn" data-a="squad">Hero</button><button class="btn" data-a="lan">Mabar lokal</button><button class="btn dim s" data-a="set">Pengaturan</button></div>`,{play:map,squad:()=>heroes(title),lan:lan,set:()=>settings(title)})}
function settings(back){show('',`<div class="panel box"><h2>Pengaturan</h2><label>Musik<input id="vM" type="range" min="0" max="1" step=".05" value="${S.vol.mus}"></label><label>Efek suara<input id="vS" type="range" min="0" max="1" step=".05" value="${S.vol.sfx}"></label><label>Nama saat mabar<input id="nm" type="text" maxlength="14" value="${esc(S.name)}" placeholder="Nama pemain"></label><p class="cr">Gerakan: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu). Tubuh dasar: Quaternius. Suara: Freesound, CC0.</p><div class="row"><button class="btn" data-a="ok">Selesai</button></div></div>`,{ok:()=>{S.name=$('#nm').value.trim();save();back()}});
  $('#vM').oninput=e=>{S.vol.mus=SND.vol.mus=+e.target.value;SND.setVol()};$('#vS').oninput=e=>{S.vol.sfx=SND.vol.sfx=+e.target.value;SND.setVol();SND.play('hit1')}}
let tab='Jurus';
function heroes(back,ok='Pakai hero ini',cancel){
  const h=S.hero,H=HEROES[h];diorama('one',h);const p=pts(h),l=left(h);
  const body=tab==='Jurus'?`<p>${H.desc}</p><div class="sk"><b>Kekuatan: ${H.power}</b><p>${H.passive}</p></div>${[H.s1,H.s2].map(s=>`<div class="sk"><b>${s.name}</b><p>${s.desc} Tunggu ${s.cd} detik.</p></div>`).join('')}<div class="sk"><b>Ultimate: ${H.ult.name}</b><p>${H.ult.desc}</p></div>`
    :tab==='Latih'?`<p>Level ${S.lv}. Poin tersisa untuk ${H.name}: <b>${l}</b></p>${STATS.map(s=>`<div class="st"><span>${s.name}<small>${s.desc} per poin</small></span><b>${p[s.id]}</b><button data-a="up:${s.id}" ${l>0?'':'disabled'} aria-label="Tambah ${s.name}">+</button></div>`).join('')}<button class="btn dim s" data-a="reset">Atur ulang poin</button>`
    :`<p>Kalahkan Penguasa untuk mendapatkan Inti. Satu hero memakai satu Inti.</p>${RELICS.map(r=>`<button class="rl ${S.rel[h]===r.id?'on':''}" data-a="rel:${r.id}" ${S.own.includes(r.id)?'':'disabled'}><b>${r.name}</b>${S.own.includes(r.id)?r.desc:'Belum didapat'}</button>`).join('')}`;
  const y=$('.inf .sc')?.scrollTop||0;
  show('hero',`<div class="lst">${ORDER.map(i=>`<button class="hc ${i===h?'on':''}" style="--hc:${HEROES[i].color};--rc:${RANKC[HEROES[i].rank]}" data-a="pick:${i}"><img src="${pic(i)}" alt=""><i class="rk">${HEROES[i].rank}</i><span>${HEROES[i].name}</span></button>`).join('')}</div>
  <div class="inf panel"><div><i class="rk" style="--rc:${RANKC[H.rank]}">Rank ${H.rank}</i><h2>${H.name}</h2><p>${H.title}</p></div><div class="tabs">${['Jurus','Latih','Inti'].map(t=>`<button class="${t===tab?'on':''}" data-a="tab:${t}">${t}${t==='Latih'&&l>0?` (${l})`:''}</button>`).join('')}</div><div class="sc">${body}</div><div class="row">${cancel?'<button class="btn dim" data-a="back">Kembali</button>':''}<button class="btn hot" data-a="ok">${ok}</button></div></div>`,
  {pick:i=>{S.hero=i;save();heroes(back,ok,cancel)},tab:t=>{tab=t;heroes(back,ok,cancel)},up:k=>{const q=pts(h);q[k]++;S.pts[h]=q;save();SND.play('start',{v:.6});heroes(back,ok,cancel)},reset:()=>{S.pts[h]={};save();heroes(back,ok,cancel)},rel:r=>{S.rel[h]=S.rel[h]===r?'':r;save();heroes(back,ok,cancel)},ok:()=>{save();back()},back:()=>cancel()});
  const sc=$('.inf .sc');if(sc)sc.scrollTop=y;
}
const maps=max=>BOSSES.map((b,i)=>`<button class="mc" style="--m1:${b.sky[0]};--m2:${b.sky[1]}" data-a="go:${i}" ${i<=max?'':'disabled'}><span class="no">${i+1}</span><img src="${pic(b.id)}" alt=""><div class="tx"><h3>${i<=max?b.base:'Terkunci'}</h3><p>${i<=max?`${b.name}, Penguasa Hukum ${b.law}${S.best[i]?`<br>Nilai terbaik: ${S.best[i]}`:''}`:'Kalahkan Penguasa sebelumnya'}</p></div></button>`).join('');
function map(){diorama('line');show('map',`<div class="top"><button class="btn dim s" data-a="back">Kembali</button><h2>Pilih markas</h2><button class="btn s" data-a="squad">${HEROES[S.hero].name}, Lv ${S.lv}</button></div><div class="maps">${maps(Math.min(4,S.clear))}</div>`,{back:title,squad:()=>heroes(map),go:i=>heroes(()=>start(+i,[{...mine(),id:0}],0),'Berangkat',map)})}
// ================= ALUR STAGE (tuan rumah memegang kendali)
let run=0;
async function start(s,roster,id){
  const me=++run;clearStand();loading();const t0=performance.now();await begin(s,roster,id);if(me!==run)return;await new Promise(r=>setTimeout(r,Math.max(0,900-(performance.now()-t0))));if(me!==run)return;
  hide();hudInit();SND.music('m_stage');if(G.host)phase('intro');
}
function phase(n){NET.send({t:'ph',n});onPhase(n)}
function onPhase(n){const B=G.B;
  if(n==='intro'){G.phase='talk';dialog(STORY[G.stage].intro,()=>phase('w0'))}
  else if(n==='w0'){G.phase='fight';G.area='court';G.step='w0';if(G.host)spawnWave(0);note(G.stage?'Bersihkan halaman markas':'Geser sisi kiri layar untuk bergerak. Tahan tombol besar untuk menyerang.',4);if(!G.stage){after(5,()=>note('Lingkaran merah berarti bahaya. Tekan HINDAR (panah biru) tepat sebelum kena.',4.5))}}
  else if(n==='walk'){G.phase='walk';G.area='all';G.step='walk';note(`Jembatan terbuka. Masuki ${B.base}.`,3.5);SND.play('start')}
  else if(n==='w1'){G.phase='fight';G.area='main';G.step='w1';if(G.host)spawnWave(1)}
  else if(n==='boss'){G.step='boss';if(G.host){spawnBoss();ev('crystal',{x:0,z:13})}bossIn()}
  else if(n==='bt'){G.phase='talk';dialog(STORY[G.stage].boss,()=>phase('fight'))}
  else if(n==='fight'){G.phase='fight';G.area='main';G.step='bf';CAM.mode='play';$('#hud').hidden=false;$('#bossBox').hidden=false;if(G.host)bossGo();SND.music(G.stage===4?'m_final':'m_boss')}
  else if(n==='end'){G.phase='talk';G.step='end';SND.music('m_menu');dialog(STORY[G.stage].end,()=>phase('res'))}
  else if(n==='res')result(true);
  else if(n==='lose'){G.phase='over';G.step='lose';SND.play('lose');SND.music('m_menu');result(false)}
  else if(n==='retry'){hide();retryBoss();hudInit();G.phase='fight';G.area='main';G.step='boss';if(G.host){spawnBoss();after(.8,()=>phase('fight'))}}
}
function director(){if(!G.on||!G.host)return;const alive=G.enemies.some(e=>!e.dying);
  if(G.step==='w0'&&G.phase==='fight'&&!alive){G.step='x';after(.8,()=>phase('walk'))}
  else if(G.step==='walk'&&G.players.some(p=>p.hp>0&&p.p.z<ARENA.r-3.5)){G.step='x';phase('w1')}
  else if(G.step==='w1'&&!alive&&G.phase==='fight'){G.step='x';after(1,()=>phase('boss'))}
  else if(G.step==='bf'&&G.boss?.dying){G.step='x';after(3.1,()=>phase('end'))}
  if(NET.on&&(G.step==='bf'||G.step==='w0'||G.step==='w1')&&G.players.length&&G.players.every(p=>p.hp<=0)){G.step='x';after(1.2,()=>phase('lose'))}
}
G.lose=()=>{if(G.host&&G.step!=='x'){G.step='x';phase('lose')}};
function bossIn(){ // perkenalan bos
  const b=G.boss||null,B=G.B;G.phase='cut';$('#hud').hidden=true;CAM.mode='free';SND.music('');SND.play('roar'+(G.stage%2?'2':''));G.cut={t:0};
  const c=$('#card');c.style.setProperty('--bc',G.stage===4?'#5a2be0':B.color);c.innerHTML=`<small>Penguasa Hukum ${B.law}</small><b>${B.name}</b><p>Kekuatan: ${B.abs.join(', ')}. Serangan dasar: ${B.low.join(', ')}.</p>`;
  after(.9,()=>{c.hidden=false;CAM.kick(.5)});after(3.7,()=>{c.hidden=true;if(G.host)phase('bt')});
}
function cutCam(dt){const b=G.boss,c=G.cut;if(!b||!c)return;c.t+=dt;const k=clamp(c.t/3.7,0,1),s=b.B.scale,a=.5-.75*k,d=lerp(7.5,4.3,k)*s/1.6*(innerWidth<innerHeight?1.35:1);cam.position.set(b.p.x+Math.sin(a)*d,lerp(.7,1.75,k)*s,b.p.z+Math.cos(a)*d);cam.lookAt(b.p.x-(innerWidth>innerHeight?.55*s:0),1.12*s,b.p.z)}
// ---------- dialog
let D=null;
function dialog(lines,done){D={lines,i:-1,done};$('#hud').hidden=true;$('#dlg').hidden=false;$('#dS').hidden=!G.host;$('#dH').textContent=G.host?'Ketuk untuk lanjut':'Menunggu tuan rumah';dNext()}
function dNext(){const d=D;if(!d)return;if(++d.i>=d.lines.length){dEnd();return}dShow()}
function dShow(){const[w,t]=D.lines[D.i],o=HEROES[w]||BOSSES.find(b=>b.id===w);$('#dP').hidden=!w;if(w)$('#dP').src=pic(w);$('#dlg').style.setProperty('--sc',w==='nihil'?'#b59bff':o?.color||'#fff');$('#dN').textContent=o?.name||'';$('#dT').textContent=t;if(NET.host)NET.send({t:'di',i:D.i})}
function dEnd(){const d=D;D=null;$('#dlg').hidden=true;if(G.on&&G.phase!=='cut')$('#hud').hidden=false;if(G.host)d.done()}
$('#dlg').addEventListener('click',e=>{if(!D||!G.host)return;SND.unlock();SND.play('ui');if(e.target.id==='dS')dEnd();else dNext()});
// ---------- hasil
function result(win){
  $('#hud').hidden=true;const s=G.stage,st=G.stats,B=G.B,tm=G.now-st.t0;let html='';
  if(win){
    const first=S.clear<=s,mx=G.me.max,sc=100-clamp((tm-200)/6,0,30)-clamp((st.taken||0)/mx*22,0,50)+Math.min(16,(st.perf||0)*1.6)-(st.down||0)*14,g=sc>=96?'SS':sc>=84?'S':sc>=66?'A':sc>=45?'B':'C',ord=['C','B','A','S','SS'];
    const xp=Math.round(350*(1+.45*s)*(first?1:.55)),l0=S.lv;S.xp+=xp;while(S.xp>=need(S.lv)&&S.lv<30){S.xp-=need(S.lv);S.lv++}
    if(first&&s===S.clear)S.clear=s+1;const r=RELICS[s],nr=!S.own.includes(r.id);if(nr)S.own.push(r.id);if(!S.best[s]||ord.indexOf(g)>ord.indexOf(S.best[s]))S.best[s]=g;save();SND.play('win');if(S.lv>l0)setTimeout(()=>SND.play('level'),1200);
    html=`<div class="grade" style="--rc:${RANKC[g]}">${g}</div><div class="panel box" style="margin:0"><h2>Hukum ${B.law} kembali</h2><dl><dt>Waktu</dt><dd>${Math.floor(tm/60)} menit ${Math.floor(tm%60)} detik</dd><dt>Kerusakan</dt><dd>${Math.round(st.dmg||0).toLocaleString('id')}</dd><dt>Hindar Sempurna</dt><dd>${st.perf||0}</dd><dt>Luka diterima</dt><dd>${Math.round(st.taken||0)}</dd><dt>Pengalaman</dt><dd>+${xp}</dd><dt>Level</dt><dd>${l0===S.lv?S.lv:`${l0} menjadi ${S.lv}`}</dd>${nr?`<dt>Inti baru</dt><dd>${r.name}</dd>`:''}</dl><div class="row"><button class="btn hot" data-a="ok">${NET.on?'Kembali ke ruang':s<4?'Lanjut':'Selesai'}</button>${S.lv>l0?'<button class="btn" data-a="up">Latih hero</button>':''}</div></div>`;
  }else html=`<div class="panel box"><h2>Kalian tumbang</h2><p>${tip()}</p><div class="row">${G.host?`<button class="btn hot" data-a="re">${G.boss?'Lawan lagi':'Coba lagi'}</button>`:'<p>Menunggu tuan rumah.</p>'}<button class="btn dim" data-a="ok">${NET.on?'Kembali ke ruang':'Ke peta'}</button></div></div>`;
  const out=f=>()=>{if(NET.on&&NET.host)NET.send({t:'lobby'});end();if(NET.on&&!NET.host){lobby();return}f()};
  show('res',html,{ok:out(NET.on?lobby:map),up:()=>{out(()=>{tab='Latih';heroes(NET.on?lobby:map,'Lanjut')})()},re:()=>{if(G.boss)phase('retry');else if(NET.on)hostGo(s);else start(s,[{...mine(),id:0}],0)}});
}
// ---------- HUD
const H={};
function hudInit(){const p=G.me,h=p.H;$('#hud').hidden=false;$('#bossBox').hidden=true;document.documentElement.style.setProperty('--ac',h.color);document.documentElement.style.setProperty('--bc',G.B.color);$('#mePic').src=pic(p.hero);$('#meName').textContent=`${p.name===h.name?h.name:p.name+' / '+h.name}  Lv ${p.lv}`;
  $('#bAtk').innerHTML=svg('atk');$('#bDg').innerHTML=svg('dg');$('#bS1').innerHTML=svg(SI[p.hero][0])+'<b></b>';$('#bS2').innerHTML=svg(SI[p.hero][1])+'<b></b>';$('#bU').innerHTML=svg('ult');
  for(const[i,t]of[['#bAtk','Serang'],['#bDg','Hindar'],['#bS1',h.s1.name],['#bS2',h.s2.name],['#bU',h.ult.name]])$(i).setAttribute('aria-label',t);
  $('#bName').textContent=G.B.name;$('#bLaw').textContent='Hukum '+G.B.law;$('#team').innerHTML=G.players.filter(q=>q!==p).map(q=>`<div>${esc(q.name)}<div class="bar hp"><i></i></div></div>`).join('');for(const k in H)delete H[k]}
const set=(k,v,f)=>{if(H[k]!==v){H[k]=v;f(v)}};
function hud(){const p=G.me;if(!p||$('#hud').hidden)return;
  const r=n=>Math.round(n*200)/200;set('hp',r(p.hp/p.max),v=>{$('#meHp').style.transform=$('#meLag').style.transform=`scaleX(${v})`;$('#meHpT').textContent=`${Math.ceil(p.hp)} / ${p.max}`;$('#meBox .hp').classList.toggle('low',v<.3)});
  const d=$('#dg').children;for(let i=0;i<2;i++)set('d'+i,r(clamp(p.dg-i,0,1)),v=>d[i].style.setProperty('--k',v));set('dgb',r(1-Math.min(1,p.dg)),v=>$('#bDg').style.setProperty('--cd',v));
  for(const k of['s1','s2']){const b=k==='s1'?'#bS1':'#bS2';set(k,r(p.cd[k]/p.cdm[k]),v=>$(b).style.setProperty('--cd',v));set(k+'t',Math.ceil(p.cd[k]),v=>$(b+' b').textContent=v||'')}
  set('u',r(1-p.ult/100),v=>{$('#bU').style.setProperty('--cd',v);$('#bU').classList.toggle('rdy',v<=0)});set('mu',p.mute>0,v=>['#bS1','#bS2','#bU'].forEach(q=>$(q).classList.toggle('mute',v)));
  const b=G.boss;if(b){set('bh',r(Math.max(0,b.hp)/b.max),v=>$('#bHp').style.transform=$('#bLag').style.transform=`scaleX(${v})`);set('bp',b.stag>0?0:r(b.poise/b.poiseM),v=>$('#bPo').style.transform=`scaleX(${v})`)}
  let i=0;for(const q of G.players)if(q!==p){const el=$$('#team i')[i++];el&&set('t'+i,r(q.hp/q.max),v=>el.style.transform=`scaleX(${v})`)}
  set('cb',G.combo>2?G.combo:0,v=>{const c=$('#combo');c.style.opacity=v?1:0;if(v)c.innerHTML=v+' <small>HIT</small>'});
}
const tmp=V(),pool=[];function pop(x,y,z,t,c,cr){tmp.set(x,y,z).project(cam);if(tmp.z>1||Math.abs(tmp.x)>1.1)return;let e=pool.length>26?pool.shift():document.createElement('div');pool.push(e);e.className='pop'+(cr?' cr':'');e.textContent=t;e.style.cssText=`color:${c};transform:translate(${((tmp.x*.5+.5)*innerWidth+rnd(-16,16)).toFixed()}px,${((-tmp.y*.5+.5)*innerHeight).toFixed()}px)`;e.style.animation='none';$('#pops').append(e);e.offsetWidth;e.style.animation='pop .8s both'}
const flash=(id,o,t)=>{const e=$(id);e.getAnimations().forEach(a=>a.cancel());e.animate([{opacity:o},{opacity:0}],{duration:t,easing:'ease-out'})};
let nt;function note(t,s=2){const n=$('#note');n.textContent=t;n.classList.add('on');clearTimeout(nt);nt=setTimeout(()=>n.classList.remove('on'),s*1000)}
const re=(e,c)=>{e.classList.remove(c);e.offsetWidth;e.classList.add(c)};let cf;const canv=(c,t)=>{const e=$('#c');e.className=c;clearTimeout(cf);cf=setTimeout(()=>e.className='',t*1000)};
G.ui={pop:(p,t,c)=>pop(p.x,2.1,p.z,t,c,true),dmg:(e,d,cr,c)=>pop(e.p.x+rnd(-.5,.5),(e.boss?e.act.scale*1.35:1.8)+rnd(.3),e.p.z,Math.round(d),cr?'#ffe27a':'#fff',cr),hurt:k=>{flash('#vig',clamp(.45+k*2,0,1),420);navigator.vibrate?.(40)},perfect:()=>{re($('#perfect'),'on');flash('#lines',.75,650)},impact:()=>{flash('#flash',.8,170);flash('#lines',.9,450)},
  law:s=>{const e=$('#law');e.innerHTML=`<small>Hukum ${G.B.law}</small>${s}`;re(e,'on')},note,dark:(m,d)=>canv(m===1?'hush':'dark',d),ink:d=>canv('ink',d),flip:d=>canv('flip',d),
  revive:k=>{$('#rev').hidden=!k;$('#rev i').style.transform=`scaleX(${k})`},cutin:(h,t)=>{const c=$('#cut');c.hidden=true;c.offsetWidth;c.style.setProperty('--ac',HEROES[h].color);c.querySelector('img').src=pic(h);c.querySelector('b').textContent=t;c.hidden=false;clearTimeout(c.to);c.to=setTimeout(()=>c.hidden=true,950)}};
// ---------- kontrol
const I=G.inp,stick=$('#stick'),knob=stick.firstElementChild;let sId=null,sx=0,sy=0,cId=null,cx=0;
const home=()=>{stick.style.cssText='';knob.style.transform='';I.x=I.z=0};
const press=k=>{SND.unlock();I[k]=.28};const held={};
for(const[id,k]of[['#bAtk','atk'],['#bDg','dodge'],['#bS1','s1'],['#bS2','s2'],['#bU','ult']]){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();press(k);held[k]=e.pointerId;b.classList.add('dn')});const up=()=>{held[k]=null;b.classList.remove('dn')};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up)}
const hudEl=$('#hud');document.addEventListener('pointerdown',e=>{if(!G.on||hudEl.hidden||e.target.closest('button,#scr,#dlg'))return;SND.unlock();if(e.clientX<innerWidth*.5&&sId===null){sId=e.pointerId;sx=clamp(e.clientX,70,innerWidth);sy=clamp(e.clientY,70,innerHeight-70);stick.style.cssText=`left:${sx-64}px;top:${sy-64}px;bottom:auto`}else if(cId===null){cId=e.pointerId;cx=e.clientX}});
document.addEventListener('pointermove',e=>{if(e.pointerId===sId){let x=(e.clientX-sx)/54,y=(e.clientY-sy)/54;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}I.x=x;I.z=y;knob.style.transform=`translate(${x*46}px,${y*46}px)`}else if(e.pointerId===cId){CAM.yaw-=(e.clientX-cx)*.007;CAM.man=1.6;cx=e.clientX}});
for(const t of['pointerup','pointercancel'])document.addEventListener(t,e=>{if(e.pointerId===sId){sId=null;home()}if(e.pointerId===cId)cId=null});
document.addEventListener('contextmenu',e=>e.preventDefault());
const keys={},KM={j:'atk',' ':'dodge',k:'s1',l:'s2',i:'ult'};addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k=e.key.toLowerCase();if(!keys[k]&&KM[k])press(KM[k]);keys[k]=1;if(k==='escape'&&G.on)pause();if(k===' '&&G.on)e.preventDefault()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=0);
function keyInput(){if(held.atk!=null||keys.j)I.atk=Math.max(I.atk,.12);const x=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),z=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);if(x||z){const l=Math.hypot(x,z);I.x=x/l;I.z=z/l;I.kb=1}else if(I.kb){I.x=I.z=0;I.kb=0}}
let paused=false;function pause(){if(!G.on||screen||D)return;paused=!NET.on;show('',`<div class="panel box"><h2>Jeda</h2>${NET.on?'<p>Pertarungan mabar tetap berjalan.</p>':''}<div class="row"><button class="btn hot" data-a="go">Lanjut</button><button class="btn" data-a="set">Pengaturan</button><button class="btn dim" data-a="quit">Keluar dari markas</button></div></div>`,{go:()=>{paused=false;hide()},set:()=>settings(()=>{paused=false;hide()}),quit:()=>{paused=false;run++;if(D){D=null;$('#dlg').hidden=true}end();if(NET.on)leave();else map()}})}
$('#bPause').addEventListener('click',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden){if(G.on&&!NET.on&&!screen&&!D)pause();SND.ctx?.suspend()}else SND.ctx?.resume()});
// ================= MABAR LOKAL
let peers={},scan=0;const isApp=['127.0.0.1','localhost'].includes(location.hostname),wsHere=`ws://${location.host}/ws`;
async function lanInfo(go){try{const r=await fetch('/lan'+(go?'?scan=1':''),{cache:'no-store'});if(!r.ok||!/json/.test(r.headers.get('content-type')||''))return null;return await r.json()}catch{return null}}
async function lan(){diorama('line');const L=await lanInfo();
  if(!L){show('',`<div class="panel box"><h2>Mabar lokal</h2><p>Mabar tanpa internet berjalan di versi aplikasi Android (APK). Pasang APK di satu HP saja sebagai tuan rumah. Teman cukup terhubung ke hotspot atau WiFi yang sama, lalu membuka aplikasinya atau alamat yang muncul di browser.</p><div class="row"><button class="btn" data-a="b">Kembali</button></div></div>`,{b:title});return}
  show('',`<div class="panel box"><h2>Mabar lokal</h2><p>Hubungkan semua HP ke hotspot atau WiFi yang sama. Tidak perlu internet.</p><div class="row">${isApp?'<button class="btn hot" data-a="host">Jadi tuan rumah</button><button class="btn" data-a="join">Gabung</button>':'<button class="btn hot" data-a="here">Gabung ke tuan rumah ini</button>'}</div><p id="er"></p><div class="row"><button class="btn dim s" data-a="b">Kembali</button></div></div>`,
  {b:title,host:()=>conn(wsHere+'?host=1'),here:()=>conn(wsHere),join:find})}
async function find(){const my=++scan;show('',`<div class="panel box"><h2>Gabung</h2><div id="fl"><p>Mencari tuan rumah...</p></div><label>Atau ketik alamat tuan rumah<input id="ip" type="text" inputmode="decimal" placeholder="192.168.43.1"></label><p id="er"></p><div class="row"><button class="btn hot" data-a="ip">Gabung</button><button class="btn dim" data-a="b">Kembali</button></div></div>`,{b:()=>{scan++;lan()},ip:()=>{const v=$('#ip').value.trim().replace(/^https?:\/\//,'').replace(/[:/].*$/,'');if(v){scan++;conn(`ws://${v}:8765/ws`)}},to:ip=>{scan++;conn(`ws://${ip}:8765/ws`)}});
  while(my===scan&&$('#fl')){const L=await lanInfo(true);if(my!==scan||!$('#fl'))return;$('#fl').innerHTML=L?.hosts?.length?L.hosts.map(h=>`<button class="rl" data-a="to:${esc(h)}"><b>Ruang di ${esc(h)}</b>Ketuk untuk bergabung</button>`).join(''):'<p>Belum ada tuan rumah. Pastikan teman sudah menekan "Jadi tuan rumah".</p>';await new Promise(r=>setTimeout(r,1500))}}
async function conn(u){const e=$('#er');if(e)e.textContent='Menyambung...';try{await NET.join(u);peers={};sendMe();lobby()}catch(x){const q=$('#er');if(q)q.textContent='Gagal: '+x.message+'. Periksa WiFi atau alamatnya.'}}
const sendMe=()=>{peers[NET.id]={...mine(),id:NET.id,clear:S.clear};NET.send({t:'me',p:peers[NET.id]})};
function leave(){NET.leave();peers={};title()}
async function lobby(){diorama('line');const L=NET.host?await lanInfo():null;if(!NET.on)return title();const ps=Object.values(peers).sort((a,b)=>a.id-b.id);
  show('',`<div class="panel box"><div class="top"><h2>Ruang mabar</h2><button class="btn dim s" data-a="out">Keluar</button></div>${L?.ips?.length?`<p>Teman membuka <b>http://${esc(L.ips[0])}:8765</b> di browser, atau menekan Gabung di aplikasi.</p>`:''}${ps.map(p=>`<div class="pl" style="--hc:${HEROES[p.hero]?.color}"><img src="${pic(HEROES[p.hero]?p.hero:'agoun')}" alt=""><b>${esc(p.name)}</b><span>${HEROES[p.hero]?.name}, Lv ${+p.lv}</span></div>`).join('')}<div class="row"><button class="btn" data-a="hero">Ganti hero</button>${NET.host?'<button class="btn hot" data-a="map">Pilih markas</button>':''}</div>${NET.host?'':'<p style="margin-top:10px">Menunggu tuan rumah memulai.</p>'}</div>`,
  {out:leave,hero:()=>heroes(()=>{sendMe();lobby()},'Kembali ke ruang'),map:()=>show('map',`<div class="top"><button class="btn dim s" data-a="b">Kembali</button><h2>Pilih markas</h2><span>${ps.length} pemain</span></div><div class="maps">${maps(Math.min(4,S.clear))}</div>`,{b:lobby,go:i=>hostGo(+i)})})}
function hostGo(s){const r=Object.values(peers).slice(0,4);NET.send({t:'go',s,r});start(s,r,NET.id)}
const okP=p=>p&&HEROES[p.hero]&&p.pts&&isFinite(p.lv);const inMenu=()=>!G.on&&(scr.querySelector('.pl')||screen==='map');
NET.h={
  me:(o,f)=>{if(!okP(o.p))return;const isNew=!peers[f];peers[f]={...o.p,id:f,name:String(o.p.name).slice(0,14),lv:clamp(+o.p.lv,1,30)};if(isNew)NET.send({t:'me',p:peers[NET.id]});if(inMenu())lobby()},
  join:()=>sendMe(),left:(id,host)=>{delete peers[id];if(host){note('Tuan rumah keluar');run++;if(G.on)end();D=null;$('#dlg').hidden=true;leave();return}const p=G.players.find(q=>q.id===id);if(p){p.dispose();G.players=G.players.filter(q=>q!==p)}if(inMenu())lobby()},
  closed:()=>{run++;if(G.on)end();D=null;$('#dlg').hidden=true;peers={};title()},
  go:(o,f)=>{if(!o.r?.every(okP)||!BOSSES[o.s]||!o.r.some(p=>p.id===NET.id))return;if(G.on)end();D=null;$('#dlg').hidden=true;queue=[];busy=true;start(o.s,o.r,NET.id).then(()=>{busy=false;const q=queue;queue=[];for(const[x,y]of q)NET.h[x.t]?.(x,y)})},
  ph:o=>onPhase(o.n),di:o=>{if(D&&D.i!==o.i){D.i=clamp(o.i,0,D.lines.length-1);dShow()}},lobby:()=>{if(G.on)end();D=null;$('#dlg').hidden=true;$('#hud').hidden=true;lobby()},
  p:(o,f)=>{const p=G.players.find(q=>q.id===f);if(!p||p.local)return;Object.assign(p.net,{x:o.x,z:o.z,y:o.y,a:o.a});p.hp=o.h;p.max=o.m;p.phase=o.f},
  an:(o,f)=>{const p=G.players.find(q=>q.id===f);if(p&&!p.local)p.act.play(o.n,o.o)},cast:(o,f)=>{const p=G.players.find(q=>q.id===f);if(p&&!p.local){p.yaw=o.a.y??p.yaw;try{cast(p,o.n,o.a)}catch(e){console.warn(e)}}},
  hit:o=>{if(NET.host)applyHit(o)},hz:o=>addHz(o.h),ev:o=>EV[o.n]?.(o.a),ea:o=>{const e=G.enemies.find(q=>q.id===o.i);if(e&&!e.dying)e.act.play(o.n,o.o)},
  e:o=>{for(const[i,x,z,a,h,y,po]of o.l){const e=G.enemies.find(q=>q.id===i);if(!e||e.dying)continue;e.net={x,z,a};e.p.y=y;if(h<e.hp)e.act.flash=Math.max(e.act.flash,.5);e.hp=h;e.poise=po;if(e.stag>0)e.stag=Math.max(0,e.stag-.07)}}
};
let busy=false,queue=[];for(const k of['ph','hz','ev','ea','e','p','an','cast','di']){const f=NET.h[k];NET.h[k]=(o,i)=>{if(busy)queue.push([o,i]);else if(G.on||k==='di')f(o,i)}}
// ================= PUTARAN UTAMA
let last=performance.now(),acc=0;
const GATE=V(0,0,0);
function tick(dt){keyInput();step(dt);if(!G.on)return;director();const p=G.me;
  if(G.phase==='cut'||(G.phase==='talk'&&G.step==='boss'))cutCam(dt);else{CAM.mode='play';const t=G.boss&&!G.boss.dying?G.boss:p.target(13);CAM.update(dt*(G.slow>0?.6:1),p.p,t?t.p:G.phase==='walk'&&GATE,t&&t.boss)}FX.update(G.dt,p.p);hud()}
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.1,(now-last)/1000);last=now;if(globalThis.__g.hold)return;if(!document.hidden)adapt(dt*1000);
  if(G.on){if(!paused)tick(dt)}else if(stand.length){for(const a of stand)a.update(dt);menuCam(now/1000);FX.update(dt,V(0,0,0))}
  renderWorld(paused?0:G.on?G.dt:dt);
}
// tombol kembali Android: true = sudah ditangani di game
globalThis.__back=()=>{if(G.on&&!screen&&!scr.innerHTML){if(!D)pause();return true}const b=scr.querySelector('[data-a=back],[data-a=b],[data-a=out]')||(!scr.querySelector('.men,.grade')&&scr.querySelector('[data-a=ok]'));if(b){b.click();return true}return !!G.on};
globalThis.G=G;globalThis.__g={S,save,start,phase,mine,CAM,cam,title,map,heroes,lan,NET,SND,cast,ev,tick,hostGo,conn,draw:()=>renderWorld(0),R:()=>R};
(async()=>{
  init($('#c'));Object.assign(SND.vol,S.vol);addEventListener('pointerdown',()=>SND.unlock(),{capture:true});
  let n=0;const list=['anims',...ORDER,'arena_'+BOSSES[Math.min(4,S.clear)].id],tick=()=>{$('#ldB').style.transform=`scaleX(${++n/list.length})`};$('#ldB').style.transform='scaleX(0)';$('#ldT').textContent=tip();
  await Promise.all([loadAnims().then(tick),...list.slice(1).map(x=>load(`assets/${x}.glb`).then(tick))]);SND.fetch().then(()=>{if(SND.ctx){const c=SND.ctx;SND.ctx=null;c.close?.();SND.unlock()}});
  requestAnimationFrame(frame);title();
  for(const b of[...BOSSES.map(b=>b.id),'penjaga'])load(`assets/${b}.glb`); // siapkan musuh di latar
})().catch(e=>{$('#ldT').textContent='Gagal memuat: '+e.message;console.error(e)});
