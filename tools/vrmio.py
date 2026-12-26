import json,struct,io,numpy as np
from PIL import Image
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class V:
    def __init__(s,f):
        b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];s.j=json.loads(b[20:20+n]);s.b=b;s.o=20+n+8;s.cache={}
        N=s.j['nodes'];s.par={c:i for i,x in enumerate(N) for c in x.get('children',[])}
    def acc(s,i):
        if i in s.cache:return s.cache[i]
        a=s.j['accessors'][i];bv=s.j['bufferViews'][a['bufferView']];t=CT[a['componentType']];c=NC[a['type']]
        off=s.o+bv.get('byteOffset',0)+a.get('byteOffset',0);st=bv.get('byteStride',0);sz=np.dtype(t).itemsize*c
        if st and st!=sz: r=np.stack([np.frombuffer(s.b,t,c,off+k*st) for k in range(a['count'])])
        else: r=np.frombuffer(s.b,t,c*a['count'],off).reshape(-1,c)
        s.cache[i]=r;return r
    def img(s,i):
        bv=s.j['bufferViews'][s.j['images'][i]['bufferView']];p=s.o+bv.get('byteOffset',0);return Image.open(io.BytesIO(s.b[p:p+bv['byteLength']]))
    def wp(s,i):
        p=np.zeros(3)
        while i is not None: p=p+np.array(s.j['nodes'][i].get('translation',[0,0,0]));i=s.par.get(i)
        return p
    def mats(s):
        out=[]
        for m,x in zip(s.j['materials'],s.j['extensions']['VRM']['materialProperties']):
            t=x['textureProperties'].get('_MainTex');out.append((m['name'],None if t is None else s.j['textures'][t]['source'],x))
        return out
