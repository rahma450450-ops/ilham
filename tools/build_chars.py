"""Convert the CC0 VRoid sample avatars into compact game characters and tailor a volleyball kit on them.
usage: python3 build_chars.py <dir with .vrm> <out dir> [id ...]"""
import sys,os,json,subprocess,tempfile,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from vrmio import *
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
SRC,OUT=sys.argv[1],sys.argv[2]
# id: (body/face vrm, hair vrm, hair materials, accessory materials, mirror hair)
CH={
 'shibu':('Sendagaya_Shibu',None,['HAIR_01'],['HAIR_02'],0),
 'shino':('Sendagaya_Shino',None,['HAIR_01'],['HAIR_02'],0),
 'vicky':('Victoria_Rubin',None,['HAIR_01'],['HAIR_02','HAIR_03'],0),
 'vivi':('Vivi',None,['HAIR_01','HAIR_02'],['HAIR_03'],0),
 'neko':('HairSample_Female',None,['HAIR_01'],[],0),
 'rubi':('Darkness_Shibu',None,['HAIR_01'],['HAIR_02'],1),
 'raka':('HairSample_Male',None,['_HAIR'],[],0),
 'fumi':('Sakurada_Fumiriya',None,['HAIR_01','HAIR_02'],[],0),
 'vito':('HairSample_Male','Vita',['HAIR_01','HAIR_02'],[],0),
 'bima':('Sakurada_Fumiriya','HairSample_Male',['_HAIR'],[],1),
}
HB=['hips','spine','chest','upperChest','neck','head']+[s+b for s in('left','right') for b in('Shoulder','UpperArm','LowerArm','Hand','UpperLeg','LowerLeg','Foot','Toes')]+[s+f+p for s in('left','right') for f in('Thumb','Index','Middle','Ring','Little') for p in('Proximal','Intermediate','Distal')]
MORPH={'angry':'ALL_Angry','fun':'ALL_Fun','joy':'ALL_Joy','sorrow':'ALL_Sorrow','surprised':'ALL_Surprised','blink':'EYE_Close','winkL':'EYE_Close_L','winkR':'EYE_Close_R','a':'MTH_A','i':'MTH_I','u':'MTH_U','e':'MTH_E','o':'MTH_O','browAngry':'BRW_Angry','browSad':'BRW_Sorrow','mAngry':'MTH_Angry','extra':'EYE_Extra','extraOn':'EyeExtra_On','fang':'HA_Fung1'}
ATL={'Face_00_SKIN':(0,0,1024,1024),'EyeIris':(1024,0,1024,512),'EyeWhite':(1024,512,512,256),'FaceMouth':(1536,512,512,512),'FaceEyeline':(0,1024,1024,256),'FaceEyelash':(1024,1024,1024,256),'FaceBrow':(0,1280,1024,256),'EyeHighlight':(1024,1280,512,256),'EyeExtra':(1536,1280,512,256)}
AW,AH=2048,1536
flip=lambda a:a*np.array([-1,1,-1],np.float32)

def dilate(im,n=6):
    a=np.asarray(im.convert('RGBA')).astype(np.float32);rgb,al=a[...,:3],a[...,3:]/255
    for s in(1,2,4,8,16):
        w=gaussian_filter(al,(s,s,0));c=gaussian_filter(rgb*al,(s,s,0))/np.maximum(w,1e-4);m=(al<.02)&(w>.003);rgb=np.where(m,c,rgb);al=np.where(m,.02,al)
    return Image.fromarray(np.concatenate([rgb,a[...,3:]],-1).clip(0,255).astype(np.uint8),'RGBA')

def gather(v,test,bmap):
    """merge primitives whose material passes test -> dict of arrays (joint ids mapped with bmap)"""
    M=v.mats();P=[];node_of={}
    for i,n in enumerate(v.j['nodes']):
        if 'mesh' in n: node_of[n['mesh']]=n
    res=[]
    for mi,me in enumerate(v.j['meshes']):
        sk=v.j['skins'][node_of[mi]['skin']]
        for p in me['primitives']:
            nm=M[p['material']][0]
            if not test(nm):continue
            A=p['attributes'];idx=v.acc(p['indices'])[:,0].astype(np.int64);u,inv=np.unique(idx,return_inverse=True)
            jt=np.array([bmap[x] for x in sk['joints']]);J=jt[v.acc(A['JOINTS_0'])[u].astype(int)];W=v.acc(A['WEIGHTS_0'])[u].astype(np.float32)
            d=dict(name=nm,P=flip(v.acc(A['POSITION'])[u]),N=flip(v.acc(A['NORMAL'])[u]),U=v.acc(A['TEXCOORD_0'])[u].copy(),J=J,W=W,F=inv.reshape(-1,3),mat=p['material'])
            if p.get('targets') and me['name'].startswith('Face'):
                tn=me['extras']['targetNames'] if 'extras' in me else p['extras']['targetNames'];d['M']={}
                for k,s in MORPH.items():
                    c=[i for i,t in enumerate(tn) if t.endswith(s)]
                    if c:d['M'][k]=flip(v.acc(p['targets'][c[0]]['POSITION'])[u])
            res.append(d)
    return res
def merge(L):
    o=0;R={k:[] for k in 'PNUJWF'};C=[]
    for d in L:
        for k in 'PNUJW':R[k].append(d[k])
        R['F'].append(d['F']+o);C.append(d.get('C',np.zeros((len(d['P']),3))));o+=len(d['P'])
    R={k:np.concatenate(x) for k,x in R.items()};R['C']=np.concatenate(C);return R

# ---------- implicit tailoring ----------
def hull_radius(pts,c,TH):
    """support-hull polar radius around c for 2D pts"""
    d=pts-c;D=np.stack([np.cos(TH),np.sin(TH)],1);h=(d@D.T).max(0) # support
    # polar radius of the convex set from support function
    r=np.full(len(TH),9.)
    for i,a in enumerate(TH):
        cs=np.cos(TH-a);ok=cs>.05;r[i]=(h[ok]/cs[ok]).min()
    return r
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
class Tube:
    """polar tube along an axis: axis=1 (y) or 0 (x)"""
    def __init__(s,V,axis,t0,t1,cl,step=.01,drape=0,cen=None,sm=2):
        s.ax=axis;s.T=np.arange(t0,t1+step,step);s.TH=np.linspace(-np.pi,np.pi,72,endpoint=False);o=[2,0] if axis==1 else [1,2]
        s.o=[0,2] if axis==1 else [1,2];R=[];Cn=[]
        for t in s.T:
            q=V[np.abs(V[:,axis]-t)<step*1.6][:,s.o]
            if len(q)<6: R.append(R[-1] if R else np.full(72,.05));Cn.append(Cn[-1] if Cn else V[:,s.o].mean(0));continue
            c=(q.min(0)+q.max(0))/2 if cen is None else cen;Cn.append(c);R.append(hull_radius(q,c,s.TH))
        R=np.array(R);Cn=np.array(Cn);Cn=gaussian_filter(Cn,(3,0),mode='nearest');R=R+np.array([cl(t) for t in s.T])[:,None]
        if drape:
            for i in range(len(R)-2,-1,-1):R[i]=np.maximum(R[i],R[i+1]*(1-drape))
        s.R=gaussian_filter(R,(sm,1.5),mode=('nearest','wrap'));s.C=Cn;s.step=step
    def f(s,P):
        t=np.clip((P[:,s.ax]-s.T[0])/s.step,0,len(s.T)-1.001);i=t.astype(int);w=(t-i)[:,None];c=s.C[i]*(1-w)+s.C[i+1]*w;d=P[:,s.o]-c;r=np.hypot(d[:,0],d[:,1])
        a=(np.arctan2(d[:,1],d[:,0])+np.pi)/(2*np.pi)*72;k=a.astype(int)%72;u=a-np.floor(a);k2=(k+1)%72;w=w[:,0]
        R=(s.R[i,k]*(1-u)+s.R[i,k2]*u)*(1-w)+(s.R[i+1,k]*(1-u)+s.R[i+1,k2]*u)*w;return (r-R)*.85
def sample(P,F,n=120000,seed=1):
    r=np.random.default_rng(seed);a,b,c=P[F[:,0]],P[F[:,1]],P[F[:,2]];cr=np.cross(b-a,c-a);ar=np.linalg.norm(cr,axis=1);i=r.choice(len(F),n,p=ar/ar.sum())
    u=np.sqrt(r.random(n));w=r.random(n);p=a[i]*(1-u)[:,None]+b[i]*(u*(1-w))[:,None]+c[i]*(u*w)[:,None];return p,cr[i]/np.maximum(ar[i],1e-9)[:,None]
def noise3(P,sc,seed):
    r=np.random.default_rng(seed);o=np.zeros(len(P))
    for k in range(7):
        d=r.normal(size=3);d/=np.linalg.norm(d);o+=np.sin(P@d*sc*r.uniform(.6,1.6)+r.uniform(0,6.3))
    return o/3.2
def grid(lo,hi,h):
    n=np.ceil((np.array(hi)-lo)/h).astype(int)+1;g=np.stack(np.meshgrid(*[lo[i]+h*np.arange(n[i]) for i in range(3)],indexing='ij'),-1);return g.reshape(-1,3),n
def surface(fn,lo,hi,h,blur=.8):
    G,n=grid(np.array(lo),np.array(hi),h);f=fn(G).reshape(n);f=gaussian_filter(f,blur);V,F,_,_=marching_cubes(f,0);return V*h+lo,F
def clip(V,F,g):
    """keep g>0 with exact edge cuts"""
    s=g>0;V=list(V);g=list(g);out=[];cache={}
    def cut(a,b):
        k=(min(a,b),max(a,b))
        if k not in cache:
            t=g[a]/(g[a]-g[b]);V.append(V[a]*(1-t)+V[b]*t);g.append(0.);cache[k]=len(V)-1
        return cache[k]
    for t in F:
        k=s[t];c=k.sum()
        if c==3:out.append(t)
        elif c==1:
            i=int(np.argmax(k));a,b,d=t[i],t[(i+1)%3],t[(i+2)%3];out.append([a,cut(a,b),cut(a,d)])
        elif c==2:
            i=int(np.argmin(k));a,b,d=t[i],t[(i+1)%3],t[(i+2)%3];p,q=cut(a,b),cut(a,d);out.append([p,b,d]);out.append([p,d,q])
    V=np.array(V);F=np.array(out);u,inv=np.unique(F,return_inverse=True);return V[u],inv.reshape(-1,3)
def msimp(jobs):
    """[(P,U|None,F,target,lockborder)] -> [F] via meshoptimizer"""
    a=tempfile.mktemp();b=tempfile.mktemp()
    with open(a,'wb') as f:
        f.write(struct.pack('<I',len(jobs)))
        for P,U,F,n,l in jobs:f.write(struct.pack('<4I',len(P),F.size,n,l)+P.astype('<f4').tobytes()+(np.zeros((len(P),2)) if U is None else U).astype('<f4').tobytes()+F.astype('<u4').tobytes())
    subprocess.run(['node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'simplify.mjs'),a,b],check=True);r=np.fromfile(b,'<u4');os.remove(a);os.remove(b);o=0;R=[]
    for _ in jobs:n=r[o];R.append(r[o+1:o+1+n].reshape(-1,3).astype(np.int64));o+=n+1
    return R
def compact(X,F):
    u,inv=np.unique(F,return_inverse=True);return X[u],inv.reshape(-1,3)
def cutparts(X,F,cuts):
    parts=[(X,F)]
    for g in cuts:
        q=[]
        for x,f in parts:
            e=g(x[:,:3])
            for sg in(1,-1):
                if (e*sg>0).any():
                    a=clip(x,f,e*sg)
                    if len(a[1]):q.append(a)
        parts=q
    return parts
def simpparts(parts,ratio):
    fs_=msimp([(x[:,:3],None,f,max(24,int(len(f)*ratio)),1) for x,f in parts]);return [compact(x,f) for (x,_),f in zip(parts,fs_)]
def normals(V,F):
    n=np.zeros_like(V);c=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for i in range(3):np.add.at(n,F[:,i],c)
    return n/np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
def adj_smooth(X,F,it):
    n=len(X);e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]]);d=np.bincount(e[:,0],minlength=n).astype(float)[:,None]
    for _ in range(it):
        s=np.zeros_like(X);np.add.at(s,e[:,0],X[e[:,1]]);X=.5*X+.5*s/np.maximum(d,1)
    return X
def weights(V,F,B,W,nb,it=6,legfix=0,hip=0,legs=None,sidey=None,raw=0):
    D=np.zeros((len(V),nb));lo=V[:,1]<(sidey if sidey is not None else -9)
    for m,q in((~lo,np.ones(len(B),bool)),(lo&(V[:,0]>=0),B[:,0]>0),(lo&(V[:,0]<0),B[:,0]<0)):
        if not m.any():continue
        d,i=cKDTree(B[q]).query(V[m],k=4);w=1/np.maximum(d,1e-4);w/=w.sum(1,keepdims=True);D[m]=(W[q][i]*w[...,None]).sum(1)
    if it:D=adj_smooth(D,F,it)
    if legfix:
        lf=legfix(V[:,1]) if callable(legfix) else legfix
        for l in legs:D[:,hip]+=D[:,l]*lf;D[:,l]*=1-lf
    return D if raw else top4(D)
def top4(D):
    J=np.argsort(-D,1)[:,:4];W=np.take_along_axis(D,J,1);return J,(W/np.maximum(W.sum(1,keepdims=True),1e-9)).astype(np.float32)

def qw(W):
    # weights must sum to exactly 255 or the vertex drifts towards the origin
    W=W/np.maximum(W.sum(1,keepdims=True),1e-9);q=np.round(W*255);i=q.argmax(1);q[np.arange(len(q)),i]+=255-q.sum(1);return q
def build(cid):
    bf,hf,hm,am,mir=CH[cid];v=V(SRC+'/'+bf+'.vrm');male=bf in('HairSample_Male','Sakurada_Fumiriya')
    hum={h['bone']:h['node'] for h in v.j['extensions']['VRM']['humanoid']['humanBones']};nn=v.j['nodes'];hid={hum[b]:i for i,b in enumerate(HB)}
    bpos=np.array([flip(v.wp(hum[b])) for b in HB]);bpar=[]
    for b in HB:
        p=v.par.get(hum[b])
        while p is not None and p not in hid:p=v.par.get(p)
        bpar.append(hid[p] if p is not None else -1)
    def bodymap(vv,hh):
        m={}
        for i in range(len(vv.j['nodes'])):
            p=i
            while p is not None and p not in hh:p=vv.par.get(p)
            m[i]=hh.get(p,0)
        return m
    bm=bodymap(v,hid);B=lambda n:HB.index(n);P_=lambda n:bpos[B(n)]
    # ---- face ----
    M=v.mats();atlas=Image.new('RGBA',(AW,AH));fO,fT=[],[]
    for d in gather(v,lambda n:n.endswith(('_FACE','_EYE')) or 'Face_00_SKIN' in n,bm):
        k=[a for a in ATL if a in d['name']][0];x,y,w,h=ATL[k];U=np.clip(d['U'],0,1);d['U']=np.stack([(x+U[:,0]*w)/AW,(y+U[:,1]*h)/AH],1);C=np.zeros((len(U),3));C[:,0]=k=='FaceBrow';C[:,1]=k in('EyeIris','EyeHighlight','EyeWhite');d['C']=C
        if not d.get('done') and not atlas.info.get(k):
            nm,t,mp=M[d['mat']];im=v.img(t).convert('RGBA').resize((w,h),Image.LANCZOS)
            if k!='FaceBrow':
                c=np.array(mp['vectorProperties']['_Color'][:3]);a=np.asarray(im).astype(np.float32);a[...,:3]*=c;im=Image.fromarray(a.astype(np.uint8),'RGBA')
            atlas.paste(im if k in('Face_00_SKIN','EyeWhite','FaceMouth') else dilate(im),(x,y));atlas.info[k]=1
        (fT if k in('FaceEyeline','FaceEyelash','FaceBrow','EyeHighlight','EyeExtra') else fO).append(d)
    order=['FaceEyeline','FaceBrow','EyeHighlight','FaceEyelash','EyeExtra'];fT.sort(key=lambda d:[i for i,o in enumerate(order) if o in d['name']][0])
    skinc=np.median(np.asarray(v.img(M[[d for d in fO if 'SKIN' in d['name']][0]['mat']][1]).convert('RGB'))[840:1000,300:700].reshape(-1,3),0)
    def mm(L):
        R=merge(L);R['M']={}
        for k in MORPH:
            if any(k in d['M'] for d in L):R['M'][k]=np.concatenate([d['M'].get(k,np.zeros_like(d['P'])) for d in L])
        return R
    face,faceT=mm(fO),mm(fT);face_pts=face['P']
    # ---- body ----
    body=merge(gather(v,lambda n:'Body' in n and 'SKIN' in n,bm));bP=body['P'].astype(float);nb=len(HB);BW=np.zeros((len(bP),nb))
    for k in range(4):np.add.at(BW,(np.arange(len(bP)),body['J'][:,k]),body['W'][:,k])
    s=(P_('neck')[1]-P_('hips')[1])/.41;SP,SN=sample(bP,body['F']);tree=cKDTree(SP)
    def bsdf(Q,cut=.05):
        d,i=tree.query(Q,distance_upper_bound=cut);ok=np.isfinite(d);o=np.full(len(Q),cut);o[ok]=np.where(((Q[ok]-SP[i[ok]])*SN[i[ok]]).sum(1)<0,-d[ok],d[ok]);return o
    aw=BW[:,[B(a+b) for a in('left','right') for b in('UpperArm','LowerArm','Hand')]+[i for i,b in enumerate(HB) if 'imal' in b or 'mediate' in b or 'Distal' in b]].sum(1)
    hipy,necky=P_('hips')[1],P_('neck')[1];shx=P_('leftUpperArm')[0];shy=P_('leftUpperArm')[1];elx=P_('leftLowerArm')[0];kny=P_('leftLowerLeg')[1];any_=P_('leftFoot')[1]
    legy=P_('leftUpperLeg')[1];tors=bP[(aw<.35)&(bP[:,1]>legy-.12*s)&(bP[:,1]<necky)&(np.abs(bP[:,0])<shx*1.25)]
    lowV=bP[(bP[:,1]<hipy+.12*s)&(aw<.3)];crotch=legy-(.085 if male else .075)*s;sh=kny+(legy-kny)*(.40 if male else .52)
    legV=lowV[(lowV[:,0]>0)];lx=P_('leftUpperLeg')[0]
    lt=Tube(legV[legV[:,1]<crotch+.03],1,sh-.03,crotch+.03,lambda y:(.013+.03*np.clip((crotch-y)/(crotch-sh),0,1))*s,sm=3)
    pt=Tube(lowV[lowV[:,1]>crotch-.01],1,crotch-.02,hipy+.1*s,lambda y:.012*s,sm=2)
    def fs_(Q):
        A=Q.copy();A[:,0]=np.abs(A[:,0]);l=np.maximum(lt.f(A),.0035-A[:,0]);l=np.maximum(l,A[:,1]-crotch-.03);p=np.maximum(pt.f(Q),crotch-Q[:,1]);f=smin(l,p,.03*s);f=smin(f,bsdf(Q)-.008*s,.01*s)
        y=Q[:,1];gap=(.007+.013*np.clip((crotch-y)/(crotch-sh),0,1))*s;f=np.maximum(f,gap-A[:,0]-3*np.maximum(0,y-crotch+.004)) # two separate legs
        return f+noise3(Q*[1,.5,1],60/s,9)*.0032*s
    # jersey
    hem=hipy-(.085 if male else .075)*s
    tt=Tube(tors,1,hem-.03,shy+.02,lambda y:(.013+.013*np.clip((shy-.12*s-y)/(shy-hem),0,1))*s,drape=.007,cen=None,sm=3)
    slv=elx*.0+shx+(elx-shx)*(.72 if male else .66);armV=bP[(aw>.5)&(bP[:,0]>0)]
    arm=Tube(armV,0,shx*.8,slv+.03,lambda x:(.010+.024*np.clip((x-shx)/(slv-shx),0,1))*s,sm=2)
    def fold(Q):
        n=noise3(Q*[1,.45,1],55/s,3)+.6*noise3(Q*[.6,1,.6],85/s,4);low=np.clip((shy-.05-Q[:,1])/.25,0,1);return n*(.0022+.0028*low)*s+.0045*s*np.sin(Q[:,1]*38/s+3*np.sin(Q[:,0]*9)+2*Q[:,2]*12)*np.exp(-((Q[:,1]-hem-.12*s)/(.07*s))**2)
    def fj(Q):
        A=Q.copy();A[:,0]=np.abs(A[:,0]);t=tt.f(Q);t=np.maximum(t,Q[:,1]-shy-.03*s);a=arm.f(A);a=np.maximum(a,(shx*.8)-A[:,0])
        f=smin(smin(t,a,.03*s),bsdf(Q)-.011*s,.012*s)+fold(Q);return smin(f,np.maximum(fs_(Q)-.012*s,(Q[:,1]-hipy-.05*s)*.6),.045*s)
    X=slv+.03;jV,jF=surface(fj,[-X,hem-.02,-.24*s],[X,necky+.06*s,.24*s],.0085*s)
    nk=P_('neck');nkr=(.062 if male else .056)*s
    def gj(V_):
        ax=np.abs(V_[:,0]);g=np.minimum(V_[:,1]-hem-.006*s*np.sin(np.arctan2(V_[:,2],V_[:,0])*2),slv-ax);dz=V_[:,2]-(nk[2]+.0*s)
        r=np.hypot(V_[:,0],dz*.92);cy=(nk[1]+(-.012-.35*np.clip(dz,-.05,.09))*s)-V_[:,1];col=np.maximum(r-nkr,cy);return np.minimum(np.minimum(g,col),cy+.028*s+3*np.maximum(0,r-nkr*1.25))
    jD=weights(jV,jF,bP,BW,nb,30,lambda y:.45+.4*np.clip((y-crotch)/(.13*s),0,1),B('hips'),[B('leftUpperLeg'),B('rightUpperLeg')],raw=1);jX=np.concatenate([jV,normals(jV,jF),jD],1);jX,jF=clip(jX,jF,gj(jV));tw=.013*s
    for q in range(1):pp=simpparts(cutparts(jX,jF,[lambda V_:gj(V_)-tw,lambda V_:V_[:,2]-nk[2]+.02*s-np.clip((V_[:,1]-shy)*.0,0,1)]),.24)
    o=0;xx=[];ff=[];trim=[]
    for x,f in pp:xx.append(x);ff.append(f+o);o+=len(x);trim.append(np.full(len(x),float(np.median(gj(x[f].mean(1)[:,:3]))<tw)))
    jX=np.concatenate(xx);jF=np.concatenate(ff);trim=np.concatenate(trim);jV=jX[:,:3];jN=jX[:,3:6]/np.maximum(np.linalg.norm(jX[:,3:6],axis=1),1e-9)[:,None]
    # planar UV: front on the left half, back on the right half
    wd=slv*2.08;top=necky+.05*s;ht=wd*1.0
    fr=jV[jF].mean(1)[:,2]>nk[2]-.02*s
    def split(fr,V_,F_):
        a=np.unique(F_[fr]);b=np.unique(F_[~fr]);ma=np.full(len(V_),-1);mb=ma.copy();ma[a]=np.arange(len(a));mb[b]=np.arange(len(b))+len(a);return np.concatenate([a,b]),np.concatenate([ma[F_[fr]],mb[F_[~fr]]]),len(a)
    ix,jF2,na=split(fr,jV,jF);jV2=jV[ix];U=np.zeros((len(ix),2));U[:,1]=(top-jV2[:,1])/ht;U[:na,0]=.25+jV2[:na,0]/wd*.5;U[na:,0]=.75-jV2[na:,0]/wd*.5
    jJ,jW=top4(jX[:,6:][ix])
    C=np.zeros((len(ix),3));C[:,0]=trim[ix]
    # ribbed collar: a smooth band swept along the fitted neck opening, it covers the raw cut edge
    e_=np.concatenate([jF[:,[0,1]],jF[:,[1,2]],jF[:,[2,0]]]);k_=np.sort(e_,1);_,iv,ct=np.unique(k_,axis=0,return_inverse=True,return_counts=True);bd=np.unique(e_[ct[iv.reshape(-1)]==1]);Pb=jV[bd];rr=np.hypot(Pb[:,0],Pb[:,2]-nk[2]);Pb=Pb[(Pb[:,1]>shy-.03*s)&(rr<nkr*2.2)]
    fb=lambda a:np.stack([np.ones_like(a)]+[g_(k*a) for k in(1,2,3) for g_ in(np.cos,np.sin)],1);cf=np.linalg.lstsq(fb(np.arctan2(Pb[:,0],Pb[:,2]-nk[2])),Pb,rcond=None)[0];nT=64;a_=np.linspace(0,2*np.pi,nT,endpoint=False);cc_=fb(a_)@cf;tg=np.roll(cc_,-1,0)-np.roll(cc_,1,0);tg/=np.linalg.norm(tg,axis=1)[:,None]
    out_=np.stack([np.sin(a_),np.zeros(nT),np.cos(a_)],1);up=np.stack([-out_[:,0]*.62,np.full(nT,.78),-out_[:,2]*.62],1);nn=np.cross(tg,up);nn*=np.sign((nn*out_).sum(1))[:,None];nn/=np.linalg.norm(nn,axis=1)[:,None]
    prof=[(-.016,.0005),(-.012,.0055),(0,.0075),(.010,.0068),(.0145,.0035),(.013,-.001),(0,-.003)];cV=np.concatenate([cc_+up*(a*s)+nn*(b*s) for a,b in prof]);cF=[]
    for q in range(len(prof)-1):
        for i in range(nT):
            i2=(i+1)%nT;A0,A1,B0,B1=q*nT+i,q*nT+i2,(q+1)*nT+i,(q+1)*nT+i2;cF+=[[A0,A1,B1],[A0,B1,B0]]
    cF=np.array(cF);cN=normals(cV,cF)
    if (cN[2*nT:3*nT]*nn).sum()<0:cF=cF[:,::-1];cN=-cN
    cD=cKDTree(jX[:,:3]).query(cV,k=6)[1];cJ,cW=top4(jX[:,6:][cD].mean(1));cU=np.stack([np.tile(a_*.12,len(prof)),np.repeat([p_[0] for p_ in prof],nT)],1)
    nj=len(jV2);jV2=np.concatenate([jV2,cV]);jN=np.concatenate([jN[ix],cN]);ix=np.arange(len(jV2));U=np.concatenate([U,cU]);jJ=np.concatenate([jJ,cJ]);jW=np.concatenate([jW,cW]);C=np.concatenate([C,np.tile([1.,0,0],(len(cV),1))]);jF2=np.concatenate([jF2,cF+nj])
    jersey=dict(P=jV2,N=jN[ix],U=U,J=jJ[ix],W=jW[ix],F=jF2,C=C)
    # ---- gear: shorts, pads, socks, shoes. colour slot in C.r (index/8), C.g = seam shade
    G=[]
    def add(V_,F_,slot,cuts=(),ratio=1,legfix=0,uvs=9.):
        X_=np.concatenate([V_,normals(V_,F_)],1);parts=cutparts(X_,F_,cuts)
        if ratio<1:parts=simpparts(parts,ratio)
        V_=[];F_=[];C_=[];o=0
        for x,f in parts:
            sl=np.asarray(slot(x[f].mean(1)[:,:3]));sl=np.broadcast_to(sl,(len(f),))
            for z in np.unique(sl):
                u,inv=np.unique(f[sl==z],return_inverse=True);V_.append(x[u]);F_.append(inv.reshape(-1,3)+o);C_.append(np.full(len(u),z));o+=len(u)
        X_=np.concatenate(V_);F_=np.concatenate(F_);V_=X_[:,:3];n=X_[:,3:]/np.maximum(np.linalg.norm(X_[:,3:],axis=1),1e-9)[:,None];c0=np.concatenate(C_)
        j,w=weights(V_,F_,bP,BW,nb,0,legfix,B('hips'),[B('leftUpperLeg'),B('rightUpperLeg')],crotch-.01*s);C=np.zeros((len(V_),3));C[:,0]=c0;C[:,1]=1
        U=np.stack([np.arctan2(V_[:,2],np.abs(V_[:,0])-P_('leftUpperLeg')[0])*.1,V_[:,1]],1)*uvs;G.append(dict(P=V_,N=n,U=U,J=j,W=w,F=F_,C=C))
    sV,sF=surface(fs_,[-.26*s,sh-.02,-.22*s],[.26*s,hipy+.07*s,.22*s],.0085*s);sV,sF=clip(sV,sF,np.minimum(sV[:,1]-sh,hipy+.05*s-sV[:,1]))
    add(sV,sF,lambda V_:np.where((V_[:,1]<sh+.016*s)|(np.abs(np.arctan2(V_[:,2],np.abs(V_[:,0])-lx*.6))<.16),1/8,0),[lambda V_:V_[:,1]-sh-.016*s,lambda V_:np.arctan2(V_[:,2],np.abs(V_[:,0])-lx*.6)-.16,lambda V_:np.arctan2(V_[:,2],np.abs(V_[:,0])-lx*.6)+.16],ratio=.22,legfix=lambda y:.8*np.clip((y-crotch)/(.12*s),0,1))
    kz=P_('leftLowerLeg');pad=.082*s;kv=lowV[(lowV[:,0]>0)&(np.abs(lowV[:,1]-kny)<.14*s)]
    kt=Tube(kv,1,kny-pad-.02,kny+pad+.02,lambda y:(.002+.012*np.sqrt(max(0,1-((y-kny)/pad)**2)))*s,sm=1.2)
    def fk(Q):
        t=(Q[:,1]-kny)/pad;f=kt.f(Q)-np.clip(Q[:,2]-kz[2],0,.05)*.22*np.clip(1-t*t,0,1);f=np.maximum(f,.004*s-Q[:,0]);return f+.0012*np.sin(Q[:,1]*330/s)*(Q[:,2]<kz[2])
    for sd in(1,-1):
        kV,kF=surface(fk,[-.012,kny-pad-.015,-.12*s],[.17*s,kny+pad+.015,.13*s],.0075*s);kV,kF=clip(kV,kF,pad-np.abs(kV[:,1]-kny));kV[:,0]=np.maximum(kV[:,0],.002)
        if sd<0:kV=kV*[-1,1,1];kF=kF[:,::-1]
        add(kV,kF,lambda V_:np.where((np.abs(V_[:,1]-kny)>pad*.86),5/8,4/8),[lambda V_:pad*.86-np.abs(V_[:,1]-kny)],ratio=.22)
    # socks: offset body skin
    sk0,sk1=any_-.02*s,any_+(kny-any_)*(.55 if male else .80);f=body['F'];yy=bP[f][:,:,1].mean(1);ff=f[(yy>sk0)&(yy<sk1+.03)&(aw[f].max(1)<.2)];u,inv=np.unique(ff,return_inverse=True);n=normals(bP[u],inv.reshape(-1,3));qV,qF=bP[u]+n*.0045*s,inv.reshape(-1,3);qV,qF=clip(qV,qF,sk1-qV[:,1])
    add(qV,qF,lambda V_:np.where((V_[:,1]>sk1-.045*s)&(V_[:,1]<sk1-.025*s),7/8,6/8),[lambda V_:V_[:,1]-sk1+.045*s,lambda V_:V_[:,1]-sk1+.025*s])
    # shoes
    ft=bP[(bP[:,1]<any_+.05*s)&(bP[:,0]>0)];z0,z1=ft[:,2].min(),ft[:,2].max();cx=(ft[:,0].min()+ft[:,0].max())/2
    ftop=lambda z:any_*(.42+.62*np.clip((P_('leftFoot')[2]+.075*s-z)/(.1*s),0,1)) # instep line
    top_=ft.copy();ftc=top_[top_[:,1]<any_+.02*s];fx=Tube(np.stack([ftc[:,2],ftc[:,1],ftc[:,0]],1),0,z0-.03,z1+.03,lambda z:.006*s,sm=2.0)
    base=ft[:,1].min()
    def fo(Q):
        q=np.stack([Q[:,2],Q[:,1],Q[:,0]],1);up=fx.f(q);end=np.maximum(z0-.008*s-Q[:,2],Q[:,2]-z1-.010*s);up=np.maximum(up,end);up=smin(up,np.maximum(bsdf(Q)-.009*s,any_*.62-Q[:,1]),.012*s)
        e=(Q[:,2]-(z0+z1)/2)/((z1-z0)/2+.012*s);wx=(ft[:,0].max()-ft[:,0].min())/2*(.98-.16*np.clip(-e,0,1));sole=np.maximum((np.abs((Q[:,0]-cx)/wx)**2.6+np.abs(e)**3.2)**(1/2.8)-1.02,0)*.05
        sole=np.where(sole>0,sole,-.004);sole=np.maximum(sole,Q[:,1]-(base+.020*s+.012*s*np.clip(-e,0,1)));return np.maximum(smin(up,sole,.004*s),.002-Q[:,0])
    for sd in(1,-1):
        oV,oF=surface(fo,[cx-.09*s,base-.012*s,z0-.03*s],[cx+.09*s,any_+.06*s,z1+.035*s],.0065*s,.9);oV,oF=clip(oV,oF,any_+.018*s-oV[:,1]);oV[:,1]=np.maximum(oV[:,1],base-.004*s)
        if sd<0:oV=oV*[-1,1,1];oF=oF[:,::-1]
        th=lambda V_:((V_[:,2]-z0)/(z1-z0),(V_[:,1]-base)/s)
        g1=lambda V_:th(V_)[1]-.021-.012*np.clip(.5-th(V_)[0],0,.5)
        g2=lambda V_:.0085-np.abs(th(V_)[1]-.02-(th(V_)[0]-.2)*.085)
        g3=lambda V_:np.minimum(.017*s-np.abs(np.abs(V_[:,0])-cx),np.minimum(th(V_)[0]-.50,.80-th(V_)[0]))
        def cs(V_):
            t,h=th(V_);c=np.full(len(V_),2/8);c[(g2(V_)>0)&(t>.2)&(t<.8)]=7/8;c[(g3(V_)>0)&(h>.04)]=3/8;c[g1(V_)<0]=3/8;return c
        add(oV,oF,cs,[g1,g2,g3],ratio=.2)
    gear=merge(G)
    # ---- drop skin hidden by the kit ----
    X=np.concatenate([bP,body['N'],body['U'],BW],1);f=body['F']
    def keep(V_):
        ax,y=np.abs(V_[:,0]),V_[:,1];inn=lambda *a:np.minimum.reduce(a)
        h=np.maximum.reduce([inn(y-hem-.03*s,necky-.045*s-y,slv-.055*s-ax),inn(y-sh-.11*s,hipy+.05*s-y,.3*s-ax),inn(y-sh-.012*s,crotch+.03*s-y,(.007+.013*np.clip((crotch-y)/(crotch-sh),0,1)+.014)*s-ax),sk1-.012*s-y,inn(pad*.72-np.abs(y-kny),.3*s-ax)]);return -h
    X,f=clip(X,f,keep(X[:,:3]));bj,bw=top4(X[:,8:]);body=dict(P=X[:,:3],N=X[:,3:6],U=X[:,6:8],J=bj,W=bw,F=f,C=np.zeros((len(X),3)))
    # shrink the skin a touch near garment edges
    # ---- hair ----
    hv=v if hf is None else V(SRC+'/'+hf+'.vrm');hh={h['bone']:h['node'] for h in hv.j['extensions']['VRM']['humanoid']['humanBones']};hnode=hh['head'];hpos=flip(hv.wp(hnode))
    # hair bones below head
    names=[];nmap={}
    def isdesc(i):
        while i is not None:
            if i==hnode:return True
            i=hv.par.get(i)
    inv={x:B(b) for b,x in hh.items() if b in HB}
    dyn=[i for i in range(len(hv.j['nodes'])) if i!=hnode and isdesc(i) and 'HairJoint' in hv.j['nodes'][i]['name']]
    def depth(i):
        d=0
        while i!=hnode:i=hv.par[i];d+=1
        return d
    dyn.sort(key=depth);allm={}
    for i in range(len(hv.j['nodes'])):
        p=i
        while p is not None and p not in inv and p not in dyn:p=hv.par.get(p)
        allm[i]=(nb+dyn.index(p)) if p in dyn else inv.get(p,B('head'))
    H=gather(hv,lambda n:any(n.endswith(h) or h in n for h in hm) and 'HairBack' not in n,allm);A=gather(hv,lambda n:any(h in n for h in am) and 'HairBack' not in n,allm) if am else []
    HBk=gather(hv,lambda n:'HairBack' in n,allm)
    if HBk:
        im=np.asarray(hv.img(hv.mats()[HBk[0]['mat']][1]).convert('RGBA'))[...,3]
        for d in HBk:
            uc=d['U'][d['F']].mean(1);k=im[(uc[:,1]*im.shape[0]).astype(int).clip(0,im.shape[0]-1),(uc[:,0]*im.shape[1]).astype(int).clip(0,im.shape[1]-1)]>140;d['F']=d['F'][k];d['U']=np.stack([.3+d['U'][:,0]*.4,d['U'][:,1]*.3+.25],1);d['P']=d['P']+d['N']*.001
    hair=merge(H+HBk);acc=merge(A) if A else None
    dpos=np.array([flip(hv.wp(i)) for i in dyn]) if dyn else np.zeros((0,3));dpar=[]
    for i in dyn:
        p=hv.par[i]
        while p!=hnode and p not in dyn:p=hv.par[p]
        dpar.append(nb+dyn.index(p) if p in dyn else B('head'))
    if hf:
        of=np.concatenate([d['P'] for d in gather(hv,lambda n:'Face_00_SKIN' in n,allm)]);sc=(np.ptp(face_pts[:,0])/np.ptp(of[:,0]))*1.02;a=P_('head')
        ct=lambda x:(x-hpos)*sc+a
        # align the crowns
        dy=face_pts[:,1].max()-ct(of)[:,1].max();dz=face_pts[:,2].min()-ct(of)[:,2].min()
        for d in[hair]+([acc] if acc else []):d['P']=ct(d['P'])+[0,dy,dz]
        dpos=ct(dpos)+[0,dy,dz] if len(dpos) else dpos
    if mir:
        for d in[hair]+([acc] if acc else []):d['P']=d['P']*[-1,1,1];d['N']=d['N']*[-1,1,1];d['F']=d['F'][:,::-1]
        dpos=dpos*[-1,1,1]
        # the spring bones keep their order: only positions are mirrored
    # hair decimation on index buffer (keeps uv/weights): welded quadric via fast_simplification then nearest map
    TH=7600
    if len(hair['F'])>TH:
        hair['F']=msimp([(hair['P'],hair['U'],hair['F'],TH,0)])[0]
    # hair texture -> luminance so it can be dyed; default dye colour from the original
    hm0=[d['mat'] for d in H][0];nm,t,mp=hv.mats()[hm0];a=np.asarray(hv.img(t).convert('RGB')).astype(np.float32)/255*np.array(mp['vectorProperties']['_Color'][:3]);lin=a.mean((0,1));L=a@[.3,.55,.15];p=np.percentile(L,92);L=np.clip(L/p,0,1.25)/1.25
    Image.fromarray((L*255).astype(np.uint8)).resize((512,1024) if L.shape[0]>L.shape[1] else (512,512)).convert('RGB').save(f'{OUT}/{cid}_hair.webp',quality=82)
    top=(a.reshape(-1,3)[L.reshape(-1)>np.percentile(L,75)]).mean(0)
    if acc is not None:
        ims=[];xo=0;cc=[d['mat'] for d in A];uq=sorted(set(cc));W_=Image.new('RGB',(256*len(uq),256));st=0
        for d in A:
            q=uq.index(d['mat']);nm,t,mp=hv.mats()[d['mat']];im=hv.img(t).convert('RGB').resize((256,256));c=np.array(mp['vectorProperties']['_Color'][:3]);W_.paste(Image.fromarray((np.asarray(im)*c).astype(np.uint8)),(q*256,0));n=len(d['P']);uu=d['U']%1.0001;acc['U'][st:st+n,0]=(q+uu[:,0]*.98+.01)/len(uq);acc['U'][st:st+n,1]=uu[:,1];st+=n
        W_.save(f'{OUT}/{cid}_acc.webp',quality=85)
    atlas.save(f'{OUT}/{cid}_face.webp',quality=86,alpha_quality=90)
    # ---- write ----
    allpos=np.concatenate([bpos,dpos]);allpar=bpar+dpar;meta=dict(id=cid,male=male,height=float(max(face_pts[:,1].max(),hair['P'][:,1].max()*.0)),bones=HB+[f'h{i}' for i in range(len(dyn))],parent=[int(x) for x in allpar],pos=np.round(allpos,5).tolist(),hair=np.round(top,3).tolist(),skin=np.round(skinc/255,3).tolist(),s=float(s),base=float(base),meshes={})
    blob=b''
    def put(a,t):
        nonlocal blob
        a=np.ascontiguousarray(a.astype(t));blob+=b'\0'*(-len(blob)%4);o=len(blob);blob+=a.tobytes();return o
    for nm,d in dict(face=face,faceT=faceT,body=body,jersey=jersey,gear=gear,hair=hair,acc=acc).items():
        if d is None:continue
        u=np.unique(d['F']);mp=np.full(len(d['P']),-1);mp[u]=np.arange(len(u));F=mp[d['F']]
        P=d['P'][u].astype(np.float32);e=dict(n=len(u),t=len(F),P=put(P,'<f4'),N=put(np.round(d['N'][u]*127).clip(-127,127),np.int8),U=put(d['U'][u],'<f4'),J=put(d['J'][u],np.uint8),W=put(qw(d['W'][u]),np.uint8),C=put(np.round(np.clip(d['C'][u],0,1)*255),np.uint8),F=put(F,'<u2'))
        assert len(u)<65536
        if nm in('hair','jersey','gear','body'):LF=msimp([(P,d['U'][u],F,int(len(F)*.30),0)])[0];e['L']=[put(LF,'<u2'),len(LF)] # distant version
        if d.get('M'):
            e['M']={}
            for k,m in d['M'].items():
                m=m[u];sc=float(np.abs(m).max()) or 1.
                e['M'][k]=[put(np.round(m/sc*32767),'<i2'),sc]
        meta['meshes'][nm]=e
    h=json.dumps(meta,separators=(',',':')).encode();h+=b' '*(-len(h)%4)
    open(f'{OUT}/{cid}.bin','wb').write(struct.pack('<4sI',b'VBCH',len(h))+h+blob)
    print(cid,'s=%.2f'%s,'h=%.2f'%meta['height'],'bones',len(allpos),{k:(e['n'],e['t']) for k,e in meta['meshes'].items()},(len(h)+len(blob))//1000,'KB','hair',meta['hair'],'skin',meta['skin'])
    for k,bn in(('f','Sendagaya_Shino'),('m','HairSample_Male')):
        if not os.path.exists(f'{OUT}/body_{k}.webp'):
            q=V(SRC+'/'+bn+'.vrm');m=[x for x in q.mats() if 'Body' in x[0]][0];q.img(m[1]).convert('RGB').resize((1024,1024),Image.LANCZOS).save(f'{OUT}/body_{k}.webp',quality=86)
if __name__=='__main__':
    for c in(sys.argv[3:] or CH):build(c)
