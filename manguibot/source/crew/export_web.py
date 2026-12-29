"""The manguito for the page, light enough for a whole crew: his body, his face, his leaves and two arms that change between a few poses. Never saves the .blend.
Run: Blender --factory-startup -b manguibot/3d/blender/green-manguito.blend -P manguibot/source/crew/export_web.py, then node manguibot/source/shrink.mjs manguibot/3d/glb/green-manguito.glb"""
import bpy, os
import numpy as np
from mathutils import Matrix
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); rig = bpy.data.objects["Manguito_Rig"]; s = bpy.context.scene
POSES = {"salute": ("State_Salute", 40), "cheer": ("State_Happy", 35), "wide": ("State_Excited", 30)}
for d in list(rig.animation_data.drivers): rig.animation_data.drivers.remove(d)
parts = {k: bpy.data.objects[f"Manguito_{n}"] for k, n in dict(Body="Hoodie_Shell", Face="Screen_Core", Leaf="Leaf", Leaf_2="Leaf_2", Stem="Stem", Arm_L="Arm_L", Arm_R="Arm_R").items()}
for o in parts.values():
    for m in o.modifiers:
        if m.type == "SUBSURF": m.levels = m.render_levels = 0 if o is parts["Body"] else 1
def pose(action, frame):
    rig.animation_data.action = bpy.data.actions[action] if action else None
    if not action:
        for b in rig.pose.bones: b.matrix_basis.identity()
    s.frame_set(frame); bpy.context.view_layer.update(); return rig.pose.bones["Body"].matrix @ rig.data.bones["Body"].matrix_local.inverted()
def shape(o, body, sharp=False):
    """his points as they are in this pose, as if his body had not moved"""
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = bpy.data.meshes.new_from_object(e, preserve_all_data_layers=True, depsgraph=bpy.context.evaluated_depsgraph_get()); me.transform(body.inverted() @ o.matrix_world); return me
rest = pose("Pose_neutral", 1); made = {k: shape(o, rest) for k, o in parts.items()}
moved = {p: {k: np.array([v.co[:] for v in shape(parts[k], pose(*at)).vertices]) for k in ("Arm_L", "Arm_R")} for p, at in POSES.items()}
def ramp(name):
    e = next(n for n in bpy.data.materials[name].node_tree.nodes if n.type == "VALTORGB").color_ramp.elements; return [x.position for x in e], [tuple(x.color)[:3] for x in e]
P, C = ramp("Mat_Manguito_Green")
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
out = []
for k, me in made.items():
    n = len(me.vertices); co = np.array([v.co[:] for v in me.vertices]); col = np.ones((n, 4))
    if k in ("Body", "Arm_L", "Arm_R"):
        rp = np.empty(n * 3); me.attributes["rest_pos"].data.foreach_get("vector", rp); t = np.clip((rp.reshape(-1, 3) @ np.array([-.32, -.10, 1.]) + .10) / 1.12, 0, 1); t = t * t * (3 - 2 * t); col[:, :3] = np.stack([np.interp(t, P, [c[i] for c in C]) for i in range(3)], 1)
    elif k == "Stem": col[:, :3] = (.055, .20, .006)
    elif k != "Face": z = np.clip((co[:, 2] - co[:, 2].min()) / np.ptp(co[:, 2]), 0, 1)[:, None]; col[:, :3] = np.array((.05, .22, .006)) * (1 - z) + np.array((.17, .46, .02)) * z
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    a = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", col.ravel()); me.color_attributes.active_color = a; me.materials.clear()
    if k != "Face":
        while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    o = bpy.data.objects.new(k, me); s.collection.objects.link(o); out.append(o)
    if k in ("Arm_L", "Arm_R"):
        o.shape_key_add(name="Basis", from_mix=False)
        for p in POSES: o.shape_key_add(name=p, from_mix=False).data.foreach_set("co", moved[p][k].ravel())
bpy.ops.object.select_all(action="DESELECT")
for o in out[2:5]: o.select_set(True)
bpy.context.view_layer.objects.active = out[2]; bpy.ops.object.join(); bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=f"{HERE}/../3d/glb/green-manguito.glb", export_format="GLB", use_selection=True, export_animations=False, export_materials="PLACEHOLDER", export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True, export_yup=True, export_morph=True, export_morph_normal=True)
print("WEB", {o.name: len(o.data.vertices) for o in bpy.data.objects})
