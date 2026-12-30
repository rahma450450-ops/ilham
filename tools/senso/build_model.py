"""Model 3D senso (item) + atlas tekstur + tekstur rantai. Satuan 1/16 blok, depan = -z, kanan = -x, titik genggam (0,24,0)."""
import json,math,os,numpy as np
from PIL import Image,ImageDraw,ImageFont
H=os.path.dirname(os.path.abspath(__file__)); RP=f'{H}/../../addon/Senso_RP'; SRC=f'{H}/../src_textures'; G=24.; D=16; PAD=2; rng=np.random.default_rng(11)
cubes=[]
def C(mat,x0,y0,z0,x1,y1,z1,rot=None,piv=None,tag='',bone='aksi',faces=None):
    o=[x0,y0+G,z0]; s=[x1-x0,y1-y0,z1-z0]; cubes.append(dict(mat=mat,o=o,s=s,rot=rot,piv=[piv[0],piv[1]+G,piv[2]] if piv else [o[i]+s[i]/2 for i in range(3)],tag=tag,bone=bone,faces=faces))
# --- gagang belakang
C('hitam',-.6,-.55,-2.8,.6,.55,2.3,tag='grip'); C('hitam',-.65,-3.7,2.0,.65,.55,2.95,tag='grip'); C('hitam',-1.0,-4.0,-2.8,1.0,-3.35,2.95)
C('hitam',-.34,.5,-1.8,.34,.82,.5); C('merah',-.3,-1.35,-1.75,.3,-.5,-1.2,rot=[-18,0,0]); C('hitam',-.62,-3.4,-3.0,.62,.5,-2.3)
# --- badan mesin
C('oranye',-1.9,-4.0,-9.2,1.9,-1.5,-2.4,tag='tangki'); C('abu',-1.7,-1.5,-9.0,1.7,0,-2.6,tag='blok')
C('oranye',-1.8,0,-7.2,1.8,1.95,-4.2,tag='tutup'); C('oranye',-1.78,-.55,-1.0,1.78,.55,1.0,rot=[-32,0,0],piv=[0,0,0],tag='polos'); cubes[-1]['o'][1]+=.98; cubes[-1]['o'][2]-=7.35; cubes[-1]['piv']=[0,G+.98,-7.35]
C('putih',-1.72,-.1,-4.7,1.72,2.25,-2.7,tag='filter'); 
C('sirip',-1.5,0,-8.7,1.5,1.5,-7.6); C('jelaga',-1.45,-1.3,-9.95,1.45,1.15,-8.95); C('jelaga',.4,-.2,-10.2,1.1,.4,-9.9)
# rumah starter (kiri) dibulatkan dengan dua kotak
C('oranye',1.9,-2.6,-8.3,2.75,1.0,-3.7,tag='starter'); C('oranye',1.9,-3.2,-7.7,2.7,1.6,-4.3,tag='polos'); C('hitam',1.95,1.62,-5.4,2.5,2.05,-3.9); C('hitam',2.72,-1.1,-6.3,2.85,-.5,-5.7,rot=[45,0,0])
C('hitam',1.88,-3.75,-3.55,2.3,-2.65,-2.5,tag='tutupbbm'); C('hitam',1.88,-3.75,-9.1,2.3,-2.75,-8.35,tag='tutupbbm')
# tutup kopling (kanan) + baut + bumper
C('hitam',-2.95,-3.6,-9.4,-1.9,-.1,-5.6,tag='kopling'); C('oranye',-3.02,-3.0,-8.9,-2.9,-.7,-6.2,tag='kopstrip')
for z in(-8.4,-7.2): C('baja',-3.25,-2.85,z,-2.95,-2.35,z+.5)
C('baja',-2.05,-3.7,-10.0,-1.85,-.1,-9.2)
for i in range(4): C('baja',-2.05,-3.55+i*.95,-10.55,-1.85,-3.1+i*.95,-9.95,rot=[45,0,0])
# gagang depan melingkar
C('karet',2.85,-2.9,-6.0,3.45,3.3,-5.4); C('karet',1.8,-3.5,-6.0,3.45,-2.9,-5.4); C('karet',-2.75,2.95,-6.0,3.2,3.55,-5.4); C('karet',-3.05,.4,-6.0,-2.45,3.3,-5.4,rot=[0,0,0]); C('karet',-3.05,.2,-6.0,-1.7,.75,-5.4)
# pelindung tangan / rem rantai
C('hitam',-2.6,2.0,-7.75,2.9,3.95,-7.4,rot=[20,0,0],tag='rem'); C('hitam',-2.6,.2,-7.6,-2.15,2.2,-7.25); C('hitam',2.75,.2,-7.6,3.1,2.2,-7.25)
# --- bar panjang + rantai
B0,B1=-9.0,-24.0
C('bar',-2.52,-3.0,B1,-2.30,-.6,B0,tag='bar'); C('bar',-2.52,-2.65,B1-.75,-2.30,-.95,B1,tag='ujung')
C('bar',-2.51,-2.35,B1-1.2,-2.31,-1.25,B1-.7,tag='ujung')
for y,r in((-1.15,-38),(-2.45,38)): C('bar',-2.515,y-.38,B1-.62,-2.305,y+.38,B1+.3,rot=[r,0,0])
def ch(y0,y1,z0,z1,flip,rot=None,piv=None): cubes.append(dict(mat='rantai',o=[-2.62,y0+G,z0],s=[.42,y1-y0,z1-z0],rot=rot,piv=[-2.41,piv[0]+G,piv[1]] if piv else [-2.41,(y0+y1)/2+G,(z0+z1)/2],tag=flip,bone='rantai',faces=None))
z=B0
while z>B1+.01: ch(-.72,.02,max(B1,z-4),z,'atas'); ch(-3.62,-2.88,max(B1,z-4),z,'bawah'); z-=4
# hidung bar: tiga ruas rantai mengikuti lengkung
c0=(-1.8,B1+.15); r=1.13
for a in(35,90,145):
    L=1.35; ch(c0[0]+r-.05,c0[0]+r+.69,c0[1]-L/2,c0[1]+L/2,'atas',rot=[a if True else 0,0,0],piv=c0)
# ---------- util ----------
F={'north':(2,-1,0,1,1,-1),'south':(2,1,0,-1,1,-1),'east':(0,-1,2,-1,1,-1),'west':(0,1,2,1,1,-1),'up':(1,1,0,1,2,-1),'down':(1,-1,0,1,2,1)}
def rotm(r):
    if not r: return np.eye(3)
    x,y,z=[math.radians(v) for v in(-r[0],-r[1],r[2])]; cx,sx,cy,sy,cz,sz=math.cos(x),math.sin(x),math.cos(y),math.sin(y),math.cos(z),math.sin(z)
    M=np.diag([-1,1,1]); return M@(np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]))@M
for c in cubes: c['R']=rotm(c['rot']); c['pv']=np.array(c['piv'],float)
def grid(c,f,gh,gw):
    na,ns,ua,us,va,vs=F[f]; uu,vv=np.meshgrid((np.arange(gw)+.5)/gw,(np.arange(gh)+.5)/gh); P=np.zeros((gh,gw,3)); o=np.array(c['o'],float); s=np.array(c['s'],float)
    P[...,na]=o[na]+(s[na] if ns>0 else 0); P[...,ua]=o[ua]+s[ua]*(uu if us>0 else 1-uu); P[...,va]=o[va]+s[va]*(vv if vs>0 else 1-vv); n=np.zeros(3); n[na]=ns
    return (P-c['pv'])@c['R'].T+c['pv'],c['R']@n
solid=[c for c in cubes if c['mat']!='rantai']
def inside(P,skip=None):
    r=np.zeros(len(P),bool)
    for q in solid:
        if q is skip: continue
        L=(P-q['pv'])@q['R']+q['pv']; r|=((L>np.array(q['o'])-.005)&(L<np.add(q['o'],q['s'])+.005)).all(1)
    return r
dirs=rng.normal(size=(48,3)); dirs/=np.linalg.norm(dirs,axis=1,keepdims=True)
def ao(P,n):
    out=np.zeros(len(P)); ws=0
    for d in dirs:
        d=d*np.sign(d@n) if d@n else d; w=d@n; t=np.ones(len(P))
        for k in(.35,.8,1.5,2.6): t=np.where(inside(P+n*.06+d*k)&(t==1),k/3.4,t)
        out+=w*t; ws+=w
    return out/ws
def src(n): return np.asarray(Image.open(f'{SRC}/{n}.jpg').convert('RGB'),np.float32)/255
S={k:src(v) for k,v in dict(metal='acg_metal_036',kasar='acg_metal_005',karat='acg_rust_004',plastik='acg_plastic_011').items()}; LUM=S['metal'].mean(2)/S['metal'].mean()
def fractal(n=512,octs=6,base=4):
    a=np.zeros((n,n),np.float32); w=1
    for i in range(octs): k=base*2**i; a+=w*np.asarray(Image.fromarray(rng.random((k,k)).astype(np.float32)).resize((n,n),Image.BICUBIC)); w*=.6
    a-=a.min(); return a/a.max()
N1,N2,N3=fractal(),fractal(base=16,octs=5),fractal(base=64,octs=3)
def samp(img,h,w,seed,sc=1.):
    n=img.shape[0]; r=np.random.default_rng(seed); oy,ox=r.integers(0,n,2); return img[np.ix_(((np.arange(h)*sc).astype(int)+oy)%n,((np.arange(w)*sc).astype(int)+ox)%n)]
def lerp(a,b,m): return a*(1-m[...,None])+b*m[...,None]
FB='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; LON=Image.open(f'{H}/lontara.png')
def text(col,s,cx,cy,hh,color,a=.92):
    h,w=col.shape[:2]; im=Image.new('L',(w,h),0); d=ImageDraw.Draw(im); f=ImageFont.truetype(FB,max(6,int(hh*h)))
    while d.textlength(s,font=f)>w*.9 and f.size>5: f=ImageFont.truetype(FB,f.size-1)
    d.text((cx*w,cy*h),s,font=f,fill=255,anchor='mm'); return lerp(col,np.array(color,float),np.asarray(im,np.float32)/255*a)
def lontara(col,cx,cy,hh,color,a=.92):
    h,w=col.shape[:2]; k=hh*h/LON.height; q=LON.resize((int(LON.width*k),int(LON.height*k)),Image.LANCZOS); im=Image.new('L',(w,h),0); im.paste(q,(int(cx*w-q.width/2),int(cy*h-q.height/2))); return lerp(col,np.array(color,float),np.asarray(im,np.float32)/255*a)
def sulapa(col,y0,y1,color,a=.95):
    """deret belah ketupat sulapa eppa"""
    h,w=col.shape[:2]; hh=(y1-y0)*h; yy,xx=np.mgrid[:h,:w]; v=(yy-y0*h)/hh; P=hh*.9; u=((xx/P)%1); d=abs(u-.5)*2+abs(v-.5)*2; m=(v>0)&(v<1); k=(((d<.95)&(d>.62))|(d<.3)|(((1-abs(u-.5)*2)+(1-abs(v-.5)*2))<.35))&m
    return lerp(col,np.array(color,float),k*a)
def edge(h,w): return np.minimum(np.minimum(np.arange(h),np.arange(h)[::-1])[:,None],np.minimum(np.arange(w),np.arange(w)[::-1])[None])/D
OR=np.array([.92,.31,.04]); CR=(.93,.88,.76); BK=(.05,.05,.055)
def paint(c,f,h,w,seed):
    m,tag=c['mat'],c['tag']; e=edge(h,w); n1,n2,n3=samp(N1,h,w,seed),samp(N2,h,w,seed+1),samp(N3,h,w,seed+2); met=np.zeros((h,w)); ro=np.full((h,w),.55); one=np.ones((h,w,3)); yy,xx=np.mgrid[:h,:w]; dirt=.5
    det=np.clip(samp(LUM,h,w,seed,1),.7,1.3)[...,None]
    if m in('oranye','putih'):
        col=(OR if m=='oranye' else np.array([.80,.78,.72]))*(.88+.2*n1[...,None])*det**.35*one; ro[:]=.36
        if tag=='tangki':
            col=sulapa(col,.62,.93,CR) if f in('east','west') else col
            if f=='west': pass
        if tag=='tutup' and f=='up': col=text(col[::-1,::-1].copy(),'SENSO',.5,.5,.34,CR)[::-1,::-1].copy()
        if tag=='tutup' and f=='east': col=text(col,'SULSEL',.5,.42,.40,CR); col[int(h*.74):int(h*.84)]=CR
        if tag=='starter' and f=='west':
            cy,cx=h*.5,w*.5; r=np.hypot(yy-cy,xx-cx)/D; an=np.degrees(np.arctan2(yy-cy,xx-cx))%30; slot=(r<1.55)&(r>.62)&(an<17); col[slot]=.02; ring=(r<1.72)&(r>1.6); col[ring]*=.55; hub=r<.5; col[hub]=np.array([.10,.10,.105]); col[(r<.62)&(r>.5)]=np.array(CR)*.9
        if tag=='kopstrip' and f=='east': col=text(col,'SENSO',.5,.30,.62,CR)
        if tag=='filter' and f=='up': col=lontara(col[::-1,::-1].copy(),.5,.5,.42,(.70,.16,.03))[::-1,::-1].copy()
        if tag=='filter' and f in('east','west','south'): col[int(h*.30):int(h*.34)]*=.5; col[int(h*.62):int(h*.66)]*=.5
        wear=((.13-e)*5+(n2-.55)*2.6+(n3-.5)*1.2>.62)|((n3>.86)&(n2>.6)); und=samp(S['kasar'],h,w,seed)*.6; col=lerp(col,und,wear*.88); met[wear]=.7; ro[wear]=.5
        dirt=.55
    elif m in('hitam','karet'):
        col=samp(S['plastik'],h,w,seed)*(1.05 if m=='hitam' else .62)+.012; ro[:]=.7 if m=='hitam' else .92; dirt=.35
        if tag=='grip' or m=='karet': col*=(.72+.45*((yy+xx)//3%2)*((yy-xx)//3%2))[...,None]
        if tag=='kopling' and f=='east': col=col*1.25
        if tag=='rem' and f in('north','south'): col=text(col,'▲ STOP',.5,.45,.30,(.9,.9,.88),.8)
        if tag=='tutupbbm' and f=='west': r=np.hypot(yy-h/2,xx-w/2)/D; col[(r<.42)&(abs(yy-xx-(h-w)/2)<3)]*=2.6
        we=((.10-e)*6+(n2-.5)*2>.6); col=lerp(col,np.array([.22,.22,.22]),we*.5)
    elif m=='abu': col=samp(S['kasar'],h,w,seed)*.55; met[:]=.7; ro[:]=.5; dirt=.9
    elif m=='merah': col=one*np.array([.62,.05,.03])
    elif m=='baja': col=samp(S['kasar'],h,w,seed)*.95; met[:]=.85; ro[:]=.4
    elif m=='sirip': col=samp(S['kasar'],h,w,seed)*.6*np.where((yy//3%2)[...,None]==0,.25,1.); met[:]=.7; dirt=.8
    elif m=='jelaga': col=samp(S['karat'],h,w,seed)*.42+samp(S['kasar'],h,w,seed)*.12; met[:]=.6; ro[:]=.7
    elif m=='bar':
        g=samp(N3,h,1,seed); b=samp(S['kasar'],h,w,seed,.7); col=(b*.35+.40)*(.86+.28*g[...,None]); met[:]=.95; ro[:]=.28; dirt=.35
        if f in('east','west'):
            rail=(yy<.32*D)|(yy>h-.32*D)
            if tag=='bar':
                k=(w>h); col[rail]*=.62; col[(abs(yy-.34*D)<1)|(abs(yy-(h-.34*D))<1)]*=.55
                q=.5; col=text(col,'SULAWESI SELATAN',.36,.5,.30,(.62,.10,.03),.88); col=lontara(col,.80,.5,.42,(.62,.10,.03),.88)
            rust=np.clip((n1*.6+n2*.4-.60)*3,0,.45); col=lerp(col,samp(S['karat'],h,w,seed)*.75,rust)
            sc=(samp(N3,h,w,seed+7,.35)>.86)|((abs(((xx*.12+yy)%23)-3)<.6)&(n2>.55)); col[sc]*=1.18
    else: raise ValueError(m)
    # oli + serbuk kayu menempel di sudut
    d=np.clip((n1*.5+n2*.5-.56)*2.6,0,.6)*dirt; col=lerp(col,np.array([.36,.25,.14])*(.6+.7*n3[...,None]),d); ro=ro*(1-d)+d; met=met*(1-d)
    col=col*(1+.14*(e<.07)[...,None]); return np.clip(col,0,1),met,ro
def hidden(c,f):
    P,n=grid(c,f,9,9); return bool(inside((P+n*.03).reshape(-1,3),c).all())
faces={}
for ci,c in enumerate(cubes):
    c['uv']={}
    if c['mat']=='rantai': continue
    for f,(na,ns,ua,us,va,vs) in F.items():
        if hidden(c,f): continue
        faces[(ci,f)]=dict(w=max(2,round(c['s'][ua]*D)),h=max(2,round(c['s'][va]*D)),c=c,f=f,i=len(faces)); c['uv'][f]=(ci,f)
W=512; x=y=PAD; sh=0
for k in sorted(faces,key=lambda k:(-faces[k]['h'],-faces[k]['w'])):
    q=faces[k]
    if x+q['w']+PAD>W: x=PAD; y+=sh+PAD*2; sh=0
    q['x'],q['y']=x,y; x+=q['w']+PAD*2; sh=max(sh,q['h'])
used=y+sh+PAD; HH=256
while HH<used: HH*=2
print('kotak',len(cubes),'sisi',len(faces),'atlas',W,HH,'terpakai',used)
img=np.zeros((HH,W,4),np.float32); mer=np.zeros((HH,W,3),np.float32)
for k,q in faces.items():
    w,h,c,f=q['w'],q['h'],q['c'],q['f']; gw,gh=max(2,min(24,w//5+1)),max(2,min(24,h//5+1)); P,n=grid(c,f,gh,gw); a=ao(P.reshape(-1,3),n).reshape(gh,gw); A=np.clip(np.asarray(Image.fromarray(a.astype(np.float32)).resize((w,h),Image.BICUBIC)),0,1)
    col,met,ro=paint(c,f,h,w,100+q['i']*13); col=col*(.34+.74*A[...,None]); p=PAD
    img[q['y']-p:q['y']+h+p,q['x']-p:q['x']+w+p]=np.pad(np.dstack([col,np.ones((h,w))]),((p,p),(p,p),(0,0)),'edge'); mer[q['y']-p:q['y']+h+p,q['x']-p:q['x']+w+p]=np.pad(np.dstack([met,np.zeros((h,w)),ro]),((p,p),(p,p),(0,0)),'edge')
T=f'{RP}/textures/entity/senso'; os.makedirs(T,exist_ok=True); os.makedirs(f'{RP}/models/entity',exist_ok=True)
sv=lambda a,n:Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).save(f'{T}/{n}.png',optimize=True)
sv(img,'senso'); sv(mer,'senso_mer'); json.dump({"format_version":"1.16.100","minecraft:texture_set":{"color":"senso","metalness_emissive_roughness":"senso_mer"}},open(f'{T}/senso.texture_set.json','w'))
# ---------- rantai: 64x12 teksel = 4 satuan, 4 mata rantai, tergambar 4x lalu diperkecil ----------
def chain(shift,blur):
    k=4; im=Image.new('RGBA',(128*k,12*k),(0,0,0,0)); d=ImageDraw.Draw(im)
    for i in range(-1,9):
        x=(i*16+shift)*k; L=lambda a,b,c_,e_,col,r=4:d.rounded_rectangle([x+a*k,b*k,x+c_*k,e_*k],r,fill=col)
        L(-.5,6,8,11.5,(92,92,96,255)); L(7.5,6.6,16,11,(140,140,146,255)); [d.ellipse([x+a*k-5,8.7*k-5,x+a*k+5,8.7*k+5],fill=(196,196,202,255)) for a in(1.2,6.4,9.2,14.4)]
        if i%2==0: d.polygon([(x+1*k,6.5*k),(x+1*k,3.6*k),(x+2.4*k,3.6*k),(x+3.2*k,5.2*k),(x+4.6*k,5.2*k),(x+5*k,1.2*k),(x+11.5*k,.4*k),(x+12*k,2*k),(x+9*k,6.5*k)],fill=(176,178,186,255)); d.line([(x+5.2*k,1.6*k),(x+11.4*k,.8*k)],fill=(236,238,245,255),width=5)
    a=np.asarray(im,np.float32)/255; a[...,:3]*=a[...,3:]
    if blur:
        n=blur*k; ker=np.ones(n)/n; a=np.apply_along_axis(lambda v:np.convolve(np.concatenate([v[-n:],v,v[:n]]),ker,'same')[n:-n],1,a)
    a=a[:, :64*k*2].reshape(12,k,128,k,4).mean((1,3)); al=a[...,3:]; c=np.where(al>0,a[...,:3]/np.maximum(al,1e-4),0); al=(al>(.30 if blur else .5)).astype(np.float32); return np.dstack([c*al,al])
for i in range(4): sv(chain(i*8,0) if i==0 else chain(i*8,5),f'rantai{i}')
sv(chain(0,5),'rantai4')
r3=lambda v:round(float(v),3); out=[{"name":"senso","binding":"q.item_slot_to_bone_name(c.item_slot)","pivot":[0,24,0]},{"name":"aksi","parent":"senso","pivot":[0,24,0]},{"name":"rantai","parent":"aksi","pivot":[0,24,0]}]
def cj(c,scale=1):
    q={"origin":[r3(v) for v in c['o']],"size":[r3(v) for v in c['s']]}
    if c['rot'] and any(c['rot']): q['pivot']=[r3(v) for v in c['piv']]; q['rotation']=[r3(v) for v in c['rot']]
    return q
main=[]
for c in cubes:
    if c['mat']=='rantai': continue
    q=cj(c); q['uv']={f:{"uv":[faces[k]['x'],faces[k]['y']],"uv_size":[faces[k]['w'],faces[k]['h']]} for f,k in c['uv'].items()}; main.append(q)
geo=[{"description":{"identifier":"geometry.ilham.senso","texture_width":W,"texture_height":HH,"visible_bounds_width":4,"visible_bounds_height":4,"visible_bounds_offset":[0,1,0]},"bones":[out[0],dict(out[1],cubes=main,locators={"knalpot":[.7,24,-10.4],"ujung":[-2.4,22.2,-20]})]}]
cs=[]
for c in cubes:
    if c['mat']!='rantai': continue
    n=c['s'][2]/4*64; up=c['tag']=='atas'; q=cj(c)
    # sisi timur: u mengarah ke depan; sisi barat: ke belakang -> dibalik. Rantai atas maju, bawah mundur
    def uv(fwd): u=[0,n] if fwd else [n,-n]; return {"uv":[u[0],.3 if up else 11.9],"uv_size":[u[1],11.6 if up else -11.6]}
    q['uv']={"east":uv(up),"west":uv(not up)}; cs.append(q)
    core=dict(q,origin=[r3(c['o'][0]+.02),r3(c['o'][1]+(0 if up else .34)),r3(c['o'][2])],size=[.38,.4,r3(c['s'][2])],uv={f:{"uv":[0,8],"uv_size":[4,3]} for f in('up','down','north')}); cs.append(core)
geo.append({"description":{"identifier":"geometry.ilham.senso.rantai","texture_width":128,"texture_height":12,"visible_bounds_width":4,"visible_bounds_height":4,"visible_bounds_offset":[0,1,0]},"bones":[out[0],out[1],dict(out[2],cubes=cs)]})
json.dump({"format_version":"1.16.0","minecraft:geometry":geo},open(f'{RP}/models/entity/senso.geo.json','w'),separators=(',',':'))
