import bpy, math
MAT="Mat_Mascot_Visor_Lids"
rig=bpy.data.objects["Mascot_Rig"]; old=bpy.data.materials["Mat_Mascot_Visor"]
for n in (MAT,):
    if n in bpy.data.materials: bpy.data.materials.remove(bpy.data.materials[n])
for g in ("EyeShape",):
    if g in bpy.data.node_groups: bpy.data.node_groups.remove(bpy.data.node_groups[g])
KEYS=["cx","cy","w","h","tH","tA","tC","bH","bA","bC","ring"]
def P(cx=.357,cy=0,w=.149,h=.268,tH=.30,tA=0,tC=0,bH=-.30,bA=0,bC=0,ring=.3): return dict(zip(KEYS,(cx,cy,w,h,tH,tA,tC,bH,bA,bC,ring)))
NEU=P(); HAP=P(.36,.03,.25,.20,bH=.055,bC=-.95)
FACES={ # left eye, right eye (as seen by the viewer)
 "happy":(HAP,HAP),
 "wink":(P(cy=.01),HAP),
 "surprised":(P(.37,.02,.235,.325,tH=.50,bH=-.50,ring=.11),)*2,
 "curious":(P(.37,.03,.205,.275),P(.36,.0,.165,.05)),
 "sleepy":(P(.36,-.05,.225,.19,tH=.02,tA=-.12),)*2,
 "angry":(P(.355,-.02,.235,.20,tH=.035,tA=.45),)*2,
 "smile":(P(.36,.01,.20,.225,bH=-.05,bC=-.9),)*2,
 "sad":(P(.36,-.04,.18,.225,tH=.05,tA=-.5),)*2,
 "asleep":(P(.36,-.05,.235,.18,tH=-.075,tC=1.25),)*2,
 "focused":(P(.36,0,.195,.075),)*2,
 "skeptical":(P(cy=.03),P(.357,-.03,.165,.24,tH=.0,tA=.05)),
}
SYM={"loading":(2,1),"love":(4,0),"dizzy":(4,1),"excited":(5,1),"success":(5,2),"alert":(6,0)}
# --- rig sliders
def prop(k,v,lo,hi):
    rig[k]=float(v); rig.id_properties_ui(k).update(min=lo,max=hi,soft_min=lo,soft_max=hi,default=float(v)); rig.property_overridable_library_set(f'["{k}"]',True)
for f in FACES: prop("face_"+f,0,0,1.2)
for f in SYM: prop("face_"+f,0,0,1)
for k in ("look_x","look_y"): prop(k,0,-1,1)
prop("face_blink",0,0,1); prop("expression_size",1.2,.5,2)
if "face_neutral" in rig: del rig["face_neutral"]
# --- node expression helper
class E:
    def __init__(s,t,o): s.t=t; s.o=o
    def m(s,op,b=0.,c=None,cl=False): return mth(s.t,op,s,b,c,cl)
    def __add__(s,b): return s.m("ADD",b)
    __radd__=__add__
    def __sub__(s,b): return s.m("SUBTRACT",b)
    def __rsub__(s,b): return mth(s.t,"SUBTRACT",b,s)
    def __mul__(s,b): return s.m("MULTIPLY",b)
    __rmul__=__mul__
    def __truediv__(s,b): return s.m("DIVIDE",b)
    def abs(s): return s.m("ABSOLUTE")
    def max(s,b): return s.m("MAXIMUM",b)
    def min(s,b): return s.m("MINIMUM",b)
cnt=[0]
def mth(t,op,a,b=0.,c=None,cl=False):
    n=t.nodes.new("ShaderNodeMath"); n.operation=op; n.use_clamp=cl; n.hide=True
    n.location=(cnt[0]%24*160,-(cnt[0]//24)*60-200); cnt[0]+=1
    for i,v in enumerate((a,b,c)):
        if v is None: continue
        if isinstance(v,E): t.links.new(v.o,n.inputs[i])
        else: n.inputs[i].default_value=v
    return E(t,n.outputs[0])
def ln(x,y): return (x*x+y*y).m("SQRT")
# --- one eye: rounded shape cut by an upper and a lower lid
G=bpy.data.node_groups.new("EyeShape","ShaderNodeTree"); I=G.interface
for k in ["x","y","open","wide"]+KEYS: I.new_socket(k,in_out="INPUT",socket_type="NodeSocketFloat")
I.new_socket("d",in_out="OUTPUT",socket_type="NodeSocketFloat")
gi=G.nodes.new("NodeGroupInput"); go=G.nodes.new("NodeGroupOutput"); go.location=(4200,0)
v={k:E(G,gi.outputs[k]) for k in ["x","y","open","wide"]+KEYS}
x=v["x"]-v["cx"]; y=v["y"]-v["cy"]; o=v["open"]
w=v["w"]*v["wide"]; h=v["h"]*o; r=w.min(h)
qx=x.abs()-w+r; qy=y.abs()-h+r
base=ln(qx.max(0.),qy.max(0.))+qx.max(qy).min(0.)-r
def lid(H,A,C,top):
    line=(H+A*x+C*x*x)*o; sl=(A+2.*C*x)*o
    return ((y-line) if top else (line-y))/(sl*sl+1.).m("SQRT")
d=base.m("SMOOTH_MAX",lid(v["tH"],v["tA"],v["tC"],True),.03).m("SMOOTH_MAX",lid(v["bH"],v["bA"],v["bC"],False),.03)
d=d.max(0.-(base+v["ring"]))
G.links.new(d.o,go.inputs[0])
# --- screen material
m=bpy.data.materials.new(MAT); m.use_nodes=True; t=m.node_tree; N,L=t.nodes,t.links; N.clear()
src=next(n for n in old.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
b=N.new("ShaderNodeBsdfPrincipled"); b.location=(4600,300)
for s in src.inputs:
    q=b.inputs.get(s.name)
    if q is not None and hasattr(s,"default_value") and s.name!="Weight": q.default_value=s.default_value
out=N.new("ShaderNodeOutputMaterial"); out.location=(4900,300); L.new(b.outputs[0],out.inputs[0])
bad=[]
def val(name,x0,y0,expr=None,vs=None,v0=0.):
    n=N.new("ShaderNodeValue"); n.name=n.label=name; n.location=(x0,y0); n.outputs[0].default_value=v0
    if expr:
        dr=n.outputs[0].driver_add("default_value").driver; dr.type="SCRIPTED"
        for a,p in vs.items():
            q=dr.variables.new(); q.name=a; q.type="SINGLE_PROP"; q.targets[0].id=rig; q.targets[0].data_path=f'["{p}"]'
        dr.expression=expr
        if len(expr)>255 or not dr.is_simple_expression: bad.append((name,len(expr)))
    return E(t,n.outputs[0])
L1=dict(zip(FACES,"abcdfghijkm")); SM="("+"+".join(L1.values())+")"
def pv(side,k,j):
    n=NEU[k]; tm="".join(f"{fv[side][k]-n:+.4g}*{L1[f]}" for f,fv in FACES.items() if abs(fv[side][k]-n)>1e-6)
    nm=f"{'LR'[side]}_{k}"
    if not tm: return val(nm,-900-side*200,900-j*110,v0=n)
    return val(nm,-900-side*200,900-j*110,f"{n:.4g}+({tm})/max({SM}/1.2,1)",{a:"face_"+f for f,a in L1.items()})
tc=N.new("ShaderNodeTexCoord"); tc.location=(-600,300)
sp=N.new("ShaderNodeSeparateXYZ"); sp.location=(-400,300); L.new(tc.outputs["UV"],sp.inputs[0])
U,V=E(t,sp.outputs[0]),E(t,sp.outputs[1])
size=val("EXPRESSION_SIZE",-600,0,"max(s,0.1)",{"s":"expression_size"},1.2)
X=(U*2.-1.)/size-val("LOOK_X",-600,-100,"g*0.12",{"g":"look_x"}); Y=(V*2.-1.02)/size-val("LOOK_Y",-600,-200,"g*0.12",{"g":"look_y"})
sv=dict(zip(SYM,"abcdfg")); vs={a:"face_"+f for f,a in sv.items()}
mx="max(a,b,c,d,f,g)"
eo=val("EYES_OPEN",-600,-300,f"(1-0.94*z)*max(1-2.1*{mx},0.04)",{**vs,"z":"face_blink"},1.)
so=val("SYMBOL_OPEN",-600,-400,f"max(2*{mx}-1,0)*(1-0.94*z)",{**vs,"z":"face_blink"})
wide=1.+(1.-eo)*.22
eyes=[]
for s in (0,1):
    n=N.new("ShaderNodeGroup"); n.node_tree=G; n.name=n.label="EYE_"+"LR"[s]; n.location=(200,900-s*500)
    for k,e in (("x",X*(-1. if s==0 else 1.)),("y",Y),("open",eo),("wide",wide)): L.new(e.o,n.inputs[k])
    for j,k in enumerate(KEYS): L.new(pv(s,k,j).o,n.inputs[k])
    eyes.append(E(t,n.outputs[0]))
deye=eyes[0].min(eyes[1])+so.m("GREATER_THAN",.001)*5.
cb=N.new("ShaderNodeCombineXYZ"); cb.location=(600,-900)
sx=1.+(1.-so)*.2
L.new((X/sx*.5+.5).o,cb.inputs[0]); L.new((Y/so.max(.03)*.5+.51).o,cb.inputs[1])
dsym=None; seps={}
for f,(k,c) in SYM.items():
    if k not in seps:
        tx=N.new("ShaderNodeTexImage"); tx.image=bpy.data.images[f"FaceShapes_{k}"]; tx.extension="EXTEND"; tx.location=(800,-900-k*280); L.new(cb.outputs[0],tx.inputs[0])
        q=N.new("ShaderNodeSeparateColor"); q.location=(1100,-900-k*280); L.new(tx.outputs[0],q.inputs[0]); seps[k]=q
    a=sv[f]; on=val("SHOW_"+f,600,-1500-c*90-k*20,f"1 if (a>0.5 and a>={mx}) else 0".replace("a>0.5",f"{a}>0.5").replace("a>=",f"{a}>="),vs)
    e=E(t,seps[k].outputs[c])+(1.-on)*5.; dsym=e if dsym is None else dsym.min(e)
dist=deye.min(dsym)*size
# --- fixed LED panel; the face is only a mask over it
g=N.new("ShaderNodeTexImage"); g.name=g.label="LED_GRID"; g.image=bpy.data.images["LEDGrid_56"]; g.extension="REPEAT"; g.location=(2600,900)
gc=N.new("ShaderNodeCombineXYZ"); gc.location=(2400,900); L.new(U.o,gc.inputs[0]); L.new((V-.01).o,gc.inputs[1]); L.new(gc.outputs[0],g.inputs[0])
mask=((.003-dist)/.006).m("ADD",0.,cl=True)
off=val("LED_OFF_BRIGHTNESS",2600,600,v0=.006)
lit=E(t,g.outputs[0])*(mask+(1.-mask)*off)
ti=val("GLOW_TIGHTNESS",2600,500,v0=.5); br=val("GLOW_BRIGHTNESS",2600,400,v0=.12)
glow=(dist.max(0.)*-56.*ti).m("EXPONENT")*.34*br
def vm(op,a,vec=None,b2=None,x0=0,name=None):
    n=N.new("ShaderNodeVectorMath"); n.operation=op; n.location=(x0,300)
    if name: n.name=n.label=name
    L.new(a,n.inputs[0])
    if vec: n.inputs[1].default_value=vec
    if b2: L.new(b2,n.inputs["Scale"] if op=="SCALE" else n.inputs[1])
    return n.outputs[0]
c1=vm("MULTIPLY",lit.o,(.82,.91,1.),x0=3800,name="LED_COLOR"); c2=vm("MULTIPLY",glow.o,(.07,.36,1.),x0=3800,name="GLOW_COLOR")
o3=N.new("ShaderNodeSeparateXYZ"); o3.location=(3800,-100); L.new(tc.outputs["Object"],o3.inputs[0])
L.new(vm("SCALE",vm("ADD",c1,b2=c2,x0=4000),b2=E(t,o3.outputs[1]).m("LESS_THAN",-.10).o,x0=4200),b.inputs["Emission Color"])
bpy.data.objects["Mascot_Screen_Core"].material_slots[0].material=m
print("BAD",bad)
# --- natural demo clip
for n in ("Face_Morph_Demo","Face_Natural_Demo"):
    if n in bpy.data.actions: bpy.data.actions.remove(bpy.data.actions[n])
ad=rig.animation_data or rig.animation_data_create()
act=bpy.data.actions.new("Face_Natural_Demo"); act.use_fake_user=True; ad.action=act
def key(k,*pts):
    for f,q in pts: rig[k]=float(q); rig.keyframe_insert(data_path=f'["{k}"]',frame=f)
def blink(*fs):
    pts=[(1,0)]
    for f in fs: pts+=[(f-2,0),(f,1),(f+1,1),(f+4,0)]
    return pts
key("face_blink",*blink(10,79,92),(106,0))
key("face_happy",(1,0),(24,0),(28,1.12),(32,1),(51,1),(54,0))
key("face_wink",(1,0),(51,0),(54,1.1),(57,1),(67,1),(70,0))
key("face_surprised",(1,0),(78,0),(80,.9),(83,1.12),(87,1),(103,1),(107,0))
key("face_angry",(1,0),(106,0),(110,.35),(114,1.12),(118,1),(133,1),(137,0))
key("face_love",(1,0),(137,0),(143,1),(160,1),(166,0))
key("look_y",(1,0),(20,0),(23,-.35),(28,.7),(34,.5),(50,.6),(54,.4),(67,.4),(70,0),(77,-.3),(83,.5),(88,.35),(103,.35),(110,.9),(114,-.5),(120,-.35),(133,-.35),(138,0),(172,0))
key("look_x",(1,0),(51,0),(56,-.25),(67,-.25),(71,0))
pb=rig.pose.bones["Body"]; pb.rotation_mode="XYZ"
def bone(loc,*pts):
    for f,q in pts:
        if loc: pb.location=(0,q,0); pb.keyframe_insert("location",frame=f)
        else: pb.rotation_euler=tuple(math.radians(a) for a in q); pb.keyframe_insert("rotation_euler",frame=f)
bone(True,(1,0),(22,0),(25,-.018),(30,.045),(35,0),(77,0),(80,-.02),(85,.05),(91,.02),(103,.02),(111,.035),(116,-.02),(121,0),(138,0),(141,-.018),(147,.04),(153,0),(172,0))
bone(False,(1,(0,0,0)),(23,(0,0,0)),(26,(4,0,0)),(31,(-5,0,0)),(37,(-3,0,0)),(52,(-3,0,0)),(58,(0,0,7)),(68,(0,0,6)),(74,(0,0,0)),(78,(3,0,0)),(85,(-6,0,0)),(103,(-4,0,0)),(111,(-6,0,0)),(117,(7,0,0)),(133,(6,0,0)),(141,(3,0,0)),(148,(-3,0,-4)),(160,(-2,0,-3)),(168,(0,0,0)))
sc=bpy.context.scene; sc.use_preview_range=True; sc.frame_preview_start=1; sc.frame_preview_end=172; sc.frame_set(1)
