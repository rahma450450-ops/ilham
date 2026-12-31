extends Node
var menu: Menu
var m: Match
var ready_n := {}
var waiting := false
var wait_t := 0.0

func _ready():
	get_tree().set_auto_accept_quit(true); get_tree().set_quit_on_go_back(false)
	DisplayServer.screen_set_keep_on(true)
	Net.event.connect(_ev); Net.request.connect(_req); Net.lost.connect(func(x): _menu("home", x))
	_menu("home" if G.args.has("skip") else "warn")
	if G.args.has("page"): menu.open(G.args.page)
	if G.args.has("solo"): _cfg(); Net.open("solo"); _cfg(); _go()
	if G.args.has("host"): _cfg(); Net.open("host"); _cfg(); menu.open("lobby")
	if G.args.has("join"): G.cfg.name = "Tamu"; Net.join(G.args.join)
	if G.args.has("scan"): menu.open("join")

func _cfg():
	for k in ["map", "mode", "bots", "level", "ghosts", "talk", "cd", "tasks", "q", "fp"]: if G.args.has(k): G.cfg[k] = int(G.args[k]); if Net.rules.has(k): Net.rules[k] = int(G.args[k])
	if Net.mode != "": Net.fill()

func _menu(p := "home", msg := ""):
	if m: m.queue_free(); m = null
	waiting = false
	if menu: menu.queue_free()
	menu = Menu.new(); add_child(menu); menu.msg = msg; menu.start.connect(_go); menu.open(p)

func _go():
	if not Net.is_host() or m: return
	Net.in_match = true; ready_n = {}; waiting = true; wait_t = 20.0; Net.push_lobby(); Net.all("start")

func _ev(ev: String, _a: Array):
	if ev == "start":
		Snd.ui("sting3", -4)
		if menu: menu.queue_free(); menu = null
		var ld := CanvasLayer.new(); ld.layer = 50; var bg := ColorRect.new(); bg.color = Color.BLACK; ld.add_child(UI.full(bg)); ld.add_child(UI.full(UI.lab("", 10))); var l := UI.lab(MapData.MAPS[Net.rules.map].name, 54, UI.RED, "special-elite", 1); l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; ld.add_child(UI.full(l)); add_child(ld)
		await get_tree().process_frame; await get_tree().process_frame
		if Net.mode == "": ld.queue_free(); return
		m = Match.new(); add_child(m); m.leave.connect(func(): Net.leave(); _menu()); m.begin(); await get_tree().create_timer(.4).timeout; ld.queue_free(); Net.up("ready")
	elif ev == "lobby":
		Net.in_match = false; if Net.is_host(): Net.fill()
		_menu("lobby")

func _req(i: int, ev: String, _a: Array):
	if ev == "ready" or ev == "left": ready_n[i] = true

func _process(dt):
	_keyboard(dt)
	if waiting and m:
		wait_t -= dt; var ok := true
		for i in Net.slots.size(): if Net.slots[i].peer != 0 and not ready_n.has(i): ok = false
		if ok or wait_t <= 0: waiting = false; m.host_start()

# Naikkan layar saat keyboard HP muncul supaya kolom ketik tetap terlihat.
var _kl: CanvasLayer
func _keyboard(dt):
	var e := get_viewport().gui_get_focus_owner(); var up := 0.0; var vh := get_viewport().get_visible_rect().size.y
	var kh := 0.0
	if e is LineEdit and DisplayServer.has_feature(DisplayServer.FEATURE_VIRTUAL_KEYBOARD): kh = float(DisplayServer.virtual_keyboard_get_height()) / maxf(1, DisplayServer.window_get_size().y) * vh
	if G.args.has("kb"): kh = float(G.args.kb)
	if e is LineEdit and kh > 0:
		var n: Node = e
		while n and not n is CanvasLayer: n = n.get_parent()
		if n: _kl = n; up = maxf(0, e.get_global_rect().end.y + 14 - (vh - kh))
	if is_instance_valid(_kl):
		_kl.offset.y = lerpf(_kl.offset.y, -up, 1 - exp(-dt * 14))
		if up == 0 and absf(_kl.offset.y) < .5: _kl.offset.y = 0; _kl = null

func _notification(what):
	if what == NOTIFICATION_WM_GO_BACK_REQUEST:
		if m: m._pause()
		elif menu and menu.page != "home" and menu.page != "warn": menu._back("home")
		else: get_tree().quit()
