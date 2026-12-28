# lembar kontak klip: look.py out.jpg nama... (8 frame per klip)
import cv2,sys,numpy as np
r=[]
for n in sys.argv[2:]:
    c=cv2.VideoCapture(f'vid/{n}.mp4'); f=[]
    while 1:
        k,a=c.read()
        if not k: break
        f.append(a)
    q=[cv2.resize(f[int(i)],(416,240)) for i in np.linspace(0,len(f)-1,10)]; cv2.putText(q[0],n,(5,20),0,.7,(0,255,255),2); r+=[np.hstack(q[:5]),np.hstack(q[5:])]
cv2.imwrite('prev/'+sys.argv[1],np.vstack(r))
