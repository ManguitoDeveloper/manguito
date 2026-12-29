import bpy, numpy as np
from mathutils import Vector, Matrix
def sleepy_leaf(dirs, facing, lift, stem):
    """Pose_sleepy: hang the leaf forward from beside the stem. Directions are as seen by the front camera: x right, y away, z up."""
    rig=bpy.data.objects["Mascot_Rig"]; act=bpy.data.actions["Pose_sleepy"]; rig.animation_data.action=act
    sc=bpy.context.scene; sc.frame_set(1); bpy.context.view_layer.update()
    inv=rig.matrix_world.inverted(); r3=inv.to_3x3()
    names=["Leaf_Base","Leaf_Mid","Leaf_Tip"]; pb=rig.pose.bones
    rest_dir=(rig.data.bones["Leaf_Base"].tail_local-rig.data.bones["Leaf_Base"].head_local).normalized()
    leaf=bpy.data.objects["Mascot_Leaf"]; co=np.array([rig.matrix_world.inverted()@leaf.matrix_world@v.co for v in leaf.data.vertices])
    front=Vector(np.linalg.svd(co-co.mean(0),full_matrices=False)[2][2]); front*=-1 if front.y>0 else 1
    front=(front-rest_dir*front.dot(rest_dir)).normalized(); print("B leaf faces",[round(x,2) for x in front])
    def frame(d,n):
        d=d.normalized(); n=(n-d*n.dot(d)).normalized(); return Matrix((d,n,d.cross(n))).transposed()
    def place(name,turn,head):
        rest=rig.data.bones[name].matrix_local.to_3x3(); pb[name].matrix=Matrix.Translation(head)@(turn@rest).to_4x4(); bpy.context.view_layer.update()
        pb[name].scale=(1,1,1); bpy.context.view_layer.update()
    for k,n in enumerate(names):
        head=pb[n].head.copy()+(r3@Vector(lift) if k==0 else Vector())
        place(n,frame(r3@Vector(dirs[k]),r3@Vector(facing))@frame(rest_dir,front).inverted(),head)
    for k,n in enumerate(["Stem_Base","Stem_Tip"]):
        b=rig.data.bones[n]; cur=(b.tail_local-b.head_local).normalized(); place(n,cur.rotation_difference((r3@Vector(stem[k])).normalized()).to_matrix(),pb[n].head.copy())
    frames=sorted({1,*[int(v) for v in act.frame_range]})
    for n in names+["Stem_Base","Stem_Tip"]:
        for f in frames:
            pb[n].keyframe_insert("rotation_quaternion",frame=f); 
            if n=="Leaf_Base": pb[n].keyframe_insert("location",frame=f)
    # the other actions never set the leaf's position, so pin it or sleepy's offset stays on when switching
    for other in bpy.data.actions:
        if other is act or not other.name.startswith(("Pose_","State_")): continue
        rig.animation_data.action=other; pb["Leaf_Base"].location=(0,0,0)
        pb["Leaf_Base"].keyframe_insert("location",frame=int(other.frame_range[0]))
# last step, run on the saved file: exec sleepy_leaf.py, then
# sleepy_leaf([(-1,-.15,-.2),(-.93,-.25,-.4),(-.82,-.35,-.6)],(-.15,-.8,.6),(-.02,-.02,.12),[(.18,0,1),(.42,-.05,.9)])
