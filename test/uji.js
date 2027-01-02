// Uji satu pemain. node test/uji.js dunia | node test/uji.js bos 0..4   (jalankan sejajar bila perlu)
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),R=path.join(__dirname,'../game'),[,,mode='dunia',no='0']=process.argv;
const mt={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2','.mp3':'audio/mpeg'};let fail=0;const ok=(c,m)=>{console.log(c?'OK   ':'GAGAL',m);if(!c)fail=1};
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0],f=u==='/'?'/index.html':u;fs.readFile(path.join(R,f),(e,b)=>{r.writeHead(e?404:200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});r.end(b)})}).listen(0,async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:640,height:290},hasTouch:true});
  p.setDefaultTimeout(8000);p.on('pageerror',e=>ok(0,e.stack.slice(0,400)));p.on('console',m=>{if(m.type()==='error'&&!/favicon/.test(m.text()+m.location().url)||m.type()==='warning'&&/THREE|shader/i.test(m.text()))ok(0,m.text().slice(0,300)+' '+m.location().url)});
  const buka=async()=>{await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForFunction(()=>document.querySelector('#scr').className==='title',null,{timeout:25000});await p.evaluate(()=>{__g.hold=1});await p.evaluate(fs.readFileSync(__dirname+'/bot.js','utf8'))};
  try{await buka();
    if(mode==='dunia'){
      await p.click('[data-a=new]');await p.waitForSelector('#oS');ok(await p.evaluate(()=>{maju(3,null,0);return !!__g.CAM.cut}),'pembuka lima Penguasa berjalan');await p.click('#oS');
      ok(await p.evaluate(()=>{for(let i=0;i<20&&__g.D;i++)__g.dEnd();return !document.querySelector('#hud').hidden}),'cerita selesai, kendali aktif');
      ok(await p.evaluate(()=>{const w=__g.WP[1];G.me.p.set(w.x+2,0,w.z+2);maju(.3,null,0);const n=__g.near();__g.interact(n);return n?.k==='light'&&__g.S.wp.includes(1)}),'titik teleport menyala');
      ok(await p.evaluate(()=>{__g.warpTo(__g.WP[0].x+3,__g.WP[0].z+3);maju(.3,null,0);return Math.hypot(G.me.p.x-__g.WP[0].x,G.me.p.z-__g.WP[0].z)<8}),'berpindah lewat teleport');
      const c=await p.evaluate(async()=>{const S=__g.S;S.lv=12;const ids=[];for(const i of[1,2]){__g.swap(i);await new Promise(r=>setTimeout(r,500));ids.push(G.me.id);maju(1.2,null,0)}const C=__g.CAMPS.find(c=>!c.raja);__g.warpTo(C.x+6,C.z+5);maju(.4,null,0);const n0=G.mobs.length,x0=S.xp+S.lv*1e4,win=maju(150,()=>C.clear);return{ids,n0,win,naik:S.xp+S.lv*1e4>x0,i:C.i}});
      ok(c.ids[0]!==c.ids[1],'ganti petarung: '+c.ids);ok(c.n0>2&&c.win,`kemah berisi ${c.n0} monster dibersihkan`);ok(c.naik,'pengalaman bertambah');
      ok(await p.evaluate(i=>{const h=__g.CH.find(h=>h.camp&&h.camp.i===i);G.me.p.set(h.x+1,0,h.z+1);maju(.3,null,0);const n=__g.near();__g.interact(n);return n?.k==='chest'&&h.op===1},c.i),'peti kemah terbuka');
      ok(await p.evaluate(()=>{G.me.p.y+=40;G.me.air=2;maju(.2,null,0);const y=G.me.p.y;maju(6,()=>G.me.air===0,0);return y>G.me.p.y}),'jatuh dari ketinggian lalu mendarat');
      ok(await p.evaluate(()=>{const C=__g.CAMPS.find(c=>c.raja);__g.warpTo(C.x+5,C.z+5);__g.PT.forEach((q,i)=>{q.hp=i===__g.S.cur?q.hp:0});maju(.3,null,0);G.me.hurt(1e6,{kb:3,x:C.x,z:C.z});const t=G.me.dead||__g.S.cur;maju(1,null,0);return !!t}),'tumbang saat seluruh tim habis');
      await p.waitForTimeout(3200);ok(await p.evaluate(()=>{maju(6,()=>!G.me.dead,0);return !G.me.dead&&!document.querySelector('#hud').hidden}),'bangkit kembali');
      for(const n of['Tim','Latih','Inti','Unsur','Atur'])await p.evaluate(n=>__g.menu(n),n);ok(await p.evaluate(()=>{__g.map();const s=document.querySelector('#scr').className;globalThis.__back?.();return /map/.test(s)}),'menu dan peta terbuka');
      const wp=await p.evaluate(()=>__g.S.wp.length);await buka();ok(await p.evaluate(n=>__g.S.wp.length===n&&__g.S.started,wp),'kemajuan tersimpan setelah dimuat ulang');
    }else{const B=+no;
      await p.evaluate(async B=>{const S=__g.S;S.started=1;S.wp=[0,1,2,3,4,5];S.done=B===4?[0,1,2,3]:[];S.seen=['r1','r2','r3','r4','r5','tip','b'+B];S.lv=14+B*3;for(const k in S.stats)S.stats[k]=9;await __g.play();const h=G.bosses[B].home,l=Math.hypot(h.x,h.z);__g.warpTo(h.x*(1-45/l),h.z*(1-45/l));maju(.5,null,0);__g.interact(__g.near())},B);
      const r=await p.evaluate(()=>{const b=G.boss,seri=new Set;let stun=0,ph=0;const t0=G.t,mati=maju(420,()=>{if(b.act)seri.add(b.act.n);if(b.st==='stun')stun=1;ph=Math.max(ph,b.ph);if(G.me.dead)for(const q of __g.PT)q.hp=q.mhp;return b.dying});return{nama:b.d.id,n:seri.size,stun,ph,mati,t:Math.round(G.t-t0)}});
      ok(r.mati,`${r.nama} tumbang dalam ${r.t} detik permainan`);ok(r.n>=5,`${r.nama} memakai ${r.n} serangan berbeda`);ok(r.ph===2,'tiga fase terlewati');ok(r.stun,'bos sempat goyah, EKSEKUSI tersedia');
      ok(await p.evaluate(B=>{maju(9,()=>__g.D,0);for(let i=0;i<20&&__g.D;i++)__g.dEnd();return __g.S.done.includes(B)&&JSON.parse(localStorage.hukum6).done.includes(B)},B),'Hukum kembali dan tersimpan');
    }}catch(e){ok(0,e.message.slice(0,500))}
  await b.close();srv.close();process.exit(fail)});
