import bpy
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
    def __rtruediv__(s,b): return mth(s.t,"DIVIDE",b,s)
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
def soft_glow(tight=.5,halo=0.,bright=.32,corner_round=.03):
    """glow follows the true distance to the eye shape, so it wraps around sharp tips instead of spiking"""
    G=bpy.data.node_groups["EyeShape"]; t=bpy.data.materials["Mat_Mascot_Visor_Lids"].node_tree; N,L=t.nodes,t.links
    if "g" not in [i.name for i in G.interface.items_tree]:
        G.interface.new_socket("g",in_out="OUTPUT",socket_type="NodeSocketFloat")
        gi=next(n for n in G.nodes if n.type=="GROUP_INPUT"); go=next(n for n in G.nodes if n.type=="GROUP_OUTPUT"); v={s.name:E(G,s) for s in gi.outputs if s.name}
        x=v["x"]-v["cx"]; y=v["y"]-v["cy"]; o=v["open"]; w=v["w"]*v["wide"]; h=v["h"]*o; r=w.min(h)
        qx=x.abs()-w+r; qy=y.abs()-h+r; px=qx.max(0.); py=qy.max(0.); l=ln(px,py); base=l+qx.max(qy).min(0.)-r; l=l.max(1e-4)
        nb=(px*x.m("SIGN")/l,py*y.m("SIGN")/l)
        def lid(H,A,C,top):
            line=(H+A*x+C*x*x)*o; sl=(A+2.*C*x)*o; s=(sl*sl+1.).m("SQRT")
            return ((y-line)/s,(0.-sl/s,1./s)) if top else ((line-y)/s,(sl/s,0.-1./s))
        def corner(d1,n1,d2,n2):
            c=(n1[0]*n2[0]+n1[1]*n2[1]).max(-.985).min(.985); tip=((d1*d1+d2*d2-2.*c*d1*d2).max(0.)/(1.-c*c)).m("SQRT")
            both=d1.m("GREATER_THAN",c*d2)*d2.m("GREATER_THAN",c*d1); return d1.max(d2)*(1.-both)+tip*both
        T,nt=lid(v["tH"],v["tA"],v["tC"],True); U,nu=lid(v["bH"],v["bA"],v["bC"],False)
        g=corner(base,nb,T,nt).max(corner(base,nb,U,nu)).max(0.-(base+v["ring"])); G.links.new(g.o,go.inputs["g"])
        sz=next(k.to_node for k in N["EXPRESSION_SIZE"].outputs[0].links if k.to_node.operation=="MULTIPLY"); mn=next(i.links[0].from_node for i in sz.inputs if i.is_linked and i.links[0].from_node.name!="EXPRESSION_SIZE")
        add=next(i.links[0].from_node for i in mn.inputs if i.is_linked and i.links[0].from_node.type=="MATH" and i.links[0].from_node.operation=="ADD" and any(q.is_linked and q.links[0].from_node.operation=="MINIMUM" and any(z.is_linked and z.links[0].from_node.name=="EYE_L" for z in q.links[0].from_node.inputs) for q in i.links[0].from_node.inputs if q.is_linked and q.links[0].from_node.type=="MATH"))
        hide=next(q.links[0].from_socket for q in add.inputs if q.is_linked and q.links[0].from_node.operation!="MINIMUM"); sym=next(i.links[0].from_socket for i in mn.inputs if i.is_linked and i.links[0].from_node!=add)
        gd=((E(t,N["EYE_L"].outputs["g"]).min(E(t,N["EYE_R"].outputs["g"]))+E(t,hide)).min(E(t,sym))*E(t,N["EXPRESSION_SIZE"].outputs[0])).max(0.)
        hv=N.new("ShaderNodeValue"); hv.name=hv.label="GLOW_HALO"; hv.location=(2600,300); ex=next(n for n in N if n.type=="MATH" and n.operation=="EXPONENT"); outs=[k.to_socket for k in ex.outputs[0].links]
        k=gd*-56.*E(t,N["GLOW_TIGHTNESS"].outputs[0]); H=E(t,hv.outputs[0]); f=k.m("EXPONENT")*(1.-H)+(k*.35).m("EXPONENT")*H
        for q in outs: L.new(f.o,q)
        N.remove(ex)
    N["GLOW_TIGHTNESS"].outputs[0].default_value=tight; N["GLOW_BRIGHTNESS"].outputs[0].default_value=bright; N["GLOW_HALO"].outputs[0].default_value=halo
    for n in G.nodes:
        if n.type=="MATH" and n.operation=="SMOOTH_MAX": n.inputs[2].default_value=corner_round
