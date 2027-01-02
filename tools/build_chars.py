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

# ===== BOS =====
def helm(c,col,seg=16,r=1.22): o,R=skull(c);return c.ell(o+[0,.0,.0],R*A([r,r*1.05,r]),col,'Head',seg=seg,ring=10)
def gravor():
    c=Char(base,'gravor',{'arm':1.55,'torso':1.5,'leg':1.45,'hand':1.5,'neck_01':1.4},head=1.0,skin='#3d3a40');r1=rgb('#57525c');r2=rgb('#2c2a31');lv=rgb('#ff6a1e',1);br=rgb('#8a5a32')
    c.paint(lambda x,y,z:r2);rs=np.random.RandomState(1)
    c.shell(lambda x,y,z:1.05<y<1.5 and abs(x)<.25,.035,r1,cx=(.25,),cy=(1.05,1.5),thick=.02);gloves(c,.48,.035,r1,cuff=br);boots(c,.42,.04,r1,cuff=br,sole=r2,wide=1.8);belt(c,1.03,br,lv,rx=.25,rz=.21,h=.035)
    def rock(p,s,W,col=None): 
        o=c.ell(p,(s,s*.85,s*.95),col or r1,W,seg=7,ring=5)
        for v in o.data.vertices: v.co=Vector(p)+(v.co-Vector(p))*rs.uniform(.78,1.2)
        o.data.shade_flat()
    for s,t in((1,'_l'),(-1,'_r')):
        W={'clavicle'+t:.6,'upperarm'+t:.4};rock((s*.30,1.60,-.06),.17,W);rock((s*.40,1.55,.02),.10,W,r2);rock((s*.27,1.70,-.14),.10,W,r2);c.spike((s*.36,1.70,-.08),(s*.5,1,-.1),.26,.06,br,W=W,seg=6,flat=1,sway=0);c.spike((s*.26,1.73,-.12),(s*.15,1,-.3),.20,.05,br,W=W,seg=6,flat=1,sway=0)
        rock((s*.60,1.46,-.068),.115,'lowerarm'+t);c.ring((s*.50,1.455,-.068),(1,0,0),.10,.016,lv,'lowerarm'+t,seg=14);rock((s*.13,.56,.04),.09,'calf'+t);c.ring((s*.114,.48,-.045),(0,1,0),.105,.012,lv,'calf'+t,seg=14)
    c.ell((0,1.33,.155),(.075,.075,.05),lv,'spine_03',seg=10,ring=8);c.ring((0,1.33,.165),(0,0,1),.095,.02,br,'spine_03',seg=10,ts=5)
    for k in range(5): a=np.radians(90+k*72);c.tube([(np.cos(a)*.1,1.33+np.sin(a)*.1,.17),(np.cos(a+.3)*.17,1.33+np.sin(a+.3)*.16,.15)],[.008,.004],lv,'spine_03',seg=5)
    o,R=skull(c);helm(c,r1,8,1.25).data.shade_flat();c.box(o+[0,-.005,R[2]*1.12],(.15,.024,.05),rgb('#120a08'),'Head');[c.box(o+[s*.036,-.005,R[2]*1.24],(.045,.014,.02),lv,'Head') for s in(1,-1)]
    for s in(1,-1): c.tube([o+[s*.08,.07,0],o+[s*.20,.10,.02],o+[s*.26,.20,.05],o+[s*.22,.30,.08]],[.04,.036,.024,.003],br,'Head',seg=7)
    c.skirt([(1.03,.25,.21),(.85,.29,.25),(.68,.31,.27)],r2,arc=(0,360),seg=14,sway=.15,col2=br,jag=.03)
    h=hand(-1);c.tube([h+[0,0,-.35],h+[0,0,.95]],.022,rgb('#3a3036'),'hand_r',seg=8,up=(0,1,0)) # jangkar
    c.ring(h+[0,0,-.42],(0,1,0),.07,.018,r1,'hand_r',seg=14);c.plate([(-.06,0),(-.05,.1),(-.20,.06),(-.36,-.10),(-.42,-.02),(-.40,-.26),(-.20,-.20),(-.28,-.14),(-.16,-.05),(0,.02),(.16,-.05),(.28,-.14),(.20,-.20),(.40,-.26),(.42,-.02),(.36,-.10),(.20,.06),(.05,.1),(.06,0)][::-1],h+[0,0,.95],GR,.09,r1,'hand_r',edge=lv);return c
def silentia():
    c=Char(base,'silentia',{'arm':.80,'torso':.84,'leg':.9,'neck_01':.85},head=1.02,skin='#dfe9f5');w=rgb('#e6eef8');ic=rgb('#9cc9ee');dk=rgb('#23395c');gl=rgb('#bff0ff',1)
    c.cut(((.5,0,0),(1,0,0)),((-.5,0,0),(1,0,0)),((0,1.28,0),(0,1,0)));c.paint(lambda x,y,z:dk if (y<1.28 and abs(x)<.3) or abs(x)>.5 else None);c.shell(lambda x,y,z:1.0<y<1.53 and abs(x)<.22,.012,w,cx=(.22,),cy=(1.0,1.53),thick=.01)
    c.skirt([(1.05,.125,.10),(.95,.165,.14),(.70,.24,.21),(.40,.33,.30),(.10,.43,.40),(.015,.47,.44)],w,seg=36,col2=ic,sway=.5,stiff=.82);c.skirt([(1.06,.14,.115),(.90,.20,.17),(.66,.29,.26),(.45,.35,.32)],dk,arc=(40,320),seg=24,col2=rgb('#4a78b0'),sway=.7,stiff=.75,jag=.03)
    belt(c,1.05,ic,gl,rx=.13,rz=.11);o,R=skull(c)
    c.cape([(1.50,.16,-.13),(1.2,.24,-.22),(.8,.34,-.34),(.4,.42,-.46),(.08,.47,-.56)],w,ic,sway=.9,jag=.05)
    for s,t in((1,'_l'),(-1,'_r')):
        c.tube([(s*.30,1.455,-.068),(s*.48,1.42,-.07),(s*.66,1.33,-.08)],[.06,.10,.17],w,'lowerarm'+t,seg=14,cap=False,col2=ic,sway=lambda q:q*.7);c.ell((s*.20,1.50,-.05),(.085,.05,.075),ic,{'clavicle'+t:.6,'upperarm'+t:.4});c.spike((s*.24,1.52,-.05),(s*1,.55,-.1),.20,.03,w,W={'clavicle'+t:.6,'upperarm'+t:.4},sway=0)
        h=hand(s) # garpu tala
        c.cyl(h,(0,0,1),.013,.22,ST,'hand'+t,seg=8)
        for q in(1,-1): c.tube([h+[0,0,.10],h+[q*.05,0,.16],h+[q*.055,0,.30],h+[q*.05,0,.66]],[.013,.013,.011,.008],rgb('#d8f4ff',.35),'hand'+t,seg=6,up=(0,1,0))
    c.ell(o+[0,0,.0],R*1.10,w,'Head',seg=18,ring=12);c.plate([(-.062,.05),(.062,.05),(.058,-.04),(0,-.115),(-.058,-.04)],o+[0,-.01,R[2]*1.02],rot((1,0,0),4),.03,rgb('#f8fbff'),'Head',edge=ic);
    for s in(1,-1): c.plate([(-.028,0),(0,.005),(.028,0),(0,-.005)],o+[s*.034,.004,R[2]*1.02+.02],np.eye(3),.006,dk,'Head');c.tube([o+[s*.034,-.01,R[2]*1.17],o+[s*.036,-.07,R[2]*1.10]],[.003,.001],gl,'Head',seg=4)
    for k in range(3): c.box(o+[0,-.058-.0,R[2]*1.17],(.05,.003,.006),dk,'Head') if k==0 else c.box(o+[(k-1.5)*.03,-.058,R[2]*1.17],(.003,.018,.006),dk,'Head') # mulut terjahit
    for s in(1,-1): c.tube([o+[s*.07,.08,-.02],o+[s*.13,.02,-.07],o+[s*.15,-.2,-.10],o+[s*.16,-.42,-.10]],[.05,.05,.045,.01],ic,{'Head':.5,'spine_03':.5},seg=8,flat=.4,col2=w,sway=lambda q:q*.6)
    c.ring(o+[0,.06,-.16],(0,0,1),.25,.011,gl,'Head',seg=40,ts=5);[c.spike(o+[np.sin(a)*.25,.06+np.cos(a)*.25,-.16],(np.sin(a),np.cos(a),0),.15 if k%2==0 else .08,.016,gl,sway=0) for k,a in enumerate(np.linspace(-np.pi*.75,np.pi*.75,13))];return c
def gear(c,p,ax,r,th,n,col,W,hole=.5,edge=None):
    a=A(ax,float)/np.linalg.norm(ax);u=np.cross(a,[0,1,0] if abs(a[1])<.9 else [1,0,0]);u/=np.linalg.norm(u);R=np.stack([u,np.cross(a,u),a],1);pts=[]
    for i in range(n):
        for d,q in((0,1),(.25,1),(.35,1.18),(.65,1.18),(.75,1)): h=2*np.pi*(i+d)/n;pts.append((np.cos(h)*r*q,np.sin(h)*r*q))
    c.plate(pts,p,R,th,col,W,edge=edge);return R
def chronex():
    c=Char(base,'chronex',{'arm':1.0,'torso':1.08,'leg':.95},head=1.0,skin='#3a2c20');b=rgb('#c98f35');b2=rgb('#7a4f1d');dk=rgb('#1d1a20');gl=rgb('#ffe27a',1);tq=rgb('#35e0c8',1);iv=rgb('#f3e7c6')
    c.paint(lambda x,y,z:dk);c.shell(lambda x,y,z:1.02<y<1.52 and abs(x)<.23,.022,rgb('#3b2a4c'),cx=(.23,),cy=(1.02,1.52),thick=.014);gloves(c,.52,.018,b,cuff=b2);boots(c,.45,.018,b,cuff=b2,sole=b2);belt(c,1.02,b2,gl,rx=.175,rz=.14)
    c.skirt([(1.02,.17,.14),(.80,.23,.20),(.50,.30,.28),(.26,.35,.33)],rgb('#3b2a4c'),arc=(30,330),seg=26,col2=rgb('#201630'),sway=.8,stiff=.6)
    c.cyl((0,1.33,.13),(0,0,1),.10,.035,b,'spine_03',seg=24,bevel=.006);c.cyl((0,1.33,.149),(0,0,1),.085,.006,iv,'spine_03',seg=24)
    for k in range(12): a=k*np.pi/6;c.box((np.sin(a)*.07,1.33+np.cos(a)*.07,.154),(.006,.018 if k%3==0 else .010,.004),dk,'spine_03',R=rot((0,0,1),-k*30),bevel=0)
    for a,L in((40,.05),(-60,.065)): c.plate([(-.005,-.01),(.005,-.01),(0,L)],(0,1.33,.158),rot((0,0,1),a),.004,rgb('#c22a2a',.5),'spine_03')
    gear(c,(0,1.40,-.20),(0,0,1),.28,.03,16,b,'spine_03',edge=b2);gear(c,(.27,1.62,-.22),(0,0,1),.13,.025,10,b2,'spine_03',edge=b);gear(c,(-.25,1.22,-.22),(0,0,1),.12,.025,10,b2,'spine_03',edge=b);c.cyl((0,1.40,-.222),(0,0,1),.20,.02,dk,'spine_03',seg=28);c.ring((0,1.40,-.235),(0,0,1),.19,.01,tq,'spine_03',seg=36,ts=5)
    for s,t in((1,'_l'),(-1,'_r')):
        W={'clavicle'+t:.6,'upperarm'+t:.4};gear(c,(s*.25,1.53,-.06),(s*.5,1,0),.115,.05,9,b,W,edge=b2);c.ell((s*.25,1.555,-.06),(.07,.045,.07),b2,W,seg=12,ring=8);c.ell((s*.27,1.60,-.06),(.02,)*3,tq,W,seg=8,ring=6);c.cyl((s*.463,1.455,-.073),(0,0,1),.055,.05,b2,'lowerarm'+t,seg=12,bevel=.008);c.cyl((s*.114,.542,.02),(0,0,1),.05,.05,b2,'calf'+t,seg=12,bevel=.008)
    o,R=skull(c);helm(c,b,16,1.12);c.cyl(o+[0,-.005,R[2]*.95],(0,0,1),.078,.05,b2,'Head',seg=24,bevel=.006);c.cyl(o+[0,-.005,R[2]*.95+.022],(0,0,1),.066,.014,iv,'Head',seg=24)
    for k in range(12): a=k*np.pi/6;c.box(o+[np.sin(a)*.054,-.005+np.cos(a)*.054,R[2]*.95+.031],(.004,.012,.003),dk,'Head',R=rot((0,0,1),-k*30),bevel=0)
    for a,L in((55,.036),(-55,.050)): c.plate([(-.005,-.006),(.005,-.006),(0,L)],o+[0,-.005,R[2]*.95+.033],rot((0,0,1),a),.004,rgb('#ff3a2a',.8),'Head')
    for k in range(7): a=np.radians(-60+20*k);c.spike(o+[np.sin(a)*.085,np.cos(a)*.10,-.01],(np.sin(a),np.cos(a),0),.12 if k%2 else .075,.014,gl if k==3 else b,sway=0,flat=.7)
    for s,L,t in((-1,.95,'_r'),(1,.58,'_l')): h=hand(s);c.cyl(h,(0,0,1),.016,.2,b2,'hand'+t,seg=10);c.plate([(-.018,0),(.018,0),(.022,L*.55),(.055,L*.68),(.0,L),(-.055,L*.68),(-.022,L*.55)],h+[0,0,.10],GR,.016,b,'hand'+t,edge=gl);c.ring(h+[0,0,.10+L*.30],(0,1,0),.045,.008,tq,'hand'+t,seg=16,ts=5)
    return c
def specula():
    c=Char(base,'specula',{'arm':.9,'torso':.92,'leg':.92},head=1.0,skin='#2a2440');a1=rgb('#b8c8ff',.15);a2=rgb('#7fe9ff',.4);pk=rgb('#ff8ae2',.5);dk=rgb('#1c1830');gl=rgb('#e8f6ff',.9);rs=np.random.RandomState(4)
    c.paint(lambda x,y,z:dk);o,R=skull(c)
    def shard(p,d,L,w,col,W,sw=0,tw=0):
        d=A(d,float)/np.linalg.norm(d);u=np.cross(d,[0,0,1] if abs(d[2])<.9 else [1,0,0]);u/=np.linalg.norm(u);Rm=np.stack([u,d,np.cross(u,d)],1)@rot((0,1,0),tw)
        V=[(0,-L*.18,0),(w,L*.2,0),(0,L*.25,w*.45),(-w,L*.2,0),(0,L*.2,-w*.45),(0,L,0)];F=[(0,1,2),(0,2,3),(0,3,4),(0,4,1),(5,2,1),(5,3,2),(5,4,3),(5,1,4)];c.mesh([A(p)+Rm@A(v) for v in V],F,col,W,smooth=False,sway=sw)
    cs=[a1,a2,pk,gl]
    for k in range(9): y=1.12+.045*k;[shard((s*(.05+.015*(k%3)),y,.09+.01*(k%2)),(s*.25,1,.05),.12,.04,cs[(k+(s>0))%3],None) for s in(1,-1)]
    for k in range(9): a=np.radians(20+k*40);shard((np.sin(a)*.14,1.02,np.cos(a)*.11-.02),(np.sin(a)*.45,-1,np.cos(a)*.45),.42+.08*(k%3),.055,cs[k%4],'pelvis',sw=.1)
    for s,t in((1,'_l'),(-1,'_r')):
        for k in range(4): shard((s*(.19+.03*k),1.50+.02*k,-.05-.03*(k%2)),(s*(.5+.2*k),1.2-.25*k,-.2),.26-.02*k,.045,cs[k%4],{'clavicle'+t:.6,'upperarm'+t:.4},tw=k*40)
        for k in range(3): shard((s*(.52+.06*k),1.50,-.068),(s*.8,.5,-.3),.15,.032,cs[(k+1)%4],'lowerarm'+t);shard((s*.13,.48-.12*k,-.02),(s*.25,1,.25),.20,.04,cs[k],'calf'+t)
        for k in range(5): shard((s*(.08+.05*k),1.35-.05*k,-.16),(s*(.7+.25*k),.9-.45*k,-.5),.52+.05*k,.06,cs[(k+2)%4],'spine_03',sw=.25,tw=k*25) # sayap cermin
        h=hand(s);shard(h+[0,0,.05],(s*.06,0,1),.72 if s<0 else .5,.045,gl,'hand'+t);shard(h+[0,0,-.03],(0,0,-1),.2,.03,a2,'hand'+t)
    c.ell(o,R*1.05,dk,'Head',seg=16,ring=10)
    c.plate([(0,.135),(.07,.06),(.06,-.03),(0,-.14),(-.06,-.03),(-.07,.06)],o+[0,-.005,R[2]*1.0],np.eye(3),.03,rgb('#dff2ff',.55),'Head',edge=pk);c.plate([(0,.10),(.05,.045),(.0,-.02),(-.05,.045)],o+[0,.0,R[2]*1.0+.017],np.eye(3),.006,a2,'Head');c.plate([(.004,.11),(.02,.02),(-.012,-.03),(.01,-.11),(-.022,-.03),(.008,.02)],o+[0,0,R[2]*1.0+.022],np.eye(3),.003,dk,'Head')
    for k in range(9): a=np.radians(-80+20*k);shard(o+[np.sin(a)*.09,.03+np.cos(a)*.08,-.04],(np.sin(a),np.cos(a)*1.1,-.35),.20+.06*(k%2),.03,cs[k%4],'Head')
    return c
def nihil():
    c=Char(base,'nihil',{'arm':1.12,'torso':1.12,'leg':1.02,'hand':1.2},head=1.02,skin='#050407');v=rgb('#08070c');g=rgb('#26222f');wh=rgb('#ffffff',1);gr=rgb('#6d6880')
    c.paint(lambda x,y,z:v);rs=np.random.RandomState(9);o,R=skull(c)
    c.shell(lambda x,y,z:1.0<y<1.52 and abs(x)<.25,.022,g,cx=(.25,),cy=(1.52,),thick=.015);gloves(c,.50,.018,g,cuff=gr);boots(c,.46,.016,g,cuff=gr,sole=v);belt(c,1.02,gr,wh,rx=.18,rz=.145)
    c.skirt([(1.03,.18,.15),(.80,.25,.23),(.50,.34,.32),(.20,.42,.41),(.06,.45,.45)],g,arc=(24,336),seg=34,col2=v,sway=1.0,stiff=.65,jag=.09)
    c.cape([(1.53,.22,-.14),(1.2,.34,-.26),(.8,.46,-.42),(.4,.56,-.58),(.06,.62,-.72)],v,rgb('#2b2340'),sway=1.3,jag=.14,nx=16)
    def crack(p,q,W,w=.006,n=6):
        p,q=A(p,float),A(q,float);P=[p+(q-p)*t+rs.normal(0,.014,3)*[1,1,.15]*(0<t<1) for t in np.linspace(0,1,n)];c.tube(P,[w*(1-.7*t) for t in np.linspace(0,1,n)],wh,W,seg=4)
    for a,b in(((.0,1.34,.155),(.12,1.47,.10)),((0,1.34,.155),(-.13,1.44,.10)),((0,1.34,.155),(.07,1.16,.14)),((0,1.34,.155),(-.05,1.12,.14)),((0,1.34,.155),(.15,1.30,.09))): crack(A(a)+[0,0,.022],A(b)+[0,0,.03],'spine_03',.008)
    c.ell((0,1.34,.14),(.045,.055,.03),v,'spine_03',seg=12,ring=8);c.ring((0,1.34,.155),(0,0,1),.05,.007,wh,'spine_03',seg=18,ts=5)
    for s,t in((1,'_l'),(-1,'_r')):
        W={'clavicle'+t:.6,'upperarm'+t:.4}
        for k in range(4): c.spike((s*(.19+.035*k),1.53-.01*k,-.06),(s*(.35+.3*k),1,-.25),.34-.05*k,.05,g,W=W,seg=5,sway=0,col2=gr,bend=(s*.2,0,-.2),flat=.6)
        crack((s*.30,1.50,-.03),(s*.62,1.49,-.03),'lowerarm'+t,.005);crack((s*.12,.85,.05),(s*.11,.58,.045),'thigh'+t,.005)
        for k in range(4): c.spike((s*.825,1.45-.006*k,-.10+.026*k),(s*1,-.25,0),.10,.012,wh if k==1 else gr,W='hand'+t,seg=5,flat=1,sway=0)
    helm(c,v,16,1.10)
    c.ring(o+[0,.012,R[2]*1.05],(0,.05,1),.046,.008,wh,'Head',seg=26,ts=5);c.ell(o+[0,.012,R[2]*1.02],(.012,.03,.012),wh,'Head',seg=8,ring=6)
    crack(o+[.02,-.03,R[2]*1.08],o+[.05,-.12,R[2]*.8],'Head',.004);crack(o+[-.03,.05,R[2]*1.0],o+[-.07,.12,R[2]*.5],'Head',.004)
    for s in(1,-1):
        c.tube([o+[s*.07,.07,-.01],o+[s*.16,.13,-.03],o+[s*.20,.26,-.02],o+[s*.13,.40,.03]],[.035,.032,.022,.002],g,'Head',seg=7,col2=gr);c.tube([o+[s*.085,.03,-.03],o+[s*.19,.04,-.06],o+[s*.26,.13,-.06],o+[s*.27,.24,-.02]],[.026,.024,.016,.002],g,'Head',seg=7,col2=gr)
    c.ring(o+[0,.18,-.10],(0,.35,1),.30,.008,wh,'Head',seg=44,ts=5);h=hand(-1);c.tube([h+[0,0,-.25],h+[0,0,.22]],.018,gr,'hand_r',seg=8,up=(0,1,0));c.blade(h+[0,0,.20],GR,1.02,.11,.03,v,'hand_r',wh,curve=.05,tip=.3,n=10);return c
def penjaga():
    c=Char(base,'penjaga',{'arm':1.0,'torso':1.02},head=1.0,tris=.26,skin='#3a3a44');m=rgb('#8a8a96');d=rgb('#33333d');gl=rgb('#ffffff',1)
    c.paint(lambda x,y,z:d);c.shell(lambda x,y,z:1.05<y<1.5 and abs(x)<.2,.02,m,cx=(.2,),cy=(1.05,1.5),thick=.012);gloves(c,.52,.014,m);boots(c,.36,.014,m);belt(c,1.02,m,gl,rx=.165,rz=.13)
    c.skirt([(1.02,.165,.14),(.82,.21,.19),(.66,.235,.21)],d,arc=(25,335),seg=12,sway=.4,col2=m)
    for s,t in((1,'_l'),(-1,'_r')): c.ell((s*.23,1.50,-.06),(.095,.075,.095),m,{'clavicle'+t:.6,'upperarm'+t:.4},seg=10,ring=6)
    o,R=skull(c);helm(c,m,10,1.2);c.box(o+[0,-.0,R[2]*1.1],(.13,.022,.05),d,'Head',bevel=0);c.box(o+[0,-.0,R[2]*1.26],(.10,.010,.02),gl,'Head',bevel=0);c.spike(o+[0,.10,0],(0,1,-.3),.16,.03,m,seg=5,sway=0)
    h=hand(-1);c.cyl(h,(0,0,1),.014,.2,d,'hand_r',seg=6);c.blade(h+[0,0,.1],GR,.62,.055,.016,m,'hand_r',gl,tip=.25,n=4);return c
ALL=[agoun,bigbom,paslacti,snc,ghost,onehit,gravor,silentia,chronex,specula,nihil,penjaga]
for f in ALL:
    if only and f.__name__ not in only: continue
    f().finish(f'game/assets/{f.__name__}.glb')
