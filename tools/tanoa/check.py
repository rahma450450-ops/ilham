"""Periksa Tanoa_Vibrant_1.26.mcpack terhadap batas nilai & skema resmi. Pakai: python3 check.py <folder resource_pack Mojang>"""
import json,zipfile,re,sys,io,glob,os
from PIL import Image
V=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__)); z=zipfile.ZipFile(f'{H}/../../dist/Tanoa_Vibrant_1.26.mcpack'); bad=[]; B=lambda *a:bad.append(a)
J={n:json.loads(z.read(n)) for n in z.namelist() if n.endswith('.json')}; man=J['manifest.json']
def num(n,k,v,a,b):
    for t,x in(v.items() if isinstance(v,dict) else[(0,v)]):
        if not 0<=float(t)<=1: B(n,k,'waktu',t)
        for y in(x if isinstance(x,list) else[x]):
            if isinstance(y,str): re.fullmatch('#[0-9A-Fa-f]{6}',y) or B(n,k,y)
            elif not a<=y<=b: B(n,k,y)
def keys(n,o,ok):
    for k in set(o)-set(ok.split()): B(n,'kunci tak dikenal',k)
RNG={'chlorophyll':(0,10),'cdom':(0,15),'suspended_sediment':(0,300),'depth':(0,3),'direction_increment':(0,360),'frequency':(.01,3),'frequency_scaling':(0,2),'mix':(0,1),'octaves':(1,30),'pull':(-1,1),'shape':(1,10),'speed':(.01,10),'speed_scaling':(0,2),'frame_length':(.01,5),'power':(1,6),'scale':(.1,5)}
ids={'':{}}; 
for s in man['subpacks']: ids[s['folder_name']]={}; any(n.startswith(f"subpacks/{s['folder_name']}/") for n in J) or B('subpack kosong',s)
same={}
for n,j in J.items():
    m=re.match(r'(?:subpacks/(\w+)/)?(\w+)/',n); 
    if not m: continue
    sp,d=m[1] or '',m[2]; r=[v for k,v in j.items() if k.startswith('minecraft:')][0]
    if d in('lighting','atmospherics','color_grading','water','fogs'):
        i=r['description']['identifier']; (sp,d,i) in same and B('ganda',i); same[sp,d,i]=n
    if d=='lighting':
        keys(n,r,'description directional_lights emissive ambient sky'); o=r['directional_lights']['orbital']; keys(n,o,'sun moon orbital_offset_degrees'); same.setdefault(('','off',o['orbital_offset_degrees']),n)
        for b in('sun','moon'): num(n,b,o[b]['illuminance'],0,2e5); num(n,b,o[b]['color'],0,255)
        num(n,'amb',r['ambient']['illuminance'],0,5); num(n,'amb',r['ambient']['color'],0,255); num(n,'sky',r['sky']['intensity'],.1,1)
    elif d=='atmospherics':
        keys(n,r,'description horizon_blend_stops rayleigh_strength sun_mie_strength moon_mie_strength sun_glare_shape sky_zenith_color sky_horizon_color'); keys(n,r['horizon_blend_stops'],'min start mie_start max')
        for k in r:
            if 'color' in k: num(n,k,r[k],0,255)
            elif k!='description' and k!='horizon_blend_stops': num(n,k,r[k],0,100)
    elif d=='color_grading':
        q=r['color_grading']['midtones']; [num(n,k,q[k],a,b) for k,a,b in(('contrast',0,4),('gain',0,10),('gamma',0,4),('offset',-1,1),('saturation',0,10))]; same.setdefault(('','op',r['tone_mapping']['operator']),n)
    elif d=='water':
        [num(n,k,v,*RNG[k]) for g in('particle_concentrations','waves','caustics') for k,v in r[g].items() if k!='enabled']; num(n,'mix',r['biome_water_color_contribution'],0,1); same.setdefault((sp,'kaustik',json.dumps([r['caustics'],r['waves']['enabled']])),n)
    elif d=='fogs' and 'volumetric' in r:
        v=r['volumetric']; num(n,'dens',v['density']['air']['max_density'],0,1); num(n,'scat',v['media_coefficients']['air']['scattering'],0,1); num(n,'g',v['henyey_greenstein_g']['air']['henyey_greenstein_g'],-1,1)
for t in('off','op','kaustik'):   # pilihan yang menurut dokumentasi harus seragam
    for sp in ids:
        c=[k for k in same if k[0]==sp and k[1]==t]; len(c)>1 and B('tidak seragam',t,sp,c)
has=lambda d,i:('',d,i) in same
for n,j in J.items():
    if not n.startswith('biomes/'): continue
    c=j['minecraft:client_biome']['components']; o=json.load(open(f'{V}/{n}'))['minecraft:client_biome']['components']
    for k,f,d in(('atmosphere','atmosphere_identifier','atmospherics'),('color_grading','color_grading_identifier','color_grading'),('lighting','lighting_identifier','lighting'),('water','water_identifier','water')):
        has(d,c[f'minecraft:{k}_identifier'][f]) or B(n,f,c[f'minecraft:{k}_identifier'][f])
    f=c.get('minecraft:fog_appearance',{}).get('fog_identifier'); f and f.startswith('tanoa') and not has('fogs',f) and B(n,f)
    for k in o:   # suara, musik, daun, rumput tidak boleh berubah
        if not re.search('identifier|fog_app|water_app',k) and c.get(k)!=o[k]: B(n,'berubah',k)
if len([n for n in J if n.startswith('biomes/')])!=len(glob.glob(V+'/biomes/*.json')): B('bioma kurang')
for(sp,d,i),n in same.items():
    if sp and d in('fogs','water') and not has(d,i): B('subpack tanpa induk',n)
for k,v in J['local_lighting/local_lighting.json']['minecraft:local_light_settings'].items(): num('lampu',k,v['light_color'],0,255)
for n in z.namelist():
    if n.endswith('.png'): im=Image.open(io.BytesIO(z.read(n))); print(n,im.size,im.mode)
Image.open(io.BytesIO(z.read('textures/environment/clouds.png'))).size==(256,256) or B('awan')
print(len(J),'JSON |',len([k for k in same if k[1] in('lighting','atmospherics','color_grading','water','fogs')]),'setelan | masalah:',bad or 'tidak ada'); sys.exit(bool(bad))
