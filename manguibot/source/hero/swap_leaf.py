"""Puts the mascot's stem and leaf on the original D. Also gives the D the colours in palette.json. Nothing else in the logo file is touched, and the mascot file is only read.
Run from manguibot/source/hero/: Blender --factory-startup -b ../../3d/blender/manguibot.blend -P swap_leaf.py"""
import bpy,json,os,tempfile
import numpy as np
from mathutils import Vector,Matrix
UNIT=.95/328; CENTRE=(472-256)*UNIT          # one unit of the hero's 512 drawing, in the mascot's size
FOOT=((230-256)*UNIT,(472-139.7)*UNIT)       # where the logo's own stem stands
here=os.path.dirname(os.path.abspath(__file__)); web=here+"/assets"; tmp=tempfile.mkdtemp()+"/leaf.blend"
rig=bpy.data.objects["Mascot_Rig"]; rig.animation_data_clear()
for b in rig.pose.bones: b.matrix_basis.identity()
NAMES=("Mascot_Leaf","Mascot_Stem")
for n in NAMES:
    for m in bpy.data.objects[n].modifiers:
        if m.type=="SUBSURF": m.levels=m.render_levels=1
        if m.type=="ARMATURE": m.show_viewport=False
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
new={n:bpy.data.meshes.new_from_object(bpy.data.objects[n].evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg) for n in NAMES}
for n,me in new.items(): me.transform(bpy.data.objects[n].matrix_world)   # into the scene's own space
def points(me): c=np.empty(len(me.vertices)*3); me.vertices.foreach_get("co",c); return c.reshape(-1,3)
S=points(new["Mascot_Stem"]); low=S[:,2].min(); f=S[S[:,2]<low+.012,0]; MOVE=Vector((FOOT[0]-(f.min()+f.max())/2,0,FOOT[1]-low)); flat={"move":list(MOVE)}
for n,me in new.items():
    o=bpy.data.objects[n]; e=next(x for x in o.material_slots[0].material.node_tree.nodes if x.type=="VALTORGB").color_ramp.elements; co=points(me); c=len(co)
    t=np.clip((co[:,2]-.99)/.29,0,1); col=np.ones((c,4)); col[:,:3]=np.array(e[0].color[:3])+(np.array(e[1].color[:3])-np.array(e[0].color[:3]))*t[:,None]
    a=me.color_attributes.new("Col","FLOAT_COLOR","POINT"); a.data.foreach_set("color",col.ravel()); me.color_attributes.active_color=a
    me.transform(Matrix.Translation(MOVE)); co=points(me); o.modifiers.clear(); o.data=me; o.matrix_world=Matrix(); o.modifiers.new("Armature","ARMATURE").object=rig
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    me.calc_loop_triangles(); T=np.array([t.vertices[:] for t in me.loop_triangles]); P=co[:,[0,2]][T]; L=[]; Rr=[]
    for z in np.linspace(co[:,2].min()+1e-4,co[:,2].max()-1e-4,60):
        xs=[]
        for i in range(3):
            p,q=P[:,i],P[:,(i+1)%3]; hit=(p[:,1]-z)*(q[:,1]-z)<0; s=(z-p[hit,1])/(q[hit,1]-p[hit,1]); xs.append(p[hit,0]+s*(q[hit,0]-p[hit,0]))
        xs=np.concatenate(xs); L.append((xs.min(),z)); Rr.append((xs.max(),z))
    flat[n]="M"+"L".join(f"{256+x/UNIT:.1f} {472-z/UNIT:.1f}" for x,z in L+Rr[::-1])+"Z"; flat[n+"_ramp"]=[list(x.color)[:3] for x in e]
flat["y"]=[472-(v+MOVE.z)/UNIT for v in (.99,1.28)]
json.dump(flat,open(web+"/leaf.json","w")); bpy.data.libraries.write(tmp,set(new.values()),fake_user=True)
bpy.context.view_layer.objects.active=rig; rig.hide_set(False); bpy.ops.object.mode_set(mode="EDIT")
for b,h,t in [(b,b.head.copy(),b.tail.copy()) for b in rig.data.edit_bones if b.name.startswith(("Stem","Leaf"))]: b.head=h+MOVE; b.tail=t+MOVE
for b in [b for b in rig.data.edit_bones if not b.name.startswith(("Root","Body","Stem","Leaf"))]: rig.data.edit_bones.remove(b)
bpy.ops.object.mode_set(mode="OBJECT")
for o in list(bpy.data.objects):
    if o.name not in NAMES and o!=rig: bpy.data.objects.remove(o)
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
bpy.ops.object.select_all(action="SELECT"); names={n:me.name for n,me in new.items()}
bpy.ops.export_scene.gltf(filepath=here+"/../../3d/glb/logo-leaf.glb",export_format="GLB",use_selection=True,export_animations=False,export_materials="PLACEHOLDER",export_vertex_color="ACTIVE",export_skins=True)

bpy.ops.wm.open_mainfile(filepath=here+"/../../3d/blender/logo-d-first.blend")
with bpy.data.libraries.load(tmp) as (src,dst): dst.meshes=list(src.meshes)
for own,his in (("Leaf","Mascot_Leaf"),("Stem","Mascot_Stem")):
    o=bpy.data.objects[own]; me=bpy.data.meshes[names[his]]; origin=Vector({"Leaf":(-.4,0,1.3),"Stem":(-.26,0,1.165)}[own])
    me.transform(Matrix.Translation(-origin)@Matrix.Scale(1/(UNIT*100),4)@Matrix.Translation((0,0,-CENTRE))); o.data=me; m=me.materials[0]; N=m.node_tree.nodes; b=next(x for x in N if x.type=="BSDF_PRINCIPLED"); at=N.new("ShaderNodeAttribute"); at.attribute_name="Col"; m.node_tree.links.new(at.outputs["Color"],b.inputs["Base Color"])
    me.polygons.foreach_set("use_smooth",[True]*len(me.polygons)); print("SWAP",own,len(me.vertices),[round(v,3) for v in o.dimensions],"move",[round(v,3) for v in MOVE])
# the letter's own texture, painted again by the original script with Mangui's colours
pal=json.load(open(here+"/../../../brand/logo/palette.json")); code=open(here+"/original/build_portfolio_d.py").read().split('if __name__')[0]
for old,c in zip(("#FFEF63","#FBC234","#F5A122","#F3911E","#EC791B","#E56219"),pal["upper"]+pal["lower"]): code=code.replace(old,c)
g={"__name__":"paint","__file__":tmp}; exec(compile(code,"paint","exec"),g); g["OUT_DIR"]=os.path.dirname(tmp)
t=next(x for x in bpy.data.objects["D_Body"].data.materials[0].node_tree.nodes if x.type=="TEX_IMAGE"); was=t.image; t.image=g["generate_d_texture"](was.size[0]); t.image.pack(); print("SWAP colours",was.size[:],"->",t.image.size[:],t.image.packed_file is not None)
bpy.data.orphans_purge(do_recursive=True); bpy.ops.wm.save_as_mainfile(filepath=here+"/../../3d/blender/logo-d.blend")
