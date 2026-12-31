class_name World extends Node3D
## Membangun peta 3D dari denah, plus tabrakan 2D, garis pandang, dan navigasi.
const DOORH := 2.25
const AMB := .42
var id := 0
var data: Dictionary
var W := 0
var H := 0
var rooms: Array = []
var cell: PackedInt32Array
var vw: PackedByteArray  # dinding vertikal (W+1)*H : 0 kosong 1 dinding 2 pintu
var hw: PackedByteArray  # dinding horizontal W*(H+1)
var boxes: Array = []    # [x0,z0,x1,z1,tinggi]
var hash: Array = []
var astar := AStar2D.new()
var tasks: Array = []
var panel := {}
var altar := {}
var bell := {}
var vents: Array = []
var spawns: Array = []
var lights: Array = []
var lamps: Array = []
var doors: Array = []
var env: Environment
var vent_nodes: Array = []
var _resv: Array = []
var _rng := RandomNumberGenerator.new()
var _dark := false
var _t := 0.0
var _props := {}
var visual := true

func build(map_id: int):
	id = map_id; data = MapData.MAPS[id]; W = data.size[0]; H = data.size[1]
	visual = not G.args.has("novis")
	_rng.seed = 1986 + id * 77
	cell.resize(W * H); cell.fill(-1)
	for i in data.r.size():
		var r = data.r[i]
		rooms.append({"name": r[0], "x": r[1], "y": r[2], "w": r[3], "h": r[4], "sty": MapData.STY[r[5]], "s": r[5], "props": r[6], "tasks": r[7], "out": MapData.STY[r[5]][2] == "", "layer": 2 + i % 18, "cells": 0, "adj": []})
		for y in range(r[2], r[2] + r[4]):
			for x in range(r[1], r[1] + r[3]): cell[y * W + x] = i
	for c in cell: if c >= 0: rooms[c].cells += 1
	_walls(); _place(); _nav(); _spots()
	if visual: _env(); _mesh(); _lights()

func rc(x: int, y: int) -> int: return -1 if x < 0 or y < 0 or x >= W or y >= H else cell[y * W + x]
func room_at(p: Vector2) -> int: return rc(int(floor(p.x)), int(floor(p.y)))
func room_name(p: Vector2) -> String:
	var r := room_at(p)
	return rooms[r].name if r >= 0 else "?"
func room_center(i: int) -> Vector2:
	var r = rooms[i]
	return near_free(Vector2(r.x + r.w * .5, r.y + r.h * .5), i)

func _sep(a: int, b: int) -> bool:
	if a == b: return false
	if a < 0 or b < 0: return true
	return not (rooms[a].out and rooms[b].out and rooms[a].s != "kolam" and rooms[b].s != "kolam")

func _walls():
	vw.resize((W + 1) * H); hw.resize(W * (H + 1)); hash.resize(W * H)
	for i in W * H: hash[i] = PackedInt32Array()
	for y in H:
		for x in W + 1: vw[y * (W + 1) + x] = 1 if _sep(rc(x - 1, y), rc(x, y)) else 0
	for y in H + 1:
		for x in W: hw[y * W + x] = 1 if _sep(rc(x, y - 1), rc(x, y)) else 0
	for d in data.d:
		var n := 0
		var ab := Vector2i(-1, -1)
		for k in d[3]:
			if d[2] == "h":
				if hw[d[1] * W + d[0] + k] == 1: n += 1
				hw[d[1] * W + d[0] + k] = 2; ab = Vector2i(rc(d[0], d[1] - 1), rc(d[0], d[1]))
			else:
				if vw[(d[1] + k) * (W + 1) + d[0]] == 1: n += 1
				vw[(d[1] + k) * (W + 1) + d[0]] = 2; ab = Vector2i(rc(d[0] - 1, d[1]), rc(d[0], d[1]))
		if n != d[3]: push_error("pintu salah %s di %s (%d)" % [d, data.name, n])
		var mid := Vector2(d[0] + d[3] * .5, d[1]) if d[2] == "h" else Vector2(d[0], d[1] + d[3] * .5)
		doors.append({"p": mid, "o": d[2], "w": d[3], "a": ab.x, "b": ab.y})
		if ab.x >= 0 and ab.y >= 0: rooms[ab.x].adj.append(ab.y); rooms[ab.y].adj.append(ab.x)
		_resv.append(Rect2(d[0] - .1, d[1] - 1.5, d[3] + .2, 3) if d[2] == "h" else Rect2(d[0] - 1.5, d[1] - .1, 3, d[3] + .2))
	var t := .1
	for y in H + 1:
		var x := 0
		while x < W:
			if hw[y * W + x] == 1:
				var x0 := x
				while x < W and hw[y * W + x] == 1: x += 1
				_box(x0 - t, y - t, x + t, y + t, true)
			else: x += 1
	for x in W + 1:
		var y := 0
		while y < H:
			if vw[y * (W + 1) + x] == 1:
				var y0 := y
				while y < H and vw[y * (W + 1) + x] == 1: y += 1
				_box(x - t, y0 - t, x + t, y + t, true)
			else: y += 1

func _box(x0: float, z0: float, x1: float, z1: float, tall: bool):
	var i := boxes.size()
	boxes.append([x0, z0, x1, z1, tall])
	for y in range(maxi(0, int(floor(z0 - .45))), mini(H - 1, int(floor(z1 + .45))) + 1):
		for x in range(maxi(0, int(floor(x0 - .45))), mini(W - 1, int(floor(x1 + .45))) + 1): hash[y * W + x].append(i)

func _pinfo(n: String) -> Dictionary:
	if _props.has(n): return _props[n]
	var o := {"n": n, "box": MapData.BOX.has(n)}
	var bb := AABB()
	if o.box:
		var first := true
		for b in MapData.BOX[n]:
			var a := AABB(Vector3(b[0] - b[3] * .5, b[1] - b[4] * .5, b[2] - b[5] * .5), Vector3(b[3], b[4], b[5]))
			bb = a if first else bb.merge(a); first = false
	else:
		var sc = load("res://assets/props/%s.glb" % n).instantiate()
		var mi: MeshInstance3D = sc.find_children("*", "MeshInstance3D", true, false)[0]
		var xf := Transform3D.IDENTITY
		var q: Node = mi
		while q is Node3D: xf = q.transform * xf; q = q.get_parent()
		o.mesh = mi.mesh; o.xf = xf; bb = xf * mi.mesh.get_aabb()
		sc.free()
	o.bb = bb; _props[n] = o
	return o

func _inside(r: int, q: Rect2) -> bool:
	for y in range(int(floor(q.position.y + .02)), int(floor(q.end.y - .02)) + 1):
		for x in range(int(floor(q.position.x + .02)), int(floor(q.end.x - .02)) + 1):
			if rc(x, y) != r: return false
	return true

func _free(q: Rect2, m: float) -> bool:
	var g := q.grow(m)
	for v in _resv: if g.intersects(v): return false
	return true

func _put(r: int, n: String, wall: bool, extra := {}) -> Dictionary:
	var o := _pinfo(n)
	var fz: bool = n in MapData.FACEZ
	var sx: float = o.bb.size.x; var sz: float = o.bb.size.z
	var depth := sz if fz else sx
	var wid := sx if fz else sz
	var c := []
	var R = rooms[r]
	if wall:
		for y in range(R.y, R.y + R.h):
			for x in range(R.x, R.x + R.w):
				if rc(x, y) != r: continue
				if vw[y * (W + 1) + x] == 1: c.append([Vector2(x, y + .5), Vector2(1, 0)])
				if vw[y * (W + 1) + x + 1] == 1: c.append([Vector2(x + 1, y + .5), Vector2(-1, 0)])
				if hw[y * W + x] == 1: c.append([Vector2(x + .5, y), Vector2(0, 1)])
				if hw[(y + 1) * W + x] == 1: c.append([Vector2(x + .5, y + 1), Vector2(0, -1)])
	else:
		for y in range(R.y + 1, R.y + R.h - 1):
			for x in range(R.x + 1, R.x + R.w - 1):
				if rc(x, y) == r: c.append([Vector2(x + .5, y + .5), Vector2.ZERO])
	for k in 60:
		if c.is_empty(): break
		var a = c[_rng.randi() % c.size()]
		var dir: Vector2 = a[1]
		if not wall: dir = [Vector2(1, 0), Vector2(0, 1), Vector2(-1, 0), Vector2(0, -1)][_rng.randi() % 4]
		var p: Vector2 = a[0] + (dir * (depth * .5 + .13) if wall else Vector2.ZERO)
		var hs := Vector2(depth, wid) * .5 if dir.x != 0 else Vector2(wid, depth) * .5
		var q := Rect2(p - hs, hs * 2)
		if not _inside(r, q): continue
		if not _free(q, .08 if wall else .75): continue
		if wall and extra.has("stand") and not (_free(Rect2(p + dir * (depth * .5 + .55) - Vector2(.45, .45), Vector2(.9, .9)), 0) and _inside(r, Rect2(p + dir * (depth * .5 + .55) - Vector2(.4, .4), Vector2(.8, .8)))): continue
		_resv.append(q)
		var ang := atan2(dir.x, dir.y) if fz else atan2(-dir.y, dir.x)
		R.get_or_add("pl", []).append([n, p, ang])
		if o.bb.position.y < 1.2 and n != "lampu_operasi": _box(q.position.x, q.position.y, q.end.x, q.end.y, o.bb.end.y > 1.55 and not n.begins_with("lampu"))
		var stand := p + dir * (depth * .5 + .5)
		if extra.has("stand"): _resv.append(Rect2(stand - Vector2(.5, .5), Vector2(1, 1)))
		return {"pos": stand, "prop": p, "dir": -dir, "room": r, "top": o.bb.end.y}
	return {}

func _rid(n: String) -> int:
	for i in rooms.size(): if rooms[i].name == n: return i
	return 0

func _place():
	var br := _rid(data.bell)
	var bc := Vector2(rooms[br].x + rooms[br].w * .5, rooms[br].y + rooms[br].h * .5).floor() + Vector2(.0, .0)
	if rc(int(bc.x), int(bc.y)) != br:
		for y in range(rooms[br].y, rooms[br].y + rooms[br].h):
			for x in range(rooms[br].x, rooms[br].x + rooms[br].w):
				if rc(x, y) == br and Rect2(x - 3, y - 2, 6, 5).has_point(bc): bc = Vector2(x, y)
	rooms[br].get_or_add("pl", []).append(["T_lonceng", bc, 0.0])
	_box(bc.x - .3, bc.y - .3, bc.x + .3, bc.y + .3, false); _resv.append(Rect2(bc - Vector2(2.4, 2.4), Vector2(4.8, 4.8)))
	bell = {"pos": bc, "prop": bc, "room": br, "top": 1.3}
	panel = _put(_rid(data.panel), "T_panel", true, {"stand": 1})
	altar = _put(_rid(data.altar), "T_altar", true, {"stand": 1})
	for i in rooms.size():
		for t in rooms[i].tasks:
			var s := {}
			if t == "darah":
				for k in 80:
					var q := Vector2(rooms[i].x + 1.5 + _rng.randf() * (rooms[i].w - 3), rooms[i].y + 1.5 + _rng.randf() * (rooms[i].h - 3))
					if rooms[i].h <= 3: q.y = rooms[i].y + 1.5
					var rr := Rect2(q - Vector2(.8, .8), Vector2(1.6, 1.6))
					if _inside(i, rr) and _free(rr, 0): s = {"pos": q, "prop": q, "dir": Vector2(0, 1), "room": i, "top": .1}; _resv.append(rr); break
			else: s = _put(i, "T_" + t, true, {"stand": 1})
			if s.is_empty(): push_error("tugas %s tak muat di %s" % [t, rooms[i].name]); continue
			s.type = t; s.id = tasks.size(); tasks.append(s)
	for i in rooms.size():
		for pn in rooms[i].props:
			var c: bool = pn.ends_with(":c")
			_put(i, pn.trim_suffix(":c"), not c)

func clear_at(p: Vector2, r := .3) -> bool:
	var x := int(floor(p.x)); var y := int(floor(p.y))
	if x < 0 or y < 0 or x >= W or y >= H or cell[y * W + x] < 0: return false
	for i in hash[y * W + x]:
		var b = boxes[i]
		var dx := p.x - clampf(p.x, b[0], b[2]); var dz := p.y - clampf(p.y, b[1], b[3])
		if dx * dx + dz * dz < r * r: return false
	return true

func near_free(p: Vector2, room := -2) -> Vector2:
	var best := p; var bd := 1e9
	for y in H:
		for x in W:
			var q := Vector2(x + .5, y + .5)
			var d := q.distance_squared_to(p)
			if d < bd and astar.has_point(y * W + x) and not astar.is_point_disabled(y * W + x) and (room == -2 or rc(x, y) == room): bd = d; best = q
	return best

func _nav():
	for y in H:
		for x in W:
			if clear_at(Vector2(x + .5, y + .5), .31): astar.add_point(y * W + x, Vector2(x + .5, y + .5))
	for y in H:
		for x in W:
			var a := y * W + x
			if not astar.has_point(a): continue
			for d in [Vector2i(1, 0), Vector2i(0, 1), Vector2i(1, 1), Vector2i(-1, 1)]:
				var b: Vector2i = Vector2i(x, y) + d
				if b.x < 0 or b.x >= W or b.y >= H or not astar.has_point(b.y * W + b.x): continue
				if cast(Vector2(x + .5, y + .5), Vector2(b) + Vector2(.5, .5), .3, false) >= 1.0: astar.connect_points(a, b.y * W + b.x)
	# buang pulau yang tidak terhubung ke lonceng
	var start := astar.get_closest_point(bell.pos + Vector2(1, 1))
	var seen := {start: true}; var q := [start]
	while not q.is_empty():
		for n in astar.get_point_connections(q.pop_back()): if not seen.has(n): seen[n] = true; q.append(n)
	for p in astar.get_point_ids(): if not seen.has(p): astar.set_point_disabled(p, true)

func _spots():
	for k in 12:
		var a := TAU * k / 12.0
		spawns.append(near_free(bell.pos + Vector2(cos(a), sin(a)) * 1.9))
	# lorong gaib: ruangan yang saling berjauhan
	var cand := []
	for i in rooms.size(): if i != bell.room and rooms[i].cells >= 40 and not rooms[i].name.begins_with("Lorong"): cand.append(i)
	var pick := [cand[0]]
	while pick.size() < 5:
		var bi := -1; var bd := -1.0
		for c in cand:
			var d := 1e9
			for q in pick: d = minf(d, room_center(c).distance_to(room_center(q)))
			if d > bd and not c in pick: bd = d; bi = c
		pick.append(bi)
	for r in pick:
		var R = rooms[r]
		var best := room_center(r); var bs := -1.0
		for k in 40:
			var p := near_free(Vector2(R.x + _rng.randf() * R.w, R.y + _rng.randf() * R.h), r)
			var s := 9.0
			for d in doors: s = minf(s, p.distance_to(d.p))
			for t in tasks: s = minf(s, p.distance_to(t.pos) * 1.5)
			for t in vents: s = minf(s, p.distance_to(t) * .25)
			if s > bs: bs = s; best = p
		vents.append(best)

# ---------- gerak & pandangan ----------
func move(p: Vector2, d: Vector2, r := .3) -> Vector2:
	var n := maxi(1, int(ceil(d.length() / .2)))
	for s in n:
		p += d / n
		for it in 2:
			var x := clampi(int(floor(p.x)), 0, W - 1); var y := clampi(int(floor(p.y)), 0, H - 1)
			for i in hash[y * W + x]:
				var b = boxes[i]
				var cx := clampf(p.x, b[0], b[2]); var cz := clampf(p.y, b[1], b[3])
				var v := p - Vector2(cx, cz); var l := v.length()
				if l < r:
					if l > .0001: p = Vector2(cx, cz) + v / l * r
					else:
						var e := [p.x - b[0], b[2] - p.x, p.y - b[1], b[3] - p.y]; var m := e.find(e.min())
						p += [Vector2(-e[0] - r, 0), Vector2(e[1] + r, 0), Vector2(0, -e[2] - r), Vector2(0, e[3] + r)][m]
	return p

## 1.0 bila bebas; kalau tidak, pecahan jarak ke penghalang.
func cast(a: Vector2, b: Vector2, r := 0.0, only_tall := true) -> float:
	var d := b - a; var L := d.length()
	if L < .001: return 1.0
	var best := 1.0; var n := int(ceil(L / .5)); var last := -1; var seen := {}
	for s in n + 1:
		var p := a + d * (float(s) / n)
		var x := int(floor(p.x)); var y := int(floor(p.y))
		if x < 0 or y < 0 or x >= W or y >= H: return minf(best, float(s) / n)
		var c := y * W + x
		if c == last: continue
		last = c
		for i in hash[c]:
			if seen.has(i): continue
			seen[i] = true
			var q = boxes[i]
			if only_tall and not q[4]: continue
			var t0 := 0.0; var t1 := 1.0; var ok := true
			for ax in 2:
				var o := a[ax]; var v := d[ax]; var lo: float = q[ax] - r; var hi: float = q[ax + 2] + r
				if absf(v) < 1e-6:
					if o < lo or o > hi: ok = false; break
				else:
					var u0 := (lo - o) / v; var u1 := (hi - o) / v
					if u0 > u1: var tt := u0; u0 = u1; u1 = tt
					t0 = maxf(t0, u0); t1 = minf(t1, u1)
					if t0 > t1: ok = false; break
			if ok: best = minf(best, t0)
		if best < float(s) / n: return best
	return best

func los(a: Vector2, b: Vector2) -> bool: return cast(a, b) >= 1.0

func path(a: Vector2, b: Vector2) -> PackedVector2Array:
	var ia := astar.get_closest_point(a); var ib := astar.get_closest_point(b)
	if ia < 0 or ib < 0: return PackedVector2Array()
	var raw := astar.get_point_path(ia, ib)
	if raw.is_empty(): return raw
	if clear_at(b, .28): raw.append(b)
	var out := PackedVector2Array(); var cur := a; var i := 0
	while i < raw.size():
		var j := mini(i + 9, raw.size() - 1)
		while j > i and cast(cur, raw[j], .32, false) < 1.0: j -= 1
		out.append(raw[j]); cur = raw[j]; i = j + 1
	return out

func path_len(a: Vector2, b: Vector2) -> float:
	var l := 0.0; var p := a
	for q in path(a, b): l += p.distance_to(q); p = q
	return l

# ---------- tampilan ----------
class MB:
	var v := PackedVector3Array(); var n := PackedVector3Array(); var c := PackedColorArray(); var u := PackedVector2Array(); var t := PackedFloat32Array(); var i := PackedInt32Array()
	func quad(a: Vector3, b: Vector3, d: Vector3, e: Vector3, nm: Vector3, tg: Vector3, uv: Array, col: Array):
		var k := v.size()
		v.append_array([a, b, d, e]); n.append_array([nm, nm, nm, nm]); u.append_array(uv); c.append_array(col)
		for z in 4: t.append_array([tg.x, tg.y, tg.z, 1.0])
		i.append_array([k, k + 1, k + 2, k, k + 2, k + 3])
	func add_to(m: ArrayMesh, mat: Material):
		if v.is_empty(): return
		var a := []; a.resize(Mesh.ARRAY_MAX)
		a[Mesh.ARRAY_VERTEX] = v; a[Mesh.ARRAY_NORMAL] = n; a[Mesh.ARRAY_COLOR] = c; a[Mesh.ARRAY_TEX_UV] = u; a[Mesh.ARRAY_INDEX] = i
		if not t.is_empty(): a[Mesh.ARRAY_TANGENT] = t
		m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a); m.surface_set_material(m.get_surface_count() - 1, mat)

func _env():
	env = Environment.new()
	env.background_mode = Environment.BG_COLOR; env.background_color = data.fog * .6
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.ambient_light_color = data.amb * 6.0; env.ambient_light_energy = AMB
	env.fog_enabled = true; env.fog_light_color = data.fog * 2.2; env.fog_density = .035; env.fog_sky_affect = 0
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC; env.tonemap_exposure = 1.15
	var we := WorldEnvironment.new(); we.environment = env; add_child(we)

func _corner(x: int, y: int) -> float:
	for e in [[x, y - 1, 0], [x, y, 0], [x - 1, y, 1], [x, y, 1]]:
		if e[2] == 0:
			if e[1] >= 0 and e[1] < H and vw[e[1] * (W + 1) + e[0]] == 1: return .55
		elif e[0] >= 0 and e[0] < W and hw[e[1] * W + e[0]] == 1: return .55
	return 1.0

func _mesh():
	var CH := 12
	var ch := {}
	var get_mb := func(r: int, x: int, y: int, k: String) -> MB:
		var key := [r, x / CH, y / CH, k]
		if not ch.has(key): ch[key] = MB.new()
		return ch[key]
	for y in H:
		for x in W:
			var r := rc(x, y)
			if r < 0: continue
			var R = rooms[r]; var hh: float = R.sty[5]
			var co := []
			for q in [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]]: var k := _corner(q[0], q[1]); co.append(Color(k, k, k))
			get_mb.call(r, x, y, "f").quad(Vector3(x, 0, y), Vector3(x + 1, 0, y), Vector3(x + 1, 0, y + 1), Vector3(x, 0, y + 1), Vector3.UP, Vector3.RIGHT, [Vector2(x, y), Vector2(x + 1, y), Vector2(x + 1, y + 1), Vector2(x, y + 1)], co)
			if not R.out: get_mb.call(r, x, y, "c").quad(Vector3(x, hh, y + 1), Vector3(x + 1, hh, y + 1), Vector3(x + 1, hh, y), Vector3(x, hh, y), Vector3.DOWN, Vector3.RIGHT, [Vector2(x, y + 1), Vector2(x + 1, y + 1), Vector2(x + 1, y), Vector2(x, y)], [co[3], co[2], co[1], co[0]])
	# dinding: tiap sisi ruangan
	for y in H:
		for x in W:
			var r := rc(x, y)
			if r < 0: continue
			for s in [[Vector2(x, y + 1), Vector2(x, y), Vector2(1, 0), vw[y * (W + 1) + x], rc(x - 1, y)], [Vector2(x + 1, y), Vector2(x + 1, y + 1), Vector2(-1, 0), vw[y * (W + 1) + x + 1], rc(x + 1, y)],
				[Vector2(x, y), Vector2(x + 1, y), Vector2(0, 1), hw[y * W + x], rc(x, y - 1)], [Vector2(x + 1, y + 1), Vector2(x, y + 1), Vector2(0, -1), hw[(y + 1) * W + x], rc(x, y + 1)]]:
				if s[3] == 0: continue
				if rooms[r].s == "kayu" and s[4] < 0 and s[2].y < 0: continue
				_wall(get_mb.call(r, x, y, "w"), get_mb.call(r, x, y, "j"), r, s[0], s[1], s[2], s[3])
	var built := {}
	for key in ch:
		var r: int = key[0]; var R = rooms[r]; var nk := [key[0], key[1], key[2]]
		if not built.has(nk):
			var mi := MeshInstance3D.new(); mi.mesh = ArrayMesh.new(); mi.layers = 1 << (R.layer - 1); add_child(mi); built[nk] = mi
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		var m: Material
		match key[3]:
			"f": m = G.surf(R.sty[0], .5, Color(.8, .8, .8), .45 if R.sty[6] == "basah" or data.rain and R.out else .8)
			"c": m = G.surf(R.sty[2], .4, Color(.55, .52, .5))
			"w": m = G.surf(R.sty[1], .5, Color(.85, .82, .8))
			"j": m = G.surf("dark_paneled_wood", .6, Color(.5, .42, .38))
		ch[key].add_to(built[nk].mesh, m)
	_props_mesh(); _decor()

func _wall(mb: MB, jb: MB, r: int, a: Vector2, b: Vector2, n: Vector2, kind: int):
	var hh: float = rooms[r].sty[5]; var o := n * .1; var d := (b - a)
	var n3 := Vector3(n.x, 0, n.y); var t3 := Vector3(d.x, 0, d.y)
	var a2 := a - d * .1 + o; var b2 := b + d * .1 + o
	var ua := a2.dot(d.abs()) * (1 if d.x + d.y > 0 else -1); var ub := ua + 1.2
	var ys := [0.0, .55, hh - .5, hh] if kind == 1 else [DOORH, hh]
	var cs := [.48, .95, .95, .55] if kind == 1 else [.75, .55]
	if kind == 2: a2 = a + o; b2 = b + o; ub = ua + 1.0
	for k in ys.size() - 1:
		var y0: float = ys[k]; var y1: float = ys[k + 1]; var c0 := Color(cs[k], cs[k], cs[k]); var c1 := Color(cs[k + 1], cs[k + 1], cs[k + 1])
		mb.quad(Vector3(a2.x, y1, a2.y), Vector3(b2.x, y1, b2.y), Vector3(b2.x, y0, b2.y), Vector3(a2.x, y0, a2.y), n3, t3, [Vector2(ua, -y1), Vector2(ub, -y1), Vector2(ub, -y0), Vector2(ua, -y0)], [c1, c1, c0, c0])
	if kind == 2: return
	# kusen di tepi pintu
	for e in [[a, -d], [b, d]]:
		var p: Vector2 = e[0]; var dir: Vector2 = e[1]
		if _edge(p + dir * .5, n) == 2:
			var q := p + dir * .1; var c := Color(1, 1, 1)
			var p0 := q + n * .16; var p1 := q - n * .16
			var w3 := Vector3(dir.x, 0, dir.y)
			_boxmb(jb, Vector3(q.x - dir.x * .05, DOORH * .5, q.y - dir.y * .05), Vector3(absf(dir.x) * .12 + absf(n.x) * .3, DOORH, absf(dir.y) * .12 + absf(n.y) * .3), c)

func _edge(p: Vector2, n: Vector2) -> int:
	if n.x != 0:
		var x := int(round(p.x)); var y := int(floor(p.y))
		return vw[y * (W + 1) + x] if y >= 0 and y < H else 0
	var xx := int(floor(p.x)); var yy := int(round(p.y))
	return hw[yy * W + xx] if xx >= 0 and xx < W else 0

func _boxmb(mb: MB, c: Vector3, s: Vector3, col: Color, xf := Transform3D.IDENTITY):
	var h := s * .5
	for f in [[Vector3(1, 0, 0), Vector3(0, 0, -1)], [Vector3(-1, 0, 0), Vector3(0, 0, 1)], [Vector3(0, 1, 0), Vector3(1, 0, 0)], [Vector3(0, -1, 0), Vector3(1, 0, 0)], [Vector3(0, 0, 1), Vector3(1, 0, 0)], [Vector3(0, 0, -1), Vector3(-1, 0, 0)]]:
		var n: Vector3 = f[0]; var t: Vector3 = f[1]; var u := n.cross(t)
		var w := absf(t.dot(s)); var v := absf(u.dot(s))
		var o := c + n * h
		var A := o - t * w * .5 + u * v * .5; var B := o + t * w * .5 + u * v * .5; var C := o + t * w * .5 - u * v * .5; var D := o - t * w * .5 - u * v * .5
		var lo := col * (.62 if absf(n.y) < .5 else 1.0); lo.a = 1
		mb.quad(xf * A, xf * B, xf * C, xf * D, xf.basis * n, xf.basis * t, [Vector2(0, 0), Vector2(w, 0), Vector2(w, v), Vector2(0, v)], [col, col, lo, lo])

func _props_mesh():
	var pm := G.surf("grunge", 1.0, Color.WHITE, .6)
	for r in rooms.size():
		var R = rooms[r]
		var groups := {}
		for pl in R.get("pl", []):
			var o := _pinfo(pl[0])
			var xf := Transform3D(Basis(Vector3.UP, pl[2]), Vector3(pl[1].x, 0, pl[1].y))
			var g := Vector2i(int(pl[1].x) / 12, int(pl[1].y) / 12)
			if not o.box and o.mesh.surface_get_array_len(0) > 2500:
				var mi := MeshInstance3D.new(); mi.mesh = o.mesh; mi.transform = xf * o.xf; mi.material_override = pm; mi.layers = 1 << (R.layer - 1); add_child(mi); continue
			if not groups.has(g): groups[g] = MB.new()
			var mb: MB = groups[g]
			if o.box:
				for b in MapData.BOX[pl[0]]: _boxmb(mb, Vector3(b[0], b[1], b[2]), Vector3(b[3], b[4], b[5]), b[6].srgb_to_linear() * 1.7, xf)
			else:
				var ar: Array = o.mesh.surface_get_arrays(0); var X: Transform3D = xf * o.xf
				var vv: PackedVector3Array = X * ar[Mesh.ARRAY_VERTEX]; var k := mb.v.size()
				var nn: PackedVector3Array = ar[Mesh.ARRAY_NORMAL]; var bs := X.basis.orthonormalized(); var cc = ar[Mesh.ARRAY_COLOR]
				var tint: Color = MapData.TINT.get(pl[0], Color.WHITE).srgb_to_linear() * (2.0 if MapData.TINT.has(pl[0]) else 1.0)
				for z in vv.size():
					var n := bs * nn[z]; mb.n.append(n); var p := vv[z]
					mb.u.append(Vector2(p.x, p.z) if absf(n.y) > .6 else (Vector2(p.z, p.y) if absf(n.x) > absf(n.z) else Vector2(p.x, p.y)))
					mb.t.append_array([1.0, 0.0, 0.0, 1.0])
					mb.c.append((cc[z] if cc != null and cc.size() > z else Color.WHITE) * tint)
				mb.v.append_array(vv)
				var ix = ar[Mesh.ARRAY_INDEX]
				if ix == null: for z in vv.size(): mb.i.append(k + z)
				else: for z in ix: mb.i.append(k + z)
		for g in groups:
			var mi := MeshInstance3D.new(); mi.mesh = ArrayMesh.new(); groups[g].add_to(mi.mesh, pm); mi.layers = 1 << (R.layer - 1); add_child(mi)

func quad(p: Vector3, size: Vector2, mat: Material, layer: int, yaw := 0.0, wall_n := Vector3.ZERO) -> MeshInstance3D:
	var mi := MeshInstance3D.new(); var q := PlaneMesh.new(); q.size = size; mi.mesh = q; mi.material_override = mat; mi.layers = layer
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	if wall_n != Vector3.ZERO: mi.basis = Basis(wall_n.cross(Vector3.UP).normalized(), wall_n, Vector3.UP) * Basis(Vector3.UP, yaw)
	else: mi.rotation.y = yaw
	mi.position = p; add_child(mi)
	return mi

func blood(p: Vector2, kind := "darah_genang", size := 1.6, rng: RandomNumberGenerator = null) -> MeshInstance3D:
	var r := room_at(p)
	var a := rng.randf() * TAU if rng else randf() * TAU
	return quad(Vector3(p.x, .012 + (rng.randf() if rng else randf()) * .012, p.y), Vector2(size, size), G.decal_mat(kind), (1 << (rooms[r].layer - 1)) if r >= 0 else 1, a)

func _decor():
	var rg := RandomNumberGenerator.new(); rg.seed = 666 + id
	for k in 16:
		var i := rg.randi() % rooms.size(); var R = rooms[i]
		var p := Vector2(R.x + 1 + rg.randf() * (R.w - 2), R.y + 1 + rg.randf() * (R.h - 2))
		if room_at(p) == i and clear_at(p, .3): blood(p, ["darah_ciprat", "darah_seret", "darah_genang"][k % 3], rg.randf_range(1.0, 2.2), rg)
	for k in 14: # cap tangan di dinding
		var i := rg.randi() % rooms.size(); var R = rooms[i]; var y: int = R.y; var x: int = R.x + rg.randi() % int(R.w)
		if rc(x, y) == i and hw[y * W + x] == 1: quad(Vector3(x + .5, rg.randf_range(1.1, 1.7), y + .115), Vector2(.35, .35) if k % 2 else Vector2(1.3, 1.3), G.decal_mat("darah_tangan" if k % 2 else "darah_ciprat"), 1 << (R.layer - 1), rg.randf_range(-.5, .5), Vector3(0, 0, 1))
	for t in tasks: if t.type == "darah": blood(t.pos, "darah_genang", 1.7, rg)
	# papan nama ruangan di atas pintu
	for d in doors:
		for s in 2:
			var other: int = d.b if s == 0 else d.a
			var me: int = d.a if s == 0 else d.b
			if other < 0 or me < 0: continue
			var l := Label3D.new(); l.text = rooms[other].name.to_upper(); l.font = load("res://assets/fonts/special-elite.woff2"); l.font_size = 44; l.outline_size = 12; l.pixel_size = .0062
			l.modulate = Color(1, .82, .5) if not rooms[other].out else Color(.8, .9, 1); l.shaded = false; l.modulate.a = .85
			var nn := Vector3(0, 0, -1 if s == 0 else 1) if d.o == "h" else Vector3(-1 if s == 0 else 1, 0, 0)
			l.position = Vector3(d.p.x, DOORH + .22, d.p.y) + nn * .14; l.rotation.y = atan2(nn.x, nn.z); l.visibility_range_end = 13; l.visibility_range_end_margin = 2; l.visibility_range_fade_mode = GeometryInstance3D.VISIBILITY_RANGE_FADE_DISABLED
			add_child(l)
	for v in vents:
		var q := quad(Vector3(v.x, .02, v.y), Vector2(1.3, 1.3), _vent_mat(), 1 << (rooms[room_at(v)].layer - 1)); vent_nodes.append(q)
	if data.name.begins_with("MOTEL"): _neon("MOTEL", Vector3(5, 3.5, 20.25), 0, Color(1, .15, .5), 260); _neon("BAR", Vector3(31.8, 2.95, 17.5), -PI / 2, Color(.2, .9, 1), 260); _neon("KAMAR KOSONG", Vector3(22, 3.1, 8.2), 0, Color(1, .3, .15), 110)
	if data.name.begins_with("PELAB"):
		var w := MeshInstance3D.new(); var pl := PlaneMesh.new(); pl.size = Vector2(120, 40); w.mesh = pl; w.position = Vector3(23, -.7, 54.0); var m := StandardMaterial3D.new(); m.albedo_color = Color(.015, .03, .045); m.roughness = .12; m.metallic_specular = .9; w.material_override = m; add_child(w)
	if data.rain: _rain()

func _vent_mat() -> Material:
	var k := "vent"
	if not G._mats.has(k):
		var m := StandardMaterial3D.new(); m.albedo_texture = G.tex("lembut"); m.albedo_color = Color(0, 0, 0, 1); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.render_priority = 1; G._mats[k] = m
	return G._mats[k]

func _neon(t: String, p: Vector3, yaw: float, c: Color, fs: int):
	var l := Label3D.new(); l.text = t; l.font = load("res://assets/fonts/oswald.woff2"); l.font_size = fs; l.outline_size = 24; l.pixel_size = .005; l.modulate = Color(c.r * 1.6, c.g * 1.6, c.b * 1.6); l.outline_modulate = Color(c.r * .5, c.g * .5, c.b * .5, .5); l.position = p; l.rotation.y = yaw; add_child(l); lamps.append(l)

func _rain():
	var p := CPUParticles3D.new(); p.name = "Hujan"; p.amount = 260 if G.cfg.q else 120; p.lifetime = .55; p.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; p.emission_box_extents = Vector3(9, .1, 9)
	p.direction = Vector3(.1, -1, 0); p.spread = 1; p.gravity = Vector3(0, -9, 0); p.initial_velocity_min = 11; p.initial_velocity_max = 13; p.local_coords = false
	var q := QuadMesh.new(); q.size = Vector2(.012, .5); var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.albedo_color = Color(.6, .75, .95, .28); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y; q.material = m; p.mesh = q; add_child(p)

func _lights():
	for i in rooms.size():
		var R = rooms[i]
		var nx := maxi(1, int(round(R.w / (9.0 if R.out else 8.0)))); var ny := maxi(1, int(round(R.h / (9.0 if R.out else 8.0))))
		var broken: int = _rng.randi() % 5
		for a in nx:
			for b in ny:
				var p := Vector2(R.x + (a + .5) * R.w / nx, R.y + (b + .5) * R.h / ny)
				if room_at(p) != i: continue
				if R.out and (a + b) % 2 == 1 and R.s != "kolam": continue
				var hh: float = 4.1 if R.out else R.sty[5] - .25
				var l := OmniLight3D.new(); l.position = Vector3(p.x, hh, p.y); l.light_color = R.sty[3]; l.omni_range = 14.0 if R.out else 8.8; l.omni_attenuation = 1.15; l.light_specular = .35
				l.light_cull_mask = (1 << (R.layer - 1)) | 1; l.distance_fade_enabled = true; l.distance_fade_begin = 20; l.distance_fade_length = 6
				add_child(l)
				var flick := 0
				if _rng.randf() < .22 or broken == 0: flick = 1
				lights.append({"n": l, "e": R.sty[4] * (2.3 if R.out else 1.3), "f": flick, "s": _rng.randf() * 99, "r": i})
				var mi := MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = Vector3(.5, .07, .16) if not R.out else Vector3(.3, .16, .3); mi.mesh = bm; mi.position = l.position + Vector3(0, .1, 0); mi.material_override = G.glow_mat(R.sty[3], 1.6); mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(mi); lights[-1].m = mi
				if R.out:
					var pole := MeshInstance3D.new(); var o := _pinfo("lampu_jalan"); pole.mesh = o.mesh; pole.transform = Transform3D(Basis.from_scale(Vector3(1, .92, 1)), Vector3(p.x, 0, p.y)) * o.xf; pole.material_override = G.surf("grunge", 1.0, Color(.6, .6, .6), .5); pole.layers = 1 << (R.layer - 1); add_child(pole)

func set_dark(v: bool): _dark = v

func _process(dt):
	_t += dt
	if not visual: return
	var cam := get_viewport().get_camera_3d()
	var cp := cam.global_position if cam else Vector3.ZERO
	for l in lights:
		var n: OmniLight3D = l.n
		var near := n.position.distance_squared_to(cp) < 676
		var k := 1.0
		if _dark: k = 0.0 if fmod(_t * 3 + l.s, 17.0) > .25 else .35
		elif l.f:
			var s: float = sin(_t * 9.0 + l.s) + sin(_t * 23.7 + l.s * 3) + sin(_t * 2.1 + l.s)
			k = .12 if s > 1.25 else (1.0 if s < .7 else .6)
		else: k = .94 + .06 * sin(_t * 5 + l.s)
		n.visible = near and k > .01; l.m.visible = k > .3
		n.light_energy = l.e * k
	var h := get_node_or_null("Hujan")
	if h: h.position = Vector3(cp.x, 7.5, cp.z); h.emitting = rooms[clampi(room_at(Vector2(cp.x, cp.z)), 0, rooms.size() - 1)].out
