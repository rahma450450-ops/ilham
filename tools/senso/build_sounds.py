"""Potong rekaman Freesound (CC0) jadi SFX senso. Pakai: build_sounds.py <folder mp3>"""
import subprocess,sys,os,json,numpy as np
from scipy.signal import butter,sosfiltfilt,resample_poly
S=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__)); RP=f'{H}/../../addon/Senso_RP'; O=f'{RP}/sounds/senso'; os.makedirs(O,exist_ok=True); SR=44100; C={}
def load(i,a,b):
    if i not in C: C[i]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{S}/{i}.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
    return C[i][int(a*SR):int(b*SR)].copy()
def filt(x,lo=None,hi=None):
    if lo: x=sosfiltfilt(butter(2,lo,'high',fs=SR,output='sos'),x)
    if hi: x=sosfiltfilt(butter(2,hi,'low',fs=SR,output='sos'),x)
    return x
rms=lambda x:np.sqrt((x**2).mean()+1e-12)
def norm(x,t,pk=.92): x=x*(t/rms(x)); return np.tanh(x/pk)*pk
def fade(x,a,b): x=x.copy(); na,nb=int(a*SR),int(b*SR); x[:na]*=np.sin(np.linspace(0,np.pi/2,na)); x[-nb:]*=np.cos(np.linspace(0,np.pi/2,nb)); return x
def calm(i,a,b,L):
    x=load(i,a,b); n=int(L*SR); best=None
    for k in range(0,len(x)-n,SR//10):
        y=x[k:k+n]; y=y[:len(y)//2205*2205].reshape(-1,2205); r=np.sqrt((y**2).mean(1)); s=r.std()/r.mean()
        if best is None or s<best[0]: best=(s,k)
    return x[best[1]:best[1]+n]
def level(x,win=.12): n=int(win*SR); e=np.sqrt(np.convolve(x**2,np.ones(n)/n,'same')+1e-9); return x*(e.mean()/e)**.6
X=.3; T=1.0
def loop(x): return fade(x[:int((T+X)*SR)],X,X)
def save(n,x): subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libvorbis','-q:a','5',f'{O}/{n}.ogg'],input=x.astype('<f4').tobytes(),check=True); print(f'{n}: {len(x)/SR:.2f}s rms={rms(x):.3f} puncak={abs(x).max():.2f}')
def add(a,b,at=0.): n=max(len(a),len(b)+int(at*SR)); y=np.zeros(n); y[:len(a)]+=a; k=int(at*SR); y[k:k+len(b)]+=b; return y
save('hidup',fade(norm(load('553197',1.38,4.9),.17),.02,.5)); save('tarik',fade(norm(load('553197',1.45,2.2),.12),.02,.2))
save('langsam',loop(norm(level(filt(calm('637359',2.6,7.3,1.4),60)),.13)))
save('gas',loop(norm(level(filt(calm('431742',1.5,11,1.4),60)),.17)))
for k,(a,b) in enumerate(((12,22),(22,30))): save(f'potong{k+1}',loop(norm(level(filt(calm('567244',a,b,1.4),60),.2),.20)))
save('mati',fade(norm(load('431742',12.4,14.5),.13),.05,.6))
save('retak1',fade(norm(filt(load('486263',7.7,10.9),60),.13),.03,.4)); save('retak2',fade(norm(filt(load('637912',2.0,5.4),90,9000),.11),.1,.6))
bum=filt(load('670300',5.95,7.7),None,900); bum=bum/rms(bum)
a=filt(load('486263',10.9,13.6),45); save('roboh1',fade(norm(add(a/rms(a),bum*.9,.12),.20),.02,.8))
b=filt(load('515313',3.45,6.9),45); save('roboh2',fade(norm(add(b/rms(b),bum*.8,.12),.18),.02,1.2))
sd=lambda f,mx,mn,v=1.,cat='player':{"category":cat,"min_distance":mn,"max_distance":mx,"sounds":[{"name":f"sounds/senso/{x}","volume":v,"load_on_low_memory":True} for x in f]}
json.dump({"format_version":"1.20.20","sound_definitions":{"ilham.senso.hidup":sd(['hidup'],48,6),"ilham.senso.tarik":sd(['tarik'],24,4),"ilham.senso.langsam":sd(['langsam'],40,7,.6),"ilham.senso.gas":sd(['gas'],64,8,.8),"ilham.senso.potong":sd(['potong1','potong2'],72,8,.95),"ilham.senso.mati":sd(['mati'],40,6,.8),
 "ilham.pohon.retak":sd(['retak1','retak2'],56,10,1.,'block'),"ilham.pohon.roboh":sd(['roboh1','roboh2'],96,14,1.,'block')}},open(f'{RP}/sounds/sound_definitions.json','w'),indent=1)
