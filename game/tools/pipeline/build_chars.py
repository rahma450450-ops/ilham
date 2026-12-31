# Rocketbox avatar -> GLB ringkas (meter, tulang dirampingkan, kepala terpisah) + tekstur PNG
import sys,io,os,json,struct
sys.path.insert(0,'/tmp/claude-0/s/233550752232/scratchpad')
from gl import *
from PIL import Image
KEEP=['Pelvis','Spine','Spine1','Spine2','Neck','Head','MJaw','LEye','REye','LEyeBlinkTop','REyeBlinkTop']
for s in 'LR':
    KEEP+=[s+' '+n for n in ['Clavicle','UpperArm','Forearm','Hand','Thigh','Calf','Foot','Toe0']]
    KEEP+=['%s Finger%s'%(s,x) for x in ['0','01','02','1','11','12','2','21','22','3','31','32','4','41','42']]
REF_H=0.89518481
def nm(b): return b.replace('Bip01 ','').replace(' ','_')
def globs(g):
    c={}
    def f(i):
        if i in c: return c[i]
        t,q,s=g.trs(i); p=g.par.get(i)
        if p is None: r=(t,q,s)
        else:
            pt,pq,ps=f(p); r=(pt+qr(pq,ps*t),qm(pq,q),ps*s)
        c[i]=r; return r
    for i in range(len(g.nodes)): f(i)
    return c
MORPH={'Talk':[('AA_VI_10_aa',.9)],'Blink':[('AK_09_EyeBlinkLeft',1),('AK_10_EyeBlinkRight',1)],'Fear':[('AU_27_MouthStretch',.55),('AU_05_UpperLidRaiser',1),('AK_03_BrowInnerUp',1),('AU_20_LipStretcher',.5)]}
def rd(g,i):
    a=g.j['accessors'][i]
    if 'sparse' not in a: return g.acc(i)
    r=np.zeros((a['count'],NC[a['type']])); sp=a['sparse']; v=g.j['bufferViews'][sp['indices']['bufferView']]; w=g.j['bufferViews'][sp['values']['bufferView']]
    ix=np.frombuffer(g.b,CT[sp['indices']['componentType']],sp['count'],v.get('byteOffset',0)+sp['indices'].get('byteOffset',0)); d=np.dtype(CT[a['componentType']]); va=np.frombuffer(g.b,d,sp['count']*r.shape[1],w.get('byteOffset',0)+sp['values'].get('byteOffset',0)).reshape(-1,r.shape[1]).astype(float)
    if a.get('normalized'): va/=np.iinfo(d).max
    r[ix]=va; return r
def load(f,morph=MORPH):
    g=G(f); gb=globs(g); k=0
    order=[]; 
    H=gb[g.name['Bip01 Pelvis']][0][1]; sc=REF_H/H
    names=[nm('Bip01 '+k) for k in KEEP]; idx={n:i for i,n in enumerate(names)}
    def kept(i):
        while i is not None:
            n=g.nodes[i].get('name','')
            if n.startswith('Bip01 ') and nm(n) in idx: return idx[nm(n)]
            i=g.par.get(i)
        return 0
    P=np.zeros((len(names),3)); Q=np.zeros((len(names),4)); par=[-1]*len(names)
    for n,i in idx.items():
        node=g.name['Bip01 '+KEEP[i]]; P[i]=gb[node][0]*sc; Q[i]=gb[node][1]/np.linalg.norm(gb[node][1])
        par[i]=kept(g.par[node]) if n!='Pelvis' else -1
    prims=[]
    for ni,nd in enumerate(g.nodes):
        if 'mesh' not in nd: continue
        sk=g.j['skins'][nd['skin']]; js=sk['joints']; ibm=g.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
        M=[]
        for a,j in enumerate(js):
            t,q,s=gb[j]; m=np.eye(4); R=np.stack([qr(q,e) for e in np.eye(3)],1); m[:3,:3]=R*s; m[:3,3]=t; M.append(m@ibm[a])
        M=np.array(M); remap=np.array([kept(j) for j in js])
        for p in g.j['meshes'][nd['mesh']]['primitives']:
            A=p['attributes']; pos=g.acc(A['POSITION']); nor=g.acc(A['NORMAL']); uv=g.acc(A['TEXCOORD_0']); J=g.acc(A['JOINTS_0']).astype(int); W=g.acc(A['WEIGHTS_0']); W/=np.maximum(W.sum(1,keepdims=True),1e-9)
            B=(M[J]*W[...,None,None]).sum(1); pos=(np.einsum('nij,nj->ni',B[:,:3,:3],pos)+B[:,:3,3])*sc; nor=np.einsum('nij,nj->ni',B[:,:3,:3],nor); nor/=np.linalg.norm(nor,axis=1,keepdims=True)+1e-9
            W2=np.zeros((len(pos),len(names))); 
            for c in range(4): np.add.at(W2,(np.arange(len(pos)),remap[J[:,c]]),W[:,c])
            jj=np.argsort(-W2,1)[:,:4]; ww=np.take_along_axis(W2,jj,1); ww/=ww.sum(1,keepdims=True)
            mat=g.j['materials'][p['material']]; kind=[k for k in('body','head','opacity') if k in mat['name']]; kind=kind[0] if kind else 'body'
            while any(q['kind']==kind and q['mat']!=mat['name'] for q in prims): kind=kind+'x'
            ims={}
            def tex(t):
                im=g.j['images'][(lambda T:T.get('source',(T.get('extensions') or {}).get('EXT_texture_webp',{}).get('source')))(g.j['textures'][t['index']])]; v=g.j['bufferViews'][im['bufferView']]; o=v.get('byteOffset',0); return Image.open(io.BytesIO(g.b[o:o+v['byteLength']]))
            if 'baseColorTexture' in mat['pbrMetallicRoughness']: ims['c']=tex(mat['pbrMetallicRoughness']['baseColorTexture'])
            if 'normalTexture' in mat: ims['n']=tex(mat['normalTexture'])
            mo={}
            tn=(g.j['meshes'][nd['mesh']].get('extras') or {}).get('targetNames')
            if tn and 'targets' in p:
                for k,l in morph.items():
                    dl=sum(w*rd(g,p['targets'][tn.index(x)]['POSITION']) for x,w in l); mo[k]=np.einsum('nij,nj->ni',B[:,:3,:3],dl)*sc
            else: mo={k:np.zeros_like(pos) for k in morph}
            prims.append(dict(mo=mo,mat=mat['name'],kind=kind,pos=pos,nor=nor,uv=uv,j=jj,w=ww,idx=g.acc(p['indices']).astype(int).reshape(-1,3),ims=ims))
    return dict(names=names,par=par,P=P,Q=Q,prims=prims)
def write(path,sk,meshes):
    """meshes: list of (name,[(matname,prim)])"""
    buf=bytearray(); bv=[]; ac=[]
    def add(a,ct,ty,tgt=None,mm=False):
        while len(buf)%4: buf.append(0)
        d=a.tobytes(); v={'buffer':0,'byteOffset':len(buf),'byteLength':len(d)}; 
        if tgt: v['target']=tgt
        bv.append(v); buf.extend(d); x={'bufferView':len(bv)-1,'componentType':ct,'count':len(a),'type':ty}
        if mm: x['min']=a.min(0).tolist(); x['max']=a.max(0).tolist()
        ac.append(x); return len(ac)-1
    nodes=[]; n=len(sk['names'])
    for i in range(n):
        p=sk['par'][i]; t,q=sk['P'][i],sk['Q'][i]
        if p>=0: t=qr(qc(sk['Q'][p]),t-sk['P'][p]); q=qm(qc(sk['Q'][p]),q)
        nd={'name':sk['names'][i],'translation':[float(x) for x in t],'rotation':[float(x) for x in q]}
        ch=[k for k in range(n) if sk['par'][k]==i]
        if ch: nd['children']=ch
        nodes.append(nd)
    ibm=[]
    for i in range(n):
        R=np.stack([qr(sk['Q'][i],e) for e in np.eye(3)],1); m=np.eye(4); m[:3,:3]=R.T; m[:3,3]=-R.T@sk['P'][i]; ibm.append(m.T.reshape(-1))
    ib=add(np.array(ibm,np.float32),5126,'MAT4')
    mats=[];ms=[];mn=[]
    for name,ps in meshes:
        pr=[]; mk=list(next((p['mo'] for _,p in ps if p.get('mo')),{})) if name=='MHead' else []
        for mname,p in ps:
            if mname not in [m['name'] for m in mats]: mats.append({'name':mname})
            A={'POSITION':add(p['pos'].astype(np.float32),5126,'VEC3',34962,True),'NORMAL':add(p['nor'].astype(np.float32),5126,'VEC3',34962),'TEXCOORD_0':add(p['uv'].astype(np.float32),5126,'VEC2',34962),'JOINTS_0':add(p['j'].astype(np.uint8),5121,'VEC4',34962),'WEIGHTS_0':add(p['w'].astype(np.float32),5126,'VEC4',34962)}
            pr.append({'attributes':A,'indices':add(p['idx'].astype(np.uint32).reshape(-1),5125,'SCALAR',34963),'material':[m['name'] for m in mats].index(mname)})
            if mk: pr[-1]['targets']=[{'POSITION':add(p.get('mo',{}).get(k,np.zeros_like(p['pos'])).astype(np.float32),5126,'VEC3',None,True)} for k in mk]
        ms.append({'name':name,'primitives':pr,**({'weights':[0]*len(mk),'extras':{'targetNames':mk}} if mk else {})}); nodes.append({'name':name,'mesh':len(ms)-1,'skin':0}); mn.append(len(nodes)-1)
    root={'name':'Rig','children':[0]+mn}; nodes.append(root)
    j={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':[len(nodes)-1]}],'nodes':nodes,'meshes':ms,'materials':mats,'skins':[{'joints':list(range(n)),'inverseBindMatrices':ib,'skeleton':0}],'accessors':ac,'bufferViews':bv,'buffers':[{'byteLength':len(buf)}]}
    js=json.dumps(j).encode(); js+=b' '*(-len(js)%4); buf+=b'\0'*(-len(buf)%4)
    open(path,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x004E4942)+bytes(buf))
def sub(p,mask):
    f=p['idx'][mask]; u,inv=np.unique(f,return_inverse=True); r={k:p[k][u] for k in('pos','nor','uv','j','w')}; r['idx']=inv.reshape(-1,3); r['mo']={k:v[u] for k,v in p.get('mo',{}).items()}; return r
def disc(c,r,nrm,bone,rz=1.15,n=14):
    a=np.linspace(0,2*np.pi,n,endpoint=False); pos=np.vstack([c,c+np.stack([np.cos(a)*r,0*a,np.sin(a)*r*rz],1)]); uv=np.vstack([[.5,.5],np.stack([.5+.5*np.cos(a),.5+.5*np.sin(a)],1)])
    idx=[[0,1+i,1+(i+1)%n] if nrm<0 else [0,1+(i+1)%n,1+i] for i in range(n)]
    j=np.zeros((n+1,4),int); j[:,0]=bone; w=np.zeros((n+1,4)); w[:,0]=1
    return dict(pos=pos,nor=np.tile([0,nrm,0],(n+1,1)).astype(float),uv=uv,j=j,w=w,idx=np.array(idx))
def split(sk):
    N=sk['names'].index('Neck'); Hd=sk['names'].index('Head'); cut=sk['P'][Hd][1]-0.035
    cz=sk['P'][N][2]*.5+sk['P'][Hd][2]*.5
    body=[];head=[]
    for p in sk['prims']:
        cen=p['pos'][p['idx']].mean(1); ab=(cen[:,1]>cut)&(np.abs(cen[:,0])<.2)
        if ab.any(): head.append((p['kind'],sub(p,ab)))
        if (~ab).any(): body.append((p['kind'],sub(p,~ab)))
    # jari-jari leher dari vertex dekat bidang potong
    v=np.vstack([p['pos'] for p in sk['prims'] if p['kind']=='head']); r=v[np.abs(v[:,1]-cut)<.012]
    if len(r)>5: c=np.array([0,cut,(r[:,2].min()+r[:,2].max())/2]); rx=(np.percentile(r[:,0],95)-np.percentile(r[:,0],5))/2*.97; rx=min(rx,.068); rz=min((np.percentile(r[:,2],95)-np.percentile(r[:,2],5))/2*.97,rx*1.2); c[2]=np.percentile(r[:,2],97)-rz
    else: c=np.array([0,cut,cz]); rx=.055; rz=.06
    body.append(('gore',disc(c+[0,-.004,0],rx,1,N,rz/rx))); head.append(('gore',disc(c+[0,.004,0],rx,-1,Hd,rz/rx)))
    return [('MBody',body),('MHead',head)],c
if __name__=='__main__':
    out='/home/user/ilham/game/assets/chars'; os.makedirs(out,exist_ok=True)
    for f in sys.argv[1:]:
        a=os.path.basename(f)[:-4]; sk=load(f); ms,c=split(sk)
        write(f'{out}/{a}.glb',sk,ms)
        for p in sk['prims']:
            for k,im in p['ims'].items():
                im=im.convert('RGBA' if p['kind'].startswith('opacity') and k=='c' else 'RGB').resize((512,512),Image.LANCZOS)
                if p['kind'].startswith('opacity') and k=='n': continue
                im.save(f"{out}/{a}_{p['kind']}_{k}.png")
        print(a,'tris',sum(len(p['idx']) for p in sk['prims']),'kinds',[p['kind'] for p in sk['prims']],'cut',np.round(c,3), 'top',round(max(p['pos'][:,1].max() for p in sk['prims']),3))
