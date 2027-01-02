"""Bangun 5 markas bos, panggang cahaya Cycles ke tekstur -> game/assets/arena_<id>.glb
Pakai: python tools/build_arenas.py [id ...]   (SAMPLES=8 RES=.5 untuk uji cepat)"""
import bpy,bmesh,sys,os,math,random,tempfile
from math import sin,cos,pi,radians
from mathutils import Vector,Matrix
SP=int(os.environ.get('SAMPLES',36));Q=float(os.environ.get('RES',1));RA=17;CY=-39;RC=10.5 # blender: -y = z game
def hx(h): return tuple((lambda c:c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4)(int(h[i:i+2],16)/255) for i in(1,3,5))
class Ar:
    def __init__(s,sky,strength,sun=None,seed=1):
        bpy.ops.wm.read_factory_settings(use_empty=True);s.sc=bpy.context.scene;w=bpy.data.worlds.new('w');s.sc.world=w;w.use_nodes=True;bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND');bg.inputs[0].default_value=(*hx(sky),1);bg.inputs[1].default_value=strength
        s.M={};s.axis={};s.rd=random.Random(seed);s.groups={'floorA':[],'floorB':[],'prop':[]};s.grp='prop'
        if sun: l=bpy.data.lights.new('sun','SUN');l.energy=sun[1];l.color=hx(sun[0]);l.angle=.18;o=bpy.data.objects.new('sun',l);bpy.context.collection.objects.link(o);o.rotation_euler=(radians(sun[2]),0,radians(sun[3]))
    def light(s,p,col,e,r=1.2): l=bpy.data.lights.new('p','POINT');l.energy=e;l.color=hx(col);l.shadow_soft_size=r;o=bpy.data.objects.new('p',l);bpy.context.collection.objects.link(o);o.location=p
    def mat(s,c1,c2=None,scale=2,rough=.8,bump=.3,emit=0,stretch=(1,1,1),slab=0):
        k=(c1,c2,scale,emit,stretch,slab)
        if k in s.M: return s.M[k]
        m=bpy.data.materials.new('m');m.use_nodes=True;nt=m.node_tree;b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED');b.inputs['Roughness'].default_value=rough
        if emit: b.inputs['Emission Color'].default_value=(*hx(c1),1);b.inputs['Emission Strength'].default_value=emit;b.inputs['Base Color'].default_value=(*hx(c1),1)
        else:
            tc=nt.nodes.new('ShaderNodeTexCoord');mp=nt.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=stretch;n=nt.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=6;n.inputs['Roughness'].default_value=.62
            r=nt.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.34;r.color_ramp.elements[1].position=.68;r.color_ramp.elements[0].color=(*hx(c1),1);r.color_ramp.elements[1].color=(*hx(c2 or c1),1)
            L=nt.links;L.new(tc.outputs['Object'],mp.inputs[0]);L.new(mp.outputs[0],n.inputs['Vector']);L.new(n.outputs[0],r.inputs[0]);L.new(r.outputs[0],b.inputs['Base Color'])
            if slab:
                v=nt.nodes.new('ShaderNodeTexVoronoi');v.feature='DISTANCE_TO_EDGE';v.inputs['Scale'].default_value=slab;L.new(mp.outputs[0],v.inputs['Vector']);r2=nt.nodes.new('ShaderNodeValToRGB');r2.color_ramp.elements[0].position=.01;r2.color_ramp.elements[1].position=.055;r2.color_ramp.elements[0].color=(.12,.12,.14,1);L.new(v.outputs[0],r2.inputs[0])
                v2=nt.nodes.new('ShaderNodeTexVoronoi');v2.inputs['Scale'].default_value=slab;L.new(mp.outputs[0],v2.inputs['Vector']);hs=nt.nodes.new('ShaderNodeMix');hs.data_type='RGBA';hs.blend_type='MULTIPLY';hs.inputs[0].default_value=1;h2=nt.nodes.new('ShaderNodeMix');h2.data_type='RGBA';h2.blend_type='MULTIPLY';h2.inputs[0].default_value=.38
                bw=nt.nodes.new('ShaderNodeRGBToBW');L.new(v2.outputs['Color'],bw.inputs[0]);L.new(bw.outputs[0],h2.inputs[7]);L.new(r.outputs[0],h2.inputs[6]);L.new(h2.outputs[2],hs.inputs[6]);L.new(r2.outputs[0],hs.inputs[7]);L.new(hs.outputs[2],b.inputs['Base Color'])
            if bump: bp=nt.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;L.new(n.outputs[0],bp.inputs['Height']);L.new(bp.outputs[0],b.inputs['Normal'])
        s.M[k]=m;return m
    def add(s,V,F,m,smooth=False,bevel=0,grp=None,name=None):
        me=bpy.data.meshes.new('o');me.from_pydata([tuple(v) for v in V],[],[tuple(f) for f in F]);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();o=bpy.data.objects.new('o',me);bpy.context.collection.objects.link(o);me.materials.append(m)
        if smooth: me.shade_smooth()
        if bevel:
            d=o.modifiers.new('b','BEVEL');d.width=bevel;d.segments=1;d.limit_method='ANGLE';bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier='b')
        s.groups.setdefault(name or grp or s.grp,[]).append(o);return o
    def prism(s,pts,z0,z1,m,M=None,bevel=0,top=1,**k):
        n=len(pts);c=Vector((sum(p[0] for p in pts)/n,sum(p[1] for p in pts)/n));V=[Vector((x,y,z0)) for x,y in pts]+[Vector(((x-c.x)*top+c.x,(y-c.y)*top+c.y,z1)) for x,y in pts]
        if M: V=[M@v for v in V]
        return s.add(V,[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],m,bevel=bevel,**k)
    def box(s,c,sz,m,rz=0,bevel=.05,rot=None,**k):
        M=Matrix.Translation(c)@(rot or Matrix.Rotation(rz,4,'Z'));x,y,z=[q/2 for q in sz];return s.prism([(-x,-y),(x,-y),(x,y),(-x,y)],-z,z,m,M,bevel,**k)
    def cyl(s,c,r,h,m,n=16,top=1,M=None,bevel=0,**k): return s.prism([(r*cos(2*pi*i/n),r*sin(2*pi*i/n)) for i in range(n)],0,h,m,Matrix.Translation(c)@(M or Matrix()),bevel,top,**k)
    def ring(s,c,r0,r1,z0,z1,m,n=64,M=None,arc=None,**k):
        M=Matrix.Translation(c)@(M or Matrix());a0,a1=arc or(0,2*pi);full=arc is None;V=[];q=n if full else n+1
        for i in range(q):
            a=a0+(a1-a0)*i/n
            for r,z in((r0,z0),(r1,z0),(r1,z1),(r0,z1)): V.append(M@Vector((r*cos(a),r*sin(a),z)))
        F=[(i*4+j,((i+1)%q)*4+j,((i+1)%q)*4+(j+1)%4,i*4+(j+1)%4) for i in range(n) for j in range(4)]
        if not full: F+=[(0,1,2,3),(n*4+3,n*4+2,n*4+1,n*4)]
        return s.add(V,F,m,**k)
    def rock(s,c,r,m,sq=(1,1,1),name=None,sub=2):
        bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1);j=[Vector([s.rd.uniform(-1,1) for _ in range(3)]).normalized() for _ in range(9)]
        V=[]
        for v in bm.verts:
            d=v.co.normalized();k=1
            for q in j: k=min(k,(.72+.1*abs(q.x))/max(.01,d.dot(q)))
            V.append(Vector(c)+Vector((d.x*sq[0],d.y*sq[1],d.z*sq[2]))*r*k)
        F=[[v.index for v in f.verts] for f in bm.faces];bm.free();return s.add(V,F,m,name=name)
    def gear(s,c,r,th,n,m,M=None,name=None,hole=.45):
        P=[];M=Matrix.Translation(c)@(M or Matrix());v=M.to_3x3()@Vector((0,0,1));s.axis[name]=[v.x,v.z,-v.y]
        for i in range(n):
            for d,k in((0,1),(.28,1),(.36,1.16),(.64,1.16),(.72,1)): P.append((2*pi*(i+d)/n,r*k))
        q=len(P);V=[M@Vector((R*cos(a),R*sin(a),z)) for z in(-th/2,th/2) for a,R in P]+[M@Vector((r*hole*cos(a),r*hole*sin(a),z)) for z in(-th/2,th/2) for a,R in P]
        F=[]
        for i in range(q): j=(i+1)%q;F+=[(i,j,q+j,q+i),(2*q+j,2*q+i,3*q+i,3*q+j),(j,i,2*q+i,2*q+j),(q+i,q+j,3*q+j,3*q+i)]
        s.add(V,F,m,name=name)
        for k in range(5): a=2*pi*k/5;s.box((0,0,0),(r*hole*1.1,r*.13,th*.7),m,rot=M@Matrix.Rotation(a,4,'Z')@Matrix.Translation((r*hole*.5,0,0)),bevel=0,name=name)
        s.prism([(r*.16*cos(a),r*.16*sin(a)) for a in [2*pi*i/12 for i in range(12)]],-th*.7,th*.7,m,M,name=name)
    def spike(s,p,d,L,r,m,n=6,name=None):
        d=Vector(d).normalized();M=Matrix.Translation(p)@d.to_track_quat('Z','Y').to_matrix().to_4x4();V=[M@Vector((r*.75*cos(2*pi*i/n),r*.75*sin(2*pi*i/n),-L*.06)) for i in range(n)]+[M@Vector((r*cos(2*pi*i/n),r*sin(2*pi*i/n),L*.3)) for i in range(n)]+[M@Vector((0,0,L))];F=[tuple(range(n))[::-1]]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[(n+i,n+(i+1)%n,2*n) for i in range(n)];return s.add(V,F,m,name=name)
    def floors(s,top,rim,side,thick=2.2,jag=True):
        """Arena utama, halaman, dan jembatan; bibir bawah berbatu."""
        for (x,y,r,g) in((0,0,RA+.9,'floorA'),(0,CY,RC+.9,'floorB')):
            n=72;s.cyl((x,y,-.3),r,.3,top,n=n,grp=g);s.ring((x,y,0),r-.02,r+.5,-.55,.16,rim,n=n,grp=g)
            pts=[(r*(1+.04*s.rd.uniform(-1,1))*cos(2*pi*i/36),r*(1+.04*s.rd.uniform(-1,1))*sin(2*pi*i/36)) for i in range(36)];o=s.prism(pts,-.5,-thick*3,side,Matrix.Translation((x,y,0)),top=.35 if jag else .9)
        L=-CY-RA-RC;s.box((0,CY/2-(RA-RC)/2,-.17),(6.4,L+1.6,.3),top,bevel=0)
        for k in(1,-1): s.box((k*3.35,CY/2-(RA-RC)/2,.05),(.5,L-.6,.5),rim,bevel=.06)
        s.box((0,CY/2-(RA-RC)/2,-.9),(5,L+1,1.2),side,bevel=.1)
    def edge(s,n,f,skip=.28,cy=True):
        """Panggil f(pos,sudut) di sekeliling arena; celah jembatan dikosongkan."""
        for i in range(n):
            a=2*pi*(i+.5)/n-pi/2
            if abs((a+pi/2+pi)%(2*pi)-pi)>skip: f(Vector((cos(a),sin(a),0)),a,(0,0),RA)
        if cy:
            m=max(6,n//2)
            for i in range(m):
                a=2*pi*(i+.5)/m+pi/2
                if abs((a-pi/2+pi)%(2*pi)-pi)>.42: f(Vector((cos(a),sin(a),0)),a,(0,CY),RC)
    def finish(s,id,boost=1.0):
        sc=s.sc;sc.render.engine='CYCLES';sc.cycles.samples=SP;sc.cycles.device='CPU';sc.cycles.max_bounces=5;sc.render.bake.margin=6;sc.view_settings.view_transform='Standard'
        names=list(s.groups);joined={}
        for g in names:
            os_=s.groups[g]
            if not os_: continue
            bpy.ops.object.select_all(action='DESELECT')
            for o in os_: o.select_set(True)
            bpy.context.view_layer.objects.active=os_[0];bpy.ops.object.join();o=bpy.context.view_layer.objects.active;o.name=g;joined[g]=o
        dyn=[g for g in joined if g not in('floorA','floorB','prop')]
        sets=[(['floorA'],int(2048*Q),'planar'),(['floorB'],int(1024*Q),'planar'),(['prop']+dyn,int(1792*Q),'smart')]
        tmp=tempfile.mkdtemp();import numpy as np;from PIL import Image,ImageFilter
        for gs,res,mode in sets:
            obs=[joined[g] for g in gs if g in joined];bpy.ops.object.select_all(action='DESELECT')
            for o in obs: o.select_set(True);o.data.uv_layers.new(name='UV') if not o.data.uv_layers else 0
            bpy.context.view_layer.objects.active=obs[0]
            bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
            if mode=='smart': bpy.ops.uv.smart_project(angle_limit=radians(60),island_margin=.0015,area_weight=.3);bpy.ops.uv.pack_islands(margin=.0015)
            bpy.ops.object.mode_set(mode='OBJECT')
            if mode=='planar':
                o=obs[0];co=[v.co for v in o.data.vertices];x0=min(c.x for c in co);x1=max(c.x for c in co);y0=min(c.y for c in co);y1=max(c.y for c in co)
                for l in o.data.loops: c=co[l.vertex_index];o.data.uv_layers[0].data[l.index].uv=((c.x-x0)/(x1-x0)*.99+.005,(c.y-y0)/(y1-y0)*.99+.005)
            img=bpy.data.images.new(gs[0],res,res,float_buffer=True)
            for o in obs:
                for m in o.data.materials:
                    nt=m.node_tree;n=nt.nodes.get('BK') or nt.nodes.new('ShaderNodeTexImage');n.name='BK';n.image=img;nt.nodes.active=n
            sc.render.bake.use_clear=True
            for k,o in enumerate(obs):
                bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;sc.render.bake.use_clear=k==0
                bpy.ops.object.bake(type='COMBINED',pass_filter={'EMIT','DIRECT','INDIRECT','DIFFUSE'})
            a=np.empty(res*res*4,'f');img.pixels.foreach_get(a);a=a.reshape(res,res,4)[::-1,:,:3]*boost;a=a*(1+a/6)/(1+a*.35);a=a/np.maximum(a.max(-1,keepdims=True),1);a=np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055)
            im=Image.fromarray((a*255).astype('uint8')).filter(ImageFilter.MedianFilter(3));p=f'{tmp}/{gs[0]}.jpg';im.save(p,quality=84);jp=bpy.data.images.load(p)
            m=bpy.data.materials.new('B_'+gs[0]);m.use_nodes=True;nt=m.node_tree;b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED');t=nt.nodes.new('ShaderNodeTexImage');t.image=jp;nt.links.new(t.outputs[0],b.inputs['Base Color'])
            s.final=getattr(s,'final',[])+[(o,m) for o in obs]
        for o,m in s.final: o.data.materials.clear();o.data.materials.append(m);o.data.polygons.foreach_set('material_index',[0]*len(o.data.polygons))
        # pusat putar untuk objek dinamis
        for g in dyn: o=joined[g];c=sum((Vector(b) for b in o.bound_box),Vector())/8;o.data.transform(Matrix.Translation(-c));o.location=c;o['ax']=s.axis.get(g,[0,1,0])
        bpy.ops.object.select_all(action='DESELECT');[o.select_set(True) for o in joined.values()]
        bpy.ops.export_scene.gltf(filepath=f'game/assets/arena_{id}.glb',use_selection=True,export_image_format='JPEG',export_jpeg_quality=84,export_normals=False,export_yup=True,export_extras=True,export_apply=True)
        print(id,'tris',sum(len(o.data.polygons) for o in joined.values()),os.path.getsize(f'game/assets/arena_{id}.glb')//1024,'KB')
def gravor():
    a=Ar('#ff9a5c',.55,('#ffc890',3.4,50,35),3);st=a.mat('#6d6470','#a39694',2.2,slab=.42);dk=a.mat('#35303c','#5b505a',1.6);lv=a.mat('#ff5a14',emit=9);ir=a.mat('#57545f','#858090',3,rough=.4);br=a.mat('#6b4020','#9a6a38',4)
    a.floors(st,dk,a.mat('#3a2c30','#5f4644',.7))
    for r in(4.2,9.5,14.5): a.ring((0,0,0),r,r+.35,-.02,.035,dk,grp='floorA')
    for k in range(12): t=2*pi*k/12;a.box((cos(t)*9.5,sin(t)*9.5,.005),(10,.16,.04),dk,rz=t,bevel=0,grp='floorA')
    for k in range(7): # retakan lava
        t=2*pi*k/7+.3;p=Vector((cos(t)*4.4,sin(t)*4.4,0))
        for q in range(7):
            t+=a.rd.uniform(-.16,.16);n=Vector((cos(t)*(4.4+(q+1)*1.7),sin(t)*(4.4+(q+1)*1.7),0));d=n-p;a.box((p+n)/2+Vector((0,0,.004)),(d.length+.1,.17-.014*q,.03),lv,rz=math.atan2(d.y,d.x),bevel=0,grp='floorA');p=n
    a.ring((0,0,0),2.6,2.85,-.02,.04,lv,grp='floorA');a.ring((0,CY,0),5,5.3,-.02,.035,dk,grp='floorB');a.ring((0,CY,0),3,3.12,-.02,.035,lv,grp='floorB')
    def post(d,t,o,R):
        p=Vector((o[0],o[1],0))+d*(R+1.9);a.cyl(p,.95,3.6,dk,n=7,top=.72);a.cyl(p+Vector((0,0,3.6)),.9,.5,ir,n=7,top=1.1);a.rock(p+Vector((0,0,4.5)),.6,lv,sub=1);a.rock(p-d*.9+Vector((0,0,.2)),.8,st,(1,1,.6))
        for k in range(5): a.ring(p+Vector((0,0,.7+.55*k)),.90-.045*k,.99-.045*k,0,.14,ir,n=10)
    a.edge(14,post)
    for (x,y,rz,s) in((-22,14,.5,1.5),(24,10,-.6,1.3),(0,27,0,2.1)): # jangkar raksasa
        M=Matrix.Translation((x,y,-3))@Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(.16,4,'Y')@Matrix.Scale(s,4);B=lambda c,z,r=None:a.box((0,0,0),z,ir,rot=M@Matrix.Translation(c)@(r or Matrix()),bevel=.08)
        B((0,0,6),(.9,.9,12));B((0,0,10.6),(5,.7,.8));a.ring((0,0,0),.9,1.35,-.25,.25,ir,n=18,M=M@Matrix.Translation((0,0,13))@Matrix.Rotation(pi/2,4,'X'));a.ring((0,0,0),4.2,5.2,-.5,.5,ir,n=16,M=M@Matrix.Translation((0,0,5))@Matrix.Rotation(pi/2,4,'X'),arc=(pi+.25,2*pi-.25))
        for k in(1,-1): a.spike(M@Vector((k*4.9,0,3.3)),M.to_3x3()@Vector((k*.35,0,1)),3*s,1.1*s,br,n=4)
    for k in range(16): t=2*pi*k/16+.2;R=a.rd.uniform(25,42);a.rock((cos(t)*R,sin(t)*R,a.rd.uniform(-6,11)),a.rd.uniform(1.2,4.2),a.mat('#3a2c30','#6a4c48',.7),(1,1,.75),name=f'bob_{k%4}')
    a.light((0,0,.9),'#ff6a20',260,2);a.light((0,CY,3),'#ff8a40',300,2);a.finish('gravor',1.25)
def silentia():
    a=Ar('#8fb8ff',.42,('#cfe2ff',1.9,42,-30),5);mb=a.mat('#b9cbe6','#e6eefb',1.0,rough=.3,bump=.05);m2=a.mat('#40587f','#5f7ba8',1.2,bump=.1);ic=a.mat('#7fa6d8','#c6dcf6',1.5);gl=a.mat('#a8ecff',emit=6);wm=a.mat('#ffd9a0',emit=10)
    a.floors(mb,m2,a.mat('#6f8fc0','#a9c4e8',.8))
    for i in range(6):
        for k in range(24):
            if (i+k)%2: t0=2*pi*k/24;a.ring((0,0,0),2.6+i*2.5,5.1+i*2.5,-.02,.012,m2,n=3,arc=(t0,t0+2*pi/24),grp='floorA')
    a.ring((0,0,0),2.3,2.6,-.02,.04,gl,grp='floorA');a.ring((0,0,0),15.9,16.05,-.02,.03,gl,grp='floorA')
    for k in range(8): a.box((cos(k*pi/4)*1.15,sin(k*pi/4)*1.15,.01),(2.2,.12,.03),gl,rz=k*pi/4,bevel=0,grp='floorA')
    for k in range(16):
        if k%2: a.ring((0,CY,0),2,8,-.02,.012,m2,n=3,arc=(2*pi*k/16,2*pi*(k+1)/16),grp='floorB')
    pos=[]
    def col(d,t,o,R):
        p=Vector((o[0],o[1],0))+d*(R+2.1);H=11 if R==RA else 7;a.box(p+Vector((0,0,.4)),(2,2,.8),m2,rz=t);a.cyl(p+Vector((0,0,.8)),.62,H,mb,n=12,top=.9);a.box(p+Vector((0,0,H+1)),(1.7,1.7,.5),m2,rz=t)
        for k in range(4): q=Matrix.Rotation(t+k*pi/2+pi/4,3,'Z')@Vector((.62,0,0));a.cyl(p+q+Vector((0,0,.8)),.17,H,ic,n=6)
        a.spike(p+Vector((0,0,H+1.3)),(0,0,1),3.4,.62,ic,n=4);pos.append((p,d,t,H,R))
        for k in range(3): c=p-d*1.2+Vector((-d.y,d.x,0))*(k-1)*.35;h=.45+.25*(k%2);a.cyl(c,.08,h,mb,n=7);a.rock(c+Vector((0,0,h+.1)),.09,wm,(1,1,1.7),sub=1)
    a.edge(14,col)
    for (p,d,t,H,R),(q,e,u,H2,R2) in zip(pos,pos[1:]): # lengkung runcing + kaca patri
        if R!=R2 or (p-q).length>11: continue
        m=(p+q)/2;w=(q-p).length/2;ax=(q-p).normalized()
        for k in range(8):
            f=lambda s:(s*w,(1-abs(s)**1.7)*w*1.0)
            s0,s1=-1+k/4,-1+(k+1)/4;A,B=f(s0),f(s1);P=m+ax*A[0]+Vector((0,0,H-1+A[1]));Q=m+ax*B[0]+Vector((0,0,H-1+B[1]));D=Q-P;M=Matrix.Translation((P+Q)/2)@D.to_track_quat('X','Z').to_matrix().to_4x4();a.box((0,0,0),(D.length+.15,.55,.55),mb,rot=M,bevel=.05)
        if R==RA:
            o=m+m.normalized()*1.2
            for k,c in enumerate(('#6fd0ff','#b9a4ff','#ffffff','#8fffe8')): a.box(o+ax*(k-1.5)*w*.42+Vector((0,0,5.6-abs(k-1.5)*.3)),(w*.36,.08,8.4-abs(k-1.5)*1.3),a.mat(c,emit=1.5),rz=t,bevel=0,rot=Matrix.Rotation(math.atan2(ax.y,ax.x),4,'Z'))
    for k in range(10): t=pi*k/9;a.spike((cos(t)*34,sin(t)*34+4,-8),(0,0,1),a.rd.uniform(20,38),a.rd.uniform(2,3.5),ic,n=4)
    for k in range(10): t=2*pi*k/10;a.spike((cos(t)*26,sin(t)*26,a.rd.uniform(4,15)),(.1,.1,-1),a.rd.uniform(1.5,3),.4,a.mat('#dff6ff',emit=1.2),name=f'bob_{k%3}')
    a.light((0,0,7),'#bfe2ff',900,3);a.light((0,CY,5),'#ffdcb0',500,2);a.finish('silentia',.95)
def chronex():
    a=Ar('#5f9aa8',.6,('#ffd08a',2.6,48,20),7);wd=a.mat('#3b2a35','#5a3f46',1.5);br=a.mat('#8a5a1e','#d9a24a',2.5,rough=.35);b2=a.mat('#4f3212','#85571f',2.5);iv=a.mat('#c9b27c','#efdfb4',1.8,bump=.08);dk=a.mat('#1c1a22','#332c38',2);tq=a.mat('#2fe8cf',emit=6);rd=a.mat('#d8331f',emit=2)
    a.floors(iv,br,a.mat('#2e222b','#4c3a42',.8),jag=False)
    for r,w in((15.3,.3),(12.2,.14),(5.2,.25)): a.ring((0,0,0),r,r+w,-.02,.04,br,grp='floorA')
    a.cyl((0,0,0),5.2,.02,wd,n=48,grp='floorA');a.ring((0,0,0),3.4,3.6,0,.05,tq,grp='floorA')
    for k in range(60):
        t=2*pi*k/60;L=.5 if k%5 else 2.1;a.box((cos(t)*(15-L/2),sin(t)*(15-L/2),.01),(L,.10 if k%5 else .42,.04),dk if k%15 else rd,rz=t,bevel=0,grp='floorA')
    rom=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
    for k,rn in enumerate(rom):
        t=pi/2-2*pi*k/12;x0=-(len(rn)-1)*.28;M=Matrix.Translation((cos(t)*10.6,sin(t)*10.6,.01))@Matrix.Rotation(t-pi/2,4,'Z')
        for i,ch in enumerate(rn):
            for (dx,an) in {'I':[(0,0)],'V':[(-.13,-.2),(.13,.2)],'X':[(0,.36),(0,-.36)]}[ch]: a.box((0,0,0),(.12,1.3,.04),dk,rot=M@Matrix.Translation((x0+i*.56+dx,0,0))@Matrix.Rotation(-an,4,'Z'),bevel=0,grp='floorA')
    a.gear((0,CY,.0),6,.06,20,br,name=None);a.groups['floorB']+=a.groups['prop'][-7:];del a.groups['prop'][-7:]
    def tw(d,t,o,R):
        p=Vector((o[0],o[1],0))+d*(R+2.2);a.box(p+Vector((0,0,1)),(1.7,1.7,2),b2,rz=t,bevel=.1);a.cyl(p+Vector((0,0,2)),.55,5,br,n=12);a.cyl(p+Vector((0,0,3.6)),.72,.5,b2,n=12);a.cyl(p+Vector((0,0,7)),.85,.7,b2,n=12);a.rock(p+Vector((0,0,8.3)),.5,tq,sub=1)
        a.cyl(p+Vector((0,0,4.4)),.64,.9,tq,n=12)
    a.edge(12,tw);X=lambda rz:Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(pi/2,4,'X')
    for i,(x,y,z,r,n,rz) in enumerate(((0,27,7,9,22,0),(-13,25,1,5.5,15,.15),(12.5,26,13,5,14,-.15),(-26,8,5,7.5,18,1.2),(26,6,7,8,20,-1.25),(-24,-12,2,5,14,1.9),(25,-13,1,5.5,15,-2),(-13,24,15,4,12,.15),(14,24,0,4.5,13,-.1))): a.gear((x,y,z),r,1.1,n,br if i%2==0 else b2,X(rz),name=f'spin_{i}')
    a.cyl((0,30,7),13,1,wd,n=40,M=Matrix.Rotation(pi/2,4,'X'))
    for k in range(8): t=2*pi*k/8+.3;p=(cos(t)*33,sin(t)*33,-10);a.cyl(p,2.4,26+6*(k%3),b2,n=10,top=.8);a.ring((p[0],p[1],8),2.4,3,0,1,br,n=14);a.ring((p[0],p[1],3),2.5,2.9,0,.5,tq,n=14)
    a.light((0,0,8),'#ffd9a0',1100,3);a.light((0,CY,5),'#8ff0e0',500,2);a.light((0,20,8),'#35e0c8',900,2);a.finish('chronex',1.5)
def specula():
    a=Ar('#b48cff',.5,('#ffd0f4',2.0,45,-50),11);f1=a.mat('#4a3f86','#7d6fc4',.8,rough=.2,bump=.03);f2=a.mat('#2b2458','#453a82',.8,bump=.03);cy=a.mat('#6fe6ff','#c9f7ff',1,bump=.05);pk=a.mat('#ff7fdc','#ffc4f0',1,bump=.05);wt=a.mat('#dfe6ff','#ffffff',1,bump=.05);g1=a.mat('#7df0ff',emit=5);g2=a.mat('#ff84e0',emit=5)
    a.floors(f1,wt,a.mat('#4a3a8a','#8a78d0',.7))
    for q in range(-10,11): # ubin segi enam
        for r in range(-10,11):
            x=1.95*1.732*(q+r/2);y=1.95*1.5*r
            if math.hypot(x,y)<RA-1.4 and (q-r)%3==0: a.cyl((x,y,-.02),1.78,.032,f2,n=6,M=Matrix.Rotation(pi/6,4,'Z'),grp='floorA')
            if math.hypot(x,y)<RA-1.2 and (q-r)%3==1 and a.rd.random()<.22: a.cyl((x,y,-.02),1.78,.03,g1 if a.rd.random()<.5 else g2,n=6,M=Matrix.Rotation(pi/6,4,'Z'),grp='floorA');a.cyl((x,y,-.02),1.62,.036,f2,n=6,M=Matrix.Rotation(pi/6,4,'Z'),grp='floorA')
    a.ring((0,0,0),15.8,16.0,-.02,.03,g1,grp='floorA');a.ring((0,CY,0),6,6.15,-.02,.03,g2,grp='floorB');a.cyl((0,CY,-.01),3,.03,f2,n=6,grp='floorB')
    def sh(d,t,o,R):
        p=Vector((o[0],o[1],-.2))+d*(R+2.2);k=[cy,pk,wt]
        for i in range(6): a.spike(p+Vector((a.rd.uniform(-1,1),a.rd.uniform(-1,1),0)),(d.x*.35+a.rd.uniform(-.35,.35),d.y*.35+a.rd.uniform(-.35,.35),1),a.rd.uniform(2,6.5) if i else 8.5,a.rd.uniform(.3,.7),k[i%3],n=6)
        a.spike(p-d*.9,(-d.x*.3,-d.y*.3,1),1.5,.22,g1 if int(t*9)%2 else g2)
    a.edge(15,sh)
    for k in range(11): # cermin besar
        t=radians(-20+22*k);p=Vector((cos(t)*25,sin(t)*25,5));M=Matrix.Translation(p)@Matrix.Rotation(t+pi/2,4,'Z');a.box((0,0,0),(4.4,.3,9.5),wt,rot=M);a.box((0,0,0),(3.8,.34,8.9),a.mat('#8fb4ff','#e6d4ff',.25,bump=0),rot=M,bevel=0)
    for k in range(22): t=2*pi*k/22;a.spike((cos(t)*a.rd.uniform(24,38),sin(t)*a.rd.uniform(24,38),a.rd.uniform(-3,17)),(a.rd.uniform(-1,1),a.rd.uniform(-1,1),1.4),a.rd.uniform(2,5),a.rd.uniform(.5,1),[cy,pk,wt][k%3],name=f'bob_{k%4}')
    a.light((0,0,7),'#e0c8ff',900,3);a.light((-9,6,4),'#6fe6ff',500,1);a.light((9,-6,4),'#ff8ae2',500,1);a.light((0,CY,5),'#ff9ae8',500,2);a.finish('specula')
def nihil():
    a=Ar('#ffffff',.62,('#ffffff',1.5,40,25),13);wh=a.mat('#b9b6c6','#f1eff6',.7,bump=.08,slab=.3);bk=a.mat('#0b0a10','#201d29',1.5);gr=a.mat('#6c6878','#a29db0',1);pu=a.mat('#8a5cff',emit=4);V0=a.mat('#020203','#050507',1)
    a.floors(wh,bk,a.mat('#2a2732','#5c5768',.7))
    for k in range(13): # retakan hampa
        t=2*pi*k/13+.1;p=Vector((cos(t)*2.2,sin(t)*2.2,0))
        for q in range(9):
            t+=a.rd.uniform(-.14,.14);n=Vector((cos(t)*(2.2+(q+1)*1.65),sin(t)*(2.2+(q+1)*1.65),0));d=n-p;a.box((p+n)/2+Vector((0,0,.003)),(d.length+.08,.10+.045*q,.03),V0,rz=math.atan2(d.y,d.x),bevel=0,grp='floorA');p=n
            if q in(3,6): e=Vector((cos(t+.35)*(p.length+1.6),sin(t+.35)*(p.length+1.6),0));d=e-p;a.box((p+e)/2+Vector((0,0,.003)),(d.length,.12,.03),V0,rz=math.atan2(d.y,d.x),bevel=0,grp='floorA')
    a.ring((0,0,0),2.3,2.45,-.02,.03,bk,grp='floorA');a.ring((0,0,0),.9,1.0,-.02,.03,bk,n=5,grp='floorA');a.ring((0,0,0),11,11.1,-.02,.025,bk,grp='floorA');a.ring((0,CY,0),4,4.3,-.02,.03,bk,grp='floorB')
    def sl(d,t,o,R):
        p=Vector((o[0],o[1],-.3))+d*(R+2);h=a.rd.uniform(3,8);a.box(p+Vector((0,0,h/2)),(1.4,1.1,h),bk,rot=Matrix.Rotation(t,4,'Z')@Matrix.Rotation(a.rd.uniform(-.14,.14),4,'X'),bevel=.08)
        if a.rd.random()<.6: a.rock(p+Vector((0,0,h+1.6)),.7,bk,name=f'bob_{a.rd.randrange(3)}')
    a.edge(14,sl)
    for k in range(7): a.box((0,20.5+k*.9,.25+.5*k),(7-.3*k,1.2,.5),bk,bevel=.04) # singgasana
    a.box((0,27.5,6.5),(3.4,1,8),bk,bevel=.1);a.box((0,26.4,4.3),(3,2,.6),gr,bevel=.08)
    for k in range(9): t=radians(20+17.5*k);a.spike((cos(t)*2.5,27.6,8+sin(t)*2.5),(cos(t),.05,sin(t)*1.3),5+2*sin(t),.45,bk,n=4)
    a.ring((0,29,11),8.5,8.8,-.1,.1,pu,n=60,M=Matrix.Rotation(pi/2,4,'X'))
    a.cyl((0,31,11),8.3,.4,V0,n=48,M=Matrix.Rotation(pi/2,4,'X')) # matahari hitam
    for k in range(26): # pecahan markas lain
        t=2*pi*k/26+.1;R=a.rd.uniform(24,42);p=(cos(t)*R,sin(t)*R,a.rd.uniform(-5,16));m=[bk,gr,a.mat('#6b4020','#9a6a38',2),a.mat('#8fb8e8','#d6e8fb',1),a.mat('#ff9ae8','#9aeaff',.6)][k%5]
        if k%5==2 and k%2: a.gear(p,2.6,.6,12,m,Matrix.Rotation(a.rd.uniform(0,3),4,'X'),name=f'spin_{k}')
        else: a.rock(p,a.rd.uniform(1,3.4),m,(1,1,.8),name=f'bob_{k%4}')
    a.light((0,0,9),'#ffffff',700,3);a.light((0,CY,5),'#d8c8ff',400,2);a.finish('nihil',.9)
only=sys.argv[1:]
for f in(gravor,silentia,chronex,specula,nihil):
    if not only or f.__name__ in only: f()
