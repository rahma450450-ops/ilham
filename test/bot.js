// Bot uji, dijalankan di dalam halaman: mendekati musuh terdekat lalu menyerang, kadang menghindar.
globalThis.bot=dt=>{const g=globalThis.__g,G=globalThis.G,m=G.me,b=G.boss,I=g.IN;I.x=I.y=0;if(m.step||m.dead)return;let p,r;
  if(b){if(!b.awake)return;if(g.canExec())return g.exec();const t=b.hitPts().sort((a,q)=>Math.hypot(a.p.x-m.p.x,a.p.z-m.p.z)-Math.hypot(q.p.x-m.p.x,q.p.z-m.p.z)).find(t=>t.p.y-t.r<m.p.y+4);p=t?t.p:b.corePos();r=t?t.r:2}
  else{const t=G.mobs.filter(q=>!q.dead).sort((a,q)=>a.p.distanceTo(m.p)-q.p.distanceTo(m.p))[0];if(!t)return;p=t.p;r=t.rad}
  const x=p.x-m.p.x,z=p.z-m.p.z,l=Math.hypot(x,z)||1,d=l-r,c=Math.cos(g.CAM.yaw),s=Math.sin(g.CAM.yaw);if(d>1.4){I.x=(x*c-z*s)/l;I.y=(x*s+z*c)/l}
  if((bot.t=(bot.t||0)+dt)<.22)return;bot.t=0;const q=Math.random();if(b?.act&&q<.25)m.roll();else if(d<3){if(m.en>=100)m.skill('q');else if(!(m.cd[m.id]>0))m.skill('e');else if(q<.4)m.heavy();else m.attack();if(Math.random()<.04)g.swap(Math.random()*4|0)}};
// maju s detik tanpa menggambar; berhenti bila f() benar
globalThis.maju=(s,f,pakaiBot=1)=>{G.noDraw=1;for(let t=0;t<s;t+=1/30){if(pakaiBot)bot(1/30);__g.step(1/30);if(f?.())return true}return false};
