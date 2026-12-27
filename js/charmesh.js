// Pembuat model karakter anime: kerangka, badan, pakaian, rambut, wajah (atlas + shader).
"use strict";
const BN=['hips','spine','chest','neck','head','clavL','armL','foreL','handL','clavR','armR','foreR','handR','thighL','shinL','footL','thighR','shinR','footR','fingL','fing2L','fingR','fing2R','hair1','hair2'];
const BI=Object.fromEntries(BN.map((n,i)=>[n,i])), NB=BN.length, NM=19;
const BPAR=[-1,0,1,2,3,2,5,6,7,2,9,10,11,0,13,14,0,16,17,8,19,12,21,4,23];
const PAL={skin:0,hair:1,hair2:2,shirt:3,trim:4,pants:5,shoe:6,sock:7,tie:8,dark:9,badge:10,bag:11,metal:12,ribbon:13,prop:14,toga:15,face:16,white:17};
const BIND_A=50*Math.PI/180; // lengan dimodelkan pose-A supaya bahu tidak terlipat

function boneOffsets(b){
  const o=[[0,.93,0],[0,.09,0],[0,.15,0],[0,.21,0],[0,.07,0],[.02,.158,0],[b.sh-.02,0,0],[.26,0,0],[.24,0,0],[-.02,.158,0],[-(b.sh-.02),0,0],[-.26,0,0],[-.24,0,0],
    [.085*b.hipw,-.04,0],[0,-.42,0],[0,-.40,0],[-.085*b.hipw,-.04,0],[0,-.42,0],[0,-.40,0],[.085,-.004,0],[.034,0,0],[-.085,-.004,0],[-.034,0,0],[0,.13,-.085],[0,-.15,0]];
  return o;
}
// ---------- pembangun geometri ----------
let LODQ=0; // 1 = versi ringan untuk jarak jauh
class GB{
  constructor(){this.p=[];this.i=[];this.si=[];this.sw=[];this.pg=[];this.nb=[]}
  v(x,y,z,w,pal,grp=0,nb=0,c=null){this.p.push(x,y,z);const s=w.slice(0,4);let t=0;for(const a of s)t+=a[1];for(let k=0;k<4;k++){this.si.push(s[k]?s[k][0]:0);this.sw.push(s[k]?s[k][1]/t:0)}
    this.pg.push(pal,grp);this.nb.push(nb,c?c[0]:0,c?c[1]:0,c?c[2]:0);return this.p.length/3-1}
  tri(a,b,c){this.i.push(a,b,c)}
  // cincin: {p,u,v,ru,rv,w,e}
  tube(R,n,pal,o={}){const grp=o.grp||0,rows=[];if(LODQ){n=Math.max(4,Math.round(n*.5));if(R.length>4)R=R.filter((r,i)=>i===0||i===R.length-1||i%2===0)}
    for(const r of R){const row=[],e=2/(r.e||2);for(let k=0;k<n;k++){const a=k/n*TAU,c=Math.cos(a),s=Math.sin(a);
        const f=r.f?r.f(a):1,cu=Math.sign(c)*Math.abs(c)**e*r.ru*f,cv=Math.sign(s)*Math.abs(s)**e*r.rv*f;
        const x=r.p[0]+r.u[0]*cu+r.v[0]*cv,y=r.p[1]+r.u[1]*cu+r.v[1]*cv,z=r.p[2]+r.u[2]*cu+r.v[2]*cv;
        row.push(this.v(x,y,z,typeof r.w==='function'?r.w(x,y,z):r.w,pal,grp,o.nb||0,o.nc))}rows.push(row)}
    // arah permukaan dihitung otomatis dari arah jalur supaya tidak pernah terbalik
    const A=R[0],Zz=R[R.length-1],cx=A.u[1]*A.v[2]-A.u[2]*A.v[1],cy=A.u[2]*A.v[0]-A.u[0]*A.v[2],cz=A.u[0]*A.v[1]-A.u[1]*A.v[0];
    const fl=cx*(Zz.p[0]-A.p[0])+cy*(Zz.p[1]-A.p[1])+cz*(Zz.p[2]-A.p[2])>0;
    for(let r=0;r<rows.length-1;r++)for(let k=0;k<n;k++){const a=rows[r][k],b=rows[r][(k+1)%n],c=rows[r+1][k],d=rows[r+1][(k+1)%n];
      if(fl){this.tri(a,b,c);this.tri(b,d,c)}else{this.tri(a,c,b);this.tri(b,c,d)}}
    const cap=(row,r,inv)=>{const w=typeof r.w==='function'?r.w(r.p[0],r.p[1],r.p[2]):r.w,m=this.v(r.p[0],r.p[1],r.p[2],w,pal,grp,o.nb||0,o.nc);
      for(let k=0;k<n;k++){const a=row[k],b=row[(k+1)%n];inv?this.tri(m,b,a):this.tri(m,a,b)}};
    if(o.cap0)cap(rows[0],R[0],fl);if(o.cap1)cap(rows[rows.length-1],R[R.length-1],!fl);return rows}
  ell(c,r,w,pal,o={}){const n=o.n||8,m=LODQ?3:o.m||5,R=[];for(let i=0;i<=m;i++){const a=-Math.PI/2+Math.PI*(i===0?.03:i===m?m-.03*1:i)/m,k=Math.max(.02,Math.cos(a));R.push({p:[c[0],c[1]+Math.sin(a)*r[1],c[2]],u:[1,0,0],v:[0,0,1],ru:r[0]*k,rv:r[2]*k,w})}
    return this.tube(R,n,pal,{...o,cap0:1,cap1:1})}
  quad(a,b,c,d,w,pal,o={}){const g=o.grp||0,W=p=>typeof w==='function'?w(...p):w,i=[a,b,c,d].map(p=>this.v(p[0],p[1],p[2],W(p),pal,g));this.tri(i[0],i[1],i[2]);this.tri(i[0],i[2],i[3]);if(o.two){const j=[a,b,c,d].map(p=>this.v(p[0],p[1],p[2]-.0005,W(p),pal,g));this.tri(j[0],j[2],j[1]);this.tri(j[0],j[3],j[2])}}
  geo(){const g=new THREE.BufferGeometry(),n=this.p.length/3;g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('skinIndex',new THREE.Uint8BufferAttribute(this.si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(this.sw,4));
    g.setAttribute('aPG',new THREE.Uint8BufferAttribute(this.pg,2));g.setIndex(n>65535?new THREE.Uint32BufferAttribute(this.i,1):new THREE.Uint16BufferAttribute(this.i,1));
    g.computeVertexNormals();const N=g.attributes.normal,P=this.p;
    for(let k=0;k<n;k++){const b=this.nb[k*4];if(!b)continue;let x=P[k*3]-this.nb[k*4+1],y=P[k*3+1]-this.nb[k*4+2],z=P[k*3+2]-this.nb[k*4+3],l=hyp(x,y,z)||1;
      x=lerp(N.getX(k),x/l,b);y=lerp(N.getY(k),y/l,b);z=lerp(N.getZ(k),z/l,b);l=hyp(x,y,z)||1;N.setXYZ(k,x/l,y/l,z/l)}
    // normal cukup 8-bit: hemat memori untuk 100 karakter
    const nb=new Int8Array(n*4);for(let k=0;k<n;k++){nb[k*4]=N.getX(k)*127;nb[k*4+1]=N.getY(k)*127;nb[k*4+2]=N.getZ(k)*127}
    g.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(nb,4),3,0,true));
    return g}
}
const curve=(T,y)=>{ // interpolasi halus tabel [[y,...],...]
  let i=0;while(i<T.length-2&&y>T[i+1][0])i++;const a=T[i],b=T[i+1],t=sat((y-a[0])/(b[0]-a[0])),p=T[Math.max(0,i-1)],q=T[Math.min(T.length-1,i+2)],o=[];
  for(let k=1;k<a.length;k++){const m0=(b[k]-p[k])*.5,m1=(q[k]-a[k])*.5,t2=t*t,t3=t2*t;o.push((2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b[k]+(t3-t2)*m1)}return o};

// ---------- kepala ----------
const HEADT=[[-.099,.013,.073,.043],[-.095,.028,.082,.020],[-.084,.0445,.0895,-.002],[-.066,.0585,.092,-.032],[-.045,.0675,.0925,-.058],[-.018,.0745,.0925,-.078],[.015,.0795,.0935,-.091],[.05,.0815,.093,-.096],[.08,.077,.083,-.091],[.105,.060,.062,-.071],[.121,.034,.034,-.040],[.127,.008,.006,-.012]];
function headSurf(b,th,y,off=0){const yy=clamp(y,-.0985,.1265),[a0,zf,zb]=curve(HEADT,yy);const a=a0*(yy<.02?lerp(b.jaw,1,sat((yy+.1)/.12)):1),s=Math.sin(th),c=Math.cos(th),e=c>0?.86:1;
  const zc=(zf+zb)/2,zd=(zf-zb)/2,sx=Math.sign(s)*Math.abs(s)**e,cz=Math.sign(c)*Math.abs(c)**e;
  let nx=s,ny=0,nz=c;const up=smooth(.03,.125,yy);nx*=1-up*.8;nz*=1-up*.8;ny=up;const l=hyp(nx,ny,nz);
  return[a*sx+nx/l*off,y+ny/l*off,zc+zd*cz+nz/l*off,nx/l,ny/l,nz/l]}

function buildCharacterGeometry(c){
  const b=c.body,g=new GB(),B=BI,F=c.female,hs=b.head,HO=[0,1.45,0],HC=[0,1.45+.098*hs,.012];
  const X=[1,0,0],Z=[0,0,1],Y=[0,1,0];
  const H=(p)=>[HC[0]+p[0]*hs,HC[1]+p[1]*hs,HC[2]+p[2]*hs];
  const wHead=[[B.head,1]];
  // --- kepala
  {const R=[],ys=[-.099,-.095,-.087,-.077,-.063,-.046,-.03,-.012,.008,.03,.052,.074,.094,.11,.121,.127];
   const n=24,rows=[];for(const y of ys){const row=[];for(let k=0;k<n;k++){const th=k/n*TAU;let[x,yy,z]=headSurf(b,th,y);
      const f=Math.cos(th);if(f>.96){const nose=Math.exp(-(((y+.033)/.017)**2))*.0075+Math.exp(-(((y+.005)/.03)**2))*.002;z+=nose*(f-.96)/.04}
      if(f>.5&&y<.02&&y>-.03)z-=.003*Math.exp(-(((Math.abs(x)-.038)/.018)**2));
      row.push(g.v(...H([x,yy,z]),wHead,PAL.face,1,.86,H([0,-.075,-.035])))}rows.push(row)}
   for(let r=0;r<rows.length-1;r++)for(let k=0;k<n;k++){const a=rows[r][k],bb=rows[r][(k+1)%n],cc=rows[r+1][k],d=rows[r+1][(k+1)%n];g.tri(a,bb,cc);g.tri(bb,d,cc)}
   const m0=g.v(...H([0,-.100,.056]),wHead,PAL.face,1),m1=g.v(...H([0,.1275,-.003]),wHead,PAL.face,1);
   for(let k=0;k<n;k++){g.tri(m0,rows[0][(k+1)%n],rows[0][k]);g.tri(m1,rows[rows.length-1][k],rows[rows.length-1][(k+1)%n])}}
  if(c.hair!=='hijab')for(const s of[1,-1]){const e=H([s*.0785,-.012,-.012]);g.ell(e,[.010*hs,.026*hs,.015*hs],wHead,PAL.skin,{n:7,m:5,grp:1})}
  // leher
  {const r=F?.036:.044*b.neck,w=y=>y<1.38?[[B.chest,.7],[B.neck,.3]]:y<1.43?[[B.neck,.8],[B.head,.2]]:[[B.head,1]];
   g.tube([1.33,1.385,1.42,1.45,1.50].map(y=>({p:[0,y,-.012+(y-1.33)*.04],u:X,v:Z,ru:r*(y<1.36?1.25:1),rv:r*(y<1.36?1.2:1),w:w(y)})),12,PAL.skin,{})}
  // --- badan
  const bl=b.belly||0,T=[
    [.86,.128*b.hip,.098*b.hip,-.008],[.90,.150*b.hip,.110*b.hip,-.008],[.95,lerp(.150*b.hip,.150*b.waist,.3),.107*b.hip+bl*.35,-.004+bl*.4],
    [1.0,.140*b.waist,.097*b.waist+bl*.8,bl*.75],[1.06,.131*b.waist,.093*b.waist+bl,bl*.8],[1.12,.138*lerp(b.waist,b.chest,.5),.096*lerp(b.waist,b.chest,.5)+bl*.8,.002+bl*.6],
    [1.18,.153*b.chest,.102*b.chest+bl*.35+(F?.004:0),.004+bl*.25+(F?.004:0)],[1.24,.160*b.chest,.103*b.chest+(F?.006:0),.003+(F?.005:0)],[1.30,.152*b.chest,.092*b.chest,-.004],
    [1.34,.128*b.chest,.074*b.chest,-.010],[1.37,.074*b.chest,.058,-.012],[1.395,.050*(F?.9:1),.050*(F?.9:1),-.012]];
  const tw=(x,y)=>{const o=[];const hipS=1-smooth(.96,1.06,y),chS=smooth(1.05,1.19,y),sp=Math.max(0,1-hipS-chS);if(hipS>0)o.push([B.hips,hipS]);if(sp>0)o.push([B.spine,sp]);
    let ch=chS;const sh=smooth(.085,b.sh+.01,Math.abs(x))*smooth(1.22,1.32,y)*.55;if(sh>.01){o.push([x>0?B.clavL:B.clavR,ch*sh]);ch*=1-sh}if(ch>0)o.push([B.chest,ch]);return o};
  const TF=y=>curve(T,y),front=(x,y)=>{const[rx,rz,zc]=TF(y);return zc+rz*Math.sqrt(Math.max(0,1-Math.min(.98,(x/rx)**2)))};
  const ring=(y,k=1,ex=2.25,w)=>{const[rx,rz,zc]=TF(y);return{p:[0,y,zc],u:X,v:Z,ru:rx*k,rv:rz*k,w:w||tw,e:ex}};
  const o=c.outfit;
  // panggul
  const legW=(x,y)=>{const t=smooth(.98,.84,y)*.75;const l=smooth(-.05,.05,x);return[[B.hips,1-t],[B.thighL,t*l],[B.thighR,t*(1-l)]].filter(a=>a[1]>.001)};
  g.tube([.79,.825,.87,.91,.95,.985,1.01].map((y,i)=>({...ring(Math.max(y,.86),[.30,.72,1,1.02,1.02,1.01,1.0][i],2.2,legW),p:[0,y,TF(Math.max(y,.86))[2]]})),20,o.skirt?PAL.pants:PAL.pants,{cap0:1});
  // kemeja
  const untuck=o.untuck,y0=untuck?.88:.985;
  {const ys=untuck?[.875,.90,.94,.985]:[.975,1.004];ys.push(untuck?1.03:1.026,1.07,1.12,1.17,1.215,1.26,1.30,1.335,1.36,1.38,1.393);
   g.tube(ys.map((y,i)=>ring(y,untuck&&y<1.05?1.075+.02*(1.05-y)/.15:(!untuck&&i<2?1.02:i===2&&!untuck?1.065:1.04),2.25,untuck?(x,yy)=>yy<1.0?legW(x,yy+.06):tw(x,yy):tw)),20,PAL.shirt,{})}
  if(!untuck)g.tube([.966,.972,1.002,1.008].map((y,i)=>ring(y,i%3===0?1.03:1.085)),20,PAL.dark,{});
  if(!untuck){const z=front(0,.99)*1.085;g.quad([-.018,.976,z+.004],[.018,.976,z+.004],[.018,1.002,z+.004],[-.018,1.002,z+.004],tw,PAL.badge)}
  // kerah
  if(o.collar!==false){const cr=(y,k)=>({p:[0,y,-.012+(1.4-y)*.10],u:X,v:Z,ru:(F?.050:.057)*k,rv:(F?.050:.056)*k,w:[[B.chest,.8],[B.neck,.2]]});
    g.tube([cr(1.372,1.22),cr(1.395,1.08),cr(1.418,.98)],14,PAL.trim,{});
    for(const s of[1,-1]){const z=front(.03,1.35)+.012;g.quad([s*.004,1.392,.052],[s*.052,1.402,.030],[s*.062,1.362,z*.86],[s*.030,1.338,z+.002],tw,PAL.trim,{two:1})}}
  // dasi
  if(o.tie){const z=y=>front(0,y)*1.04+.007,pt=y=>[0,y,z(y)];
    g.tube([1.392,1.372,1.358].map((y,i)=>({p:[0,y,i?z(Math.min(y,1.355))+.0:.052],u:X,v:Z,ru:[.013,.017,.011][i],rv:.009,w:tw,e:3})),6,PAL.tie,{cap0:1,cap1:1});
    const L=F?[1.36,1.30,1.24,1.18]:[1.36,1.28,1.20,1.12,1.07,1.045];g.tube(L.map((y,i)=>({p:pt(y),u:X,v:Z,ru:i===L.length-1?.003:lerp(.011,.026,i/(L.length-2)),rv:.005,w:tw,e:4})),6,PAL.tie,{cap1:1})}
  if(o.ribbon){const z=front(0,1.35)+.016;for(const s of[1,-1]){g.ell([s*.026,1.362,z],[.024,.015,.008],tw,PAL.tie,{n:6,m:4});g.tube([[.006,1.355],[.018,1.32],[.022,1.29]].map((q,i)=>({p:[s*q[0],q[1],front(q[0],q[1])+.009],u:X,v:Z,ru:.008+.004*i,rv:.003,w:tw,e:4})),5,PAL.tie,{cap1:1})}
    g.ell([0,1.362,z+.003],[.009,.009,.008],tw,PAL.tie,{n:6,m:4})}
  // saku + badge OSIS, nama dada
  if(o.pocket!==false){const pq=(x0,x1,y0,y1,d,pal)=>{const P=(x,y)=>[x,y,front(x,y)*1.035+d];g.quad(P(x0,y0),P(x1,y0),P(x1,y1),P(x0,y1),tw,pal)};
    if(o.badge!==false)pq(.055,.079,1.20,1.23,.0105,PAL.badge);if(o.name!==false)pq(-.092,-.045,1.235,1.249,.0105,PAL.dark)}
  // rompi / jaket terbuka (geng)
  if(o.jacket){const ys=[.90,.95,1.0,1.06,1.12,1.18,1.24,1.29,1.33,1.36],n=20,gap=.62;for(const s of[1,-1]){const rows=ys.map(y=>{const row=[];for(let k=0;k<=9;k++){const a=Math.PI/2-s*(gap*(y>1.25?1-.5*(y-1.25)/.1:1)+(Math.PI-gap)*k/9),r=ring(y,y<1.05?1.13:1.095);const cx=Math.cos(a),sz=Math.sin(a);const x=Math.sign(cx)*Math.abs(cx)**(2/2.25)*r.ru,z=r.p[2]+Math.sign(sz)*Math.abs(sz)**(2/2.25)*r.rv+.004;row.push(g.v(x,y,z,y<1?legW(x,y+.06):tw(x,y),PAL.ribbon))}return row});
      for(let r=0;r<rows.length-1;r++)for(let k=0;k<9;k++){const a=rows[r][k],bb=rows[r][k+1],cc=rows[r+1][k],d=rows[r+1][k+1];if(s>0){g.tri(a,bb,cc);g.tri(bb,d,cc);}else{g.tri(a,cc,bb);g.tri(bb,cc,d)}}}}
  // --- lengan
  for(const s of[1,-1]){const L=s>0,ca=Math.cos(BIND_A),sa=Math.sin(BIND_A),S=[s*b.sh,1.328,0],dir=[s*ca,-sa,0],U=[sa*1,s*ca,0];
    const cl=L?B.clavL:B.clavR,ar=L?B.armL:B.armR,fo=L?B.foreL:B.foreR,ha=L?B.handL:B.handR,f1=L?B.fingL:B.fingR,f2=L?B.fing2L:B.fing2R;
    const P=(t,dy=0,dz=0)=>[S[0]+dir[0]*t+U[0]*dy*(1),S[1]+dir[1]*t+U[1]*dy*s*(1),dz-.004];
    const wt=t=>{const a=smooth(-.05,.06,t),e=smooth(.215,.305,t),h=smooth(.475,.52,t),o=[];if(a<1){o.push([cl,(1-a)*.6],[B.chest,(1-a)*.4])}const u=a*(1-e);if(u>0)o.push([ar,u]);const f=a*e*(1-h);if(f>0)o.push([fo,f]);if(h>0)o.push([ha,h]);return o};
    const rA=t=>curve([[-.08,.030],[-.04,.042],[0,.0485],[.06,.0485],[.13,.0455],[.2,.0415],[.26,.037],[.33,.0385],[.42,.031],[.5,.0235]],t)[0]*b.arm*(t>.44?lerp(1,1/b.arm,.5):1)*(F?.88:1);
    const R=(t,k,ad=0)=>({p:t<0?[P(t)[0],P(t)[1]-.30*Math.min(.06,-t),P(t)[2]]:P(t),u:U,v:Z,ru:rA(t)*k+ad,rv:(rA(t)*k+ad)*.96,w:wt(t)});
    const long=o.sleeve==='long';
    g.tube([.08,.14,.19,.225,.255,.285,.33,.38,.44,.485,.515].map(t=>R(t,1)),10,PAL.skin,{});
    const st=long?[-.085,-.04,0,.05,.12,.19,.225,.255,.285,.33,.40,.47,.485]:[-.085,-.04,0,.05,.11,.165,.178];
    g.tube(st.map((t,i)=>R(t,i===st.length-1?1.02:1.06,long?.003:.003+Math.max(0,t)*.035)),12,o.jacket&&long?PAL.ribbon:PAL.shirt,{});
    if(long)g.tube([.455,.462,.482,.488].map((t,i)=>R(t,1.1,i%3?.0075:.004)),10,o.jacket?PAL.ribbon:PAL.trim,{});
    if(c.watch&&L&&!long)g.tube([.455,.46,.475,.48].map((t,i)=>R(t,1.04,i%3?.005:.001)),10,PAL.dark,{});
    // tangan
    const hk=F?.88:1,HP=(t,dy,dz)=>P(.5+t*hk,dy*hk,dz*hk);
    const hr=(t,ru,rv,w,dz=0,dy=0)=>({p:HP(t,dy,dz),u:U,v:Z,ru:ru*hk,rv:rv*hk,w,e:2.6});
    g.tube([hr(-.01,.017,.021,[[ha,1]]),hr(.02,.0165,.030,[[ha,1]]),hr(.055,.0155,.0375,[[ha,1]]),hr(.085,.013,.036,[[ha,.7],[f1,.3]]),hr(.095,.010,.033,[[f1,1]])],10,PAL.skin,{cap1:1});
    [[.0275,.068,.0088],[.0095,.077,.0092],[-.0085,.071,.0088],[-.0255,.056,.0078]].forEach(([dz,len,r])=>{
      g.tube([[.078,1,[[f1,1]]],[.10,1,[[f1,1]]],[.114,.98,[[f1,.5],[f2,.5]]],[.128,.93,[[f2,1]]],[.082+len*.88,.8,[[f2,1]]],[.085+len,.35,[[f2,1]]]].map(([t,k,w])=>hr(t,r*k,r*k,w,dz)),6,PAL.skin,{cap1:1})});
    {const q=[[.012,.026,.0],[.034,.042,-.004],[.056,.053,-.007],[.074,.058,-.008],[.083,.059,-.008]];g.tube(q.map(([t,dz,dy],i)=>hr(t,[.012,.0115,.0095,.008,.003][i],[.012,.0115,.0095,.008,.003][i],[[ha,1]],dz,dy)),6,PAL.skin,{cap1:1})}
  }
  // --- kaki
  for(const s of[1,-1]){const L=s>0,th=L?B.thighL:B.thighR,sh=L?B.shinL:B.shinR,ft=L?B.footL:B.footR,hx=.085*b.hipw*s;
    const w=y=>{const h=smooth(.80,.96,y)*.7,k=1-smooth(.415,.515,y),a=1-smooth(.06,.11,y),o=[];if(h>0)o.push([B.hips,h]);const t=(1-h)*(1-k);if(t>0)o.push([th,t]);const q=(1-h)*k*(1-a);if(q>0)o.push([sh,q]);if(a>0)o.push([ft,a]);return o};
    const LT=[[.05,.034],[.10,.036],[.17,.041],[.27,.051],[.34,.0535],[.42,.050],[.47,.051],[.53,.055],[.64,.066],[.75,.075],[.84,.074],[.90,.062],[.95,.045]];
    const lz=y=>y<.47?-.012*Math.sin(sat((.47-y)/.4)*Math.PI):.004*Math.sin(sat((y-.47)/.4)*Math.PI);
    const R=(y,k=1,ad=0)=>{const r=curve(LT,y)[0]*b.leg*k+ad;return{p:[lerp(hx*.94,hx*.92,sat(y/.9)),y,lz(y)],u:X,v:Z,ru:r,rv:r*1.04,w:w(y)}};
    if(o.skirt){
      const low=o.skirt==='long';
      g.tube([.06,.12,.18,.26,.34,.40,.435,.465,.495,.53,.60,.68].map(y=>R(y)),12,o.stocking?PAL.sock:PAL.skin,{});
      if(!low||1){const top=o.sockH||.27;g.tube([.055,.10,.17,Math.min(.24,top-.01),top,top+.004].map((y,i)=>R(y,1.06,i===5?-.002:.003)),12,PAL.sock,{})}
      g.tube([.60,.605,.70,.80,.88].map((y,i)=>R(y,1.03,i?.006:0)),12,PAL.dark,{});
    }else{
      const hem=o.shorts?.50:.075,ys=o.shorts?[.50,.505,.53,.60,.70,.80,.88,.93]:[.072,.078,.12,.20,.29,.37,.42,.455,.49,.53,.60,.70,.80,.88,.93];
      g.tube(ys.map((y,i)=>{const r=R(y,1.0,i===0?.002:lerp(.019,.010,smooth(.1,.75,y))*(o.slim?.55:1));return r}),14,PAL.pants,{});
      if(o.shorts){g.tube([.06,.12,.2,.27,.34,.40,.435,.465,.495,.53].map(y=>R(y)),12,PAL.skin,{});g.tube([.055,.10,.16,.20,.204].map((y,i)=>R(y,1.06,i===4?-.002:.003)),12,PAL.sock,{})}
      else g.tube([.055,.11].map(y=>R(y,1.02,.002)),10,PAL.sock,{});
    }
    // sepatu
    const fx=hx*.94,sc=F?.9:1,sr=(z,rx,h,y=0)=>({p:[fx+s*.004*(z>.05?1:0),y+h/2,z],u:X,v:Y,ru:rx*sc,rv:h/2,w:[[ft,1]],e:2.7});
    g.tube([sr(-.062*sc,.020,.045,.012),sr(-.055*sc,.033,.075,.008),sr(-.03*sc,.040,.092,.006),sr(.01,.041,.098,.006),sr(.05*sc,.041,.076,.006),sr(.09*sc,.045,.060,.006),sr(.13*sc,.043,.050,.006),sr(.158*sc,.032,.038,.006),sr(.168*sc,.014,.022,.01)],10,PAL.shoe,{cap0:1,cap1:1});
    g.tube([sr(-.066*sc,.022,.017),sr(-.056*sc,.036,.019),sr(-.02*sc,.043,.019),sr(.05*sc,.044,.018),sr(.10*sc,.048,.018),sr(.14*sc,.044,.018),sr(.166*sc,.030,.017),sr(.175*sc,.012,.015)],10,c.shoeSole===0?PAL.shoe:PAL.white,{cap0:1,cap1:1});
  }
  // --- rok
  if(o.skirt){const low=o.skirt==='long',yb=low?.13:.475,n=low?24:32,ys=low?[.975,.95,.90,.82,.72,.60,.48,.36,.24,.13]:[.975,.95,.91,.84,.76,.68,.60,.53,.475];
    const sw=(x,y,z)=>{const t=smooth(.98,.80,y)*.94,l=smooth(-.075,.075,x),k=low?1-smooth(.38,.56,y):0,kk=k*.8;
      return[[B.hips,1-t],[B.thighL,t*l*(1-kk)+t*(1-l)*0],[B.thighR,t*(1-l)*(1-kk)],l>.5?[B.shinL,t*kk*1]:[B.shinR,t*kk*1]].filter(a=>a[1]>.002)};
    const rr=(y,k)=>{const t=(.975-y)/(.975-yb),r0=TF(clamp(y,.90,1.0)),flare=low?lerp(0,.075,t):lerp(0,.088,t**.9),rx=r0[0]*1.05+flare*1.05,rz=r0[1]*1.05+flare*1.15;
      return{p:[0,y,lerp(r0[2],-.002,t)],u:X,v:Z,ru:rx*k,rv:rz*k,w:sw,f:low?a=>1+.012*Math.sin(a*9)*t:a=>{const q=Math.round(a/TAU*32);return 1+(q%2?.030:-.030)*sat(t*2.5)}}};
    g.tube(ys.map(y=>rr(y,1)),n,PAL.pants,{});g.tube([rr(yb,.995),rr(yb+.03,.93),rr(yb+.10,.75)],n,PAL.dark,{cap1:1});}
  // --- rambut
  buildHair(g,c,b,H,hs,TF,tw,front);
  // --- aksesori
  if(c.glasses){const z=.101,rx=.0215,ry=.017,ring2=(s)=>{const n=14,rows=[];for(let k=0;k<n;k++){const a=k/n*TAU,e=c.glasses===2?1:.72,cx=Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**e*rx,cy=Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**e*ry,r=[];for(const d of[-1,1])for(const e2 of[-1,1]){const q=1+d*.055;r.push(g.v(...H([s*.0375+cx*q,-.006+cy*q,z+e2*.0014-Math.abs(s*.0375+cx)*.10]),wHead,PAL.metal,1))}rows.push(r)}
      for(let k=0;k<n;k++){const a=rows[k],d=rows[(k+1)%n];for(const[i,j]of[[0,1],[1,3],[3,2],[2,0]]){g.tri(a[i],d[i],a[j]);g.tri(d[i],d[j],a[j])}}};
    ring2(1);ring2(-1);const bar=(p,q,r)=>{g.tube([{p:H(p),u:Y,v:X,ru:r,rv:r,w:wHead},{p:H(q),u:Y,v:X,ru:r,rv:r,w:wHead}],4,PAL.metal,{grp:1})};
    bar([-.016,-.002,.0985],[.016,-.002,.0985],.0016);for(const s of[1,-1]){g.tube([[.059,.0955],[.078,.075],[.083,.0]].map(q=>({p:H([s*q[0],.0,q[1]]),u:Y,v:X,ru:.0018,rv:.0018,w:wHead})),4,PAL.metal,{grp:1})}}
  if(c.plaster){const s=c.plaster,P=(x,y)=>{const th=Math.atan2(x,.09);const q=headSurf(b,s*th,y,.0022);return H([q[0],q[1],q[2]])};g.quad(P(.036,-.050),P(.062,-.044),P(.060,-.034),P(.034,-.040),wHead,PAL.white,{grp:1,two:0});if(s<0){/* sisi kiri dibalik */const q=g.i.splice(-6);g.i.push(q[0],q[2],q[1],q[3],q[5],q[4])}}
  if(c.mustache){for(const s of[1,-1])g.tube([[.002,-.050,.0975],[.014,-.0505,.0975],[.028,-.057,.090]].map((q,i)=>({p:H([s*q[0],q[1],q[2]]),u:Y,v:Z,ru:[.0055,.005,.0015][i]*hs,rv:.003,w:wHead})),5,PAL.hair,{grp:1,cap1:1})}
  if(c.beard)g.ell(H([0,-.105,.070]),[.018,.018,.014],wHead,PAL.hair,{grp:1,n:7,m:4});
  if(c.cap){const col=c.cap==='peci'?PAL.dark:PAL.ribbon,R=c.cap==='peci'?[[.052,1.06],[.09,1.07],[.150,1.0],[.156,.93]]:[[.055,1.08],[.085,1.10],[.115,1.12],[.140,.95],[.150,.5]];
    g.tube(R.map(([y,k])=>{const[a,zf,zb]=curve(HEADT,.055);return{p:H([0,y,(zf+zb)/2]),u:X,v:Z,ru:(a+.013)*k*hs,rv:((zf-zb)/2+.013)*k*hs,w:wHead}}),18,col,{cap1:1,grp:1});
    if(c.cap!=='peci'){const n=8,a=[],d=[];for(let k=0;k<=n;k++){const th=-1.05+2.1*k/n,p=headSurf(b,th,.055,.012),q=headSurf(b,th,.045,.052*Math.cos(th*.85)+.012);a.push(g.v(...H([p[0],.058,p[2]]),wHead,PAL.dark,1));d.push(g.v(...H([q[0],.040,q[2]]),wHead,PAL.dark,1))}for(let k=0;k<n;k++){g.tri(a[k],d[k],d[k+1]);g.tri(a[k],d[k+1],a[k+1]);g.tri(a[k],d[k+1],d[k]);g.tri(a[k],a[k+1],d[k+1])}}}
  if(c.apron){const P=(x,y,d=.012)=>[x,y,front(x,Math.max(y,.9))*1.06+d+(y<.9?.02:0)];const w=(x,y)=>y<.95?legW(x,y):tw(x,y);const ys=[.70,.80,.90,1.0,1.10,1.20,1.28],hw=[.15,.15,.14,.125,.11,.09,.075];for(let i=0;i<6;i++)for(let k=0;k<4;k++){const xa=lerp(-1,1,k/4),xb=lerp(-1,1,(k+1)/4);g.quad(P(xa*hw[i],ys[i]),P(xb*hw[i],ys[i]),P(xb*hw[i+1],ys[i+1]),P(xa*hw[i+1],ys[i+1]),w,PAL.trim)}}
  const geo=g.geo();geo.userData={front,tw,TF};return geo;
}
// ---------- rambut ----------
function buildHair(g,c,b,H,hs,TF,tw,front){
  const r=RNG(c.seed*77+5),st=c.hair,B=BI,wh=[[B.head,1]],NC=H([0,.02,-.01]),X=[1,0,0],Z=[0,0,1];
  const hw=(y)=>{const a=smooth(.06,-.06,y),d=smooth(-.10,-.24,y);return[[B.head,1-a*.85],[B.hair1,a*.85*(1-d)],[B.hair2,a*.85*d]].filter(q=>q[1]>.002)};
  if(st==='hijab'){
    // kerudung: selubung kepala dengan bukaan wajah oval + juntai menutup dada
    const n=26,rows=[],op=(k)=>{const a=k/n*TAU,cx=Math.sin(a),cy=Math.cos(a);return[cx*.066*(cy<0?.93:1),cy*(cy>0?.066:.098)-.006]};
    const outer=(k,t)=>{const[x0,y0]=op(k);const th0=Math.atan2(x0,.085);const a=k/n*TAU;const p0=headSurf(b,th0,y0,.004);
      const dir=[Math.sin(a),Math.cos(a)];const ph=lerp(.70,Math.PI*.985,t);const q=[Math.sin(ph)*dir[0]*.102,Math.sin(ph)*dir[1]*(dir[1]>0?.132:.118)+(.002),Math.cos(ph)*.106-.006];
      const s=smooth(0,.28,t),o=[lerp(p0[0],q[0],s),lerp(p0[1],q[1],s),lerp(p0[2]+.006*(1-t),q[2],s)];
      // jaga kain selalu di luar kepala
      if(o[1]>-.09){const yy=Math.min(o[1],.118),[,zf,zb]=curve(HEADT,clamp(yy,-.106,.126)),zc=(zf+zb)/2,th=Math.atan2(o[0],o[2]-zc),h=headSurf(b,th,yy,.004+.010*smooth(0,.2,t)),rq=hyp(o[0],o[2]-zc),rh=hyp(h[0],h[2]-zc);if(rq<rh){const k=rh/Math.max(rq,.004);o[0]*=k;o[2]=zc+(o[2]-zc)*k}
        if(o[1]>.10)o[1]=Math.max(o[1],.118+.018*(1-(hyp(o[0],o[2])/.07)**2))}
      return o};
    for(let i=0;i<=9;i++){const t=i/9,row=[];for(let k=0;k<n;k++)row.push(g.v(...H(outer(k,t)),wh,PAL.hair,1,.35,NC));rows.push(row)}
    for(let i=0;i<9;i++)for(let k=0;k<n;k++){const a=rows[i][k],bb=rows[i][(k+1)%n],cc=rows[i+1][k],d=rows[i+1][(k+1)%n];g.tri(a,bb,cc);g.tri(bb,d,cc)}
    // dalaman ciput
    {const rowA=[],rowB=[];for(let k=0;k<n;k++){const[x0,y0]=op(k),th0=Math.atan2(x0,.085),p=headSurf(b,th0,y0,.003),q=headSurf(b,Math.atan2(x0*.93,.085),y0*.93,.0015);rowA.push(g.v(...H(q),wh,PAL.hair2,1,.4,NC));rowB.push(g.v(...H([p[0],p[1],p[2]+.001]),wh,PAL.hair2,1,.4,NC))}for(let k=0;k<n;k++){const a=rowA[k],bb=rowA[(k+1)%n],cc=rowB[k],d=rowB[(k+1)%n];g.tri(a,bb,cc);g.tri(bb,d,cc)}}
    const dw=(x,y)=>y>1.43?[[B.head,.7],[B.neck,.3]]:y>1.36?[[B.neck,.45],[B.chest,.55]]:tw(x,y);
    const yb=1.13;const D=[[1.475,.074,.076,.004],[1.44,.080,.082,.002],[1.40,.092,.088,-.002],[1.36,.140,.100,-.004],[1.32,b.sh+.028,.116,-.002],[1.27,b.sh+.042,.126,.002],[1.21,b.sh+.034,.130,.004],[1.15,b.sh+.020,.130,.004],[1.115,b.sh+.004,.126,.004]];
    g.tube(D.map(([y,rx,rz,z],i)=>({p:[0,y,z],u:X,v:Z,ru:rx,rv:rz+(TF(Math.min(y,1.3))[1]-.10)*.8,w:dw,e:2.1,f:a=>1+.018*Math.sin(a*5+1.3)*(i>2?1:0)})),24,PAL.hair,{});
    g.ell([.0,1.418,.080],[.006,.006,.004],[[B.neck,1]],PAL.badge,{n:6,m:3});return}
  const j=v=>r.range(-v,v);
  // helai: jalur pada permukaan kepala {th,y,o}
  const lock=(pts,w,o={})=>{const n=o.seg||6,wf=o.w||(y=>hw(y)),rows=[],th=o.t||.011,P=[];
    for(let i=0;i<=n;i++){const t=i/n*(pts.length-1),k=Math.min(pts.length-2,Math.floor(t)),f=t-k,p0=pts[Math.max(0,k-1)],p1=pts[k],p2=pts[k+1],p3=pts[Math.min(pts.length-1,k+2)];
      const cr=j=>.5*((2*p1[j])+(-p0[j]+p2[j])*f+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*f*f+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*f*f*f);
      const yy=cr(1),q=headSurf(b,cr(0),Math.max(yy,-.030),cr(2));if(yy<-.030)q[1]=yy;P.push(q)}
    for(let i=0;i<=n;i++){const s=i/n,p=P[i],a=P[Math.max(0,i-1)],d=P[Math.min(n,i+1)];let tx=d[0]-a[0],ty=d[1]-a[1],tz=d[2]-a[2],l=hyp(tx,ty,tz)||1;tx/=l;ty/=l;tz/=l;
      const N=[p[3],p[4],p[5]];let sx=ty*N[2]-tz*N[1],sy=tz*N[0]-tx*N[2],sz=tx*N[1]-ty*N[0];l=hyp(sx,sy,sz)||1;sx/=l;sy/=l;sz/=l;
      const ww=w*(o.prof?o.prof(s):s<.35?lerp(.55,1,s/.35):Math.max(0,1-((s-.35)/.65)**(o.tip||1.9)))+.0006,tt=th*(s<.3?lerp(.4,1,s/.3):Math.max(.05,1-((s-.3)/.7)**2));
      const m=(u,v)=>{const q=H([p[0]+sx*u+N[0]*v,p[1]+sy*u+N[1]*v,p[2]+sz*u+N[2]*v]);return g.v(...q,wf(p[1]),o.pal||PAL.hair,1,.42,NC)};
      rows.push([m(-ww,-tt*.25),m(-ww*.45,tt*.75),m(ww*.45,tt*.75),m(ww,-tt*.25),m(0,-tt*.5)])}
    for(let i=0;i<n;i++)for(let k=0;k<5;k++){const a=rows[i][k],bb=rows[i][(k+1)%5],cc=rows[i+1][k],d=rows[i+1][(k+1)%5];g.tri(a,bb,cc);g.tri(bb,d,cc)}};
  // tempurung rambut
  const D=Math.PI/180,buzz=st==='buzz',bald=st==='bald';
  const low=th=>{const a=Math.abs(th)/D;return a<38?.070:a<62?lerp(.070,.035,(a-38)/24):a<84?lerp(.035,-.022,(a-62)/22):a<100?lerp(-.022,.004,(a-84)/16):a<125?lerp(.004,-.062,(a-100)/25):-.072};
  if(!bald){const n=28,m=7,rows=[],of=buzz?.0035:.0085;for(let i=0;i<=m;i++){const row=[];for(let k=0;k<n;k++){const th=(k/n*TAU+Math.PI)%TAU-Math.PI,lb=low(th),y=lerp(lb,.1262,1-(1-i/m)**1.0),q=headSurf(b,th,y,of*(i===0?.25:1));row.push(g.v(...H(q),wh,PAL.hair,1,.5,NC))}rows.push(row)}
    for(let i=0;i<m;i++)for(let k=0;k<n;k++){const a=rows[i][k],bb=rows[i][(k+1)%n],cc=rows[i+1][k],d=rows[i+1][(k+1)%n];g.tri(a,bb,cc);g.tri(bb,d,cc)}
    const t=g.v(...H([0,.1275+of,-.003]),wh,PAL.hair,1,.5,NC);for(let k=0;k<n;k++)g.tri(t,rows[m][k],rows[m][(k+1)%n])}
  else{for(const s of[1,-1])for(let k=0;k<6;k++)lock([[s*(75+k*17)*D,.03,.004],[s*(76+k*17)*D,-.01,.007],[s*(78+k*17)*D,-.045,.004]],.017,{seg:3,t:.006})}
  if(buzz||bald)return;
  
  // poni
  const bang=(a0,a1,y1,w,o0=.014,len)=>lock([[a0*D*.35,.122,.003],[lerp(a0,a1,.5)*D,.088+j(.004),o0+.008],[a1*D,(y1+.088)/2,o0+.006],[a1*D+j(.02),y1,o0-.004]],w,{t:.012});
  const side=(s,a,y1,w,o=.012)=>lock([[s*a*.5*D,.115,.004],[s*a*D,.07,.018],[s*(a+3)*D,.0,o+.004],[s*(a+1)*D,(y1)*.5,o+.003],[s*(a-4)*D,y1,o-.004]],w,{t:.010,seg:7});
  const backS=(y1,k=9,w=.028,o=.014,fl=0)=>{for(let i=0;i<k;i++){const a=lerp(92,268,i/(k-1))+j(3);lock([[a*D,.118,.003],[a*D,.075,.020],[(a+j(4))*D,.0,o+.007],[(a+j(5))*D,y1*.55,o+.003],[(a+j(6))*D,y1+j(.012),o-.004+fl]],w*r.range(.9,1.1),{t:.013,seg:7})}};
  const crown=(k=7,w=.03)=>{for(let i=0;i<k;i++){const a=i/k*360+j(12);lock([[a*D,.126,.005],[a*D,.112,.016],[(a+j(10))*D,.07,.020],[(a+j(12))*D,.03+j(.01),.010]],w,{t:.010,seg:4})}};
  // duri rambut: tumbuh keluar mengikuti arah kulit kepala
  const spike=(a,y,len,up,w)=>{const th=a*D,p=headSurf(b,th,y,-.006);let d=[p[3],p[4]+up,p[5]-.12],l=hyp(...d);d=d.map(v=>v/l);const sd=[Math.cos(th),0,-Math.sin(th)],N=[sd[1]*d[2]-sd[2]*d[1],sd[2]*d[0]-sd[0]*d[2],sd[0]*d[1]-sd[1]*d[0]],n=4,rows=[];
    for(let i=0;i<=n;i++){const t=i/n,ww=w*Math.max(.02,1-t**1.5),tt=w*.62*Math.max(.03,1-t**1.4),c=[p[0]+d[0]*len*t+j(0),p[1]+d[1]*len*t+Math.sin(t*2)*.006,p[2]+d[2]*len*t-t*t*len*.18];const m=(u,v)=>g.v(...H([c[0]+sd[0]*u+N[0]*v,c[1]+N[1]*v,c[2]+sd[2]*u+N[2]*v]),wh,PAL.hair,1,.35,NC);rows.push([m(ww,0),m(0,tt),m(-ww,0),m(0,-tt)])}
    for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=rows[i][k],bb=rows[i][(k+1)%4],cc=rows[i+1][k],e=rows[i+1][(k+1)%4];const wn=(sd[1]*N[2]-sd[2]*N[1])*d[0]+(sd[2]*N[0]-sd[0]*N[2])*d[1]+(sd[0]*N[1]-sd[1]*N[0])*d[2]>0;if(wn){g.tri(a,bb,cc);g.tri(bb,e,cc)}else{g.tri(a,cc,bb);g.tri(bb,cc,e)}}};
  const spikes=(k,len,y0,w=.024,up=.5)=>{const s0=r()*360;for(let i=0;i<k;i++)spike(s0+i/k*360+j(14),y0+j(.008),len*r.range(.8,1.25),up*r.range(.7,1.3),w*r.range(.9,1.2))};
  const F=c.female;
  switch(st){
    case'short':[-46,-28,-10,8,26,44].forEach(a=>bang(a*.6,a+j(4),.040+j(.008),.022));side(1,68,-.020,.018);side(-1,68,-.020,.018);backS(-.075,9,.030);crown(7);break;
    case'spiky':[-48,-30,-11,9,29,47].forEach((a,i)=>bang(a*.5,a+(i%2?8:-6),.034+j(.012),.021,.02));side(1,72,-.028,.018,.016);side(-1,72,-.028,.018,.016);backS(-.080,8,.028,.016,.008);spikes(9,.058,.086,.030,.35);spikes(6,.062,.108,.030,.5);spikes(9,.046,.05,.026,.1);break;
    case'messy':[-50,-34,-18,-2,14,31,48].forEach(a=>bang(a+j(14),a+j(9),.026+j(.014),.020,.018));side(1,70,-.036,.020,.016);side(-1,70,-.036,.020,.016);backS(-.092,10,.026,.016,.006);crown(8,.028);spikes(8,.038,.098,.024,.3);break;
    case'sidepart':{for(const[a0,a1,y]of[[22,-46,.030],[22,-28,.034],[22,-10,.040],[24,8,.050],[30,32,.052],[34,50,.030]])bang(a0,a1+j(3),y,.025,.018);side(1,68,-.018,.018);side(-1,68,-.018,.019);backS(-.075,9,.030);crown(7);break}
    case'curtain':{for(const s of[1,-1]){bang(s*3,s*17,.050,.022,.018);bang(s*4,s*34,.022,.024,.020);bang(s*6,s*50,-.004,.022,.018);side(s,70,-.046,.020,.015)}backS(-.090,9,.030);crown(7);break}
    case'pompadour':{for(let i=-3;i<=3;i++)lock([[i*13*D,.066,.004],[i*15*D,.100,.052],[i*13*D,.150,.050],[i*15*D,.150,.000],[(180-i*12)*D,.118,.010]],.026,{t:.026,seg:8,prof:s=>s<.2?lerp(.7,1,s/.2):1-.35*s});side(1,72,-.034,.018,.010);side(-1,72,-.034,.018,.010);backS(-.070,9,.028);break}
    case'mohawk':{for(let i=0;i<9;i++){const t=i/8,a=t<.5?0:180,y=t<.5?lerp(.075,.125,t*2):lerp(.125,-.03,(t-.5)*2);for(const s of[-1,1])lock([[(a+s*9)*D,y,.002],[(a+s*4)*D,y+.03,.035],[(a+s*2)*D,y+.055,.062+j(.01)]],.021,{t:.016,seg:4,tip:1.5})}break}
    case'mullet':[-44,-24,-4,16,38].forEach(a=>bang(a*.6,a+j(6),.032+j(.01),.023,.018));side(1,70,-.040,.018,.014);side(-1,70,-.040,.018,.014);backS(-.165,9,.024,.012,.010);crown(7);spikes(8,.040,.100,.026,.35);break;
    case'curly':{for(let i=0;i<46;i++){const t=(i+.5)/46,y=lerp(.128,-.04,t**.9),a=i*137.5;const A=((a+180)%360)-180;if(y<low(A*D)+.008)continue;const q=headSurf(b,A*D,y,.014+j(.004)),s=r.range(.018,.025)*hs;g.ell(H(q),[s,s*.92,s],hw(y),PAL.hair,{grp:1,n:6,m:4,nb:.25,nc:NC})}break}
    case'bob':[-46,-29,-12,5,22,40].forEach(a=>bang(a*.55,a+j(3),.026+j(.004),.024,.015));for(const s of[1,-1]){side(s,64,-.088,.024,.016);side(s,82,-.094,.026,.018)}backS(-.105,9,.036,.022);crown(6);break;
    case'hime':[-48,-32,-16,0,16,32,48].forEach(a=>lock([[a*.4*D,.122,.003],[a*D,.085,.020],[a*D,.05,.018],[a*D,.024,.013]],.020,{t:.010,prof:s=>s<.3?lerp(.6,1,s/.3):1}));for(const s of[1,-1]){lock([[s*32*D,.115,.004],[s*64*D,.06,.018],[s*66*D,-.02,.015],[s*63*D,-.088,.014]],.022,{t:.011,prof:s=>s<.3?lerp(.6,1,s/.3):1})}long(-.40,11,.036);crown(6);break;
    case'long':for(const[a0,a1,y]of[[-10,-44,.012],[-8,-27,.026],[-6,-10,.036],[8,9,.040],[10,27,.028],[12,46,.010]])bang(a0,a1+j(4),y,.024,.016);side(1,66,-.13,.022,.014);side(-1,66,-.13,.022,.014);long(-.36,10,.036);crown(6);break;
    case'wavy':for(const s of[1,-1]){bang(s*2,s*20,.034,.025,.018);bang(s*3,s*42,.004,.026,.020);side(s,66,-.12,.024,.018)}long(-.30,10,.038,.018);crown(6);break;
    case'shortf':[-48,-32,-15,3,20,38].forEach(a=>bang(20,a+j(3),.028+j(.007),.023,.016));side(1,70,-.055,.022,.015);side(-1,70,-.055,.022,.015);backS(-.085,9,.032,.018);crown(7);spikes(3,.03,.112,.018,.6);break;
    case'ponytail':case'sidepony':for(const[a0,a1,y]of[[-14,-46,.006],[-12,-28,.028],[-8,-11,.036],[6,7,.040],[10,25,.030],[14,46,.006]])bang(a0,a1+j(3),y,.022,.015);side(1,68,-.075,.014,.013);side(-1,68,-.075,.014,.013);pulled();{const s=st==='sidepony'?r.pick([1,-1]):0;tail(s*68,s?.06:.075,s?.30:.34,.036,s)}break;
    case'twintail':[-46,-29,-12,5,22,40].forEach(a=>bang(a*.5,a+j(3),.030+j(.005),.022,.015));side(1,66,-.070,.014,.012);side(-1,66,-.070,.014,.012);pulled();tail(108,.055,.32,.030,1);tail(-108,.055,.32,.030,-1);break;
    case'bun':for(const[a0,a1,y]of[[-10,-46,.004],[-8,-27,.030],[8,27,.030],[10,46,.004]])bang(a0,a1+j(3),y,.023,.015);side(1,68,-.080,.012,.013);side(-1,68,-.080,.012,.013);pulled();{const p=headSurf(b,Math.PI,.098,.030);g.ell(H(p),[.040*hs,.036*hs,.038*hs],wh,PAL.hair,{grp:1,n:10,m:6});const q=headSurf(b,Math.PI,.094,.008);g.ell(H(q),[.032*hs,.012*hs,.030*hs],wh,PAL.ribbon,{grp:1,n:9,m:4})}break;
    case'braids':[-46,-30,-13,4,21,40].forEach(a=>bang(a*.5,a+j(3),.026+j(.004),.023,.015));side(1,68,-.05,.014,.012);side(-1,68,-.05,.014,.012);pulled();for(const s of[1,-1]){for(let i=0;i<8;i++){const y=-.055-i*.030,p=[s*(.070+.012*Math.sin(i*.5)),y,-.030+i*.0065+(i>2?.012:0)],k=(1-i*.055)*hs;g.ell(H([p[0]+(i%2?.005:-.005),p[1],p[2]]),[.0185*k,.020*k,.0185*k],hw(y),PAL.hair,{grp:1,n:7,m:4})}g.ell(H([s*.070,-.300,.030]),[.014,.009,.014],hw(-.3),PAL.ribbon,{grp:1,n:7,m:3});lockTail(s)}break;
    case'halfup':for(const[a0,a1,y]of[[-10,-45,.010],[-8,-27,.028],[-4,-9,.036],[7,9,.040],[10,27,.028],[12,45,.010]])bang(a0,a1+j(3),y,.023,.015);side(1,66,-.11,.020,.013);side(-1,66,-.11,.020,.013);long(-.27,10,.034);crown(6);{const p=headSurf(b,Math.PI,.075,.022);for(const s of[1,-1])g.ell(H([p[0]+s*.030,p[1]+.004,p[2]]),[.030*hs,.019*hs,.011*hs],wh,PAL.ribbon,{grp:1,n:7,m:4});g.ell(H([p[0],p[1],p[2]-.005]),[.011*hs,.012*hs,.011*hs],wh,PAL.ribbon,{grp:1,n:6,m:4})}break;
  }
  if(c.clip){const p=headSurf(b,c.clip*47*D,.058,.030);g.tube([-1,1].map(k=>({p:H([p[0]+k*.015,p[1]+k*.008,p[2]-k*c.clip*.006]),u:[0,1,0],v:Z,ru:.0055*hs,rv:.0035*hs,w:wh})),6,PAL.ribbon,{grp:1,cap0:1,cap1:1})}
  if(c.headband)g.tube([.062,.068,.082,.088].map((y,i)=>{const[a,zf,zb]=curve(HEADT,.07);return{p:H([0,y,(zf+zb)/2]),u:X,v:Z,ru:(a+(i%3?.036:.024))*hs,rv:((zf-zb)/2+(i%3?.036:.024))*hs,w:wh}}),20,PAL.ribbon,{grp:1});
  function long(y1,k,w,wave=0){for(let i=0;i<k;i++){const a=lerp(84,276,i/(k-1))+j(2),e=y1+j(.025);lock([[a*D,.118,.003],[a*D,.075,.020],[a*D,.0,.020],[a*D+wave*4*Math.sin(i),-.09,.016+wave*.5],[a*D-wave*3,lerp(-.09,e,.5),.010-wave*.3],[a*D+j(.03)+wave*2,e,.004+wave*.4]],w*r.range(.92,1.08),{t:.016,seg:9,tip:3})}
    // lapisan dalam agar punggung tidak bolong
    g.tube([.02,-.05,-.12,lerp(-.12,y1,.6),y1+.05].map((y,i)=>({p:H([0,y,-.045]),u:X,v:Z,ru:[.080,.074,.068,.060,.045][i]*hs,rv:[.045,.042,.036,.030,.02][i]*hs,w:hw(y)})),12,PAL.hair2,{grp:1,cap1:1})}
  function pulled(){for(let i=0;i<9;i++){const a=lerp(95,265,i/8);lock([[a*D,-.068,.003],[lerp(a,180,.25)*D,-.01,.014],[lerp(a,180,.55)*D,.045,.014],[180*D,.082,.010]],.026,{t:.009,seg:5,w:()=>wh,prof:s=>lerp(.75,.9,s)})}crown(6,.028)}
  function tail(a,y,len,w,s){const p=headSurf(b,(s?a:180)*D,y,.012);g.ell(H([p[0]+p[3]*.008,p[1],p[2]+p[5]*.008]),[.017*hs,.017*hs,.017*hs],wh,PAL.ribbon,{grp:1,n:8,m:4});
    const P=[];for(let i=0;i<=8;i++){const t=i/8,out=.012+Math.sin(Math.min(1,t*1.6)*Math.PI*.55)*.055;P.push([p[0]+p[3]*out,p[1]+(t<.12?.012*t/.12:.012-(t-.12)*len*1.12),p[2]+p[5]*out-(s?.0:.006)])}
    for(const[dx,k]of[[0,1],[.012,.72],[-.012,.72]])g.tube(P.map((q,i)=>{const t=i/8,rr=w*k*(t<.2?lerp(.38,1,t/.2):t<.6?1:Math.max(.03,1-((t-.6)/.4)**1.8));return{p:H([q[0]+dx*(s?.4:1)*t*2,q[1]-(k<1?.012:0)*t,q[2]+(s?dx*t*2:(k<1?-.004:0))]),u:X,v:Z,ru:rr*hs*(s?.9:1),rv:rr*.82*hs,w:hw(q[1]-.03)}}),8,PAL.hair,{grp:1,cap1:1,nb:.2,nc:NC})}
  function lockTail(s){g.tube([[-.305,.012],[-.33,.017],[-.36,.003]].map(([y,rr])=>({p:H([s*.070,y,.032]),u:X,v:Z,ru:rr*hs,rv:rr*hs,w:hw(y)})),6,PAL.hair,{grp:1,cap1:1})}
}
function buildBag(c){const g=new GB(),w=[[BI.chest,.75],[BI.spine,.25]],X=[1,0,0],Z=[0,0,1],zb=-(.112*c.body.chest)-.002;
  g.tube([[1.00,.10,.030,-.045],[1.01,.128,.058,-.06],[1.10,.132,.066,-.066],[1.22,.128,.060,-.062],[1.31,.112,.050,-.052],[1.335,.070,.026,-.04]].map(([y,a,d,z])=>({p:[0,y,zb+z],u:X,v:Z,ru:a,rv:d,w,e:3.4})),16,PAL.bag,{cap0:1,cap1:1});
  g.tube([[1.03,.09,.018],[1.04,.10,.024],[1.13,.10,.024],[1.14,.09,.018]].map(([y,a,d])=>({p:[0,y,zb-.13],u:X,v:Z,ru:a,rv:d,w,e:4})),12,PAL.ribbon,{cap0:1,cap1:1});
  for(const s of[1,-1]){const F=c.fr,q=[[1.30,zb-.01],[1.375,-.02],[1.345,F(.08,1.33)+.012],[1.26,F(.09,1.26)+.014],[1.16,F(.10,1.16)+.012],[1.08,.03],[1.05,zb]];g.tube(q.map(([y,z],i)=>({p:[s*[.075,.082,.088,.095,.112,.150*c.body.waist,.11][i],y,z],u:X,v:i===0||i===6?[0,1,0]:Z,ru:.017,rv:.006,w,e:4})),6,PAL.bag,{})}
  return g.geo()}
function buildToga(c){const g=new GB(),w=[[BI.head,1]],hs=c.body.head,y=1.45+.098*hs,X=[1,0,0],Z=[0,0,1];
  g.tube([[.055,.100],[.08,.102],[.145,.088]].map(([a,r])=>({p:[0,y+a*hs,-.002],u:X,v:Z,ru:r*hs*.98,rv:r*1.12*hs,w})),16,PAL.toga,{cap1:1});
  const h=y+.150*hs,k=.155*hs;for(const[q,f]of[[h,0],[h+.008,1]]){const a=[[-k,q,-k],[k,q,-k],[k,q,k],[-k,q,k]];f?g.quad(a[3],a[2],a[1],a[0],w,PAL.toga):g.quad(a[0],a[1],a[2],a[3],w,PAL.toga)}
  g.tube([[0,h+.010,0],[.08,h+.011,.05],[.155,h+.009,.10],[.16,h-.05,.10],[.16,h-.13,.10]].map((p,i)=>({p,u:X,v:Z,ru:i>3?.009:.003,rv:i>3?.009:.003,w})),5,PAL.badge,{cap1:1});return g.geo()}

// ---------- atlas wajah ----------
const EYES={open:0,half:1,happy:2,shut:3,angry:4,wide:5,sad:6,pain:7}, MOUTH={flat:0,smile:1,laugh:2,frown:3,teeth:4,o:5,smirk:6,talk:7,cat:12,shout:13,pout:14,wail:15};
let FACE_TEX=null;
function faceAtlas(){if(FACE_TEX)return FACE_TEX;const S=256,W=8*S,HH=5*S,cv=document.createElement('canvas');cv.width=W;cv.height=HH;const x=cv.getContext('2d');
  x.fillStyle='#000';x.fillRect(0,0,W,3*S);x.fillRect(0,3*S,4*S,S);x.lineCap='round';x.lineJoin='round';
  const cell=(c,r,f)=>{x.save();x.beginPath();x.rect(c*S,r*S,S,S);x.clip();x.translate(c*S,r*S);f();x.restore()};
  const taper=(pts,w0,w1,w2,col)=>{ // garis bertekanan: tipis-tebal-tipis
    x.fillStyle=col;const n=26,B=t=>{const k=(pts.length-1)/3,i=Math.min(k-1,Math.floor(t*k)),f=t*k-i,p=pts.slice(i*3,i*3+4),m=1-f;return[0,1].map(d=>m*m*m*p[0][d]+3*m*m*f*p[1][d]+3*m*f*f*p[2][d]+f*f*f*p[3][d])};
    const L=[],R=[];for(let i=0;i<=n;i++){const t=i/n,a=B(Math.max(0,t-.01)),b=B(Math.min(1,t+.01)),p=B(t);let dx=b[0]-a[0],dy=b[1]-a[1],l=hyp(dx,dy)||1;const w=(t<.5?lerp(w0,w1,smooth(0,.5,t)):lerp(w1,w2,smooth(.5,1,t)))/2;L.push([p[0]-dy/l*w,p[1]+dx/l*w]);R.push([p[0]+dy/l*w,p[1]-dx/l*w])}
    x.beginPath();L.concat(R.reverse()).forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill()};
  const RED='#f00',GRN='#0f0',BLU='#00f';
  // tiga gaya mata: 0 bulat besar, 1 tajam, 2 lembut sayu
  const ST=[{t:44,b:206,in:[38,150],out:[222,126],lash:3,w:20,bw:.55},{t:70,b:188,in:[34,150],out:[228,112],lash:1,w:17,bw:.4},{t:62,b:198,in:[38,142],out:[222,140],lash:2,w:18,bw:.5}];
  const open=(s,o={})=>{const t=s.t+(o.t||0),b=s.b+(o.b||0),I=[s.in[0],s.in[1]+(o.in||0)],O=[s.out[0],s.out[1]+(o.out||0)],up=[I,[70,t+4],[150,t-14],O],lo=[O,[208,b],[88,b+12],I];
    const path=()=>{x.beginPath();x.moveTo(...I);x.bezierCurveTo(...up[1],...up[2],...O);x.bezierCurveTo(...lo[1],...lo[2],...I);x.closePath()};
    x.globalCompositeOperation='lighter';path();x.fillStyle=RED;x.fill();x.save();path();x.clip();const gr=x.createLinearGradient(0,t,0,t+62);gr.addColorStop(0,'rgb(0,0,235)');gr.addColorStop(.55,'rgb(0,0,150)');gr.addColorStop(1,'rgb(0,0,0)');x.fillStyle=gr;x.fillRect(0,0,S,S);x.restore();
    taper(up,8,s.w,s.w*.8,GRN);if(s.lash>0)taper([[O[0]-10,O[1]-6],[O[0]+6,O[1]-10],[O[0]+14,O[1]-20],[O[0]+22,O[1]-34]],s.w*.8,9,2,GRN);if(s.lash>1)taper([[O[0]-26,O[1]-24],[O[0]-12,O[1]-32],[O[0]-6,O[1]-40],[O[0]-2,O[1]-54]],10,7,2,GRN);if(s.lash>2)taper([[O[0]-4,O[1]+4],[O[0]+10,O[1]+2],[O[0]+20,O[1]-4],[O[0]+30,O[1]-14]],10,6,2,GRN);
    x.globalAlpha=.55;taper([[O[0]-4,O[1]+14],[190,b-6],[140,b+4],[96,b]],8,6,1,GRN);x.globalAlpha=.38;if(!o.nocrease)taper([[I[0]+18,t+18],[96,t-24],[160,t-30],[O[0]-12,O[1]-40]],2,5,2,GRN);x.globalAlpha=1;x.globalCompositeOperation='source-over'};
  const arc=(p,a,b,c)=>{x.globalCompositeOperation='lighter';taper(p,a,b,c,GRN);x.globalCompositeOperation='source-over'};
  ST.forEach((s,r)=>{
    cell(0,r,()=>open(s));cell(1,r,()=>open(s,{t:46,out:16,b:-6,nocrease:1}));
    cell(2,r,()=>{arc([[44,166],[84,96],[172,92],[218,156]],10,s.w+2,8);if(r!==1)arc([[212,148],[222,144],[230,136],[238,124]],10,7,2)});
    cell(3,r,()=>{arc([[42,140],[86,184],[170,186],[220,142]],9,s.w,9);arc([[212,150],[222,152],[230,152],[240,148]],10,7,2);if(r!==1)arc([[184,170],[192,178],[198,184],[206,190]],8,6,2)});
    cell(4,r,()=>open(s,{t:30,in:10,out:-12,b:-8,nocrease:1}));cell(5,r,()=>open(s,{t:-14,b:10}));cell(6,r,()=>open(s,{t:22,in:-18,out:22,nocrease:1}));
    cell(7,r,()=>{arc([[60,96],[120,116],[170,134],[196,140]],12,18,14);arc([[60,190],[120,168],[170,150],[196,140]],12,16,14)})});
  // iris: R=masker G=terang B=kilau
  for(let k=0;k<4;k++)cell(k,3,()=>{const rx=[56,46,54,50][k],ry=[72,56,66,50][k];x.globalCompositeOperation='lighter';x.fillStyle=RED;x.beginPath();x.ellipse(128,128,rx,ry,0,0,TAU);x.fill();
    x.save();x.beginPath();x.ellipse(128,128,rx,ry,0,0,TAU);x.clip();const gr=x.createLinearGradient(0,128-ry,0,128+ry);gr.addColorStop(0,'rgb(0,30,0)');gr.addColorStop(.42,'rgb(0,80,0)');gr.addColorStop(1,'rgb(0,235,0)');x.fillStyle=gr;x.beginPath();x.ellipse(128,130,rx*.88,ry*.9,0,0,TAU);x.fill();
    x.globalCompositeOperation='source-over';x.fillStyle='rgb(255,10,0)';x.beginPath();x.ellipse(128,128,rx*.40,ry*.42,0,0,TAU);x.fill();x.globalCompositeOperation='lighter';
    x.strokeStyle='rgba(0,120,0,.5)';x.lineWidth=5;for(let i=0;i<9;i++){const a=.25+i/8*2.64;x.beginPath();x.moveTo(128+Math.cos(a)*rx*.5,128+Math.sin(a)*ry*.52);x.lineTo(128+Math.cos(a)*rx*.76,128+Math.sin(a)*ry*.78);x.stroke()}x.restore();
    x.fillStyle=BLU;x.beginPath();x.ellipse(128-rx*.34,128-ry*.40,rx*.34,ry*.27,-.35,0,TAU);x.fill();x.beginPath();x.ellipse(128+rx*.40,128+ry*.36,rx*.17,ry*.14,0,0,TAU);x.fill();x.globalAlpha=.55;x.beginPath();x.ellipse(128+rx*.05,128+ry*.68,rx*.4,ry*.11,0,0,TAU);x.fill();x.globalAlpha=1;x.globalCompositeOperation='source-over'});
  // mulut (warna langsung, latar transparan)
  const LN='#6b2b2b',IN='#8e2f3a',TG='#f0878a',WH='#fff8f4';
  const mline=(p,a,b,c,col=LN)=>taper(p,a,b,c,col), mopen=(p,o={})=>{const pa=()=>{x.beginPath();x.moveTo(...p[0]);for(let i=1;i<p.length;i+=3)x.bezierCurveTo(...p[i],...p[i+1],...p[i+2]);x.closePath()};pa();x.fillStyle=IN;x.fill();x.save();pa();x.clip();if(o.tg){x.fillStyle=TG;x.beginPath();x.ellipse(o.tg[0],o.tg[1],o.tg[2],o.tg[3],0,0,TAU);x.fill()}if(o.te){x.fillStyle=WH;x.fillRect(0,0,S,o.te)}if(o.tb){x.fillStyle=WH;x.fillRect(0,o.tb,S,S)}x.restore();pa();x.strokeStyle=LN;x.lineWidth=7;x.stroke()};
  cell(0,4,()=>{mline([[90,126],[112,132],[146,132],[166,126]],3,8,3)});
  cell(1,4,()=>{mline([[72,114],[100,146],[156,146],[184,114]],3,10,3)});
  cell(2,4,()=>mopen([[62,102],[100,114],[156,114],[194,102],[190,186],[66,186],[62,102]],{te:122,tg:[128,186,42,30]}));
  cell(3,4,()=>{mline([[80,142],[104,114],[152,114],[176,142]],3,9,3)});
  cell(4,4,()=>{mopen([[70,112],[100,100],[156,100],[188,112],[194,150],[62,152],[70,112]],{te:S});x.strokeStyle=LN;x.lineWidth=4;x.beginPath();x.moveTo(64,130);x.lineTo(192,130);for(let i=0;i<5;i++){x.moveTo(84+i*22,100);x.lineTo(84+i*22,152)}x.save();x.clip;x.stroke();x.restore()});
  cell(5,4,()=>mopen([[128,102],[156,102],[156,158],[128,158],[100,158],[100,102],[128,102]],{tg:[128,160,20,16]}));
  cell(6,4,()=>{mline([[84,134],[116,140],[160,130],[188,104]],3,10,4);mline([[182,98],[188,102],[193,106],[196,112]],3,6,2)});
  cell(7,4,()=>mopen([[84,112],[110,106],[146,106],[172,112],[168,160],[88,160],[84,112]],{te:118,tg:[128,164,30,18]}));
  cell(4,3,()=>{mline([[78,112],[84,142],[120,146],[128,118]],3,9,5);mline([[128,118],[136,146],[172,142],[178,112]],5,9,3)});
  cell(5,3,()=>mopen([[60,96],[90,70],[166,70],[196,96],[206,196],[50,196],[60,96]],{te:104,tg:[128,196,50,30]}));
  cell(6,3,()=>{mline([[104,132],[116,118],[140,118],[152,132]],4,11,4);x.globalAlpha=.4;mline([[112,150],[122,154],[134,154],[144,150]],2,5,2);x.globalAlpha=1});
  cell(7,3,()=>mopen([[70,150],[84,96],[172,96],[186,150],[166,138],[90,138],[70,150]],{te:110}));
  const t=new THREE.CanvasTexture(cv);t.flipY=false;t.premultiplyAlpha=true;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;t.colorSpace=THREE.NoColorSpace;return FACE_TEX=t}

// ---------- material ----------
const GU={uSunI:{value:1},uTime:{value:0},uShadeK:{value:1}}; // uniform global
const SHARED_CHAR_VERT=s=>s.replace('#include <common>','#include <common>\nattribute vec2 aPG;varying float vPal;varying vec3 vRest;uniform float uHideHead;')
  .replace('#include <begin_vertex>','#include <begin_vertex>\nvPal=aPG.x;vRest=position;');
function charMaterial(c){const U=c.U;const m=new THREE.MeshToonMaterial({color:0xffffff});m.defines={...(m.defines||{})};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,GU);
    s.vertexShader=SHARED_CHAR_VERT(s.vertexShader).replace('#include <fog_vertex>','#include <fog_vertex>\nif(uHideHead>.5&&aPG.y>.5)gl_Position=vec4(0.,0.,-2.,1.);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying float vPal;varying vec3 vRest;uniform vec3 uPal[18];uniform sampler2D uFace;uniform vec4 uHead;uniform vec4 uEyeS;uniform vec4 uEyeP;uniform vec4 uBrow;uniform vec4 uMouth;uniform vec4 uFx;uniform vec4 uPat;uniform vec3 uIris;uniform float uSunI;uniform float uTime;uniform float uHit;uniform float uIn;
float gHair;float gSkin;
vec4 cellS(vec2 cl,vec2 uv,vec2 gx,vec2 gy){vec2 q=clamp(uv,.012,.988);return textureGrad(uFace,(cl+q)/vec2(8.,5.),gx/vec2(8.,5.),gy/vec2(8.,5.));}
float seg(vec2 p,vec2 a,vec2 b,float r0,float r1){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(r0,r1,h);}`)
    .replace('vec4 diffuseColor = vec4( diffuse, opacity );',`int pi=int(vPal+.5);vec3 pc=uPal[pi];gHair=pi==1?1.:0.;gSkin=(pi==0||pi==16)?1.:0.;
vec3 hp=(vRest-vec3(0.,uHead.x,uHead.y))/uHead.z;
vec2 fdx=dFdx(hp.xy),fdy=dFdy(hp.xy);
if(pi==3||pi==15){
  if(uPat.x>.5&&uPat.x<1.5){vec2 q=vec2(atan(vRest.x,vRest.z+.02)*.16,vRest.y)*34.;vec2 f=fract(q)-.5;vec2 id=floor(q);float ck=mod(id.x+id.y,2.);float d=length(f);
    float a=smoothstep(.44,.40,d)*smoothstep(.27,.31,d)+smoothstep(.13,.10,d);float e=smoothstep(.10,.06,abs(abs(f.x)-abs(f.y)))*step(.2,d)*(1.-smoothstep(.44,.40,d));pc=mix(pc,uPal[4],a*(ck>.5?1.:.75));pc=mix(pc,uPal[8],e*.85);}
  else if(uPat.x>1.5&&uPat.x<2.5){float s=smoothstep(.48,.5,abs(fract(vRest.y*16.)-.5)+.02);pc=mix(pc,uPal[4],s);}
  else if(uPat.x>2.5){float s=step(.5,fract(vRest.y*9.));pc=mix(pc,uPal[4],s*step(vRest.y,1.27)*step(1.12,vRest.y));}
}
if(pi==5&&uPat.y>.5){vec2 q=fract(vRest.xy*22.);pc*=1.-.12*step(.86,max(q.x,q.y));}
if(pi==16){vec2 f=hp.xy;float fr=smoothstep(.015,.045,hp.z);
  // hidung & bayangan halus
  float nz=smoothstep(.0052,.0018,length((f-vec2(.0012,-.0405))*vec2(.62,1.)));pc=mix(pc,pc*vec3(.80,.58,.55),nz*.75*fr);
  // rona pipi
  float ax=abs(f.x);float bl=exp(-pow(length((vec2(ax,f.y)-vec2(.050,-.034))*vec2(1.,1.5))/.0165,2.));pc=mix(pc,pc*vec3(1.05,.66,.66),bl*uFx.x*fr);
  if(uFx.x>.62){float h=smoothstep(.0016,.0007,abs(fract((ax*1.0+f.y*.45)*130.)-.5)/130.)*step(abs(f.y+.034),.0062)*step(abs(ax-.050),.0125);pc=mix(pc,pc*vec3(.90,.45,.45),h*(uFx.x-.62)*1.8*fr);}
  // mata
  float sx=f.x<0.?-1.:1.;vec2 e=vec2(f.x*sx-uEyeP.x,f.y-uEyeP.y);vec2 el=e;el.y=el.y/max(uEyeS.w,.08);
  vec2 eu=el/uEyeP.z;vec2 uv=vec2(.5+eu.x,.5-eu.y);vec2 gx=vec2(fdx.x*sx,-fdx.y)/uEyeP.z,gy=vec2(fdy.x*sx,-fdy.y)/uEyeP.z;
  if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.&&fr>.0){vec4 sh=cellS(vec2(uEyeS.y,uEyeS.x),uv,gx,gy);
    vec2 iu=vec2(.5+((f.x-sx*(uEyeP.x-.0015))-uFx.y*.0065)/(uEyeP.z*uEyeP.w),.5-((e.y+.0008)-uFx.z*.0055)/(uEyeP.z*uEyeP.w));vec4 ir=cellS(vec2(uEyeS.z,3.),iu,gx/uEyeP.w,gy/uEyeP.w);
    if(iu.x<0.||iu.x>1.||iu.y<0.||iu.y>1.)ir=vec4(0.);
    vec3 ec=mix(vec3(.93,.94,.97),vec3(.56,.58,.70),sh.b*.8);vec3 ic=uIris*(.12+ir.g*2.1)+vec3(.05)*ir.g;ic=mix(ic,ic*.45,sh.b*.75);ec=mix(ec,ic,ir.r);ec=mix(ec,vec3(1.),ir.b);
    pc=mix(pc,ec,sh.r*fr);pc=mix(pc,uPal[2]*.35+vec3(.018,.010,.012),sh.g*fr);}
  // alis
  vec2 br=vec2(f.x*sx-uEyeP.x,f.y-uBrow.y);float ca=cos(uBrow.x),sa=sin(uBrow.x);br=vec2(br.x*ca+br.y*sa,-br.x*sa+br.y*ca);br.y+=br.x*br.x*9.;
  float bd=seg(br,vec2(-uBrow.w,0.),vec2(uBrow.w*1.12,0.),uBrow.z,uBrow.z*.32);float aa=max(length(fdx),length(fdy));pc=mix(pc,uPal[2]*.6,smoothstep(aa,-aa,bd)*fr*.92);
  // mulut
  vec2 mu=vec2(.5+(f.x*uMouth.w)/uMouth.z,.5-(f.y-uEyeP.y+.0535)/uMouth.z);if(mu.x>0.&&mu.x<1.&&mu.y>0.&&mu.y<1.){vec2 cl=uMouth.x>7.5?vec2(uMouth.x-8.,3.):vec2(uMouth.x,4.);vec4 mt=cellS(cl,mu,vec2(fdx.x*uMouth.w,-fdx.y)/uMouth.z,vec2(fdy.x*uMouth.w,-fdy.y)/uMouth.z);pc=mix(pc,pow(mt.rgb/max(mt.a,.01),vec3(2.2)),mt.a*fr);}
  // air mata
  if(uFx.w>.01){vec2 t=vec2(ax-uEyeP.x-.004,f.y+.026+fract(uTime*.7)*.03);float d=length(t*vec2(1.3,.8+smoothstep(0.,.01,t.y)*.6));pc=mix(pc,vec3(.62,.86,1.),smoothstep(.0055,.004,d)*uFx.w*fr);}
}
vec4 diffuseColor = vec4( pc, 1. );`)
    .replace('#include <lights_toon_pars_fragment>',`varying vec3 vViewPosition;
struct ToonMaterial{vec3 diffuseColor;};
void RE_Direct_Toon(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in ToonMaterial material,inout ReflectedLight reflectedLight){
  float n=dot(geometryNormal,directLight.direction);float g=smoothstep(-.03,.07,n-.06)*.92+smoothstep(.5,.9,n)*.08;reflectedLight.directDiffuse+=g*directLight.color;}
void RE_IndirectDiffuse_Toon(const in vec3 irradiance,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in ToonMaterial material,inout ReflectedLight reflectedLight){reflectedLight.indirectDiffuse+=irradiance;}
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon`)
    .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',`
vec3 sun=reflectedLight.directDiffuse/PI,amb=reflectedLight.indirectDiffuse/PI;float lit=clamp(max(sun.r,max(sun.g,sun.b))/max(uSunI,.01)*3.,0.,1.);
vec3 st=gSkin>.5?(vPal>15.5?vec3(1.34,1.10,1.04):vec3(1.16,.93,.88)):gHair>.5?vec3(.86,.86,1.06):vec3(.93,.93,1.06);
vec3 V=normalize(vViewPosition);float nv=clamp(dot(normal,V),0.,1.);
vec3 outgoingLight=diffuseColor.rgb*(amb*mix(st,vec3(1.),lit)+sun);
float up=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);outgoingLight+=diffuseColor.rgb*vec3(.50,.47,.42)*uIn*(1.-lit)*(.62+.38*up);
float rim=smoothstep(.62,.80,1.-nv)*(.30+.70*lit);outgoingLight+=(diffuseColor.rgb*.55+.10)*rim*(sun*.9+amb*.25);
if(gHair>.5&&uPat.z>.5){float an=atan(hp.x,hp.z);float y=hp.y-.066-.006*sin(an*9.)-.004*sin(an*23.);float r=smoothstep(.013,.006,abs(y))*smoothstep(.25,.75,nv);outgoingLight+=(uPal[1]*1.6+.10)*r*(sun*.55+amb*.35);}
outgoingLight=mix(outgoingLight,vec3(1.,.25,.2),uHit*.55);`);
  };m.customProgramCacheKey=()=>'chr1';return m}
function outlineMaterial(c){const m=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.BackSide});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,c.U);s.vertexShader=SHARED_CHAR_VERT(s.vertexShader).replace('#include <fog_vertex>',`#include <fog_vertex>
vec3 on=normal;
#ifdef USE_SKINNING
mat4 om=skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW;on=(om*vec4(on,0.)).xyz;
#endif
vec2 od=normalize((projectionMatrix*vec4(normalize(normalMatrix*on),0.)).xy+1e-5);float ow=(aPG.y>.5?.0024:.0030)*clamp(2.6/gl_Position.w,.28,1.);gl_Position.xy+=od*ow*gl_Position.w*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.);gl_Position.z+=.00002*gl_Position.w;
if(uHideHead>.5&&aPG.y>.5)gl_Position=vec4(0.,0.,-2.,1.);`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vPal;uniform vec3 uPal[18];').replace('vec4 diffuseColor = vec4( diffuse, opacity );','vec3 op=uPal[int(vPal+.5)];vec4 diffuseColor=vec4(op*op*.42+vec3(.012,.008,.012),1.);')};
  m.customProgramCacheKey=()=>'out1';return m}
