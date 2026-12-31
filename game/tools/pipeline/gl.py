import json,struct,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,f):
        b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; s.j=json.loads(b[20:20+n]); s.b=b[20+n+8:]
        s.nodes=s.j['nodes']; s.par={c:i for i,x in enumerate(s.nodes) for c in x.get('children',[])}
        s.name={x.get('name'):i for i,x in enumerate(s.nodes)}
    def acc(s,i):
        a=s.j['accessors'][i]; v=s.j['bufferViews'][a['bufferView']]; dt=np.dtype(CT[a['componentType']]); c=NC[a['type']]
        off=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',0) or dt.itemsize*c
        if st==dt.itemsize*c: r=np.frombuffer(s.b,dt,a['count']*c,off).reshape(-1,c)
        else: r=np.stack([np.frombuffer(s.b,dt,c,off+k*st) for k in range(a['count'])])
        r=r.astype(np.float64)
        if a.get('normalized'): r=r/np.iinfo(dt).max
        return r
    def trs(s,i):
        x=s.nodes[i]
        if 'matrix' in x:
            m=np.array(x['matrix']).reshape(4,4).T; sc=np.linalg.norm(m[:3,:3],axis=0); return m[:3,3],m2q(m[:3,:3]/sc),sc
        return np.array(x.get('translation',[0,0,0]),float),np.array(x.get('rotation',[0,0,0,1]),float),np.array(x.get('scale',[1,1,1]),float)
def qm(a,b):
    ax,ay,az,aw=np.moveaxis(a,-1,0); bx,by,bz,bw=np.moveaxis(b,-1,0)
    return np.stack([aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz],-1)
def qc(a): return a*np.array([-1,-1,-1,1.])
def qr(q,v):
    u=q[...,:3]; w=q[...,3:]; t=2*np.cross(u,v); return v+w*t+np.cross(u,t)
def m2q(m):
    from math import sqrt
    t=np.trace(m)
    if t>0: s=sqrt(t+1)*2; return np.array([(m[2,1]-m[1,2])/s,(m[0,2]-m[2,0])/s,(m[1,0]-m[0,1])/s,s/4])
    i=int(np.argmax(np.diag(m))); j=(i+1)%3;k=(i+2)%3; s=sqrt(1+m[i,i]-m[j,j]-m[k,k])*2; q=np.zeros(4); q[i]=s/4;q[j]=(m[j,i]+m[i,j])/s;q[k]=(m[k,i]+m[i,k])/s;q[3]=(m[k,j]-m[j,k])/s; return q
def q_between(a,b):
    a=a/np.linalg.norm(a,axis=-1,keepdims=True); b=b/np.linalg.norm(b,axis=-1,keepdims=True)
    q=np.concatenate([np.cross(a,b),(1+(a*b).sum(-1,keepdims=True))],-1); return q/np.linalg.norm(q,axis=-1,keepdims=True)
