import sys,io,os,json,struct
sys.path.insert(0,'/tmp/claude-0/s/233550752232/scratchpad')
from gl import *
from build_chars import globs
from PIL import Image
O='/home/user/ilham/game/assets/props'; os.makedirs(O,exist_ok=True)
# nama: (sumber, tinggi target m, rotY)
P={'ranjang':('furniture__Bed',.72,0),'ranjang_besar':('furniture__BedKing',.78,0),'rak_buku':('furniture__BookCaseBooks',1.9,0),'rak_besar':('furniture__BookCaseLargeBooks',2.1,0),'kursi':('furniture__Chair',.95,0),'kursi_empuk':('furniture__ChairCushioned',1.0,0),'lemari':('furniture__Closet',2.0,0),'lemari2':('furniture__Closet2',1.9,0),'meja_kopi':('furniture__CoffeeTable',.45,0),'lampu':('furniture__Lamp',1.6,0),'lampu_meja':('furniture__Lamp2',.5,0),'tanaman':('furniture__Plant',1.2,0),'sofa':('furniture__Sofa',.9,0),'sofa_panjang':('furniture__SofaLong',.9,0),'bangku':('furniture__Stool',.7,0),'meja':('furniture__Table',.78,0),'vas':('furniture__Vase',.4,0),
'kapak':('survival__Axe',.85,0),'pisau':('survival__Knife',.34,0),'telepon':('survival__Phone',.2,0),'radio':('survival__Radio',.35,0),'jerigen':('survival__GasCan',.42,0),'gas':('survival__PropaneTank',.5,0),'tong_sampah':('survival__Trashcan',.95,0),'p3k':('survival__FirstAidKit_Hard',.3,0),'sekop':('survival__Shovel',1.2,0),
'mobil1':('cars__NormalCar1',1.45,0),'mobil_sport':('cars__SportsCar',1.22,0),'mobil_polisi':('cars__Cop',1.6,0),'mobil_suv':('cars__SUV',1.8,0),'kontainer':('modulartrain__Container',2.6,0),'lampu_jalan':('modularstreets__Streetlight_Single',4.6,0),'tong':('medievaldungeon__Barrel',1.0,0),'peti':('medievalvillage__Crate',.95,0),'tengkorak':('modulardungeon__Skull',.24,0),'lilin':('medievaldungeon__Candelabrum_tall',1.5,0),'tulang':('medievaldungeon__Bones',.25,0),'pohon1':('simplenature__Tree1',5.5,0),'pohon2':('simplenature__Tree3',6,0),'semak':('simplenature__Bush1',1.0,0),'batu':('simplenature__Rock1',.8,0),'kaktus':('ultimatecrops__Cactus_4',1.8,0),'kerucut':('publictransport__TrafficCone',.6,0),'perahu':('ships__Boat',1.6,0),'pistol':('animatedguns__Revolver',.16,0)}
srgb=lambda c: np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-9,None)**(1/2.4)-.055)
sizes={}
for n,(s,h,ry) in P.items():
    f=f'q/glb/{s}.glb'
    if not os.path.exists(f): print('no',s); continue
    g=G(f); gb=globs(g); V=[];N=[];C=[];I=[];k=0
    for ni,nd in enumerate(g.nodes):
        if 'mesh' not in nd: continue
        t,q,sc=gb[ni]; Ms=None
        if 'skin' in nd:
            sk=g.j['skins'][nd['skin']]; ibm=g.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); Ms=[]
            for a,j in enumerate(sk['joints']):
                T,Q,Sx=gb[j]; m=np.eye(4); m[:3,:3]=np.stack([qr(Q,e) for e in np.eye(3)],1)*Sx; m[:3,3]=T; Ms.append(m@ibm[a])
            Ms=np.array(Ms)
        for p in g.j['meshes'][nd['mesh']]['primitives']:
            A=p['attributes']; v=g.acc(A['POSITION']); nn=g.acc(A['NORMAL']); m=g.j['materials'][p['material']]; pb=m.get('pbrMetallicRoughness',{}); c=np.array(pb.get('baseColorFactor',[1,1,1,1]))[:3]; c=np.repeat(srgb(c)[None],len(v),0)
            if 'baseColorTexture' in pb and 'TEXCOORD_0' in A:
                im=g.j['images'][g.j['textures'][pb['baseColorTexture']['index']]['source']]; bvw=g.j['bufferViews'][im['bufferView']]; o=bvw.get('byteOffset',0); im=np.asarray(Image.open(io.BytesIO(g.b[o:o+bvw['byteLength']])).convert('RGB'))/255.; uv=g.acc(A['TEXCOORD_0'])%1; c=im[np.minimum((uv[:,1]*im.shape[0]).astype(int),im.shape[0]-1),np.minimum((uv[:,0]*im.shape[1]).astype(int),im.shape[1]-1)]
            if Ms is not None:
                J=g.acc(A['JOINTS_0']).astype(int); W=g.acc(A['WEIGHTS_0']); B=(Ms[J]*W[...,None,None]).sum(1); v=np.einsum('nij,nj->ni',B[:,:3,:3],v)+B[:,:3,3]; nn=np.einsum('nij,nj->ni',B[:,:3,:3],nn)
            else: v=t+qr(q,v*sc); nn=qr(q,nn/sc)
            nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9; V.append(v);N.append(nn);C.append(c);I.append(g.acc(p['indices']).astype(int).reshape(-1)+k);k+=len(v)
    V=np.vstack(V);N=np.vstack(N);C=np.vstack(C);I=np.concatenate(I)
    if n in('kapak','pisau','sekop','pistol'):  # sumbu panjang -> Y
        ax=int(np.argmax(np.ptp(V,axis=0)))
        if ax!=1: R=np.zeros((3,3)); R[1,ax]=1; r=[i for i in range(3) if i!=ax]; R[0,r[0]]=1; R[2,r[1]]=1; R[2]*=np.linalg.det(R); V=V@R.T; N=N@R.T
    lo,hi=V.min(0),V.max(0); V=(V-[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2])*(h/(hi[1]-lo[1])); sizes[n]=[round(float(x),2) for x in np.ptp(V,axis=0)]+[len(I)//3]
    buf=bytearray();bv=[];ac=[]
    def add(a,ct,ty,mm=False):
        while len(buf)%4: buf.append(0)
        bv.append({'buffer':0,'byteOffset':len(buf),'byteLength':a.nbytes}); buf.extend(a.tobytes()); x={'bufferView':len(bv)-1,'componentType':ct,'count':len(a),'type':ty}
        if mm: x['min']=a.min(0).tolist();x['max']=a.max(0).tolist()
        ac.append(x); return len(ac)-1
    col=np.hstack([C,np.ones((len(C),1))]).astype(np.float32)
    A={'POSITION':add(V.astype(np.float32),5126,'VEC3',True),'NORMAL':add(N.astype(np.float32),5126,'VEC3'),'COLOR_0':add(col,5126,'VEC4')}
    j={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':n,'mesh':0}],'meshes':[{'name':n,'primitives':[{'attributes':A,'indices':add(I.astype(np.uint32),5125,'SCALAR')}]}],'accessors':ac,'bufferViews':bv,'buffers':[{'byteLength':len(buf)}]}
    js=json.dumps(j).encode(); js+=b' '*(-len(js)%4); buf+=b'\0'*(-len(buf)%4)
    open(f'{O}/{n}.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x004E4942)+bytes(buf))
print(sizes)
