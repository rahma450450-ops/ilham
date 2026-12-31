extends SceneTree
# godot --path . -s tools/prev.gd -- prev.json out.png avatar rows start
func mat(id,k):
	var m=StandardMaterial3D.new()
	if k=="gore": m.albedo_color=Color(.4,0,0); return m
	m.albedo_texture=load("res://assets/chars/%s_%s_c.png"%[id,k])
	if k.begins_with("opacity"): m.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR; m.alpha_scissor_threshold=.4; m.cull_mode=BaseMaterial3D.CULL_DISABLED
	return m
func _initialize():
	var a=OS.get_cmdline_user_args(); var d=JSON.parse_string(FileAccess.get_file_as_string(a[0])); var keys=d.keys().slice(int(a[4]),int(a[4])+int(a[3]))
	root.size=Vector2i(1800,keys.size()*230); root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
	var w=Node3D.new(); root.add_child(w)
	var e=WorldEnvironment.new(); e.environment=Environment.new(); e.environment.background_mode=Environment.BG_COLOR; e.environment.background_color=Color(.35,.4,.45); e.environment.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR; e.environment.ambient_light_color=Color.WHITE; e.environment.ambient_light_energy=.6; w.add_child(e)
	var l=DirectionalLight3D.new(); l.rotation_degrees=Vector3(-40,30,0); w.add_child(l)
	var c=Camera3D.new(); c.projection=Camera3D.PROJECTION_ORTHOGONAL; c.size=keys.size()*2.3; w.add_child(c); c.position=Vector3(8.8,-(keys.size()-1)*2.3/2+1.0,30); c.current=true
	var ps=load("res://assets/chars/%s.glb"%a[2])
	for r in keys.size():
		var o=d[keys[r]]
		for i in o.pos.size():
			var n=ps.instantiate(); w.add_child(n); n.position=Vector3(i*1.6,-r*2.3,0); n.rotation_degrees.y=35
			var sk:Skeleton3D=n.find_children("*","Skeleton3D")[0]
			for b in o:
				if b=="pos": sk.set_bone_pose_position(sk.find_bone("Pelvis"),Vector3(o.pos[i][0],o.pos[i][1],o.pos[i][2])); continue
				var q=o[b][i]; sk.set_bone_pose_rotation(sk.find_bone(b),Quaternion(q[0],q[1],q[2],q[3]).normalized())
			for m in n.find_children("*","MeshInstance3D"):
				for s in m.mesh.get_surface_count(): m.set_surface_override_material(s,mat(a[2],m.mesh.surface_get_material(s).resource_name))
		var lb=Label3D.new(); lb.text=keys[r]; lb.pixel_size=.006; lb.position=Vector3(1.5,-r*2.3+2.05,3); w.add_child(lb)
	for i in 6: await process_frame
	root.get_texture().get_image().save_png(a[1]); quit()
