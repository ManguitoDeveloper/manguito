"""Leaning on a wall and showing something: he hops over, props a hand on the wall, tips onto it and opens the other hand toward the thing.
Adds State_Presentright (the thing is on the viewer's right, the wall on the left) and State_Presentleft (the mirror). Safe to run again.
Run: Blender --factory-startup -b 3d/blender/manguibot.blend -P source/body/present.py -- <output.blend>"""
import bpy,sys,os,re,math
here=os.path.dirname(os.path.abspath(__file__)); target=os.path.abspath(sys.argv[sys.argv.index("--")+1])
for f in ("arms","paddle","eyes","back","glow","state","reactions","moods","more","gestures"): exec(open(f"{here}/{f}.py").read())
# one even curve from the shoulder to a hand flat on the wall; the thumb is on the viewer's side and lies on the wall too
PROP=dict(dirs=[(math.cos(math.radians(a)),-.1,math.sin(math.radians(a))) for a in (46,54,62,70,78,86)],off=att(86,.42,.07),thumb=(.3,-.95,.1),scale=1.12)
def show(e,z=.40,s=1.12): return dict(dirs=[(.95,-.3,-.10+e*.3),(.93,-.35,.02+e*.5),(.93,-.33,.10+e*.7),(.93,-.28,.16+e)],off=att(84,z,.07),thumb=(-.25,-.35,1),scale=s,spread=True)
def present(side):
    P=cap("Pose_neutral"); begin("State_Presentright" if side=="L" else "State_Presentleft"); k=1 if side=="L" else -1; o="R" if side=="L" else "L"
    def pose(a=LOW,w=LOW,roll=0,yaw=0,side=0,leaf=(0,0),stem=0,**q): return {**q,"arm"+("L" if k>0 else "R"):a,"arm"+o:w,"roll":roll*k,"yaw":yaw*k,"side":side*k,"leaf":(leaf[0]*k,leaf[1]),"stem":stem*k}
    lean=dict(w=PROP,roll=17,side=-.10)
    put(1,P,lag=False); put(5,P,**pose(roll=-4,nod=4,up=-.028,sq=.93)); put(10,P,**pose(LOW,MID,roll=-3,side=-.05,up=.07,sq=1.06,leaf=(-10,4))); put(14,P,**pose(w=PROP,roll=9,side=-.10,up=.012,sq=1.01,leaf=(8,0)))
    put(18,P,**pose(**{**lean,"roll":20},up=-.012,sq=.955,leaf=(20,-4),stem=8)); put(24,P,**pose(**lean,sq=1.005,leaf=(6,0)))
    put(29,P,**pose(MID,**{**lean,"roll":16},yaw=-4,nod=2,up=-.008,sq=.98)); put(34,P,**pose(show(.12,s=1.17),**{**lean,"roll":18.5},yaw=9,nod=-3,up=.01,sq=1.03,leaf=(-10,2),stem=-6)); put(40,P,**pose(show(0),**lean,yaw=6,nod=-1))
    blinks(40,5,27); kf("face_smile",(1,0),(12,0),(16,1.08),(19,1),(40,1)); kf("look_x",(1,0),(9,-.5*k),(17,-.3*k),(24,0),(28,0),(33,.9*k),(40,.9*k)); kf("look_y",(1,0),(40,0))
    base=pose(show(0),**lean,yaw=6,nod=-1); r=lambda e,**q: pose(show(e),**{**lean,**q})
    cycle(P,40,120,[(0,base),(14,r(.13,roll=17.6,yaw=8,nod=-2,up=.008,sq=1.018)),(22,r(-.02,roll=16.8,yaw=7,up=-.004,sq=.99)),(30,r(.11,roll=17.4,yaw=7.5,nod=-2,up=.006,sq=1.015)),(42,r(.02,yaw=5)),(52,r(.0,roll=18.5,yaw=-3,nod=2,up=-.006,sq=.985,leaf=(8,0))),(78,r(.03,roll=18,yaw=-3,nod=0,up=.006,sq=1.015)),(100,r(.0,roll=17.5,yaw=0,up=-.004,sq=.99))],
        {"look_x":[(0,.9*k),(43,.9*k),(49,0),(104,0),(111,.9*k),(119,.9*k)],"face_blink":[(0,0),(43,0),(46,1),(47,1),(50,0),(103,0),(106,1),(107,1),(110,0),(119,0)],"face_smile":[(0,1)],"look_y":[(0,0)]})
def plant(o,a=14,b=19):
    """the hand on the wall stays where it landed: from frame b on, the body turns around it"""
    B=rig.pose.bones["Body"]; hand_=rig.pose.bones[f"Arm_{o}_Hand"]; sc=bpy.context.scene; end=int(rig.animation_data.action.frame_range[1]); at=lambda f:(sc.frame_set(f),bpy.context.view_layer.update())
    at(40); spot=(hand_.head+hand_.tail)/2; moves=[]
    for f in range(a,end+1):
        at(f); t=min(1,(f-a)/(b-a)); t=t*t*(3-2*t); B.matrix=Matrix.Translation((spot-(hand_.head+hand_.tail)/2)*t)@B.matrix; moves.append((f,B.location.copy()))
    for f,l in moves: B.location=l; B.keyframe_insert("location",frame=f)
present("L"); plant("R"); present("R"); plant("L")
rig.animation_data.action=bpy.data.actions["State_Happy"]
for q in ("face_smile","face_blink","look_x","look_y"): rig[q]=0.
bpy.context.scene.frame_set(1); bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=target,compress=True); print("PRESENT saved")
