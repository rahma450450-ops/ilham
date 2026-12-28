import wave,subprocess,numpy as np,soundfile as sf,warnings; warnings.filterwarnings('ignore')
from piper_tts import PiperVoice, SynthesisConfig
from pedalboard import *
S='/tmp/claude-0/s/514508536923/scratchpad/audio/'; SR=44100
V=PiperVoice.load(S+'../models/piper/id/id_ID/news_tts/medium/id_ID-news_tts-medium.onnx')
def tts(t,ls):
    with wave.open(S+'_a.wav','wb') as w: V.synthesize_wav(t,w,syn_config=SynthesisConfig(length_scale=ls,noise_scale=.7,noise_w_scale=.6))
def rb(inp,semi,formant,tempo=1.):
    subprocess.run(['rubberband','-q','-3','-p',str(semi),'-T',str(tempo)]+(['-F'] if formant else [])+[S+inp,S+'_b.wav'],check=True)
    x,sr=sf.read(S+'_b.wav'); x=x if x.ndim==1 else x.mean(1)
    return Resample(SR)(x.astype(np.float32)[None],sr)[0] if False else np.interp(np.arange(int(len(x)*SR/sr))*sr/SR,np.arange(len(x)),x).astype(np.float32)
def trim(x,th=.01):
    i=np.where(np.abs(x)>th)[0]; return x[max(0,i[0]-400):i[-1]+2000] if len(i) else x
def mix(ls):
    n=max(len(a) for a,_ in ls); y=np.zeros(n,np.float32)
    for a,g in ls: y[:len(a)]+=a*g
    return y
def demon(name,text,ls=1.15,base=-9,sub=-17,dist=14,sub_g=.42,size=.5,wet=.13,cl=.7,gr=.16):
    tts(text,ls); a=trim(rb('_a.wav',base,False)); b=rb('_a.wav',sub,False); c=rb('_a.wav',base+.35,True)
    b=trim(b)
    a=a/np.abs(a).max(); b=b/np.abs(b).max(); c=trim(c); c=c/np.abs(c).max()
    dry=mix([(a,.7),(c,cl)]); d=Pedalboard([HighpassFilter(70),Distortion(dist),LowpassFilter(5200)])(dry,SR); d/=np.abs(d).max()
    t=np.arange(len(d))/SR; d=d*(1-gr*(np.sin(2*np.pi*31*t)>0))   # growl
    y=mix([(dry/np.abs(dry).max(),.75),(d,.36),(b,sub_g)])
    y=np.concatenate([y,np.zeros(int(SR*.9),np.float32)])
    y=Pedalboard([PeakFilter(2600,5,.8),Compressor(-18,4),Reverb(size,wet_level=wet,dry_level=.85),Limiter(-1)])(y,SR); y/=np.abs(y).max()/.95
    sf.write(S+name+'.wav',y,SR); print(name,round((len(y)-SR*.9)/SR,2),flush=True)
import sys
L=dict(
s_manusia=('Manusia!',1.7,-7,-15),
s_wilayah=('Kau berani, memasuki wilayah, Raja Dimensi?',1.25,-9,-16,8),
s_mati=('Mati!',1.7,-5,-14,14),
s_exec=('Dimensyenel, eksekyusyen!',1.25,-8,-16,16),
s_hm=('Hah?',1.8,-9,-16,8),
s_haha=('Ha! ha! ha! ha! ha! ha! ha! ha!',.95,-7,-15,14),
s_haha2=('Ha! ha! ha! ha! ha! ha! ha!',1.05,-4,-12,18),
s_belum=('Kau belum memahami siapa aku!',1.15,-7,-15,12),
s_penguasa=('Aku adalah penguasa, ribuan dimensi!',1.2,-9,-16,8),
s_akhir=('Aku adalah akhir, dari semua makhluk!',1.3,-6,-15,7),
s_king=('Dimensyenel king! Fainal, samurai!',1.3,-6,-14,7),
s_apa=('Aa... apa ini?!',1.35,-6,-14,10),
s_scream=('Aaaaaaaaaaah!',3.6,-4,-13,22),
m_garron=('Garron, Ti.',1.9,-5,-17,2),
m_sentuh=('Kau baru saja menghancurkan sesuatu, yang seharusnya tidak pernah kau sentuh.',1.35,-5,-17,2))
K=dict(s_haha=dict(wet=.28),s_haha2=dict(wet=.28),s_scream=dict(wet=.32),m_garron=dict(size=.92,wet=.4,sub_g=.6,gr=0.),m_sentuh=dict(size=.92,wet=.32,sub_g=.6,gr=0.))
for n in (sys.argv[1:] or L): demon(n,*L[n],**K.get(n,{}))
