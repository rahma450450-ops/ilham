"""render.py N [shot ...]  -> seg/<shot>.mp4 (N proses). Tanpa nama shot: semua yang belum ada."""
import sys,os,subprocess,time
from multiprocessing import Pool
import scenes as C
from fx import *
def one(n):
    t0=time.time(); a,b=round(C.ST[n]*FPS),round((C.ST[n]+C.INFO[n][0])*FPS); o=S+f'seg/{n}.mp4'
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','veryfast','-crf','12','-threads','1','-pix_fmt','yuv420p',o+'.part.mp4'],stdin=subprocess.PIPE)
    for i in range(a,b):
        f=C.frame(n,max(0,i/FPS-C.ST[n])); assert f.shape==(H,W,3) and f.dtype==np.uint8,(n,i,f.shape,f.dtype); p.stdin.write(f.tobytes())
    p.stdin.close(); assert p.wait()==0; os.replace(o+'.part.mp4',o); print(n,b-a,'frame',round(time.time()-t0,1),'dtk',flush=True)
if __name__=='__main__':
    N=int(sys.argv[1]); L=sys.argv[2:] or [n for n,*_ in C.TL if not os.path.exists(S+f'seg/{n}.mp4')]
    L.sort(key=lambda n:-C.INFO[n][0])
    with Pool(N,maxtasksperchild=6) as p:
        for _ in p.imap_unordered(one,L): pass
