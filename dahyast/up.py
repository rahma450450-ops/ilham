import torch,torch.nn as nn,torch.nn.functional as F,cv2,numpy as np,time,sys
S='/tmp/claude-0/s/514508536923/scratchpad/'; torch.set_num_threads(4)
class RDB(nn.Module):
    def __init__(s,n=64,g=32):
        super().__init__(); [setattr(s,f'conv{i+1}',nn.Conv2d(n+i*g,g if i<4 else n,3,1,1)) for i in range(5)]
    def forward(s,x):
        f=[x]
        for i in range(4): f.append(F.leaky_relu(getattr(s,f'conv{i+1}')(torch.cat(f,1)),.2))
        return s.conv5(torch.cat(f,1))*.2+x
class RR(nn.Module):
    def __init__(s): super().__init__(); s.rdb1,s.rdb2,s.rdb3=RDB(),RDB(),RDB()
    def forward(s,x): return s.rdb3(s.rdb2(s.rdb1(x)))*.2+x
class Net(nn.Module):
    def __init__(s,nb=6):
        super().__init__(); c=lambda a,b:nn.Conv2d(a,b,3,1,1); s.conv_first=c(3,64); s.body=nn.Sequential(*[RR() for _ in range(nb)]); s.conv_body=c(64,64); s.conv_up1=c(64,64); s.conv_up2=c(64,64); s.conv_hr=c(64,64); s.conv_last=c(64,3)
    def forward(s,x):
        f=s.conv_first(x); f=f+s.conv_body(s.body(f)); l=lambda y:F.leaky_relu(y,.2); f=l(s.conv_up1(F.interpolate(f,scale_factor=2.))); f=l(s.conv_up2(F.interpolate(f,scale_factor=2.))); return s.conv_last(l(s.conv_hr(f)))
n=Net(); n.load_state_dict(torch.load(S+'models/resrgan_anime.pth',map_location='cpu',weights_only=True)['params_ema']); n=n.eval().to(memory_format=torch.channels_last)
@torch.no_grad()
def up(im,k=2,t=256,p=16):
    h,w=im.shape[:2]; o=np.zeros((h*k,w*k,3),np.uint8); P=cv2.copyMakeBorder(im,p,p+t,p,p+t,cv2.BORDER_REFLECT)
    for y in range(0,h,t):
        for x in range(0,w,t):
            q=torch.from_numpy(P[y:y+t+2*p,x:x+t+2*p,::-1].transpose(2,0,1)[None].astype(np.float32)/255)
            with torch.autocast('cpu',torch.bfloat16): r=n(q.contiguous(memory_format=torch.channels_last))
            r=(r.float().clamp(0,1)[0].numpy().transpose(1,2,0)[:,:,::-1]*255).round().astype(np.uint8)[p*4:-p*4,p*4:-p*4]; r=cv2.resize(r,(t*k,t*k),interpolation=cv2.INTER_AREA); a=o[y*k:(y+t)*k,x*k:(x+t)*k]; a[:]=r[:a.shape[0],:a.shape[1]]
    return o
if __name__=='__main__':
    for a in sys.argv[1:]:
        s,d=a.split(':'); T=time.time(); cv2.imwrite(S+d,up(cv2.imread(S+s))); print(d,round(time.time()-T,1),flush=True)
