extends SceneTree
func _init():
	await process_frame
	var G=root.get_node("G"); var w=Node3D.new(); root.add_child(w)
	var e=WorldEnvironment.new(); e.environment=Environment.new(); e.environment.background_mode=1; e.environment.background_color=Color(.2,.2,.25); e.environment.ambient_light_source=2; e.environment.ambient_light_color=Color.WHITE; e.environment.ambient_light_energy=.8; w.add_child(e)
	var c=Camera3D.new(); w.add_child(c); c.fov=45; c.position=Vector3(1.5,.5,1.9); c.look_at(Vector3(1.5,.3,0.6)); c.current=true
	for i in 4:
		var r=load("res://scripts/rig.gd").new(); w.add_child(r); r.setup(G.char_id(i*3),false); r.position.x=i; r.tick(.1,0)
		var h=r.loose_head(); w.add_child(h); h.position=Vector3(i*.45+.8,.3,.6); var ce=Vector3(1.5,.5,1.6); var td=ce-h.position; h.basis=Basis(h.basis.get_rotation_quaternion().slerp((Basis(Vector3.UP,atan2(td.x,td.z))*Basis(Vector3.BACK,[0.0,.5,1.15,1.15][i])).get_rotation_quaternion(),1.0)); print(h.basis); r.head.visible=i%2==0
		var m=h.get_child(0); print(i," aabb ",m.mesh.get_aabb()," pos ",m.position," gpos ",m.global_position," skin ",m.skin)
	for k in 5: await process_frame
	root.get_texture().get_image().save_png(G.args.out); quit()
