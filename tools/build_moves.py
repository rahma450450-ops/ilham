"""Pindahkan klip Mesh2Motion (CC0) ke rangka hero -> game/assets/moves.glb + game/js/moves.js
Pakai: python tools/build_moves.py <folder mesh2motion-app/static/assets/human/animations>"""
import sys,json,struct,numpy as np
from glb import *
SRC=sys.argv[1]
# nama: (klip, awal, akhir, loop). Waktu hantam dihitung otomatis dari kecepatan tangan/kaki.
C={
'idleF':('fighting-idle',0,9,1),'idleS':('one-hand-weapon-idle',0,9,1),'idleP':('polearm-idle',0,9,1),'idleD':('idle-sword',0,9,1),'idleN':('idle-subtle',0,9,1),'levit':('levitate-idle',0,9,1),
'walk':('walk',0,9,1),'jog':('jog',0,9,1),'sprint':('sprint',0,9,1),'runA':('run-anime',0,9,1),'polerun':('polearm-run',0,9,1),
'jump':('jump-start',0,9,0),'air':('jump-air',0,9,1),'land':('jump-land',0,9,0),'glide':('glide',0,9,1),'hero3':('land-three-point',0,9,0),'climb':('climb-wall',0,9,1),'swim':('swim-fwd',0,9,1),
'dodgeB':('dodge-back',0,9,0),'dodgeL':('dodge-left',0,9,0),'dodgeR':('dodge-right',0,9,0),'roll':('roll',0,9,0),'slide':('slide',0,9,0),
'sA':('sword-regular-a',0,9,0),'sB':('sword-regular-b',0,9,0),'sC':('sword-regular-c',0,9,0),'sAtk':('sword-attack',0,9,0),'sDash':('sword-dash-rm',0,9,0),'sAir':('sword-attack-air-vertical',0,9,0),'sCombo':('one-hand-slash-combo',0,9,0),
'thH':('two-handed-horizontal-swing',0,9,0),'thV':('two-handed-overhead-slam',0,9,0),'stC':('staff-combo',0,9,0),'stS':('staff-spin',0,9,0),'spT':('spear-thrust',0,9,0),'spThrow':('spear-throw',0,9,0),
'dwC':('dual-wield-combo',0,9,0),'dwX':('dual-wield-cross-slash',0,9,0),'stab':('dagger-stab',0,9,0),'jAtk':('jump-attack',0,9,0),'pound':('attack-ground-pound',0,9,0),'hammer':('hammering',0,9,0),
'jab':('punch-jab',0,9,0),'cross':('punch-cross',0,9,0),'hook':('melee-hook',0,9,0),'kF':('kick-front',0,9,0),'kS':('kick-side',0,9,0),'kR':('kick-roundhouse',0,9,0),'kSpin':('kick-spin',0,9,0),'kB':('kick-breach',0,9,0),
'burst':('power-burst',0,9,0),'pup':('power-up',0,9,0),'blast':('two-hand-blast',0,9,0),'spell':('spell-simple-shoot',0,9,0),'throwB':('grenade-throw',0,9,0),'throwO':('overhandthrow',0,9,0),'draw':('weapon-draw',0,9,0),'block':('weapon-block',0,9,1),
'hitC':('hit-chest',0,9,0),'hitH':('hit-head',0,9,0),'knock':('hit-knockback',0,9,0),'deathA':('death-a',0,9,0),'getup':('laytoidle',0,9,0),'tired':('tired-kneeling',0,9,1),'win':('victory-fist-pump',0,9,0),'flip':('backflip',0,9,0),'open':('interact',0,9,0),
}
KEEP=['root','pelvis','spine_01','spine_02','spine_03','neck_01','Head']+[b+s for s in('_l','_r') for b in('clavicle','upperarm','lowerarm','hand','thigh','calf','foot','ball')]
CH={'pelvis':'spine_01','spine_01':'spine_02','spine_02':'spine_03','spine_03':'neck_01','neck_01':'Head'}
for s in('_l','_r'): CH.update({'clavicle'+s:'upperarm'+s,'upperarm'+s:'lowerarm'+s,'lowerarm'+s:'hand'+s,'thigh'+s:'calf'+s,'calf'+s:'foot'+s,'foot'+s:'ball'+s})
conj=lambda q:q*np.array([-1,-1,-1,1.])
def between(a,b): # putaran terpendek a->b
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);c=np.cross(a,b);q=np.array([*c,1+a@b]);return q/np.linalg.norm(q)
# rangka target = rangka di anims.glb lama (sama dengan semua hero)
j,_=load('game/assets/agoun.glb');N=j['nodes'];ix={n.get('name'):i for i,n in enumerate(N)};par=[-1]*len(KEEP)
for i,n in enumerate(N):
    for c in n.get('children',[]):
        if N[c].get('name') in KEEP and n.get('name') in KEEP: par[KEEP.index(N[c]['name'])]=KEEP.index(n['name'])
rt=np.array([N[ix[k]].get('translation',[0,0,0]) for k in KEEP],float);rr=np.array([N[ix[k]].get('rotation',[0,0,0,1]) for k in KEEP],float)
TW=np.zeros((len(KEEP),4));TP=np.zeros((len(KEEP),3))
for i,p in enumerate(par):
    if p<0: TW[i]=rr[i];TP[i]=rt[i]
    else: TW[i]=qmul(TW[p],rr[i]);TP[i]=TP[p]+qrot(TW[p],rt[i])
src=Clip(f'{SRC}/../model.glb',30);SW,SP=src.world();si={n.lower():i for i,n in enumerate(src.names)};S=[si[k.lower()] for k in KEEP]
SR=SW[0][S];SPr=SP[0][S]
# selaraskan pose istirahat target ke sumber (arah tulang), urut dari induk
AL=TW.copy()
for i,k in enumerate(KEEP):
    if k in CH:
        c=KEEP.index(CH[k]);AL[i]=qmul(between(TP[c]-TP[i],SPr[c]-SPr[i]),TW[i])
    elif k.startswith('hand') or k.startswith('ball') or k=='Head':
        # ikut induknya supaya telapak searah
        p=par[i];AL[i]=qmul(qmul(AL[p],conj(TW[p])),TW[i])
        if k.startswith('hand'):
            f=si['middle_01'+k[-2:]];AL[i]=qmul(between(qrot(AL[i],qrot(conj(TW[i]),qrot(TW[i],np.array([0,1.,0])))),SP[0][f]-SPr[i]),AL[i])
scale=TP[1][1]/SPr[1][1];out={};info={}
def slerp(a,b,t):
    if a@b<0: b=-b
    q=a*(1-t)+b*t;return q/np.linalg.norm(q)
for name,(f,a,b,loop) in C.items():
    c=Clip(f'{SRC}/{f}.glb',30);W,P=c.world();ii={n.lower():i for i,n in enumerate(c.names)};K=[ii[k.lower()] for k in KEEP];a=int(a*30);b=min(int(b*30),c.n-1);W=W[a:b+1][:,K];P=P[a:b+1][:,K];n=len(W)
    G=qmul(qmul(W,np.tile(conj(SR),(n,1,1))),np.tile(AL,(n,1,1)))
    R=np.zeros_like(G)
    for i,p in enumerate(par): R[:,i]=G[:,i] if p<0 else qmul(conj(G[:,p]),G[:,i])
    R[:,0]=rr[0];R[:,1]=qmul(np.tile(conj(rr[0]),(n,1)),G[:,1])
    d=(P[:,1]-SPr[1])*scale;root=P[:,0]*0;pw=TP[1]+d
    net=pw[-1,[0,2]]-pw[0,[0,2]] if not loop else np.zeros(2);t=np.linspace(0,1,n)
    if not loop: pw[:,[0,2]]-=np.outer(t,net)
    T=qrot(np.tile(conj(rr[0]),(n,1)),pw-rt[0])
    for z in range(len(KEEP)):
        for i in range(1,n):
            if R[i,z]@R[i-1,z]<0: R[i,z]*=-1
    # puncak kecepatan ujung tangan/kaki = saat hantam
    sp=np.zeros(n)
    for k in('hand_r','hand_l','ball_r','ball_l'):
        q=P[:,KEEP.index(k)]-P[:,1];v=np.linalg.norm(np.gradient(q,axis=0),axis=1)*30;sp=np.maximum(sp,np.convolve(v,[.25,.5,.25],'same'))
    pk=[i for i in range(2,n-2) if sp[i]>=sp[i-1] and sp[i]>sp[i+1] and sp[i]>max(3.2,.55*sp.max())];hits=[]
    for i in pk:
        if hits and i-hits[-1]<6:
            if sp[i]>sp[hits[-1]]: hits[-1]=i
        else: hits.append(i)
    out[name]=(np.arange(n)/30,R,T);info[name]=[round((n-1)/30,2),[round(h/30,2) for h in hits] if not loop else [],[round(float(x),2) for x in net]]
    print(f'{name:8} {(n-1)/30:.2f}s hantam',info[name][1],'pindah',info[name][2],'vmax %.1f'%sp.max())
def write(fn):
    buf=bytearray();bv=[];ac=[]
    def add(a,typ,mm=False,ct=5126,norm=False):
        while len(buf)%4: buf.append(0)
        bv.append({'buffer':0,'byteOffset':len(buf),'byteLength':a.nbytes});buf.extend(a.tobytes());x={'bufferView':len(bv)-1,'componentType':ct,'count':len(a),'type':typ}
        if norm: x['normalized']=True
        if mm: x['min']=[float(a.min())];x['max']=[float(a.max())]
        ac.append(x);return len(ac)-1
    nodes=[{'name':n,'translation':[float(x) for x in rt[i]],'rotation':[float(x) for x in rr[i]]} for i,n in enumerate(KEEP)]
    for i,p in enumerate(par):
        if p>=0: nodes[p].setdefault('children',[]).append(i)
    an=[]
    for nm,(t,R,T) in out.items():
        ti=add(t.astype('<f4'),'SCALAR',True);sm=[];ch=[]
        for z in range(1,len(KEEP)):
            sm.append({'input':ti,'output':add(np.round(R[:,z]*32767).astype('<i2'),'VEC4',ct=5122,norm=True)});ch.append({'sampler':len(sm)-1,'target':{'node':z,'path':'rotation'}})
        sm.append({'input':ti,'output':add(T.astype('<f4'),'VEC3')});ch.append({'sampler':len(sm)-1,'target':{'node':1,'path':'translation'}});an.append({'name':nm,'samplers':sm,'channels':ch})
    while len(buf)%4: buf.append(0)
    js=json.dumps({'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':nodes,'animations':an,'bufferViews':bv,'accessors':ac,'buffers':[{'byteLength':len(buf)}]},separators=(',',':')).encode();js+=b' '*(-len(js)%4)
    open(fn,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+bytes(buf));print(fn,(28+len(js)+len(buf))>>10,'KB')
write('game/assets/moves.glb')
open('game/js/moves.js','w').write('// Dibuat tools/build_moves.py: nama -> [durasi, saat hantam, perpindahan]\nexport const MV='+json.dumps(info,separators=(',',':'))+';\n')
