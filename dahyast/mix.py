import numpy as np,soundfile as sf,subprocess,sys
from pedalboard import *
from scipy.ndimage import uniform_filter1d,maximum_filter1d
from timeline import *
import sfx
S='/tmp/claude-0/s/514508536923/scratchpad/audio/'; SR=44100; NN=int(TOTAL*SR)
def rd(p):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).T; return x.copy()
def add(b,x,t,g=1.,pan=0.):
    a=int(t*SR)
    if a>=b.shape[1]: return
    x=x[:,:b.shape[1]-a]; b[0,a:a+x.shape[1]]+=x[0]*g*min(1,1-pan); b[1,a:a+x.shape[1]]+=x[1]*g*min(1,1+pan)
def fit(x): return np.pad(x[:,:NN],((0,0),(0,max(0,NN-x.shape[1])))).astype(np.float32)
vo=np.zeros((2,NN),np.float32); fxb=vo.copy(); env={}
for n,d,v,e in TL:
    for t,f,s,w in v:
        x=rd(S+f+('.mp3' if w==G else '.wav')); r=np.sqrt(np.mean(x[np.abs(x)>.02]**2)); x*=.16/r
        if w==G:
            big=f=='g_breaker'; x=Pedalboard([HighpassFilter(80),PeakFilter(180,2.5,.8),PeakFilter(3200,2.5,.9),Compressor(-20,3),Reverb(.75 if big else .55,wet_level=.3 if big else .1,dry_level=.95)])(np.pad(x,((0,0),(0,SR))),SR)
        add(vo,x,ST[n]+t,{G:1.12,D:1.3,M:1.15}[w]*(.55 if f=='s_haha2' else 1.25 if f=='s_akhir' else .8 if f in('s_haha','s_scream') else 1.),-.12 if f in('s_manusia','s_belum') else .12 if f in ('s_mati','s_akhir') else 0)
    for i,(t,k,g) in enumerate(e):
        key=(k,i%5+1); 
        if key not in env: env[key]=sfx.F[k](i%5+1)
        L=dict(wind=.3,rumble=.45,drone=.42,ping=.3,heart=.8,riser=.42,riser1=.4,suck=.5,zap=.34,sting=.42,boom=.72,mega=1.,punch=.8,slash=.5,unsheath=.4,glass=.5,crack=.55,thunder=.55,roar=.62,step=.55,hit=.62,whoosh=.42,gate=.5).get(k,.5)
        add(fxb,env[key],ST[n]+t,g*L,((i%3)-1)*.25 if k in('slash','unsheath','zap','whoosh','glass') else 0)
o=Pedalboard([HighpassFilter(28),LowShelfFilter(110,2),HighShelfFilter(5000,2.5),Reverb(.85,wet_level=.22,dry_level=.85,width=1),Compressor(-20,2.5,8,160)])(fit(rd(S+'orch.wav')),SR)
b=Pedalboard([HighpassFilter(30),PeakFilter(90,2,.8),HighShelfFilter(4500,2),Reverb(.5,wet_level=.1,dry_level=.95),Compressor(-18,3,5,120)])(fit(rd(S+'band.wav')),SR)
def lv(x): return x/np.sqrt(np.mean(x[:,int(ST['dash']*SR):int(ST['kneel']*SR)]**2))
mu=lv(o)*.105+lv(b)*.085
e=maximum_filter1d(np.abs(vo).max(0)[::64],int(.25*SR/64)); e=uniform_filter1d(e,int(.12*SR/64)); e=np.repeat(e,64)[:NN]; e=np.pad(e,(0,NN-len(e)))
mu*=(1-.66*np.clip(e/.16,0,1)); fxb*=(1-.5*np.clip(e/.16,0,1))
au=np.ones(NN); tt=np.arange(NN)/SR
def mute(a,b,f=.04):
    global au; au*=1-np.clip((tt-a)/f,0,1)*np.clip((b-tt)/f+1,0,1)
k=ST['kaboom']; mute(k+.12,k+.68); dk=ST['dark']; bl=ST['black']
m2=np.ones(NN); m2*=1-np.clip((tt-dk-.02)/.05,0,1)*(tt<ST['apa']-.1); m2*=1-np.clip((tt-bl)/.03,0,1)*(tt<ST['tbc'])
mu*=au*m2; fxb*=au
q=1-np.clip((tt-dk-.02)/.05,0,1)*(tt<dk+6.9); fxb*=q; vo*=q          # hening total
y=mu+fxb+vo
fade=np.clip(tt/.5,0,1)*np.clip((TOTAL-tt)/.35,0,1); y=(y*fade).astype(np.float32)
y=Pedalboard([Compressor(-14,2,10,150),Gain(3),Limiter(-1.2,120)])(y,SR)
sf.write(S+'mix_raw.wav',y.T,SR); sf.write(S+'vo.wav',vo.T,SR)
subprocess.run(['ffmpeg','-v','error','-y','-i',S+'mix_raw.wav','-af','loudnorm=I=-15:TP=-1.2:LRA=14','-ar','48000',S+'mix.wav'],check=True)
print(subprocess.run(['ffmpeg','-hide_banner','-i',S+'mix.wav','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr[-420:])
