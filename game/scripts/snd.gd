extends Node
## Musik (silang-pudar), efek 2D/3D, langkah kaki, detak jantung.
var _c := {}
var mus: Array = []
var mi := 0
var cur := ""
var pool3: Array = []
var pool2: Array = []
var loops := {}
var duck := 0.0

func _ready():
	for b in ["Musik", "Sfx"]:
		AudioServer.add_bus(); var i := AudioServer.bus_count - 1; AudioServer.set_bus_name(i, b); AudioServer.set_bus_send(i, "Master")
	var rv := AudioEffectReverb.new(); rv.room_size = .55; rv.wet = .16; rv.dry = .95; rv.damping = .6; AudioServer.add_bus_effect(AudioServer.get_bus_index("Sfx"), rv)
	var lim := AudioEffectHardLimiter.new(); lim.ceiling_db = -.5; AudioServer.add_bus_effect(0, lim)
	for i in 2: var p := AudioStreamPlayer.new(); p.bus = "Musik"; p.volume_db = -60; add_child(p); mus.append(p)
	for i in 14: var p := AudioStreamPlayer3D.new(); p.bus = "Sfx"; p.unit_size = 4.5; p.max_distance = 26; p.attenuation_model = AudioStreamPlayer3D.ATTENUATION_INVERSE_DISTANCE; add_child(p); pool3.append(p)
	for i in 10: var p := AudioStreamPlayer.new(); p.bus = "Sfx"; add_child(p); pool2.append(p)
	vol()

func vol():
	AudioServer.set_bus_volume_db(AudioServer.get_bus_index("Musik"), linear_to_db(maxf(G.cfg.mus, .0001)) - 4)
	AudioServer.set_bus_volume_db(AudioServer.get_bus_index("Sfx"), linear_to_db(maxf(G.cfg.sfx, .0001)))

func st(n: String) -> AudioStream:
	if not _c.has(n):
		var p := "res://assets/audio/%s.ogg" % n
		_c[n] = load(p) if ResourceLoader.exists(p) else null
		if _c[n] == null: push_error("audio hilang " + n)
	return _c[n]

func music(n: String):
	if n == cur: return
	cur = n; mi = 1 - mi
	if n == "": mus[mi].stop(); return
	var s: AudioStreamOggVorbis = st(n); s.loop = true
	mus[mi].stream = s; mus[mi].volume_db = -40; mus[mi].play()

func _process(dt):
	duck = move_toward(duck, 0, dt * 6)
	for i in 2:
		var on := i == mi and cur != ""
		mus[i].volume_db = move_toward(mus[i].volume_db, -duck if on else -60.0, dt * (40 if on else 24))
		if not on and mus[i].volume_db <= -59 and mus[i].playing: mus[i].stop()

func ui(n := "ui_click", db := -4.0, pitch := 1.0) -> AudioStreamPlayer:
	var s := st(n)
	if s == null: return null
	var b: AudioStreamPlayer = pool2[0]
	for p in pool2: if not p.playing: b = p; break
	b.stream = s; b.volume_db = db; b.pitch_scale = pitch; b.play()
	return b

func at(n: String, pos: Vector3, db := 0.0, pitch := 1.0, dist := 26.0):
	var s := st(n)
	if s == null: return
	var b: AudioStreamPlayer3D = pool3[0]
	for p in pool3: if not p.playing: b = p; break
	b.stream = s; b.global_position = pos; b.volume_db = db; b.pitch_scale = pitch * randf_range(.95, 1.05); b.max_distance = dist; b.play()

func any(a: Array) -> String: return a[randi() % a.size()]

func loop(k: String, n: String, db: float):
	if n == "":
		if loops.has(k): loops[k].queue_free(); loops.erase(k)
		return
	if not loops.has(k):
		var p := AudioStreamPlayer.new(); p.bus = "Sfx"; var s: AudioStreamOggVorbis = st(n); s.loop = true; p.stream = s; add_child(p); p.play(); loops[k] = p
	loops[k].volume_db = db

func stop_loops(): for k in loops.keys(): loop(k, "", 0)

func step(a, spd: float):
	var r: int = a.world.room_at(a.p2)
	var s: String = a.world.rooms[r].sty[6] if r >= 0 else "beton"
	var n := {"kayu": 4, "beton": 2, "basah": 3}[s] as int
	at("step_%s%d" % [s, randi() % n + 1], a.global_position, (-16.0 if a.is_me else -9.0) + (4.0 if spd > 2.5 else 0.0), 1.0, 17.0)
