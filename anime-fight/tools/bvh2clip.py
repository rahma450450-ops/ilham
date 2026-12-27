"""CMU BVH -> compact humanoid clip (60 fps, VRM1 space: T-pose, facing +Z).
Per bone: local quaternion on a rig whose rest pose is identity. Hips position is in units of hip height."""
import sys, os, json, numpy as np
from scipy.spatial.transform import Rotation as R
MAP={'Hips':'hips','LowerBack':'spine','Spine1':'chest','Neck1':'neck','Head':'head',
'LeftShoulder':'leftShoulder','LeftArm':'leftUpperArm','LeftForeArm':'leftLowerArm','LeftHand':'leftHand',
'RightShoulder':'rightShoulder','RightArm':'rightUpperArm','RightForeArm':'rightLowerArm','RightHand':'rightHand',
'LeftUpLeg':'leftUpperLeg','LeftLeg':'leftLowerLeg','LeftFoot':'leftFoot','LeftToeBase':'leftToes',
'RightUpLeg':'rightUpperLeg','RightLeg':'rightLowerLeg','RightFoot':'rightFoot','RightToeBase':'rightToes'}
BONES=list(MAP.values())
PARENT={'hips':None,'spine':'hips','chest':'spine','neck':'chest','head':'neck'}
for s in('left','right'):
    PARENT.update({s+'Shoulder':'chest',s+'UpperArm':s+'Shoulder',s+'LowerArm':s+'UpperArm',s+'Hand':s+'LowerArm',
      s+'UpperLeg':'hips',s+'LowerLeg':s+'UpperLeg',s+'Foot':s+'LowerLeg',s+'Toes':s+'Foot'})
def parse(fn):
    J=[];stack=[];it=open(fn).read().split('\n');i=0;nc=0
    while True:
        t=it[i].split();i+=1
        if not t: continue
        if t[0] in('ROOT','JOINT'): J.append(dict(n=t[1],p=stack[-1] if stack else -1));cur=len(J)-1
        elif t[0]=='End': cur=-9
        elif t[0]=='{': stack.append(cur)
        elif t[0]=='}': stack.pop()
        elif t[0]=='OFFSET' and stack[-1]>=0: J[stack[-1]]['o']=np.array(list(map(float,t[1:])))
        elif t[0]=='CHANNELS': J[stack[-1]]['c']=(nc,t[2:]);nc+=int(t[1])
        elif t[0]=='MOTION': break
    dt=float(it[i+1].split()[-1]); D=np.array([list(map(float,l.split())) for l in it[i+2:] if l.strip()])
    return J,dt,D
def convert(fn):
    J,dt,D=parse(fn); T,D=D[:1],D[1:]; step=max(1,round((1/60)/dt)); D=np.concatenate([T,D[::step]])
    W=[];P=[]
    for j in J:
        a,ch=j['c']; rc=[(k,c) for k,c in enumerate(ch) if 'rot' in c]
        r=R.from_euler(''.join(c[0] for _,c in rc),D[:,[a+k for k,_ in rc]],degrees=True)
        if j['p']<0: W.append(r);P.append(D[:,a:a+3])
        else: W.append(W[j['p']]*r);P.append(P[j['p']]+W[j['p']].apply(j['o']))
    ix={j['n']:k for k,j in enumerate(J)}
    delta={v:W[ix[k]]*W[ix[k]][0].inv() for k,v in MAP.items()}
    hip=P[0]; hh=hip[0,1]-min(P[ix['LeftToeBase']][0,1],P[ix['RightToeBase']][0,1])
    q=np.stack([(delta[b] if PARENT[b] is None else delta[PARENT[b]].inv()*delta[b]).as_quat() for b in BONES],1)[1:]
    for f in range(1,len(q)):
        s=np.sign((q[f]*q[f-1]).sum(-1,keepdims=True));s[s==0]=1;q[f]*=s
    floor=np.percentile(np.minimum(P[ix['LeftToeBase']][1:,1],P[ix['RightToeBase']][1:,1]),5)
    pos=(hip[1:]-np.array([0,floor,0]))/hh
    pts=np.stack([(P[ix[k]][1:]-np.array([0,floor,0]))/hh for k in MAP],1)
    return q.astype('f4'),pos.astype('f4'),pts
if __name__=='__main__':
    src,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True)
    for c in sys.argv[3:]:
        s=c.split('_')[0]; import glob
        fs=glob.glob(f'{src}/**/{c}.bvh',recursive=True)
        if not fs: print('missing',c);continue
        q,p,pts=convert(fs[0]); n=len(q)
        np.concatenate([p.reshape(n,-1),q.reshape(n,-1)],1).astype('<f4').tofile(f'{out}/{c}.bin'); np.save(f'{out}/{c}.npy',pts.astype('f4'))
        print(c,n/60)
