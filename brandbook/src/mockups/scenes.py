"""Builds manguibot/3d/blender/mockups.blend: three scenes that wear the real cards, papers and patterns as textures, and photographs them into ../../mockups/. The other pictures there are not made here.
Run: blender -b --python src/mockups/scenes.py -- [papers,cards,pens-patterns] [part of full size, 0.4 for a test]
The textures come from `node pieces.mjs papers cards patterns`. One unit is 10 cm."""
import bpy, math, os, sys, random
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); BOOK = os.path.join(HERE, "..", ".."); args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ONLY = args[0].split(",") if args else ["papers", "cards", "pens-patterns"]; PART = float(args[1]) if len(args) > 1 else 1
bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(4)
def lin(h): return tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 3294.6 for i in (1, 3, 5)) + (1,)
SAVED = {}
def paint(name, color=None, image=None, rough=.55, how="Generated", weave=0, clear=False):
    key = (name, color, image)
    if key in SAVED: return SAVED[key]
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = rough; b.inputs["Specular IOR Level"].default_value = .3
    if color: b.inputs["Base Color"].default_value = lin(color)
    if image:
        i = t.nodes.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(os.path.join(BOOK, image), check_existing=True); i.extension = "EXTEND"; c = t.nodes.new("ShaderNodeTexCoord"); t.links.new(c.outputs[how], i.inputs["Vector"]); t.links.new(i.outputs["Color"], b.inputs["Base Color"])
        if clear: t.links.new(i.outputs["Alpha"], b.inputs["Alpha"])
    if weave:
        w = t.nodes.new("ShaderNodeTexNoise"); w.inputs["Scale"].default_value = weave; bump = t.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = .12; t.links.new(w.outputs["Fac"], bump.inputs["Height"]); t.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    SAVED[key] = m; return m
def put(sc, name, verts, faces, mat, uv=None, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(mat)
    if uv:
        layer = me.uv_layers.new(name="UVMap")
        for l in me.loops: layer.data[l.index].uv = uv[l.vertex_index]
    if smooth: me.shade_smooth()
    return o
def slab(sc, name, w, h, thick, mat, at, turn=0, round_=0, edge=None):
    """A flat thing: paper, card, book, phone. Its picture fills the top."""
    pts = []
    if round_:
        for cx, cy, a in ((w / 2 - round_, h / 2 - round_, 0), (-w / 2 + round_, h / 2 - round_, 90), (-w / 2 + round_, -h / 2 + round_, 180), (w / 2 - round_, -h / 2 + round_, 270)): pts += [(cx + round_ * math.cos(math.radians(a + k * 9)), cy + round_ * math.sin(math.radians(a + k * 9))) for k in range(11)]
    else: pts = [(w / 2, h / 2), (-w / 2, h / 2), (-w / 2, -h / 2), (w / 2, -h / 2)]
    n = len(pts); o = put(sc, name, [(x, y, 0) for x, y in pts] + [(x, y, thick) for x, y in pts], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], mat)
    if edge:
        o.data.materials.append(edge)
        for f in o.data.polygons:
            if abs(f.normal.z) < .5 or f.normal.z < 0: f.material_index = 1
    o.location = at; o.rotation_euler = (0, 0, math.radians(turn)); return o
def curl(sc, name, w, h, mat, at, turn, lift=.05):
    """A sheet of paper with one corner a little off the table."""
    nx, ny = 24, 32; v = [((i / nx - .5) * w, (j / ny - .5) * h, .006 + lift * max(0, (i / nx + (1 - j / ny)) / 2 - .62) ** 2 * 12) for j in range(ny + 1) for i in range(nx + 1)]; uv = [(i / nx, j / ny) for j in range(ny + 1) for i in range(nx + 1)]
    o = put(sc, name, v, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)], mat, uv, True); o.location = at; o.rotation_euler = (0, 0, math.radians(turn)); return o
def scene(name, floor, eye, look, lens=None, wide=None, sun=(38, 12, 40), power=1.75, sky=.5):
    sc = bpy.data.scenes.new(name); bpy.context.window.scene = sc; sc.render.engine = "CYCLES"; sc.cycles.samples = 160 if PART == 1 else 48; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 1920, 1080; sc.render.resolution_percentage = int(PART * 100); sc.view_settings.view_transform = "Standard"; sc.render.image_settings.file_format = "WEBP"; sc.render.image_settings.quality = 90
    w = bpy.data.worlds.new(name); w.use_nodes = True; w.node_tree.nodes["Background"].inputs["Color"].default_value = (1, 1, 1, 1); w.node_tree.nodes["Background"].inputs["Strength"].default_value = sky; sc.world = w
    put(sc, "floor", [(-40, -40, 0), (40, -40, 0), (40, 40, 0), (-40, 40, 0)], [(0, 1, 2, 3)], paint(f"{name} floor", floor, rough=.8))
    l = bpy.data.lights.new("sun", "SUN"); l.energy = power; l.angle = math.radians(7); lo = bpy.data.objects.new("sun", l); lo.rotation_euler = [math.radians(a) for a in sun]; sc.collection.objects.link(lo)
    c = bpy.data.cameras.new("eye"); co = bpy.data.objects.new("eye", c); sc.collection.objects.link(co); co.location = eye; co.rotation_euler = (Vector(look) - Vector(eye)).to_track_quat("-Z", "Y").to_euler(); sc.camera = co
    if wide: c.type = "ORTHO"; c.ortho_scale = wide
    else: c.lens = lens
    return sc
P = lambda n: f"assets/pieces/{n}.webp"
sheet = lambda n: paint(n, image=P(n), rough=.7, how="UV"); card = lambda n: paint(n, image=P(n), rough=.45); EDGE = paint("paper edge", "#ffffff")
SCENES = {}
if "papers" in ONLY:
    sc = SCENES["papers"] = scene("papers", "#0b6b45", (0, 0, 20), (0, 0, 0), wide=9.6)
    a = -12; go = lambda x, y: (x * math.cos(math.radians(a)) - y * math.sin(math.radians(a)), x * math.sin(math.radians(a)) + y * math.cos(math.radians(a)))
    COLUMNS = [["receipt-en", "proposal-es", "scope-en"], ["invoice-es", "quote-es", "letter-en"], ["proposal-en", "invoice-en", "letter-es"], ["quote-en", "receipt-es", "scope-es"], ["letter-es", "letter-en", "quote-en"]]
    for c, column in enumerate(COLUMNS):
        for r, name in enumerate(column): curl(sc, name, 2.1, 2.97, sheet(name), (*go((c - 2) * 2.3, (1 - r) * 3.17 + (c % 2) * -.9 + .45), 0), a, .03 + .02 * ((c + r) % 3))
if "cards" in ONLY:
    sc = SCENES["cards"] = scene("cards", "#7aa2f7", (0, 0, 20), (0, 0, 0), wide=4.6, sun=(42, 20, 40))
    names = ["mango-front", "lime-back", "sun-front", "mango-back", "lime-front", "sun-back"]; a = math.radians(-24); k = 0
    for r in range(-5, 6):
        for c in range(-4, 5):
            x, y = c * .97 + (r % 2) * .485, r * .67; X, Y = x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a); n = names[(c * 2 + r * 3 + (r % 4 > 1)) % 6]
            if abs(X) < 3.2 and abs(Y) < 2.1: slab(sc, f"card {n}", .85, .55, .035, card(f"{n}-{'es' if (c + r) % 2 else 'en'}"), (X, Y, .02), -24, edge=EDGE)
LEAF = [((.42, 1.36), [((4.9, .6), (9.78, .2), (14.76, .2)), ((62.46, .2), (101.19, 36.6), (101.19, 81.5)), ((101.19, 84.9), (101.1, 87.4), (100.94, 87.76))]), ((86.4, 87.76), [((38.7, 87.76), (0, 51.3), (0, 6.5)), ((0, 4.75), (.06, 3.05), (.42, 1.36))])]
def leaf(size):
    """The leaf of the D, flat, with its tip at the start and its length along x."""
    pts = []
    for start, curves in LEAF:
        here = start
        for a, b, c in curves: pts += [tuple((1 - t) ** 3 * here[i] + 3 * (1 - t) ** 2 * t * a[i] + 3 * (1 - t) * t * t * b[i] + t ** 3 * c[i] for i in (0, 1)) for t in (k / 14 for k in range(14))]; here = c
    turn = math.radians(-41); pts = [(x * math.cos(turn) - y * math.sin(turn), x * math.sin(turn) + y * math.cos(turn)) for x, y in pts]
    left, wide = min(p[0] for p in pts), max(p[0] for p in pts) - min(p[0] for p in pts); mid = (min(p[1] for p in pts) + max(p[1] for p in pts)) / 2
    return [((x - left) / wide * size, (y - mid) / wide * size) for x, y in pts]
def turned(sc, name, line, mat, sides=96, around=1, tile=None, on=None):
    """A shape made on a lathe along x. Its picture goes once around, so no join shows."""
    v, uv = [], []
    for x, r in line:
        for k in range(sides + 1): a = 2 * math.pi * k / sides - math.pi / 2; v.append((x, -r * math.cos(a), r * math.sin(a))); uv.append((x / tile, k / sides * around) if tile and not on else (k / sides * around, -x / tile) if tile else (0, 0))
    n = sides + 1; o = put(sc, name, v, [(i * n + k, i * n + k + 1, (i + 1) * n + k + 1, (i + 1) * n + k) for i in range(len(line) - 1) for k in range(sides)], mat, uv, True)
    m = o.modifiers.new("edges", "EDGE_SPLIT"); m.split_angle = math.radians(32); return o
def metal(name, color, rough):
    m = paint(name, color, rough=rough); m.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = 1; return m
SHARE = {"words": .56, "crowd": .37, "eyes": .56, "icons": .56, "strip": 2}
def pen(sc, name, at, turn, start):
    """A slim pen, 8 mm thick and 136 mm long. SHARE is how much of the pattern goes around it."""
    R, share = .041, SHARE[name]; tall = 2 * math.pi * R; strip = name == "strip"; print_ = paint(f"pen {name}", image=f"../brand/patterns/png/{name}.png", rough=.45, how="UV"); steel, green = metal("steel", "#c9ccd1", .24), paint("clip", "#5fae2a", rough=.3)
    for n in print_.node_tree.nodes:
        if n.type == "TEX_IMAGE": n.extension = "REPEAT"
    b = print_.node_tree.nodes["Principled BSDF"]; b.inputs["Coat Weight"].default_value = .4; b.inputs["Coat Roughness"].default_value = .22
    thick = lambda x: R * (.86 + .14 * math.sin(min(1, (x - .15) / .62) * math.pi / 2))
    barrel = turned(sc, f"{name} barrel", [(.15, thick(.15) - .003), (.154, thick(.154))] + [(.154 + k * .027, thick(.154 + k * .027)) for k in range(1, 40)] + [(1.236, R), (1.24, R - .003)], print_, around=share, tile=tall / share * (7.5 if strip else 1), on=strip)
    for l in barrel.data.uv_layers[0].data: l.uv = (l.uv[0] + .5, l.uv[1] + start) if strip else (l.uv[0] + start, l.uv[1] + AROUND.get(name, 0))
    parts = [barrel, turned(sc, f"{name} tip", [(0, .001), (.003, .0045), (.009, .006), (.026, .0075), (.028, .0125), (.036, .0145), (.1, .0265), (.138, .0333), (.15, .0338)], steel),
        turned(sc, f"{name} ring", [(1.24, .039), (1.2425, .0432), (1.263, .0432), (1.266, .0405), (1.268, .028)], steel), turned(sc, f"{name} button", [(1.262, .0205), (1.345, .0205), (1.353, .019), (1.358, .016), (1.36, .001)], steel)]
    size = .26; line = leaf(size); n = len(line); lift = lambda x: R + .013 + .009 * math.sin(min(1, x / size) * math.pi); at_x = .95
    clip = put(sc, f"{name} clip", [(x, y * .42, lift(x) - 3 * y * y) for x, y in line] + [(x, y * .42, lift(x) + .008 - 3 * y * y) for x, y in line], [tuple(range(n)), tuple(range(n, 2 * n))[::-1]] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], green); clip.location.x = at_x
    bev = clip.modifiers.new("soft", "BEVEL"); bev.width = .0024; bev.segments = 3; bev.limit_method = "ANGLE"; parts.append(clip)
    parts.append(put(sc, f"{name} vein", [(at_x + .018 + k * .0112, y, lift(.018 + k * .0112) + .0086 + h) for k in range(20) for y, h in ((-.0015, 0), (0, .0011), (.0015, 0))], [(k * 3 + j, (k + 1) * 3 + j, (k + 1) * 3 + j + 1, k * 3 + j + 1) for k in range(19) for j in (0, 1)], paint("vein", "#a9e36f", rough=.4), None, True))
    parts.append(put(sc, f"{name} arm", [(x, y, z) for x in (1.19, 1.26) for y in (-.0085, .0085) for z in (R + .006, R + .02)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (1, 5, 7, 3), (0, 2, 6, 4)], green))
    hold = bpy.data.objects.new(f"pen {name}", None); sc.collection.objects.link(hold); hold.location = at; hold.rotation_euler = (0, 0, math.radians(turn))
    for o in parts: o.parent = hold
AROUND = {"crowd": -.055, "eyes": .1, "icons": -.05}
def softboxes(sc):
    """Bright and dark bands around the table: what makes steel look like steel."""
    t = sc.world.node_tree; c, sep, ramp = (t.nodes.new(f"ShaderNode{n}") for n in ("TexCoord", "SeparateXYZ", "ValToRGB")); t.links.new(c.outputs["Generated"], sep.inputs[0]); t.links.new(sep.outputs["Y"], ramp.inputs[0]); ramp.color_ramp.interpolation = "EASE"
    marks = [(0, .35), (.12, .5), (.3, .75), (.46, .8), (.55, 2.4), (.74, 2.5), (.8, .5), (.92, .3)]; e = ramp.color_ramp.elements
    while len(e) < len(marks): e.new(.5)
    for k, (at, light) in enumerate(marks): e[k].position = at; e[k].color = (light, light, light, 1)
    t.links.new(ramp.outputs[0], t.nodes["Background"].inputs["Color"])
if "pens-patterns" in ONLY:
    sc = SCENES["pens-patterns"] = scene("pens-patterns", "#fffbe8", (0, 0, 20), (0, 0, 0), wide=1.96, sun=(30, -10, 30), power=2, sky=.72); softboxes(sc); bpy.data.lights[-1].angle = math.radians(24)
    for k, (name, start) in enumerate((("eyes", .1), ("words", .02), ("crowd", .3), ("icons", .1), ("strip", 0))): pen(sc, name, (-.67 + (k - 2) * .03, (2 - k) * .168 - .118, .0435), 10, start)
bpy.data.scenes.remove(bpy.data.scenes[0]) if bpy.data.scenes[0].name not in SCENES else None
prefs = bpy.context.preferences.addons["cycles"].preferences; prefs.compute_device_type = "METAL"; prefs.get_devices()
for d in prefs.devices: d.use = True
os.makedirs(f"{BOOK}/mockups", exist_ok=True)
for name, sc in SCENES.items():
    sc.cycles.device = "GPU"; sc.render.filepath = f"{BOOK}/mockups/{name}.webp" if PART == 1 else f"{BOOK}/work/{name}.webp"; bpy.ops.render.render(write_still=True, scene=name)
if len(SCENES) == 3 and PART == 1: bpy.ops.file.make_paths_relative() if bpy.data.filepath else None; bpy.context.preferences.filepaths.save_version = 0; [setattr(sc.render, "filepath", "//") for sc in SCENES.values()]; [setattr(sp.params, "directory", b"//") for sc in bpy.data.screens for a in sc.areas for sp in a.spaces if sp.type == "FILE_BROWSER" and sp.params]; bpy.ops.wm.save_as_mainfile(filepath=f"{HERE}/../../../manguibot/3d/blender/mockups.blend", relative_remap=True)
print("rendered", *SCENES)
