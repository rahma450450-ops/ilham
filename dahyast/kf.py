# gambar kunci (frame pertama) tiap klip -> kf/<nama>.png
import cv2, sys
from fx import *; from rig import *
def raw(n,z=1.,fx=.5,fy=.5): return cam(im(n),fx,fy,z)
def sf(b='redvoid',z=.92,fx=.5,fy=.5,dx=0,dy=110,rot=0,**k): return sfigh_on(cam(im(b),.5,.5,1.2),0.,fx,fy,z,rot,dx,dy,**k)
def cl_(who,z,fx,fy,rot=0,b='redvoid',k=.75,dy=0,**q): return sfigh_on(scale(cam(im(b),fx,.45,1.4),k),0.,fx,fy,z,rot,0,dy,**q)
def g(z,fy=.262,b='cosmos',k=.7,rot=0,dx=0,dy=0,bz=1.5,**q): return gar(scale(cv2.GaussianBlur(cam(im(b),.5,.35,bz),(0,0),5),k),0.,fy,z,.5,rot,dx,dy,**q)
K={
 'punch':lambda: raw('g_punch',1.02), 'walk':lambda: raw('g_walk',1.0), 'sroar':lambda: sf(), 'sslash':lambda: raw('s_shatter',1.05),
 'back':lambda: raw('g_back',1.15,.5,.55), 'intro':lambda: g(1.3,.3), 'talk1':lambda: g(2.2,dx=50), 'talk2':lambda: g(2.35,b='gate',rot=3,dx=-40), 'talk3':lambda: g(2.1,b='redvoid',rot=4,dx=110,dy=10), 'talk4':lambda: g(2.3,b='redvoid',rot=-3,dx=-60),
 'talk5':lambda: g(1.6,.3,b='dim4'), 'talk6':lambda: g(2.1,b='blackvoid',k=1.,rot=-2,dx=-30), 'geyes':lambda: raw('g_eyes',1.05),
 'h1':lambda: cl_(0,1.75,.19,.56), 'h2':lambda: cl_(1,2.15,.5,.27), 'h3':lambda: cl_(2,1.75,.82,.36), 'h1b':lambda: cl_(0,1.6,.2,.54,-5,'gate'), 'h2b':lambda: cl_(1,2.4,.5,.25,2), 'h2c':lambda: cl_(1,1.95,.5,.28,-4,'gate'), 'h3b':lambda: cl_(2,1.55,.8,.38,5,'explosion',.6),
 'sdark':lambda: scale(sf('gate',.9,dy=90,sil=.35,silc=(20,6,20)),.8), 'sdraw':lambda: sf('s_katana',.86,dy=150), 'dodge':lambda: raw('g_walk',1.1,.5,.4), 'split':lambda: raw('g_back',1.0), 'smoke':lambda: fog_(g(1.12,.33,b='redvoid')), 'finger':lambda: raw('g_finger',1.02),
 'dash':lambda: raw('g_dash',1.0), 'shit':lambda: sf('s_hit',1.0,dy=70,rot=3), 'skneel':lambda: scale(sf('s_kneel',.95,dy=150,sil=.25),.85), 'slaugh':lambda: sf('explosion',.95,dy=110),
 'smerge':lambda: raw('s_katana',1.02), 'sult':lambda: raw('s_ult',1.02), 'sbig':lambda: raw('s_shatter',1.2,.5,.42), 'catch':lambda: raw('g_hands',1.02), 'smirk':lambda: raw('g_smirk',1.03), 'fist':lambda: raw('g_fist',1.03),
 'spanic':lambda: scale(sf('blackvoid',.95,dy=90,sil=.45,silc=(26,8,16)),.9), 'wind':lambda: raw('g_wind',1.02), 'breaker':lambda: raw('g_breaker',1.02), 'sscream':lambda: sf('redvoid',1.0,dy=80), 'sbreak':lambda: raw('s_shatter',1.12,.52,.45), 'sfall':lambda: sf('blackvoid',.92,dy=190,rot=9),
 'alone':lambda: raw('g_alone',1.1,.5,.4), 'turn':lambda: raw('g_turn',1.03), 'eye':lambda: raw('eye',1.05),
}
for i in range(1,8): K[f'sfly{i}']=lambda i=i: sf(f'dim{i}',.86-.06*(i%3),dy=190-20*(i%3),rot=8*(-1)**i)
for q,r in dict(bcosmos='cosmos',bgalaxy='galaxy',bgate='gate',bred='redvoid',bboom='explosion',bcut='cosmos').items(): K[q]=lambda r=r,q=q: raw(r,1.02 if q!='bcut' else 1.2)
def fog_(f): X=np.linspace(0,1,H,dtype=np.float32)[:,None]; a=np.repeat(.25+.55*X**2,W,1).astype(np.float32); return cv2.blendLinear(np.full_like(f,(140,125,135)),f,a,1-a)
if __name__=='__main__':
    for n in sys.argv[1:] or K: cv2.imwrite(f'kf/{n}.png',K[n]())
