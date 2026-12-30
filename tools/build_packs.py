"""Membuat semua JSON pack, tekstur blok, ikon, bahasa, resep, dan rig.js"""
import json,os,sys,math,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
sys.path.insert(0,os.path.dirname(__file__)); import rig
H=os.path.dirname(os.path.abspath(__file__)); RP=f'{H}/../addon/Excavator_RP'; BP=f'{H}/../addon/Excavator_BP'
VER=[1,0,0]
U=dict(rph='5a0c1c0e-7b1f-4f0a-9d53-2c1b8e6a7f01',rpm='c7b0a5a2-3a52-4a76-8a43-6f1de4a90b02',bph='e1f6d2b4-90c7-4c39-b0a5-15a7c3d28e03',bpd='0b9e4f7d-62a1-4be8-a2f6-d84c7e51fa04',bps='93d27c6a-1f58-4e02-8c7b-a60e5b3d9c05')
def W(p,o):
    os.makedirs(os.path.dirname(p),exist_ok=True)
    with open(p,'w',encoding='utf8') as f: f.write(o if isinstance(o,str) else json.dumps(o,indent=2,ensure_ascii=False))
DESC='Ekskavator realistis: gali, timbun, ratakan, bikin jalan aspal. Untuk Bedrock 1.26+'
W(f'{RP}/manifest.json',{"format_version":2,"header":{"name":"Ekskavator EX-200 [RP]","description":DESC,"uuid":U['rph'],"version":VER,"min_engine_version":[1,26,0]},"modules":[{"type":"resources","uuid":U['rpm'],"version":VER}],"capabilities":["pbr"]})
W(f'{BP}/manifest.json',{"format_version":2,"header":{"name":"Ekskavator EX-200 [BP]","description":DESC,"uuid":U['bph'],"version":VER,"min_engine_version":[1,26,0]},"modules":[{"type":"data","uuid":U['bpd'],"version":VER},{"type":"script","language":"javascript","entry":"scripts/main.js","uuid":U['bps'],"version":VER}],"dependencies":[{"uuid":U['rph'],"version":VER},{"module_name":"@minecraft/server","version":"2.5.0"},{"module_name":"@minecraft/server-ui","version":"2.0.0"}]})
# ================= entity (client) =================
P=lambda n:f"q.property('ilham:{n}')"
c=rig.CYL; L1,L2=rig.L1,rig.L2
def at(ax,ay,bx,by,ang,ox=0):
    return f"math.atan2(({bx})*math.sin({ang})+({by})*math.cos({ang})-({ay}),{ox}+({bx})*math.cos({ang})-({by})*math.sin({ang})-({ax}))"
W(f'{RP}/entity/excavator.entity.json',{"format_version":"1.10.0","minecraft:client_entity":{"description":{
 "identifier":"ilham:excavator","materials":{"default":"entity","glass":"entity_alphablend"},
 "textures":{"default":"textures/entity/excavator"},"geometry":{"default":"geometry.ilham.excavator"},
 "scripts":{"should_update_bones_and_effects_offscreen":True,
  "initialize":[f"v.head={P('heading')};",f"v.cab={P('cab')};",f"v.b={P('boom')};",f"v.s={P('stick')};",f"v.k={P('bucket')};","v.tilt=0;","v.load=0;","v.tl=0;","v.tr=0;","v.shake=0;"],
  "pre_animation":["v.dt=math.min(q.delta_time,0.1);","v.f=1-math.exp(-11*v.dt);",
   f"v.head=math.lerprotate(v.head,{P('heading')},v.f);",f"v.cab=math.lerprotate(v.cab,{P('cab')},v.f);",
   f"v.b=math.lerp(v.b,{P('boom')},v.f);",f"v.s=math.lerp(v.s,{P('stick')},v.f);",f"v.k=math.lerp(v.k,{P('bucket')},v.f);",
   f"v.tilt=math.lerp(v.tilt,{P('tilt')},v.f*0.6);",f"v.load=math.lerp(v.load,{P('load')},v.f*0.6);",
   f"v.tl=math.mod(v.tl+{P('vl')}*320*v.dt,48);",f"v.tr=math.mod(v.tr+{P('vr')}*320*v.dt,48);",
   f"v.shake={P('engine')}>0?math.sin(q.life_time*2600)*0.035*{P('engine')}:0;",
   "v.a1="+at(*c['boom'][0],*c['boom'][1],'v.b')+";","v.a2="+at(*c['stick'][0],*c['stick'][1],'v.s',L1)+";","v.a3="+at(*c['bucket'][0],*c['bucket'][1],'v.k',L2)+";"],
  "animate":["pose","engine_ctrl","hyd_ctrl","track_ctrl","smoke_ctrl"]},
 "animations":{"pose":"animation.ilham.excavator.pose","snd_start":"animation.ilham.excavator.snd_start","snd_stop":"animation.ilham.excavator.snd_stop","snd_idle":"animation.ilham.excavator.snd_idle","snd_work":"animation.ilham.excavator.snd_work","snd_hyd":"animation.ilham.excavator.snd_hyd","snd_track":"animation.ilham.excavator.snd_track","smoke":"animation.ilham.excavator.smoke",
  "engine_ctrl":"controller.animation.ilham.excavator.engine","hyd_ctrl":"controller.animation.ilham.excavator.hyd","track_ctrl":"controller.animation.ilham.excavator.track","smoke_ctrl":"controller.animation.ilham.excavator.smoke"},
 "sound_effects":{"start":"ilham.excavator.start","stop":"ilham.excavator.stop","idle":"ilham.excavator.idle","work":"ilham.excavator.work","hyd":"ilham.excavator.hydraulic","track":"ilham.excavator.track"},
 "particle_effects":{"smoke":"ilham:exhaust"},
 "render_controllers":["controller.render.ilham.excavator.body",{"controller.render.ilham.excavator.lamp_on":f"{P('engine')}>0"},{"controller.render.ilham.excavator.lamp_off":f"{P('engine')}<=0"},"controller.render.ilham.excavator.glass"],
 "spawn_egg":{"texture":"ilham_excavator"}}}})
bn={"root":{"position":[0,"v.shake",0]},
 "chassis":{"rotation":["-v.tilt","v.head-q.body_y_rotation",0]},"upper":{"rotation":[0,"v.cab-v.head",0]},
 "boom":{"rotation":["-v.b",0,0]},"stick":{"rotation":["-v.s",0,0]},"bucket":{"rotation":["-v.k",0,0]},
 "load":{"scale":["v.load>0.02?1:0","v.load>0.02?0.35+0.65*v.load:0","v.load>0.02?0.5+0.5*v.load:0"]},
 "boomcyl_barrel":{"rotation":["-v.a1",0,0]},"boomcyl_rod":{"rotation":["v.b-v.a1",0,0]},
 "stickcyl_barrel":{"rotation":["-v.a2",0,0]},"stickcyl_rod":{"rotation":["v.s-v.a2",0,0]},
 "bucketcyl_barrel":{"rotation":["-v.a3",0,0]},"bucketcyl_rod":{"rotation":["v.k-v.a3",0,0]},
 "beacon":{"rotation":[0,f"{P('engine')}>0?q.life_time*300:0",0]}}
for s,v in (('L','v.tl'),('R','v.tr')):
    bn[f'tr{s}_bot']={"position":[0,0,f"math.mod({v},4)"]}; bn[f'tr{s}_top']={"position":[0,0,f"-math.mod({v},4)"]}
    for p in('front','rear'): bn[f'tr{s}_{p}']={"rotation":[f"math.mod({v},4)*7.5",0,0]}
    for p in('idler','sprocket'): bn[f'{p}{s}']={"rotation":[f"{v}*7.5",0,0]}
def snd(e,L): return {"loop":True,"animation_length":L,"sound_effects":{"0.0":{"effect":e}}}
once=lambda e,L:{"loop":"hold_on_last_frame","animation_length":L,"sound_effects":{"0.0":{"effect":e}}}
A='animation.ilham.excavator.'
W(f'{RP}/animations/excavator.animation.json',{"format_version":"1.8.0","animations":{A+'pose':{"loop":True,"bones":bn},A+'snd_start':once('start',2.0),A+'snd_stop':once('stop',1.0),A+'snd_idle':snd('idle',2.0),A+'snd_work':snd('work',2.0),A+'snd_hyd':snd('hyd',1.0),A+'snd_track':snd('track',1.0),
 A+'smoke':{"loop":True,"animation_length":0.25,"particle_effects":{"0.0":{"effect":"smoke","locator":"exhaust"}}}}})
C='controller.animation.ilham.excavator.'; E=P('engine')
W(f'{RP}/animation_controllers/excavator.ac.json',{"format_version":"1.10.0","animation_controllers":{
 C+'engine':{"initial_state":"off","states":{"off":{"transitions":[{"start":f"{E}>0"}]},"start":{"animations":["snd_start"],"transitions":[{"stop":f"{E}<=0"},{"idle":"q.all_animations_finished"}]},
  "idle":{"animations":["snd_idle"],"transitions":[{"stop":f"{E}<=0"},{"work":f"{E}>1"}]},"work":{"animations":["snd_work"],"transitions":[{"stop":f"{E}<=0"},{"idle":f"{E}==1"}]},
  "stop":{"animations":["snd_stop"],"transitions":[{"off":"q.all_animations_finished"}]}}},
 C+'hyd':{"initial_state":"off","states":{"off":{"transitions":[{"on":P('hyd')}]},"on":{"animations":["snd_hyd"],"transitions":[{"off":"!"+P('hyd')}]}}},
 C+'track':{"initial_state":"off","states":{"off":{"transitions":[{"on":f"math.abs({P('vl')})+math.abs({P('vr')})>0.03"}]},"on":{"animations":["snd_track"],"transitions":[{"off":f"math.abs({P('vl')})+math.abs({P('vr')})<=0.03"}]}}},
 C+'smoke':{"initial_state":"off","states":{"off":{"transitions":[{"on":f"{E}>0"}]},"on":{"animations":["smoke"],"transitions":[{"off":f"{E}<=0"}]}}}}})
R='controller.render.ilham.excavator.'
base={"geometry":"Geometry.default","textures":["Texture.default"]}
solo=lambda keep:[{"*":False}]+[{k:True} for k in keep]
W(f'{RP}/render_controllers/excavator.rc.json',{"format_version":"1.8.0","render_controllers":{
 R+'body':{**base,"materials":[{"*":"Material.default"}],"part_visibility":[{"*":True},{"glass":False},{"lamps":False},{"beacon":False},{"load":"v.load>0.02"}]},
 R+'lamp_on':{**base,"materials":[{"*":"Material.default"}],"part_visibility":solo(['lamps','beacon']),"ignore_lighting":True},
 R+'lamp_off':{**base,"materials":[{"*":"Material.default"}],"part_visibility":solo(['lamps','beacon'])},
 R+'glass':{**base,"materials":[{"*":"Material.glass"}],"part_visibility":solo(['glass'])}}})
# ================= partikel =================
def particle(name,tex,tw,uv,comp): W(f'{RP}/particles/{name}.particle.json',{"format_version":"1.10.0","particle_effect":{"description":{"identifier":f"ilham:{name}","basic_render_parameters":{"material":"particles_blend" if name!='chunk' else "particles_alpha","texture":tex}},"components":comp}})
bb=lambda size,cam,tw,uv,uvs:{"minecraft:particle_appearance_billboard":{"size":size,"facing_camera_mode":cam,"uv":{"texture_width":tw,"texture_height":tw,"uv":uv,"uv_size":uvs}}}
puff='textures/particle/ilham_puff'
particle('exhaust',puff,0,0,{"minecraft:emitter_rate_instant":{"num_particles":1},"minecraft:emitter_lifetime_once":{"active_time":0.1},"minecraft:emitter_shape_point":{"direction":["math.random(-0.15,0.15)",1,"math.random(-0.15,0.15)"]},
 "minecraft:particle_initial_speed":"math.random(1.2,2.0)","minecraft:particle_initial_spin":{"rotation":"math.random(0,360)","rotation_rate":"math.random(-40,40)"},"minecraft:particle_lifetime_expression":{"max_lifetime":"math.random(0.9,1.6)"},"minecraft:particle_motion_dynamic":{"linear_drag_coefficient":1.1,"linear_acceleration":[0.3,0.35,0]},
 **bb(["0.14+0.5*v.particle_age/v.particle_lifetime"]*2,"rotate_xyz",64,[0,0],[64,64]),"minecraft:particle_appearance_tinting":{"color":[0.13,0.13,0.14,"0.42*(1-v.particle_age/v.particle_lifetime)"]}})
particle('dust',puff,0,0,{"minecraft:emitter_rate_instant":{"num_particles":9},"minecraft:emitter_lifetime_once":{"active_time":0.1},"minecraft:emitter_shape_sphere":{"radius":0.8,"direction":"outwards"},
 "minecraft:particle_initial_speed":"math.random(0.4,1.4)","minecraft:particle_initial_spin":{"rotation":"math.random(0,360)","rotation_rate":"math.random(-30,30)"},"minecraft:particle_lifetime_expression":{"max_lifetime":"math.random(0.7,1.5)"},"minecraft:particle_motion_dynamic":{"linear_drag_coefficient":2,"linear_acceleration":[0,0.2,0]},
 **bb(["0.3+0.7*v.particle_age/v.particle_lifetime"]*2,"rotate_xyz",64,[0,0],[64,64]),"minecraft:particle_appearance_tinting":{"color":["v.cr","v.cg","v.cb","0.38*(1-v.particle_age/v.particle_lifetime)"]},"minecraft:particle_appearance_lighting":{}})
particle('chunk','textures/particle/ilham_chunk',0,0,{"minecraft:emitter_rate_instant":{"num_particles":14},"minecraft:emitter_lifetime_once":{"active_time":0.1},"minecraft:emitter_shape_sphere":{"radius":0.6,"direction":"outwards"},
 "minecraft:particle_initial_speed":"math.random(1.5,3.5)","minecraft:particle_initial_spin":{"rotation":"math.random(0,360)","rotation_rate":"math.random(-300,300)"},"minecraft:particle_lifetime_expression":{"max_lifetime":"math.random(0.6,1.3)"},"minecraft:particle_motion_dynamic":{"linear_acceleration":[0,-12,0],"linear_drag_coefficient":0.4},
 "minecraft:particle_motion_collision":{"collision_drag":6,"coefficient_of_restitution":0.2,"collision_radius":0.05},**bb(["0.05+0.05*math.random(0,1)"]*2,"rotate_xyz",32,["math.floor(math.random(0,1.99))*16","math.floor(math.random(0,1.99))*16"],[16,16]),"minecraft:particle_appearance_tinting":{"color":["v.cr","v.cg","v.cb",1]},"minecraft:particle_appearance_lighting":{}})
for ax,cam in (('y','emitter_transform_xz'),('x','emitter_transform_yz'),('z','emitter_transform_xy')):
    particle('aim_'+ax,'textures/particle/ilham_aim',0,0,{"minecraft:emitter_rate_instant":{"num_particles":1},"minecraft:emitter_lifetime_once":{"active_time":0.1},"minecraft:emitter_shape_point":{},"minecraft:particle_initial_speed":0,"minecraft:particle_lifetime_expression":{"max_lifetime":0.16},**bb(["v.size","v.size"],cam,64,[0,0],[64,64]),"minecraft:particle_appearance_tinting":{"color":["v.cr","v.cg","v.cb",0.9]}})
os.makedirs(f'{RP}/textures/particle',exist_ok=True)
yy,xx=np.mgrid[:64,:64]; r=np.hypot(xx-31.5,yy-31.5)/32; rg=np.random.default_rng(3)
nz=sum(np.asarray(Image.fromarray(rg.random((k,k)).astype(np.float32)).resize((64,64),Image.BICUBIC))*w for k,w in((4,.5),(8,.3),(16,.2)))
a=np.clip((1-r)*1.7,0,1)*np.clip(nz*1.7-.25,0,1); im=np.dstack([np.full((64,64),255)]*3+[a*255]).astype('uint8'); Image.fromarray(im).save(f'{RP}/textures/particle/ilham_puff.png')
im=np.zeros((32,32,4),'uint8')
for k in range(4):
    y0,x0=k//2*16,k%2*16
    for y in range(16):
        for x in range(16):
            th=math.atan2(y-7.5,x-7.5); 
            if math.hypot(y-7.5,x-7.5)<5.2+1.6*math.sin(th*3+k)+.8*math.cos(th*5+k*2): v=int(170+rg.random()*60-6*(y-7)+3*(7-x)); im[y0+y,x0+x]=(min(v,255),)*3+(255,)
Image.fromarray(im).save(f'{RP}/textures/particle/ilham_chunk.png')
im=Image.new('RGBA',(64,64),(255,255,255,26)); d=ImageDraw.Draw(im)
for sx in (0,1):
    for sy in (0,1):
        X=lambda v:63-v if sx else v; Y=lambda v:63-v if sy else v
        d.rectangle([min(X(0),X(18)),min(Y(0),Y(4)),max(X(0),X(18)),max(Y(0),Y(4))],fill=(255,255,255,235)); d.rectangle([min(X(0),X(4)),min(Y(0),Y(18)),max(X(0),X(4)),max(Y(0),Y(18))],fill=(255,255,255,235))
im.save(f'{RP}/textures/particle/ilham_aim.png')
# ================= blok aspal =================
os.makedirs(f'{RP}/textures/blocks',exist_ok=True)
asp=Image.open(f'{H}/src_textures/acg_asphalt_015.jpg'); N=128
z=np.asarray(asp.resize((N,N),Image.LANCZOS),np.float32); z=(z-z.mean())*1.15+z.mean()*.62
Image.fromarray(np.clip(z,0,255).astype('uint8')).save(f'{RP}/textures/blocks/ilham_asphalt.png')
ro=np.asarray(Image.open(f'{H}/src_textures/acg_asphalt_015_rough.jpg').resize((N,N)),np.float32); Image.fromarray(np.dstack([ro*0,ro*0,np.clip(ro,150,255)]).astype('uint8')).save(f'{RP}/textures/blocks/ilham_asphalt_mer.png')
hh=z.mean(2); hh=(hh-hh.min())/(hh.max()-hh.min())*90+110; Image.fromarray(hh.astype('uint8'),'L').save(f'{RP}/textures/blocks/ilham_asphalt_height.png')
W(f'{RP}/textures/blocks/ilham_asphalt.texture_set.json',{"format_version":"1.16.100","minecraft:texture_set":{"color":"ilham_asphalt","metalness_emissive_roughness":"ilham_asphalt_mer","heightmap":"ilham_asphalt_height"}})
nzz=np.asarray(Image.fromarray(rg.random((32,32)).astype(np.float32)).resize((N,N),Image.BICUBIC)); pt=np.ones((N,N,3))*np.array([232,230,220])*(.86+.14*nzz[...,None]); wm=(nzz>.80)&(z.mean(2)<z.mean()*1.05); pt[wm]=z[wm]*1.25
Image.fromarray(np.clip(pt,0,255).astype('uint8')).save(f'{RP}/textures/blocks/ilham_roadpaint.png')
W(f'{RP}/textures/terrain_texture.json',{"resource_pack_name":"ilham_excavator","texture_name":"atlas.terrain","padding":8,"num_mip_levels":4,"texture_data":{"ilham_asphalt":{"textures":"textures/blocks/ilham_asphalt"},"ilham_roadpaint":{"textures":"textures/blocks/ilham_roadpaint"}}})
def cube(o,s,m,h=None):
    fx={'north':(s[0],s[1]),'south':(s[0],s[1]),'east':(s[2],s[1]),'west':(s[2],s[1]),'up':(s[0],s[2]),'down':(s[0],s[2])}
    return {"origin":o,"size":s,"uv":{f:{"uv":[0,16-min(16,v[1])] if f not in('up','down') else [0,0],"uv_size":[min(16,v[0]),min(16,v[1])],"material_instance":m} for f,v in fx.items()}}
geos=[]
for hname,h in (('',16),('_slab',8)):
    for nm,line in (('asphalt',None),('asphalt_dash',([-1,h,-8],[2,.06,16])),('asphalt_edge',([-8,h,-6.5],[16,.06,1.75]))):
        cs=[cube([-8,0,-8],[16,h,16],"*")]
        if line: cs.append(cube(line[0],line[1],"paint"))
        geos.append({"description":{"identifier":f"geometry.ilham.{nm}{hname}","texture_width":16,"texture_height":16,"visible_bounds_width":2,"visible_bounds_height":2,"visible_bounds_offset":[0,.5,0]},"bones":[{"name":"b","pivot":[0,0,0],"cubes":cs}]})
        idn=f"ilham:{nm}{hname}"
        comp={"minecraft:geometry":f"geometry.ilham.{nm}{hname}","minecraft:material_instances":{"*":{"texture":"ilham_asphalt","render_method":"opaque"},**({"paint":{"texture":"ilham_roadpaint","render_method":"opaque"}} if line else {})},
          "minecraft:destructible_by_mining":{"seconds_to_destroy":1.6},"minecraft:destructible_by_explosion":{"explosion_resistance":6},"minecraft:friction":0.4,"minecraft:map_color":"#3b3d40","minecraft:light_dampening":15 if h==16 else 0,
          "minecraft:collision_box":{"origin":[-8,0,-8],"size":[16,h,16]},"minecraft:selection_box":{"origin":[-8,0,-8],"size":[16,h,16]}}
        blk={"format_version":"1.21.80","minecraft:block":{"description":{"identifier":idn,"menu_category":{"category":"construction"}},"components":comp}}
        if line:
            blk["minecraft:block"]["description"]["traits"]={"minecraft:placement_direction":{"enabled_states":["minecraft:cardinal_direction"],"y_rotation_offset":0}}
            blk["minecraft:block"]["permutations"]=[{"condition":f"q.block_state('minecraft:cardinal_direction')=='{d}'","components":{"minecraft:transformation":{"rotation":[0,a,0]}}} for d,a in (('north',0),('west',90),('south',180),('east',-90))]
        W(f'{BP}/blocks/{nm}{hname}.json',blk)
W(f'{RP}/models/blocks/asphalt.geo.json',{"format_version":"1.12.0","minecraft:geometry":geos})
names=[f'{n}{s}' for s in('','_slab') for n in('asphalt','asphalt_dash','asphalt_edge')]
W(f'{RP}/blocks.json',{"format_version":"1.21.40",**{f'ilham:{n}':{"sound":"stone"} for n in names}})
def shaped(idn,pat,key,res,cnt=1,unlock=None): W(f'{BP}/recipes/{idn}.json',{"format_version":"1.20.10","minecraft:recipe_shaped":{"description":{"identifier":f"ilham:{idn}"},"tags":["crafting_table"],"pattern":pat,"key":{k:{"item":v} for k,v in key.items()},"unlock":[{"item":unlock or list(key.values())[0]}],"result":{"item":res,"count":cnt}}})
shaped('excavator',["IPL","BFB","MRM"],dict(I="minecraft:iron_ingot",P="minecraft:piston",L="minecraft:lever",B="minecraft:iron_block",F="minecraft:furnace",M="minecraft:minecart",R="minecraft:redstone_block"),"ilham:excavator_spawn_egg",1,"minecraft:iron_block")
shaped('asphalt',["GCG","CSC","GCG"],dict(G="minecraft:gravel",C="minecraft:coal",S="minecraft:smooth_stone"),"ilham:asphalt",8,"minecraft:gravel")
shaped('asphalt_slab',["AAA"],dict(A="ilham:asphalt"),"ilham:asphalt_slab",6)
shaped('asphalt_dash',[" W ","AAA"],dict(A="ilham:asphalt",W="minecraft:white_dye"),"ilham:asphalt_dash",3)
shaped('asphalt_edge',["W  ","AAA"],dict(A="ilham:asphalt",W="minecraft:white_dye"),"ilham:asphalt_edge",3)
# ================= item kontrol + ikon =================
os.makedirs(f'{RP}/textures/items',exist_ok=True); it={}
YE=(245,170,20,255);BK=(28,28,30,255);BR=(120,84,52,255);GR=(150,152,156,255);WH=(240,240,240,255)
def icon(n,fn):
    S=256; im=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(im); d.rounded_rectangle([10,10,246,246],44,fill=BK,outline=YE,width=12); fn(d); im.resize((64,64),Image.LANCZOS).save(f'{RP}/textures/items/ilham_{n}.png'); it[f'ilham_{n}']={"textures":f"textures/items/ilham_{n}"}
def bucket(d,dx=0,dy=0): d.polygon([(70+dx,64+dy),(178+dx,64+dy),(186+dx,120+dy),(150+dx,158+dy),(98+dx,150+dy),(66+dx,112+dy)],fill=YE); [d.polygon([(98+i*18+dx,150+dy+i*2),(112+i*18+dx,152+dy+i*2),(103+i*18+dx,176+dy+i*2)],fill=GR) for i in range(3)]
def i_gali(d): bucket(d); d.rectangle([40,190,216,214],fill=BR); d.polygon([(110,190),(150,190),(130,206)],fill=BK)
def i_timbun(d): bucket(d,0,-20); d.polygon([(48,214),(128,160),(208,214)],fill=BR)
def i_rata(d): d.rectangle([40,176,216,206],fill=BR); d.rectangle([72,120,184,166],fill=YE); d.polygon([(40,90),(76,66),(76,114)],fill=WH); d.polygon([(216,90),(180,66),(180,114)],fill=WH); d.rectangle([76,84,180,96],fill=WH)
def i_jalan(d): d.polygon([(100,44),(156,44),(216,214),(40,214)],fill=(90,92,96,255)); [d.polygon([(128-w,y),(128+w,y),(128+w+2,y+h),(128-w-2,y+h)],fill=WH) for y,h,w in((56,24,3),(98,34,5),(156,48,7))]
def i_panel(d):
    for i,y in enumerate((78,128,178)): d.rounded_rectangle([52,y-7,204,y+7],7,fill=GR); x=(92,160,120)[i]; d.ellipse([x-20,y-20,x+20,y+20],fill=YE)
TX={'gali':('Gali','Dig'),'timbun':('Timbun / Tuang','Dump'),'rata':('Ratakan Tanah','Level Ground'),'jalan':('Bikin Jalan','Build Road'),'panel':('Panel Kontrol','Control Panel')}
for n,f in dict(gali=i_gali,timbun=i_timbun,rata=i_rata,jalan=i_jalan,panel=i_panel).items():
    icon(n,f); W(f'{BP}/items/ctl_{n}.json',{"format_version":"1.21.80","minecraft:item":{"description":{"identifier":f"ilham:ctl_{n}","menu_category":{"category":"none"}},"components":{"minecraft:icon":f"ilham_{n}","minecraft:display_name":{"value":f"item.ilham:ctl_{n}"},"minecraft:max_stack_size":1,"minecraft:interact_button":f"button.ilham.{n}","minecraft:can_destroy_in_creative":False}}})
it['ilham_excavator']={"textures":"textures/items/ilham_excavator"}
W(f'{RP}/textures/item_texture.json',{"resource_pack_name":"ilham_excavator","texture_name":"atlas.items","texture_data":it})
def lang(i):
    o=[f"item.ilham:ctl_{n}={t[i]}" for n,t in TX.items()]+[f"button.ilham.{n}={(('Gali','Tuang','Ratakan','Jalan On/Off','Buka Panel'),('Dig','Dump','Level','Road On/Off','Open Panel'))[i][k]}" for k,n in enumerate(TX)]
    e=('Ekskavator EX-200','EX-200 Excavator')[i]; o+=[f"entity.ilham:excavator.name={e}",f"item.spawn_egg.entity.ilham:excavator.name={e}",f"action.interact.ilham.drive={('Kemudikan','Drive')[i]}"]
    nm=(('Aspal','Aspal Garis Putus','Aspal Garis Tepi'),('Asphalt','Dashed Asphalt','Edge-line Asphalt'))[i]
    for k,b in enumerate(('asphalt','asphalt_dash','asphalt_edge')): o+=[f"tile.ilham:{b}.name={nm[k]}",f"tile.ilham:{b}_slab.name={nm[k]} {('(Setengah)','Slab')[i]}"]
    return '\n'.join(o)+'\n'
W(f'{RP}/texts/id_ID.lang',lang(0)); W(f'{RP}/texts/en_US.lang',lang(1)); W(f'{RP}/texts/languages.json',["en_US","id_ID"])
# ================= entity (server) =================
fl=lambda a,b,d=0.0:{"type":"float","range":[float(a),float(b)],"default":float(d),"client_sync":True}
W(f'{BP}/entities/excavator.json',{"format_version":"1.21.80","minecraft:entity":{"description":{"identifier":"ilham:excavator","is_spawnable":True,"is_summonable":True,"properties":{
  "ilham:heading":fl(0,360),"ilham:cab":fl(0,360),"ilham:boom":fl(-60,80,38),"ilham:stick":fl(-170,0,-112),"ilham:bucket":fl(-175,70,-60),"ilham:tilt":fl(-20,20),"ilham:vl":fl(-1,1),"ilham:vr":fl(-1,1),"ilham:load":fl(0,1),
  "ilham:engine":{"type":"int","range":[0,2],"default":0,"client_sync":True},"ilham:hyd":{"type":"bool","default":False,"client_sync":True}}},
 "components":{"minecraft:type_family":{"family":["ilham_excavator","vehicle","inanimate"]},"minecraft:collision_box":{"width":3.0,"height":2.9},"minecraft:physics":{},"minecraft:health":{"value":500,"max":500},"minecraft:movement":{"value":0.0},"minecraft:movement.basic":{},"minecraft:jump.static":{"jump_power":0.0},
  "minecraft:variable_max_auto_step":{"base_value":1.0625,"controlled_value":1.0625,"jump_prevented_value":1.0625},"minecraft:pushable":{"is_pushable":False,"is_pushable_by_piston":False},"minecraft:knockback_resistance":{"value":1.0},"minecraft:is_collidable":{},"minecraft:persistent":{},"minecraft:fire_immune":{},"minecraft:nameable":{},
  "minecraft:breathable":{"breathes_water":True,"breathes_lava":True,"breathes_air":True,"breathes_solids":True},"minecraft:damage_sensor":{"triggers":[{"cause":"all","deals_damage":"no"}]},
  "minecraft:inventory":{"container_type":"container","inventory_size":54,"can_be_siphoned_from":False},
  "minecraft:rideable":{"seat_count":1,"family_types":["player"],"interact_text":"action.interact.ilham.drive","pull_in_entities":False,"rider_can_interact":True,"seats":[{"position":[0.875,1.2,0.28],"min_rider_count":0,"max_rider_count":1,"third_person_camera_radius":11.0,"camera_relax_distance_smoothing":6.0}]},
  "minecraft:conditional_bandwidth_optimization":{"default_values":{"max_optimized_distance":60.0,"max_dropped_ticks":0,"use_motion_prediction_hints":True}}}}})
W(f'{BP}/scripts/rig.js',"// Dibuat otomatis oleh tools/build_packs.py (satuan blok)\nexport const RIG = "+json.dumps(dict(P0=[-rig.P0[1]/16,rig.P0[0]/16],L1=L1/16,L2=L2/16,L3=rig.L3/16,KNEE=[v/16 for v in rig.KNEE]))+";\n")
