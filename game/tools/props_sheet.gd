extends SceneTree
func _init():
	var out=OS.get_cmdline_user_args()[0]
	await process_frame
	var vp=root; var w=Node3D.new(); vp.add_child(w)
	var env=WorldEnvironment.new(); env.environment=Environment.new(); env.environment.background_mode=1; env.environment.background_color=Color(.3,.35,.4); env.environment.ambient_light_source=2; env.environment.ambient_light_color=Color.WHITE; env.environment.ambient_light_energy=.6; w.add_child(env)
	var l=DirectionalLight3D.new(); l.rotation_degrees=Vector3(-50,30,0); w.add_child(l)
	var fs=[]; for f in DirAccess.get_files_at("res://assets/props"): if f.ends_with(".glb"): fs.append(f)
	fs.sort(); var i=0
	var m=StandardMaterial3D.new(); m.vertex_color_use_as_albedo=true
	for f in fs:
		var n=load("res://assets/props/"+f).instantiate(); w.add_child(n)
		var mi=n.find_children("*","MeshInstance3D",true,false)[0]; mi.material_override=m
		var bb=mi.mesh.get_aabb(); var s=1.0
		var p=Vector3((i%9)*4.0,0,(i/9)*4.5); n.position=p
		if bb.size.length()>4.5: s=4.0/bb.size.length(); n.scale=Vector3.ONE*s
		var a=MeshInstance3D.new(); var bm=BoxMesh.new(); bm.size=Vector3(.08,.05,1.0); a.mesh=bm; a.position=p+Vector3(0,.02,1.2+bb.size.z*s*.3); w.add_child(a)
		var lb=Label3D.new(); lb.text="%s\n%.2f %.2f %.2f"%[f.get_basename(),bb.size.x,bb.size.y,bb.size.z]; lb.font_size=44; lb.position=p+Vector3(0,2.3,0); lb.billboard=1; lb.no_depth_test=true; w.add_child(lb)
		i+=1
	var c=Camera3D.new(); c.position=Vector3(16,22,29); w.add_child(c); c.look_at(Vector3(16,0,8.5)); c.fov=48
	for k in 6: await process_frame
	root.get_texture().get_image().save_png(out); quit()
