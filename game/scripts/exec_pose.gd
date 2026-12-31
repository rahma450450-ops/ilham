class_name ExecPose
static func setup(st: Stage, v: Rig):
	var E := Vector3(Stage.EXEC.x, 0, Stage.EXEC.y)
	v.position = E + Vector3(-.04, 0, -.60); v.rotation.y = 0
	var a := st.need_algojo(); a.position = E + Vector3(-.98, -.12, .12); a.rotation.y = PI / 2
	st.axe.position = Vector3.ZERO; st.axe.rotation = Vector3.ZERO; st.axe.get_node("k").rotation = Vector3(0, PI, 0); st.axe.rotation = Vector3(0, 0, 0)
