"""Potong & olah rekaman Freesound menjadi SFX addon. Pakai: build_sounds.py <folder mp3 Freesound>"""
import subprocess,sys,os,json,numpy as np
from scipy.signal import butter,sosfiltfilt,resample_poly
S=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__)); RP=f'{H}/../addon/Excavator_RP'; O=f'{RP}/sounds/excavator'; os.makedirs(O,exist_ok=True); SR=44100
C={}
def load(i,a,b):
    if i not in C: C[i]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{S}/{i}.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
    return C[i][int(a*SR):int(b*SR)].copy()
def filt(x,lo=None,hi=None):
    if lo: x=sosfiltfilt(butter(2,lo,'high',fs=SR,output='sos'),x)
    if hi: x=sosfiltfilt(butter(2,hi,'low',fs=SR,output='sos'),x)
    return x
def pitch(x,r): return resample_poly(x,1000,int(1000*r))
def rms(x): return np.sqrt((x**2).mean()+1e-12)
def norm(x,t,pk=.92): x=x*(t/rms(x)); return np.tanh(x/pk)*pk
def fade(x,a,b):
    x=x.copy(); na,nb=int(a*SR),int(b*SR); x[:na]*=np.sin(np.linspace(0,np.pi/2,na)); x[-nb:]*=np.cos(np.linspace(0,np.pi/2,nb)); return x
def calm(i,a,b,L):
    """cari bagian paling rata (tanpa hentakan) sepanjang L detik"""
    x=load(i,a,b); n=int(L*SR); best=None
    for k in range(0,len(x)-n,SR//5):
        y=x[k:k+n].reshape(-1,1)[:n//2205*2205].reshape(-1,2205); r=np.sqrt((y**2).mean(1)); s=r.std()/r.mean()
        if best is None or s<best[0]: best=(s,k)
    return x[best[1]:best[1]+n]
def level(x,win=.12):
    n=int(win*SR); e=np.sqrt(np.convolve(x**2,np.ones(n)/n,'same')+1e-9); return x*(e.mean()/e)**.7
X=.35  # tumpang tindih antar putaran loop supaya tidak ada jeda / klik
def loop(x,T): return fade(x[:int((T+X)*SR)],X,X)
def save(n,x): 
    f=f'{O}/{n}.ogg'; subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libvorbis','-q:a','5',f],input=x.astype('<f4').tobytes(),check=True); print(f'{n}: {len(x)/SR:.2f}s rms={rms(x):.3f} peak={abs(x).max():.2f}')
def onsets(i,a,b,L,k,lo=500):
    """k hentakan paling kuat"""
    x=load(i,a,b); y=filt(x,lo); n=int(.05*SR); r=np.sqrt((y[:len(y)//n*n].reshape(-1,n)**2).mean(1)); o=np.diff(r,prepend=r[0]); out=[]
    for j in np.argsort(-o):
        if all(abs(j-q)*.05>L for q in out) and (j*.05+L)<(b-a): out.append(j)
        if len(out)==k: break
    return [x[max(0,j*n-int(.06*SR)):j*n+int(L*SR)] for j in out]
save('start',fade(norm(load(425623,.15,2.5),.16),.02,.4))
save('stop',fade(norm(load(425623,43.2,45.6),.13),.15,.6))
save('idle',loop(norm(level(filt(calm(425623,8,33,2.4),35)),.15),2.0))
w=level(filt(calm(92739,1,23,2.9),45)); i=pitch(calm(425623,8,33,3.4),1.28)[:len(w)]; w=w[:len(i)]
save('work',loop(norm(w/rms(w)*.75+i/rms(i)*.65,.19),2.0))
h=level(filt(calm(435981,2,8,1.4),180,7000)); save('hydraulic',loop(norm(h,.10),1.0))
tr=[filt(x,250,9000) for x in onsets(606943,1,26,1.38,2)+onsets(489793,28,88,1.38,1)]
for k,x in enumerate(tr): save(f'track{k+1}',loop(norm(level(x,.3),.11),1.0))
st=onsets(212039,.3,26,1.1,4,800); im=onsets(489793,30,88,1.1,4,900)
for k in range(4):
    a,b=st[k],im[k]; n=min(len(a),len(b)); x=filt(a[:n],120)/rms(a)*.9+filt(b[:n],90)/rms(b)*.55; save(f'dig{k+1}',fade(norm(x,.17),.01,.45))
for k,x in enumerate(onsets(212039,.3,26,1.7,2,800)): save(f'dump{k+1}',fade(norm(filt(pitch(x,.82),70),.17),.02,.7))
save('clank',fade(norm(filt(onsets(489793,30,88,.7,5,1500)[4],150),.17),.005,.4))
hn=load(637923,0,5.2); n=int(.05*SR); r=np.sqrt((hn[:len(hn)//n*n].reshape(-1,n)**2).mean(1)); j=int(np.argmax(r>r.max()*.35)); save('horn',fade(norm(hn[max(0,j*n-800):j*n+int(1.1*SR)],.22),.01,.25))
save('beep',fade(norm(load(878172,0,1.0),.12),.01,.05))
sd=lambda f,mx,mn,v=1.,pr=None,cat='neutral':{"category":cat,"min_distance":mn,"max_distance":mx,"sounds":[{"name":f"sounds/excavator/{x}","volume":v,**({"pitch":pr} if pr else {}),"load_on_low_memory":True} for x in f]}
json.dump({"format_version":"1.20.20","sound_definitions":{
 "ilham.excavator.start":sd(['start'],48,4),"ilham.excavator.stop":sd(['stop'],40,4),"ilham.excavator.idle":sd(['idle'],40,4,.75),"ilham.excavator.work":sd(['work'],56,5,.85),"ilham.excavator.hydraulic":sd(['hydraulic'],32,4,.55),
 "ilham.excavator.track":sd(['track1','track2','track3'],36,4,.6),"ilham.excavator.dig":sd(['dig1','dig2','dig3','dig4'],44,5),"ilham.excavator.dump":sd(['dump1','dump2'],44,5),"ilham.excavator.clank":sd(['clank'],44,5),"ilham.excavator.horn":sd(['horn'],72,6),"ilham.excavator.beep":sd(['beep'],40,4,.6)}},open(f'{RP}/sounds/sound_definitions.json','w'),indent=1)
