"""He floats, and never stands or hops. Nothing pushes him up: he hangs in the air, drifts, and sinks or rises with his mood.
On Mascot_Rig: float_on (1 floats, 0 stands on the ground, as before), float_lift (keyed in each state: 0 his normal height, -1 the ground),
float_still (1 stops the drift, for a hand that rests on a wall).
The Root bone does it, so every gesture keeps its own keys. Runs once; a second run changes nothing.
Run: Blender --factory-startup -b 3d/blender/manguibot.blend -P source/body/float.py"""
import bpy, math

HEIGHT = 0.14  # how far off the ground he is, in his own units (he is 0.95 tall)
rig = bpy.data.objects["Mascot_Rig"]

# state: ({frame: lift}, how much is left of the old hop, of the old squash, of the old tilts)
MOODS = {
    "Happy": ({1: 0, 7: -.18, 22: 1.05, 36: .72, 50: .92, 66: .35, 84: 0}, .15, .4, .8),
    "Excited": ({1: 0, 6: -.22, 17: 1.15, 28: .6, 40: 1.25, 51: .65, 62: .85, 84: 0}, .12, .4, .8),
    "Success": ({1: 0, 8: -.35, 26: 1.35, 42: 1.0, 56: .3, 72: 0}, .1, .45, .6),
    "Surprised": ({1: 0, 4: -.15, 12: 1.15, 20: .88, 38: .95, 54: .15, 64: 0}, .12, .5, 1),
    "Alert": ({1: 0, 4: -.15, 11: .8, 22: .55, 50: .62, 64: .1, 73: 0}, .2, .5, 1),
    "Love": ({1: 0, 10: -.12, 34: .7, 58: .5, 74: .55, 94: 0}, .3, .5, 1),
    "Giggle": ({1: 0, 14: .25, 44: .2, 63: 0}, .55, .6, 1),
    "Dance": ({1: 0, 17: .35, 29: 0, 41: .35, 53: 0, 65: .35, 77: 0, 89: .35, 101: 0, 113: .3}, .35, .45, 1.15),
    "Rock": ({1: 0, 21: .3, 41: .15, 61: .3, 81: .15, 105: 0}, .45, .55, 1),
    "Dizzy": ({1: 0, 14: .3, 28: -.3, 42: .3, 56: -.3, 70: .25, 84: -.15, 98: .05, 108: 0}, .5, .6, 1.2),
    "Error": ({1: 0, 8: -.45, 16: -.15, 24: -.5, 34: -.3, 48: -.42, 70: -.25, 88: .05, 100: 0}, .5, .6, 1),
    "Angry": ({1: 0, 12: -.15, 30: .28, 58: .22, 90: .3, 122: .22, 158: 0}, .4, .55, 1),
    "Sad": ({1: 0, 14: .06, 60: -.62, 89: -.7, 144: -.6, 199: -.7, 258: -.68}, .7, .7, 1),
    "Emo": ({1: 0, 40: -.4, 90: -.45, 150: -.32, 210: -.45, 274: -.4}, .7, .7, 1),
    "Sleepy": ({1: 0, 30: -.1, 70: -.5, 92: -.55, 142: -.38, 192: -.55, 246: -.5}, .7, .8, 1),
    "Lowbattery": ({1: 0, 9: .08, 24: -.3, 32: -.24, 60: -.68, 66: -.42, 84: -.7, 122: -1, 258: -1}, .8, .8, 1),
    "Off": ({1: 0, 6: .1, 14: .04, 34: -1, 170: -1}, .8, .8, 1),
    "On": ({1: -1, 12: -1, 30: .45, 44: -.1, 56: .04, 68: 0}, .3, .6, 1),
    "Offline": ({1: 0, 20: .2, 40: -.15, 62: -.2, 104: .05, 146: -.2, 192: -.1}, .45, .55, 1),
    "Loading": ({1: 0, 28: .15, 58: .05, 90: .25, 122: .05, 158: 0}, .5, .6, 1),
    "Thinking": ({1: 0, 40: .2, 81: .1, 136: .28, 191: .1, 250: 0}, .5, .6, 1),
    "Curious": ({1: 0, 22: .32, 56: .28, 80: 0}, .4, .6, 1),
    "Beg": ({1: 0, 20: -.3, 70: -.25, 103: 0}, .5, .6, 1),
    "Wave": ({1: 0, 5: -.1, 16: .35, 40: .25, 56: 0}, .25, .5, 1),
    "Bye": ({1: 0, 6: -.1, 24: .35, 66: .3, 91: 0}, .3, .5, 1),
    "Highfive": ({1: 0, 6: -.15, 13: .35, 26: .2, 56: 0}, .3, .5, 1),
    "Highfive_L": ({1: 0, 6: -.15, 13: .35, 26: .2, 56: 0}, .3, .5, 1),
    "Clap": ({1: 0, 14: .3, 70: .25, 95: 0}, .4, .5, 1),
    "Thanks": ({1: 0, 14: .1, 36: -.3, 58: -.2, 84: 0}, .4, .6, 1),
    "Salute": ({1: 0, 6: -.1, 16: .25, 58: .2, 81: 0}, .3, .5, 1),
    "Shrug": ({1: 0, 14: .3, 36: .24, 66: 0}, .4, .5, 1),
    "Thumbsup": ({1: 0, 6: -.1, 18: .35, 54: .28, 76: 0}, .3, .5, 1),
    "Thumbsdown": ({1: 0, 20: -.28, 54: -.24, 76: 0}, .4, .6, 1),
    "Wink": ({1: 0, 5: -.1, 16: .25, 36: .2, 52: 0}, .3, .5, 1),
    "Sixseven": ({1: 0, 16: .2, 90: .2, 105: 0}, .5, .6, 1),
    "Presentright": ({1: 0, 284: 0}, .5, .7, 1), "Presentleft": ({1: 0, 284: 0}, .5, .7, 1),
}
WIDER = {"Dance": 1.7, "Dizzy": 1.9}  # side to side
SWAY = {"Excited": {1: 0, 17: .06, 28: 0, 40: -.06, 51: 0, 62: .03, 84: 0}}
TURN = {"Success": {1: 0, 8: -.3, 34: math.tau + .14, 44: math.tau - .04, 54: math.tau, 72: math.tau}}  # one happy turn


def bag(action):
    return next(b for layer in action.layers for strip in layer.strips for b in strip.channelbags)


def write(curves, path, index, rows):
    old = curves.find(path, index=index)
    if old:
        curves.remove(old)
    c = curves.new(path, index=index)
    c.keyframe_points.add(len(rows))
    for k, (frame, v) in zip(c.keyframe_points, sorted(rows.items())):
        k.co = (frame, v)
        k.interpolation = "BEZIER"
        k.handle_left_type = k.handle_right_type = "AUTO_CLAMPED"
    c.update()


for name, value, low, high, text in (("float_on", 1.0, 0.0, 1.0, "1 he floats, 0 he stands on the ground"), ("float_lift", 0.0, -1.0, 3.0, "0 his normal height, -1 the ground, above 0 higher"), ("float_still", 0.0, 0.0, 1.0, "1 stops the drift")):
    rig[name] = value
    rig.id_properties_ui(name).update(min=low, max=high, soft_min=low, soft_max=high, default=value, description=text)

for name, (lift, hop, squash, tilt) in MOODS.items():
    action = bpy.data.actions[f"State_{name}"]
    if action.get("floats"):
        continue
    curves = bag(action).fcurves
    for path, index, rest, much in [('location', 1, 0, hop), ('location', 0, 0, WIDER.get(name, 1))] + [('scale', i, 1, squash) for i in range(3)] + [('rotation_euler', i, 0, tilt) for i in range(3)]:
        c = curves.find(f'pose.bones["Body"].{path}', index=index)
        for k in c.keyframe_points if c else ():
            for at in ("co", "handle_left", "handle_right"):
                p = getattr(k, at)
                p[1] = rest + (p[1] - rest) * much
        if c:
            c.update()
    write(curves, '["float_lift"]', 0, lift)
    if name in SWAY:
        write(curves, 'pose.bones["Body"].location', 0, SWAY[name])
    if name in TURN:
        write(curves, 'pose.bones["Body"].rotation_euler', 1, TURN[name])
    action["floats"] = True
for action in bpy.data.actions:
    if action.name.startswith("Pose_") and not bag(action).fcurves.find('["float_lift"]'):
        write(bag(action).fcurves, '["float_lift"]', 0, {1: 0})
    present = action.name.startswith("State_Present")
    write(bag(action).fcurves, '["float_still"]', 0, {1: 0, 24: 1, 250: 1, 284: 0} if present else {1: 0})

# the drift: a slow figure of eight, up and down in 3.4 seconds and across in 6.8, with a slight roll that comes late
root = rig.pose.bones["Root"]
root.rotation_mode = "XYZ"
fps = bpy.context.scene.render.fps
wave = lambda seconds, late=0: f"sin({math.tau / seconds / fps:.6f}*frame-{late})"
drift = "min(1,max(0,on*(1+lift)))*(1-still)"
for path, index, text in (
    ("location", 2, f"{HEIGHT}*on*(1+lift)+{drift}*(0.022*{wave(3.4)}+0.004*{wave(2.1, 1)})"),
    ("location", 0, f"{drift}*0.012*{wave(6.8, .4)}"), ("location", 1, f"{drift}*0.008*{wave(5.3, 1.1)}"),
    ("rotation_euler", 1, f"{drift}*0.02*{wave(6.8, 1.1)}"), ("rotation_euler", 0, f"{drift}*0.014*{wave(3.4, .9)}")):
    root.driver_remove(path, index)
    d = root.driver_add(path, index).driver
    for v, prop in (("on", "float_on"), ("lift", "float_lift"), ("still", "float_still")):
        x = d.variables.new()
        x.name, x.type = v, "SINGLE_PROP"
        x.targets[0].id, x.targets[0].data_path = rig, f'["{prop}"]'
    d.expression = text

bpy.context.preferences.filepaths.save_version = 0
rig.animation_data.action = bpy.data.actions["State_Happy"]
bpy.context.scene.frame_set(1)
bpy.ops.wm.save_mainfile()
print("FLOATS", len(MOODS), "states")
