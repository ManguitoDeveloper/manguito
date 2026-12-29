"""One more shape for the right hand: Grip. The fingers go around a bar that crosses his palm and the thumb closes over it from the other side.
Driven by rig["hand_grip"]. The bar lies at BAR (how far along the hand, how far towards the thumb) and is RADIUS thick. Run it again to change it.
Run: Blender --factory-startup -b 3d/blender/manguibot.blend -P source/body/grip_shape.py"""
import bpy, math
from mathutils import Vector as V
BAR, RADIUS = (-.222, .074), .033
U, S = V((.5, -.866, 0)), V((.866, .5, 0))  # towards the thumb, and along the bar
# (first vertex, degrees around the bar, away from its middle, half as thick, half as wide)
FINGERS = [(64, 14, .078, .046, .064), (72, 48, .076, .043, .063), (80, 88, .073, .039, .059), (88, 130, .069, .034, .050), (96, 152, .067, .015, .021)]
# (first vertex, along the hand, towards the thumb, the way it points there, size)
THUMB = [(104, -.196, .060, 98, 1.0), (110, -.183, .106, 72, 1.0), (116, -.196, .134, 30, 1.0)]
rig = bpy.data.objects["Mascot_Rig"]; o = bpy.data.objects["Mascot_Arm_R"]; keys = o.data.shape_keys
old = keys.key_blocks.get("Grip")
if old: old.driver_remove("value"); o.shape_key_remove(old)
grip = o.shape_key_add(name="Grip", from_mix=False); base = keys.key_blocks["Basis"].data; co = [p.co.copy() for p in base]
mid = lambda a, n: sum((co[i] for i in range(a, a + n)), V()) / n
place = lambda z, u: U * u + V((0, 0, z))
for a, deg, far, thick, wide in FINGERS:
    t, m = math.radians(deg), mid(a, 8); out = place(-math.sin(t), -math.cos(t)); c = place(*BAR) + out * far
    for i in range(a, a + 8):
        d = (co[i] - m); d.z = 0; d.normalize(); grip.data[i].co = c + S * d.dot(S) * wide - out * d.dot(U) * thick
axis = (mid(116, 6) - mid(104, 6)).normalized()
for a, z, u, deg, size in THUMB:
    t, m = math.radians(deg), mid(a, 6); q = axis.rotation_difference(place(-math.cos(t), math.sin(t)))
    for i in range(a, a + 6): grip.data[i].co = place(z, u) + q @ ((co[i] - m) * size)
rig["hand_grip"] = 0.; grip.slider_max = 1.
d = grip.driver_add("value").driver; d.type = "SCRIPTED"; v = d.variables.new(); v.name = "k"; v.targets[0].id = rig; v.targets[0].data_path = '["hand_grip"]'; d.expression = "k"
o.active_shape_key_index = 0; o.data.update_tag()
bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_mainfile(); print("GRIP saved")
