"""Synthesised score + sound effects, driven by the film's event list. audio.py events.json out.wav"""
import sys, json, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR=48000; EV=json.load(open(sys.argv[1])); DUR=120.0; N=int(SR*DUR); rs=np.random.RandomState(7)
cut={e['n']:e['t'] for e in EV if e['k']=='cut'}
def bus(): return np.zeros((2,N+SR*6))
MUS,SFX,DRM,REV=bus(),bus(),bus(),bus()
def put(b,x,t,g=1,pan=0,rev=0):
    i=int(t*SR); 
    if i<0: x=x[-i:];i=0
    if i>=N: return
    if x.ndim==1: x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)])*1.2
    n=min(x.shape[1],b.shape[1]-i); b[:,i:i+n]+=x[:,:n]*g
    if rev: REV[:,i:i+n]+=x[:,:n]*g*rev
T=lambda d:np.arange(int(d*SR))/SR
def filt(x,lo=None,hi=None,o=2):
    if lo and hi: s=butter(o,[lo,hi],'bandpass',fs=SR,output='sos')
    elif hi: s=butter(o,hi,'low',fs=SR,output='sos')
    else: s=butter(o,lo,'high',fs=SR,output='sos')
    return sosfilt(s,x)
noise=lambda d:rs.randn(int(d*SR))
def sweepf(x,f0,f1,q=.7,k=1.0):  # time varying band-pass by block crossfade
    n=len(x);B=24;out=np.zeros(n);w=n//B+1;h=np.hanning(2*w)
    for i in range(-1,B):
        a=i*w;s=max(a,0);e=min(a+2*w,n)
        if e<=s: continue
        c=f0*(f1/f0)**(((i+1)/B)**k); seg=x[max(0,s-2000):e]; y=filt(seg,max(30,c*(1-q*.5)),min(c*(1+q),SR*.45))[-(e-s):]; out[s:e]+=y*h[s-a:s-a+e-s]
    return out
def saw(f,d,det=.12,v=5,vib=0):
    t=T(d);y=np.zeros((2,len(t)));ph0=2*np.pi*np.cumsum(f*(1+vib*.004*np.sin(2*np.pi*5.3*t)*np.clip(t*3,0,1)))/SR
    for i in range(v):
        r=2**(((i-(v-1)/2)/max(1,(v-1)/2))*det/12);p=(ph0*r/(2*np.pi)+rs.rand())%1;s=2*p-1;dt=f*r/SR
        a=p<dt;s[a]-=(-(p[a]/dt-1)**2);b=p>1-dt;s[b]-=((p[b]-1)/dt+1)**2
        pan=(i/(max(1,v-1))-.5)*1.2;y[0]+=s*(1-pan);y[1]+=s*(1+pan)
    return y/v
def env(n,a,r,s=1):
    e=np.ones(n)*s;A=max(1,int(a*SR));R=max(1,int(r*SR));e[:min(A,n)]*=np.linspace(0,1,A)[:n];R=min(R,n);e[-R:]*=np.linspace(1,0,R)**1.5;return e
hz=lambda m:440*2**((m-69)/12)
C={}
def memo(k,f):
    if k not in C:C[k]=f()
    return C[k]
def stac(m,d=.17): return memo(('st',m,d),lambda:(lambda y:filt(y,90,3800)*np.exp(-T(d)*9)*env(y.shape[1],.004,.03))(saw(hz(m),d,.14,5)))
def bass(m,d=.2): return memo(('b',m,d),lambda:np.tanh(filt(saw(hz(m),d,.08,3),None,700)*3.2)*np.exp(-T(d)*4)*env(int(d*SR),.003,.03))
def brass(m,d): return memo(('br',m,d),lambda:(lambda y:np.tanh(filt(y,None,1500)*1.8+filt(y,900,4200)*.7*np.clip(T(d)*5,0,1)*np.exp(-T(d)*1.2))*env(y.shape[1],.03,.18))(saw(hz(m),d,.16,6)))
def pad(m,d): return memo(('p',m,d),lambda:filt(saw(hz(m),d,.2,6,1),None,1300)*env(int(d*SR),min(.6,d*.35),min(1,d*.4)))
def choir(m,d):
    def f():
        x=saw(hz(m),d,.22,6,2.2);y=sum(filt(x,a,b)*g for a,b,g in((560,860,1.4),(1000,1300,.9),(2500,3000,.35)));return y*env(int(d*SR),min(.25,d*.3),min(.5,d*.4))
    return memo(('c',m,d),f)
def lead(m,d): return memo(('l',m,d),lambda:(lambda y:np.tanh(filt(y,200,5200)*2)*env(y.shape[1],.012,.09))(saw(hz(m),d,.1,4,2.4)))
def piano(m,d=2.6):
    def f():
        t=T(d);y=sum(np.sin(2*np.pi*hz(m)*k*np.sqrt(1+.0004*k*k)*t)*np.exp(-t*(1.1+.55*k))/k**1.35 for k in range(1,9));return y*env(len(t),.003,.3)*.5
    return memo(('pn',m,d),f)
def koto(m,d=1.6):
    def f():
        p=int(SR/hz(m));b=rs.uniform(-1,1,p);o=np.empty(int(d*SR))
        for i in range(0,len(o),p):
            k=min(p,len(o)-i);o[i:i+k]=b[:k];b=.996*(.5*b+.5*np.roll(b,1))
        return o*env(len(o),.001,.2)
    return memo(('k',m,d),f)
def taiko(p=1): 
    t=T(.9);return np.tanh((np.sin(2*np.pi*(62*t+9*(1-np.exp(-t*22))*p))*np.exp(-t*5.5)*1.5+filt(noise(.9),150,900)*np.exp(-t*26)*.7)*1.5)
def kick(): t=T(.35);return np.tanh(np.sin(2*np.pi*(46*t+5.2*(1-np.exp(-t*34))))*np.exp(-t*8)*2.2+noise(.35)*np.exp(-t*220)*.4)
def snare(): t=T(.32);return np.tanh(filt(noise(.32),900,9000)*np.exp(-t*15)*1.1+np.sin(2*np.pi*190*t)*np.exp(-t*24)*.9)
def hat(d=.05): t=T(d);return filt(noise(d),7500,None)*np.exp(-t*70)
def crash(): t=T(2.6);return filt(noise(2.6),3200,None)*np.exp(-t*1.7)*.6
TK=[taiko(p) for p in(1,1.35,.8)];KK,SN,CR=kick(),snare(),crash();HH=[hat() for _ in range(4)]
BAR=1.6;S8=.2;S16=.1
PROG=[(38,[62,65,69]),(34,[58,62,65]),(41,[60,65,69]),(36,[60,64,67])]           # Dm Bb F C
PRG2=[(38,[62,65,69]),(34,[62,65,70]),(43,[62,67,70]),(45,[61,64,69])]           # Dm Bb Gm A
MEL=[(0,2,74),(2,1,77),(3,1,76),(4,3,74),(7,1,72),(8,2,72),(10,1,74),(11,1,77),(12,4,79),(16,2,81),(18,1,79),(19,1,77),(20,3,79),(23,1,77),(24,2,76),(26,2,72),(28,4,74)] # in 8ths over 4 bars
def drums(t0,t1,lvl=1,half=False,fill=None):
    t=t0;i=0
    while t<t1-1e-3:
        s=i%16
        if half:
            if s in(0,10):put(DRM,KK,t,.8*lvl)
            if s==8:put(DRM,SN,t,.7*lvl,0,.35);put(DRM,TK[2],t,.6*lvl,0,.3)
            if s in(0,3,6,11,14):put(DRM,TK[s%3],t,.5*lvl,(-1)**s*.3,.3)
        else:
            if s in(0,3,6,8,11):put(DRM,KK,t,.75*lvl)
            if s in(4,12):put(DRM,SN,t,.7*lvl,.05,.2)
            if s%2==0:put(DRM,HH[(s//2)%4],t,.35*lvl,.3)
            if s in(0,2,3,6,8,10,11,14,15):put(DRM,TK[(s*7)%3],t,(.55 if s%8==0 else .3)*lvl,-.4 if s%4 else .3,.25)
        t+=S16;i+=1
def section(t0,t1,prog,lvl=1,mel=0,ch=0,br=1,bs=1,st=1,trans=0,barsper=1):
    b=0;t=t0
    while t<t1-1e-3:
        root,ch3=prog[(b//barsper)%4];root+=trans;L=min(BAR,t1-t)
        for k in range(16):
            tt=t+k*S16
            if tt>=t1-1e-3:break
            if bs:put(MUS,bass(root+(12 if k%8 in(3,6) else 0)),tt,.42*lvl*bs)
            if st:n=[0,1,2,1,0,2,1,2][k%8];put(MUS,stac(ch3[n]+trans+(12 if k%4==0 else 0)),tt,.5*lvl*st*(1.25 if k%4==0 else .8),.35 if k%2 else -.35,.22)
        if br:
            for m in[root+12,root+19,ch3[0]+trans]:put(MUS,brass(m,round(L,3)),t,.2*lvl*br,0,.3)
        if ch:
            for m in ch3:put(MUS,choir(m+trans,round(L+.25,3)),t,.42*lvl*ch,0,.6)
        t+=BAR;b+=1
    if mel:
        c=t0
        while c<t1-1e-3:
            for s,d,m in MEL:
                tt=c+s*S8
                if tt<t1-.05:put(MUS,lead(m+trans,round(d*S8*.97,3)),tt,.27*mel*lvl,.05,.4);put(MUS,choir(m+trans,round(d*S8+.1,3)),tt,.3*mel*lvl,-.1,.5)
            c+=BAR*4
def drone(m,t0,t1,g=.35):
    d=round(t1-t0,3)
    for k in(0,7,12):put(MUS,pad(m+k,d),t0,g*(1 if k!=7 else .6),0,.4)
def riser(t0,t1,g=.5):
    d=t1-t0;x=sweepf(noise(d),300,7000,.8)*np.linspace(0,1,int(d*SR))**2;put(MUS,x,t0,g,0,.4);t=T(d);put(MUS,np.sin(2*np.pi*np.cumsum(110*2**(2*(t/d)**1.5))/SR)*(t/d)**2,t0,.12*g,0,.4)
# ---- score
s=cut
drone(38,0,s['S07'],.42)
for i,(t,m) in enumerate([(1.2,74),(1.6,69),(2.4,77),(4.0,76),(4.4,72),(5.2,69),(6.4,74),(7.2,81),(8.0,79),(8.8,77),(9.6,76),(10.4,74),(11.2,70),(12.0,69)]):put(MUS,koto(m),t,.5,(-1)**i*.4,.7)
for t in(0.2,4,6.4,8.8,10.4,12,12.8,13.2,13.6):put(DRM,TK[0],t,.8,0,.6)
for m in(62,65,69):put(MUS,choir(m,4.0),6.4,.3,0,.8);put(MUS,choir(m-4 if m!=62 else 58,3.4),10.4,.35,0,.8)
riser(11.6,s['S07'],.8)
for m in(38,50,57,62,65):put(MUS,brass(m,.75),s['S07'],.25,0,.5)
for m in(38,45,50,57,62,65,69,74):put(MUS,brass(m,1.2),s['S07']+.8,.27,0,.6)
put(DRM,CR,s['S07']+.8,.7,0,.4);put(DRM,TK[1],s['S07']+.8,1.2,0,.5)
a,b=s['S08'],s['S12'];section(a,b,PROG,.95,0,.5);drums(a,b,.95);put(DRM,CR,a,.7)
a,b=s['S12'],s['S17'];section(a,b,PROG,1,.9,.4);drums(a,b,1);put(DRM,CR,a,.6)
a,b=s['S17'],s['S18']+.62;section(a,b,PRG2,1.05,0,1,1.1);drums(a,b,1);riser(a+.6,b,.6)
a,b=s['S18']+.75,s['S20'];section(a,b,PRG2,.85,0,.9,1.2,.5,.5);drums(a,b,.8,True);put(DRM,CR,a,.9)
a,b=s['S20'],s['S23'];drone(38,a,b,.4);
for i,t in enumerate(np.arange(a+.4,b-.2,.8)):put(DRM,TK[i%3],t,.55+.05*i,0,.5)
for i,(t,m) in enumerate([(.8,69),(1.6,70),(2.4,69),(4,74),(4.8,72)]):put(MUS,koto(m),a+t,.45,0,.8)
riser(s['S22']+.4,b,.6)
a,b=s['S23'],s['S26'];section(a,b,PRG2,1,.0,.6,1,1.1,1.1);drums(a,b,1.05);put(DRM,CR,a,.8)
a,b=s['S26'],s['S29']+.38;section(a,b,PROG,1,1,.5,1,1,1,3);drums(a,b,1.05);put(DRM,CR,a,.8)
a,b=s['S30']+.3,s['S32'];drone(38,a,b,.4);section(a+1.0,b,PRG2,.7,0,1,1.2,.4,0,0);riser(s['S31'],b,.7)
a,b=s['S32'],s['S33'];section(a,b,PRG2,.85,0,1.2,1.3,.4,.4,0);drums(a,b,.8,True);put(DRM,CR,a,.8)
a,b=s['S33'],s['S34'];drone(38,a,b,.4)
for i,(t,m) in enumerate([(.2,69),(.8,72),(1.4,74),(2.0,77),(2.4,76)]):put(MUS,piano(m),a+t,.5,0,.8)
t0=s['S34']+.77;put(MUS,choir(81,1.4),t0,.4,0,1);riser(t0,s['S35']+.52,.9)
a,b=s['S35']+.53,s['S37']+1.9
for m in(38,45,50,57,62,66,69,74,78):put(MUS,brass(m,1.4),a,.24,0,.7)
put(DRM,CR,a,1.1,0,.4);section(a,b,PROG,1.05,1.15,1,1.2,1,1,5);drums(a,b,1.05)
a,b=s['S38'],s['S42'];section(a,b,PROG,1.1,1.2,1.1,1.2,1,1.1,7);drums(a,b,1.1);put(DRM,CR,a,1)
a,b=s['S42'],s['S43'];
for m in(41,48,53,57,60,65,69,72):put(MUS,brass(m,2.8),a,.2,0,.8);put(MUS,choir(m+12,3.1),a,.2,0,1)
a,b=s['S43'],s['S44']+.3;section(a,b,PRG2,1,0,1,1.2,1.1,1.1,0);drums(a,b,1.05);riser(a+.8,b,.7)
t0=s['S44']+.35;x=T(1.8);put(MUS,np.sin(2*np.pi*1760*x)*np.exp(-x*1.2)*.12,t0,1,0,.6);put(MUS,choir(74,1.8),t0,.25,0,1)
a=s['S45']+.4;drone(38,a,s['S46']+.6,.35)
# dawn (D major)
a=s['S46'];DW=[(50,[62,66,69]),(47,[59,62,66]),(43,[59,62,67]),(45,[57,61,64])]
for i in range(9):
    r,c3=DW[i%4];t=a+i*BAR
    if t>118.4:break
    if t>116.5:r,c3=DW[0]
    for m in[r]+c3:put(MUS,pad(m,2.3),t-.2,.27,0,.6)
    for k,n in enumerate([0,1,2,1]):put(MUS,piano(c3[n]+12),t+k*.4,.33,(k-1.5)*.2,.6)
    put(MUS,piano(r-12),t,.4,0,.4)
    if i>=3:
        for m in c3:put(MUS,choir(m,1.9),t,.2,0,1)
for t,m in[(0,81),(.8,78),(1.6,74),(2.4,78),(3.2,79),(4,78),(4.8,76),(6.4,81),(7.2,83),(8,81),(8.8,78),(9.6,79),(10.4,78),(11.2,74)]:put(MUS,piano(m,3),a+t,.6,.1,.8)
# ---- sfx
def whoosh(d=.35,f0=500,f1=3500,g=1): n=int(d*SR);e=np.sin(np.pi*np.linspace(0,1,n)**1.4)**2;return sweepf(noise(d),f0,f1,.9)*e*2.2*g
def thump(p,d=.6): t=T(d);return np.tanh((np.sin(2*np.pi*(48*t+(5+3*p)*(1-np.exp(-t*30))))*np.exp(-t*(9/p**.5))*2.4+filt(noise(d),300,3200)*np.exp(-t*30)*1.6+filt(noise(d),2500,None)*np.exp(-t*85)*1.4)*(1+p*.4))
def boom(p,d=2.6): t=T(d);return np.tanh((np.sin(2*np.pi*(34*t+7*(1-np.exp(-t*14))))*np.exp(-t*2.2)*2+filt(noise(d),None,420)*np.exp(-t*2.6)*3.2+filt(noise(d),500,4000)*np.exp(-t*9)*1.1)*(1+.35*p))
def metal(p,d=1.5):
    t=T(d);f=rs.uniform(1500,2100);y=sum(np.sin(2*np.pi*f*r*t+rs.rand()*6)*np.exp(-t*(4+2.5*i))/(1+.25*i) for i,r in enumerate((1,1.47,1.93,2.56,3.17,4.2)));return y*.33+filt(noise(d),3000,None)*np.exp(-t*60)*1.6
def crackle(d,dens=60):
    n=int(d*SR);y=np.zeros(n)
    for _ in range(int(d*dens)):
        i=rs.randint(0,max(1,n-900));L=rs.randint(120,900);y[i:i+L]+=rs.randn(L)*np.exp(-np.arange(L)/L*5)*rs.rand()
    return filt(y,1200,None)
def thunder(d=2.6): t=T(d);return np.tanh(filt(noise(d),None,900)*np.exp(-t*2)*3+filt(noise(d),1500,None)*np.exp(-t*14)*2.5+crackle(d,30)*np.exp(-t*3))
def loop(d,kind):
    t=T(d);e=env(len(t),min(.12,d*.2),min(.4,d*.3))
    if kind=='aura':return (filt(noise(d),200,1400)*(1+.5*np.sin(2*np.pi*13*t))+np.tanh(np.sin(2*np.pi*70*t)*3)*.35+crackle(d,45)*.8)*e
    if kind=='beam':return np.tanh(filt(noise(d),150,2600)*1.8*(1+.3*np.sin(2*np.pi*23*t))+filt(saw(82,d,.4,5).mean(0),None,2400)*1.6+np.sin(2*np.pi*41*t)*.9+crackle(d,60)*.6)*e
    if kind=='rumble':return np.tanh(filt(noise(d),None,150)*7)*e
    if kind=='wind':return sweepf(noise(d),500,800,.8)*(.6+.4*np.sin(2*np.pi*.23*t))*e
    if kind=='skid':return filt(noise(d),600,3800)*(1+.6*np.sin(2*np.pi*31*t))*np.linspace(1,0,len(t))**1.3*e
    if kind=='grind':return (filt(noise(d),2600,7000)*(1+.7*np.sign(np.sin(2*np.pi*17*t)))+.5*np.sin(2*np.pi*(2300+90*np.sin(2*np.pi*9*t))*t))*e*.7
def charge(d):t=T(d);k=t/d;return (np.sin(2*np.pi*np.cumsum(90*2**(3.2*k))/SR)*.5+filt(saw(110,d,.3,4).mean(0)*k,None,3000)+crackle(d,70)*k)*k**.8*env(len(t),.02,.05)
def heart():t=T(.7);b=lambda o:np.where(t>o,np.sin(2*np.pi*(44*(t-o)+3*(1-np.exp(-(t-o)*30))))*np.exp(-np.clip(t-o,0,9)*12),0);return np.tanh((b(0)+.75*b(.22))*2.4)
def gleam():t=T(1.6);return sum(np.sin(2*np.pi*f*t)*np.exp(-t*3.2) for f in(2637,3951,5274))*.22*env(len(t),.02,.2)
for i,e in enumerate(EV):
    k,t,p,d=e['k'],e['t'],e['pw'],e.get('d') or 1;pan=((i*37)%11-5)/14
    if k=='cut':continue
    if k in('jab','hit'):put(SFX,thump(.7*max(.5,p),.35),t-.01,.55,pan,.12)
    elif k=='heavy':put(SFX,thump(1.6),t-.01,.95,0,.25);put(SFX,boom(.6,1.2),t,.45,0,.2)
    elif k=='mega':put(SFX,thump(2.2,.8),t-.01,1.05,0,.3);put(SFX,boom(p*.6,3),t,.85,0,.35);put(SFX,crackle(.8,60),t,.5)
    elif k in('boom','crash','thud'):put(SFX,boom(p*.5,2.4 if k!='thud' else 1),t,.75 if k!='thud' else .5,pan,.3);put(SFX,crackle(1.6 if k=='crash' else .8,50)*np.exp(-T(1.6 if k=='crash' else .8)*1.6),t+.05,.8,pan,.2)
    elif k=='explode':
        put(SFX,boom(2,5),t,1.25,0,.5);x=noise(5.5);put(SFX,np.tanh(filt(x,None,500)*3)*np.exp(-T(5.5)*.75),t,.9,0,.4)
    elif k=='clash':put(SFX,metal(p),t-.01,.5+.12*min(p,2),pan,.4);put(SFX,thump(.8,.3),t,.4)
    elif k=='shatter':
        put(SFX,boom(1.2,2),t,.8,0,.3)
        for _ in range(22):q=T(.5);put(SFX,np.sin(2*np.pi*rs.uniform(2500,7500)*q)*np.exp(-q*rs.uniform(9,25)),t+rs.rand()**2*.8,.16,rs.uniform(-.8,.8),.5)
    elif k=='beamfire':put(SFX,boom(1.5,2.4),t,.9,0,.3);put(SFX,whoosh(.8,300,6000),t-.1,.8)
    elif k=='whoosh':put(SFX,whoosh(.26,600,3800),t-.08,.42*p,pan)
    elif k in('dash','zip','slashwave'):put(SFX,whoosh(.5 if k!='zip' else .2,900 if k!='dash' else 300,4800),t-.03,(.6 if k!='zip' else .5)*p,pan,.15); (k=='slashwave') and put(SFX,metal(.6,.7),t,.2,pan,.4)
    elif k=='whooshlow':put(SFX,whoosh(2.2,120,900),t,.6,0,.4)
    elif k=='cloth':put(SFX,whoosh(.22,400,1500),t,.35,pan)
    elif k=='step':put(SFX,filt(thump(.5,.16),None,1800),t,.3*p,pan*.6,.25)
    elif k=='gleam':put(SFX,gleam(),t,.7*p,0,.7)
    elif k=='bell':q=T(3);put(SFX,sum(np.sin(2*np.pi*f*q)*np.exp(-q*r) for f,r in((523,1),(1046,1.4),(1570,2),(2793,3)))*.25,t,1,0,.8)
    elif k=='blade':put(SFX,metal(1,1.8),t,.45,0,.6);put(SFX,whoosh(.5,900,6000),t-.05,.6);put(SFX,crackle(.6,80),t,.5)
    elif k=='thunder':put(SFX,thunder(),t,.8*min(p,1.4),pan,.35)
    elif k=='slam':put(SFX,boom(1.6,2.6),t,.95,0,.4);put(SFX,metal(1),t,.2,0,.6)
    elif k=='heart':put(SFX,heart(),t,1.0*p)
    elif k=='rise':riser(t,t+d,.5*p)
    elif k=='charge':put(SFX,charge(d),t,.4*p,0,.2)
    elif k=='slowmo':q=T(1);put(SFX,np.sin(2*np.pi*np.cumsum(220*np.exp(-q*2.2))/SR)*np.exp(-q*2),t,.5,0,.4)
    elif k in('aura','beam','rumble','wind','skid','grind'):put(SFX,loop(d,k),t,{'aura':.3,'beam':.42,'rumble':.5,'wind':.35,'skid':.4,'grind':.32}[k]*p,0,.12)
# ---- mix
L=int(2.4*SR);tt=np.arange(L)/SR;ir=np.stack([filt(rs.randn(L),180,6500) for _ in(0,1)])*np.exp(-tt*2.6)*np.clip(tt*60,0,1);ir/=np.sqrt((ir**2).sum(1,keepdims=True))
wet=np.stack([fftconvolve(REV[c],ir[c])[:REV.shape[1]] for c in(0,1)])
# duck music under big impacts, and mute it for the frozen counter-punch
duck=np.ones(N+SR*6)
for e in EV:
    if e['k'] in('mega','explode','slam','crash','beamfire','shatter','thunder'):
        i=int(e['t']*SR);n=int(.5*SR);duck[i:i+n]=np.minimum(duck[i:i+n],.45+.55*np.linspace(0,1,n)**.7)
i0,i1=int((s['S44']+.34)*SR),int((s['S44']+2.1)*SR);DRM[:,i0:i1]*=.15
k=np.convolve(np.abs(DRM).mean(0)[::48],np.ones(60)/60,'same');k=np.repeat(k,48)[:MUS.shape[1]];sc=1/(1+.9*k/max(k.max(),1e-6)*2)
mix=MUS*.78*sc*duck+DRM*.62*duck+SFX*.8+wet*.42*duck
mix=filt(mix,28,None)[:,:N];mix/=np.percentile(np.abs(mix),99.7)*1.02;mix=np.tanh(mix*.95)
f=int(1.2*SR);mix[:,-f:]*=np.linspace(1,0,f)**1.2;mix*=.93/np.abs(mix).max()
import wave
w=wave.open(sys.argv[2],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix.T*32767).astype('<i2').tobytes());w.close()
r=lambda a,b:round(20*np.log10(np.sqrt((mix[:,int(a*SR):int(b*SR)]**2).mean())+1e-9),1)
print('rms dB per 5s',[r(i,i+5) for i in range(0,120,5)])
