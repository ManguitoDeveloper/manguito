# full-body "happy": intro 1-20, loop 20-44, exit
_PQ={}
def key_pose(f,lag=True):
    for b in rig.pose.bones:
        n=b.name; d=0
        if lag:
            d={"_Mid":1,"_Low":1,"Fore":2,"rist":3,"Hand":3}.get(n[-4:],0) if n.startswith("Arm_") else 4 if n.startswith(("Fingers","Thumb")) else {"Leaf_Base":1,"Leaf_Mid":3,"Leaf_Tip":4,"Stem_Base":1,"Stem_Tip":2,"Tail":2,"Tail_Tip":3}.get(n,0)
        if n in ("Root","Head_Core"): continue
        if b.rotation_mode!="XYZ":
            c=b.rotation_quaternion.copy()
            if n in _PQ and _PQ[n].dot(c)<0: c.negate(); b.rotation_quaternion=c
            _PQ[n]=c
        b.keyframe_insert("rotation_euler" if b.rotation_mode=="XYZ" else "rotation_quaternion",frame=f+d)
        if n==CH["tail"][1][0]: b.keyframe_insert("scale",frame=f+d); b.keyframe_insert("location",frame=f+d)
        if n in ("Body","Arm_L","Arm_R"): b.keyframe_insert("location",frame=f+d); b.keyframe_insert("scale",frame=f+d)
def kf(k,*pts):
    for f,v in pts: rig[k]=float(v); rig.keyframe_insert(data_path=f'["{k}"]',frame=f)
def st(f,armL=None,armR=None,body={},sq=1.,leaf=(0,0),stem=0,tail=0,h=(0,0),lag=True):
    bodyp(**body); rig.pose.bones["Body"].scale=(sq**-.5,sq,sq**-.5)
    for s,q in (("L",armL),("R",armR)): arm(s,**(q or {})); hand(s,*h)
    leafp(*leaf); bend(CH["stem"][1],(0,1,0),stem); bend(CH["tail"][1],(1,0,0),.35*tail); key_pose(f,lag)
def happy():
    _PQ.clear()
    for n in ("State_Happy",):
        if n in bpy.data.actions: bpy.data.actions.remove(bpy.data.actions[n])
    act=bpy.data.actions.new("State_Happy"); act.use_fake_user=True; rig.animation_data.action=act
    A=lambda d,z=.04,s=1.02: dict(dirs=d,off=att(88,.345+z,.075),thumb=INW,scale=s)
    OUT=[(.9,-.1,.2),(.9,-.1,.4),(.85,-.1,.6),(.8,-.1,.75)]; IN=[(.8,-.1,.5),(.7,-.1,.75),(.35,-.1,.95),(-.05,-.1,1)]
    DN=dict(dirs=[(.45,.25,-.85),(.4,.3,-.85),(.3,.25,-.9),(.2,.2,-.95)],off=att(90,.435,.04),scale=1.0)
    st(1,lag=False)
    st(7,DN,DN,dict(nod=6,up=-.03),.92,(-10,4),-6,-8)
    MIDA=dict(dirs=[(.8,-.55,-.15),(.8,-.55,0),(.75,-.55,.15),(.7,-.5,.3)],off=att(84,.41,.05),thumb=(-.5,-.4,.8),scale=.97)
    st(10,MIDA,MIDA,dict(nod=0,up=.06),1.0,(-13,5),-8,4,(0,4))
    st(12,A(UP,.07),A(UP,.07),dict(nod=-6,up=.15),1.07,(-16,6),-10,16,(-5,8))
    st(17,A(OUT),A(OUT),dict(nod=2,up=-.02),.93,(16,-5),10,-8,(-5,8))
    w=[(22,OUT,IN,4,.03,1.02),(28,IN,OUT,-4,.0,.98),(34,OUT,IN,4,.03,1.02),(40,IN,OUT,-4,.0,.98),(46,OUT,IN,4,.03,1.02),(52,IN,OUT,-4,.0,.98),(58,OUT,IN,4,.03,1.02)]
    for f,l,r,ro,up,q in w: st(f,A(l),A(r),dict(roll=ro,up=up),q,(8 if ro>0 else -6,-3 if ro>0 else 4),5 if ro>0 else -5,8 if ro>0 else -6,(-5,8))
    st(62,MIDA,MIDA,dict(nod=1,up=0),1.0,(-2,1),0,2,(0,4))
    st(66,DN,DN,dict(nod=3,up=-.015),.96,(-8,4),-4,4)
    st(72,sq=1.01); st(78)
    st(84,lag=False)
    kf("face_blink",(1,0),(5,0),(8,1),(9,1),(12,0),(40,0),(62,0),(65,1),(66,1),(69,0),(84,0))
    kf("face_happy",(1,0),(8,0),(12,1.12),(16,1),(63,1),(66,0),(84,0))
    kf("look_y",(1,0),(7,-.4),(12,.7),(18,.4),(62,.4),(68,0),(84,0)); kf("look_x",(1,0),(22,.2),(28,-.2),(34,.2),(40,-.2),(46,.2),(52,-.2),(58,.2),(66,0),(84,0))
    sc=bpy.context.scene; sc.frame_preview_start=1; sc.frame_preview_end=84; sc.use_preview_range=True
