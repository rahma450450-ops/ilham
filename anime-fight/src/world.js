// Environment: sky, moon/sun, cloud sea, floating arena, pillars, torii, rocks. Everything cel-shaded.
import * as THREE from 'three';
export const NOISE=`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}`;
export const U={ time:{value:0}, sunDir:{value:new THREE.Vector3(.4,.5,-.75).normalize()}, sunCol:{value:new THREE.Color()}, ambCol:{value:new THREE.Color()}, skyTop:{value:new THREE.Color()}, skyMid:{value:new THREE.Color()}, skyLow:{value:new THREE.Color()}, orbDir:{value:new THREE.Vector3(0,.25,-1).normalize()}, orbCol:{value:new THREE.Color()}, orbSize:{value:.24}, orbKind:{value:0}, stars:{value:1}, cloud:{value:.5}, fogCol:{value:new THREE.Color()}, storm:{value:0},
  cap:{value:Array.from({length:24},()=>new THREE.Vector4(0,-99,0,.1))}, capB:{value:Array.from({length:24},()=>new THREE.Vector4(0,-99,0,.1))}, actC:{value:[new THREE.Vector3(),new THREE.Vector3()]}, crater:{value:Array.from({length:4},()=>new THREE.Vector4(0,0,0,0))}, crackCol:{value:new THREE.Color(0,0,0)}, pl:{value:Array.from({length:3},()=>new THREE.Vector4(0,0,0,0))}, plc:{value:Array.from({length:3},()=>new THREE.Color())} };
const SKY=`uniform vec3 skyTop,skyMid,skyLow,orbDir,orbCol;uniform float orbSize,orbKind,stars,cloud,time,storm;${NOISE}
vec3 sky(vec3 d){float y=d.y;vec3 c=mix(skyMid,skyTop,smoothstep(.05,.75,y));c=mix(c,skyLow,smoothstep(.22,-.06,y));
 float an=acos(clamp(dot(d,orbDir),-1.,1.));
 vec3 r=normalize(cross(orbDir,vec3(0,1,0))),u=cross(r,orbDir);vec2 m=vec2(dot(d,r),dot(d,u))/orbSize;
 vec2 sp=vec2(atan(d.x,-d.z)*60.,y*62.);vec2 si=floor(sp);float sh=h21(si);vec2 so=fract(sp)-.5-(h22(si)-.5)*.7;float st=step(.93,sh)*smoothstep(.12*fract(sh*77.)+.04,.0,length(so))*(.6+.4*sin(time*3.+sh*99.));c+=st*stars*smoothstep(-.02,.3,y)*1.3;
 if(orbKind<.5){float disc=smoothstep(orbSize,orbSize*.985,an);float cr=fbm(m*2.2+3.);cr=smoothstep(.42,.5,cr)*.16+smoothstep(.56,.6,cr)*.12;float sh2=smoothstep(-.1,1.3,length(m-vec2(.35,.25)))*.25;c=mix(c,orbCol*(1.-cr-sh2),disc);c+=orbCol*(.2*exp(-max(an-orbSize,0.)*9.)+.06*exp(-max(an-orbSize,0.)*2.2))*(1.-disc);}
 else {float disc=smoothstep(orbSize,orbSize*.96,an);c=mix(c,orbCol*1.8,disc);float a=atan(m.y,m.x);float ray=.5+.5*sin(a*14.+time*.3)*sin(a*9.-time*.2);c+=orbCol*(.9*exp(-an*3.2)+.35*ray*exp(-an*1.7))*(1.-disc);}
 float az=atan(d.x,-d.z);vec2 q=vec2(az*2.6+time*.012*(1.+storm*6.),y*7.);float n=fbm(q+fbm(q*1.7+time*.02*(1.+storm*3.))*1.1);float cov=mix(.68,.36,cloud);float k=smoothstep(cov,cov+.03,n)*smoothstep(-.1,.05,y)*smoothstep(.95,.5,y);float k2=smoothstep(cov+.07,cov+.1,n);
 if(orbKind>.5){float o=smoothstep(orbSize*1.1,orbSize*3.5,an);k*=o;k2*=o;}float back=exp(-an*1.6);vec3 cc=mix(skyMid*.5+orbCol*.1*back,skyLow*.6+orbCol*.32*back,k2);c=mix(c,cc,k*.85);
 return c;}`;
const VS=`varying vec3 vW,vN;varying vec3 vC;varying vec2 vUv;
#ifdef USE_INSTANCING_COLOR
#endif
void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
p=modelMatrix*p;vW=p.xyz;vN=normalize(mat3(modelMatrix)*n);vUv=uv;vC=vec3(1.);
#ifdef USE_COLOR
vC=color;
#endif
gl_Position=projectionMatrix*viewMatrix*p;}`;
export const TOON=`uniform vec3 sunDir,sunCol,ambCol,fogCol;uniform vec4 pl[3];uniform vec3 plc[3];
vec3 toon(vec3 alb,vec3 n,vec3 w,float occ){float l=dot(n,sunDir);float k=smoothstep(.0,.04,l)*occ;float k2=smoothstep(.55,.6,l)*occ;vec3 c=alb*(ambCol*(.85+.3*n.y)+sunCol*(k*.75+k2*.25));
 for(int i=0;i<3;i++){vec3 d=pl[i].xyz-w;float r=length(d);float a=pl[i].w/(1.+r*r*.22);float q=dot(n,d/r)*.5+.5;c+=alb*plc[i]*a*(smoothstep(.45,.55,q)*.7+.3);}
 return c;}
vec3 fogit(vec3 c,vec3 w){float d=length(w-cameraPosition);float f=1.-exp(-max(d-14.,0.)*.011);f=max(f,smoothstep(-2.,-28.,w.y)*.92);return mix(c,fogCol,f);}`;
export function toonMat(fragAlb,extra={},opt={}){ return new THREE.ShaderMaterial({uniforms:{...U,...extra},vertexColors:!!opt.vc,side:opt.side??THREE.FrontSide,vertexShader:opt.vs||VS,fragmentShader:`varying vec3 vW,vN,vC;varying vec2 vUv;uniform float time;${NOISE}${TOON}${opt.head||''}
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float occ=1.;vec3 alb=vec3(.5);vec3 emi=vec3(0);${fragAlb} vec3 c=toon(alb,n,vW,occ)+emi;c=fogit(c,vW);gl_FragColor=vec4(c,${opt.mask?'1.':'0.'});}`}); }
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
function rockGeo(r,seed,det=2,sq=1){const g=new THREE.IcosahedronGeometry(r,det).toNonIndexed();const p=g.attributes.position;const R=rng(seed);const o=[R()*9,R()*9,R()*9];for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const l=Math.hypot(x,y,z);const n=Math.sin(x/r*2.3+o[0])*Math.cos(y/r*2.9+o[1])*Math.sin(z/r*2.1+o[2]);const k=1+.32*n+.12*Math.sin(x/r*6+o[1])*Math.cos(z/r*7+o[0]);p.setXYZ(i,x*k,y*k*sq,z*k);}g.computeVertexNormals();return g;}
export function buildWorld(scene){
  const sky=new THREE.Mesh(new THREE.SphereGeometry(400,48,32),new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,fragmentShader:`varying vec3 vD;${SKY}void main(){gl_FragColor=vec4(sky(normalize(vD)),0.);}`})); sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
  // cloud sea
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(900,900,1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:U,vertexShader:`varying vec3 vW;void main(){vec4 p=modelMatrix*vec4(position,1.);vW=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`varying vec3 vW;${SKY}void main(){vec2 p=vW.xz*.022;float n=fbm(p+time*.01+fbm(p*2.+time*.02)*.8);float b=smoothstep(.36,.39,n)*.35+smoothstep(.5,.53,n)*.35+smoothstep(.62,.65,n)*.3;vec3 d=normalize(vW-cameraPosition);float bk=pow(max(dot(normalize(vec3(d.x,0,d.z)),normalize(vec3(orbDir.x,0,orbDir.z))),0.),4.);vec3 c=mix(skyTop*.8,skyLow+orbCol*.35*bk,b);float f=1.-exp(-length(vW-cameraPosition)*.006);c=mix(c,skyLow*.8,f);gl_FragColor=vec4(c,0.);}`}));sea.position.y=-34;scene.add(sea);
  // arena top: polar grid with crater displacement
  const R0=21,g=new THREE.PlaneGeometry(2*R0,2*R0,230,230).rotateX(-Math.PI/2);
  const ground=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:U,vertexShader:`varying vec3 vW,vN;uniform vec4 crater[4];${NOISE}
   float hgt(vec2 p){float h=0.;for(int i=0;i<4;i++){vec4 c=crater[i];if(c.z<.05)continue;float d=length(p-c.xy)/c.z;float j=1.+.18*(vn(p*1.6+float(i)*7.)-.5);d*=j;h+=c.w*(-smoothstep(1.,.25,d)+.35*exp(-pow((d-1.12)*5.,2.))*(.5+vn(p*2.6)));}return h;}
   void main(){vec4 p=modelMatrix*vec4(position,1.);float e=.09;float h=hgt(p.xz);vN=normalize(vec3(h-hgt(p.xz+vec2(e,0)),e,h-hgt(p.xz+vec2(0,e))));p.y+=h;vW=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:`varying vec3 vW,vN;uniform float time;uniform vec4 cap[24],capB[24],crater[4];uniform vec3 crackCol,actC[2];${NOISE}${TOON}
   vec2 vor(vec2 x){vec2 n=floor(x),f=fract(x);vec2 mr;float md=8.;vec2 mg;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j);vec2 o=h22(n+g);vec2 r=g+o-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}float e=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=mg+vec2(i,j);vec2 o=h22(n+g);vec2 r=g+o-f;if(dot(mr-r,mr-r)>1e-5)e=min(e,dot(.5*(mr+r),normalize(r-mr)));}return vec2(e,h21(n+mg));}
   float shad(vec3 w){float s=1.;for(int a=0;a<2;a++){vec2 dd=w.xz-actC[a].xz;float reach=2.2+actC[a].y*2.;if(dot(dd,dd)>reach*reach)continue;for(int i=a*12;i<a*12+12;i++){vec3 A=cap[i].xyz-w,B=capB[i].xyz-w;vec3 pa=A-sunDir*dot(A,sunDir),pb=B-sunDir*dot(B,sunDir);vec3 ab=pb-pa;float t=clamp(-dot(pa,ab)/(dot(ab,ab)+1e-5),0.,1.);float d=length(pa+ab*t);if(dot(mix(A,B,t),sunDir)>-.1)s=min(s,smoothstep(cap[i].w*.93,cap[i].w*1.03,d));}}return s;}
   void main(){float r=length(vW.xz);float edge=20.+1.2*(vn(vW.xz*.7)-.5)*2.;if(r>edge)discard;vec3 n=normalize(vN);
    float an=atan(vW.z,vW.x);float ring=floor(r/2.1);float nseg=max(6.,floor(ring*6.));float seg=an/6.28318*nseg+ring*.5;vec2 cell=vec2(ring,floor(seg));float jr=min(fract(r/2.1),1.-fract(r/2.1))*2.1;float js=min(fract(seg),1.-fract(seg))*6.28318*r/nseg;float jn=min(jr,js);float t=h21(cell+3.);
    vec3 alb=mix(vec3(.23,.23,.31),vec3(.35,.34,.42),t);alb*=.88+.24*smoothstep(.45,.55,fbm(vW.xz*1.4+t*20.));alb*=mix(.45,1.,smoothstep(.02,.05,jn));
    float em=smoothstep(.05,.0,abs(r-6.3)-.05)+smoothstep(.05,.0,abs(r-8.4)-.03);alb=mix(alb,vec3(.55,.45,.3),em*.6);
    vec3 emi=vec3(0);for(int i=0;i<4;i++){vec4 c=crater[i];if(c.z<.05)continue;float d=length(vW.xz-c.xy)/c.z;if(d>2.6)continue;vec2 v=vor(vW.xz*(1.5/ sqrt(c.z*.5+.3))+float(i)*5.);float wd=.075*smoothstep(2.6,.4,d);float ck=smoothstep(wd,wd*.5,v.x)*step(.001,wd);float in1=smoothstep(1.05,.95,d);alb=mix(alb,vec3(.24,.21,.26)*(.75+.6*v.y),in1);alb=mix(alb,vec3(.05,.04,.07),ck);emi+=crackCol*ck*smoothstep(2.4,.2,d);}
    vec3 c=toon(alb,n,vW,shad(vW+vec3(0,.01,0)))+emi;gl_FragColor=vec4(fogit(c,vW),0.);}`})); ground.frustumCulled=false; scene.add(ground);
  const stone=toonMat(`float s=fbm(vW.xz*.9+vW.y*1.3);alb=mix(vec3(.27,.26,.35),vec3(.42,.4,.48),smoothstep(.42,.5,s));alb*=.9+.2*step(.5,fract(vW.y*.55+s));`);
  // underside
  const ug=new THREE.CylinderGeometry(20.3,3,22,40,9,true).toNonIndexed();{const p=ug.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const a=Math.atan2(z,x),d=(11-y)/22;const k=1+(.28*Math.sin(a*5+y*.6)+.2*Math.sin(a*11-y*.9)+.13*Math.sin(a*23+y))*Math.min(1,d*3);p.setXYZ(i,x*k,y-d*4*Math.sin(a*7),z*k);}ug.computeVertexNormals();}
  const und=new THREE.Mesh(ug,stone);und.position.y=-11.15;scene.add(und);
  // pillars (index 0 & 1 get destroyed in the film)
  const pillars=[];const pm=toonMat(`float fl=.5+.5*sin(atan(n.x,n.z)*14.);alb=mix(vec3(.5,.48,.55),vec3(.68,.65,.68),fl);alb*=.85+.25*smoothstep(.4,.5,fbm(vec2(atan(n.x,n.z)*3.,vW.y*1.2)));`);
  const RR=rng(5);for(let i=0;i<12;i++){const a=i/12*Math.PI*2+.26;const h=[7,6.4,3.2,7,5,7,2.4,6.6,7,4.1,7,6][i];const gr=new THREE.Group();const geo=new THREE.CylinderGeometry(.62,.72,h,18,6);const p=geo.attributes.position;for(let k=0;k<p.count;k++)if(p.getY(k)>h/2-.01)p.setY(k,p.getY(k)+(h<6.9?(RR()-.5)*1.1:0));geo.computeVertexNormals();const m=new THREE.Mesh(geo,pm);m.position.y=h/2;const b=new THREE.Mesh(new THREE.BoxGeometry(1.9,.5,1.9),pm);b.position.y=.25;gr.add(m,b);if(h>6.9){const c=new THREE.Mesh(new THREE.BoxGeometry(1.8,.45,1.8),pm);c.position.y=h;gr.add(c);}gr.position.set(Math.cos(a)*15.5,0,Math.sin(a)*15.5);gr.rotation.y=-a;scene.add(gr);pillars.push(gr);}
  // torii
  const tm=toonMat(`alb=mix(vec3(.62,.13,.11),vec3(.72,.2,.14),step(.5,fbm(vW.xy*1.4)));if(vW.y>7.9)alb=vec3(.16,.14,.2);if(vW.y<.9)alb=vec3(.16,.14,.2);`);const torii=new THREE.Group();const add=(g,x,y,z,rz=0)=>{const m=new THREE.Mesh(g,tm);m.position.set(x,y,z);m.rotation.z=rz;torii.add(m);return m;};add(new THREE.CylinderGeometry(.38,.46,8,16),-3.6,4,0,-.03);add(new THREE.CylinderGeometry(.38,.46,8,16),3.6,4,0,.03);add(new THREE.BoxGeometry(9,.55,.5),0,6.3,0);{const g=new THREE.BoxGeometry(12,.6,.95,24,1,1);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+Math.pow(Math.abs(p.getX(i))/6,2.5)*.75);g.computeVertexNormals();add(g,0,8.15,0);}add(new THREE.BoxGeometry(.6,1.3,.3),0,7.2,0);torii.position.set(0,0,-17.2);scene.add(torii);
  // floating rocks & far islands
  const rocks=new THREE.Group();const rr=rng(11);for(let i=0;i<46;i++){const far=i<14;const a=rr()*6.283,d=far?60+rr()*110:25+rr()*22,s=far?6+rr()*13:.5+rr()*2.2;const m=new THREE.Mesh(rockGeo(s,i+3,2,far?.9:1.1),stone);m.position.set(Math.cos(a)*d,far?-22+rr()*34:-7+rr()*20,Math.sin(a)*d);m.userData={y:m.position.y,p:rr()*6,s:rr()*.4+.2,far};m.rotation.set(rr()*3,rr()*3,0);rocks.add(m);if(far){m.rotation.set(0,rr()*6,0);}}scene.add(rocks);
  return {sky,sea,ground,pillars,torii,rocks,stone,pm,update(t){U.time.value=t;for(const m of rocks.children){m.position.y=m.userData.y+Math.sin(t*m.userData.s+m.userData.p)*(m.userData.far?.6:.45);if(!m.userData.far)m.rotation.y+=0;}}};
}
