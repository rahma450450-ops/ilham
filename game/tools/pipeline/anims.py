import sys; sys.path.insert(0,'/tmp/claude-0/s/233550752232/scratchpad')
from retarget import *
A={}; spd={}
def axq(ax,deg): a=np.radians(deg)/2; return np.array([*(np.array(ax)*np.sin(a)),np.cos(a)])
def headfix(o,deg):
    # tundukkan kepala & leher (sumbu X lokal badan)
    yw=yaw(o['Pelvis']); ax=qr(yq(yw),np.array([[1.,0,0]])); 
    for n,k in(('Neck',.4),('Head',1.)):
        a=np.radians(deg*k)/2; q=np.concatenate([ax*np.sin(a),np.full((len(ax),1),np.cos(a))],1); o[n]=qm(q,o[n])
    return o
def put(name,o,loop,fps=30,**k): A[name]=dict(fps=fps,loop=loop,tr=tolocal(o),**k); print(name,len(o['pos']))
def phase(c):
    # mulai siklus saat kaki kiri paling depan agar jalan<->lari sefase
    def foot(sd):
        p=np.zeros((len(c['pos']),3))
        for bn,ch in(('Thigh','Calf'),('Calf','Foot')):
            i,j=TI[sd+'_'+bn],TI[sd+'_'+ch]; l=qr(qc(T['Q'][i]),T['P'][j]-T['P'][i]); p+=qr(c[sd+'_'+bn],np.repeat(l[None],len(p),0))
        return p[:,2]
    z=(foot('L')-foot('R'))[:-1]; k=int(np.argmax(z)); return {a:np.vstack([v[k:-1],v[:k+1]]) for a,v in c.items()}
def norm(o,ref=0): 
    o=rot(o,float(yaw(o['Pelvis'])[ref])); return center(o,ref)
for nm_,f,a,b,v,hf in(('walk','c_08_01-walk',.8,1.2,1,14),('run','c_09_05-run',.5,.9,2,12),('z_run','s_Zombie_FR',.5,1.0,.7,0),('z_walk','s_Zombie_FW',.8,1.5,.4,0),('walk_scared','s_InTheDark_FW',.8,1.5,.4,0)):
    o,_=src(f'mo/dec/{f}.glb'); o=cut(o,0,1500); c,sp,info=cycle(o,a,b,vmin=v); headfix(c,hf); c=phase(c); put(nm_,c,True,speed=round(sp,3)); print('  speed',round(sp,2),info)
def idle(nm_,f,a,b,hf=0,bl=20):
    o,_=src(f'mo/dec/{f}.glb'); b=min(b,len(o['pos'])-1); c=pingloop(o,a,b,bl); c=norm(c); headfix(c,hf); put(nm_,c,True)
idle('idle_m','r_m-idle-neutral-01',25,330); idle('idle_f','r_f-idle-neutral-01',25,330); idle('idle_nervous','r_m-idle-nervous-01',40,900); idle('look','r_m-idle-look-around-01',25,400)
idle('work','r_m-work-mid',70,300); idle('work_table','r_m-work-table',60,300)
idle('talk_angry','r_f-gestic-talk-angry-01',60,900); idle('talk_excited','r_m-gestic-talk-excited-01',40,760); idle('talk_nervous','r_f-gestic-talk-nervous-01',40,700); idle('talk_neutral','r_m-gestic-talk-neutral-01',40,700)
idle('deny','r_m-gestic-listen-deny-01',25,300); idle('sit','r_m-sit-table-idle-neutral-01',30,600); idle('scared','c_79_73-scared',60,420,10); idle('z_idle','s_Zombie_ID',30,200)
o,_=src('mo/dec/c_23_03-a-sits-holds-face-in-hands-b-kneels-comforts-a-2.glb'); c=pingloop(o,72,112,10); c=norm(c); put('kneel',c,True)
c=norm(cut(o,8,72),-1); put('kneel_down',c,False)
o,_=src('mo/dec/c_79_01-chopping-wood.glb'); c=norm(cut(o,122,232)); headfix(c,10); put('chop',c,False); print(' hand h',[float(round(x,2)) for x in (c['R_UpperArm'][:1,0])])
o,_=src('mo/dec/c_02_05-punch-strike.glb'); c=norm(cut(o,272,356)); headfix(c,8); put('stab',c,False)
o,_=src('mo/dec/c_140_01-get-up-face-down.glb'); c=cut(o,44,128); c={k:v[::-1].copy() for k,v in c.items()}; c=norm(c); headfix(c,6); put('die',c,False,fps=60)
o,_=src('mo/dec/r_m-cheer-03.glb'); put('cheer',norm(cut(o,10,120)),False)
# pose jari
g=G('mo/dec/r_m-idle-neutral-01.glb'); an=g.j['animations'][0]; F={'relax':{},'grip':{}}; h=G('conv/male-adult-10.glb')
from build_chars import KEEP
gb=globs(h)
for c in an['channels']:
    n=g.nodes[c['target']['node']]['name']
    if 'Finger' in n and c['target']['path']=='rotation':
        q=g.acc(an['samplers'][c['sampler']]['output']); q=q[len(q)//2]; r=h.trs(h.name[n])[1]; d=qm(qc(r),q); d=d if d[3]>0 else -d; ang=2*np.arccos(min(1,d[3])); ax=d[:3]/(np.linalg.norm(d[:3])+1e-9); m=n.replace('Bip01 ','').replace(' ','_'); F['relax'][m]=[float(x) for x in q]
        thumb='Finger0' in n; k=ang if thumb else max(ang,.3)+.9; a=k/2; F['grip'][m]=[float(x) for x in qm(r,np.array([*(ax*np.sin(a)),np.cos(a)]))]
        if m.startswith('L_') : print(m,round(np.degrees(ang)),ax.round(2),end=' ')
json.dump(dict(anims=A,fingers=F),open('/tmp/claude-0/s/233550752232/scratchpad/anims.json','w'))
