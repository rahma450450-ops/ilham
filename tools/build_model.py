"""Bangun geometri + atlas tekstur (warna, MER, emissive) dari rig.py"""
import json,math,os,sys,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
sys.path.insert(0,os.path.dirname(__file__)); import rig
HERE=os.path.dirname(os.path.abspath(__file__)); RP=os.path.join(HERE,'../addon/Excavator_RP')
D=6; ATLAS=2048;
HI=('yellow','bucket','hazard','screen','leather','tooth')  # material rapat 6 texel/px, sisanya 4
dens=lambda c:6 if c['mat'] in HI else 4
PAD=2; rng=np.random.default_rng(7)
def src(n):
    return np.asarray(Image.open(f'{HERE}/src_textures/{n}.jpg').convert('RGB'),np.float32)/255
SRC={k:src(v) for k,v in dict(metal='acg_metal_036',rough='acg_metal_005',rust='acg_rust_004',plate='acg_diamond_plate_001',plastic='acg_plastic_011',leather='st_black_leather_024',asphalt='acg_asphalt_015').items()}
LUM={k:v.mean(2)/v.mean() for k,v in SRC.items()}
def fractal(n=1024,octs=6,base=4):
    a=np.zeros((n,n),np.float32);w=1
    for i in range(octs):
        k=base*2**i; g=rng.random((k,k)).astype(np.float32)
        a+=w*np.asarray(Image.fromarray(g).resize((n,n),Image.BICUBIC)); w*=.6
    a-=a.min(); return a/a.max()
N1,N2,N3=fractal(),fractal(base=16),fractal(base=64,octs=4)
def samp(img,h,w,seed,scale=1.0):
    n=img.shape[0]; r=np.random.default_rng(seed); oy,ox=r.integers(0,n,2)
    yy=((np.arange(h)*scale).astype(int)+oy)%n; xx=((np.arange(w)*scale).astype(int)+ox)%n
    return img[np.ix_(yy,xx)]
# ---------- arah sisi: (sumbu normal, tanda, sumbu u, tanda u, sumbu v, tanda v) dalam ruang JSON ----------
F={'north':(2,-1,0,1,1,-1),'south':(2,1,0,-1,1,-1),'east':(0,-1,2,-1,1,-1),'west':(0,1,2,1,1,-1),'up':(1,1,0,1,2,-1),'down':(1,-1,0,1,2,1)}
def rotm(r):
    if not r: return np.eye(3)
    x,y,z=[math.radians(v) for v in (-r[0],-r[1],r[2])]   # JSON -> tangan kanan
    cx,sx,cy,sy,cz,sz=math.cos(x),math.sin(x),math.cos(y),math.sin(y),math.cos(z),math.sin(z)
    R=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
    M=np.diag([-1,1,1]); return M@R@M
for c in rig.cubes: c['R']=rotm(c['rot']); c['pv']=np.array(c['piv'],float)
GROUP={'glass':'x','lamps':'x','beacon':'x','load':'x'}
def grp(b):
    if b in GROUP: return 'x'
    if b.startswith(('tr','idler','sprocket')) or b=='chassis': return 'chassis'
    return b
occ={}
for c in rig.cubes:
    if grp(c['bone'])!='x': occ.setdefault(grp(c['bone']),[]).append(c)
OCC={g:(np.stack([c['R'].T for c in cs]),np.stack([c['pv'] for c in cs]),np.stack([c['o'] for c in cs]).astype(float),np.stack([np.add(c['o'],c['s']) for c in cs]).astype(float)) for g,cs in occ.items()}
dirs=rng.normal(size=(40,3)); dirs/=np.linalg.norm(dirs,axis=1,keepdims=True)
def ao(P,n,g,maxd=14.):
    if g not in OCC: return np.ones(len(P))
    Rt,pv,lo,hi=OCC[g]; d=dirs*np.sign(dirs@n)[:,None]; w=d@n
    out=np.zeros(len(P)); P=P+n*.12
    near=np.array([True]*len(lo))
    ctr=pv+np.einsum('kji,kj->ki',Rt,(lo+hi)/2-pv); rad=np.linalg.norm(hi-lo,axis=1)/2
    mn,mx=P.min(0),P.max(0); dist=np.linalg.norm(np.maximum(0,np.maximum(mn-ctr,ctr-mx)),axis=1); near=dist<rad+maxd
    Rt,pv,lo,hi=Rt[near],pv[near],lo[near],hi[near]
    if len(lo)==0: return np.ones(len(P))
    Pl=np.einsum('kij,nkj->nki',Rt,P[:,None]-pv[None])+pv      # n,k,3
    for dd,ww in zip(d,w):
        dl=np.einsum('kij,j->ki',Rt,dd); dl=np.where(abs(dl)<1e-6,1e-6,dl)
        t1=(lo-Pl)/dl; t2=(hi-Pl)/dl; tn=np.minimum(t1,t2).max(2); tf=np.maximum(t1,t2).min(2)
        hit=(tf>np.maximum(tn,0))&(tn<maxd)&(tf>0.02); t=np.where(hit,np.maximum(tn,0),maxd).min(1)
        out+=ww*(t/maxd)**.6
    return out/w.sum()
# ---------- material ----------
YEL=np.array([.93,.60,.045]); SOIL=np.array([.40,.285,.18])
def lerp(a,b,m): return a*(1-m[...,None])+b*m[...,None]
def edge(h,w):
    y=np.minimum(np.arange(h),np.arange(h)[::-1])[:,None]/D; x=np.minimum(np.arange(w),np.arange(w)[::-1])[None]/D
    return np.minimum(y,x)
FB='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def text(col,s,cx,cy,hh,color,alpha=.92,box=None):
    h,w=col.shape[:2]; im=Image.new('L',(w,h),0); d=ImageDraw.Draw(im); f=ImageFont.truetype(FB,max(6,int(hh*h)))
    while d.textlength(s,font=f)>w*.94 and f.size>5: f=ImageFont.truetype(FB,f.size-1)
    d.text((cx*w,cy*h),s,font=f,fill=255,anchor='mm'); m=np.asarray(im,np.float32)/255*alpha
    return lerp(col,np.array(color,float),m)
def rect(col,x0,y0,x1,y1,color,a=1.):
    h,w=col.shape[:2]; col[int(y0*h):int(y1*h),int(x0*w):int(x1*w)]=col[int(y0*h):int(y1*h),int(x0*w):int(x1*w)]*(1-a)+np.array(color)*a
def groove(col,frame,a=.45):
    h,w=col.shape[:2]; x0,y0,x1,y1=[int(round(v)) for v in (frame[0]*w,frame[1]*h,frame[2]*w,frame[3]*h)]
    x1=min(x1,w-1);y1=min(y1,h-1)
    for sl,b in ((np.s_[y0,x0:x1],a),(np.s_[y1,x0:x1],a),(np.s_[y0:y1,x0],a),(np.s_[y0:y1,x1],a)): col[sl]*=b
    if y0+1<h and y1+1<h and x1+1<w: col[y0+1,x0:x1]*=1.18; col[y1+1,x0:x1]*=1.18; col[y0:y1,x0+1]*=1.1
def bolt(col,x,y,r=.55):
    h,w=col.shape[:2]; yy,xx=np.mgrid[:h,:w]; d=np.hypot(xx-x,yy-y)/D; m=d<r
    sh=1+.5*np.clip(-((xx-x)+(yy-y))/(D*r*2),-1,1); col[m]=(np.array([.5,.48,.45])*sh[...,None])[m]; ring=(d>=r)&(d<r+.16); col[ring]*=.45
def paint(c,face,h,w,y01,seed):
    m=c['mat']; tag=c.get('tag',''); e=edge(h,w); n1,n2,n3=samp(N1,h,w,seed),samp(N2,h,w,seed+1),samp(N3,h,w,seed+2)
    det=np.clip(samp(LUM['metal'],h,w,seed,1.5),.6,1.4)[...,None]; alpha=np.ones((h,w)); em=np.zeros((h,w))
    met=np.zeros((h,w)); ro=np.full((h,w),.55); grime=.5
    if m in('yellow','yellowdirty','hazard'):
        col=YEL*(.90+.20*n1[...,None])*det**.5*np.ones((h,w,3))
        if m=='hazard':
            yy,xx=np.mgrid[:h,:w]; s=((xx+yy)//(1.6*D))%2; col=np.where(s[...,None]==0,col,np.array([.05,.05,.05]))
        side=face in('east','west'); ro[:]=.38
        if tag=='cw' and face=='south':
            groove(col,(.03,.05,.965,.93)); col=text(col,'EX-200',.5,.33,.36,(.06,.06,.06))
        if tag=='cwside' and side: col=text(col,'EX',.5,.35,.3,(.06,.06,.06))
        if tag=='house' and side:
            for a,b in ((.03,.34),(.36,.66),(.68,.97)): groove(col,(a,.08,b,.93))
        if tag=='hood' and face=='up':
            groove(col,(.03,.05,.47,.95)); groove(col,(.52,.05,.97,.95))
        if tag=='tool' and (side or face=='north'): groove(col,(.07,.1,.93,.9)); rect(col,.45,.2,.55,.26,(.1,.1,.1))
        if tag=='door' and face=='west':
            groove(col,(.03,.06,.40,.94)); groove(col,(.44,.06,.97,.94)); rect(col,.46,.14,.58,.24,(.08,.08,.08))
            col=text(col,'ILHAM',.70,.55,.34,(.06,.06,.06))
        if tag=='roof' and face=='up': groove(col,(.05,.05,.95,.95))
        if tag in('boom2','boom3') and side:
            col=text(col,'ILHAM' if tag=='boom2' else 'EX-200',.5,.5,.42,(.06,.06,.06))
        if tag=='stick3' and side: col=text(col,'ILHAM',.5,.5,.4,(.06,.06,.06))
        if tag.startswith('boom') and tag in('boom1',) and side: rect(col,.0,.40,1,.60,(.07,.07,.07),.9)
        # aus di tepi: cat terkelupas -> logam / karat
        wear=np.clip((.30-e)*1.7+(n2-.55)*2.6+(n3-.5)*1.4,0,1)*(e<.8); 
        if m=='yellowdirty': wear=np.clip(wear+(n2>.68)*.5,0,1)
        metal=samp(SRC['rough'],h,w,seed,1)*.55; rust=samp(SRC['rust'],h,w,seed,1); rust=rust*.8+rust.mean(2,keepdims=True)*.35
        und=lerp(metal,rust,np.clip((n1-.35)*3,0,1)); wm=(wear>.55)*.9; col=lerp(col,und,wm); met=np.where(wm>.5,.7,.0); ro=np.where(wm>.5,.6,ro)
        chip=((n3>.80)&(n2>.56)).astype(float)*.75; col=lerp(col,rust*.8,chip)
        # lelehan kotoran vertikal
        if face in('north','south','east','west'):
            st=samp(N3,1,w,seed+5)[0]; run=np.clip((st-.55)*3,0,1)[None]*np.linspace(1,.15,h)[:,None]; col*= (1-.28*run[...,None]*n1[...,None])
    elif m=='dark': col=samp(SRC['plastic'],h,w,seed)*.95+.012; wear=((.25-e)*2+(n2-.5)*2>.45)*.6; col=lerp(col,samp(SRC['rough'],h,w,seed)*.6,wear); ro[:]=.6; met[:]=.2
    elif m in('steel','track','tooth','bucket'):
        b=samp(SRC['rough'],h,w,seed,1.3)
        k={'steel':.50,'track':.40,'tooth':.85,'bucket':.46}[m]; b=b*.75+b.mean(2,keepdims=True)*.25; col=b*k; rust=samp(SRC['rust'],h,w,seed,1); rust=rust*.55+rust.mean(2,keepdims=True)*.55
        col=lerp(col,rust*.8,np.clip((n1-.46)*1.8,0,{'track':.35,'bucket':.55,'steel':.45,'tooth':.2}[m])); pol=np.clip((.5-e)*1.6+(n2-.5)*1.5,0,1)*.7
        col=lerp(col,b*1.05,pol); met[:]=.75; ro[:]=.55; grime=.6
        if m=='bucket':
            col=lerp(col,YEL*.8*det,((n1*.6+n2*.4)>.60)*.0); 
            if tag.startswith('shell'):  # goresan galian
                g=samp(N3,1,w,seed+9)[0]; col*= (1+.35*(g-.5))[None,:,None]
    elif m=='chrome': 
        t=np.linspace(0,1,h if h<w else w); band=.62+.33*np.exp(-((t-.35)/.12)**2)-.25*t; col=(band[:,None] if h<w else band[None])*np.ones((h,w)); col=col[...,None]*np.array([.93,.95,1.0]); col*=(.96+.08*n3[...,None]); met[:]=1; ro[:]=.12; grime=.12
    elif m=='cylbody': col=np.array([.075,.075,.08])*(.8+.5*n1[...,None])*det; ro[:]=.35; met[:]=.4
    elif m=='plate': col=samp(SRC['plate'],h,w,seed,2.0)*.62; met[:]=.8; ro[:]=.5
    elif m=='grille':
        yy=np.arange(h)[:,None]/D; s=(yy%1.0); col=np.where(s[...,None]<.45,.02,.16+.10*(1-s[...,None]))*np.ones((h,w,3)); col[e<.35]=.14
    elif m=='rubber': col=samp(SRC['plastic'],h,w,seed)*.42*(.8+.4*n2[...,None]); ro[:]=.9; grime=.7
    elif m=='plastic': col=samp(SRC['plastic'],h,w,seed)*1.05; ro[:]=.7; grime=.2
    elif m=='leather':
        col=samp(SRC['leather'],h,w,seed,1)*1.9+.035; grime=.1; ro[:]=.75
        for k in (.33,.67): 
            i=int(w*k); col[:,max(0,i-1):i+1]*=.45
    elif m=='soot': col=samp(SRC['rust'],h,w,seed)*.33*(1-.6*np.linspace(1,0,h)[:,None,None]); ro[:]=.9; met[:]=.5
    elif m=='soil': col=SOIL*(.55+.75*(n2*.45+n3*.55))[...,None]; st=(samp(N3,h,w,seed+3)>.78); col[st]*=1.35; ro[:]=1; grime=0
    elif m=='glass':
        yy,xx=np.mgrid[:h,:w]; col=np.ones((h,w,3))*np.array([.42,.56,.60]); alpha[:]=.20; s=((xx*.8+yy)%(9*D))<1.6*D; alpha[s]=.30; alpha[e<.3]=.7; col[e<.3]=.06; ro[:]=.05; dust=np.clip((n1-.5)*1.4,0,.22); alpha=np.clip(alpha+dust*.6,0,1); grime=0
    elif m=='lamp': col=np.ones((h,w,3))*np.array([1,.97,.84]); col*=(.82+.18*np.cos(np.arange(w)/w*math.pi*8))[None,:,None]; em[:]=1; col[e<.18]*=.4; grime=0
    elif m=='beacon': col=np.ones((h,w,3))*np.array([1,.45,.03])*(.8+.3*np.cos(np.arange(w)/w*math.pi*6))[None,:,None]; em[:]=1; grime=0
    elif m=='redlamp': col=np.ones((h,w,3))*np.array([.62,.03,.02]); col[(np.arange(h)//4%2)==0]*=.75; grime=.2
    elif m=='screen':
        col=np.ones((h,w,3))*np.array([.03,.05,.06])
        if face=='south':
            rect(col,.1,.1,.9,.9,(.05,.22,.30)); rect(col,.16,.18,.5,.42,(.9,.62,.1)); rect(col,.56,.18,.84,.28,(.2,.85,.4)); rect(col,.56,.34,.84,.42,(.2,.85,.4)); 
            for i in range(5): rect(col,.17+i*.14,.8-.05*(i%3+1),.25+i*.14,.82,(.75,.85,.9))
        grime=0
    else: raise ValueError(m)
    # debu / lumpur lebih tebal di dekat tanah
    low=np.clip(1-(y01-2)/26,0,1); 
    if face=='up': low=np.maximum(low,.22)
    d=np.clip((n1*.6+n3*.4-.62+.42*low)*2.2,0,.80)*grime; 
    if m!='chrome': col=lerp(col,SOIL*(.7+.6*n3[...,None]),d); ro=ro*(1-d)+d; met=met*(1-d)
    # highlight tepi halus
    if m not in('glass','lamp','beacon','grille','screen'): col=col*(1+.10*(e<.2)[...,None])
    return np.clip(col,0,1),alpha,em,met,ro
def grid(c,f,gh,gw):
    na,ns,ua,us,va,vs=F[f]; uu,vv=np.meshgrid((np.arange(gw)+.5)/gw,(np.arange(gh)+.5)/gh); P=np.zeros((gh,gw,3)); o=np.array(c['o'],float); s=np.array(c['s'],float)
    P[...,na]=o[na]+(s[na] if ns>0 else 0); P[...,ua]=o[ua]+s[ua]*(uu if us>0 else 1-uu); P[...,va]=o[va]+s[va]*(vv if vs>0 else 1-vv)
    n=np.zeros(3); n[na]=ns
    return (P-c['pv'])@c['R'].T+c['pv'],c['R']@n
def hidden(c,f):
    """True bila sisi terbenam penuh di dalam kotak lain pada bone yang sama (tidak akan pernah terlihat)"""
    if 'share' in c or c['mat']=='glass': return False
    P,n=grid(c,f,9,9); P=(P+n*.06).reshape(-1,3); ins=np.zeros(len(P),bool)
    for q in rig.cubes:
        if q is c or q['bone']!=c['bone'] or q['mat']=='glass': continue
        L=(P-q['pv'])@q['R']+q['pv']; ins|=((L>np.array(q['o'])-.01)&(L<np.add(q['o'],q['s'])+.01)).all(1)
    return bool(ins.all())
# ---------- kumpulkan sisi & kemas atlas ----------
faces={}; order=[]
for ci,c in enumerate(rig.cubes):
    c['uv']={}
    for f,(na,ns,ua,us,va,vs) in F.items():
        if hidden(c,f): continue
        D=dens(c); w=max(1,round(c['s'][ua]*D)); h=max(1,round(c['s'][va]*D)); key=(c['share'],f,w,h) if 'share' in c else (ci,f)
        if c.get('share')=='shoe' and f in('up','down') : key=(c['share'],f,w,h)
        if key not in faces: faces[key]=dict(w=w,h=h,c=c,f=f,i=len(faces)); order.append(key)
        c['uv'][f]=key
def pack(size):
    x=y=PAD; sh=0
    for k in sorted(order,key=lambda k:(-faces[k]['h'],-faces[k]['w'])):
        q=faces[k]
        if x+q['w']+PAD>size: x=PAD; y+=sh+PAD*2; sh=0
        if y+q['h']+PAD>size: return None
        q['x'],q['y']=x,y; x+=q['w']+PAD*2; sh=max(sh,q['h'])
    return y+sh
used=pack(ATLAS); SIZE=ATLAS
if used is None: SIZE=2048; used=pack(2048)
W,H=SIZE,(SIZE if used>SIZE/2 else SIZE//2)
print('sisi unik',len(faces),'atlas',W,H,'terpakai',used,'kotak',len(rig.cubes))
col=np.zeros((H,W,4),np.float32); mer=np.zeros((H,W,3),np.float32); emi=np.zeros((H,W,4),np.float32)
for k in order:
    q=faces[k]; c,f=q['c'],q['f']; w,h=q['w'],q['h']; na,ns,ua,us,va,vs=F[f]
    gw,gh=max(2,min(28,w//6+1)),max(2,min(28,h//6+1))
    P,n=grid(c,f,gh,gw); D=dens(c)
    g=grp(c['bone']); a=ao(P.reshape(-1,3),n,g).reshape(gh,gw) if g!='x' else np.ones((gh,gw))
    up=lambda z:np.asarray(Image.fromarray(z.astype(np.float32)).resize((w,h),Image.BICUBIC))
    yy=up(P[...,1]) if g in('chassis','upper') else (np.full((h,w),4.) if c['mat'] in('bucket','tooth') else np.full((h,w),26.))
    rgb,al,em,me,ro=paint(c,f,h,w,yy,1000+q['i']*17); A=np.clip(up(a),0,1)
    if c['mat'] not in('glass','lamp','beacon','screen'): rgb=rgb*(.30+.78*A[...,None])
    x,y=q['x'],q['y']; tile=np.dstack([rgb,al]); p=PAD
    col[y-p:y+h+p,x-p:x+w+p]=np.pad(tile,((p,p),(p,p),(0,0)),'edge'); mer[y-p:y+h+p,x-p:x+w+p]=np.pad(np.dstack([me,em,ro]),((p,p),(p,p),(0,0)),'edge')
os.makedirs(f'{RP}/textures/entity',exist_ok=True); os.makedirs(f'{RP}/models/entity',exist_ok=True)
Image.fromarray((np.clip(col,0,1)*255).astype('uint8')).save(f'{RP}/textures/entity/excavator.png',optimize=True)
Image.fromarray((np.clip(mer,0,1)*255).astype('uint8')).save(f'{RP}/textures/entity/excavator_mer.png',optimize=True)
json.dump({"format_version":"1.16.100","minecraft:texture_set":{"color":"excavator","metalness_emissive_roughness":"excavator_mer"}},open(f'{RP}/textures/entity/excavator.texture_set.json','w'),indent=1)
r3=lambda v:round(float(v),3)
out=[]
for b in rig.bones.values():
    j={"name":b['name'],"pivot":[r3(v) for v in b['pivot']]}
    if b['parent']: j['parent']=b['parent']
    cs=[]
    for c in rig.cubes:
        if c['bone']!=b['name']: continue
        q={"origin":[r3(v) for v in c['o']],"size":[r3(v) for v in c['s']]}
        if c['rot'] and any(c['rot']): q['pivot']=[r3(v) for v in c['piv']]; q['rotation']=[r3(v) for v in c['rot']]
        q['uv']={f:{"uv":[faces[k]['x'],faces[k]['y']],"uv_size":[faces[k]['w'],faces[k]['h']]} for f,k in c['uv'].items()}
        cs.append(q)
    if cs: j['cubes']=cs
    if b['name']=='upper': j['locators']={"exhaust":[-15.5,44,18.5],"engine":[0,28,14]}
    if b['name']=='bucket': j['locators']={"bucket_tip":[rig.ARMX,rig.W0[0],r3(rig.W0[1]-rig.L3)]}
    out.append(j)
geo={"format_version":"1.12.0","minecraft:geometry":[{"description":{"identifier":"geometry.ilham.excavator","texture_width":W,"texture_height":H,"visible_bounds_width":24,"visible_bounds_height":16,"visible_bounds_offset":[0,3,0]},"bones":out}]}
json.dump(geo,open(f'{RP}/models/entity/excavator.geo.json','w'),separators=(',',':'))
