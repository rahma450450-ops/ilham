import sys,json,glob,os
sys.path.insert(0,'/tmp/claude-0/s/233550752232/scratchpad')
from gl import *
from build_chars import load,globs
T=load('conv/male-adult-10.glb'); TN=T['names']; TI={n:i for i,n in enumerate(TN)}
CORE=['Pelvis','Spine','Spine1','Spine2','Neck','Head']+[s+'_'+b for s in 'LR' for b in ['Clavicle','UpperArm','Forearm','Hand','Thigh','Calf','Foot','Toe0']]
U={'Pelvis':'pelvis','Spine':'spine_01','Spine1':'spine_02','Spine2':'spine_03','Neck':'neck_01','Head':'Head'}
for s,l in(('L','l'),('R','r')):
    for a,b in(('Clavicle','clavicle'),('UpperArm','upperarm'),('Forearm','lowerarm'),('Hand','hand'),('Thigh','thigh'),('Calf','calf'),('Foot','foot'),('Toe0','ball')): U[f'{s}_{a}']=f'{b}_{l}'
CH={'Clavicle':'UpperArm','UpperArm':'Forearm','Forearm':'Hand','Hand':'Finger2','Thigh':'Calf','Calf':'Foot'}
UC={'clavicle':'upperarm','upperarm':'lowerarm','lowerarm':'hand','hand':'middle_01','thigh':'calf','calf':'foot'}
def slerp(a,b,t):
    d=(a*b).sum(-1,keepdims=True); b=np.where(d<0,-b,b); r=a*(1-t)+b*t; return r/np.linalg.norm(r,axis=-1,keepdims=True)
def nlerp_keys(t,q,tt):
    i=np.clip(np.searchsorted(t,tt)-1,0,len(t)-2) if len(t)>1 else np.zeros(len(tt),int)
    if len(t)==1: return np.repeat(q,len(tt),0)
    f=np.clip((tt-t[i])/(t[i+1]-t[i]),0,1)[:,None]
    return slerp(q[i],q[i+1],f) if q.shape[1]==4 else q[i]*(1-f)+q[i+1]*f
def src(f,fps=30):
    g=G(f); an=g.j['animations'][0]; gb=globs(g); tr={}
    end=0
    for c in an['channels']:
        s=an['samplers'][c['sampler']]; t=g.acc(s['input'])[:,0]; v=g.acc(s['output']); tr[(c['target']['node'],c['target']['path'])]=(t,v); end=max(end,t[-1])
    st=min(t[0] for t,_ in tr.values()); tt=np.arange(st,end,1/fps); cache={}
    def gl(i):
        if i in cache: return cache[i]
        lt,lq,ls=g.trs(i)
        t=nlerp_keys(*tr[(i,'translation')],tt) if (i,'translation') in tr else np.repeat(lt[None],len(tt),0)
        q=nlerp_keys(*tr[(i,'rotation')],tt) if (i,'rotation') in tr else np.repeat(lq[None],len(tt),0)
        p=g.par.get(i)
        if p is None: r=(t,q,ls)
        else:
            pt,pq,ps=gl(p); r=(pt+qr(pq,ps*t),qm(pq,q),ps*ls)
        cache[i]=r; return r
    ue='pelvis' in g.name; out={}
    for n in CORE:
        i=g.name[U[n]] if ue else g.name['Bip01 '+n.replace('_',' ')]
        q=gl(i)[1]; D=qm(q,qc(gb[i][1])/ (gb[i][1]**2).sum()); 
        A=np.array([0,0,0,1.])
        if ue and '_' in n:
            s,b=n.split('_')
            if b in CH:
                td=T['P'][TI[f'{s}_{CH[b]}']]-T['P'][TI[n]]; ub=U[n]; base,sd=ub.rsplit('_',1); sd_=gb[g.name[UC[base]+'_'+sd]][0]-gb[i][0]
                A=q_between(td,sd_)
        w=qm(qm(D,A[None]),T['Q'][TI[n]][None]); out[n]=w/np.linalg.norm(w,axis=1,keepdims=True)
    pi=g.name['pelvis' if ue else 'Bip01 Pelvis']; pp=gl(pi)[0]; rest=gb[pi][0]; ratio=.896 if ue else 0.89518481/rest[1]
    out['pos']=(pp-rest)*ratio+T['P'][0]
    root=None
    if ue: root=gl(g.name['root'])[0]
    return out,ratio
def yaw(q):
    # arah depan panggul: rotasi delta terhadap rest
    D=qm(q,qc(T['Q'][0])[None]); f=qr(D,np.array([[0,0,1.]])); return np.arctan2(f[:,0],f[:,2])
def yq(a): return np.stack([0*a,np.sin(a/2),0*a,np.cos(a/2)],-1)
def rot(o,a):
    """putar seluruh klip sebesar -a (skalar)"""
    q=yq(np.array([-a])); r={k:(qm(q,v) if k!='pos' else qr(q,v)) for k,v in o.items()}; return r
def cut(o,a,b): return {k:v[a:b].copy() for k,v in o.items()}
def feat(o,yw):
    f=[]
    q=yq(-yw)
    for n in CORE:
        if n=='Pelvis': continue
        L=0.1; w={'Calf':2,'Thigh':2}.get(n.split('_')[-1],1); f.append(w*qr(qm(q,o[n]),np.array([[1.,0,0]])))
    f.append((o['pos'][:,1:2])*4)
    return np.concatenate(f,1)
def cycle(o,pmin,pmax,fps=30,vmin=.5):
    yw=np.unwrap(yaw(o['Pelvis'])); X=feat(o,yw); vel=np.gradient(o['pos'][:,[0,2]],1/fps,axis=0); best=None
    for P in range(int(pmin*fps),int(pmax*fps)+1):
        for s in range(5,len(X)-P-5,2):
            d=o['pos'][s+P]-o['pos'][s]; dist=np.hypot(d[0],d[2]); sp=dist/(P/fps)
            if sp<vmin: continue
            h=np.arctan2(d[0],d[2]); y=yw[s:s+P]
            hd=np.abs((np.mean(y)-h+np.pi)%(2*np.pi)-np.pi); 
            if hd>.12 or np.ptp(y)>.45: continue
            e=np.linalg.norm(X[s]-X[s+P])+.6*np.linalg.norm(X[s+3]-X[s+P+3] if s+P+3<len(X) else 0)+hd*1.5+abs(yw[s+P]-yw[s])*2
            if best is None or e<best[0]: best=(e,s,P,h,sp)
    e,s,P,h,sp=best; c=rot(cut(o,s,s+P+1),h); return loopfix(c,True),sp,(round(e,2),s,P)
def loopfix(c,walk=False):
    n=len(c['pos'])-1; t=(np.arange(n+1)/n)[:,None]; r={}
    for k,v in c.items():
        if k=='pos':
            v=v.copy()
            err=v[-1]-v[0]
            v=v-err*t; m=v.mean(0); v[:,0]-=m[0]; v[:,2]-=m[2]; r[k]=v; continue
        # galat akhir->awal disebar merata
        E=qm(qc(v[-1])[None],v[0][None]); E=np.where(E[:,3:]<0,-E,E); I=np.array([[0,0,0,1.]]); r[k]=qm(v,slerp(np.repeat(I,n+1,0),np.repeat(E,n+1,0),t))
    return r
def pingloop(o,a,b,blend=12):
    """idle: ambil a..b, silang-pudar akhir dgn sebelum awal"""
    c=cut(o,a,b); n=len(c['pos'])
    for i in range(blend):
        w=np.array([(i+1)/(blend+1)]); w=w*w*(3-2*w)
        k=n-blend+i; s=a-blend+i
        for key,v in c.items():
            if s<0: continue
            v[k]=slerp(v[k][None],o[key][s][None],w[None])[0] if key!='pos' else v[k]*(1-w)+o[key][s]*w
    return loopfix_soft(c)
def loopfix_soft(c):
    r={k:np.vstack([v,v[:1]]) for k,v in c.items()}; return r
def center(c,ref=0):
    c['pos'][:,0]-=c['pos'][ref,0]; c['pos'][:,2]-=c['pos'][ref,2]; return c
def tolocal(o):
    r={}
    for n in CORE:
        p=T['par'][TI[n]]
        q=o[n] if p<0 else qm(qc(o[TN[p]]),o[n])
        q=q/np.linalg.norm(q,axis=1,keepdims=True)
        for i in range(1,len(q)):
            if (q[i]*q[i-1]).sum()<0: q[i]=-q[i]
        r[n]=np.round(q,5).tolist()
    r['pos']=np.round(o['pos'],4).tolist(); return r
