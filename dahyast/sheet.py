import sys,time
from multiprocessing import Pool
import scenes as C
from fx import *
def one(a):
    n,t=a; q=time.time()
    try: f=C.frame(n,t)
    except Exception as e:
        import traceback; print(n,t,traceback.format_exc()[-500:],flush=True); f=np.zeros((H,W,3),np.uint8)
    f=cv2.resize(f,(480,270),interpolation=cv2.INTER_AREA); cv2.putText(f,f'{n} {t:.1f} {int((time.time()-q)*1000)}ms',(6,264),0,.45,(0,255,255),1,cv2.LINE_AA); return f
if __name__=='__main__':
    out=sys.argv[1]; L=[]
    for a in sys.argv[2:]:
        n,_,ts=a.partition(':'); L+=[(n,float(x)) for x in ts.split(',')] if ts else [(n,C.INFO[n][0]*k) for k in (.2,.5,.8)]
    with Pool(3) as p: o=p.map(one,L)
    c=4; o+=[np.zeros((270,480,3),np.uint8)]*(-len(o)%c); cv2.imwrite(S+'prev/'+out,np.vstack([np.hstack(o[i:i+c]) for i in range(0,len(o),c)]),[1,88])
