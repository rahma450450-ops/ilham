extends SceneTree
func _init():
	await process_frame
	var G=root.get_node("G"); var st=load("res://scripts/stage.gd").new(); root.add_child(st)
	var we=WorldEnvironment.new(); var e=Environment.new(); e.background_mode=1; e.ambient_light_source=2; e.ambient_light_color=Color.WHITE; e.ambient_light_energy=.5; we.environment=e; root.add_child(we)
	var E=Vector3(500,0,530); var al=st.need_algojo(); var v=load("res://scripts/rig.gd").new(); st.add_child(v); v.setup(G.char_id(1)); 
	var P=load("res://scripts/exec_pose.gd"); P.setup(st,v)
	var c=Camera3D.new(); root.add_child(c); c.fov=45; c.position=E+Vector3(3.2,1.7,1.6); c.look_at(E+Vector3(0,.9,-.1)); c.current=true
	v.play("kneel",1.0,true); al.play("chop",1.0,true); print("chop len ",G.anims.get_animation("chop").length," kneel ",G.anims.get_animation("kneel").length," kdown ",G.anims.get_animation("kneel_down").length)
	var im=Image.create(1500,1000,false,Image.FORMAT_RGB8); var L=G.anims.get_animation("chop").length
	var yy=[]
	v.mod.bow=1.0
	var ts=[1.09,1.2,1.27,1.31,1.38,1.6]; var tt=0.0
	for k in 6:
		while tt<ts[k]: al.tick(1/60.0,0); v.tick(1/60.0,0); tt+=1/60.0; await process_frame
		await process_frame; await process_frame
		var g=root.get_texture().get_image(); g.convert(Image.FORMAT_RGB8); im.blit_rect(g,Rect2i(0,0,500,500),Vector2i((k%3)*500,(k/3)*500))
	print(" leher ", v.bone_pos("Neck")-E, " kepala ", v.bone_pos("Head")-E)
	im.save_png(G.args.out); quit()
