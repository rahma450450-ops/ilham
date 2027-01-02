"""Isi dunia: pohon berdaun, batu, reruntuhan, rumah, benda wilayah -> game/assets/props.glb"""
from giant import *
from build_bosses import stone,glow
bpy.ops.wm.read_factory_settings(use_empty=True);M={};rs=np.random.RandomState
class P(Giant):
    def __init__(s): s.name='p';s.names=['r'];s.parts=[];s.q=1
def done(k,g,ao=1.5,dark=.45): o=join(g.parts);M[k]=bake(o,ao,dark);print(k,len(M[k][3])//3);bpy.data.objects.remove(o)
def leaves(g,blobs,n,size,c1,c2,seed=1,flat=.5,drop=0):
    """Daun: pasangan segitiga menyebar di permukaan gumpalan, normal membulat agar cahayanya lembut."""
    r=rs(seed);V=[];F=[];NO=[];C=[];c1,c2=rgb(c1),rgb(c2);lo=min(b[0][1]-b[1] for b in blobs);hi=max(b[0][1]+b[1] for b in blobs);w=A([b[1]**2 for b in blobs]);w=w/w.sum()
    for _ in range(n):
        b=blobs[r.choice(len(blobs),p=w)];d=r.normal(size=3);d/=np.linalg.norm(d);d[1]=abs(d[1])*.9-.28;p=A(b[0])+d*b[1]*A([1,.8,1])*r.uniform(.72,1.05);a=np.cross(d,r.normal(size=3));a/=np.linalg.norm(a);e=np.cross(d,a)+d*.35+A([0,-drop,0]);s=size*r.uniform(.7,1.3);k=len(V)
        V+=[p-a*s*flat,p+e*s,p+a*s*flat,p-e*s*.55];fl=np.cross(V[k+1]-V[k],V[k+2]-V[k])@d>0;F+=[(k,k+1,k+2),(k,k+2,k+3)] if fl else [(k,k+2,k+1),(k,k+3,k+2)];t=(p[1]-lo)/(hi-lo);c=c1*(1-t)+c2*t;c=c*r.uniform(.82,1.18);C+=[c]*4;NO+=[d]*4
    o=link(V,F,fix=False);g.put([o],'r',lambda P_,N:(np.clip(A(C),0,1),0),smooth=180);return A(NO)
def tree(k,trunk,blobs,n,size,c1,c2,bark=('#4a3626','#7a5a3c'),seed=1,drop=0,inner=True):
    g=P();[g.put([tube(p,r,7)],'r',stone(*bark,None,0,.6),smooth=60) for p,r in trunk]
    if inner: g.put([ell(b[0],A([1,.8,1])*b[1]*.78,sub=2) for b in blobs],'r',lambda P_,N:(rgb(c1)*.62,0))
    leaves(g,blobs,n,size,c1,c2,seed,drop=drop);done(k,g,1.2,.6)
B=lambda *a:[((x,y,z),r) for x,y,z,r in a]
tree('tree1',[([(0,-.3,0),(.1,1.4,0),(-.05,3,.1),(.1,4.4,0)],[.42,.3,.24,.12]),([(0,2.3,0),(.9,3.5,.3)],[.17,.08]),([(0,2.6,0),(-.9,3.7,-.3)],[.16,.07])],B((0,5.3,0,1.9),(1.35,4.4,.5,1.3),(-1.35,4.6,-.4,1.35),(.1,4.3,-1.3,1.2),(-.2,4.4,1.3,1.15)),620,.36,'#2f6b34','#a5cf52')
tree('tree2',[([(0,-.3,0),(.15,2,0),(0,4.2,.1),(.1,6.4,0)],[.2,.16,.12,.05])],B((.1,6.2,0,1.05),(.3,5,.2,1),(-.3,4.3,-.2,.85),(0,7.2,0,.7)),380,.27,'#5f8a2e','#e6d65a',('#9a968c','#efece2'),2)
tree('bush',[([(0,-.1,0),(0,.4,0)],[.1,.05])],B((0,.45,0,.62),(.5,.35,.15,.42),(-.45,.35,-.1,.45)),190,.22,'#2f6b34','#8fc04a',seed=3)
tree('pine',[([(0,-.3,0),(0,7.6,0)],[.3,.05])],B((0,1.9,0,1.75),(0,3.2,0,1.45),(0,4.5,0,1.1),(0,5.7,0,.8),(0,6.8,0,.45)),560,.4,'#2d5060','#eaf5ff',('#3a3038','#5c4c50'),4,drop=.5)
tree('pinktree',[([(0,-.3,0),(.3,1.2,0),(-.1,2.6,.2),(.2,3.8,0)],[.4,.28,.22,.1]),([(0,2.1,0),(1.1,3.2,.2)],[.16,.07]),([(0,2.2,0),(-1.1,3.3,-.2)],[.16,.07])],B((.2,4.5,0,1.6),(1.5,3.7,.4,1.2),(-1.5,3.9,-.3,1.25),(0,3.8,1.2,1)),540,.34,'#a64fc4','#ffc3ee',('#3a2a5c','#6a4a94'),5)
g=P();r=rs(6) # palem
g.put([tube([(0,-.3,0),(.2,2,0),(.7,4,0),(1.5,5.8,0)],[.3,.22,.19,.16],8)],'r',stone('#7a5a34','#b98f58',None,0,.4))
for i in range(11):
    a=i*.571;d=A([np.cos(a),0,np.sin(a)]);g.put([tube([A([1.5,5.8,0])+d*q*2.7+A([0,.75*np.sin(q*2.6)-q*q*1.1,0]) for q in np.linspace(0,1,6)],[.05,.32,.36,.3,.2,.02],4,flat=.16,up=(0,1,0))],'r',lambda P_,N:(mix(rgb('#4f7a35'),rgb('#b9cf63'),fbm(P_/.5)),0),smooth=20)
g.put([ell((1.5+.2*np.cos(k*2),5.6,.2*np.sin(k*2)),(.17,.17,.17),sub=1) for k in range(4)],'r',(*rgb('#a5622a'),0));done('palm',g,1,.6)
def dead(k,c1,c2,seed,gl=None): # pohon mati bercabang
    g=P();r=rs(seed)
    def br(p,d,L,w,n):
        q=p+d*L;m=(p+q)/2+r.uniform(-.12,.12,3)*L;g.put([tube([p,m,q],[w,w*.8,w*.55],6)],'r',stone(c1,c2,None,0,.5) if not gl else (lambda P_,N:(mix(rgb(c1),rgb(c2),fbm(P_/.5)),(fbm(P_/.4)>.58)*.45)),smooth=60)
        if n:
            for _ in range(2 if n<3 else 3): e=d+r.normal(size=3)*.62;e[1]=abs(e[1])*.8+.15;e/=np.linalg.norm(e);br(q,e,L*r.uniform(.6,.8),w*.55,n-1)
    br(A([0,-.3,0.]),A([.05,1,.02]),2.3,.34,3);done(k,g,1,.5)
dead('deadtree','#2c2024','#54403c',7,1);dead('whitetree','#a59db8','#ffffff',8)
def rocks(k,parts,c1,c2,top,crack,vox=.13,tris=420,amp=.16,ns=.9): g=P();g.put([box(c,s,R(*a),taper=t) for c,s,a,t in parts],'r',stone(c1,c2,top,crack,1.1),vox,amp,ns,tris,facet=.8);done(k,g,1.2,.45)
rocks('rock1',[((0,.5,0),(1.9,1.5,1.5),(8,20,5),.8),((.8,.3,.5),(1,.9,1),(0,40,20),.8)],'#5a5c62','#9a9b98','#8fa35a',0);rocks('rock2',[((0,1.3,0),(1.7,3.4,1.5),(6,10,10),.6),((.9,.6,.3),(1.2,1.8,1.3),(0,50,-14),.7),((-.8,.4,-.3),(1.2,1.2,1.3),(10,20,12),.8)],'#5a5c62','#a09f9a','#8fa35a',0,.16,620,.2,1.3)
rocks('spire',[((0,4,0),(3.6,10,3.4),(3,10,4),.5),((1.8,2,1),(2.4,6,2.4),(0,40,-10),.5),((-1.7,1.6,-.6),(2.4,5,2.4),(6,20,10),.5),((.2,9.5,0),(1.7,5,1.6),(4,30,8),.25)],'#4a3034','#8f5a48','#c98a62',.5,.38,900,.5,2.6);rocks('ember',[((0,.5,0),(2,1.5,1.7),(10,20,10),.75),((.9,.4,-.5),(1.1,1.3,1),(0,50,20),.7)],'#2e2226','#5a4040',None,.5,.13,420)
rocks('snowrock',[((0,.7,0),(2.2,1.9,1.9),(10,20,10),.7),((1,.4,-.5),(1.2,1.3,1.2),(0,50,20),.7)],'#5f6f92','#a8bcdc','#ffffff',0);rocks('sandrock',[((0,.6,0),(2.4,1.5,1.9),(4,20,4),.8),((.2,1.6,0),(1.6,1,1.3),(5,60,4),.8)],'#8a6a44','#c9a470','#e8cf98',0);rocks('voidrock',[((0,1.6,0),(1.6,4.6,1.5),(6,10,10),.3),((.9,.6,.3),(1.1,2.4,1.1),(0,50,-14),.4)],'#1a1430','#4a3c78','#e6dffa',.5,.16,520,.2,1.2)
ru=stone('#8d8a80','#cfc9b8','#9db06a',0,1.2)
g=P();g.put([tube([(0,-.3,0),(0,.3,0)],[.85,.8],10),tube([(0,.3,0),(0,3.6,0)],[.55,.48],10)],'r',ru,.1,.05,.6,420);g.put([box((0,3.85,0),(1.35,.5,1.35),R(0,0,6))],'r',ru,0,0,1,None);done('pillar',g)
g=P();g.put([box((x,2,0),(1.1,4.6,1.2),R(0,0,x*.6)) for x in(-2.4,2.4)]+[box((np.cos(a)*2.4,4.2+np.sin(a)*2,0),(1.05,1.15,1.15),R(0,0,np.degrees(a))) for a in np.linspace(.12,2.5,7)],'r',ru,.13,.08,.8,700);done('arch',g)
# rumah desa
def house(k,roof,w=4.4,d=5,h=2.7):
    g=P();g.put([box((0,h/2,0),(w,h,d))],'r',stone('#d9ccb0','#f2e8d2',None,0,1.5));g.put([box((0,.18,0),(w+.4,.5,d+.4))],'r',ru,0)
    V=[(x*(w/2+.45),h-.1,z*(d/2+.45)) for z in(-1,1) for x in(-1,1)]+[(0,h+2.1,z*(d/2+.45)) for z in(-1,1)];o=link(V,[(0,1,4),(2,5,3),(0,4,5,2),(1,3,5,4),(0,2,3,1)]);g.put([o],'r',stone(*roof,None,0,.7),smooth=10)
    g.put([box((x*(w/2),h/2,z*d/2),(.28,h,.28)) for x in(-1,1) for z in(-1,0,1)]+[box((0,h-.1,z*(d/2+.02)),(w+.1,.25,.12)) for z in(-1,1)]+[box((0,h+.9,z*(d/2+.1)),(.22,2,.12)) for z in(-1,1)],'r',stone('#4a3222','#6e4c32',None,0,.6));g.put([box((0,.95,d/2+.05),(1.05,1.9,.12))],'r',stone('#5a3a24','#7d5636',None,0,.3));g.put([box((x*1.35,1.55,d/2+.05),(.7,.8,.1)) for x in(-1,1)]+[box((w/2+.05,1.55,z),(.1,.8,.8)) for z in(-1.2,1.2)],'r',glow('#ffd58a',.8));g.put([box((1.1,h+1.7,-1),(.6,1.9,.6))],'r',ru,0);done(k,g,1.4,.5)
house('house1',('#a5452f','#cf6a44'));house('house2',('#3a5f86','#5f8fb8'),5.4,4.2,3.1)
# Menara Enam
g=P();oc=lambda y0,y1,r0,r1:tube([(0,y0,0),(0,y1,0)],[r0,r1],12);g.put([oc(-.5,1,7,6.6),oc(1,2,5.6,5.4),oc(2,16,3.3,2.7),oc(16,17.2,3.6,3.9),oc(23,24,3.5,3.2)],'r',ru,smooth=25)
for k in range(6):
    a=k*np.pi/3;c,s=np.cos(a),np.sin(a);col=('#ff3b30','#ff8a1e','#ff4f9a','#36c9ff','#a56bff','#ffd15c')[k];g.put([tube([(c*2.9,17,s*2.9),(c*2.9,23.2,s*2.9)],[.35,.32],8),tube([(c*6.2,0,s*6.2),(c*6.2,4.6,s*6.2)],[.5,.42],8)],'r',ru,smooth=40);g.put([box((c*3.15,10,s*3.15),(1.1,7,.15),R(0,90-np.degrees(a),0))],'r',(*rgb(col),0));g.put([ell((c*6.2,5.2,s*6.2),(.45,.6,.45),sub=1)],'r',glow(col))
g.put([oc(24,29,3.7,.15)],'r',stone('#274a72','#4a7fb0',None,0,1),smooth=20);g.put([ell((0,20,0),(1.2,1.8,1.2),sub=1)],'r',glow('#bff4ff'));g.put([ring((0,20,0),(.3,1,0),2,.1,30,5)],'r',(*rgb('#d9b45a'),0));done('tower',g,3,.5)
# patung teleportasi, peti, tenda, bendera, pagar, lampu
g=P();g.put([tube([(0,0,0),(0,.5,0)],[1.3,1.15],8),tube([(0,.5,0),(0,.9,0)],[.8,.7],8),tube([(0,.9,0),(0,2.6,0)],[.34,.22],8)],'r',ru,smooth=25);g.put([ring((0,3.4,0),(0,0,1),.75,.1,24,5)],'r',(*rgb('#d9b45a'),0));g.put([ell((0,3.4,0),(.36,.6,.36),sub=1)],'r',glow('#6fe6ff'));done('way',g,.8)
wd=stone('#5f3f26','#8f6440',None,0,.4);gd=(*rgb('#e0b85c'),0)
g=P();g.put([box((0,.33,0),(1.15,.62,.75))],'r',wd);g.put([box((x*.5,.33,0),(.12,.68,.8)) for x in(-1,1)]+[box((0,.62,.39),(.24,.26,.06)),box((0,.05,0),(1.2,.1,.8))],'r',gd);done('chest',g,.4)
g=P();g.put([tube([(-.58,0,0),(.58,0,0)],[.38,.38],12)],'r',wd);g.put([tube([(x*.5-.06,0,0),(x*.5+.06,0,0)],[.41,.41],12) for x in(-1,1)],'r',gd);done('lid',g,.4)
g=P();o=link([(-1.8,0,-1.6),(1.8,0,-1.6),(1.8,0,1.6),(-1.8,0,1.6),(0,2.5,-1.5),(0,2.5,1.5)],[(0,1,4),(0,4,5,3),(1,2,5,4)]);g.put([o],'r',stone('#6b3a34','#9a5646',None,0,.8),smooth=10);g.put([tube([(x*1.95,-.1,z),(0,2.75,z)],[.07,.06],5) for x in(-1,1) for z in(-1.5,1.5)]+[tube([(0,2.55,-1.9),(0,2.55,1.9)],[.07,.07],5)],'r',wd);done('tent',g,.8)
g=P();g.put([tube([(0,-.2,0),(0,5.4,0)],[.09,.06],6)],'r',wd);g.put([ell((0,5.45,0),(.13,.13,.13),sub=1)],'r',gd);g.put([link([(.05,5.2,0),(1.5,4.95,0),(1.5,2.9,0),(.8,3.3,0),(.05,2.8,0)],[(0,1,2,3,4)])],'r',(*rgb('#e8e8f0'),0));done('flag',g,.8)
g=P();g.put([box((x,.5,0),(.16,1.1,.16)) for x in(-1.4,0,1.4)]+[box((0,y,0),(3,.13,.08),R(0,0,y*3)) for y in(.4,.8)],'r',wd);done('fence',g,.5)
g=P();g.put([tube([(0,-.1,0),(0,2.9,0)],[.1,.07],6),box((.3,2.85,0),(.7,.08,.08))],'r',stone('#26262e','#484854',None,0,.3));g.put([box((.58,2.5,0),(.26,.38,.26))],'r',glow('#ffd58a',.95));done('lamp',g,.5)
# wilayah 0: jangkar raksasa
ir=stone('#2c2a30','#6a6470','#a8744a',0,1.4);t=np.linspace(-1,1,13);g=P();g.put([tube([(0,-1,0),(0,10.5,0)],[.55,.45],8),box((0,8.6,0),(4.6,.6,.6)),tube([(np.sin(k*1.5)*4.6,2.9-np.cos(k*1.5)*3.1,0) for k in t],[.3+.55*(1-abs(k)) for k in t],7)]+[cone((x*4.5,2.3,0),(x*5.3,5.2,0),.95,.05,6) for x in(-1,1)],'r',ir,smooth=30);g.put([ring((0,11.4,0),(0,0,1),1.05,.25,18,6)]+[ring((1.3+i*.75,11+.12*i*i-i*.9,0),(i%2,0,1-i%2),.55,.16,10,5) for i in range(7)],'r',ir);done('anchor',g,2,.5)
# wilayah 1: organ es, gugus es
g=P();[g.put([tube([(x,-.3,z),(x,h,z)],[.42,.5],9),ring((x,h,z),(0,1,0),.52,.09,12,5)],'r',lambda P_,N:(mix(rgb('#7f9cd0'),rgb('#f2f8ff'),P_[:,1]/9),0),smooth=40) for x,z,h in((0,0,10),(1.05,.2,8.3),(-1.05,.2,8.8),(2.05,.5,6.3),(-2.05,.5,6.9),(3,.9,4.4),(-3,.9,4.8))];g.put([box((0,.5,.5),(7.4,1.2,2.2))],'r',stone('#6f84b4','#c8d8f2','#ffffff',0,1),.2,.1,1,400);done('organ',g,2,.55)
def cluster(k,c1,c2,gl,seed,n=8,H=3.2):
    g=P();r=rs(seed)
    for i in range(n): a=r.uniform(0,6.28);q=r.uniform(0,.9) if i else 0;h=H*(1-q*.5)*r.uniform(.6,1) if i else H;d=A([np.cos(a)*q*.7,1,np.sin(a)*q*.7]);d/=np.linalg.norm(d);p=A([np.cos(a)*q,-.3,np.sin(a)*q]);w=h*.13;g.put([tube([p,p+d*h*.72,p+d*h],[w,w*.95,.02],6)],'r',(lambda P_,N:(mix(rgb(c1),rgb(c2),P_[:,1]/H),0 if i%3 else gl)),smooth=10)
    done(k,g,1,.6)
cluster('ice','#5f8fd8','#eaf8ff',.55,1);cluster('crystal','#7a4bd0','#ffb8ee',.6,2,9,3.8)
# wilayah 2: roda gigi raksasa, tugu jam, obelisk
bz=stone('#6b4420','#c08c40','#e8c478',0,1.4);g=P();g.put([gear((0,2.4,0),(0,.16,1),5,1.1,18,.42,.14),ring((0,2.4,0),(0,.16,1),3.4,.35,30,5)],'r',bz,smooth=20);done('gearbig',g,2,.45)
g=P();g.put([tube([(0,-.3,0),(0,.8,0)],[1.5,1.3],8),tube([(0,.8,0),(0,8,0)],[.8,.62],8),tube([(0,10.9,0),(0,13.2,0)],[1.5,.08],4)],'r',stone('#4a5a5c','#8fa39c',None,0,1.4),smooth=20);g.put([box((0,9.4,0),(2.9,2.9,2.3))],'r',bz);g.put([tube([(0,9.4,z*1.1),(0,9.4,z*1.25)],[1.2,1.2],22) for z in(-1,1)],'r',(*rgb('#f4ead0'),0));g.put([box((x,9.4+y,z*1.3),(.14,l,.08),R(0,0,a)) for z in(-1,1) for x,y,l,a in((.0,.42,.9,0),(.28,0,.62,90))],'r',glow('#1f7f78',.6));done('clockpost',g,1.5,.45)
g=P();g.put([box((0,4,0),(1.7,8.6,1.7),None,.62)],'r',stone('#a5824e','#dcbf86','#f0dca8',0,1.4));V=[(x*.53,8.3,z*.53) for x,z in((-1,-1),(1,-1),(1,1),(-1,1))]+[(0,9.6,0)];g.put([link(V,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)])],'r',glow('#4ff5dc',.7),smooth=5);done('obelisk',g,1.5,.5)
# wilayah 3: cermin berdiri
g=P();g.put([box((0,4.6,0),(3.6,8.8,.25))],'r',(*rgb('#dff6ff'),.0));g.put([box((x*1.95,4.5,0),(.4,9.4,.6)) for x in(-1,1)]+[box((0,y,0),(4.3,.45,.65)) for y in(.1,9.2)]+[cone((x,9.3,0),(x*1.3,11+abs(1.2-abs(x))*1.2,0),.35,.02,5) for x in(-1.5,-.7,0,.7,1.5)],'r',stone('#4a2f8a','#a078e0','#ffc4f0',0,1),smooth=15);done('mirror',g,1,.55)
# wilayah 4: kubus hitam, tangga patah
g=P();g.put([box((0,0,0),(1,1,1),None,1,.05)],'r',stone('#07060f','#241c42',None,.5,.5),smooth=20);done('cube',g,.5,.7)
g=P();[g.put([box((0,i*.45+.1,-i*.8),(3.4*(1-(i>7)*.25*(i-7)),.5,.95),R(0,(i>6)*(i-6)*7,(i>6)*(i-6)*4))],'r',stone('#b8b0cc','#f6f2ff',None,0,1)) for i in range(11)];g.put([box((x*1.9,2.2,-3.6),(.4,5,.5),R(28-90,0,0)) for x in(-1,1)],'r',stone('#1a1430','#4a3c78',None,.4,1));done('stair',g,1,.6)
writestatic('game/assets/props.glb',M)
import os;print(len(M),'benda',os.path.getsize('game/assets/props.glb')>>10,'KB')
