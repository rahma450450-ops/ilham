class_name Hud extends Control
## Kontrol sentuh multi-jari, tombol aksi, daftar tugas, peta.
signal pressed(id: String)
var joy := Vector2.ZERO
var look := Vector2.ZERO
var active := false
var held := {}
var B := {}
var T := {}
var joy_c := Vector2.ZERO
var m  # Match
var f := UI.font("oswald")
var fv := UI.font("vt323")
var tasks_l: RichTextLabel
var toast_l: Label
var hint_l: Label
var big_map := false
var bar := [0, 1]
var clock := ""
var stam := 1.0
var danger := 0.0
var _toast_t := 0.0
var _t := 0.0
var sab_txt := ""
var spect := ""

func _ready():
	UI.full(self); mouse_filter = Control.MOUSE_FILTER_IGNORE; theme = UI.theme()
	for q in [["aksi", "PAKAI", 62, UI.BONE], ["bunuh", "BUNUH", 62, UI.RED], ["lapor", "LAPOR", 50, Color("ff9b2e")], ["lari", "LARI", 44, Color("8fb8d8")], ["senter", "SENTER", 36, Color("f2e29a")], ["kamera", "KAMERA", 32, UI.DIM], ["peta", "PETA", 32, UI.DIM],
		["padam", "PADAM", 38, Color("b06cff")], ["kutukan", "KUTUK", 38, Color("ff5a5a")], ["khusus", "KHUSUS", 50, Color("b478ff")], ["lorong", "LORONG", 44, Color("ff4a4a")], ["menu", "II", 26, UI.DIM], ["ganti", "GANTI", 44, UI.BONE]]:
		B[q[0]] = {"t": q[1], "r": q[2], "c": q[3], "vis": false, "en": true, "cd": 0.0, "cdt": "", "p": Vector2.ZERO}
	tasks_l = RichTextLabel.new(); tasks_l.bbcode_enabled = true; tasks_l.fit_content = true; tasks_l.scroll_active = false; tasks_l.mouse_filter = Control.MOUSE_FILTER_IGNORE; tasks_l.add_theme_font_size_override("normal_font_size", 18); tasks_l.add_theme_constant_override("outline_size", 5); tasks_l.add_theme_color_override("font_outline_color", Color(0, 0, 0, .8))
	add_child(UI.at(tasks_l, 0, 0, 0, 0, 34, 74, 400, 400))
	toast_l = UI.lab("", 26, UI.BONE, "special-elite", 1); toast_l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; toast_l.add_theme_constant_override("outline_size", 8); toast_l.add_theme_color_override("font_outline_color", Color.BLACK); add_child(UI.at(toast_l, .31, 0, .69, 0, 0, 92, 0, 220))
	hint_l = UI.lab("", 20, Color(1, .9, .7, .95), "", 1); hint_l.add_theme_constant_override("outline_size", 6); hint_l.add_theme_color_override("font_outline_color", Color.BLACK); add_child(UI.at(hint_l, .25, 1, .75, 1, 0, -72, 0, -40))

func toast(t: String, c := UI.BONE, d := 3.0): toast_l.text = t; toast_l.add_theme_color_override("font_color", c); toast_l.modulate.a = 1; _toast_t = d
func show_b(id: String, v: bool, en := true): B[id].vis = v; B[id].en = en

func _layout():
	var s := size; var e := 24.0
	var P := {"aksi": Vector2(s.x - 100, s.y - 98), "bunuh": Vector2(s.x - 100, s.y - 98), "lapor": Vector2(s.x - 228, s.y - 78), "lari": Vector2(s.x - 218, s.y - 190), "senter": Vector2(s.x - 74, s.y - 222), "khusus": Vector2(s.x - 330, s.y - 92),
		"lorong": Vector2(s.x - 168, s.y - 290), "padam": Vector2(s.x - 70, s.y - 312), "kutukan": Vector2(s.x - 70, s.y - 402), "kamera": Vector2(s.x - 128, 50), "peta": Vector2(s.x - 204, 50), "menu": Vector2(s.x - 56, 46), "ganti": Vector2(s.x - 100, s.y - 98)}
	if B.bunuh.vis: P.aksi = Vector2(s.x - 356, s.y - 84)
	for k in P: B[k].p = P[k]

func release(): joy = Vector2.ZERO; look = Vector2.ZERO; T = {}; held = {}
func _input(ev):
	if not active or not visible: return
	if ev is InputEventScreenTouch:
		if ev.pressed:
			if big_map: big_map = false; queue_redraw(); T[ev.index] = {"k": "x"}; return
			for k in B:
				var b = B[k]
				if b.vis and ev.position.distance_to(b.p) < b.r + 9:
					T[ev.index] = {"k": "b", "id": k}; held[k] = true
					if b.en: pressed.emit(k); G.vibrate(12)
					else: Snd.ui("ui_no", -14)
					return
			if ev.position.x < size.x * .42 and ev.position.y > size.y * .22 and not T.values().any(func(q): return q.k == "j"): T[ev.index] = {"k": "j"}; joy_c = ev.position; joy = Vector2.ZERO
			else: T[ev.index] = {"k": "l"}
		else:
			var q = T.get(ev.index)
			if q:
				if q.k == "j": joy = Vector2.ZERO
				if q.k == "b": held.erase(q.id)
				T.erase(ev.index)
	elif ev is InputEventScreenDrag:
		var q = T.get(ev.index)
		if q == null: return
		if q.k == "j":
			var d: Vector2 = ev.position - joy_c
			if d.length() > 95: joy_c = ev.position - d.normalized() * 95; d = d.limit_length(95)
			joy = d / 80.0; joy = joy.limit_length(1)
		elif q.k == "l" or (q.k == "b" and q.id in ["lari"]): look += ev.relative
	elif ev is InputEventKey and not ev.echo:
		var km := {KEY_E: "aksi", KEY_Q: "bunuh", KEY_R: "lapor", KEY_F: "senter", KEY_V: "kamera", KEY_M: "peta", KEY_G: "khusus", KEY_C: "lorong", KEY_1: "padam", KEY_2: "kutukan", KEY_ESCAPE: "menu"}
		if ev.keycode == KEY_SHIFT:
			if ev.pressed: held["lari"] = true
			else: held.erase("lari")
		elif ev.pressed and km.has(ev.keycode) and B[km[ev.keycode]].vis: pressed.emit(km[ev.keycode])

func keys() -> Vector2:
	var v := Vector2(Input.get_axis("ui_left", "ui_right"), Input.get_axis("ui_up", "ui_down"))
	if Input.is_key_pressed(KEY_A): v.x -= 1
	if Input.is_key_pressed(KEY_D): v.x += 1
	if Input.is_key_pressed(KEY_W): v.y -= 1
	if Input.is_key_pressed(KEY_S): v.y += 1
	return v.limit_length(1)

func _process(dt):
	_t += dt
	if _toast_t > 0:
		_toast_t -= dt
		if _toast_t < .5: toast_l.modulate.a = maxf(0, _toast_t * 2)
	if visible: _layout(); queue_redraw(); tasks_l.visible = not big_map; hint_l.visible = not big_map; toast_l.visible = not big_map

func _ctext(p: Vector2, t: String, sz: int, c: Color, ft: Font = null):
	var ff := ft if ft else f; var w := ff.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, sz).x
	draw_string_outline(ff, p + Vector2(-w * .5, sz * .36), t, HORIZONTAL_ALIGNMENT_LEFT, -1, sz, 6, Color(0, 0, 0, .75)); draw_string(ff, p + Vector2(-w * .5, sz * .36), t, HORIZONTAL_ALIGNMENT_LEFT, -1, sz, c)

func _draw():
	if m == null: return
	var s := size
	if active:
		var jc: Vector2 = joy_c if T.values().any(func(q): return q.k == "j") else Vector2(150, s.y - 150)
		draw_circle(jc, 84, Color(0, 0, 0, .22)); draw_arc(jc, 84, 0, TAU, 48, Color(.9, .82, .7, .32), 2.5, true); draw_circle(jc + joy * 60, 34, Color(.85, .75, .62, .42)); draw_arc(jc + joy * 60, 34, 0, TAU, 32, Color(1, .9, .8, .5), 2, true)
		for k in B:
			var b = B[k]
			if not b.vis: continue
			var on: bool = held.has(k); var c: Color = b.c; var al := .95 if b.en and b.cd <= 0 else .42
			draw_circle(b.p, b.r, Color(c.r * .20, c.g * .16, c.b * .16, .72 if not on else .95)); draw_arc(b.p, b.r, 0, TAU, 48, Color(c, al), 3.0, true)
			if b.cd > 0: draw_arc(b.p, b.r - 6, -PI / 2, -PI / 2 + TAU * b.cd, 40, Color(c, .55), 7, true); _ctext(b.p, b.cdt, int(b.r * .62), Color(1, 1, 1, .85)); _ctext(b.p + Vector2(0, b.r * .55), b.t, 13, Color(c, .8))
			else: _ctext(b.p, b.t, int(clampf(b.r * .46, 14, 27)) if b.t.length() < 8 else int(b.r * .34), Color(c.lightened(.35), al))
		if stam < .99: draw_rect(Rect2(s.x * .5 - 90, s.y - 30, 180, 6), Color(0, 0, 0, .5)); draw_rect(Rect2(s.x * .5 - 90, s.y - 30, 180 * stam, 6), Color(.6, .8, .95, .8))
		if G.cfg.fp: draw_circle(s * .5, 2.2, Color(1, 1, 1, .4))
	# bilah tugas
	var bw := minf(380, s.x * .3); var x0 := 34.0
	draw_rect(Rect2(x0, 34, bw, 22), Color(0, 0, 0, .55)); draw_rect(Rect2(x0 + 2, 36, (bw - 4) * clampf(float(bar[0]) / maxf(1, bar[1]), 0, 1), 18), Color(.35, .62, .3, .85)); draw_rect(Rect2(x0, 34, bw, 22), Color(.8, .72, .55, .5), false, 1.5)
	draw_string(f, Vector2(x0 + 8, 51), ("RITUAL" if m.hunt else "TUGAS TIM") + "  %d/%d" % bar, HORIZONTAL_ALIGNMENT_LEFT, -1, 15, UI.BONE)
	if G.cfg.vhs: draw_string(fv, Vector2(34, 26), "PLAY  %s" % clock, HORIZONTAL_ALIGNMENT_LEFT, -1, 24, Color(1, 1, 1, .6)); draw_colored_polygon(PackedVector2Array([Vector2(16, 11), Vector2(16, 25), Vector2(28, 18)]), Color(1, 1, 1, .6))
	if sab_txt != "" and fmod(_t, .8) < .55: _ctext(Vector2(s.x * .5, 40), sab_txt, 28, Color(1, .25, .2))
	if spect != "": _ctext(Vector2(s.x * .5, s.y - 100), spect, 24, Color(.8, .85, .95))
	if danger > .02: # detak bahaya di tepi layar
		var a := danger * (.35 + .25 * sin(_t * 8)); var cc := Color(.7, 0, 0, a); var no := Color(.7, 0, 0, 0)
		draw_polygon(PackedVector2Array([Vector2.ZERO, Vector2(s.x, 0), Vector2(s.x, 90), Vector2(0, 90)]), PackedColorArray([cc, cc, no, no])); draw_polygon(PackedVector2Array([Vector2(0, s.y - 90), Vector2(s.x, s.y - 90), s, Vector2(0, s.y)]), PackedColorArray([no, no, cc, cc]))
	if m.w and (active or big_map): _map(Rect2(s * .5 - Vector2(520, 330) * minf(1, s.y / 720), Vector2(1040, 660) * minf(1, s.y / 720)) if big_map else Rect2(s.x - 392, 14, 146, 106), big_map)

func _map(r: Rect2, big: bool):
	var w: World = m.w; var k := minf(r.size.x / (w.W + 2), r.size.y / (w.H + 2)); var o := r.position + (r.size - Vector2(w.W, w.H) * k) * .5
	draw_rect(r, Color(.02, .015, .015, .93 if big else .5)); draw_rect(r, Color(.7, .2, .15, .6), false, 2)
	for i in w.rooms.size():
		var R = w.rooms[i]
		if R.out and i > 0 and w.rooms[0].out == false: pass
		var q := Rect2(o + Vector2(R.x, R.y) * k, Vector2(R.w, R.h) * k); var c: Color = R.sty[3]
		draw_rect(q, Color(c.r * .16, c.g * .14, c.b * .14, 1 if big else .8)); draw_rect(q, Color(c, .55 if big else .4), false, 1.5 if big else 1.0)
	for d in w.doors:
		var a: Vector2 = Vector2(d.w * .5, 0) if d.o == "h" else Vector2(0, d.w * .5); draw_line(o + (d.p - a) * k, o + (d.p + a) * k, Color(.05, .04, .04), 3.5 if big else 2.0)
	if big: for i in w.rooms.size(): var R = w.rooms[i]; var cc := w.room_center(i) if R.out else Vector2(R.x + R.w * .5, R.y + R.h * .5); _ctext(o + cc * k, R.name, 15 if R.w > 4 else 11, Color(.95, .88, .75))
	draw_circle(o + w.bell.pos * k, 5 if big else 2.5, Color(1, .8, .3))
	for id in m.my_tasks: if not id in m.my_done: draw_circle(o + w.tasks[id].pos * k, 7 if big else 3.2, Color(1, .92, .2) if fmod(_t, 1.0) < .7 else Color(.7, .6, .1))
	if m.sab == "padam": draw_circle(o + w.panel.pos * k, 9 if big else 4, Color(1, .2, .1))
	if m.sab == "kutukan": draw_circle(o + w.altar.pos * k, 9 if big else 4, Color(1, .2, .1))
	if m.role == G.HANTU: for v in w.vents: draw_arc(o + v * k, 6 if big else 3, 0, TAU, 12, Color(1, .2, .2), 2)
	if m.A.size() > m.me:
		for j in m.mates: if j != m.me and m.A[j].alive: draw_circle(o + m.A[j].p2 * k, 6 if big else 3, Color(1, .25, .25))
		var a: Actor = m.A[m.me if m.A[m.me].alive else m.spec]; var p := o + a.p2 * k; var d := Vector2(sin(m.yaw), cos(m.yaw)); var z := 11.0 if big else 6.0
		draw_colored_polygon(PackedVector2Array([p + d * z, p + d.rotated(2.5) * z * .8, p + d.rotated(-2.5) * z * .8]), Color(.4, 1, .6))
	if big: _ctext(Vector2(r.get_center().x, r.end.y - 14), "Kuning: tugasmu   Emas: lonceng   Ketuk untuk menutup", 16, UI.DIM)
