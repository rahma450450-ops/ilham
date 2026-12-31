class_name UI
## Pembuat komponen antarmuka bergaya 1986.
const RED := Color("c81e1e")
const BONE := Color("eadfc4")
const DIM := Color("9c9079")
const INK := Color("0d0808")
static var _th: Theme
static func font(n: String) -> Font: return load("res://assets/fonts/%s.woff2" % n)
static func box(bg: Color, bd := Color.TRANSPARENT, w := 0, m := 10, r := 3) -> StyleBoxFlat:
	var s := StyleBoxFlat.new(); s.bg_color = bg; s.border_color = bd; s.set_border_width_all(w); s.set_corner_radius_all(r); s.set_content_margin_all(m); return s
static func theme() -> Theme:
	if _th: return _th
	var t := Theme.new(); t.default_font = font("oswald"); t.default_font_size = 22
	t.set_color("font_color", "Label", BONE)
	for k in ["Button", "OptionButton"]:
		t.set_stylebox("normal", k, box(Color(.10, .055, .05, .92), Color(.42, .12, .1), 2)); t.set_stylebox("hover", k, box(Color(.17, .07, .06, .95), Color(.7, .2, .16), 2))
		t.set_stylebox("pressed", k, box(Color(.5, .07, .06, 1), Color(1, .4, .3), 2)); t.set_stylebox("disabled", k, box(Color(.07, .06, .06, .7), Color(.2, .17, .16), 2)); t.set_stylebox("focus", k, StyleBoxEmpty.new())
		t.set_color("font_color", k, BONE); t.set_color("font_hover_color", k, Color.WHITE); t.set_color("font_pressed_color", k, Color.WHITE); t.set_color("font_disabled_color", k, Color(.45, .42, .38))
	t.set_stylebox("panel", "PanelContainer", box(Color(.05, .03, .03, .9), Color(.36, .1, .08), 2, 14))
	t.set_stylebox("normal", "LineEdit", box(Color(.03, .02, .02, .95), Color(.4, .3, .22), 2)); t.set_stylebox("focus", "LineEdit", box(Color(.06, .03, .03, .95), Color(.85, .3, .2), 2))
	t.set_color("font_color", "LineEdit", BONE); t.set_color("font_placeholder_color", "LineEdit", Color(.5, .45, .4)); t.set_color("caret_color", "LineEdit", BONE)
	var g := box(Color(.75, .15, .12), Color.TRANSPARENT, 0, 0, 3); g.content_margin_top = 5; g.content_margin_bottom = 5
	var gb := box(Color(.16, .1, .09), Color(.35, .2, .16), 1, 0, 3); gb.content_margin_top = 5; gb.content_margin_bottom = 5
	t.set_stylebox("slider", "HSlider", gb); t.set_stylebox("grabber_area", "HSlider", g); t.set_stylebox("grabber_area_highlight", "HSlider", g)
	t.set_stylebox("panel", "ScrollContainer", StyleBoxEmpty.new())
	var im := GradientTexture2D.new(); im.width = 34; im.height = 34; im.fill = GradientTexture2D.FILL_RADIAL; im.fill_from = Vector2(.5, .5); im.fill_to = Vector2(.5, 0); var gr := Gradient.new(); gr.colors = [BONE, BONE, Color(BONE, 0)]; gr.offsets = [0, .88, 1]; im.gradient = gr
	for k in ["grabber", "grabber_highlight"]: t.set_icon(k, "HSlider", im)
	_th = t; return t
static func lab(t: String, sz := 22, c := BONE, f := "", al := 0) -> Label:
	var l := Label.new(); l.text = t; l.add_theme_font_size_override("font_size", sz); l.add_theme_color_override("font_color", c); l.horizontal_alignment = al as HorizontalAlignment
	if f != "": l.add_theme_font_override("font", font(f))
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE; return l
static func btn(t: String, cb: Callable, sz := 24, mn := Vector2(0, 58), snd := "ui_click") -> Button:
	var b := Button.new(); b.text = t; b.add_theme_font_size_override("font_size", sz); b.custom_minimum_size = mn; b.focus_mode = Control.FOCUS_NONE
	b.pressed.connect(func(): Snd.ui(snd); cb.call()); return b
static func sel(b: Button, on: bool):
	b.add_theme_stylebox_override("normal", box(Color(.42, .06, .05, .97), Color(1, .55, .35), 2) if on else box(Color(.10, .055, .05, .92), Color(.3, .12, .1), 2))
static func full(c: Control) -> Control: c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); return c
static func at(c: Control, l: float, t: float, r: float, b: float, ol := 0.0, ot := 0.0, orr := 0.0, ob := 0.0) -> Control:
	c.anchor_left = l; c.anchor_top = t; c.anchor_right = r; c.anchor_bottom = b; c.offset_left = ol; c.offset_top = ot; c.offset_right = orr; c.offset_bottom = ob; return c
static func hb(sep := 10) -> HBoxContainer: var h := HBoxContainer.new(); h.add_theme_constant_override("separation", sep); return h
static func vb(sep := 10) -> VBoxContainer: var h := VBoxContainer.new(); h.add_theme_constant_override("separation", sep); return h
static func face(c: int) -> Texture2D:
	var p := "res://assets/ui/face_%d.png" % c
	return load(p) if ResourceLoader.exists(p) else null
static func scroll(c: Control) -> ScrollContainer:
	var s := ScrollContainer.new(); s.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; s.add_child(c); c.size_flags_horizontal = Control.SIZE_EXPAND_FILL; return s
