"""Model ekskavator: semua kotak (cube), bone, dan ukuran lengan. Satuan px (16 = 1 blok).
Ruang JSON Bedrock: +x = kiri mesin, +y = atas, -z = depan."""
import math
P0=(24.0,-8.0)      # engsel boom (y,z)
ARMX=-2.0           # titik tengah lengan
L1,L2,L3=80.0,44.0,25.0
KNEE=(34.0,11.0)
CYL={'boom':((10,-5),(32,3)),'stick':((30,17),(-13,5)),'bucket':((4,7),(0,8))}
R_TR,PITCH,ZT=7.6,4.0,26.0
YT=8.6
bones={}; cubes=[]
def bone(n,parent,piv): bones[n]=dict(name=n,parent=parent,pivot=list(piv))
def box(b,x0,y0,z0,x1,y1,z1,mat,rot=None,piv=None,**k):
    c=dict(bone=b,o=[min(x0,x1),min(y0,y1),min(z0,z1)],s=[abs(x1-x0),abs(y1-y0),abs(z1-z0)],mat=mat,rot=rot,**k)
    c['piv']=list(piv) if piv else [c['o'][i]+c['s'][i]/2 for i in range(3)]
    cubes.append(c); return c
def seg(b,org,p,q,h,x0,x1,mat,ext=0.0,**k):
    """kotak memanjang dari p ke q (u=depan,v=atas) relatif titik org=(y,z)"""
    L=math.dist(p,q)+ext; a=math.atan2(q[1]-p[1],q[0]-p[0]); cu,cv=(p[0]+q[0])/2,(p[1]+q[1])/2
    y,z=org[0]+cv,org[1]-cu
    return box(b,x0,y-h/2,z-L/2,x1,y+h/2,z+L/2,mat,rot=[-math.degrees(a),0,0],**k)
def wheel(b,x0,x1,y,z,r,mat,n=4,**k):
    t=2*r*math.tan(math.pi/(2*n))
    for i in range(n):
        e=i*0.025
        box(b,x0-e,y-t/2,z-r,x1+e,y+t/2,z+r,mat,rot=[180/n*i,0,0],**k)
def post(b,x,z,y0,y1,r,mat,**k):
    t=2*r*math.tan(math.pi/8)
    for i,(a,w) in enumerate(((0,1),(45,1),(90,1),(135,1))):
        box(b,x-r,y0-i*.02,z-t/2,x+r,y1+i*.02,z+t/2,mat,rot=[0,a,0],**k)

bone('root',None,(0,0,0)); bone('chassis','root',(0,0,0)); bone('upper','chassis',(0,0,0))
# ---------- rangka bawah + rantai ----------
box('chassis',-13,7,-13,13,13,13,'dark')
box('chassis',-17,6,-20,17,11,-12,'dark',rot=[0,0,0]); box('chassis',-17,6,12,17,11,20,'dark')
for i in range(4): box('chassis',-11,13,-11*math.tan(math.pi/8),11,16+i*.02,11*math.tan(math.pi/8),'steel',rot=[0,45*i,0],piv=(0,0,0))
for side,sx in (('L',1),('R',-1)):
    def X(a,b): return (sx*a,sx*b)
    a,b=X(16.5,21.8)
    box('chassis',a,4,-22,b,12.4,22,'yellowdirty',tag='frame')
    c,d=X(21.8,22.4); box('chassis',c,5.5,-17,d,10.5,17,'yellowdirty',bolts=6)
    box('chassis',*[v for v in (X(15.6,22.8)[0],12.4,-6,X(15.6,22.8)[1],13.2,-1)],'dark')
    for i in range(6): wheel('chassis',X(16,22.6)[0] if sx>0 else -22.6,X(16,22.6)[1] if sx>0 else -16,3.4,-17.5+7*i,2.5,'steel',n=4,share='roller')
    x0,x1=min(a,b),max(a,b)
    for nm,z in (('idler',-ZT),('sprocket',ZT)):
        bone(f'{nm}{side}','chassis',(0,YT,z))
        wheel(f'{nm}{side}',min(X(17,21.5)),max(X(17,21.5)),YT,z,5.6,'yellowdirty' if nm=='idler' else 'steel',share=nm)
        wheel(f'{nm}{side}',min(X(16.4,22.3)),max(X(16.4,22.3)),YT,z,2.4,'steel',n=3,share='hub')
        if nm=='sprocket':
            for i in range(6): box(f'{nm}{side}',min(X(18.4,20)),YT-.7,z-6.9,max(X(18.4,20)),YT+.7,z+6.9,'steel',rot=[30*i+15,0,0],piv=(0,YT,z),share='tooth')
    s0,s1=min(X(14.4,24)),max(X(14.4,24)); l0,l1=min(X(17.6,20.8)),max(X(17.6,20.8))
    def shoe(b,y,z,ang):
        """ang: 0 = di bawah; memutar mengikuti lintasan"""
        pv=(0,y,z)
        box(b,s0,y-.75,z-1.85,s1,y+.55,z+1.85,'track',rot=[ang,0,0],piv=pv,share='shoe')
        box(b,s0+.1,y-1.65,z-.4,s1-.1,y-.75,z+.4,'track',rot=[ang,0,0],piv=pv,share='grouser')
        box(b,l0,y+.55,z-1.6,l1,y+1.5,z+1.6,'steel',rot=[ang,0,0],piv=pv,share='link')
    for part in ('bot','top'): bone(f'tr{side}_{part}','chassis',(0,YT,0))
    for part,z in (('front',-ZT),('rear',ZT)): bone(f'tr{side}_{part}','chassis',(0,YT,z))
    r=R_TR-.75
    for i in range(13):
        z=-ZT+PITCH*(i+.5)
        shoe(f'tr{side}_bot',YT-r,z,0); shoe(f'tr{side}_top',YT+r,z,180)
    for i in range(6):
        t=math.radians(15+30*i)            # dari bawah naik ke atas lewat depan / belakang
        shoe(f'tr{side}_front',YT-r*math.cos(t),-ZT-r*math.sin(t),-math.degrees(t))
        shoe(f'tr{side}_rear',YT-r*math.cos(t),ZT+r*math.sin(t),math.degrees(t))
# ---------- badan atas ----------
U='upper'
box(U,-22,16,-20,22,19,24,'dark')
box(U,-22.3,16.6,-20.3,-8,18.4,24,'yellow'); box(U,5,16.6,-20.4,22.3,18.4,24,'yellow')
# bobot belakang (membulat)
box(U,-17,16.2,23,17,33,31,'yellow',tag='cw')
for s in (1,-1):
    box(U,s*15.5,16.2,22.5,s*22.4,33,28.2,'yellow',tag='side')
    box(U,s*19-3.6,16.25,25.3-3.2,s*19+3.6,32.95,25.3+3.2,'yellow',rot=[0,-s*40,0])
box(U,-15,33,22.5,15,34.2,29.5,'yellow'); box(U,-13,20,31,13,23,31.5,'hazard',tag='hz')
for s in (1,-1): box(U,s*18.5,24,28.2,s*21.5,26.5,28.8,'redlamp')
box(U,-3,33.8,25,3,36,26.2,'dark')
# rumah mesin
box(U,-21.7,19,4,21.7,33,23,'yellow',tag='house'); box(U,-20.5,33,5,20.5,34.4,22,'yellow',tag='hood')
box(U,-19,34.4,6.5,-3,35,20.5,'plate'); box(U,3,34.4,8,18,35.3,19,'grille',tag='grille')
box(U,21.7,21.5,7,22.2,31,20,'grille',tag='grille'); box(U,-22.2,21.5,7,-21.7,31,20,'grille',tag='grille')
post(U,-15.5,18,35,43,1.5,'soot'); box(U,-17.2,42.6,16.4,-13.8,43.4,19.6,'soot',rot=[-14,0,0])
post(U,-6,17.5,35,38.5,2.2,'dark')
# kotak alat + tangki kanan, tangga
box(U,-22,19,-10,-9.2,31,4,'yellow',tag='tool'); box(U,-22,19,-15,-9.2,27,-10,'yellow'); box(U,-22,19,-20,-9.2,23,-15,'yellow')
box(U,-21.5,31,-9.5,-9.7,31.5,3.5,'plate'); box(U,-21.5,27,-14.8,-9.7,27.5,-10,'plate'); box(U,-21.5,23,-19.8,-9.7,23.5,-15,'plate')
for z in (-19,-9.5,3): box(U,-21.8,(23.5 if z<-15 else 31.5),z,-21,38,z+.8,'dark')
box(U,-21.8,38,-19,-21,38.8,3.8,'dark'); box(U,-21.8,34.5,-9.5,-21,35.1,3.8,'dark')
post(U,-11,0.5,31.5,33,1.3,'dark')
# dudukan boom
for x in (ARMX-5.2,ARMX+3.7): box(U,x,17,-13,x+1.5,28,-1,'yellow',bolts=2)
wheel(U,ARMX-5.8,ARMX+5.8,P0[0],P0[1],1.7,'steel',n=3)
box(U,-8.8,19,0,4.6,27,4,'dark')
for i,x in enumerate((-6,-4,-2,0)): box(U,x,26,-3+i*.3,x+1.1,27.1,2,'rubber',rot=[25,0,0])
# ---------- kabin ----------
x0,x1,z0,z1=5.,22.6,-20.,4.
box(U,x0,18.4,z0,x1,20.4,z1,'dark',tag='floor'); box(U,x0+1,20.4,z0+1.2,x1-1,20.7,z1-1,'plate')
box(U,x1-1,20.4,z0+1,x1,29,z1-1,'yellow',tag='door'); box(U,x0,20.4,z0+1,x0+1,28,z1-1,'yellow')
box(U,x0,20.4,z1-1,x1,30,z1,'yellow'); box(U,x0+1,20.4,z0,x1-1,22.6,z0+1,'yellow')
for x in (x0,x1-1.3):
    box(U,x,20.4,z0,x+1.3,44.6,z0+1.4,'dark'); box(U,x,28,z1-1.5,x+1.3,44.6,z1,'dark')
box(U,x1-1.1,29,-6.6,x1,44.6,-5.4,'dark'); box(U,x0,28,-6.6,x0+1.1,44.6,-5.4,'dark')
box(U,x0,44.6,z0-.6,x1,46.4,z1,'yellow',tag='roof'); box(U,x0+2,46.4,-14,x1-2,47,-2,'dark')
box(U,x0+.5,44.2,z0-2.6,x1-.5,44.9,z0+.4,'dark',rot=[12,0,0])
box(U,x1,31.5,-5,x1+.5,34,-4.2,'chrome'); box(U,x1,22,3-.6,x1+.8,34,3,'dark')
box(U,x1,29.2,-19,x1+.7,30,2,'dark')
# interior
sx0,sx1=9.2,18.4
box(U,sx0+1.4,20.7,-6,sx1-1.4,22.6,1,'dark'); box(U,sx0,22.6,-9.5,sx1,24.4,1,'leather',tag='seat')
box(U,sx0+.3,24.4,.2,sx1-.3,36.5,2.2,'leather',rot=[-6,0,0],tag='seat'); box(U,sx0+2.3,36.3,.9,sx1-2.3,39.6,2.4,'leather',rot=[-6,0,0])
for xa,xb in ((6.4,8.9),(18.7,21.2)):
    box(U,xa,22,-9,xb,27.4,0,'plastic'); box(U,xa+.9,27.4,-8.2,xa+1.6,30.4,-7.5,'dark'); box(U,xa+.5,30.2,-8.7,xa+2,32.6,-7.1,'rubber')
box(U,6.2,20.7,-18.6,7.6,29.6,-16.6,'plastic'); box(U,6.1,29.4,-18.4,8.7,33.4,-17.4,'screen',rot=[0,-22,0],tag='screen')
for x in (11.4,14.8): box(U,x,20.7,-17.4,x+1.6,21.2,-13.6,'rubber'); box(U,x+.5,21,-17,x+1.1,27.5,-16.4,'dark',rot=[12,0,0]); box(U,x+.2,27.2,-15.9,x+1.4,29,-14.7,'rubber')
# spion
box(U,x1,40,-21,x1+3,40.6,-20.4,'dark'); box(U,x1+2,34.5,-21.6,x1+4.6,40.4,-20.6,'dark',tag='mirror')
bone('glass','upper',(0,0,0))
box('glass',x0+1.3,22.6,z0+.3,x1-1.3,44.6,z0+.7,'glass'); box('glass',x0+1.3,30,z1-.8,x1-1.3,44.6,z1-.4,'glass')
box('glass',x1-.8,29,z0+1.4,x1-.4,44.6,-6.6,'glass'); box('glass',x1-.8,29,-5.4,x1-.4,44.6,z1-1.5,'glass')
box('glass',x0+.4,28,z0+1.4,x0+.8,44.6,-6.6,'glass'); box('glass',x0+.4,28,-5.4,x0+.8,44.6,z1-1.5,'glass')
# lampu
bone('lamps','upper',(0,0,0))
for x in (7,17.6): box(U,x-.4,46.4,z0-.4,x+3.4,49.2,z0+1.6,'dark'); box('lamps',x,46.8,z0-.6,x+3,48.8,z0-.35,'lamp')
box(U,-20,23.5,-20.2,-15.6,26.2,-18.5,'dark'); box('lamps',-19.6,23.8,-20.5,-16,25.9,-20.2,'lamp')
bone('beacon','upper',(8,47,1)); box(U,6.7,46.4,-.3,9.3,47,2.3,'dark'); box('beacon',7,47,0,9,49.6,2,'beacon')
# ---------- lengan ----------
B0=(ARMX,)+P0
bone('boom','upper',B0)
def arm(b,org,pts,hs,w,mat,nm):
    for i in range(len(pts)-1):
        h=(hs[i]+hs[i+1])/2
        seg(b,org,pts[i],pts[i+1],h,ARMX-w/2+i*.03,ARMX+w/2-i*.03,mat,ext=h*.13,tag=nm+str(i))
        seg(b,org,(pts[i][0],pts[i][1]+h/2),(pts[i+1][0],pts[i+1][1]+h/2),.7,ARMX-w/2-.45,ARMX+w/2+.45,mat,ext=.6)
        seg(b,org,(pts[i][0],pts[i][1]-h/2),(pts[i+1][0],pts[i+1][1]-h/2),.7,ARMX-w/2-.45,ARMX+w/2+.45,mat,ext=.6)
kx,ky=KNEE
arm('boom',P0,[(0,0),(kx*.45,ky*.5),(kx*.8,ky*.9),(kx*1.25,ky*.97),(kx*1.75,ky*.55),(L1-3,.6)],[6,8.5,10.5,10.3,8,6],7,'yellow','boom')
def pin(b,org,p,w,r=1.5): wheel(b,ARMX-w/2,ARMX+w/2,org[0]+p[1],org[1]-p[0],r,'steel',n=3)
for s in (-1,1):
    seg('boom',P0,(L1-9,1),(L1+2.6,0),6.2,ARMX+s*3.2-.6,ARMX+s*3.2+.6,'yellow')
    seg('boom',P0,(25,13),(33,17),5.5,ARMX+s*1.9-.4,ARMX+s*1.9+.4,'yellow')
pin('boom',P0,(L1,0),8.6,1.7); pin('boom',P0,CYL['boom'][1],13.4)
for s in (-1,1):  # selang hidrolik
    seg('boom',P0,(4,6.3),(26,16.6),1.0,ARMX+s*2.5-.5,ARMX+s*2.5+.5,'rubber'); seg('boom',P0,(44,16.9),(72,6.6),1.0,ARMX+s*2.8-.5,ARMX+s*2.8+.5,'rubber')
S0=(P0[0],P0[1]-L1); bone('stick','boom',(ARMX,)+S0)
arm('stick',S0,[(-13,3.6),(-2,1.8),(12,2.4),(28,1.5),(L2-1,0)],[5,8.5,8.5,6.4,4.6],5,'yellow','stick')
pin('stick',S0,CYL['stick'][1],7); pin('stick',S0,CYL['bucket'][0],7); pin('stick',S0,(L2,0),8,1.5)
for s in(-1,1): seg('stick',S0,(1,7),(7,7),3.4,ARMX+s*2.2-.35,ARMX+s*2.2+.35,'yellow')
W0=(S0[0],S0[1]-L2); bone('bucket','stick',(ARMX,)+W0)
hw=10.
prof=[(2.5,-9.5),(3.2,2.5),(8,7.6),(14.5,7),(19.5,2.6),(22.3,-.3)]
for i in range(len(prof)-1): seg('bucket',W0,prof[i],prof[i+1],1.1,ARMX-hw+i*.02,ARMX+hw-i*.02,'bucket',ext=.9,tag=f'shell{i}')
for s in (-1,1):
    a,b=ARMX+s*(hw-.9),ARMX+s*(hw+.15)
    seg('bucket',W0,(2.6,-3.3),(11,-3.3+2.4),9.6,a,b,'bucket'); seg('bucket',W0,(8,1.2),(17.8,.4),8.6,a-s*.02,b+s*.02,'bucket')
    seg('bucket',W0,(3,-8.4),(22,-1.2),1.8,a-s*.04,b+s*.35,'steel')
    seg('bucket',W0,(-1.6,4),(5,4.4),10.5,ARMX+s*3.4-.6,ARMX+s*3.4+.6,'bucket')
for i in range(5):
    x=ARMX-hw+.6+i*(2*hw-3.0)/4
    seg('bucket',W0,(20.6,1.3),(L3,-2.0),1.3,x,x+1.8,'tooth')
pin('bucket',W0,CYL['bucket'][1],8.4,1.3)
bone('load','bucket',(ARMX,W0[0]+3,W0[1]-11))
seg('load',W0,(4.2,-1.5),(17,-.4),11,ARMX-hw+1,ARMX+hw-1,'soil',tag='soil'); seg('load',W0,(5,-7),(15,-4.2),5,ARMX-hw+2.4,ARMX+hw-2.6,'soil',tag='soil2')
# ---------- silinder hidrolik ----------
def cyl(nm,parA,orgA,A,parB,orgB,B,lb,lr,xs,r):
    bone(f'{nm}_barrel',parA,(ARMX,orgA[0]+A[1],orgA[1]-A[0])); bone(f'{nm}_rod',parB,(ARMX,orgB[0]+B[1],orgB[1]-B[0]))
    for x in xs:
        ya,za=orgA[0]+A[1],orgA[1]-A[0]; yb,zb=orgB[0]+B[1],orgB[1]-B[0]
        for i,a in enumerate((0,45)): 
            k=r*(1 if i==0 else .98)
            box(f'{nm}_barrel',x-k,ya-k,za-lb,x+k,ya+k,za-(-.6),'cylbody',rot=[0,0,a],share=nm+'b'+str(i))
        box(f'{nm}_barrel',x-r-.35,ya-r-.35,za-lb,x+r+.35,ya+r+.35,za-lb+1.8,'dark',share=nm+'cap')
        q=r*.58
        for i,a in enumerate((0,45)): box(f'{nm}_rod',x-q,yb-q,zb-.4,x+q,yb+q,zb+lr,'chrome',rot=[0,0,a],share=nm+'r'+str(i))
        box(f'{nm}_rod',x-r*.8,yb-r,zb-r,x+r*.8,yb+r,zb+r,'dark',share=nm+'eye')
cyl('boomcyl','upper',P0,CYL['boom'][0],'boom',P0,CYL['boom'][1],19.5,19,(ARMX-5.25,ARMX+5.25),1.55)
cyl('stickcyl','boom',P0,CYL['stick'][0],'stick',S0,CYL['stick'][1],36,33,(ARMX,),2.0)
cyl('bucketcyl','stick',S0,CYL['bucket'][0],'bucket',W0,CYL['bucket'][1],30,23,(ARMX,),1.7)
