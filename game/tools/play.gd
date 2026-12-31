extends SceneTree
# jalankan game penuh; --at=detik,detik --out=prefix  (butuh --fixed-fps 60)
var T=0.0; var shots=[]; var out=""; var busy=false; var k=0; var endt=0.0; var G
func _initialize():
	await process_frame
	G=root.get_node("G"); out=G.args.get("out",""); for s in G.args.get("at","").split(",",false): shots.append(float(s))
	endt=float(G.args.get("end", str((shots[-1] if shots.size() else 5.0)+.2)))
	RenderingServer.render_loop_enabled=false   # layar hanya digambar menjelang tangkapan
	change_scene_to_file("res://main.tscn")
	var warm=0
	while true:
		await process_frame
		if current_scene==null: continue
		T+=1/60.0
		_drive()
		if k<shots.size() and T>=shots[k]-.1: RenderingServer.render_loop_enabled=true; warm+=1
		if k<shots.size() and T>=shots[k] and warm>5:
			root.get_texture().get_image().save_jpg(out+"%d.jpg"%k,.9); k+=1; warm=0; RenderingServer.render_loop_enabled=false
			print("shot ",k-1," t=",snappedf(T,.1)," ",_info())
		if G.args.has('tamat'):
			var m=current_scene.get('m')
			if m and m.phase!=lp: lp=m.phase; log.append('%.0f:%s'%[T,lp])
			if m and m.phase=='end': te+=1
			if te==100: RenderingServer.render_loop_enabled=true
			if te>110: root.get_texture().get_image().save_jpg(out+'e.jpg',.9); print('TAMAT t=%.0f '%T,log); for i in 30: await process_frame
			if te>110:
				_btn(current_scene); await process_frame; for i in 90: await process_frame
				print('sesudah: m=',current_scene.m,' menu=',current_scene.menu.page if current_scene.menu else '-'); break
		if T>endt: break
	print("AKHIR ",_info()); quit()
func _info():
	var m=current_scene.get("m") if current_scene else null
	if m==null: return "menu"
	return "fase=%s peran=%s pt=%.1f hidup=%s tugas=%s"%[m.phase,m.role,m.pt,m.A.filter(func(a): return a.alive).size(),m.hud.bar]
var lp=''; var log=[]; var te=0
func _btn(n):
	for c in n.get_children():
		if c is Button and c.is_visible_in_tree(): print('tombol: ',c.text); if 'LAGI' in c.text.to_upper() or 'LOBI' in c.text.to_upper(): c.pressed.emit(); return true
		if _btn(c): return true
	return false
# --kb=tinggi : keyboard tiruan, kolom ketik difokuskan
func _foc(n):
	for c in n.get_children():
		if c is LineEdit: c.grab_focus(); return true
		if _foc(c): return true
	return false
var done={}
func _drive():
	if G.args.has('kb') and T>float(G.args.get('kt','1')): _foc(current_scene)
	var m=current_scene.get("m") if current_scene else null
	if m==null or m.sim==null: return
	if G.args.has("role") and not done.has("role"):
		done.role=true; var r=int(G.args.role); var s=m.sim
		if s.P[0].role!=r:
			for p in s.P: if p.role==r: p.role=s.P[0].role; p.tasks=s.P[0].tasks; break
			s.P[0].role=r; if r!=1 and s.P[0].tasks.is_empty(): s._deal(s.P[0])
			s._count(); m.role=r; m.mates=s.mates(0); m.my_tasks=s.P[0].tasks if r!=1 else []; m._markers()
	if G.args.has("force") and T>float(G.args.get("ft","8")) and not done.has("f"):
		done.f=true
		match G.args.force:
			"killme": for p in m.sim.P: if p.role==1 and p.i!=0: p.cd=0; p.pos=m.pos+Vector2(.9,0); m.sim.kill(p.i,0); break
			"kill": m.sim.P[0].cd=0; for p in m.sim.P: if p.role!=1 and p.i!=0: p.pos=m.w.near_free(m.pos+Vector2(sin(m.yaw),cos(m.yaw))*1.2); m.sim.kill(0,p.i); break
			"meet": for p in m.sim.P: if p.role!=1 and p.i!=0: p.alive=false; m.A[p.i].alive=false; m.sim.meeting(0,{"v":p.i,"k":1,"pos":p.pos,"t":m.sim.t,"room":m.w.room_at(p.pos)}); break
			"exec":
				var x=-1
				for p in m.sim.P: if p.i!=0 and (p.role==1)==G.args.has("g"): x=p.i
				m.sim.meet={"out":x,"log":[],"by":0,"v":-1}; m.sim.phase="tally"; m.sim.pt=0
			"task": m.tui.open(G.args.t)
			"scare": m.scare_face(float(G.args.get("d","1.6")))
			"app":
				for z in 60:
					m.role=0; m._ambient_scare()
					if is_instance_valid(m._app): print("penampakan ",m._app.position," aku ",m.pos); break
			"padam": m.sim.sab_cd=0; for p in m.sim.P: if p.role==1: m.sim.sabotage(p.i,"padam")
			"map": m.hud.big_map=true
			"pause": m._pause()
