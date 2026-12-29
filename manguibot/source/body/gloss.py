import bpy
from mathutils import Vector
def gloss(coat_ior,spec,win,edge,fill,off):
    m=bpy.data.materials["Mat_Mascot_Visor_Lids"]; b=next(n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    b.inputs["Coat Weight"].default_value=1.; b.inputs["Coat IOR"].default_value=coat_ior; b.inputs["Coat Roughness"].default_value=.012
    b.inputs["Roughness"].default_value=.02; b.inputs["Specular IOR Level"].default_value=spec
    m.node_tree.nodes["LED_OFF_BRIGHTNESS"].outputs[0].default_value=off
    t=bpy.context.scene.world.node_tree; N,L=t.nodes,t.links
    lp=next(n for n in N if n.type=="LIGHT_PATH"); bg=next(n for n in N if n.type=="MIX_SHADER").inputs[2].links[0].from_node
    for n in [n for n in N if n.name.startswith("GW_")]: N.remove(n)
    tc=next(n for n in N if n.type=="TEX_COORD")
    def nd(k,op=None):
        n=N.new(k); n.name="GW_"+k
        if op: n.operation=op
        return n
    def M(op,a,c=0.):
        n=nd("ShaderNodeMath",op)
        for i,v in enumerate((a,c)):
            if isinstance(v,(int,float)): n.inputs[i].default_value=v
            else: L.new(v,n.inputs[i])
        return n.outputs[0]
    def dot(v):
        n=nd("ShaderNodeVectorMath","DOT_PRODUCT"); L.new(tc.outputs["Generated"],n.inputs[0]); n.inputs[1].default_value=v; return n.outputs["Value"]
    def window(c,hw,hh,e):
        c=Vector(c).normalized(); u=Vector((0,0,1)).cross(c).normalized(); v=c.cross(u)
        def side(ax,h):
            r=nd("ShaderNodeMapRange"); r.interpolation_type="SMOOTHSTEP"; L.new(M("ABSOLUTE",dot(ax)),r.inputs["Value"])
            r.inputs["From Min"].default_value=h-e; r.inputs["From Max"].default_value=h+e; r.inputs["To Min"].default_value=1.; r.inputs["To Max"].default_value=0.; return r.outputs["Result"]
        return M("MULTIPLY",M("MULTIPLY",side(u,hw),side(v,hh)),M("GREATER_THAN",dot(c),0.))
    lvl=M("ADD",M("ADD",M("MULTIPLY",window((-.62,-.34,.71),.36,.33,edge),win),M("MULTIPLY",window((.90,-.20,-.12),.13,.40,edge),fill)),.005)
    cc=nd("ShaderNodeCombineColor"); L.new(M("MULTIPLY",lvl,.96),cc.inputs[0]); L.new(M("MULTIPLY",lvl,.98),cc.inputs[1]); L.new(lvl,cc.inputs[2])
    L.new(cc.outputs[0],bg.inputs["Color"])
