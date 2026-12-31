class_name Stage extends Node3D
## Panggung bawah tanah: ruang sidang (meja bundar) dan tempat pemenggalan.
const MEET := Vector2(500, 500)
const EXEC := Vector2(500, 530)
var lamp: OmniLight3D
var block: Node3D
var algojo: Rig
var axe: Node3D
var _t := 0.0

func _box(p: Vector3, s: Vector3, m: Material, rot := 0.0):
	var i := MeshInstance3D.new(); var b := BoxMesh.new(); b.size = s; i.mesh = b; i.material_override = m; i.position = p; i.rotation.y = rot; add_child(i); return i

func _room(c: Vector2, r: float, wall: String, floor_: String):
	var f := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2(r * 2, r * 2); f.mesh = pm; f.position = Vector3(c.x, 0, c.y); var fm: StandardMaterial3D = G.surf(floor_, r, Color(.7, .65, .6), .5); f.material_override = fm; add_child(f)
	for k in 8:
		var a := TAU * k / 8; var w := MeshInstance3D.new(); var q := QuadMesh.new(); q.size = Vector2(r * .86, 4.2); w.mesh = q; w.material_override = G.surf(wall, 2.0, Color(.65, .6, .58)); w.position = Vector3(c.x + sin(a) * r, 2.1, c.y + cos(a) * r); w.rotation.y = a + PI; add_child(w)
	var cl := MeshInstance3D.new(); cl.mesh = pm; cl.position = Vector3(c.x, 4.2, c.y); cl.rotation.x = PI; cl.material_override = G.surf("worn_planks", r, Color(.4, .36, .33)); add_child(cl)

func _light(p: Vector3, c: Color, e: float, r: float) -> OmniLight3D:
	var l := OmniLight3D.new(); l.position = p; l.light_color = c; l.light_energy = e; l.omni_range = r; add_child(l); return l

func _prop(n: String, p: Vector3, yaw := 0.0, s := 1.0, tint := Color.WHITE) -> Node3D:
	var sc: Node3D = load("res://assets/props/%s.glb" % n).instantiate(); for m in sc.find_children("*", "MeshInstance3D", true, false): m.material_override = G.surf("grunge", 1, tint * (2.0 if MapData.TINT.has(n) else 1.0) * MapData.TINT.get(n, Color.WHITE), .6)
	sc.position = p; sc.rotation.y = yaw; sc.scale = Vector3.ONE * s; add_child(sc); return sc

func _ready():
	var M := Vector3(MEET.x, 0, MEET.y); var E := Vector3(EXEC.x, 0, EXEC.y)
	_room(MEET, 6.4, "brick_villa_floor", "worn_planks"); _room(EXEC, 7.0, "damaged_plaster", "concrete_floor_worn_001")
	var tb := MeshInstance3D.new(); var cy := CylinderMesh.new(); cy.top_radius = 1.75; cy.bottom_radius = 1.7; cy.height = .1; tb.mesh = cy; tb.position = M + Vector3(0, .76, 0); tb.material_override = G.surf("dark_paneled_wood", 3, Color(.9, .75, .65), .4); add_child(tb)
	var lg := MeshInstance3D.new(); var c2 := CylinderMesh.new(); c2.top_radius = .3; c2.bottom_radius = .6; c2.height = .72; lg.mesh = c2; lg.position = M + Vector3(0, .36, 0); lg.material_override = tb.material_override; add_child(lg)
	_prop("tengkorak", M + Vector3(0, .81, 0), .4, 1.1); _prop("pisau", M + Vector3(.5, .83, .3), 1, 1.0).rotation.x = PI / 2
	for k in 5: var a := TAU * k / 5; _box(M + Vector3(cos(a) * .75, .88, sin(a) * .75), Vector3(.06, .15, .06), G.surf("grunge", 1, Color(.9, .85, .7))); _box(M + Vector3(cos(a) * .75, .985, sin(a) * .75), Vector3(.025, .05, .025), G.glow_mat(Color(1, .6, .2), 2.0))
	lamp = _light(M + Vector3(0, 2.7, 0), Color(1, .62, .32), 3.2, 7.5); _light(M + Vector3(0, 1.25, 0), Color(1, .45, .18), 1.1, 4)
	_box(M + Vector3(0, 2.85, 0), Vector3(.5, .12, .5), G.surf("grunge", 1, Color(.15, .1, .08))); _box(M + Vector3(0, 3.5, 0), Vector3(.03, 1.3, .03), G.surf("grunge", 1, Color(.1, .1, .1)))
	# tempat penggal
	block = Node3D.new(); block.position = E; add_child(block)
	var st := MeshInstance3D.new(); var c3 := CylinderMesh.new(); c3.top_radius = .27; c3.bottom_radius = .32; c3.height = .56; c3.radial_segments = 14; st.mesh = c3; st.position = E + Vector3(0, .28, .04); st.material_override = G.surf("worn_planks", 1.5, Color(.75, .5, .4)); add_child(st)
	for q in [["darah_genang", 2.6, Vector3(.1, .012, .5)], ["darah_ciprat", 2.4, Vector3(-.6, .016, .9)], ["darah_seret", 2.6, Vector3(1.2, .014, -.4)]]:
		var d := MeshInstance3D.new(); var pm := PlaneMesh.new(); pm.size = Vector2.ONE * q[1]; d.mesh = pm; d.material_override = G.decal_mat(q[0]); d.position = E + q[2]; d.rotation.y = randf() * 6; add_child(d)
	for k in 6: var a := TAU * (k + .5) / 6; _prop("lilin", E + Vector3(sin(a) * 4.6, 0, cos(a) * 4.6), a); _box(E + Vector3(sin(a) * 4.6, 1.5, cos(a) * 4.6), Vector3(.05, .06, .05), G.glow_mat(Color(1, .55, .2), 2))
	for k in 3: _prop("tengkorak", E + Vector3(-1.5 + k * .33, 0, -1.6 - k * .1), k * 1.3)
	_light(E + Vector3(.6, 3.3, 1.2), Color(1, .5, .28), 3.4, 8.5); _light(E + Vector3(-2.6, 1.6, -2.4), Color(1, .08, .05), 2.6, 6.5); _light(E + Vector3(2.6, 1.8, 2.6), Color(.45, .55, .9), 1.0, 6)

func hang(v: float): lamp.light_energy = v

func _process(dt):
	_t += dt; if lamp: lamp.light_energy = 3.1 + sin(_t * 7) * .15 + (sin(_t * 31) * .4 if sin(_t * .7) > .9 else 0.0); lamp.position.x = MEET.x + sin(_t * 1.1) * .22
	if algojo and algojo.visible: algojo.tick(dt, 0)

func need_algojo() -> Rig:
	if algojo == null:
		algojo = Rig.new(); add_child(algojo); algojo.setup("construction-male-01"); algojo.scale = Vector3.ONE * 1.12; algojo.grip(true)
		axe = Node3D.new(); algojo.hand.add_child(axe)
		var a: Node3D = load("res://assets/props/kapak.glb").instantiate(); for m in a.find_children("*", "MeshInstance3D", true, false): m.material_override = G.surf("grunge", 1, Color(1.1, 1.1, 1.1), .35)
		axe.add_child(a); a.name = "k"
	algojo.visible = true; return algojo
