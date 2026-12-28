# decoder kecil untuk latent Wan2.2 (arsitektur TAEHV)
import torch, torch.nn as nn, torch.nn.functional as F
class Clamp(nn.Module):
    def forward(s,x): return torch.tanh(x/3)*3
class Mem(nn.Module):
    def __init__(s,n): super().__init__(); s.conv=nn.Sequential(nn.Conv2d(2*n,n,3,padding=1),nn.ReLU(),nn.Conv2d(n,n,3,padding=1),nn.ReLU(),nn.Conv2d(n,n,3,padding=1))
    def forward(s,x): p=torch.cat([torch.zeros_like(x[:1]),x[:-1]]); return F.relu(s.conv(torch.cat([x,p],1))+x)
class Grow(nn.Module):
    def __init__(s,n,k): super().__init__(); s.k=k; s.conv=nn.Conv2d(n,n*k,1,bias=False)
    def forward(s,x): n,c,h,w=x.shape; return s.conv(x).reshape(n*s.k,c,h,w)
def up(): return nn.Upsample(scale_factor=2)
class Dec(nn.Module):
    def __init__(s):
        super().__init__(); C=lambda a,b,bias=False: nn.Conv2d(a,b,3,padding=1,bias=bias)
        s.decoder=nn.Sequential(Clamp(),C(48,256,True),nn.ReLU(),Mem(256),Mem(256),Mem(256),up(),Grow(256,1),C(256,128),Mem(128),Mem(128),Mem(128),up(),Grow(128,2),C(128,64),Mem(64),Mem(64),Mem(64),up(),Grow(64,2),C(64,64),nn.ReLU(),C(64,12,True))
    def forward(s,z): # z: 1,48,T,h,w -> T',H,W,3 uint8 BGR
        x=F.pixel_shuffle(s.decoder(z[0].permute(1,0,2,3)),2)[3:]; return (x.clamp(0,1)*255).round().byte().permute(0,2,3,1).flip(-1).contiguous().numpy()
def load(p):
    from safetensors.torch import load_file
    d=Dec(); d.load_state_dict({k:v.float() for k,v in load_file(p).items() if k.startswith('decoder.')}); return d.eval()
