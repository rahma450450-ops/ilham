extends SceneTree
# uji sentuhan jari: joystick, kamera, tombol, dan semua mini-game (butuh --fixed-fps 60; gambar dimatikan)
var m
func tch(i,p,d): var e=InputEventScreenTouch.new(); e.index=i; e.position=p; e.pressed=d; Input.parse_input_event(e)
func drg(i,p,r): var e=InputEventScreenDrag.new(); e.index=i; e.position=p; e.relative=r; Input.parse_input_event(e)
func fr(n): for k in n: await process_frame
func tap(p): tch(0,p,true); await fr(3); tch(0,p,false); await fr(3)
func swipe(a,b,n): 
	tch(0,a,true); await fr(2)
	for k in n: var q=a.lerp(b,(k+1.0)/n); drg(0,q,(b-a)/n); await fr(1)
	tch(0,b,false); await fr(2)
func ok(n,c): print("OK   " if c else "GAGAL ",n)
func _initialize():
	await process_frame
	RenderingServer.render_loop_enabled=false; change_scene_to_file("res://main.tscn")
	while current_scene==null or current_scene.get("m")==null or current_scene.m.phase!="play": await process_frame
	m=current_scene.m; var s=m.sim; await fr(20)
	for p in s.P: if p.i>0: p.alive=p.role==1; p.cd=9999
	s.P[0].role=0; m.role=0
	var p0=m.pos; var y0=m.yaw
	tch(0,Vector2(150,560),true); await fr(2); drg(0,Vector2(150,480),Vector2(0,-80)); await fr(2)
	tch(1,Vector2(800,300),true); await fr(2); for k in 10: drg(1,Vector2(800+k*12,300),Vector2(12,0)); await fr(1)
	await fr(30); var d1=m.pos.distance_to(p0); ok("joystick + kamera bersamaan  jarak=%.2f putar=%.2f"%[d1,m.yaw-y0],d1>.5 and absf(m.yaw-y0)>.1)
	tch(1,Vector2(920,300),false); tch(0,Vector2(150,480),false); await fr(10); var pa=m.pos; await fr(30); ok("lepas jari berhenti",m.pos.distance_to(pa)<.6)
	var t0=m.A[0].torch_on; await tap(m.hud.B.senter.p); await fr(20); ok("tombol senter",m.A[0].torch_on!=t0)
	await tap(m.hud.B.peta.p); ok("tombol peta",m.hud.big_map); await tap(Vector2(640,400)); ok("tutup peta",not m.hud.big_map)
	var u=m.tui; var win=[false]; u.finished.connect(func(o): win[0]=o)
	for k in [] if root.get_node("G").args.has("nomini") else ["kabel","brankas","uang","genset","radio","darah","padam","kutukan"]:
		win[0]=false; u.open(k); u.queue_redraw(); u.R=Rect2((u.size-Vector2(760,540))*.5,Vector2(760,540)); await fr(3)
		var S=u.S; var R=u.R; var lim=0
		match k:
			"kabel":
				for i in 4: for j in 4: if S.r[j]==S.l[i]: await swipe(u._kb(0,i),u._kb(1,j),8)
			"brankas":
				var c=R.position+Vector2(R.size.x*.5,R.size.y*.56); var a=0.0; tch(0,c+Vector2(110,0),true); await fr(2)
				while u.win<0 and lim<2500:
					lim+=1; var cur=fposmod(-S.a/TAU*40,40); var df=wrapf(S.c[S.i]-cur,-20,20); a-=clampf(df,-1,1)*.05; drg(0,c+Vector2.from_angle(a)*110,Vector2.ZERO); await fr(1)
				tch(0,c,false)
			"uang":
				var o=range(8); o.sort_custom(func(x,y): return S.v[x]<S.v[y]); for i in o: await tap(u._st(i).get_center())
			"genset":
				while u.win<0 and lim<4000:
					lim+=1; await fr(1); if absf(.5+.5*sin(u._t*(2.2+S.n*.7))-S.z)<S.w*.3: tch(0,R.get_center(),true); await fr(1); tch(0,R.get_center(),false); await fr(6)
			"radio": var x=R.position.x+70; await swipe(Vector2(x+.1*(R.size.x-140),R.position.y+340),Vector2(x+S.g*(R.size.x-140),R.position.y+340),20); await fr(80)
			"darah":
				for a in S.a:
					var q=R.position+a[0]*R.size; tch(0,q,true); await fr(2)
					for z in 40: drg(0,q+Vector2(sin(z*1.6)*50,0),Vector2.ZERO); await fr(1)
					tch(0,q,false); await fr(2)
			"padam": for i in 6: if not S.a[i]: await tap(u._sw(i).get_center())
			"kutukan": for i in 3: tch(0,u._cndl(i),true); await fr(50); tch(0,u._cndl(i),false); await fr(2)
		await fr(60); ok("mini-game "+k,win[0]); if u.visible: u.close(false)
	# bunuh lewat tombol
	for p in s.P: if p.i>0: p.role=1 if p.i==1 else 0; p.alive=true; m.A[p.i].alive=true
	s.P[0].role=1; m.role=1; s.P[0].cd=0; m.cd=0; m.mates=[1]
	for k in 60: # interpolasi memakai jam nyata
		OS.delay_msec(12); s.P[3].pos=m.w.near_free(m.pos+Vector2(.8,0)); await fr(1)
		if m.hud.B.bunuh.en: break
	print("  diag cd=",m.cd," aku=",m.pos," hostpos=",s.P[0].pos," v=",s.P[3].pos," p2=",m.A[3].p2," hidup=",m.A[3].alive,s.P[3].alive," aku hidup=",m.A[0].alive," fase=",s.phase,"/",m.phase," mates=",m.mates," sab=",m.sab," peran=",m.role," los=",m.w.los(m.pos,m.A[3].p2)); print("  bunuh terlihat=",m.hud.B.bunuh.vis," aktif=",m.hud.B.bunuh.en); await tap(m.hud.B.bunuh.p); await fr(20); ok("tombol bunuh",s.P.any(func(q): return q.i>0 and not q.alive))
	await fr(60); print("  lapor terlihat=",m.hud.B.lapor.vis); await tap(m.hud.B.lapor.p); await fr(30); ok("tombol lapor -> sidang",m.phase=="meet"); if m.phase!="meet": quit(); return
	await fr(420)
	# sidang: tunggu vote dibuka, pilih orang, kirim chat cepat, vote
	var b=null; while m.mui==null: await fr(1)
	for k in 1300: 
		await fr(1); if s.phase!="meet" or s.pt<30: break
	var btn=[]; _find(m.mui,btn); print("  tombol sidang: ",btn.map(func(q): return q.text).filter(func(q): return q!=""))
	var cards=btn.filter(func(q): return q.text=="" and q.is_visible_in_tree() and not q.disabled); if cards.size()>2: await tap(cards[2].get_global_rect().get_center())
	for q in btn: if "PENGGAL" in q.text: await fr(5); await tap(q.get_global_rect().get_center()); print("  ditekan: ",q.text," mati=",q.disabled)
	await fr(20); ok("vote terkirim",s.votes.has(0) if "votes" in s else (s.meet.has("votes") and s.meet.votes.has(0))); print("  meet=",str(s.meet).left(300)); quit()
func _find(n,o): 
	for c in n.get_children(): 
		if c is Button: o.append(c)
		_find(c,o)
