import json,struct,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(f):
    b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];return json.loads(b[20:20+n]),b[28+n:]
def acc(j,d,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=CT[a['componentType']];c=NC[a['type']]
    o=v.get('byteOffset',0)+a.get('byteOffset',0);z=np.dtype(t).itemsize;s=v.get('byteStride') or c*z
    r=np.lib.stride_tricks.as_strided(np.frombuffer(d,t,offset=o,count=(s*(a['count']-1)+c*z)//z),(a['count'],c),(s,z)).copy()
    if a.get('normalized') and t!=np.float32: r=np.maximum(r.astype(np.float32)/np.iinfo(t).max,-1)
    return r
def qmul(a,b):
    x1,y1,z1,w1=np.moveaxis(a,-1,0);x2,y2,z2,w2=np.moveaxis(b,-1,0)
    return np.stack([w1*x2+x1*w2+y1*z2-z1*y2,w1*y2-x1*z2+y1*w2+z1*x2,w1*z2+x1*y2-y1*x2+z1*w2,w1*w2-x1*x2-y1*y2-z1*z2],-1)
def qrot(q,v):
    u=q[...,:3];w=q[...,3:];t=2*np.cross(u,v);return v+w*t+np.cross(u,t)
class Clip:
    def __init__(s,f,fps=30):
        j,d=load(f);s.j=j;N=j['nodes'];s.names=[n.get('name') for n in N];s.par=[-1]*len(N)
        for i,n in enumerate(N):
            for c in n.get('children',[]): s.par[c]=i
        an=(j.get('animations') or [{'samplers':[],'channels':[]}])[0];T=max(acc(j,d,x['input'])[-1,0] for x in an['samplers']) if an['samplers'] else 0;s.n=int(T*fps)+1;t=np.arange(s.n)/fps
        s.R=np.tile(np.array([n.get('rotation',[0,0,0,1]) for n in N],float),(s.n,1,1));s.T=np.tile(np.array([n.get('translation',[0,0,0]) for n in N],float),(s.n,1,1))
        for c in an['channels']:
            sm=an['samplers'][c['sampler']];ti=acc(j,d,sm['input'])[:,0];v=acc(j,d,sm['output']).astype(float);i=c['target']['node'];p=c['target']['path']
            if p=='rotation':
                for k in range(1,len(v)):
                    if (v[k]@v[k-1])<0: v[k]=-v[k]
            o=np.stack([np.interp(t,ti,v[:,k]) for k in range(v.shape[1])],1)
            if p=='rotation': s.R[:,i]=o/np.linalg.norm(o,axis=1,keepdims=True)
            elif p=='translation': s.T[:,i]=o
        s.order=[];st=[i for i,p in enumerate(s.par) if p<0]
        while st: i=st.pop();s.order.append(i);st+=N[i].get('children',[])
    def world(s):
        W=np.zeros_like(s.R);P=np.zeros_like(s.T)
        for i in s.order:
            p=s.par[i]
            if p<0: W[:,i]=s.R[:,i];P[:,i]=s.T[:,i]
            else: W[:,i]=qmul(W[:,p],s.R[:,i]);P[:,i]=P[:,p]+qrot(W[:,p],s.T[:,i])
        return W,P
