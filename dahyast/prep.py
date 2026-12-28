# tahap 1: encode prompt (UMT5) + gambar kunci (VAE Wan2.2) -> emb/<nama>.pt ; pakai: prep.py [text|img] nama...
import torch, json, sys, os, cv2, numpy as np, gc, html, re
S=os.path.dirname(os.path.abspath(__file__))+'/'; M=S+'models/wan/'; J=json.load(open(S+'vjobs.json')); mode=sys.argv[1]; names=sys.argv[2:] or list(J)
torch.set_num_threads(4); W,H=832,480
if mode=='text':
    todo=[n for n in names if not os.path.exists(S+f'emb/{n}.t.pt')]
    if todo:
        from transformers import AutoTokenizer, UMT5EncoderModel
        tk=AutoTokenizer.from_pretrained(M+'tokenizer'); te=UMT5EncoderModel.from_pretrained(M+'text_encoder',dtype=torch.bfloat16,low_cpu_mem_usage=True).eval()
        st=J.get('_style','')
        with torch.inference_mode():
            for n in todo:
                if n[0]=='_': continue
                x=tk([J[n]['p']+' '+st],padding='max_length',max_length=512,truncation=True,return_tensors='pt'); k=int(x.attention_mask.sum())
                e=te(x.input_ids[:,:k],x.attention_mask[:,:k]).last_hidden_state; o=torch.zeros(1,512,4096,dtype=torch.bfloat16); o[:,:k]=e; torch.save(o,S+f'emb/{n}.t.pt'); print('teks',n,k,flush=True)
else:
    from diffusers import AutoencoderKLWan
    v=AutoencoderKLWan.from_pretrained(M+'vae',torch_dtype=torch.float32).eval(); m=torch.tensor(v.config.latents_mean).view(1,-1,1,1,1); s=torch.tensor(v.config.latents_std).view(1,-1,1,1,1)
    torch.save((m,s),S+'emb/_stat.pt')
    with torch.inference_mode():
        for n in names:
            if n[0]=='_' or not os.path.exists(S+f'kf/{n}.png') or (os.path.exists(S+f'emb/{n}.i.pt') and os.path.getmtime(S+f'emb/{n}.i.pt')>os.path.getmtime(S+f'kf/{n}.png')): continue
            a=cv2.imread(S+f'kf/{n}.png'); h,w=a.shape[:2]; k=max(W/w,H/h); a=cv2.resize(a,(round(w*k),round(h*k)),interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC); y,x=(a.shape[0]-H)//2,(a.shape[1]-W)//2; a=a[y:y+H,x:x+W,::-1]
            t=torch.from_numpy(a.copy()).float().permute(2,0,1)[None,:,None]/127.5-1; z=(v.encode(t).latent_dist.mode()-m)/s; torch.save(z,S+f'emb/{n}.i.pt'); print('gambar',n,round(__import__('time').time()%10000),flush=True)
