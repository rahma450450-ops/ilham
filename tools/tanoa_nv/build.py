"""Bangun Tanoa tanpa Vibrant Visuals -> addon/TanoaNV_{BP,RP}, dist/Tanoa_NonVibrant_1.26.mcaddon
Pakai: python3 build.py <resource_pack bedrock-samples>"""
import json,os,sys,glob,shutil,zipfile,colorsys
import numpy as np
from PIL import Image,ImageDraw
V=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__)); A=f'{H}/../../addon'; R=f'{A}/TanoaNV_RP'; B=f'{A}/TanoaNV_BP'; shutil.rmtree(R,ignore_errors=True)
def W(p,j): os.makedirs(os.path.dirname(p),exist_ok=True); json.dump(j,open(p,'w'),indent=1)
def img(a,p): p=f'{R}/textures/{p}.png'; os.makedirs(os.path.dirname(p),exist_ok=True); (a if isinstance(a,Image.Image) else Image.fromarray(np.clip(a,0,255).astype('uint8'))).save(p)
# ---------- langit: matahari bersinar, bulan, awan ----------
for n in('moon_phases','clouds','end_sky'): img(Image.open(f'{A}/Tanoa_RP/textures/environment/{n}.png'),f'environment/{n}')
y,x=np.mgrid[:256,:256]-127.5; r=np.hypot(x,y); th=np.arctan2(y,x); edge=np.clip((127-r)/50,0,1)
ray=sum(a*np.clip(np.cos(k*th+f),0,1)**p for k,f,a,p in((6,.3,.55,24),(9,1.1,.3,40),(4,2.0,.35,60)))
disc=np.clip(30-r,0,1); glow=(np.exp(-np.maximum(r-28,0)/24)*.62+ray*np.exp(-np.maximum(r-28,0)/38)*.5)*edge*(1-disc)
img(np.dstack([disc[...,None]*np.array([255,246,214])+glow[...,None]*np.array([255,196,112]),np.full_like(r,255)]),'environment/sun')
# ---------- air beranimasi: gelombang berulang mulus ----------
def air(S,F,flow):
    yy,xx=np.mgrid[:S,:S]/S*2*np.pi; rng=np.random.default_rng(5); w=[]
    for i in range(26):
        kx,ky=rng.integers(-5,6,2); 
        if kx==ky==0: continue
        w.append((kx,ky,rng.integers(1,3)*rng.choice([-1,1]),rng.uniform(0,6.28),1/np.hypot(kx,ky)**.9))
    out=[]
    for f in range(F):
        t=f/F*2*np.pi; gx=sum(a*kx*np.cos(kx*xx+ky*yy+c*t+p) for kx,ky,c,p,a in w); gy=sum(a*ky*np.cos(kx*xx+ky*yy+c*t+p) for kx,ky,c,p,a in w); h=sum(a*np.sin(kx*xx+ky*yy+c*t+p) for kx,ky,c,p,a in w)
        s=(gx*.6-gy)/np.hypot(gx,gy).std(); kil=np.clip(s/2.1-.62,0,1)**1.4; g=178+15*h/h.std()+12*s+150*kil; al=(214 if not flow else 226)+38*kil
        q=np.dstack([g,g,g,al]); out.append(np.roll(q,round(f/F*S),0) if flow else q)
    return np.vstack(out)
img(air(32,32,False),'blocks/water_still_grey'); img(air(64,32,True),'blocks/water_flow_grey')
# ---------- warna rumput & daun alami ----------
v,u=np.mgrid[:256,:256]/255.
def peta(dingin,panasbasah,panaskering):   # kiri atas panas+basah, kiri bawah panas+kering, kanan dingin
    a=np.array(panasbasah,float);b=np.array(panaskering,float);c=np.array(dingin,float); pan=(1-v)[...,None]*a+v[...,None]*b; return pan*(1-u)[...,None]**1.2+c*(1-(1-u)[...,None]**1.2)
img(peta((112,164,128),(72,190,52),(184,172,78)),'colormap/grass'); img(peta((84,146,104),(38,160,28),(160,150,48)),'colormap/foliage')
# ---------- partikel bayangan ----------
img(np.full((8,8,4),255),'particle/tanoa_putih'); S=4; im=Image.new('L',(160*S,32*S)); d=ImageDraw.Draw(im)
def q(n,*c): d.rectangle([(n*32+c[0])*S,c[1]*S,(n*32+c[2])*S-1,c[3]*S-1],fill=255)
for n in(0,1):   # orang: kepala di atas
    q(n,11,0,21,8); q(n,11,8,21,20); q(n,6,8,10.4,20); q(n,21.6,8,26,20)
    if n: d.polygon([(a*S+n*32*S,b*S) for a,b in((11,20),(16,20),(11,32),(6.5,32))],fill=255); d.polygon([(a*S+n*32*S,b*S) for a,b in((16,20),(21,20),(25.5,32),(21,32))],fill=255)
    else: q(n,11,20,15.7,32); q(n,16.3,20,21,32)
for n in(2,3):   # kaki empat
    q(n,4,6,24,19); q(n,22,0,31,10)
    for i,a in enumerate((5,9,17,21)): o=(1.6 if i%2 else -1.6)*(n==3); d.polygon([(p*S+n*32*S,b*S) for p,b in((a,19),(a+3,19),(a+3+o,32),(a+o,32))],fill=255)
d.ellipse([(4*32+2)*S,2*S,(5*32-2)*S,30*S],fill=255); al=np.asarray(im.resize((160,32),Image.BOX)); img(np.dstack([np.full((32,160,3),255),al]),'particle/tanoa_siluet')
def part(n,tex,bb,life,comp,a): W(f'{R}/particles/{n}.json',{'format_version':'1.10.0','particle_effect':{'description':{'identifier':'tanoa:'+n,'basic_render_parameters':{'material':'particles_blend','texture':'textures/particle/'+tex}},
 'components':{'minecraft:emitter_rate_instant':{'num_particles':1},'minecraft:emitter_lifetime_once':{'active_time':.05},**comp,'minecraft:particle_lifetime_expression':{'max_lifetime':life},
 'minecraft:particle_appearance_billboard':{'size':['variable.w','variable.l'],'facing_camera_mode':'emitter_transform_xz','uv':bb},'minecraft:particle_appearance_tinting':{'color':[.02,.03,.07,a]}}}})
part('bayang_tanah','tanoa_putih',{'texture_width':8,'texture_height':8,'uv':[0,0],'uv_size':[8,8]},'variable.u',{'minecraft:emitter_shape_point':{},'minecraft:particle_initial_speed':0},
 'variable.a * math.clamp(variable.particle_age / variable.f, 0, 1) * math.clamp((variable.particle_lifetime - variable.particle_age) / variable.f, 0, 1)')
part('bayang_mob','tanoa_siluet',{'texture_width':160,'texture_height':32,'uv':['variable.n * 32',0],'uv_size':[32,32]},.2,{'minecraft:emitter_shape_point':{'direction':['variable.dx',0,'variable.dz']},'minecraft:particle_initial_speed':'variable.v','minecraft:particle_motion_dynamic':{},'minecraft:particle_initial_spin':{'rotation':'variable.r'}},
 'variable.a * (1 - math.abs(variable.particle_age / variable.particle_lifetime * 2 - 1))')
# ---------- bioma: air, langit, kabut ----------
SKY={'default':('#5C9DEB','#BFD9EE'),'tropis':('#4A9CEB','#BCE0EC'),'gurun':('#6FA4DE','#E6D5B4'),'dingin':('#7FAEE6','#D3E1EE'),'rawa':('#7E9C98','#A9BAA0'),'jamur':('#8D86D0','#CDB9D8'),'pucat':('#9AA6B2','#BEC5CA')}
GR={'warmish':'tropis','hot':'gurun','desert':'gurun','mesa':'gurun','swampland':'rawa','mangrove_swamp':'rawa','mushroom_island':'jamur','pale_garden':'pucat','ice_caves':'dingin','ice_plains_spikes':'dingin'}
AIR={'warm_ocean':'#1EC6D2','deep_warm_ocean':'#16A6C8','lukewarm_ocean':'#22B4D4','deep_lukewarm_ocean':'#1890C0','beach':'#2CB8CE','jungle':'#24AEB4','bamboo_jungle':'#24AEB4','lush_caves':'#2CBCB8','desert':'#30B4AA'}
fogs={}
for f in glob.glob(V+'/fogs/*.json'): j=json.load(open(f)); fogs[j['minecraft:fog_settings']['description']['identifier']]=j
for f in sorted(glob.glob(V+'/biomes/*.json')):
    j=json.load(open(f)); c=j['minecraft:client_biome']['components']; b=os.path.basename(f).split('.')[0]; a=c.get('minecraft:atmosphere_identifier',{}).get('atmosphere_identifier','minecraft:default_atmospherics').replace('minecraft:','').replace('_atmospherics','')
    if a in('hell','crimson_forest','warped_forest','soulsand_valley','basalt_deltas','end') or j['format_version'].startswith('1.26.') and j['format_version']!='1.26.0' or 'minecraft:fog_appearance' not in c: continue
    g=GR.get(a,'dingin' if 'cold' in json.dumps(c.get('minecraft:color_grading_identifier',{})) else 'default'); s,k=SKY[g]; w=c['minecraft:water_appearance']; w['surface_color']=AIR.get(b,w['surface_color']); w['surface_opacity']=.72 if g!='rawa' else .85; c['minecraft:sky_color']={'sky_color':s}
    fj=json.loads(json.dumps(fogs[c['minecraft:fog_appearance']['fog_identifier']])); q_=fj['minecraft:fog_settings']; q_['description']['identifier']='tanoanv:fog_'+b; D=q_.setdefault('distance',{})
    D['air']={'fog_start':.62 if g!='rawa' else .35,'fog_end':1.0,'fog_color':k,'render_distance_type':'render'}
    if b in AIR: D['water']['fog_color']=AIR[b]; D['water'].get('transition_fog',{}).get('init_fog',{}).update(fog_color=AIR[b])
    c['minecraft:fog_appearance']['fog_identifier']='tanoanv:fog_'+b; W(f'{R}/fogs/{b}.json',fj); W(f'{R}/biomes/{b}.client_biome.json',j)
# ---------- manifest & kemas ----------
U=dict(rp='0c5f7d1e-2b94-4e6a-9f38-61d7a4c2e801',rm='7ae13c92-50d8-4b7f-8c16-d3f92b605e02',bp='b94d2e70-6f1a-4c35-a7e9-18c05bd3f403',bd='2f60b8a5-c3e7-4d19-95b2-e47a1d8c6004',bs='e1785c3b-9a42-4f06-b8d4-5c2e70f91a05'); ver=[1,0,0]; eng=[1,26,0]
hd=lambda n,d,u:{'name':n,'description':d,'uuid':u,'version':ver,'min_engine_version':eng}
W(f'{R}/manifest.json',{'format_version':2,'header':hd('Tanoa Non-Vibrant [RP]','Langit, air, dan kabut. Mode grafis biasa, tanpa Vibrant Visuals, tanpa MBLoader.',U['rp']),'modules':[{'type':'resources','uuid':U['rm'],'version':ver}]})
W(f'{B}/manifest.json',{'format_version':2,'header':hd('Tanoa Non-Vibrant [BP]','Mesin bayangan matahari. Atur: /tanoa:bayangan mati|ringan|sedang|tinggi',U['bp']),'modules':[{'type':'data','uuid':U['bd'],'version':ver},{'type':'script','language':'javascript','entry':'scripts/main.js','uuid':U['bs'],'version':ver}],'dependencies':[{'module_name':'@minecraft/server','version':'2.5.0'},{'uuid':U['rp'],'version':ver}]})
for p in(R,B): shutil.copy(f'{H}/pack_icon.png' if os.path.exists(f'{H}/pack_icon.png') else f'{H}/../tanoa/pack_icon.png',p+'/pack_icon.png')
O=f'{H}/../../dist/Tanoa_NonVibrant_1.26.mcaddon'
with zipfile.ZipFile(O,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for p in(B,R):
        for r_,_,fs in sorted(os.walk(p)):
            for f in sorted(fs): z.write(f'{r_}/{f}',os.path.relpath(f'{r_}/{f}',A))
print(os.path.getsize(O)//1024,'KB |',len(os.listdir(R+'/biomes')),'bioma')
