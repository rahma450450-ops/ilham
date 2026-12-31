extends SceneTree
var Tm=0.0
# uji LAN waktu nyata: --host/--join=IP/--scan --auto --n=jumlah orang ditunggu --end=detik --quit=detik keluar
func _initialize():
	await process_frame
	var G=root.get_node("G"); var N=root.get_node("Net"); var T=0.0; var last=""; var t0=Time.get_ticks_msec(); var started=false; var tag=G.args.get("tag","?"); var lt=0.0; var joined=false; var restart=false
	RenderingServer.render_loop_enabled=false; Engine.max_fps=60
	N.found_changed.connect(func(): print(tag," TEMU ",N.found))
	N.lost.connect(func(x): print(tag," PUTUS ",x)); N.lobby.connect(func(): print(tag," LOBI n=",N.slots.size()," orang=",N.slots.filter(func(s): return s.peer!=0).size()," my=",N.my))
	N.event.connect(func(e,a): if not e in ["say","lamp","sfx","task","bar","step"]: print(tag," %.1f EV "%T,e," ",str(a).left(110)))
	change_scene_to_file("res://main.tscn")
	while T<float(G.args.get("end","50")):
		await process_frame; T=(Time.get_ticks_msec()-t0)/1000.0; Tm=T
		if current_scene==null: continue
		if G.args.has("scan") and not joined and N.found.size(): joined=true; G.cfg.name=tag; var ip=N.found.keys()[0] if N.found is Dictionary else N.found[0].ip; print(tag," GABUNG ",ip); N.join(str(ip))
		if N.mode=="host" and not started and N.slots.filter(func(s): return s.peer!=0).size()>=int(G.args.get("n","2")): started=true; current_scene._go()
		var m=current_scene.get("m")
		if m and T-lt>4: lt=T; var p=[]; for a in m.A: p.append("%.1f,%.1f%s"%[a.position.x,a.position.z,"" if a.alive else "x"]); print(tag," %.0f "%T,m.phase," peran=",m.role," me=",m.me," ",p)
		if G.args.has("quit") and T>float(G.args.quit): print(tag," KELUAR"); break
	print(tag," SELESAI fps=",Engine.get_frames_per_second()); quit()
