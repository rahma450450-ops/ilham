"""Bangun semua karakter -> game/assets/<id>.glb
Pakai: python tools/build_chars.py <folder mocap> [id ...]"""
import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from blib import *
base=Base(sys.argv[1]);only=sys.argv[2:]
GR=A([[1,0,0],[0,0,-1],[0,1,0]],float) # +Y lokal -> depan kepalan
def hand(s): return A([.775*s,1.428,-.062])
def skull(c): H=c.head;return A([0,1.60+.118*H,-.026]),A([.088*H,.103*H,.108*H])
def hair(c,col,col2,style=(0,.5,-.4),L=.15,n=40,seed=3,r=.034,mix=.55,cap=True,bend=(0,-.15,-.1),low=-.35,sway=.25,jit=.25):
    o,R=skull(c);rs=np.random.RandomState(seed)
    if cap:
        e=c.ell(o+[0,.004,-.006],R*1.05,col,'Head',seg=18,ring=10);me=e.data;bm=bmesh.new();bm.from_mesh(me)
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if (lambda q:(q.z>o[2]+R[2]*.30 and q.y<o[1]+R[1]*.50) or q.y<o[1]-R[1]*.62)(f.calc_center_median())],context='FACES');bm.to_mesh(me);bm.free()
    for i in range(n):
        y=1-(i+.5)/n*(1-low);h=i*2.39996;q=np.sqrt(max(0,1-y*y));d=A([np.cos(h)*q,y,np.sin(h)*q])
        if d[2]>.35 and d[1]<.62: continue
        v=d*(1-mix)+A(style)*mix+rs.normal(0,jit*.3,3);c.spike(o+d*R*.93,v,L*(rs.uniform(.75,1.25)),r*rs.uniform(.85,1.2),col,bend=A(bend)+[d[0]*.1,0,0],col2=col2,up=d,sway=sway)
def bangs(c,col,col2,pts,L=.1,r=.026,out=.55,drop=.95,sway=.12):
    o,R=skull(c)
    for x,l,dx in pts:
        p=o+R*A([x,.80-.25*abs(x),np.sqrt(max(.05,1-x*x-.5))*1.05]);c.spike(p,(dx,-.15,out),L*l,r,col,bend=(dx*.3,-drop,-out*.55),col2=col2,up=(0,.3,1),flat=.5,sway=sway,n=7)
def gloves(c,x0,off,col,cuff=None):
    c.cut(((x0,0,0),(1,0,0)),((-x0,0,0),(1,0,0)));c.shell(lambda x,y,z:abs(x)>x0,off,col)
    if cuff:
        for s in(1,-1): c.ring((s*x0,1.455,-.068),(1,0,0),.047+off,.013,cuff,'lowerarm'+('_l' if s>0 else '_r'),seg=14)
def boots(c,y0,off,col,cuff=None,sole=None,wide=1.0):
    c.cut(((0,y0,0),(0,1,0)));c.shell(lambda x,y,z:y<y0,lambda x,y,z:off*(1+.5*(y>y0-.05)),col,smooth=9)
    for s,t in((1,'_l'),(-1,'_r')):
        if cuff: c.ring((s*.114,y0,-.05),(0,1,0),(.046+off)*wide,.014,cuff,'calf'+t,seg=16)
        if sole:
            pts=[(.055*np.sin(h)*(1+.12*np.cos(h)),.135*np.cos(h)) for h in np.linspace(0,2*np.pi,18,endpoint=False)];c.plate([(x*1.05,-y) for x,y in pts],(s*.118,.004,.005),A([[1,0,0],[0,0,1],[0,-1,0]]),.03,sole,{'foot'+t:.5,'ball'+t:.5})
def belt(c,y,col,buckle=None,rx=.15,rz=.118,h=.022):
    c.ring((0,y,-.022),(0,1,0),1,.0,col,'pelvis') if 0 else None
    n=26;V=[];F=[]
    for i in range(n):
        a=2*np.pi*i/n
        for dy,k in((-h,1),(h,1),(h,.93),(-h,.93)): V.append([np.sin(a)*rx*k,y+dy,np.cos(a)*rz*k-.022])
    F=[(i*4+k,((i+1)%n)*4+k,((i+1)%n)*4+(k+1)%4,i*4+(k+1)%4) for i in range(n) for k in range(4)]
    c.mesh(V,F,col,'pelvis',smooth=True)
    if buckle: c.box((0,y,rz-.018),(.055,h*2.6,.02),buckle,'pelvis')
def scarf(c,col,col2,tails=2,L=.55,y=1.515,r=.03,rad=.088,back=-.12,w=.05,sway=1.2):
    for k,(dy,rr) in enumerate(((0,rad),(.028,rad*.93))): c.ring((0,y+dy,-.03),(0,1,.18),rr,r,col,{'spine_03':.6,'neck_01':.4},seg=20,ts=8)
    for k in range(tails):
        x=(k-(tails-1)/2)*.09;t=np.linspace(0,1,9);c.tube([(x*(1+a)+.03*np.sin(a*5+k),y-.02-L*a*(.55+.12*k),back-L*.72*a) for a in t],w*(.7+.5*np.sin(t*2.6)),col,'spine_03',seg=8,flat=.16,up=(0,.6,1),col2=col2,sway=lambda q:sway*q**1.3)
DK=rgb('#17161c');ST=rgb('#8d95a5');GOLD=rgb('#e2ae3c');WH=rgb('#eef0f4')

def agoun():
    c=Char(base,'agoun',{'arm':1.04,'torso':1.02},skin='#dfa27c');red=rgb('#d8242f');dr=rgb('#7a0e1c');ch=rgb('#2b2a33')
    c.cut(((0,1.0,0),(0,1,0)),((0,1.44,0),(0,1,0)),((.52,0,0),(1,0,0)),((-.52,0,0),(1,0,0)),((.30,0,0),(1,0,0)),((-.30,0,0),(1,0,0)))
    wr=rgb('#e9dfcf')
    c.paint(lambda x,y,z:rgb('#3a3946') if y<1.0 and abs(x)<.3 else (wr if (.52<abs(x)) else (rgb('#4a1219') if y<1.52 and abs(x)<.17 and y>1.0 else None)))
    # jaket sobek tanpa lengan, terbuka di depan
    c.shell(lambda x,y,z:1.0<y<1.515 and abs(x)<.30 and not(z>.035 and abs(x)<.08),lambda x,y,z:.016+.02*max(0,1.15-y),ch,cx=(.30,.08),cy=(1.0,1.515),thick=.012)
    c.skirt([(1.02,.165,.135),(.92,.19,.16),(.80,.215,.185),(.70,.235,.205)],ch,arc=(28,332),seg=24,jag=.035,col2=rgb('#3c1a22'),sway=.5)
    for s in(1,-1):
        c.ring((s*.30,1.455,-.068),(1,0,0),.066,.016,dr,'upperarm'+('_l' if s>0 else '_r'),seg=14)
        for i in range(4): c.ring((s*(.55+.035*i),1.455,-.068),(1,.12*(-1)**i,0),.043,.006,rgb('#c9bba4'),'lowerarm'+('_l' if s>0 else '_r'),seg=12,ts=4)
    boots(c,.33,.014,DK,cuff=red,sole=rgb('#0c0c10'));belt(c,1.005,rgb('#5b3a24'),ST)
    # sarung tangan besi + rantai di lengan kanan
    c.shell(lambda x,y,z:x<-.5,.014,rgb('#6d7280'),thick=.01);c.box((-.80,1.47,-.062),(.05,.05,.11),ST,'hand_r');
    for k in(-1,0,1): c.spike((-.825,1.465,-.062+k*.032),(-1,.1,0),.05,.012,ST,W='hand_r',seg=5,flat=1,sway=0)
    for i in range(9):
        a=i*1.1;c.ring((-.38-.035*i,1.455+.062*np.cos(a),-.068+.062*np.sin(a)),(.5 if i%2 else 1,np.cos(a+1.5),np.sin(a+1.5)),.017,.0055,rgb('#9aa2b2'),'upperarm_r' if i<3 else 'lowerarm_r',seg=8,ts=5)
    c.face('#c2261e','#ff8a3c',brow='#5a0f12',angry=1.0);hair(c,red,rgb('#ff6a3a'),style=(0,.6,-.5),L=.155,n=42,r=.035,bend=(0,.05,-.25),seed=5)
    bangs(c,red,rgb('#ff6a3a'),[(-.75,1.1,-.9),(-.42,1.0,-.45),(-.08,.95,.15),(.28,1.0,.4),(.62,1.1,.9)],L=.088,drop=.6)
    scarf(c,red,dr,2,.62);return c
def bigbom():
    c=Char(base,'bigbom',{'arm':1.34,'torso':1.34,'leg':1.24,'hand':1.5,'neck_01':1.25},head=1.12,skin='#c98a62');o=rgb('#ff7a18');bk=rgb('#24242b');ye=rgb('#ffc928')
    c.cut(((0,1.03,0),(0,1,0)),((.34,0,0),(1,0,0)),((-.34,0,0),(1,0,0)))
    c.paint(lambda x,y,z:rgb('#4b4a3e') if y<1.03 and abs(x)<.3 else (bk if abs(x)<.34 and y<1.53 else None))
    c.shell(lambda x,y,z:1.05<y<1.5 and abs(x)<.25,.022,o,cx=(.25,),cy=(1.05,1.5),thick=.016);gloves(c,.5,.03,bk,cuff=o);boots(c,.36,.03,bk,cuff=o,sole=ye,wide=1.5)
    belt(c,1.03,rgb('#5b3a24'),ye,rx=.215,rz=.18,h=.028)
    c.plate([(-.05,.1),(.05,.1),(.05,-.1),(-.05,-.1)],(0,1.28,.19),np.eye(3),.03,bk,'spine_02')
    for i,y in enumerate((1.345,1.28,1.215)): c.box((0,y,.208),(.072,.026,.012),rgb('#ffb020',.9),'spine_02')
    def bomb(p,r,W,R=None):
        p=A(p);c.ell(p,(r,r,r),bk,W,seg=16,ring=10);c.ring(p,(0,1,0),r*1.0,r*.1,o,W,seg=20);c.cyl(p+[0,r*1.02,0],(0,1,0),r*.3,r*.3,ye,W,seg=10);c.tube([p+[0,r*1.1,0],p+[r*.2,r*1.5,0],p+[r*.6,r*1.7,0]],r*.07,rgb('#d8c8a8'),W,seg=5);c.ell(p+[r*.62,r*1.7,0],(r*.14,)*3,rgb('#ffdf60',1),W,seg=6,ring=4)
    for s,t in((1,'_l'),(-1,'_r')): bomb((s*.265,1.56,-.06),.095,{'clavicle'+t:.6,'upperarm'+t:.4});c.cyl((s*.66,1.455,-.068),(1,0,0),.098,.10,o,'lowerarm'+t,seg=14,bevel=.012);c.cyl((s*.66,1.455,-.068),(1,0,0),.101,.03,rgb('#ffb020',.8),'lowerarm'+t,seg=14)
    for k in range(5): a=np.radians(125+k*27.5);bomb((np.sin(a)*.235,.985,np.cos(a)*.20-.02),.045,'pelvis')
    c.cyl((.1,1.33,-.235),(0,1,0),.07,.34,o,'spine_03',bevel=.02);c.cyl((-.1,1.33,-.235),(0,1,0),.07,.34,o,'spine_03',bevel=.02)
    for x in(.1,-.1): c.cyl((x,1.36,-.235),(0,1,0),.073,.05,bk,'spine_03');c.cyl((x,1.53,-.235),(0,1,0),.03,.07,ST,'spine_03')
    c.face('#e07a10','#ffd84a',brow='#3a1a08',angry=.8);H=c.head
    c.ell((0,1.632,.060),(.070,.050,.064),bk,'Head',seg=14,ring=8);c.cyl((0,1.628,.122),(0,0,1),.026,.03,o,'Head',seg=12);[c.cyl((s*.055,1.618,.095),(s*.7,-.1,.7),.02,.035,ST,'Head',seg=10) for s in(1,-1)]
    hair(c,rgb('#3a2018'),o,style=(0,1,-.1),L=.14,n=40,r=.040,bend=(0,.1,-.1),seed=8,jit=.5);bangs(c,rgb('#3a2018'),o,[(-.5,.7,-.6),(-.15,.8,-.1),(.2,.8,.3),(.55,.7,.6)],L=.08,drop=.5)
    c.ring((0,1.60+.19*H,-.02),(0,1,.25),.101,.011,o,'Head',seg=22);return c
def paslacti():
    c=Char(base,'paslacti',{'arm':.98,'leg':1.0,'hand':1.35},skin='#f2c5a0');pk=rgb('#ff3d8b');tl=rgb('#19c3b8');dk=rgb('#31264a');lt=rgb('#ffd3e6')
    c.cut(((0,1.02,0),(0,1,0)),((.2,0,0),(1,0,0)),((-.2,0,0),(1,0,0)),((.44,0,0),(1,0,0)),((-.44,0,0),(1,0,0)),((0,.62,0),(0,1,0)))
    c.paint(lambda x,y,z:(dk if y>.62 else tl) if y<1.02 and abs(x)<.3 else (tl if abs(x)<.2 and y<1.53 else (lt if abs(x)>.2 else None)))
    c.shell(lambda x,y,z:1.1<y<1.52 and abs(x)<.24 and not(z>.03 and abs(x)<.04),.018,pk,cx=(.24,.04),cy=(1.1,1.52),thick=.014)
    for s,t in((1,'_l'),(-1,'_r')):
        for i in range(11): x=.25+.033*i;c.ring((s*x,1.455,-.068),(1,0,0),.053-.0006*i*i*.6,.014,pk if i%2 else lt,{'upperarm'+t:1 if x<.44 else .0,'lowerarm'+t:0 if x<.44 else 1},seg=16,ts=6) # lengan pegas
        c.ring((s*.114,.60,-.04),(0,1,0),.072,.02,pk,{'thigh'+t:.5,'calf'+t:.5},seg=16)
    gloves(c,.635,.022,tl,cuff=WH);boots(c,.27,.022,pk,cuff=WH,sole=WH,wide=1.15);belt(c,1.03,WH,pk)
    for s in(1,-1): c.ell((s*.045,1.30,.125),(.03,.03,.016),rgb('#7dfff0',.9),'spine_02')
    c.face('#12a89c','#8dfff0',brow='#b31d5c',angry=.2)
    hair(c,pk,rgb('#ff9ac6'),style=(.5,.75,-.3),L=.17,n=34,r=.048,bend=(.5,-.1,-.2),seed=11,jit=.12);bangs(c,pk,rgb('#ff9ac6'),[(-.7,.8,.5),(-.3,.9,.9),(.1,1.0,1.1),(.5,1.2,1.2)],L=.10,r=.034,drop=.45)
    o,R=skull(c) # kacamata renang di dahi
    for s in(1,-1): c.cyl(o+[s*.042,R[1]*.66,R[2]*.80],(s*.25,.45,1),.036,.03,dk,'Head',seg=16,bevel=.005);c.cyl(o+[s*.044,R[1]*.68,R[2]*.84+.008],(s*.25,.45,1),.028,.024,rgb('#7dfff0',.8),'Head',seg=14)
    c.ring(o+[0,R[1]*.40,0],(0,1,-.42),R[0]*1.10,.009,dk,'Head',seg=24);return c
def snc():
    c=Char(base,'snc',{'arm':.86,'torso':.90,'leg':.90},skin='#f0c8ac');w=rgb('#eef4fb');cy=rgb('#22c8ff');nv=rgb('#14305e');gl=rgb('#6fe8ff',1)
    c.cut(((0,1.0,0),(0,1,0)),((.24,0,0),(1,0,0)),((-.24,0,0),(1,0,0)),((.5,0,0),(1,0,0)),((-.5,0,0),(1,0,0)),((.09,0,0),(1,0,0)),((-.09,0,0),(1,0,0)),((0,.70,0),(0,1,0)))
    c.paint(lambda x,y,z:(nv if y>.70 else w) if y<1.0 and abs(x)<.3 else (w if abs(x)<.09 and y<1.53 else nv if abs(x)<.24 and y<1.53 else w if abs(x)<.5 else nv))
    c.shell(lambda x,y,z:1.18<y<1.53 and abs(x)<.22,.014,w,cx=(.22,),cy=(1.18,1.53),thick=.010);gloves(c,.56,.010,nv,cuff=cy);boots(c,.42,.012,w,cuff=cy,sole=cy)
    belt(c,1.0,nv,gl,rx=.137,rz=.108)
    c.plate([(0,.07),(.055,.02),(.02,-.02),(.0,-.085),(-.02,-.02),(-.055,.02)],(0,1.33,.118),np.eye(3),.014,gl,'spine_03')
    for s,t in((1,'_l'),(-1,'_r')):
        for k in range(3): c.plate([(0,0),(-.11-.02*k,.05),(-.03,-.05)],(s*.16,.36-.085*k,-.06),rot((0,1,0),90),.008,cy,'calf'+t)
        c.plate([(0,0),(.17,.05),(.05,-.04)],(s*.57,1.50,-.075),rot((0,1,0),90 if 1 else 0),.008,cy,'lowerarm'+t)
        h=hand(s);c.cyl(h,(0,0,1),.014,.16,nv,'hand'+t,seg=10);c.blade(h+[0,0,.08],GR,.46,.05,.014,rgb('#cfefff',.25),'hand'+t,gl,curve=.07*1,tip=.45);c.box(h+[0,0,.085],(.075,.03,.02),cy,'hand'+t)
    c.face('#1d8cff','#8fe9ff',brow='#8fa6c8',angry=.7);hr=rgb('#dfeaf8');h2=rgb('#58b8ff')
    hair(c,hr,h2,style=(0,.25,-1),L=.24,n=40,r=.034,bend=(0,.12,-.1),seed=4,jit=.15,mix=.72);bangs(c,hr,h2,[(-.7,1.0,-.9),(-.35,1.3,-.5),(0,.9,-.35),(.35,1.2,.5),(.7,1.1,.9)],L=.10,r=.022,drop=.55)
    o,R=skull(c)
    for s in(1,-1): c.cyl(o+[s*R[0]*1.03,-.01,0],(1,0,0),.032,.03,w,'Head',seg=14,bevel=.005);c.cyl(o+[s*R[0]*1.10,-.01,0],(1,0,0),.02,.028,gl,'Head',seg=12);c.plate([(0,0),(-.13,.075),(-.05,-.02)],o+[s*R[0]*1.14,.0,-.01],rot((0,1,0),-90),.007,cy,'Head')
    scarf(c,cy,nv,2,.85,r=.022,w=.042,rad=.078,sway=1.6);return c
def ghost():
    c=Char(base,'ghost',{'arm':.92,'torso':.96,'leg':.92},skin='#0c0716');v=rgb('#2a1552');v2=rgb('#6a35d8');st=rgb('#c9a8ff',1);vd=rgb('#0b0618');pk=rgb('#ff6ad5',1)
    c.cut(((0,1.0,0),(0,1,0)),((.52,0,0),(1,0,0)),((-.52,0,0),(1,0,0)));c.paint(lambda x,y,z:vd if y<1.53 or abs(x)>.2 else None)
    c.shell(lambda x,y,z:.98<y<1.53 and abs(x)<.52,lambda x,y,z:.018+.05*max(0,(abs(x)-.3))*2,v,cy=(.98,1.53),thick=.012,sway=lambda x,y,z:max(0,abs(x)-.4))
    c.skirt([(1.02,.16,.13),(.85,.21,.19),(.62,.27,.25),(.40,.33,.31),(.24,.37,.36)],v,arc=(16,344),seg=30,jag=.06,col2=v2,sway=1.1,stiff=.6)
    for s,t in((1,'_l'),(-1,'_r')):
        c.tube([(s*.40,1.455,-.068),(s*.52,1.435,-.07),(s*.64,1.40,-.08)],[.066,.092,.125],v,'lowerarm'+t,seg=14,cap=False,col2=v2,sway=lambda q:q*.5);c.ring((s*.64,1.40,-.08),(1,-.3,0),.125,.008,st,'lowerarm'+t,seg=16,ts=5)
        c.plate([(0,0),(.13,.07),(.24,.03),(.15,-.05)],(s*.10,1.50,-.03),rot((0,1,0),0 if s>0 else 180)@rot((1,0,0),-15),.02,rgb('#3b1f78'),'clavicle'+t,edge=st)
    belt(c,1.01,v2,st,rx=.16,rz=.132)
    # tudung + wajah gelap bermata bintang
    H=c.head;o,R=skull(c);n=20;V=[];F=[];rows=[(1.2,.10,-.10),(1.24,.085,-.01),(1.25,.055,.05),(1.24,.02,.09),(1.20,-.01,.115)]
    for i,(k,dy,z) in enumerate(rows):
        for q in range(n+1): a=np.radians(-128+256*q/n);V.append(o+[np.sin(a)*R[0]*k*1.05,dy*0+np.cos(a)*R[1]*k*1.06+.006*i,z-.01])
    m=n+1;F=[(i*m+q,i*m+q+1,(i+1)*m+q+1,(i+1)*m+q) for i in range(len(rows)-1) for q in range(n)];V.append(o+[0,.03,-.165]);F+=[(len(V)-1,q+1,q) for q in range(n)]
    hd=c.mesh(V,F,v,'Head');d=hd.modifiers.new('s','SOLIDIFY');d.thickness=.014;c.apply(hd);e=[A(V[(len(rows)-1)*m+q]) for q in range(m)];c.tube(e,.0065,st,'Head',seg=5)
    c.ring((0,1.525,-.035),(0,1,.15),.11,.045,v,{'spine_03':.6,'neck_01':.4},seg=20,ts=8);c.spike(o+[0,.06,-.13],(0,.1,-1),.20,.05,v,bend=(0,-.5,0),col2=v2,sway=.5)
    for s in(1,-1): c.plate([(-.026,-.004),(-.006,.011),(.028,.014),(.012,-.009)],(s*.037,1.60+.1*H,.086),A([[s,0,0],[0,1,0],[0,0,s]],float),.008,st,'Head')
    for k in range(9): a=k*2.4;c.plate([(0,.012),(.003,.003),(.012,0),(.003,-.003),(0,-.012),(-.003,-.003),(-.012,0),(-.003,.003)],(np.sin(a)*.1,1.1+.045*k,.128+.012*np.cos(k)-.02*abs(np.sin(a))),np.eye(3),.006,st,None)
    # cincin semesta di punggung
    for r,t in((.33,.010),(.26,.006)): c.ring((0,1.42,-.24),(0,.12,1),r,t,st if r>.3 else pk,'spine_03',seg=40,ts=5)
    for k in range(8): a=k*np.pi/4;c.ell((np.sin(a)*.33,1.42+np.cos(a)*.33,-.24),(.022,)*3,pk if k%2 else st,'spine_03',seg=8,ring=6)
    h=hand(-1);c.tube([h+[0,0,-.62],h+[0,0,.72]],.014,rgb('#4a2f86'),'hand_r',seg=8,up=(0,1,0)) # sabit
    pts=[(0,.0),(.10,.07),(.25,.09),(.42,.02),(.52,-.13),(.40,-.06),(.25,-.015),(.10,-.02)];c.plate(pts,h+[0,0,.70],A([[-1,0,0],[0,0,1],[0,1,0]],float),.014,rgb('#b996ff',.5),'hand_r',edge=st);c.ell(h+[0,0,.70],(.035,)*3,pk,'hand_r',seg=10,ring=7);return c
def onehit():
    c=Char(base,'onehit',{'arm':.95,'torso':.96},skin='#f0c39c');w=rgb('#f4f1ea');k=rgb('#1b1b24');g=GOLD;rd=rgb('#a31621')
    c.cut(((0,1.0,0),(0,1,0)),((.6,0,0),(1,0,0)),((-.6,0,0),(1,0,0)));c.paint(lambda x,y,z:k if (y<1.0 and abs(x)<.3) or (abs(x)<.2 and y<1.5 and not(z>.05 and abs(x)<.045 and y>1.34)) else (k if abs(x)>.6 and abs(x)<.69 else None))
    c.shell(lambda x,y,z:1.0<y<1.52 and abs(x)<.26 and not(z>.03 and abs(x)<.055),.018,w,cx=(.26,.055),cy=(1.52,),thick=.012)
    for s,t in((1,'_l'),(-1,'_r')):
        c.tube([(s*.19,1.462,-.062),(s*.25,1.457,-.066),(s*.38,1.44,-.07),(s*.50,1.41,-.08)],[.07,.088,.10,.135],w,{'upperarm'+t:.8,'lowerarm'+t:.2},seg=14,flat=1,cap=False,sway=lambda q:q*.5,col2=w);c.ring((s*.50,1.41,-.08),(1,-.25,0),.135,.008,g,{'upperarm'+t:.8,'lowerarm'+t:.2},seg=18,ts=5)
        # hakama
        c.tube([(s*.085,1.0,-.03),(s*.105,.75,-.035),(s*.125,.45,-.04),(s*.135,.17,-.045)],[.105,.118,.135,.155],k,None,seg=16,cap=False,sway=lambda q:q*.3,col2=rgb('#2c2c3a'))
        o=c.parts[-1];c.ring((s*.135,.17,-.045),(0,1,0),.155,.007,rd,'calf'+t,seg=18,ts=5)
    c.skirt([(1.02,.155,.13),(.86,.20,.175),(.66,.245,.225),(.50,.275,.255)],w,arc=(38,322),seg=26,col2=w,sway=.7,stiff=.55);c.ring
    belt(c,1.02,rd,g,rx=.155,rz=.13,h=.03);boots(c,.12,.010,rgb('#3a2a20'),sole=rgb('#6b4a2c'))
    h=hand(-1);c.cyl(h+[0,0,-.02],(0,0,1),.0155,.27,rd,'hand_r',seg=10);[c.box(h+[0,0,-.13+.045*i],(.022,.022,.018),g,'hand_r',R=rot((0,0,1),45),bevel=0) for i in range(5)]
    c.cyl(h+[0,0,.122],(0,0,1),.046,.012,g,'hand_r',seg=8);c.blade(h+[0,0,.128],GR,.86,.036,.010,rgb('#dfe6f2',.15),'hand_r',rgb('#ffffff',.55),curve=-.07,tip=.12,n=12)
    c.tube([(.17,1.06,.16),(.19,1.0,-.10),(.21,.93,-.42),(.22,.88,-.66)],[.022,.024,.022,.018],k,'pelvis',seg=8,flat=.55,up=(1,0,0));c.ring((.19,1.0,-.10),(.05,-.2,-1),.03,.008,g,'pelvis',seg=10)
    c.face('#c98a12','#ffe08a',brow='#101014',angry=.75);hk=rgb('#15151d');h2=rgb('#3a3f5c')
    hair(c,hk,h2,style=(0,.2,-.9),L=.09,n=36,r=.036,bend=(0,-.2,-.1),seed=6,jit=.1,mix=.7);bangs(c,hk,h2,[(-.85,1.7,.15),(-.5,.85,-.5),(-.12,.8,-.2),(.28,.8,.35),(.85,1.7,-.15)],L=.09,r=.022,drop=.9)
    o,R=skull(c);c.ring(o+[0,R[1]*.72,-R[2]*.95],(0,.5,-1),.03,.014,rd,'Head',seg=12)
    for i in range(5): t=np.linspace(0,1,9);a=(i-2)*.03;c.tube([o+[a*(1+2*q),R[1]*.75+.09*np.sin(q*2.2)-.62*q*q,-R[2]*1.0-.16*np.sin(q*1.9)-.05*q] for q in t],.034*np.sin(np.pi*(.25+.75*t)),hk,{'Head':.7,'spine_03':.3},seg=6,flat=.6,col2=h2,sway=lambda q:q*q*1.1)
    return c

ALL=[agoun,bigbom,paslacti,snc,ghost,onehit]
for f in ALL:
    if only and f.__name__ not in only: continue
    f().finish(f'game/assets/{f.__name__}.glb')
