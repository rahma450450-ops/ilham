// Dunia terbuka 960 m: tinggi tanah, 6 wilayah, rumput GPU, air, langit, cuaca, pohon dan benda.
import {T,V,C,E,SKYF,LIT,scene,cam,clamp,lerp,rnd,ss,TAU,body,cast,load,Q,dist} from './gfx.js';
export const SZ=960,HF=SZ/2,GN=481,ST=SZ/(GN-1),WATER=0,AR=62;
const polar=(a,r)=>({x:Math.sin(a)*r,z:-Math.cos(a)*r}),A5=TAU/5;
// warna: g1,g2 tanah; rk batu; sky atas,tengah,bawah; fog
export const REG=[
 {id:'padang',name:'Padang Enam Nama',...polar(0,0),h:4,g:['#587f38','#8aa850'],rk:'#8a8578',grass:1,tree:['tree1','tree1','tree2','bush','bush'],rock:['rock1','rock2'],td:1,sky:null,mob:'batu',dust:'#b0a084'},
 {id:'gravor',name:'Ngarai Jangkar',...polar(0,318),h:11,g:['#7d4a3a','#a86a4a'],rk:'#6a4038',grass:.12,tree:['deadtree','spire','ember'],rock:['ember','spire'],td:.55,sky:['#4a2038','#b8563a','#ffb469','#c87f58','#ffdcb0'],mob:'batu',dust:'#a8745a',cr:.8,glow:'#ff7a2a'},
 {id:'silentia',name:'Dataran Senyap',...polar(A5,318),h:17,g:['#a9bbd6','#cfdcf0'],rk:'#7488ac',grass:.05,tree:['pine','pine','pine','ice'],rock:['snowrock','ice'],td:1,sky:['#1c3f80','#7fa8de','#e2f0ff','#c0d6f0','#eef6ff'],mob:'lonceng',dust:'#e4eefb',cr:0,glow:'#8fdcff'},
 {id:'chronex',name:'Gurun Detik',...polar(A5*2,318),h:7,g:['#c49a58','#e6c888'],rk:'#a87c4a',grass:.07,tree:['palm','obelisk','sandrock'],rock:['sandrock','gearbig'],td:.4,sky:['#1e6a74','#8fc4ac','#ffe2a4','#e4ca96','#fff0cc'],mob:'laba',dust:'#dcb97c',cr:0,glow:'#4ff5dc'},
 {id:'nihil',name:'Tanah Terhapus',...polar(A5*3,330),h:13,g:['#b4adc8','#dcd7ea'],rk:'#4a4266',grass:0,tree:['whitetree','voidrock','voidrock'],rock:['voidrock','stair'],td:.5,sky:['#8d86ae','#bab3d2','#e0dbee','#cbc5de','#f0ecff'],mob:'bayang',dust:'#c6bfd8',cr:1,glow:'#9a5cff'},
 {id:'specula',name:'Taman Pantulan',...polar(A5*4,318),h:9,g:['#8a6ec8','#c8a2ea'],rk:'#6b5aa8',grass:.85,tree:['pinktree','pinktree','crystal','bush'],rock:['crystal','rock1'],td:.9,sky:['#34208a','#a070e0','#ffc8f2','#cda8ec','#fff0fb'],mob:'kaca',dust:'#d9b8ee',cr:0,glow:'#ff8ae2'}];
export const regOf=id=>REG.find(r=>r.id===id);
// ---- noise nilai
const ih=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
const nz=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return lerp(lerp(ih(i,j),ih(i+1,j),a),lerp(ih(i,j+1),ih(i+1,j+1),a),b)};
const fbm=(x,y,o=4)=>{let s=0,k=.5,t=0;for(let i=0;i<o;i++){s+=nz(x,y)*k;t+=k;k*=.5;x=x*2.03+11.7;y=y*2.03+5.3}return s/t};
const segd=(x,z,r)=>{const l=r.x*r.x+r.z*r.z,t=clamp((x*r.x+z*r.z)/l);return[Math.hypot(x-r.x*t,z-r.z*t),t]};
export const weights=(x,z)=>{const j=(fbm(x/60,z/60,2)-.5)*50,c=ss(210,150,Math.hypot(x,z)+j),w=REG.map((r,i)=>i?Math.exp(-Math.hypot(x-r.x,z-r.z)/26):0),s=w.reduce((a,b)=>a+b,0)||1;for(let i=1;i<6;i++){w[i]=w[i]/s*(1-c);if(w[i]<.004)w[i]=0}w[0]=c;return w};
let HT=new Float32Array(GN*GN),CT,GD;
function raw(x,z,w){
  const a=fbm(x/120+3,z/120+7),b=fbm(x/38+9,z/38);let h=w[0]*((a-.44)*46+(b-.5)*9+3.2);
  if(w[1]){const q=(a-.3)*62+(b-.5)*14,s=8.5;h+=w[1]*(Math.floor(q/s)*s+ss(.62,.98,q/s-Math.floor(q/s))*s+6)}
  if(w[2]){const q=1-Math.abs(a*2-1);h+=w[2]*(q*q*44-10+(b-.5)*9+6)}
  if(w[3]){const q=Math.sin((x*.7+z*.5)/26+a*7);h+=w[3]*(8+(1-Math.abs(q))*9+(a-.5)*16)}
  if(w[4]){const c=18,i=Math.floor((x+b*8)/c),j=Math.floor((z+a*12)/c);h+=w[4]*(ih(i+50,j+9)**2*24+5)}
  if(w[5]){h+=w[5]*(7+(a-.5)*34+Math.sin(b*9)*2.4)}
  for(let i=1;i<6;i++){const r=REG[i],[d,t]=segd(x,z,r),k=ss(20,5,d);if(k>0)h=lerp(h,lerp(4,r.h,ss(.12,.8,t))+Math.sin(t*9+i)*1.2+1,k)}
  for(const r of REG){const d=Math.hypot(x-r.x,z-r.z),R=r.id==='padang'?30:AR;h=lerp(h,r.h,ss(R+34,R,d))}
  const e=Math.hypot(x,z);h+=ss(408,470,e)*(46+fbm(x/40,z/40,3)*50);return h}
export async function buildTerrain(prog){
  CT=new Uint8Array(GN*GN*4);GD=new Uint8Array(GN*GN);const W=[];
  for(let j=0;j<GN;j++){for(let i=0;i<GN;i++){const x=i*ST-HF,z=j*ST-HF,w=weights(x,z);W.push(w);HT[j*GN+i]=raw(x,z,w)}if(j%60===0){prog?.(j/GN*.6);await new Promise(r=>setTimeout(r))}}
  const c=new T.Color(),t=new T.Color(),pal=REG.map(r=>[new T.Color(r.g[0]),new T.Color(r.g[1]),new T.Color(r.rk)]),pc=new T.Color('#b39a6c'),hf=new Uint16Array(GN*GN*2);
  for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const k=j*GN+i,x=i*ST-HF,z=j*ST-HF,w=W[k],h=HT[k],gx=HT[j*GN+Math.min(GN-1,i+1)]-HT[j*GN+Math.max(0,i-1)],gz=HT[Math.min(GN-1,j+1)*GN+i]-HT[Math.max(0,j-1)*GN+i],sl=Math.hypot(gx,gz)/(2*ST),n=fbm(x/22,z/22,3),n2=nz(x/7,z/7);
    c.setRGB(0,0,0);let gr=0,cr=0;for(let q=0;q<6;q++){if(!w[q])continue;t.copy(pal[q][0]).lerp(pal[q][1],clamp(n*1.5-.25+(n2-.5)*.4)).lerp(pal[q][2],ss(.62,1.05,sl+(n2-.5)*.25));c.r+=t.r*w[q];c.g+=t.g*w[q];c.b+=t.b*w[q];gr+=w[q]*REG[q].grass;cr+=w[q]*(REG[q].cr||0)}
    let pd=99;for(let q=1;q<6;q++)pd=Math.min(pd,segd(x,z,REG[q])[0]);const pk=ss(4.6,2.2,pd+(n2-.5)*2.4)*.85;t.copy(pc).lerp(c,.35);c.lerp(t,pk);
    let ar=0;for(const r of REG){const d=Math.hypot(x-r.x,z-r.z),R=r.id==='padang'?26:AR;ar=Math.max(ar,ss(R+5,R-3,d+(n2-.5)*6)*(r.id==='specula'?.75:1))}c.multiplyScalar(1-ar*.16);
    const sh=ss(1.3,.3,h);if(sh>0){t.set('#d8c592');c.lerp(t,sh*.8)}if(h<-.5)c.multiplyScalar(.72);
    gr*=(1-pk)*(1-ar)*ss(.75,.4,sl)*ss(.5,1.3,h)*ss(.24,.42,n+gr*.1);GD[k]=gr*255;
    CT.set([clamp(c.r)*255,clamp(c.g)*255,clamp(c.b)*255,clamp(cr*(.35+ar*.65)*ss(.9,.4,sl))*255],k*4);hf[k*2]=T.DataUtils.toHalfFloat(h);hf[k*2+1]=T.DataUtils.toHalfFloat(gr)}
  const tx=(d,f,ty)=>{const t=new T.DataTexture(d,GN,GN,f,ty);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t};E.uHT.value=tx(hf,T.RGFormat,T.HalfFloatType);E.uCT.value=tx(CT,T.RGBAFormat,T.UnsignedByteType);
  E.uHS.value.set(SZ+ST,HF+ST/2,WATER);prog?.(.8);chunks();grass();water();sky();
}
export function H(x,z){const u=clamp((x+HF)/ST,0,GN-1.001),v=clamp((z+HF)/ST,0,GN-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*GN+i,h0=HT[k],h1=HT[k+1],h2=HT[k+GN],h3=HT[k+GN+1];return a+b<1?h0+(h1-h0)*a+(h2-h0)*b:h3+(h2-h3)*(1-a)+(h1-h3)*(1-b)}
export const nrm=(x,z)=>V(H(x-1,z)-H(x+1,z),2,H(x,z-1)-H(x,z+1)).normalize();
export const groundTex=()=>({d:CT,n:GN,h:HT});
// ---- tanah per petak dengan 3 tingkat rincian
let chunkL=[];
function chunks(){
  const S=60,K=(GN-1)/S;const mt=new T.ShaderMaterial({uniforms:{...E,uCrG:{value:new T.Color('#ff7a2a')}},vertexShader:'varying vec3 vN,vW;void main(){vN=normal;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 vN,vW;uniform sampler2D uCT;uniform vec3 uHS,uCrG;${SKYF}${LIT}
void main(){vec3 n=normalize(vN);vec4 g=texture2D(uCT,(vW.xz+uHS.y)/uHS.x);vec2 q=vW.xz;vec3 a=texture2D(uNz,q*.021).rgb,b=texture2D(uNz,q*.13).rgb,c=texture2D(uNz,q*.47).rgb;float sl=1.-n.y;
 float dm=exp(-distance(vW,cameraPosition)*.012);vec3 al=g.rgb*(1.+(a.r-.5)*.34+(b.b-.5)*.32+(c.b-.5)*.34*dm);
 if(sl>.18){vec3 s1=texture2D(uNz,vec2((q.x+q.y)*.045,vW.y*.16)).rgb;float k=smoothstep(.18,.42,sl);al=mix(al,al*(.62+.62*s1.r)*(.72+.28*smoothstep(.05,.3,s1.g)),k);}
 n=normalize(n+vec3(b.r-.5+(c.r-.5)*.7*dm,0.,b.b-.5+(c.b-.5)*.7*dm)*.5);
 float d=dot(n,uL),s=shd(vW,normalize(vN));float t=smoothstep(-.05,.55,d)*s;vec3 o=al*(mix(uGnd,uAmb,n.y*.5+.5)+uSun*t*.92);
 if(g.a>.02){float ck=min(texture2D(uNz,q*.03).g,texture2D(uNz,q*.085+.3).g*1.3+.05);o*=1.-.5*g.a*smoothstep(.3,.08,ck);o+=uCrG*smoothstep(.1,.015,ck)*g.a*(1.1+.6*sin(uT*1.3+q.x*.12+q.y*.1))*smoothstep(.3,.75,a.r+g.a*.25);}
 float wt=smoothstep(.55,-.2,vW.y);if(wt>0.){float ca=texture2D(uNz,q*.11+uT*.03).g*texture2D(uNz,q*.09-uT*.025).g;o=mix(o,o*vec3(.55,.75,.82)+vec3(.25,.4,.4)*smoothstep(.12,.0,ca)*.5*wt,wt);}
 o+=al*pls(vW,n)*1.3;gl_FragColor=vec4(fogc(o*uDim,vW),1.);}`});
  terrainM=mt;
  const idx=st=>{const o=[],n=S/st,m=S+1,at=(i,j)=>j*st*m+i*st;for(let j=0;j<n;j++)for(let i=0;i<n;i++)o.push(at(i,j),at(i,j+1),at(i+1,j),at(i+1,j),at(i,j+1),at(i+1,j+1));
    const sk=m*m;for(let e=0;e<4;e++)for(let i=0;i<n;i++){const f=t=>e===0?[t,0]:e===1?[t,S]:e===2?[0,t]:[S,t],[x0,z0]=f(i*st),[x1,z1]=f((i+1)*st),p=z0*m+x0,q=z1*m+x1,u=sk+e*m+i*st,w=sk+e*m+(i+1)*st;o.push(p,q,u,q,w,u)}return new T.BufferAttribute(new Uint16Array(o),1)};
  const IX=[idx(1),idx(2),idx(4)];
  for(let cj=0;cj<K;cj++)for(let ci=0;ci<K;ci++){const m=S+1,P=new Float32Array((m*m+4*m)*3),N=new Int8Array((m*m+4*m)*4);let lo=1e9,hi=-1e9;
    const put=(o,i,j,sk)=>{const gi=ci*S+i,gj=cj*S+j,h=HT[gj*GN+gi],x=gi*ST-HF,z=gj*ST-HF;lo=Math.min(lo,h-3);hi=Math.max(hi,h);P[o*3]=x;P[o*3+1]=h-sk;P[o*3+2]=z;const gx=HT[gj*GN+Math.max(0,gi-1)]-HT[gj*GN+Math.min(GN-1,gi+1)],gz=HT[Math.max(0,gj-1)*GN+gi]-HT[Math.min(GN-1,gj+1)*GN+gi],l=Math.hypot(gx,2*ST,gz);N[o*4]=gx/l*127;N[o*4+1]=2*ST/l*127;N[o*4+2]=gz/l*127};
    for(let j=0;j<m;j++)for(let i=0;i<m;i++)put(j*m+i,i,j,0);for(let e=0;e<4;e++)for(let t=0;t<m;t++){const[i,j]=e===0?[t,0]:e===1?[t,S]:e===2?[0,t]:[S,t];put(m*m+e*m+t,i,j,3)}
    const mk=l=>{const g=new T.BufferGeometry();g.setAttribute('position',pa);g.setAttribute('normal',na);g.setIndex(IX[l]);g.boundingSphere=bs;return g};const pa=new T.BufferAttribute(P,3),na=new T.BufferAttribute(N,4,true),cx=(ci+.5)*S*ST-HF,cz=(cj+.5)*S*ST-HF,bs=new T.Sphere(V(cx,(lo+hi)/2,cz),Math.hypot(S*ST*.71,(hi-lo)/2));
    const o=new T.Mesh(mk(0),mt);o.matrixAutoUpdate=false;cast(o);scene.add(o);chunkL.push({o,g:[o.geometry,mk(1),mk(2)],x:cx,z:cz})}
}
export let terrainM;
// ---- rumput: semua dihitung di GPU, petak berputar mengikuti kamera
let gm;
function grass(){
  const g=new T.InstancedBufferGeometry(),p=[],ix=[];for(let b=0;b<5;b++){const o=b*5;for(const[x,t]of[[-1,0],[1,0],[-.72,.5],[.72,.5],[0,1]])p.push(x,t,b);ix.push(o,o+1,o+2,o+1,o+3,o+2,o+2,o+3,o+4)}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);
  const u={...E,uG:{value:100},uC:{value:V()},uPu:{value:[0,1,2].map(()=>new T.Vector4(0,-99,0,1))}};gm=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:u,vertexShader:`uniform sampler2D uHT,uCT,uNz;uniform vec3 uHS,uC;uniform float uT,uG;uniform vec4 uPu[3];varying vec3 vC,vW;varying float vT;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){float id=float(gl_InstanceID);vec2 c=vec2(mod(id,uG),floor(id/uG));const float S=.66;vec2 b=floor(uC.xz/S);vec2 w=c+uG*ceil((b-uG*.5-c)/uG);float r1=h1(w+7.),r2=h1(w+31.3),r3=h1(w.yx+91.7);vec2 xz=(w+vec2(r1,r2))*S;
 float bi=position.z;float r4=fract(r3*17.+bi*.37),r5=fract(r1*23.+bi*.61);float an=r4*6.283;xz+=vec2(cos(bi*2.3+r2*6.),sin(bi*2.3+r2*6.))*.24;
 vec2 uv=(xz+uHS.y)/uHS.x;vec2 hd=texture2D(uHT,uv).rg;float di=distance(xz,uC.xz)/(uG*S*.5);if(hd.y<r2*.85+.06||di>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
 float t=position.y,hh=(.42+.5*r5)*(.55+.6*hd.y)*smoothstep(1.,.72,di);hh*=smoothstep(.7,2.8,distance(vec3(xz.x,hd.x+.3,xz.y),cameraPosition));vec4 g=texture2D(uCT,uv);vec2 wn=texture2D(uNz,xz*.014+uT*vec2(.035,.022)).rb-.45;
 vec2 dir=vec2(cos(an),sin(an));vec2 bend=dir*(.1+.22*r4)+wn*.95;vec3 p=vec3(xz.x,hd.x-.03,xz.y);
 for(int i=0;i<3;i++){vec2 d=xz-uPu[i].xz;float l=length(d)/uPu[i].w;bend+=d/max(length(d),.1)*max(0.,1.-l)*1.1;hh*=1.-.45*max(0.,1.-l);}
 p.xz+=vec2(-dir.y,dir.x)*position.x*(.036+.03*r5)*(1.-t*.55)*(1.+di*1.4)+bend*t*t*hh;p.y+=t*hh*(1.-.28*dot(bend,bend)*t);
 vC=mix(g.rgb*.66,g.rgb*(1.12+.3*r4)+vec3(.09,.1,.0)*r5,t);float fl=step(.965,r1)*step(.9,t);vC=mix(vC,mix(vec3(1.,.93,.7),vec3(1.,.55,.7),step(.5,r3)),fl);vW=p;vT=t;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:`varying vec3 vC,vW;varying float vT;${SKYF}${LIT}void main(){float s=shd(vW,vec3(0.,1.,0.));vec3 v=normalize(vW-cameraPosition);float tr=pow(max(dot(v,uL),0.),4.)*vT;vec3 o=vC*(uAmb*.95+uSun*s*(.72+.25*vT+tr*1.1));o+=vC*pls(vW,vec3(0.,1.,0.));gl_FragColor=vec4(fogc(o*uDim,vW),1.);}`}));
  gm.frustumCulled=false;gm.renderOrder=1;scene.add(gm);grassN()}
export function grassN(){if(!gm)return;const G=[46,72,108][Q.lv];gm.material.uniforms.uG.value=G;gm.geometry.instanceCount=G*G}
export const pushGrass=(i,p,r)=>gm.material.uniforms.uPu.value[i].set(p.x,p.y,p.z,r);
// ---- air
function water(){const m=new T.Mesh(new T.PlaneGeometry(SZ,SZ).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:E,vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:`varying vec3 w;uniform sampler2D uHT;uniform vec3 uHS;${SKYF}${LIT}void main(){float d=w.y-texture2D(uHT,(w.xz+uHS.y)/uHS.x).r;if(d<-.05)discard;vec3 a=texture2D(uNz,w.xz*.045+uT*vec2(.014,.02)).rgb,b=texture2D(uNz,w.xz*.11-uT*vec2(.022,.013)).rgb;vec3 n=normalize(vec3((a.r+b.b-1.)*.34,1.,(a.b+b.r-1.)*.34));vec3 v=normalize(cameraPosition-w);float f=.04+.9*pow(1.-max(dot(n,v),0.),4.);
  vec3 r=reflect(-v,n);r.y=abs(r.y);vec3 c=mix(vec3(.2,.62,.66),vec3(.04,.22,.42),smoothstep(0.,4.5,d))*(uAmb+uSun*.55)*1.1;c=mix(c,skyc(r),f);float s=shd(w,vec3(0.,1.,0.));c+=uSun*pow(max(dot(r,uL),0.),160.)*3.*s;
  float fo=smoothstep(.5,.0,d+(b.r-.5)*.5+sin(uT*1.3+w.x*.3+w.z*.2)*.08);c=mix(c,vec3(.95)*(uAmb+uSun*.6),fo*.8);gl_FragColor=vec4(fogc(c,w),clamp(.35+d*.5+f,0.,.96)*smoothstep(-.05,.06,d)+fo*.3);}`}));m.position.y=WATER;m.renderOrder=5;scene.add(m)}
// ---- langit
export const CLOUD=`float cld(vec3 d){vec2 q=d.xz/(d.y+.16);float a=texture2D(uNz,q*.085+uT*.0011).r,b=texture2D(uNz,q*.23-uT*.0017).b;return smoothstep(.5,.78,a*.72+b*.36)*smoothstep(.015,.16,d.y);}`;
let skyM;
function sky(){skyM=new T.Mesh(new T.SphereGeometry(4200,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:E,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 p;${SKYF}${CLOUD}float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5);}
void main(){vec3 d=normalize(p);vec3 o=skyc(vec3(d.x,max(d.y,-.02),d.z));float s=dot(d,uL);o+=uSun*smoothstep(.9994,.9997,s)*mix(3.,1.4,uNight);
 vec2 q=vec2(atan(d.x,d.z)*40.,d.y*70.);vec2 f=fract(q)-.5;o+=step(.965,h(floor(q)))*smoothstep(.3,.02,length(f+(h(floor(q)+3.)-.5)*.5))*uNight*smoothstep(.02,.3,d.y)*(.5+.5*sin(uT*2.+h(floor(q))*50.));
 float mw=texture2D(uNz,vec2(d.x*.6+d.y*.4,d.z*.5)).r;o+=vec3(.16,.12,.3)*pow(mw,3.)*uNight*smoothstep(.1,.6,d.y);
 float c=cld(d);vec2 q2=d.xz/(d.y+.16)+uL.xz*.3;float c2=smoothstep(.5,.78,texture2D(uNz,q2*.085+uT*.0011).r*.72+.18);vec3 cc=mix(uS2*.98+uSun*.18,mix(uS1,uS2,.35)*.92,c2*.75);o=mix(o,cc,c*.86*(1.-uNight*.55));gl_FragColor=vec4(o,1.);}`}));skyM.renderOrder=-20;skyM.frustumCulled=false;scene.add(skyM)}
// ---- suasana: waktu + wilayah
const pals={siang:['#2c74d6','#7cb8f4','#d6edfb','#b4d2ee','#fff0cf',1.02,'#8aa3d2','#7b745e'],senja:['#2b2f78','#d9737a','#ffb877','#d79a8a','#ffb070',.95,'#8a7fb0','#6d5560'],malam:['#070b26','#16265a','#31508a','#1c2c56','#9fbcff',.34,'#3c4a86','#272c48'],fajar:['#33519e','#e79aa6','#ffd9a8','#e2b9b4','#ffcf9a',.85,'#8f92bd','#6f6168']};
const P0={};for(const k in pals)P0[k]=pals[k].map(v=>typeof v==='string'?new T.Color(v):v);
export const ENV={h:8.5,rate:24/900,w:new Array(6).fill(0),force:-1,dark:0,cur:0};
const keys=[[0,'malam'],[4.6,'malam'],[6,'fajar'],[7.6,'siang'],[16.6,'siang'],[18.3,'senja'],[20,'malam'],[24,'malam']],ta=new T.Color();
const RS=REG.map(r=>r.sky&&r.sky.map(c=>new T.Color(c)));
export function env(dt,p){
  ENV.h=(ENV.h+dt*ENV.rate)%24;let i=0;while(ENV.h>keys[i+1][0])i++;const a=P0[keys[i][1]],b=P0[keys[i+1][1]],k=ss(0,1,(ENV.h-keys[i][0])/(keys[i+1][0]-keys[i][0]));
  const S=[E.uS0,E.uS1,E.uS2,E.uFog,E.uSun,null,E.uAmb,E.uGnd].map(u=>u?.value);for(let q=0;q<8;q++)if(S[q])S[q].copy(a[q]).lerp(b[q],k);const inten=lerp(a[5],b[5],k);
  const ngt=E.uNight.value=Math.max(0,Math.min(1,ENV.h<12?ss(6,4.6,ENV.h):ss(18.6,20,ENV.h)));
  const w=weights(p.x,p.z);for(let q=0;q<6;q++){const t=ENV.force>=0?(q===ENV.force?1:0):w[q];ENV.w[q]=lerp(ENV.w[q],t,Math.min(1,dt*1.2))}
  let m=0;for(let q=1;q<6;q++)if(ENV.w[q]>ENV.w[m])m=q;ENV.cur=m;
  for(let q=1;q<6;q++){const t=ENV.w[q]*(ENV.force>=0?1:.9);if(t<.01)continue;const c=RS[q],n=1-.62*ngt;for(let z=0;z<4;z++)S[z].lerp(ta.copy(c[z]).multiplyScalar(n),t);S[4].lerp(ta.copy(c[4]),t*.7);S[6].lerp(ta.copy(c[1]).lerp(C('#a8b0d8'),.55).multiplyScalar(.86*n),t*.75)}
  S[4].multiplyScalar(inten*(1-ENV.dark*.75));S[6].multiplyScalar(.9*(1-ENV.dark*.5));for(let z=0;z<4;z++)S[z].multiplyScalar(1-ENV.dark*.78);
  const t=(ENV.h-6)/12*Math.PI,ng=ENV.h<5.4||ENV.h>18.9;const an=ng?((ENV.h+ (ENV.h<12?24:0)-18.9)/10.5)*Math.PI:clamp((ENV.h-5.4)/13.5)*Math.PI;E.uL.value.set(Math.cos(an)*.85,Math.max(.3,Math.sin(an)*.95),.42).normalize();
  E.uFogD.value=lerp(.00135,.0026,clamp(ENV.w[2]*.5+ENV.w[4]+ENV.w[1]*.4))*(1+ENV.dark*.4);
  skyM.position.set(cam.position.x,0,cam.position.z);
  terrainM.uniforms.uCrG.value.lerp(ta.set(REG[m].glow||'#ff7a2a'),Math.min(1,dt*2));
}
// ---- benda: pohon, batu, reruntuhan; hanya yang dekat yang digambar
const types={},grid=new Map();export const colliders=grid,places=[];
const gk=(x,z)=>(Math.floor(x/8)+100)*1000+Math.floor(z/8)+100;
export const addCol=(x,z,r,h=3)=>{const k=gk(x,z);(grid.get(k)||grid.set(k,[]).get(k)).push({x,z,r,h})};
const COLR={tree1:.5,tree2:.35,pine:.45,pinktree:.5,palm:.4,deadtree:.45,whitetree:.45,rock1:1.15,rock2:1.3,spire:2.4,ember:1.3,snowrock:1.5,sandrock:1.5,voidrock:1.2,pillar:.9,house1:3.3,house2:3.4,tower:7,way:1.1,anchor:1.1,organ:3.2,ice:.9,crystal:1,gearbig:4,clockpost:1.5,obelisk:1.1,mirror:1.8,lamp:.2,crate:.6};
const FAR={tree1:330,tree2:300,pine:330,pinktree:330,spire:420,tower:1200,anchor:520,organ:520,clockpost:520,mirror:420,obelisk:360,gearbig:420,house1:420,house2:420,arch:420,way:420};
export function place(type,x,z,s=1,ry=0,y,o={}){const t=types[type]??={L:[],far:FAR[type]||170};const e={x,z,y:y??H(x,z)-.06*s,s,ry,rx:o.rx||0,rz:o.rz||0,id:o.id};t.L.push(e);if(o.col!==0){const r=(o.col??COLR[type]??0)*s;if(r>0){if(r>4)for(let a=0;a<12;a++)addCol(x+Math.sin(a*.5236)*(r-1),z+Math.cos(a*.5236)*(r-1),1.2);addCol(x,z,Math.min(r,4))}}return e}
export const unplace=e=>{for(const k in types){const i=types[k].L.indexOf(e);if(i>=0)types[k].L.splice(i,1)}};
let PG;export async function buildProps(){
  const g=PG=(await load('assets/props.glb')).scene;let sd=12345;const R=()=>{sd=Math.imul(sd,1664525)+1013904223|0;return(sd>>>0)/4294967296};
  const free=(x,z,m=3)=>{if(Math.hypot(x,z)>432)return 0;for(let i=1;i<6;i++){if(segd(x,z,REG[i])[0]<m+4)return 0;if(Math.hypot(x-REG[i].x,z-REG[i].z)<AR+4)return 0}if(Math.hypot(x,z)<36)return 0;const h=H(x,z);if(h<.9)return 0;return nrm(x,z).y>.86};
  for(let n=0;n<5200;n++){const x=(R()-.5)*880,z=(R()-.5)*880,w=weights(x,z);let q=0,r=R();for(let i=0;i<6;i++){r-=w[i];if(r<=0){q=i;break}}const a=REG[q];if(R()>a.td*.62*(.35+1.1*fbm(x/48+40,z/48)))continue;if(!free(x,z))continue;const rk=R()<.24,l=rk?a.rock:a.tree;let t=l[R()*l.length|0];let s=.75+R()*.7;if(t==='gearbig')s=.5+R()*.7;if(t==='spire')s=.55+R()*1.1;if(t==='stair'&&R()<.6)t='voidrock';place(t,x,z,s,R()*TAU,undefined,t==='gearbig'?{rx:.5+R()*.5}:{})}
  for(const[q,t,n]of[[0,'pillar',16],[0,'arch',5],[1,'anchor',7],[2,'organ',6],[3,'clockpost',8],[5,'mirror',9]])for(let i=0,k=0;k<n&&i<400;i++){const r=REG[q],a=R()*TAU,d=(q?AR+14:50)+R()*(q?95:130),x=r.x+Math.sin(a)*d,z=r.z+Math.cos(a)*d;if(!free(x,z,2))continue;k++;place(t,x,z,.8+R()*.5,R()*TAU,undefined,{rz:t==='anchor'||t==='pillar'?(R()-.5)*.5:0})}
  // pusat: Menara Enam dan desa
  place('tower',0,0,1.15,0);for(let i=0;i<9;i++){const a=i/9*TAU+.35,d=27+(i%2)*3,x=Math.sin(a)*d,z=Math.cos(a)*d;if(segMin(x,z)>5)place(i%2?'house1':'house2',x,z,1,a+Math.PI)}for(let i=0;i<10;i++){const a=i/10*TAU,x=Math.sin(a)*15.5,z=Math.cos(a)*15.5;place(i%2?'lamp':'flag',x,z,1,a)}
  // lingkar arena
  const ring={gravor:['anchor',1.9,14],silentia:['organ',1.7,14],chronex:['clockpost',1.9,16],nihil:['voidrock',3.2,16],specula:['mirror',1.7,18]};for(const r of REG.slice(1)){const[t,s,n]=ring[r.id],pa=Math.atan2(-r.x,-r.z);for(let i=0;i<n;i++){const a=i/n*TAU+.1;if(Math.abs(((a-pa+Math.PI*3)%TAU)-Math.PI)<.2)continue;const d=AR+6;place(t,r.x+Math.sin(a)*d,r.z+Math.cos(a)*d,s,a+Math.PI,undefined,{rz:t==='anchor'?(R()-.5)*.3:0})}}
  // kubus melayang di Tanah Terhapus, pecahan di Taman Pantulan
  for(let i=0;i<46;i++){const r=REG[4],a=R()*TAU,d=30+R()*130;place('cube',r.x+Math.sin(a)*d,r.z+Math.cos(a)*d,1+R()*5,R()*TAU,H(r.x+Math.sin(a)*d,r.z+Math.cos(a)*d)+14+R()*34,{rx:R(),rz:R(),col:0})}
  const LEAF=new Set(['tree1','tree2','pine','pinktree','palm','bush','whitetree']);const ml=body({inst:1,rough:.45,sc:.16,sway:.02}),mr=body({inst:1,sc:.16,rough:.62}),mi=body({inst:1,sc:.16,irid:.75,rough:.3}),mn=body({inst:1,sc:.13,glow:'#9a5cff',crack:1});
  for(const k in types)mkType(k,g.getObjectByName(k),LEAF.has(k)?ml:k==='mirror'||k==='crystal'||k==='ice'?mi:k==='voidrock'||k==='cube'?mn:mr);types.$={ml,mr,mi,mn,g};delete types.undefined}
const segMin=(x,z)=>{let m=99;for(let q=1;q<6;q++)m=Math.min(m,segd(x,z,REG[q])[0]);return m};
function mkType(k,o,m){const t=types[k];t.cap=Math.min(420,Math.max(24,t.L.length+40));t.m=new T.InstancedMesh(o.geometry,m,t.cap);t.m.frustumCulled=false;t.m.count=0;cast(t.m);scene.add(t.m);const l=PG.getObjectByName(k+'_lo');if(l){t.l=new T.InstancedMesh(l.geometry,m,t.cap);t.l.frustumCulled=false;t.l.count=0;scene.add(t.l)}}
export function ensure(k){if(!types[k])types[k]={L:[],far:FAR[k]||170};const t=types[k];if(!t.m)mkType(k,types.$.g.getObjectByName(k),types.$.mr);return t}
const mm=new T.Matrix4(),qq=new T.Quaternion(),ee=new T.Euler(),sv=V(),pv=V();let cullT=0;
export function cull(force){const f=V(0,0,-1).applyQuaternion(cam.quaternion),fx=f.x,fz=f.z,fl=Math.hypot(fx,fz)||1,c=cam.position,wide=Math.abs(f.y)>.75;
  for(const k in types){const t=types[k];if(!t.m)continue;let n=0,nl=0;const far=t.far*[.55,.8,1][Q.lv],ld=[26,38,60][Q.lv];for(const e of t.L){const dx=e.x-c.x,dz=e.z-c.z,d=Math.hypot(dx,dz);if(d>far)continue;if(!wide&&d>34&&(dx*fx+dz*fz)/fl<d*.25-14)continue;const lo=t.l&&d>ld*Math.max(1,e.s*.8);if((lo?nl:n)>=t.cap)continue;const g=ss(far,far*.86,d)*e.s;(lo?t.l:t.m).setMatrixAt(lo?nl++:n++,mm.compose(pv.set(e.x,e.y+(e.bob?Math.sin(E.uT.value+e.x)*.2:0),e.z),qq.setFromEuler(ee.set(e.rx,e.ry,e.rz,'YXZ')),sv.setScalar(g)))}t.m.count=n;t.m.instanceMatrix.needsUpdate=true;if(t.l){t.l.count=nl;t.l.instanceMatrix.needsUpdate=true}}}
export function worldTick(dt,p){env(dt,p);for(const c of chunkL){const d=Math.hypot(c.x-cam.position.x,c.z-cam.position.z);c.o.geometry=c.g[d<[90,130,190][Q.lv]?0:d<330?1:2]}gm.material.uniforms.uC.value.copy(p);if((cullT-=dt)<=0){cullT=.18;cull()}}
// dorong keluar dari benda padat
export function collide(p,r=.4){for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=grid.get(gk(p.x+i*8,p.z+j*8));if(l)for(const c of l){const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),m=c.r+r;if(d<m&&d>1e-4&&p.y<H(c.x,c.z)+c.h*2){p.x=c.x+dx/d*m;p.z=c.z+dz/d*m}}}const e=Math.hypot(p.x,p.z);if(e>428){p.x*=428/e;p.z*=428/e}}
