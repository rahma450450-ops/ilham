"""Tekstur prosedural: noise berulang (R awan, G retakan, B halus) dan atlas partikel 4x4 (R kerapatan, G terang)."""
import numpy as np
from PIL import Image
r=np.random.RandomState(7);N=256
def per(n,f): # noise nilai berulang
    g=r.rand(f,f);y,x=np.mgrid[0:n,0:n]/n*f;i=x.astype(int);j=y.astype(int);a=x-i;b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);G=lambda p,q:g[q%f,p%f];return (G(i,j)*(1-a)+G(i+1,j)*a)*(1-b)+(G(i,j+1)*(1-a)+G(i+1,j+1)*a)*b
def fb(n,f,o): return sum(per(n,f*2**k)*.5**k for k in range(o))/sum(.5**k for k in range(o))
nz=lambda a:(a-a.min())/(a.max()-a.min())
def crack(n,c):
    p=np.stack(np.meshgrid(range(c),range(c),indexing='ij'),-1).reshape(-1,2)+r.rand(c*c,2);y,x=np.mgrid[0:n,0:n]/n*c;wx=(fb(n,6,3)-.5)*.5;wy=(fb(n,6,3)-.5)*.5;x=x+wx;y=y+wy;d=[]
    for q in p: dx=np.abs(x-q[0]);dx=np.minimum(dx,c-dx);dy=np.abs(y-q[1]);dy=np.minimum(dy,c-dy);d.append(np.hypot(dx,dy))
    d=np.sort(np.stack(d),0);return d[1]-d[0]
n=np.stack([nz(fb(N,4,5)),np.clip(np.minimum(crack(N,6)*2.6,crack(N,13)*4.2+.25),0,1),nz(fb(N,8,4))],-1);Image.fromarray((n*255).astype('u1')).save('game/assets/noise.png')
C=128;y,x=np.mgrid[0:C,0:C]/(C-1)*2-1;d=np.hypot(x,y);an=np.arctan2(y,x);ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1));cells=[]
def pn(f,o,w=C): a=fb(w,f,o);return nz(a)
def smoke(s,k):
    q=pn(4,4);w=pn(3,4);dd=np.hypot(x+(w-.5)*.7,y+(q-.5)*.7);den=ss(.92,.1,dd)*(.35+.9*q);return np.clip(den*1.25,0,1)*ss(1,.82,d),np.clip(.45+.55*(q-.3)*1.6-y*.35,0,1)
def flame(s):
    q=pn(4,4);w=x+(pn(3,3)-.5)*.6*(1-y)*.6;h=(1-y)/2;wd=.62*np.sin(np.clip(h*1.02,0,1)**.62*np.pi)**.8*(1-h*.35);den=ss(1.05,.25,np.abs(w)/np.maximum(wd,.02))*ss(1,.9,h);return np.clip(den*(.55+.6*q),0,1)*ss(1,.86,d),np.clip(ss(.9,.0,np.abs(w)/np.maximum(wd,.02))*(1.15-h),0,1)
def poly(k,sd,sharp=1):
    q=np.random.RandomState(sd);a=np.sort(q.uniform(0,6.28,k));R=q.uniform(.5,.95,k);m=np.ones_like(x);px=R*np.cos(a);py=R*np.sin(a);s=np.full_like(x,9.)
    for i in range(k): j=(i+1)%k;ex,ey=px[j]-px[i],py[j]-py[i];L=np.hypot(ex,ey);s=np.minimum(s,((x-px[i])*-ey+(y-py[i])*ex)/L)
    return s
cells.append((np.exp(-d*d*5.5)*ss(1,.75,d),np.exp(-d*d*22)))                          #0 cahaya
cells.append((ss(.16,0,np.abs(x)*(1.1+.9*np.abs(y)))*ss(1,.3,np.abs(y)),ss(.07,0,np.abs(x))*ss(.9,.2,np.abs(y)))) #1 percik
for s in(1,2,3): cells.append(smoke(s,0))                                            #2-4 asap
for s in(1,2): cells.append(flame(s))                                                #5-6 api
s=poly(7,5);cells.append((ss(0,.05,s),np.clip(.35+.5*(-x-y)*.6+.35*pn(6,3),0,1)))     #7 batu
cells.append((ss(.07,0,np.abs(d-.85))+.25*ss(.3,0,np.abs(d-.8)),ss(.03,0,np.abs(d-.85)))) #8 cincin
cells.append((np.clip(np.exp(-np.abs(x)*26)*ss(1,0,np.abs(y))+np.exp(-np.abs(y)*26)*ss(1,0,np.abs(x))+np.exp(-d*9),0,1),np.exp(-d*14))) #9 bintang
s=poly(3,12);cells.append((ss(0,.03,s)*(.45+.55*ss(.14,0,s)),ss(.09,0,s)))           #10 kaca
f=ss(.38,.3,np.abs(x+.18*np.sin(y*1.6))*(1.15+y*.6))*ss(.97,.8,np.abs(y));cells.append((f*(1-.55*ss(.045,0,np.abs(x+.18*np.sin(y*1.6)))),f*(.55+.45*np.sin((y*1.4+np.abs(x)*1.1)*42)**2))) #11 bulu
q=pn(3,5);cells.append((ss(1,.0,np.hypot(x,y*1.25))*(.2+q),q*ss(1,.2,d)))              #12 debu
g=np.zeros_like(x);g=np.maximum(g,ss(.05,.02,np.abs(d-.8)));g=np.maximum(g,ss(.05,.02,np.abs(d-.5)))
for k in range(12): a=k*np.pi/6;u=x*np.cos(a)+y*np.sin(a);v=-x*np.sin(a)+y*np.cos(a);g=np.maximum(g,ss(.05,.02,np.abs(v))*ss(.0,.02,u-.56)*ss(.0,.02,.74-u))
g=np.maximum(g,ss(.05,.02,np.abs(x))*ss(-.02,.0,-y)*ss(.45,.42,np.abs(y)));g=np.maximum(g,ss(.05,.02,np.abs(x-y))*ss(0,.02,x)*ss(.3,.27,x));cells.append((g,g)) #13 lambang jam
b=np.zeros_like(x);px=0
for i in range(C): px=px*.93+r.normal()*.055;b[i]=np.exp(-np.abs(x[i]-px)*30)+.25*np.exp(-np.abs(x[i]-px)*7)
cells.append((np.clip(b*ss(1,.8,np.abs(y)),0,1),np.clip(b*1.2-.4,0,1)))              #14 petir
h=np.zeros_like(x)
for k in range(6): a=k*np.pi/3+.26;u=x*np.cos(a)+y*np.sin(a);v=-x*np.sin(a)+y*np.cos(a);h=np.maximum(h,ss(.055,.02,np.abs(v))*ss(0,.02,u)*ss(.88,.84,u));h=np.maximum(h,ss(.05,.02,np.abs(np.abs(v)-(u-.45)))*ss(.45,.47,u)*ss(.72,.68,u))
cells.append((h,h))                                                                    #15 kristal salju
A=np.zeros((C*4,C*4,3))
for i,(a,l) in enumerate(cells): A[i//4*C:i//4*C+C,i%4*C:i%4*C+C,0]=np.clip(a,0,1);A[i//4*C:i//4*C+C,i%4*C:i%4*C+C,1]=np.clip(l,0,1)
Image.fromarray((A*255).astype('u1')).save('game/assets/atlas.png')
