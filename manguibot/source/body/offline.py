"""No connection: he leans about and holds a hand up to find a signal, does not get one, and shrugs. Adds State_Offline. Safe to run again.
The wifi picture itself is drawn on the web (demo/src/face.js), like the battery: face_offline shows it, face_signal 0..4 lights the dot and the bars, face_lost shows the cross.
Run: Blender --factory-startup -b 3d/blender/manguibot.blend -P source/body/offline.py -- <output.blend>"""
import bpy,sys,os,re,math
here=os.path.dirname(os.path.abspath(__file__)); target=os.path.abspath(sys.argv[sys.argv.index("--")+1])
for f in ("arms","paddle","eyes","back","glow","state","reactions","moods","more","gestures"): exec(open(f"{here}/{f}.py").read())
for k,top,d in (("face_offline",1.,"The wifi picture on the web"),("face_signal",4.,"How much of the wifi picture is lit"),("face_lost",1.,"The red cross of the wifi picture")):
    rig[k]=0.; rig.id_properties_ui(k).update(min=0.,max=top,soft_min=0.,soft_max=top,default=0.,description=d)
def offline():
    P=cap("Pose_neutral"); begin("State_Offline"); H=up(WAVE_IN,.42); L=LOW
    put(1,P,lag=False); put(6,P,nod=4,up=-.022,sq=.955,armL=L,armR=L); put(14,P,nod=-2,up=.012,sq=1.02,armL=L,armR=L); put(20,P,armL=L,armR=L)
    kf("face_offline",(1,0),(6,0),(10,1),(20,1)); kf("face_signal",(1,0),(20,0)); kf("face_lost",(1,0),(20,0)); kf("face_blink",(1,0),(3,0),(6,1),(7,1),(10,0),(20,0)); kf("look_y",(1,0),(20,0))
    shrug_=dict(nod=5,up=.012,sq=.985,armL=SHRUG,armR=SHRUG,leaf=(-26,8))
    cycle(P,20,84,[(0,dict(armL=L,armR=L)),(11,dict(roll=-8,yaw=-6,nod=-2,up=.012,sq=1.025,armL=L,armR=MID,leaf=(10,-5))),(25,dict(roll=8,yaw=6,nod=-4,up=.02,sq=1.035,armL=L,armR=H,h=(-5,8),leaf=(-8,4))),(39,dict(roll=5,nod=-8,up=.05,sq=1.075,armL=L,armR=H,h=(-5,8),leaf=(14,-6))),(46,dict(roll=4,nod=-7,up=.046,sq=1.065,armL=L,armR=H,h=(-5,8),leaf=(14,-6))),(53,dict(nod=12,roll=0,up=-.04,sq=.92,armL=L,armR=MID,leaf=(-34,10))),(60,shrug_),(70,{**shrug_,"nod":7,"roll":3,"up":.004}),(77,dict(nod=3,up=-.012,sq=.97,armL=L,armR=L))],
        {"face_offline":[(0,1)],"face_signal":[(0,0),(5,1),(12,1),(16,2),(25,2),(29,3),(37,3),(41,4),(47,4),(51,0),(83,0)],"face_lost":[(0,0),(50,0),(54,1),(74,1),(78,0),(83,0)]})
offline()
rig.animation_data.action=bpy.data.actions["State_Happy"]
for k in ("face_offline","face_signal","face_lost"): rig[k]=0.
bpy.context.scene.frame_set(1); bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=target,compress=True); print("OFFLINE saved")
