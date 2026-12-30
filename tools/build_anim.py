"""Kemas klip VRMA (CC0 Quaternius/KayKit, CMU mocap) menjadi anim/gerak.json (Int16 dalam base64) + clips.json.
Pakai: python3 -I tools/build_anim.py <folder_vrma> <folder_keluaran>"""
import sys, json, struct, numpy as np
from pathlib import Path
BONES='hips spine chest upperChest neck head leftShoulder leftUpperArm leftLowerArm leftHand rightShoulder rightUpperArm rightLowerArm rightHand leftUpperLeg leftLowerLeg leftFoot rightUpperLeg rightLowerLeg rightFoot'.split()
FPS=20
# nama pendek -> (berkas, mulai, akhir detik, loop)
C={
'idle':('quaternius_ual1_Idle_Loop',0,None,1),'talk':('quaternius_ual1_Idle_Talking_Loop',0,None,1),
'walk':('quaternius_ual1_Walk_Loop',0,None,1),'walkf':('quaternius_ual1_Walk_Formal_Loop',0,None,1),
'jog':('quaternius_ual1_Jog_Fwd_Loop',0,None,1),'sprint':('quaternius_ual1_Sprint_Loop',0,None,1),
'cross':('quaternius_ual1_Punch_Cross',0,None,0),'jab':('quaternius_ual1_Punch_Jab',0,None,0),
'hitc':('quaternius_ual1_Hit_Chest',0,None,0),'hith':('quaternius_ual1_Hit_Head',0,None,0),
'die':('quaternius_ual1_Death01',0,None,0),'roll':('quaternius_ual1_Roll',0,None,0),'push':('quaternius_ual1_Push_Loop',0,None,1),
'sit':('quaternius_ual1_Sitting_Idle_Loop',0,None,1),'sittalk':('quaternius_ual1_Sitting_Talking_Loop',0,None,1),
'sitdown':('quaternius_ual1_Sitting_Enter',0,None,0),'situp':('quaternius_ual1_Sitting_Exit',0,None,0),
'jumps':('quaternius_ual1_Jump_Start',0,None,0),'jumpl':('quaternius_ual1_Jump_Loop',0,None,1),'land':('quaternius_ual1_Jump_Land',0,None,0),
'kneel':('quaternius_ual1_Fixing_Kneeling',0,None,0),'sword':('quaternius_ual1_Sword_Attack',0,None,0),
'fold':('quaternius_ual2_Idle_FoldArms_Loop',0,None,1),'no':('quaternius_ual2_Idle_No_Loop',0,None,1),'yes':('quaternius_ual2_Yes',0,None,0),
'knock':('quaternius_ual2_Hit_Knockback',0,None,0),'hook':('quaternius_ual2_Melee_Hook',0,None,0),'hookr':('quaternius_ual2_Melee_Hook_Rec',0,None,0),
'getup':('quaternius_ual2_LayToIdle',0,None,0),'zidle':('quaternius_ual2_Zombie_Idle_Loop',0,None,1),'zscratch':('quaternius_ual2_Zombie_Scratch',0,None,0),
'zwalk':('quaternius_ual2_Zombie_Walk_Fwd_Loop',0,None,1),'combo':('quaternius_ual2_Sword_Regular_Combo',0,None,0),
'njump':('quaternius_ual2_NinjaJump_Start',0,None,0),'nland':('quaternius_ual2_NinjaJump_Land',0,None,0),'slide':('quaternius_ual2_Slide_Loop',0,None,1),
'kick':('kaykit_medium_Melee_Unarmed_Attack_Kick',0,None,0),'punchk':('kaykit_medium_Melee_Unarmed_Attack_Punch_A',0,None,0),
'guard':('kaykit_medium_Melee_Unarmed_Idle',0,None,1),'dodgeb':('kaykit_medium_Dodge_Backward',0,None,0),'dodgel':('kaykit_medium_Dodge_Left',0,None,0),
'lie':('kaykit_medium_Lie_Idle',0,None,1),'liesup':('kaykit_medium_Lie_StandUp',0,None,0),'sneak':('kaykit_medium_Sneaking',0,None,1),
'smash':('kaykit_large_Melee_Unarmed_Smash',0,None,0),'bpunch':('kaykit_large_Melee_Unarmed_Punch',0,None,0),'slam':('kaykit_large_Melee_2H_Slam',0,None,0),
'slash':('kaykit_large_Melee_1H_Slash',0,None,0),'bidle':('kaykit_large_Melee_Unarmed_Idle',0,None,1),'bwalk':('kaykit_large_Walking_A',0,None,1),
'bhit':('kaykit_large_Hit_A',0,None,0),'bidle2':('kaykit_large_Idle_B',0,None,1),
'quarrelA':('cmu_18_10',1,13,0),'quarrelB':('cmu_19_10',1,13,0),'cry':('cmu_79_72',.5,7,0),'scared':('cmu_79_73',.5,6.5,0),
'broom':('cmu_80_19',2,12,0),'hurtwalk':('cmu_105_24',4,12,0),'scaredwalk':('cmu_105_32',4,12,0),'box':('cmu_13_17',4,14,0),
'rugfall':('cmu_90_18',0,None,0),'mawashi':('cmu_135_07',2,8,0),'pk':('cmu_141_14',0,None,0),
}
def load(p):
    b=p.read_bytes(); L=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+L]); bin_=b[28+L:]
    def acc(i):
        a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; n={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]
        dt={5126:np.float32,5122:np.int16,5120:np.int8}[a['componentType']]
        x=np.frombuffer(bin_,dt,a['count']*n,bv.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n).astype(np.float64)
        if a.get('normalized'): x=np.maximum(x/np.iinfo(dt).max,-1)
        return x
    hb=j['extensions']['VRMC_vrm_animation']['humanoid']['humanBones']; n2b={v['node']:k for k,v in hb.items()}
    tr={}
    for c in j['animations'][0]['channels']:
        s=j['animations'][0]['samplers'][c['sampler']]; k=n2b.get(c['target']['node'])
        if k in BONES: tr[(k,c['target']['path'])]=(acc(s['input'])[:,0],acc(s['output']))
    for n in j['nodes']:
        r=n.get('rotation',[0,0,0,1]); assert abs(abs(r[3])-1)<1e-3, 'rest rotation tidak identitas'
    hipsy=j['nodes'][hb['hips']['node']]['translation'][1]
    return tr,hipsy
def samp(tk,ts,quat):
    t,v=tk; i=np.clip(np.searchsorted(t,ts,'right')-1,0,max(len(t)-2,0)); 
    if len(t)==1: return np.repeat(v,len(ts),0)
    a=np.clip((ts-t[i])/np.maximum(t[i+1]-t[i],1e-6),0,1)[:,None]; A,B=v[i],v[i+1]
    if quat: B=np.where((A*B).sum(1,keepdims=True)<0,-B,B)
    r=A*(1-a)+B*a
    return r/np.linalg.norm(r,axis=1,keepdims=True) if quat else r
src,out=Path(sys.argv[1]),Path(sys.argv[2]); buf=bytearray(); meta={}
for name,(f,t0,t1,loop) in C.items():
    tr,hy=load(src/(f+'.vrma')); end=max(t[-1] for t,_ in tr.values()); t1=end if t1 is None else min(t1,end)
    n=max(2,int(round((t1-t0)*FPS))+1); ts=np.linspace(t0,t1,n)
    q=np.zeros((n,len(BONES),4)); q[...,3]=1
    for i,b in enumerate(BONES):
        if (b,'rotation') in tr: q[:,i]=samp(tr[(b,'rotation')],ts,True)
    for k in range(1,n):
        s=(q[k]*q[k-1]).sum(-1,keepdims=True)<0; q[k]=np.where(s,-q[k],q[k])
    p=samp(tr[('hips','translation')],ts,False)/hy if ('hips','translation') in tr else np.tile([0,1,0],(n,1))
    meta[name]={'o':len(buf)//2,'n':n,'d':round(float(t1-t0),4),'loop':loop}
    x=np.concatenate([np.round(q.reshape(n,-1)*32767),np.round(np.clip(p,-7.9,7.9)*4096)],1).astype('<i2'); buf+=x.tobytes()
    print(f"{name:10s} {n:4d} d={t1-t0:.2f} hip y {p[:,1].min():.2f}-{p[:,1].max():.2f} dxz {np.ptp(p[:,0]):.2f} {np.ptp(p[:,2]):.2f}")
import base64; (out/'gerak.json').write_text('[\n'+',\n'.join(json.dumps(base64.b64encode(bytes(buf[i:i+6000])).decode()) for i in range(0,len(buf),6000))+'\n]\n'); (out/'clips.json').write_text(json.dumps({'bones':BONES,'fps':FPS,'clips':meta},separators=(',',':')))
print(len(buf)/1e6,'MB')
