"""Potong klip mocap CMU menjadi animasi game -> game/assets/anims.glb
Pakai: python tools/build_anims.py <folder mocap>"""
import sys,glob,json,numpy as np
from glb import *
SRC=sys.argv[1]
# nama: (klip CMU, frame awal, frame akhir @30fps, kecepatan, loop)
C={
'guard':('144_20',355,440,1,1),'idle':('02_08',330,374,.8,1),'hunch':('140_06',560,750,1,1),'float':('54_10',5,110,.8,1),
'run':('09_01',0,36,1,1),'walk':('07_01',0,90,1,1),
'roll':('127_23',2,54,1.9,0),'flip':('88_01',14,54,1.3,0),
'jab':('144_13',203,224,1.25,0),'cross':('144_20',171,188,1.1,0),'body':('144_20',188,206,1.1,0),
'kickR':('144_05',131,162,1.35,0),'kickL':('144_09',475,507,1.35,0),'jumpkick':('90_05',50,94,1.35,0),'spinkick':('88_06',17,66,1.3,0),'tornado':('87_01',86,170,1.9,0),
'slashA':('02_07',88,118,1.5,0),'slashB':('02_07',193,238,1.7,0),'thrust':('02_07',392,424,1.5,0),'sweepL':('02_07',431,472,1.7,0),'sweepR':('02_07',470,514,1.7,0),
'cut':('02_09',70,98,1.5,0),'rise':('02_09',180,216,1.5,0),'bat':('124_07',92,136,1.5,0),
'cast':('120_03',64,112,1.4,0),'charge':('120_03',70,88,.6,1),'throw':('111_33',40,68,1.4,0),
'fall':('90_18',13,62,1.2,0),'getup':('140_08',60,172,2.2,0),
}
KEEP=['root','pelvis','spine_01','spine_02','spine_03','neck_01','Head']+[b+s for s in('_l','_r') for b in('clavicle','upperarm','lowerarm','hand','thigh','calf','foot','ball')]
def conj(q): return q*[-1,-1,-1,1]
def yaw(a): return np.array([0,np.sin(a/2),0,np.cos(a/2)])
def slerp(a,b,t):
    if a@b<0: b=-b
    q=a*(1-t)+b*t; return q/np.linalg.norm(q)
cache={};out={};rest=None
for name,(k,a,b,sp,loop) in C.items():
    if k not in cache: cache[k]=Clip(glob.glob(f'{SRC}/{k}-*.glb')[0],60)
    c=cache[k];ix={n:i for i,n in enumerate(c.names)};K=[ix[n] for n in KEEP]
    if rest is None:
        N=c.j['nodes'];rest=[(N[i].get('translation',[0,0,0]),N[i].get('rotation',[0,0,0,1])) for i in K]
        par=[KEEP.index(c.names[c.par[i]]) if c.par[i]>=0 and c.names[c.par[i]] in KEEP else -1 for i in K]
    W,P=c.world();a*=2;b=min(b*2,c.n-1)
    if loop: # cari titik sambung terbaik
        L=b-a;best=None
        rel=P[:,K]-P[:,[ix['pelvis']]]*[1,0,1]
        lo=min(L-10,40 if name=='run' else 50 if name=='walk' else 40)
        for i in range(a,a+(L-lo)+1 if name in('run','walk') else a+20):
            for j in range(i+lo,b+1):
                v=np.abs(rel[i]-rel[j]).mean()+.5*np.abs((rel[i+1]-rel[i])-(rel[j]-rel[j-1])).mean()*6-(0 if name in('run','walk') else .00006*(j-i))
                if best is None or v<best[0]: best=(v,i,j)
        _,a,b=best
    f=np.arange(a,b+1);R=c.R[f][:,K].copy();pw=P[f,ix['pelvis']].copy();rw=W[f,ix['pelvis']].copy()
    # hadap +Z di frame awal
    s=P[a,ix['thigh_l']]-P[a,ix['thigh_r']];
    if name in('run','walk'):
        d=P[b,ix['pelvis']]-P[a,ix['pelvis']];h=np.arctan2(d[0],d[2]);speed=np.hypot(d[0],d[2])/((b-a)/60)
    elif name in('cut','rise','sweepL','sweepR','thrust','slashA','slashB','idle','guard','jab','cross','body','kickR','kickL','charge','cast','bat','throw'):
        # petarung berdiri menyamping: arah = arah pandang kepala rata-rata
        hz=qrot(W[f,ix['Head']],np.array([[0,0,1.]]));hz=hz.mean(0);h=np.arctan2(hz[0],hz[2])
    else: h=np.arctan2(-s[2],s[0])
    if name in('roll','jumpkick','spinkick','tornado'):
        d=P[b,ix['pelvis']]-P[a,ix['pelvis']];h=np.arctan2(d[0],d[2])
    q=yaw(-h);pw=pw-[pw[0,0],0,pw[0,2]];pw=qrot(np.tile(q,(len(f),1)),pw);rw=qmul(np.tile(q,(len(f),1)),rw)
    t=np.linspace(0,1,len(f))[:,None];dist=pw[-1].copy()
    if name not in('fall',): pw[:,[0,2]]-=pw[-1,[0,2]]*t
    if loop: pw[:,[0,2]]-=pw[:,[0,2]].mean(0)
    rr=np.array(rest[0][1]);R[:,0]=rr;R[:,1]=qmul(np.tile(conj(rr),(len(f),1)),rw);T=qrot(np.tile(conj(rr),(len(f),1)),pw-rest[0][0])
    if loop: # haluskan sambungan
        m=max(4,len(f)//6)
        for i in range(m):
            w=(i+1)/m;k2=len(f)-m+i
            for z in range(len(K)): R[k2,z]=slerp(R[k2,z],R[0,z],w*w*(3-2*w))
            T[k2]=T[k2]*(1-w*w*(3-2*w))+T[0]*w*w*(3-2*w)
    # resample 30fps setelah kecepatan
    dur=(len(f)-1)/60/sp;n=max(2,int(round(dur*30))+1);u=np.linspace(0,len(f)-1,n);i0=np.minimum(u.astype(int),len(f)-2);fr=u-i0
    R2=np.stack([[slerp(R[i,z],R[i+1,z],w) for z in range(len(K))] for i,w in zip(i0,fr)]);T2=T[i0]*(1-fr)[:,None]+T[i0+1]*fr[:,None]
    for z in range(len(K)):
        for i in range(1,n):
            if R2[i,z]@R2[i-1,z]<0: R2[i,z]*=-1
    out[name]=(np.linspace(0,dur,n),R2,T2)
    print(name,f'f{a/2:.0f}-{b/2:.0f} {dur:.2f}s jarak {np.hypot(dist[0],dist[2]):.2f}m')
def write():
    buf=bytearray();bv=[];ac=[]
    def add(a,typ,mm=False,ct=5126,norm=False):
        while len(buf)%4: buf.append(0)
        bv.append({'buffer':0,'byteOffset':len(buf),'byteLength':a.nbytes});buf.extend(a.tobytes())
        x={'bufferView':len(bv)-1,'componentType':ct,'count':len(a),'type':typ}
        if norm: x['normalized']=True
        if mm: x['min']=[float(a.min())];x['max']=[float(a.max())]
        ac.append(x);return len(ac)-1
    nodes=[{'name':n,'translation':[float(x) for x in rest[i][0]],'rotation':[float(x) for x in rest[i][1]]} for i,n in enumerate(KEEP)]
    for i,p in enumerate(par):
        if p>=0: nodes[p].setdefault('children',[]).append(i)
    an=[]
    for nm,(t,R,T) in out.items():
        ti=add(t.astype('<f4'),'SCALAR',True);sm=[];ch=[]
        for z in range(1,len(KEEP)):
            sm.append({'input':ti,'output':add(np.round(R[:,z]*32767).astype('<i2'),'VEC4',ct=5122,norm=True)});ch.append({'sampler':len(sm)-1,'target':{'node':z,'path':'rotation'}})
        sm.append({'input':ti,'output':add(T.astype('<f4'),'VEC3')});ch.append({'sampler':len(sm)-1,'target':{'node':1,'path':'translation'}})
        an.append({'name':nm,'samplers':sm,'channels':ch})
    while len(buf)%4: buf.append(0)
    j={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':nodes,'animations':an,'bufferViews':bv,'accessors':ac,'buffers':[{'byteLength':len(buf)}]}
    js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
    open('game/assets/anims.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+bytes(buf))
write()
