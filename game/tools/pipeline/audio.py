import subprocess,re,os
from concurrent.futures import ThreadPoolExecutor
O='/home/user/ilham/game/assets/audio'; os.makedirs(O,exist_ok=True); D='oga/dl/'; X='oga/ex/'
M='mus'; 
J=[ # out, src, start, dur, kind
('mus_menu',D+'Horror.ogg',0,150,M),('mus_vila',D+'evil_0.ogg',0,75,M),('mus_pelabuhan',D+'caverns_0.ogg',0,110,M),('mus_motel',D+'Dark Rooms and Scary Things - isaiah658_1.ogg',0,157,M),('mus_rs',D+'freezer_0.ogg',0,31.3,M),
('mus_rapat',D+'suspense_0.ogg',0,26.6,M),('mus_kejar',D+'Night of the Streets_0.mp3',0,120,M),('mus_eksekusi',D+'cinematic_entrance_gang_lands_by_alex_mcculloch_0.mp3',0,40,M),('mus_kalah',D+'haunting piano_0.mp3',0,40,M),('mus_menang',D+'slampe_0.ogg',0,60,M),
('scream_f1',D+'female_scream_1.ogg',0,2,0),('scream_f2',D+'screams_0.ogg',0,3,0),('jumpscare1',D+'high_pitch_scream_gverb.mp3',0,2.5,0),('jumpscare2',D+'scream_horror1_0.mp3',0,4,0),('jumpscare3',D+'monster_roar.wav',0,3.5,0),('scream_ghost',D+'scaryhighpitchedghost_0.ogg',0,4,0),
('sting1',D+'abyss_0.ogg',0,6,0),('sting2',D+'piano_sting.mp3',0,6,0),('sting3',X+'horror_sfx/horror_effect1.wav',0,6,0),('sting4',X+'horror_sfx/horror_effect2.wav',0,6,0),('sting5',D+'excited horror sound.wav',0,6,0),
('gore_rip',D+'rippingintomeat_0.mp3',1,2.6,0),('machete',D+'machete_vs_spatula_1.wav',0,1,0),('gen_loop',D+'loop_generator_1.mp3',0,5.4,'l'),('power_off',D+'MachinePowerOff.ogg',0,2.3,0),('power_on',X+'Circuit Breaker/switch on.wav',0,1.5,0),('switch_off',X+'Circuit Breaker/switch off.wav',0,1.5,0),('buzz',D+'buzz_0.ogg',0,1.1,0),('spark',D+'spark.wav',0,.5,0),
('rain',D+'amb_rain_loop_1.ogg',0,40,'l'),('thunder',D+'rain-thunder.ogg',2,12,0),('radio',D+'radio_noise_loop.wav',2,8,0),('static',D+'ScatterNoise1.mp3',2,1.2,0),('heart_fast',D+'heartbeat_fast_0.wav',0,1.2,0),('heart_slow',D+'heartbeat_slow_0.wav',0,1.8,0),
('breath',D+'breathing tired.wav',0,3.2,0),('breath_horror',X+'horrorbreathing/horrorbreathing.ogg',0,6,0),('whisper1',D+'wierdcreepyeffect.wav',0,8,0),('whisper2',D+'ghostbreath.flac',0,3.4,0),('ghost_moan',D+'ghost.wav',0,3.2,0),('laugh',D+'ghostly_cackle_laugh_1.ogg',0,4.2,0),('humming',D+'ghostly_humming.ogg',2,14,0),('iseeyou',D+'i_see_you_voice_0.mp3',0,7,0),
('siren',X+'ui_ogg/alarm2.ogg',0,4,0),('bell',X+'100-CC0-SFX_0/bell_02.ogg',0,4,0),('gong',X+'100-CC0-SFX_0/gong_01.ogg',0,5,0),('door_creak',D+'creaky_door_hinge.wav',0,4.3,0),('door_iron',D+'iron_door_0.ogg',0,1,0),
('ui_click',X+'ui_ogg/click_1.ogg',0,.5,0),('ui_click2',X+'ui_ogg/click_3.ogg',0,.5,0),('ui_ok',X+'ui_ogg/Ding.ogg',0,1.5,0),('ui_no',X+'ui_ogg/negative_sound.ogg',0,1.2,0),('ui_deep',X+'ui_ogg/ding_deep.ogg',0,2,0),('stamp',X+'100-CC0-SFX_0/slam_03.ogg',0,1,0),('paper',X+'100-CC0-SFX_0/paper_02.ogg',0,1,0),('keys',X+'100-CC0-wood-metal-SFX/keys_02.ogg',0,1,0),('tools',X+'100-CC0-wood-metal-SFX/tools_03.ogg',0,1.2,0),('dial',X+'100-CC0-wood-metal-SFX/lock_open_01.ogg',0,1,0),('glass',X+'100-CC0-SFX_0/glass_02.ogg',0,1.5,0),
('drone',X+'independent_nu_ljudbank-atmosphere_moody/atmoseerie02.mp3.flac',0,20,'l'),('rumble',D+'low-rumbling-176033.mp3',0,20,'l')]
J+=[('stab%d'%i,X+'wet_breaks/Wet Break %d.wav'%i,0,1.5,0) for i in(1,3,5)]+[('splat%d'%i,X+'independent_nu_ljudbank-wet_squish_slurp_impacts/impactsplat0%d.mp3.flac'%i,0,1.5,0) for i in(1,3,5)]+[('crack1',X+'independent_nu_ljudbank-extreme_splatter/crack11.mp3.flac',0,2,0)]
J+=[('thud%d'%i,X+'wet_towel_on_floor/wet_towel_on_floor-0%d.flac'%i,0,1.2,0) for i in(1,4)]+[('hurt%d'%i,X+'slightscreams/slightscream-%02d.flac'%i,0,1.5,0) for i in(1,4,7,10,13)]
J+=[('step_kayu%d'%i,X+'sfx_100_v2/sfx100v2_footstep_wood_0%d.ogg'%i,0,.6,'s') for i in(1,2,3,4)]+[('step_beton%d'%i,X+'sfx_100_v2/sfx100v2_footstep_0%d.ogg'%i,0,.6,'s') for i in(1,2)]+[('step_basah%d'%i,X+'sfx_100_v2/sfx100v2_footstep_wet_0%d.ogg'%i,0,.6,'s') for i in(1,2,3)]
J+=[('creak%d'%i,X+'100-CC0-wood-metal-SFX/wood_%s.ogg'%n,0,2.5,0) for i,n in enumerate(['cracking_01','squeak_01','cracking_03','slam_02'],1)]
def go(j):
    o,s,a,d,k=j
    if not os.path.exists(s):
        import glob; h=glob.glob(X+glob.escape(s.split('/')[2])+'/**/'+glob.escape(os.path.basename(s)),recursive=True)
        if not h: return 'MISSING '+s
        s=h[0]
    trim='' if k in(M,'l') else 'silenceremove=start_periods=1:start_threshold=-42dB,'
    r=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-ss',str(a),'-t',str(d),'-i',s,'-af',trim+'volumedetect','-f','null','-'],capture_output=True,text=True,errors='replace').stderr
    mx=float(re.search(r'max_volume: (\S+)',r)[1]); mean=float(re.search(r'mean_volume: (\S+)',r)[1])
    g=min(-1.5-mx, (-19 if k==M else -14)-mean) if k!='s' else -4-mx
    f=trim+f'volume={g}dB,'+('afade=t=in:d=0.4,areverse,afade=t=in:d=1.5,areverse' if k==M else ('anull' if k=='l' else 'areverse,afade=t=in:d=0.12,areverse'))
    r=subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error','-nostdin','-ss',str(a),'-t',str(d),'-i',s,'-map','a:0','-map_metadata','-1','-af',f,'-ac','2' if k==M else '1','-ar','32000' if k==M else '44100','-c:a','libvorbis','-q:a','2' if k==M else '3',f'{O}/{o}.ogg'],capture_output=True,text=True,errors='replace')
    return (f'{o} mean {mean} max {mx} gain {g:.1f} {os.path.getsize(O+"/"+o+".ogg")//1024}K' if r.returncode==0 else 'FAIL '+o+r.stderr[:200])
with ThreadPoolExecutor(4) as e:
    for r in e.map(go,J): print(r[:150]) if r[:4] in('FAIL','MISS') else None
