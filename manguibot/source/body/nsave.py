import bpy; bpy.context.preferences.filepaths.save_version=0
H=__import__("os").path.dirname(__import__("os").path.abspath(__file__)); r=bpy.data.objects["Mascot_Rig"]; r.animation_data.action=None; bpy.context.scene.frame_set(1)
for f in ("arms","paddle","eyes","back","glow","state"): exec(open(f"{H}/{f}.py").read())
big_eyes(); mango_tip(.09,.20,.18); tip_weights(); soft_glow(.42,.15,.32,.03); new_arms(); build_arms(); arm_weights()
for n in POSES:
    if "Pose_"+n in bpy.data.actions: bpy.data.actions.remove(bpy.data.actions["Pose_"+n])
    a=bpy.data.actions.new("Pose_"+n); a.use_fake_user=True; rig.animation_data.action=a; _PQ.clear()
    rig.pose.bones["Body"].scale=(1,1,1); pose(n); face(n); key_pose(1,False)
    for k in list(rig.keys()):
        if k.startswith(("face_","look_")): rig.keyframe_insert(data_path=f'["{k}"]',frame=1)
rig.animation_data.action=None; face("neutral"); pose("neutral"); happy(); bpy.context.scene.frame_set(1); bpy.ops.wm.save_mainfile(); print("SAVED")
