# needs more.py (and what it needs) run first
def fist(side,fingers=1.,thumb=1.):
    for n,k in ((f"Fingers_{side}",fingers),(f"Thumb_{side}",thumb)): rig.pose.bones[n].scale=(k,k,k) if isinstance(k,(int,float)) else k
def pray(k=.045,start=37,az=.5,z=.03,cap=1.2):
    """palms together, fingers up, thumbs on the chest side"""
    return dict(wrap([(start,.335),(start*.76,.284),(start*.5,.258),(az+4,.275+z),(az,.37+z)],(-.045,.02+k*.6,.045+k,.06+k,.06+k*1.2),(0,1,.1),cap),spread=True)
PRAY=wrap([(50,.39),(38,.34),(25,.325),(12,.34),(1,.375)],(-.045,.012,.04,.055,.06),(-.1,.1,1),1.3)
OPEN=wrap([(62,.40),(52,.35),(42,.33),(33,.345),(25,.38)],(-.045,.03,.07,.10,.12),(-.3,0,1),1.2)
THUMB=dict(dirs=[(.92,-.25,-.12),(.85,-.45,.12),(.55,-.75,.25),(.1,-.95,.12)],off=att(84,.37,.07),thumb=(0,0,1),scale=1.05)
THUMBD=dict(dirs=[(.92,-.25,.3),(.85,-.45,.25),(.55,-.75,.1),(.1,-.95,-.05)],off=att(84,.39,.07),thumb=(0,0,-1),scale=1.05)
SALUTE=wrap([(84,.44),(84,.52),(74,.62),(60,.69),(48,.72)],(-.06,.075,.11,.085,.07),(-.35,-.8,-.55),1.18)
TUCK=(1.,.72); FIST=(1.,1.,1.,1.); UPTHUMB=(.92,(1.05,1.5,1.05),.45,0.)
SIDE=dict(dirs=[(.2,0,-1),(.08,0,-1),(.02,0,-1),(-.04,0,-1)],off=att(90,.42,.04),scale=1.0)
def leaf_over(start,dirs,normals,size):
    """drape the leaf along the body; returns the bone values to use as part of a pose"""
    for b in rig.pose.bones: b.matrix_basis.identity()
    bpy.context.view_layer.update(); names=CH["leaf"][1]; bone=rig.data.bones[names[0]]; rd=(bone.tail_local-bone.head_local).normalized()
    rn=Vector((-.14,-.97,.17)); rn=(rn-rd*rn.dot(rd)).normalized()
    def fr(d,n): d=Vector(d).normalized(); n=Vector(n); n=(n-d*n.dot(d)).normalized(); return Matrix((d,n,d.cross(n))).transposed()
    out={}
    for k,n in enumerate(names):
        pb=rig.pose.bones[n]; turn=fr(dirs[k],normals[k])@fr(rd,rn).inverted(); s=size
        pb.matrix=Matrix.Translation(Vector(start) if k==0 else pb.head.copy())@(turn@rig.data.bones[n].matrix_local.to_3x3()).to_4x4()@Matrix.Scale(s,4); bpy.context.view_layer.update()
        out[n]=(pb.rotation_quaternion.copy(),pb.location.copy(),pb.scale.copy())
    return out
def grip(f,r=(1.,1.)):
    """finger scale, thumb scale, then how far the fingers roll into a fist and the thumb folds over them"""
    fist("R",*r[:2]); c,t=r[2:] or (0.,0.); kf("hand_curl",(f,c)); kf("hand_tuck",(f,t))
    for n in ("Fingers_R","Thumb_R"): rig.pose.bones[n].keyframe_insert("scale",frame=f)
def leafscale(f): rig.pose.bones["Leaf_Base"].keyframe_insert("scale",frame=f)
def out(P,f,l=LOW,r=LOW):
    """the shared way back to neutral"""
    put(f,P,0,armL=MID if l is MID else LOW,armR=MID,up=.01); put(f+5,P,0,nod=2,up=-.014,sq=.965,armL=LOW,armR=LOW); put(f+12,P,0); put(f+17,P,0,lag=False)
def dip(P,a=5): put(1,P,0,lag=False); put(a,P,0,nod=4,up=-.025,sq=.94,armL=LOW,armR=LOW)
def blinks(end,*at):
    kf("face_blink",(1,0),*[p for a in at for p in ((a-3,0),(a,1),(a+1,1),(a+4,0))],(end,0))
def on(name,a,b,end): kf(name,(1,0),(a-3,0),(a+1,1.08),(a+4,1),(b,1),(b+3,0),(end,0))
def thanks():
    P=cap("Pose_neutral"); begin("State_Thanks"); H2=dict(armL=HUG,armR=HUG); dip(P); put(10,P,armL=MID,armR=MID,up=.03,sq=1.03); put(16,P,**H2,sq=.985); put(21,P,**H2)
    put(32,P,**H2,nod=16,up=.0,sq=.975,leaf=(-10,10)); put(42,P,**H2,nod=16,up=.0,sq=.98,leaf=(-10,10)); put(53,P,**H2,nod=-2,sq=1.01); put(60,P,**H2); out(P,67,MID)
    blinks(84,7,68); on("face_happy",8,66,84); kf("look_y",(1,0),(22,.1),(32,-.4),(43,-.4),(53,.2),(66,.1),(74,0),(84,0))
def beg():
    P=cap("Pose_neutral"); begin("State_Beg"); H2=dict(armL=PRAY,armR=PRAY); dip(P); put(10,P,armL=MID,armR=MID,up=.03,sq=1.03); put(16,P,**H2,nod=-3,sq=.97)
    for i in range(10): u=i%2==0; put(20+i*4,P,**H2,nod=-6 if u else 1,roll=5 if i<5 else -5,up=.012 if u else -.018,sq=1.02 if u else .955,lag=False)
    put(64,P,**H2,nod=-6,roll=-7,sq=.98); put(80,P,**H2,nod=-7,roll=-8,sq=.975); out(P,86,MID)
    blinks(103,7,62,87); on("face_sad",8,85,103); kf("look_y",(1,0),(14,.8),(84,.9),(94,0),(103,0)); kf("look_x",(1,0),(14,-.2),(38,-.2),(42,.2),(84,.2),(94,0),(103,0))
def thumb(name,arm_,face_,good):
    P=cap("Pose_neutral"); begin(name); grip(1); dip(P); grip(8); put(10,P,armL=LOW,armR=MID,up=.03,sq=1.03,roll=2); g=dict(armL=LOW,armR=arm_); s=1 if good else -1
    put(15,P,**g,roll=-7,nod=-3*s,up=.02 if good else -.01,sq=1.04 if good else .96); grip(14,UPTHUMB); put(20,P,**g,roll=-4,nod=2,up=-.008,sq=.97)
    for f,n in (((27,-4),(33,5),(39,-2),(45,3)) if good else ((27,0),(33,0),(39,0),(45,0))): put(f,P,**g,roll=-5,nod=n if good else 3,yaw=0 if good else (9 if (f//6)%2 else -9),sq=1.015 if n<0 else .985)
    put(53,P,**g,roll=-5,nod=0 if good else 4); grip(53,UPTHUMB); grip(60); out(P,59); blinks(76,7,59); on(face_,8,57,76); kf("look_x",(1,0),(15,-.15),(52,-.15),(64,0),(76,0))
def thumbsup(): thumb("State_Thumbsup",THUMB,"face_smile",True)
def thumbsdown(): thumb("State_Thumbsdown",THUMBD,"face_skeptical",False)
def salute():
    P=cap("Pose_neutral"); begin("State_Salute"); g=dict(armL=SIDE,armR=SALUTE); grip(1); grip(8); grip(13,TUCK); grip(50,TUCK); grip(56); dip(P); put(9,P,armL=SIDE,armR=SHRUG,up=.03,sq=1.05); put(13,P,**g,nod=-6,up=.035,sq=1.06); put(17,P,**g,nod=-3,up=-.004,sq=.985); put(22,P,**g,nod=-4,up=.008,sq=1.025); put(48,P,**g,nod=-4,up=.008,sq=1.03)
    put(53,P,armL=SIDE,armR=SHRUG,nod=1,sq=.99); put(57,P,armL=SIDE,armR=SIDE,nod=-3,sq=1.02); put(66,P,armL=SIDE,armR=SIDE,nod=-2,sq=1.015); put(76,P); put(81,P,lag=False)
    blinks(81,7,70); on("face_focused",8,68,81)
def bye():
    P=cap("Pose_neutral"); begin("State_Bye"); dip(P); put(10,P,armL=MID,armR=LOW,up=.05,sq=1.05,yaw=-6)
    for i,f in enumerate((16,22,28,34,40,46)): o=i%2==0; a=i/5; put(f,P,armL=up(WAVE_OUT if o else WAVE_IN,.40),armR=LOW,yaw=-10-24*a,roll=6 if o else 9,up=0 if o else .03,sq=.965 if o else 1.03,side=-.012*i,h=(-6,8))
    put(54,P,armL=up(WAVE_IN,.40),armR=LOW,yaw=-34,roll=9,side=-.06,nod=-2,h=(-6,8)); put(64,P,armL=up(WAVE_IN,.40),armR=LOW,yaw=-34,roll=8,side=-.06,h=(-6,8)); put(72,P,armL=MID,armR=LOW,yaw=-14,side=-.02,up=.02); put(78,P,nod=2,up=-.014,sq=.965,armL=LOW,armR=LOW); put(86,P); put(91,P,lag=False)
    blinks(91,7,72); kf("face_smile",(1,0),(4,0),(9,1.08),(12,1),(48,1),(51,0),(91,0)); kf("face_wink",(1,0),(49,0),(53,1.1),(56,1),(67,1),(71,0),(91,0)); kf("look_x",(1,0),(12,.2),(46,.9),(66,.9),(76,0),(91,0))
def shrug():
    P=cap("Pose_neutral"); begin("State_Shrug"); dip(P); up1=dict(SHRUG,off=att(88,.45,.075)); put(10,P,armL=SHRUG,armR=SHRUG,up=.02,sq=1.02); put(15,P,armL=up1,armR=up1,arms=12,roll=8,up=-.012,sq=.93,h=(-10,8)); put(20,P,armL=up1,armR=up1,arms=8,roll=7,up=-.006,sq=.96,h=(-10,8)); put(38,P,armL=up1,armR=up1,arms=8,roll=8,up=-.006,sq=.955,h=(-10,8)); put(44,P,armL=SHRUG,armR=SHRUG,roll=3,sq=1.01); out(P,49)
    blinks(66,7,28,49); on("face_skeptical",8,47,66); kf("look_x",(1,0),(15,.5),(26,.5),(31,-.5),(42,-.5),(54,0),(66,0)); kf("look_y",(1,0),(15,.4),(42,.4),(54,0),(66,0))
def clap():
    P=cap("Pose_neutral"); begin("State_Clap"); dip(P); put(10,P,armL=MID,armR=MID,up=.04,sq=1.04); put(15,P,armL=OPEN,armR=OPEN,nod=-3)
    for i in range(8): put(19+i*7,P,armL=PRAY,armR=PRAY,nod=3,roll=3 if i%4<2 else -3,up=-.012,sq=.965,lag=False); put(22+i*7,P,armL=OPEN,armR=OPEN,nod=-3,roll=3 if i%4<2 else -3,up=.022,sq=1.025,lag=False)
    out(P,78,MID); blinks(95,7,79); on("face_happy",8,77,95)
def emo():
    L=leaf_over((.02,-.2,.985),[(-.42,-.8,-.4),(-.26,-.3,-.95),(-.02,.0,-1)],[(0,-.35,1),(-.2,-.9,.35),(-.2,-1,.0)],2.3)
    P=cap("Pose_neutral"); P.update(L); begin("State_Emo"); D=dict(armL=LIMP,armR=LIMP,stem=12)
    def go(f,t,**k): put(f,P,t,**k); leafscale(f)
    go(1,0,lag=False); go(8,0,nod=-5,up=.015,sq=1.03,armL=LOW,armR=LOW); go(16,.75,nod=8,roll=4,up=-.02,sq=.95,**D); go(24,1,nod=6,roll=7,yaw=5,up=-.02,sq=.965,**D)
    blinks(24,8); kf("face_skeptical",(1,0),(6,0),(10,1)); kf("look_x",(1,0),(22,.5)); kf("look_y",(1,0),(22,-.5)); s=30; b=dict(roll=7,yaw=5,**D)
    rows=[(0,dict(nod=6,up=-.02,sq=.965,**b)),(26,dict(nod=4,up=-.012,sq=.985,**b)),(50,dict(nod=7,up=-.024,sq=.955,**b)),(62,dict(nod=9,up=-.026,sq=.95,**dict(b,roll=10,yaw=10)))]
    cycle(P,s,120,rows+[(68,dict(nod=-6,up=.01,sq=1.03,**dict(b,roll=-7,yaw=-9))),(76,dict(nod=5,up=-.016,sq=.97,**dict(b,roll=5,yaw=3))),(88,rows[0][1])],
        {"face_blink":[(0,0),(26,0),(30,.75),(36,0),(60,0),(66,.9),(70,0)],"look_x":[(0,.5),(40,.5),(48,-.5),(60,-.5),(76,.5)],"look_y":[(0,-.5),(48,-.2),(66,.3),(78,-.5)]})
    for n in (0,1):
        for f,t in ((62,1),(68,.45),(72,.7),(77,1)): # the hair flick: the leaf lifts off, then falls back
            go(s+n*120+f,t,**(dict(nod=-6,up=.01,sq=1.03,**dict(b,roll=-7,yaw=-9)) if f==68 else dict(nod=0,sq=1.,**dict(b,roll=0,yaw=-3)) if f==72 else dict(nod=5,up=-.016,sq=.97,**dict(b,roll=5,yaw=3)) if f==77 else rows[3][1]))
def rock():
    P=cap("Pose_neutral"); begin("State_Rock"); F=dict(up(CHEER,.46,1.1),spread=True); D=dict(up(CHEER,.44,1.06),spread=True)
    def go(f,**k): put(f,P,**k); grip(f,FIST if f>8 else (1.,1.)); s=1.35 if f>8 else 1.; rig.pose.bones["Leaf_Base"].scale=(s,s,s); leafscale(f)
    go(1,lag=False); go(6,nod=5,up=-.03,sq=.92,armL=LOW,armR=LOW); go(11,nod=-9,up=.06,sq=1.07,armL=LOW,armR=MID); go(16,nod=-6,armL=SHRUG,armR=F)
    blinks(16,7); kf("face_excited",(1,0),(4,0),(8,1)); kf("look_y",(1,0),(16,.2)); rows=[]
    for i in range(4):
        s=(1,1,-1,-1)[i]; rows+=[(i*10,dict(nod=-9,roll=-5*s,up=.035,sq=1.04,armL=SHRUG,armR=F,arms=6,leaf=(-24*s,-6),stem=-14*s)),(i*10+4,dict(nod=17,roll=9*s,up=-.03,sq=.93,armL=SHRUG,armR=D,arms=14,leaf=(24*s,9),stem=16*s))]
    cycle(P,21,40,rows,{"face_excited":[(0,1)],"look_y":[(0,.3),(4,-.4),(10,.3),(14,-.4),(20,.3),(24,-.4),(30,.3),(34,-.4)]})
    for f in (21,101): grip(f,FIST); rig.pose.bones["Leaf_Base"].scale=(1.35,)*3; leafscale(f)
def pin():
    """scales that only some states use must be set in all, or they stay on when switching"""
    for a in bpy.data.actions:
        if not a.name.startswith(("Pose_","State_")): continue
        rig.animation_data.action=a; have={c.data_path for l in a.layers for s in l.strips for bag in s.channelbags for c in bag.fcurves}
        for n,p in (("Fingers_R","scale"),("Thumb_R","scale"),("Leaf_Base","scale"),("Leaf_Base","location")):
            if f'pose.bones["{n}"].{p}' not in have: pb=rig.pose.bones[n]; setattr(pb,p,(1,1,1) if p=="scale" else (0,0,0)); pb.keyframe_insert(p,frame=1)
        for k in ("hand_curl","hand_tuck"):
            if f'["{k}"]' not in have: kf(k,(1,0))
def highfive(side):
    """winds up, slaps the palm toward the viewer at frame 11, then bounces happily"""
    P=cap("Pose_neutral"); begin("State_Highfive"+("_L" if side=="L" else "")); k=1 if side=="R" else -1; o="L" if side=="R" else "R"
    A=lambda d,z,s: dict(dirs=d,off=att(82,z,.06),thumb=INW,scale=s)
    BACK=A([(.85,.1,.45),(.75,.2,.7),(.55,.25,.85),(.4,.25,.9)],.43,1.02); SLAP=A([(.72,-.5,.5),(.45,-.75,.6),(.2,-.75,.75),(.05,-.5,1)],.43,1.2); REST=A([(.75,-.35,.5),(.55,-.5,.7),(.3,-.45,.9),(.15,-.3,1)],.42,1.08)
    def go(f,a,b=LOW,lag=True,**q): put(f,P,**{"arm"+side:a,"arm"+o:b},lag=lag,**q)
    put(1,P,lag=False); go(4,MID,nod=4,up=-.025,sq=.94,lag=False); go(8,BACK,yaw=-11*k,nod=-6,roll=4*k,up=.035,sq=1.05,lag=False); go(11,SLAP,yaw=13*k,nod=8,roll=-3*k,up=.025,sq=1.04,lag=False)
    go(13,SLAP,yaw=10*k,nod=1,roll=-1*k,up=-.01,sq=.93,lag=False); go(17,REST,SHRUG,yaw=5*k,nod=-4,up=.05,sq=1.06); go(22,REST,SHRUG,yaw=3*k,nod=3,up=-.018,sq=.95); go(27,REST,SHRUG,yaw=3*k,nod=-3,up=.03,sq=1.035); go(33,REST,LOW,yaw=2*k,nod=1,sq=.985)
    go(39,MID); go(44,LOW,nod=2,up=-.014,sq=.965); put(51,P); put(56,P,lag=False)
    blinks(56,5,39); on("face_happy",7,37,56)
def sixseven():
    """the 6-7 meme: elbows still at his sides, forearms toward the viewer with the palms up; only the forearms seesaw, one beat for each number"""
    P=cap("Pose_neutral"); begin("State_Sixseven")
    def A(pitch):
        r=math.radians(pitch); m=r*.6-.35; fore=(.25,-math.cos(r),math.sin(r))
        return dict(dirs=[(.8,-.2,-.55),(.66,-.45,-.6),(.37,-math.cos(m),math.sin(m)),fore,fore,fore],off=att(86,.42,.05),thumb=(.95,.25,.1),scale=1.16,turn=-90)
    UP=A(48); DN=A(-6); EVEN=A(20)
    dip(P); put(9,P,armL=EVEN,armR=EVEN,nod=-4,up=.03,sq=1.04); tilt=[(1,0),(10,0)]
    for i in range(8):
        f=13+i*9; s=1 if i%2==0 else -1; hands=dict(armL=DN if s>0 else UP,armR=UP if s>0 else DN)
        put(f,P,**hands,roll=2.5*s,nod=2,up=-.008,sq=.98,lag=False); put(f+3,P,**hands,roll=2*s,nod=-1,up=.01,sq=1.015,lag=False); tilt+=[(f,s),(f+4,s)]
    out(P,88); blinks(104,7,88); on("face_sixseven",8,86,104); kf("hand_seesaw",*tilt,(88,0),(104,0))
def lowbattery():
    """sags as the power runs out, jerks awake, then sags again"""
    P=cap("Pose_neutral"); begin("State_Lowbattery"); D=dict(armL=LIMP,armR=LIMP,leaf=(-40,10),stem=10)
    put(1,P,lag=False); put(9,P,nod=-3,up=.012,sq=1.02); put(24,P,nod=10,roll=3,up=-.035,sq=.94,**D)
    blinks(32,11); kf("face_lowbattery",(1,0),(9,0),(13,1),(32,1)); kf("look_y",(1,0),(32,0))
    cycle(P,32,84,[(0,dict(nod=9,roll=3,up=-.032,sq=.95,**D)),(34,dict(nod=16,roll=6,up=-.055,sq=.915,**D)),(40,dict(nod=-1,roll=-2,up=.004,sq=1.03,**D)),(46,dict(nod=4,roll=1,up=-.012,sq=.98,**D)),(62,dict(nod=6,roll=2,up=-.02,sq=.97,**D))],{"face_lowbattery":[(0,1)]})
def error():
    """freezes in broken poses, twitches, shuts down and restarts"""
    P=cap("Pose_neutral"); begin("State_Error"); X=dict(armL=SHRUG,armR=LOW); Y=dict(armL=LOW,armR=SHRUG); Z=dict(armL=SHRUG,armR=SHRUG)
    put(1,P,lag=False); put(4,P,nod=5,up=-.02,sq=.95,lag=False)
    for f,kw in ((7,dict(roll=-9,nod=-4,yaw=8,sq=1.05,**X)),(17,dict(roll=-9,nod=-4,yaw=8,sq=1.05,**X)),(19,dict(roll=7,nod=3,yaw=-9,sq=.96,**Y)),(21,dict(roll=-4,nod=-2,yaw=6,sq=1.03,**X)),(23,dict(roll=8,nod=2,yaw=-10,sq=.97,**Y)),(37,dict(roll=8,nod=2,yaw=-10,sq=.97,**Y)),(39,dict(roll=-6,yaw=4,sq=1.05,**Z)),(41,dict(roll=5,yaw=-4,sq=.96,**Z)),(43,dict(roll=-5,yaw=3,sq=1.04,**Z)),(45,dict(roll=2,nod=-3,sq=1.02,**Z)),(56,dict(roll=2,nod=-3,sq=1.02,**Z)),(58,dict(roll=-3,nod=-2,sq=1.,**Z))): put(f,P,lag=False,**kw)
    put(66,P,nod=15,up=-.045,sq=.92,armL=LIMP,armR=LIMP,leaf=(-40,10),stem=10); put(78,P,nod=14,up=-.042,sq=.93,armL=LIMP,armR=LIMP,leaf=(-40,10),stem=10); put(84,P,nod=-5,up=.05,sq=1.06,armL=LOW,armR=LOW); put(89,P,nod=2,up=-.012,sq=.97,armL=LOW,armR=LOW); put(95,P); put(100,P,lag=False)
    kf("face_error",(1,0),(4,0),(6,1),(61,1),(64,0),(100,0)); kf("face_blink",(1,0),(62,0),(65,1),(80,1),(84,0),(88,0),(90,.9),(93,0),(100,0))
