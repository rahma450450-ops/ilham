import json
S='/tmp/claude-0/s/514508536923/scratchpad/'
G='1boy, solo, male focus, short messy black hair, purple eyes, glowing eyes, black fantasy armor, spiked pauldrons, black high collar, silver chest emblem, black gauntlets, purple electricity, '
GN='mask, covered mouth, long hair, 1girl, multiple boys, weapon, sword, '
BN='1boy, 1girl, humans, character, face, '
D=', dark fantasy, cinematic lighting, dramatic'
SM='oni, monster, demon, samurai, japanese armor, blue-grey skin, horns, glowing red eyes, sharp teeth, tusks, teal kimono, red sash, '
A=[]
def j(name,prompt,neg='',**k): A.append(dict(name=name,prompt=prompt+D,neg=neg,**k))
# backgrounds
j('cosmos','no humans, scenery, space, shattered universe, giant glowing cracks across the sky, collapsing galaxies, dying stars, broken space, purple and blue nebula, floating rock debris, wide shot',BN,seed=11)
j('galaxy','no humans, scenery, space, giant spiral galaxy breaking apart, exploding galaxy, shards of light, black hole, orange and purple',BN,seed=12)
j('gate','no humans, scenery, giant black demonic gate opening in outer space, torii gate, dark portal, crimson light leaking out, black smoke, red lightning, low angle, ominous',BN,seed=13)
j('redvoid','no humans, scenery, crimson red sky, red void, swirling red clouds, cracked reality, black sun, red lightning, ominous',BN,seed=14)
j('explosion','no humans, scenery, space, massive cosmic explosion, supernova, shockwave ring, blinding white and purple light, planets shattering, debris',BN,seed=15)
j('blackvoid','no humans, scenery, empty dark void, faint purple mist, tiny floating dust particles, still black water reflection, minimalism, vast emptiness',BN,seed=16)
for i,(t,sd) in enumerate([('burning volcanic world, lava rivers, orange sky',21),('frozen ice world, glaciers, aurora, cyan sky',22),('ancient japanese temple world, red torii gates, cherry blossoms, sunset',23),('neon cyberpunk city world, night, magenta lights, skyscrapers',24),('floating islands world, waterfalls, bright blue sky, clouds',25),('green alien jungle world, giant glowing mushrooms, green mist',26),('golden desert world, colossal ruins, giant moon, yellow sky',27)]):
    j(f'dim{i+1}','no humans, scenery, '+t+', wide shot, vivid colors',BN,seed=sd)
j('katana','no humans, three katana, glowing crimson blades crossing, sharp blades, sparks, close-up, motion blur, black background, red glow',BN,seed=31)
j('eye','no humans, one giant cosmic eye opening in the darkness of space, golden iris, galaxy pupil, faint light, silhouette of titan, horror, very dark',BN,seed=32)
# garron
j('g_back',G+'from behind, full body, standing, tiny figure, vast space, shattered universe, collapsing galaxies, cape, wide shot, looking up',GN+'face, looking at viewer, ',seed=41)
j('g_face',G+'close-up, portrait, looking at viewer, serious, expressionless, closed mouth, dark background',GN,seed=42)
j('g_eyes',G+'extreme close-up, eye focus, glowing purple eyes, intense glare, hair between eyes, purple light trail',GN,seed=43)
j('g_finger',G+'upper body, raising one hand, pointing up, index finger raised, calm, small smirk, dark background, purple spark on fingertip',GN,seed=44)
j('g_dash',G+'dashing forward, running towards viewer, speed lines, motion blur, afterimage, dynamic angle, clenched fist, dark background',GN,seed=45)
j('g_punch',G+'punching, incoming punch, clenched fist, foreshortening, dynamic pose, open mouth, shouting, dark background',GN,seed=1)
j('g_hands',G+'both arms raised, open hands, palms forward, wind, energy sphere, purple shockwave, red sky, upper body, serious',GN,seed=46)
j('g_smirk',G+'close-up, portrait, smirk, confident, head tilt, looking at viewer, shaded face, red sky background',GN,seed=47)
j('g_fist',G+'close-up of clenched fist, hand focus, black gauntlet, purple electricity around fist, black background, raised fist',GN,seed=48)
j('g_walk',G+'full body, walking towards viewer, calm, dark empty void, purple mist, reflective floor, cape, low angle',GN,seed=49)
j('g_wind',G+'side view, winding up a punch, fist pulled back, massive purple energy gathering at fist, energy swirl, dynamic pose, black background',GN,seed=50)
j('g_breaker',G+'punching, fist forward, giant purple energy blast, shockwave, shouting, open mouth, extreme foreshortening, glowing cracks in space, white light',GN,seed=51)
j('g_alone',G+'from side, full body, standing alone, small figure, endless empty void, black background, faint purple light, wide shot, looking down',GN,seed=52)
j('g_turn',G+'upper body, looking back, looking over shoulder, from behind, surprised, wary, dark background',GN,seed=53)
# sfigh
SN='1girl, human, cute, '
j('s_katana',SM+'three heads, holding katana, dual wielding, raised swords, glowing red blades, fighting stance, low angle, huge, red background',SN,seed=61,ip='sfigh',ips=.4)
j('s_ult',SM+'three heads, holding one giant glowing crimson katana overhead, two-handed, red aura, massive, low angle, red sky, epic',SN,seed=62,ip='sfigh',ips=.4)
j('s_kneel',SM+'kneeling, injured, broken armor, head down, smoke, rubble, dark, crater',SN,seed=63,ip='sfigh',ips=.4)
j('s_hit',SM+'being punched in the chest, recoil, pain, open mouth, spit, shockwave, flying backwards, debris',SN,seed=64,ip='sfigh',ips=.4)
j('s_shatter',SM+'screaming, armor shattering into pieces, broken katana, fragments, white light, cracks on body, falling',SN,seed=65,ip='sfigh',ips=.4)
json.dump(A,open(S+'jobs.json','w')); print(len(A))
