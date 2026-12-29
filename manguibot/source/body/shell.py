"""Makes the hollow coat and the screen module part of the mascot, off by default. Safe to run again.
Controls, on the rig's custom properties: screen_size 0..1, screen_module 0..1, screen_light 0..1, coat_hollow 0..1 (comes on by itself when the screen is not in place).
Run: Blender --factory-startup -b 3d/blender/manguibot.blend -P source/body/shell.py -- <output.blend>
The same numbers are in demo/src/shell.js."""
import bpy,sys,os
import numpy as np
rig=bpy.data.objects["Mascot_Rig"]; coat=bpy.data.objects["Mascot_Hoodie_Shell"]; screen=bpy.data.objects["Mascot_Screen_Core"]
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
for k,v,d in (("coat_hollow",0.,"The smooth dark inside of the coat"),("screen_module",0.,"0 his screen, 1 the loose module with its grey shell"),("screen_size",1.,"Size of the screen, 0 leaves the coat empty"),("screen_light",1.,"Light of the face")):
    if k not in rig: rig[k]=v
    rig.id_properties_ui(k).update(min=0.,max=1.,soft_min=0.,soft_max=1.,default=v,description=d)
def drive(owner,path,expr,**names):
    owner.driver_remove(path); d=owner.driver_add(path).driver; d.type="SCRIPTED"
    for n,p in names.items(): v=d.variables.new(); v.name=n; v.targets[0].id=rig; v.targets[0].data_path=f'["{p}"]'
    d.expression=expr
def read(o,what):
    c=np.empty(len(o.data.vertices)*3,np.float32); (o.data.vertices.foreach_get("co",c) if what=="co" else o.data.vertex_normals.foreach_get("vector",c)); return c.reshape(-1,3)
def store(o,name,kind,values):
    a=o.data.attributes.get(name) or o.data.attributes.new(name,kind,"POINT"); a.data.foreach_set("value" if kind=="FLOAT" else "vector",np.asarray(values,np.float32).ravel())
def grown(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); c=np.empty(len(e.data.vertices)*3,np.float32); e.data.vertices.foreach_get("co",c); c=c.reshape(-1,3); return c.min(0),c.max(0)
rig.animation_data.action=None
for b in rig.pose.bones: b.matrix_basis.identity()
bpy.context.view_layer.update()

# the screen: the loose module, and shrinking away into the coat
keys=screen.data.shape_keys
if not keys:
    lo,hi=grown(screen); p=read(screen,"co"); half=(hi-lo)/2*np.array([.78,.95,.66]); mid=(lo+hi)/2; mid[2]=lo[2]+(hi[2]-lo[2])*.6
    way=(p-mid)/half; on=way/(np.abs(way)**2.5).sum(1,keepdims=True)**.4; h=np.where(way[:,2:]<0,half*np.array([1,1,.88]),half)
    across=(np.abs(on[:,[0,2]])**2.5).sum(1)**.4; store(screen,"module_rim","FLOAT",np.where(on[:,1]>0,2-across,across))
    gone=np.array(rig.data.bones["Head_Core"].head_local)+np.array([0,.2,0])
    screen.shape_key_add(name="Basis",from_mix=False)
    for n,co in (("Module",mid+on*h),("Gone",np.repeat(gone[None],len(p),0))): screen.shape_key_add(name=n,from_mix=False).data.foreach_set("co",co.astype(np.float32).ravel())
    keys=screen.data.shape_keys
drive(keys.key_blocks["Module"],"value","m*s",m="screen_module",s="screen_size"); drive(keys.key_blocks["Gone"],"value","1-s",s="screen_size")

# the coat: which side of it looks inward, and the smooth bowl it is lit as
p,n=read(coat,"co"),read(coat,"no"); lo,hi=grown(coat); mid=(lo+hi)/2; span=(hi-lo)/2; mid[1]-=span[1]*.12; span[1]*=.88
bowl=(p-mid)/span**2; bowl/=np.linalg.norm(bowl,axis=1,keepdims=True)
inward=np.maximum(-(n*bowl).sum(1),2*ss(0,.3,(p[:,1]-mid[1])/span[1])*ss(0,.12,-n[:,1])-1)
store(coat,"inward","FLOAT",ss(-.4,.15,inward)); store(coat,"even","FLOAT",ss(0,.3,inward)); store(coat,"bowl","FLOAT_VECTOR",-bowl); store(coat,"high","FLOAT",(p[:,2]-mid[2])/span[2])

class Nodes:
    def __init__(s,mat):
        s.t=bpy.data.materials[mat].node_tree
        for x in [x for x in s.t.nodes if x.name.startswith("SHELL")]: s.t.nodes.remove(x)
        s.out=next(x for x in s.t.nodes if x.type=="OUTPUT_MATERIAL"); s.skin=next(x for x in s.t.nodes if x.type=="BSDF_PRINCIPLED"); s.i=0
    def new(s,kind,**kw):
        x=s.t.nodes.new(kind); x.name=f"SHELL_{s.i}"; x.location=(s.out.location.x-900+180*(s.i%6),s.out.location.y+900-170*(s.i//6)); s.i+=1
        for k,v in kw.items(): setattr(x,k,v)
        return x
    def put(s,sock,v): s.t.links.new(v,sock) if isinstance(v,bpy.types.NodeSocket) else setattr(sock,"default_value",v)
    def math(s,op,*a):
        x=s.new("ShaderNodeMath",operation=op)
        for k,v in zip(x.inputs,a): s.put(k,v)
        return x.outputs[0]
    def step(s,v,a,b,x=0.,y=1.):
        r=s.new("ShaderNodeMapRange",interpolation_type="SMOOTHSTEP")
        for k,w in zip(r.inputs[:5],(v,a,b,x,y)): s.put(k,w)
        return r.outputs[0]
    def attr(s,name,out): x=s.new("ShaderNodeAttribute",attribute_name=name); return x.outputs[out]
    def value(s,name,expr,**v): x=s.new("ShaderNodeValue"); x.name=f"SHELL_{name}"; x.label=name; drive(x.outputs[0],"default_value",expr,**v); return x.outputs[0]
    def mix(s,f,a,b,kind="RGBA"):
        x=s.new("ShaderNodeMix",data_type=kind); q=[k for k in x.inputs if k.enabled]
        for k,v in zip(q,(f,a,b)): s.put(k,v)
        return next(k for k in x.outputs if k.enabled)
    def paint(s,color,rough,fac,normal=None):
        """the new surface over the old one; fac 0 is exactly the old one"""
        b=s.new("ShaderNodeBsdfPrincipled"); s.put(b.inputs["Base Color"],color); b.inputs["Roughness"].default_value=rough
        if normal: s.put(b.inputs["Normal"],normal)
        m=s.new("ShaderNodeMixShader"); s.put(m.inputs[0],fac); s.t.links.new(s.skin.outputs[0],m.inputs[1]); s.t.links.new(b.outputs[0],m.inputs[2]); s.t.links.new(m.outputs[0],s.out.inputs["Surface"])
rgb=lambda *c:(*c,1.)
N=Nodes("Mat_Mascot_Orange"); on=N.value("HOLLOW","max(h,min(1,(1-z)*50),min(1,m*50))",h="coat_hollow",z="screen_size",m="screen_module")
turn=N.new("ShaderNodeVectorTransform",vector_type="NORMAL",convert_from="OBJECT",convert_to="WORLD"); N.put(turn.inputs[0],N.attr("bowl","Vector")); geo=N.new("ShaderNodeNewGeometry")
# at the back his outer skin dips through the inner wall; seen from inside it counts as inside too
inside,even=(N.math("MAXIMUM",N.attr(k,"Fac"),geo.outputs["Backfacing"]) for k in ("inward","even"))
N.paint(N.mix(N.step(N.attr("high","Fac"),-.5,.8),rgb(.5,.075,.001),rgb(.22,.022,.0005)),.75,N.math("MULTIPLY",inside,on),N.mix(even,geo.outputs["Normal"],turn.outputs[0],"VECTOR"))
N=Nodes("Mat_Mascot_Visor_Lids"); m=N.value("MODULE","m",m="screen_module")
plate=N.math("SUBTRACT",N.attr("module_rim","Fac"),N.math("MULTIPLY_ADD",N.math("POWER",N.math("SUBTRACT",1.,m),2.2),1.33,.87))
seam=N.step(plate,.012,.02); N.paint(N.mix(seam,rgb(0,0,0),N.mix(N.step(plate,.035,.05),rgb(.09,.09,.1),rgb(.028,.028,.031))),.42,N.step(plate,-.004,.004))
glow=N.skin.inputs["Emission Strength"]; path=glow.path_from_id("default_value"); base=1.7 if N.t.animation_data and any(d.data_path==path for d in N.t.animation_data.drivers) else glow.default_value
drive(glow,"default_value",f"{base:.4f}*l",l="screen_light")
rig.animation_data.action=bpy.data.actions.get("State_Happy"); bpy.context.scene.frame_set(1); bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(sys.argv[sys.argv.index("--")+1]),compress=True); print("SHELL saved")
