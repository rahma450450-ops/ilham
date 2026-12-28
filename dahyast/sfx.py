import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from pedalboard import *
SR=44100
def rn(s): return np.random.default_rng(s)
def T(d): return np.arange(int(d*SR))/SR
def bp(x,lo=None,hi=None,o=2):
    if lo and hi: s=butter(o,[lo,hi],'band',fs=SR,output='sos')
    elif lo: s=butter(o,lo,'high',fs=SR,output='sos')
    else: s=butter(o,hi,'low',fs=SR,output='sos')
    return sosfilt(s,x)
def sweep(f0,f1,d,k=5): t=T(d); f=f1+(f0-f1)*np.exp(-t*k); return np.sin(2*np.pi*np.cumsum(f)/SR)
def nz(d,s=1): return rn(s).normal(0,1,int(d*SR))
def fbp(x,f,q=1.2,n=48):
    """bandpass dengan frekuensi berubah"""
    N=len(x); o=np.zeros(N); L=N//n+1; w=np.hanning(2*L)
    X=np.concatenate([np.zeros(L),x,np.zeros(2*L)]); O=np.zeros(len(X))
    for i in range(n+1):
        a=i*L; c=float(np.interp(i/n,np.linspace(0,1,len(f)),f)); seg=X[a:a+2*L]
        if len(seg)<2*L: break
        O[a:a+2*L]+=bp(seg,max(25,c/q),min(20000,c*q))*w
    return O[L:L+N]
def rev(x,size=.7,wet=.3,tail=1.5):
    x=np.concatenate([x,np.zeros(int(tail*SR))]).astype(np.float32); y=Pedalboard([Reverb(size,wet_level=wet,dry_level=1-wet*.5,width=1)])(np.stack([x,x]),SR); return y
def n1(x,p=.95): return x/(np.abs(x).max()+1e-9)*p
def drv(x,k): return np.tanh(x*k)
def boom(d=2.6,s=1,f=95): t=T(d); return rev(n1(drv(sweep(f,30,d,7)*np.exp(-t*1.9)*1.6,1.5)*.9+bp(nz(d,s),None,380)*np.exp(-t*3.2)*1.5+bp(nz(d,s+1),700,6000)*np.exp(-t*16)*.35),.8,.25)
def mega(): 
    d=6.; t=T(d); x=drv(sweep(130,24,d,2.6)*np.exp(-t*.65)*2,1.6)+bp(nz(d,5),None,500)*np.exp(-t*.9)*2.6+bp(nz(d,6),500,7000)*np.exp(-t*2.2)*.6; return rev(n1(drv(x,1.3)),.95,.35,2.5)
def slash(s=1): d=.55; x=fbp(nz(d,s),np.geomspace(1500,9500,20)[::(1 if s%2 else -1)],1.6)*np.exp(-((T(d)-.09)/.07)**2)*2; t=T(d); m=sum(np.sin(2*np.pi*f*t) for f in (3170+s*37,4630,6240,7890))*np.exp(-t*11)*.12*(t>.07); return rev(n1(x/np.abs(x).max()+m),.6,.25,.8)
def unsheath(s=1): d=.9; t=T(d); x=fbp(nz(d,s),np.geomspace(2200,8000,20),1.35)*np.minimum(1,t/.05)*np.exp(-((t-.25)/.25)**2); m=sum(np.sin(2*np.pi*f*t+i) for i,f in enumerate((2210+s*60,3480,5170,7420)))*np.exp(-np.maximum(t-.3,0)*5)*(t>.28)*.13; return rev(n1(x/np.abs(x).max()*.8+m),.7,.3,1)
def whoosh(s=1): d=.8; t=T(d); return rev(n1(fbp(nz(d,s),np.concatenate([np.geomspace(250,2600,12),np.geomspace(2600,300,12)]),1.8)*np.sin(np.pi*t/d)**2),.4,.15,.5)
def hit(s=1): d=1.4; t=T(d); return rev(n1(drv(sweep(160,48,d,16)*np.exp(-t*5)*1.6,2)+bp(nz(d,s),1200,8000)*np.exp(-t*30)*.6),.75,.3)
def punch(s=1): d=.9; t=T(d); return rev(n1(drv(sweep(230,42,d,22)*np.exp(-t*7)*2,2.6)+bp(nz(d,s),300,3500)*np.exp(-t*24)*1.3+bp(nz(d,s+3),None,200)*np.exp(-t*7)*2),.5,.2)
def crack(s=1):
    d=1.6; o=np.zeros(int(d*SR)); r=rn(s)
    for i in range(26): a=int(r.exponential(.22)*SR); L=int(r.uniform(.01,.06)*SR); 
    for i in range(34):
        a=int(min(1.4,r.exponential(.25))*SR); L=int(r.uniform(.01,.07)*SR); o[a:a+L]+=(r.normal(0,1,L)*np.exp(-np.linspace(0,7,L))*r.uniform(.2,1))[:len(o)-a]
    return rev(n1(bp(o,180,7500)+drv(sweep(110,38,d,8)*np.exp(-T(d)*4),1.5)*.35),.7,.3)
def glass(s=1):
    d=1.8; t=T(d); o=bp(nz(d,s),2500,12000)*np.exp(-t*14)*.5; r=rn(s)
    for i in range(46):
        a=int(min(1.3,r.exponential(.24))*SR); f=r.uniform(2200,9500); u=t[:len(t)-a]; o[a:]+=np.sin(2*np.pi*f*u)*np.exp(-u*r.uniform(14,45))*r.uniform(.05,.3)
    return rev(n1(o),.6,.3,1)
def thunder(s=1): d=3.2; t=T(d); r=rn(s); e=np.exp(-t*1.2)*(1+.8*np.interp(t,np.linspace(0,d,30),r.uniform(-1,1,30))); return rev(n1(bp(nz(d,s),None,260)*e*2+bp(nz(d,s+1),900,7000)*np.exp(-t*9)*.55),.9,.3)
def rumble(d=5.): t=T(d); e=np.minimum(1,t/.5)*np.minimum(1,(d-t)/1.5); return rev(n1(bp(nz(d,8),25,110)*e*(1+.4*np.sin(t*7)))*.8,.5,.1)
def wind(d=6.5): t=T(d); e=np.minimum(1,t/1.2)*np.minimum(1,(d-t)/1.5); x=fbp(nz(d,9),[300,520,380,700,420,600,300],1.7,60); return rev(n1(x*e)*.6,.6,.2)
def heart(): d=1.; t=T(d); b=lambda a:np.sin(2*np.pi*(46+30*np.exp(-np.maximum(t-a,0)*30))*t)*np.exp(-np.maximum(t-a,0)*16)*(t>=a); return rev(n1(b(.02)+.7*b(.27)),.3,.1,.4)
def riser(d=3.): t=T(d); x=fbp(nz(d,10),np.geomspace(200,7000,30),1.5,70)*(t/d)**2.2; y=np.sin(2*np.pi*np.cumsum(np.geomspace(70,620,len(t)))/SR)*(t/d)**2.5*.35; return rev(n1(x/np.abs(x).max()+y),.6,.2,.5)
def suck(d=1.4): return riser(d)*.9
def zap(s=1):
    d=.9; t=T(d); r=rn(s); g=np.repeat(r.uniform(0,1,60)>.42,int(d*SR)//60+1)[:len(t)]; x=np.sign(np.sin(2*np.pi*(95+r.uniform(-20,20))*t))*.4+nz(d,s)*.7; return rev(n1(bp(x*g*np.exp(-t*3.4),900,9000)),.4,.2,.5)
def roar(s=1):
    d=3.; t=T(d); f=np.interp(t,[0,.35,1.6,3],[70,118,92,48])*(1+.03*np.sin(2*np.pi*23*t)); p=np.cumsum(f)/SR; x=sum(np.sin(2*np.pi*p*k)/k**.7 for k in range(1,22)); x=x*(1+.7*np.sign(np.sin(2*np.pi*27*t)))+nz(d,s)*2.2
    x=bp(x,180,520)*1.+bp(x,850,1500)*.8+bp(x,2300,3600)*.35+bp(x,None,120)*.6; e=np.minimum(1,t/.18)*np.minimum(1,(d-t)/1.1)**1.5; return rev(n1(drv(n1(x)*e*3,1.4)),.9,.35,2)
def step(s=1): d=.6; t=T(d); return rev(n1(np.sin(2*np.pi*62*t)*np.exp(-t*20)+bp(nz(d,s),400,3000)*np.exp(-t*50)*.6),.92,.45,2)
def sting(s=1): d=2.6; t=T(d); return rev(n1(sum(np.sin(2*np.pi*f*t*(1+.002*np.sin(5*t)))/(i+1) for i,f in enumerate((73.4,110.6,155.6,311,466)))*np.exp(-t*1.6)*np.minimum(1,t/.02)),.95,.5,2)
def ping(s=1): d=1.2; t=T(d); f=(1760,1568,1318,1174,988)[s%5]; return rev(n1((np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*f*2.76*t))*np.exp(-t*5)),.95,.55,2)
def drone(d=7.): t=T(d); e=np.minimum(1,t/1.5)*np.minimum(1,(d-t)/1.8); return rev(n1(sum(np.sin(2*np.pi*f*t+i+.6*np.sin(.7*t+i)) for i,f in enumerate((36.7,55.1,73.6,77.8,110.3)))*e)*.75,.8,.25)
def gate(d=3.6): t=T(d); e=np.minimum(1,t/.3)*np.minimum(1,(d-t)/1.); x=bp(nz(d,12),40,420)*(1+.8*np.sign(np.sin(2*np.pi*(9+2*np.sin(t*2))*t))); y=np.sign(np.sin(2*np.pi*np.cumsum(41+5*np.sin(t*3.1))/SR)); return rev(n1(x*2/np.abs(x).max()+bp(y,None,700)*.5)*np.pad(e,(0,0)),.9,.3)
F=dict(boom=boom,mega=lambda s=1:mega(),slash=slash,unsheath=unsheath,whoosh=whoosh,hit=hit,punch=punch,crack=crack,glass=glass,thunder=thunder,rumble=lambda s=1:rumble(),wind=lambda s=1:wind(),heart=lambda s=1:heart(),riser=lambda s=1:riser(3.),riser1=lambda s=1:riser(1.1),suck=lambda s=1:suck(),zap=zap,roar=roar,step=step,sting=sting,ping=ping,drone=lambda s=1:drone(),gate=lambda s=1:gate())
F['boom']=lambda s=1:boom(2.6,s)
