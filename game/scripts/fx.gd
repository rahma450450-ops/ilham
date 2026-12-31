class_name Fx
## Darah, partikel, serpihan.
static func spray(par: Node, p: Vector3, dir: Vector3, n := 40, sp := 3.5, life := .8, one := true, spread := 28.0) -> CPUParticles3D:
	var c := CPUParticles3D.new(); c.amount = n; c.lifetime = life; c.one_shot = one; c.explosiveness = .85 if one else 0.0; c.direction = dir; c.spread = spread
	c.initial_velocity_min = sp * .45; c.initial_velocity_max = sp; c.gravity = Vector3(0, -9.8, 0); c.scale_amount_min = .4; c.scale_amount_max = 1.5; c.local_coords = false
	var q := QuadMesh.new(); q.size = Vector2(.05, .05); var m := StandardMaterial3D.new(); m.albedo_texture = G.tex("lembut"); m.albedo_color = Color(.42, .0, .0, 1); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR; m.alpha_scissor_threshold = .25; m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; m.roughness = .3; q.material = m; c.mesh = q
	par.add_child(c); c.global_position = p; c.emitting = true
	if one: par.get_tree().create_timer(life + .4).timeout.connect(func(): if is_instance_valid(c): c.queue_free())
	return c

static func pool(w: World, p: Vector2, size := 1.9, t := 5.0):
	var q := w.blood(p, "darah_genang", 1.0); q.scale = Vector3(.15, 1, .15)
	q.create_tween().set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC).tween_property(q, "scale", Vector3(size, 1, size), t)
	return q

static func splat_wall(w: World, p: Vector2):
	for k in 6:
		var d := Vector2.from_angle(TAU * k / 6 + randf()); var f := w.cast(p, p + d * 2.2)
		if f >= 1: w.blood(p + d * randf_range(.6, 1.6), "darah_ciprat", randf_range(.7, 1.5)); continue
		var h := p + d * 2.2 * f; var n := Vector2.ZERO
		if absf(h.x - round(h.x)) < absf(h.y - round(h.y)): n = Vector2(-signf(d.x), 0)
		else: n = Vector2(0, -signf(d.y))
		var r := w.room_at(p); if r < 0: continue
		w.quad(Vector3(h.x + n.x * .02, randf_range(.9, 1.7), h.y + n.y * .02), Vector2.ONE * randf_range(.9, 1.6), G.decal_mat("darah_ciprat"), 1 << (w.rooms[r].layer - 1), randf() * TAU, Vector3(n.x, 0, n.y))
