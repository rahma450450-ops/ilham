class_name TaskUI extends Control
## Mini-game tugas dan perbaikan.
signal finished(ok: bool)
const TITLES := {"kabel": ["SAMBUNG KABEL", "Tarik kabel ke warna yang sama."], "brankas": ["BONGKAR BRANKAS", "Putar tombol ke angka yang diminta, lalu tahan."], "uang": ["HITUNG UANG", "Ketuk bundel dari angka terkecil."], "genset": ["NYALAKAN GENSET", "Tarik tuas saat jarum di zona hijau. Tiga kali."], "radio": ["CARI SINYAL", "Geser frekuensi sampai suaranya jernih."], "darah": ["BERSIHKAN DARAH", "Gosok semua noda sampai hilang."], "padam": ["PANEL LISTRIK", "Naikkan semua sakelar."], "kutukan": ["PATAHKAN KUTUKAN", "Sentuhkan api ke tiga lilin."]}
var kind := ""
var S := {}
var p := Vector2.ZERO
var down := false
var _t := 0.0
var win := -1.0
var R := Rect2()
var f := UI.font("oswald")
var fe := UI.font("special-elite")
var snd_p: AudioStreamPlayer

func open(k: String):
	kind = k; win = -1; S = {}; down = false; visible = true; UI.full(self); mouse_filter = Control.MOUSE_FILTER_STOP
	match k:
		"kabel": var o := [0, 1, 2, 3]; o.shuffle(); var l := [0, 1, 2, 3]; l.shuffle(); S = {"l": l, "r": o, "ok": {}, "drag": -1}
		"brankas": S = {"c": [randi_range(5, 35), randi_range(5, 35), randi_range(5, 35)], "i": 0, "a": 0.0, "h": 0.0, "la": 0.0, "tick": 0}; S.c[1] = (S.c[0] + randi_range(10, 28)) % 40; S.c[2] = (S.c[1] + randi_range(10, 28)) % 40
		"uang": var n := range(1, 9); var v := []; for q in n: v.append(q * 5 + randi() % 5); v.shuffle(); S = {"v": v, "got": []}
		"genset": S = {"n": 0, "z": randf_range(.35, .75), "w": .16, "sp": 1.0, "bad": 0.0}
		"radio": S = {"f": .1, "g": randf_range(.35, .9), "h": 0.0}; snd_p = Snd.ui("radio", -8)
		"darah": var a := []; for q in 7: a.append([Vector2(randf_range(.14, .86), randf_range(.26, .86)), 1.0, randf() * 6, ["darah_genang", "darah_ciprat", "darah_tangan"][q % 3]]); S = {"a": a, "s": 0.0}
		"padam":
			var a := []
			for q in 6: a.append(randf() < .3 and q != 2 and q != 4)
			S = {"a": a}
		"kutukan": S = {"a": [0.0, 0.0, 0.0]}
	queue_redraw()

func close(ok := false):
	visible = false; kind = ""
	if snd_p and snd_p.playing: snd_p.stop()
	snd_p = null; finished.emit(ok)

func _win(): if win < 0: win = .75; Snd.ui("ui_ok"); G.vibrate(40)

func _process(dt):
	if kind == "": return
	_t += dt
	if win >= 0:
		win -= dt
		if win <= 0: close(true); return
	else:
		match kind:
			"brankas":
				var cur := fposmod(-S.a / TAU * 40.0, 40.0); var d := absf(wrapf(cur - S.c[S.i], -20, 20))
				if int(cur) != S.tick: S.tick = int(cur); Snd.ui("ui_click2", -16, 1.5)
				if d < 1.1: S.h += dt
				else: S.h = 0
				if S.h > .55: S.h = 0; S.i += 1; Snd.ui("dial"); G.vibrate(25)
				if S.i > 2: S.i = 2; _win()
			"genset": S.bad = maxf(0, S.bad - dt)
			"radio":
				var q := absf(S.f - S.g)
				if snd_p and not snd_p.playing: snd_p = Snd.ui("radio", -8)
				if snd_p: snd_p.volume_db = lerpf(-22, -5, clampf(q * 5, 0, 1)); snd_p.pitch_scale = 1.0 + q
				S.h = S.h + dt if q < .022 else maxf(0, S.h - dt * 2)
				if S.h > 1.1: _win()
			"kutukan":
				if down:
					for i in 3: if p.distance_to(_cndl(i)) < 58 and S.a[i] < 1:
						S.a[i] += dt * 1.5
						if S.a[i] >= 1: Snd.ui("ui_ok", -8, .8)
				if S.a.all(func(q): return q >= 1): _win()
	queue_redraw()

func _cndl(i: int) -> Vector2: return R.position + Vector2(R.size.x * (.25 + i * .25), R.size.y * .46)
func _st(i: int) -> Rect2: return Rect2(R.position + Vector2(60 + (i % 4) * 165, 150 + (i / 4) * 165), Vector2(140, 120))
func _sw(i: int) -> Rect2: return Rect2(R.position + Vector2(62 + i * 110, 160), Vector2(84, 230))
func _kb(side: int, i: int) -> Vector2: return R.position + Vector2(70 if side == 0 else R.size.x - 70, 160 + i * 90)

func _gui_input(ev):
	if ev is InputEventMouseButton and ev.button_index == MOUSE_BUTTON_LEFT:
		p = ev.position; down = ev.pressed
		if down and Rect2(R.end.x - 64, R.position.y + 8, 56, 56).has_point(p): Snd.ui(); close(false); return
		if win >= 0: return
		if down: _tap()
		elif kind == "kabel" and S.drag >= 0:
			for i in 4:
				if p.distance_to(_kb(1, i)) < 48:
					if S.r[i] == S.l[S.drag]: S.ok[S.drag] = i; Snd.ui("spark", -6); G.vibrate(15)
					else: Snd.ui("ui_no", -8)
			S.drag = -1
			if S.ok.size() == 4: _win()
	elif ev is InputEventMouseMotion:
		var o := p; p = ev.position
		if not down or win >= 0: return
		if kind == "brankas":
			var c := R.position + Vector2(R.size.x * .5, R.size.y * .56); S.a += wrapf((p - c).angle() - (o - c).angle(), -PI, PI)
		if kind == "radio": S.f = clampf((p.x - R.position.x - 70) / (R.size.x - 140), 0, 1)
		if kind == "darah":
			for a in S.a:
				var q: Vector2 = R.position + a[0] * R.size
				if a[1] > 0 and p.distance_to(q) < 80: a[1] = maxf(0, a[1] - (p - o).length() / 520.0); S.s += (p - o).length()
			if S.s > 260: S.s = 0; Snd.ui("splat%d" % [1, 3, 5].pick_random(), -14)
			if S.a.all(func(a): return a[1] < .06): _win()

func _tap():
	match kind:
		"kabel": S.drag = -1; for i in 4: if not S.ok.has(i) and p.distance_to(_kb(0, i)) < 48: S.drag = i
		"uang":
			for i in 8:
				if _st(i).has_point(p) and not i in S.got:
					var mn := 999; for k in 8: if not k in S.got: mn = mini(mn, S.v[k])
					if S.v[i] == mn: S.got.append(i); Snd.ui("paper", -4)
					else: S.got = []; Snd.ui("ui_no", -6)
			if S.got.size() == 8: _win()
		"genset":
			var q := .5 + .5 * sin(_t * (2.2 + S.n * .7))
			if absf(q - S.z) < S.w * .5: S.n += 1; S.z = randf_range(.25, .8); S.w *= .82; Snd.ui("power_on", -3); G.vibrate(30)
			else: S.bad = .5; S.n = maxi(0, S.n - 1); Snd.ui("ui_no", -6)
			if S.n >= 3: _win(); Snd.ui("gen_loop", -10)
		"padam":
			for i in 6: if _sw(i).has_point(p): S.a[i] = not S.a[i]; Snd.ui("power_on" if S.a[i] else "switch_off", -6)
			if S.a.all(func(q): return q): _win()

func _tx(q: Vector2, t: String, sz: int, c: Color, ft: Font = null):
	var ff := ft if ft else f; var wd := ff.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, sz).x; draw_string(ff, q + Vector2(-wd * .5, sz * .36), t, HORIZONTAL_ALIGNMENT_LEFT, -1, sz, c)

func _draw():
	if kind == "": return
	var sz := Vector2(760, 540); R = Rect2((size - sz) * .5, sz)
	draw_rect(Rect2(Vector2.ZERO, size), Color(0, 0, 0, .45)); draw_rect(R, Color(.075, .06, .055, .97)); draw_rect(R, Color(.55, .2, .14), false, 3); draw_rect(R.grow(-7), Color(.3, .22, .17, .6), false, 1)
	_tx(R.position + Vector2(sz.x * .5, 42), TITLES[kind][0], 34, UI.BONE); _tx(R.position + Vector2(sz.x * .5, 82), TITLES[kind][1], 19, UI.DIM, fe)
	_tx(Vector2(R.end.x - 36, R.position.y + 36), "X", 30, UI.RED)
	match kind:
		"kabel":
			var C := [Color(.85, .12, .1), Color(.15, .4, .9), Color(.95, .8, .15), Color(.15, .7, .25)]
			for i in 4:
				for sd in 2: var q := _kb(sd, i); var c: Color = C[S.l[i] if sd == 0 else S.r[i]]; draw_rect(Rect2(q - Vector2(56 if sd == 0 else 0, 11), Vector2(56, 22)), c.darkened(.3)); draw_circle(q, 21, Color(.25, .22, .2)); draw_circle(q, 14, c)
			for i in 4:
				var b = _kb(1, S.ok[i]) if S.ok.has(i) else (p if S.drag == i else null)
				if b == null: continue
				var a := _kb(0, i); var pts := PackedVector2Array(); for k in 21: var u := k / 20.0; pts.append(a.lerp(b, u) + Vector2(0, sin(u * PI) * 26))
				draw_polyline(pts, Color(0, 0, 0, .6), 15, true); draw_polyline(pts, C[S.l[i]], 10, true)
		"brankas":
			var c := R.position + Vector2(sz.x * .5, sz.y * .56); draw_circle(c, 168, Color(.16, .17, .17)); draw_arc(c, 168, 0, TAU, 64, Color(.5, .5, .48), 4, true); draw_circle(c, 138, Color(.08, .08, .085))
			for k in 40:
				var a: float = S.a + TAU * k / 40 - PI / 2; var d := Vector2.from_angle(a); draw_line(c + d * 136, c + d * (118 if k % 5 else 108), UI.BONE, 2 if k % 5 else 4, true); if k % 5 == 0: _tx(c + d * 88, str(k), 22, UI.BONE)
			draw_circle(c, 52, Color(.33, .33, .32)); draw_circle(c, 40, Color(.2, .2, .2)); draw_colored_polygon(PackedVector2Array([c + Vector2(0, -146), c + Vector2(-12, -176), c + Vector2(12, -176)]), UI.RED)
			for i in 3: _tx(R.position + Vector2(90, 210 + i * 70), str(S.c[i]), 46, Color(.35, .8, .35) if i < S.i or win >= 0 else (UI.BONE if i == S.i else Color(.4, .36, .3)))
			if S.h > 0: draw_arc(c, 178, -PI / 2, -PI / 2 + TAU * S.h / .55, 40, Color(.4, .9, .4), 6, true)
		"uang":
			for i in 8:
				var q := _st(i); var g: bool = i in S.got
				for z in 3: draw_rect(Rect2(q.position + Vector2(z * 3, -z * 6), q.size), Color(.27, .4, .25) if not g else Color(.12, .15, .12)); draw_rect(Rect2(q.position + Vector2(z * 3, -z * 6), q.size), Color(.08, .14, .08), false, 2)
				draw_rect(Rect2(q.position + Vector2(6, 38), Vector2(q.size.x, 34)), Color(.8, .74, .55) if not g else Color(.25, .24, .2)); _tx(q.get_center() + Vector2(6, -6), "$%d000" % S.v[i], 25, Color(.1, .08, .06) if not g else Color(.45, .42, .36))
		"genset":
			var b := Rect2(R.position + Vector2(80, 210), Vector2(600, 74)); draw_rect(b, Color(.18, .08, .07)); draw_rect(Rect2(b.position.x + b.size.x * (S.z - S.w * .5), b.position.y, b.size.x * S.w, b.size.y), Color(.2, .62, .25)); draw_rect(b, UI.DIM, false, 2)
			var q := .5 + .5 * sin(_t * (2.2 + S.n * .7)); draw_line(b.position + Vector2(b.size.x * q, -12), b.position + Vector2(b.size.x * q, b.size.y + 12), Color.WHITE, 6)
			for i in 3: draw_circle(R.position + Vector2(320 + i * 60, 340), 17, Color(.3, .9, .35) if i < S.n else Color(.2, .16, .14))
			var bt := Rect2(R.position + Vector2(250, 390), Vector2(260, 92)); draw_rect(bt, Color(.55, .1, .08) if S.bad <= 0 else Color(.9, .3, .1)); draw_rect(bt, UI.BONE, false, 2); _tx(bt.get_center(), "TARIK", 36, Color.WHITE)
		"radio":
			var q: float = absf(S.f - S.g); var pts := PackedVector2Array()
			for k in 121: var u := k / 120.0; pts.append(R.position + Vector2(70 + u * 620, 210 + sin(u * 34 + _t * 9) * 42 * clampf(1 - q * 5, .1, 1) + randf_range(-1, 1) * 52 * clampf(q * 6, 0, 1)))
			draw_rect(Rect2(R.position + Vector2(60, 130), Vector2(640, 160)), Color(.03, .07, .04)); draw_polyline(pts, Color(.35, 1, .45), 2.5, true)
			draw_rect(Rect2(R.position + Vector2(70, 382), Vector2(620, 14)), Color(.3, .22, .16)); for k in 25: draw_line(R.position + Vector2(70 + k * 25.8, 350), R.position + Vector2(70 + k * 25.8, 372 if k % 4 else 378), UI.DIM, 2)
			draw_rect(Rect2(R.position + Vector2(70 + S.f * 620 - 15, 340), Vector2(30, 96)), UI.RED); _tx(R.position + Vector2(380, 480), "%.1f MHz" % (88 + S.f * 20), 34, UI.BONE)
			if S.h > 0: draw_rect(Rect2(R.position + Vector2(70, 300), Vector2(620 * minf(1, S.h / 1.1), 8)), Color(.4, .9, .4))
		"darah":
			draw_texture_rect(G.tex("dirty_tiles_c"), Rect2(R.position + Vector2(30, 110), Vector2(700, 400)), true, Color(.7, .7, .68))
			for a in S.a: if a[1] > .05: draw_set_transform(R.position + a[0] * R.size, a[2], Vector2.ONE); draw_texture_rect(G.tex(a[3]), Rect2(-95, -95, 190, 190), false, Color(1.6, 1, 1, a[1])); draw_set_transform(Vector2.ZERO)
			if down: draw_rect(Rect2(p - Vector2(42, 26), Vector2(84, 52)), Color(.75, .7, .45)); draw_rect(Rect2(p - Vector2(42, 26), Vector2(84, 52)), Color(.4, .1, .08), false, 3)
		"padam":
			for i in 6:
				var q := _sw(i); draw_rect(q, Color(.16, .15, .14)); draw_rect(q, UI.DIM, false, 2); var on: bool = S.a[i]; draw_rect(Rect2(q.position + Vector2(14, 20 if on else 118), Vector2(56, 92)), Color(.75, .72, .65) if on else Color(.4, .12, .1)); draw_circle(q.position + Vector2(42, 258), 11, Color(.3, 1, .35) if on else Color(.35, .05, .04))
		"kutukan":
			for i in 3:
				var q := _cndl(i); draw_rect(Rect2(q + Vector2(-26, 12), Vector2(52, 170)), Color(.85, .8, .66)); draw_line(q + Vector2(0, 12), q + Vector2(0, -4), Color.BLACK, 4)
				if S.a[i] > 0: var h: float = S.a[i] * (1 + .12 * sin(_t * 19 + i)); draw_circle(q + Vector2(0, -24), 40 * h, Color(1, .5, .1, .18)); draw_colored_polygon(PackedVector2Array([q + Vector2(-15 * h, -10), q + Vector2(0, -66 * h), q + Vector2(15 * h, -10)]), Color(1, .65, .15)); draw_circle(q + Vector2(0, -11), 13 * h, Color(1, .82, .35))
			var c := p if down else R.position + Vector2(sz.x * .5, sz.y - 70); draw_line(c + Vector2(30, 60), c, Color(.6, .45, .25), 8); draw_circle(c, 14 + 3 * sin(_t * 25), Color(1, .6, .15)); draw_circle(c, 7, Color(1, .95, .6))
	if win >= 0: draw_rect(R, Color(.1, .4, .12, .35)); _tx(R.get_center(), "SELESAI", 74, Color(.6, 1, .6))
