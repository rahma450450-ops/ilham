import sys; sys.path.insert(0,'/tmp/claude-0/s/233550752232/scratchpad')
from build_chars import *
from PIL import ImageFilter,ImageDraw,ImageEnhance
rng=np.random.default_rng(7); out='/home/user/ilham/game/assets/chars'
sk=load('convm/medical-female-01.glb',{'Talk':[('AK_25_JawOpen',1)],'Blink':[('AK_09_EyeBlinkLeft',1),('AK_10_EyeBlinkRight',1)],'Fear':[('AK_25_JawOpen',1.35),('AU_27_MouthStretch',.8),('AK_21_EyeWideLeft',1.3),('AK_22_EyeWideRight',1.3),('AU_04_BrowLowerer',1),('AK_50_NoseSneerLeft',1),('AK_51_NoseSneerRight',1)]}); I={n:i for i,n in enumerate(sk['names'])}; P=sk['P']
g=G('convm/medical-female-01.glb'); gb=globs(g); sc=REF_H/gb[g.name['Bip01 Pelvis']][0][1]
J=lambda n: gb[g.name['Bip01 '+n]][0]*sc
hd=[p for p in sk['prims'] if p['kind']=='head'][0]; bd=[p for p in sk['prims'] if p['kind']=='body'][0]
im=np.asarray(hd['ims']['c'].convert('RGB').resize((1024,1024))).astype(float)/255
lum=im@[.3,.59,.11]; skin=np.clip((im[...,0]-im[...,2])*4,0,1)[...,None]
pale=np.stack([lum*.80+.10,lum*.86+.10,lum*.84+.11],-1); im=im*.15+pale*.85
im=np.where(lum[...,None]<.30,im*.28,im)
yy,xx=np.mgrid[0:1024,0:1024]/1024.
def spot(uv,r,col,a,pw=2):
    cx,cy_=(uv[0]%1)*1024,(uv[1]%1)*1024; q=int(r*1024)+2; x0,x1,y0,y1=max(0,int(cx)-q),min(1024,int(cx)+q+1),max(0,int(cy_)-q),min(1024,int(cy_)+q+1)
    d=np.hypot(xx[y0:y1,x0:x1]-uv[0]%1,yy[y0:y1,x0:x1]-uv[1]%1)/r; m=(np.clip(1-d,0,1)**(1/pw)*a)[...,None]; im[y0:y1,x0:x1]=im[y0:y1,x0:x1]*(1-m)+np.array(col)*m
fr=lambda c,r:[k for k in range(len(hd['pos'])) if np.linalg.norm(hd['pos'][k]-c)<r and hd['pos'][k][2]>c[2]-.005]
for e in('LEye','REye'):
    c=J(e); dom=hd['j'][np.arange(len(hd['j'])),hd['w'].argmax(1)]; eb=np.where(dom==I[e])[0]
    sel=[k for k in fr(c+[0,0,.01],.032) if k not in set(eb)]; uv=hd['uv'][sel]; m=np.median(uv,0); r=np.percentile(np.linalg.norm(uv-m,axis=1),90)
    print(e,'uv',m.round(3),'r',r.round(3),'eyeball',len(eb), hd['uv'][eb].min(0).round(3) if len(eb) else 0,hd['uv'][eb].max(0).round(3) if len(eb) else 0)
    spot(m,r*2.6,[.05,.03,.035],.75,1.0); spot(m,r*1.5,[.015,.0,.0],.95,2.2)
    # urat hitam
    for k in range(16):
        a=rng.uniform(0,2*np.pi); p=m.copy()
        for s in range(70):
            a+=rng.normal(0,.16); p=p+np.array([np.cos(a),np.sin(a)])*r*.045; spot(p,.0034*(1-s/80)+.0012,[.10,.05,.09],.5,1.5)
        # air mata darah
    for k in range(5):
        x=m[0]+rng.uniform(-.6,.6)*r
        for s in range(rng.integers(20,46)): spot([x+np.sin(s*.3+k)*.0012,m[1]+r*.6+s*.0032],.0036,[.20,.0,.0],.5,2)
    if len(eb):
        lo,hi=hd['uv'][eb].min(0),hd['uv'][eb].max(0); mm=(xx>lo[0]-.004)&(xx<hi[0]+.004)&(yy>lo[1]-.004)&(yy<hi[1]+.004)
        if (hi-lo).max()<.4: im[mm]=[.80,.78,.70]; ec=(lo+hi)/2; EC=ec; spot(ec,.045,[.35,.05,.03],.35,.8); spot(ec,.011,[.0,.0,.0],1,6); em=np.zeros((1024,1024,3)); em[mm]=[.55,.5,.42]; d=np.hypot(xx-ec[0],yy-ec[1]); em[d<.012]=0; Image.fromarray((em*255).astype(np.uint8)).resize((512,512)).save(f'{out}/hantu_head_e.png')
mb,mu=J('MBottomLip'),J('MUpperLip'); mc=(mb+mu)/2; uv=np.median(hd['uv'][fr(mc,.014)],0); print('mouth',uv.round(3))
spot(uv,.06,[.10,.0,.0],.9,1.2); 
for k in range(9):
    x=uv[0]+rng.uniform(-.035,.035)
    for s in range(rng.integers(10,40)): spot([x+np.sin(s*.4+k)*.0015,uv[1]+.01+s*.003],.005,[.22,.0,.0],.6,2)
n=rng.normal(0,.035,(1024,1024,1)); im=np.clip(im+n,0,1)
Image.fromarray((im*255).astype(np.uint8)).resize((1024,1024)).save(f'{out}/hantu_head_c.png'); hd['ims']['n'].convert('RGB').resize((512,512)).save(f'{out}/hantu_head_n.png')
def stain(sz,base,dirt=.5,blood=.0,seed=1):
    r=np.random.default_rng(seed); a=np.zeros((sz,sz))
    for o in range(6):
        k=2**(o+2); x=Image.fromarray((r.random((k,k))*255).astype(np.uint8)).resize((sz,sz),Image.BICUBIC); a+=np.asarray(x)/255./2**(o*.7)
    a=(a-a.min())/np.ptp(a); return a
b=np.asarray(bd['ims']['c'].convert('RGB').resize((512,512))).astype(float)/255; l=b@[.3,.59,.11]; a=stain(512,0,seed=3); b=np.stack([l*.75,l*.76,l*.72],-1)*(.45+.6*a[...,None]); 
Image.fromarray((np.clip(b,0,1)*255).astype(np.uint8)).save(f'{out}/hantu_body_c.png'); bd['ims']['n'].convert('RGB').resize((512,512)).save(f'{out}/hantu_body_n.png')
# --- gaun
keep=bd['pos'][bd['idx']].mean(1)[:,1]>.62; bdf=sub(bd,keep)
H=[1.40,1.33,1.24,1.14,1.04,.95,.86,.74,.60,.45,.30,.17,.06]; NA=40
allp=np.vstack([bd['pos']]); arm=np.isin(bd['j'][np.arange(len(bd['j'])),bd['w'].argmax(1)],[i for n,i in I.items() if 'Arm' in n or 'Hand' in n or 'Finger' in n or 'Forearm' in n]); tor=allp[~arm]
rings=[];W=[]
def wt(y,x):
    w=np.zeros(len(I)); 
    def lin(ks):
        for (y0,b0),(y1,b1) in zip(ks,ks[1:]):
            if y0>=y>=y1: t=(y0-y)/(y0-y1); w[I[b0]]+=1-t; w[I[b1]]+=t; return
        w[I[ks[0][1] if y>ks[0][0] else ks[-1][1]]]+=1
    if y>.92: lin([(1.36,'Spine2'),(1.2,'Spine1'),(1.06,'Spine'),(.92,'Pelvis')])
    else:
        s=.5+.5*np.tanh(x*7); t=np.clip((.92-y)/.5,0,1)*.8; w[I['Pelvis']]+=1-t; k=np.clip((.55-y)/.4,0,1)*.6
        for sd,v in(('L',s),('R',1-s)): w[I[sd+'_Thigh']]+=t*v*(1-k); w[I[sd+'_Calf']]+=t*v*k
    j=np.argsort(-w)[:4]; ww=w[j]; return j,ww/ww.sum()
for hi,y in enumerate(H):
    near=tor[np.abs(tor[:,1]-y)<.05]; cx,cz=0,(near[:,2].max()+near[:,2].min())/2
    rx=np.percentile(np.abs(near[:,0]),97); rx=min(rx,.17 if y>1.0 else 9)+.018; rz=np.ptp(near[:,2])/2+.022
    if y<.9: f=(.9-y)/.85; rx=max(rx,.20+f*.16); rz=max(rz,.16+f*.17); cz=cz*(1-f)+.0*f
    for k in range(NA):
        an=2*np.pi*k/NA; fold=1+(.10*max(0,(1.0-y))*np.sin(an*9+1.3*np.sin(an*3)))
        yy_=y-(rng.uniform(0,.22)*(k%2) if hi==len(H)-1 else 0)*0+(rng.uniform(-.02,.26) if hi==len(H)-1 else 0); rings.append([cx+np.sin(an)*rx*fold,yy_,cz+np.cos(an)*rz*fold]); W.append(wt(y,np.sin(an)*rx))
pos=np.array(rings); idx=[]
for h in range(len(H)-1):
    for k in range(NA):
        a,b_,c,d=h*NA+k,h*NA+(k+1)%NA,(h+1)*NA+k,(h+1)*NA+(k+1)%NA; idx+= [[a,c,b_],[b_,c,d]]
idx=np.array(idx)
def normals(pos,idx):
    n=np.zeros_like(pos); f=np.cross(pos[idx[:,1]]-pos[idx[:,0]],pos[idx[:,2]]-pos[idx[:,0]]); [np.add.at(n,idx[:,i],f) for i in range(3)]; return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
gown=dict(pos=pos,nor=normals(pos,idx),uv=np.array([[ (k%NA)/NA*2,(1.4-p[1])/1.4] for k,p in enumerate(pos)]),j=np.array([w[0] for w in W]),w=np.array([w[1] for w in W]),idx=idx)
# --- rambut: helai strip
hp=hd['pos'][hd['pos'][:,1]>J('Head')[1]]; top=hp[:,1].max(); cz=J('Head')[2]+.012; cy=top-.105; R=np.array([.083,.108,.105])
strands=[]
C=np.array([0,cy,cz])
v=hd['pos']; e=(v-C)/R; rr=np.linalg.norm(e,axis=1); m=(rr>1.0)&(v[:,2]<cz+.02)&(v[:,1]>J('Head')[1]-.0); v[m]=C+(e[m]/rr[m][:,None])*R

for k in range(92):
    if k<76: an=rng.uniform(.1+1.22,2*np.pi-1.32)
    else: an=rng.choice([-1,1])*rng.uniform(.55,1.32)
    a_=abs((an+np.pi)%(2*np.pi)-np.pi); front=a_<1.3
    L=rng.uniform(.38,.75) if not front else rng.uniform(.18,.5); wd=rng.uniform(.004,.008) if front else (rng.uniform(.012,.02) if a_<1.75 else rng.uniform(.022,.042)); pts=[]
    off=rng.uniform(1.0,1.10)
    for t in np.linspace(.12,1.45,7): d=np.array([np.sin(an)*np.sin(t),np.cos(t),np.cos(an)*np.sin(t)]); pts.append(np.array([0,cy,cz])+d*R*off*(1.06))
    e=pts[-1]; n=8
    for s in range(1,n+1):
        f=s/n; q=e+np.array([np.sin(an)*(.035 if not front else .012)*f+rng.normal(0,.006),-L*f,np.cos(an)*((.10 if np.cos(an)<0 else .05) if not front else .035)*f+rng.normal(0,.006)]); 
        if not front and abs(np.sin(an))>.5: q[2]+=.02*f
        pts.append(q)
    strands.append((np.array(pts),an,wd))
hp_=[];hu=[];hj=[];hw=[];hi_=[];hn=[]
for pts,an,wd in strands:
    side=np.array([np.cos(an),0,-np.sin(an)]); u0=rng.choice([0,.25,.5,.75]); b0=len(hp_)
    for i,p in enumerate(pts):
        f=i/(len(pts)-1); w=wd*(1 if f<.75 else 1-(f-.75)*2.4); dep=np.clip((cy-p[1]-.12)/.35,0,.85)
        for s in(-1,1): hp_.append(p+side*s*w); hu.append([u0+(.0 if s<0 else .25),f]); hj.append([I['Head'],I['Spine2'],0,0]); hw.append([1-dep,dep,0,0]); hn.append([np.sin(an),.25,np.cos(an)])
        if i: a=b0+(i-1)*2; hi_+=[[a,a+2,a+1],[a+1,a+2,a+3]]
hair=dict(pos=np.array(hp_),nor=np.array(hn),uv=np.array(hu),j=np.array(hj),w=np.array(hw,float),idx=np.array(hi_))
h=np.zeros((512,512,4)); 
for k in range(900):
    x=rng.uniform(0,512); ln=rng.uniform(.45,1.05); c=rng.uniform(.015,.09); wv=rng.uniform(0,6); 
    for y in range(int(512*min(ln,1))):
        xi=int(x+2.2*np.sin(y*.02+wv))%512; h[y,xi,:3]=c; h[y,xi,3]=1; 
        if k%2: h[y,(xi+1)%512,:3]=c*.8; h[y,(xi+1)%512,3]=1
q=np.arange(512)%128; h[:,(q<3)|(q>124),3]=0; bg=h[...,3]==0; h[bg,:3]=.03
Image.fromarray((h*255).astype(np.uint8)).save(f'{out}/hantu_hair_c.png')
gsz=1024; a=stain(gsz,0,seed=5); a2=stain(gsz,0,seed=9); Y=np.mgrid[0:gsz,0:gsz][0]/gsz; c=np.stack([.70+0*a,.69+0*a,.64+0*a],-1)*(.55+.5*a[...,None]); dirt=np.clip((Y-.55)*1.6+a2-.6,0,1)[...,None]; c=c*(1-dirt*.8)+np.array([.10,.07,.05])*dirt*.8
bl=np.clip((a2-.56)*6*np.clip(1.1-abs(Y-.25)*2.2,0,1),0,1)[...,None]; c=c*(1-bl*.9)+np.array([.22,.01,.01])*bl*.9
al=np.where((a>.80-.35*np.clip((Y-.6)*2,0,1)*1)&(Y>.5),0,1.)
Image.fromarray((np.clip(np.dstack([c,al]),0,1)*255).astype(np.uint8)).resize((512,512)).save(f'{out}/hantu_gown_c.png')
write(f'{out}/hantu.glb',sk,[('MBody',[('body',bdf),('gown',gown)]),('MHead',[('head',hd),('hair',hair)])]); print('ok',len(gown['idx'])+len(hair['idx'])+len(hd['idx'])+len(bd['idx']))
