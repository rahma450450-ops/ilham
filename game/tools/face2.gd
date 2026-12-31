extends SceneTree
func mat(id,k):
	var m=StandardMaterial3D.new(); m.roughness=.8
	if k=="gore": m.albedo_color=Color(.4,0,0); return m
	m.albedo_texture=load("res://assets/chars/%s_%s_c.png"%[id,k])
	if k in ["hair","gown"] or k.begins_with("opacity"): m.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR; m.alpha_scissor_threshold=.5; m.cull_mode=BaseMaterial3D.CULL_DISABLED
	if FileAccess.file_exists("res://assets/chars/%s_%s_e.png.import"%[id,k]): m.emission_enabled=true; m.emission_texture=load("res://assets/chars/%s_%s_e.png"%[id,k]); m.emission_energy_multiplier=1.2
	return m
func _initialize():
	var a=OS.get_cmdline_user_args(); root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED; root.size=Vector2i(1400,700)
	var w=Node3D.new(); root.add_child(w)
	var e=WorldEnvironment.new(); e.environment=Environment.new(); e.environment.background_mode=Environment.BG_COLOR; e.environment.background_color=Color(.25,.27,.3); e.environment.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR; e.environment.ambient_light_color=Color.WHITE; e.environment.ambient_light_energy=.5; w.add_child(e)
	var l=DirectionalLight3D.new(); l.rotation_degrees=Vector3(-30,20,0); w.add_child(l)
	var c=Camera3D.new(); c.projection=Camera3D.PROJECTION_ORTHOGONAL; c.size=2.2; w.add_child(c); c.position=Vector3(1.6,.95,20); c.current=true
	var ps=load("res://assets/chars/%s.glb"%a[1]); var lib=load("res://assets/anims.res")
	for i in [3,4]:
		var n=ps.instantiate(); w.add_child(n); n.position=Vector3(i*.95-.3,0,0); n.rotation_degrees.y=[0,40,180,0,25][i]
		var sk:Skeleton3D=n.find_children("*","Skeleton3D")[0]
		if i<3:
			var ap=AnimationPlayer.new(); sk.get_parent().add_child(ap); ap.add_animation_library("",lib); ap.root_node=ap.get_path_to(sk.get_parent()); ap.play(["idle_f","z_idle","z_run"][i]); ap.seek(.4,true); ap.pause()
		else:
			n.scale=Vector3.ONE*4.6; n.position=Vector3((i-3)*1.35+1.9,-6.25 if a[1]=="hantu" else -7.0,0)
			if i==4: var mh=n.find_child("MHead"); mh.set("blend_shapes/"+a[3],float(a[2]))
		for m in n.find_children("*","MeshInstance3D"):
			for s in m.mesh.get_surface_count(): m.set_surface_override_material(s,mat(a[1],m.mesh.surface_get_material(s).resource_name))
	for i in 6: await process_frame
	root.get_texture().get_image().save_png(a[0]); quit()
