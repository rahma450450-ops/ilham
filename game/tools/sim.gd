extends SceneTree
# simulasi penuh tanpa grafis: semua pemain komputer
func _init():
	await process_frame
	var G=root.get_node("G"); var n=int(G.args.get("n","20")); var maps=[int(G.args.map)] if G.args.has("map") else [0,1,2,3]
	seed(int(G.args.get("seed","1")))
	for mode in ([int(G.args.mode)] if G.args.has("mode") else [0,1,2,3]):
		for lv in ([int(G.args.lv)] if G.args.has("lv") else [0,1,2]):
			var win={"warga":0,"hantu":0,"":0}; var T=0.0; var st={}; var why={}; var ms=Time.get_ticks_msec(); var steps=0; var lines=[]; var bad=0
			for g in n:
				var w=load("res://scripts/world.gd").new(); w.build(maps[g%maps.size()])
				var s=load("res://scripts/host.gd").new(); s.quiet=true
				var np=int(G.args.get("p","10")); var sl=[]
				for i in np: sl.append({"name":G.CHARS[i][1],"chr":i,"peer":0})
				s.setup(w,sl,{"map":0,"mode":mode,"level":lv,"ghosts":int(G.args.get("g","0")),"talk":60,"cd":25,"tasks":5,"bots":np}); s.start()
				while s.winner=="" and s.t<1500:
					s.step(.05); steps+=1
					for p in s.P: if p.alive and not w.clear_at(p.pos,.2): bad+=1
					if g==0 and G.args.has("log") and s.phase=="meet": lines=s.meet.log.duplicate()
					if g==0 and G.args.has("log") and s.phase=="tally" and s.pt>4.97:
						print("--- sidang t=%d korban=%s hantu=%s"%[s.t, s.P[s.meet.v].name if s.meet.v>=0 else "-", s.P.filter(func(p): return p.role==1 and p.alive).map(func(p): return p.name)])
						for l in lines: print("   ",s.P[l[0]].name,": ",l[1])
						print("   vote: ",s.votes," -> ", s.P[s.meet.out].name if s.meet.out>=0 else "skip")
				win[s.winner]+=1; T+=s.t
				for k in s.stats: st[k]=st.get(k,0)+s.stats[k]
				st["tugas"]=st.get("tugas",0.0)+(100.0*s.done/maxi(1,s.total))
				w.free()
			for k in st: st[k]=snappedf(float(st[k])/n,.1)
			print("mode %d lv %d | warga %d hantu %d macet %d | rata2 %ds | %s | nyangkut %d | %.2f ms/langkah"%[mode,lv,win.warga,win.hantu,win[""],T/n,st,bad,(Time.get_ticks_msec()-ms)/float(steps)])
	quit()
