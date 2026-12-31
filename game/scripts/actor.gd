class_name Actor extends Node3D
## Pemain/bot di dunia: bentuk manusia, bentuk hantu, senter, langkah kaki, interpolasi jaringan.
var idx := 0
var chr := 0
var human: Rig
var ghost: Rig
var rig: Rig
var world: World
var alive := true
var p2 := Vector2.ZERO
var yaw := 0.0
var pitch := 0.0
var vel := Vector2.ZERO
var torch_on := true
var spot: SpotLight3D
var is_me := false
var name3: Label3D
var buf: Array = []     # [t, x, z, yaw, pitch, flags]
var net := false
var step_d := 0.0
var _pv := Vector2.ZERO
var _look := Vector2.ZERO
var look_target = null
var frozen := false
var form_t := 0.0
var cam_d := 0.0

func setup(i: int, c: int, w: World):
	idx = i; chr = c; world = w
	human = Rig.new(); add_child(human); human.setup(G.char_id(c), G.CHARS[c][2] == 1); human.hold_torch(); rig = human
	spot = SpotLight3D.new(); spot.spot_range = 15; spot.spot_angle = 27; spot.spot_attenuation = .8; spot.spot_angle_attenuation = .6; spot.light_energy = 3.2; spot.light_color = Color(1, .93, .78); spot.light_specular = .4; spot.light_projector = null; spot.visible = false
	add_child(spot)
	name3 = Label3D.new(); name3.billboard = BaseMaterial3D.BILLBOARD_ENABLED; name3.font = load("res://assets/fonts/oswald.woff2"); name3.font_size = 34; name3.outline_size = 9; name3.pixel_size = .0034; name3.position.y = 2.02; name3.visibility_range_end = 11; name3.modulate = Color(1, 1, 1, .9)
	add_child(name3)

func form(g: bool, dur := 0.0):
	if g and ghost == null: ghost = Rig.new(); add_child(ghost); ghost.setup("hantu", true)
	var n := ghost if g else human
	if n != rig:
		rig.visible = false; n.visible = true; n.spd = rig.spd; rig = n
	form_t = dur

func place(p: Vector2, y := 0.0):
	p2 = p; yaw = y; vel = Vector2.ZERO; buf.clear(); position = Vector3(p.x, 0, p.y); rotation.y = y; _pv = Vector2.ZERO

func push_state(t: float, x: float, z: float, yw: float, pt: float, fl: int):
	buf.append([t, x, z, yw, pt, fl])
	if buf.size() > 24: buf.pop_front()

func _interp(dt: float):
	if buf.is_empty(): return
	var now := Time.get_ticks_msec() / 1000.0 - .12
	while buf.size() > 2 and buf[1][0] < now: buf.pop_front()
	var a = buf[0]; var b = buf[mini(1, buf.size() - 1)]
	var k := clampf((now - a[0]) / maxf(b[0] - a[0], .001), 0, 1.25) if b[0] > a[0] else 1.0
	var q := Vector2(lerpf(a[1], b[1], k), lerpf(a[2], b[2], k))
	if q.distance_to(p2) > 3.0: p2 = q; vel = Vector2.ZERO
	else:
		var np := p2.lerp(q, 1.0 - exp(-dt * 22.0)); vel = vel.lerp((np - p2) / maxf(dt, .001), 1.0 - exp(-dt * 14.0)); p2 = np
	yaw = lerp_angle(yaw, lerp_angle(a[3], b[3], minf(k, 1)), 1.0 - exp(-dt * 16.0)); pitch = lerpf(pitch, b[4], .2); torch_on = b[5] & 1

func _process(dt):
	if form_t > 0:
		form_t -= dt
		if form_t <= 0 and alive: form(false)
	if net and not frozen: _interp(dt)
	position = Vector3(p2.x, position.y, p2.y)
	var spd := vel.length()
	# badan menghadap arah gerak, kepala mengikuti arah pandang
	var by := rotation.y
	var want := yaw
	if spd > .35 and rig.act == "":
		want = atan2(vel.x, vel.y)
		var df := wrapf(want - yaw, -PI, PI)
		if absf(df) > 2.2 and spd < 2.0: want = want + PI
	by = lerp_angle(by, want, 1.0 - exp(-dt * (10.0 if spd > .35 else 7.0)))
	rotation.y = by
	var acc := (vel - _pv) / maxf(dt, .001); _pv = vel
	var la := acc.rotated(by) * .09
	var t := Vector2(clampf(wrapf(yaw - by, -PI, PI), -1.25, 1.25), clampf(-pitch, -.6, .6))
	if look_target != null:
		var d: Vector3 = look_target - (global_position + Vector3(0, 1.6, 0)); t = Vector2(clampf(wrapf(atan2(d.x, d.z) - global_rotation.y, -PI, PI), -1.2, 1.2), clampf(-atan2(d.y, Vector2(d.x, d.z).length()), -.6, .6))
	_look = _look.lerp(t, 1.0 - exp(-dt * 9.0)); rig.mod.yaw = _look.x; rig.mod.pitch = _look.y
	var hold := torch_on and alive and not rig.ghost and rig.act == ""
	rig.mod.arm = move_toward(rig.mod.arm, 1.0 if hold else 0.0, dt * 4)
	if rig.torch: rig.torch.visible = alive
	var ev := 1
	if not is_me: ev = 1 if cam_d < 9 else (2 if cam_d < 17 else 4)
	rig.tick(dt, spd, la, ev)
	if spot.visible:
		spot.position = Vector3(-.22, 1.3, .35); spot.global_rotation = Vector3(pitch, yaw + PI, 0)
	if alive and spd > .5 and not rig.ghost and world:
		step_d += spd * dt
		var st := .78 if spd < 2.2 else 1.15
		if step_d > st: step_d = 0; Snd.step(self, spd)
