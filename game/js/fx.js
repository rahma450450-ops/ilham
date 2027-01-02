// Efek: partikel GPU (simulasi penuh di vertex shader), mesh energi, retakan tanah, petir, jejak senjata, puing.
import {T,V,C,E,SKYF,LIT,R,scene,cam,clamp,lerp,rnd,pick,TAU,POST,flashAt,body,cast,load,Q} from './gfx.js';
import {H} from './terrain.js';
// ================= partikel GPU
const N=16384,F=28;let ib,ig,pm,head=0,lo=1e9,hi=-1,wrap=false;
export const SPR={glow:0,spark:1,smoke:2,smoke2:3,smoke3:4,fire:5,fire2:6,rock:7,ring:8,star:9,glass:10,feather:11,dust:12,clock:13,bolt:14,snow:15};
const _c=new T.Color(),_d=V(),_p=V();
export const P={
  init(){
    ib=new T.InstancedInterleavedBuffer(new Float32Array(N*F),F);ib.setUsage(T.DynamicDrawUsage);ig=new T.InstancedBufferGeometry();ig.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));ig.setIndex([0,1,2,0,2,3]);ig.instanceCount=N;
    for(let i=0;i<7;i++)ig.setAttribute('a'+i,new T.InterleavedBufferAttribute(ib,4,i*4));for(let i=0;i<N;i++)ib.array[i*F+3]=-99;
    pm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:E,vertexShader:`
attribute vec4 a0,a1,a2,a3,a4,a5,a6;uniform float uT;varying vec2 vU;varying vec4 vC;varying vec4 vK;varying vec3 vW;
void main(){float t=uT-a0.w,l=a1.w,k=t/l;if(t<0.||k>=1.||l<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 float dr=a4.y;float f=abs(dr)>.01?(1.-exp(-dr*t))/dr:t;vec3 p=a0.xyz+a1.xyz*f;vec3 vv=a1.xyz*exp(-dr*t);
 p.y-=a4.x*.5*t*t;vv.y-=a4.x*t;float sd=a4.w;
 if(a4.z>0.){vec3 q=p*.55+sd*17.;vec3 w=vec3(sin(q.y*1.7+uT*1.3)+sin(q.z*2.3-uT),sin(q.z*1.9+uT*1.1)+sin(q.x*2.1+uT*.7),sin(q.x*1.6-uT*1.2)+sin(q.y*2.2+uT*.9));p+=w*a4.z*min(t,1.5)*.5;}
 if(a6.w!=0.){float an=a6.w*t;float c=cos(an),s=sin(an);vec2 r=p.xz-a6.xz;p.xz=a6.xz+vec2(r.x*c-r.y*s,r.x*s+r.y*c);}
 if(p.y<a5.w+.05&&a5.w>-900.){p.y=a5.w+.05+min(.6,(a5.w-p.y)*.18*fract(sd*7.3));vv.y=0.;}
 float sz=mix(a3.x,a3.y,1.-(1.-k)*(1.-k));vec4 mv=viewMatrix*vec4(p,1.);vec2 o=position.xy;float sp=floor(a3.z);
 if(a3.w>50.){vec2 d=(viewMatrix*vec4(vv,0.)).xy;float L=length(d);d=L>.001?d/L:vec2(0.,1.);float st=clamp(L*(a3.w-50.)*.012,1.,14.);vec2 q=vec2(o.x*sz,o.y*sz*st);mv.xy+=vec2(d.y,-d.x)*q.x+d*q.y;}
 else{float r=sd*6.283+a3.w*t;float c=cos(r),s=sin(r);mv.xy+=vec2(o.x*c-o.y*s,o.x*s+o.y*c)*sz;}
 vU=(vec2(mod(sp,4.),3.-floor(sp/4.))+(o*.5+.5)*.98+.01)*.25;vC=vec4(mix(a2.rgb,a5.rgb,k),a2.w);vK=vec4(k,sd,sp,smoothstep(.2,1.6,-mv.z));vW=p;gl_Position=projectionMatrix*mv;}`,
     fragmentShader:`uniform sampler2D uAt;varying vec2 vU;varying vec4 vC,vK;varying vec3 vW;${SKYF}uniform float uFogD,uDim;uniform vec3 uAmb;
void main(){vec2 s=texture2D(uAt,vU).rg;float k=vK.x,a;bool sm=(vK.z>1.5&&vK.z<4.5)||vK.z==12.;
 if(sm){float er=texture2D(uNz,vU*3.+vK.y*3.7).b;a=s.r*smoothstep(k*1.15-.25,k*1.15+.2,er*.75+s.r*.45)*smoothstep(0.,.08,k)*(1.-k*k);}
 else if(vK.z>4.5&&vK.z<6.5){float er=texture2D(uNz,vU*2.5+vec2(vK.y*5.,-uT*.5)).r;a=s.r*smoothstep(k-.22,k+.12,er*.8+.2)*smoothstep(1.,.75,k);}
 else a=s.r*smoothstep(1.,.55,k)*min(1.,k*30.);
 a*=vK.w;if(a<.004)discard;vec3 c=vC.rgb;float add=vC.w;if(add<.5)c*=(uAmb*.9+uSun*.55)*(.55+.75*s.g)*uDim;else c*=.75+s.g*1.6;
 float d=distance(vW,cameraPosition);float fg=exp(-pow(d*uFogD,1.35));c=add<.5?mix(uFog,c,fg):c*fg;gl_FragColor=vec4(c*a,a*(1.-add));}`});
    const m=this.mesh=new T.Mesh(ig,pm);m.frustumCulled=false;m.renderOrder=20;scene.add(m);
  },
  /* n partikel. o: p titik, r jari sebar, box, d arah, v [min,maks], sp sebaran 0..1, up, l umur, s [awal,akhir], c,c2 warna, i terang, add, k sprite, spin/str, g gravitasi, dr hambat, tb turbulensi, gy tanah, sw putaran, imp menyedot, ring cincin */
  e(n,o){
    n=Math.max(1,Math.round(n*[.45,.75,1][Q.lv]));const A=ib.array,t=E.uT.value,p=o.p,r=o.r??.1,v=o.v||[1,3],l=o.l||[.4,.8],s=o.s||[.2,.05],i=o.i??1,c=C(o.c||'#ffffff'),c2=C(o.c2||o.c||'#ffffff'),i2=o.i2??i;
    for(let q=0;q<n;q++){const b=head*F;if(head<lo)lo=head;if(head>hi)hi=head;if(++head>=N){head=0;wrap=true}
      let x,y,z;if(o.ring!==undefined){const a=rnd(TAU);x=Math.cos(a);z=Math.sin(a);y=0;_p.set(x*o.ring,rnd(-.1,.1),z*o.ring);_d.set(x,o.up||0,z)}
      else{const u=rnd(-1,1),a=rnd(TAU),w=Math.sqrt(1-u*u);x=w*Math.cos(a);y=u;z=w*Math.sin(a);if(o.half)y=Math.abs(y);const k=r*(o.shell?1:Math.cbrt(Math.random()));_p.set(x*k,y*k,z*k);_d.set(x,y,z)}
      if(o.box)_p.set(rnd(-1,1)*o.box[0],rnd(-1,1)*o.box[1],rnd(-1,1)*o.box[2]);
      if(o.d)_d.multiplyScalar(o.sp??.3).add(o.d).normalize();if(o.up&&o.ring===undefined)_d.y+=o.up;
      const life=rnd(l[0],l[1]),vv=rnd(v[0],v[1]);let dr=o.dr??0;
      if(o.imp){dr=-2.2;const f=(1-Math.exp(2.2*life))/-2.2;_d.copy(_p).multiplyScalar(-1/f)}else _d.multiplyScalar(vv);
      if(o.add3)_d.add(o.add3);const sz=rnd(.7,1.3),m=rnd(.85,1.15)*i,m2=rnd(.85,1.15)*i2;
      A[b]=p.x+_p.x;A[b+1]=p.y+_p.y;A[b+2]=p.z+_p.z;A[b+3]=t+(o.dl?rnd(o.dl):0);A[b+4]=_d.x;A[b+5]=_d.y;A[b+6]=_d.z;A[b+7]=life;A[b+8]=c.r*m;A[b+9]=c.g*m;A[b+10]=c.b*m;A[b+11]=o.add??1;
      A[b+12]=s[0]*sz;A[b+13]=(s[1]??s[0])*sz;A[b+14]=Array.isArray(o.k)?pick(o.k):o.k??0;A[b+15]=o.str?50+o.str:rnd(-1,1)*(o.spin??0);A[b+16]=o.g??0;A[b+17]=dr;A[b+18]=o.tb??0;A[b+19]=Math.random();A[b+20]=c2.r*m2;A[b+21]=c2.g*m2;A[b+22]=c2.b*m2;A[b+23]=o.gy??-999;
      if(o.sw){const w=o.sw;A[b+24]=w.p.x;A[b+25]=w.p.y;A[b+26]=w.p.z;A[b+27]=w.w*rnd(.7,1.3)}else A[b+27]=0;}
  },
  flush(){if(hi<0)return;ib.clearUpdateRanges();if(wrap)ib.addUpdateRange(0,N*F);else ib.addUpdateRange(lo*F,(hi-lo+1)*F);ib.needsUpdate=true;lo=1e9;hi=-1;wrap=false}
};
// resep siap pakai
export const sparks=(p,c,n=18,v=9,o={})=>P.e(n,{p,c,c2:o.c2||c,i:3,i2:1.5,v:[v*.25,v],l:[.18,.55],s:[.07,.015],k:1,str:40,g:14,dr:1.2,up:.25,gy:H(p.x,p.z),...o});
export const smoke=(p,c='#8a8078',n=10,s=1,o={})=>P.e(n,{p,c,c2:o.c2||c,add:0,v:[.4*s,1.8*s],r:.5*s,l:[.7,1.7],s:[.5*s,1.7*s],k:[2,3,4],spin:.7,dr:1.6,g:-.5*s,...o});
export const dust=(p,n=8,s=1,o={})=>smoke(V(p.x,H(p.x,p.z)+.15*s,p.z),DUST.c,n,s,{up:.15,half:1,...o});
export const DUST={c:'#b0a084'};
export const fire=(p,n=14,s=1,c='#ffb347',c2='#ff3a12',o={})=>P.e(n,{p,c,c2,i:2.1,i2:1,add:1,r:.35*s,v:[.5*s,2.2*s],up:1.1,l:[.3,.75],s:[.55*s,.15*s],k:[5,6],spin:.8,dr:1.3,tb:.3,...o});
export const glow=(p,c,s=1,l=.25,i=1.6)=>P.e(1,{p,c,r:0,v:[0,0],l:[l,l],s:[s,s*1.4],i,i2:i,k:0});
export const implode=(p,c,n=30,r=5,l=[.5,.9],o={})=>P.e(n,{p,c,i:2.4,r,shell:1,imp:1,l,s:[.05,.16],k:1,str:34,...o});
export const chunks=(p,c,n=8,v=6,s=.25,o={})=>P.e(n,{p,c,add:0,v:[v*.3,v],up:1,half:1,l:[.6,1.4],s:[s,s*.7],k:7,spin:8,g:15,gy:H(p.x,p.z),...o});

// ================= mesh energi
const grid=(n=28)=>{const g=new T.PlaneGeometry(2,2,n,n);g.rotateX(-Math.PI/2);return g};let GEO;
const geos=()=>GEO??={ground:grid(),quad:new T.PlaneGeometry(2,2),cyl:new T.CylinderGeometry(1,1,1,40,6,true),cone:new T.CylinderGeometry(1,.25,1,32,10,true),sph:new T.IcosahedronGeometry(1,4),arc:arcG(),tube:new T.CylinderGeometry(1,1,1,14,1,true)};
function arcG(){const g=new T.BufferGeometry(),n=40,p=[],u=[],ix=[];for(let i=0;i<=n;i++){const a=(i/n-.5)*3.4;for(let j=0;j<4;j++){const r=.42+.58*j/3;p.push(Math.sin(a)*r,(j/3)*.06*Math.cos(a*.9),Math.cos(a)*r);u.push(i/n,j/3)}if(i<n)for(let j=0;j<3;j++){const q=i*4+j;ix.push(q,q+1,q+4,q+1,q+5,q+4)}}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);return g}
const KIND={slash:0,ring:1,crack:2,tele:3,beam:4,ball:5,wall:6,tornado:7,disc:8,scar:9,dome:10,pillar:11,rune:12,wave:13};
const GROUND=new Set(['ring','crack','tele','scar','rune','wave']);
const mcache={};
function mat(kind,o={}){
  const k=KIND[kind],gd=GROUND.has(kind),alpha=o.alpha??(kind==='crack'||kind==='tele'||kind==='scar');
  const u={...E,c:{value:C(o.c||'#ffffff').clone()},c2:{value:C(o.c2||o.c||'#ffffff').clone()},k:{value:0},a:{value:1},i:{value:o.i??2},q:{value:new T.Vector4(...(o.q||[1,0,0,0]))},sd:{value:Math.random()*9}};
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,defines:{K:k,...(gd?{GD:1}:{}),...(o.sh!==undefined?{SH:o.sh}:{})},uniforms:u,polygonOffset:gd,polygonOffsetFactor:-3,polygonOffsetUnits:-3,
   vertexShader:`varying vec2 u;varying vec3 n,v,w,o;uniform sampler2D uHT;uniform vec3 uHS;
void main(){u=uv;o=position;
#ifdef GD
 vec4 p=modelMatrix*vec4(position,1.);vec2 h=(p.xz+uHS.y)/uHS.x;p.y=max(texture2D(uHT,h).r,uHS.z)+.07;w=p.xyz;n=vec3(0.,1.,0.);
#else
 vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);
#endif
 v=normalize(cameraPosition-p.xyz);gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:`varying vec2 u;varying vec3 n,v,w,o;uniform vec3 c,c2;uniform float k,a,i,sd,uFogD;uniform vec4 q;${SKYF}
float N(vec2 p){return texture2D(uNz,p).r;}float G(vec2 p){return texture2D(uNz,p).g;}
void main(){vec3 col=c;float al=0.,add=1.;
#if K==0
 float x=q.x>0.?u.x:1.-u.x;float hd=k*1.9;float tr=smoothstep(hd-1.,hd-.05,x)*step(x,hd);float no=N(vec2(u.x*1.6-sd-k*.6,u.y*.45+sd));float bd=smoothstep(0.,.55+.5*(1.-tr),u.y)*smoothstep(1.03,.97,u.y);float ed=smoothstep(.72,.97,u.y)*smoothstep(1.02,.985,u.y);
 al=tr*(bd*smoothstep(.25+k*.55,.7+k*.3,no+ed*.5+u.y*.25)+ed*1.2)*smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x);col=mix(c2,c,u.y)+vec3(1.)*ed*.9;add=.85;al*=1.-k*k*.6;
#elif K==1
 float d=length(o.xz);float th=q.x*(1.-k*.5);float an=atan(o.x,o.z);float no=N(vec2(an*.95+sd,d*.35-k*.4));float f=smoothstep(1.-th,.94,d)*smoothstep(1.,.95,d);al=f*(.35+.95*no)+smoothstep(.06,.0,abs(d-.94))*.9;al*=(1.-k)*(1.-k);col=mix(c2,c,f)+smoothstep(.05,.0,abs(d-.94))*.6;
#elif K==2
 float d=length(o.xz);float an=atan(o.x,o.z);vec2 p=w.xz*q.x+sd;float g=min(G(p),G(p*2.3+.3)*1.3+.05);float rd=abs(fract(an*q.y/6.2832+N(vec2(an*.5+sd,d*.4))*.9)-.5)*2.;float ln=smoothstep(.16/(.35+d),.0,rd)*.95;float cr=max(smoothstep(.17,.03,g)*smoothstep(.75,.1,d),ln*smoothstep(1.,.25,d+N(vec2(an*2.,sd))*.35));
 cr*=smoothstep(k*0.+min(1.,k*16.),min(1.,k*16.)-.2,d);float ht=smoothstep(.55,.0,k);al=cr*smoothstep(1.,.7,k);col=mix(vec3(.02,.012,.02),mix(c2,c,ht)*i,ht);add=ht*.9;
 float dk=smoothstep(.55,.0,d)*.35*smoothstep(1.,.6,k);al=max(al,dk);if(cr<.05){col=vec3(.02);add=0.;}col/=max(i,.001);
#elif K==3
 vec2 p=o.xz*q.w;float e=0.,f=0.;add=.35;
 #if SH==0
  float d=length(p)/q.x;if(d>1.)discard;e=smoothstep(1.-.35/q.x,1.-.08/q.x,d);f=.1+.3*step(d,k)+.25*smoothstep(.04,.0,abs(d-k));
 #elif SH==1
  float d=length(p)/q.x;float h=abs(atan(p.x,p.y));if(d>1.||h>q.y)discard;e=max(smoothstep(1.-.35/q.x,1.,d),smoothstep(q.y-.12/max(d*q.x*.35,.3),q.y,h));f=.1+.3*step(d,k)+.25*smoothstep(.03,.0,abs(d-k));
 #elif SH==2
  if(abs(p.x)>q.x||p.y<0.||p.y>q.y)discard;e=max(smoothstep(q.x-.25,q.x,abs(p.x)),smoothstep(q.y-.25,q.y,p.y));float y=p.y/q.y;f=.1+.3*step(y,k)+.2*smoothstep(.1,0.,abs(fract(p.y*.25-uT*1.5)-.5)*abs(p.x)/q.x);
 #else
  float d=length(p);if(d>q.y||d<q.x)discard;e=max(smoothstep(q.y-.35,q.y,d),smoothstep(q.x+.35,q.x,d));f=.1+.3*step((d-q.x)/(q.y-q.x),k);
 #endif
 f*=.75+.5*N(w.xz*.12+uT*.05);al=clamp(e*.9+f,0.,1.)*(.55+.45*k);col=mix(c,vec3(1.,.9,.8),e*.35);
#elif K==4
 float f=abs(dot(normalize(n),normalize(v)));float no=N(vec2(u.x*1.+sd,u.y*q.x-uT*3.));al=pow(f,1.6)*(.5+.9*no)*(1.-k*k);col=mix(c,vec3(1.),pow(f,5.)*.9);
#elif K==5
 float f=1.-abs(dot(normalize(n),normalize(v)));float no=N(o.xy*.4+o.zx*.3+sd+uT*.25);al=(q.x>.5?pow(f,2.2)*1.1:pow(1.-f,1.4))*smoothstep(k-.25,k+.2,no+.25)*(1.-k*.6)*(.3+.95*smoothstep(.3,.72,no));col=mix(c2,c,smoothstep(.25,.8,no));
#elif K==6
 float no=N(vec2(u.x*q.x+sd,u.y*.5-uT*.9));float y=u.y;al=(1.-y)*(1.-y)*smoothstep(y*.8,y*.8+.35,no+.2)*1.2;al+=smoothstep(.09,.0,y)*.8;al*=1.-k*k;col=mix(c,c2,y);
#elif K==7
 float no=N(vec2(u.x*2.+u.y*1.3-uT*q.x,u.y*1.2+uT*.5));float n2=N(vec2(u.x*4.-uT*q.x*1.6,u.y*.6+.3));al=smoothstep(.38,.75,no*.65+n2*.5)*smoothstep(0.,.12,u.y)*smoothstep(1.,.7,u.y)*(1.-k);col=mix(c2,c,no);add=.5;
#elif K==8
 float d=length(o.xy);float an=atan(o.y,o.x);float no=N(vec2(an*.3183+d*.9-uT*q.x,d*.8+sd));al=smoothstep(1.,.5,d)*smoothstep(q.y,q.y+.12,d)*smoothstep(.2,.85,no+.3)*a;col=mix(c,c2,d)+smoothstep(q.y+.16,q.y+.04,d)*.8;
#elif K==9
 vec2 p=o.xz;float no=N(vec2(p.y*.5*q.x+sd,p.x*.6));float wd=(1.-abs(p.y))*.8;float ln=smoothstep(wd,wd*.2,abs(p.x)+no*.35);float ht=smoothstep(.45,0.,k);al=ln*smoothstep(1.,.75,k);col=mix(vec3(.03,.02,.03)/max(i,.01),c,ht*smoothstep(.5,.0,abs(p.x)));add=ht*.8;
#elif K==10
 float f=1.-abs(dot(normalize(n),normalize(v)));vec2 h=vec2(atan(o.x,o.z)*3.,o.y*5.);float g=G(h*.14);al=(pow(f,2.)*.8+smoothstep(.12,.02,g)*.5+.06)*(1.-k);col=mix(c,vec3(1.),pow(f,4.)*.6);
#elif K==11
 float no=N(vec2(u.x*2.+sd,u.y*q.x-uT*2.));float f=abs(dot(normalize(n),normalize(v)));al=(1.-u.y)*(.35+.9*no)*pow(f,2.2)*(1.-k*k);al+=smoothstep(.1,0.,u.y)*.5*(1.-k);col=mix(c,c2,u.y);
#elif K==12
 float d=length(o.xz);float an=atan(o.x,o.z)+uT*q.x;float r1=smoothstep(.02,.008,abs(d-.97))+smoothstep(.02,.008,abs(d-.82))+smoothstep(.014,.006,abs(d-.5));float tk=step(.82,d)*step(d,.97)*smoothstep(.12,.06,abs(fract(an*q.y/6.2832)-.5));float sp=smoothstep(.02,.008,abs(fract(an*6./6.2832)-.5)*d)*step(.5,d)*step(d,.82);al=clamp(r1+tk+sp,0.,1.)*a*smoothstep(0.,.1,k)*smoothstep(1.,.85,k)+.07*step(d,.97)*a;
#else
 float d=length(o.xz);float f=fract(d*q.x-uT*q.y);al=smoothstep(.35,.0,abs(f-.5))*smoothstep(1.,.4,d)*.5*a*smoothstep(0.,.1,k)*smoothstep(1.,.8,k);
#endif
 float d9=distance(w,cameraPosition);
#ifndef GD
 al*=smoothstep(.3,6.,d9)*.85+.15;
#endif
 al*=a;if(al<.003)discard;float fg=exp(-pow(d9*uFogD,1.35));col*=i;gl_FragColor=vec4(col*min(al,1.)*fg,min(al,1.)*(1.-add)*fg);}`});
  if(alpha)m.userData.alpha=1;return m}
export const FX={
  list:[],
  add(g,kind,o,life,f){const m=new T.Mesh(geos()[g],mat(kind,o));m.frustumCulled=false;m.renderOrder=GROUND.has(kind)?8:12;scene.add(m);const e={m,t:0,life,f,u:m.material.uniforms,hold:o.hold};this.list.push(e);f?.(m,0,e.u,0);return e},
  kill(e){if(e&&!e.dead){e.dead=1;if(e.m){scene.remove(e.m);e.m.material.dispose();if(e.own)e.m.geometry.dispose()}e.end?.()}},
  clear(){for(const e of this.list)this.kill(e);this.list=[]},
  update(dt){for(const e of this.list){if(e.dead)continue;e.t+=dt;const k=e.life===Infinity?0:e.t/e.life;if(k>=1){this.kill(e);continue}if(e.u&&!e.hold)e.u.k.value=k;e.f?.(e.m,k,e.u,dt,e)}if(this.list.some(e=>e.dead))this.list=this.list.filter(e=>!e.dead)},
  // tebasan: bulan sabit berpusat di p
  slash(p,yaw,c,{r=2.4,tilt=0,dir=1,life=.28,c2,i=2.6,pitch=0}={}){return this.add('arc','slash',{c,c2:c2||c,i,q:[dir,0,0,0]},life,(m,k)=>{if(!k){m.position.copy(p);m.rotation.order='YXZ';m.rotation.set(pitch,yaw,tilt)}m.scale.setScalar(r*(1+k*.18))})},
  ring(p,c,r=6,life=.6,{w=.5,c2,i=2.2}={}){return this.add('ground','ring',{c,c2:c2||c,i,q:[w,0,0,0]},life,(m,k)=>{m.position.set(p.x,0,p.z);m.scale.setScalar(r*(1-(1-k)**2.4)+.05)})},
  crack(p,c,r=4,life=5,{n=9,sc=.14,i=2.6,c2}={}){return this.add('ground','crack',{c,c2:c2||c,i,q:[sc,n,0,0]},life,m=>{m.position.set(p.x,0,p.z);m.scale.setScalar(r)})},
  scar(p,yaw,c,len=8,w=.8,life=4){return this.add('ground','scar',{c,i:2.4,q:[len*.3,0,0,0]},life,m=>{m.position.set(p.x,0,p.z);m.rotation.y=yaw;m.scale.set(w,1,len/2)})},
  ball(p,c,r=2,life=.45,{c2,i=2.2,rim=0,grow=1.5}={}){return this.add('sph','ball',{c,c2:c2||c,i,q:[rim,0,0,0]},life,(m,k)=>{m.position.copy(p);m.scale.setScalar(r*(1+(grow-1)*(1-(1-k)**3)))})},
  dome(p,c,r=3,life=1,i=1.4){return this.add('sph','dome',{c,i,hold:life===Infinity},life,m=>{m.position.copy(p);m.scale.setScalar(r)})},
  beam(a,b,c,r=.4,life=.35,i=2.6){const d=b.clone().sub(a),l=d.length(),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize());return this.add('tube','beam',{c,i,q:[l*.08,0,0,0]},life,(m,k)=>{m.position.copy(a).addScaledVector(d,.5);m.quaternion.copy(q);const s=r*(1-k)**.5*(1+.1*Math.sin(E.uT.value*60));m.scale.set(s,l,s)})},
  pillar(p,c,r=2,h=14,life=.8,{c2,i=2}={}){return this.add('cyl','pillar',{c,c2:c2||c,i:i*Math.min(1,.3+2/r),q:[h*.06,0,0,0]},life,(m,k)=>{m.position.set(p.x,p.y+h/2,p.z);m.scale.set(r*(1-k*.3),h,r*(1-k*.3))})},
  wall(p,c,r=8,h=3,life=.7,{c2,i=1.8,r0=.5}={}){return this.add('cyl','wall',{c,c2:c2||c,i,q:[Math.max(3,r*.6),0,0,0]},life,(m,k)=>{const s=lerp(r0,r,1-(1-k)**1.8),y=H(p.x,p.z);m.position.set(p.x,y+h*(1-k*.5)/2-.1,p.z);m.scale.set(s,h*(1-k*.5),s)})},
  tornado(p,c,r=3,h=9,life=2,{c2,w=2}={}){return this.add('cone','tornado',{c,c2:c2||c,i:1.5,q:[w,0,0,0]},life,(m,k)=>{m.position.set(p.x,p.y+h/2,p.z);const s=Math.min(1,k*6);m.scale.set(r*s,h*s,r*s);m.rotation.y-=.15})},
  disc(p,c,r=4,life=2,{c2,hole=.25,w=1.4,i=2.4,face}={}){return this.add('quad','disc',{c,c2:c2||c,i,q:[w,hole,0,0],hold:1},life,(m,k,u)=>{m.position.copy(p);if(face)m.quaternion.copy(cam.quaternion);else m.rotation.x=-1.35;m.scale.setScalar(r*Math.min(1,k*5));u.a.value=Math.min(1,(1-k)*5)})},
  rune(p,c,r=4,life=1.2,{w=.6,n=12,i=1.6}={}){return this.add('ground','rune',{c,i,q:[w,n,0,0]},life,m=>{m.position.set(p.x,0,p.z);m.scale.setScalar(r)})},
  // tanda bahaya: 0 lingkaran [r], 1 kerucut [r,setengah sudut], 2 garis [setengah lebar,panjang], 3 donat [dalam,luar]
  tele(sh,p,yaw,q,life,c='#ff3b2e'){const s=sh===0||sh===1?q[0]:sh===2?q[1]:q[1];return this.add('ground','tele',{c,i:1.5,sh,q:[q[0],q[1]||0,0,s]},life,m=>{m.position.set(p.x,0,p.z);m.rotation.y=yaw;m.scale.setScalar(s)})},
  // petir bercabang yang berkedip
  bolt(a,b,c,{w=.16,life=.3,j=.16,br=2,i=4}={}){
    const mk=()=>{const P=[],I=[];const seg=(a,b,w,n,d)=>{let pr=a.clone();const L=a.distanceTo(b),vw=V();for(let s=1;s<=n;s++){const q=a.clone().lerp(b,s/n);if(s<n)q.add(V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(L*j/Math.sqrt(n)*1.6));vw.copy(q).sub(pr).cross(cam.position.clone().sub(q)).normalize().multiplyScalar(w*(1-.5*s/n));const k=P.length/3;for(const[z,t]of[[pr,-1],[pr,1],[q,-1],[q,1]])P.push(z.x+vw.x*t,z.y+vw.y*t,z.z+vw.z*t);I.push(k,k+1,k+2,k+1,k+3,k+2);if(d&&Math.random()<.3)seg(q,q.clone().add(V(rnd(-1,1),rnd(-.8,.5),rnd(-1,1)).multiplyScalar(L*.28)),w*.5,4,0);pr=q}};seg(a,b,w,Math.max(6,Math.min(18,a.distanceTo(b)*1.1|0)),br);return[P,I]};
    const g=new T.BufferGeometry(),m=new T.Mesh(g,new T.MeshBasicMaterial({color:C(c).clone().multiplyScalar(i),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));m.frustumCulled=false;m.renderOrder=13;scene.add(m);let nx=0;const e={m,own:1,t:0,life,f:(m,k)=>{if(E.uT.value>=nx){nx=E.uT.value+.045;const[p,ix]=mk();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix)}m.material.opacity=(1-k)*(Math.random()<.2?.4:1)}};e.f(m,0);this.list.push(e);return e},
  // jadwalkan
  later(t,f){this.list.push({t:0,life:t,end:f})}
};
// ================= jejak senjata: pita antara dua titik yang mengikuti tulang
export class Trail{
  constructor(c,n=22){this.n=n;this.p=new Float32Array(n*6);const g=this.g=new T.BufferGeometry(),u=[],ix=[];for(let i=0;i<n;i++){u.push(i/(n-1),0,i/(n-1),1);if(i<n-1){const q=i*2;ix.push(q,q+1,q+2,q+1,q+3,q+2)}}g.setAttribute('position',this.at=new T.BufferAttribute(this.p,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);
    this.m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{uNz:E.uNz,c:{value:C(c).clone()},a:{value:0},uT:E.uT},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 u;uniform vec3 c;uniform float a,uT;uniform sampler2D uNz;void main(){float n=texture2D(uNz,vec2(u.x*.8-uT*1.4,u.y*.5)).r;float e=smoothstep(.6,1.,u.y);float k=pow(1.-u.x,1.5);float al=k*smoothstep(0.,.5,u.y)*smoothstep(u.x-.2,u.x+.25,n+.3+e*.4)*a;vec3 o=(c*(1.+e*1.4)+vec3(1.)*e*k*.9)*1.9;gl_FragColor=vec4(o*al,al*.2);}'}));this.m.frustumCulled=false;this.m.renderOrder=12;this.m.visible=false;scene.add(this.m);this.k=0;this.fresh=true}
  color(c){this.m.material.uniforms.c.value.set(c)}
  push(a,b,on,dt){const p=this.p;this.k=on?1:Math.max(0,this.k-dt*6);if(this.k<=0){this.m.visible=false;this.fresh=true;return}if(this.fresh){for(let i=0;i<this.n;i++){a.toArray(p,i*6);b.toArray(p,i*6+3)}this.fresh=false}
    p.copyWithin(6,0,(this.n-1)*6);a.toArray(p,0);b.toArray(p,3);this.at.needsUpdate=true;this.m.visible=true;this.m.material.uniforms.a.value=this.k}
  dispose(){scene.remove(this.m);this.g.dispose();this.m.material.dispose()}
}
// ================= puing: batu 3D memantul di tanah
const DN=180;let dm,dd=[],di=0;const _m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_s=V();
export const DEB={
  async init(){const g=(await load('assets/props.glb')).scene.getObjectByName('rock1').geometry.clone(),n=g.attributes.position.count,c=new Float32Array(n*4);for(let i=0;i<n;i++)c.set([.62,.6,.58,0],i*4);g.setAttribute('color',new T.BufferAttribute(c,4));dm=new T.InstancedMesh(g,body({inst:1,sc:.5}),DN);dm.frustumCulled=false;cast(dm);scene.add(dm);for(let i=0;i<DN;i++){dd.push({t:0,s:0});dm.setMatrixAt(i,_m.makeScale(0,0,0))}dm.instanceColor=null},
  burst(p,n=8,v=8,s=.4,o={}){n=Math.round(n*[.5,.8,1][Q.lv]);for(let i=0;i<n;i++){const d=dd[di=(di+1)%DN],a=rnd(TAU),w=rnd(.3,1);d.p=V(p.x+Math.cos(a)*(o.r||.5)*w,p.y+.3,p.z+Math.sin(a)*(o.r||.5)*w);d.v=V(Math.cos(a)*v*w*.8+(o.d?.x||0),v*rnd(.6,1.25)+(o.d?.y||0),Math.sin(a)*v*w*.8+(o.d?.z||0));d.r=V(rnd(TAU),rnd(TAU),0);d.w=V(rnd(-9,9),rnd(-9,9),0);d.s=s*rnd(.35,1.3);d.t=rnd(1.6,3.4);d.g=1}},
  update(dt){let any=false;dm.material.u.uTint.value.set(DUST.c);for(let i=0;i<DN;i++){const d=dd[i];if(d.t<=0)continue;any=true;d.t-=dt;d.v.y-=24*dt;d.p.addScaledVector(d.v,dt);const h=H(d.p.x,d.p.z)+d.s*.3;if(d.p.y<h){d.p.y=h;if(d.v.y<-5&&d.s>.5)P.e(2,{p:d.p,c:DUST.c,add:0,v:[.3,1.5],l:[.4,.9],s:[d.s*.6,d.s*1.6],k:[2,3],dr:2});d.v.y*=-.32;d.v.x*=.6;d.v.z*=.6;d.w.multiplyScalar(.5)}d.r.addScaledVector(d.w,dt);const s=d.s*clamp(d.t*2);dm.setMatrixAt(i,_m.compose(d.p,_q.setFromEuler(_e.set(d.r.x,d.r.y,0)),_s.setScalar(Math.max(0,s))))}if(any)dm.instanceMatrix.needsUpdate=true}
};
// ================= gabungan: ledakan, hantaman tanah
export function boom(p,c='#ff8a3a',r=4,{c2='#ff3a12',smokeC='#4a3c38',deb=6,ground=1}={}){
  const q=V(p.x,Math.max(p.y,H(p.x,p.z)+.5),p.z);flashAt(q,c,3.2,r*4,.45);glow(q,c,r*1.5,.16,2.4);FX.ball(q,c,r*.5,.38,{c2,i:1.9,grow:1.8});FX.ring(q,c,r*1.7,.55,{w:.5});if(ground)FX.crack(q,c,r*1.2,3.5,{c2});
  fire(q,10+r*5,r*.42,c,c2,{v:[r*.5,r*2],up:.5,r:r*.25});smoke(q,smokeC,6+r*2.5,r*.42,{v:[r*.4,r*1.5],up:.7});sparks(q,c,14+r*6,r*4.5);if(deb)DEB.burst(q,deb,r*1.7,r*.09);POST.shock(q,.35+r*.05,.45,.03+r*.004)}
export function slam(p,r=6,{c='#ffb06a',deb=10,dustC,crack=1,power=1}={}){
  const g=V(p.x,H(p.x,p.z),p.z);if(crack)FX.crack(g,c,r*1.15,6,{n:8+r*.4,sc:clamp(.9/r,.04,.2)});FX.ring(g,dustC||DUST.c,r*1.9,.8,{w:.7,i:.9});
  P.e(16+r*3,{p:V(g.x,g.y+.4,g.z),ring:r*.4,c:dustC||DUST.c,add:0,v:[r*.8,r*2.4],up:.22,l:[.8,2],s:[r*.16,r*.5],k:[2,3,4],spin:.5,dr:2.1,g:-.6});P.e(10+r*1.6,{p:g,c:dustC||DUST.c,add:0,half:1,r:r*.3,v:[r*.3,r*1.1],up:1.1,l:[.9,2.2],s:[r*.14,r*.42],k:[2,3,12],spin:.5,dr:1.3});
  chunks(g,DUST.c,8+r*1.5,r*1.9,r*.045);sparks(V(g.x,g.y+.4,g.z),c,10+r*2,r*2.4);if(deb)DEB.burst(g,deb,r*1.25*power,r*.1,{r:r*.5});flashAt(g,c,1.6,r*3,.35);POST.shock(g,.4,.5,.035*power)}
export async function initFX(){P.init();await DEB.init()}
