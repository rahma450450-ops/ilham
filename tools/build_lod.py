"""Versi ringan (jauh) untuk benda >300 segitiga di props.glb: nama + '_lo'. Jalankan setelah build_props.py."""
import sys
from giant import *
from glb import load as gl,acc
F='game/assets/props.glb';j,d=gl(F);M={};L={}
for n in j['nodes']:
    k=n['name']
    if k.endswith('_lo'):continue
    p=j['meshes'][n['mesh']]['primitives'][0];a=p['attributes'];P,N,C,I=acc(j,d,a['POSITION']).astype(float),acc(j,d,a['NORMAL']).astype(float),acc(j,d,a['COLOR_0']).astype(float),acc(j,d,p['indices']).ravel().astype(int);M[k]=(P,N,C,I);T=len(I)//3
    if T<300:continue
    u,inv=np.unique(np.round(P,4),axis=0,return_inverse=True);inv=inv.reshape(-1);f=inv[I].reshape(-1,3);ok=(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2]);f=f[ok]
    me=bpy.data.meshes.new(k);me.from_pydata(u.tolist(),[],f.tolist());me.update();o=bpy.data.objects.new(k,me);bpy.context.scene.collection.objects.link(o);col=np.zeros((len(u),4));np.add.at(col,inv,C);col/=np.bincount(inv)[:,None]
    m=o.modifiers.new('d','DECIMATE');m.ratio=max(.16,min(.5,190/T));e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();e.calc_loop_triangles();V=np.array([v.co[:] for v in e.vertices]);Ti=np.array([t.vertices[:] for t in e.loop_triangles]);q=V[Ti];fn=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);nn=np.zeros_like(V);[np.add.at(nn,Ti[:,i],fn) for i in range(3)];l=np.linalg.norm(nn,axis=1,keepdims=True);nn=np.where(l>1e-9,nn/np.maximum(l,1e-9),[0,1,0])
    from mathutils.kdtree import KDTree
    kd=KDTree(len(u));[kd.insert(q,i) for i,q in enumerate(u)];kd.balance();cc=np.array([col[kd.find(v)[1]] for v in V]);L[k+'_lo']=(V,nn,cc,Ti.ravel());print(k,T,'->',len(Ti))
writestatic(F,{**M,**L});import os;print(os.path.getsize(F)>>10,'KB')
