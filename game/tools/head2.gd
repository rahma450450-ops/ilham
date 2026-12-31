extends SceneTree
func _init():
	await process_frame
	var G=root.get_node("G"); var w=Node3D.new(); root.add_child(w)
	var e=WorldEnvironment.new(); e.environment=Environment.new(); e.environment.background_mode=1; e.environment.background_color=Color(.2,.2,.25); e.environment.ambient_light_source=2; e.environment.ambient_light_color=Color.WHITE; e.environment.ambient_light_energy=.8; w.add_child(e)
	var c=Camera3D.new(); w.add_child(c); c.fov=45; c.position=Vector3(1.5,1.0,3.9); c.look_at(Vector3(1.5,.9,0)); c.current=true
	var rs=[]; var hs=[]
	for i in 4:
		var r=load("res://scripts/rig.gd").new(); w.add_child(r); r.setup(G.char_id(i*3),false); r.position.x=i; r.tick(.1,0); rs.append(r)
		var h=r.loose_head(); w.add_child(h); h.position=Vector3(i,.3,.6); hs.append(h)
	var Fx=load("res://scripts/fx.gd"); var im=Image.create(1800,500,false,Image.FORMAT_RGB8)
	var ds=[1.1,.85,.6]
	for k in 3:
		c.position=hs[1].position+Vector3(.3,.3,.95).normalized()*ds[k]; c.look_at(hs[1].position)
		for q in 6: await process_frame
		var g=root.get_texture().get_image(); g.convert(Image.FORMAT_RGB8); im.blit_rect(g,Rect2i(0,0,600,500),Vector2i(k*600,0))
	im.save_png(G.args.out); quit()
