"""Exports the mascot for three.js. Never saves the .blend.
Run: Blender --factory-startup -b 3d/blender/manguibot.blend -P source/body/export_web.py -- demo/assets 3d/glb/manguibot.glb"""
import bpy,sys,json,re,math,os
import numpy as np
out,model=map(os.path.abspath,sys.argv[sys.argv.index("--")+1:]); rig=bpy.data.objects["Mascot_Rig"]; sc=bpy.context.scene
LV={"Mascot_Hoodie_Shell":1,"Mascot_Arm_L":2,"Mascot_Arm_R":2,"Mascot_Screen_Core":1,"Mascot_Leaf":1,"Mascot_Stem":1}
acts=[a for a in bpy.data.actions if a.name.startswith(("Pose_","State_"))]
loose=[a.name for a in acts if a.name.startswith("State_") and not a.get("floats")]
if loose: sys.exit(f"STOPPED: {', '.join(loose)} lost the float and the soft bounce. Run source/body/float.py on the .blend, then export again.")
for d in list(rig.animation_data.drivers): rig.animation_data.drivers.remove(d) # the web floats him itself, in one drift that never restarts
face=[k for k in rig.keys() if k.startswith(("face_","look_","hand_"))]+["float_lift","float_still"]; clips={}
for a in acts:
    rig.animation_data.action=None
    for k in face: rig[k]=0.0
    rig.animation_data.action=a; f0,f1=(1,int(a.frame_range[1])) if a.name.startswith("State_") else (1,1); tr={}
    for f in range(f0,f1+1):
        sc.frame_set(f)
        for k in face: tr.setdefault(k,[]).append(round(float(rig[k]),4))
    clips[a.name]={k:v for k,v in tr.items() if any(abs(x)>1e-4 for x in v)}
par={}
for d in bpy.data.materials["Mat_Mascot_Visor_Lids"].node_tree.animation_data.drivers:
    m=re.match(r'nodes\["([LR])_(\w+)"\]',d.data_path)
    if m:
        v={x.name:x.targets[0].data_path[2:-2] for x in d.driver.variables}; base,rest=d.driver.expression.split("+(",1)
        par[m[1]+"_"+m[2]]={"base":float(base),"add":{v[n]:float(c) for c,n in re.findall(r"([+-][\d.]+)\*(\w)",rest.split(")/")[0])}}
        shape=sorted(set(v.values()))
nt=bpy.data.materials["Mat_Mascot_Visor_Lids"].node_tree.nodes; val=lambda n:round(nt[n].outputs[0].default_value,4)
for s in "LR":
    for k in ("bA",):
        par.setdefault(f"{s}_{k}",{"base":val(f"{s}_{k}"),"add":{}})
json.dump({"fps":sc.render.fps,"size":rig["expression_size"],"glow":{"tight":val("GLOW_TIGHTNESS"),"bright":val("GLOW_BRIGHTNESS"),"halo":val("GLOW_HALO"),"off":val("LED_OFF_BRIGHTNESS")},"loops":{a.name:list(a["loop"]) for a in acts if "loop" in a},"shape":shape,"eye":par,"clips":clips},open(out+"/face.json","w"),separators=(",",":"))
rig.animation_data.action=None
for b in rig.pose.bones: b.matrix_basis.identity()
sc.frame_set(1); bpy.context.view_layer.update()
def ramp(f,P,C): return np.stack([np.interp(f,P,[c[i] for c in C]) for i in range(3)],1)
def cr(m): e=next(n for n in bpy.data.materials[m].node_tree.nodes if n.type=="VALTORGB").color_ramp.elements; return [x.position for x in e],[tuple(x.color)[:3] for x in e]
for n,l in LV.items():
    o=bpy.data.objects[n]
    for m in o.modifiers:
        if m.type=="SUBSURF": m.levels=m.render_levels=l
        if m.type=="ARMATURE": m.show_viewport=m.show_render=False
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); tot=0
new={n:bpy.data.meshes.new_from_object(bpy.data.objects[n].evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg) for n in LV}
def shapes(n,*props):
    """the hand shapes as morph targets, after smoothing"""
    o=bpy.data.objects[n]; out=[]
    for p in props:
        for q in props: rig[q]=float(q==p)
        rig.update_tag(); sc.frame_set(1); bpy.context.view_layer.update(); e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); c=np.empty(len(e.data.vertices)*3); e.data.vertices.foreach_get("co",c); out.append((p,c))
    for q in props: rig[q]=0.
    return out
morphs={"Mascot_Arm_R":shapes("Mascot_Arm_R","hand_curl","hand_tuck","hand_grip")}
for n,me in new.items():
    o=bpy.data.objects[n]; mat=o.material_slots[0].material.name; o.modifiers.clear(); o.data=me; m=o.modifiers.new("Armature","ARMATURE"); m.object=rig; c=len(me.vertices); tot+=c
    if "Visor" not in mat:
        co=np.empty(c*3); me.vertices.foreach_get("co",co); co=co.reshape(-1,3)@np.array(o.matrix_world.to_3x3()).T+np.array(o.matrix_world.translation)
        if mat=="Mat_Mascot_Orange":
            rp=np.empty(c*3); me.attributes["rest_pos"].data.foreach_get("vector",rp); t=(rp.reshape(-1,3)@np.array([-.32,-.10,1.])+.10)/1.12; t=np.clip(t,0,1); t=t*t*(3-2*t)
        else: t=np.clip((co[:,2]-.99)/.29,0,1)
        col=np.ones((c,4)); col[:,:3]=ramp(t,*cr(mat)); a=me.color_attributes.new("Col","FLOAT_COLOR","POINT"); a.data.foreach_set("color",col.ravel()); me.color_attributes.active_color=a
    if n in morphs:
        o.shape_key_add(name="Basis",from_mix=False)
        for p,co in morphs[n]: o.shape_key_add(name=p,from_mix=False).data.foreach_set("co",co)
        print("WEB",n,"morph sizes",[round(float(np.abs(co-np.array([x for v in me.vertices for x in v.co])).max()),3) for p,co in morphs[n]])
    print("WEB",n,"verts",c,"max weights",max(len([g for g in v.groups if g.weight>1e-4]) for v in me.vertices))
for o in list(bpy.data.objects):
    if o.name not in LV and o!=rig: bpy.data.objects.remove(o)
for a in list(bpy.data.actions):
    if a not in acts: bpy.data.actions.remove(a)
for m in bpy.data.materials:
    if m.node_tree:
        for x in [x for x in m.node_tree.nodes if x.type=="TEX_IMAGE"]: x.image=x.image
S={n:np.array(bpy.data.images[n].pixels[:],dtype=np.float32).reshape(512,512,4) for n in ("FaceShapes_2","FaceShapes_4","FaceShapes_5","FaceShapes_6")}
def png(name,arr,mode):
    h,w=arr.shape[:2]; i=bpy.data.images.new(name,w,h,alpha=False); i.colorspace_settings.name="Non-Color"; px=np.ones((h,w,4),np.float32); px[...,:3]=arr; i.pixels.foreach_set(px.ravel()); i.filepath_raw=f"{out}/{name}.png"; i.file_format="PNG"; i.save()
enc=lambda d:np.clip((d+.1)/.4,0,1)
png("symbols_a",enc(np.stack([S["FaceShapes_2"][...,1],S["FaceShapes_4"][...,0],S["FaceShapes_4"][...,1]],-1)),"RGB")
png("symbols_b",enc(np.stack([S["FaceShapes_5"][...,1],S["FaceShapes_5"][...,2],S["FaceShapes_6"][...,0]],-1)),"RGB")
g=np.array(bpy.data.images["LEDGrid_56"].pixels[:],dtype=np.float32).reshape(2048,2048,4)[...,0]; g=g.reshape(1024,2,1024,2).mean((1,3)); png("led",np.repeat(g[...,None],3,2),"L")
# reflections: only what shiny rays see of the world
w=sc.world.node_tree; bg=w.nodes["Background.001"]; ou=next(n for n in w.nodes if n.type=="OUTPUT_WORLD"); w.links.new(bg.outputs[0],ou.inputs[0])
cam=bpy.data.cameras.new("pano"); co=bpy.data.objects.new("pano",cam); sc.collection.objects.link(co); co.rotation_euler=(math.pi/2,0,0); sc.camera=co; cam.type="PANO"
sc.render.engine="CYCLES"; cam.panorama_type="EQUIRECTANGULAR"; sc.cycles.samples=4; sc.cycles.use_denoising=False; sc.render.resolution_x,sc.render.resolution_y=2048,1024; sc.render.resolution_percentage=100
for n in LV: bpy.data.objects[n].hide_render=True
sc.render.image_settings.file_format="HDR"; sc.render.filepath=out+"/reflections.hdr"; bpy.ops.render.render(write_still=True)
for n in LV: bpy.data.objects[n].hide_render=False
bpy.data.objects.remove(co); bpy.ops.object.select_all(action="DESELECT")
for o in bpy.data.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=model,export_format="GLB",use_selection=True,export_animations=True,export_animation_mode="ACTIONS",export_force_sampling=True,export_optimize_animation_size=True,export_materials="PLACEHOLDER",export_vertex_color="ACTIVE",export_active_vertex_color_when_no_material=True,export_yup=True,export_skins=True,export_morph=True,export_morph_normal=True,export_morph_animation=False,export_image_format="NONE",export_extras=False)
print("WEB total verts",tot,"clips",list(clips),"eye",len(par))
