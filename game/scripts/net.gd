extends Node
## Mabar lokal: ENet (host berkuasa) + pencarian room lewat UDP. Bisa jalan tanpa internet (WiFi/hotspot).
signal lobby
signal found_changed
signal lost(msg: String)
signal event(ev: String, a: Array)          # host -> semua
signal request(slot: int, ev: String, a: Array)  # pemain -> host
signal snap(d: PackedFloat32Array)
const PORT := 28986
const DP := 28987
const BOTN := ["Rafael", "Mateo", "Paco", "Lupe", "Carmen", "Beto", "Rosa", "Sofia", "Nacho", "Tulio", "Chucho", "Elena"]

var mode := ""       # "", solo, host, client
var slots: Array = []  # {name, chr, peer}  peer 0 = bot
var rules := {}
var my := 0
var in_match := false
var found := {}
var srv: PacketPeerUDP
var cli: PacketPeerUDP
var _t := 0.0
var _sweep: Array = []
var _joining := 0.0
var bytes_out := 0

func _ready():
	multiplayer.peer_disconnected.connect(_gone)
	multiplayer.connected_to_server.connect(func(): _joining = 0; rpc_id(1, "_hello", G.cfg.name, G.cfg.char, G.PROTO))
	multiplayer.connection_failed.connect(func(): _fail("Gagal terhubung ke room."))
	multiplayer.server_disconnected.connect(func(): _fail("Host menutup room atau koneksi putus."))
	default_rules()

func default_rules():
	rules = {}
	for k in ["map", "mode", "bots", "level", "ghosts", "talk", "cd", "tasks"]: rules[k] = G.cfg[k]

func is_host() -> bool: return mode == "solo" or mode == "host"
func _fail(m: String): leave(); lost.emit(m)

func leave():
	if multiplayer.multiplayer_peer and not multiplayer.multiplayer_peer is OfflineMultiplayerPeer: multiplayer.multiplayer_peer.close()
	multiplayer.multiplayer_peer = OfflineMultiplayerPeer.new()
	mode = ""; slots = []; in_match = false; _joining = 0
	if srv: srv.close(); srv = null

func open(m: String) -> String:
	leave(); default_rules()
	if m == "host":
		var p := ENetMultiplayerPeer.new(); var e := p.create_server(PORT, G.MAXP - 1)
		if e != OK: return "Tidak bisa membuka room (port %d terpakai)." % PORT
		multiplayer.multiplayer_peer = p
		srv = PacketPeerUDP.new(); srv.set_broadcast_enabled(true)
		if srv.bind(DP) != OK: srv = null
	mode = m; my = 0; slots = [{"name": G.cfg.name, "chr": G.cfg.char, "peer": 1}]
	fill(); return ""

func join(ip: String) -> String:
	leave(); var p := ENetMultiplayerPeer.new()
	if p.create_client(ip.strip_edges(), PORT) != OK: return "Alamat IP tidak valid."
	multiplayer.multiplayer_peer = p; mode = "client"; _joining = 7.0
	return ""

# ---- lobi ----
func humans() -> int: return slots.filter(func(s): return s.peer != 0).size()
func fill():
	var hs := slots.filter(func(s): return s.peer != 0)
	var used := {}
	for s in hs:
		while used.has(s.chr): s.chr = (s.chr + 1) % G.CHARS.size()
		used[s.chr] = true
	var n: int = clampi(rules.bots, maxi(0, 4 - hs.size()), G.MAXP - hs.size()); rules.bots = n
	var names := {}
	for s in hs: names[s.name.to_lower()] = true
	for k in n:
		var c := 0
		while used.has(c): c += 1
		used[c] = true
		var nm: String = BOTN[c]
		if names.has(nm.to_lower()): nm += " II"
		hs.append({"name": nm, "chr": c, "peer": 0})
	slots = hs
	for i in slots.size(): if slots[i].peer == 1: my = i
	push_lobby()

func push_lobby():
	if mode == "host": rpc("_lobby", slots, rules)
	lobby.emit()

func set_rule(k: String, v):
	if not is_host(): return
	rules[k] = v; G.cfg[k] = v; fill()

func set_me(nm: String, c: int):
	if is_host():
		slots[my].name = nm; slots[my].chr = c; fill()
	elif mode == "client": rpc_id(1, "_me", nm, c)

func _clean(s: String) -> String:
	s = s.strip_edges().replace("[", "").replace("]", "").replace("\n", " ").left(12)
	return s if s != "" else "Tamu"

func _uniq(nm: String, except := -1) -> String:
	var b := _clean(nm); var r := b; var k := 2
	while slots.any(func(s): return s.peer != 0 and s.peer != except and s.name.to_lower() == r.to_lower()): r = b.left(10) + str(k); k += 1
	return r

@rpc("any_peer", "reliable") func _hello(nm: String, c: int, proto: int):
	var id := multiplayer.get_remote_sender_id()
	if mode != "host": return
	if proto != G.PROTO: rpc_id(id, "_kick", "Versi game berbeda dengan host."); return
	if in_match: rpc_id(id, "_kick", "Permainan sedang berjalan. Tunggu ronde selesai."); return
	if humans() >= G.MAXP: rpc_id(id, "_kick", "Room penuh (12 pemain)."); return
	var h := slots.filter(func(s): return s.peer != 0); h.append({"name": _uniq(nm), "chr": clampi(c, 0, G.CHARS.size() - 1), "peer": id}); slots = h
	fill(); Snd.ui("ui_ok")
@rpc("any_peer", "reliable") func _me(nm: String, c: int):
	var id := multiplayer.get_remote_sender_id()
	if in_match: return
	for s in slots: if s.peer == id: s.name = _uniq(nm, id); s.chr = clampi(c, 0, G.CHARS.size() - 1)
	fill()
@rpc("authority", "reliable") func _kick(m: String): _fail(m)
@rpc("authority", "reliable") func _lobby(s: Array, r: Dictionary):
	slots = s; rules = r
	for i in slots.size(): if slots[i].peer == multiplayer.get_unique_id(): my = i
	lobby.emit()

func _gone(id: int):
	if not is_host(): return
	for i in slots.size():
		if slots[i].peer == id:
			if in_match: slots[i].peer = 0; request.emit(i, "left", [])
			else: slots.remove_at(i); fill()
			return

# ---- pesan permainan ----
func up(ev: String, a := []):
	if is_host(): request.emit(my, ev, a)
	else: rpc_id(1, "_up", ev, a)
func all(ev: String, a := []):
	if mode == "host": rpc("_down", ev, a)
	event.emit(ev, a)
func to(slot: int, ev: String, a := []):
	var p: int = slots[slot].peer
	if p == 1: event.emit(ev, a)
	elif p != 0: rpc_id(p, "_down", ev, a)
func send_state(d: PackedFloat32Array):
	if is_host(): request.emit(my, "st", [d])
	else: rpc_id(1, "_st", d)
func send_snap(d: PackedFloat32Array):
	if mode == "host": rpc("_snap", d); bytes_out += d.size() * 4
@rpc("any_peer", "reliable") func _up(ev: String, a: Array):
	var i := _slot(multiplayer.get_remote_sender_id())
	if i >= 0 and ev != "left": request.emit(i, ev, a)
@rpc("authority", "reliable") func _down(ev: String, a: Array): event.emit(ev, a)
@rpc("any_peer", "unreliable_ordered", "call_remote", 1) func _st(d: PackedFloat32Array):
	var i := _slot(multiplayer.get_remote_sender_id())
	if i >= 0: request.emit(i, "st", [d])
@rpc("authority", "unreliable_ordered", "call_remote", 1) func _snap(d: PackedFloat32Array): snap.emit(d)
func _slot(id: int) -> int:
	for i in slots.size(): if slots[i].peer == id: return i
	return -1

# ---- pencarian room ----
static func ips() -> Array:
	var r := []
	for a in IP.get_local_addresses():
		if a.count(".") == 3 and not a.begins_with("127.") and not a.begins_with("169.254"): r.append(a)
	r.sort_custom(func(x, y): return int(x.begins_with("192.168")) > int(y.begins_with("192.168")))
	return r

func scan(on: bool):
	if not on:
		if cli: cli.close(); cli = null
		return
	found = {}
	if cli == null:
		cli = PacketPeerUDP.new(); cli.set_broadcast_enabled(true)
		if cli.bind(DP + 1) != OK: cli.bind(0)
	_queue(); found_changed.emit()

func _queue():
	_sweep = ["255.255.255.255", "127.0.0.1"]
	for a in ips():
		var b: String = a.get_base_dir() if false else a.rsplit(".", true, 1)[0]
		_sweep.append(b + ".255")
		for k in range(1, 255): _sweep.append("%s.%d" % [b, k])

func _process(dt):
	_t += dt
	if _joining > 0:
		_joining -= dt
		if _joining <= 0: _fail("Room tidak menjawab. Pastikan satu WiFi/hotspot dan IP benar.")
	if srv:
		while srv.get_available_packet_count() > 0:
			var q := srv.get_packet().get_string_from_utf8()
			if q == "MK86?": srv.set_dest_address(srv.get_packet_ip(), srv.get_packet_port()); srv.put_packet(_info())
		if _t > 1.2:
			_t = 0
			for a in ["255.255.255.255"] + ips().map(func(x): return x.rsplit(".", true, 1)[0] + ".255"): srv.set_dest_address(a, DP + 1); srv.put_packet(_info())
	if cli:
		for k in mini(24, _sweep.size()): cli.set_dest_address(_sweep.pop_front(), DP); cli.put_packet("MK86?".to_utf8_buffer())
		if _sweep.is_empty() and _t > 4: _t = 0; _queue()
		while cli.get_available_packet_count() > 0:
			var d = JSON.parse_string(cli.get_packet().get_string_from_utf8().left(400)); var ip := cli.get_packet_ip()
			if d is Dictionary and d.get("g") == "MK86":
				var isnew := not found.has(ip)
				found[ip] = {"name": str(d.get("n", "?")).left(16), "p": int(d.get("p", 0)), "map": clampi(int(d.get("m", 0)), 0, 3), "mode": clampi(int(d.get("o", 0)), 0, 3), "busy": bool(d.get("b", false)), "id": int(d.get("i", 0))}
				for o in found.keys(): if o != ip and found[o].id == found[ip].id and (o.begins_with("127.") or not ip.begins_with("127.")): found.erase(o); isnew = true; break
				if isnew: found_changed.emit()

var _hid := randi() % 1000000
func _info() -> PackedByteArray:
	return JSON.stringify({"g": "MK86", "n": slots[my].name if slots.size() > my else "?", "p": humans(), "m": rules.map, "o": rules.mode, "b": in_match, "i": _hid}).to_utf8_buffer()
