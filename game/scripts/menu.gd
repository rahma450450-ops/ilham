class_name Menu extends Node3D
signal start
var ui: Control
var layer: CanvasLayer
var cam: Camera3D
var w: World
var rig: Rig
var ghost: Rig
var vhs: ShaderMaterial
var page := ""
var _t := 0.0
var msg := ""
var _ip: LineEdit
var lob := {}
var show_char := 0.0

func _ready():
	w = World.new(); add_child(w); w.build(clampi(G.cfg.map, 0, 3) if G.args.has("menumap") else 0)
	cam = Camera3D.new(); add_child(cam); cam.fov = 62; cam.current = true
	ghost = Rig.new(); add_child(ghost); ghost.setup("hantu", true); ghost.visible = false
	var vl := CanvasLayer.new(); vl.layer = 1; add_child(vl); var cr := ColorRect.new(); vhs = ShaderMaterial.new(); vhs.shader = load("res://shaders/vhs.gdshader"); cr.material = vhs; cr.mouse_filter = Control.MOUSE_FILTER_IGNORE; vl.add_child(UI.full(cr)); vhs.set_shader_parameter("dark", .5)
	layer = CanvasLayer.new(); layer.layer = 10; add_child(layer)
	Snd.stop_loops(); Snd.music("mus_menu"); Net.lobby.connect(_lobby_changed); Net.found_changed.connect(_found)

func open(p: String):
	if ui: ui.queue_free()
	Net.scan(p == "join"); page = p; ui = Control.new(); ui.theme = UI.theme(); layer.add_child(UI.full(ui))
	if p in ["lobby", "join", "set", "help", "credit"]: var sh := ColorRect.new(); sh.color = Color(.02, .005, .005, .62); sh.mouse_filter = Control.MOUSE_FILTER_IGNORE; ui.add_child(UI.full(sh))
	show_char = 1.0 if p == "char" else 0.0
	call("_p_" + p)

func _process(dt):
	_t += dt; var c := Vector3(8.0 + sin(_t * .05) * 1.5, 1.6 + sin(_t * .4) * .03, 10.5)
	if show_char > 0 and rig: cam.position = cam.position.lerp(Vector3(5.2, 1.35, 10.5), 1 - exp(-dt * 4)); cam.look_at(Vector3(8.2, 1.05, 11.35)); rig.tick(dt, 0); rig.rotation.y = -PI / 2 - .3 + sin(_t * .4) * .5
	else: cam.position = c; cam.rotation = Vector3(sin(_t * .23) * .02, -PI / 2 + sin(_t * .11) * .05, sin(_t * .17) * .01)
	if rig: rig.visible = show_char > 0
	var k := fmod(_t, 19.0); ghost.visible = show_char == 0 and k > 9 and k < 13.5 and (k < 12.6 or fmod(k, .12) < .06)
	if ghost.visible: ghost.position = Vector3(lerpf(27, 17.5, clampf((k - 12.4) / 1.1, 0, 1)), 0, 10.4); ghost.rotation.y = -PI / 2; ghost.tick(dt, 0); ghost.fear = clampf(k - 11.8, 0, 1)
	vhs.set_shader_parameter("glitch", .35 if k > 13.3 and k < 13.6 else 0.0); vhs.set_shader_parameter("amt", 1.0)

func _title(t: String, back := "home"):
	ui.add_child(UI.at(UI.lab(t, 40, UI.RED, "special-elite"), 0, 0, 1, 0, 34, 18, 0, 74))
	if back != "": ui.add_child(UI.at(UI.btn("KEMBALI", func(): _back(back), 20, Vector2(150, 50)), 1, 0, 1, 0, -184, 18, -34, 68))
func _back(b: String):
	if page == "lobby": Net.leave()
	G.save(); open(b)

func _p_warn():
	var bg := ColorRect.new(); bg.color = Color.BLACK; ui.add_child(UI.full(bg)); var v := UI.vb(18); v.alignment = BoxContainer.ALIGNMENT_CENTER; ui.add_child(UI.at(v, .1, 0, .9, 1))
	v.add_child(UI.lab("18+", 92, UI.RED, "oswald", 1)); v.add_child(UI.lab("Game ini berisi kekerasan berdarah, pemenggalan, dan kejutan mendadak.\nAda cahaya berkedip yang bisa memicu kejang pada penderita epilepsi fotosensitif.", 24, UI.BONE, "", 1)); v.add_child(UI.lab("Kejutan bisa dikurangi di Pengaturan. Paling seram kalau pakai headset.", 19, UI.DIM, "", 1))
	var b := UI.btn("AKU SUDAH 18 TAHUN, MASUK", func(): open("home"), 26, Vector2(460, 70), "stamp"); b.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; v.add_child(b)

func _p_home():
	var t := UI.lab("MALAM KARTEL", 66, UI.RED, "nosifer"); t.add_theme_constant_override("outline_size", 14); t.add_theme_color_override("font_outline_color", Color(.05, 0, 0)); ui.add_child(UI.at(t, 0, 0, 1, 0, 44, 26, 0, 130))
	ui.add_child(UI.at(UI.lab("1986. Satu dari kalian sudah mati, dan dia belum mengaku.", 22, UI.BONE, "special-elite"), 0, 0, 1, 0, 50, 132, 0, 166))
	var v := UI.vb(9); ui.add_child(UI.at(v, 0, 0, 0, 1, 50, 186, 420, -20))
	v.add_child(UI.btn("MAIN SENDIRI (LAWAN KOMPUTER)", func(): _open_room("solo"), 23)); v.add_child(UI.btn("BUAT ROOM  (WIFI / HOTSPOT)", func(): _open_room("host"), 23)); v.add_child(UI.btn("GABUNG ROOM TEMAN", func(): open("join"), 23))
	for r in [[["KARAKTER", "char"], ["PENGATURAN", "set"]], [["CARA MAIN", "help"], ["KREDIT", "credit"]]]:
		var h := UI.hb(9); v.add_child(h); for q in r: var b := UI.btn(q[0], func(): open(q[1]), 19, Vector2(0, 50)); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(b)
	var h := UI.hb(9); v.add_child(h); h.add_child(UI.lab("Nama", 20, UI.DIM)); var e := LineEdit.new(); e.text = G.cfg.name; e.max_length = 12; e.size_flags_horizontal = Control.SIZE_EXPAND_FILL; e.custom_minimum_size.y = 48; h.add_child(e); e.text_changed.connect(func(x): if x.strip_edges() != "": G.cfg.name = x.strip_edges(); G.save())
	ui.add_child(UI.at(UI.lab("PLAY  SP  31.10.1986", 26, Color(1, 1, 1, .55), "vt323", 2), 1, 1, 1, 1, -360, -52, -34, -16))
	if msg != "": var l := UI.lab(msg, 22, Color(1, .6, .4), "", 2); l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; ui.add_child(UI.at(l, .5, 0, 1, 0, 0, 190, -34, 300)); msg = ""

func _open_room(m: String):
	var e := Net.open(m); if e != "": msg = e; open("home"); return
	open("lobby")

# ---------- lobi ----------
func _p_lobby():
	_title("LOBI" if Net.mode != "solo" else "MAIN SENDIRI"); lob = {}
	if Net.mode == "host":
		var ips := Net.ips(); ui.add_child(UI.at(UI.lab("IP kamu: %s   Teman harus di WiFi/hotspot yang sama, lalu pilih Gabung Room." % (", ".join(ips.slice(0, 2)) if ips.size() else "belum terhubung WiFi/hotspot"), 18, Color(.6, .95, .65)), 0, 0, 1, 0, 170, 34, -200, 62))
	var lp := PanelContainer.new(); ui.add_child(UI.at(lp, 0, 0, .37, 1, 28, 84, 0, -18)); var lv := UI.vb(6); lp.add_child(lv); lob.cnt = UI.lab("", 20, UI.DIM); lv.add_child(lob.cnt); lob.list = UI.vb(5); var ls := UI.scroll(lob.list); ls.size_flags_vertical = Control.SIZE_EXPAND_FILL; lv.add_child(ls)
	var rv := UI.vb(8); ui.add_child(UI.at(rv, .37, 0, 1, 1, 14, 84, -28, -18))
	var mh := UI.hb(8); rv.add_child(mh); lob.maps = []
	for i in 4:
		var b := UI.btn("", func(): Net.set_rule("map", i), 17, Vector2(0, 150)); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; b.clip_contents = true; var tr := TextureRect.new(); var pth := "res://assets/ui/map_%d.jpg" % i
		if ResourceLoader.exists(pth): tr.texture = load(pth)
		tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; tr.mouse_filter = Control.MOUSE_FILTER_IGNORE; b.add_child(UI.at(tr, 0, 0, 1, 1, 4, 4, -4, -40)); var nl := UI.lab(MapData.MAPS[i].name, 16, UI.BONE, "", 1); b.add_child(UI.at(nl, 0, 1, 1, 1, 0, -36, 0, -6)); mh.add_child(b); lob.maps.append(b)
	var oh := UI.hb(8); rv.add_child(oh); lob.modes = []
	for i in 4: var b := UI.btn(G.MODES[i][0], func(): Net.set_rule("mode", i), 18, Vector2(0, 52)); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; oh.add_child(b); lob.modes.append(b)
	lob.desc = UI.lab("", 18, Color(.82, .76, .68)); lob.desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; lob.desc.custom_minimum_size.y = 48; rv.add_child(lob.desc)
	var g := GridContainer.new(); g.columns = 2; g.add_theme_constant_override("h_separation", 14); g.add_theme_constant_override("v_separation", 7); rv.add_child(g); lob.r = {}
	for q in [["bots", "Komputer", 0, 11, 1], ["level", "Kecerdasan", 0, 2, 1], ["ghosts", "Jumlah hantu", 0, 3, 1], ["cd", "Jeda bunuh", 10, 45, 5], ["talk", "Waktu sidang", 30, 120, 15], ["tasks", "Tugas per orang", 2, 8, 1]]:
		var h := UI.hb(4); h.size_flags_horizontal = Control.SIZE_EXPAND_FILL; var n := UI.lab(q[1], 18); n.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(n); var vl := UI.lab("", 19, Color(1, .8, .45), "", 1); vl.custom_minimum_size.x = 86
		var step := func(d): Net.set_rule(q[0], clampi(Net.rules[q[0]] + d * q[4], q[2], q[3]))
		var b1 := UI.btn("-", func(): step.call(-1), 24, Vector2(50, 46)); var b2 := UI.btn("+", func(): step.call(1), 24, Vector2(50, 46)); h.add_child(b1); h.add_child(vl); h.add_child(b2); g.add_child(h); lob.r[q[0]] = vl
		if not Net.is_host(): b1.visible = false; b2.visible = false
	var sp := Control.new(); sp.size_flags_vertical = Control.SIZE_EXPAND_FILL; rv.add_child(sp)
	if Net.is_host(): var b := UI.btn("MULAI MALAM INI", func(): start.emit(), 32, Vector2(0, 74), "stamp"); UI.sel(b, true); rv.add_child(b)
	else: rv.add_child(UI.lab("Menunggu host memulai...", 26, UI.BONE, "special-elite", 1)); for b in lob.maps + lob.modes: b.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_lobby_changed()

func _lobby_changed():
	if page == "join" and Net.mode == "client": open("lobby"); return
	if page != "lobby" or lob.is_empty() or not Net.rules.has("map"): return
	for c in lob.list.get_children(): c.queue_free()
	for i in Net.slots.size():
		var s = Net.slots[i]; var h := UI.hb(10); var tr := TextureRect.new(); tr.texture = UI.face(s.chr); tr.custom_minimum_size = Vector2(44, 44); tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; h.add_child(tr); var n := UI.lab(s.name, 21, G.char_col(s.chr).lightened(.3)); n.size_flags_horizontal = Control.SIZE_EXPAND_FILL; h.add_child(n)
		h.add_child(UI.lab("KAMU" if i == Net.my else ("KOMPUTER" if s.peer == 0 else ("HOST" if s.peer == 1 else "PEMAIN")), 15, UI.DIM if s.peer == 0 else Color(.55, .95, .6))); lob.list.add_child(h)
	lob.cnt.text = "%d / 12 di ruangan   (%d orang, %d komputer)" % [Net.slots.size(), Net.humans(), Net.slots.size() - Net.humans()]; var R := Net.rules
	for i in 4: UI.sel(lob.maps[i], i == R.map); UI.sel(lob.modes[i], i == R.mode)
	lob.desc.text = "%s\n%s" % [MapData.MAPS[R.map].desc, G.MODES[R.mode][1]]
	lob.r.bots.text = str(R.bots); lob.r.level.text = G.LEVELS[R.level]; lob.r.ghosts.text = "Otomatis" if R.ghosts == 0 else str(R.ghosts); lob.r.cd.text = "%d dtk" % R.cd; lob.r.talk.text = "%d dtk" % R.talk; lob.r.tasks.text = str(R.tasks)

# ---------- gabung ----------
func _p_join():
	_title("GABUNG ROOM"); var v := UI.vb(10); ui.add_child(UI.at(v, .12, 0, .88, 1, 0, 100, 0, -20))
	v.add_child(UI.lab("Sambungkan HP ke WiFi yang sama, atau ke hotspot HP host. Internet tidak diperlukan.", 20, UI.BONE, "", 1)); lob = {"rooms": UI.vb(8)}; var s := UI.scroll(lob.rooms); s.size_flags_vertical = Control.SIZE_EXPAND_FILL; v.add_child(s)
	var h := UI.hb(); v.add_child(h); _ip = LineEdit.new(); _ip.placeholder_text = "Atau ketik IP host, misalnya 192.168.43.1"; _ip.size_flags_horizontal = Control.SIZE_EXPAND_FILL; _ip.custom_minimum_size.y = 58; h.add_child(_ip); h.add_child(UI.btn("SAMBUNG", func(): _join(_ip.text), 22, Vector2(170, 58)))
	lob.st = UI.lab("", 20, Color(1, .8, .5), "", 1); v.add_child(lob.st); _found()
func _found():
	if page != "join" or not lob.has("rooms"): return
	for c in lob.rooms.get_children(): c.queue_free()
	if Net.found.is_empty(): lob.rooms.add_child(UI.lab("Mencari room di sekitar...", 22, UI.DIM, "special-elite", 1))
	for ip in Net.found:
		var f = Net.found[ip]; var b := UI.btn("%s    %d/12    %s    %s%s" % [f.name, f.p, MapData.MAPS[f.map].name, G.MODES[f.mode][0], "    (sedang main)" if f.busy else ""], func(): _join(ip), 22, Vector2(0, 64)); b.disabled = f.busy; lob.rooms.add_child(b)
func _join(ip: String):
	if ip.strip_edges() == "" or not ip.strip_edges().is_valid_ip_address(): lob.st.text = "Alamat IP tidak valid."; return
	lob.st.text = "Menyambung ke %s..." % ip; var e := Net.join(ip); if e != "": lob.st.text = e

# ---------- karakter ----------
func _p_char():
	_title("PILIH KARAKTER"); var g := GridContainer.new(); g.columns = 4; g.add_theme_constant_override("h_separation", 10); g.add_theme_constant_override("v_separation", 10); ui.add_child(UI.at(g, 0, 0, 0, 0, 34, 96, 540, 620)); var bs := []
	for i in 12:
		var b := UI.btn("", func(): G.cfg.char = i; G.save(); _model(); for k in 12: UI.sel(bs[k], k == i), 16, Vector2(122, 150)); var tr := TextureRect.new(); tr.texture = UI.face(i); tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; tr.mouse_filter = Control.MOUSE_FILTER_IGNORE; b.add_child(UI.at(tr, 0, 0, 1, 1, 5, 5, -5, -34)); b.add_child(UI.at(UI.lab(G.CHARS[i][1], 17, G.char_col(i).lightened(.3), "", 1), 0, 1, 1, 1, 0, -32, 0, -4)); UI.sel(b, i == G.cfg.char); bs.append(b); g.add_child(b)
	_model()
func _model():
	if rig: rig.queue_free()
	rig = Rig.new(); add_child(rig); rig.setup(G.char_id(G.cfg.char), G.CHARS[G.cfg.char][2] == 1); rig.position = Vector3(8.0, 0, 11.1); rig.play("look")

# ---------- pengaturan & teks ----------
static func settings_box() -> Control:
	var v := UI.vb(8)
	for q in [["Musik", "mus", 0.0, 1.0], ["Suara", "sfx", 0.0, 1.0], ["Sensitivitas kamera", "sens", .3, 2.5]]:
		var h := UI.hb(); var n := UI.lab(q[0], 19); n.custom_minimum_size.x = 190; h.add_child(n); var s := HSlider.new(); s.min_value = q[2]; s.max_value = q[3]; s.step = .05; s.value = G.cfg[q[1]]; s.size_flags_horizontal = Control.SIZE_EXPAND_FILL; s.custom_minimum_size = Vector2(200, 42); s.size_flags_vertical = Control.SIZE_SHRINK_CENTER; s.value_changed.connect(func(x): G.cfg[q[1]] = x; Snd.vol(); G.save()); h.add_child(s); v.add_child(h)
	for q in [["Kualitas grafis", "q", ["Ringan", "Sedang", "Tinggi"]], ["Kejutan acak", "scare", ["Mati", "Hidup"]], ["Efek kaset VHS", "vhs", ["Mati", "Hidup"]], ["Getar", "vib", ["Mati", "Hidup"]]]:
		var h := UI.hb(6); var n := UI.lab(q[0], 19); n.custom_minimum_size.x = 190; h.add_child(n); var bs := []
		for i in q[2].size(): var b := UI.btn(q[2][i], func(): G.cfg[q[1]] = i; G.save(); G.apply_quality(); for k in bs.size(): UI.sel(bs[k], k == i), 17, Vector2(0, 44)); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; bs.append(b); h.add_child(b); UI.sel(b, i == int(G.cfg[q[1]]))
		v.add_child(h)
	return v
func _p_set(): _title("PENGATURAN"); var p := PanelContainer.new(); p.add_child(settings_box()); ui.add_child(UI.at(p, .2, 0, .8, 0, 0, 100, 0, 500)); ui.add_child(UI.at(UI.lab("Kalau HP terasa berat, pilih kualitas Ringan. Perubahan tekstur berlaku setelah game dibuka ulang.", 17, UI.DIM, "", 1), 0, 1, 1, 1, 0, -60, 0, -30))
func _text(t: String): var p := PanelContainer.new(); var r := RichTextLabel.new(); r.bbcode_enabled = true; r.add_theme_font_size_override("normal_font_size", 20); r.add_theme_constant_override("line_separation", 5); r.text = t; p.add_child(r); ui.add_child(UI.at(p, .06, 0, .94, 1, 0, 90, 0, -20))
func _p_help():
	_title("CARA MAIN"); _text("[color=#c81e1e]KONTROL[/color]\nJempol kiri: jalan (geser sedikit = pelan, geser penuh = lari kecil). Jempol kanan: lihat sekeliling. Tahan LARI untuk sprint sampai napas habis.\n\n[color=#c81e1e]WARGA[/color]\nCari tanda seru kuning, tekan KERJAKAN, selesaikan mini-game. Kalau menemukan mayat, tekan LAPOR. Kalau curiga, bunyikan LONCENG di tengah peta (satu kali per orang).\n\n[color=#c81e1e]HANTU[/color]\nDekati korban yang sendirian lalu tekan BUNUH. Wujud aslimu terlihat sebentar, jadi pastikan tidak ada saksi. LORONG memindahkanmu ke tempat jauh. PADAM mematikan lampu, KUTUK memaksa warga berlari ke altar.\n\n[color=#c81e1e]SIDANG[/color]\nPilih kartu pemain, lalu pakai tombol cepat atau ketik sendiri. Komputer membaca chat kamu: sebut nama + \"hantu\", \"curiga\", \"aman\", atau \"di mana\". Suara terbanyak dipenggal, lalu layar mengumumkan dia hantu atau bukan.\n\n[color=#c81e1e]MODE[/color]\n" + "\n".join(G.MODES.map(func(q): return "%s: %s" % [q[0], q[1]])) + "\n\n[color=#c81e1e]MABAR[/color]\nSatu HP menyalakan hotspot (atau semua di WiFi yang sama). Host pilih BUAT ROOM, teman pilih GABUNG ROOM. Kalau room tidak muncul, ketik IP yang tampil di layar host.")
func _p_credit(): _title("KREDIT"); _text(FileAccess.get_file_as_string("res://assets/credits.txt"))
