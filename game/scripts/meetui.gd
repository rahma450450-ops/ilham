class_name MeetUI extends Control
## Layar sidang: kartu pemain, chat, vote.
signal voted(x: int)
signal said(t: String)
var m
var cards := {}
var chat: VBoxContainer
var sc: ScrollContainer
var edit: LineEdit
var title: Label
var timer: Label
var skip: Button
var quick: HBoxContainer
var picked := -2
var locked := false
var grid: GridContainer
var left := 0.0
var elapsed := 0.0
var qsel := -1
var dead := false

func build(mm, by: int, v: int, room: int, dead_l: Array, dur: float):
	m = mm; UI.full(self); theme = UI.theme(); left = dur; dead = not m.A[m.me].alive
	var sh := ColorRect.new(); sh.color = Color(0, 0, 0, .10); sh.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(UI.full(sh))
	var t := "LONCENG DIBUNYIKAN" if v < 0 else "MAYAT DITEMUKAN"
	title = UI.lab(t, 34, UI.RED, "special-elite"); title.add_theme_constant_override("outline_size", 9); title.add_theme_color_override("font_outline_color", Color.BLACK); add_child(UI.at(title, 0, 0, .6, 0, 28, 14, 0, 60))
	var who: String = m.nm(by); add_child(UI.at(UI.lab("%s memanggil semua orang ke ruang bawah tanah." % who if v < 0 else "%s menemukan mayat %s di %s." % [who, ", ".join(dead_l.map(func(q): return m.nm(q))), m.w.rooms[room].name if room >= 0 else "?"], 18, UI.BONE), 0, 0, .7, 0, 28, 58, 0, 84))
	timer = UI.lab("", 30, UI.BONE, "vt323", 2); add_child(UI.at(timer, .6, 0, 1, 0, 0, 16, -28, 60))
	var pn := PanelContainer.new(); pn.add_theme_stylebox_override("panel", UI.box(Color(.04, .02, .02, .82), Color(.36, .1, .08), 2, 9)); add_child(UI.at(pn, 0, .42, .56, 1, 16, 0, 0, -12)); var lv := UI.vb(8); pn.add_child(lv)
	grid = GridContainer.new(); grid.columns = 3; grid.add_theme_constant_override("h_separation", 8); grid.add_theme_constant_override("v_separation", 7); var gs := UI.scroll(grid); gs.size_flags_vertical = SIZE_EXPAND_FILL; lv.add_child(gs)
	for i in m.A.size(): grid.add_child(_card(i))
	var bt := UI.hb(); lv.add_child(bt)
	skip = UI.btn("LEWATI", func(): _pick(-1), 22, Vector2(150, 52)); bt.add_child(skip)
	var ok := UI.btn("PENGGAL PILIHANKU", _confirm, 22, Vector2(0, 52), "stamp"); ok.size_flags_horizontal = SIZE_EXPAND_FILL; ok.name = "ok"; bt.add_child(ok); ok.disabled = true; set_meta("ok", ok)
	var cp := PanelContainer.new(); cp.add_theme_stylebox_override("panel", UI.box(Color(.04, .02, .02, .82), Color(.36, .1, .08), 2, 9)); add_child(UI.at(cp, .56, .42, 1, 1, 10, 0, -16, -12)); var cv := UI.vb(8); cp.add_child(cv)
	chat = UI.vb(6); sc = UI.scroll(chat); sc.size_flags_vertical = SIZE_EXPAND_FILL; cv.add_child(sc)
	quick = UI.hb(6); cv.add_child(quick)
	for q in [["Curiga", "Aku curiga %s."], ["Lihat bunuh", "Aku lihat %s bunuh orang!"], ["Di mana?", "%s, kamu tadi di mana?"], ["Aman", "%s aman, dia bareng aku."]]:
		var b := UI.btn(q[0], func(): _quick(q[1]), 16, Vector2(0, 42)); b.size_flags_horizontal = SIZE_EXPAND_FILL; quick.add_child(b)
	var aku := UI.btn("Alibiku", func(): said.emit("Aku di %s." % m.last_room_name()), 16, Vector2(0, 42)); aku.size_flags_horizontal = SIZE_EXPAND_FILL; quick.add_child(aku)
	var h := UI.hb(6); cv.add_child(h); edit = LineEdit.new(); edit.placeholder_text = "Tulis pembelaanmu..."; edit.max_length = 120; edit.size_flags_horizontal = SIZE_EXPAND_FILL; edit.custom_minimum_size.y = 50; h.add_child(edit)
	edit.text_submitted.connect(func(_x): _send()); h.add_child(UI.btn("KIRIM", _send, 18, Vector2(92, 50)))
	if dead: quick.visible = false; edit.editable = false; edit.placeholder_text = "Orang mati tidak bicara."; skip.disabled = true

func _card(i: int) -> Control:
	var a: Actor = m.A[i]; var b := Button.new(); b.custom_minimum_size = Vector2(0, 66); b.size_flags_horizontal = SIZE_EXPAND_FILL; b.focus_mode = Control.FOCUS_NONE; b.clip_contents = true
	var tr := TextureRect.new(); tr.texture = UI.face(a.chr); tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; tr.mouse_filter = MOUSE_FILTER_IGNORE; b.add_child(UI.at(tr, 0, 0, 0, 1, 4, 4, 66, -4))
	var nl := UI.lab(m.nm(i) + (" (kamu)" if i == m.me else ""), 21, G.char_col(a.chr).lightened(.35)); b.add_child(UI.at(nl, 0, 0, 1, 0, 76, 8, -6, 38))
	if m.role == G.HANTU and i in m.mates: nl.add_theme_color_override("font_color", UI.RED)
	var st := UI.lab("", 15, UI.DIM); b.add_child(UI.at(st, 0, 0, 1, 0, 76, 38, -6, 60))
	var vb := UI.hb(3); vb.mouse_filter = MOUSE_FILTER_IGNORE; b.add_child(UI.at(vb, 0, 1, 1, 1, 76, -30, -4, -4))
	if not a.alive: b.disabled = true; tr.modulate = Color(.35, .12, .12); nl.modulate = Color(.5, .4, .4); st.text = "MATI"
	b.pressed.connect(func(): _pick(i)); cards[i] = {"b": b, "s": st, "v": vb}; return b

func _pick(i: int):
	qsel = i if i >= 0 else qsel
	if dead: return
	Snd.ui("ui_click2")
	for k in cards: UI.sel(cards[k].b, k == i)
	UI.sel(skip, i == -1)
	if locked: return
	picked = i; var ok: Button = get_meta("ok"); ok.disabled = elapsed < 10; ok.text = "LEWATI SIDANG" if i == -1 else "PENGGAL %s" % m.nm(i).to_upper()

func _confirm():
	if locked or picked == -2 or elapsed < 10: return
	locked = true; var ok: Button = get_meta("ok"); ok.disabled = true; ok.text = "PILIHAN TERKUNCI"; voted.emit(picked)

func _quick(t: String):
	if qsel < 0 or qsel == m.me: add_line(-1, "Pilih dulu kartu pemainnya di sebelah kiri."); return
	said.emit(t % m.nm(qsel))
func _send():
	var t := edit.text.strip_edges(); edit.text = ""
	if t != "": said.emit(t)

func add_line(i: int, t: String):
	var h := UI.hb(8); var tr := TextureRect.new(); tr.custom_minimum_size = Vector2(40, 40); tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; tr.size_flags_vertical = SIZE_SHRINK_BEGIN
	if i >= 0: tr.texture = UI.face(m.A[i].chr); h.add_child(tr)
	var r := RichTextLabel.new(); r.bbcode_enabled = true; r.fit_content = true; r.scroll_active = false; r.size_flags_horizontal = SIZE_EXPAND_FILL; r.mouse_filter = MOUSE_FILTER_IGNORE; r.add_theme_font_size_override("normal_font_size", 18)
	t = t.replace("[", "(").replace("]", ")")
	r.text = "[color=#%s]%s[/color]  %s" % [G.char_col(m.A[i].chr).lightened(.35).to_html(false), m.nm(i), t] if i >= 0 else "[color=#9c9079]%s[/color]" % t
	h.add_child(r); chat.add_child(h)
	if chat.get_child_count() > 60: chat.get_child(0).queue_free()
	await get_tree().process_frame; await get_tree().process_frame
	if is_instance_valid(sc): sc.scroll_vertical = 999999
	
func mark(i: int): if cards.has(i): cards[i].s.text = "sudah memilih"; cards[i].s.add_theme_color_override("font_color", Color(.5, .9, .5)); Snd.ui("ui_click2", -8)

func tally(v: Dictionary, out: int, tie: bool):
	timer.text = "HASIL"; locked = true
	for k in v:
		var t: int = v[k]
		if t < 0: continue
		var tr := TextureRect.new(); tr.texture = UI.face(m.A[k].chr); tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; tr.custom_minimum_size = Vector2(26, 26); cards[t].v.add_child(tr); cards[t].s.text = ""
	title.text = "%s DIPILIH" % m.nm(out).to_upper() if out >= 0 else ("SUARA SERI" if tie else "SIDANG DILEWATI")
	if out >= 0: UI.sel(cards[out].b, true)
	add_line(-1, "Lewati: %d suara." % v.values().filter(func(q): return q < 0).size()); Snd.ui("gong", -2)

func _process(dt):
	if locked and timer.text == "HASIL": return
	left -= dt; elapsed += dt
	timer.text = ("VOTE DIBUKA %d DTK LAGI" % ceili(10 - elapsed)) if elapsed < 10 else "WAKTU %02d" % maxi(0, ceili(left))
	if elapsed >= 10 and picked != -2 and not locked: get_meta("ok").disabled = false
