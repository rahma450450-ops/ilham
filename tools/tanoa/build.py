"""Bangun shader Tanoa Vibrant (resource pack Vibrant Visuals) -> addon/Tanoa_RP dan dist/Tanoa_Vibrant_1.26.mcpack
Pakai: python3 build.py <folder resource_pack dari Mojang/bedrock-samples>"""
import json,os,sys,glob,shutil,zipfile,colorsys
import numpy as np
from PIL import Image
V=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__)); R=f'{H}/../../addon/Tanoa_RP'; N='tanoa:'
icon=open(f'{H}/pack_icon.png','rb').read() if os.path.exists(f'{H}/pack_icon.png') else None
shutil.rmtree(R,ignore_errors=True)
def W(p,j):
    p=f'{R}/{p}'; os.makedirs(os.path.dirname(p),exist_ok=True); json.dump(j,open(p,'w'),indent=1)
K=lambda d:{f'{k:.4f}':v for k,v in d.items()}      # 0=siang .25=senja .5=tengah malam .75=fajar
Z=lambda v:{'0.0':v,'1.0':v}      # nilai tetap, ditulis dengan pola berkas Mojang
# ---------- cahaya matahari/bulan + bayangan ----------
OFF=22.0   # bayangan tetap miring di siang hari; harus sama di semua berkas
SUN=K({0:115,.06:115,.2:45,.26:12,.282:1,.2915:.01,.292:0,.709:0,.719:1,.74:12,.8:45,.94:115,1:115})
SUNC={0:[255,236,212],.14:[255,208,146],.2:[255,170,92],.245:[255,122,44],.28:[255,104,72],.5:[255,104,72],.72:[255,112,96],.755:[255,138,70],.8:[255,184,112],.86:[255,214,160],1:[255,236,212]}
def light(name,tint=(1,1,1),sun=1,moon=(132,168,255),mi=.85,sky=1,amb=([200,214,255],.03)):
    c={k:[min(255,round(a*b)) for a,b in zip(v,tint)] for k,v in SUNC.items()}
    W(f'lighting/{"global" if name=="default" else name}.json',{'format_version':'1.21.80','minecraft:lighting_settings':{'description':{'identifier':N+name+'_lighting'},
     'directional_lights':{'orbital':{'sun':{'illuminance':{k:round(v*sun,3) for k,v in SUN.items()},'color':K(c)},
      'moon':{'illuminance':K({0:0,.2:0,.24:round(mi*.3,3),.3:mi,.7:mi,.735:round(mi*.3,3),.75:0,1:0}),'color':Z(list(moon))},'orbital_offset_degrees':OFF},
      'flash':{'illuminance':10.0,'color':[228,93,255]}},
     'emissive':{'desaturation':0.0},'ambient':{'color':amb[0],'illuminance':amb[1]},'sky':{'intensity':round(.8*sky,3)}}})
def flat(name,c,amb,ill,lux=100.0):   # Nether & End: cahaya tetap
    W(f'lighting/{name}.json',{'format_version':'1.21.80','minecraft:lighting_settings':{'description':{'identifier':N+name+'_lighting'},
     'directional_lights':{'orbital':{'sun':{'illuminance':Z(lux),'color':Z(c)},'moon':{'illuminance':Z(lux),'color':Z(c)},'orbital_offset_degrees':OFF},'flash':{'illuminance':12.0,'color':[214,110,255]}},
     'emissive':{'desaturation':0.0},'ambient':{'color':amb,'illuminance':ill},'sky':{'intensity':1.0}}})
light('default'); light('tropis',(1,.99,.94)); light('gurun',(1,.97,.88),1.15); light('dingin',(.95,1,1.08),moon=(150,186,255),mi=1.0)
light('rawa',(.96,1,.86),.75,(140,190,200),.7); light('jamur',(1,.93,1.04),.9,(190,150,255)); light('pucat',(.93,.97,1),.6,(170,180,200),.6); light('hutan',(1,1,.92),.95)
flat('nether',[255,176,128],[255,196,160],.5); flat('crimson',[255,142,120],[255,170,150],.5); flat('warped',[150,240,230],[170,240,235],.5)
flat('soulsand',[160,214,255],[176,216,255],.5); flat('basalt',[222,216,236],[225,220,240],.5); flat('end',[222,200,255],[206,184,255],.14)
# ---------- langit ----------
def sky(name,zd,hd,zn=(14,20,46),hn=(50,78,136),sunset=(255,142,84),pink=(232,120,168),ray=1,mie=1):
    z={0:zd,.18:zd,.25:[round(a*.45+b*.55) for a,b in zip(zd,zn)],.33:zn,.66:zn,.75:[round(a*.5+b*.5) for a,b in zip(zd,zn)],.82:zd,1:zd}
    h={0:hd,.165:hd,.215:[255,196,136],.245:sunset,.275:pink,.33:[96,84,160],.4:hn,.61:hn,.67:[104,92,168],.715:pink,.75:sunset,.79:[255,206,156],.835:hd,1:hd}
    W(f'atmospherics/{"atmospherics" if name=="default" else name}.json',{'format_version':'1.21.40','minecraft:atmosphere_settings':{'description':{'identifier':N+name+'_atmospherics'},
     'horizon_blend_stops':{'min':0.0,'start':K({0:.8,.25:.5,.3:.3,.75:.3,.827:.5,1:.8}),'mie_start':K({0:.5,.1:.5,.2:1,.8:1,.9:.5,1:.5}),'max':.25},
     'rayleigh_strength':K({0:10*ray,.139:10*ray,.25:5*ray,.33:5*ray,.64:5*ray,.717:5*ray,.929:10*ray,1:10*ray}),
     'sun_mie_strength':K({0:round(.05*mie,3),.17:round(.1*mie,3),.25:round(1.1*mie,3),.33:0,.66:0,.75:round(1.1*mie,3),.83:round(.1*mie,3),1:round(.05*mie,3)}),
     'moon_mie_strength':K({0:0,.3:0,.38:.05,.62:.05,.7:0,1:0}),
     'sun_glare_shape':K({0:.02,.17:.03,.25:.08,.33:0,.66:0,.75:.07,.83:.03,1:.02}),
     'sky_zenith_color':K({k:list(v) for k,v in z.items()}),'sky_horizon_color':K({k:list(v) for k,v in h.items()})}})
def skyflat(name,z,h,ray,start=.8,mx=1.0):
    W(f'atmospherics/{name}.json',{'format_version':'1.21.40','minecraft:atmosphere_settings':{'description':{'identifier':N+name+'_atmospherics'},'horizon_blend_stops':{'min':0.0,'start':start,'mie_start':.5,'max':mx},
     'rayleigh_strength':Z(ray),'sun_mie_strength':Z(0.0),'moon_mie_strength':Z(0.0),'sun_glare_shape':Z(0.0),'sky_zenith_color':Z(z),'sky_horizon_color':Z(h)}})
sky('default',(66,122,198),(172,204,230)); sky('tropis',(48,126,206),(168,216,232),sunset=(255,150,76)); sky('gurun',(82,128,186),(222,206,178),sunset=(255,134,62),ray=.85)
sky('dingin',(92,138,198),(200,216,234),pink=(206,134,196)); sky('rawa',(98,128,124),(170,186,156),hn=(52,78,86),sunset=(236,156,88),ray=.8)
sky('jamur',(118,112,186),(214,186,218),hn=(88,66,132)); sky('pucat',(132,142,154),(186,192,198),zn=(22,26,36),hn=(66,74,92),sunset=(208,172,156),pink=(168,148,168),ray=.7,mie=.5); sky('hutan',(64,120,178),(172,204,206))
skyflat('nether',[56,10,6],[72,16,8],.15); skyflat('crimson',[58,6,10],[72,8,14],.15); skyflat('warped',[16,30,34],[20,44,48],.15); skyflat('soulsand',[14,34,42],[22,54,62],.15); skyflat('basalt',[74,68,84],[92,86,104],.15)
skyflat('end',[30,18,54],[6,3,16],50.0,1.0,.25)
# ---------- warna akhir ----------
def grade(name,sat=1.16,con=1.18,gain=(1,1,1)):
    W(f'color_grading/{"color_grading" if name=="default" else name}.json',{'format_version':'1.21.90','minecraft:color_grading_settings':{'description':{'identifier':N+name+'_color_grading'},
     'color_grading':{'midtones':{'contrast':[con]*3,'gain':list(gain),'gamma':[2.2]*3,'offset':[0.0]*3,'saturation':[sat]*3},'temperature':{'enabled':True,'temperature':6500,'type':'color_temperature'}},'tone_mapping':{'operator':'generic'}}})
grade('default'); grade('tropis',1.19,1.18,(1.02,1.01,.97)); grade('gurun',1.13,1.19,(1.05,1.0,.93)); grade('dingin',1.11,1.18,(.96,1.0,1.05)); grade('sejuk',1.15,1.18,(.985,1.0,1.025)); grade('rawa',1.1,1.17,(.98,1.03,.94))
grade('jamur',1.15,1.18,(1.04,.97,1.04)); grade('pucat',.82,1.15,(.98,1.0,1.03)); grade('hutan',1.17,1.18,(.99,1.02,.96)); grade('nether',1.15,1.18,(1.03,1.0,.97)); grade('end',1.15,1.18,(1.0,.97,1.06))
# ---------- air ----------
def water(name,chl=0.0,cdom=0.0,sed=0.0,mix=.5,depth=1.0,freq=.9,root='',octv=12,on=True):
    w={'enabled':on,'depth':depth,'direction_increment':80.0,'frequency':freq,'frequency_scaling':1.2,'mix':.2,'octaves':octv,'pull':.38,'shape':1.5,'speed':1.8,'speed_scaling':1.03}
    W(f'{root}water/{"water" if name=="default" else name}.json',{'format_version':'1.26.0','minecraft:water_settings':{'description':{'identifier':N+name+'_water'},
     'particle_concentrations':{'chlorophyll':chl,'suspended_sediment':sed,'cdom':cdom},'waves':w,'caustics':{'enabled':on,'frame_length':.07,'power':2,'scale':.5},'biome_water_color_contribution':mix}})
def waters(**k):
    water('default',.05,0,0,.5,.9,.95,**k); water('tropis',.2,0,0,.65,1.0,.8,**k); water('laut',.03,0,0,.5,1.4,.6,**k); water('rawa',1.4,1.8,.4,.4,.5,1.1,**k); water('dingin',0,0,0,.4,1.0,.8,**k)
waters(); waters(root='subpacks/ultra/',octv=28); waters(root='subpacks/ringan/',octv=4,on=False)
# ---------- per bioma: salin setelan asli, ganti hanya tampilan ----------
AT={'default':'default','warmish':'tropis','hot':'gurun','desert':'gurun','mesa':'gurun','swampland':'rawa','mangrove_swamp':'rawa','mushroom_island':'jamur','pale_garden':'pucat','roofed_forest':'hutan','ice_caves':'dingin','ice_plains_spikes':'dingin','hell':'nether','crimson_forest':'crimson','warped_forest':'warped','soulsand_valley':'soulsand','basalt_deltas':'basalt','end':'end'}
COLD={'cold':'dingin','coolish':'sejuk','lush_caves':'tropis'}
TROP={'warm_ocean':'#12D6D2','deep_warm_ocean':'#0CB4D2','lukewarm_ocean':'#16C2DC','deep_lukewarm_ocean':'#0E9CCB','beach':'#1ECBD6','jungle':'#18C4BE','bamboo_jungle':'#18C4BE','jungle_hills':'#18BECA','bamboo_jungle_hills':'#18BECA','jungle_mutated':'#18BECA','jungle_edge':'#1CB6DC','jungle_edge_mutated':'#1CB6DC','lush_caves':'#22CFC4','desert':'#22C2B4','desert_mutated':'#22C2B4'}
def vivid(h):
    r,g,b=[int(h[i:i+2],16)/255 for i in(1,3,5)]; q=colorsys.rgb_to_hsv(r,g,b); r,g,b=colorsys.hsv_to_rgb(q[0],min(1,q[1]*1.12),min(1,q[2]*1.1+.04)); return '#%02X%02X%02X'%tuple(round(x*255) for x in(r,g,b))
# kabut volumetrik: [kepadatan, hamburan, arah]; makin padat makin jelas berkas cahayanya
VOL={'default':(.05,.03,.65),'tropis':(.05,.045,.6),'gurun':(.05,.02,.75),'dingin':(.05,.028,.7),'sejuk':(.05,.035,.65),'rawa':(.06,.07,.4),'jamur':(.05,.05,.5),'pucat':(.06,.07,.35),'hutan':(.05,.06,.55)}
fogsrc={}
for f in glob.glob(V+'/fogs/*.json'): j=json.load(open(f)); fogsrc[j['minecraft:fog_settings']['description']['identifier']]=j
for f in sorted(glob.glob(V+'/biomes/*.json')):
    j=json.load(open(f)); c=j['minecraft:client_biome']['components']; b=os.path.basename(f).split('.')[0]; g=lambda k,i:c.get('minecraft:'+k,{}).get(i,'').replace('minecraft:','')
    a=AT[g('atmosphere_identifier','atmosphere_identifier').replace('_atmospherics','') or 'default']; cg=g('color_grading_identifier','color_grading_identifier').replace('_color_grading','') or 'default'; over=a not in('nether','crimson','warped','soulsand','basalt','end')
    l=a; q=a if a in('gurun','rawa','jamur','pucat','hutan','dingin','tropis','end') else('nether' if not over else COLD.get(cg,'default'))
    if over and a=='default' and cg=='cold': a=l='dingin'
    wc=TROP.get(b) or vivid(c['minecraft:water_appearance']['surface_color']); 
    wt='rawa' if a=='rawa' else 'tropis' if b in TROP else 'dingin' if q=='dingin' else 'laut' if 'ocean' in b else 'default'
    if over: c['minecraft:water_appearance']['surface_color']=wc
    c['minecraft:atmosphere_identifier']={'atmosphere_identifier':N+a+'_atmospherics'}; c['minecraft:lighting_identifier']={'lighting_identifier':N+l+'_lighting'}
    c['minecraft:color_grading_identifier']={'color_grading_identifier':N+q+'_color_grading'}; c['minecraft:water_identifier']={'water_identifier':N+wt+'_water'}
    if over and 'minecraft:fog_appearance' in c:
        src=json.loads(json.dumps(fogsrc[c['minecraft:fog_appearance']['fog_identifier']])); s=src['minecraft:fog_settings']; s['description']['identifier']=N+'fog_'+b; w=s.get('distance',{}).get('water')
        if w and wt!='rawa':
            w['fog_color']=wc
            if 'transition_fog' in w: w['transition_fog']['init_fog']['fog_color']=wc
        c['minecraft:fog_appearance']['fog_identifier']=N+'fog_'+b; s.pop('volumetric',None); W(f'subpacks/ringan/fogs/{b}.json',src)
        for root,m in(('',1),('subpacks/ultra/',1.5)):
            d,sc,hg=VOL[q if q in VOL else 'default']; src['format_version']='1.21.90'; s['volumetric']={'density':{'air':{'max_density':round(d*m,4),'zero_density_height':320.0,'max_density_height':320.0}},'media_coefficients':{'air':{'scattering':[round(sc*t,4) for t in(1,.98,.94)],'absorption':[0.0,0.0,0.0]}},'henyey_greenstein_g':{'air':{'henyey_greenstein_g':hg}}}
            W(f'{root}fogs/{b}.json',src)
    W(f'biomes/{b}.client_biome.json',j)
# ---------- bayangan & lampu berwarna ----------
S=lambda s:{'format_version':'1.21.80','minecraft:shadow_settings':{'shadow_style':s,'texel_size':16}}
W('shadows/global.json',S('soft_shadows')); W('subpacks/seimbang/shadows/global.json',S('soft_shadows')); W('subpacks/kotak/shadows/global.json',S('blocky_shadows'))
P={'#FFB45A':'torch lantern candle','#FF3A24':'redstone_torch','#4FE3FF':'soul_torch soul_lantern','#8CF0A0':'copper_torch copper_lantern','#FFF0FF':'end_rod'}
T={'#FF7A2A':'lava flowing_lava campfire magma fire lit_furnace lit_blast_furnace lit_smoker shroomlight','#FFC066':'glowstone lit_redstone_lamp lit_pumpkin ochre_froglight','#4FE3FF':'sea_lantern soul_campfire soul_fire beacon conduit','#A35CFF':'portal crying_obsidian respawn_anchor pearlescent_froglight amethyst_cluster','#7CFF9A':'verdant_froglight glow_lichen','#FFAE48':'cave_vines_body_with_berries cave_vines_head_with_berries'}
known={x['name'] for x in json.load(open(V+'/../metadata/vanilladata_modules/mojang-blocks.json'))['data_items']}; ll={}
for t,D in(('point_light',P),('static_light',T)):
    for col,names in D.items():
        for n in names.split():
            assert 'minecraft:'+n in known,n
            ll['minecraft:'+n]={'light_color':col,'light_type':t}
W('local_lighting/local_lighting.json',{'format_version':'1.21.120','minecraft:local_light_settings':ll})
# ---------- tekstur langit (dibuat dari nol) ----------
E=f'{R}/textures/environment'; os.makedirs(E); rng=np.random.default_rng(7)
def noise(n,p,sx=1,sy=1,seed=0,lo=1):   # derau yang menyambung di tepi
    r=np.random.default_rng(seed); f=np.fft.fft2(r.standard_normal((n,n))); k=np.hypot(np.fft.fftfreq(n)[:,None]*n*sy,np.fft.fftfreq(n)[None]*n*sx); k[0,0]=1; a=np.real(np.fft.ifft2(f*np.maximum(k,lo)**-p*(k>=lo*.5))); a-=a.mean(); return a/a.std()
save=lambda a,n:Image.fromarray(np.clip(a,0,255).astype('uint8')).save(f'{E}/{n}.png')
y,x=np.mgrid[:128,:128]-63.5; r=np.hypot(x,y); ed=np.clip(18.5-r,0,1); core=np.clip(1-r/18,0,1)**.5
c=np.stack([np.full_like(r,255),214+41*core,120+120*core],2); halo=np.exp(-np.maximum(r-16,0)/7)*.35*np.clip((62-r)/20,0,1)
save(np.dstack([c,255*np.maximum(ed,halo)]),'sun_vv')
g=np.exp(-np.maximum(r-16,0)/11)*.6*np.clip((63-r)/24,0,1); col=c*ed[...,None]+np.array([255,176,84])*(g*(1-ed))[...,None]; save(np.dstack([col,np.full_like(r,255)]),'sun')
M=np.zeros((256,512,3)); n=noise(128,1.5,seed=3); cr=np.zeros_like(r)
for _ in range(26):
    px,py=rng.uniform(-17,17,2); q=rng.uniform(1.2,4.2); d=np.hypot(x-px,y-py)/q; cr+=np.where(d<1,-.09,0)+np.exp(-((d-1.05)/.22)**2)*.05
rad=20; nz=np.sqrt(np.clip(1-(r/rad)**2,0,1)); alb=np.clip(.8+.13*np.where(n>.3,-1,.4)+cr,.3,1.1); disc=np.clip(rad-r+.5,0,1)
for i in range(8):
    t=i/8*2*np.pi; lit=np.clip((-x/rad*np.sin(t)+nz*np.cos(t))*3.2+.12,0,1) if i else np.ones_like(r); fr=(1+np.cos(t))/2
    v=(np.array([232,238,255])*(alb*(.035+.965*lit)*disc)[...,None]+np.array([70,96,170])*(np.exp(-np.maximum(r-rad,0)/9)*.42*fr*(1-disc)*np.clip((62-r)/24,0,1))[...,None])
    M[(i//4)*128:(i//4)*128+128,(i%4)*128:(i%4)*128+128]=v
save(M,'moon_phases')
n=noise(256,1.9,1,1.3,seed=11,lo=9)+.2*noise(256,1.2,seed=12,lo=9); m=n>np.quantile(n,.76); nb=sum(np.roll(m,s,(0,1)) for s in((1,0),(-1,0),(0,1),(0,-1))); m=np.where(nb<=1,False,np.where(nb>=3,True,m)); save(np.dstack([np.full((256,256,3),255),m*255]),'clouds')
n1,n2,n3=[noise(256,1.5,seed=s) for s in(21,22,23)]; n1,n2=np.tanh(n1*.8),np.tanh(n2*.8); e=np.stack([66+40*n1+14*n2,40+16*n1+10*n2,104+42*n1-22*n2],2)*.8; st=rng.random((256,256)); e=np.where((st>.9965)[...,None],rng.uniform(150,255,(256,256,1))*np.array([1,.94,1]),e); save(e,'end_sky')
# ---------- manifest ----------
D='Shader vibrant: bayangan asli, air berombak, berkas cahaya, lampu berwarna. Nyalakan: Pengaturan > Video > Mode Grafis > Vibrant Visuals'
W('manifest.json',{'format_version':2,'header':{'name':'Tanoa Vibrant v1.0','description':D,'uuid':'5b0f3a52-9c1e-4d7a-8a64-2f7e51c0d931','version':[1,0,0],'min_engine_version':[1,26,0]},
 'modules':[{'type':'resources','uuid':'d2a9c7e4-31b6-4f0d-b5c8-7e1a94f6023b','version':[1,0,0]}],'capabilities':['pbr'],
 'subpacks':[{'folder_name':f,'name':n,'memory_tier':0} for f,n in(('ultra','Ultra (HP gahar / PC)'),('ringan','Ringan (anti lag)'),('kotak','Bayangan Kotak'),('seimbang','Seimbang (disarankan)'))]})
if icon: open(f'{R}/pack_icon.png','wb').write(icon)
O=f'{H}/../../dist/Tanoa_Vibrant_1.26.mcpack'
with zipfile.ZipFile(O,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for r_,_,fs in sorted(os.walk(R)):
        for f in sorted(fs): z.write(f'{r_}/{f}',os.path.relpath(f'{r_}/{f}',R))
print(os.path.getsize(O)//1024,'KB',sum(len(f) for _,_,f in os.walk(R)),'berkas')
