"""Semua JSON pack senso: item, attachable, entitas pohon rebah + takik, blok tunggul, partikel, ikon, bahasa, resep, dan scripts/data.js"""
import json,os,math,numpy as np
from PIL import Image,ImageDraw
import pose
H=os.path.dirname(os.path.abspath(__file__)); RP=f'{H}/../../addon/Senso_RP'; BP=f'{H}/../../addon/Senso_BP'; VER=[1,0,0]
U=dict(rph='7d1f6a30-4c1e-4b8e-9a51-51c0a7e2d101',rpm='b2c9e7f4-18a3-4d6c-8f0e-6a3d9c47e202',bph='3e8a5b1c-d6f2-47a9-b3c4-0f7e2d918303',bpd='94c0d7e6-2b5a-4f13-a8d9-c1e6b35f7404',bps='f60b3a9d-85e7-4c21-9d4f-28a7c5e01505')
def W(p,o):
    os.makedirs(os.path.dirname(p),exist_ok=True)
    with open(p,'w',encoding='utf8') as f: f.write(o if isinstance(o,str) else json.dumps(o,indent=1,ensure_ascii=False))
DESC='Senso (gergaji mesin) khas Sulawesi Selatan: potong kayu, pohon benar-benar tumbang. Bedrock 1.26+'
W(f'{RP}/manifest.json',{"format_version":2,"header":{"name":"Senso Sulawesi Selatan [RP]","description":DESC,"uuid":U['rph'],"version":VER,"min_engine_version":[1,26,0]},"modules":[{"type":"resources","uuid":U['rpm'],"version":VER}],"capabilities":["pbr"]})
W(f'{BP}/manifest.json',{"format_version":2,"header":{"name":"Senso Sulawesi Selatan [BP]","description":DESC,"uuid":U['bph'],"version":VER,"min_engine_version":[1,26,0]},"modules":[{"type":"data","uuid":U['bpd'],"version":VER},{"type":"script","language":"javascript","entry":"scripts/main.js","uuid":U['bps'],"version":VER}],"dependencies":[{"uuid":U['rph'],"version":VER},{"module_name":"@minecraft/server","version":"2.5.0"}]})
# ---------- jenis pohon: (id, sisi, atas, warna serbuk) memakai tekstur bawaan game ----------
LOG=[('oak','log_oak','log_oak_top'),('spruce','log_spruce','log_spruce_top'),('birch','log_birch','log_birch_top'),('jungle','log_jungle','log_jungle_top'),('acacia','log_acacia','log_acacia_top'),('dark_oak','log_big_oak','log_big_oak_top'),('mangrove','mangrove_log_side','mangrove_log_top'),('cherry','cherry_log_side','cherry_log_top'),('pale_oak','pale_oak_log_side','pale_oak_log_top'),('poplar','poplar_log_side','poplar_log_top')]
LEAF=[('oak_leaves','leaves_oak_carried',(.28,.50,.12)),('spruce_leaves','leaves_spruce_carried',(.22,.36,.22)),('birch_leaves','leaves_birch_carried',(.36,.50,.24)),('jungle_leaves','leaves_jungle_carried',(.22,.54,.08)),('acacia_leaves','leaves_acacia_carried',(.30,.52,.12)),('dark_oak_leaves','leaves_big_oak_carried',(.22,.46,.10)),('mangrove_leaves','mangrove_leaves_carried',(.36,.50,.16)),('cherry_leaves','cherry_leaves',(.96,.66,.80)),('pale_oak_leaves','pale_oak_leaves',(.55,.58,.55)),('azalea_leaves','azalea_leaves',(.42,.54,.18)),('azalea_leaves_flowered','azalea_leaves_flowers',(.55,.48,.42)),('red_poplar_leaves','red_poplar_leaves',(.68,.17,.14)),('orange_poplar_leaves','orange_poplar_leaves',(.82,.42,.12)),('yellow_poplar_leaves','yellow_poplar_leaves',(.88,.66,.20))]
NL=len(LOG)
# ---------- geometri potongan pohon 6x6x6 sel ----------
def grid(name,fs,infl):
    b=[{"name":"badan","pivot":[0,0,0]},{"name":"engsel","parent":"badan","pivot":[0,0,0]},{"name":"geser","parent":"engsel","pivot":[0,0,0]}]
    for k in range(6):
        for j in range(6):
            for i in range(6):
                c={"origin":[i*16,j*16,-(k+1)*16],"size":[16,16,16],"uv":{f:{"uv":[0,0],"uv_size":[16,16]} for f in fs}}
                if infl: c['inflate']=infl
                b.append({"name":f"c{i+6*j+36*k}","parent":"geser","pivot":[i*16+8,j*16+8,-k*16-8],"cubes":[c]})
    return {"description":{"identifier":f"geometry.ilham.pohon.{name}","texture_width":16,"texture_height":16,"visible_bounds_width":70,"visible_bounds_height":70,"visible_bounds_offset":[0,10,0]},"bones":b}
S4=('north','south','east','west')
W(f'{RP}/models/entity/pohon.geo.json',json.dumps({"format_version":"1.16.0","minecraft:geometry":[grid('sisi',S4,0),grid('ujung',('up','down'),0),grid('daun',S4+('up','down'),-.06),
 {"description":{"identifier":"geometry.ilham.takik","texture_width":16,"texture_height":16,"visible_bounds_width":6,"visible_bounds_height":4,"visible_bounds_offset":[0,0,0]},"bones":[{"name":"takik","pivot":[0,0,0],"cubes":[{"origin":[-8,-.55,-16],"size":[16,1.1,16],"uv":{f:{"uv":[0,0],"uv_size":[16,16 if f in('up','down') else 1]} for f in S4+('up','down')}}]}]}]},separators=(',',':')))
P=lambda n:f"q.property('ilham:{n}')"
tl={f'l{i}':f'textures/blocks/{x[1]}' for i,x in enumerate(LOG)}; tt={f't{i}':f'textures/blocks/{x[2]}' for i,x in enumerate(LOG)}; td={f'd{i}':f'textures/blocks/{x[1]}' for i,x in enumerate(LEAF)}
W(f'{RP}/entity/pohon.entity.json',{"format_version":"1.10.0","minecraft:client_entity":{"description":{"identifier":"ilham:pohon","materials":{"default":"entity_alphatest"},"textures":{**tl,**tt,**td},"geometry":{"sisi":"geometry.ilham.pohon.sisi","ujung":"geometry.ilham.pohon.ujung","daun":"geometry.ilham.pohon.daun"},
 "scripts":{"should_update_bones_and_effects_offscreen":True,"initialize":[f"v.a={P('sudut')};",f"v.t={P('turun')};"],
  "pre_animation":["v.f=1-math.exp(-16*math.min(q.delta_time,0.1));",f"v.a=v.a+({P('sudut')}-v.a)*v.f;",f"v.t=v.t+({P('turun')}-v.t)*v.f;",f"v.kx={P('arah')}==2?1:({P('arah')}==3?-1:0);",f"v.kz={P('arah')}==0?1:({P('arah')}==1?-1:0);"]+[f"v.b{i}={P(f'b{i}')};" for i in range(12)],"animate":["pose"]},
 "animations":{"pose":"animation.ilham.pohon.pose"},"render_controllers":[{"controller.render.ilham.pohon.sisi":f"{P('jenis')}<{NL}"},{"controller.render.ilham.pohon.ujung":f"{P('jenis')}<{NL}"},{"controller.render.ilham.pohon.daun":f"{P('jenis')}>={NL}"}]}}})
vis=[{"c%d"%n:f"math.mod(math.floor(v.b{n//18}*{1/2**(n%18):.18g}),2)>0.5"} for n in range(216)]
def rc(g,arr,n,idx): return {"arrays":{"textures":{"Array.t":[f"Texture.{arr}{i}" for i in range(n)]}},"geometry":f"Geometry.{g}","materials":[{"*":"Material.default"}],"textures":[f"Array.t[{idx}]"],"part_visibility":vis}
W(f'{RP}/render_controllers/pohon.rc.json',json.dumps({"format_version":"1.8.0","render_controllers":{"controller.render.ilham.pohon.sisi":rc('sisi','l',NL,P('jenis')),"controller.render.ilham.pohon.ujung":rc('ujung','t',NL,P('jenis')),"controller.render.ilham.pohon.daun":rc('daun','d',len(LEAF),f"{P('jenis')}-{NL}")}},separators=(',',':')))
W(f'{RP}/entity/takik.entity.json',{"format_version":"1.10.0","minecraft:client_entity":{"description":{"identifier":"ilham:takik","materials":{"default":"entity"},"textures":{"default":"textures/entity/senso/takik"},"geometry":{"default":"geometry.ilham.takik"},"scripts":{"should_update_bones_and_effects_offscreen":True,"initialize":["v.m=0;"],"pre_animation":[f"v.m=v.m+({P('maju')}-v.m)*(1-math.exp(-14*math.min(q.delta_time,0.1)));"],"animate":["pose"]},"animations":{"pose":"animation.ilham.takik.pose"},"render_controllers":["controller.render.ilham.takik"]}}})
W(f'{RP}/render_controllers/senso.rc.json',{"format_version":"1.8.0","render_controllers":{"controller.render.ilham.takik":{"geometry":"Geometry.default","materials":[{"*":"Material.default"}],"textures":["Texture.default"]},
 "controller.render.ilham.senso":{"geometry":"Geometry.default","materials":[{"*":"Material.default"}],"textures":["Texture.default"]},
 "controller.render.ilham.senso.rantai":{"arrays":{"textures":{"Array.r":[f"Texture.r{i}" for i in range(5)]}},"geometry":"Geometry.rantai","materials":[{"*":"Material.default"}],"textures":["Array.r[v.g>0.12?1+math.mod(math.floor(q.life_time*26),4):0]"]}}})
# ---------- animasi ----------
A='animation.ilham.'; X=[pose.ra,pose.la]
arm=lambda r,s:[f"v.is_first_person?0:({r[0]}+math.clamp(q.target_x_rotation,-45,45)*0.35-this)",f"v.is_first_person?0:({r[1]}-this)",f"v.is_first_person?0:({r[2]}-this)"]
W(f'{RP}/animations/senso.animation.json',{"format_version":"1.8.0","animations":{
 A+'pohon.pose':{"loop":True,"bones":{"badan":{"rotation":[0,"-q.body_y_rotation",0]},"engsel":{"position":[0,"-v.t*16",0],"rotation":["v.kx*v.a",0,"v.kz*v.a"]},"geser":{"position":[f"{P('ox')}*16",f"({P('oy')}+{P('pangkal')}*0.375)*16-6",f"-{P('oz')}*16"],"scale":[1,f"{P('pangkal')}?0.625:1",1]}}},
 A+'takik.pose':{"loop":True,"bones":{"takik":{"rotation":[f"{P('tegak')}?90:0",f"{P('yaw')}-q.body_y_rotation",0],"scale":[f"{P('lebar')}*1.02","1",f"math.max(0.01,v.m*{P('panjang')}*1.02)"]}}},
 A+'senso.fp':{"loop":True,"bones":{"senso":{"position":pose.fp[0],"rotation":pose.fp[1]},
   "aksi":{"position":["v.g*(-1.2*v.datar)+v.n1*(0.02+0.05*v.g)","v.g*(1.2+0.8*v.datar)+v.n2*(0.03+0.05*v.g)-(1-v.siap)*2","-v.g*(2.2+0.5*math.sin(q.life_time*210))"],"rotation":["v.n2*(0.12+0.3*v.g)-(1-v.datar)*v.g*4",f"v.g*v.datar*4*math.sin(q.life_time*150)","-84*v.g*v.datar+v.n1*(0.15+0.3*v.g)"]}}},
 A+'senso.tp':{"loop":True,"bones":{"senso":{"position":pose.tp[0],"rotation":pose.tp[1]},"aksi":{"position":["v.n1*0.05*v.g","v.n2*(0.03+0.05*v.g)","-v.g*(0.8+0.5*math.sin(q.life_time*210))"],"rotation":["v.n2*(0.2+0.4*v.g)","v.g*v.datar*5*math.sin(q.life_time*150)","-62*v.g*v.datar"]}}},
 A+'senso.pegang':{"loop":True,"bones":{"rightarm":{"rotation":arm(X[0],1)},"leftarm":{"rotation":arm(X[1],1)}}}}})
def att(idn,on): W(f'{RP}/attachables/{idn}.json',{"format_version":"1.10.0","minecraft:attachable":{"description":{"identifier":f"ilham:{idn}","materials":{"default":"entity_alphatest"},"textures":{"default":"textures/entity/senso/senso",**{f'r{i}':f'textures/entity/senso/rantai{i}' for i in range(5)}},"geometry":{"default":"geometry.ilham.senso","rantai":"geometry.ilham.senso.rantai"},
 "animations":{"fp":A+'senso.fp',"tp":A+'senso.tp'},"scripts":{"initialize":["v.g=0;","v.datar=1;","v.siap=0;"],"pre_animation":["v.dt=math.min(q.delta_time,0.1);",
  (f"v.g=v.g+(((q.main_hand_item_use_duration>0.0||c.owning_entity->v.attack_time>0.0)?1:0)-v.g)*(1-math.exp(-9*v.dt));" if on else "v.g=0;"),
  "v.datar=v.datar+((q.target_x_rotation<42?1:0)-v.datar)*(1-math.exp(-7*v.dt));","v.siap=v.siap+(1-v.siap)*(1-math.exp(-6*v.dt));",
  ("v.n1=math.sin(q.life_time*2900);v.n2=math.sin(q.life_time*3700+40);" if on else "v.n1=0;v.n2=0;")],"animate":[{"fp":"c.is_first_person"},{"tp":"!c.is_first_person"}]},
 "render_controllers":["controller.render.ilham.senso","controller.render.ilham.senso.rantai"]}}})
att('senso',False); att('senso_on',True)
# ---------- item ----------
def item(idn,cat,comp): W(f'{BP}/items/{idn}.json',{"format_version":"1.21.80","minecraft:item":{"description":{"identifier":f"ilham:{idn}","menu_category":cat},"components":{"minecraft:display_name":{"value":f"item.ilham:{idn}"},**comp}}})
BB=1200
base={"minecraft:icon":"ilham_senso","minecraft:max_stack_size":1,"minecraft:hand_equipped":True,"minecraft:can_destroy_in_creative":False,"minecraft:durability":{"max_durability":BB,"damage_chance":{"min":0,"max":0}}}
item('senso',{"category":"equipment"},{**base,"minecraft:damage":3,"minecraft:interact_button":"button.ilham.hidup"})
item('senso_on',{"category":"none"},{**base,"minecraft:damage":9,"minecraft:interact_button":"button.ilham.gas","minecraft:use_modifiers":{"use_duration":3600.0,"movement_modifier":.45}})
item('jerigen',{"category":"equipment"},{"minecraft:icon":"ilham_jerigen","minecraft:max_stack_size":16,"minecraft:interact_button":"button.ilham.isi","minecraft:can_destroy_in_creative":False})
def rec(idn,pat,key,res,cnt=1): W(f'{BP}/recipes/{idn}.json',{"format_version":"1.20.10","minecraft:recipe_shaped":{"description":{"identifier":f"ilham:{idn}"},"tags":["crafting_table"],"pattern":pat,"key":{k:{"item":v} for k,v in key.items()},"unlock":[{"item":"minecraft:iron_ingot"}],"result":{"item":res,"count":cnt}}})
rec('senso',["  F","RPI","ICI"],dict(F='minecraft:flint_and_steel',R='minecraft:redstone',P='minecraft:piston',I='minecraft:iron_ingot',C='minecraft:coal'),'ilham:senso')
rec('jerigen',["I ","CC"],dict(I='minecraft:iron_ingot',C='minecraft:coal'),'ilham:jerigen',2)
rec('jerigen_arang',["I ","CC"],dict(I='minecraft:iron_ingot',C='minecraft:charcoal'),'ilham:jerigen',2)
# ---------- entitas server ----------
def ent(idn,props): W(f'{BP}/entities/{idn}.json',{"format_version":"1.21.80","minecraft:entity":{"description":{"identifier":f"ilham:{idn}","is_spawnable":False,"is_summonable":True,"properties":props},"components":{"minecraft:type_family":{"family":["ilham_senso","inanimate"]},"minecraft:collision_box":{"width":0.0,"height":0.0},"minecraft:physics":{"has_gravity":False,"has_collision":False},"minecraft:health":{"value":1,"max":1},"minecraft:damage_sensor":{"triggers":[{"cause":"all","deals_damage":"no"}]},"minecraft:pushable":{"is_pushable":False,"is_pushable_by_piston":False},"minecraft:knockback_resistance":{"value":1.0}}}})
I=lambda a,b,d=0:{"type":"int","range":[a,b],"default":d,"client_sync":True}; Fl=lambda a,b:{"type":"float","range":[float(a),float(b)],"default":0.0,"client_sync":True}
ent('pohon',{**{f'ilham:b{i}':I(0,262143) for i in range(12)},"ilham:ox":I(-64,64),"ilham:oy":I(-64,64),"ilham:oz":I(-64,64),"ilham:jenis":I(0,NL+len(LEAF)),"ilham:arah":I(0,3),"ilham:pangkal":{"type":"bool","default":False,"client_sync":True},"ilham:sudut":Fl(0,130),"ilham:turun":Fl(0,64)})
ent('takik',{"ilham:yaw":I(-180,270),"ilham:tegak":{"type":"bool","default":False,"client_sync":True},"ilham:lebar":I(1,4,1),"ilham:panjang":I(1,4,1),"ilham:maju":Fl(0,1)})
# ---------- blok tunggul ----------
W(f'{RP}/models/blocks/tunggul.geo.json',{"format_version":"1.12.0","minecraft:geometry":[{"description":{"identifier":"geometry.ilham.tunggul","texture_width":16,"texture_height":16,"visible_bounds_width":2,"visible_bounds_height":2,"visible_bounds_offset":[0,0.5,0]},"bones":[{"name":"b","pivot":[0,0,0],"cubes":[{"origin":[-8,0,-8],"size":[16,6,16],"uv":{**{f:{"uv":[0,10],"uv_size":[16,6],"material_instance":"*"} for f in S4},"up":{"uv":[0,0],"uv_size":[16,16],"material_instance":"up"},"down":{"uv":[0,0],"uv_size":[16,16],"material_instance":"up"}}}]}]}]})
mi=lambda i:{"minecraft:material_instances":{"*":{"texture":f"ilham_kulit_{LOG[i][0]}","render_method":"opaque"},"up":{"texture":f"ilham_penampang_{LOG[i][0]}","render_method":"opaque"}}}
box={"origin":[-8,0,-8],"size":[16,6,16]}
W(f'{BP}/blocks/tunggul.json',{"format_version":"1.21.80","minecraft:block":{"description":{"identifier":"ilham:tunggul","menu_category":{"category":"none"},"states":{"ilham:jenis":list(range(NL))}},"components":{"minecraft:geometry":"geometry.ilham.tunggul",**mi(0),"minecraft:collision_box":box,"minecraft:selection_box":box,"minecraft:destructible_by_mining":{"seconds_to_destroy":1.4},"minecraft:destructible_by_explosion":{"explosion_resistance":2},"minecraft:flammable":{"catch_chance_modifier":5,"destroy_chance_modifier":5},"minecraft:map_color":"#8f7748","minecraft:light_dampening":0,"minecraft:loot":"loot_tables/ilham/tunggul.json"},"permutations":[{"condition":f"q.block_state('ilham:jenis')=={i}","components":mi(i)} for i in range(1,NL)]}})
W(f'{BP}/loot_tables/ilham/tunggul.json',{"pools":[{"rolls":1,"entries":[{"type":"item","name":"minecraft:stick","weight":1,"functions":[{"function":"set_count","count":{"min":2,"max":4}}]}]}]})
W(f'{RP}/textures/terrain_texture.json',{"resource_pack_name":"senso","texture_name":"atlas.terrain","padding":8,"num_mip_levels":4,"texture_data":{**{f'ilham_kulit_{a}':{"textures":f"textures/blocks/{b}"} for a,b,_ in LOG},**{f'ilham_penampang_{a}':{"textures":f"textures/blocks/{c}"} for a,_,c in LOG}}})
W(f'{RP}/blocks.json',{"format_version":"1.21.40","ilham:tunggul":{"sound":"wood"}})
W(f'{RP}/textures/item_texture.json',{"resource_pack_name":"senso","texture_name":"atlas.items","texture_data":{k:{"textures":f"textures/items/{k}"} for k in('ilham_senso','ilham_jerigen')}})
# ---------- partikel ----------
def particle(name,tex,comp,mat='particles_alpha'): W(f'{RP}/particles/{name}.particle.json',{"format_version":"1.10.0","particle_effect":{"description":{"identifier":f"ilham:{name}","basic_render_parameters":{"material":mat,"texture":f"textures/particle/{tex}"}},"components":comp}})
bb=lambda size,tw,uv,uvs:{"minecraft:particle_appearance_billboard":{"size":size,"facing_camera_mode":"rotate_xyz","uv":{"texture_width":tw,"texture_height":tw,"uv":uv,"uv_size":uvs}}}
once=lambda n:{"minecraft:emitter_rate_instant":{"num_particles":n},"minecraft:emitter_lifetime_once":{"active_time":.1}}
spin={"minecraft:particle_initial_spin":{"rotation":"math.random(0,360)","rotation_rate":"math.random(-260,260)"}}
tint=lambda a:{"minecraft:particle_appearance_tinting":{"color":["v.cr*v.sh","v.cg*v.sh","v.cb*v.sh",a]},"minecraft:particle_appearance_lighting":{}}
pick=["math.floor(v.particle_random_1*1.99)*16","math.floor(v.particle_random_2*1.99)*16"]
var={"minecraft:emitter_initialization":{"creation_expression":"v.sh=1;"},}
life=lambda a,b:{"minecraft:particle_lifetime_expression":{"max_lifetime":f"math.random({a},{b})"}}
particle('serbuk','ilham_serpih',{**once(12),**var,"minecraft:emitter_shape_sphere":{"radius":.06,"direction":["v.dx+math.random(-0.45,0.45)","v.dy+math.random(-0.15,0.6)","v.dz+math.random(-0.45,0.45)"]},"minecraft:particle_initial_speed":"math.random(1.6,4.2)",**spin,**life(.5,1.1),"minecraft:particle_motion_dynamic":{"linear_acceleration":[0,-10,0],"linear_drag_coefficient":.9},"minecraft:particle_motion_collision":{"collision_drag":8,"coefficient_of_restitution":.1,"collision_radius":.02},**bb(["0.018+0.03*v.particle_random_3"]*2,32,pick,[16,16]),**tint(1)})
particle('debu','ilham_kepul',{**once(7),**var,"minecraft:emitter_shape_sphere":{"radius":.5,"direction":"outwards"},"minecraft:particle_initial_speed":"math.random(0.5,1.8)",**spin,**life(.8,1.8),"minecraft:particle_motion_dynamic":{"linear_drag_coefficient":2,"linear_acceleration":[0,.25,0]},**bb(["0.3+0.9*v.particle_age/v.particle_lifetime"]*2,64,[0,0],[64,64]),**tint("0.34*(1-v.particle_age/v.particle_lifetime)")},'particles_blend')
particle('asap','ilham_kepul',{**once(1),"minecraft:emitter_shape_point":{"direction":["math.random(-0.3,0.3)","math.random(0.4,1)","math.random(-0.3,0.3)"]},"minecraft:particle_initial_speed":"math.random(0.4,0.9)",**spin,**life(.5,1.1),"minecraft:particle_motion_dynamic":{"linear_drag_coefficient":1.4,"linear_acceleration":[0,.5,0]},**bb(["0.05+0.28*v.particle_age/v.particle_lifetime"]*2,64,[0,0],[64,64]),"minecraft:particle_appearance_tinting":{"color":[.55,.57,.62,"0.26*(1-v.particle_age/v.particle_lifetime)"]}},'particles_blend')
particle('daun','ilham_daun',{**once(9),**var,"minecraft:emitter_shape_sphere":{"radius":.7,"direction":"outwards"},"minecraft:particle_initial_speed":"math.random(0.3,2.2)",**spin,**life(1.4,3.2),"minecraft:particle_motion_dynamic":{"linear_acceleration":["math.sin(v.particle_age*260+v.particle_random_1*360)*1.4","-2.6","math.cos(v.particle_age*230+v.particle_random_2*360)*1.4"],"linear_drag_coefficient":1.7},"minecraft:particle_motion_collision":{"collision_drag":9,"coefficient_of_restitution":0,"collision_radius":.03},**bb(["0.05+0.05*v.particle_random_3"]*2,32,pick,[16,16]),**tint(1)})
T=f'{RP}/textures/particle'; os.makedirs(T,exist_ok=True); rg=np.random.default_rng(5); yy,xx=np.mgrid[:64,:64]; r=np.hypot(xx-31.5,yy-31.5)/32
nz=sum(np.asarray(Image.fromarray(rg.random((k,k)).astype(np.float32)).resize((64,64),Image.BICUBIC))*w for k,w in((4,.5),(8,.3),(16,.2)))
Image.fromarray(np.dstack([np.full((64,64),255)]*3+[np.clip((1-r)*1.7,0,1)*np.clip(nz*1.7-.25,0,1)*255]).astype('uint8')).save(f'{T}/ilham_kepul.png')
def quad(fn,n):
    im=Image.new('RGBA',(128,128),(0,0,0,0)); d=ImageDraw.Draw(im)
    for k in range(4): fn(d,k%2*64,k//2*64,k)
    a=np.asarray(im.resize((32,32),Image.LANCZOS)).copy(); a[...,3]=np.where(a[...,3]>110,255,0); Image.fromarray(a).save(f'{T}/{n}.png')
def chip(d,x,y,k): L=[24,18,27,14][k]; w=[7,9,5,11][k]; d.polygon([(x+32-L,y+32-w),(x+32+L-8,y+32-w+4),(x+32+L,y+32+w-3),(x+32-L+6,y+32+w)],fill=(255,)*4); d.line([(x+32-L+4,y+32),(x+32+L-4,y+33)],fill=(205,205,205,255),width=4)
def leaf(d,x,y,k): w=[13,17,10,15][k]; d.polygon([(x+32+w*math.sin(t*math.pi)*(1 if s else -1),y+6+t*50) for s in(0,1) for t in(np.linspace(0,1,9) if s else np.linspace(1,0,9))],fill=(255,)*4); d.line([(x+32,y+8),(x+32,y+58)],fill=(190,190,190,255),width=5)
quad(chip,'ilham_serpih'); quad(leaf,'ilham_daun')
n=rg.random((16,16,1)); k=np.concatenate([np.array([[[26,17,10]]])+n*22+np.zeros((16,16,3)),np.full((16,16,1),255)],2).astype('uint8'); os.makedirs(f'{RP}/textures/entity/senso',exist_ok=True); Image.fromarray(k).save(f'{RP}/textures/entity/senso/takik.png')
# ikon jerigen
im=Image.new('RGBA',(256,256),(0,0,0,0)); d=ImageDraw.Draw(im); d.rounded_rectangle([58,78,198,232],16,fill=(150,24,18,255)); d.rounded_rectangle([66,86,190,224],12,fill=(206,42,30,255)); d.polygon([(66,96),(96,86),(96,224),(66,214)],fill=(226,72,54,255)); d.line([(84,104),(172,206)],fill=(150,24,18,255),width=9); d.line([(172,104),(84,206)],fill=(150,24,18,255),width=9); d.rounded_rectangle([84,34,150,86],12,outline=(150,24,18,255),width=13); d.polygon([(158,84),(190,84),(204,44),(184,36)],fill=(60,60,64,255)); d.ellipse([178,26,212,54],fill=(236,190,40,255))
os.makedirs(f'{RP}/textures/items',exist_ok=True); a=np.asarray(im.resize((64,64),Image.LANCZOS)).copy(); a[...,3]=np.where(a[...,3]>120,255,0); Image.fromarray(a).save(f'{RP}/textures/items/ilham_jerigen.png')
# ---------- bahasa ----------
TX={"item.ilham:senso":("Senso (Gergaji Mesin)","Senso Chainsaw"),"item.ilham:senso_on":("Senso (Mesin Hidup)","Senso Chainsaw (Running)"),"item.ilham:jerigen":("Jerigen Bensin Campur","Fuel Can"),"tile.ilham:tunggul.name":("Tunggul Kayu","Tree Stump"),"entity.ilham:pohon.name":("Pohon Tumbang","Falling Tree"),"entity.ilham:takik.name":("Takik","Saw Cut"),"button.ilham.hidup":("Tarik Mesin","Start"),"button.ilham.gas":("Gas","Throttle"),"button.ilham.isi":("Isi Bensin","Refuel")}
W(f'{RP}/texts/languages.json',["en_US","id_ID"]); [W(f'{RP}/texts/{l}.lang','\n'.join(f'{k}={v[i]}' for k,v in TX.items())+'\n') for i,l in((0,'id_ID'),(1,'en_US'))]
W(f'{BP}/scripts/data.js',"// dibuat oleh tools/senso/build_packs.py\nexport const LOGS = "+json.dumps([a for a,_,_ in LOG])+";\nexport const LEAVES = "+json.dumps({a:[NL+i,*c] for i,(a,_,c) in enumerate(LEAF)})+f";\nexport const BBM = {BB};\n")
print('ok')
