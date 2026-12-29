"""The screen turns off and on like an old TV: the picture folds into a thin star of light, the star into a dot, the dot goes out.
Adds `face_off` (0 on, 1 off) to the rig and the states State_Off and State_On, and ends State_Lowbattery with it. Safe to run again.
Run: Blender --factory-startup -b 3d/blender/manguibot.blend -P source/body/tv.py -- <output.blend>
The same curve is in demo/src/face.js."""
import bpy,sys,os,re,math
here=os.path.dirname(os.path.abspath(__file__)); target=os.path.abspath(sys.argv[sys.argv.index("--")+1])
rig=bpy.data.objects["Mascot_Rig"]; rig["face_off"]=0.; rig.id_properties_ui("face_off").update(min=0.,max=1.,soft_min=0.,soft_max=1.,default=0.,description="0 the screen is on, 1 off; between them it folds like an old TV")
t=bpy.data.materials["Mat_Mascot_Visor_Lids"].node_tree; N=t.nodes
for x in [x for x in N if x.name.startswith("TV_")]:
    for s in x.outputs: s.driver_remove("default_value") if x.type=="VALUE" else None
    N.remove(x)
link=t.links.new; up,look,picture,front=N["Math.006"],N["Math.007"],N["Vector Math"],N["Vector Math.001"]
link(up.outputs[0],look.inputs[0]); link(picture.outputs[0],front.inputs[0])
i=0
def new(kind,**kw):
    global i
    x=N.new(kind); x.name=f"TV_{i}"; x.location=(front.location.x-1100+170*(i%7),front.location.y-900-160*(i//7)); i+=1
    for k,v in kw.items(): setattr(x,k,v)
    return x
def put(s,v): link(v,s) if isinstance(v,bpy.types.NodeSocket) else setattr(s,"default_value",v)
def m(op,*a):
    x=new("ShaderNodeMath",operation=op)
    for s,v in zip(x.inputs,a): put(s,v)
    return x.outputs[0]
def vm(op,a,b=None,scale=None):
    x=new("ShaderNodeVectorMath",operation=op); put(x.inputs[0],a)
    if b is not None: put(x.inputs[1],b)
    if scale is not None: put(x.inputs["Scale"],scale)
    return x.outputs[0]
def curve(name,expr):
    x=new("ShaderNodeValue"); x.name="TV_"+name; x.label=name; d=x.outputs[0].driver_add("default_value").driver; d.type="SCRIPTED"; v=d.variables.new(); v.name="o"; v.targets[0].id=rig; v.targets[0].data_path='["face_off"]'; d.expression=expr; return x.outputs[0]
tall=curve("TALL","1-.985*smoothstep(0,.42,o)"); keep=curve("KEEP","(1+1.5*smoothstep(0,.4,o))*(1-smoothstep(.3,.48,o))"); beam=curve("BEAM","smoothstep(.15,.4,o)*(1-smoothstep(.86,1,o))"); long=curve("LONG",".07+.88*(1-min(max((o-.46)/.38,0),1))**2.5"); high=curve("HIGH",".05+.075*smoothstep(.2,.46,o)*(1-smoothstep(.6,.86,o))"); hot=curve("CORE",".038*(1-.45*smoothstep(.6,.9,o))"); flash=curve("FLASH","smoothstep(.15,.38,o)*(1-smoothstep(.4,.62,o))")
link(m("DIVIDE",up.outputs[0],tall),look.inputs[0])
x,y=N["Math.002"].outputs[0],up.outputs[0]
ax,ay=m("ABSOLUTE",x),m("ABSOLUTE",y)
def ray(along,across,reach,wide,point):
    """one pair of pointed rays of the star"""
    thin=m("MULTIPLY",m("POWER",m("MAXIMUM",m("SUBTRACT",1.,m("DIVIDE",along,reach)),0.),point),wide)
    return m("SUBTRACT",m("SQRT",m("ADD",m("POWER",m("MAXIMUM",m("SUBTRACT",along,reach),0.),2.),m("MULTIPLY",across,across))),thin)
far=m("SQRT",m("ADD",m("MULTIPLY",x,x),m("MULTIPLY",y,y))); d=m("MINIMUM",m("MINIMUM",ray(ax,ay,long,.015,1.3),ray(ay,ax,high,.022,2.)),m("SUBTRACT",far,hot)); halo=m("MULTIPLY",m("EXPONENT",m("MULTIPLY",far,-10.)),.28); middle=m("SQRT",m("ADD",m("POWER",m("MULTIPLY",ax,.6),2.),m("MULTIPLY",ay,ay)))
core=m("MULTIPLY",m("MINIMUM",m("MAXIMUM",m("DIVIDE",m("SUBTRACT",.008,d),.016),0.),1.),m("ADD",m("MULTIPLY",N["LED_GRID"].outputs[0],.75),.25))
out=m("MAXIMUM",d,0.); glow=m("ADD",m("ADD",halo,m("MULTIPLY",m("EXPONENT",m("MULTIPLY",out,-26.)),.32)),m("MULTIPLY",m("MULTIPLY",m("EXPONENT",m("MULTIPLY",middle,-4.)),flash),.05))
line=vm("SCALE",vm("ADD",vm("SCALE",(.88,.95,1.),scale=m("MULTIPLY",core,1.3)),vm("SCALE",(.07,.36,1.),scale=glow)),scale=beam)
link(vm("ADD",vm("SCALE",picture.outputs[0],scale=keep),line),front.inputs[0])

# without a key of its own, an action would leave the screen off after State_Off
for a in bpy.data.actions:
    if a.name.startswith(("Pose_","State_")): rig.animation_data.action=a; rig["face_off"]=0.; rig.keyframe_insert(data_path='["face_off"]',frame=1)
for f in ("arms","paddle","eyes","back","glow","state","reactions","moods","more","gestures"): exec(open(f"{here}/{f}.py").read())
SLUMP=dict(nod=13,roll=2,up=-.045,sq=.925,armL=LIMP,armR=LIMP,leaf=(-44,12),stem=12)
def turn_off():
    P=cap("Pose_neutral"); begin("State_Off")
    put(1,P,lag=False); put(6,P,nod=-4,up=.016,sq=1.035); put(18,P,nod=2,up=-.004,sq=.99,armL=LOW,armR=LOW); put(30,P,**{**SLUMP,"nod":16,"up":-.055,"sq":.9}); put(38,P,**{**SLUMP,"nod":11.5,"sq":.935}); put(46,P,**SLUMP)
    kf("face_off",(1,0),(7,0),(19,.86),(27,1),(46,1)); kf("face_blink",(1,0),(46,0)); kf("look_y",(1,0),(46,0)); cycle(P,46,60,[(0,SLUMP)],{"face_off":[(0,1)]})
def turn_on():
    P=cap("Pose_neutral"); begin("State_On")
    put(1,P,**SLUMP,lag=False); put(8,P,**SLUMP); put(13,P,**{**SLUMP,"nod":17,"up":-.06,"sq":.89}); put(20,P,nod=-7,up=.075,sq=1.09,armL=MID,armR=MID,leaf=(14,-4)); put(27,P,nod=3,up=-.02,sq=.95,armL=LOW,armR=LOW); put(34,P,nod=-1,up=.006,sq=1.015); put(42,P); put(62,P); put(68,P,lag=False)
    kf("face_off",(1,1),(9,1),(25,0),(68,0)); kf("face_blink",(1,0),(35,0),(38,1),(39,1),(42,0),(45,0),(47,1),(48,1),(51,0),(68,0)); kf("face_smile",(1,0),(47,0),(52,1),(60,1),(65,0),(68,0)); kf("look_y",(1,0),(68,0))
def battery_dies():
    """sags, jerks awake, sags again; then the power is gone, the screen goes off and he stays down"""
    P=cap("Pose_neutral"); begin("State_Lowbattery"); D=dict(armL=LIMP,armR=LIMP,leaf=(-40,10),stem=10)
    put(1,P,lag=False); put(9,P,nod=-3,up=.012,sq=1.02); put(24,P,nod=10,roll=3,up=-.035,sq=.94,**D); put(32,P,nod=9,roll=3,up=-.032,sq=.95,**D)
    for f,kw in ((60,dict(nod=16,roll=6,up=-.055,sq=.915)),(66,dict(nod=-1,roll=-2,up=.004,sq=1.03)),(72,dict(nod=4,roll=1,up=-.012,sq=.98)),(84,dict(nod=6,roll=2,up=-.02,sq=.97)),(102,dict(nod=11,roll=3,up=-.038,sq=.945))): put(f,P,**kw,**D)
    put(120,P,**{**SLUMP,"nod":16,"up":-.055,"sq":.9}); put(127,P,**{**SLUMP,"nod":11.5,"sq":.935}); put(134,P,**SLUMP)
    blinks(32,11); kf("face_lowbattery",(1,0),(9,0),(13,1),(134,1)); kf("look_y",(1,0),(134,0)); kf("face_off",(1,0),(100,0),(112,.86),(120,1),(134,1)); cycle(P,134,60,[(0,SLUMP)],{"face_off":[(0,1)],"face_lowbattery":[(0,1)]})
turn_off(); turn_on(); battery_dies()
rig.animation_data.action=bpy.data.actions["State_Happy"]; bpy.context.scene.frame_set(1); bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=target,compress=True); print("TV saved",bpy.context.scene.render.fps,"fps",len(bpy.data.actions),"actions")
