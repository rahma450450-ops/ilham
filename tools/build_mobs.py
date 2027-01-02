"""Monster kecil sampai menengah, tiap jenis punya bentuk sendiri -> game/assets/m_<nama>.glb (tulang kaku)"""
import sys
from giant import *
from build_bosses import stone,glow
OUT='game/assets/m_%s.glb'
def batu(): # kumbang batu 1,7 m
    B={'root':(None,(0,0,0)),'body':('root',(0,.9,0)),'head':('body',(0,.85,1)),'jl':('head',(.3,.7,1.35)),'jr':('head',(-.3,.7,1.35))}
    for s,x in(('l',1),('r',-1)):
        for i,z in enumerate((.6,0,-.6)): B[f'leg{i}_{s}']=('body',(x*.65,.85,z));B[f'shin{i}_{s}']=(f'leg{i}_{s}',(x*1.35,1.15,z*1.3))
    g=Giant('batu',B);st=stone('#4a3a38','#8a6f5e','#c9a98a',.5,.7);dk=stone('#2a2226','#4a3d3f',None,.5,.6)
    g.put([ell((0,1.05,-.15),(.95,.7,1.2)),box((.35,1.5,-.3),(.7,.6,.9),R(20,10,20)),box((-.35,1.45,-.1),(.7,.6,.9),R(-10,-20,-20)),cone((0,1.5,-.5),(0,2.3,-1.1),.35,.04,6),cone((.5,1.4,-.7),(.8,1.95,-1.3),.25,.03,6),cone((-.5,1.4,-.7),(-.8,1.95,-1.3),.25,.03,6)],'body',st,.09,.14,.6,900,facet=.8);g.put([ell((0,.85,1.1),(.5,.4,.45))],'head',dk,.08,.07,.4,260,facet=.8)
    for x in(-1,1): g.put([ell((x*.24,.98,1.45),(.1,.08,.08),sub=1)],'head',glow('#ff9a3c'));g.put([cone((x*.3,.7,1.35),(x*.12,.55,1.95),.14,.02,5)],'jl' if x>0 else 'jr',dk)
    for s,x in(('l',1),('r',-1)):
        for i,z in enumerate((.6,0,-.6)): g.put([cone((x*.65,.85,z),(x*1.35,1.15,z*1.3),.2,.16,6)],f'leg{i}_{s}',dk);g.put([cone((x*1.35,1.2,z*1.3),(x*1.75,0,z*1.6),.19,.05,6)],f'shin{i}_{s}',st)
    g.finish(OUT%'batu',.5)
def lonceng(): # lonceng melayang 2,2 m
    B={'root':(None,(0,0,0)),'body':('root',(0,1.7,0)),'eye':('body',(0,1.35,0)),'clap':('body',(0,1.9,0))}
    for k in range(6): B[f'rib{k}']=('body',(np.cos(k*1.047)*.55,1.05,np.sin(k*1.047)*.55))
    g=Giant('lonceng',B);br=stone('#7f93b8','#e3ecfa',None,0,.5);t=np.linspace(0,1,9);g.put([tube([(0,2.45-1.45*k,0) for k in t],[.12,.38,.52,.56,.58,.62,.68,.78,.92],16,cap=False),ring((0,1.02,0),(0,1,0),.9,.08,20,6),ring((0,1.8,0),(0,1,0),.6,.05,20,5),ring((0,2.55,0),(0,0,1),.16,.05,12,5)],'body',br)
    g.put([ell((0,1.35,0),(.3,.3,.3))],'eye',glow('#8fe6ff'));g.put([tube([(0,1.9,0),(0,1,0)],[.03,.03],5),ell((0,.95,0),(.15,.15,.15),sub=2)],'clap',(*rgb('#c9a45a'),0))
    for k in range(6): c,s=np.cos(k*1.047),np.sin(k*1.047);g.put([tube([(c*.55,1.05,s*.55),(c*.75,.6,s*.75),(c*.6,.1,s*.6),(c*.8,-.4,s*.8)],[.13,.15,.11,.01],5,flat=.15,up=(c,0,s))],f'rib{k}',lambda P,N:(mix(rgb('#3d4f86'),rgb('#b5d8ff'),P[:,1]),0))
    for k in range(5): a=(k-2)*.5;g.put([blade((np.sin(a)*.2,2.45,-.05),(np.sin(a)*.95,2.5+np.cos(a)*.75,-.15),.22,.06,tip=.6)],'body',glow('#bfeaff',.8))
    g.finish(OUT%'lonceng',.5,.5)
def laba(): # laba-laba roda gigi 2 m
    B={'root':(None,(0,0,0)),'body':('root',(0,1.1,0)),'gear':('body',(0,1.55,-.3)),'key':('body',(0,1.3,-1.1)),'eye':('body',(0,1.15,.85))}
    for s,x in(('l',1),('r',-1)):
        for i,z in enumerate((.9,.3,-.3,-.9)): B[f'leg{i}_{s}']=('body',(x*.5,1.1,z*.6));B[f'shin{i}_{s}']=(f'leg{i}_{s}',(x*1.3,1.85,z*1.25))
    g=Giant('laba',B);br=stone('#7a4d22','#d09a48','#f2d28c',0,.5);dk=stone('#2b2420','#54463a',None,0,.5);g.put([ell((0,1.15,-.2),(.62,.48,.85)),ring((0,1.15,-.2),(0,1,0),.72,.09,18,5)],'body',br);g.put([tube([(0,1.15,.5),(0,1.15,.95)],[.42,.36],12)],'body',dk);g.put([ell((0,1.15,.92),(.27,.27,.14))],'eye',glow('#4ff5dc'));g.put([gear((0,1.62,-.3),(0,1,0),.75,.16,12,.3,.2)],'gear',br,smooth=20);g.put([tube([(0,1.3,-1),(0,1.3,-1.4)],[.07,.07],6),ring((.17,1.3,-1.55),(0,0,1),.17,.05,10,5),ring((-.17,1.3,-1.55),(0,0,1),.17,.05,10,5)],'key',dk)
    for s,x in(('l',1),('r',-1)):
        for i,z in enumerate((.9,.3,-.3,-.9)): a=(x*.5,1.1,z*.6);b=(x*1.3,1.85,z*1.25);g.put([tube([a,b],[.1,.08],6),ell(b,.14,sub=1)],f'leg{i}_{s}',br);g.put([blade(b,(x*1.85,0,z*1.75),.2,.09,up=(z,0,-x),tip=.7)],f'shin{i}_{s}',dk)
    g.finish(OUT%'laba',.5)
def kaca(): # serigala kristal 1,8 m
    B={'root':(None,(0,0,0)),'body':('root',(0,1.15,0)),'neck':('body',(0,1.35,.75)),'head':('neck',(0,1.75,1.25)),'jaw':('head',(0,1.65,1.35)),'tail':('body',(0,1.3,-.95)),'tail2':('tail',(0,1.5,-1.7))}
    for s,x in(('l',1),('r',-1)):
        for i,z in enumerate((.65,-.75)): B[f'leg{i}_{s}']=('body',(x*.34,1.1,z));B[f'shin{i}_{s}']=(f'leg{i}_{s}',(x*.36,.6,z+(.06 if i==0 else -.14)))
    g=Giant('kaca',B);cr=lambda P,N:(mix(mix(rgb('#7d6cf0'),rgb('#ff9be6'),fbm(P/.6)*1.6-.3),rgb('#eafcff'),np.clip(N[:,1],0,1)*.6),0);dk=lambda P,N:(mix(rgb('#33247a'),rgb('#7446ba'),fbm(P/.5)),0);sh=lambda c,d,L,w:tube([A(c,float),A(c)+A(d)/np.linalg.norm(d)*L*.25,A(c)+A(d)/np.linalg.norm(d)*L],[w*.55,w,.01],5,flat=.6)
    g.put([tube([(0,1.25,.95),(0,1.2,.5),(0,1.2,-.3),(0,1.25,-1)],[.3,.46,.38,.26],7)],'body',cr,smooth=18);[g.put([sh((0,1.5,z),(0,1,-.6),.75-abs(z)*.25,.13)],'body',glow('#ffb3f0',.8) if i%2 else cr,smooth=15) for i,z in enumerate((.6,.25,-.1,-.45,-.8))]
    g.put([tube([(0,1.25,.7),(0,1.75,1.2)],[.33,.24],6),sh((.2,1.5,.9),(1,.6,-.9),.7,.12),sh((-.2,1.5,.9),(-1,.6,-.9),.7,.12),sh((0,1.7,1),(0,1,-.9),.8,.13)],'neck',dk,smooth=18);g.put([tube([(0,1.8,1.05),(0,1.78,1.4),(0,1.68,1.95)],[.27,.25,.07],6),sh((.17,1.95,1.1),(.3,1,-.5),.5,.09),sh((-.17,1.95,1.1),(-.3,1,-.5),.5,.09)],'head',cr,smooth=18);g.put([tube([(0,1.62,1.3),(0,1.55,1.85)],[.14,.04],5)],'jaw',dk)
    for x in(-1,1): g.put([ell((x*.17,1.85,1.4),(.05,.05,.1),sub=1)],'head',glow('#ffffff'))
    g.put([sh((0,1.3,-.95),(0,.3,-1),.95,.2)],'tail',dk,smooth=15);g.put([sh((0,1.5,-1.65),(0,.5,-1),1.1,.2)],'tail2',glow('#ff9bea',.8),smooth=15)
    for s,x in(('l',1),('r',-1)):
        for i,z in enumerate((.65,-.75)): k=(x*.36,.6,z+(.06 if i==0 else -.14));g.put([tube([(x*.34,1.15,z),k],[.21,.13],6)],f'leg{i}_{s}',cr,smooth=18);g.put([tube([k,(x*.37,.12,z+.02),(x*.37,0,z+.16)],[.12,.08,.1],6)],f'shin{i}_{s}',dk,smooth=18)
    g.finish(OUT%'kaca',.5,.5)
def bayang(): # hantu hampa 2,8 m
    B={'root':(None,(0,0,0)),'body':('root',(0,1.4,0)),'chest':('body',(0,1.9,0)),'head':('chest',(0,2.45,.1)),'tail':('body',(0,.9,-.1))}
    for s,x in(('l',1),('r',-1)): B.update({f'arm_{s}':('chest',(x*.5,2.15,0)),f'fore_{s}':(f'arm_{s}',(x*.85,1.6,.1)),f'hand_{s}':(f'fore_{s}',(x*.9,1,.35))})
    g=Giant('bayang',B);vd=lambda P,N:(mix(rgb('#0d0a1c'),rgb('#3a2c63'),fbm(P/.7)*1.4-.3),(fbm(P/.9+5)>.55)*.45);bn=(*rgb('#e6dff5'),0);g.put([ell((0,1.95,0),(.55,.5,.38)),tube([(0,2,0),(0,1.3,0)],[.42,.33],10)],'chest',vd,.08,.1,.5,500);g.put([tube([(0,1.5,0),(0,1,-.05),(0,.7,-.1)],[.34,.42,.5],9)],'body',vd,.08,.1,.5,300);g.put([blade((np.cos(a)*.35,1,np.sin(a)*.3),(np.cos(a)*.6,-.1-.15*(i%2),np.sin(a)*.5-.2),.42,.08,up=(np.cos(a),0,np.sin(a)),tip=.8) for i,a in enumerate(np.linspace(0,6.28,8,endpoint=False))],'tail',vd)
    g.put([ell((0,2.55,.02),(.34,.42,.36)),cone((0,2.75,-.05),(0,3.15,-.5),.25,.02,6)],'head',vd,.06,.05,.4,400);g.put([ell((0,2.52,.3),(.2,.27,.08),sub=2)],'head',(0,0,0,0));[g.put([ell((x*.08,2.58,.385),(.045,.03,.02),sub=1)],'head',glow('#c79bff')) for x in(-1,1)];g.put([ring((0,2.52,.3),(0,0,1),.25,.045,18,5)],'head',bn)
    for s,x in(('l',1),('r',-1)): g.put([tube([(x*.5,2.15,0),(x*.85,1.6,.1)],[.17,.1],7),blade((x*.5,2.2,0),(x*1.05,2.75,-.2),.3,.1,tip=.7)],f'arm_{s}',vd);g.put([tube([(x*.85,1.6,.1),(x*.9,1,.35)],[.11,.08],7),ring((x*.88,1.25,.25),(0,1,-.3),.12,.03,10,5)],f'fore_{s}',vd);g.put([cone((x*.9+k*.07,1,.35),(x*.9+k*.13,.45,.6-abs(k)*.05),.045,.005,5) for k in(-1,0,1)]+[ell((x*.9,1,.35),(.13,.1,.1),sub=1)],f'hand_{s}',bn)
    g.finish(OUT%'bayang',.5,.5)
def raksasa(): # golem penjaga 6,5 m (diwarnai per wilayah)
    B={'root':(None,(0,0,0)),'hips':('root',(0,2.4,0)),'chest':('hips',(0,3.2,0)),'head':('chest',(0,4.8,.7))}
    for s,x in(('l',1),('r',-1)): B.update({f'arm_{s}':('chest',(x*1.9,4.6,.1)),f'fore_{s}':(f'arm_{s}',(x*2.5,2.9,.2)),f'hand_{s}':(f'fore_{s}',(x*2.6,1.3,.5)),f'leg_{s}':('hips',(x*.85,2.3,0)),f'shin_{s}':(f'leg_{s}',(x*.95,1.2,.2))})
    g=Giant('raksasa',B);st=stone('#4a4552','#8b8494','#d8d2dc',.5,1.1);dk=stone('#2a2730','#4f4a58',None,.5,1);r=np.random.RandomState(3);rk=lambda c,n,rad,sp:[box(A(c)+r.uniform(-1,1,3)*A(sp),A([1,1.1,.95])*rad*r.uniform(.6,1.1),R(*r.uniform(-35,35,3)),taper=.85) for _ in range(n)]
    g.put(rk((0,4,0),7,1.7,(1.3,.6,.4))+[ell((0,4,0),(1.8,1.4,1.1))],'chest',st,.16,.22,1,1100,facet=.8);g.put([ell((0,4,1.15),(.45,.5,.25),sub=2)],'chest',glow('#ffffff'));g.put(rk((0,2.5,0),4,1.2,(.7,.3,.3)),'hips',dk,.15,.15,.8,350,facet=.8);g.put([box((0,5.1,.8),(.9,1,.9)),box((0,5.45,1.1),(1.15,.35,.7),R(12)),cone((.4,5.4,.7),(1.1,6.4,.3),.22,.02,6),cone((-.4,5.4,.7),(-1.1,6.4,.3),.22,.02,6)],'head',st,.1,.1,.5,420,facet=.8);[g.put([ell((x*.25,5.15,1.25),(.13,.07,.08),sub=1)],'head',glow('#ffffff')) for x in(-1,1)]
    for s,x in(('l',1),('r',-1)): g.put(rk((x*2.2,3.8,.1),4,1.05,(.3,.7,.3))+[tube([(x*1.9,4.6,.1),(x*2.5,2.9,.2)],[.85,.6],7)],f'arm_{s}',st,.13,.15,.8,420,facet=.8);g.put(rk((x*2.55,2.1,.35),4,1.35,(.3,.5,.3))+[tube([(x*2.5,2.9,.2),(x*2.6,1.3,.5)],[.65,.9],7)],f'fore_{s}',st,.13,.15,.8,480,facet=.8);g.put([ell((x*2.6,.95,.6),(.85,.8,.85)),box((x*2.6,.6,1.1),(1.3,.9,.7))],f'hand_{s}',dk,.12,.12,.6,380,facet=.8);g.put(rk((x*.9,1.8,.1),3,.95,(.2,.4,.2)),f'leg_{s}',dk,.13,.12,.7,260,facet=.8);g.put([box((x*.95,.6,.25),(1,1.3,1.05)),box((x*.95,.25,.5),(1.15,.5,1.5))],f'shin_{s}',st,.13,.12,.7,300,facet=.8)
    g.finish(OUT%'raksasa',1)
if __name__=='__main__':
    for n in sys.argv[1:] or ['batu','lonceng','laba','kaca','bayang','raksasa']: globals()[n]()
