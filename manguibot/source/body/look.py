import bpy, math, os
from mathutils import Vector, Quaternion
def bigger_screen(sx=1.05,z0=.362,z1=.852):
    o=bpy.data.objects["Mascot_Hoodie_Shell"]; me=o.data; W=o.matrix_world; Wi=W.inverted()
    if me.get("big_screen"): return
    co=[W@v.co for v in me.vertices]; NR=49; idx=lambda j,i:289+64*j+i
    cx,cz=0,.60
    rad=lambda p:math.hypot(p.x-cx,p.z-cz)
    ap=[min(range(5,44),key=lambda j:rad(co[idx(j,i)]) if co[idx(j,i)].y<0 else 9) for i in range(64)]
    A=[co[idx(ap[i],i)] for i in range(64)]
    oz0,oz1=min(p.z for p in A),max(p.z for p in A); ox=max(abs(p.x) for p in A)
    print("OPEN old x",round(ox,3),"z",round(oz0,3),round(oz1,3),"apex rings",min(ap),max(ap))
    def tgt(p): return (p.x*sx, z0+(p.z-oz0)/(oz1-oz0)*(z1-z0))
    def poly(pts):
        s=[0.]
        for a,b in zip(pts,pts[1:]): s.append(s[-1]+(b-a).length)
        return s
    def at(pts,s,q):
        q=max(0,min(q,s[-1]))
        for k in range(len(s)-1):
            if q<=s[k+1]: return pts[k].lerp(pts[k+1],(q-s[k])/max(s[k+1]-s[k],1e-9))
        return pts[-1]
    new={}
    for i in range(64):
        a=ap[i]-5; b=ap[i]+5
        out=[co[idx(j,i)] for j in range(0,a+1)]; so=poly(out); lip=[co[idx(j,i)] for j in range(a,b+1)]
        inn=[co[idx(j,i)] for j in range(NR-1,b-1,-1)]; si=poly(inn)
        T0=(out[-1]-out[-3]).normalized(); tx,tz=tgt(A[i]); dr=Vector((A[i].x-cx,A[i].z-cz)).normalized(); want=Vector((tx-cx,tz-cz)).length
        def frame(t):
            q=so[-1]*t; C=at(out,so,q); T=(at(out,so,q)-at(out,so,q-.02)).normalized(); return C,T0.rotation_difference(T)
        lo,hi=.4,1.
        for _ in range(40):
            t=(lo+hi)/2; C,R=frame(t); P=C+R@(A[i]-out[-1])
            if rad(P)<want: hi=t
            else: lo=t
        C,R=frame(t)
        for j in range(0,a): new[idx(j,i)]=at(out,so,so[j]*t)
        for j in range(a,b+1): new[idx(j,i)]=C+R@(co[idx(j,i)]-out[-1])
        E=new[idx(b,i)]; ti=min((k/200 for k in range(60,201)),key=lambda k:(at(inn,si,si[-1]*k)-E).length)
        for n,j in enumerate(range(NR-1,b,-1)): new[idx(j,i)]=at(inn,si,si[n]*ti)
    for k,p in new.items(): me.vertices[k].co=Wi@p
    B=[new[idx(ap[i],i)] for i in range(64)]
    print("OPEN new x",round(max(abs(p.x) for p in B),3),"z",round(min(p.z for p in B),3),round(max(p.z for p in B),3))
    me["big_screen"]=1
    c=bpy.data.objects["Mascot_Screen_Core"]; M=c.matrix_world; Mi=M.inverted()
    for v in c.data.vertices:
        p=M@v.co; p.x*=1.012; p.z=.12+(p.z-.125)/(.898-.125)*(.906-.12); v.co=Mi@p
    c.data.update(); me.update()
def ramp(mat,cols):
    r=next(n for n in bpy.data.materials[mat].node_tree.nodes if n.type=="VALTORGB").color_ramp
    for e,c in zip(r.elements,cols): e.color=(*c,1)
def vivid(world=.85,lights=.62,win=2.0,fill=.2):
    sc=bpy.context.scene; sc.view_settings.view_transform="Standard"; sc.view_settings.look="None"; sc.view_settings.exposure=0
    ramp("Mat_Mascot_Orange",[(.95,.155,.002),(1.,.235,.003),(1.,.33,.004),(1.,.40,.005)])
    ramp("Mat_Mascot_Leaf",[(.03,.17,.004),(.115,.36,.012)]); ramp("Mat_Mascot_Stem",[(.022,.13,.004),(.08,.28,.01)])
    b=next(n for n in bpy.data.materials["Mat_Mascot_Orange"].node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    b.inputs["Roughness"].default_value=.30; b.inputs["Coat Weight"].default_value=.35; b.inputs["Coat Roughness"].default_value=.16
    exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"gloss.py")).read(),globals())
    gloss(1.85,.75,win,.04,fill,.0045)
    vm=bpy.data.materials["Mat_Mascot_Visor_Lids"].node_tree.nodes
    next(n for n in vm if n.type=="BSDF_PRINCIPLED").inputs["Emission Strength"].default_value=1.7
    vm["GLOW_BRIGHTNESS"].outputs[0].default_value=.32
    w=sc.world.node_tree; mix=next(n for n in w.nodes if n.type=="MIX_SHADER"); bg=mix.inputs[1].links[0].from_node
    bg.inputs["Color"].default_value=(1,1,1,1); bg.inputs["Strength"].default_value=world
    BASE={"Studio_TopLeft_Key":135,"Studio_Right_Fill":42,"Studio_Top_Soft":48,"Studio_Back_Rim":62}
    for n,e in BASE.items(): bpy.data.objects[n].data.energy=e*lights
