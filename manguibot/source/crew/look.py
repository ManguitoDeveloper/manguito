"""Pictures of him. Never saves. Run: Blender -b manguibot/3d/blender/green-manguito.blend -P manguibot/source/crew/look.py -- out_folder px State_Salute:30 Pose_neutral:1@35 ..."""
import bpy, math, sys
out, px, *what = sys.argv[sys.argv.index("--") + 1:]; s = bpy.context.scene; r = s.render; r.resolution_x = r.resolution_y = int(px); r.resolution_percentage = 100; r.image_settings.file_format = "PNG"
rig = bpy.data.objects["Manguito_Rig"]; cam = bpy.data.objects.new("look", bpy.data.cameras.new("look")); s.collection.objects.link(cam); s.camera = cam; cam.data.angle = 2 * math.atan(.42)
for w in what:
    w, _, turn = w.partition("@"); name, frame = w.split(":"); a = math.radians(float(turn or 0)); rig.animation_data.action = bpy.data.actions[name]; s.frame_set(int(frame))
    cam.location = (2.1 * math.sin(a), -2.1 * math.cos(a), .62); cam.rotation_euler = (math.radians(87), 0, a); r.filepath = f"{out}/{name}-{frame}-{turn or 0}.png"; bpy.ops.render.render(write_still=True)
