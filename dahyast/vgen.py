# tahap 2: gambar kunci + prompt -> gerakan. vgen.py nama... (melewati yang sudah ada)
import torch, json, sys, os, time, cv2, numpy as np
from safetensors import safe_open
S=os.path.dirname(os.path.abspath(__file__))+'/'; torch.set_num_threads(4)
from diffusers import WanTransformer3DModel
from accelerate import init_empty_weights
import tae
def model():
    t=time.time(); f=safe_open(S+'models/wan/t5b_bf16.safetensors','pt'); sd={k:f.get_tensor(k) for k in f.keys()}
    with init_empty_weights(): m=WanTransformer3DModel(**{k:v for k,v in json.load(open(S+'models/wan/transformer/config.json')).items() if k[0]!='_'})
    r=m.load_state_dict(sd,strict=False,assign=True); print('model',round(time.time()-t),'dtk; kurang',[k for k in r.missing_keys][:5],'lebih',r.unexpected_keys[:5],flush=True)
    return m.eval()
SH=5.
def sig(s): return SH*s/(1+(SH-1)*s)
@torch.inference_mode()
def run(m,n,j):
    t0=time.time(); z0=torch.load(S+f'emb/{n}.i.pt') if not j.get('t2v') else None; e=torch.load(S+f'emb/{n}.t.pt'); F=(j.get('f',49)-1)//4+1; _,c,_,h,w=(1,48,1,30,52) if z0 is None else z0.shape
    g=torch.Generator().manual_seed(j.get('s',1)); x=torch.randn(1,c,F,h,w,generator=g); mk=torch.ones(1,1,F,h,w)
    if z0 is None: z0=torch.zeros(1,c,1,h,w)
    else: mk[:,:,0]=0
    ss=[sig(q) for q in j.get('st',(1.,.75,.5,.25))]
    for i,s in enumerate(ss):
        x=(1-mk)*z0+mk*x; ts=(mk[0,0,:,::2,::2]*s*1000).flatten()[None]; t1=time.time()
        v=m(hidden_states=x.bfloat16(),timestep=ts,encoder_hidden_states=e,return_dict=False)[0].float(); x0=x-s*v; x=x0 if i==len(ss)-1 else (1-ss[i+1])*x0+ss[i+1]*torch.randn(x.shape,generator=g)
        if os.environ.get('V'): print(n,'langkah',i,round(time.time()-t1),'dtk',flush=True)
    x=(1-mk)*z0+mk*x; torch.save(x.half(),S+f'lat/{n}.pt'); return x,time.time()-t0
def warna(f,n):
    if not os.path.exists(S+f'kf/{n}.png'): return np.clip(f.astype(np.float32)*1.2-23,0,255).astype(np.uint8)
    # decoder kecil pucat: samakan warna ke gambar kunci
    a=cv2.imread(S+f'kf/{n}.png'); h,w=a.shape[:2]; H,W=f.shape[1:3]; k=max(W/w,H/h); a=cv2.resize(a,(round(w*k),round(h*k)),interpolation=cv2.INTER_AREA); y,x=(a.shape[0]-H)//2,(a.shape[1]-W)//2; a=a[y:y+H,x:x+W]; o=np.empty_like(f)
    for c in range(3): g,b=np.polyfit(f[0,...,c].ravel()[::5].astype(float),a[...,c].ravel()[::5].astype(float),1); o[...,c]=np.clip(np.arange(256)*g+b,0,255).astype(np.uint8)[f[...,c]]
    return o
def save(d,n,x,st):
    t=time.time(); m,s=st; fr=warna(d(x*s+m),n); p=S+f'vid/{n}.mp4'
    import subprocess; q=subprocess.Popen(f'ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s {fr.shape[2]}x{fr.shape[1]} -r 24 -i - -c:v libx264 -crf 12 -preset fast -pix_fmt yuv444p {p}.tmp.mp4'.split(),stdin=subprocess.PIPE); q.communicate(fr.tobytes()); os.replace(p+'.tmp.mp4',p); return fr.shape[0],time.time()-t
if __name__=='__main__':
    m=None; st=torch.load(S+'emb/_stat.pt'); d=tae.load(S+'models/wan/taew2_2.safetensors')
    while 1:
        J=json.load(open(S+'vjobs.json')); todo=[n for n in (sys.argv[1:] or J) if n[0]!='_' and not os.path.exists(S+f'vid/{n}.mp4') and all(os.path.exists(S+f'emb/{n}.{k}.pt') for k in ('t' if J[n].get('t2v') else 'it'))]
        if not todo: break
        m=m or model(); n=todo[0]; x,a=run(m,n,J[n]); f,b=save(d,n,x,st); print(f'{n}: {f} frame, gerak {a:.0f} dtk, decode {b:.0f} dtk',flush=True)
