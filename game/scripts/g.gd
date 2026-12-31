extends Node
## Data & utilitas global.
const PROTO := 3
const MAXP := 12
const CHARS := [
	["business-male-01", "Rafael", 0, Color("d64545")], ["male-adult-10", "Mateo", 0, Color("ff8a3c")],
	["male-adult-12", "Paco", 0, Color("4b8bd6")], ["female-adult-03", "Lupe", 1, Color("a45be0")],
	["female-adult-04", "Carmen", 1, Color("b5793c")], ["male-adult-05", "Beto", 0, Color("7dbb4a")],
	["female-adult-17", "Rosa", 1, Color("54d6a4")], ["female-adult-01", "Sofia", 1, Color("ff7fb4")],
	["male-adult-04", "Nacho", 0, Color("e0c341")], ["business-male-04", "Tulio", 0, Color("c9b08a")],
	["construction-male-07", "Chucho", 0, Color("f2661f")], ["female-adult-15", "Elena", 1, Color("5c6cf0")]]
const MODES := [
	["KLASIK", "Hantu menyamar jadi manusia. Kerjakan tugas, laporkan mayat, sidang, lalu penggal yang dicurigai."],
	["DUKUN & PENJAGA", "Seperti Klasik, ditambah Dukun (menerawang satu orang tiap ronde) dan Penjaga (melindungi satu orang)."],
	["BURU", "Hantu tidak menyamar. Tanpa sidang. Selesaikan ritual atau bertahan sampai fajar."],
	["WABAH", "Siapa pun yang terbunuh bangkit jadi hantu. Bertahan sampai fajar."]]
const LEVELS := ["Mudah", "Normal", "Jenius"]
enum { KLASIK, PERAN, BURU, WABAH }
enum { WARGA, HANTU, DUKUN, PENJAGA }
const ROLE_NAMES := ["WARGA", "HANTU", "DUKUN", "PENJAGA"]
const ROLE_COL := [Color("e8dcc0"), Color("ff2b2b"), Color("b478ff"), Color("58c8ff")]

var cfg := {"name": "", "char": 0, "sens": 1.0, "mus": 0.7, "sfx": 0.9, "q": 1, "scare": 1, "vhs": 1, "fp": 0, "vib": 1,
	"map": 0, "mode": 0, "bots": 9, "level": 1, "ghosts": 0, "talk": 60, "cd": 25, "tasks": 5}
var args := {}
var _tex := {}
var _mats := {}
var anims: AnimationLibrary
var fingers := {}

func _ready():
	for a in OS.get_cmdline_user_args():
		var p = a.trim_prefix("--").split("=")
		args[p[0]] = p[1] if p.size() > 1 else "1"
	if not args.has("fresh"):
		var c := ConfigFile.new()
		if c.load("user://malamkartel.cfg") == OK:
			for k in cfg:
				var v = c.get_value("a", k, cfg[k])
				if typeof(v) == typeof(cfg[k]) or (typeof(v) in [TYPE_INT, TYPE_FLOAT] and typeof(cfg[k]) in [TYPE_INT, TYPE_FLOAT]): cfg[k] = v
	if cfg.name == "": cfg.name = "Pemain%d" % (randi() % 90 + 10)
	cfg.char = clampi(cfg.char, 0, CHARS.size() - 1)
	anims = load("res://assets/anims.res")
	fingers = JSON.parse_string(FileAccess.get_file_as_string("res://assets/fingers.json"))
	apply_quality()

func save():
	if args.has("fresh"): return
	var c := ConfigFile.new()
	for k in cfg: c.set_value("a", k, cfg[k])
	c.save("user://malamkartel.cfg")

func apply_quality():
	var v := get_viewport()
	v.scaling_3d_scale = [0.6, 0.8, 1.0][cfg.q]
	v.msaa_3d = Viewport.MSAA_2X if cfg.q == 2 else Viewport.MSAA_DISABLED
	v.positional_shadow_atlas_size = [512, 1024, 2048][cfg.q]
	Engine.max_fps = 60 if cfg.q > 0 else 45

func tex(n: String) -> Texture2D:
	if not _tex.has(n):
		var t: Texture2D = null
		for p in ["res://assets/tex/%s.jpg" % n, "res://assets/chars/%s.png" % n, "res://assets/fx/%s.png" % n]:
			if ResourceLoader.exists(p): t = load(p); break
		_tex[n] = t
	return _tex[n]

func surf(n: String, uv := 0.5, tint := Color.WHITE, rough := 0.85) -> StandardMaterial3D:
	var k := "%s|%s|%s|%s" % [n, uv, tint, rough]
	if not _mats.has(k):
		var m := StandardMaterial3D.new()
		m.albedo_texture = tex(n + "_c") if tex(n + "_c") else tex(n)
		m.albedo_color = tint
		m.vertex_color_use_as_albedo = true
		m.roughness = rough
		m.metallic_specular = 0.35
		if tex(n + "_n") and cfg.q > 0:
			m.normal_enabled = true; m.normal_texture = tex(n + "_n")
		m.uv1_scale = Vector3(uv, uv, uv)
		m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC if cfg.q == 2 else BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
		_mats[k] = m
	return _mats[k]

var _hide: ShaderMaterial
func hide_mat() -> ShaderMaterial:
	if _hide == null:
		var sh := Shader.new(); sh.code = "shader_type spatial; render_mode unshaded, shadows_disabled; void vertex(){ VERTEX = vec3(0.0); }"
		_hide = ShaderMaterial.new(); _hide.shader = sh
	return _hide

func char_mat(id: String, kind: String) -> StandardMaterial3D:
	var k := "c|" + id + "|" + kind
	if not _mats.has(k):
		var m := StandardMaterial3D.new()
		m.roughness = 0.78; m.metallic_specular = 0.3
		if kind == "gore":
			m.albedo_color = Color(.38, .0, .0); m.roughness = .25
		else:
			m.albedo_texture = tex("%s_%s_c" % [id, kind])
			var nt := tex("%s_%s_n" % [id, kind])
			if nt and cfg.q > 0: m.normal_enabled = true; m.normal_texture = nt
			if kind in ["hair", "gown"] or kind.begins_with("opacity"):
				m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR; m.alpha_scissor_threshold = .45; m.cull_mode = BaseMaterial3D.CULL_DISABLED
			var e := tex("%s_%s_e" % [id, kind])
			if e: m.emission_enabled = true; m.emission_texture = e; m.emission = Color.WHITE; m.emission_operator = BaseMaterial3D.EMISSION_OP_MULTIPLY; m.emission_energy_multiplier = 2.2
		_mats[k] = m
	return _mats[k]

func decal_mat(n: String) -> StandardMaterial3D:
	var k := "d|" + n
	if not _mats.has(k):
		var m := StandardMaterial3D.new()
		m.albedo_texture = tex(n); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.roughness = .22; m.metallic_specular = .7
		m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.render_priority = 1
		_mats[k] = m
	return _mats[k]

func glow_mat(c: Color, e := 2.0) -> StandardMaterial3D:
	var k := "g|%s|%s" % [c, e]
	if not _mats.has(k):
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color(c.r * e, c.g * e, c.b * e, 1)
		_mats[k] = m
	return _mats[k]

func char_id(i: int) -> String: return CHARS[clampi(i, 0, CHARS.size() - 1)][0]
func char_col(i: int) -> Color: return CHARS[clampi(i, 0, CHARS.size() - 1)][3]

func vibrate(ms: int):
	if cfg.vib and OS.has_feature("mobile"): Input.vibrate_handheld(ms)
