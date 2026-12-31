extends SceneTree
func _init():
	await process_frame
	var G=root.get_node("G"); var out=G.args.get("out","")
	for m in ([int(G.args.map)] if G.args.has("map") else range(4)):
		var w=load("res://scripts/world.gd").new(); root.add_child(w); var t=Time.get_ticks_msec(); w.build(m); t=Time.get_ticks_msec()-t
		var bad=0; var dis=0
		for p in w.astar.get_point_ids(): if w.astar.is_point_disabled(p): dis+=1
		for q in w.tasks+[w.panel,w.altar]:
			if q.is_empty(): print("  KOSONG!"); bad+=1; continue
			var pa=w.path(w.bell.pos+Vector2(1,1),q.pos)
			if pa.is_empty() or pa[-1].distance_to(q.pos)>.9: bad+=1; print("  tak terjangkau ",q)
		for i in w.rooms.size():
			var c=w.room_center(i); if w.path(w.bell.pos+Vector2(1,1),c).is_empty(): bad+=1; print("  ruang terputus ",w.rooms[i].name)
		var want=0; var got=0
		for r in w.rooms: want+=r.props.size(); got+=r.get("pl",[]).size()
		print(w.data.name," ms=",t," tugas=",w.tasks.size()," buruk=",bad," titik=",w.astar.get_point_count()," mati=",dis," prop=",got,"/",want," vents=",w.vents, " lampu=",w.lights.size())
		if out!="":
			var c=Camera3D.new(); root.add_child(c); c.projection=1; c.size=w.H+2; c.position=Vector3(w.W/2.0,40,w.H/2.0); c.rotation_degrees=Vector3(-90,0,0); c.current=true; c.far=100; c.near=36.9 if G.args.has("roof") else 37.4
			w.env.fog_enabled=false; w.env.ambient_light_energy=.9; for l in w.lights: l.n.distance_fade_enabled=false
			for i in 4: await process_frame
			for l in w.lights: l.n.visible=true
			for l in w.vents: var d=MeshInstance3D.new(); d.mesh=SphereMesh.new(); d.position=Vector3(l.x,.5,l.y); d.material_override=G.glow_mat(Color(1,0,1)); w.add_child(d)
			for l in w.tasks: var d=MeshInstance3D.new(); d.mesh=BoxMesh.new(); d.scale=Vector3.ONE*.4; d.position=Vector3(l.pos.x,.5,l.pos.y); d.material_override=G.glow_mat(Color(0,1,0)); w.add_child(d)
			await process_frame; await process_frame
			root.get_texture().get_image().save_png(out+"%d.png"%m); c.queue_free()
		w.queue_free(); await process_frame
	quit()
