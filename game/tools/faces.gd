extends SceneTree
func _init():
	await process_frame
	var G=root.get_node("G"); root.size=Vector2i(160,160)
	var w=Node3D.new(); root.add_child(w)
	var e=WorldEnvironment.new(); e.environment=Environment.new(); e.environment.background_mode=1; e.environment.background_color=Color(.07,.035,.03); e.environment.ambient_light_source=2; e.environment.ambient_light_color=Color(.7,.6,.55); e.environment.ambient_light_energy=.35; w.add_child(e)
	var l=OmniLight3D.new(); l.position=Vector3(.9,2.1,1.2); l.light_energy=2.6; l.light_color=Color(1,.82,.6); w.add_child(l)
	var l2=OmniLight3D.new(); l2.position=Vector3(-1.1,1.6,-.4); l2.light_energy=2.2; l2.light_color=Color(1,.15,.1); w.add_child(l2)
	var c=Camera3D.new(); w.add_child(c); c.fov=24; c.current=true
	if G.args.has('icon'):
		root.size=Vector2i(512,512); e.environment.background_color=Color(.14,.015,.015)
		var r=load("res://scripts/rig.gd").new(); w.add_child(r); r.setup('hantu',false); r.fear=.9
		for k in 4: r.tick(.1,0); await process_frame
		var h=r.bone_pos('Head')+Vector3(0,.05,0); var o=[]
		for f in [25.0,38.0]:
			c.fov=f; c.position=h+Vector3(.12,.02,.95); c.look_at(h); await process_frame; await process_frame; await process_frame
			root.get_texture().get_image().save_png(G.args.icon+str(int(f))+'.png')
		quit(); return
	for i in 14:
		var r=load("res://scripts/rig.gd").new(); w.add_child(r); r.setup(G.char_id(i) if i<12 else ("hantu" if i==12 else "construction-male-01"), i<12 and G.CHARS[i][2]==1)
		if i==12: r.fear=.9
		for k in 4: r.tick(.1,0); await process_frame
		var h=r.bone_pos("Head")+Vector3(0,.07,0); c.position=h+Vector3(.12,.02,.95); c.look_at(h)
		await process_frame; await process_frame
		root.get_texture().get_image().save_png("res://assets/ui/face_%d.png"%i); r.queue_free(); await process_frame
	quit()
