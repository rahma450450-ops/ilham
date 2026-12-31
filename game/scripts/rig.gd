class_name Rig extends Node3D
## Satu model humanoid + pencampur animasi halus + modifier tulang (lirikan kepala, lengan senter).
class Mod extends SkeletonModifier3D:
	var yaw := 0.0
	var pitch := 0.0
	var arm := 0.0
	var bow := 0.0     # membungkuk di balok penggal, tangan terikat di belakang
	var b := {}
	func turn(s: Skeleton3D, i: int, q: Quaternion):
		var g := s.get_bone_global_pose(i); var p := s.get_bone_global_pose(s.get_bone_parent(i))
		s.set_bone_pose_rotation(i, (p.basis.orthonormalized().get_rotation_quaternion().inverse() * q * g.basis.orthonormalized().get_rotation_quaternion()).normalized())
	func aim(s: Skeleton3D, i: int, c: int, dir: Vector3, w: float):
		var cur := (s.get_bone_global_pose(c).origin - s.get_bone_global_pose(i).origin).normalized()
		if cur.dot(dir) < -.98: return
		turn(s, i, Quaternion.IDENTITY.slerp(Quaternion(cur, dir.normalized()), w))
	func _process_modification():
		var s := get_skeleton()
		if s == null: return
		if b.is_empty():
			for n in ["Spine2", "Neck", "Head", "R_UpperArm", "R_Forearm", "R_Hand", "R_Finger2", "Spine", "Spine1", "L_UpperArm", "L_Forearm", "L_Hand"]: b[n] = s.find_bone(n)
		if bow > .01:
			for q in [["Spine", .42], ["Spine1", .42], ["Spine2", .30], ["Neck", .12], ["Head", -.05]]: turn(s, b[q[0]], Quaternion(Vector3.RIGHT, q[1] * bow))
			for d in [["R_", -1.0], ["L_", 1.0]]:
				aim(s, b[d[0] + "UpperArm"], b[d[0] + "Forearm"], Vector3(d[1] * .34, .10, -.9), bow)
				aim(s, b[d[0] + "Forearm"], b[d[0] + "Hand"], Vector3(d[1] * -.62, .22, -.62), bow)
			return
		if arm > .02:
			var f := Basis(Vector3.UP, yaw * .6) * Basis(Vector3.RIGHT, pitch * .8)
			aim(s, b.R_UpperArm, b.R_Forearm, f * Vector3(-.28, -.86, .42), arm)
			aim(s, b.R_Forearm, b.R_Hand, f * Vector3(.10, .16, .98), arm)
			aim(s, b.R_Hand, b.R_Finger2, f * Vector3(.05, .05, 1.0), arm * .85)
		if absf(yaw) + absf(pitch) > .01:
			turn(s, b.Spine2, Quaternion(Vector3.UP, yaw * .22))
			turn(s, b.Neck, Quaternion(Vector3.UP, yaw * .33) * Quaternion(Vector3.RIGHT, pitch * .3))
			turn(s, b.Head, Quaternion(Vector3.UP, yaw * .45) * Quaternion(Vector3.RIGHT, pitch * .6))

var id := ""
var ghost := false
var skel: Skeleton3D
var body: MeshInstance3D
var head: MeshInstance3D
var tree: AnimationTree
var bt: AnimationNodeBlendTree
var mod: Mod
var slot := 0
var act := ""
var act_t := 0.0     # sisa waktu; <0 = tahan
var walk_v := 1.59
var run_v := 3.22
var talk := 0.0
var fear := 0.0
var spd := 0.0
var _acc := 0.0
var _blink := 2.0
var _talk_k := 0.0
var _t := 0.0
var _lean := Vector2.ZERO
var hand: BoneAttachment3D
var torch: Node3D

func setup(cid: String, female := false):
	id = cid; ghost = cid == "hantu"
	var inst: Node3D = load("res://assets/chars/%s.glb" % id).instantiate(); add_child(inst)
	skel = inst.find_children("*", "Skeleton3D", true, false)[0]
	for m in inst.find_children("*", "MeshInstance3D", true, false):
		if m.name == "MBody": body = m
		if m.name == "MHead": head = m
		for i in m.mesh.get_surface_count():
			var k: String = m.mesh.surface_get_material(i).resource_name
			m.set_surface_override_material(i, G.hide_mat() if k == "gore" else G.char_mat(id, k))
	var ap := AnimationPlayer.new(); ap.add_animation_library("", G.anims); inst.add_child(ap)
	ap.root_node = ap.get_path_to(skel.get_parent())
	bt = AnimationNodeBlendTree.new()
	var idle := "z_idle" if ghost else ("idle_f" if female else "idle_m")
	var wk := "z_walk" if ghost else "walk"; var rn := "z_run" if ghost else "run"
	walk_v = G.anims.get_animation(wk).get_meta("speed", 1.59); run_v = G.anims.get_animation(rn).get_meta("speed", 3.22)
	if ghost: walk_v = .9; run_v = 2.6
	for q in [["idle", idle], ["walk", wk], ["run", rn], ["a0", "look"], ["a1", "look"]]:
		var n := AnimationNodeAnimation.new(); n.animation = q[1]; bt.add_node(q[0], n)
	var wr := AnimationNodeBlend2.new(); wr.sync = true; bt.add_node("wr", wr); bt.connect_node("wr", 0, "walk"); bt.connect_node("wr", 1, "run")
	bt.add_node("ts", AnimationNodeTimeScale.new()); bt.connect_node("ts", 0, "wr")
	bt.add_node("im", AnimationNodeBlend2.new()); bt.connect_node("im", 0, "idle"); bt.connect_node("im", 1, "ts")
	for i in 2: bt.add_node("s%d" % i, AnimationNodeTimeScale.new()); bt.connect_node("s%d" % i, 0, "a%d" % i)
	var st := AnimationNodeTransition.new(); st.xfade_time = .25; st.input_count = 3
	for i in 3: st.set_input_name(i, ["loco", "a0", "a1"][i])
	bt.add_node("st", st); bt.connect_node("st", 0, "im"); bt.connect_node("st", 1, "s0"); bt.connect_node("st", 2, "s1")
	bt.connect_node("output", 0, "st")
	tree = AnimationTree.new(); tree.tree_root = bt; inst.add_child(tree); tree.anim_player = tree.get_path_to(ap)
	tree.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL; tree.active = true
	mod = Mod.new(); skel.add_child(mod)
	grip(false)
	hand = BoneAttachment3D.new(); hand.bone_name = "R_Hand"; skel.add_child(hand)
	_t = randf() * 9; tree.advance(randf() * 2.0)

func grip(on: bool):
	for n in G.fingers.relax:
		var i := skel.find_bone(n)
		var src = G.fingers.grip if on and n.begins_with("R_") and G.fingers.grip.has(n) else G.fingers.relax
		if i >= 0: skel.set_bone_pose_rotation(i, Quaternion(src[n][0], src[n][1], src[n][2], src[n][3]))

func hold_torch():
	if torch: return
	torch = Node3D.new(); hand.add_child(torch)
	var m := MeshInstance3D.new(); var c := CylinderMesh.new(); c.top_radius = .026; c.bottom_radius = .018; c.height = .2; c.radial_segments = 8; c.rings = 1; m.mesh = c
	m.material_override = G.surf("grunge", 1, Color(.12, .12, .13), .4); torch.add_child(m)
	grip(true)

func play(a: String, speed := 1.0, hold := false, dur := 0.0):
	if not G.anims.has_animation(a): return
	var L := G.anims.get_animation(a).length / speed
	slot = 1 - slot; act = a; act_t = -1.0 if hold else (dur if dur > 0 else L - .2)
	(bt.get_node("a%d" % slot) as AnimationNodeAnimation).animation = a
	tree.set("parameters/s%d/scale" % slot, speed)
	tree.set("parameters/st/transition_request", "a%d" % slot)

func stop():
	if act == "": return
	act = ""; act_t = 0; tree.set("parameters/st/transition_request", "loco")

func set_idle(a: String): (bt.get_node("idle") as AnimationNodeAnimation).animation = a

func shape(n: String, v: float):
	if head: head.set("blend_shapes/" + n, v)

func bone_pos(n: String) -> Vector3: return skel.global_transform * skel.get_bone_global_pose(skel.find_bone(n)).origin

## vlocal: kecepatan di ruang lokal (x samping, z depan)
func tick(dt: float, v: float, accel := Vector2.ZERO, every := 1):
	spd = lerpf(spd, v, 1.0 - exp(-dt * 11.0))
	_t += dt; _acc += dt
	if act != "" and act_t > 0:
		act_t -= dt
		if act_t <= 0: stop()
	_lean = _lean.lerp(accel.limit_length(1.0), 1.0 - exp(-dt * 6.0))
	rotation.x = _lean.y * .11; rotation.z = -_lean.x * .10
	if ghost: position.y = .06 + sin(_t * 1.7) * .05
	if every > 1 and Engine.get_process_frames() % every != int(get_instance_id()) % every: return
	var mv := clampf(spd / .7, 0, 1); var k := clampf((spd - walk_v) / (run_v - walk_v), 0, 1)
	var base := lerpf(walk_v, run_v, k)
	tree.set("parameters/im/blend_amount", mv); tree.set("parameters/wr/blend_amount", k); tree.set("parameters/ts/scale", clampf(spd / base, .5, 1.55))
	tree.advance(_acc); _acc = 0
	if ghost: shape("Fear", clampf(fear + .12 + .08 * sin(_t * 1.3), 0, 1)); return
	_blink -= dt * every
	if _blink < -.13: _blink = randf_range(1.6, 5.0)
	shape("Blink", clampf(1.0 - absf(_blink + .065) / .065, 0, 1) if _blink < 0 else 0.0)
	_talk_k = move_toward(_talk_k, talk, dt * every * 6)
	shape("Talk", _talk_k * clampf(.45 + .4 * sin(_t * 17.0) + .3 * sin(_t * 27.3 + 1.0), 0, 1)); shape("Fear", fear)

func gore():
	for m in [body, head]:
		for i in m.mesh.get_surface_count(): if m.mesh.surface_get_material(i).resource_name == "gore": m.set_surface_override_material(i, G.char_mat(id, "gore"))

## Kepala lepas (mesh pose dasar tanpa skeleton), titik asal di tengah tengkorak.
func loose_head() -> Node3D:
	gore()
	var n := Node3D.new(); var m := MeshInstance3D.new(); m.mesh = head.mesh.duplicate(); n.add_child(m) # salinan: mesh yang dipakai bersama tubuh bertulang bisa hilang dari layar
	for i in head.mesh.get_surface_count(): m.set_surface_override_material(i, head.get_surface_override_material(i))
	var hb := skel.get_bone_global_rest(skel.find_bone("Head")).origin
	m.position = -(hb + Vector3(0, .09, .02)); m.set("blend_shapes/Fear", .75)
	return n
