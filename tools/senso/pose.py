"""Hitung pose item: dari posisi yang diinginkan di layar / di badan pemain -> position+rotation bone (dikalibrasi dgn trisula & perisai vanilla)."""
import math,numpy as np
def R(r):
    x,y,z=[math.radians(v) for v in(-r[0],-r[1],r[2])]; cx,sx,cy,sy,cz,sz=math.cos(x),math.sin(x),math.cos(y),math.sin(y),math.cos(z),math.sin(z)
    d=np.diag([-1,1,1]); return d@(np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]))@d
def T(piv,pos=(0,0,0),rot=(0,0,0),sc=1):
    m=np.eye(4); A=R(rot)*sc; p=np.array(piv,float); m[:3,:3]=A; m[:3,3]=p+np.array(pos,float)-A@p; return m
def euler(A):
    d=np.diag([-1,1,1]); M=d@A@d; y=math.asin(-max(-1,min(1,M[2,0]))); x=math.atan2(M[2,1],M[2,2]); z=math.atan2(M[1,0],M[0,0]); return [-math.degrees(x),-math.degrees(y),math.degrees(z)]
ARM,ITEM,LARM,GRIP=(-5,22,0),(-6,15,1),(5,22,0),(0,24,0)
SH=np.eye(4); SH[:3,3]=np.array(ITEM,float)-[0,24,0]
FP=T(ARM,(13.5,-10,12),(95,-45,115))@T(ITEM,(0,0,-1))@SH      # tangan kanan orang pertama; kamera (0,24,0) menghadap +z, kanan=+x
def basis(fwd,roll=0,cam=False):
    """matriks putar: -z model -> fwd, +y model -> atas (lalu diguling). di ruang kamera kanan model (-x) -> +x"""
    f=np.array(fwd,float); f/=np.linalg.norm(f); up=np.array([0,1,0.]); b=-f; a=np.cross(up,b); a/=np.linalg.norm(a); u=np.cross(b,a); B=np.stack([a,u,b],1); c,s=math.cos(math.radians(roll)),math.sin(math.radians(roll)); return B@np.array([[c,-s,0],[s,c,0],[0,0,1]])
def solve(parent,grip,rot,sc=1):
    """cari pos,rot supaya titik GRIP berada di `grip` dgn orientasi `rot`"""
    M=np.linalg.inv(parent); A=M[:3,:3]@rot; p=(M@np.append(grip,1))[:3]; return [round(float(v),3) for v in p-np.array(GRIP)],[round(v,3) for v in euler(A)]
def arm(sh,target):
    """rotasi lengan supaya (0,-1,0) mengarah ke target"""
    d=np.array(target,float)-sh; d/=np.linalg.norm(d); best=None
    rx=-math.degrees(math.acos(max(-1,min(1,-d[1])))); 
    # rx lalu ry: arah = R([rx,ry,0])@(0,-1,0)
    for ry in np.arange(-180,180,.25):
        e=np.linalg.norm(R((rx,ry,0))@[0,-1,0]-d)
        if best is None or e<best[0]: best=(e,ry)
    return [round(rx,2),round(float(best[1]),2),0]
# ---- orang pertama ----
FP_GRIP=np.array([8.2,24-9.2,8.2]); FP_ROT=basis((-.42,.16,1),roll=0)
fp=solve(FP,FP_GRIP,FP_ROT)
# ---- orang ketiga (pemain menghadap -z, kanan=-x) ----
TG=np.array([-3.2,13.2,-4.6]); TF=(.55,-.02,-1); TR=basis(TF)
front=TG+TR@np.array([0.3,3.2,-5.7])
ra,la=arm(np.array(ARM,float),TG),arm(np.array(LARM,float),front)
tp=solve(T(ARM,rot=ra)@SH,TG,TR)
if __name__=='__main__':
    print('fp',fp); print('tp',tp,'kanan',ra,'kiri',la,'jarak',np.linalg.norm(TG-ARM),np.linalg.norm(front-LARM))
    for k in((90,0,0),(0,0,90)): print(k,(R(k)@[0,1,0]).round(2))
