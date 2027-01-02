// Bot uji: dipasang ke G.bot. `skill` = peluang melihat bahaya (0..1).
(()=>{let seen=0,roll=1;globalThis.bot=skill=>(me,I)=>{
  const t=me.target(60);I.x=I.z=0;  if(!t&&G.phase!=='walk'){I.atk=0;return}
  const q=t?t.p:{x:0,z:me.p.z>24&&Math.abs(me.p.x)>1.5?28:0},dx=q.x-me.p.x,dz=q.z-me.p.z,d=Math.hypot(dx,dz)||1,cy=globalThis.__g.CAM.yaw,c=Math.cos(cy),s=Math.sin(cy);
  const go=(x,z)=>{I.x=x*c-z*s;I.z=x*s+z*c};
  if(!t){go(dx/d,dz/d);return}
  const bad=G.danger(me.p,.28);if(bad&&!seen){roll=Math.random();seen=1}if(!bad)seen=0;
  if(bad&&roll<skill){go(-dz/d,dx/d);I.dodge=.2;return}
  const reach=t.boss?2.6:1.7;if(d>reach)go(dx/d,dz/d);else I.atk=.2;
  if(d<5){if(me.ult>=100)I.ult=.2;else if(me.cd.s1<=0)I.s1=.2;else if(me.cd.s2<=0)I.s2=.2}
}})();
