# needs arms, paddle, eyes, back, glow, state run first (definitions only)
def sleepy_eyes(**want):
    """set how much face_sleepy adds to each eye value, both eyes"""
    t=bpy.data.materials["Mat_Mascot_Visor_Lids"].node_tree; n=0
    for d in t.animation_data.drivers:
        m=re.match(r'nodes\["([LR])_(\w+)"\]',d.data_path)
        if not m or m[2] not in want: continue
        v=next((x.name for x in d.driver.variables if x.targets[0].data_path=='["face_sleepy"]'),None)
        x=d.driver.expression; y=re.sub(rf"[+-][\d.]+\*{v}\b",f"{want[m[2]]:+.3g}*{v}",x) if v else x
        if y!=x: assert len(y)<256; d.driver.expression=y; n+=1
    print("B sleepy eye values changed",n)
def begin(name):
    _PQ.clear()
    if name in bpy.data.actions: bpy.data.actions.remove(bpy.data.actions[name])
    rig.animation_data.action=None
    for b in rig.pose.bones: b.matrix_basis.identity()
    face("neutral"); a=bpy.data.actions.new(name); a.use_fake_user=True; rig.animation_data.action=a
    rig.pose.bones["Leaf_Base"].keyframe_insert("location",frame=1)
MID=dict(dirs=[(.8,-.55,-.15),(.8,-.55,0),(.75,-.55,.15),(.7,-.5,.3)],off=att(84,.41,.05),thumb=(-.5,-.4,.8),scale=.97)
LOW=dict(dirs=[(.45,.25,-.85),(.4,.3,-.85),(.3,.25,-.9),(.2,.2,-.95)],off=att(90,.435,.04),scale=1.0)
def up(d,z=.385,s=1.02): return dict(dirs=d,off=att(88,z,.075),thumb=INW,scale=s)
def wink():
    begin("State_Wink"); W=POSES["wink"]; L,R=W["L"],W["R"]
    TOP=[(.8,-.1,.5),(.6,-.1,.8),(.35,-.1,.95),(.15,-.1,1)]; OUT=[(.92,-.1,.3),(.85,-.1,.5),(.8,-.1,.62),(.75,-.1,.7)]
    st(1,lag=False)
    st(6,LOW,LOW,dict(roll=5,nod=3,up=-.025),.95,(-6,2),4,-4)
    st(9,LOW,MID,dict(roll=-2,up=.03),1.02,(4,0),0,4,(0,4))
    st(13,L,up(TOP,.40),dict(roll=-11,up=.045),1.04,(18,-4),7,10,(-5,6))
    st(17,L,R,dict(roll=-7,up=-.005),.98,(12,-3),4,4,(-4,4))
    st(22,L,up(OUT),dict(roll=-8.5,up=.006),1.005,(15,-3),5,2,(-4,4))
    st(27,L,up(TOP,.39),dict(roll=-7.5),1.,(13,-3),5,2,(-4,4))
    st(32,L,R,dict(roll=-8),1.,(14,-3),5,2,(-4,4))
    st(37,LOW,MID,dict(roll=-2,up=.01),1.,(4,0),1,0,(0,4))
    st(41,LOW,LOW,dict(roll=1.5,nod=2,up=-.012),.97,(-4,2),-1)
    st(47); st(52,lag=False)
    kf("face_wink",(1,0),(8,0),(12,1.1),(15,1),(33,1),(38,0),(52,0))
    kf("look_x",(1,0),(6,-.25),(13,.25),(33,.2),(41,0),(52,0)); kf("look_y",(1,0),(6,-.25),(13,.3),(33,.2),(41,0),(52,0))
def surprised():
    begin("State_Surprised"); S=POSES["surprised"]; L,R=S["L"],S["R"]; B=S["body"]
    st(1,lag=False)
    st(5,LOW,LOW,dict(nod=5,up=-.03),.91,(-6,3),-3,-6)
    st(7,MID,MID,dict(nod=-3,roll=3,up=.07),1.06,(-10,8),-5,8,(0,4))
    st(10,L,R,dict(nod=-8,roll=8,up=.15),1.09,(-22,14),-10,20,(-10,10))
    st(14,L,R,dict(nod=-3,roll=14,up=.02),.95,(-8,8),-6,10,(-8,8))
    st(19,L,R,B,1.01,(-15,12),-8,18,(-8,8))
    for f,r,u in ((23,11.2,.046),(26,12.6,.052),(29,11.4,.048),(32,12.5,.052),(36,12,.05)): st(f,L,R,dict(roll=r,up=u),1.,(-14,12),-8,18,(-8,8),lag=False)
    st(42,L,R,dict(roll=11,up=.045),1.,(-14,12),-8,16,(-8,8))
    st(47,MID,MID,dict(roll=5,up=.0),.99,(-6,4),-3,4,(0,4))
    st(52,LOW,LOW,dict(roll=-1,nod=2,up=-.015),.96,(-4,2),0)
    st(58); st(64,lag=False)
    kf("face_blink",(1,0),(3,0),(5,1),(6,1),(9,0),(44,0),(47,1),(48,1),(51,0),(64,0))
    kf("face_surprised",(1,0),(5,0),(10,1.15),(14,.96),(18,1),(46,1),(49,0),(64,0))
    kf("look_y",(1,0),(5,-.3),(10,.4),(19,.1),(46,.1),(52,0),(64,0)); kf("look_x",(1,0),(22,0),(26,-.3),(34,-.3),(38,.3),(44,.3),(50,0),(64,0))
# used: sleepy_eyes(tA=-.42,w=.045,h=-.055,tH=-.26); wink(); surprised()
