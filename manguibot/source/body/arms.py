import bpy, math
from mathutils import Vector, Quaternion, Matrix
rig=bpy.data.objects["Mascot_Rig"]; vl=bpy.context.view_layer
SEG=["","_Mid","_Low","_Fore","_Wrist","_Hand"]
JO=[(.362,-.010,.450),(.388,-.010,.398),(.413,-.010,.346),(.430,-.010,.294),(.438,-.010,.242),(.436,-.010,.190),(.424,-.010,.132)]
TH=(-.50,-.866)  # rest thumb direction (inward, forward)
CH={"leaf":("Mascot_Leaf",["Leaf_Base","Leaf_Mid","Leaf_Tip"],(-.022,.022,1.054),(-.241,.091,1.264)),
    "stem":("Mascot_Stem",["Stem_Base","Stem_Tip"],(.002,.004,1.008),(.068,-.068,1.162)),
    "tail":("Mascot_Hoodie_Shell",["Tail","Tail_Tip"],(0,.24,.25),(0,.57,.27))}
def build_arms():
    if rig.mode!="OBJECT":
        vl.objects.active=rig; bpy.ops.object.mode_set(mode="OBJECT")
    for o in bpy.context.selected_objects: o.select_set(False)
    rig.hide_set(False); rig.select_set(True); vl.objects.active=rig; bpy.ops.object.mode_set(mode="EDIT"); eb=rig.data.edit_bones
    for s,sx in (("L",1),("R",-1)):
        par=None
        for i,g in enumerate(SEG):
            n=f"Arm_{s}{g}"; b=eb.get(n) or eb.new(n)
            b.use_connect=False; b.head=Vector((JO[i][0]*sx,)+JO[i][1:]); b.tail=Vector((JO[i+1][0]*sx,)+JO[i+1][1:]); b.align_roll(Vector((0,-1,0)))
            b.parent=eb["Body"] if par is None else par; b.use_deform=True; par=b
        for n,h,t in ((f"Fingers_{s}",(.436,-.010,.190),(.426,-.010,.125)),(f"Thumb_{s}",(.418,-.045,.200),(.396,-.080,.145))):
            b=eb.get(n) or eb.new(n); b.use_connect=False; b.head=Vector((h[0]*sx,)+h[1:]); b.tail=Vector((t[0]*sx,)+t[1:]); b.align_roll(Vector((0,-1,0))); b.parent=eb[f"Arm_{s}_Hand"]
    def chain(first,names,h,t):
        h,t=Vector(h),Vector(t); par=eb[first].parent if first in eb else eb["Body"]
        for k,n in enumerate(names):
            b=eb.get(n) or eb.new(n); b.use_connect=False; b.head=h.lerp(t,k/len(names)); b.tail=h.lerp(t,(k+1)/len(names)); b.align_roll(Vector((0,-1,0))); b.parent=par; par=b
    for a,ns,h,t in CH.values(): chain(ns[0],ns,h,t)
    bpy.ops.object.mode_set(mode="OBJECT")
    ss=lambda a,b,x: (lambda t:t*t*(3-2*t))(min(max((x-a)/(b-a),0),1))
    for s in 'LR':
        for n in [f'Arm_{s}{g}' for g in SEG]+[f'Fingers_{s}',f'Thumb_{s}']:
            o=bpy.data.objects[f'Mascot_Arm_{s}']; o.vertex_groups.get(n) or o.vertex_groups.new(name=n)
    for nm,ns,h,t in CH.values():
        o=bpy.data.objects[nm]; h,t=Vector(h),Vector(t); ax=(t-h); L=ax.length; ax.normalize()
        gs=[o.vertex_groups.get(n) or o.vertex_groups.new(name=n) for n in ns]; k=len(ns)
        for v in o.data.vertices:
            tot=sum(g.weight for g in v.groups if g.group in [q.index for q in gs])
            if tot<1e-4: continue
            u=((o.matrix_world@v.co)-h).dot(ax)/L*k; c=[ss(j-.5,j+.5,u) for j in range(1,k)]+[0]; acc=1.
            for j,g in enumerate(gs): g.add([v.index],tot*acc*(1-c[j]),"REPLACE"); acc*=c[j]
    for b in rig.pose.bones:
        b.rotation_mode="XYZ" if b.name=="Body" else "QUATERNION"
def arm(side,dirs=None,off=(0,0,0),twist=(0,)*6,scale=1.,thumb=None,spread=False,turn=0):
    """dirs are for the character-left arm (+x); the right arm mirrors x. spread turns the hand along the whole forearm, like real arms; turn (90 or -90) keeps poses that twist past half a turn on the same side, so the hand does not spin between them"""
    sx=1 if side=="L" else -1; Qp=Quaternion(); n=len(SEG)
    if dirs is not None and len(dirs)!=n:
        D=[Vector(d).normalized() for d in dirs]; m=len(D); out=[]
        for i in range(n):
            u=max(0,min(m-1,(i+.5)/n*m-.5)); k=min(int(u),m-2); out.append(D[k].lerp(D[k+1],u-k).normalized())
        dirs=out
    if dirs is not None and thumb is not None:
        rs=[(rig.pose.bones[f"Arm_{side}{g}"].bone.matrix_local.to_3x3()@Vector((0,1,0))).normalized() for g in SEG]
        want=Vector((thumb[0]*sx,thumb[1],thumb[2])).normalized(); best=(-9,0)
        for t in range(turn-180,turn+180,4):
            Q=Quaternion()
            for i in range(n):
                d=Vector((dirs[i][0]*sx,dirs[i][1],dirs[i][2])).normalized(); Q=Quaternion(d,math.radians(t/n if spread else t if i==0 else 0)*sx)@(Q@rs[i]).rotation_difference(d)@Q
            best=max(best,((Q@Vector((TH[0]*sx,TH[1],0))).dot(want),t))
        twist=(best[1]/n,)*n if spread else (best[1],)+(0,)*(n-1)
    for i,g in enumerate(SEG):
        pb=rig.pose.bones[f"Arm_{side}{g}"]; R=pb.bone.matrix_local.to_3x3(); rest=(R@Vector((0,1,0))).normalized()
        if dirs is None: Q=Quaternion()
        else:
            d=Vector((dirs[i][0]*sx,dirs[i][1],dirs[i][2])).normalized(); cur=Qp@rest
            Q=Quaternion(d,math.radians(twist[i])*sx)@cur.rotation_difference(d)@Qp
        L=(Qp.inverted()@Q).to_matrix(); pb.rotation_quaternion=(R.inverted()@L@R).to_quaternion()
        pb.location=R.inverted()@Vector((off[0]*sx,off[1],off[2])) if i==0 else (0,0,0)
        pb.scale=(scale,)*3 if i==0 else (1,1,1); Qp=Q
def bend(names,ax,deg,first=None):
    """bend a chain around an armature-space axis, degrees per bone"""
    for k,n in enumerate(names):
        pb=rig.pose.bones[n]; R=pb.bone.matrix_local.to_3x3(); d=deg if (k or first is None) else first
        pb.rotation_quaternion=Quaternion(R.inverted()@Vector(ax),math.radians(d))
FWD=Vector((0,-1,0)); LEAFN=Vector((.56,.83,0)) 
def leafp(swing=0,curl=0):
    """swing the whole leaf in the picture plane, then curl it along its length"""
    for k,n in enumerate(CH["leaf"][1]):
        pb=rig.pose.bones[n]; R=pb.bone.matrix_local.to_3x3(); I=R.inverted(); d=(R@Vector((0,1,0))).normalized()
        ax=d.cross(Vector((.0,-1,.0))).normalized(); q=Quaternion(I@ax,math.radians(curl))
        pb.rotation_quaternion=(Quaternion(I@Vector((0,1,0)),math.radians(swing))@q) if k==0 else q
def hand(side,curl=0,thumb=0):
    sx=1 if side=="L" else -1
    for n,d in ((f"Fingers_{side}",curl),(f"Thumb_{side}",thumb)):
        pb=rig.pose.bones[n]; R=pb.bone.matrix_local.to_3x3(); pb.rotation_quaternion=Quaternion(R.inverted()@Vector((0,1,0)),math.radians(d*sx))
def bodyp(roll=0,nod=0,yaw=0,up=0):
    pb=rig.pose.bones["Body"]; pb.rotation_euler=(math.radians(nod),math.radians(yaw),math.radians(roll)); pb.location=(0,up,0)
UP=[(.85,-.1,.35),(.8,-.1,.6),(.55,-.1,.85),(.3,-.1,.95)]
INW=(-.8,-.25,.5)
_T=[]
def surf(az,z):
    """point and outward direction on the body: az in degrees from the front, 90 = side"""
    from mathutils.bvhtree import BVHTree
    if not _T:
        for n in ("Mascot_Hoodie_Shell","Mascot_Screen_Core"):
            o=bpy.data.objects[n]; _T.append(BVHTree.FromPolygons([o.matrix_world@v.co for v in o.data.vertices],[p.vertices for p in o.data.polygons]))
    d=Vector((math.sin(math.radians(az)),-math.cos(math.radians(az)),0)); O=d*1.5+Vector((0,0,z))
    return min((t.ray_cast(O,-d) for t in _T),key=lambda q:q[3] if q[0] else 9)[0],d
def att(az,z,depth=0.):
    """slide the shoulder to a spot on the body surface, sunk by depth"""
    p,d=surf(az,z); return tuple(p-d*depth-Vector(JO[0]))
INW=(-.8,-.25,.5)
_T=[]
def surf(az,z):
    """point and outward direction on the body: az in degrees from the front, 90 = side"""
    from mathutils.bvhtree import BVHTree
    if not _T:
        for n in ("Mascot_Hoodie_Shell","Mascot_Screen_Core"):
            o=bpy.data.objects[n]; _T.append(BVHTree.FromPolygons([o.matrix_world@v.co for v in o.data.vertices],[p.vertices for p in o.data.polygons]))
    d=Vector((math.sin(math.radians(az)),-math.cos(math.radians(az)),0)); O=d*1.5+Vector((0,0,z))
    return min((t.ray_cast(O,-d) for t in _T),key=lambda q:q[3] if q[0] else 9)[0],d
def att(az,z,depth=0.):
    """slide the shoulder to a spot on the body surface, sunk by depth"""
    p,d=surf(az,z); return tuple(p-d*depth-Vector(JO[0]))
def wrap(pts,r,thumb=(0,0,1),cap=1.05):
    P=[]
    for (a,z),q in zip(pts,r): p,d=surf(a,z); P.append(p+d*q)
    ln=sum((b-a).length for a,b in zip(P,P[1:])); rl=sum((Vector(b)-Vector(a)).length for a,b in zip(JO,JO[1:])); print("WRAP",round(ln/rl,2))
    return dict(dirs=[tuple(b-a) for a,b in zip(P,P[1:])],off=tuple(P[0]-Vector(JO[0])),scale=max(.82,min(cap,ln/rl)),thumb=thumb)
UP=[(.88,-.08,.45),(.75,-.1,.66),(.6,-.1,.8),(.5,-.1,.87)]
RAISE=dict(dirs=UP,off=att(88,.385,.075),thumb=INW,scale=1.02)
HUG=wrap([(56,.385),(46,.345),(36,.305),(26,.272),(14,.242)],(-.045,0,.02,.026,.022),(-.35,0,1))
CHIN=wrap([(56,.300),(45,.292),(34,.295),(22,.315),(8,.352)],(-.04,0,.026,.032,.032),(-.2,0,1))
DOWN=dict(dirs=[(0.998,-.04,0.070),(0.978,-.04,-0.208),(0.875,-.04,-0.485),(0.695,-.04,-0.719),(0.454,-.04,-0.891),(0.208,-.04,-0.978)],off=att(88,.385,.11),thumb=(-1,-.2,-.1),scale=1.12)
def hang(az,z,depth=.03,out=.0): return dict(dirs=[(out+.10,-.10,-1),(out+.04,-.05,-1),(out,-.02,-1),(out-.05,.0,-1)],off=att(az,z,depth),thumb=(-.55,-.85,-.1),scale=.88)
POSES={
 "neutral":dict(),
 "happy":dict(leaf=(12,-3),stem=6,tail=10,hL=(-4,4),hR=(-4,4),L=RAISE,R=RAISE,body=dict(up=.06)),
 "wink":dict(leaf=(14,-3),stem=5,hR=(-4,4),R=RAISE,L=dict(dirs=[(.60,0,-.80),(.60,0,-.80),(.62,0,-.78),(.78,0,-.62)],off=att(88,.42,.08),thumb=(-.7,-.3,-.6)),body=dict(roll=-8)),
 "surprised":dict(leaf=(-14,12),stem=-8,tail=18,hL=(-8,8),hR=(-8,8),L=dict(dirs=[(.9,-.1,.35),(.8,-.1,.6),(.72,-.1,.68),(.68,-.1,.72)],off=att(88,.41,.075),thumb=INW,scale=1.02),R=dict(dirs=[(.98,-.1,-.08),(.98,-.1,.05),(.95,-.1,.22),(.88,-.1,.42)],off=att(86,.335,.075),thumb=(-.1,-.3,1),scale=1.02),body=dict(roll=12,up=.05)),
 "curious":dict(leaf=(-8,4),stem=-5,R=CHIN,body=dict(roll=7)),
 "sleepy":dict(leaf=(-50,8),stem=6,tail=0,tailx=-6,tailo=(.12,.03,0),look=dict(look_x=1.4),L=dict(hang(64,.385,.0),scale=.84),R=dict(hang(50,.385,.03,.10),scale=.84),body=dict(yaw=-32,nod=8,roll=5,up=-.02)),
 "angry":dict(leaf=(8,-4),tail=12,L=DOWN,R=DOWN,body=dict(nod=5)),
 "loading":dict(L=HUG,R=HUG,body=dict()),
}
def pose(name):
    p=POSES[name]; bodyp(**p.get("body",{}))
    for s in "LR": arm(s,**p.get(s,{})); hand(s,*p.get("h"+s,(0,0)))
    TX=p.get("tailx",0)
    leafp(*p.get("leaf",(0,0))); bend(CH["stem"][1],(0,1,0),p.get("stem",0)); bend(CH["tail"][1],(1,0,0),.35*p.get("tail",0))
    if TX: bend(CH["tail"][1],(0,0,1),TX)
    for n in CH["tail"][1][:1]: rig.pose.bones[n].scale=(1,p.get("tails",1),1); rig.pose.bones[n].location=rig.data.bones[n].matrix_local.to_3x3().inverted()@Vector(p.get("tailo",(0,0,0)))
def face(name,**k):
    for q in rig.keys():
        if q.startswith(("face_","look_")): rig[q]=0.
    if name!="neutral": rig["face_"+name]=1.
    for a,b in {**POSES[name].get('look',{}),**k}.items(): rig[a]=b
    rig.update_tag()
