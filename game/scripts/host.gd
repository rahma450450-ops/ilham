class_name HostSim extends RefCounted
## Aturan permainan. Hanya berjalan di host (atau saat main sendiri).
const REACH := 1.75
const WALK := 1.7
const JOG := 3.0
const SPRINT := 4.15
const HUNT := 3.2
var w: World
var rules := {}
var P: Array = []
var phase := "intro"
var pt := 6.0
var t := 0.0
var gen := 0
var bodies: Array = []
var sab := {}         # {k, t, prog}
var sab_cd := 20.0
var votes := {}
var heat := []
var meet := {}
var total := 0
var done := 0
var winner := ""
var hunt := false
var round_t := 0.0
var turning: Array = []
var stats := {"kills": 0, "meets": 0, "exec_ok": 0, "exec_bad": 0}
var _say_t := 0.0
var _snap_t := 0.0
var _prog_t := 0.0
var quiet := false
var extra := 0
var need := 0

func setup(world: World, slots: Array, r: Dictionary):
	w = world; rules = r.duplicate(); hunt = rules.mode >= G.BURU
	var n := slots.size()
	var g: int = rules.ghosts
	if g <= 0: g = 1 if n <= 6 else 2
	if rules.mode == G.WABAH: g = 1
	elif rules.mode == G.BURU: g = (1 if n <= 10 else 2) if rules.ghosts <= 0 else mini(g, 2)
	g = mini(g, maxi(1, (n - 1) / 3))
	var ord := range(n); ord.shuffle()
	for i in n:
		P.append({"i": i, "name": slots[i].name, "chr": slots[i].chr, "peer": slots[i].peer, "role": G.WARGA, "alive": true, "pos": w.spawns[i % w.spawns.size()], "vel": Vector2.ZERO, "yaw": 0.0, "pitch": 0.0, "fl": 1,
			"tasks": [], "done": [], "cd": 0.0, "bell": 1, "bot": null, "prot": 0.0, "pow": 1, "doing": 0.0, "stun": 0.0, "act": ""})
		heat.append(0.0)
	for k in n:
		if k < g: P[ord[k]].role = G.HANTU
		elif rules.mode == G.PERAN and k == g: P[ord[k]].role = G.DUKUN
		elif rules.mode == G.PERAN and k == g + 1: P[ord[k]].role = G.PENJAGA
	for p in P:
		if p.role != G.HANTU or not hunt: _deal(p)
		if p.role == G.HANTU: p.cd = 12.0
		if p.peer == 0: p.bot = Bot.new(self, p.i)
	need = ((5 if P.filter(func(p): return p.role == G.HANTU).size() < 2 else 3.2) if rules.mode == G.BURU else 2.5) * P.filter(func(p): return p.role != G.HANTU).size()
	_count(); round_t = (220.0 if rules.mode == G.BURU else 180.0) if hunt else 0.0

func _deal(p: Dictionary):
	var ids := range(w.tasks.size()); ids.shuffle()
	var types := {}
	for id in ids:
		if p.tasks.size() >= (3 if hunt else rules.tasks): break
		var ty: String = w.tasks[id].type
		if types.get(ty, 0) >= 2: continue
		types[ty] = types.get(ty, 0) + 1; p.tasks.append(id)

func emit(ev: String, a := []): if not quiet: Net.all(ev, a)
func tell(i: int, ev: String, a := []): if not quiet: Net.to(i, ev, a)

func start():
	for p in P:
		if p.peer != 0: tell(p.i, "role", [p.role, mates(p.i), p.tasks if p.role != G.HANTU or not hunt else []])
	place_all(); emit("prog", [done, total])
	set_phase("intro", 6.0)

func mates(i: int) -> Array:
	if P[i].role != G.HANTU: return []
	return P.filter(func(q): return q.role == G.HANTU).map(func(q): return q.i)

func set_phase(ph: String, d: float, a := []):
	phase = ph; pt = d; emit("phase", [ph, d] + a)

func place_all():
	gen += 1
	var k := 0; var pp := []
	for p in P:
		if p.alive:
			p.pos = w.spawns[(k + gen * 5) % w.spawns.size()]; k += 1
			if hunt and p.role == G.HANTU: p.pos = w.vents[randi() % w.vents.size()]
			var d: Vector2 = p.pos - w.bell.pos; p.yaw = atan2(d.x, d.y); p.vel = Vector2.ZERO; p.stun = 0; p.doing = 0
			if p.bot: p.bot.reset()
		pp.append([p.pos.x, p.pos.y, p.yaw])
	emit("place", [gen, pp])

func _count():
	total = 0; done = 0
	if hunt: total = need; done = mini(need, extra); return
	for p in P:
		if p.role == G.HANTU: continue
		done += p.done.size(); total += p.tasks.size() if p.alive else p.done.size()

func alive_ghosts() -> int: return P.filter(func(p): return p.alive and p.role == G.HANTU).size()
func alive_crew() -> int: return P.filter(func(p): return p.alive and p.role != G.HANTU).size()

func check() -> bool:
	if winner != "": return true
	var g := alive_ghosts(); var c := alive_crew(); var why := ""
	if hunt:
		if c == 0: winner = "hantu"; why = "Tidak ada yang selamat sampai fajar."
		elif total > 0 and done >= total: winner = "warga"; why = "Ritual pengusiran selesai."
		elif round_t <= 0: winner = "warga"; why = "Fajar menyingsing. Kalian selamat."
	else:
		if g == 0: winner = "warga"; why = "Semua hantu sudah dipenggal."
		elif g >= c: winner = "hantu"; why = "Hantu sudah menguasai tempat ini."
		elif total > 0 and done >= total: winner = "warga"; why = "Semua tugas selesai. Tempat ini disucikan."
	if winner != "":
		phase = "end"; pt = 9999; emit("end", [winner, why, P.map(func(p): return [p.role, p.alive, p.done.size()])]); return true
	return false

# ---------- aksi ----------
func near(i: int, q: Vector2, d: float) -> bool: return P[i].pos.distance_to(q) <= d
func can(i: int) -> bool: return phase == "play" and P[i].alive and winner == ""

## Jeda antar bunuh; dipakai host dan tampilan supaya tombol tidak bohong.
static func kill_cd(r: Dictionary, n: int) -> float: return 4.0 if r.mode == G.BURU else ((24.0 if n < 11 else 27.0) if r.mode == G.WABAH else float(r.cd))

func kill(i: int, v: int) -> bool:
	if not can(i) or v < 0 or v >= P.size() or not P[v].alive: return false
	var a = P[i]; var b = P[v]
	if a.role != G.HANTU or b.role == G.HANTU or a.cd > .05: return false
	if not near(i, b.pos, REACH + (.9 if a.peer != 0 or b.peer != 0 else .25)) or not w.los(a.pos, b.pos): return false
	if b.prot > t:
		a.cd = 10.0; a.stun = 1.0; b.prot = 0; emit("prot", [i, v])
		_witness(i, v, true); return false
	a.cd = kill_cd(rules, P.size()); a.stun = (1.8 if rules.mode == G.BURU else 3.0) if hunt else 1.0; b.alive = false; stats.kills += 1
	var dir: Vector2 = (a.pos - b.pos).normalized() if a.pos.distance_to(b.pos) > .1 else Vector2.DOWN
	a.pos = w.move(b.pos, dir * .85); a.yaw = atan2(-dir.x, -dir.y); a.vel = Vector2.ZERO; b.vel = Vector2.ZERO
	emit("kill", [i, v, a.pos.x, a.pos.y, b.pos.x, b.pos.y])
	if hunt:
		if rules.mode == G.WABAH: turning.append([v, 4.0])
	else: bodies.append({"v": v, "k": i, "pos": b.pos, "t": t, "room": w.room_at(b.pos)})
	_witness(i, v, false); _count(); emit("prog", [done, total]); check()
	return true

func _witness(k: int, v: int, failed: bool):
	for p in P:
		if p.bot and p.alive and p.i != k: p.bot.saw_kill(k, v, failed)

func report(i: int, v: int) -> bool:
	if not can(i) or hunt: return false
	for b in bodies:
		if b.v == v and near(i, b.pos, 3.4): meeting(i, b); return true
	return false

func ring(i: int) -> bool:
	if not can(i) or hunt or P[i].bell <= 0 or not near(i, w.bell.pos, 2.6) or not sab.is_empty(): return false
	P[i].bell -= 1; meeting(i, {}); return true

func meeting(by: int, body: Dictionary):
	stats.meets += 1; sab = {}; emit("fix", [""])
	var dead := []
	for b in bodies: dead.append(b.v)
	votes = {}; for k in heat.size(): heat[k] = 0.0
	meet = {"by": by, "v": body.get("v", -1), "room": body.get("room", -1), "pos": body.get("pos", Vector2.ZERO), "t": t, "kt": body.get("t", t), "dead": dead, "el": 0.0, "log": []}
	set_phase("meet", 4.0 + rules.talk, [by, meet.v, dead, meet.room])
	_say_t = 4.5
	for p in P: if p.bot and p.alive: p.bot.meet_start()

func say(i: int, txt: String, stmts := []):
	if phase != "meet" or not P[i].alive: return
	txt = txt.strip_edges().left(140)
	if txt == "": return
	meet.log.append([i, txt]); emit("say", [i, txt])
	if P[i].bot == null: stmts = Bot.parse(self, i, txt); _say_t = maxf(_say_t, 1.1)
	for s in stmts:
		if s.k == "accuse": heat[s.x] += s.w
		elif s.k == "clear": heat[s.x] = maxf(0, heat[s.x] - .3)
		for p in P: if p.bot and p.alive and p.i != i: p.bot.hear(i, s)

func vote(i: int, x: int):
	if phase != "meet" or not P[i].alive or votes.has(i) or meet.el < 10.0: return
	if x >= 0 and (x >= P.size() or not P[x].alive): return
	votes[i] = x; emit("voted", [i])
	if votes.size() >= P.filter(func(p): return p.alive).size(): pt = minf(pt, 1.0)

func _tally():
	var c := {}
	for k in votes: c[votes[k]] = c.get(votes[k], 0) + 1
	var best := -1; var bn := 0; var tie := false
	for k in c:
		if c[k] > bn: bn = c[k]; best = k; tie = false
		elif c[k] == bn: tie = true
	if tie: best = -1
	meet.out = best; meet.tie = tie
	set_phase("tally", 5.0, [votes, best, tie])
	for p in P: if p.bot and p.alive: p.bot.saw_votes(votes)

func _exec():
	var x: int = meet.out; var g: bool = P[x].role == G.HANTU
	P[x].alive = false; stats["exec_ok" if g else "exec_bad"] += 1; _count()
	set_phase("exec", 15.0, [x, g, alive_ghosts()])
	for p in P: if p.bot and p.alive: p.bot.saw_exec(x, g)

func resume():
	bodies = []; meet = {}
	if check(): return
	for p in P: if p.role == G.HANTU: p.cd = maxf(p.cd, 12.0)
	for p in P: p.pow = 1
	sab_cd = maxf(sab_cd, 15.0)
	place_all(); emit("prog", [done, total]); set_phase("play", 0)

func task_done(i: int, id: int) -> bool:
	if not can(i) or P[i].role == G.HANTU: return false
	if not id in P[i].tasks or id in P[i].done or not near(i, w.tasks[id].pos, 2.6): return false
	P[i].done.append(id); extra += 1
	if hunt and P[i].done.size() >= P[i].tasks.size():
		var o := range(w.tasks.size()).filter(func(q): return not q in P[i].tasks); o.shuffle()
		if o.size() < 2: P[i].done = []; o = P[i].tasks; P[i].tasks = []
		P[i].tasks.append(o[0]); P[i].tasks.append(o[1]); tell(i, "tasks", [P[i].tasks, P[i].done])
	_count(); emit("prog", [done, total]); tell(i, "tdone", [id]); check()
	return true

func vent(i: int, to: int) -> bool:
	if not can(i) or P[i].role != G.HANTU: return false
	var from := -1
	for k in w.vents.size(): if near(i, w.vents[k], 1.8): from = k
	if from < 0 or to < 0 or to >= w.vents.size() or to == from: return false
	for p in P: if p.bot and p.alive and p.i != i: p.bot.saw_vent(i, w.vents[from]); p.bot.saw_vent(i, w.vents[to])
	P[i].pos = w.vents[to]; P[i].vel = Vector2.ZERO; P[i].stun = .5
	emit("vent", [i, from, to]); return true

func sabotage(i: int, k: String) -> bool:
	if not can(i) or P[i].role != G.HANTU or sab_cd > 0 or not sab.is_empty() or not k in ["padam", "kutukan"]: return false
	sab = {"k": k, "t": 40.0 if k == "padam" else 45.0, "by": i}; sab_cd = 55.0 if not hunt else 40.0
	emit("sab", [k, sab.t]); return true

func fix(i: int, k: String) -> bool:
	if not can(i) or sab.get("k", "") != k: return false
	var q: Dictionary = w.panel if k == "padam" else w.altar
	if not near(i, q.pos, 2.6): return false
	sab = {}; emit("fix", [k, i]); return true

func power(i: int, x: int) -> bool:
	if not can(i) or P[i].pow <= 0 or x == i or x < 0 or not P[x].alive or not near(i, P[x].pos, 3.6): return false
	if P[i].role == G.DUKUN:
		P[i].pow = 0; var g: bool = P[x].role == G.HANTU; tell(i, "seer", [x, g])
		if P[i].bot: P[i].bot.seer(x, g)
		return true
	if P[i].role == G.PENJAGA: P[i].pow = 0; P[x].prot = t + 40.0; tell(i, "guard", [x]); return true
	return false

func req(i: int, ev: String, a: Array):
	if i >= P.size(): return
	var p = P[i]
	match ev:
		"st":
			var d: PackedFloat32Array = a[0]
			if d.size() < 6 or int(d[0]) != gen or not p.alive or p.bot: return
			var q := Vector2(d[1], d[2])
			if not is_finite(q.x + q.y + d[3] + d[4]) or p.stun > .55: return
			if q.distance_to(p.pos) > 2.6 or not w.clear_at(q, .15): tell(i, "setpos", [p.pos.x, p.pos.y]); return
			p.vel = p.vel.lerp((q - p.pos) / .05, .4); p.pos = q; p.yaw = d[3]; p.pitch = d[4]; p.fl = int(d[5])
		"kill": kill(i, int(a[0]))
		"report": report(i, int(a[0]))
		"bell": ring(i)
		"task": task_done(i, int(a[0]))
		"vent": vent(i, int(a[0]))
		"sab": sabotage(i, str(a[0]))
		"fix": fix(i, str(a[0]))
		"vote": vote(i, int(a[0]))
		"say": say(i, str(a[0]))
		"power": power(i, int(a[0]))
		"left":
			p.peer = 0; p.bot = Bot.new(self, i); emit("left", [i])
			if phase == "meet" and p.alive: p.bot.meet_start()

# ---------- waktu ----------
func step(dt: float):
	if winner != "": return
	t += dt; pt -= dt
	match phase:
		"intro": if pt <= 0: set_phase("play", 0)
		"play": _play(dt)
		"meet":
			meet.el += dt; _say_t -= dt
			for p in P: if p.bot and p.alive: p.bot.meet_tick(dt)
			if _say_t <= 0 and pt > 3: _chatter()
			if pt <= 0: _tally()
		"tally":
			if pt <= 0:
				if meet.out >= 0: _exec()
				else: resume()
		"exec": if pt <= 0: resume()

func _chatter():
	var best = null; var bi := -1
	for p in P:
		if p.bot and p.alive:
			var c = p.bot.propose()
			if c != null and (best == null or c[0] + randf() * .15 > best[0]): best = c; bi = p.i
	_say_t = randf_range(1.5, 2.9)
	if bi >= 0: P[bi].bot.spoke(best); say(bi, best[1], best[2])
	else: _say_t = 2.0

func _play(dt: float):
	if hunt: round_t -= dt; if check(): return
	sab_cd = maxf(0, sab_cd - dt)
	if not sab.is_empty():
		sab.t -= dt
		if sab.t <= 0:
			if sab.k == "kutukan": winner = "hantu"; phase = "end"; emit("end", ["hantu", "Kutukan tidak sempat dipatahkan.", P.map(func(p): return [p.role, p.alive, p.done.size()])]); return
			sab = {}; emit("fix", ["padam", -1])
	for q in turning.duplicate():
		q[1] -= dt
		if q[1] <= 0:
			turning.erase(q); var p = P[q[0]]; p.alive = true; p.role = G.HANTU; p.cd = 10.0; p.done = []; p.tasks = []; emit("turn", [q[0]])
			if p.bot: p.bot.reset()
	for p in P:
		p.cd = maxf(0, p.cd - dt); p.stun = maxf(0, p.stun - dt); p.doing = maxf(0, p.doing - dt)
		if p.bot and p.alive: p.bot.tick(dt)
		if phase != "play": return

func snapshot() -> PackedFloat32Array:
	var d := PackedFloat32Array([gen, round_t])
	for p in P: d.append_array([p.pos.x, p.pos.y, p.yaw, p.pitch, float((p.fl & 1) | (2 if p.doing > 0 or p.fl & 2 else 0) | (4 if p.alive else 0))])
	return d
