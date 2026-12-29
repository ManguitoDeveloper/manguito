# needs reactions.py (and what it needs) run first
def cap(name):
    """remember a finished pose, bone by bone"""
    rig.animation_data.action=bpy.data.actions[name]; bpy.context.scene.frame_set(1); bpy.context.view_layer.update()
    P={b.name:((b.rotation_euler if b.rotation_mode=="XYZ" else b.rotation_quaternion).copy(),b.location.copy(),b.scale.copy()) for b in rig.pose.bones}
    rig.animation_data.action=None; return P
def put(f,P,t=1.,roll=0,nod=0,yaw=0,up=0,sq=1.,arms=0,armL=None,armR=None,tap=0,side=0,leaf=None,stem=None,h=None,lag=True):
    """t: how far from neutral into the pose P; the rest is added on top"""
    for b in rig.pose.bones:
        r,l,s=P[b.name]
        if b.rotation_mode=="XYZ": b.rotation_euler=[v*t for v in r]
        else: b.rotation_quaternion=Quaternion().slerp(r,t)
        b.location=l*t; b.scale=Vector((1,1,1)).lerp(s,t)
    B=rig.pose.bones["Body"]; B.rotation_euler=[v+math.radians(a) for v,a in zip(B.rotation_euler,(nod,yaw,roll))]; B.location.y+=up; B.location.x+=side; B.scale=(sq**-.5,sq,sq**-.5)
    for s,q in (("L",armL),("R",armR)):
        if q: arm(s,**q)
        pb=rig.pose.bones[f"Arm_{s}"]; R=pb.bone.matrix_local.to_3x3()
        pb.rotation_quaternion=Quaternion(R.inverted()@Vector((0,1,0)),math.radians(-arms if s=="L" else arms))@pb.rotation_quaternion
    if tap:
        pb=rig.pose.bones["Fingers_R"]; R=pb.bone.matrix_local.to_3x3(); pb.rotation_quaternion=Quaternion(R.inverted()@Vector((0,1,0)),math.radians(tap))@pb.rotation_quaternion
    if leaf: leafp(*leaf)
    if stem is not None: bend(CH["stem"][1],(0,1,0),stem)
    if h: hand("L",*h); hand("R",*h)
    key_pose(f,lag); rig.pose.bones["Leaf_Base"].keyframe_insert("location",frame=f)
def cycle(P,start,length,rows,faces):
    """two rounds of the same moves; the web loops the stretch in the middle"""
    for n in (0,1):
        for f,kw in rows: put(start+n*length+f,P,**kw)
        for k,pts in faces.items(): kf(k,*[(start+n*length+f,v) for f,v in pts])
    put(start+2*length,P,**rows[0][1]); rig.animation_data.action["loop"]=[start+length//2,start+length//2+length]
def sleepy():
    P=cap("Pose_sleepy"); begin("State_Sleepy")
    put(1,P,0,lag=False); put(10,P,.4,nod=6,up=-.012,sq=.98); put(15,P,.22,nod=-4,up=.01,sq=1.02); put(20,P,.3,nod=0); put(33,P,1,nod=5,up=-.02,sq=.97)
    kf("face_sleepy",(1,0),(4,0),(10,.75),(14,.75),(17,.3),(22,.4),(31,1)); kf("look_x",(1,0),(10,.4),(16,.2),(32,1.4)); kf("look_y",(1,0),(32,0))
    kf("face_blink",(1,0),(6,0),(11,.8),(14,.8),(16,0),(24,0),(30,.9),(36,.5))
    cycle(P,42,100,[(0,dict(nod=1.5,up=-.01,sq=.985)),(20,dict(nod=-1.5,up=.006,sq=1.02)),(42,dict(nod=2,up=-.012,sq=.98)),(64,dict(nod=9,roll=2,up=-.03,sq=.96)),(70,dict(nod=-3.5,roll=-1,up=.014,sq=1.03)),(78,dict(nod=0,up=0,sq=1.))],
        {"face_blink":[(0,0),(15,0),(20,.85),(26,0),(42,.1),(60,.85),(67,.92),(70,0),(76,.1),(90,0)],"look_x":[(0,1.4),(100,1.4)],"look_y":[(0,0),(42,0),(64,-.3),(70,.2),(80,0)]})
def angry():
    P=cap("Pose_angry"); begin("State_Angry")
    put(1,P,0,lag=False); put(6,P,.15,nod=5,up=-.03,sq=.92,armL=LOW,armR=LOW); put(11,P,1,nod=-4,up=.05,sq=1.07,arms=8); put(15,P,1,nod=5,up=-.015,sq=.95,arms=-6); put(20,P)
    kf("face_blink",(1,0),(3,0),(6,1),(7,1),(10,0)); kf("face_angry",(1,0),(6,0),(10,1.12),(14,1)); kf("look_x",(1,0),(22,0)); kf("look_y",(1,0),(6,-.3),(14,0))
    cycle(P,26,64,[(0,{}),(14,dict(nod=-4,up=.012,sq=1.045,arms=7)),(20,dict(nod=6,up=-.022,sq=.94,arms=-9)),(24,dict(nod=1,roll=3,up=0,sq=1.015,arms=2)),(27,dict(nod=2,roll=-3)),(30,dict(nod=2,roll=2.5)),(33,dict(nod=1,roll=-2)),(37,dict(roll=.8)),(46,dict(sq=1.01,up=.003))],
        {"face_blink":[(0,0),(17,0),(20,.7),(23,0)],"look_x":[(0,0),(20,0),(24,.25),(27,-.25),(30,.2),(33,-.2),(38,0)],"look_y":[(0,0),(14,.15),(20,-.2),(30,0)]})
def loading():
    P=cap("Pose_loading"); begin("State_Loading")
    put(1,P,0,lag=False); put(5,P,0,nod=3,up=-.02,sq=.96); put(9,P,.3,up=.03,sq=1.03,armL=MID,armR=MID); put(15,P,1,nod=2,up=-.012,sq=.97); put(20,P,1)
    kf("face_blink",(1,0),(4,0),(7,1),(8,1),(11,0)); kf("face_loading",(1,0),(6,0),(10,1))
    cycle(P,26,64,[(0,dict(roll=3.5,up=-.004,sq=.99)),(16,dict(up=.014,sq=1.015)),(32,dict(roll=-3.5,up=-.004,sq=.99)),(48,dict(up=.014,sq=1.015))],{"face_loading":[(0,1)]})
def curious():
    P=cap("Pose_curious"); begin("State_Curious"); C=P
    put(1,P,0,lag=False); put(6,P,0,roll=-4,nod=3,up=-.02,sq=.96); put(11,P,.45,up=.035,sq=1.03,armR=MID); put(17,P,1,roll=3,nod=-1,up=.012,sq=1.02); put(23,P,1,sq=.995)
    for f,t in ((29,-9),(32,5),(35,-9),(38,5)): put(f,P,1,roll=-1,tap=t,lag=False)
    put(45,P,1,roll=-5,yaw=7,nod=-2,up=.006); put(55,P,1,roll=-4,yaw=7,nod=-2); put(61,P,.45,yaw=2,up=.012,armR=MID); put(66,P,0,nod=2,roll=-1,up=-.014,sq=.965,armR=LOW,armL=LOW); put(73,P,0); put(80,P,0,lag=False)
    kf("face_curious",(1,0),(8,0),(14,1.1),(18,1),(58,1),(64,0),(80,0)); kf("face_blink",(1,0),(6,0),(9,1),(10,1),(13,0),(40,0),(42,.9),(45,0),(58,0),(61,1),(62,1),(65,0),(80,0))
    kf("look_x",(1,0),(6,-.3),(17,-.5),(39,-.5),(45,.6),(56,.6),(64,0),(80,0)); kf("look_y",(1,0),(6,-.2),(17,.5),(39,.5),(45,.35),(56,.35),(64,0),(80,0))
