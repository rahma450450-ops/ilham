Object.assign(SH,{
 titleG:{d:6,th:'pur',bg:'explosion',act:{G:{an:[[K+'Melee_Unarmed_Idle',0,.8]],ang:1,fist:()=>1}},cam:orbit('G','chest',{a:[-.45,-.25],d:[2.0,1.6],h:[-.3,-.15],f:34,o:[0,.18,0]}),wind:[2,3,-2]},
 titleF:{d:6,th:'red',act:{F:{an:[[KL+'Melee_2H_Idle',0]],kat:'r',lock:1,roar:(u,t)=>.35+.3*Math.sin(t*9)}},cam:orbit('F','chest',{a:[.4,.2],d:[2.8,2.3],h:[-.5,-.3],f:38,o:[0,.2,0]}),wind:[-2,3,-2]},
 teaser:{d:2.7,th:'dark',bg:'blackvoid',bk:.05,key:.08,amb:.05,rk:0,gr:0,act:{F:{an:[[Q+'Idle_Loop',0,.8]],lock:1,hy:.1,eye:1.5,roar:(u,t)=>.5*ss((t-2)/.4)}},cam:orbit('F','head',{a:[.04,-.03],d:[2.7,2.2],h:-.05,f:34,o:[0,-.08,0]}),shake:.01},
 cosmos:{d:7.5,th:'pur',bg:'cosmos',fog:[9,40],act:{},cam:fixc([-5,1.2,9],[0,2.6,-4],[4,2.4,3],[-2,3.2,-9],[50,42],[.08,-.05]),shake:.02},
 gate:{d:6.5,th:'red',bg:'gate',act:{},cam:fixc([0,.6,8],[0,3.4,-8],[0,1.4,2.5],[0,3.6,-12],[56,46]),shake:.05},
 redsky:{d:4,th:'red',bg:'redvoid',act:{F:{an:[[K+'Ranged_Magic_Raise',0,.03,.6,0]],kat:'r',ks:2.6,roar:()=>.8,p:()=>[0,0,-4]}},cam:fixc([-2.5,.4,5],[0,1,-4],[1.5,.7,3.2],[0,3.0,-4],[48,54],[.06,-.05]),shake:.04,wind:[1,6,-1]},
});
