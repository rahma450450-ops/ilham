import onnxruntime as ort, numpy as np, cv2
S='/tmp/claude-0/s/514508536923/scratchpad/'
U='/PATH/KE/GAMBAR/ASLI/'
s=ort.InferenceSession(S+'models/seg/isnetis.onnx',providers=['CPUExecutionProvider'])
for n,f in [('garron','3595a318-image.jpg'),('sfigh','5ec4186f-image.jpg')]:
    im=cv2.imread(U+f); cv2.imwrite(S+f'art/{n}.png',im); h,w=im.shape[:2]; k=1024/max(h,w)
    nh,nw=int(h*k),int(w*k); x=np.zeros((1024,1024,3),np.float32); oy,ox=(1024-nh)//2,(1024-nw)//2
    x[oy:oy+nh,ox:ox+nw]=cv2.resize(im,(nw,nh),interpolation=cv2.INTER_AREA)[:,:,::-1]/255.
    m=s.run(None,{s.get_inputs()[0].name:x.transpose(2,0,1)[None]})[0][0,0][oy:oy+nh,ox:ox+nw]
    m=(np.clip(cv2.resize(m,(w,h),interpolation=cv2.INTER_CUBIC),0,1)*255).astype(np.uint8)
    cv2.imwrite(S+f'art/{n}_mask.png',m)
    bg=np.full_like(im,(0,200,0)); a=m[...,None]/255.
    v=(im*a+bg*(1-a)).astype(np.uint8); cv2.imwrite(S+f'art/{n}_chk.jpg',cv2.resize(v,(w*600//h,600)))
a=cv2.imread(S+'art/garron_chk.jpg'); b=cv2.imread(S+'art/sfigh_chk.jpg'); cv2.imwrite(S+'art/chk.jpg',np.hstack([a,b]))
