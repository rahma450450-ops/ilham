class_name Match extends Node3D
## Pertandingan dari sudut pandang pemain ini: dunia, karakter, kamera, kontrol, adegan.
signal leave
var w: World
var sim: HostSim
var A: Array = []
var me := 0
var role := G.WARGA
var mates: Array = []
var my_tasks: Array = []
var my_done: Array = []
var phase := ""
var pt := 0.0
var hunt := false
var rules := {}
var slots: Array = []
var gen := 0
var pos := Vector2.ZERO
var vel := Vector2.ZERO
var yaw := 0.0
var pitch := -.08
var stam := 1.0
var stun := 0.0
var cd := 0.0
var cdm := 1.0
var bell := 1
var pow_left := 1
var sab := ""
var sab_t := 0.0
var sab_cd := 20.0
var ctx := {}
var bodies := {}
var spec := 0
var stage: Stage
var cam: Camera3D
var hud: Hud
var tui: TaskUI
var mui: MeetUI
var ov: CanvasLayer
var hl: CanvasLayer
var vhs: ShaderMaterial
var shake := 0.0
var glitch := 0.0
var red := 0.0
var fade := 0.0
var fade_to := 0.0
var cine = null      # {pos, look, fov} kamera sinematik
var cine_k := 0.0
var marks: Array = []
var scare_t := 60.0
var talk_i := -1
var talk_t := 0.0
var _st := 0.0
var _sn := 0.0
var _hb := 0.0
var _cam_d := 2.3
var _bob := 0.0
var _busy := false
var _cur_task := -1
var _roomlog: Array = []
var _app: Rig
var _scene_id := 0
var t := 0.0
var ended := false
var _scare_on := false
var end_panel: Control
var auto := false
var _auto_bot := {}
var round_t := 0.0

func nm(i: int) -> String: return slots[i].name if i >= 0 and i < slots.size() else "?"

func begin():
	slots = Net.slots.duplicate(true); rules = Net.rules.duplicate(); me = Net.my; hunt = rules.mode >= G.BURU; spec = me
	auto = G.args.has("auto")
	w = World.new(); add_child(w); w.build(rules.map); stage = Stage.new(); add_child(stage)
	for i in slots.size():
		var a := Actor.new(); add_child(a); a.setup(i, slots[i].chr, w); a.net = i != me; a.is_me = i == me; a.name3.text = slots[i].name if i != me else ""; a.place(w.spawns[i % w.spawns.size()]); A.append(a)
	cam = Camera3D.new(); cam.fov = 70; cam.near = .06; cam.far = 70; add_child(cam); cam.current = true
	hl = CanvasLayer.new(); hl.layer = 10; add_child(hl)
	hud = Hud.new(); hud.m = self; hl.add_child(hud); hud.pressed.connect(_press); hud.visible = false
	tui = TaskUI.new(); hl.add_child(tui); tui.visible = false; tui.finished.connect(_task_end)
	var vl := CanvasLayer.new(); vl.layer = 5; add_child(vl); var cr := ColorRect.new(); vhs = ShaderMaterial.new(); vhs.shader = load("res://shaders/vhs.gdshader"); cr.material = vhs; cr.mouse_filter = Control.MOUSE_FILTER_IGNORE; vl.add_child(UI.full(cr))
	ov = CanvasLayer.new(); ov.layer = 20; add_child(ov)
	Net.event.connect(_ev); Net.snap.connect(_snap); fade = 1.0; fade_to = 1.0
	if Net.is_host(): Net.request.connect(func(i, e, a): if sim: sim.req(i, e, a))
	Snd.music(w.data.music); Snd.loop("drone", "drone", -20); if w.data.rain: Snd.loop("hujan", "rain", -14)
	scare_t = randf_range(35, 60)

func host_start(): # dipanggil host setelah semua siap
	sim = HostSim.new(); sim.setup(w, slots, rules); sim.start()

func _exit_tree(): Snd.stop_loops()

# ================= jaringan =================
func _snap(d: PackedFloat32Array):
	if d.size() < 2 or int(d[0]) != gen: return
	round_t = d[1]; var now := Time.get_ticks_msec() / 1000.0
	for i in A.size():
		var k := 2 + i * 5
		if i == me or k + 4 >= d.size() or not A[i].alive: continue
		var fl := int(d[k + 4]); A[i].push_state(now, d[k], d[k + 1], d[k + 2], d[k + 3], fl); A[i].set_meta("do", fl & 2)

func _ev(ev: String, a: Array):
	match ev:
		"role":
			role = a[0]; mates = a[1]; my_tasks = a[2]; my_done = []; cd = 12.0; cdm = 12.0; _markers()
			for j in mates: if j != me: A[j].name3.modulate = Color(1, .25, .2)
		"tasks": my_tasks = a[0]; my_done = a[1]; _markers()
		"tdone": if not a[0] in my_done: my_done.append(a[0]); _markers()
		"prog": hud.bar = [a[0], a[1]]
		"phase": _phase(a)
		"place":
			gen = a[0]
			for i in A.size():
				A[i].place(Vector2(a[1][i][0], a[1][i][1]), a[1][i][2])
				if A[i].alive: A[i].rig.stop(); A[i].look_target = null
				if hunt and A[i].alive and i in mates: A[i].form(true)
			pos = A[me].p2; yaw = a[1][me][2]; vel = Vector2.ZERO
		"setpos": pos = Vector2(a[0], a[1])
		"kill": _kill(a)
		"prot":
			var p: Vector3 = A[a[1]].global_position
			if a[0] == me: hud.toast("Dia dilindungi jimat Penjaga! Seranganmu gagal.", UI.RED); cd = 10; cdm = 10; stun = 1; glitch = .6
			if a[1] == me: hud.toast("JIMAT PENJAGA MENYELAMATKANMU! %s adalah HANTU!" % nm(a[0]), Color("58c8ff"), 6); red = .6; shake = .6
			Snd.at("glass", p); Snd.at("scream_ghost", p, -4); A[a[0]].form(true, 1.4)
		"turn":
			var i: int = a[0]; A[i].alive = true; A[i].form(true); A[i].rig.stop(); A[i].place(A[i].p2, A[i].yaw); Snd.at("ghost_moan", A[i].global_position); mates.append(i) if role == G.HANTU or i == me else null
			if i == me:
				role = G.HANTU; mates = []
				for j in A.size(): if A[j].alive and A[j].rig.ghost: mates.append(j)
			if i == me: cd = 10; cdm = 10; pos = A[me].p2; my_tasks = []; _markers(); cine = null; hud.toast("KAMU BANGKIT SEBAGAI HANTU. Habisi yang tersisa.", UI.RED, 5); Snd.ui("scream_ghost"); glitch = 1
			else: hud.toast("%s bangkit sebagai HANTU..." % nm(i), UI.RED)
		"vent":
			for q in [w.vents[a[1]], w.vents[a[2]]]: if cam.global_position.distance_to(Vector3(q.x, 1, q.y)) < 16: Snd.at("whisper2", Vector3(q.x, .5, q.y), -2)
			var p := w.vents[a[2]] as Vector2; A[a[0]].buf.clear(); A[a[0]].p2 = p
			if a[0] == me: pos = p; glitch = .8
		"sab":
			sab = a[0]; sab_t = a[1]; sab_cd = 55
			if sab == "padam":
				w.set_dark(true); Snd.ui("power_off"); hud.toast("LISTRIK PADAM! Perbaiki panel di %s." % w.data.panel, UI.RED, 5)
				if role != G.HANTU: w.env.ambient_light_energy = .10
			else: Snd.ui("bell"); hud.toast("KUTUKAN DIMULAI! Nyalakan lilin di %s sebelum waktu habis!" % w.data.altar, UI.RED, 6); Snd.loop("kutuk", "heart_fast", -6)
			glitch = .7
		"fix":
			if sab == "padam" and a[0] != "": Snd.ui("power_on"); hud.toast("Listrik menyala lagi.")
			if sab == "kutukan" and a[0] != "": hud.toast("Kutukan dipatahkan%s." % (" oleh " + nm(a[1]) if a.size() > 1 else "")); Snd.ui("ui_ok")
			sab = ""; w.set_dark(false); w.env.ambient_light_energy = World.AMB; Snd.loop("kutuk", "", 0)
			if tui.kind in ["padam", "kutukan"]: tui.close()
		"seer":
			var g: bool = a[1]; hud.toast("TERAWANGAN: %s %s" % [nm(a[0]), "adalah HANTU!" if g else "bukan hantu. Auranya bersih."], UI.RED if g else Color(.6, 1, .6), 7); pow_left = 0; Snd.ui("sting2" if g else "ui_deep"); A[a[0]].name3.modulate = UI.RED if g else Color(.5, 1, .6)
		"guard": pow_left = 0; hud.toast("Jimatmu melindungi %s selama 40 detik." % nm(a[0]), Color("58c8ff")); Snd.ui("ui_deep")
		"say":
			if mui: mui.add_line(a[0], a[1])
			talk_i = a[0]; talk_t = clampf(a[1].length() * .055, 1.4, 4.2); _speak(a[0], a[1])
		"voted": if mui: mui.mark(a[0])
		"left": hud.toast("%s keluar. Komputer mengambil alih." % nm(a[0]))
		"end": _end(a)

func _phase(a: Array):
	phase = a[0]; pt = a[1]; _scene_id += 1; talk_i = -1
	for x in A: x.frozen = phase in ["meet", "tally", "exec"]; x.human.talk = 0; x.human.fear = 0; x.name3.visible = phase == "play" and x.alive
	if phase != "play": hud.active = false; hud.visible = false; hud.big_map = false; hud.release(); _scare_on = false
	match phase:
		"intro": _intro()
		"play":
			if mui: mui.queue_free(); mui = null
			_clear_bodies(); cine = null; fade = 1; fade_to = 0; hud.visible = true; hud.active = not auto; hud.release(); stage.need_algojo().visible = false; pow_left = 1; cd = maxf(cd, 12); cdm = maxf(cd, 1); sab_cd = maxf(sab_cd, 15); Snd.music("mus_kejar" if hunt else w.data.music)
			for x in A: if x.alive: x.visible = true; x.rig.mod.bow = 0; x.name3.visible = true
			if not A[me].alive: _next_spec()
		"meet": _meet(a)
		"tally": if mui: mui.tally(a[2], a[3], a[4])
		"exec": _exec(a[2], a[3], a[4])

# ================= alur =================
func _clear_ov(): for c in ov.get_children(): c.queue_free()

func _intro():
	hud.visible = false; fade = 1; fade_to = .0
	var c := Control.new(); ov.add_child(UI.full(c)); var bg := ColorRect.new(); bg.color = Color(.02, .01, .01, 1); c.add_child(UI.full(bg))
	var g := role == G.HANTU
	var tr := TextureRect.new(); tr.texture = UI.face(12 if g else slots[me].chr); tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; c.add_child(UI.at(tr, .5, .5, .5, .5, -110, -260, 110, -40))
	c.add_child(UI.at(UI.lab("KAMU ADALAH", 26, UI.DIM, "special-elite", 1), 0, .5, 1, .5, 0, -26, 0, 10)); c.add_child(UI.at(UI.lab(G.ROLE_NAMES[role], 92, G.ROLE_COL[role], "nosifer" if g else "special-elite", 1), 0, .5, 1, .5, 0, 6, 0, 120))
	var tx: String = ["Selesaikan tugas. Laporkan mayat. Temukan hantunya sebelum kamu yang berikutnya.", "Menyamar. Bunuh saat tidak ada saksi. Fitnah orang lain di ruang sidang.", "Warga dengan mata batin. Sekali tiap ronde, dekati seseorang dan terawang dia.", "Warga pembawa jimat. Sekali tiap ronde, lindungi satu orang dari serangan hantu."][role]
	if hunt: tx = "Buru dan habisi semua warga sebelum fajar." if g else ("Hantu berkeliaran tanpa samaran. Selesaikan ritual atau bertahan sampai fajar." if rules.mode == G.BURU else "Yang terbunuh akan bangkit jadi hantu. Bertahan sampai fajar.")
	c.add_child(UI.at(UI.lab(tx, 22, UI.BONE, "", 1), 0, .5, 1, .5, 0, 128, 0, 160))
	if g and mates.size() > 1: c.add_child(UI.at(UI.lab("Sesama hantu: " + ", ".join(mates.filter(func(q): return q != me).map(func(q): return nm(q))), 22, UI.RED, "", 1), 0, .5, 1, .5, 0, 168, 0, 200))
	Snd.ui("sting1" if g else "sting3", -3); c.modulate.a = 0
	var tw := create_tween(); tw.tween_property(c, "modulate:a", 1.0, .5); tw.tween_interval(4.3); tw.tween_property(c, "modulate:a", 0.0, .8); tw.tween_callback(c.queue_free)

func _meet(a: Array):
	tui.close() if tui.kind != "" else null
	hud.active = false; hud.visible = false; hud.big_map = false; hud.release(); _clear_ov(); _end_apparition()
	var by: int = a[2]; var v: int = a[3]; var id := _scene_id
	Snd.music("mus_rapat"); Snd.ui("bell" if v < 0 else "sting4"); glitch = 1; red = .7 if v >= 0 else .0; fade = 0; fade_to = 0
	# papan pengumuman
	var c := Control.new(); ov.add_child(UI.full(c)); var bg := ColorRect.new(); bg.color = Color(.05, 0, 0, .86); c.add_child(UI.full(bg))
	c.add_child(UI.at(UI.lab("MAYAT DITEMUKAN" if v >= 0 else "LONCENG SIDANG", 78, UI.RED, "special-elite", 1), 0, .5, 1, .5, 0, -150, 0, -40))
	var h := UI.hb(24); h.alignment = BoxContainer.ALIGNMENT_CENTER; c.add_child(UI.at(h, 0, .5, 1, .5, 0, -20, 0, 150))
	for i in ([by] if v < 0 else [by, v]):
		var tr := TextureRect.new(); tr.texture = UI.face(slots[i].chr); tr.custom_minimum_size = Vector2(150, 150); tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; h.add_child(tr)
		if i == v: tr.modulate = Color(.7, .15, .12)
	c.add_child(UI.at(UI.lab("%s menemukan mayat %s" % [nm(by), nm(v)] if v >= 0 else "%s membunyikan lonceng" % nm(by), 26, UI.BONE, "", 1), 0, .5, 1, .5, 0, 160, 0, 200))
	await get_tree().create_timer(2.6).timeout
	if id != _scene_id or not is_inside_tree(): c.queue_free(); return
	c.queue_free(); fade = 1; fade_to = 0; _clear_bodies()
	var liv := []
	for i in A.size():
		var x: Actor = A[i]
		if x.alive: liv.append(i)
		else: x.visible = false
	for k in liv.size():
		var x: Actor = A[liv[k]]; var an := TAU * k / liv.size(); x.form(false) if not hunt else null; x.rig.stop(); x.frozen = true; x.place(Stage.MEET + Vector2(sin(an), cos(an)) * 2.55, an + PI); x.yaw = an + PI; x.look_target = Vector3(Stage.MEET.x, 1.2, Stage.MEET.y); x.torch_on = false; x.spot.visible = false; x.name3.visible = false
	cine = {"m": "orbit"}; mui = MeetUI.new(); hl.add_child(mui); mui.build(self, by, v, a[5], a[4], pt - 2.6)
	mui.voted.connect(func(x): Net.up("vote", [x])); mui.said.connect(func(tx): Net.up("say", [tx]))

func _speak(i: int, tx: String):
	if i < 0 or i >= A.size(): return
	var x: Actor = A[i]; x.human.talk = 1.0; var low := tx.to_lower()
	if x.human.act == "": x.human.play("talk_angry" if low.contains("hantu") or low.contains("bukan aku") or low.contains("!") else ["talk_neutral", "talk_nervous", "talk_excited", "deny"].pick_random(), 1.0, false, talk_t + .4)
	for q in A: if q.alive and q != x: q.look_target = x.global_position + Vector3(0, 1.55, 0)
	Snd.at(["hurt7", "hurt10"].pick_random(), x.global_position, -26, .7)

func _exec(x: int, g: bool, left: int):
	var id := _scene_id; var ok := func() -> bool: return id == _scene_id and is_inside_tree()
	fade_to = 1
	await get_tree().create_timer(.5).timeout
	if not ok.call(): return
	if mui: mui.queue_free(); mui = null
	Snd.music("mus_eksekusi"); fade_to = 0
	var E := Vector3(Stage.EXEC.x, 0, Stage.EXEC.y); var V: Actor = A[x]
	V.visible = true; V.form(false) if V.rig.ghost else null; V.frozen = true; V.torch_on = false; V.set_process(false); V.position = Vector3.ZERO; V.rotation = Vector3.ZERO; V.human.torch.visible = false; V.human.grip(false); V.human.mod.arm = 0
	ExecPose.setup(stage, V.human); var al := stage.need_algojo(); al.stop(); V.human.mod.bow = 1.0; V.human.play("kneel", 1, true); V.human.fear = .55
	var liv := []; for i in A.size(): if A[i].alive and i != x: liv.append(i)
	for k in liv.size():
		var an := PI * .62 + (TAU - PI * 1.24) * (k + .5) / liv.size(); var q: Actor = A[liv[k]]; q.rig.stop(); q.place(Stage.EXEC + Vector2(sin(an), cos(an)) * 3.7, an + PI); q.yaw = an + PI; q.look_target = E + Vector3(0, .8, 0); q.human.play("idle_nervous", 1, true) if k % 2 else null
	A[x].alive = false
	cine = {"m": "path", "a": E + Vector3(3.6, 3.1, 3.4), "b": E + Vector3(2.3, 1.9, 3.0), "l": E + Vector3(0, .8, 0), "d": 4.0, "t": 0.0, "fov": 55}
	var cap := UI.lab("%s DIJATUHI HUKUMAN PENGGAL" % nm(x).to_upper(), 40, UI.BONE, "special-elite", 1); cap.add_theme_constant_override("outline_size", 10); cap.add_theme_color_override("font_outline_color", Color.BLACK); ov.add_child(UI.at(cap, 0, 1, 1, 1, 0, -120, 0, -50))
	await _anim_wait(V.human, 2.6)
	if not ok.call(): return
	cine = {"m": "path", "a": E + Vector3(1.05, .52, .85), "b": E + Vector3(.80, .55, .62), "l": E + Vector3(0, .70, -.12), "d": 2.4, "t": 0.0, "fov": 42}; Snd.ui("breath", -2); V.human.talk = 1
	await _anim_wait(V.human, 2.0)
	if not ok.call(): return
	cap.queue_free(); cine = {"m": "path", "a": E + Vector3(2.7, 1.5, 1.9), "b": E + Vector3(2.1, 1.25, 1.7), "l": E + Vector3(-.15, 1.0, 0), "d": 2.5, "t": 0.0, "fov": 50}
	al.play("chop", 1.0, true); var up := false; var guard := 0.0; Snd.ui("drone", -10)
	while guard < 4.0:
		await get_tree().process_frame
		if not ok.call(): return
		var dt := get_process_delta_time(); guard += dt; V.human.tick(dt, 0)
		var y: float = al.skel.get_bone_global_pose(al.skel.find_bone("R_Hand")).origin.y
		if y > 1.7: up = true
		if up and y < 1.12: break
	# TEBAS
	V.human.fear = 1; Snd.ui("machete", 2); Snd.ui("gore_rip", 1); Snd.ui("crack1", -2); Snd.ui("splat3"); G.vibrate(350); shake = 1.3; red = 1.0; glitch = .5
	var hd := V.human.loose_head(); stage.add_child(hd); var hb := V.human.skel.find_bone("Head"); var np := V.human.bone_pos("Neck")
	hd.global_transform = V.human.skel.global_transform * V.human.skel.get_bone_global_pose(hb) * V.human.skel.get_bone_global_rest(hb).affine_inverse() * Transform3D(Basis.IDENTITY, V.human.skel.get_bone_global_rest(hb).origin + Vector3(0, .09, .02))
	V.human.head.visible = false
	var fwd := Vector3(0, .35, 1).normalized(); Fx.spray(stage, np, fwd, 90, 5.0, 1.0, true, 22); var gush := Fx.spray(stage, np, fwd, 70, 3.2, .7, false, 10)
	var hv := Vector3(.75, 2.1, 1.7); var spin := Vector3(9, 2.5, 3); var ht := 0.0; var landed := false; var fin := Vector3.ZERO; var ce := Vector3.ZERO; Snd.ui("scream_f1" if G.CHARS[V.chr][2] else "hurt13", -4)
	while ht < 3.0:
		await get_tree().process_frame
		if not ok.call(): gush.queue_free(); hd.queue_free(); return
		var dt := get_process_delta_time(); ht += dt; V.human.tick(dt, 0)
		hv.y -= 9.8 * dt; hd.position += hv * dt; hd.rotate(spin.normalized(), spin.length() * dt)
		if hd.position.y < .115: hd.position.y = .115; if hv.y < -1: Snd.ui("thud1", -4); shake = maxf(shake, .3)
		if hd.position.y <= .1151: hv.y = absf(hv.y) * .28 if absf(hv.y) > .7 else 0.0; hv.x *= exp(-dt * 3.2); hv.z *= exp(-dt * 3.2); spin = Vector3(hv.z, 0, -hv.x) / .115 if Vector2(hv.x, hv.z).length() > .08 else Vector3(.001, 0, 0)
		if ht > .55 and not landed: landed = true; fin = hd.position + Vector3(hv.x, 0, hv.z) * .42; fin.y = .115; ce = fin + Vector3(.42, .16, .85); cine = {"m": "path", "a": ce + Vector3(.7, .5, .7), "b": ce, "f": hd, "l": hd.position, "d": 1.7, "t": 0.0, "fov": 44}
		if ht > 1.25: # berhenti dengan wajah menghadap kamera, tergeletak di pipi
			var td := ce - hd.position; var tb := Basis(Vector3.UP, atan2(td.x, td.z)) * Basis(Vector3.BACK, 1.15); hd.basis = Basis(hd.basis.get_rotation_quaternion().slerp(tb.get_rotation_quaternion(), 1 - exp(-dt * 7))); spin = Vector3(.001, 0, 0)
		if ht > 1.6: gush.emitting = false
	if not ok.call(): return
	fade_to = 1; await get_tree().create_timer(.7).timeout
	if not ok.call(): hd.queue_free(); return
	# PENGUMUMAN
	var c := Control.new(); ov.add_child(UI.full(c)); var bg := ColorRect.new(); bg.color = Color(.015, .005, .005); c.add_child(UI.full(bg))
	var l1 := UI.lab("", 44, UI.BONE, "special-elite", 1); c.add_child(UI.at(l1, 0, .5, 1, .5, 0, -190, 0, -130)); var tx := nm(x).to_upper() + "..."
	for k in tx.length() + 1:
		l1.text = tx.left(k); Snd.ui("ui_click2", -12, .8); await get_tree().create_timer(.07).timeout
		if not ok.call(): c.queue_free(); hd.queue_free(); return
	await get_tree().create_timer(.75).timeout
	if not ok.call(): c.queue_free(); hd.queue_free(); return
	if g:
		var tr := TextureRect.new(); tr.texture = UI.face(12); tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; tr.modulate = Color(1, .6, .6, .35); c.add_child(UI.full(tr)); c.move_child(tr, 1); Snd.ui("scream_ghost", -2); Snd.ui("sting5", -2); glitch = 1; red = .5
	else: Snd.ui("sting2")
	Snd.ui("stamp", 0); var l2 := UI.lab("DIA HANTU" if g else "DIA BUKAN HANTU", 104 if g else 84, UI.RED if g else Color(.92, .92, .9), "nosifer" if g else "special-elite", 1); c.add_child(UI.at(l2, 0, .5, 1, .5, 0, -80, 0, 60)); shake = .6
	c.add_child(UI.at(UI.lab(("Kepalanya masih berkedip." if g else "Kalian memenggal orang yang tidak bersalah.") + ("  Tersisa %d hantu." % left if left > 0 else "  Tidak ada hantu tersisa."), 24, UI.DIM, "", 1), 0, .5, 1, .5, 0, 90, 0, 130)); G.vibrate(120)
	await get_tree().create_timer(3.0).timeout
	if is_instance_valid(c):
		var tw := create_tween(); tw.tween_property(c, "modulate:a", 0.0, .6); tw.tween_callback(c.queue_free)
	hd.queue_free(); gush.queue_free(); V.visible = false; V.set_process(true)

func _anim_wait(r: Rig, d: float):
	while d > 0:
		await get_tree().process_frame
		if not is_inside_tree(): return
		var dt := get_process_delta_time(); d -= dt; r.tick(dt, 0)

func _clear_bodies():
	for k in bodies: A[k].visible = false
	bodies = {}

func _kill(a: Array):
	var k: int = a[0]; var v: int = a[1]; var K: Actor = A[k]; var V: Actor = A[v]; var kp := Vector2(a[2], a[3]); var vp := Vector2(a[4], a[5])
	V.alive = false; V.name3.visible = false; V.net = false; V.buf.clear(); V.p2 = vp; V.vel = Vector2.ZERO; V.yaw = atan2(kp.x - vp.x, kp.y - vp.y); V.rotation.y = V.yaw; V.spot.visible = false
	V.rig.stop(); V.rig.play("die", 1.15, true); V.human.fear = 1; bodies[v] = vp
	if v == me: tui.close() if tui.kind != "" else null
	K.form(true, 0.0 if hunt else 1.5); K.rig.play("stab", 1.5, false, 1.2); K.rig.fear = 1; K.buf.clear(); K.p2 = kp; K.yaw = V.yaw + PI
	if k == me: pos = kp; yaw = K.yaw; stun = 1.0; cd = (4.0 if rules.mode == G.BURU else 21.0) if hunt else float(rules.cd); cdm = cd; shake = .5; red = .5; G.vibrate(90)
	var p3 := Vector3(vp.x, 1.35, vp.y); Fx.spray(self, p3, Vector3(sin(V.yaw), .5, cos(V.yaw)), 60, 4.0); Fx.splat_wall(w, vp); w.blood(vp + (vp - kp) * .8, "darah_ciprat", 1.9); Fx.pool(w, vp + (vp - kp) * .55)
	Snd.at("stab%d" % [1, 3, 5].pick_random(), p3, 3); Snd.at("gore_rip", p3, 0); Snd.at("scream_f2" if G.CHARS[V.chr][2] else "hurt%d" % [1, 4, 13].pick_random(), p3, 5, 1.0, 34)
	get_tree().create_timer(1.3).timeout.connect(func(): if is_instance_valid(K): K.human.fear = 0; if K.ghost: K.ghost.fear = .3)
	if v == me: _die(k)
	elif k != me and phase == "play" and cam.global_position.distance_to(p3) < 13 and w.los(Vector2(cam.global_position.x, cam.global_position.z), vp): Snd.ui("sting4", -2); glitch = .5; shake = .35

func _die(k: int):
	hud.active = false; hud.release(); Snd.music(""); scare_face(1.7); G.vibrate(700); red = 1; shake = 1.5
	await get_tree().create_timer(1.75).timeout
	if not is_inside_tree() or phase != "play": return
	red = 1; hud.toast("KAMU DIBUNUH OLEH %s" % nm(k).to_upper(), UI.RED, 5); cine = {"m": "corpse", "p": Vector3(pos.x, 0, pos.y), "t": 0.0}
	await get_tree().create_timer(3.8).timeout
	if not is_inside_tree() or phase != "play" or A[me].alive: return
	cine = null; Snd.music("mus_kejar" if hunt else w.data.music); hud.active = not auto; _next_spec()

func _next_spec():
	for k in A.size():
		spec = (spec + 1) % A.size()
		if A[spec].alive: break

# ================= jumpscare =================
func scare_face(d := 1.6, small := false):
	var sv := SubViewport.new(); sv.own_world_3d = true; sv.size = Vector2i(960, 540); sv.render_target_update_mode = SubViewport.UPDATE_ALWAYS; sv.transparent_bg = small
	var e := WorldEnvironment.new(); e.environment = Environment.new(); e.environment.background_mode = Environment.BG_COLOR; e.environment.background_color = Color(.03, 0, 0); e.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; e.environment.ambient_light_color = Color(.5, .3, .3); e.environment.ambient_light_energy = .3; sv.add_child(e)
	var r := Rig.new(); sv.add_child(r); r.setup("hantu", true); r.fear = 1.0
	var l := OmniLight3D.new(); l.light_color = Color(1, .8, .7); l.light_energy = 3.0; l.omni_range = 4; sv.add_child(l); var c := Camera3D.new(); c.fov = 62; sv.add_child(c)
	var tr := TextureRect.new(); tr.texture = sv.get_texture(); tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var cl := CanvasLayer.new(); cl.layer = 4; add_child(cl); cl.add_child(sv); cl.add_child(UI.full(tr))
	Snd.ui(["jumpscare1", "jumpscare2", "jumpscare3"].pick_random(), 5); Snd.ui("scream_ghost", 2); glitch = 1
	var q := 0.0; r.tick(.05, 0); _scare_on = true
	while q < d and is_inside_tree() and _scare_on:
		var dt := get_process_delta_time(); q += dt; r.tick(dt, 0); var hp := r.bone_pos("Head") + Vector3(0, .06, 0); var k := 1.0 - pow(1.0 - clampf(q / .22, 0, 1), 3); var z := lerpf(1.7, .43, k) - .07 * clampf((q - .3) / d, 0, 1)
		var j := .022 * (1.0 if q > .12 else 0.0); c.position = hp + Vector3(randf_range(-j, j), -.05 + randf_range(-j, j), z); c.look_at(hp + Vector3(0, -.03, 0)); c.rotation.z = sin(q * 38) * .07; l.position = c.position + Vector3(.25, -.35 if fmod(q, .16) < .08 else .5, .1); l.light_energy = 3.4 if fmod(q, .1) < .07 else .6
		r.fear = 1.0; glitch = maxf(glitch, .35)
		await get_tree().process_frame
	cl.queue_free()

func _ambient_scare():
	scare_t = randf_range(48, 95); if G.cfg.scare == 0 or role == G.HANTU or not A[me].alive: return
	var k := randi() % 10
	if k < 2: scare_face(.38); shake = .5; G.vibrate(150)
	elif k < 6:
		var f := Vector2(sin(yaw), cos(yaw)).rotated(randf_range(-.35, .35)); var d := 8.0 * w.cast(pos, pos + f * 8.0, .4, false)
		if d < 3.2: Snd.ui(["whisper1", "laugh", "iseeyou"].pick_random(), -3); return
		_end_apparition(); _app = Rig.new(); add_child(_app); _app.setup("hantu", true); var p := pos + f * minf(d, 7) ; _app.position = Vector3(p.x, 0, p.y); _app.rotation.y = atan2(-f.x, -f.y); _app.set_meta("t", 0.0); Snd.ui(["sting1", "sting3", "sting4"].pick_random(), -1); glitch = .6; G.vibrate(80)
	else: Snd.ui(["whisper1", "whisper2", "laugh", "humming", "iseeyou", "breath_horror", "door_creak"].pick_random(), -5); glitch = .25
func _end_apparition(): if is_instance_valid(_app): _app.queue_free(); _app = null

# ================= input =================
func _press(id: String):
	if phase != "play" and id != "menu": return
	match id:
		"menu": _pause()
		"senter": A[me].torch_on = not A[me].torch_on; Snd.ui("ui_click2", -6)
		"kamera": G.cfg.fp = 1 - G.cfg.fp; G.save()
		"peta": hud.big_map = not hud.big_map; Snd.ui("paper", -6)
		"ganti": _next_spec()
		"bunuh": var v := _victim(); if v >= 0: Net.up("kill", [v])
		"lapor": for v in bodies: if pos.distance_to(bodies[v]) < 3.0: Net.up("report", [v]); return
		"padam", "kutukan": if sab_cd <= 0: Net.up("sab", [id])
		"khusus": var v := _nearest(3.2); if v >= 0: Net.up("power", [v])
		"lorong": _vent_menu()
		"aksi":
			if ctx.is_empty(): return
			match ctx.k:
				"tugas": _cur_task = ctx.id; tui.open(w.tasks[ctx.id].type); hud.active = false; hud.release()
				"fix": tui.open(sab); hud.active = false; hud.release()
				"bell": bell -= 1; Net.up("bell")

func _vent_menu():
	var here := _vent_i(); if here < 0: return
	var c := PanelContainer.new(); c.theme = UI.theme(); var v := UI.vb(8); c.add_child(v); v.add_child(UI.lab("LORONG GAIB", 26, UI.RED, "special-elite", 1)); hud.active = false; hud.release()
	for k in w.vents.size(): if k != here: v.add_child(UI.btn(w.room_name(w.vents[k]), func(): Net.up("vent", [k]); hud.active = true; c.queue_free(), 20, Vector2(300, 50)))
	v.add_child(UI.btn("Batal", func(): hud.active = true; c.queue_free(), 18, Vector2(300, 44))); ov.add_child(c); c.set_anchors_and_offsets_preset(Control.PRESET_CENTER)

func _task_end(ok: bool):
	if phase == "play" and A[me].alive: hud.active = not auto
	if ok:
		if _cur_task >= 0: Net.up("task", [_cur_task])
		elif sab != "": Net.up("fix", [sab])
	_cur_task = -1

func _vent_i() -> int:
	for k in w.vents.size(): if pos.distance_to(w.vents[k]) < 1.5: return k
	return -1
func _nearest(d: float, only_crew := false) -> int:
	var b := -1
	for i in A.size():
		if i == me or not A[i].alive or (only_crew and i in mates): continue
		var q: float = A[i].p2.distance_to(pos); if q < d and w.los(pos, A[i].p2): d = q; b = i
	return b
func _victim() -> int: return _nearest(HostSim.REACH + .25, true)
func last_room_name() -> String:
	for k in range(_roomlog.size() - 1, -1, -1): if not _roomlog[k].begins_with("Lorong"): return _roomlog[k]
	return _roomlog[-1] if _roomlog.size() else "luar"

func _markers():
	for q in marks: q.queue_free()
	marks = []
	for id in my_tasks:
		if id in my_done: continue
		var l := Label3D.new(); l.text = "!"; l.font = UI.font("oswald"); l.font_size = 90; l.outline_size = 18; l.pixel_size = .0045; l.billboard = BaseMaterial3D.BILLBOARD_ENABLED; l.modulate = Color(1, .85, .2); l.position = Vector3(w.tasks[id].prop.x, maxf(w.tasks[id].top + .35, .7), w.tasks[id].prop.y); l.visibility_range_end = 15; w.add_child(l); marks.append(l)

# ================= tiap frame =================
func _process(dt):
	dt = minf(dt, .1); t += dt; pt -= dt
	if sim:
		sim.step(dt); _sn -= dt
		if _sn <= 0: _sn = .05; var d := sim.snapshot(); Net.send_snap(d); _snap(d)
	if A.is_empty(): return
	var Me: Actor = A[me]
	if phase == "play":
		cd = maxf(0, cd - dt); sab_cd = maxf(0, sab_cd - dt); sab_t = maxf(0, sab_t - dt); stun = maxf(0, stun - dt)
		if Me.alive: _move(dt)
		_context(); _hudtick(dt); scare_t -= dt
		if scare_t <= 0: _ambient_scare()
		if auto: _autoplay(dt)
	for i in A.size():
		var a: Actor = A[i]; a.cam_d = a.global_position.distance_to(cam.global_position)
		if a.alive and phase == "play" and i != me:
			if a.get_meta("do", 0) and a.vel.length() < .4: if a.rig.act == "" and not a.rig.ghost: a.rig.play(["work", "work_table"][i % 2])
			elif a.rig.act in ["work", "work_table"]: a.rig.stop()
			var hid: bool = role != G.HANTU and sab == "padam" and a.cam_d > 7
			a.name3.visible = not hid and not (a.rig.ghost and not i in mates)
	_spots()
	if talk_t > 0:
		talk_t -= dt
		if talk_t <= 0 and talk_i >= 0: A[talk_i].human.talk = 0; talk_i = -1
	if is_instance_valid(_app):
		var q: float = _app.get_meta("t") + dt; _app.set_meta("t", q); _app.tick(dt, 0); _app.fear = clampf(q * 2, 0, 1)
		if q > .35: _app.position = _app.position.move_toward(Vector3(pos.x, 0, pos.y), dt * 9.0)
		if q > .95 or _app.position.distance_to(Vector3(pos.x, 0, pos.y)) < 1.0: _end_apparition(); glitch = 1
	_camera(dt)
	fade = move_toward(fade, fade_to, dt * 2.2); glitch = move_toward(glitch, 0, dt * 2.2); red = move_toward(red, 0, dt * .9); shake = move_toward(shake, 0, dt * 1.8)
	vhs.set_shader_parameter("amt", 1.0 if G.cfg.vhs else .15); vhs.set_shader_parameter("glitch", glitch * glitch); vhs.set_shader_parameter("red", red); vhs.set_shader_parameter("fade", fade); vhs.set_shader_parameter("sat", .35 if not Me.alive and phase == "play" else 1.0); vhs.set_shader_parameter("dark", .35 if sab == "padam" and role != G.HANTU else 0.0)

func _move(dt: float):
	var Me: Actor = A[me]; var inp := Vector2.ZERO
	var sn: float = .0042 * G.cfg.sens
	yaw = wrapf(yaw - hud.look.x * sn, -PI, PI); pitch = clampf(pitch - hud.look.y * sn * .8, -.9, .75); hud.look = Vector2.ZERO
	if hud.active or auto: inp = (hud.joy + hud.keys()).limit_length(1)
	var sp := 0.0; var l := inp.length(); var hg: bool = hunt and role == G.HANTU
	if l > .08: sp = HostSim.WALK if l < .55 else (HostSim.HUNT if hg else HostSim.JOG)
	var run: bool = hud.held.has("lari") and l > .3 and not hg
	if run and stam > .02: sp = HostSim.SPRINT; stam = maxf(0, stam - dt / (6.0 if hunt else 4.0))
	else: stam = minf(1, stam + dt * (.18 if not run else 0.0))
	if stam < .03 and run: hud.held.erase("lari"); Snd.ui("breath", -8)
	if stun > 0 or tui.kind != "": sp = 0
	var f := Vector2(sin(yaw), cos(yaw)); var r := Vector2(-f.y, f.x)
	var want := (f * -inp.y + r * inp.x).normalized() * sp if sp > 0 else Vector2.ZERO
	vel = vel.lerp(want, 1.0 - exp(-dt * (11.0 if sp > 0 else 13.0))); var np := w.move(pos, vel * dt)
	Me.vel = Me.vel.lerp((np - pos) / dt, 1.0 - exp(-dt * 18)); pos = np; Me.p2 = pos; Me.yaw = yaw; Me.pitch = pitch
	if tui.kind != "":
		if Me.rig.act == "": Me.rig.play("work")
	elif Me.rig.act == "work": Me.rig.stop()
	_st -= dt
	if _st <= 0: _st = .05; Net.send_state(PackedFloat32Array([gen, pos.x, pos.y, yaw, pitch, float(int(Me.torch_on) | (2 if tui.kind != "" else 0))]))
	var rn := w.room_name(pos); if _roomlog.is_empty() or _roomlog[-1] != rn: _roomlog.append(rn); hud.set_meta("room", rn)

func _context():
	ctx = {}; var Me: Actor = A[me]; if not Me.alive: return
	if sab == "padam" and pos.distance_to(w.panel.pos) < 1.9: ctx = {"k": "fix", "t": "PERBAIKI"}
	elif sab == "kutukan" and pos.distance_to(w.altar.pos) < 1.9: ctx = {"k": "fix", "t": "NYALAKAN"}
	else:
		if role != G.HANTU:
			for id in my_tasks: if not id in my_done and pos.distance_to(w.tasks[id].pos) < 1.7: ctx = {"k": "tugas", "id": id, "t": "KERJAKAN"}
		if ctx.is_empty() and not hunt and bell > 0 and sab == "" and pos.distance_to(w.bell.pos) < 1.9: ctx = {"k": "bell", "t": "LONCENG"}

func _hudtick(dt: float):
	var Me: Actor = A[me]; var g := role == G.HANTU; var B := hud.B; var al: bool = Me.alive
	hud.show_b("menu", true); hud.show_b("peta", true); hud.show_b("kamera", al); hud.show_b("senter", al and not Me.rig.ghost); hud.show_b("lari", al and not (hunt and g)); hud.show_b("ganti", not al)
	hud.show_b("bunuh", al and g, cd <= 0 and _victim() >= 0); B.bunuh.cd = cd / maxf(cdm, 1) if cd > 0 else 0.0; B.bunuh.cdt = str(ceili(cd))
	hud.show_b("aksi", al and (not g or not ctx.is_empty()), not ctx.is_empty()); B.aksi.t = ctx.get("t", "PAKAI")
	var nb := false; for v in bodies: if pos.distance_to(bodies[v]) < 3.0 and w.los(pos, bodies[v]): nb = true
	hud.show_b("lapor", al and not hunt and nb)
	for k in ["padam", "kutukan"]: hud.show_b(k, al and g and not (hunt and k == "kutukan"), sab_cd <= 0 and sab == ""); B[k].cd = clampf(sab_cd / 55.0, 0, 1); B[k].cdt = str(ceili(sab_cd))
	hud.show_b("lorong", al and g and _vent_i() >= 0)
	hud.show_b("khusus", al and role in [G.DUKUN, G.PENJAGA], pow_left > 0 and _nearest(3.2) >= 0); B.khusus.t = "TERAWANG" if role == G.DUKUN else "JIMAT"
	hud.stam = stam; hud.clock = "SP  31.10.1986  %02d:%02d" % [int(t / 60), int(t) % 60]
	if hunt: var fr := clampf(1.0 - round_t / (220.0 if rules.mode == G.BURU else 180.0), 0, 1); hud.clock = "SP  JAM %02d:%02d" % [int(fr * 6), int(fmod(fr * 360, 60))]
	hud.sab_txt = ("KUTUKAN %d" % ceili(sab_t)) if sab == "kutukan" else ("LISTRIK PADAM" if sab == "padam" else "")
	hud.spect = "" if al else "MENONTON: %s" % nm(spec)
	if not al and not A[spec].alive and cine == null: _next_spec()
	var s := "[color=#%s]%s[/color]\n" % [G.ROLE_COL[role].to_html(false), G.ROLE_NAMES[role] if al else "ARWAH"]
	if g: s += "Bunuh tanpa saksi. Tugasmu cuma pura-pura." if not hunt else "Buru semua warga."
	else:
		for id in my_tasks: var d: bool = id in my_done; s += "[color=#%s]%s: %s[/color]\n" % ["6f8f63" if d else "eadfc4", w.rooms[w.tasks[id].room].name, TaskUI.TITLES[w.tasks[id].type][0].capitalize()]
	if s != hud.tasks_l.text: hud.tasks_l.text = s
	hud.hint_l.text = hud.get_meta("room", "") if al else ""
	# detak jantung saat hantu mendekat
	var dn := 99.0
	if hunt and not g and al: for a in A: if a.alive and a.rig.ghost: dn = minf(dn, a.p2.distance_to(pos))
	hud.danger = clampf(1.0 - dn / 12.0, 0, 1); _hb -= dt
	if dn < 12 and _hb <= 0: _hb = lerpf(.45, 1.1, dn / 12.0); Snd.ui("heart_fast" if dn < 6 else "heart_slow", -6)

func _spots():
	var L := []
	for i in A.size():
		var a: Actor = A[i]
		if a.alive and a.torch_on and not a.rig.ghost and phase == "play" and (i == me or a.cam_d < 14): L.append(a)
		else: a.spot.visible = false
	L.sort_custom(func(x, y): return x.is_me or (not y.is_me and x.cam_d < y.cam_d))
	for k in L.size(): L[k].spot.visible = k < [1, 3, 5][G.cfg.q]; L[k].spot.shadow_enabled = G.cfg.q == 2 and L[k].is_me; L[k].spot.light_energy = 3.4 if L[k].is_me else 2.0

func _camera(dt: float):
	var q := Vector3.ZERO; var bs := Basis.IDENTITY; var fov := 70.0
	if cine != null:
		match cine.m:
			"orbit":
				var a := t * .10; var M := Vector3(Stage.MEET.x, 0, Stage.MEET.y); var tp := M + Vector3(sin(a) * 4.4, 2.5, cos(a) * 4.4); var lk := M + Vector3(0, .55, 0); fov = 62
				if talk_i >= 0 and A[talk_i].alive: var h: Vector3 = A[talk_i].global_position; var d := (M - h); d.y = 0; d = d.normalized(); tp = h + d * 1.55 + Vector3(-d.z * .55, 1.62, d.x * .55); lk = h + Vector3(0, 1.17, 0) - Vector3(-d.z, 0, d.x) * .12; fov = 50
				if not cine.has("p") or cine.get("i", -9) != talk_i: cine.p = tp; cine.l = lk; cine.i = talk_i
				cine.p = cine.p.lerp(tp, 1 - exp(-dt * 3)); cine.l = cine.l.lerp(lk, 1 - exp(-dt * 3)); q = cine.p; bs = Basis.looking_at(cine.l - q)
			"path":
				cine.t += dt; var k := smoothstep(0, 1, clampf(cine.t / cine.d, 0, 1)); q = cine.a.lerp(cine.b, k); var lk: Vector3 = cine.l
				if cine.has("f") and is_instance_valid(cine.f): cine.l = cine.l.lerp(cine.f.position, 1 - exp(-dt * 8)); lk = cine.l
				bs = Basis.looking_at(lk - q); fov = cine.fov
			"corpse": cine.t += dt; q = cine.p + Vector3(sin(cine.t * .3) * .5, 1.5 + cine.t * .32, .6); bs = Basis.looking_at(cine.p + Vector3(0, .1, 0) - q, Vector3(0, 0, -1)); fov = 65
	else:
		var a: Actor = A[me] if A[me].alive else A[spec]; var my := a.is_me; var y := yaw if my else a.yaw; var p := pitch if my else -.12; var c := a.p2
		if not my: hud.look = Vector2.ZERO; y = lerp_angle(get_meta("sy", y), y, 1 - exp(-dt * 4)); set_meta("sy", y)
		var fp: bool = G.cfg.fp and my and tui.kind == "" and stun <= 0
		a.rig.visible = not fp; bs = Basis(Vector3.UP, y + PI) * Basis(Vector3.RIGHT, p)
		_bob += a.vel.length() * dt * 2.2; var amp := clampf(a.vel.length() / 4, 0, 1)
		if fp: q = Vector3(c.x, 1.63 + sin(_bob * 2) * .028 * amp, c.y) + bs * Vector3(sin(_bob) * .018 * amp, 0, -.05); fov = 76
		else:
			var f := Vector2(sin(y), cos(y)); var r := Vector2(-f.y, f.x); var sh := .42 * w.cast(c, c + r * .62, .12); var pv := c + r * sh; var wd := 2.15 * maxf(.4, cos(p)); var k := w.cast(pv, pv - f * wd, .16)
			_cam_d = minf(wd * k, lerpf(_cam_d, wd * k, 1 - exp(-dt * 5))); var e := pv - f * maxf(_cam_d - .04, .12)
			var ch := 2.4; var rm := w.room_at(e); if rm >= 0 and not w.rooms[rm].out: ch = w.rooms[rm].sty[5] - .2
			q = Vector3(e.x, clampf(1.66 - sin(p) * 1.9 + sin(_bob * 2) * .014 * amp, .35, ch), e.y); fov = 70 + 6 * clampf((a.vel.length() - 3.2), 0, 1)
			a.rig.visible = _cam_d > .55
	if shake > 0: q += Vector3(randf_range(-1, 1), randf_range(-1, 1), randf_range(-1, 1)) * .035 * shake; bs = bs * Basis.from_euler(Vector3(randf_range(-1, 1), randf_range(-1, 1), randf_range(-1, 1)) * .025 * shake)
	cam.global_transform = Transform3D(bs, q); cam.fov = lerpf(cam.fov, fov, 1 - exp(-dt * 7)) if cine == null else fov

# ================= akhir & jeda =================
func _end(a: Array):
	if ended: return
	ended = true; phase = "end"; _scene_id += 1; hud.active = false; hud.visible = false; if mui: mui.queue_free(); mui = null
	if tui.kind != "": tui.visible = false; tui.kind = ""
	var gw: bool = a[0] == "hantu"; var iwon: bool = gw == (role == G.HANTU); fade_to = .0; Snd.stop_loops(); Snd.music("mus_menang" if iwon else "mus_kalah"); Snd.ui("scream_ghost" if gw else "bell", -4)
	await get_tree().create_timer(1.2).timeout
	if not is_inside_tree(): return
	_clear_ov(); var c := Control.new(); c.theme = UI.theme(); ov.add_child(UI.full(c)); end_panel = c; var bg := ColorRect.new(); bg.color = Color(.05, .0, .0, .9) if gw else Color(.03, .035, .03, .9); c.add_child(UI.full(bg))
	c.add_child(UI.at(UI.lab("HANTU MENANG" if gw else "WARGA MENANG", 74, UI.RED if gw else UI.BONE, "nosifer" if gw else "special-elite", 1), 0, 0, 1, 0, 0, 34, 0, 140)); c.add_child(UI.at(UI.lab(a[1] + ("  Kamu menang." if iwon else "  Kamu kalah."), 24, UI.DIM, "", 1), 0, 0, 1, 0, 0, 148, 0, 184))
	var g := GridContainer.new(); g.columns = 6; g.add_theme_constant_override("h_separation", 12); g.add_theme_constant_override("v_separation", 10); c.add_child(g); g.set_anchors_and_offsets_preset(Control.PRESET_CENTER); g.grow_horizontal = Control.GROW_DIRECTION_BOTH; g.offset_top += 20
	for i in A.size():
		var v := UI.vb(2); v.custom_minimum_size.x = 150; var tr := TextureRect.new(); tr.texture = UI.face(slots[i].chr); tr.custom_minimum_size = Vector2(100, 100); tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; v.add_child(tr); var ro: int = a[2][i][0]
		if not a[2][i][1]: tr.modulate = Color(.5, .2, .2)
		v.add_child(UI.lab(nm(i), 20, UI.BONE, "", 1)); v.add_child(UI.lab(G.ROLE_NAMES[ro] + ("" if a[2][i][1] else " (mati)"), 16, G.ROLE_COL[ro], "", 1)); g.add_child(v)
	var h := UI.hb(20); h.alignment = BoxContainer.ALIGNMENT_CENTER; c.add_child(UI.at(h, 0, 1, 1, 1, 0, -92, 0, -26))
	if Net.is_host(): h.add_child(UI.btn("KEMBALI KE LOBI", func(): Net.all("lobby"), 24, Vector2(280, 60)))
	else: h.add_child(UI.lab("Menunggu host...", 22, UI.DIM))
	h.add_child(UI.btn("KELUAR", func(): leave.emit(), 24, Vector2(200, 60)))

func _pause():
	if ov.has_node("jeda"): return
	hud.active = false; hud.release(); var c := PanelContainer.new(); c.name = "jeda"; c.theme = UI.theme(); var v := UI.vb(10); c.add_child(v); v.add_child(UI.lab("JEDA", 34, UI.RED, "special-elite", 1)); v.add_child(UI.lab("Permainan tetap berjalan.", 16, UI.DIM, "", 1))
	var cl := func(): c.queue_free(); hud.active = phase == "play" and not auto
	v.add_child(UI.btn("LANJUT", cl, 24, Vector2(420, 56))); v.add_child(Menu.settings_box()); v.add_child(UI.btn("KELUAR DARI PERMAINAN", func(): leave.emit(), 20, Vector2(420, 52))); ov.add_child(c); c.set_anchors_and_offsets_preset(Control.PRESET_CENTER); c.grow_horizontal = Control.GROW_DIRECTION_BOTH; c.grow_vertical = Control.GROW_DIRECTION_BOTH

# uji otomatis: pemain manusia digerakkan otak bot lewat jalur jaringan yang sama
func _autoplay(dt: float):
	if not A[me].alive or stun > 0: return
	var b := _auto_bot
	if not b.has("path") or b.path.is_empty() or b.get("s", 0.0) > 9:
		var g: Vector2 = w.room_center(randi() % w.rooms.size()); var left := my_tasks.filter(func(q): return not q in my_done)
		if not left.is_empty() and role != G.HANTU: b.task = left[0]; g = w.tasks[left[0]].pos
		b.path = Array(w.path(pos, g)); b.s = 0.0
	b.s += dt
	if b.path.is_empty(): return
	var d: Vector2 = b.path[0] - pos; if d.length() < .35: b.path.pop_front(); b.s = 0.0
	yaw = lerp_angle(yaw, atan2(d.x, d.y), 1 - exp(-dt * 7)); hud.joy = Vector2(0, -1)
	if b.path.is_empty() and b.get("task", -1) >= 0: Net.up("task", [b.task]); b.task = -1
	if role == G.HANTU and cd <= 0: var v := _victim(); if v >= 0: Net.up("kill", [v])
	for v in bodies: if pos.distance_to(bodies[v]) < 3 and v != me: Net.up("report", [v])
