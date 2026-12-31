extends SceneTree
# Membangun assets/anims.res + assets/fingers.json dari anims.json hasil retarget
func _initialize():
	var d=JSON.parse_string(FileAccess.get_file_as_string(OS.get_cmdline_user_args()[0]))
	var lib=AnimationLibrary.new()
	for n in d.anims:
		var a=d.anims[n]; var an=Animation.new(); var L=a.tr.pos.size(); var fps=float(a.fps)
		var step=2 if L>200 else 1
		an.length=(L-1)/fps; an.loop_mode=Animation.LOOP_LINEAR if a.loop else Animation.LOOP_NONE
		for b in a.tr:
			var ti=an.add_track(Animation.TYPE_POSITION_3D if b=="pos" else Animation.TYPE_ROTATION_3D)
			an.track_set_path(ti,"Skeleton3D:"+("Pelvis" if b=="pos" else b))
			var i=0
			while true:
				var v=a.tr[b][i]
				if b=="pos": an.position_track_insert_key(ti,i/fps,Vector3(v[0],v[1],v[2]))
				else: an.rotation_track_insert_key(ti,i/fps,Quaternion(v[0],v[1],v[2],v[3]).normalized())
				if i==L-1: break
				i=min(i+step,L-1)
		if a.has("speed"): an.set_meta("speed",a.speed)
		lib.add_animation(n,an)
	ResourceSaver.save(lib,"res://assets/anims.res",ResourceSaver.FLAG_COMPRESS)
	var f=FileAccess.open("res://assets/fingers.json",FileAccess.WRITE); f.store_string(JSON.stringify(d.fingers)); f.close(); print("anims ",lib.get_animation_list().size()); quit()
