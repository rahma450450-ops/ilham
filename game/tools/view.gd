extends SceneTree
# render uji: map, posisi kamera
func _init():
	await process_frame
	var G=root.get_node("G")
	var w=load("res://scripts/world.gd").new(); root.add_child(w); w.build(int(G.args.get("map","0")))
	var A=load("res://scripts/actor.gd"); var acts=[]
	var pos=w.bell.pos+Vector2(1.0,5.5)
	if G.args.has("room"): pos=w.room_center(w._rid(G.args.room.replace("_"," ")))
	for i in 5:
		var a=A.new(); w.add_child(a); a.setup(i*2+int(G.args.get("c","0")),(i*2+int(G.args.get("c","0")))%12,w); var q=w.near_free(pos+Vector2(-2.4+i*1.3,-1.8-(i%2)*1.2)); a.place(q,PI*.0+i*.3); a.name3.text=G.CHARS[a.chr][1]; acts.append(a); a.is_me=true
	if G.args.has('thumb'):
		for i in 5: acts[i].name3.visible=false; if i!=3: acts[i].visible=false
		acts[3].place(w.near_free(pos+Vector2(0,-1.2)),0.0)
	acts[1].vel=Vector2(0,1.6); acts[2].vel=Vector2(0.4,3.2)
	acts[3].form(true); acts[0].spot.visible=true
	var c=Camera3D.new(); w.add_child(c); c.fov=70; c.position=Vector3(pos.x,1.75,pos.y+1.6); c.look_at(Vector3(pos.x,1.15,pos.y-3)); c.current=true
	if G.args.has("yaw"): c.rotation.y=deg_to_rad(float(G.args.yaw)); c.position=Vector3(pos.x,1.7,pos.y)
	for i in 40: await process_frame
	var im=root.get_texture().get_image()
	if G.args.out.ends_with(".jpg"): im.resize(480,270,Image.INTERPOLATE_LANCZOS); im.save_jpg(G.args.out,.88)
	else: im.save_png(G.args.out)
	quit()
