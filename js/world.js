// Dunia sekolah: gedung 2 lantai, lapangan, kantin, perpustakaan, ruang guru, UKS, taman, parkiran, belakang sekolah.
// Sumbu: x = timur, z = selatan, y = atas. Semua ukuran meter.
"use strict";
const W={col:[],spots:{},seats:[],anim:[],rooms:[],FL0:.15,FL1:3.75};
const CLASSES=['X-1','X-2','XI IPA','XI IPS','XII IPA','XII IPS'];
const ROOM_POS=CLASSES.map((n,i)=>({name:n,x0:-15+(i%3)*10,lv:i<3?0:1,z0:-30,z1:-21.5}));
function canvasTex(w,h,draw,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h,c);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=o.aniso||4;if(o.rep){t.wrapS=t.wrapT=THREE.RepeatWrapping}return t}
class MB{ // penggabung geometri per material
  constructor(){this.m={}}
  g(k){return this.m[k]||(this.m[k]={p:[],n:[],u:[],c:[],i:[]})}
  face(k,P,N,U,col){const g=this.g(k),b=g.p.length/3,c=typeof col==='string'?new THREE.Color(col):col||new THREE.Color('#fff');for(let i=0;i<P.length;i++){g.p.push(...P[i]);g.n.push(...N);g.u.push(...U[i]);g.c.push(c.r,c.g,c.b)}for(let i=1;i<P.length-1;i++)g.i.push(b,b+i,b+i+1)}
  box(k,x0,y0,z0,x1,y1,z1,col,o={}){const s=o.s||1,c=typeof col==='string'?new THREE.Color(col):col,F=(P,N,uv)=>this.face(k,P,N,P.map(uv),c),f=o.faces||'xXyYzZ';
    if(f.includes('X'))F([[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0],p=>[p[2]*s,p[1]*s]);if(f.includes('x'))F([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],p=>[p[2]*s,p[1]*s]);
    if(f.includes('Y'))F([[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[0,1,0],p=>[p[0]*s,-p[2]*s]);if(f.includes('y'))F([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],p=>[p[0]*s,p[2]*s]);
    if(f.includes('Z'))F([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],p=>[p[0]*s,p[1]*s]);if(f.includes('z'))F([[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1],p=>[p[0]*s,p[1]*s])}
  cyl(k,x,y0,y1,z,r0,r1,n,col,o={}){const c=typeof col==='string'?new THREE.Color(col):col,g=this.g(k),b=g.p.length/3;for(let i=0;i<=n;i++){const a=i/n*TAU,cx=Math.cos(a),sz=Math.sin(a);for(const[y,r,v]of[[y0,r0,0],[y1,r1,1]]){g.p.push(x+cx*r,y,z+sz*r);g.n.push(cx,0,sz);g.u.push(i/n,v);g.c.push(c.r,c.g,c.b)}}for(let i=0;i<n;i++){const a=b+i*2;g.i.push(a,a+1,a+2,a+1,a+3,a+2)}
    if(!o.open){const P=[];for(let i=n-1;i>=0;i--){const a=i/n*TAU;P.push([x+Math.cos(a)*r1,y1,z+Math.sin(a)*r1])}this.face(k,P,[0,1,0],P.map(p=>[p[0],p[2]]),c)}}
  geo(k){const g=this.m[k],G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(g.n,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(g.u,2));G.setAttribute('color',new THREE.Float32BufferAttribute(g.c,3));G.setIndex(g.p.length/3>65535?new THREE.Uint32BufferAttribute(g.i,1):new THREE.Uint16BufferAttribute(g.i,1));return G}
}
const addCol=(x0,z0,x1,z1,y0=0,y1=3,o={})=>{const c={x0,z0,x1,z1,y0,y1,...o};W.col.push(c);return c};

function buildWorld(scene){
  const B=new MB(),r=RNG(20260718),FL=W.FL0,F2=W.FL1;
  const CREAM='#f3e8d2',TEAL='#3f8f8a',TEAL2='#2f6f6e',WHITE='#f7f5ef',WOOD='#b9824d',WOOD2='#8a5a33',GREY='#a7abb0',DARK='#3b4048',ROOF='#c9583c';
  // ---------- tekstur ----------
  const speck=(x,w,h,n,a,cols)=>{for(let i=0;i<n;i++){x.globalAlpha=a*r();x.fillStyle=cols[i%cols.length];const s=1+r()*3;x.fillRect(r()*w,r()*h,s,s)}x.globalAlpha=1};
  const T={
    grass:canvasTex(512,512,(x,w,h)=>{x.fillStyle='#7fb24e';x.fillRect(0,0,w,h);for(let i=0;i<60;i++){x.globalAlpha=.10;x.fillStyle=i%2?'#a3cc62':'#5d9340';x.beginPath();x.ellipse(r()*w,r()*h,30+r()*50,20+r()*40,r()*3,0,TAU);x.fill()}x.globalAlpha=.5;for(let i=0;i<5200;i++){x.strokeStyle=['#5f9a3c','#92c355','#6ea847','#b3d870'][i%4];x.lineWidth=1;const a=r()*w,b=r()*h;x.beginPath();x.moveTo(a,b);x.lineTo(a+r()*4-2,b-3-r()*5);x.stroke()}x.globalAlpha=1},{rep:1}),
    pave:canvasTex(256,256,(x,w,h)=>{x.fillStyle='#a9a096';x.fillRect(0,0,w,h);const s=32;for(let i=0;i<8;i++)for(let j=0;j<8;j++){const v=r()*18-9;const o=(j%2)*16;x.fillStyle=`rgb(${190+v},${178+v},${163+v})`;x.fillRect(((i*s+o)%w)+1.5,j*s+1.5,s-3,s-3);if((i*s+o)%w>w-s)x.fillRect(((i*s+o)%w)-w+1.5,j*s+1.5,s-3,s-3)}speck(x,w,h,1400,.18,['#fff','#6d655c'])},{rep:1}),
    tile:canvasTex(256,256,(x,w,h)=>{x.fillStyle='#c9c6bd';x.fillRect(0,0,w,h);for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=r()*7;x.fillStyle=`rgb(${236-v},${232-v},${222-v})`;x.fillRect(i*64+1,j*64+1,62,62);const g=x.createLinearGradient(i*64,j*64,i*64+64,j*64+64);g.addColorStop(0,'rgba(255,255,255,.35)');g.addColorStop(.5,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(i*64+1,j*64+1,62,62)}speck(x,w,h,500,.10,['#8b8577'])},{rep:1}),
    asphalt:canvasTex(256,256,(x,w,h)=>{x.fillStyle='#5b5e66';x.fillRect(0,0,w,h);speck(x,w,h,5000,.35,['#767a84','#44474e','#8a8e98'])},{rep:1}),
    conc:canvasTex(256,256,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);speck(x,w,h,2400,.12,['#9a9488','#d8d2c6','#b9b2a5'])},{rep:1}),
    roof:canvasTex(256,256,(x,w,h)=>{x.fillStyle='#b9472f';x.fillRect(0,0,w,h);for(let j=0;j<8;j++)for(let i=-1;i<9;i++){const v=r()*26-13,X=i*32+(j%2)*16,Y=j*32;x.fillStyle=`rgb(${206+v},${92+v*.7},${64+v*.5})`;x.beginPath();x.moveTo(X,Y);x.lineTo(X+32,Y);x.lineTo(X+32,Y+22);x.quadraticCurveTo(X+16,Y+38,X,Y+22);x.fill();x.fillStyle='rgba(90,25,15,.35)';x.fillRect(X,Y,32,4);x.fillStyle='rgba(255,210,170,.16)';x.fillRect(X+6,Y+6,7,18)}},{rep:1}),
    wood:canvasTex(256,256,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);for(let i=0;i<70;i++){x.globalAlpha=.10+r()*.10;x.strokeStyle='#7a5634';x.lineWidth=1+r()*2;const y=r()*h;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(w*.3,y+r()*10-5,w*.7,y+r()*10-5,w,y);x.stroke()}x.globalAlpha=1},{rep:1}),
    court:canvasTex(2048,1360,(x,w,h)=>{const sx=w/36,sz=h/24;x.fillStyle='#4a8f86';x.fillRect(0,0,w,h);x.fillStyle='#c4694a';x.fillRect(4*sx,3*sz,28*sx,15*sz);x.fillStyle='#3f7f9c';x.fillRect(4*sx,8*sz,5.8*sx,5*sz);x.fillRect((32-5.8)*sx,8*sz,5.8*sx,5*sz);x.strokeStyle='#f7f3e8';x.lineWidth=7;x.strokeRect(4*sx,3*sz,28*sx,15*sz);x.beginPath();x.moveTo(18*sx,3*sz);x.lineTo(18*sx,18*sz);x.stroke();x.beginPath();x.arc(18*sx,10.5*sz,1.8*sx,0,TAU);x.stroke();for(const s of[0,1]){const X=s?32:4,d=s?-1:1;x.strokeRect((s?X-5.8:X)*sx,8*sz,5.8*sx,5*sz);x.beginPath();x.arc((X+d*5.8)*sx,10.5*sz,1.8*sx,0,TAU);x.stroke();x.beginPath();x.arc((X+d*1.6)*sx,10.5*sz,6.75*sx,s?Math.PI/2:-Math.PI/2,s?Math.PI*1.5:Math.PI/2);x.stroke()}x.globalCompositeOperation='multiply';for(let i=0;i<4000;i++){x.globalAlpha=.10*r();x.fillStyle='#705a50';x.fillRect(r()*w,r()*h,2+r()*5,2+r()*5)}x.globalAlpha=1})
  };
  const L=(o)=>new THREE.MeshLambertMaterial({vertexColors:true,...o});
  const wallMat=L({map:T.conc});wallMat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vWY;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWY=position.y;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vWY;').replace('#include <color_fragment>','#include <color_fragment>\nfloat hh=vWY<3.7?vWY-.15:vWY-3.75;diffuseColor.rgb*=mix(.80,1.,smoothstep(0.,.7,hh))*mix(.90,1.,smoothstep(3.35,2.7,hh));')};
  const M={paint:L({}),wall:wallMat,grass:L({map:T.grass}),pave:L({map:T.pave}),tile:L({map:T.tile}),asphalt:L({map:T.asphalt}),roof:L({map:T.roof,side:THREE.DoubleSide}),wood:L({map:T.wood}),court:L({map:T.court}),glass:new THREE.MeshLambertMaterial({color:'#cfe9f2',transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide}),lamp:new THREE.MeshBasicMaterial({color:'#fffaf0'})};
  // cahaya lampu di dalam gedung (kotak ruangan) supaya interior terang
  const indoor=m=>{const old=m.onBeforeCompile;m.onBeforeCompile=(s,q)=>{old&&old.call(m,s,q);s.uniforms.uLamp=W.lamp;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vInP;').replace('#include <fog_vertex>','#include <fog_vertex>\nvec4 inP=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ninP=instanceMatrix*inP;\n#endif\nvInP=(modelMatrix*inP).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vInP;uniform vec3 uLamp;float inB(vec3 p,vec4 b,vec2 y){vec2 a=smoothstep(b.xy,b.xy+.08,p.xz)*(1.-smoothstep(b.zw-.08,b.zw,p.xz));return a.x*a.y*step(y.x,p.y)*step(p.y,y.y);}').replace('#include <opaque_fragment>','float inK=max(max(inB(vInP,vec4(-19.98,-29.98,19.98,-21.5),vec2(.1,7.2)),inB(vInP,vec4(-32.95,-15.95,-22.05,9.95),vec2(.1,3.5))),inB(vInP,vec4(24.05,-15.95,32.95,11.95),vec2(.1,3.6)));outgoingLight+=diffuseColor.rgb*uLamp*inK;\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>'in'+m.uuid};
  W.lamp={value:new THREE.Color(.34,.33,.30)};for(const k of['paint','wall','tile','wood'])indoor(M[k]);
  W.mats=M;
  // ---------- tanah ----------
  B.box('grass',-90,-.3,-80,90,0,22,'#ffffff',{s:.16,faces:'Y'});
  B.box('pave',-36,-.2,22,36,.03,24.6,'#ffffff',{s:.5,faces:'YZ'});B.box('asphalt',-90,-.2,24.6,90,.005,33,'#fff',{s:.25,faces:'Y'});B.box('pave',-90,-.2,33,90,.03,36,'#fff',{s:.5,faces:'Yz'});B.box('grass',-90,-.2,36,90,.02,80,'#fff',{s:.16,faces:'Y'});
  B.box('pave',-90,-.2,22,-36,.03,24.6,'#fff',{s:.5,faces:'Y'});B.box('pave',36,-.2,22,90,.03,24.6,'#fff',{s:.5,faces:'Y'});
  for(let x=-88;x<88;x+=5)B.box('paint',x,0,28.7,x+2.4,.012,28.88,'#f3f0e4',{faces:'Y'});
  for(let i=0;i<8;i++)B.box('paint',-3.6+i*.95,0,25.2,-3.1+i*.95,.013,32.4,'#f3f0e4',{faces:'Y'});
  // jalur paving
  const pv=(x0,z0,x1,z1)=>B.box('pave',x0,-.1,z0,x1,.018+r()*.004,z1,'#ffffff',{s:.5,faces:'Y'});
  pv(-4.5,11.8,4.5,22);pv(-22.2,-19,22.2,-16.6);pv(-22.2,-16.6,-18.2,13.6);pv(18.2,-16.6,24,13.6);pv(-18.2,11.8,-4.5,13.6);pv(4.5,11.8,18.2,13.6);pv(20.2,-42,23.8,-19);pv(-23.8,-42,-20.2,-19);pv(-20.2,-34.5,20.2,-31);pv(9,13.6,33,21.4);
  // lapangan
  {const g=new THREE.PlaneGeometry(36,24);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:T.court}));m.position.set(0,.024,-2);m.receiveShadow=true;scene.add(m)}
  B.box('paint',-18.2,0,-14.3,18.2,.10,-14.0,WHITE);B.box('paint',-18.2,0,10.0,18.2,.10,10.3,WHITE);
  // ---------- pembantu dinding ----------
  // dinding sejajar X pada z, dengan bukaan [a,b,lo,hi]
  const wallX=(x0,x1,z,y0,h,ops,c1=CREAM,c2=TEAL,t=.16)=>{const y1=y0+h,zz0=z-t/2,zz1=z+t/2;let x=x0;const seg=(a,b,lo,hi)=>{if(b-a<.01||hi-lo<.01)return;const m=y0+1.0;if(lo<m&&c2){B.box('wall',a,lo,zz0,b,Math.min(hi,m),zz1,c2,{s:.4});if(hi>m)B.box('wall',a,m,zz0,b,hi,zz1,c1,{s:.4})}else B.box('wall',a,lo,zz0,b,hi,zz1,c1,{s:.4})};
    for(const[a,b,lo,hi]of ops.concat([[x1,x1,0,h]])){seg(x,a,y0,y1);if(a>x)addCol(x,zz0,a,zz1,y0,y1);if(b>a){seg(a,b,y0,y0+lo);seg(a,b,y0+hi,y1);if(lo>.05){addCol(a,zz0,b,zz1,y0,y1,{win:1});B.box('glass',a,y0+lo,z-.01,b,y0+hi,z+.01,'#fff',{faces:'Z'});const f='#f4f1e8';for(let q=0;q<=2;q++){const X=lerp(a+.03,b-.03,q/2);B.box('paint',X-.03,y0+lo,z-.05,X+.03,y0+hi,z+.05,f)}B.box('paint',a,y0+lo-.05,z-.13,b,y0+lo,z+.13,f);B.box('paint',a,y0+hi-.03,z-.06,b,y0+hi+.03,z+.06,f)}
        else{const f=WOOD2;B.box('wood',a-.07,y0,z-.10,a,y0+hi+.07,z+.10,f);B.box('wood',b,y0,z-.10,b+.07,y0+hi+.07,z+.10,f);B.box('wood',a,y0+hi,z-.10,b,y0+hi+.07,z+.10,f);addCol(a,zz0,b,zz1,y0+hi,y1,{slab:1})}}x=b}};
  const wallZ=(z0,z1,x,y0,h,ops,c1=CREAM,c2=TEAL,t=.16)=>{const y1=y0+h,a0=x-t/2,a1=x+t/2;let z=z0;const seg=(a,b,lo,hi)=>{if(b-a<.01||hi-lo<.01)return;const m=y0+1.0;if(lo<m&&c2){B.box('wall',a0,lo,a,a1,Math.min(hi,m),b,c2,{s:.4});if(hi>m)B.box('wall',a0,m,a,a1,hi,b,c1,{s:.4})}else B.box('wall',a0,lo,a,a1,hi,b,c1,{s:.4})};
    for(const[a,b,lo,hi]of ops.concat([[z1,z1,0,h]])){seg(z,a,y0,y1);if(a>z)addCol(a0,z,a1,a,y0,y1);if(b>a){seg(a,b,y0,y0+lo);seg(a,b,y0+hi,y1);if(lo>.05){addCol(a0,a,a1,b,y0,y1,{win:1});B.box('glass',x-.01,y0+lo,a,x+.01,y0+hi,b,'#fff',{faces:'X'});const f='#f4f1e8';for(let q=0;q<=2;q++){const Z=lerp(a+.03,b-.03,q/2);B.box('paint',x-.05,y0+lo,Z-.03,x+.05,y0+hi,Z+.03,f)}B.box('paint',x-.13,y0+lo-.05,a,x+.13,y0+lo,b,f);B.box('paint',x-.06,y0+hi-.03,a,x+.06,y0+hi+.03,b,f)}
        else{const f=WOOD2;B.box('wood',x-.10,y0,a-.07,x+.10,y0+hi+.07,a,f);B.box('wood',x-.10,y0,b,x+.10,y0+hi+.07,b+.07,f);B.box('wood',x-.10,y0+hi,a,x+.10,y0+hi+.07,b,f);addCol(a0,a,a1,b,y0+hi,y1,{slab:1})}}z=b}};
  const sign=(txt,w,h,x,y,z,ry,o={})=>{const t=canvasTex(512,Math.round(512*h/w),(c,W0,H0)=>{c.fillStyle=o.bg||'#2f6f6e';c.fillRect(0,0,W0,H0);c.strokeStyle=o.bd||'rgba(255,255,255,.65)';c.lineWidth=8;c.strokeRect(8,8,W0-16,H0-16);c.fillStyle=o.fg||'#fff';c.textAlign='center';c.textBaseline='middle';const L=txt.split('\n');let fs=o.fs||H0*.6/L.length;do{c.font=`700 ${fs}px "Trebuchet MS",Verdana,sans-serif`;fs-=2}while(Math.max(...L.map(l=>c.measureText(l).width))>W0*.88);L.forEach((l,i)=>c.fillText(l,W0/2,H0/2+(i-(L.length-1)/2)*fs*1.2))});
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshLambertMaterial({map:t,side:o.two?THREE.DoubleSide:THREE.FrontSide}));m.position.set(x,y,z);m.rotation.y=ry||0;scene.add(m);return m};
  const plane=(tex,w,h,x,y,z,ry,basic)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),basic?new THREE.MeshBasicMaterial({map:tex}):new THREE.MeshLambertMaterial({map:tex}));m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);return m};
  // ---------- gedung kelas (2 lantai) ----------
  B.box('tile',-20.2,-.1,-30,20.2,FL,-18.8,'#ffffff',{s:.5,faces:'XxYZ'});
  B.box('tile',-15,F2-.2,-30,20.2,F2,-18.8,'#fff',{s:.5});B.box('tile',-20.2,F2-.2,-21.5,-15,F2,-18.8,'#fff',{s:.5});addCol(-15,-30,20.2,-18.8,F2-.2,F2-.01,{slab:1});addCol(-20.2,-21.5,-15,-18.8,F2-.2,F2-.01,{slab:1});
  const top=F2+3.4;B.box('paint',-20.2,top,-30.2,20.2,top+.15,-18.6,'#e9dfc9');addCol(-20.2,-30.2,20.2,-18.6,top,top+.15,{slab:1});
  for(const R of ROOM_POS){const y=R.lv?F2:FL,x0=R.x0,x1=x0+10,i=CLASSES.indexOf(R.name);R.y=y;R.x1=x1;
    wallX(x0,x1,R.z1,y,3.4,[[x0+.6,x0+1.75,0,2.15],[x0+2.7,x0+4.7,1.05,2.5],[x0+5.1,x0+7.1,1.05,2.5],[x0+7.5,x0+9.5,1.05,2.5]]);
    wallX(x0,x1,R.z0,y,3.4,[[x0+.8,x0+3.2,1.05,2.6],[x0+3.8,x0+6.2,1.05,2.6],[x0+6.8,x0+9.2,1.05,2.6]]);
    sign(R.name,1.3,.42,x0+2.15,y+2.72,R.z1+.45,0,{two:1});B.box('paint',x0+1.5,y+2.94,R.z1+.44,x0+2.8,y+2.97,R.z1+.46,DARK);
    // pintu terbuka
    B.box('wood',x0+1.70,y+.02,R.z1-1.12,x0+1.75,y+2.1,R.z1-.04,'#7fa8a0');B.box('paint',x0+1.68,y+1.0,R.z1-1.02,x0+1.77,y+1.04,R.z1-.9,'#d9c27a');
    // papan tulis
    B.box('wood',x0+.09,y+.92,-28.1,x0+.13,y+2.45,-23.4,WOOD2);const cv=document.createElement('canvas');cv.width=1024;cv.height=320;const bt=new THREE.CanvasTexture(cv);bt.colorSpace=THREE.SRGBColorSpace;R.boardTex=bt;R.boardCv=cv;plane(bt,4.5,1.4,x0+.14,y+1.68,-25.75,Math.PI/2);B.box('paint',x0+.13,y+.93,-27.6,x0+.22,y+.97,-23.9,GREY);
    B.box('tile',x0+.08,y,-29.9,x0+2.5,y+.001,-21.6,'#fff',{s:.5,faces:'Y'});
    // meja guru
    B.box('wood',x0+1.7,y+.70,-29.1,x0+2.4,y+.76,-27.7,WOOD);for(const[a,b]of[[1.74,-29.05],[2.32,-29.05],[1.74,-27.8],[2.32,-27.8]])B.box('wood',x0+a,y,b,x0+a+.05,y+.70,b+.05,WOOD2);B.box('wood',x0+2.36,y+.2,-29.08,x0+2.38,y+.70,-27.72,WOOD2);addCol(x0+1.7,-29.1,x0+2.4,-27.7,y,y+.9);
    B.box('paint',x0+1.85,y+.76,-28.9,x0+2.15,y+.80,-28.5,'#c23b52');B.box('paint',x0+1.88,y+.80,-28.88,x0+2.13,y+.83,-28.55,'#3f7fd0');B.cyl('paint',x0+2.2,y+.76,y+.92,-28.0,.04,.045,8,'#4fa36a');
    // lemari belakang + mading
    B.box('wood',x1-.55,y,-29.85,x1-.1,y+1.5,-28.3,'#c79560');B.box('paint',x1-.57,y+.1,-29.08,x1-.55,y+1.4,-29.05,DARK);addCol(x1-.55,-29.85,x1-.1,-28.3,y,y+1.5);B.cyl('paint',x1-.3,y+1.5,y+1.72,-29.4,.10,.13,8,'#d8743f');
    // poster: peta, jadwal, slogan, jam
    plane(canvasTex(512,320,(c,w,h)=>{c.fillStyle='#bfe3ea';c.fillRect(0,0,w,h);c.fillStyle='#7fb069';const isl=[[90,150,60,24,.7],[165,205,52,14,.1],[235,130,46,42,.2],[300,150,22,40,.3],[360,150,16,12,0],[430,165,54,34,.1],[245,214,60,7,.05],[320,218,30,6,.1]];for(const[a,b,p,q,t]of isl){c.beginPath();c.ellipse(a,b,p,q,t,0,TAU);c.fill()}c.fillStyle='#2f4f86';c.font='700 34px sans-serif';c.textAlign='center';c.fillText('PETA INDONESIA',w/2,48);c.strokeStyle='#8a5a33';c.lineWidth=12;c.strokeRect(6,6,w-12,h-12)}),1.9,1.2,x1-.09,y+1.95,-26.6,-Math.PI/2);
    plane(canvasTex(384,512,(c,w,h)=>{c.fillStyle='#fffaf0';c.fillRect(0,0,w,h);c.fillStyle=TEAL2;c.fillRect(0,0,w,74);c.fillStyle='#fff';c.font='700 32px sans-serif';c.textAlign='center';c.fillText('JADWAL '+R.name,w/2,48);['SENIN','SELASA','RABU','KAMIS','JUMAT'].forEach((d,q)=>{c.fillStyle=['#fbe3d6','#e2f1e7','#e3ecf8','#f8efcf','#f0e4f5'][q];c.fillRect(16,90+q*82,w-32,74);c.fillStyle='#444';c.font='700 20px sans-serif';c.textAlign='left';c.fillText(d,28,116+q*82);c.fillStyle='#8a8a8a';for(let z=0;z<3;z++)c.fillRect(130,104+q*82+z*18,120+r()*90,7)})}),.8,1.06,x1-.09,y+1.9,-24.4,-Math.PI/2);
    plane(canvasTex(512,256,(c,w,h)=>{c.fillStyle=['#e8b53a','#d8465f','#3f7fd0','#58b58a','#8d6bd0','#e07b39'][i];c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='800 46px "Trebuchet MS",sans-serif';c.textAlign='center';const q=['Disiplin itu keren!','Rajin pangkal pandai','Berani jujur, hebat!','Kebersihan nomor satu','Mimpi setinggi langit','Sedikit lagi lulus!'][i];c.fillText(q,w/2,h/2+16)}),1.2,.6,x1-.09,y+2.2,-22.8,-Math.PI/2);
    // bendera kecil, jam
    B.cyl('paint',x0+.35,y,y+2.0,-29.4,.012,.012,5,'#d9c27a');B.box('paint',x0+.36,y+1.7,-29.41,x0+.80,y+1.85,-29.39,'#d8232a');B.box('paint',x0+.36,y+1.55,-29.41,x0+.80,y+1.70,-29.39,'#ffffff');
    // lampu + kipas
    for(const X of[2.6,6.8])for(const Z of[-27.6,-23.8])B.box('lamp',x0+X-.6,y+3.34,Z-.09,x0+X+.6,y+3.38,Z+.09,'#fff');
    for(const X of[4.7,8.4]){const f=new THREE.Group(),bm=new THREE.MeshLambertMaterial({color:'#e9e6de'});for(let k=0;k<3;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(.62,.012,.13),bm);b.position.x=.38;const h=new THREE.Group();h.rotation.y=k*TAU/3;h.add(b);f.add(h)}f.position.set(x0+X,y+2.95,-25.7);scene.add(f);W.anim.push(dt=>{f.rotation.y+=dt*7});B.cyl('paint',x0+X,y+2.95,y+3.4,-25.7,.02,.02,6,GREY)}
    // bangku siswa (menghadap barat ke papan)
    const seats=[];for(let rr=0;rr<4;rr++)for(let c=0;c<4;c++){const dx=x0+3.45+rr*1.62,dz=-28.65+c*1.93;seats.push({x:dx+.66,z:dz,y,yaw:-Math.PI/2,sit:.45,table:.74,ax:dx+.70,az:dz+(c<3?.95:-.95),dx,dz});addCol(dx-.24,dz-.55,dx+.24,dz+.55,y,y+.78,{nr:.15});addCol(dx+.50,dz-.20,dx+.90,dz+.20,y,y+.85,{nr:.15})}
    W.seats.push(seats);R.teacher={x:x0+1.25,z:-25.6,y,yaw:Math.PI/2};R.teacherDesk={x:x0+1.35,z:-28.4,y,yaw:Math.PI/2};
  }
  for(const x of[-15,-5,5,15])for(const y of[FL,F2])wallZ(-30,-21.5,x,y,3.4,[],CREAM,TEAL);
  // blok timur gedung: toilet & lab (tertutup)
  for(const y of[FL,F2]){wallX(15,20,-21.5,y,3.4,[[16.2,18.8,1.3,2.3]]);wallX(15,20,-30,y,3.4,[]);wallZ(-30,-21.5,20,y,3.4,[]);sign(y===FL?'TOILET':'LAB KOMPUTER',1.5,.4,17.5,y+2.8,-21.38,0);addCol(15,-30,20,-21.5,y,y+3.4);B.box('wood',19.0,y,-21.44,19.8,y+2.1,-21.40,'#7fa8a0')}
  // tangga
  {const n=11;for(let k=0;k<n;k++){const z1=-21.7-k*.5,z0=z1-.5,h=FL+1.8*(k+1)/n;B.box('tile',-19.85,FL-.1,z0,-17.6,h,z1,'#fff',{s:.5,faces:'YZ'});B.box('paint',-19.85,h-.03,z1-.05,-17.6,h+.004,z1+.004,TEAL,{faces:'YZ'});
      const zz1=-27.2+k*.5,hh=FL+1.8+1.8*(k+1)/n;B.box('tile',-17.4,FL-.1,zz1,-15.1,hh,zz1+.5,'#fff',{s:.5,faces:'YzZ'});B.box('paint',-17.4,hh-.03,zz1-.004,-15.1,hh+.004,zz1+.05,TEAL,{faces:'Yz'})}
    B.box('tile',-19.85,FL-.1,-29.9,-15.1,FL+1.8,-27.2,'#fff',{s:.5,faces:'YZ'});
    wallZ(-30,-18.8,-20.05,FL,7.0,[[-29.2,-27.6,2.8,5.6]],CREAM,TEAL);wallX(-20,-15,-30,FL,7.0,[[-18.8,-16.2,2.8,5.6]],CREAM,TEAL);
    B.box('wall',-17.6,FL,-27.2,-17.4,F2+.1,-21.6,CREAM,{s:.4});addCol(-17.6,-27.2,-17.4,-21.55,0,F2+1.0);B.box('paint',-17.62,F2+.1,-27.2,-17.38,F2+1.0,-21.6,TEAL2);
    B.box('wall',-17.5,FL,-21.66,-15,F2-.2,-21.5,CREAM,{s:.4});addCol(-17.5,-21.7,-15,-21.5,0,3.2);
    // pagar void di lantai 2
    B.box('paint',-20,F2,-21.62,-17.6,F2+1.0,-21.5,TEAL2);addCol(-20,-21.65,-17.5,-21.5,F2-.1,F2+1.1)}
  // koridor: pilar + pagar lantai 2
  for(let x=-20;x<=20;x+=5){B.box('wall',x-.17,FL,-19.12,x+.17,top,-18.8,WHITE,{s:.4});addCol(x-.17,-19.12,x+.17,-18.8,0,top)}
  B.box('paint',-20,F2+.92,-19.06,20,F2+1.02,-18.86,'#e9dfc9');for(let x=-19.7;x<20;x+=.24)B.box('paint',x-.015,F2,-18.98,x+.015,F2+.92,-18.95,TEAL2,{faces:'xXzZ'});addCol(-20.2,-19.1,20.2,-18.85,F2-.1,F2+1.1,{low:1});B.box('paint',20.0,F2,-21.5,20.1,F2+1.0,-18.9,TEAL2);addCol(20,-21.5,20.2,-18.8,F2-.1,F2+1.1);
  B.box('paint',-20.2,F2-.24,-18.86,20.2,F2+.02,-18.74,TEAL);
  // atap genteng gedung kelas
  const roof=(x0,x1,z0,z1,y,h,ov=.7)=>{const a=x0-ov,b=x1+ov,c=z0-ov,d=z1+ov,zm=(c+d)/2,s=.45,in2=Math.min((d-c)/2,(b-a)/2)*.9,l=hyp(h,zm-c),p=a+in2,q=b-in2;const nz=h/l,ny=(zm-c)/l;
    B.face('roof',[[a,y,d],[b,y,d],[q,y+h,zm],[p,y+h,zm]],[0,ny,nz],[[a*s,0],[b*s,0],[q*s,l*s],[p*s,l*s]],'#fff');B.face('roof',[[b,y,c],[a,y,c],[p,y+h,zm],[q,y+h,zm]],[0,ny,-nz],[[b*s,0],[a*s,0],[p*s,l*s],[q*s,l*s]],'#fff');
    const l2=hyp(h,in2),nx=h/l2;B.face('roof',[[a,y,c],[a,y,d],[p,y+h,zm]],[-nx,in2/l2,0],[[c*s,0],[d*s,0],[zm*s,l2*s]],'#fff');B.face('roof',[[b,y,d],[b,y,c],[q,y+h,zm]],[nx,in2/l2,0],[[d*s,0],[c*s,0],[zm*s,l2*s]],'#fff');
    B.box('paint',p-.1,y+h-.05,zm-.12,q+.1,y+h+.10,zm+.12,'#a8452f');B.box('paint',a,y-.14,d-.06,b,y+.04,d+.02,WHITE);B.box('paint',a,y-.14,c-.02,b,y+.04,c+.06,WHITE);B.box('paint',a-.02,y-.14,c,a+.06,y+.04,d,WHITE);B.box('paint',b-.06,y-.14,c,b+.02,y+.04,d,WHITE)};
  roof(-20.2,20.2,-30.2,-18.6,top+.15,2.9,.9);
  // ---------- blok barat: ruang guru, perpustakaan, UKS ----------
  const wb=3.2;B.box('tile',-33,-.1,-16,-22,FL,10,'#fff',{s:.5,faces:'XxYZz'});B.box('paint',-33.1,FL+wb,-16.1,-21.9,FL+wb+.12,10.1,'#e9dfc9');addCol(-33,-16,-22,10,FL+wb,FL+wb+.1,{slab:1});
  wallZ(-16,10,-33,FL,wb,[[-14.5,-12.5,1.05,2.5],[-11.5,-9.5,1.05,2.5],[-6.5,-4.5,1.05,2.5],[-3,-1,1.05,2.5],[.5,2.5,1.05,2.5],[6,8,1.05,2.5]]);
  wallZ(-16,10,-24.2,FL,wb,[[-15,-13.9,0,2.15],[-13,-11,1.05,2.5],[-10.5,-8.5,1.05,2.5],[-7,-5,1.05,2.5],[-4.2,-2.2,1.05,2.5],[1.6,2.8,0,2.15],[4.6,5.7,0,2.15],[6.8,8.8,1.05,2.5]]);
  wallX(-33,-24.2,-16,FL,wb,[]);wallX(-33,-24.2,-8,FL,wb,[]);wallX(-33,-24.2,4,FL,wb,[]);wallX(-33,-24.2,10,FL,wb,[]);roof(-33,-22,-16,10,FL+wb+.12,2.2);
  for(const z of[-15.8,-9.4,-3,3.4,9.8]){B.box('wall',-22.3,FL,z-.15,-22.0,FL+wb,z+.15,WHITE,{s:.4});addCol(-22.3,z-.15,-22,z+.15,0,3)}
  sign('RUANG GURU',1.8,.42,-24.10,FL+2.62,-12.9,Math.PI/2);sign('PERPUSTAKAAN',2.1,.42,-24.10,FL+2.62,-.2,Math.PI/2,{bg:'#8a5a33'});sign('UKS',1.0,.42,-24.10,FL+2.62,7.6,Math.PI/2,{bg:'#c23b52'});
  W.spots.guru=[];for(let i=0;i<4;i++)for(let j=0;j<2;j++){const x=-31.7+i*1.95,z=-14.2+j*3.9;B.box('wood',x-.6,FL+.70,z-.32,x+.6,FL+.75,z+.32,'#c79560');B.box('wood',x-.56,FL,z-.28,x-.2,FL+.70,z+.28,WOOD);B.box('paint',x+.1,FL+.75,z-.2,x+.4,FL+.85,z+.05,['#e9e6de','#d8465f','#3f7fd0','#e8b53a'][i]);addCol(x-.6,z-.32,x+.6,z+.32,FL,FL+.8);B.box('paint',x-.24,FL+.40,z+.45,x+.24,FL+.46,z+.90,DARK);B.box('paint',x-.22,FL+.46,z+.86,x+.22,FL+.95,z+.91,DARK);B.box('paint',x-.03,FL,z+.62,x+.03,FL+.40,z+.68,GREY);W.spots.guru.push({x,z:z+.62,y:FL,yaw:Math.PI,sit:.46,table:.75,ax:x+.95,az:z+.7})}
  // perpustakaan: rak + meja baca
  const books=canvasTex(512,512,(c,w,h)=>{c.fillStyle='#5b3b22';c.fillRect(0,0,w,h);for(let j=0;j<4;j++){let x=6;while(x<w-10){const bw=9+r()*16,bh=70+r()*36;c.fillStyle=['#c23b52','#3f7fd0','#e8b53a','#58b58a','#8d6bd0','#e07b39','#f0ece0','#2f4f86','#9a4a2f'][Math.floor(r()*9)];c.fillRect(x,j*128+118-bh,bw,bh);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(x+2,j*128+118-bh*.75,bw-4,6);x+=bw+1.5}c.fillStyle='#a06a3c';c.fillRect(0,j*128+118,w,10)}});
  const bm=new THREE.MeshLambertMaterial({map:books});for(let k=0;k<4;k++){const x=-32.2+k*1.75;B.box('wood',x-.18,FL,-7.6,x+.18,FL+2.05,-3.6,WOOD2);addCol(x-.2,-7.6,x+.2,-3.6,FL,FL+2.1);for(const s of[1,-1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(3.9,1.95),bm);m.position.set(x+s*.19,FL+1.03,-5.6);m.rotation.y=s*Math.PI/2;scene.add(m)}}
  W.spots.perpus=[];for(let k=0;k<3;k++){const x=-31.2+k*2.4;B.box('wood',x-.5,FL+.70,-2.2,x+.5,FL+.75,2.8,WOOD);for(const z of[-2.1,2.7])for(const q of[-.42,.42])B.box('wood',x+q-.03,FL,z-.03,x+q+.03,FL+.70,z+.03,WOOD2);addCol(x-.5,-2.2,x+.5,2.8,FL,FL+.8);for(const s of[1,-1])for(const z of[-1.4,.3,2.0]){const X=x+s*.72;stool(X,FL,z);W.spots.perpus.push({x:X,z,y:FL,yaw:s>0?-Math.PI/2:Math.PI/2,sit:.45,table:.75,ax:X,az:z+.85})}}
  // UKS
  W.spots.uks=[];for(const z of[5.6,8.4]){B.box('paint',-32.7,FL+.35,z-.5,-30.7,FL+.52,z+.5,WHITE);B.box('paint',-32.7,FL+.52,z-.38,-32.2,FL+.62,z+.38,'#bfe3ea');B.box('paint',-31.7,FL+.52,z-.51,-30.68,FL+.56,z+.51,'#8cc3bd');for(const a of[-32.6,-30.8])for(const b of[-.4,.4])B.box('paint',a-.03,FL,z+b-.03,a+.03,FL+.35,z+b+.03,GREY);addCol(-32.7,z-.5,-30.7,z+.5,FL,FL+.6);W.spots.uks.push({x:-30.2,z,y:FL,yaw:Math.PI/2})}
  B.box('paint',-25.2,FL+1.2,9.75,-24.6,FL+1.8,9.9,WHITE);B.box('paint',-24.95,FL+1.28,9.73,-24.85,FL+1.72,9.76,'#d8232a');B.box('paint',-25.1,FL+1.45,9.73,-24.7,FL+1.55,9.76,'#d8232a');
  function stool(x,y,z,c='#d8743f'){B.cyl('paint',x,y+.40,y+.45,z,.18,.18,10,c);for(const[a,b]of[[-.1,-.1],[.1,-.1],[-.1,.1],[.1,.1]])B.box('paint',x+a-.015,y,z+b-.015,x+a+.015,y+.40,z+b+.015,GREY,{faces:'xXzZ'})}
  // ---------- blok timur: kantin + dojo ----------
  B.box('tile',24,-.1,-16,33,FL,12,'#fff',{s:.5,faces:'xYZz'});B.box('paint',23.8,FL+wb,-16.1,33.1,FL+wb+.12,12.1,'#e9dfc9');addCol(24,-16,33,12,FL+wb,FL+wb+.1,{slab:1});roof(24,33,-16,12,FL+wb+.12,2.2);
  wallZ(-16,12,33,FL,wb,[[-14,-12,1.6,2.5],[2.5,5,1.05,2.5],[7,9.5,1.05,2.5]],'#f6e6c4','#d8743f');wallX(24,33,-16,FL,wb,[],'#f6e6c4','#d8743f');wallX(24,33,0,FL,wb,[],'#f6e6c4','#d8743f');wallX(24,33,12,FL,wb,[],'#f6e6c4','#6d5bb0');
  for(const z of[-15.8,-10.6,-5.3,0,4,8,11.8]){B.box('wall',24,FL,z-.15,24.3,FL+wb,z+.15,WHITE,{s:.4});addCol(24,z-.15,24.3,z+.15,0,3)}
  sign('KANTIN SEHAT BU SRI',4.6,.62,23.92,FL+2.85,-8,-Math.PI/2,{bg:'#d8743f'});sign('DOJO & RUANG LATIHAN',4.2,.55,23.92,FL+2.85,6,-Math.PI/2,{bg:'#6d5bb0'});
  W.spots.kantin=[];for(let k=0;k<4;k++){const z=-14.1+k*3.45;B.box('wood',25.6,FL+.70,z-.38,29.4,FL+.75,z+.38,['#e8b53a','#58b58a','#e07b7b','#6fa8d8'][k]);for(const x of[25.8,29.2])B.box('paint',x-.04,FL,z-.25,x+.04,FL+.70,z+.25,GREY);addCol(25.6,z-.38,29.4,z+.38,FL,FL+.8);for(const s of[1,-1]){B.box('wood',25.6,FL+.40,z+s*.78-.16,29.4,FL+.45,z+s*.78+.16,WOOD);for(const x of[25.9,29.1])B.box('paint',x-.03,FL,z+s*.78-.1,x+.03,FL+.40,z+s*.78+.1,GREY);addCol(25.6,z+s*.78-.16,29.4,z+s*.78+.16,FL,FL+.5);for(const x of[26.1,27.0,27.9,28.8])W.spots.kantin.push({x,z:z+s*.78,y:FL,yaw:s>0?Math.PI:0,sit:.45,table:.75,ax:x<27.5?25.1:29.9,az:z+s*.80,food:1})}
    for(let q=0;q<4;q++){const x=26.1+q*.9;for(const s of[1,-1]){B.cyl('paint',x,FL+.75,FL+.79,z+s*.20,.09,.12,10,'#fdfaf2');B.cyl('paint',x,FL+.78,FL+.82,z+s*.20,.085,.03,8,['#c98b4a','#e2b04a','#b5532f','#e8dfc8'][(q+k)%4]);B.cyl('paint',x+.22,FL+.75,FL+.87,z+s*.12,.03,.035,8,['#e07b39','#7fc3d8','#c23b52'][q%3])}}}
  // etalase
  B.box('wood',31.2,FL,-14.6,31.9,FL+.95,-2.6,'#d8743f');B.box('wood',31.1,FL+.95,-14.7,32.0,FL+1.0,-2.5,WHITE);addCol(31.1,-14.7,32.0,-2.5,FL,FL+1.1);B.box('glass',31.3,FL+1.0,-13.8,31.3,FL+1.5,-3.4,'#fff',{faces:'x'});B.box('paint',31.28,FL+1.5,-13.9,31.95,FL+1.53,-3.3,GREY);
  for(let k=0;k<16;k++){const z=-13.5+k*.63;B.cyl('paint',31.62,FL+1.0,FL+1.08,z,.17,.2,10,'#f4f1e8');B.cyl('paint',31.62,FL+1.08,FL+1.14,z,.17,.07,9,['#c98b4a','#e2b04a','#b5532f','#7fb069','#e8dfc8'][k%5])}
  for(let k=0;k<6;k++){B.box('paint',31.0,FL+2.30,-14.6+k*2,31.05,FL+2.62,-12.6+k*2,k%2?'#f7f5ef':'#d8465f');B.face('paint',[[31.0,FL+2.62,-14.6+k*2],[31.0,FL+2.62,-12.6+k*2],[32.2,FL+2.95,-12.6+k*2],[32.2,FL+2.95,-14.6+k*2]],[-.26,.96,0],[[0,0],[1,0],[1,1],[0,1]],k%2?'#f7f5ef':'#d8465f')}
  sign('Nasi goreng 8rb • Mie ayam 7rb\nEs teh 3rb • Gorengan 1rb',3.0,.8,32.9,FL+2.05,-8.4,-Math.PI/2,{bg:'#2d3a36'});
  W.spots.ibukantin={x:32.45,z:-8.5,y:FL,yaw:-Math.PI/2};W.spots.beli={x:30.6,z:-8.5,y:FL,yaw:Math.PI/2};W.spots.antre=[];for(let k=0;k<5;k++)W.spots.antre.push({x:30.55,z:-12.6+k*2.1,y:FL,yaw:Math.PI/2});
  // dojo
  B.box('paint',25.2,FL,1.4,32.2,FL+.05,10.6,'#c9d8a8',{faces:'xXYzZ'});B.box('paint',26.4,FL+.05,2.6,31.0,FL+.055,9.4,'#c4694a',{faces:'Y'});
  W.bags=[];for(const z of[3.4,8.6]){B.box('paint',31.4,FL+2.7,z-.05,33,FL+2.8,z+.05,DARK);const g=new THREE.Group();const m=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,1.05,14),new THREE.MeshLambertMaterial({color:'#b5322f'}));m.position.y=-1.15;m.castShadow=true;const c=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.65,5),new THREE.MeshLambertMaterial({color:'#555'}));c.position.y=-.32;const st=new THREE.Mesh(new THREE.CylinderGeometry(.195,.195,.12,14),new THREE.MeshLambertMaterial({color:'#f4f1e8'}));st.position.y=-1.1;g.add(m,c,st);g.position.set(31.5,FL+2.7,z);scene.add(g);const b={x:31.5,z,y:FL,g,vx:0,vz:0};W.bags.push(b);W.anim.push(dt=>{b.vx+=(-22*g.rotation.x-1.6*b.vx)*dt;b.vz+=(-22*g.rotation.z-1.6*b.vz)*dt;g.rotation.x+=b.vx*dt;g.rotation.z+=b.vz*dt});addCol(31.25,z-.22,31.75,z+.22,FL,FL+1.8)}
  W.spots.dojo=[[27.2,3.6,.8],[28.6,3.6,-.8],[27.2,6,.6],[29.0,6,-1.6],[27.2,8.4,1.2],[28.8,8.6,-1.8],[30.6,3.4,Math.PI/2],[30.6,8.6,Math.PI/2]].map(([x,z,yaw],i)=>({x,z,y:FL+.05,yaw,bag:i>5}));
  // ---------- gerbang, pagar, pos satpam ----------
  const fence=(x0,z0,x1,z1)=>{const ho=Math.abs(x1-x0)>Math.abs(z1-z0),n=Math.max(1,Math.round((ho?x1-x0:z1-z0)/3));if(ho){B.box('wall',x0,0,z0-.12,x1,.75,z0+.12,CREAM,{s:.4});B.box('paint',x0,.75,z0-.15,x1,.82,z0+.15,TEAL);B.box('paint',x0,2.0,z0-.03,x1,2.06,z0+.03,TEAL2);for(let x=x0+.1;x<x1;x+=.2)B.box('paint',x-.014,.82,z0-.014,x+.014,2.2,z0+.014,TEAL2,{faces:'xXzZ'});for(let i=0;i<=n;i++){const x=lerp(x0,x1,i/n);B.box('wall',x-.2,0,z0-.2,x+.2,2.35,z0+.2,WHITE,{s:.4});B.box('paint',x-.25,2.35,z0-.25,x+.25,2.45,z0+.25,TEAL)}addCol(x0,z0-.2,x1,z0+.2,0,3,{low:1});addCol(x0,z0-.2,x1,z0+.2,0,2.3,{slab:1})}};
  fence(-36,22,-4,22);fence(4,22,36,22);
  const wall=(x0,z0,x1,z1)=>{B.box('wall',x0,0,z0,x1,2.5,z1,'#e8dcc4',{s:.4});B.box('paint',x0-.05,2.5,z0-.05,x1+.05,2.62,z1+.05,TEAL);addCol(x0,z0,x1,z1,0,3.2)};wall(-36.2,-43,-36,22);wall(36,-43,36.2,22);wall(-36.2,-43.2,36.2,-43);
  addCol(-90,33.3,90,34,0,4,{inv:1});addCol(-40,22,-38.5,34,0,4,{inv:1});addCol(38.5,22,40,34,0,4,{inv:1});
  for(const s of[-1,1]){B.box('wall',s*4.6-.6,0,21.4,s*4.6+.6,3.6,22.6,WHITE,{s:.4});B.box('paint',s*4.6-.7,3.6,21.3,s*4.6+.7,3.75,22.7,TEAL);addCol(s*4.6-.6,21.4,s*4.6+.6,22.6,0,4)}
  B.box('paint',-5.4,3.75,21.6,5.4,4.75,22.4,TEAL2);roof(-5.6,5.6,21.5,22.5,4.75,.9,.35);sign('SMA NUSANTARA 1',8.6,.8,0,4.25,22.42,0,{bg:'#2f6f6e'});sign('SELAMAT BELAJAR',8.6,.8,0,4.25,21.58,Math.PI,{bg:'#2f6f6e'});
  {const g=new THREE.Group(),m=new THREE.MeshLambertMaterial({color:TEAL2});for(let k=0;k<27;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(.035,1.7,.035),m);b.position.set(-3.9+k*.3,.95,0);g.add(b)}for(const y of[.12,1.0,1.8]){const b=new THREE.Mesh(new THREE.BoxGeometry(7.9,.06,.05),m);b.position.y=y;g.add(b)}g.position.set(-8,0,21.7);g.traverse(o=>{o.castShadow=true});scene.add(g);W.gate={g,open:1,t:1,col:addCol(-4,21.6,4,21.8,0,2.2,{low:1,off:true})};W.anim.push(dt=>{const G=W.gate;G.t=clamp(G.t+(G.open?dt:-dt)*.5,0,1);g.position.x=lerp(0,-8.2,smooth(0,1,G.t));G.col.off=G.t>.4})}
  B.box('wall',6.2,0,18.6,8.6,2.7,21.2,WHITE,{s:.4});B.box('glass',6.18,1.1,19.0,6.18,2.1,20.8,'#fff',{faces:'x'});B.box('paint',6.16,1.05,18.9,6.22,2.15,20.9,'#5f7d86');addCol(6.2,18.6,8.6,21.2,0,2.7);roof(6.2,8.6,18.6,21.2,2.7,.9,.4);sign('POS SATPAM',1.4,.34,7.4,2.45,18.58,Math.PI,{bg:'#2f4f86'});W.spots.satpam={x:5.2,z:20.2,y:0,yaw:-Math.PI/2};
  // tiang bendera + mimbar
  B.cyl('paint',0,0,.35,-15.4,.9,.75,16,WHITE);B.cyl('paint',0,.35,.6,-15.4,.55,.45,16,TEAL);B.cyl('paint',0,.6,9.2,-15.4,.05,.035,8,'#e9e9ec');B.cyl('paint',0,9.2,9.35,-15.4,.08,.02,8,'#e8b53a');addCol(-.8,-16.2,.8,-14.6,0,2);
  {const g=new THREE.PlaneGeometry(1.8,1.2,16,6);g.translate(.9,0,0);const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,map:canvasTex(32,32,(c)=>{c.fillStyle='#d8121f';c.fillRect(0,0,32,16);c.fillStyle='#fff';c.fillRect(0,16,32,16)})});m.onBeforeCompile=s=>{s.uniforms.uTime=GU.uTime;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;').replace('#include <begin_vertex>','#include <begin_vertex>\nfloat fw=position.x*.5;transformed.z+=sin(position.x*3.4-uTime*4.6+position.y)*.17*fw;transformed.y+=sin(position.x*2.1-uTime*3.1)*.06*fw-position.x*.05;')};const f=new THREE.Mesh(g,m);f.position.set(.04,8.5,-15.4);f.castShadow=true;scene.add(f);W.flag={m:f,target:8.5};W.anim.push(dt=>{f.position.y=damp(f.position.y,W.flag.target,W.flag.k||.3,dt)})}
  B.box('wood',-5.0,0,-14.9,-3.6,.4,-13.7,WOOD);B.box('wood',-4.8,.4,-13.95,-3.8,1.4,-13.75,WOOD2);B.box('paint',-4.6,.8,-13.75,-4.0,1.2,-13.73,'#e8b53a');addCol(-4.8,-14,-3.8,-13.7,0,1.5);W.spots.mimbar={x:-4.3,z:-14.3,y:.4,yaw:0};
  // ring basket
  W.hoops=[];for(const s of[-1,1]){const x=s*14.4;B.cyl('paint',x+s*.9,0,3.2,-3.5,.09,.08,8,DARK);B.box('paint',Math.min(x,x+s*.9),3.1,-3.55,Math.max(x,x+s*.9),3.2,-3.45,DARK);B.box('paint',x-.03,2.85,-4.4,x+.03,3.95,-2.6,WHITE);B.box('paint',x-s*.035-.01,3.05,-3.8,x-s*.035+.01,3.5,-3.2,'#d8465f');const t=new THREE.Mesh(new THREE.TorusGeometry(.23,.018,6,18),new THREE.MeshLambertMaterial({color:'#e2574c'}));t.rotation.x=Math.PI/2;t.position.set(x-s*.27,3.05,-3.5);scene.add(t);W.hoops.push({x:x-s*.27,y:3.05,z:-3.5});addCol(x+s*.9-.12,-3.62,x+s*.9+.12,-3.38,0,3.2)}
  // ---------- taman ----------
  W.spots.taman=[];const bench=(x,z,yaw,to='taman')=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=(a,b)=>[x+a*c+b*s,z-a*s+b*c];const bx=(a0,b0,a1,b1,y0,y1,col)=>{const p=P(a0,b0),q=P(a1,b1);B.box('wood',Math.min(p[0],q[0]),y0,Math.min(p[1],q[1]),Math.max(p[0],q[0]),y1,Math.max(p[1],q[1]),col)};
    for(let k=0;k<3;k++)bx(-.85,-.20+k*.14,.85,-.09+k*.14,.41,.45,WOOD);for(let k=0;k<2;k++)bx(-.85,-.29,.85,-.25,.58+k*.17,.70+k*.17,WOOD);for(const a of[-.7,.7]){bx(a-.03,-.29,a+.03,.20,.36,.41,DARK);bx(a-.03,-.28,a+.03,-.24,0,.88,DARK);bx(a-.03,.14,a+.03,.18,0,.41,DARK)}
    const p=P(-.85,-.3),q=P(.85,.22);addCol(Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[0],q[0]),Math.max(p[1],q[1]),0,.9);const b=[];for(const a of[-.36,.36]){const w=P(a,.02),e=P(a,.72);b.push({x:w[0],z:w[1],y:0,yaw,sit:.45,ax:e[0],az:e[1]})}W.spots[to].push(b[0],b[1]);b[0].mate=b[1];b[1].mate=b[0]};
  bench(-30,16,0);bench(-25,16,0);bench(-20,16.2,0);bench(-30,20.6,Math.PI);bench(-25,20.6,Math.PI);bench(-20,20.6,Math.PI);bench(-14.5,16,0);bench(-10.5,16,0);
  W.spots.koridor=[];const cb=(x,y)=>{const o=W.spots.koridor.length;B.box('wood',x-.8,y+.41,-21.32,x+.8,y+.46,-20.95,WOOD);for(const a of[-.7,.7])B.box('wood',x+a-.04,y,-21.3,x+a+.04,y+.41,-20.98,WOOD2);addCol(x-.8,-21.35,x+.8,-20.95,y,y+.5);const L=[-.4,.4].map(a=>({x:x+a,z:-21.1,y,yaw:0,sit:.46,ax:x+a,az:-20.55}));L[0].mate=L[1];L[1].mate=L[0];W.spots.koridor.push(...L)};
  for(const y of[FL,F2])for(const x of[-9,1,11])cb(x,y);
  // kolam kecil
  B.cyl('paint',-15.5,0,.32,18.8,1.7,1.7,24,'#cfc6b4');{const m=new THREE.Mesh(new THREE.CircleGeometry(1.5,24),new THREE.MeshLambertMaterial({color:'#5fb3c4',transparent:true,opacity:.92}));m.rotation.x=-Math.PI/2;m.position.set(-15.5,.33,18.8);m.receiveShadow=true;scene.add(m)}addCol(-17,17.4,-14,20.2,0,.6,{low:1});B.cyl('paint',-15.5,.3,.9,18.8,.14,.10,10,WHITE);B.cyl('paint',-15.5,.9,.98,18.8,.45,.55,14,WHITE);
  // ---------- parkiran (wilayah Tolla) ----------
  B.box('paint',12,2.5,14.2,32,2.58,17.4,'#7f93a0');addCol(12,14.2,32,17.4,2.5,2.6,{slab:1});for(const x of[12.2,18.8,25.4,31.8])for(const z of[14.4,17.2]){B.box('paint',x-.05,0,z-.05,x+.05,2.5,z+.05,GREY);addCol(x-.08,z-.08,x+.08,z+.08,0,2.5)}
  sign('PARKIR SISWA',2.4,.45,14.5,2.25,14.18,Math.PI,{bg:'#2f4f86',two:1});
  const mp=[],pt=(g,c,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{const G=g.index?g.toNonIndexed():g.clone();G.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz)));mp.push([G,c])};
  const moto=(x,z,c)=>{const tr=new THREE.TorusGeometry(.235,.055,6,16),dk=new THREE.CylinderGeometry(.13,.13,.05,10),cy=new THREE.CylinderGeometry(1,1,1,10),bx=new THREE.BoxGeometry(1,1,1),sp=new THREE.SphereGeometry(1,10,7);for(const d of[-.62,.58]){pt(tr,'#23252b',x,.29,z+d,0,Math.PI/2,0);pt(dk,'#b9bec6',x,.29,z+d,0,0,Math.PI/2)}
    pt(sp,c,x,.62,z+.40,.1,0,0,.15,.15,.42);pt(sp,'#23252b',x,.77,z+.36,-.06,0,0,.14,.07,.42);pt(bx,c,x,.40,z-.02,0,0,0,.24,.10,.46);pt(sp,c,x,.62,z-.36,-.35,0,0,.17,.34,.10);pt(sp,c,x,.98,z-.42,0,0,0,.15,.12,.14);pt(sp,'#fff6d8',x,.97,z-.53,0,0,0,.09,.07,.05);pt(sp,c,x,.56,z-.63,0,0,0,.075,.05,.24);pt(cy,'#9aa0a8',x+.05,.52,z-.55,.32,0,0,.018,.55,.018);pt(cy,'#9aa0a8',x-.05,.52,z-.55,.32,0,0,.018,.55,.018);pt(cy,'#23252b',x,1.05,z-.36,0,0,Math.PI/2,.018,.62,.018);pt(sp,'#d8232a',x,.70,z+.80,0,0,0,.07,.045,.04);pt(cy,'#9aa0a8',x+.17,.34,z+.42,Math.PI/2,0,0,.045,.5,.045);pt(bx,'#5b5f68',x,.32,z+.22,0,0,0,.16,.16,.34);for(const k of[-1,1])pt(sp,'#23252b',x+k*.24,1.20,z-.36,0,0,0,.05,.035,.012);addCol(x-.25,z-.85,x+.25,z+.85,0,1)};
  for(let k=0;k<12;k++)if(k!==5&&k!==6)moto(13.2+k*1.5,15.8,['#c23b52','#2f4f86','#23252b','#e8b53a','#3f8f8a','#f0ece0'][k%6]);
  {const P=[],N=[],C=[],col=new THREE.Color();for(const[G,c]of mp){col.set(c);const a=G.attributes.position.array,n=G.attributes.normal.array;for(let i=0;i<a.length;i++){P.push(a[i]);N.push(n[i])}for(let i=0;i<a.length/3;i++)C.push(col.r,col.g,col.b)}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));G.setAttribute('color',new THREE.Float32BufferAttribute(C,3));const m=new THREE.Mesh(G,new THREE.MeshLambertMaterial({vertexColors:true}));m.castShadow=m.receiveShadow=true;scene.add(m)}
  W.spots.tolla=[[21.4,19.0,Math.PI],[20.0,18.6,2.2],[22.8,18.6,-2.2],[19.6,20.0,1.2],[23.2,20.0,-1.2]].map(([x,z,yaw])=>({x,z,y:0,yaw}));
  // ---------- belakang sekolah (markas Bagas) ----------
  B.box('wall',9,0,-41.6,17,2.7,-37.2,'#b9aa8c',{s:.4});addCol(9,-41.6,17,-37.2,0,2.7);roof(9,17,-41.6,-37.2,2.7,1.0,.4);B.box('wood',12,0,-37.2,13.6,2.1,-37.14,'#6b4a2f');sign('GUDANG',1.2,.32,12.8,2.35,-37.12,0,{bg:'#4a4238'});
  plane(canvasTex(1024,320,(c,w,h)=>{c.fillStyle='#d9ccb0';c.fillRect(0,0,w,h);const G=[['MACAN',90,190,130,'#d8232a',-.06],['BELAKANG',470,220,100,'#2f4f86',.03],['BAGAS 01',720,110,70,'#23252b',-.08]];c.textAlign='left';for(const[t,x,y,s,k,a]of G){c.save();c.translate(x,y);c.rotate(a);c.font=`900 ${s}px Impact,"Arial Black",sans-serif`;c.lineWidth=16;c.strokeStyle='#fff';c.strokeText(t,0,0);c.fillStyle=k;c.fillText(t,0,0);c.restore()}for(let i=0;i<30;i++){c.fillStyle=['#d8232a','#2f4f86','#e8b53a'][i%3];c.globalAlpha=.5;c.beginPath();c.arc(r()*w,r()*h,3+r()*9,0,TAU);c.fill()}c.globalAlpha=1}),7.6,2.3,-6,1.2,-42.95,0);
  for(const[x,z,h]of[[-1.5,-41.8,1],[-1.4,-40.7,.6],[3.4,-42,1.1],[5.6,-41.9,.7]]){B.box('wood',x-.45,0,z-.45,x+.45,h,z+.45,WOOD);B.box('wood',x-.47,h*.45,z-.47,x+.47,h*.55,z+.47,WOOD2);addCol(x-.47,z-.47,x+.47,z+.47,0,h)}
  for(let k=0;k<4;k++)B.cyl('paint',-11+(k%2)*.1,k*.22,k*.22+.21,-41.4,.42,.42,14,'#2b2d33');addCol(-11.5,-41.9,-10.5,-40.9,0,.9);
  W.spots.bagas=[{x:-1.35,z:-40.72,y:0,yaw:0,sit:.6,ax:-1.35,az:-39.9},{x:.6,z:-40.2,y:0,yaw:-.5},{x:-3.4,z:-40.2,y:0,yaw:.6},{x:2.0,z:-39.0,y:0,yaw:-1.0},{x:-4.6,z:-38.9,y:0,yaw:1.1}];
  // ---------- pernak-pernik ----------
  const pot=(x,y,z)=>{B.cyl('paint',x,y,y+.38,z,.16,.22,10,'#c4694a');addCol(x-.2,z-.2,x+.2,z+.2,y,y+.8);W.plants.push([x,y+.36,z])};W.plants=[];
  for(const x of[-14,-4.2,5.8,14.4])pot(x,FL,-19.4);for(const z of[-12.6,-6.2,.2,6.6])pot(-22.5,FL,z);for(const x of[-12,-2,8])pot(x,F2,-19.45);
  const bins=(x,z,y=0)=>{['#58b58a','#e8b53a','#d8465f'].forEach((c,i)=>{B.cyl('paint',x+i*.42,y,y+.7,z,.16,.19,10,c);B.cyl('paint',x+i*.42,y+.7,y+.75,z,.20,.20,10,DARK)});addCol(x-.2,z-.2,x+1.05,z+.2,y,y+.8)};bins(8.4,14.3);bins(-6.6,14.3);bins(22.4,-17.4);bins(-20.6,-17.4);
  plane(canvasTex(1024,512,(c,w,h)=>{c.fillStyle='#8a5a33';c.fillRect(0,0,w,h);c.fillStyle='#d9b98a';c.fillRect(18,18,w-36,h-36);const n=['PENSI 2026','LOMBA 17-AN','EKSKUL SILAT','OSIS NEWS','INFO SNBP','PUISI'];n.forEach((t,i)=>{const x=50+(i%3)*320,y=46+Math.floor(i/3)*225;c.save();c.translate(x+130,y+90);c.rotate((r()-.5)*.08);c.fillStyle=['#fffaf0','#fbe3d6','#e2f1e7','#e3ecf8','#f8efcf','#f0e4f5'][i];c.fillRect(-130,-90,260,185);c.fillStyle='#d8232a';c.beginPath();c.arc(0,-84,8,0,TAU);c.fill();c.fillStyle='#333';c.font='800 30px sans-serif';c.textAlign='center';c.fillText(t,0,-40);c.fillStyle='#aaa';for(let q=0;q<5;q++)c.fillRect(-100,-14+q*20,140+r()*60,8);c.restore()})}),2.6,1.3,-19.94,FL+1.75,-20.2,Math.PI/2);
  // tanaman hias & semak
  // ---------- terapkan ----------
  for(const k in B.m){const m=new THREE.Mesh(B.geo(k),M[k]);m.receiveShadow=k!=='glass'&&k!=='lamp';m.castShadow=!['grass','pave','asphalt','glass','lamp'].includes(k);if(k==='glass')m.renderOrder=5;m.matrixAutoUpdate=false;scene.add(m)}
  buildDesks(scene);buildNature(scene,r);buildTown(scene,r);buildSky(scene);buildNav();
}
function mergeColored(parts){const B=new MB();for(const p of parts)B.box('a',...p);return B.geo('a')}
function buildDesks(scene){
  const wd='#c99a63',mt='#5f6b78',desk=mergeColored([[-.24,.70,-.55,.24,.74,.55,wd],[-.22,.52,-.50,.18,.54,.50,'#a97c4c'],[.18,.50,-.52,.21,.70,.52,'#a97c4c'],[-.21,0,-.52,-.17,.70,-.48,mt],[.17,0,-.52,.21,.70,-.48,mt],[-.21,0,.48,-.17,.70,.52,mt],[.17,0,.48,.21,.70,.52,mt],
    [.48,.41,-.20,.88,.45,.20,wd],[.86,.58,-.20,.90,.86,.20,wd],[.49,0,-.19,.52,.41,-.16,mt],[.49,0,.16,.52,.41,.19,mt],[.86,0,-.19,.89,.86,-.16,mt],[.86,0,.16,.89,.86,.19,mt]]);
  // meja menghadap barat: kursi di timur meja; bangun dengan sisi depan di -x
  const S=W.seats.flat(),m=new THREE.InstancedMesh(desk,W.mats.wood,S.length),M4=new THREE.Matrix4();S.forEach((s,i)=>m.setMatrixAt(i,M4.makeTranslation(s.dx,s.y,s.dz)));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m);
  const bk=mergeColored([[-.15,0,-.11,.10,.012,.11,'#ffffff'],[-.15,.012,-.11,.10,.016,-.002,'#fbfbf6'],[-.15,.012,.002,.10,.016,.11,'#fbfbf6']]),b=new THREE.InstancedMesh(bk,new THREE.MeshLambertMaterial({vertexColors:true}),S.length),c=new THREE.Color(),q=RNG(9);S.forEach((s,i)=>{M4.makeRotationY((q()-.5)*.3).setPosition(s.dx+.02,s.y+.742,s.dz+(q()-.5)*.2);b.setMatrixAt(i,M4);b.setColorAt(i,c.set(q.pick(['#fff','#ffe3a8','#bfe0ff','#ffc9d2','#d6f0c8'])))});b.receiveShadow=true;b.frustumCulled=false;scene.add(b);
  const pn=mergeColored([[-.07,0,-.005,.07,.01,.005,'#ffffff'],[-.12,0,.10,.10,.045,.17,'#ffffff']]),p=new THREE.InstancedMesh(pn,new THREE.MeshLambertMaterial({vertexColors:true}),S.length);S.forEach((s,i)=>{M4.makeRotationY((q()-.5)*.8).setPosition(s.dx-.05,s.y+.742,s.dz+.22);p.setMatrixAt(i,M4);p.setColorAt(i,c.set(q.pick(['#d8465f','#3f7fd0','#e8b53a','#58b58a','#8d6bd0'])))});p.frustumCulled=false;scene.add(p);
}
function leafTex(c1,c2,c3){return canvasTex(256,256,(x,w,h)=>{const r=RNG(5);x.clearRect(0,0,w,h);for(let i=0;i<150;i++){const a=r()*TAU,d=Math.sqrt(r())*100,X=128+Math.cos(a)*d,Y=128+Math.sin(a)*d;x.save();x.translate(X,Y);x.rotate(r()*TAU);x.fillStyle=[c1,c2,c3][Math.floor(r()*3)];x.beginPath();x.ellipse(0,0,15+r()*9,6.5+r()*4,0,0,TAU);x.fill();x.restore()}})}
function buildNature(scene,r){
  const wind=m=>{m.onBeforeCompile=s=>{s.uniforms.uTime=GU.uTime;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;').replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
float wp=instanceMatrix[3][0]*.7+instanceMatrix[3][2]*.9;
#else
float wp=0.;
#endif
float wa=max(0.,position.y-.6)*.018;transformed.x+=sin(uTime*1.4+wp+position.y*1.3)*wa+sin(uTime*3.7+position.x*4.+wp)*wa*.35;transformed.z+=cos(uTime*1.1+wp+position.x)*wa*.7;`)};return m};
  const crown=(blobs,n,sz)=>{const p=[],N=[],u=[],c=[],ix=[];for(let i=0;i<n;i++){const b=blobs[i%blobs.length],a=r()*TAU,v=r()*2-.75,vv=clamp(v,-.75,1),h=Math.sqrt(Math.max(0,1-vv*vv)),d=[Math.cos(a)*h,vv,Math.sin(a)*h],R=b[3]*r.range(.72,1.0),C=[b[0]+d[0]*R,b[1]+d[1]*R*.82,b[2]+d[2]*R],s=sz*r.range(.75,1.2);
      let t=[d[2],r()-.5,-d[0]],l=hyp(...t)||1;t=t.map(q=>q/l);let w=[d[1]*t[2]-d[2]*t[1],d[2]*t[0]-d[0]*t[2],d[0]*t[1]-d[1]*t[0]];l=hyp(...w)||1;w=w.map(q=>q/l);const k=p.length/3,sh=.72+.28*sat((vv+.6)/1.4)+r()*.06;
      for(const[e,f]of[[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(C[0]+t[0]*e*s+w[0]*f*s,C[1]+t[1]*e*s+w[1]*f*s,C[2]+t[2]*e*s+w[2]*f*s);const nn=[d[0]*.8,d[1]*.6+.55,d[2]*.8],q=hyp(...nn);N.push(nn[0]/q,nn[1]/q,nn[2]/q);u.push((e+1)/2,(f+1)/2);c.push(sh,sh,sh)}ix.push(k,k+1,k+2,k,k+2,k+3)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);return g};
  const trunk=(h,r0)=>{const B=new MB();B.cyl('a',0,0,h,0,r0*1.35,r0*.7,8,'#8a6444');const g=B.geo('a'),P=g.attributes.position;for(let i=0;i<P.count;i++){const y=P.getY(i);P.setX(i,P.getX(i)+Math.sin(y*1.1)*.08)}return g};
  const kinds={hijau:{t:['#4f9440','#6cb24c','#8fcb5c'],crown:crown([[0,3.9,0,1.55],[1.05,3.3,.4,1.15],[-1.0,3.4,-.3,1.2],[.2,3.2,-1.05,1.1],[-.3,3.1,1.0,1.1],[.1,4.9,.1,1.0]],150,.62),trunk:trunk(3.2,.20),L:[]},
    tabebuya:{t:['#f7a8c4','#fbc7d8','#ee86ad'],crown:crown([[0,3.7,0,1.45],[1.15,3.35,.2,1.0],[-1.1,3.4,-.2,1.0],[.1,3.3,-1.1,1.0],[-.2,3.3,1.1,1.0],[.2,4.5,-.1,.9]],140,.58),trunk:trunk(3.0,.15),L:[]},
    kuning:{t:['#f2c94c','#f7dc7c','#e2ab32'],crown:crown([[0,3.4,0,1.3],[.9,3.1,.3,.95],[-.9,3.1,-.3,.95],[0,4.1,0,.85]],110,.55),trunk:trunk(2.8,.14),L:[]}};
  const put=(k,x,z,s=1)=>{kinds[k].L.push([x,z,s,r()*TAU]);addCol(x-.22*s,z-.22*s,x+.22*s,z+.22*s,0,2.4)};
  put('tabebuya',-32.8,18.4,1.1);put('tabebuya',-27.5,18.2,1.05);put('tabebuya',-22.4,18.4,1);put('tabebuya',-12.4,19.6,1.05);put('tabebuya',-8.2,18.6,.9);put('hijau',-34,13.4,1.1);put('kuning',-17.8,15,.95);
  put('tabebuya',-6.6,-17.8,.72);put('tabebuya',6.6,-17.8,.72);put('kuning',-12.5,-17.8,.7);put('kuning',12.5,-17.8,.7);
  put('hijau',34,14,1.15);put('hijau',10.6,20.2,1);put('hijau',34.4,-20,1.2);put('hijau',29,-24,1.3);put('hijau',33,-32,1.2);put('hijau',27,-39,1.3);put('hijau',-29,-22,1.3);put('hijau',-34,-28,1.2);put('hijau',-27,-36,1.35);put('hijau',-33,-40,1.2);put('hijau',-15,-37.5,1.15);put('hijau',20.8,-39.5,.9);put('kuning',6.8,-35.4,.85);
  for(let i=0;i<26;i++){const x=r.range(-88,88),z=r()<.5?r.range(38,54):r.range(-74,-47);kinds[r.pick(['hijau','hijau','kuning'])].L.push([x,z,r.range(1.1,1.7),r()*TAU])}for(let i=0;i<18;i++){const s=r()<.5?-1:1;kinds.hijau.L.push([s*r.range(40,80),r.range(-60,18),r.range(1.1,1.7),r()*TAU])}
  const M4=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),c=new THREE.Color();
  for(const k in kinds){const K=kinds[k],n=K.L.length,m=wind(new THREE.MeshLambertMaterial({map:leafTex(...K.t),alphaTest:.45,side:THREE.DoubleSide,vertexColors:true})),a=new THREE.InstancedMesh(K.crown,m,n),b=new THREE.InstancedMesh(K.trunk,new THREE.MeshLambertMaterial({vertexColors:true}),n);K.L.forEach(([x,z,s,w],i)=>{M4.compose(new THREE.Vector3(x,0,z),q.setFromAxisAngle(up,w),new THREE.Vector3(s,s*r.range(.94,1.1),s));a.setMatrixAt(i,M4);b.setMatrixAt(i,M4);a.setColorAt(i,c.setHSL(0,0,r.range(.88,1)))});a.castShadow=b.castShadow=a.receiveShadow=b.receiveShadow=true;a.frustumCulled=b.frustumCulled=false;scene.add(a,b)}
  // semak pagar & pot
  const bush=crown([[0,.42,0,.42],[.35,.36,.1,.34],[-.35,.36,-.1,.34]],46,.24),L=[];const row=(x0,z0,x1,z1,st=.85)=>{const n=Math.round(hyp(x1-x0,z1-z0)/st);for(let i=0;i<=n;i++)L.push([lerp(x0,x1,i/n),0,lerp(z0,z1,i/n),r.range(.85,1.15)]);addCol(Math.min(x0,x1)-.4,Math.min(z0,z1)-.3,Math.max(x0,x1)+.4,Math.max(z0,z1)+.3,0,.8,{low:1})};
  row(-17,-15.9,-3,-15.9);row(3,-15.9,17,-15.9);row(-34.8,14.6,-19,14.6);row(-34.8,21.1,-6,21.1);row(9.4,21.1,34,21.1);row(-7,16.2,-7,20.4);row(-34.9,-14,-34.9,8,1.1);row(34.9,-14,34.9,10,1.1);
  for(const[x,y,z]of W.plants)L.push([x,y-.08,z,.62]);
  const bm=wind(new THREE.MeshLambertMaterial({map:leafTex('#3f8a3f','#5ba84a','#7fc05a'),alphaTest:.45,side:THREE.DoubleSide,vertexColors:true})),bi=new THREE.InstancedMesh(bush,bm,L.length);L.forEach(([x,y,z,s],i)=>{M4.compose(new THREE.Vector3(x,y,z),q.setFromAxisAngle(up,r()*TAU),new THREE.Vector3(s,s,s));bi.setMatrixAt(i,M4);bi.setColorAt(i,c.setHSL(0,0,r.range(.85,1)))});bi.castShadow=bi.receiveShadow=true;bi.frustumCulled=false;scene.add(bi);
  // rumput & bunga
  const tuft=(()=>{const p=[],n=[],u=[],cc=[],ix=[];for(let k=0;k<5;k++){const a=r()*TAU,dx=Math.cos(a)*.05,dz=Math.sin(a)*.05,b=p.length/3,h=r.range(.14,.26),ox=r.range(-.09,.09),oz=r.range(-.09,.09);p.push(ox-dx*.3,0,oz-dz*.3,ox+dx*.3,0,oz+dz*.3,ox+dz*1.2,h,oz-dx*1.2);for(let j=0;j<3;j++){n.push(0,1,0);u.push(0,0);const s=j===2?1.12:.72;cc.push(s,s,s)}ix.push(b,b+1,b+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));g.setIndex(ix);return g})();
  const zones=[[-35,14,-6,21],[-18,-16.4,18,-15.2],[-35,-42,-24,-17],[24,-42,35,-17],[-20,-42,-12,-35],[33.4,-16,35.8,21],[-35.8,-16,-33.4,21]],nT=2600,tm=new THREE.InstancedMesh(tuft,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),nT);for(let i=0;i<nT;i++){const Z=zones[i%7===0?1:Math.floor(r()*zones.length)];M4.compose(new THREE.Vector3(r.range(Z[0],Z[2]),0,r.range(Z[1],Z[3])),q.setFromAxisAngle(up,r()*TAU),new THREE.Vector3(1,r.range(.8,1.5),1).multiplyScalar(r.range(.9,1.5)));tm.setMatrixAt(i,M4);tm.setColorAt(i,c.set(r.pick(['#7fbf4c','#93cf5c','#6aac44','#a9d96a'])))}tm.receiveShadow=true;tm.frustumCulled=false;W.tufts=tm;scene.add(tm);
  const fl=(()=>{const B=new MB();B.cyl('a',0,0,.22,0,.008,.006,4,'#5a9a40',{open:1});for(let k=0;k<5;k++){const a=k/5*TAU,x=Math.cos(a)*.05,z=Math.sin(a)*.05;B.face('a',[[0,.225,0],[x-z*.6,.245,z+x*.6],[x*1.5,.24,z*1.5],[x+z*.6,.245,z-x*.6]].reverse(),[0,1,0],[[0,0],[1,0],[1,1],[0,1]],'#ffffff')}B.cyl('a',0,.225,.25,0,.022,.018,6,'#f2c94c');return B.geo('a')})();
  const nF=420,fm=new THREE.InstancedMesh(fl,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),nF);for(let i=0;i<nF;i++){const Z=[[-34,14.9,-19,15.4],[-34,20.3,-7,20.9],[-17,-15.4,-3,-14.9],[3,-15.4,17,-14.9]][i%4];M4.compose(new THREE.Vector3(r.range(Z[0],Z[2]),0,r.range(Z[1],Z[3])),q.setFromAxisAngle(up,r()*TAU),new THREE.Vector3(1,1,1).multiplyScalar(r.range(.9,1.6)));fm.setMatrixAt(i,M4);fm.setColorAt(i,c.set(r.pick(['#fff','#ff9fb8','#ffd76a','#c7a6ff','#ff8a6a'])))}fm.frustumCulled=false;scene.add(fm);
  // kelopak gugur
  const nP=260,pg=new THREE.BufferGeometry(),pp=new Float32Array(nP*3),pd=[];for(let i=0;i<nP;i++){const g=i<190;pd.push({x0:g?-22:0,w:g?13:16,z0:g?17.5:-17,d:g?5:3,s:r.range(.25,.6),k:r()*9});pp[i*3]=pd[i].x0+r.range(-pd[i].w,pd[i].w);pp[i*3+1]=r()*4.5;pp[i*3+2]=pd[i].z0+r.range(-pd[i].d,pd[i].d)}pg.setAttribute('position',new THREE.BufferAttribute(pp,3));
  const pm=new THREE.PointsMaterial({size:.11,color:'#ffc2d6',map:canvasTex(32,32,x=>{x.fillStyle='#fff';x.beginPath();x.ellipse(16,16,13,8,.6,0,TAU);x.fill()}),alphaTest:.4,transparent:true}),pt=new THREE.Points(pg,pm);pt.frustumCulled=false;scene.add(pt);W.anim.push((dt,t)=>{for(let i=0;i<nP;i++){const d=pd[i];pp[i*3+1]-=d.s*dt;pp[i*3]+=Math.sin(t*1.3+d.k)*.4*dt+.18*dt;pp[i*3+2]+=Math.cos(t+d.k)*.25*dt;if(pp[i*3+1]<.03){pp[i*3]=d.x0+rnd.range(-d.w,d.w);pp[i*3+1]=rnd.range(3.4,4.6);pp[i*3+2]=d.z0+rnd.range(-d.d,d.d)}}pg.attributes.position.needsUpdate=true});
}
function buildTown(scene,r){
  // rumah-rumah kampung di luar pagar
  const B=new MB(),c=['#f0e2c8','#e6c9b2','#cfe0d8','#d9d3e6','#f3d9a8','#c9dbe8'],rf=['#b9553c','#8f4a3a','#5f6f86','#a8623c'];const house=(x,z,w,d,h)=>{const col=r.pick(c),rc=r.pick(rf);B.box('a',x-w/2,0,z-d/2,x+w/2,h,z+d/2,col);const o=.5,a=x-w/2-o,b=x+w/2+o,e=z-d/2-o,f=z+d/2+o,t=h+w*.22+.6;B.face('a',[[a,h,f],[b,h,f],[b-w*.25,t,z],[a+w*.25,t,z]],[0,.8,.6],[[0,0],[1,0],[1,1],[0,1]],rc);B.face('a',[[b,h,e],[a,h,e],[a+w*.25,t,z],[b-w*.25,t,z]],[0,.8,-.6],[[0,0],[1,0],[1,1],[0,1]],rc);B.face('a',[[a,h,e],[a,h,f],[a+w*.25,t,z]],[-.6,.8,0],[[0,0],[1,0],[1,1]],rc);B.face('a',[[b,h,f],[b,h,e],[b-w*.25,t,z]],[.6,.8,0],[[0,0],[1,0],[1,1]],rc);
    for(const s of[1,-1]){const Z=z+s*(d/2+.02);for(let k=0;k<2;k++){const X=x-w*.28+k*w*.56;B.box('a',X-.45,1.1,Math.min(Z,Z+s*.03),X+.45,2.1,Math.max(Z,Z+s*.03),'#7fa3b5')}B.box('a',x-.45,0,Math.min(Z,Z+s*.03),x+.45,2.0,Math.max(Z,Z+s*.03),'#8a5a33')}};
  for(let x=-84;x<=84;x+=11.5)house(x+r.range(-1.5,1.5),41+r.range(0,3),r.range(6.5,9),r.range(6,8),r.range(2.9,5.6));for(let x=-80;x<=80;x+=13)house(x+r.range(-2,2),-52-r.range(0,6),r.range(7,10),r.range(6,9),r.range(3,6.4));for(let z=-40;z<=16;z+=12)for(const s of[-1,1])house(s*(46+r.range(0,6)),z+r.range(-2,2),r.range(7,9),r.range(7,9),r.range(3,6));
  // tiang listrik
  for(let x=-78;x<=80;x+=26){B.cyl('a',x,0,7.5,36.4,.12,.09,8,'#8b8f94');B.box('a',x-.9,6.8,36.35,x+.9,6.92,36.45,'#5b4a3a')}
  const m=new THREE.Mesh(B.geo('a'),new THREE.MeshLambertMaterial({vertexColors:true}));m.matrixAutoUpdate=false;scene.add(m);
  // gunung jauh berlapis
  for(const[R,h,col,sd,op]of[[205,46,'#8fb0cf',3,1],[160,24,'#7fa99a',7,1]]){const q=RNG(sd),n=90,p=[],ix=[];const ph=[q()*9,q()*9,q()*9];for(let i=0;i<=n;i++){const a=i/n*TAU,y=h*(.45+.30*Math.sin(a*3+ph[0])+.18*Math.sin(a*7+ph[1])+.09*Math.sin(a*17+ph[2]));p.push(Math.cos(a)*R,-4,Math.sin(a)*R,Math.cos(a)*R,Math.max(3,y),Math.sin(a)*R)}for(let i=0;i<n;i++){const a=i*2;ix.push(a,a+2,a+1,a+1,a+2,a+3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);const mm=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide,fog:false}));mm.renderOrder=-5;scene.add(mm);(W.mount=W.mount||[]).push(mm)}
  {const g=new THREE.CircleGeometry(210,48);g.rotateX(-Math.PI/2);const mm=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color:'#86b35c'}));mm.position.y=-.4;mm.receiveShadow=false;scene.add(mm)}
  // kendaraan lewat
  const car=(c,van)=>{const b=new MB(),P=(a,...q)=>b.box('a',...q,a);P(c,-1.9,.35,-.8,1.9,.95,.8);P(c,van?-1.85:-1.1,.95,-.74,van?1.35:1.0,van?1.75:1.5,.74);P('#8fb8c8',van?-1.7:-1.0,1.05,-.76,van?1.2:.9,van?1.6:1.42,.76);P('#fff2c8',1.88,.55,-.7,1.92,.75,-.35);P('#fff2c8',1.88,.55,.35,1.92,.75,.7);P('#d8232a',-1.92,.55,-.7,-1.88,.75,-.4);for(const x of[-1.2,1.2])for(const z of[-.8,.8])P('#23252b',x-.33,0,z-.1,x+.33,.62,z+.1);const m=new THREE.Mesh(b.geo('a'),new THREE.MeshLambertMaterial({vertexColors:true}));m.castShadow=true;scene.add(m);return m};
  [['#e8b53a',1,27.0,1,7,0],['#c23b52',0,30.6,-1,9,40],['#3f7fd0',1,30.6,-1,8,120],['#f0ece0',0,27.0,1,10,90]].forEach(([c,v,z,d,s,o])=>{const m=car(c,v);m.rotation.y=d>0?0:Math.PI;let x=-85+o;W.anim.push(dt=>{x+=s*dt;if(x>95)x=-95;m.position.set(d*x,0,z)})});
}
function buildSky(scene){
  const u={uTop:{value:new THREE.Color()},uMid:{value:new THREE.Color()},uLow:{value:new THREE.Color()},uSunDir:{value:new THREE.Vector3(0,1,0)},uSunCol:{value:new THREE.Color()},uCloud:{value:new THREE.Color('#fff')},uShade:{value:new THREE.Color('#b9cbe0')},uTime:GU.uTime};
  const m=new THREE.Mesh(new THREE.SphereGeometry(300,32,20),new THREE.ShaderMaterial({uniforms:u,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false,vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 vD;uniform vec3 uTop,uMid,uLow,uSunDir,uSunCol,uCloud,uShade;uniform float uTime;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.07+vec2(1.7,9.2);a*=.5;}return s;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uLow,uMid,smoothstep(0.,.22,y));c=mix(c,uTop,smoothstep(.15,.75,y));
float s=max(dot(d,uSunDir),0.);c+=uSunCol*(pow(s,900.)*3.+pow(s,60.)*.28+pow(s,8.)*.14);
if(d.y>.01){vec2 p=d.xz/(d.y+.16)*1.05+vec2(uTime*.004,uTime*.0015);float q=fb(p*1.6);float cu=smoothstep(.52,.60,q);float th=smoothstep(.52,.86,q);float li=fb(p*1.6+uSunDir.xz*.10);vec3 cc=mix(uCloud,uShade,smoothstep(-.02,.13,li-q+.05)*.75+th*.25);float hz=smoothstep(.02,.16,d.y);c=mix(c,cc,cu*hz*.95);float ci=smoothstep(.45,.9,fb(p*vec2(.7,2.6)+7.));c=mix(c,uCloud,ci*.20*hz*(1.-cu));}
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`}));m.renderOrder=-10;m.frustumCulled=false;scene.add(m);W.sky=m;W.skyU=u;
}
// ---------- ketinggian lantai ----------
function groundY(x,z,y=0){
  const F=W.FL0,U=W.FL1;
  if(x>-20.2&&x<20.2&&z>-30.1&&z<-18.8){
    if(x<-15&&z<-21.5){ // ruang tangga
      const k=clamp((-21.7-z)/5.5,0,1);return x<-17.5?F+1.8*k:U-1.8*k}
    return y>2.3?U:F}
  if(x>-33&&x<-22&&z>-16&&z<10)return F;
  if(x>24&&x<33&&z>-16&&z<12)return x>25.2&&x<32.2&&z>1.4&&z<10.6?F+.05:F;
  if(x>-5&&x<-3.6&&z>-14.9&&z<-13.7&&y>.2)return .4;
  return .02}
const levelOf=y=>y>2.3?1:0;
// ---------- navigasi: grid A* dua lantai ----------
const NAV={s:.45,x0:-38,z0:-43,x1:38,z1:33,g:[]};
function buildNav(){NAV.w=Math.ceil((NAV.x1-NAV.x0)/NAV.s);NAV.h=Math.ceil((NAV.z1-NAV.z0)/NAV.s);const N=NAV.w*NAV.h,RAD=.27;
  for(let l=0;l<2;l++){const g=new Uint8Array(N),y0=l?W.FL1+.35:.5,y1=l?W.FL1+1.5:1.6;
    if(l){for(let j=0;j<NAV.h;j++)for(let i=0;i<NAV.w;i++){const x=NAV.x0+(i+.5)*NAV.s,z=NAV.z0+(j+.5)*NAV.s;g[j*NAV.w+i]=(x>-20&&x<20&&z>-30&&z<-18.9&&!(x<-15&&z<-21.4)&&x<20)?0:1}}
    else for(let j=0;j<NAV.h;j++)for(let i=0;i<NAV.w;i++){const x=NAV.x0+(i+.5)*NAV.s,z=NAV.z0+(j+.5)*NAV.s;if(x<-15&&x>-20.2&&z<-21.4&&z>-30.2)g[j*NAV.w+i]=1}
    for(const c of W.col){if(c.slab||c.off!=null||c.y1<y0||c.y0>y1)continue;const rad=c.nr||RAD;const i0=Math.max(0,Math.floor((c.x0-rad-NAV.x0)/NAV.s)),i1=Math.min(NAV.w-1,Math.floor((c.x1+rad-NAV.x0)/NAV.s)),j0=Math.max(0,Math.floor((c.z0-rad-NAV.z0)/NAV.s)),j1=Math.min(NAV.h-1,Math.floor((c.z1+rad-NAV.z0)/NAV.s));
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=NAV.x0+(i+.5)*NAV.s,z=NAV.z0+(j+.5)*NAV.s,dx=Math.max(c.x0-x,0,x-c.x1),dz=Math.max(c.z0-z,0,z-c.z1);if(dx*dx+dz*dz<rad*rad)g[j*NAV.w+i]=1}}
    NAV.g.push(g)}
  // biaya ekstra dekat tembok supaya jalur di tengah
  NAV.c=NAV.g.map(g=>{const c=new Uint8Array(N);for(let j=1;j<NAV.h-1;j++)for(let i=1;i<NAV.w-1;i++){const k=j*NAV.w+i;if(!g[k]&&(g[k-1]||g[k+1]||g[k-NAV.w]||g[k+NAV.w]))c[k]=1}return c});
  NAV.G=new Float32Array(N);NAV.F=new Int32Array(N);NAV.st=new Uint32Array(N);NAV.run=0;NAV.heap=new Int32Array(N);NAV.hk=new Float32Array(N)}
const navIdx=(x,z)=>clamp(Math.floor((z-NAV.z0)/NAV.s),0,NAV.h-1)*NAV.w+clamp(Math.floor((x-NAV.x0)/NAV.s),0,NAV.w-1);
const navOpen=(x,z,l)=>!NAV.g[l][navIdx(x,z)];
function nearestOpen(x,z,l){const g=NAV.g[l];let k=navIdx(x,z);if(!g[k])return k;const ci=k%NAV.w,cj=Math.floor(k/NAV.w);let best=-1,bd=1e9;for(let r=1;r<14&&best<0;r++)for(let j=cj-r;j<=cj+r;j++)for(let i=ci-r;i<=ci+r;i++){if(i<0||j<0||i>=NAV.w||j>=NAV.h||Math.max(Math.abs(i-ci),Math.abs(j-cj))!==r)continue;const q=j*NAV.w+i;if(!g[q]){const d=(i-ci)**2+(j-cj)**2;if(d<bd){bd=d;best=q}}}return best<0?k:best}
function losOpen(ax,az,bx,bz,l){const d=hyp(bx-ax,bz-az),n=Math.ceil(d/.2),g=NAV.g[l];for(let i=0;i<=n;i++){const t=i/Math.max(1,n);if(g[navIdx(lerp(ax,bx,t),lerp(az,bz,t))])return false}return true}
function astar(ax,az,bx,bz,l){
  const w=NAV.w,g=NAV.g[l],cst=NAV.c[l],G=NAV.G,Fm=NAV.F,st=NAV.st,H=NAV.heap,K=NAV.hk,s=nearestOpen(ax,az,l),e=nearestOpen(bx,bz,l),run=++NAV.run*2;let n=0;const ei=e%w,ej=Math.floor(e/w);
  const h=k=>{const dx=Math.abs(k%w-ei),dy=Math.abs(Math.floor(k/w)-ej);return(dx+dy)-.586*Math.min(dx,dy)};
  const push=(k,f)=>{let i=n++;while(i>0){const p=(i-1)>>1;if(K[p]<=f)break;H[i]=H[p];K[i]=K[p];i=p}H[i]=k;K[i]=f},pop=()=>{const r=H[0],k=H[--n],f=K[n];let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&K[c+1]<K[c])c++;if(K[c]>=f)break;H[i]=H[c];K[i]=K[c];i=c}H[i]=k;K[i]=f;return r};
  G[s]=0;Fm[s]=-1;st[s]=run;push(s,h(s));let ok=s===e;const D=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
  while(n){const k=pop();if(st[k]===run+1)continue;st[k]=run+1;if(k===e){ok=true;break}const i=k%w,j=Math.floor(k/w);for(const[dx,dy,c]of D){const x=i+dx,y=j+dy;if(x<0||y<0||x>=w||y>=NAV.h)continue;const q=y*w+x;if(g[q]||st[q]===run+1)continue;if(dx&&dy&&(g[j*w+x]||g[y*w+i]))continue;const v=G[k]+c+cst[q]*.9;if(st[q]!==run||v<G[q]){G[q]=v;Fm[q]=k;st[q]=run;if(n<NAV.heap.length-1)push(q,v+h(q))}}}
  if(!ok)return null;const P=[];for(let k=e;k>=0;k=Fm[k])P.push([NAV.x0+(k%w+.5)*NAV.s,NAV.z0+(Math.floor(k/w)+.5)*NAV.s]);P.reverse();
  // haluskan: tarik garis lurus selama terbuka
  const O=[P[0]];let a=0;while(a<P.length-1){let b=Math.min(P.length-1,a+26);while(b>a+1&&!losOpen(P[a][0],P[a][1],P[b][0],P[b][1],l))b--;O.push(P[b]);a=b}return O}
const STAIR={b:[-18.7,-20.4],s:[[-18.7,-21.7],[-18.7,-27.9],[-16.25,-27.9],[-16.25,-21.7]],t:[-16.25,-20.4]};
function findPath(a,b){ // titik {x,y,z}; hasil array {x,z,l}
  const la=levelOf(a.y),lb=levelOf(b.y),mk=(p,l)=>p&&p.map(([x,z])=>({x,z,l}));
  const inSt=a.x<-15&&a.x>-20&&a.z<-21.6&&a.z>-30;let pre=[],from=a,lv=la;
  if(inSt){const up=lb===1,S=STAIR.s,w=a.x<-17.5;pre=(w?(up?[S[1],S[2],S[3],STAIR.t]:[S[0],STAIR.b]):(up?[S[3],STAIR.t]:[S[2],S[1],S[0],STAIR.b])).map(([x,z])=>({x,z,l:2}));from={x:pre[pre.length-1].x,z:pre[pre.length-1].z};lv=lb}
  if(lv===lb){const p=mk(astar(from.x,from.z,b.x,b.z,lb),lb);return p?pre.concat(p.slice(pre.length?0:1)):null}
  const up=lb===1,A=up?STAIR.b:STAIR.t,Z=up?STAIR.t:STAIR.b,p1=mk(astar(from.x,from.z,A[0],A[1],lv),lv),p2=mk(astar(Z[0],Z[1],b.x,b.z,lb),lb);if(!p1||!p2)return null;
  const mid=(up?STAIR.s:[...STAIR.s].reverse()).map(([x,z])=>({x,z,l:2}));return p1.slice(1).concat(mid,p2)}
// ---------- tabrakan ----------
function collide(p,rad){for(let it=0;it<3;it++){let hit=false;for(const c of W.col){if(c.slab||c.off===true)continue;if(p.y+1.5<c.y0||p.y+.35>c.y1)continue;const nx=clamp(p.x,c.x0,c.x1),nz=clamp(p.z,c.z0,c.z1),dx=p.x-nx,dz=p.z-nz,d2=dx*dx+dz*dz;if(d2>=rad*rad)continue;hit=true;if(d2>1e-8){const d=Math.sqrt(d2);p.x=nx+dx/d*rad;p.z=nz+dz/d*rad}else{const l=p.x-c.x0,r=c.x1-p.x,u=p.z-c.z0,b=c.z1-p.z,m=Math.min(l,r,u,b);if(m===l)p.x=c.x0-rad;else if(m===r)p.x=c.x1+rad;else if(m===u)p.z=c.z0-rad;else p.z=c.z1+rad}}if(!hit)break}}
function rayCam(o,d,max){let t=max;for(const c of W.col){if(c.inv||c.low||c.off!=null)continue;if(c.y1-c.y0<1.2&&!c.slab)continue;let a=0,b=t,ok=true;for(const[p,q,lo,hi]of[[o.x,d.x,c.x0,c.x1],[o.y,d.y,c.y0,c.y1],[o.z,d.z,c.z0,c.z1]]){if(Math.abs(q)<1e-7){if(p<lo||p>hi){ok=false;break}}else{let u=(lo-p)/q,v=(hi-p)/q;if(u>v)[u,v]=[v,u];a=Math.max(a,u);b=Math.min(b,v);if(a>b){ok=false;break}}}if(ok&&a>0&&a<t)t=a}return t}
// ---------- papan tulis ----------
function drawBoard(i,title,lines,q){const R=ROOM_POS[i],c=R.boardCv.getContext('2d'),w=1024,h=320;c.fillStyle='#fbfcfa';c.fillRect(0,0,w,h);c.strokeStyle='rgba(120,140,150,.12)';c.lineWidth=14;for(let k=0;k<4;k++){c.beginPath();c.moveTo(60+k*230,40+k*22);c.quadraticCurveTo(300+k*200,140,180+k*230,280);c.stroke()}
  const F='"Comic Sans MS","Segoe Print","Trebuchet MS",cursive';c.fillStyle='#1f4fa3';c.font='700 40px '+F;c.textAlign='left';c.fillText(title,40,54);c.strokeStyle='#c23b52';c.lineWidth=4;c.beginPath();c.moveTo(40,68);c.lineTo(40+c.measureText(title).width,66);c.stroke();c.fillStyle='#2b2f38';c.font='600 29px '+F;lines.forEach((l,k)=>c.fillText(l,44,116+k*46));if(q){c.fillStyle='#c23b52';c.font='700 28px '+F;c.fillText(q,44,300)}R.boardTex.needsUpdate=true}
