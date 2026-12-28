# usage: sdrun.py jobs.json ; job: name,prompt,neg,ip(garron|sfigh|null),ips,cfg,steps,seed,lora,w,h,init,strength
from sd import *
from PIL import Image
from diffusers import StableDiffusionXLImg2ImgPipeline, EulerAncestralDiscreteScheduler
import warnings; warnings.filterwarnings('ignore')
J=json.load(open(sys.argv[1])); dt=torch.bfloat16
NEG='lowres, bad anatomy, bad hands, text, error, missing finger, extra digits, fewer digits, cropped, worst quality, low quality, low score, bad score, average score, signature, watermark, username, blurry'
Q=', masterpiece, high score, great score, absurdres'
ie=CLIPVisionModelWithProjection.from_pretrained(S+'models/ip/models/image_encoder',torch_dtype=dt)
p=StableDiffusionXLPipeline.from_pretrained(S+'models/ani',vae=AutoencoderKL.from_pretrained(S+'models/vae',torch_dtype=dt),torch_dtype=dt,use_safetensors=True,image_encoder=ie)
p.load_lora_weights(S+'models/light/sdxl_lightning_8step_lora.safetensors'); p.fuse_lora(lora_scale=.8); p.unload_lora_weights()
p.unet.to(memory_format=torch.channels_last); p.set_progress_bar_config(disable=True)
sch=p.scheduler.config
REF={'garron':Image.open(S+'art/garron.png').convert('RGB').crop((150,0,874,724)),'garronfull':Image.open(S+'art/garron.png').convert('RGB').crop((0,300,1024,1324)),
 'sfigh':Image.open(S+'art/sfigh.png').convert('RGB').crop((320,0,1136,816)),'teal':Image.open(S+'art/sfigh.png').convert('RGB').crop((30,0,630,600)),'red':Image.open(S+'art/sfigh.png').convert('RGB').crop((900,0,1456,556))}
J.sort(key=lambda j:bool(j.get('ip'))); ipon=False
for j in J:
    o=S+'gen/'+j['name']+'.png'
    if os.path.exists(o): continue
    if j.get('ip') and not ipon:
        p.load_ip_adapter(S+'models/ip',subfolder='sdxl_models',weight_name='ip-adapter-plus_sdxl_vit-h.safetensors',image_encoder_folder=None); ipon=True
    t=time.time(); kw={}
    if ipon: p.set_ip_adapter_scale(j.get('ips',.35)); kw['ip_adapter_image']=REF[j['ip']]
    p.scheduler=EulerDiscreteScheduler.from_config(sch,timestep_spacing='trailing')
    r=p(prompt=j['prompt']+Q,negative_prompt=j.get('neg','')+NEG,num_inference_steps=j.get('steps',8),guidance_scale=j.get('cfg',1.8),generator=torch.manual_seed(j.get('seed',1)),width=j.get('w',1344),height=j.get('h',768),**kw).images[0]
    r.save(o); print(j['name'],round(time.time()-t),flush=True)
