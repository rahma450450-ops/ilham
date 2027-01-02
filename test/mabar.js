// Uji mabar: jalankan server Java, lalu tuan rumah + teman (bot) memainkan satu stage.
// node test/mabar.js <folder class Java> [stage] [folder potret atau -] [jumlah pemain 2-4]
// Lebih dari 2 pemain: pemain terakhir keluar di tengah pertarungan bos, sisanya harus tetap lanjut.
const {chromium}=require('playwright'),{spawn}=require('child_process'),path=require('path'),fs=require('fs'),os=require('os');
const R=path.join(__dirname,'..'),cls=process.argv[2],stage=+(process.argv[3]||0),pic=process.argv[4]==='-'?'':process.argv[4],N=+(process.argv[5]||2);
const ip=Object.values(os.networkInterfaces()).flat().find(a=>a.family==='IPv4'&&!a.internal)?.address||'127.0.0.1';
(async()=>{const srv=spawn('java',['-cp',cls,'id.hukum5.Server',path.join(R,'game')]);await new Promise(r=>srv.stdout.once('data',r));
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server'],env:Object.fromEntries(Object.entries(process.env).filter(([k])=>!/proxy/i.test(k)))});let fail=0;const ok=(c,m)=>{console.log(c?'OK   ':'GAGAL',m);if(!c)fail=1};
  try{
    const open=async(u,h)=>{const p=await(await b.newContext({viewport:{width:640,height:300}})).newPage();p.on('pageerror',e=>{console.log('ERR',e.stack.slice(0,400));fail=1});await p.goto(u);await p.waitForSelector('.title',{timeout:60000});await p.evaluate(h=>{__g.S.hero=h;__g.S.lv=4;__g.S.clear=5;__g.hold=true},h);return p};
    const P=await Promise.all([open('http://127.0.0.1:8765/','agoun'),...['snc','bigbom','ghost'].slice(0,N-1).map(h=>open(`http://${ip}:8765/`,h))]),[A,B]=P;
    await B.evaluate(()=>__g.lan());await B.click('[data-a=here]');await B.waitForFunction(()=>/Gagal/.test(document.querySelector('#er')?.textContent));ok(true,'teman ditolak saat ruang belum dibuka');
    await A.evaluate(()=>__g.lan());await A.click('[data-a=host]');await A.waitForSelector('.pl');const scan=await B.evaluate(()=>fetch('/lan?scan=1').then(r=>r.json()));ok(scan.ips.includes(ip),'alamat tuan rumah '+scan.ips);
    await B.click('[data-a=here]');for(const p of P.slice(2)){await p.evaluate(()=>__g.lan());await p.click('[data-a=here]')}for(const p of P)await p.waitForFunction(n=>document.querySelectorAll('.pl').length===n,N,{timeout:8000});ok(true,N+' pemain terlihat di semua ruang');if(pic)await A.screenshot({path:pic+'/net0.png'});
    await A.click('[data-a=map]');await A.click(`[data-a="go:${stage}"]`);const bot=fs.readFileSync(path.join(__dirname,'bot.js'),'utf8');
    await Promise.all(P.map(p=>p.waitForFunction(()=>G.on&&G.phase==='talk',null,{timeout:60000})));for(const p of P){await p.evaluate(bot);await p.evaluate(()=>{G.bot=bot(.85);globalThis.iv=setInterval(()=>{const d=document.querySelector('#dS');if(!d.hidden&&!document.querySelector('#dlg').hidden)d.click();for(let i=0;i<3&&G.on;i++)__g.tick(1/60)},16)})}
    const st=p=>p.evaluate(()=>({step:G.step,ph:G.phase,pl:G.players.map(p=>[+p.p.x.toFixed(1),+p.p.z.toFixed(1),p.hp]),e:G.enemies.filter(e=>!e.dying).map(e=>[+e.p.x.toFixed(1),+e.p.z.toFixed(1),Math.round(e.hp)]),res:document.querySelector('.res')?.innerText.slice(0,30)}));
    let n=0,drift=0,seen=0;for(const t0=Date.now();Date.now()-t0<75000;){await new Promise(r=>setTimeout(r,2500));const[a,c]=await Promise.all([st(A),st(B)]);if(a.pl.length>1&&c.pl.length>1&&a.step===c.step){drift=Math.max(drift,Math.hypot(a.pl[0][0]-c.pl[0][0],a.pl[0][1]-c.pl[0][1]));seen++}if(n++%3===0)console.log(JSON.stringify([a.step,a.pl,a.e.slice(0,2)]),JSON.stringify([c.step,c.pl,c.e.slice(0,2)]));
      if(N>2&&a.step==='bf'&&P.length===N){await P.pop().close();await new Promise(r=>setTimeout(r,600));const q=await st(A);ok(q.pl.length===N-1,'satu teman keluar, sisa '+q.pl.length+' pemain lanjut')}
      if(pic&&a.step==='bf'){await B.evaluate(()=>__g.draw());await B.screenshot({path:pic+'/net1.png'})}if(a.res&&c.res){ok(/kembali|tumbang/.test(a.res)&&(/kembali/.test(a.res)===/kembali/.test(c.res)),'hasil sama di HP tuan rumah dan teman: '+a.res.replace(/\n/g,' '));break}}
    ok(seen>3,'kemajuan stage sinkron');console.log('selisih posisi terbesar',drift.toFixed(1),'m (3x kecepatan)');
    await A.evaluate(()=>document.querySelector('[data-a=ok]').click());await B.waitForSelector('.pl',{timeout:8000});ok(true,'teman kembali ke ruang');await A.close();await B.waitForSelector('.title',{timeout:8000});ok(true,'teman kembali ke menu saat tuan rumah keluar');
  }catch(e){console.log('GAGAL',e.message.slice(0,500));fail=1}finally{await b.close();srv.kill()}process.exit(fail)})();
