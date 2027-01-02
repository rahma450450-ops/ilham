"""Lima Penguasa berukuran raksasa. Pakai: python tools/build_bosses.py [nama ...]  -> game/assets/g_<nama>.glb
Satuan meter, +Y atas, +Z depan. Emisi vertex: 0..0.5 = boleh retak menyala, >0.5 = menyala penuh."""
import sys
from giant import *
OUT='game/assets/g_%s.glb'
def stone(c1,c2,top=None,crack=.35,s=3.,gl=None):
    c1,c2=rgb(c1),rgb(c2);tp=rgb(top) if top else None
    def f(P,N):
        n=fbm(P/s);c=mix(c1,c2,(n-.3)*2.2)
        if tp is not None: c=mix(c,tp,np.clip(N[:,1]-.45,0,1)*2*(fbm(P/s*2+9)>.42))
        return c,np.full(len(P),crack)*(fbm(P/(s*1.7)+40)>.5)
    return f
def glow(h,e=1): return (*rgb(h),e)
# ---------------------------------------------------------------- GRAVOR 40 m: golem gunung, kapak jangkar
def gravor():
    B={'root':(None,(0,0,0)),'hips':('root',(0,13,0)),'belly':('hips',(0,15.5,0)),'chest':('belly',(0,21,1)),'head':('chest',(0,29,6.5)),'jaw':('head',(0,27.2,7.2))}
    for s,x in(('l',1),('r',-1)):
        B.update({f'arm_{s}':('chest',(x*11,28,1.5)),f'fore_{s}':(f'arm_{s}',(x*15,17.5,1)),f'hand_{s}':(f'fore_{s}',(x*15.5,6.5,4)),f'leg_{s}':('hips',(x*5,12.5,0)),f'shin_{s}':(f'leg_{s}',(x*6,6.5,1.6)),f'foot_{s}':(f'shin_{s}',(x*6.2,1.8,0))})
    B.update({'axe':('hand_r',(-15.5,6.5,4)),'rock1':('chest',(-7,38,-6)),'rock2':('chest',(6,40.5,-8)),'rock3':('chest',(0,43,-5)),'chain':('fore_l',(15.3,11,2.5))})
    g=Giant('gravor',B,.62);st=stone('#3a3138','#6b5a56','#8d7a6a',.5,4);dk=stone('#241e25','#40353c',None,.5,3);r=np.random.RandomState(4)
    def rocks(P,n,rad,sp,seed=0):
        q=np.random.RandomState(seed);return [box(A(P)+q.uniform(-1,1,3)*A(sp),A([1,1.15,.95])*rad*q.uniform(.6,1.15),R(*q.uniform(-40,40,3)),taper=q.uniform(.7,1)) for _ in range(n)]
    # dada & punggung: lempeng gunung
    g.put(rocks((0,24,0),12,8.5,(7.5,3.6,2.6),1)+[ell((0,24,0),(11,7.5,6.5)),ell((8.5,28,0),(5.5,5,5.5)),ell((-8.5,28,0),(5.5,5,5.5)),ell((0,30,-3),(9,5,5))],'chest',st,.55,1.1,5,6200,facet=.9)
    for x,h,z,w in((-7,9,-5,3.4),(-2.5,13,-6,4),(3,11.5,-6.5,4),(7.5,8,-5,3.2),(0,7.5,-2.5,3)): # puncak gunung di punggung
        g.put([cone((x,30,z),(x*1.35,30+h,z-3),w,.25,7)],'chest',stone('#3a3138','#5c4e4e','#e6dcd2',.3,3),.4,.7,2.4,420,facet=.8)
    # inti cair di dada
    g.put([ell((0,23.5,6.4),(2.7,3.1,1.5))],'chest',glow('#ffb347'),.25,.25,1,500);g.put([ring((0,23.5,6.6),(0,.1,1),3.5,1,18,6)],'chest',dk,.3,.4,1.4,900)
    g.put(rocks((0,17,0),7,5.5,(4,2.4,1.6),2)+[ell((0,17,0),(6.5,4.4,4.6))],'belly',dk,.45,.7,3,1500,facet=.8)
    g.put(rocks((0,12.6,0),6,5,(5,1.6,1.8),3)+[ell((0,13,0),(7.5,3.6,4.6))],'hips',st,.45,.7,3,1500,facet=.8)
    for x in(-4,-1.4,1.4,4): g.put([box((x,10.6,4.6),(2.1,5.2+abs(2-abs(x)),.7),R(8,0,x*1.5))],'hips',stone('#5b2a1e','#8a4428',None,0,2),0,0,1,None)
    # kepala: tengkorak batu dengan tanduk jangkar
    g.put([ell((0,29.6,7.2),(3.1,3,3.2)),box((0,31.2,9.2),(5.4,1.3,2.2),R(18)),box((0,28.9,10),(1.2,2.2,1.4),R(-12)),box((2.2,28.6,9),(1.5,2,1.8),R(0,20,10)),box((-2.2,28.6,9),(1.5,2,1.8),R(0,-20,-10))],'head',st,.22,.3,1.4,2200,facet=.8)
    for x in(-1,1): g.put([ell((x*1.45,29.9,10.05),(.72,.42,.5),R(0,0,x*16))],'head',glow('#ffd27a'),0,0,1,90)
    g.put([box((0,26.6,9),(3.9,1.5,2.6),R(-8)),*[cone((x,27.1,10),(x*1.05,28.5,10.5),.38,.05,5) for x in(-1.5,-.6,.6,1.5)]],'jaw',dk,.2,.2,1,620)
    for x in(-1,1):
        t=np.linspace(0,1,9);P=[(x*(2.4+6.2*np.sin(k*2.1)),31+7.2*k+1.2*k*k,6.6-2.5*k) for k in t];g.put([tube(P,1.25*(1-t*.55),8),blade((P[-1][0]-x*3,P[-1][1]-1.2,P[-1][2]),(P[-1][0]+x*2.6,P[-1][1]+1.4,P[-1][2]),2.6,1,tip=.45)],'head',stone('#2c2a33','#565666','#9a98a8',0,2),.22,.2,1.3,1100)
    # lengan raksasa
    for s,x in(('l',1),('r',-1)):
        g.put(rocks((x*12.8,23.5,1.2),6,4.6,(1.6,4,1.6),5+x)+[tube([(x*11,28.5,1.5),(x*13,23,1),(x*15,17.5,1)],[4.6,4,3.3],9)],f'arm_{s}',st,.42,.7,3,1900,facet=.8)
        g.put([cone((x*13.6,30,1),(x*19,36,-1),3,.3,6),cone((x*12,31,3),(x*15,37.5,3.5),2.2,.2,6),cone((x*14,29,-3),(x*19.5,32.5,-6),2.2,.2,6)],f'arm_{s}',stone('#3a3138','#5c4e4e','#c9b9a6',.3,3),.35,.5,2,900,facet=.8)
        k=1.28 if s=='l' else 1
        g.put(rocks((x*15.2,12,2.4),7,5.2*k,(1.6,3.4,1.6),8+x)+[tube([(x*15,17.5,1),(x*15.3,12,2.4),(x*15.5,7,3.8)],[3.4,4.6*k,3.9*k],9)],f'fore_{s}',st,.42,.8,3,2300,facet=.8)
        h=[ell((x*15.6,4.3,4.5),(3.4*k,3.2*k,3.4*k))]+[box((x*15.6+(i-1.5)*1.7*k,2.6,7*1),(1.55*k,3.6*k,2.6*k),R(20)) for i in range(4)]+[box((x*(15.6-3.2*k),4,5.6),(1.8*k,2.2*k,3.4*k),R(0,x*25,0))]
        g.put(h,f'hand_{s}',dk,.34,.4,2,1900,facet=.8)
        g.put(rocks((x*5.7,9.5,.8),5,4.4,(1.1,2.4,1.1),12+x)+[tube([(x*5,13,0),(x*6,6.5,1.6)],[3.8,3],8)],f'leg_{s}',st,.42,.6,3,1100,facet=.8)
        g.put(rocks((x*6.1,4,.9),5,3.9,(1,1.8,1),15+x)+[tube([(x*6,7,1.6),(x*6.2,1.8,0)],[3,3.1],8)],f'shin_{s}',dk,.42,.6,3,1000,facet=.8)
        g.put([box((x*6.2,1.2,1.6),(6,2.6,8),taper=.8),*[box((x*6.2+(i-1)*1.9,.9,6),(1.7,1.9,2.6),taper=.8) for i in range(3)]],f'foot_{s}',st,.4,.5,2.2,900,facet=.8)
    # rantai di lengan kiri
    iron=stone('#26242c','#5a5866','#8a8898',0,2)
    for i in range(7): g.put([ring((15.3+np.cos(i*.9)*5.9,13.4-i*1.15,2.6+np.sin(i*.9)*5.9),(np.cos(i*2.1),.7,np.sin(i*2.1)),1.25,.38,12,5)],'fore_l',iron,0,0,1,None)
    for i in range(9): g.put([ring((20.5+np.sin(i)*.3,9-i*1.7,2.5),(i%2,0,1-i%2),1.05,.34,12,5)],'chain',iron,0,0,1,None)
    # kapak jangkar 34 m: gagang sepanjang Z (ke depan), kepala di ujung
    ax=-15.5;ay=3.4;hz=4
    g.put([tube([(ax,ay,hz-9),(ax,ay,hz+25)],[.95,.95],8),*[ring((ax,ay,hz-8+i*1.6),(0,0,1),1.05,.28,10,5) for i in range(7)],ell((ax,ay,hz-9.6),(1.7,1.7,1.7),sub=1)],'axe',iron,0,0,1,None)
    zc=hz+22
    for d in(1,-1): # dua sayap bilah jangkar (atas-bawah)
        t=np.linspace(0,1,10);P=[(ax,ay+d*(1+8.6*np.sin(k*1.45)),zc+1.5-7.5*k*k) for k in t]
        g.put([tube(P,[2.2-1.1*k for k in t],8,flat=.55,up=(1,0,0)),blade((ax,ay+d*6.5,zc-5),(ax,ay+d*13.5,zc-9.5),4.4,1.6,up=(1,0,0),tip=.6)],'axe',stone('#35323c','#6d6a7a','#b0aebc',0,3),.28,.25,2,1900)
        g.put([tube([(p[0],p[1]+d*1.5*np.sin(k*3),p[2]+2.3*(1-k*.6)) for p,k in zip(P,t)],[.3+.25*np.sin(k*3.14) for k in t],6)],'axe',glow('#ff8a3a',.95),0,0,1,None)
    g.put([ell((ax,ay,zc+1),(2.8,2.8,3.6),sub=2),cone((ax,ay,zc+3),(ax,ay,zc+8.5),1.9,.1,6),ring((ax,ay,hz+14),(1,0,0),2.2,.6,16,6)],'axe',iron,.3,.2,1.5,1300)
    for b,p,q in(('rock1',(-7,38,-6),2),('rock2',(6,40.5,-8),2.5),('rock3',(0,43,-5),1.6)): g.put([ell(p,(q,q*.8,q*.9),sub=2),box(p,(q*1.5,q*1.2,q*1.4),R(20,30,10))],b,st,.35,.5,1.5,300,facet=.8)
    g.finish(OUT%'gravor',5)
# ---------------------------------------------------------------- SILENTIA 24 m: topeng porselen, sayap bilah, dua tangan lepas
def silentia():
    B={'root':(None,(0,0,0)),'mask':('root',(0,13,0)),'shell_l':('mask',(0,13,-.5)),'shell_r':('mask',(0,13,-.5)),'halo':('mask',(0,16,-3.5)),'pipes':('mask',(0,17,-2)),'veil':('mask',(0,8.5,-1)),'veil2':('veil',(0,4.5,-1.4)),'core':('mask',(0,14,-.6))}
    for s,x in(('l',1),('r',-1)):
        for i,(y,z) in enumerate(((16,-2.5),(13.5,-2.6),(11,-2.4))): B[f'wing{i}_{s}']=('mask',(x*2.6,y,z))
        B[f'hand_{s}']=('root',(x*11,8,5))
        for f in range(5): fx=x*(11+(f-2)*1.05*1) if f else x*8.6;B[f'f{f}_{s}']=(f'hand_{s}',(fx,8.2 if f else 6.8,5) );B[f'g{f}_{s}']=(f'f{f}_{s}',(fx,10.2 if f else 8.3,5))
    g=Giant('silentia',B);po=lambda P,N:(mix(rgb('#dfe6f2'),rgb('#aebbd6'),fbm(P/2.5)*1.2-.3),(vor(P,2.6,3)<.045)*.45);gold=(*rgb('#c9a45a'),0);ice=stone('#8fb4de','#dcefff',None,0,1.5)
    # wajah: dua belahan topeng (terbuka saat goyah, inti terlihat)
    for s,x in(('l',1),('r',-1)):
        o=[ell((0,13.4,0),(3.5,4.9,2.7),sub=4),ell((0,11,.8),(2.3,2.5,1.9)),ell((0,13,2.55),(.42,1.25,.75)),ell((0,12.1,2.85),(.62,.45,.5)),ell((0,10.85,2.45),(.85,.28,.42)),ell((0,10.45,2.38),(.7,.27,.4)),ell((0,9,1.5),(.9,.8,.9)),ell((1.5,14.35,1.95),(1.25,.32,.5),R(0,20,-8)),ell((-1.5,14.35,1.95),(1.25,.32,.5),R(0,-20,8)),ell((1.35,13.5,1.9),(.95,.5,.5),R(0,20,-6)),ell((-1.35,13.5,1.9),(.95,.5,.5),R(0,-20,6)),ell((2.1,12,1.4),(1,1.1,.9)),ell((-2.1,12,1.4),(1,1.1,.9))]
        q=join(o);m=q.modifiers.new('r','REMESH');m.mode='VOXEL';m.voxel_size=.16;ap(q);bm=bmesh.new();bm.from_mesh(q.data)
        for _ in range(4): bmesh.ops.smooth_vert(bm,verts=bm.verts,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
        bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,0),plane_no=(1,0,0),clear_inner=x>0,clear_outer=x<0);bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,-.9),plane_no=(0,0,1),clear_inner=True);bm.to_mesh(q.data);bm.free()
        m=q.modifiers.new('s','SOLIDIFY');m.thickness=.28;m.offset=-1;ap(q);g.put([q],f'shell_{s}',po,0,0,1,3600,smooth=50)
        g.put([tube([(x*(.55+1.9*k),13.32-.32*np.sin(k*3.1)-.1*k,2.62-.75*k*k+.1) for k in np.linspace(0,1,9)],[.03,.07,.09,.1,.1,.1,.09,.07,.03],5)],f'shell_{s}',(*rgb('#1b2444'),0)) # mata terpejam
        g.put([tube([(x*1.35,13.05,2.5),(x*1.4,12,2.42),(x*1.3,10.8,2.15),(x*1.15,9.7,1.8)],[.05,.16,.12,.02],5)],f'shell_{s}',glow('#6fd6ff',.95)) # air mata cahaya
        g.put([blade((x*(1+i*.75),16.3-i*.35,.9-i*.4),(x*(1.5+i*1.5),20.5-i*1.1,-.2-i*.5),.75,.3,up=(0,.2,1)) for i in range(4)],f'shell_{s}',gold,smooth=20)
    g.put([box((0,10.65,2.9),(.28,2,.16)),*[box((0,10.1+i*.36,2.96),(.9,.1,.16),R(0,0,20*(-1)**i)) for i in range(4)]],'shell_l',gold) # mulut dijahit emas
    g.put([ell((0,14,-.6),(1.7,2.1,1.5),sub=3)],'core',glow('#a8f0ff'),0,.3,.8,700)
    g.put([ring((0,16,-3.5),(0,0,1),7.2,.22,64,6,(.3,.2)),ring((0,16,-3.5),(0,0,1),6.1,.1,64,5),*[blade((np.cos(a)*6.2,16+np.sin(a)*6.2,-3.5),(np.cos(a)*(8.8+(i%2)*1.5),16+np.sin(a)*(8.8+(i%2)*1.5),-3.5),.8,.25) for i,a in enumerate(np.linspace(0,2*np.pi,20,endpoint=False))]],'halo',lambda P,N:(rgb('#d9bd78'),(np.linalg.norm(P[:,:2]-[0,16],axis=1)<6.3)*.9),smooth=25)
    for i in range(13): # mahkota pipa organ
        a=(i-6)*.24;h=7.5-abs(i-6)*.62;x=np.sin(a)*4.4;g.put([tube([(x,15.5,-1.9-np.cos(a)*.6),(x*1.25,15.5+h,-2.6-np.cos(a)*.6)],[.34,.44],9),ring((x*1.25,15.5+h,-2.6-np.cos(a)*.6),(0,1,0),.46,.1,12,5)],'pipes',lambda P,N:(mix(rgb('#8fa6cc'),rgb('#eef4ff'),fbm(P/1.5)),0))
    for s,x in(('l',1),('r',-1)): # enam sayap bilah
        for i,(y,z) in enumerate(((16,-2.5),(13.5,-2.6),(11,-2.4))):
            L=(13,11,8.5)[i];up=(34,4,-28)[i]
            for k in range(7):
                a=np.radians(up+(k-3)*6.5);l=L*(1-.085*abs(k-2.2));d=A([x*np.cos(a),np.sin(a),-.25]);p=A([x*2.6,y,z-.06*k]);g.put([blade(p+d*.6,p+d*l,1.5,.22,up=(0,0,1),tip=.5,curve=x*.5,base=.3)],f'wing{i}_{s}',lambda P,N,p=p:(mix(rgb('#f4f7ff'),rgb('#7ea0d8'),np.linalg.norm(P-p,axis=1)/L),(np.linalg.norm(P-p,axis=1)>L*.8)*.8),smooth=20)
        # tangan raksasa (telapak menghadap depan, jari ke atas)
        c=A([x*11,6.6,5]);g.put([ell(c,(2.5,2.3,.85)),ell(c+[0,-1.9,0],(1.8,1.5,.85)),cone(c+[0,-2.6,0],c+[0,-5.4,-.3],1.5,1.1,12)],f'hand_{s}',po,.17,.05,1.5,1700,smooth=50)
        g.put([ring(c+[0,-4.2,0],(0,1,0),1.75,.28,28,6),ring(c+[0,-4.9,-.1],(0,1,0),1.6,.16,28,5)],f'hand_{s}',gold);g.put([ell(c+[0,.2,.82],(.95,.95,.25),sub=2)],f'hand_{s}',glow('#7fdcff',.95))
        for f in range(5):
            fx=c[0]+x*(f-2)*1.05 if f else x*8.6;y0=8.2 if f else 6.8;y1=10.2 if f else 8.3;L=(1.6,2.1,2.5,2.3,1.8)[f];dx=-x*.9 if not f else x*(f-2)*.12
            g.put([tube([(fx,y0-.5,5),(fx+dx*.4,y1,5)],[.56,.48],10),ell((fx,y0-.2,5),.6,sub=2)],f'f{f}_{s}',po,smooth=50);g.put([tube([(fx+dx*.4,y1,5),(fx+dx*.8,y1+L*.6,5.05),(fx+dx,y1+L*1.25,5.1)],[.47,.37,.04],10),ell((fx+dx*.4,y1,5),.52,sub=2),ring((fx+dx*.4,y1-.1,5),(0,1,0),.56,.09,14,5)],f'g{f}_{s}',po,smooth=50)
    for b,y0,y1,w0,w1 in(('veil',9.4,4.5,2.1,3.6),('veil2',4.7,-.5,3.5,1)): # kerudung compang-camping
        for k in range(9):
            a=(k-4)*.36;g.put([tube([(np.sin(a)*(w0+(w1-w0)*t),y0+(y1-y0)*t-(k%3)*.5*t,-1.2-np.cos(a)*(w0+(w1-w0)*t)*.6) for t in np.linspace(0,1,5)],[.75,.9,.85,.7,.3 if b=='veil2' else .7],6,flat=.14,up=(np.sin(a),0,-np.cos(a)))],b,lambda P,N:(mix(rgb('#33406e'),rgb('#9db8ea'),(P[:,1]+.5)/10),0))
    g.finish(OUT%'silentia',2.5,.5)
# ---------------------------------------------------------------- CHRONEX 60 m: menara jam berkaki laba-laba
def chronex():
    B={'root':(None,(0,0,0)),'body':('root',(0,30,0)),'face':('body',(0,36,6.6)),'hour':('face',(0,36,7.4)),'minute':('face',(0,36,7.8)),'spire':('body',(0,46,0)),'pend':('body',(0,25,0)),'gear1':('body',(0,28.5,0)),'gear2':('body',(7.6,33,0)),'gear3':('body',(-7.6,38,0)),'gear4':('spire',(0,47.5,0)),'bell':('spire',(0,50,0))}
    L=[(1,1,'a'),(-1,1,'b'),(-1,-1,'c'),(1,-1,'d')]
    for x,z,n in L: B.update({f'cox_{n}':('body',(x*5,28,z*4.4)),f'fem_{n}':(f'cox_{n}',(x*8,29,z*7)),f'tib_{n}':(f'fem_{n}',(x*18,38,z*15.5))})
    for s,x in(('l',1),('r',-1)): B.update({f'arm_{s}':('body',(x*7.5,41,2)),f'fore_{s}':(f'arm_{s}',(x*15,36,6))})
    g=Giant('chronex',B);br=stone('#6b4420','#b9853a','#e8c478',.0,2.5);dk=stone('#2a2320','#4d3f34',None,0,2.5);st=stone('#39505a','#5f7a80','#8ca6a4',.3,3);te='#4ff5dc'
    oct8=lambda y0,y1,r0,r1,seg=8:tube([(0,y0,0),(0,y1,0)],[r0,r1],seg,twist=0,up=(np.cos(np.pi/8),0,np.sin(np.pi/8)))
    g.put([oct8(27,46,7.4,6.6)],'body',st,smooth=20);g.put([oct8(25.5,28,5.5,8.2),oct8(45.2,47,8,8),oct8(40.8,41.6,7.6,7.5),oct8(31,31.7,7.9,7.8)],'body',br,smooth=20)
    for k in range(8):
        a=k*np.pi/4+np.pi/8;g.put([box((np.cos(a)*7.2,36.5,np.sin(a)*7.2),(1.1,19,1.1),R(0,-np.degrees(a),0))],'body',dk,smooth=20)
        if k%2: a=k*np.pi/4;g.put([box((np.cos(a)*6.9,43.4,np.sin(a)*6.9),(1.6,2.6,.5),R(0,90-np.degrees(a),0))],'body',glow(te,.9))
    for y in(33,39): g.put([box((x,y,-6.6),(1.4,3.6,.6)) for x in(-1.6,1.6)],'body',glow('#ffb75a',.85))
    # wajah jam
    g.put([tube([(0,36,5.8),(0,36,6.9)],[5.4,5.4],40)],'face',(*rgb('#f2e6c8'),0),smooth=30);g.put([ring((0,36,6.9),(0,0,1),5.5,.6,48,6),ring((0,36,7),(0,0,1),3.1,.12,40,5)],'face',br)
    for i in range(12): a=i*np.pi/6;g.put([box((np.sin(a)*4.4,36+np.cos(a)*4.4,7),(.34 if i%3 else .6,1.3 if i%3 else 1.9,.3),R(0,0,-np.degrees(a)))],'face',glow('#1f8f86',.75) if i%3 else glow(te,.95))
    g.put([ell((0,36,7.9),(.8,.8,.6),sub=2)],'minute',glow('#ff5a3a',1));g.put([blade((0,35.4,7.4),(0,39.3,7.4),.9,.3,up=(0,0,1),base=.4)],'hour',dk);g.put([blade((0,35,7.8),(0,40.7,7.8),.6,.3,up=(0,0,1),base=.4)],'minute',dk)
    # puncak menara
    g.put([oct8(47,49,6.2,6),oct8(53.5,55,5.8,5.2)],'spire',br,smooth=20);g.put([oct8(55,63,4.9,.2)],'spire',stone('#24515a','#2f7a7c','#67b6ae',0,3),smooth=20);g.put([tube([(0,62,0),(0,66,0)],[.3,.04],6),ring((0,63.6,0),(0,0,1),1,.2,16,5)],'spire',br)
    for k in range(8): a=k*np.pi/4+np.pi/8;g.put([tube([(np.cos(a)*5.2,48.5,np.sin(a)*5.2),(np.cos(a)*5,54,np.sin(a)*5)],[.55,.5],8),cone((np.cos(a)*5.6,55,np.sin(a)*5.6),(np.cos(a)*6.2,58.5,np.sin(a)*6.2),.6,.05,6)],'spire',br)
    g.put([tube([(0,53.4,0),(0,52.8,0),(0,51.4,0),(0,50,0),(0,49.6,0)],[.5,1.3,1.8,2.3,2.7],18)],'bell',br)
    for b,c,ax,r,th,n in(('gear1',(0,28.5,0),(0,1,0),10,1.2,26),('gear2',(7.6,33,0),(1,0,0),4.6,1,16),('gear3',(-7.6,38,0),(1,0,0),5.2,1,18),('gear4',(0,47.5,0),(0,1,0),8.8,.8,22)): g.put([gear(c,ax,r,th,n,.5,.12),gear(c,ax,r*.56,th*.5,8,.3,.5)],b,br,smooth=20)
    # bandul
    g.put([tube([(0,26,0),(0,9,0)],[.35,.35],8),box((0,18,0),(.5,13,.3))],'pend',br);g.put([tube([(0,9,-.9),(0,9,.9)],[3.5,3.5],28),ring((0,9,0),(0,0,1),3.6,.5,32,6),blade((0,7,0),(0,2.6,0),4.4,1.4,up=(0,0,1),tip=.7)],'pend',br,smooth=25);g.put([ell((0,9,1),(1.7,1.7,.35),sub=2),ell((0,9,-1),(1.7,1.7,.35),sub=2)],'pend',glow(te,.95))
    for x,z,n in L:
        a=A([x*5,28,z*4.4]);b=A([x*8,29,z*7]);c=A([x*18,38,z*15.5]);e=A([x*21.5,0,z*19]);side=A([z,0,-x])/np.sqrt(2)
        g.put([tube([a,b],[2,1.8],8),ell(b,2.1,sub=2)],f'cox_{n}',dk,smooth=30)
        g.put([tube([b,b+(c-b)*.5+[0,1.5,0],c],[1.5,2,1.3],8),tube([b+[0,1.8,0],c+[0,1.3,0]],[.35,.35],6),tube([b+side*1.6,c+side*1.3],[.3,.3],6)],f'fem_{n}',br,smooth=30);g.put([gear(c,side,2.7,1.5,12,.2,.16),ell(c,1.6,sub=2)],f'fem_{n}',dk,smooth=20)
        d=(e-c);g.put([tube([c,c+d*.3,c+d*.72],[1.35,1.7,.85],8)],f'tib_{n}',br,smooth=30);g.put([blade(c+d*.4,e,3,1.3,up=side,tip=.6,base=.5)],f'tib_{n}',stone('#8f9aa0','#dfe8e6',None,0,2),smooth=20);g.put([tube([c+d*.35+side*.9,c+d*.7+side*.55],[.22,.18],5)],f'tib_{n}',glow(te,.9))
    for s,x in(('l',1),('r',-1)): # lengan = jarum jam raksasa
        a=A([x*7.5,41,2]);b=A([x*15,36,6]);g.put([tube([a,b],[1.5,1.2],8),ell(a,2.2,sub=2),gear(b,(0,0,1),2.4,1.2,12,.2,.16)],f'arm_{s}',br,smooth=25)
        L2=24 if s=='l' else 17;w=2.6 if s=='l' else 3.8;e=b+A([0,-1,0])*L2;g.put([blade(b,e,w,.9,up=(1,0,0),tip=.35,base=.35),ring(b+[0,-L2*.55,0],(1,0,0),1.7 if s=='r' else 1.2,.45,18,5)],f'fore_{s}',stone('#1d2a30','#33474e',None,0,2),smooth=20);g.put([tube([b+[0,-2,.1],e+[0,2,.1]],[.25,.1],5)],f'fore_{s}',glow(te,.95))
    g.finish(OUT%'chronex',4,.4)
# ---------------------------------------------------------------- SPECULA 12 m: naga cermin
def specula():
    N=18;B={'root':(None,(0,0,0)),'head':('root',(0,0,0)),'jaw':('head',(0,-.5,.4))}
    for i in range(N): B[f's{i}']=('root',(0,0,-1.9*(i+1)))
    for s,x in(('l',1),('r',-1)): B.update({f'wa_{s}':('s2',(x*1.2,.8,-5.7)),f'wb_{s}':(f'wa_{s}',(x*6.5,2.4,-6.4))})
    g=Giant('specula',B);cr=lambda P,N:(mix(mix(rgb('#8a7bff'),rgb('#ff9be6'),fbm(P/1.8)*1.6-.3),rgb('#eafcff'),np.clip(N[:,1],0,1)*.7),0);dk=lambda P,N:(mix(rgb('#2b1f66'),rgb('#6a3fb0'),fbm(P/1.2)),.0);wh=lambda P,N:(mix(rgb('#bfe9ff'),rgb('#ffffff'),fbm(P)),0)
    def shard(c,d,L,w,sides=5): d=A(d,float);d/=np.linalg.norm(d);c=A(c,float);return tube([c,c+d*L*.22,c+d*L],[w*.55,w,.02],sides,flat=.55)
    # kepala: paruh kristal, mahkota pecahan
    g.put([ell((0,.15,.2),(1.15,.95,1.5),sub=2),tube([(0,.35,.9),(0,.2,2.3),(0,-.15,3.7)],[.95,.62,.1],6,flat=.75),box((0,.75,.9),(1.9,.3,1.6),R(-12))],'head',cr,0,.1,.8,None,smooth=18)
    for x in(-1,1):
        g.put([ell((x*.78,.42,1.25),(.2,.2,.4),R(0,x*20,0),sub=2)],'head',glow('#ffffff'));[g.put([shard((x*.6,.7,-.2),(x*(.5+k*.5),1.1-k*.25,-1.3),3.4-k*.6,.34)],'head',wh if k%2 else cr,smooth=15) for k in range(4)]
        g.put([shard((x*.7,-.3,.9),(x*.5,-.5,-1),1.8,.25)],'head',cr,smooth=15)
    g.put([shard((0,1,.3),(0,1,-.7),2.6,.36)],'head',glow('#ff9bea',.9),smooth=15);g.put([tube([(0,-.55,.3),(0,-.6,1.9),(0,-.35,3.1)],[.7,.42,.06],6,flat=.5)],'jaw',dk,smooth=18)
    for i,z in enumerate(np.linspace(1,3.1,5)): g.put([cone((x*(.55-.1*i),-.05,z),(x*(.5-.1*i),-.6,z+.05),.11,.01,4) for x in(-1,1)],'head',wh)
    for i in range(N):
        z=-1.9*(i+1);r=(1.15+.55*np.sin(min(1,i/6)*np.pi*.9))*(1-max(0,i-5)/(N-4.)*.85)+.12;g.put([tube([(0,0,z+1.35),(0,0,z+.5),(0,0,z-1.15)],[r*.62,r,r*.55],7)],f's{i}',cr if i%2 else dk,smooth=18)
        g.put([tube([(0,-r*.55,z+1),(0,-r*.7,z-.9)],[r*.35,r*.3],5,flat=.5)],f's{i}',glow('#9fe9ff',.8),smooth=18);h=1.9*(1-i/N*.6);g.put([shard((0,r*.6,z),(0,1,-.75),h,.32)],f's{i}',glow('#ffb3f0',.72) if i%3==0 else wh,smooth=15)
        for x in(-1,1): g.put([shard((x*r*.6,r*.1,z),(x*1,.25,-.9),h*.85,.28)],f's{i}',cr,smooth=15)
    for x in(-1,0,1): g.put([shard((0,0,-1.9*N-.6),(x*.9,.12*abs(x),-1),5.2 if x==0 else 3.8,.5)],f's{N-1}',wh if x else glow('#ff9bea',.85),smooth=15)
    for s,x in(('l',1),('r',-1)): # sayap bilah kaca
        a=A([x*1.2,.8,-5.7]);b=A([x*6.5,2.4,-6.4]);e=A([x*12.5,3.2,-9]);g.put([tube([a,b],[.45,.34],6)],f'wa_{s}',dk,smooth=20);g.put([tube([b,e],[.34,.06],6)],f'wb_{s}',dk,smooth=20)
        for k in range(5): p=a+(b-a)*(k+.4)/5;g.put([blade(p,p+A([x*(.6+k*.35),-.35,-5.2-k*.35]),1.35,.14,up=(0,1,0),tip=.6)],f'wa_{s}',(lambda P,N:(mix(rgb('#ff8ae2'),rgb('#9ff0ff'),(-P[:,2]-6)/5),.0)),smooth=15)
        for k in range(6): p=b+(e-b)*(k+.2)/6;g.put([blade(p,p+A([x*(1.6+k*.55),-.3,-5.6+k*.55]),1.3,.14,up=(0,1,0),tip=.6)],f'wb_{s}',(lambda P,N:(mix(rgb('#a78bff'),rgb('#d8fbff'),(-P[:,2]-6)/6),.0)),smooth=15)
    g.finish(OUT%'specula',1.5,.55)
# ---------------------------------------------------------------- NIHIL 80 m: kekosongan bermahkota, empat lengan
def nihil():
    B={'root':(None,(0,0,0)),'base':('root',(0,-6,0)),'spine':('base',(0,22,0)),'chest':('spine',(0,42,2)),'neck':('chest',(0,56,3)),'head':('neck',(0,61,5)),'crown':('head',(0,69,4)),'face':('head',(0,62,8.6))}
    for s,x in(('l',1),('r',-1)):
        for i,(y,z,ex,ey,ez,hx,hy,hz) in enumerate(((53,2,32,42,8,34,20,22),(44,-2,27,26,0,40,8,10))):
            B.update({f'arm{i}_{s}':('chest',(x*(14-i*3),y,z)),f'fore{i}_{s}':(f'arm{i}_{s}',(x*ex,ey,ez)),f'hand{i}_{s}':(f'fore{i}_{s}',(x*hx,hy,hz))})
            for f in range(4): B[f'c{i}{f}_{s}']=(f'hand{i}_{s}',(x*hx+(f-1.5)*2.4*(1 if f<4 else 1),hy-3.4,hz+1.5))
    for k in range(6): B[f'sh{k}']=('chest',(np.cos(k*1.05)*22,50+np.sin(k*2.1)*9,-12+np.sin(k*1.05)*7))
    g=Giant('nihil',B)
    vd=lambda P,N:(mix(rgb('#0a0716'),rgb('#2a1f4a'),fbm(P/6)*1.5-.4),(fbm(P/9+5)>.52)*.48);bone=stone('#8a84a4','#e9e4f4','#ffffff',.0,4);gold=stone('#3b3350','#7d6fa8','#cfc2ff',0,4)
    # tubuh: jubah kosong yang mengerucut ke jurang
    t=np.linspace(0,1,9);g.put([tube([(0,-10+34*k,-1.5*np.sin(k*3)) for k in t],[3+9*k**.8 for k in t],16,flat=.75)]+[blade((np.cos(a)*9,24,np.sin(a)*7),(np.cos(a)*(5+3*(i%3)),-12-4*(i%2),np.sin(a)*6),6,1.5,up=(np.cos(a),0,np.sin(a)),tip=.7) for i,a in enumerate(np.linspace(0,6.28,11,endpoint=False))],'base',vd,.7,1.2,5,2600)
    g.put([tube([(0,22,0),(0,30,1),(0,40,2)],[10.5,8,10],14,flat=.72)],'spine',vd,.7,1,4,1300)
    for i in range(5): # rusuk
        y=27+i*3.2;w=9.2+i*.9
        for x in(-1,1): g.put([tube([(x*w*np.sin(a)*.95,y+1.6*np.cos(a),2+w*.85*np.cos(a)*1.05) for a in np.linspace(.18,2.7,10)],[.35,.7,.85,.9,.9,.85,.8,.7,.6,.4],6)],'spine' if i<4 else 'chest',bone,smooth=40)
    g.put([ell((0,47,1),(15,10,8.5)),ell((11,53,1),(7,5,6)),ell((-11,53,1),(7,5,6)),tube([(0,50,2),(0,60,4)],[6,4],12)],'chest',vd,.75,1.3,6,3600)
    g.put([ell((0,46,8.6),(3.1,3.8,1.6),sub=3)],'chest',glow('#b58cff',1),0,.3,1.5,500);g.put([ring((0,46,8.7),(0,0,1),4.9,.8,30,6),*[blade((np.cos(a)*5,46+np.sin(a)*5.4,8.7),(np.cos(a)*9,46+np.sin(a)*10,8),1.8,.8) for a in np.linspace(0,6.28,8,endpoint=False)]],'chest',bone,smooth=30)
    for x in(-1,1): # bahu: bilah-bilah
        for k in range(5): g.put([blade((x*(11+k*1.6),54-k*.8,0-k),(x*(17+k*5),66-k*4.2,-6-k*2),4.6,1.4,up=(0,.3,1),tip=.6)],'chest',bone,smooth=25)
    # kepala: tudung, wajah lubang hitam
    g.put([ell((0,62,2.8),(6.3,7.6,6.2),sub=4),cone((0,66,0),(0,72,-9),4.5,.3,8),tube([(0,56,4),(0,60,4)],[4.6,5],12)],'head',vd,.5,.7,3,2200);o=ring((0,62,8),(0,0,1),5.1,1,40,8,(1.1,1.6));g.put([o],'head',bone,smooth=40)
    g.put([tube([(0,62,8.3),(0,62,8.9)],[4.9,4.9],40)],'face',(*rgb('#000000'),0),smooth=30)
    for k in range(11): # mahkota patah
        a=(k-5)*.36;h=(10,7,13,8,15,19,15,8,13,7,10)[k];g.put([blade((np.sin(a)*6.4,67.5,3.5-np.cos(a)*-2.6),(np.sin(a)*9.4,67.5+h*.9,2-np.cos(a)*-1.2),2.3,1,up=(np.sin(a),0,np.cos(a)),tip=.75,base=.8)],'crown',bone,smooth=25)
    g.put([ring((0,68.5,2.8),(0,1,.12),7,.9,36,6)],'crown',gold)
    for s,x in(('l',1),('r',-1)):
        for i,(y,z,ex,ey,ez,hx,hy,hz) in enumerate(((53,2,32,42,8,34,20,22),(44,-2,27,26,0,40,8,10))):
            a=A([x*(14-i*3),y,z]);b=A([x*ex,ey,ez]);c=A([x*hx,hy,hz]);k=1-.22*i
            g.put([tube([a,a+(b-a)*.35,b],[4.6*k,4.3*k,2.9*k],12),ell(b,3.4*k,sub=2)],f'arm{i}_{s}',vd,.55,.9,4,1100);d=b+(c-b)
            g.put([tube([b,b+(c-b)*.3,c],[2.9*k,4*k,2.5*k],12)],f'fore{i}_{s}',vd,.55,.8,4,900);[g.put([ring(b+(c-b)*q,c-b,3.9*k-abs(q-.4)*2.2,.6,24,6)],f'fore{i}_{s}',bone) for q in(.3,.5,.7)];g.put([blade(b,b+(b-c)/np.linalg.norm(b-c)*9*k,3.4,1.5,up=(1,0,0),tip=.8)],f'fore{i}_{s}',bone,smooth=25)
            g.put([ell(c+[0,-1.5,.6],(5*k,3.4*k,3.4*k)),ell(c,(3,3,3))],f'hand{i}_{s}',vd,.5,.5,3,800);g.put([ell(c+[0,.9,2.6],(1.5,1.1,1.1),sub=2)],f'hand{i}_{s}',glow('#a06bff',.95))
            for f in range(4): p=A([x*hx+(f-1.5)*2.4,hy-3.4,hz+1.5]);g.put([tube([p+[0,1.6,-.6],p+[0,-2.2,1.6],p+[0,-6.3,.6],p+[0,-9.2,-1.6]],[1.25*k,1.15*k,.8*k,.06],8)],f'c{i}{f}_{s}',lambda P,N,p=p:(mix(rgb('#1a1330'),rgb('#efeaff'),(p[1]-P[:,1])/9),0),smooth=40)
    for k in range(6): p=A(B[f'sh{k}'][1]);g.put([box(p,(5,9,4),R(20*k,35*k,15*k),taper=.55)],f'sh{k}',bone if k%2 else vd,.6,.6,3,260,facet=.8)
    g.finish(OUT%'nihil',7,.45)
if __name__=='__main__':
    for n in sys.argv[1:] or ['gravor','silentia','chronex','specula','nihil']: globals()[n]()
