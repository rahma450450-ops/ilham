// Uji mabar: server Java yang sama dengan APK, tuan rumah + teman dalam satu dunia.
// node test/mabar.js <folder class Java> [nomor bos 0-3]
const {chromium}=require('playwright'),{spawn}=require('child_process'),path=require('path'),fs=require('fs'),os=require('os');
const R=path.join(__dirname,'..'),cls=process.argv[2],B=+(process.argv[3]||0),ip=Object.values(os.networkInterfaces()).flat().find(a=>a.family==='IPv4'&&!a.internal)?.address||'127.0.0.1';
let fail=0;const ok=(c,m)=>{console.log(c?'OK   ':'GAGAL',m);if(!c)fail=1},tidur=t=>new Promise(r=>setTimeout(r,t));
(async()=>{const srv=spawn('java',['-cp',cls,'id.hukum5.Server',path.join(R,'game')]);await new Promise(r=>srv.stdout.once('data',r));
  const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/proxy/i.test(k))),b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server'],env});
  try{
    const buka=async(u,h)=>{const p=await(await b.newContext({viewport:{width:640,height:290}})).newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>ok(0,e.stack.slice(0,400)));p.on('console',m=>{if(m.type()==='warning'&&/^\w{1,2} /.test(m.text()))ok(0,m.text())});await p.goto(u);await p.waitForFunction(()=>document.querySelector('#scr').className==='title',null,{timeout:25000});await p.evaluate(h=>{const S=__g.S;__g.hold=1;S.party=[h,...S.party.filter(x=>x!==h)].slice(0,4);S.seen=['r1','r2','r3','r4','r5','tip','b0','b1','b2','b3'];S.wp=[0,1,2,3,4,5];S.lv=10;S.name=h;S.started=1},h);await p.evaluate(fs.readFileSync(__dirname+'/bot.js','utf8'));return p};
    const[A,C]=await Promise.all([buka('http://127.0.0.1:8765/','agoun'),buka(`http://${ip}:8765/`,'snc')]);
    await C.click('[data-a=lan]');await C.click('[data-a=here]');await C.waitForFunction(()=>/Gagal/.test(document.querySelector('#er')?.textContent));ok(1,'teman ditolak saat dunia belum dibuka');
    await A.click('[data-a=lan]');await A.click('[data-a=host]');await A.waitForFunction(()=>__g.NET.on&&G.play);await C.click('[data-a=here]');
    await Promise.all([A,C].map(p=>p.waitForFunction(()=>G.pl.length===2)));ok(1,'dua petarung berada di dunia yang sama');
    // waktu nyata dipercepat: tiap 16 ms maju 2 langkah tanpa menggambar
    for(const p of[A,C])await p.evaluate(()=>{G.noDraw=1;setInterval(()=>{for(let i=0;i<2;i++){if(globalThis.jalan)bot(1/40);__g.step(1/40)}},16)});
    await A.evaluate(()=>{const c=__g.CAMPS.find(c=>!c.raja);__g.warpTo(c.x+6,c.z+5)});const px=await A.evaluate(()=>[G.me.p.x,G.me.p.z]);await C.evaluate(([x,z])=>__g.warpTo(x+2,z+2),px);await tidur(1500);
    const st=p=>p.evaluate(()=>({h:Math.round(G.mobs.reduce((s,m)=>s+Math.max(0,m.hp),0)),n:G.mobs.filter(m=>!m.dead).length,t:G.pl.map(p=>[p.nid,+p.p.x.toFixed(1),+p.p.z.toFixed(1)]),b:G.boss&&{i:G.boss.i,st:G.boss.st,hp:Math.round(G.boss.hp),d:G.boss.dying},S:G.prog.done.length,done:__g.S.done.length}));
    let a=await st(A),c=await st(C);ok(a.n>2&&a.n===c.n,`monster sama di dua HP: ${a.n} dan ${c.n}`);const t=a.t.find(q=>q[0]!==a.t[0][0]),u=c.t[0];ok(Math.hypot(t[1]-u[1],t[2]-u[2])<2,'posisi teman tersinkron');
    const h0=a.h;await C.evaluate(()=>{jalan=1});await tidur(7000);a=await st(A);c=await st(C);ok(a.h<h0,`pukulan teman melukai monster di tuan rumah: ${h0} ke ${a.h}`);ok(Math.abs(a.n-c.n)<=1,`setelah teman menyerang: ${a.n} dan ${c.n} monster`);await C.evaluate(()=>{jalan=0;__g.IN.x=__g.IN.y=0});
    for(const p of[A,C])await p.evaluate(B=>{const h=G.bosses[B].home,l=Math.hypot(h.x,h.z);__g.warpTo(h.x*(1-45/l),h.z*(1-45/l));__g.PT.forEach(q=>q.hp=q.mhp);__g.S.lv=24},B);await tidur(800);await A.evaluate(()=>__g.interact(__g.near()));await tidur(4200);
    a=await st(A);c=await st(C);ok(a.b&&c.b&&a.b.i===B&&c.b.i===B,'bos muncul di dua HP');for(const p of[A,C])await p.evaluate(()=>{jalan=1;setInterval(()=>{G.me.hp=Math.max(G.me.hp,G.me.mhp*.6);for(const q of __g.PT)q.hp=Math.max(q.hp,q.mhp*.6)},200)});
    let beda=0;for(const t0=Date.now();Date.now()-t0<24000;){await tidur(700);[a,c]=await Promise.all([st(A),st(C)]);if(a.b&&c.b)beda=Math.max(beda,Math.abs(a.b.hp-c.b.hp));if(!a.b&&!c.b)break;if(Date.now()-t0>9000)await A.evaluate(()=>{const b=G.boss;if(b&&b.hp>b.mhp*.05&&b.st==='fight')b.hp-=b.mhp*.08})}
    ok(!a.b&&!c.b&&a.S===1&&c.S===1,`bos tumbang di dua HP, beda nyawa terbesar ${beda}`);
    await A.close();await C.waitForFunction(()=>document.querySelector('#scr').className==='title');ok(1,'teman kembali ke menu saat tuan rumah keluar');
  }catch(e){ok(0,e.message.slice(0,500))}finally{await b.close();srv.kill()}process.exit(fail)})();
