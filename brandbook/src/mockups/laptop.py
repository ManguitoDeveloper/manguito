"""Photographs a laptop whose lid is full of our stickers into mockups/laptop.webp. The skin comes from lid.py.
Run: blender -b --python src/mockups/laptop.py -- [part of full size, 0.4 for a test] [view]. One unit is 10 cm."""
import bpy, math, os, sys
import numpy as np
from mathutils import Matrix, Vector
BOOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."); args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; PART = float(args[0]) if args else 1
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; W, H = 3.04, 2.12
def lin(h): return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)) + (1,)
def paint(name, color="#ffffff", rough=.5, metal=0, glow=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = lin(color); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if glow: b.inputs["Emission Color"].default_value = lin(glow); b.inputs["Emission Strength"].default_value = 1.2
    return m
def add(o, mat, where=None, smooth=True):
    if o.name not in sc.collection.objects: sc.collection.objects.link(o)
    o.data.materials.append(mat); o.matrix_world = where or Matrix(); 
    if smooth and hasattr(o.data, "shade_smooth"): o.data.shade_smooth()
    return o
def slab(name, w, h, t, r, mat, where=None, soft=.012):
    pts = [(sx * (w / 2 - r) + r * math.cos(a), sy * (h / 2 - r) + r * math.sin(a)) for sx, sy, q in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for a in [math.pi / 2 * (q + i / 12) for i in range(13)]]; n = len(pts)
    me = bpy.data.meshes.new(name); me.from_pydata([(x, y, -t) for x, y in pts] + [(x, y, 0) for x, y in pts], [], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]); o = add(bpy.data.objects.new(name, me), mat, where)
    b = o.modifiers.new("soft", "BEVEL"); b.width = soft; b.segments = 4; b.limit_method = "ANGLE"; o.modifiers.new("n", "WEIGHTED_NORMAL"); return o
metal = paint("metal", "#a3a6ad", .34, 1); dark = paint("dark", "#1a1b26", .5); keys = paint("keys", "#22232c", .6)
lean = math.radians(12); lid = Matrix(((1, 0, 0, 0), (0, -math.sin(lean), -math.cos(lean), 0), (0, math.cos(lean), -math.sin(lean), .12), (0, 0, 0, 1)))
high = np.load(f"{BOOK}/work/lid-high.npy")[::2 if PART < 1 else 1, ::2 if PART < 1 else 1] / 100; rows, cols = high.shape
def skin():
    """The lid itself: a fine net that rises where the stickers are, with their picture on it."""
    x = np.linspace(-W / 2, W / 2, cols); y = np.linspace(H, 0, rows); X, Y = np.meshgrid(x, y); r = .11; dx = np.maximum(np.abs(X) - (W / 2 - r), 0); dy = np.maximum(np.abs(Y - H / 2) - (H / 2 - r), 0); inside = np.hypot(dx, dy) < r - .004
    v = np.stack([X, Y, high + .0012], -1).reshape(-1, 3); i = np.arange(rows * cols).reshape(rows, cols); f = np.stack([i[1:, :-1], i[1:, 1:], i[:-1, 1:], i[:-1, :-1]], -1)[inside[1:, 1:] & inside[:-1, :-1] & inside[1:, :-1] & inside[:-1, 1:]]
    me = bpy.data.meshes.new("skin"); me.vertices.add(len(v)); me.vertices.foreach_set("co", v.ravel()); me.loops.add(f.size); me.loops.foreach_set("vertex_index", f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set("loop_start", np.arange(0, f.size, 4)); me.update(calc_edges=True)
    uv = me.uv_layers.new(name="UVMap"); at = f.ravel(); uv.data.foreach_set("uv", np.stack([(at % cols) / (cols - 1), 1 - (at // cols) / (rows - 1)], -1).ravel())
    m = paint("skin", rough=.33); t = m.node_tree; b = t.nodes["Principled BSDF"]
    def image(file, plain=False):
        n = t.nodes.new("ShaderNodeTexImage"); n.image = bpy.data.images.load(f"{BOOK}/work/{file}"); n.extension = "EXTEND"
        if plain: n.image.colorspace_settings.name = "Non-Color"
        return n.outputs["Color"]
    t.links.new(image("lid.png"), b.inputs["Base Color"]); mask = image("lid-vinyl.png", True); inv = t.nodes.new("ShaderNodeInvert"); t.links.new(mask, inv.inputs["Color"]); t.links.new(inv.outputs["Color"], b.inputs["Metallic"])
    grain = t.nodes.new("ShaderNodeTexNoise"); grain.inputs["Scale"].default_value = 9; grain.inputs["Detail"].default_value = 8; span = t.nodes.new("ShaderNodeMapRange"); span.inputs["To Min"].default_value = .24; span.inputs["To Max"].default_value = .46; t.links.new(grain.outputs["Fac"], span.inputs["Value"]); t.links.new(span.outputs["Result"], b.inputs["Roughness"])
    add(bpy.data.objects.new("skin", me), m, lid)
skin(); slab("lid", W, H, .045, .11, metal, lid @ Matrix.Translation((0, H / 2, 0))); slab("glass", W - .06, H - .06, .004, .09, paint("glass", "#1a1b26", .15, 0, "#8fa6ff"), lid @ Matrix.Translation((0, H / 2, -.045)) @ Matrix.Rotation(math.pi, 4, "Y"))
slab("base", W, H, .1, .11, metal, Matrix.Translation((0, H / 2 + .03, .13))); slab("well", W - .3, .95, .004, .05, dark, Matrix.Translation((0, .72, .1325)))
for r in range(5):
    for c in range(14): slab("key", .165, .14, .012, .022, keys, Matrix.Translation((-1.235 + c * .19, .36 + r * .17, .146)), .004)
def turned(name, outline, mat, at, n=72):
    v = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for r, z in outline for i in range(n)]; f = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(outline) - 1) for i in range(n)]
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); return add(bpy.data.objects.new(name, me), mat, Matrix.Translation(at))
def tube(name, points, r, mat, closed=False):
    c = bpy.data.curves.new(name, "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 8; s = c.splines.new("NURBS"); s.points.add(len(points) - 1); s.use_endpoint_u = not closed; s.use_cyclic_u = closed
    for p, q in zip(s.points, points): p.co = (*q, 1)
    return add(bpy.data.objects.new(name, c), mat, smooth=False)
cream = paint("cup", "#fffbe8", .28); cup = (2.32, .5, 0); turned("cup", [(0, .012), (.3, .012), (.345, .03), (.375, .1), (.385, .86), (.375, .875), (.362, .86), (.35, .12), (.3, .06), (0, .06)], cream, cup); turned("coffee", [(0, .74), (.357, .74)], paint("coffee", "#2a1206", .08), cup)
tube("ear", [(cup[0] + .37, cup[1], .72), (cup[0] + .58, cup[1] - .02, .76), (cup[0] + .68, cup[1] - .03, .5), (cup[0] + .56, cup[1] - .02, .22), (cup[0] + .37, cup[1], .26)], .05, cream)
cord = paint("cord", "#f56f0b", .55); tube("cord", [(2.05 + (.3 + .008 * i) * math.cos(i * .5), -.62 + (.24 + .006 * i) * math.sin(i * .5), .035 + .0012 * i) for i in range(46)] + [(2.75, -.7, .03), (3.6, -.3, .03), (5, .3, .03)], .028, cord)
def plane(name, a, b, c, d, mat): me = bpy.data.meshes.new(name); me.from_pydata([a, b, c, d], [], [(0, 1, 2, 3)]); add(bpy.data.objects.new(name, me), mat, smooth=False)
desk = paint("desk", "#7fce4c", .62); wall = paint("wall", "#0b6b45", .9); plane("desk", (-30, -30, 0), (30, -30, 0), (30, 3.6, 0), (-30, 3.6, 0), desk); plane("wall", (-30, 5.5, -4), (30, 5.5, -4), (30, 5.5, 20), (-30, 5.5, 20), wall)
for n in ("desk", "wall"): o = bpy.data.objects[n]; o.visible_diffuse = False; o.visible_glossy = n == "desk"
def light(name, at, to, power, w, h, color=(1, 1, 1)):
    l = bpy.data.lights.new(name, "AREA"); l.shape = "RECTANGLE"; l.size, l.size_y, l.energy, l.color = w, h, power, color; o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
light("window", (-5.5, -4.6, 5.2), (0, 0, .9), 700, 1.6, 2.6, (1, .92, .8)); light("room", (5, -6, 3.4), (0, 0, 1), 130, 5, 5, (.92, .96, 1)); light("back", (-3, 4.4, 5), (0, 1, .5), 200, 3, 1.5, (1, .93, .8))
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs["Color"].default_value = (.9, .96, 1, 1); w.node_tree.nodes["Background"].inputs["Strength"].default_value = .42
VIEWS = {"hero": ((-2.3, -6.6, 2.3), (.34, 0, .98), 54), "close": ((-2.7, -3.1, 1.9), (-.1, -.2, 1.05), 58)}; eye, look, lens = VIEWS[args[1] if len(args) > 1 else "hero"]
c = bpy.data.cameras.new("eye"); co = bpy.data.objects.new("eye", c); sc.collection.objects.link(co); co.location = eye; co.rotation_euler = (Vector(look) - Vector(eye)).to_track_quat("-Z", "Y").to_euler(); c.lens = lens; c.dof.use_dof = True; c.dof.focus_distance = (Vector((-.2, -.2, 1.1)) - Vector(eye)).length; c.dof.aperture_fstop = .8; sc.camera = co
sc.render.engine = "CYCLES"; sc.cycles.samples = 160 if PART == 1 else 40; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 2400, 1350; sc.render.resolution_percentage = int(PART * 100); sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
try:
    p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices(); [setattr(d, "use", True) for d in p.devices]; sc.cycles.device = "GPU"
except Exception as e: print("on the processor:", e)
sc.render.image_settings.file_format = "WEBP"; sc.render.image_settings.quality = 88; sc.render.filepath = f"{BOOK}/mockups/laptop.webp" if PART == 1 else f"{BOOK}/work/laptop.webp"; bpy.ops.render.render(write_still=True)
