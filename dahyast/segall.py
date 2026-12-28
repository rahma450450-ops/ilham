import onnxruntime as ort, numpy as np, cv2, glob, os
S=__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/'
o=ort.SessionOptions(); o.intra_op_num_threads=2; s=ort.InferenceSession(S+'models/seg/isnetis.onnx',o,providers=['CPUExecutionProvider'])
for p in sorted(glob.glob(S+'gen/[gs]_*.png')):
    n=os.path.basename(p)[:-4]
    if os.path.exists(S+f'mask/{n}.png'): continue
    im=cv2.imread(p); h,w=im.shape[:2]; k=1024/max(h,w); nh,nw=int(h*k),int(w*k); x=np.zeros((1024,1024,3),np.float32); oy,ox=(1024-nh)//2,(1024-nw)//2
    x[oy:oy+nh,ox:ox+nw]=cv2.resize(im,(nw,nh),interpolation=cv2.INTER_AREA)[:,:,::-1]/255.
    m=s.run(None,{s.get_inputs()[0].name:x.transpose(2,0,1)[None]})[0][0,0][oy:oy+nh,ox:ox+nw]; m=np.clip(cv2.resize(m,(w,h),interpolation=cv2.INTER_CUBIC),0,1); cv2.imwrite(S+f'mask/{n}.png',(m*255).astype(np.uint8)); print(n,round(float(m.mean()),3))
