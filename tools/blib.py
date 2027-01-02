"""Alat bantu Blender: bentuk dasar, tubuh dasar, AO, dan ekspor GLB ber-skin."""
import bpy,bmesh,json,struct,glob,numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from glb import load,acc
BONES=['root','pelvis','spine_01','spine_02','spine_03','neck_01','Head']+[b+s for s in('_l','_r') for b in('clavicle','upperarm','lowerarm','hand','thigh','calf','foot','ball')]
A=np.array
def rgb(h,e=0): # hex sRGB -> linear + emisi
    c=A([int(h[i:i+2],16)/255 for i in(1,3,5)]);return (*np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4),e)
def rot(ax,deg): return A(Matrix.Rotation(np.radians(deg),3,Vector(ax)))
class Base:
    def __init__(s,src):
        j,d=load(glob.glob(src+'/76_04-*.glb')[0]);sk=j['skins'][0]
        ibm=acc(j,d,sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype(float)
        nm=[j['nodes'][i]['name'] for i in sk['joints']];s.J=dict(zip(nm,np.linalg.inv(ibm)[:,:3,3]));s.ibm=dict(zip(nm,ibm))
        s.nodes={n['name']:n for n in j['nodes'] if n.get('name') in nm};s.nn=[n.get('name') for n in j['nodes']]
        p=max((p for m in j['meshes'] for p in m['primitives']),key=lambda p:j['accessors'][p['attributes']['POSITION']]['count'])
        V=acc(j,d,p['attributes']['POSITION']).astype(float);F=acc(j,d,p['indices']).reshape(-1,3);ji=acc(j,d,p['attributes']['JOINTS_0']);jw=acc(j,d,p['attributes']['WEIGHTS_0']).astype(float)
        W=np.zeros((len(V),len(nm)))
        for k in range(4): np.add.at(W,(np.arange(len(V)),ji[:,k]),jw[:,k])
        W/=W.sum(1,keepdims=True)
        # gabung vertex kembar (batas UV)
        key=np.round(V*2e4).astype(int);_,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1)
        V=V[ix];W=W[ix];F=inv[F];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
        # kepalkan tangan
        for sd,sg in(('_l',1),('_r',-1)):
            for f,angs in(('index',(72,95,60)),('middle',(74,98,60)),('ring',(76,98,60)),('pinky',(78,98,60)),('thumb',(0,35,45))):
                M=np.eye(4);P=V.copy();
                for q,a in enumerate(angs):
                    b=f'{f}_0{q+1}{sd}';o=s.J[b];R=rot((0,0,1),-a*sg) if f!='thumb' else rot((0,1,0),a*sg)@rot((0,0,1),-38*sg if q==0 else 0)
                    T=np.eye(4);T[:3,:3]=R;T[:3,3]=o-R@o;M=M@T
                    for bb in [b]+([f'{f}_04_leaf{sd}'] if q==2 else []):
                        i=nm.index(bb);w=W[:,i:i+1];P+=w*((V@M[:3,:3].T+M[:3,3])-V)
                V=P
            h=nm.index('hand'+sd)
            for i,n in enumerate(nm):
                if n.endswith(sd) and n.split('_')[0] in('index','middle','ring','pinky','thumb'): W[:,h]+=W[:,i];W[:,i]=0
        for a,b in(('ball_leaf_l','ball_l'),('ball_leaf_r','ball_r')): W[:,nm.index(b)]+=W[:,nm.index(a)]
        s.V=V;s.F=F;s.W=W[:,[nm.index(b) for b in BONES]]
AX={'arm':(('upperarm','lowerarm','hand'),A([0,1.455,-.068]),A([0,1,1])),'leg':(('thigh','calf','foot','ball'),A([.114,0,-.045]),A([1,0,1])),'torso':(('pelvis','spine_01','spine_02','spine_03','clavicle','neck_01'),A([0,0,-.02]),A([1,0,1]))}
class Char:
    """Satu karakter: kumpulan part dengan bobot tulang, warna sudut (rgb+emisi) dan goyangan kain."""
    def __init__(s,base,name,build={},head=1.16,tris=.5,skin='#e8b48c'):
        bpy.ops.wm.read_factory_settings(use_empty=True);s.b=base;s.name=name;s.parts=[]
        V=base.V;out=np.zeros_like(V);
        for i,b in enumerate(BONES):
            w=base.W[:,i:i+1];r=b.rsplit('_',1)[0] if b[-2:] in('_l','_r') else b;P=V
            if b=='Head': c=A([0,1.60,-.012]);P=c+(V-c)*head*A([1.0,1,1])
            for g,(bs,c,m) in AX.items():
                if r in bs:
                    k=build.get(r,build.get(g,1));c=c*A([-1 if b.endswith('_r') and g=='leg' else 1,1,1]);P=c*m+(V-c*m)*(1+(k-1)*m)
            out+=w*P
        s.V=out;s.skin=rgb(skin);s.head=head
        s.body=s.mesh(out,base.F.tolist(),s.skin,base.W,name='body')
        md=s.body.modifiers.new('d','DECIMATE');md.ratio=tris;md.use_symmetry=False;s.apply(s.body)
        s.fit()
    def fit(s):
        me=s.body.data;s.BV=A([v.co for v in me.vertices]);s.BW=s.weights(s.body);s.bvh=BVHTree.FromPolygons([v.co for v in me.vertices],[p.vertices for p in me.polygons])
    def weights(s,o):
        W=np.zeros((len(o.data.vertices),len(BONES)))
        for v in o.data.vertices:
            for g in v.groups: W[v.index,BONES.index(o.vertex_groups[g.group].name)]=g.weight
        return W
    def apply(s,o):
        bpy.context.view_layer.objects.active=o
        for m in list(o.modifiers): bpy.ops.object.modifier_apply({'object':o} if False else 'EXEC_DEFAULT',modifier=m.name)
    def mesh(s,V,F,col,W,sway=0,name='p',smooth=True,bevel=0,sub=0):
        if name=='wajah' and np.cross(A(V[F[0][1]])-V[F[0][0]],A(V[F[0][2]])-V[F[0][0]])[2]<0: F=[f[::-1] for f in F]
        me=bpy.data.meshes.new(name);me.from_pydata([tuple(v) for v in V],[],[tuple(f) for f in F]);o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
        n=len(V)
        if isinstance(W,str): w=np.zeros((n,len(BONES)));w[:,BONES.index(W)]=1;W=w
        elif W is None: W=s.auto(A(V))
        elif isinstance(W,dict):
            w=np.zeros((n,len(BONES)))
            for k,x in W.items(): w[:,BONES.index(k)]=x
            W=w/w.sum(1,keepdims=True)
        for i,b in enumerate(BONES):
            nz=np.nonzero(W[:,i]>.004)[0]
            if len(nz):
                g=o.vertex_groups.new(name=b)
                for v in nz: g.add([int(v)],float(W[v,i]),'REPLACE')
        ca=me.color_attributes.new('Col','FLOAT_COLOR','CORNER');li=np.empty(len(me.loops),int);me.loops.foreach_get('vertex_index',li)
        c=A(col,float);c=np.tile(c,(len(li),1)) if c.ndim==1 else c[li];ca.data.foreach_set('color',c.ravel())
        sa=me.attributes.new('sway','FLOAT','POINT');sa.data.foreach_set('value',np.broadcast_to(A(sway,float),n).copy())
        me.shade_smooth() if smooth else me.shade_flat()
        bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces) if name not in('body','wajah') else 0;bm.to_mesh(me);bm.free()
        if bevel: m=o.modifiers.new('b','BEVEL');m.width=bevel;m.segments=2;m.limit_method='ANGLE';m.angle_limit=.6
        if sub: m=o.modifiers.new('s','SUBSURF');m.levels=sub
        if bevel or sub: s.apply(o)
        s.parts.append(o);return o
    def auto(s,P,k=6):
        out=np.zeros((len(P),len(BONES)))
        for i,p in enumerate(P):
            d=((s.BV-p)**2).sum(1);ix=np.argpartition(d,k)[:k];w=1/(d[ix]+1e-5);out[i]=(s.BW[ix]*w[:,None]).sum(0)/w.sum()
        return out
    # ---- pewarnaan & kain yang mengikuti tubuh
    def cut(s,*pl):
        bm=bmesh.new();bm.from_mesh(s.body.data)
        for co,no in pl: bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=co,plane_no=no,dist=1e-4)
        bm.to_mesh(s.body.data);bm.free();s.fit()
    def paint(s,fn):
        me=s.body.data;ca=me.color_attributes['Col']
        for p in me.polygons:
            c=fn(*p.center)
            if c:
                for l in p.loop_indices: ca.data[l].color=c
    def shell(s,sel,off,col,thick=.006,sway=0,cx=(),cy=(),smooth=0):
        """Salin bagian tubuh, kembangkan ke luar: jaket, sepatu, sarung tangan. cx/cy = bidang potong agar tepinya rapi."""
        pl=[((k*x,0,0),(1,0,0)) for x in cx for k in(1,-1)]+[((0,y,0),(0,1,0)) for y in cy]
        if pl: s.cut(*pl)
        me=s.body.data;vs={};F=[]
        for p in me.polygons:
            if sel(*p.center): F.append([vs.setdefault(v,len(vs)) for v in p.vertices])
        ix=list(vs);V=s.BV[ix];N=A([me.vertices[i].normal for i in ix])
        o=A([off(*v) if callable(off) else off for v in V])[:,None];sw=A([sway(*v) if callable(sway) else sway for v in V]);P=V+N*o
        c=A([col(*v) for v in P]) if callable(col) else col
        if smooth: # haluskan jari kaki jadi bentuk sepatu
            nb=[set() for _ in P]
            for f in F:
                for a,b in zip(f,f[1:]+f[:1]): nb[a].add(b);nb[b].add(a)
            lo=P[:,1]<.13
            for _ in range(smooth):
                Q=A([P[list(q)].mean(0) for q in nb]);P[lo]=P[lo]*.4+Q[lo]*.6
            P[lo]+=(P[lo]-[0,.05,-.02])*[0,.22,.10];P[lo,0]=np.sign(P[lo,0])*(.114+(abs(P[lo,0])-.114)*1.16)
        ob=s.mesh(P,F,c,s.BW[ix],sw,name='body');ob.name='shell'
        m=ob.modifiers.new('s','SOLIDIFY');m.thickness=thick;m.offset=-1;m.use_rim=True;m.use_rim_only=True;s.apply(ob);return ob
    # ---- bentuk dasar
    def tube(s,path,rad,col,W,seg=8,sway=0,flat=1,up=(0,0,1),col2=None,cap=True,twist=0,smooth=True):
        """Loft sepanjang path. flat<1 = pipih (pita/kain)."""
        P=A(path,float);n=len(P);r=np.broadcast_to(A(rad,float),n);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9
        u=A(up,float);V=[];C=[];S=[];c1=A(col,float);c2=A(col2 if col2 else col,float);sw=np.broadcast_to(A(sway,float),n) if not callable(sway) else A([sway(i/(n-1)) for i in range(n)])
        for i in range(n):
            a=u-T[i]*(u@T[i]);
            if np.linalg.norm(a)<1e-4: a=A([1,0,0])-T[i]*T[i][0]
            a/=np.linalg.norm(a);b=np.cross(T[i],a);u=a
            for k in range(seg):
                h=2*np.pi*k/seg+twist*i/n;V.append(P[i]+(a*np.cos(h)*flat+b*np.sin(h))*max(r[i],4e-4));C.append(c1+(c2-c1)*i/(n-1));S.append(sw[i])
        F=[(i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k) for i in range(n-1) for k in range(seg)]
        if cap: F+=[tuple(range(seg))[::-1],tuple((n-1)*seg+k for k in range(seg))]
        return s.mesh(V,F,A(C),W,A(S),smooth=smooth)
    def spike(s,p,d,L,r,col,bend=(0,0,0),W='Head',col2=None,n=6,seg=6,flat=.55,sway=.25,up=(0,1,0)):
        p=A(p,float);d=A(d,float);d/=np.linalg.norm(d);b=A(bend,float);t=np.linspace(0,1,n)
        return s.tube([p+d*L*x+b*L*x*x for x in t],r*np.sin(np.pi*(.22+.78*t))**.8*np.where(t==1,0,1),col,W,seg=seg,flat=flat,sway=lambda x:sway*x*x,col2=col2,up=up)
    def ell(s,c,r,col,W,seg=14,ring=9,R=None,cutoff=None,col2=None):
        V=[];F=[];C=[];c1=A(col,float);c2=A(col2 or col,float);R=np.eye(3) if R is None else R
        for i in range(ring+1):
            th=np.pi*i/ring*(cutoff or 1)
            for k in range(seg): h=2*np.pi*k/seg;V.append(A(c)+R@(A(r)*[np.sin(th)*np.cos(h),np.cos(th),np.sin(th)*np.sin(h)]));C.append(c1+(c2-c1)*i/ring)
        F=[(i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k) for i in range(ring) for k in range(seg)]
        o=s.mesh(V,F,A(C),W);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free();return o
    def box(s,c,sz,col,W,R=None,bevel=.006,taper=1):
        R=np.eye(3) if R is None else R;V=[A(c)+R@(A(sz)/2*[x*(taper if y>0 else 1),y,z*(taper if y>0 else 1)]) for x in(-1,1) for y in(-1,1) for z in(-1,1)]
        return s.mesh(V,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],col,W,bevel=bevel,smooth=False)
    def cyl(s,c,ax,r,h,col,W,seg=16,r2=None,smooth=True,bevel=0):
        a=A(ax,float)/np.linalg.norm(ax);p=A(c)-a*h/2;q=A(c)+a*h/2;up=(0,0,1) if abs(a[2])<.9 else (0,1,0)
        o=s.tube([p,q],[r,r if r2 is None else r2],col,W,seg=seg,up=up,smooth=smooth)
        if bevel: m=o.modifiers.new('b','BEVEL');m.width=bevel;m.segments=2;m.limit_method='ANGLE';s.apply(o)
        return o
    def ring(s,c,ax,r,t,col,W,seg=28,ts=6,sq=None):
        a=A(ax,float)/np.linalg.norm(ax);u=np.cross(a,[0,0,1] if abs(a[2])<.9 else [0,1,0]);u/=np.linalg.norm(u);v=np.cross(a,u);V=[];tw,th=(t,t) if sq is None else sq
        for i in range(seg):
            h=2*np.pi*i/seg;d=u*np.cos(h)+v*np.sin(h)
            for k in range(ts): g=2*np.pi*k/ts+.785;V.append(A(c)+d*(r+tw*np.cos(g))+a*th*np.sin(g))
        return s.mesh(V,[(i*ts+k,((i+1)%seg)*ts+k,((i+1)%seg)*ts+(k+1)%ts,i*ts+(k+1)%ts) for i in range(seg) for k in range(ts)],col,W)
    def plate(s,pts,c,R,th,col,W,bevel=.004,edge=None,sway=0):
        """Poligon 2D diekstrusi; edge = warna garis tepi (bilah)."""
        n=len(pts);R=A(R,float);V=[A(c)+R@A([x,y,z]) for z in(-th/2,th/2) for x,y in pts]
        F=[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
        o=s.mesh(V,F,col,W,sway=sway,smooth=False)
        bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]);bm.to_mesh(o.data);bm.free()
        if edge:
            ca=o.data.color_attributes['Col']
            for p in o.data.polygons:
                if abs((R.T@A(p.normal))[2])<.5:
                    for l in p.loop_indices: ca.data[l].color=edge
        return o
    def blade(s,c,R,L,w,th,col,W,edge,curve=0,tip=.18,n=8):
        """Bilah berpenampang belah ketupat sepanjang +Y lokal."""
        R=A(R,float);V=[];C=[]
        for i in range(n+1):
            t=i/n;k=w*(1 if t<1-tip else max(.02,(1-t)/tip)**.7);cx=curve*t*t
            for x,z,e in((-k/2,0,1),(0,th/2,0),(k/2,0,1),(0,-th/2,0)): V.append(A(c)+R@A([x+cx,L*t,z]));C.append(edge if e else col)
        F=[(i*4+k,i*4+(k+1)%4,i*4+4+(k+1)%4,i*4+4+k) for i in range(n) for k in range(4)]+[(3,2,1,0),(n*4,n*4+1,n*4+2,n*4+3)]
        return s.mesh(V,F,A(C),W,smooth=False)
    def skirt(s,rings,col,arc=(0,360),seg=20,thick=.008,sway=.6,col2=None,jag=0,cz=-.03,stiff=.5,seed=1):
        """Kain menjuntai dari pinggang: rings=[(y,rx,rz),...]. arc 0=depan, ke kiri."""
        rs=np.random.RandomState(seed);full=arc[1]-arc[0]>=360;m=seg if full else seg+1;V=[];C=[];S=[];W=np.zeros((len(rings)*m,len(BONES)));c1=A(col,float);c2=A(col2 or col,float);n=len(rings);J=rs.uniform(-1,1,m)*jag
        for i,(y,rx,rz) in enumerate(rings):
            t=i/(n-1)
            for k in range(m):
                h=np.radians(arc[0]+(arc[1]-arc[0])*k/seg);x=np.sin(h)*rx;z=np.cos(h)*rz+cz;V.append([x,y+(J[k] if i==n-1 else 0),z]);C.append(c1+(c2-c1)*t);S.append(sway*t*t)
                w=W[i*m+k];lt=t*(1-stiff);lf=.5+.5*np.clip(x/(rx*.55+1e-6),-1,1);w[BONES.index('pelvis')]=1-lt;w[BONES.index('thigh_l')]=lt*lf;w[BONES.index('thigh_r')]=lt*(1-lf)
        F=[(i*m+k,i*m+(k+1)%m,(i+1)*m+(k+1)%m,(i+1)*m+k) for i in range(n-1) for k in range(seg)]
        o=s.mesh(V,F,A(C),W,A(S));d=o.modifiers.new('s','SOLIDIFY');d.thickness=thick;s.apply(o);return o
    def cape(s,rows,col,col2=None,sway=.8,thick=.01,jag=0,seed=2,W={'spine_03':1},nx=12,low='spine_01'):
        """Jubah belakang: rows=[(y,lebar,z),...]."""
        rs=np.random.RandomState(seed);V=[];C=[];S=[];n=len(rows);c1=A(col,float);c2=A(col2 or col,float);w=np.zeros((n*(nx+1),len(BONES)))
        for i,(y,wd,z) in enumerate(rows):
            t=i/(n-1)
            for k in range(nx+1):
                u=k/nx*2-1;V.append([u*wd,y+(rs.uniform(-1,1)*jag if i==n-1 else 0),z+.05*(u*u)+.012*np.cos(u*11)*t]);C.append(c1+(c2-c1)*t);S.append(sway*t**1.5)
                for b,x in W.items(): w[i*(nx+1)+k,BONES.index(b)]=x*(1-t*.6)
                w[i*(nx+1)+k,BONES.index(low)]+=t*.6
        o=s.mesh(V,[(i*(nx+1)+k,i*(nx+1)+k+1,(i+1)*(nx+1)+k+1,(i+1)*(nx+1)+k) for i in range(n-1) for k in range(nx)],A(C),w,A(S))
        d=o.modifiers.new('s','SOLIDIFY');d.thickness=thick;s.apply(o);return o
    # ---- wajah anime: mata diproyeksikan ke permukaan wajah
    def face(s,iris,iris2=None,brow='#2a1a14',angry=.35,mouth='flat',ey=None,scale=1.22):
        H=s.head;cy=1.60+(1.700-1.60)*H if ey is None else ey
        def surf(x,y):
            h=s.bvh.ray_cast(Vector((x,y,1)),Vector((0,0,-1)));return h[0][2] if h[0] else .05
        def patch(pts,lift,col,col2=None,sx=1):
            P=[(x*sx,y) for x,y in pts];c=np.mean(P,0);V=[(c[0],c[1],0)]+[(x,y,0) for x,y in P];V=A(V);V[:,2]=zf(V[:,0],V[:,1])+lift;n=len(P);ys=V[:,1];t=(ys-ys.min())/(np.ptp(ys)+1e-9)
            C=col if not col2 else A(col2)*(1-t[:,None])+A(col)*t[:,None]
            return s.mesh(V,[(0,1+i,1+(i+1)%n) for i in range(n)],C,'Head',name='wajah')
        k=H*scale
        for sx in(1,-1):
            ex=.0345*H;xs=A([-.022,0,.022])*k+ex;zz=[max(surf(x*sx,cy+q*k) for q in(-.014,0,.014)) for x in xs];co=np.polyfit(xs,zz,2)
            zf=lambda x,y,co=co,sx=sx:np.polyval(co,np.asarray(x)*sx)+.0
            def el(cx,y,a,b,n=14,top=1,bot=1): return [(ex+(cx+a*np.cos(h))*k,cy+(y+b*np.sin(h)*(top if np.sin(h)>0 else bot))*k) for h in np.linspace(0,2*np.pi,n,endpoint=False)]
            tl=angry*.006
            sh=[(-.021,-.002),(-.016,.008-tl),(-.005,.0135-tl*.5),(.008,.0145),(.018,.010),(.0225,.003),(.017,-.006),(.006,-.0115),(-.008,-.011),(-.017,-.007)]
            patch([(ex+x*k,cy+y*k) for x,y in sh],.0015,rgb('#f6f4f0',.25),sx=sx)
            i2=iris2 or iris
            patch(el(.001,.0005,.0098,.0122,top=.98),.0025,rgb(iris,.35),rgb(i2,.6),sx=sx);patch(el(.001,.001,.0045,.0068),.0032,rgb('#0a0710'),sx=sx);patch(el(-.0035*sx+.001,.0062,.0030,.0034,8),.0040,rgb('#ffffff',1),sx=sx)
            lash=[(-.0235,-.001),(-.017,.0095-tl),(-.005,.0155-tl*.5),(.009,.0165),(.020,.0115),(.0275,.005),(.0225,.0025),(.017,.0085),(.008,.0125),(-.005,.0115-tl*.5),(-.015,.0055-tl)]
            L=[(ex+x*k,cy+y*k) for x,y in lash];V=A([(x*sx,y,0) for x,y in L]);V[:,2]=zf(V[:,0],V[:,1])+.0042;s.mesh(V,[tuple(range(len(V)))],rgb('#120c10'),'Head',name='wajah')
            bw=[(-.022,.020-tl*2.2),(-.004,.0265-tl),(.013,.0285),(.028,.0225),(.013,.0325),(-.006,.0325-tl),(-.0225,.0265-tl*2.2)]
            V=A([((ex+x*k)*sx,cy+y*k,0) for x,y in bw]);V[:,2]=[max(surf(v[0],v[1]),zf(v[0],v[1]))+.003 for v in V];s.mesh(V,[tuple(range(len(V)))],rgb(brow),'Head',name='wajah')
    def finish(s,out,ao=True):
        """Gabung, rata normal per sudut tajam, panggang AO Cycles, tulis GLB."""
        for o in bpy.data.objects: o.select_set(True)
        bpy.context.view_layer.objects.active=s.body;bpy.ops.object.join();o=s.body;me=o.data
        bm=bmesh.new();bm.from_mesh(me);bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
        bpy.ops.object.shade_smooth_by_angle(angle=np.radians(42))
        n=len(me.loops);ca=me.color_attributes['Col'];C=np.empty(n*4,'f');ca.data.foreach_get('color',C);C=C.reshape(-1,4)
        if ao:
            sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.device='CPU';w=sc.world or bpy.data.worlds.new('w');sc.world=w;w.light_settings.distance=.35
            m=bpy.data.materials.new('m');me.materials.clear();me.materials.append(m);ac=me.color_attributes.new('AO','FLOAT_COLOR','CORNER');me.color_attributes.active_color=ac
            bpy.ops.object.bake(type='AO',target='VERTEX_COLORS');a=np.empty(n*4,'f');me.color_attributes['AO'].data.foreach_get('color',a);a=a.reshape(-1,4)[:,0];l2=np.empty(n,int);me.loops.foreach_get('vertex_index',l2);a=(np.bincount(l2,a)/np.maximum(np.bincount(l2),1))[l2][:,None]
            C[:,:3]*=(.42+.58*np.clip(a*1.25,0,1))*(1-C[:,3:])+C[:,3:]
        li=np.empty(n,int);me.loops.foreach_get('vertex_index',li);V=np.empty(len(me.vertices)*3,'f');me.vertices.foreach_get('co',V);V=V.reshape(-1,3)
        N=np.empty(n*3,'f');me.corner_normals.foreach_get('vector',N);N=N.reshape(-1,3);VN=np.empty(len(V)*3,'f');me.vertex_normals.foreach_get('vector',VN);VN=VN.reshape(-1,3)
        sw=np.empty(len(V),'f');me.attributes['sway'].data.foreach_get('value',sw);W=s.weights(o)
        k=np.concatenate([li[:,None],np.round(N*12),np.round(C*90)],1).astype(np.int64);_,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1)
        v=li[ix];top=np.argsort(-W[v],1)[:,:4];tw=np.take_along_axis(W[v],top,1);tw/=tw.sum(1,keepdims=True)+1e-9;q=np.round(tw*255).astype(int);q[:,0]+=255-q.sum(1)
        srgb=np.where(C[ix,:3]<=.0031308,C[ix,:3]*12.92,1.055*np.clip(C[ix,:3],0,1)**(1/2.4)-.055)
        buf=bytearray();bv=[];ac=[]
        def add(a,typ,ct,norm=False,tgt=34962,mm=False):
            while len(buf)%4: buf.append(0)
            bv.append({'buffer':0,'byteOffset':len(buf),'byteLength':a.nbytes,'target':tgt});buf.extend(a.tobytes());x={'bufferView':len(bv)-1,'componentType':ct,'count':len(a),'type':typ}
            if norm: x['normalized']=True
            if mm: x['min']=a.min(0).tolist();x['max']=a.max(0).tolist()
            ac.append(x);return len(ac)-1
        i8=lambda a:np.concatenate([np.round(a*127),np.zeros((len(a),1))],1).astype('i1')
        P=V[v].astype('<f4');at={'POSITION':add(P,'VEC3',5126,mm=True),'NORMAL':add(N[ix].astype('<f4'),'VEC3',5126),'COLOR_0':add(np.round(np.c_[np.clip(srgb,0,1),np.clip(C[ix,3],0,1)]*255).astype('u1'),'VEC4',5121,True),'JOINTS_0':add(top.astype('u1'),'VEC4',5121),'WEIGHTS_0':add(q.astype('u1'),'VEC4',5121,True),'_SWAY':add(sw[v].astype('<f4')[:,None],'SCALAR',5126),'_ON':add(i8(VN[v]),'VEC4',5120,True)}
        idx=add(inv.astype('<u2' if len(ix)<65536 else '<u4'),'SCALAR',5123 if len(ix)<65536 else 5125,tgt=34963)
        IB=add(A([s.b.ibm[b].T.ravel() for b in BONES]).astype('<f4'),'MAT4',5126);del bv[-1]['target']
        nodes=[]
        for b in BONES: q0=s.b.nodes[b];nodes.append({'name':b,'translation':q0.get('translation',[0,0,0]),'rotation':q0.get('rotation',[0,0,0,1]),'children':[BONES.index(s.b.nn[c]) for c in q0.get('children',[]) if s.b.nn[c] in BONES]})
        for x in nodes:
            if not x['children']: del x['children']
        nodes.append({'name':s.name,'mesh':0,'skin':0})
        j={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':[0,len(nodes)-1]}],'nodes':nodes,'skins':[{'joints':list(range(len(BONES))),'inverseBindMatrices':IB,'skeleton':0}],'meshes':[{'primitives':[{'attributes':at,'indices':idx}]}],'bufferViews':bv,'accessors':ac,'buffers':[{'byteLength':0}]}
        while len(buf)%4: buf.append(0)
        j['buffers'][0]['byteLength']=len(buf);js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
        open(out,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+bytes(buf))
        print(s.name,'tris',len(me.polygons),'verts',len(ix),'KB',(len(js)+len(buf))//1024)
