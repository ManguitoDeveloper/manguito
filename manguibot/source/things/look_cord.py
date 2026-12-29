"""Renders the handle on its cord. Run from manguibot/source/things/: Blender -b ../../3d/blender/pull-cord.blend -P look_cord.py"""
import bpy, math, os
s = bpy.context.scene
bpy.ops.mesh.primitive_cylinder_add(radius=0.0095, depth=0.6, location=(0, 0, 0.3))
m = bpy.data.materials.new("c"); next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs[0].default_value = (0.91, 0.16, 0.003, 1); bpy.context.object.data.materials.append(m)
s.world = bpy.data.worlds.new("w"); s.world.use_nodes = True
bg = next(n for n in s.world.node_tree.nodes if n.type == "BACKGROUND"); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 0.7
for at, size, power in (((-2, -3, 3), 1.6, 160), ((3, -2, 1.5), 0.7, 60)):
    l = bpy.data.lights.new("l", "AREA"); l.size, l.energy = size, power
    o = bpy.data.objects.new("l", l); s.collection.objects.link(o); o.location = at
    o.rotation_euler = (-o.location).to_track_quat("-Z", "Y").to_euler()
c = bpy.data.cameras.new("c"); c.lens = 70; o = bpy.data.objects.new("c", c); s.collection.objects.link(o)
o.location = (0, -1.1, -0.06); o.rotation_euler = (math.radians(90), 0, 0); s.camera = o
s.render.engine = "CYCLES"; s.cycles.samples = 48; s.cycles.use_denoising = True
s.render.resolution_x, s.render.resolution_y = 750, 750
s.view_settings.view_transform = "Standard"
s.render.use_stamp_filename = False; s.render.filepath = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "work", "cord.png")
bpy.ops.render.render(write_still=True)
