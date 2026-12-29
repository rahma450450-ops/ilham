"""Semua SFX game dirender dengan earshot (https://github.com/Leonxlnx/earshot, MIT).
python build_sfx.py <folder_kerja> [regex nama]   -> wav di folder kerja (lalu pack_sfx.py membungkusnya)
Setiap suara = desain katalog atau resep berlapis dari rekaman domain publik milik earshot."""
import sys, os, re, json, multiprocessing as mp
W = sys.argv[1] if len(sys.argv) > 1 else '.'
J = []  # (nama, resep, tipe)
def S(sound, **k): return dict(sound=sound, **k)
def N(color, dur, **k): return dict(source='noise', color=color, dur=dur, **k)
def R(name, *layers, space='dry', dur=None, kind='event', says=None):
    r = dict(name=re.sub(r'\W', '_', name), says=says or name.replace('_', ' '), layers=list(layers), space=space, kind=kind)
    if dur: r['dur'] = dur
    J.append((name, r, kind))
def V(name, n, f, **k):  # n variasi: f(i) -> daftar lapisan
    for i in range(n): R(f'{name}.{i+1}', *f(i), **k)

# --- senjata ---
V('shot_pistol', 3, lambda i: [S('shot/pistol', seed=i), S('gunshot/rifle', seed=i, pitch=2, gain=-5), S('cap_gun/shot', seed=i, gain=-9, pitch=-3)], space='studio', dur=1.3)
V('shot_shotgun', 3, lambda i: [S('gunshot/rifle', seed=i, pitch=-5), S('shot/heavy', seed=i, pitch=-3, gain=-2), S('explosion/near', seed=i, pitch=4, gain=-9, cut=[0, 1.1], decay=0.8)], space='studio', dur=1.8)
V('shot_rifle', 3, lambda i: [S('gunshot/rifle', seed=i), S('shot/heavy', seed=i, gain=-5), S('shot/pistol', seed=i, pitch=-4, gain=-7)], space='studio', dur=1.4)
R('dry', S('lock/latch', pitch=5, cut=[0, 0.3]), S('tick/switch', gain=-4))
R('reload_mag', S('gun/reload'))
R('reload_rifle', S('gun/reload', pitch=-2), S('lock/latch', at=0.5, pitch=-1, gain=-6))
V('shell_in', 2, lambda i: [S('lock/latch', seed=i, pitch=-3, cut=[0, 0.3]), S('coin/drop', seed=i, pitch=-6, gain=-14, cut=[0, 0.25])], dur=0.4)
R('pump', S('gun/reload', pitch=-4, cut=[0, 0.9]), S('drawer/slide', pitch=6, gain=-8, cut=[0, 0.5]))
V('casing', 2, lambda i: [S('nail/drop', seed=i, pitch=-3), S('coin/drop', seed=i, pitch=4, gain=-10)], dur=0.9)
V('swing', 3, lambda i: [S('whoosh/stick', seed=i, pitch=-2), S('whoosh/heavy', seed=i, gain=-6)], dur=0.7)
V('hit_flesh', 3, lambda i: [S('punch/body', seed=i), S('apple/bite', seed=i, pitch=-8, gain=-7, cut=[0, 0.4]), S('splash/small', seed=i, pitch=-6, gain=-12, lowpass=2600)], dur=0.7)
V('hit_head', 2, lambda i: [S('egg/crack', seed=i, pitch=-9), S('punch/body', seed=i, pitch=-4), S('splash/small', seed=i, pitch=-8, gain=-9, lowpass=2400)], dur=0.9)
V('bullet_flesh', 3, lambda i: [S('punch/body', seed=i, pitch=3, cut=[0, 0.25]), S('splash/small', seed=i, pitch=-3, gain=-9, lowpass=3200, cut=[0, 0.4])], dur=0.45)
V('hit_metal', 2, lambda i: [S('hit/metal', seed=i), S('dumbbell/place', seed=i, pitch=4, gain=-6)], dur=0.9)
V('hit_wood', 2, lambda i: [S('hit/wood', seed=i, pitch=-3), S('knock/hollow', seed=i, gain=-5)], dur=0.6)
V('hit_concrete', 2, lambda i: [S('break/rock', seed=i, pitch=5, cut=[0, 0.6]), S('punch/body', seed=i, pitch=5, gain=-8)], dur=0.6)
V('ricochet', 2, lambda i: [S('whoosh/pipe', seed=i, pitch=9, glide=2, gain=-4), S('nail/drop', seed=i, pitch=2, gain=-6, cut=[0, 0.3])], dur=0.6)
R('knife', S('knife/slice'), S('knife/swish', gain=-4), dur=0.7)
V('explosion', 2, lambda i: [S('explosion/near', seed=i, pitch=-2), S('explosion/big', seed=i, pitch=-3, gain=-4), S('break/rock', seed=i, pitch=-2, at=0.35, gain=-12, events=dict(count=3, gap=0.4, softer=4, loose=0.6))], dur=4.5)
R('molotov_throw', S('match/strike'), S('whoosh/heavy', at=0.35, gain=-4))
R('molotov_break', S('glass/break'), S('fire/whoosh', at=0.08, pitch=-3), S('fire/large', dur=8, cut=[0, 2.5], at=0.4, gain=-9, decay=1.5), dur=3)
V('bounce', 2, lambda i: [S('can/drop', seed=i, pitch=-3, cut=[0, 0.5])], dur=0.5)
R('fuse', S('water/sizzle', pitch=6, highpass=1500), S('match/strike', gain=-3), dur=2.6)

# --- zombi ---
G = [[S('yawn/person', pitch=-8, lowpass=3000), S('snore/person', pitch=-6, gain=-3)],
     [S('yawn/person', seed=1, pitch=-10, lowpass=2600), S('snore/person', seed=2, pitch=-4, gain=-4)],
     [S('cow/moo', pitch=1, lowpass=1900, stretch=0.7, gain=-2), S('drain/gurgle', pitch=-4, gain=-9), S('yawn/person', seed=1, pitch=-7, gain=-3)],
     [S('snore/person', seed=1, pitch=-4), S('bear/growl', pitch=-3, gain=-7)],
     [S('yawn/person', seed=2, pitch=-7, glide=-10, lowpass=3000), S('snore/person', pitch=-8, gain=-3), S('drain/gurgle', pitch=-7, gain=-16)],
     [S('snore/person', seed=1, pitch=-7), S('yawn/person', seed=3, pitch=-11, gain=-2, lowpass=2400, at=0.2)]]
V('z_idle', 6, lambda i: G[i], space='room')
A = [[S('lion/roar', pitch=3, cut=[0, 1.7], decay=0.5), S('scream/person', pitch=-9, gain=-5, lowpass=3500)],
     [S('bear/growl', pitch=2), S('yawn/person', pitch=-3, gain=-4, glide=2)],
     [S('monkey/screech', pitch=-9, gain=-3), S('lion/roar', seed=1, pitch=1, gain=-3, cut=[0, 1.8], decay=0.6)],
     [S('cough/person', pitch=-6), S('lion/roar', pitch=5, at=0.15, cut=[0, 1.3], decay=0.5)]]
V('z_alert', 4, lambda i: A[i], space='room')
B = [[S('dog/bark', pitch=-8, cut=[0, 0.7]), S('cat/hiss', pitch=-4, gain=-7, cut=[0, 0.7], decay=0.3)],
     [S('burp/person', pitch=-4), S('lion/roar', pitch=6, gain=-3, cut=[0, 0.8], decay=0.3)],
     [S('pig/oink', pitch=-7), S('cat/hiss', pitch=-6, gain=-8, cut=[0, 0.8], decay=0.3)],
     [S('bear/growl', seed=1, pitch=5, cut=[0, 0.95], decay=0.3), S('cough/person', pitch=-7, gain=-5)]]
V('z_attack', 4, lambda i: B[i], space='room', dur=1.1)
C = [[S('cough/person', seed=1, pitch=-6)], [S('pig/oink', seed=1, pitch=-9), S('sigh/person', pitch=-4, gain=-5)], [S('gasp/breath', pitch=-7), S('burp/person', seed=1, pitch=-6, gain=-3)]]
V('z_pain', 3, lambda i: C[i], space='room', dur=1.0)
D = [[S('sigh/person', seed=3, pitch=-5, glide=-11), S('snore/person', seed=2, pitch=-6, glide=-10, gain=-3), S('yawn/person', seed=2, pitch=-9, glide=-9, gain=-6, lowpass=2600)], [S('sigh/person', pitch=-6, glide=-13), S('snore/person', pitch=-7, glide=-12, gain=-3)],
     [S('lion/roar', pitch=0, glide=-9, cut=[0, 1.9], decay=0.9, lowpass=2800), S('burp/person', pitch=-8, at=0.9, gain=-6)], [S('scream/person', pitch=-7, glide=-14, lowpass=3000), S('snore/person', pitch=-7, at=0.7, gain=-4)]]
V('z_die', 4, lambda i: D[i], space='room', dur=2.4)
E = [[S('scream/person', pitch=-3, lowpass=5500), S('cat/hiss', pitch=-2, gain=-8)], [S('monkey/screech', pitch=-4), S('scream/person', seed=1, pitch=-6, gain=-3)], [S('pig/oink', pitch=-1, stretch=1.5, gain=-3), S('scream/person', pitch=-5, gain=-2, glide=-1)]]
V('z_runner', 3, lambda i: E[i], space='studio', dur=2.0)
R('z_shriek.1', S('scream/person', pitch=2, lowpass=6500), S('scream/person', seed=1, pitch=-3, gain=-6, stretch=1.3), S('monkey/screech', pitch=-2, gain=-10), space='hall', dur=3.2)
R('z_shriek.2', S('parrot/squawk', pitch=-8, stretch=1.6), S('scream/person', pitch=1, gain=-2, at=0.05), S('cat/hiss', pitch=-3, gain=-10), space='hall', dur=3.2)
R('z_brute.1', S('lion/roar', pitch=-9, lowpass=3000), S('elephant/trumpet', pitch=-10, gain=-9, lowpass=2200), S('bear/growl', pitch=-8, gain=-4), space='hall', dur=3.8)
R('z_brute.2', S('bear/growl', pitch=-7), S('cow/moo', pitch=-9, gain=-6, lowpass=1600), S('snore/person', pitch=-11, gain=-4), space='hall', dur=3.2)
R('z_brute.3', S('donkey/bray', pitch=-13, lowpass=2400, cut=[0, 1.6]), S('lion/roar', seed=1, pitch=-7), space='hall', dur=3.4)
V('z_stomp', 2, lambda i: [S('step/concrete', seed=i, pitch=-12), S('heavy_drop/floor', seed=i, pitch=-7, gain=-2), dict(source='sine', hz=42, dur=0.35, gain=-4, decay=0.3)], dur=0.9)
V('z_crawl', 2, lambda i: [S('drain/gurgle', seed=i, pitch=-3), S('cloth/rustle', seed=i, pitch=-5, gain=-5), S('snore/person', seed=i, pitch=-5, gain=-4)], space='room', dur=2.2)
R('z_eat', S('apple/bite', pitch=-5, events=dict(count=9, gap=0.62, loose=0.7)), S('splash/small', pitch=-7, gain=-9, lowpass=2200, events=dict(count=7, gap=0.8, loose=0.8)), S('snore/person', pitch=-7, gain=-10, events=dict(count=2, gap=2.6)), dur=5.6)
V('z_step', 3, lambda i: [S('step/concrete', seed=i, pitch=-3, gain=-2), S('broom/sweep', seed=i, pitch=-3, gain=-9, cut=[0, 0.4], decay=0.2)], dur=0.6)
R('z_horde', S('yawn/person', pitch=-8, scatter=dict(rate=1.1, dur=17, pitch=3, gain=12, pan=0.9), lowpass=2200), S('snore/person', pitch=-6, gain=-4, scatter=dict(rate=0.9, dur=17, pitch=3, gain=12, pan=0.9)), S('sigh/person', pitch=-8, gain=-3, scatter=dict(rate=1.0, dur=17, pitch=4, gain=12, pan=0.9)), S('bear/growl', pitch=-2, gain=-10, scatter=dict(rate=0.5, dur=17, pitch=3, gain=12, pan=0.9)), space='hall', kind='ambience', dur=18)
V('body_fall', 2, lambda i: [S('person/fall', seed=i), S('drop/sack', seed=i, pitch=-3, gain=-5)], dur=1.2)
V('gore', 2, lambda i: [S('splash/small', seed=i, pitch=-9, lowpass=2600), S('apple/bite', seed=i, pitch=-10, gain=-4), S('egg/crack', seed=i, pitch=-7, gain=-7)], dur=0.9)

# --- pemain ---
for nm, d, p in [('concrete', 'step/concrete', 0), ('tile', 'step/tile', 0), ('wood', 'step/floorboard', 0), ('gravel', 'step/pebbles', 0), ('grass', 'step/lawn', 0), ('metal', 'step/metal', 0), ('water', 'step/puddle', 0), ('dirt', 'step/leaves', -2)]:
    V('st_' + nm, 4, lambda i, d=d, p=p: [S(d, seed=i, pitch=p)], dur=0.6)
V('st_carpet', 4, lambda i: [S('step/powder', seed=i, pitch=-3, lowpass=2200), S('step/floorboard', seed=i, gain=-10, lowpass=1200)], dur=0.5)
V('land', 2, lambda i: [S('land/concrete', seed=i), S('cloth/rustle', seed=i, gain=-10)], dur=0.8)
R('hurt.1', S('gasp/breath', pitch=-4), S('punch/body', gain=-3), dur=0.9)
R('hurt.2', S('cough/person', pitch=-2, cut=[0, 0.5], decay=0.2), S('punch/body', seed=1, gain=-3), dur=0.8)
R('hurt.3', S('sigh/person', pitch=-2, cut=[0, 0.7], decay=0.3), S('punch/body', seed=2, gain=-2, pitch=-2), dur=0.9)
R('player_die', S('gasp/breath', pitch=-5), S('sigh/person', pitch=-5, at=0.6), S('person/fall', at=0.9), dur=2.6)
R('breath', S('breath/pant', pitch=-1), dur=4, kind='event')
R('heart', S('heart/beat', cut=[0, 0.9]), S('heartbeat/pulse', gain=-6, pitch=-3, cut=[0, 0.9]), dur=0.95)
R('drink', S('bottle/open'), S('straw/bubbles', at=0.6, pitch=-5, gain=-4, cut=[0, 1.2], lowpass=1800), S('sigh/person', at=1.7, gain=-9), dur=2.6)
R('eat', S('crisp_packet/rustle', cut=[0, 0.8], decay=0.3), S('apple/bite', at=0.7, events=dict(count=3, gap=0.45, loose=0.3)), dur=2.2)
R('bandage', S('cloth/tear'), S('tape/roll', at=0.6, gain=-4), S('cloth/rustle', at=1.1, gain=-3), dur=2.0)
R('pills', S('shaker/tick', events=dict(count=4, gap=0.11, loose=0.6)), S('bottle/open', at=0.55, pitch=4, gain=-4), dur=1.2)
V('pickup', 3, lambda i: [S('cloth/rustle', seed=i, cut=[0, 0.5]), S('bag/drop', seed=i, pitch=5, gain=-8, cut=[0, 0.4])], dur=0.6)
R('pickup_metal', S('keys/bunch', cut=[0, 0.5]), S('cloth/rustle', gain=-5), dur=0.7)
R('pickup_gun', S('gun/reload', pitch=1, cut=[0, 0.8]), S('cloth/rustle', gain=-7), dur=0.9)
R('rummage', S('crisp_packet/rustle', gain=-3, scatter=dict(rate=2.2, dur=2.4, pitch=3, gain=8)), S('cloth/rustle', scatter=dict(rate=2.6, dur=2.4, pitch=3, gain=8)), S('can/drop', pitch=3, gain=-14, scatter=dict(rate=1.2, dur=2.2, pitch=4, gain=10)), dur=2.9)
R('zipper', S('zipper/jacket')); R('flash', S('switch/lamp')); R('paper', S('page/turn')); R('paper2', S('paper/crumple', gain=-3), dur=1.2)
R('craft', S('scissors/cut'), S('tape/roll', at=0.5, gain=-3), S('hammer/nail', at=1.1, gain=-6, cut=[0, 0.6]), dur=2.1)
R('ui_tap', S('keyboard/mechanical')); R('ui_hover', S('hover/fingertip')); R('ui_no', S('error/knock')); R('ui_ok', S('success/shutter'))
R('objective', S('impact/deep', gain=-2), S('paper/page', gain=-8, at=0.05), space='hall', dur=2.5)
R('levelup', S('clash/sword', pitch=-7, gain=-8, lowpass=4000), S('boom/deep', gain=-2), space='hall', dur=3)

# --- dunia ---
V('door_open', 3, lambda i: [S('door/opening', seed=i), S('door/creak', seed=i, gain=-9, pitch=-2)], space='room', dur=1.6)
V('door_close', 2, lambda i: [S('door/shut', seed=i)], space='room', dur=1.2)
R('door_locked', S('lock/latch', events=dict(count=3, gap=0.16, loose=0.4)), S('door/knock', gain=-10, pitch=-4, cut=[0, 0.3]), space='room', dur=0.9)
R('unlock', S('lock/key'), space='room')
V('door_hit', 2, lambda i: [S('door/slam', seed=i, pitch=-3, cut=[0, 0.8], decay=0.4), S('knock/hollow', seed=i, pitch=-8, gain=-4)], space='room', dur=0.9)
R('door_break', S('door/slam', pitch=-2), S('break/crate', at=0.02), S('tree/fall', gain=-9, cut=[0, 1.2], decay=0.6, pitch=5), space='room', dur=2)
R('metal_door', S('gate/metal', pitch=-3), S('door/shut', pitch=-5, gain=-4, at=0.1), space='hall', dur=2.4)
R('shutter', S('garage_door/open', dur=3), S('chain/rattle', gain=-9), space='room', dur=3)
R('drawer', S('open/drawer')); R('drawer_close', S('close/drawer')); R('cupboard', S('cupboard/shut', reverse=False), S('door/creak', gain=-10, pitch=4, cut=[0, 0.6]), dur=1.0)
R('fridge_open', S('microwave/open', pitch=-4), S('bottle/clink', gain=-9, at=0.2), dur=1.0)
R('locker', S('gate/metal', pitch=5, cut=[0, 1.0]), S('lock/latch', gain=-3), dur=1.1)
V('glass', 3, lambda i: [S('glass/break', seed=i), S('break/glass', seed=i, gain=-6)], space='room', dur=1.6)
R('crate', S('break/crate'), S('land/wood', gain=-6), dur=1.4)
V('can', 2, lambda i: [S('can/drop', seed=i)], dur=1.0)
R('car_start', S('car_engine/start')); R('car_door', S('car_door/slam')); R('car_crash', S('car_door/slam', pitch=-7), S('metal/drop', pitch=-5, at=0.05), S('glass/break', at=0.1, gain=-3), S('can/drop', pitch=-3, at=0.4, gain=-6), dur=2.4)
R('skid', S('tyres/screech'), dur=1.6); R('horn', S('car_horn/honk'), dur=1.2)
R('car_alarm', S('car_horn/honk', cut=[0, 0.42], events=dict(count=14, gap=0.72)), space='studio', dur=10)
R('engine', S('tractor/idle', dur=8, pitch=6, lowpass=2600), N('brown', 8, lowpass=180, gain=-10), kind='ambience', dur=8)
R('generator', S('tractor/idle', dur=8, pitch=2), S('lawn_mower/run', pitch=-5, gain=-7), kind='ambience', dur=8)
R('radio_noise', S('crackle/vinyl', dur=8, gain=-4), N('pink', 8, highpass=500, lowpass=3200, gain=-6), S('fly/buzz', pitch=-9, gain=-16, lowpass=1500), kind='ambience', dur=8)
R('radio_beep', S('countdown/beep', pitch=-5), N('pink', 0.35, highpass=700, lowpass=3000, gain=-14), dur=0.5)
R('heli', S('helicopter/rotor', dur=10), kind='ambience', dur=10)
V('dog_far', 2, lambda i: [S('dog/bark', seed=i, lowpass=1500, events=dict(count=3 + i, gap=0.5, loose=0.5))], space='hall', dur=4)
V('crow', 3, lambda i: [S('crow/caw', seed=i)], space='hall', dur=2.2)
V('bird', 2, lambda i: [S('chirp/robin', seed=i)], space='studio', dur=2.5)
V('thunder', 4, lambda i: [[S('thunder/crack'), S('thunder/roll', at=0.4, gain=-3)], [S('thunder/roll', pitch=-2)], [S('thunder/clap'), S('thunder/roll', seed=1, at=0.3, gain=-4)], [S('thunder/roll', seed=2, pitch=-4, lowpass=1500)]][i], dur=7)
V('creak', 4, lambda i: [[S('door/creak', pitch=-9)], [S('floor/creak', pitch=-7)], [S('gate/metal', pitch=-10, lowpass=2500)], [S('chain/rattle', pitch=-6, gain=-3), S('door/creak', seed=1, pitch=-12)]][i], space='hall', dur=3.2)
V('scream_far', 2, lambda i: [S('scream/person', seed=i, pitch=-1 + 3 * i, lowpass=1500)], space='hall', dur=3)
V('shots_far', 2, lambda i: [S('gunshot/rifle', seed=i, lowpass=1100, pitch=-2, events=dict(count=4 + 3 * i, gap=0.34 - 0.18 * i, loose=0.7 - 0.5 * i))], space='hall', dur=4)
V('boom_far', 2, lambda i: [S('explosion/distant', seed=i, lowpass=700), S('explosion/far', seed=i, gain=-6, lowpass=500)], space='hall', dur=5)
R('siren_far', S('siren/pass', lowpass=1100, pitch=-1), space='hall', dur=8)
R('spark', S('water/sizzle', pitch=7, highpass=1800, cut=[0, 0.5], decay=0.3), S('switch/power_strip', gain=-5), dur=0.6)
R('splash', S('splash/plunge'), dur=1.6)
R('rock_fall', S('break/rock', scatter=dict(rate=9, rate_to=2, dur=1.6, pitch=4, gain=10)), S('step/gravel', gain=-5, scatter=dict(rate=20, rate_to=3, dur=1.8, pitch=4, gain=10)), dur=2.6)

# --- ambience (stereo, loop) ---
def L(name, *layers, dur=16, space='dry'): R(name, *layers, kind='ambience', dur=dur, space=space)
L('amb_wind', S('wind/open', dur=17)); L('amb_trees', S('wind/trees', dur=17)); L('amb_gust', S('wind/window', dur=17, lowpass=2200), S('room_tone/quiet', dur=17, gain=-6))
L('amb_gale', S('wind/gale', dur=17)); L('amb_rain', S('rain/street', dur=17), S('rain/leaves', dur=17, gain=-6)); L('amb_rain_in', S('rain/window', dur=17, gain=-2), S('rain/roof', dur=17, lowpass=1800, gain=-3))
L('amb_rain_tin', S('rain/tin_roof', dur=17)); L('amb_night', S('night/crickets', dur=17), S('wind/trees', dur=17, gain=-14)); L('amb_forest', S('forest/morning', dur=17), S('wind/trees', dur=17, gain=-10))
L('amb_waves', S('waves/rocks', dur=17), S('waves/sand', dur=17, gain=-4)); L('amb_river', S('stream/river', dur=17), S('stream/brook', dur=17, gain=-6))
L('amb_fire', S('fire/camp', dur=12), dur=12); L('amb_inferno', S('fire/large', dur=12), S('fire/camp', dur=12, gain=-6), dur=12)
L('amb_drip', S('water/drop', pitch=-3, scatter=dict(rate=0.9, dur=16, pitch=4, gain=14, pan=0.8)), S('room_tone/quiet', dur=16, gain=-10), space='hall')
L('amb_hum', S('fridge/hum', dur=10), dur=10); L('amb_ruin', S('wind/mountain', dur=17, lowpass=900), S('city/distant', dur=17, lowpass=380, gain=-10), N('brown', 17, lowpass=120, gain=-12))
L('mus_drone', S('drone/dark', dur=18, gain=-3), S('wind/window', dur=18, pitch=-9, gain=-12, lowpass=900), dur=18, space='cathedral')
R('sting.1', S('sting/reveal', pitch=-5), S('boom/deep', gain=-3), space='hall', dur=4); R('sting.2', S('cymbal/reverse', pitch=-6), S('boom/heavy', at=1.2, pitch=-4), space='hall', dur=4.5); R('sting.3', S('riser/tension', pitch=-7), space='hall', dur=5)
R('title', S('boom/deep', pitch=-3), S('brass/low', pitch=-5, gain=-6, lowpass=1400), S('metal/drop', pitch=-14, gain=-12, at=0.05), space='cathedral', dur=6)

def one(j):
    name, r, kind = j
    from earshot.make import make
    out = os.path.join(W, name + '.wav')
    try:
        x = make(recipe=r, out=out); return name, 'ok', (x.get('line') or x.get('lines') or '') if isinstance(x, dict) else ''
    except Exception as e: return name, 'GAGAL', str(e)[:300]
if __name__ == '__main__':
    os.makedirs(W, exist_ok=True); rx = re.compile(sys.argv[2]) if len(sys.argv) > 2 else None
    todo = [j for j in J if (rx.search(j[0]) if rx else not os.path.exists(os.path.join(W, j[0] + '.wav')))]
    json.dump([[n, k] for n, _, k in J], open(os.path.join(W, 'list.json'), 'w')); print(len(J), 'suara,', len(todo), 'dirender', flush=True)
    with mp.get_context('spawn').Pool(4) as p:
        bad = 0
        for i, (n, s, m) in enumerate(p.imap_unordered(one, todo, chunksize=2)):
            if s != 'ok': bad += 1; print(n, s, m, flush=True)
        print('selesai, gagal:', bad)
