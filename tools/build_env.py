"""HDR panoramas -> small half-float light maps + 4k backdrop jpgs. usage: build_env.py <hdr dir> <png dir> <out>"""
import sys,json,numpy as np;from PIL import Image
Image.MAX_IMAGE_PIXELS=None
def hdr(f):
    b=open(f,'rb').read();i=b.index(b'\n\n')+2;j=b.index(b'\n',i);r=b[i:j].split();h,w=int(r[1]),int(r[3]);p=j+1;o=np.zeros((h,w,4),np.uint8);d=np.frombuffer(b,np.uint8)
    for y in range(h):
        if d[p]==2 and d[p+1]==2 and d[p+2]<128:
            p+=4
            for c in range(4):
                x=0
                while x<w:
                    n=int(d[p]);p+=1
                    if n>128:o[y,x:x+n-128,c]=d[p];p+=1;x+=n-128
                    else:o[y,x:x+n,c]=d[p:p+n];p+=n;x+=n
        else:o[y]=d[p:p+w*4].reshape(w,4);p+=w*4
    return o[...,:3].astype(np.float32)*np.exp2(o[...,3:].astype(np.float32)-136)
info={}
for n in ['netball_court','rooitou_park','green_point_park','stadium_01']:
    try:H=hdr(f'{sys.argv[1]}/{n}.hdr')
    except Exception as e:print(n,'skip',e);continue
    h,w,_=H.shape;L=H.mean(2);y,x=np.unravel_index((L*(np.arange(h)<h//2)[:,None]).argmax(),L.shape);m=L>np.percentile(L,99.9);avg=H[:h//2].mean((0,1));k=h//128
    C=np.minimum(H,12*np.median(L[:h//2]));E=C[:h//k*k,:w//k*k].reshape(h//k,k,w//k,k,3).mean((1,3))
    E.astype('<f2').tofile(f'{sys.argv[3]}/{n}.bin');info[n]=dict(w=E.shape[1],h=E.shape[0],sun=[round(float((x+.5)/w),4),round(float((y+.5)/h),4)],peak=round(float(L.max()),1),avg=[round(float(a),3) for a in avg],med=round(float(np.median(L[:h//2])),3))
    im=Image.open(f'{sys.argv[2]}/{n}.png').convert('RGB').resize((4096,2048),Image.LANCZOS);im.save(f'{sys.argv[3]}/{n}.jpg',quality=80,progressive=True)
print(json.dumps(info));json.dump(info,open(f'{sys.argv[3]}/env.json','w'))
