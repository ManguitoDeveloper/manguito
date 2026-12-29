import bpy, math
from mathutils import Vector
def skin(kind):
    mat=bpy.data.materials["Mat_Mascot_Orange"]
    obs=[o for o in bpy.data.objects if o.type=="MESH" and mat.name in [s.material.name for s in o.material_slots if s.material]]
    print("SKIN on",[o.name for o in obs])
    for o in obs:
        a=o.data.attributes.get("rest_pos") or o.data.attributes.new("rest_pos","FLOAT_VECTOR","POINT")
        for v in o.data.vertices:
            p=o.matrix_world@v.co
            if "_Arm_" in o.name: p=Vector((p.x*.5,p.y,.33+(p.z-.33)*.4))
            a.data[v.index].vector=p
    t=mat.node_tree; N=t.nodes; L=t.links.new
    b=next(n for n in N if n.type=="BSDF_PRINCIPLED")
    for n in [n for n in N if n.type not in("BSDF_PRINCIPLED","OUTPUT_MATERIAL")]: N.remove(n)
    def nd(ty,**k):
        n=N.new(ty)
        for a,v in k.items(): setattr(n,a,v)
        return n
    def math_(op,a,c=None,clamp=False):
        n=nd("ShaderNodeMath",operation=op,use_clamp=clamp)
        for i,x in enumerate((a,c)):
            if x is None: continue
            if hasattr(x,"links"): L(x,n.inputs[i])
            else: n.inputs[i].default_value=x
        return n.outputs[0]
    def mix(f,a,c):
        n=nd("ShaderNodeMix",data_type="RGBA"); L(f,n.inputs[0]); L(a,n.inputs[6]); n.inputs[7].default_value=(*c,1); return n.outputs[2]
    def rng(v,lo,hi):
        n=nd("ShaderNodeMapRange",interpolation_type="SMOOTHSTEP"); L(v,n.inputs[0]); n.inputs[1].default_value=lo; n.inputs[2].default_value=hi; return n.outputs[0]
    P=nd("ShaderNodeAttribute",attribute_name="rest_pos").outputs["Vector"]
    d=nd("ShaderNodeVectorMath",operation="DOT_PRODUCT"); L(P,d.inputs[0]); d.inputs[1].default_value=(-.32,-.10,1.0)
    r=nd("ShaderNodeValToRGB"); L(rng(d.outputs["Value"],-.10,1.02),r.inputs[0]); cr=r.color_ramp
    for p,c in ((.30,(.96,.225,.003)),(.62,(1,.36,.004))): cr.elements.new(p).color=(*c,1)
    cr.elements[0].color=(.80,.085,.002,1); cr.elements[-1].color=(1,.43,.005,1)
    col=r.outputs[0]; b.inputs["Roughness"].default_value=.30
    b.inputs["Coat Weight"].default_value=.6; b.inputs["Coat Roughness"].default_value=.24
    if kind=="pores":
        n=nd("ShaderNodeTexNoise"); L(P,n.inputs["Vector"]); n.inputs["Scale"].default_value=3.2; n.inputs["Detail"].default_value=4
        e=nd("ShaderNodeVectorMath",operation="DOT_PRODUCT"); L(P,e.inputs[0]); e.inputs[1].default_value=(1.0,.25,.55)
        bl=rng(math_("ADD",e.outputs["Value"],math_("MULTIPLY",n.outputs[0],.55)),.62,1.05)
        col=mix(math_("MULTIPLY",bl,.62),col,(.72,.045,.006))
        w=nd("ShaderNodeTexVoronoi"); L(P,w.inputs["Vector"]); w.inputs["Scale"].default_value=30
        s=nd("ShaderNodeSeparateColor"); L(w.outputs["Color"],s.inputs[0])
        size=math_("MULTIPLY",math_("SUBTRACT",s.outputs[0],.18,True),.36)
        dot=math_("SUBTRACT",1.0,math_("DIVIDE",w.outputs["Distance"],math_("ADD",size,.0001)),True); dot=rng(dot,0,.45)
        col=mix(math_("MULTIPLY",dot,.6),col,(1,.66,.10))
        f=nd("ShaderNodeTexNoise"); L(P,f.inputs["Vector"]); f.inputs["Scale"].default_value=60; f.inputs["Detail"].default_value=2
        h=math_("ADD",math_("MULTIPLY",dot,-.6),math_("MULTIPLY",f.outputs[0],.35))
        bp=nd("ShaderNodeBump"); bp.inputs["Strength"].default_value=.25; bp.inputs["Distance"].default_value=.004; L(h,bp.inputs["Height"]); L(bp.outputs[0],b.inputs["Normal"])
    L(col,b.inputs["Base Color"])
    c=bpy.data.collections.new("Skin_Light_Receivers")
    for o in obs: c.objects.link(o)
    for nm,loc,sz,en in (("Skin_Soft_Left",(-1.5,-1.3,1.7),(.6,1.3),14),("Skin_Soft_Back_L",(-1.3,1.6,1.5),(.9,1.4),17),("Skin_Soft_Back_R",(1.4,1.5,1.3),(.7,1.3),12)):
        l=bpy.data.lights.new(nm,"AREA"); l.shape="RECTANGLE"; l.size,l.size_y=sz; l.energy=en
        o=bpy.data.objects.new(nm,l); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector((0,0,.5))-o.location).to_track_quat("-Z","Y").to_euler(); o.light_linking.receiver_collection=c
def cam(az=0,dist=2.3,z=.70,fov=.9/2.3):
    s=bpy.context.scene; o=bpy.data.objects.get("skcam")
    if not o: o=bpy.data.objects.new("skcam",bpy.data.cameras.new("skcam")); s.collection.objects.link(o)
    s.camera=o; a=math.radians(az); o.data.angle=2*math.atan(fov); o.location=(dist*math.sin(a),-dist*math.cos(a),z); o.rotation_euler=(math.pi/2,0,a)
def setup(px):
    R=bpy.context.scene.render; R.resolution_x=R.resolution_y=px; R.resolution_percentage=100; R.image_settings.file_format="PNG"; return R
