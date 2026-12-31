class_name Bot extends RefCounted
## Otak komputer: melihat, mengingat, curiga, berbohong, menuduh, membela, memilih.
var s: HostSim
var w: World
var i := 0
var me: Dictionary
var lv := 1
var path := PackedVector2Array()
var pi := 0
var goal := Vector2.INF
var speed := HostSim.JOG
var stam := 4.0
var st := "idle"
var wait := 0.0
var task := -1
var target := -1
var think_t := 0.0
var stuck_t := 0.0
var stuck_p := Vector2.ZERO
var last := {}
var trail: Array = []
var mine: Array = []
var near_t := {}
var vis: Array = []
var sus: Array = []
var known := {}
var safe := {}
var seen_body := -1
var react := 0.0
var shock := 0.0  # belum sempat melapor sesaat setelah menyaksikan
var face = null
var scent_t := 0.0
var kill_room := -1
var victim_near := {}
# rapat
var said := {}
var pend: Array = []
var claims := {}
var vote_t := 0.0
var fake: Array = []
var frame := -1
var voted := false
var spoken := 0

func _init(sim: HostSim, idx: int):
	s = sim; w = sim.w; i = idx; me = sim.P[idx]; lv = clampi(sim.rules.level, 0, 2); think_t = randf() * .3
	for k in sim.rules.size() * 0 + 12: sus.append(randf_range(.05, .16))

func nm(j: int) -> String: return s.P[j].name
func rn(r: int) -> String: return w.rooms[r].name if r >= 0 and r < w.rooms.size() else "luar"
func is_ghost() -> bool: return me.role == G.HANTU
func mate(j: int) -> bool: return is_ghost() and s.P[j].role == G.HANTU
func reset(): path = PackedVector2Array(); pi = 0; st = "idle"; wait = randf_range(.2, 1.6); target = -1; seen_body = -1; shock = 0; near_t = {}; face = null; last = {}; trail = []; mine = []; kill_room = -1; victim_near = {}

# ---------- gerak ----------
func go(p: Vector2, sp := HostSim.JOG) -> bool:
	speed = sp
	if goal.distance_to(p) < .4 and pi < path.size(): return true
	goal = p; path = w.path(me.pos, p); pi = 0; stuck_t = 0
	return not path.is_empty()
func arrived(d := .7) -> bool: return pi >= path.size() or me.pos.distance_to(goal) < d
func halt(): path = PackedVector2Array(); pi = 0

func tick(dt: float):
	think_t -= dt; react -= dt; wait -= dt; shock -= dt
	if think_t <= 0:
		think_t = .18 + randf() * .06; _see(.2)
		if s.hunt: (_hunt_ghost if is_ghost() else _hunt_crew).call()
		elif is_ghost(): _ghost()
		else: _crew()
		if s.phase != "play" or not me.alive: return
	var want := Vector2.ZERO
	if me.stun <= 0:
		while pi < path.size() and me.pos.distance_to(path[pi]) < (.35 if pi < path.size() - 1 else .18): pi += 1
		if pi < path.size():
			var d: Vector2 = path[pi] - me.pos
			var sp := speed
			if sp > HostSim.JOG + .1 and not (s.hunt and is_ghost()):
				if stam > 0: stam -= dt
				else: sp = HostSim.JOG
			want = d.normalized() * sp
			if pi == path.size() - 1: want *= clampf(d.length() / .7, .35, 1)
			for q in s.P: # jangan saling menumpuk
				if q.i != i and q.alive:
					var o: Vector2 = me.pos - q.pos; var l := o.length()
					if l < .75 and l > .01: want += o / l * (.75 - l) * 3.2 + Vector2(-o.y, o.x) / l * .5
			stuck_t += dt
			if stuck_t > 1.3:
				if me.pos.distance_to(stuck_p) < .5: var g := goal; goal = Vector2.INF; me.pos = w.near_free(me.pos + Vector2(randf_range(-.4, .4), randf_range(-.4, .4))); go(g, speed)
				stuck_t = 0; stuck_p = me.pos
	if want.length() < HostSim.JOG + .1: stam = minf(6.0 if s.hunt else 4.0, stam + dt * (1.2 if s.hunt else .5))
	me.vel = me.vel.lerp(want, 1.0 - exp(-dt * 9.0))
	if me.vel.length() > .05: me.pos = w.move(me.pos, me.vel * dt)
	var y: float = me.yaw
	if face != null and me.vel.length() < 1.2: y = atan2(face.x - me.pos.x, face.y - me.pos.y)
	elif me.vel.length() > .3: y = atan2(me.vel.x, me.vel.y)
	me.yaw = lerp_angle(me.yaw, y, 1.0 - exp(-dt * 6.5))

# ---------- indra ----------
func sees(p: Vector2, rmul := 1.0) -> bool:
	var d: Vector2 = p - me.pos; var l := d.length()
	var rg := 14.0 * rmul
	if s.hunt and is_ghost(): rg = 10.0
	if s.sab.get("k", "") == "padam" and not is_ghost(): rg = 6.0
	if l > rg: return false
	if l > 1.8 and absf(angle_difference(me.yaw, atan2(d.x, d.y))) > [.85, 1.1, 1.35][lv]: return false
	return w.los(me.pos, p)

func _see(dt: float):
	vis = []
	var r := w.room_at(me.pos)
	if mine.is_empty() or mine[-1][1] != r: mine.append([s.t, r])
	for q in s.P:
		if q.i == i or not q.alive or not sees(q.pos): continue
		var j: int = q.i; vis.append(j); var rr := w.room_at(q.pos)
		if not last.has(j) or last[j].room != rr or s.t - last[j].t > 5: trail.append([s.t, j, rr, s.t])
		else:
			for k in range(trail.size() - 1, -1, -1): if trail[k][1] == j: trail[k][3] = s.t; break
		last[j] = {"t": s.t, "p": q.pos, "room": rr}; near_t[j] = near_t.get(j, 0.0) + dt
	if trail.size() > 60: trail = trail.slice(20)
	if s.hunt or seen_body >= 0: return
	for b in s.bodies: if sees(b.pos, .7): seen_body = b.v; react = randf_range(.3, [2.4, 1.3, .7][lv])

func saw_kill(k: int, v: int, failed: bool):
	if s.hunt: return
	var q: Dictionary = s.P[k]; var d: float = me.pos.distance_to(q.pos)
	if v == i or (d < 3.0 and w.los(me.pos, q.pos)) or sees(q.pos):
		if not is_ghost(): known[k] = "bunuh"; sus[k] = 1.0; victim_near[v] = w.room_at(q.pos); react = randf_range(2.6, 3.4); shock = randf_range(3.0, 4.2); st = "flee"; wait = 2.4; go(_flee_spot(q.pos), HostSim.SPRINT)

func saw_vent(k: int, p: Vector2): if not is_ghost() and not s.hunt and sees(p): known[k] = "lorong"; sus[k] = 1.0; st = "flee"; wait = 2.0
func seer(x: int, g: bool):
	if g: known[x] = "terawang"; sus[x] = 1.0
	else: safe[x] = true; sus[x] = 0.0

# ---------- warga ----------
func others_near(j: int, d := 8.0) -> int:
	var n := 0
	for k in vis: if k != j and not known.has(k) and s.P[k].pos.distance_to(me.pos) < d: n += 1
	return n

func _flee_spot(from: Vector2) -> Vector2:
	var best: Vector2 = me.pos; var bs := -1e9
	for k in (12 if s.hunt else 7):
		var r := randi() % w.rooms.size(); var c := w.room_center(r)
		var pth := w.path(me.pos, c); if pth.is_empty(): continue
		var sc: float = c.distance_to(from) - me.pos.distance_to(c) * .55
		var first: Vector2 = (pth[0] - me.pos).normalized() if pth[0].distance_to(me.pos) > .3 or pth.size() < 2 else (pth[1] - me.pos).normalized()
		sc -= first.dot((from - me.pos).normalized()) * 9.0
		if sc > bs: bs = sc; best = c
	return best

func _crew():
	# mayat
	if seen_body >= 0 and st != "flee":
		for b in s.bodies:
			if b.v == seen_body:
				face = b.pos; victim_near[b.v] = b.room
				if react <= 0:
					go(b.pos, HostSim.SPRINT)
					if me.pos.distance_to(b.pos) < 2.6: s.report(i, b.v)
				else: halt()
				return
		seen_body = -1
	# ancaman
	var thr := -1; var td := 1e9
	for j in vis:
		if (known.has(j) or sus[j] > .72) and others_near(j) == 0:
			var d: float = me.pos.distance_to(s.P[j].pos)
			if d < (9.0 if known.has(j) else 4.5) and d < td: td = d; thr = j
	if thr >= 0 and (st != "flee" or arrived()):
		st = "flee"; wait = 2.5; go(_flee_spot(s.P[thr].pos), HostSim.SPRINT); return
	if st == "flee":
		if wait <= 0 or arrived(): st = "idle"
		else:
			if arrived(): go(_flee_spot(me.pos + Vector2(sin(me.yaw), cos(me.yaw)) * 2), HostSim.SPRINT)
			return
	if shock <= 0 and s.sab.is_empty() and me.bell > 0 and not known.is_empty() and known.keys().any(func(k): return s.P[k].alive):
		st = "bell"; go(w.bell.pos, HostSim.SPRINT)
		if me.pos.distance_to(w.bell.pos) < 2.3: s.ring(i)
		return
	# sabotase
	if not s.sab.is_empty():
		var q: Dictionary = w.panel if s.sab.k == "padam" else w.altar
		if st != "fix" and _my_job(q.pos): st = "fix"; wait = 99; go(q.pos, HostSim.SPRINT if s.sab.k == "kutukan" else HostSim.JOG)
		if st == "fix":
			if arrived() and me.pos.distance_to(q.pos) < 2.0:
				face = q.prop
				if wait > 50: wait = randf_range(2.4, 4.5)
				me.doing = .4
				if wait <= 0: s.fix(i, s.sab.k); st = "idle"; wait = .5
			elif arrived(): go(q.pos, HostSim.SPRINT)
			return
	elif st == "fix": st = "idle"
	# kemampuan khusus
	if me.pow > 0 and me.role in [G.DUKUN, G.PENJAGA] and s.t > 14:
		var b := -1; var bs := -1.0
		for j in vis:
			if s.P[j].pos.distance_to(me.pos) > 3.2 or known.has(j): continue
			var v: float = sus[j] if me.role == G.DUKUN else 1.0 - sus[j]
			if me.role == G.DUKUN and safe.has(j): v = -1
			if v > bs: bs = v; b = j
		if b >= 0 and bs >= 0: s.power(i, b)
	match st:
		"idle":
			if wait > 0: return
			face = null
			var left: Array = me.tasks.filter(func(q): return not q in me.done)
			var few: bool = s.alive_crew() <= 5
			if lv == 2 and few and randf() < .35 and not vis.is_empty():
				st = "ikut"; target = vis[0]; for j in vis: if sus[j] < sus[target]: target = j
				wait = randf_range(5, 9)
			elif not left.is_empty() and randf() < .86:
				task = left[0]; var bd := 1e9
				for q in left:
					var d: float = me.pos.distance_to(w.tasks[q].pos) + randf() * 7
					if d < bd: bd = d; task = q
				st = "tugas"; go(w.tasks[task].pos)
			else: st = "jalan"; go(w.room_center(randi() % w.rooms.size()), HostSim.JOG if randf() < .6 else HostSim.WALK)
		"tugas":
			if arrived():
				if me.pos.distance_to(w.tasks[task].pos) > 1.8: st = "idle"; wait = .3; return
				st = "kerja"; wait = randf_range(5.0, 9.5); face = w.tasks[task].prop; halt()
		"kerja":
			me.doing = .4
			if wait <= 0: s.task_done(i, task); st = "idle"; wait = randf_range(.3, 2.2); me.doing = 0
		"jalan": if arrived(): st = "idle"; wait = randf_range(.6, 3.0)
		"ikut":
			if wait <= 0 or target < 0 or not s.P[target].alive or sus[target] > .6: st = "idle"
			elif last.has(target) and me.pos.distance_to(last[target].p) > 2.4: go(last[target].p, HostSim.JOG)
			else: halt(); face = last[target].p if last.has(target) else null
		_: st = "idle"

func _my_job(q: Vector2) -> bool:
	var d: float = me.pos.distance_to(q); var n := 0
	for p in s.P: if p.alive and p.i != i and p.bot and p.role != G.HANTU and p.pos.distance_to(q) < d: n += 1
	return n < (2 if s.sab.k == "padam" else 3)

# ---------- hantu menyamar ----------
func _iso(j: int) -> int:
	var n := 0; var p: Vector2 = last[j].p
	for k in last:
		if k == j or mate(k) or not s.P[k].alive or s.t - last[k].t > [2.0, 5.0, 8.0][lv]: continue
		if last[k].p.distance_to(p) < 10 and w.los(last[k].p, p): n += 1
	return n

func _ghost():
	if st == "kabur":
		if arrived():
			var v := _vent_here()
			if v >= 0 and target == -2: target = -1; s.vent(i, _far_vent(v)); st = "idle"; wait = randf_range(.5, 1.5); return
			st = "idle"; wait = randf_range(0, 1)
		return
	if seen_body >= 0:
		# Pura-pura menemukan mayat, atau menjauh
		var b = null
		for q in s.bodies: if q.v == seen_body: b = q
		if b == null: seen_body = -1
		elif b.k != i and react <= 0 and randf() < .10: go(b.pos, HostSim.SPRINT); if me.pos.distance_to(b.pos) < 2.6: s.report(i, b.v); return
	if s.sab_cd <= 0 and me.cd < 9 and randf() < [.004, .012, .02][lv]: s.sabotage(i, "padam" if randf() < .62 else "kutukan")
	if me.cd < [1.0, 5.0, 8.0][lv]:
		var best := -1; var bs := 0.0
		for j in last:
			if mate(j) or not s.P[j].alive or s.t - last[j].t > 7: continue
			var iso := _iso(j)
			var sc: float = 14.0 - me.pos.distance_to(last[j].p) - iso * [4.5, 11.0, 20.0][lv] + (3.0 if j == target else 0.0) - (s.t - last[j].t)
			if known.has(j): sc += 6
			if sc > bs: bs = sc; best = j
		if best >= 0:
			target = best; st = "buru"; face = null
			var d: float = me.pos.distance_to(last[best].p)
			if me.cd > 0 and d < 3.5: halt(); face = last[best].p; return
			go(last[best].p, HostSim.JOG if d > 3.2 or me.cd > 0 else HostSim.SPRINT)
			if me.cd <= 0 and best in vis and me.pos.distance_to(s.P[best].pos) < HostSim.REACH - .1 and (_iso(best) == 0 or (lv == 0 and randf() < .12)):
				var rm := w.room_at(me.pos)
				if s.kill(i, best): kill_room = rm; _after_kill(best)
				elif me.cd > 0: st = "kabur"; go(_flee_spot(me.pos), HostSim.SPRINT)
			return
	if st == "buru": st = "idle"
	match st:
		"idle":
			if wait > 0: return
			face = null; target = -1
			var lone := randf() < .3 and not last.is_empty()
			if lone and me.cd < 14:
				var j: int = last.keys()[randi() % last.size()]
				if s.P[j].alive: st = "jalan"; go(last[j].p); return
			task = randi() % w.tasks.size(); st = "tugas"; go(w.tasks[task].pos)
		"tugas":
			if arrived(): st = "kerja"; wait = randf_range(3.5, 7.5); face = w.tasks[task].prop; halt()
		"kerja":
			me.doing = .4
			if wait <= 0: st = "idle"; wait = randf_range(.2, 1.6); me.doing = 0
		"jalan": if arrived(): st = "idle"; wait = randf_range(.4, 1.5)
		_: st = "idle"

func _after_kill(v: int):
	target = -1; st = "kabur"
	if lv > 0:
		var bv := -1; var bd := 11.0
		for k in w.vents.size(): var d: float = me.pos.distance_to(w.vents[k]); if d < bd: bd = d; bv = k
		if bv >= 0 and vis.filter(func(k): return not mate(k)).is_empty(): target = -2; go(w.vents[bv], HostSim.SPRINT); return
		if lv == 2 and randf() < .16 and s.alive_crew() > 3: st = "idle"; wait = .4; s.report(i, v); return
	go(_flee_spot(me.pos), HostSim.JOG)

func _vent_here() -> int:
	for k in w.vents.size(): if me.pos.distance_to(w.vents[k]) < 1.5: return k
	return -1
func _far_vent(v: int) -> int:
	var b := (v + 1) % w.vents.size(); var bd := -1.0
	for k in w.vents.size():
		if k == v: continue
		var d: float = w.vents[k].distance_to(w.vents[v]) * randf_range(.6, 1.2); if d > bd: bd = d; b = k
	return b

# ---------- mode Buru / Wabah ----------
func _hunt_ghost():
	var b := -1; var bd := 1e9
	for j in vis:
		if s.P[j].role != G.HANTU: var d: float = me.pos.distance_to(s.P[j].pos); if d < bd: bd = d; b = j
	if b < 0:
		for p in s.P: # dengar langkah lari
			if p.alive and p.role != G.HANTU and p.vel.length() > 3.4 and p.pos.distance_to(me.pos) < 6.0 + lv * 2.5: b = p.i; break
	if b >= 0:
		st = "buru"; target = b; go(s.P[b].pos, HostSim.HUNT); scent_t = s.t
		if me.cd <= 0 and me.pos.distance_to(s.P[b].pos) < HostSim.REACH - .15: s.kill(i, b)
		return
	if st == "buru" and not arrived(1.0): return
	if s.t - scent_t > [22.0, 14.0, 9.0][lv]:
		scent_t = s.t; var c := s.P.filter(func(p): return p.alive and p.role != G.HANTU)
		if not c.is_empty(): c.sort_custom(func(x, y): return x.pos.distance_to(me.pos) < y.pos.distance_to(me.pos)); st = "jalan"; go(w.near_free(c[0 if lv == 2 else randi() % c.size()].pos + Vector2(randf_range(-4, 4), randf_range(-4, 4))), HostSim.HUNT * .85); return
	if arrived(1.0): st = "jalan"; go(w.room_center(randi() % w.rooms.size()), HostSim.HUNT * .8)
	if s.sab_cd <= 0 and randf() < .01: s.sabotage(i, "padam")

func _hunt_crew():
	var g := -1; var gd := 1e9
	for p in s.P:
		if p.alive and p.role == G.HANTU:
			var d: float = p.pos.distance_to(me.pos)
			if d < gd and (p.i in vis or d < [3.0, 5.0, 7.0][lv]): gd = d; g = p.i
	if g >= 0 and gd < [7.0, 9.0, 11.0][lv]:
		if st != "flee" or arrived() or wait <= 0:
			st = "flee"; wait = 1.6; go(_flee_spot(s.P[g].pos), HostSim.SPRINT if gd < 7.5 else HostSim.JOG)
		speed = HostSim.SPRINT if gd < 7.5 else HostSim.JOG
		me.doing = 0; return
	if st == "flee" and not arrived() and wait > -2: return
	match st:
		"tugas":
			if arrived(): st = "kerja"; wait = randf_range(6, 10); face = w.tasks[task].prop; halt()
		"kerja":
			me.doing = .4
			if wait <= 0: s.task_done(i, task); st = "idle"; wait = randf_range(.5, 1.5); me.doing = 0
		_:
			if wait > 0 and st != "flee": return
			face = null; var left: Array = me.tasks.filter(func(q): return not q in me.done)
			if left.is_empty():
				if arrived(): st = "jalan"; go(w.room_center(randi() % w.rooms.size())); wait = randf_range(1, 4)
			else: task = left[randi() % left.size()]; st = "tugas"; go(w.tasks[task].pos)

# ==================== SIDANG ====================
var used := {}
func pick(a: Array) -> String:
	var b := a.filter(func(q): return not used.has(q))
	if b.is_empty(): b = a
	var r: String = b[randi() % b.size()]; used[r] = true; return r
func all_rooms() -> Array: # semua ruangan yang benar-benar kulewati (alibi jujur dan lengkap)
	var r := []
	for k in range(mine.size() - 1, -1, -1):
		if not mine[k][1] in r: r.append(mine[k][1])
		if mine[k][0] < s.t - 45: break
	return r
func window() -> Array: # perkiraan rentang waktu kematian menurut bot ini
	var v: int = s.meet.v; var t0: float = s.t - 40.0
	if v >= 0 and last.has(v): t0 = maxf(t0, last[v].t - 2)
	return [t0, s.t]
func my_rooms(sec := 32.0) -> Array:
	var r := []
	for k in range(mine.size() - 1, -1, -1):
		var q: int = mine[k][1]
		if not q in r and not (rn(q).begins_with("Lorong") and not r.is_empty()): r.push_front(q)
		if mine[k][0] < s.t - sec or r.size() >= 2: break
	return r

func meet_start():
	said = {}; used = {}; pend = []; claims = {}; voted = false; fake = []; frame = -1; spoken = 0
	vote_t = randf_range(.45, .92) * s.rules.talk
	var v: int = s.meet.v; var by: int = s.meet.by
	if is_ghost():
		fake = my_rooms(45.0).filter(func(r): return r != kill_room and r != s.meet.room)
		if fake.is_empty():
			var o := []
			for r in w.rooms.size(): if r != s.meet.room and r != kill_room and not w.rooms[r].name.begins_with("Lorong"): o.append(r)
			fake = [o[randi() % o.size()]]
		var best := 0.0
		for q in s.P:
			if q.alive and q.i != i and not mate(q.i):
				var sc := randf() * .6 + (0.8 if last.has(q.i) and s.meet.room >= 0 and _near_room(last[q.i].room, s.meet.room) else 0.0) - (.6 if q.i == by else 0.0)
				if sc > best: best = sc; frame = q.i
		return
	var ns: float = [.30, .10, .03][lv]
	for q in s.P:
		var j: int = q.i
		if j == i or not q.alive: continue
		sus[j] = clampf(sus[j] * .85 + randf_range(-ns, ns) * .5, 0.02, 1.0)
		if known.has(j): sus[j] = 1.0; continue
		if safe.has(j): sus[j] = 0.0; continue
		if near_t.get(j, 0.0) > 18: sus[j] -= .12
	if v < 0: return
	var win := window(); var br: int = s.meet.room
	for e in trail:
		if e[3] < win[0]: continue
		var j: int = e[1]
		if j == v or not s.P[j].alive or known.has(j) or safe.has(j): continue
		if e[2] == br and s.t - e[3] > 1.0: sus[j] += .24; victim_near[j] = e[2]
		elif _near_room(e[2], br) and s.t - e[3] < 25: sus[j] += .08
	if last.has(v):
		for e in trail: if e[1] != v and s.P[e[1]].alive and absf(e[3] - last[v].t) < 3 and e[2] == last[v].room and not known.has(e[1]): sus[e[1]] += .2; said["last%d" % e[1]] = false
	# yang bersamaku sepanjang waktu itu = aman
	for j in near_t: if s.P[j].alive and not known.has(j) and near_t[j] > .75 * (win[1] - win[0]) and win[1] - win[0] > 6: safe_now(j)
	for k in sus.size(): sus[k] = clampf(sus[k], 0, 1)
func safe_now(j: int): sus[j] = minf(sus[j], .05); said["clr%d" % j] = false
func _near_room(a: int, b: int) -> bool: return a == b or (a >= 0 and b in w.rooms[a].adj)
func top() -> int:
	var b := -1
	for q in s.P: if q.alive and q.i != i and (b < 0 or sus[q.i] > sus[b]): b = q.i
	return b

func _lok(r: Array) -> String:
	if r.size() <= 1: return "di " + rn(r[0] if r.size() else -1)
	return "dari %s terus ke %s" % [rn(r[0]), rn(r[-1])]

## usulan kalimat: [prioritas, teks, pernyataan, kunci]
func propose():
	if spoken >= [2, 4, 6][lv] and pend.is_empty(): return null
	var c := []
	for p in pend: c.append(p)
	var v: int = s.meet.v; var by: int = s.meet.by
	if is_ghost(): _lies(c)
	else:
		for k in known:
			if s.P[k].alive and not said.has("k%d" % k):
				var x := nm(k); var r := rn(victim_near.get(v, s.meet.room))
				var tx := pick(["AKU LIHAT SENDIRI! %s berubah wujud dan bunuh orang! Dia hantunya!" % x, "%s HANTU! Mukanya berubah waktu dia nusuk. Penggal dia!" % x, "Demi Tuhan, %s bukan manusia. Aku lihat dia membunuh." % x])
				if known[k] == "lorong": tx = pick(["%s masuk ke lantai lalu hilang! Manusia mana bisa begitu?" % x, "Aku lihat %s muncul dari lubang hitam. Dia hantu!" % x])
				if known[k] == "terawang": tx = pick(["Aku Dukun. Aura %s hitam pekat. Dia hantunya." % x, "Aku sudah menerawang %s. Bukan manusia. Percaya aku." % x])
				c.append([1.2, tx, [{"k": "accuse", "x": k, "w": .85, "eye": true}], "k%d" % k])
		if by == i and v >= 0 and not said.has("lapor"): c.append([1.1, pick(["Mayat %s ada di %s. Darahnya masih hangat.", "Aku nemu %s tergeletak di %s. Lehernya sobek...", "%s mati di %s. Aku baru sampai, dia sudah begitu."]) % [nm(v), rn(s.meet.room)], [{"k": "alibi", "x": i, "rooms": all_rooms()}], "lapor"])
		if by == i and v < 0 and not said.has("lapor"): c.append([1.05, pick(["Aku bunyikan lonceng. Ada yang nggak beres di sini.", "Kumpul dulu. Aku curiga salah satu dari kita bukan manusia."]), [], "lapor"])
		for q in s.P:
			var j: int = q.i
			if j == i or not q.alive or known.has(j): continue
			if v >= 0 and victim_near.has(j) and sus[j] > .22 and not said.has("n%d" % j): c.append([.8 + sus[j] * .2, pick(["Tadi aku lihat %s di %s. Dekat banget sama mayat.", "%s barusan ada di %s, kan? Ngapain di situ?", "Yang terakhir aku lihat di sekitar situ ya %s, di %s."]) % [nm(j), rn(victim_near[j])], [{"k": "accuse", "x": j, "w": .3, "room": victim_near[j]}], "n%d" % j])
			if said.get("last%d" % j, true) == false and v >= 0 and last.has(v): c.append([.74, pick(["Terakhir aku lihat %s hidup, dia lagi sama %s di %s."]) % [nm(v), nm(j), rn(last[v].room)], [{"k": "accuse", "x": j, "w": .26}], "last%d" % j])
			if said.get("clr%d" % j, true) == false or (safe.has(j) and not said.has("clr%d" % j)):
				var tx := pick(["%s aman. Dia bareng aku terus dari tadi.", "Aku bisa jamin %s. Kami satu ruangan.", "Bukan %s. Dia di sebelahku waktu itu."]) % nm(j)
				if safe.has(j) and me.role == G.DUKUN: tx = "Aku sudah terawang %s. Auranya bersih." % nm(j)
				c.append([.52 + s.heat[j] * .5, tx, [{"k": "clear", "x": j}], "clr%d" % j])
		if not said.has("alibi") and v >= 0: c.append([.42, _alibi(my_rooms()), [{"k": "alibi", "x": i, "rooms": all_rooms()}], "alibi"])
		var tp := top()
		if tp >= 0 and not claims.has(tp) and sus[tp] > .25 and not said.has("ask%d" % tp): c.append([.5 + sus[tp] * .2, pick(["%s, kamu tadi di mana?", "Woi %s, jelasin kamu dari mana.", "%s diam aja dari tadi. Di mana kamu pas kejadian?"]) % nm(tp), [{"k": "ask", "x": tp}], "ask%d" % tp])
		if s.meet.el > s.rules.talk * .45 and tp >= 0 and not said.has("niat"):
			if sus[tp] > _thr(): c.append([.45, pick(["Aku pilih %s. Penggal saja.", "Feeling-ku kuat ke %s.", "Kalau aku sih %s. Gerak-geriknya aneh."]) % nm(tp), [{"k": "accuse", "x": tp, "w": .14}], "niat"])
			else: c.append([.3, pick(["Belum ada bukti. Aku lewati dulu.", "Jangan asal penggal. Skip dulu.", "Aku nggak mau salah bunuh orang. Lewati."]), [], "niat"])
		if spoken == 0 and not said.has("isi"): c.append([.12, pick(["Tempat ini terkutuk...", "Aku mau pulang.", "Siapa pun kamu, kami pasti nemuin kamu.", "Aku dengar bisikan dari tembok tadi.", "Jangan ada yang jalan sendirian lagi."]), [], "isi"])
	var b = null
	for q in c: if not (said.get(q[3], false)) and (b == null or q[0] > b[0]): b = q
	return b

func _alibi(r: Array) -> String:
	var wt := -1
	for j in near_t: if near_t[j] > 6 and s.P[j].alive and (wt < 0 or near_t[j] > near_t[wt]) and not known.has(j): wt = j
	var a := pick(["Aku %s, kerja.", "Aku tadi %s.", "Pas kejadian aku %s.", "Aku %s. Sumpah."]) % _lok(r)
	if wt >= 0 and not is_ghost() and randf() < .5: a += " Ada %s juga." % nm(wt)
	return a

func _lies(c: Array):
	var v: int = s.meet.v
	if s.meet.by == i and v >= 0 and not said.has("lapor"): c.append([1.1, pick(["Aku nemu mayat %s di %s! Siapa yang dari situ?", "%s mati di %s. Aku lihat bayangan orang lari.", "Ya ampun, %s... dia di %s. Masih hangat."]) % [nm(v), rn(s.meet.room)], [{"k": "alibi", "x": i, "rooms": fake + [s.meet.room]}], "lapor"])
	if not said.has("alibi") and v >= 0: c.append([.46, _alibi(fake), [{"k": "alibi", "x": i, "rooms": fake}], "alibi"])
	if frame >= 0 and s.P[frame].alive:
		var r: int = s.meet.room if s.meet.room >= 0 else (last[frame].room if last.has(frame) else fake[0])
		if lv > 0 and not said.has("fitnah"): c.append([.55 + lv * .1, pick(["Aku lihat %s keluar dari %s. Buru-buru.", "%s tadi di %s sendirian. Mencurigakan.", "Coba tanya %s, dia dari arah %s."]) % [nm(frame), rn(r)], [{"k": "accuse", "x": frame, "w": .3, "room": r}], "fitnah"])
	var h := -1
	for q in s.P: if q.alive and q.i != i and not mate(q.i) and s.heat[q.i] > .3 and (h < 0 or s.heat[q.i] > s.heat[h]): h = q.i
	if h >= 0 and not said.has("ikut"): c.append([.5, pick(["Setuju. %s dari tadi aneh.", "Iya, aku juga curiga %s.", "Sudah jelas %s. Penggal."]) % nm(h), [{"k": "accuse", "x": h, "w": .18}], "ikut"])
	if lv == 2:
		for q in s.P: if q.alive and mate(q.i) and q.i != i and s.heat[q.i] > .3 and s.heat[q.i] < .8 and not said.has("bela"): c.append([.6, pick(["Tunggu, %s tadi bareng aku.", "%s? Nggak mungkin, dia satu ruangan sama aku."]) % nm(q.i), [{"k": "clear", "x": q.i}], "bela"])
	if s.meet.el > s.rules.talk * .5 and h < 0 and not said.has("niat"): c.append([.25, pick(["Lewati saja, nggak ada bukti.", "Skip. Kita belum tahu apa-apa."]), [], "niat"])

func spoke(q: Array): said[q[3]] = true; pend.erase(q); spoken += 1

func hear(k: int, x: Dictionary):
	var cred := clampf(1.0 - sus[k] * 1.25, .08, 1.0)
	if known.has(k): cred = 0.0
	if safe.has(k): cred = 1.0
	var gul: float = [1.25, 1.0, .85][lv]
	match x.k:
		"accuse":
			var j: int = x.x
			if j == i:
				if not is_ghost(): sus[k] += .16
				if not said.has("tolak%d" % k) and said.get("ntolak", 0) < 3:
					said["ntolak"] = said.get("ntolak", 0) + 1
					var r := fake if is_ghost() else my_rooms()
					var tx := pick(["Bukan aku! Aku %s.", "Fitnah! Aku %s waktu itu.", "Jangan nuduh sembarangan, aku %s.", "Gila kamu? Aku %s dari tadi."]) % _lok(r)
					if lv > 0 and randf() < .45: tx += " " + pick(["Justru %s yang aneh.", "Kenapa %s ngotot banget?", "Yang nuduh duluan biasanya hantunya, %s."]) % nm(k)
					var a := [{"k": "alibi", "x": i, "rooms": r if is_ghost() else all_rooms()}]
					if tx.contains(nm(k)): a.append({"k": "accuse", "x": k, "w": .15})
					pend.append([1.0, tx, a, "tolak%d" % k]); said["alibi"] = true
			elif is_ghost(): pass
			elif safe.has(j) or sus[j] <= .051:
				sus[k] = minf(1, sus[k] + .22)
				if not said.has("clr%d" % j) or said["clr%d" % j] == false: said["clr%d" % j] = false
			elif not known.has(j): sus[j] = minf(.97, sus[j] + x.w * cred * gul * (1.0 if x.get("eye", false) else .8))
		"clear": if not is_ghost() and x.x != i and not known.has(x.x): sus[x.x] = maxf(.03, sus[x.x] - .2 * cred)
		"ask":
			if x.x == i and not said.has("jawab%d" % k):
				var r := fake if is_ghost() else my_rooms()
				pend.append([.98, pick(["Aku %s.", "Dari tadi aku %s, tanya saja yang lain.", "Aku %s. Kenapa, curiga?"]) % _lok(r), [{"k": "alibi", "x": i, "rooms": r if is_ghost() else all_rooms()}], "jawab%d" % k]); said["alibi"] = true
		"alibi":
			claims[x.x] = x.rooms
			if is_ghost() or x.x == i or known.has(x.x) or lv == 0: return
			for e in trail:
				if e[1] == x.x and s.meet.t - e[3] < (24 if s.P[x.x].bot else 14) and s.meet.t - e[3] > .5 and not e[2] in x.rooms and not x.rooms.any(func(r): return _near_room(r, e[2])):
					sus[x.x] = minf(.97, sus[x.x] + .3)
					if not said.has("bohong%d" % x.x): pend.append([.95, pick(["%s bohong. Dia bilang di %s, padahal aku lihat dia di %s.", "Tunggu. %s ngaku di %s, tapi tadi jelas-jelas di %s!"]) % [nm(x.x), rn(x.rooms[0]) if x.rooms.size() else "?", rn(e[2])], [{"k": "accuse", "x": x.x, "w": .42}], "bohong%d" % x.x])
					return
			if s.meet.room in x.rooms and s.meet.by != x.x: sus[x.x] = minf(.97, sus[x.x] + .12)

func _thr() -> float:
	var crit: bool = s.alive_crew() - s.alive_ghosts() <= 2
	return ([.36, .5, .52][lv] as float) - (.17 if crit and lv > 0 else 0.0)

func meet_tick(_dt: float):
	if voted or s.meet.el < maxf(10.5, vote_t): return
	voted = true
	if is_ghost():
		var h := -1; var bh := .15
		for q in s.P:
			if not q.alive or q.i == i: continue
			var ht: float = s.heat[q.i] + (.1 if q.i == frame else 0.0)
			if mate(q.i): ht = ht - 1.6 if lv == 2 else -1.0
			if ht > bh: bh = ht; h = q.i
		s.vote(i, h if h >= 0 else (frame if s.alive_crew() - s.alive_ghosts() <= 2 else -1)); return
	var tp := top()
	s.vote(i, tp if tp >= 0 and sus[tp] + randf_range(-1, 1) * [.2, .06, .02][lv] >= _thr() else -1)

func saw_votes(_v: Dictionary): pass
func saw_exec(x: int, g: bool):
	if is_ghost(): return
	for e in s.meet.log:
		var k: int = e[0]
		if k == i or not s.P[k].alive or known.has(k): continue
		if e[1].contains(nm(x)):
			var bela: bool = e[1].contains("aman") or e[1].contains("jamin") or e[1].contains("bareng") or e[1].contains("Bukan")
			if g: sus[k] = clampf(sus[k] + (.28 if bela else -.2), 0, 1)
			else: sus[k] = clampf(sus[k] + (-.1 if bela else .12), 0, 1)

# ---------- memahami chat manusia ----------
static func parse(sim: HostSim, who: int, txt: String) -> Array:
	var tl := " " + txt.to_lower().replace(",", " ").replace(".", " ").replace("!", " ").replace("?", " ? ") + " "
	var out := []; var hit := []
	for p in sim.P:
		if p.i == who: continue
		var n: String = p.name.to_lower()
		var ok := tl.contains(" " + n + " ")
		if not ok:
			for wd in tl.split(" ", false): if wd.length() >= 3 and n.begins_with(wd): ok = true
		if ok: hit.append(p.i)
	var has := func(a: Array) -> bool: return a.any(func(q): return tl.contains(q))
	var rooms := []
	for r in sim.w.rooms.size(): if tl.contains(sim.w.rooms[r].name.to_lower()): rooms.append(r)
	if hit.is_empty():
		if not rooms.is_empty() and has.call([" aku ", " saya ", " gw ", " gua ", " gue ", " w "]): out.append({"k": "alibi", "x": who, "rooms": rooms})
		return out
	for x in hit:
		if not sim.P[x].alive: continue
		if has.call(["di mana", "dimana", " mana "]): out.append({"k": "ask", "x": x})
		elif has.call(["bukan ", "aman", "bareng", "bersama", "percaya", "sama aku", "sama gw"]) and not has.call(["bukan manusia"]): out.append({"k": "clear", "x": x})
		elif has.call(["lihat", "liat", "saksi"]) and has.call(["bunuh", "tusuk", "berubah", "lantai", "lubang", "hantu"]): out.append({"k": "accuse", "x": x, "w": .7, "eye": true})
		elif has.call(["hantu", "bunuh", "curiga", "bohong", "vote", "sus", "pelaku", "penggal", "aneh", "impostor", "pilih", "dekat", "lihat", "liat"]): out.append({"k": "accuse", "x": x, "w": .32})
		elif tl.contains("?"): out.append({"k": "ask", "x": x})
	return out
