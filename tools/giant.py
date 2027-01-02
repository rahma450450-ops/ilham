"""Pemahat raksasa: bentuk dasar digabung (voxel), dikikis noise, diwarnai, dipasang kaku ke tulang, lalu AO + GLB ber-skin."""
import bpy,bmesh,json,struct,numpy as np
from mathutils import Vector,Matrix,Euler
A=np.array
def rgb(h): c=A([int(h[i:i+2],16)/255 for i in(1,3,5)]);return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def R(x=0,y=0,z=0): return A(Euler(np.radians([x,y,z]),'XYZ').to_matrix())
def hsh(i): i=i.astype(np.int64);n=(i[...,0]*374761393+i[...,1]*668265263+i[...,2]*1274126177)&0xffffffff;n=((n^(n>>13))*1274126177)&0xffffffff;return ((n^(n>>16))&0xffff)/65535
def vn(p):
    i=np.floor(p);f=p-i;f=f*f*(3-2*f);o=0
    for x in(0,1):
        for y in(0,1):
            for z in(0,1): o=o+hsh(i+[x,y,z])*(f[:,0] if x else 1-f[:,0])*(f[:,1] if y else 1-f[:,1])*(f[:,2] if z else 1-f[:,2])
    return o
def fbm(p,o=4): return sum(vn(p*2**k+k*17.3)*.5**k for k in range(o))/sum(.5**k for k in range(o))
def vor(p,s=1,seed=0): # jarak ke tepi sel voronoi (retakan)
    q=p/s;i=np.floor(q);d=[]
    for x in(-1,0,1):
        for y in(-1,0,1):
            for z in(-1,0,1):
                c=i+[x,y,z];o=np.stack([hsh(c+seed),hsh(c+seed+91),hsh(c+seed+173)],1);d.append(np.linalg.norm(c+o-q,axis=1))
    d=np.sort(np.stack(d,1),1);return d[:,1]-d[:,0]
def mix(a,b,t): t=np.clip(t,0,1)[:,None];return a*(1-t)+b*t
def link(V,F,name='p',fix=True):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(map(float,v)) for v in V],[],[tuple(f) for f in F]);o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
    if fix: bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    return o
def ell(c,r,Rm=None,sub=3):
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1);V=A([v.co for v in bm.verts]);F=[[v.index for v in f.verts] for f in bm.faces];bm.free();r=np.broadcast_to(A(r,float),3)
    V=V*r; V=V@(Rm.T if Rm is not None else np.eye(3))+A(c);return link(V,F)
def box(c,s,Rm=None,taper=1,bevel=0):
    V=A([[x*(taper if y>0 else 1),y,z*(taper if y>0 else 1)] for x in(-.5,.5) for y in(-.5,.5) for z in(-.5,.5)])*A(s);V=V@(Rm.T if Rm is not None else np.eye(3))+A(c)
    o=link(V,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)])
    if bevel: m=o.modifiers.new('b','BEVEL');m.width=bevel;m.segments=2;ap(o)
    return o
def tube(P,rad,seg=10,flat=1,up=(0,0,1),cap=True,twist=0):
    P=A(P,float);n=len(P);r=np.broadcast_to(A(rad,float),n);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9;u=A(up,float);V=[]
    for i in range(n):
        a=u-T[i]*(u@T[i]);
        if np.linalg.norm(a)<1e-4: a=A([1,0,0])-T[i]*T[i][0]
        a/=np.linalg.norm(a);b=np.cross(T[i],a);u=a
        for k in range(seg): h=2*np.pi*k/seg+twist*i/n;V.append(P[i]+(a*np.cos(h)*flat+b*np.sin(h))*max(r[i],1e-3))
    F=[(i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k) for i in range(n-1) for k in range(seg)]
    if cap: F+=[tuple(range(seg))[::-1],tuple((n-1)*seg+k for k in range(seg))]
    return link(V,F)
def cone(a,b,r0,r1,seg=10,**k): return tube([a,b],[r0,r1],seg,**k)
def ring(c,ax,r,t,seg=36,ts=8,sq=None):
    a=A(ax,float)/np.linalg.norm(ax);u=np.cross(a,[0,0,1] if abs(a[2])<.9 else [0,1,0]);u/=np.linalg.norm(u);v=np.cross(a,u);V=[];tw,th=sq or (t,t)
    for i in range(seg):
        h=2*np.pi*i/seg;d=u*np.cos(h)+v*np.sin(h)
        for k in range(ts): g=2*np.pi*k/ts+np.pi/ts;V.append(A(c)+d*(r+tw*np.cos(g))+a*th*np.sin(g))
    return link(V,[(i*ts+k,((i+1)%seg)*ts+k,((i+1)%seg)*ts+(k+1)%ts,i*ts+(k+1)%ts) for i in range(seg) for k in range(ts)])
def gear(c,ax,r,th,n=14,hole=.45,tooth=.16):
    a=A(ax,float)/np.linalg.norm(ax);u=np.cross(a,[0,0,1] if abs(a[2])<.9 else [0,1,0]);u/=np.linalg.norm(u);v=np.cross(a,u);V=[];m=n*4
    for s in(-1,1):
        for i in range(m): h=2*np.pi*i/m;q=r*(1 if i%4<2 else 1-tooth);V.append(A(c)+(u*np.cos(h)+v*np.sin(h))*q+a*th/2*s)
        for i in range(m): h=2*np.pi*i/m;V.append(A(c)+(u*np.cos(h)+v*np.sin(h))*r*hole+a*th/2*s)
    F=[]
    for i in range(m): j=(i+1)%m;F+=[(i,j,m+j,m+i),(2*m+i,3*m+i,3*m+j,2*m+j),(i,2*m+i,2*m+j,j),(m+i,m+j,3*m+j,3*m+i)]
    return link(V,F)
def blade(a,b,w,th,up=(0,0,1),n=10,tip=.25,curve=0,base=.6):
    """Bilah pipih dari a ke b; lebar w, tebal th, 'up' = arah datar."""
    a=A(a,float);b=A(b,float);d=b-a;L=np.linalg.norm(d);d/=L;u=A(up,float);u=u-d*(u@d);u/=np.linalg.norm(u);s=np.cross(d,u);V=[]
    for i in range(n+1):
        t=i/n;k=w*(base+(1-base)*np.sin(min(1,t*3)*np.pi/2))*(1 if t<1-tip else max(.02,(1-t)/tip)**.8);c=a+d*L*t+s*curve*np.sin(t*np.pi)
        V+=[c-s*k/2,c+u*th/2*(1-t*.6),c+s*k/2,c-u*th/2*(1-t*.6)]
    return link(V,[(i*4+k,i*4+(k+1)%4,i*4+4+(k+1)%4,i*4+4+k) for i in range(n) for k in range(4)]+[(3,2,1,0),(n*4,n*4+1,n*4+2,n*4+3)])
def ap(o):
    bpy.context.view_layer.objects.active=o
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
def join(os):
    for o in bpy.data.objects: o.select_set(False)
    for o in os: o.select_set(True)
    bpy.context.view_layer.objects.active=os[0];
    if len(os)>1: bpy.ops.object.join()
    return os[0]
def co(o): V=np.empty(len(o.data.vertices)*3,'f');o.data.vertices.foreach_get('co',V);N=np.empty_like(V);o.data.vertex_normals.foreach_get('vector',N);return V.reshape(-1,3).astype(float),N.reshape(-1,3).astype(float)
class Giant:
    def __init__(s,name,bones,q=1):
        """bones: {nama:(induk,(x,y,z) poros dunia)}"""
        bpy.ops.wm.read_factory_settings(use_empty=True);s.name=name;s.bones=bones;s.names=list(bones);s.parts=[];s.q=q
    def put(s,os,bone,col,vox=0,amp=0,ns=1,tris=None,smooth=35,facet=0):
        """Gabung bentuk -> satu part. vox=ukuran voxel peleburan; amp/ns=kikisan noise; col=warna atau fungsi(P,N)->(rgb,emisi)"""
        o=join(os if isinstance(os,list) else [os])
        if vox:
            m=o.modifiers.new('r','REMESH');m.mode='VOXEL';m.voxel_size=vox;ap(o)
        if amp:
            V,N=co(o);d=(fbm(V/ns)-.5)*2*amp
            if facet: d-=np.clip(.16-vor(V,ns*facet),0,1)*amp*5
            o.data.vertices.foreach_set('co',(V+N*d[:,None]).astype('f').ravel());o.data.update()
        if tris:
            tris=int(tris*s.q);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free();n=len(o.data.polygons)
            if n>tris: m=o.modifiers.new('d','DECIMATE');m.ratio=tris/n;ap(o)
        V,N=co(o);n=len(V);r=col(V,N) if callable(col) else (A(col,float)[:3],col[3] if len(col)>3 else 0)
        C=np.c_[np.broadcast_to(r[0],(n,3)),np.broadcast_to(r[1],n)];me=o.data
        li=np.empty(len(me.loops),int);me.loops.foreach_get('vertex_index',li);ca=me.color_attributes.new('Col','FLOAT_COLOR','CORNER');ca.data.foreach_set('color',C[li].astype('f').ravel())
        b=me.attributes.new('bone','INT','POINT');b.data.foreach_set('value',np.full(n,s.names.index(bone),'i'))
        for q in bpy.data.objects: q.select_set(False)
        o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.shade_smooth_by_angle(angle=np.radians(smooth));s.parts.append(o);return o
    def finish(s,out,ao=4,dark=.35,spread=None):
        o=join(s.parts);me=o.data;bm=bmesh.new();bm.from_mesh(me);bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
        n=len(me.loops);C=np.empty(n*4,'f');me.color_attributes['Col'].data.foreach_get('color',C);C=C.reshape(-1,4);li=np.empty(n,int);me.loops.foreach_get('vertex_index',li)
        sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=20;sc.cycles.device='CPU';w=bpy.data.worlds.new('w');sc.world=w;w.light_settings.distance=ao
        m=bpy.data.materials.new('m');me.materials.clear();me.materials.append(m);ac=me.color_attributes.new('AO','FLOAT_COLOR','CORNER');me.color_attributes.active_color=ac;o.select_set(True);bpy.context.view_layer.objects.active=o
        bpy.ops.object.bake(type='AO',target='VERTEX_COLORS');a=np.empty(n*4,'f');me.color_attributes['AO'].data.foreach_get('color',a);a=a.reshape(-1,4)[:,0];a=(np.bincount(li,a)/np.maximum(np.bincount(li),1))[li][:,None]
        C[:,:3]*=dark+(1-dark)*np.clip(a*1.25,0,1);V,VN=co(o);N=np.empty(n*3,'f');me.corner_normals.foreach_get('vector',N);N=N.reshape(-1,3);B=np.empty(len(V),'i');me.attributes['bone'].data.foreach_get('value',B)
        k=np.concatenate([li[:,None],np.round(N*10),np.round(C*64)],1).astype(np.int64);_,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1);v=li[ix]
        srgb=np.where(C[ix,:3]<=.0031308,C[ix,:3]*12.92,1.055*np.clip(C[ix,:3],0,1)**(1/2.4)-.055);writeskin(out,s.name,s.bones,V[v],N[ix],np.c_[srgb,C[ix,3]],B[v],inv)
        print(s.name,'tris',len(inv)//3,'verts',len(ix),'tulang',len(s.names),'tinggi %.1f'%V[:,1].max())
def writeskin(out,name,bones,P,N,C,B,inv):
    buf=bytearray();bv=[];ac=[];nm=list(bones)
    def add(a,typ,ct,norm=False,tgt=34962,mm=False):
        while len(buf)%4: buf.append(0)
        v={'buffer':0,'byteOffset':len(buf),'byteLength':a.nbytes}
        if tgt: v['target']=tgt
        bv.append(v);buf.extend(a.tobytes());x={'bufferView':len(bv)-1,'componentType':ct,'count':len(a),'type':typ}
        if norm: x['normalized']=True
        if mm: x['min']=a.min(0).tolist();x['max']=a.max(0).tolist()
        ac.append(x);return len(ac)-1
    n=len(P);J=np.zeros((n,4),'u1');J[:,0]=B;W=np.zeros((n,4),'u1');W[:,0]=255
    at={'POSITION':add(P.astype('<f4'),'VEC3',5126,mm=True),'NORMAL':add(np.concatenate([np.round(N*127),np.zeros((n,1))],1).astype('i1'),'VEC4',5120,True),'COLOR_0':add(np.round(np.clip(C,0,1)*255).astype('u1'),'VEC4',5121,True),'JOINTS_0':add(J,'VEC4',5121),'WEIGHTS_0':add(W,'VEC4',5121,True)}
    ac[at['NORMAL']]['type']='VEC3';bv[ac[at['NORMAL']]['bufferView']]['byteStride']=4
    big=n>65535;idx=add(inv.astype('<u4' if big else '<u2'),'SCALAR',5125 if big else 5123,tgt=34963)
    IB=[]
    for b in nm: m=np.eye(4);m[:3,3]=-A(bones[b][1],float);IB.append(m.T.ravel())
    ib=add(A(IB).astype('<f4'),'MAT4',5126,tgt=None);nodes=[]
    for b in nm:
        p,c=bones[b];t=A(c,float)-(A(bones[p][1],float) if p else 0);x={'name':b,'translation':t.tolist()};ch=[nm.index(q) for q in nm if bones[q][0]==b]
        if ch: x['children']=ch
        nodes.append(x)
    nodes.append({'name':name,'mesh':0,'skin':0});roots=[i for i,b in enumerate(nm) if not bones[b][0]]
    j={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':roots+[len(nodes)-1]}],'nodes':nodes,'skins':[{'joints':list(range(len(nm))),'inverseBindMatrices':ib}],'meshes':[{'primitives':[{'attributes':at,'indices':idx}]}],'bufferViews':bv,'accessors':ac,'buffers':[{'byteLength':0}]}
    while len(buf)%4: buf.append(0)
    j['buffers'][0]['byteLength']=len(buf);js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
    open(out,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+bytes(buf))

def bake(o,ao,dark):
    me=o.data;bm=bmesh.new();bm.from_mesh(me);bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(me);bm.free();n=len(me.loops);C=np.empty(n*4,'f');me.color_attributes['Col'].data.foreach_get('color',C);C=C.reshape(-1,4);li=np.empty(n,int);me.loops.foreach_get('vertex_index',li)
    sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.device='CPU';w=sc.world or bpy.data.worlds.new('w');sc.world=w;w.light_settings.distance=ao
    m=bpy.data.materials.new('m');me.materials.clear();me.materials.append(m);ac=me.color_attributes.new('AO','FLOAT_COLOR','CORNER');me.color_attributes.active_color=ac
    for q in bpy.data.objects: q.select_set(False);q.hide_render=q is not o
    o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='AO',target='VERTEX_COLORS');a=np.empty(n*4,'f');me.color_attributes['AO'].data.foreach_get('color',a);a=a.reshape(-1,4)[:,0];a=(np.bincount(li,a)/np.maximum(np.bincount(li),1))[li][:,None]
    C[:,:3]*=dark+(1-dark)*np.clip(a*1.25,0,1);V,_=co(o);N=np.empty(n*3,'f');me.corner_normals.foreach_get('vector',N);N=N.reshape(-1,3)
    k=np.concatenate([li[:,None],np.round(N*10),np.round(C*48)],1).astype(np.int64);_,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1);srgb=np.where(C[ix,:3]<=.0031308,C[ix,:3]*12.92,1.055*np.clip(C[ix,:3],0,1)**(1/2.4)-.055)
    return V[li[ix]],N[ix],np.c_[srgb,C[ix,3]],inv
def writestatic(out,M):
    buf=bytearray();bv=[];ac=[];ms=[];nd=[]
    def add(a,typ,ct,norm=False,st=0,mm=None):
        while len(buf)%4: buf.append(0)
        v={'buffer':0,'byteOffset':len(buf),'byteLength':a.nbytes}
        if st: v['byteStride']=st
        bv.append(v);buf.extend(a.tobytes());x={'bufferView':len(bv)-1,'componentType':ct,'count':len(a),'type':typ}
        if norm: x['normalized']=True
        if mm is not None: x['min']=mm.min(0).tolist();x['max']=mm.max(0).tolist()
        ac.append(x);return len(ac)-1
    for k,(P,N,C,I) in M.items():
        n=len(P);P=P.astype('<f4');at={'POSITION':add(P,'VEC3',5126,mm=P),'NORMAL':add(np.concatenate([np.round(N*127),np.zeros((n,1))],1).astype('i1'),'VEC3',5120,True,4),'COLOR_0':add(np.round(np.clip(C,0,1)*255).astype('u1'),'VEC4',5121,True)}
        b=n>65535;ms.append({'primitives':[{'attributes':at,'indices':add(I.astype('<u4' if b else '<u2'),'SCALAR',5125 if b else 5123)}]});nd.append({'name':k,'mesh':len(ms)-1})
    while len(buf)%4: buf.append(0)
    j={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':list(range(len(nd)))}],'nodes':nd,'meshes':ms,'bufferViews':bv,'accessors':ac,'buffers':[{'byteLength':len(buf)}]};js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
    open(out,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+bytes(buf))
