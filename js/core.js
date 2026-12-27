// Fungsi bantu umum: acak ber-seed, matematika, quaternion datar.
"use strict";
const TAU=Math.PI*2, clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, sat=v=>clamp(v,0,1);
const smooth=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)};
const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
const dampAng=(a,b,k,dt)=>a+angDiff(a,b)*(1-Math.exp(-k*dt));
const hyp=Math.hypot;
function RNG(seed){let s=(seed>>>0)||1;const f=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  f.range=(a,b)=>a+f()*(b-a);f.int=(a,b)=>Math.floor(f.range(a,b+1));f.pick=a=>a[Math.floor(f()*a.length)];f.chance=p=>f()<p;
  f.shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(f()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};return f}
const rnd=RNG((Date.now()^0x5bd1e995)>>>0);
// quaternion [x,y,z,w] di dalam Float32Array dengan offset
const Q={
  mul(o,i,a,j,b,k){const ax=a[j],ay=a[j+1],az=a[j+2],aw=a[j+3],bx=b[k],by=b[k+1],bz=b[k+2],bw=b[k+3];
    o[i]=ax*bw+aw*bx+ay*bz-az*by;o[i+1]=ay*bw+aw*by+az*bx-ax*bz;o[i+2]=az*bw+aw*bz+ax*by-ay*bx;o[i+3]=aw*bw-ax*bx-ay*by-az*bz},
  nlerp(o,i,a,j,b,k,t){let d=a[j]*b[k]+a[j+1]*b[k+1]+a[j+2]*b[k+2]+a[j+3]*b[k+3];const s=d<0?-t:t,r=1-t;
    let x=a[j]*r+b[k]*s,y=a[j+1]*r+b[k+1]*s,z=a[j+2]*r+b[k+2]*s,w=a[j+3]*r+b[k+3]*s;const n=1/Math.sqrt(x*x+y*y+z*z+w*w||1);
    o[i]=x*n;o[i+1]=y*n;o[i+2]=z*n;o[i+3]=w*n},
  euler(o,i,x,y,z){ // urutan YXZ
    const c1=Math.cos(x/2),s1=Math.sin(x/2),c2=Math.cos(y/2),s2=Math.sin(y/2),c3=Math.cos(z/2),s3=Math.sin(z/2);
    o[i]=s1*c2*c3+c1*s2*s3;o[i+1]=c1*s2*c3-s1*c2*s3;o[i+2]=c1*c2*s3-s1*s2*c3;o[i+3]=c1*c2*c3+s1*s2*s3},
  rot(o,q,i,x,y,z){const a=q[i],b=q[i+1],c=q[i+2],w=q[i+3],tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);
    o[0]=x+w*tx+b*tz-c*ty;o[1]=y+w*ty+c*tx-a*tz;o[2]=z+w*tz+a*ty-b*tx;return o}
};
const rp=n=>'Rp'+Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const $=s=>document.querySelector(s), el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
