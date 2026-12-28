# tulis ulang bobot jadi bf16 berurutan (hemat RAM), nama gaya diffusers
import json,struct,torch
from safetensors import safe_open
from diffusers.loaders.single_file_utils import convert_wan_transformer_to_diffusers
f=safe_open('models/wan/turbo.safetensors','pt'); ks=list(f.keys())
nm=convert_wan_transformer_to_diffusers({k.replace('model.diffusion_model.',''):k for k in ks})
h={}; o=0
for n,k in nm.items(): s=f.get_slice(k).get_shape(); b=2; 
for n,k in nm.items():
    s=f.get_slice(k).get_shape(); b=2
    for q in s: b*=q
    h[n]={'dtype':'BF16','shape':list(s),'data_offsets':[o,o+b]}; o+=b
j=json.dumps(h).encode(); j+=b' '*((-len(j)-8)%4096)
with open('models/wan/t5b_bf16.safetensors','wb') as w:
    w.write(struct.pack('<Q',len(j))); w.write(j)
    for n,k in nm.items(): w.write(f.get_tensor(k).to(torch.bfloat16).contiguous().view(torch.int16).numpy().tobytes())
print(len(nm),o/1e9)
