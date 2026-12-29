"""Manguibot at Daniel's own desk: his pine top, steel frame, black mat, keyboard, monitor on its arm and laptop. Run: Blender -b --factory-startup --python manguibot/source/things/build_desk.py
Writes ../3d/blender/desk.blend and ../3d/glb/desk.glb. He stands at the origin and looks towards -y; the desk goes around him."""
import re, math, os, sys
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAT = 0.006                     # how thick the mat is
TOP = 0.43                      # height of the desk
EYES = (0.0, 0.0, 0.76)         # where he looks from; both screens point there, so people in front see their backs
HALF, FRONT_EDGE, BACK_EDGE = 1.14, -0.98, 0.24
MONITOR = dict(at=(-0.83, -0.715), w=0.35, h=0.205, curve=0.52, low=0.53)
LAPTOP = dict(at=(0.835, -0.62), w=0.235, d=0.16)
facing = lambda at: math.atan2(EYES[0] - at[0], at[1] - EYES[1])  # turns the front of a part (-y) towards him

sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(HERE, "things"))
import headset
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
him = headset.measure(f"{HERE}/../3d/glb/manguibot.glb")

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1]

def material(name, color, rough=0.3, coat=0.5, image=None, glow=0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = lin(color); b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = 0.12
    if glow: b.inputs["Emission Color"].default_value = lin(color); b.inputs["Emission Strength"].default_value = glow
    if image:
        t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = image
        m.node_tree.links.new(t.outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 1.4
    return m

def picture(name, w, h, lines):
    """Lines of code as soft bars: (row, from, to, brightness), all in parts of the screen."""
    img = bpy.data.images.new(name, w, h); led = [x ** (1 / 2.2) for x in lin("#bfe3ff")[:3]]; px = [0.0] * (w * h * 4)
    for y in range(h):
        for x in range(w):
            v = 0.0
            for row, a, b, k in lines:
                cy, r = h * (1 - row), h * 0.021; cx = min(max(x + .5, a * w + r), b * w - r)
                v = max(v, k * min(1, max(0, r + 0.7 - math.hypot(x + .5 - cx, y + .5 - cy))))
            i = (y * w + x) * 4; px[i:i + 4] = [led[0] * v, led[1] * v, led[2] * v, 1]
    img.pixels = px; img.pack(); return img

CODE = [(.16, .08, .30, 1), (.16, .34, .52, .55), (.27, .14, .44, .7), (.27, .48, .70, 1), (.38, .14, .34, 1), (.38, .38, .60, .5), (.49, .20, .52, .7), (.60, .20, .40, 1), (.60, .44, .78, .55), (.71, .14, .36, .7), (.82, .08, .22, 1)]
CHAT = [(.20, .10, .50, 1), (.33, .10, .38, .6), (.50, .46, .88, .7), (.63, .58, .88, 1), (.80, .10, .44, .6)]
M = dict(wood=material("Desk_Cream", "#f4cd98", .4, .25), shell=material("Desk_Blue", "#8fd0ff", .26, .6), navy=material("Desk_Navy", "#222e42", .3, .6), key=material("Desk_Key", "#cfe4f8", .4, .2), mango=material("Desk_Mango", "#ff9a3c", .28, .6), glow=material("Desk_Glow", "#bfe3ff", .5, 0, glow=1.0), leaf=material("Desk_Leaf", "#74bd22", .3, .4))
M["dleaf"] = material("Mug_D_Leaf", "#5fb325", .3, .5); M["dlow"] = material("Mug_D_Low", "#f56f0b", .3, .5); M["dtop"] = material("Mug_D_Top", "#ffb41f", .3, .5)
M["coffee"] = material("Mug_Coffee", "#3b1d0e", .12, .6)
M["code"] = material("Monitor_Glass", "#03050a", .16, .4, picture("monitor_screen", 512, 300, CODE)); M["chat"] = material("Laptop_Glass", "#03050a", .2, .3, picture("laptop_screen", 384, 240, CHAT))

def pine(w=1280, h=768):
    """Glued boards of varnished pine: rings that run along the board, a few knots they bend around, fine fibres."""
    rnd = np.random.default_rng(7); X, Y = np.meshgrid(np.linspace(-1.2, 1.2, w), np.linspace(-1.05, .39, h))
    def noise(nx, ny):
        g = rnd.random((ny + 2, nx + 2)); u = (X + 1.2) / 2.4 * nx; v = (Y + 1.05) / 1.44 * ny; i, j = np.minimum(u.astype(int), nx), np.minimum(v.astype(int), ny); f, k = u - i, v - j; f, k = f * f * (3 - 2 * f), k * k * (3 - 2 * k)
        return (g[j, i] * (1 - f) + g[j, i + 1] * f) * (1 - k) + (g[j + 1, i] * (1 - f) + g[j + 1, i + 1] * f) * k
    color = lambda c: np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]); out = np.zeros((h, w, 3)); edges = [-1.05, -.86, -.66, -.49, -.29, -.12, .06, .22, .39]
    knots = [(-.98, -.40, .021), (-.20, -.955, .017), (.52, -.945, .014), (.99, -.28, .020), (-.66, -.19, .015), (.74, .13, .017), (-.93, .10, .014), (1.03, -.60, .013)]
    wave, slow, fibre, fine = noise(5, 14) - .5, noise(3, 5) - .5, noise(26, 420) - .5, noise(90, 760) - .5
    for n, (a, b) in enumerate(zip(edges, edges[1:])):
        m = (Y >= a) & (Y <= b); heart = a + (b - a) * rnd.uniform(-.6, 1.6); far = rnd.uniform(-1, 1); tone = rnd.uniform(-1, 1)
        ring = np.sqrt((Y - heart) ** 2 + ((X - far) * .055) ** 2) + wave * .030 + slow * .02
        for x, y, r in knots:
            if a < y < b: ring = ring + r * 1.5 * np.exp(-((X - x) / (r * 4.2)) ** 2 - ((Y - y) / (r * 1.7)) ** 2)
        k = (ring * 36) % 1; late = np.clip((k - .45) / .45, 0, 1) ** 2 * np.clip((1 - k) / .08, 0, 1)
        base = color("#dd9c50") * (1 + .035 * tone) + (color("#bd702f") - color("#dd9c50")) * np.clip(.42 + slow * .9 + tone * .16, 0, 1)[..., None]
        c = base + (color("#8f4e1a") - base) * (late * .36)[..., None] + (fibre * .055 + fine * .035)[..., None]
        for x, y, r in knots:
            if not a < y < b: continue
            d = np.sqrt(((X - x) / 1.35) ** 2 + (Y - y) ** 2) / r + (wave + fine) * .35; soft = np.clip((1.9 - d) / 1.1, 0, 1)[..., None]; core = np.clip((1.05 - d) / .22, 0, 1)[..., None]
            c = c + (color("#8a4a1e") - c) * soft * .55; c = c + (color("#54290f") * (1 + .22 * np.sin(d * 17))[..., None] - c) * core * .92
        seam = np.clip(1 - np.minimum(abs(Y - a), abs(Y - b)) / .0022, 0, 1)[..., None]; c = c * (1 - .30 * seam); out[m] = c[m]
    img = bpy.data.images.new("pine", w, h); img.pixels.foreach_set(np.dstack([np.clip(out, 0, 1), np.ones((h, w))]).astype(np.float32).ravel()); img.pack(); return img

COLORS = ["#c6c4bb", "#b6b6af", "#979a96", "#737876", "#535859", "#42474a", "#17181b", "#0b0c0e", "#6fdcec", "#f48fb6", "#2f9fe6", "#f2404f", "#ffffff", "#7b8391", "#e8303a", "#c3c8d0"]
CASE, PIT, CYAN, PINK, SEA, RED, WHITE, PANEL, BUTTON, RING = range(6, 16)
def palette():
    px = np.ones((64, 64, 4), np.float32)
    for n, c in enumerate(COLORS): px[n // 4 * 16:n // 4 * 16 + 16, n % 4 * 16:n % 4 * 16 + 16, :3] = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    img = bpy.data.images.new("caps", 64, 64); img.pixels.foreach_set(px.ravel()); img.pack(); return img

def pictured(name, image, rough, coat):
    m = material(name, "#ffffff", rough, coat); t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = image
    m.node_tree.links.new(t.outputs["Color"], next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"]); return m

M |= dict(white=material("Mug_White", "#ffffff", .22, .6), gun=material("Headset_Grey", "#3d4247", .42, .25), skin=material("Headset_Leather", "#17181b", .6, .1), gloss=material("Headset_Gloss", "#060709", .08, .8), rose=material("Headset_Rose", "#d57f92", .22, .6), rail=material("Headset_Rail", "#8d939b", .25, .4), mark=material("Headset_Mark", "#8b919c", .45, .1),
    pine=pictured("Desk_Pine", pine(), .56, .12), caps=pictured("Board_Caps", palette(), .5, .12), frame=material("Desk_Frame", "#1b1c20", .8, 0), cloth=material("Mat_Cloth", "#1f2126", .95, 0), thread=material("Mat_Thread", "#3a3d45", .9, 0),
    black=material("Monitor_Black", "#25282d", .55, .1), dark=material("Monitor_Dark", "#101114", .4, .2), line=material("Monitor_Line", "#737985", .5, .1), arm=material("Arm_Black", "#1e2024", .6, .1), steel=material("Arm_Screw", "#c9ced6", .3, .3), sticker=material("Arm_Sticker", "#f2dc2e", .5, .2), red=material("Monitor_Button", "#e8303a", .4, .4),
    space=material("Laptop_Black", "#2a2c32", .55, .08), sign=material("Laptop_Sign", "#ffa51f", .3, .4, glow=.35), signleaf=material("Laptop_Sign_Leaf", "#74bd22", .3, .4, glow=.25))

def obj(name, bm, mats, at=None):
    bm.normal_update()
    if "key" in mats and name != "Mouse": bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == mats.index("key") and f.normal.z < -0.5], context="FACES")  # nobody sees under the keys
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(M[m])
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if at: o.matrix_world = at
    me.set_sharp_from_angle(angle=math.radians(48)); return o

def edge(r, steps):
    """The rounded edge of a slab: how far in, how far down."""
    return [(r * (1 - math.sin(a)), r * (1 - math.cos(a))) for a in (math.pi / 2 * i / steps for i in range(steps + 1))]

def slab(bm, w, h, R, d, r, cols=6, round_=5, steps=3, mat=0, warp=lambda v: v, only_front=False, uv=None):
    """A rounded plate standing in x and z, d thick, front at y = -d/2. Half sizes w and h. Columns across, so it can be bent."""
    xs = lambda W, RR: [-W + RR * (1 - math.cos(math.pi / 2 * i / round_)) for i in range(round_)] + [(-1 + 2 * i / cols) * (W - RR) for i in range(cols + 1)] + [W - RR * (1 - math.cos(math.pi / 2 * i / round_)) for i in range(round_ - 1, -1, -1)]
    def ring(ins, y):
        W, H, RR = w - ins, h - ins, max(R - ins, 1e-4); up, down = [], []
        for x in xs(W, RR):
            over = max(abs(x) - (W - RR), 0); z = H - RR + math.sqrt(max(RR * RR - over * over, 0))
            up.append(bm.verts.new(warp(Vector((x, y, z))))); down.append(bm.verts.new(warp(Vector((x, y, -z)))))
        return up, down
    prof = edge(r, steps) if r else [(0, 0)]
    layers = [ring(i, -d / 2 + y) for i, y in reversed(prof[::-1])] if only_front else [ring(prof[k][0], -d / 2 + prof[k][1]) for k in range(len(prof))] + [ring(prof[k][0], d / 2 - prof[k][1]) for k in range(len(prof) - 1, -1, -1)]
    def face(vs):
        try: f = bm.faces.new(vs); f.material_index = mat; return f
        except ValueError: return None
    def cap(layer, flip):
        up, down = layer
        for i in range(len(up) - 1):
            vs = [down[i], down[i + 1], up[i + 1], up[i]]; f = face(vs[::-1] if flip else vs)
            if uv and f and not flip:
                for l in f.loops: x, z = uv_of[l.vert]; l[uv].uv = (x, z)
    uv_of = {}
    if uv:
        up, down = layers[0]
        for vs, s in ((up, 1), (down, -1)):
            for v, x in zip(vs, xs(w, R)):
                over = max(abs(x) - (w - R), 0); z = s * (h - R + math.sqrt(max(R * R - over * over, 0))); uv_of[v] = ((x + w) / (2 * w), (z + h) / (2 * h))
    cap(layers[0], False)
    if only_front: return
    cap(layers[-1], True)
    for a, b in zip(layers, layers[1:]):
        for k, flip in ((0, True), (1, False)):
            for i in range(len(a[0]) - 1):
                vs = [a[k][i], a[k][i + 1], b[k][i + 1], b[k][i]]; face(vs if not flip else vs[::-1])
        for i, flip in ((0, True), (-1, False)):
            vs = [a[1][i], a[0][i], b[0][i], b[1][i]]; face(vs[::-1] if not flip else vs)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=2e-5)

def turned(bm, prof, seg=28, mat=0, at=Vector(), tilt=None):
    """A round piece from (radius, height) pairs, bottom to top."""
    rings = []
    for r, z in prof:
        c = [Vector((r * math.cos(a), r * math.sin(a), z)) for a in (2 * math.pi * i / seg for i in range(seg))]
        rings.append([bm.verts.new((tilt @ v if tilt else v) + at) for v in c])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg): bm.faces.new([a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]]).material_index = mat
    bm.faces.new(rings[0][::-1]).material_index = mat; bm.faces.new(rings[-1]).material_index = mat

def puck(r, z0, z1, soft, n=4):
    return [(r - soft + soft * math.sin(a), z0 + soft * (1 - math.cos(a))) for a in (math.pi / 2 * i / n for i in range(n + 1))] + [(r - soft + soft * math.cos(a), z1 - soft + soft * math.sin(a)) for a in (math.pi / 2 * i / n for i in range(n + 1))]

def leaf(bm, at, size, mat):
    """A small flat leaf on the back of a part."""
    seg, ring = 12, []
    for k in range(5):
        q = k / 4; y = .006 * (1 - q * q); c = []
        for i in range(seg):
            a = 2 * math.pi * i / seg; u, w = math.cos(a) * q, math.sin(a) * q * .46 * (1 - .25 * math.cos(a)); c.append(bm.verts.new(at + Vector(((u * .86 - w * .5) * size, y, (u * .5 + w * .86) * size)))) if k else None
        ring.append(c or [bm.verts.new(at + Vector((0, y, 0)))])
    for i in range(seg):
        j = (i + 1) % seg; bm.faces.new([ring[0][0], ring[1][j], ring[1][i]]).material_index = mat
        for a, b in zip(ring[1:], ring[2:]): bm.faces.new([a[i], a[j], b[j], b[i]]).material_index = mat

def logo(tall):
    """The four shapes of the D, straight from its own drawing, around their middle."""
    drawing = open(os.path.join(HERE, "..", "..", "brand", "logo", "svg", "gradient-d.svg")).read(); left, top, right, low = 129, 284, 442, 721; k = tall / (low - top); shapes = []
    for n, d in enumerate(re.findall(r'<path d="([^"]+)"', drawing)):
        line, at = [], None
        for cmd, nums in re.findall(r"([MCLZ])([^MCLZ]*)", d):
            v = [float(x) for x in re.findall(r"-?[\d.]+", nums)]; p = [Vector((v[i], v[i + 1])) for i in range(0, len(v), 2)]
            if cmd in "ML": line += p; at = p[-1]
            if cmd == "C":
                for i in range(0, len(p), 3): line += [at.lerp(p[i], t) .lerp(p[i].lerp(p[i + 1], t), t).lerp(p[i].lerp(p[i + 1], t).lerp(p[i + 1].lerp(p[i + 2], t), t), t) for t in (j / 6 for j in range(1, 7))]; at = p[i + 2]
        shapes.append([(((q.x - (1050 if n > 1 else 0)) - (left + right) / 2) * k, ((top + low) / 2 - q.y) * k) for i, q in enumerate(line) if (q - line[i - 1]).length > .01])
    return shapes

def printed(bm, r, z, tall, mat):
    """The D printed around something round. Three materials from mat on: leaves, lower part, upper part."""
    for n, line in enumerate(logo(tall)):
        one = bmesh.new(); one.faces.new([one.verts.new((x, 0, y)) for x, y in line]).normal_update()
        for i in range(-6, 7): bmesh.ops.bisect_plane(one, geom=one.verts[:] + one.edges[:] + one.faces[:], plane_co=(i * .0065, 0, 0), plane_no=(1, 0, 0))
        bmesh.ops.triangulate(one, faces=one.faces[:]); one.normal_update(); new = {v: bm.verts.new(((r + .0016) * math.sin(v.co.x / r), -(r + .0016) * math.cos(v.co.x / r), v.co.z + z)) for v in one.verts}
        for g in one.faces: vs = [new[v] for v in g.verts]; bm.faces.new(vs if g.normal.y < 0 else vs[::-1]).material_index = mat + (0 if n < 2 else n - 1)
        one.free()

def flat(bm, line, warp, mat, out, cut=0):
    """A flat shape laid on a part; out is the way it looks."""
    one = bmesh.new(); one.faces.new([one.verts.new((x, y, 0)) for x, y in line])
    for i in range(-8, 9) if cut else (): bmesh.ops.bisect_plane(one, geom=one.verts[:] + one.edges[:] + one.faces[:], plane_co=(i * cut, 0, 0), plane_no=(1, 0, 0))  # so it can follow a bend
    bmesh.ops.triangulate(one, faces=one.faces[:]); new = {v: bm.verts.new(warp(Vector((v.co.x, v.co.y, 0)))) for v in one.verts}
    for g in one.faces:
        f = bm.faces.new([new[v] for v in g.verts]); f.material_index = mat; f.normal_update()
        if f.normal.dot(out) < 0: f.normal_flip()
    one.free()

def stroke(bm, line, width, warp, mat, out, closed=True):
    """A line of one width through the points, flat on a part."""
    p = [Vector(q) for q in line]; n = len(p); sides = []
    for i in range(n):
        a = (p[i] - p[i - 1]).normalized() if closed or i else None; b = (p[(i + 1) % n] - p[i]).normalized() if closed or i < n - 1 else None; a, b = a or b, b or a
        t = (a + b).normalized(); q = Vector((-t.y, t.x)) * width / 2 / max(.4, t.dot(a)); sides.append((p[i] + q, p[i] - q))
    for i in range(n if closed else n - 1): (a, b), (c, d) = sides[i], sides[(i + 1) % n]; flat(bm, [a, c, d, b], warp, mat, out)

def mango(size):
    """The mango of this desk: its body, its leaf and its stalk, as seen by the one who looks at it."""
    knots = [Vector(p) for p in ((.02, .90), (.44, .88), (.76, .60), (.86, .18), (.76, -.28), (.50, -.72), (.14, -1.06), (-.20, -1.24), (-.40, -1.16), (-.45, -.94), (-.58, -.60), (-.74, -.18), (-.76, .30), (-.46, .74))]; n = len(knots); skin = []
    for i in range(n):
        p0, p1, p2, p3 = knots[i - 1], knots[i], knots[(i + 1) % n], knots[(i + 2) % n]
        skin += [.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3) for t in (j / 8 for j in range(8))]
    tip, root = Vector((-1.16, 1.02)), Vector((-.02, 1.10)); axis = tip - root; across = Vector((-axis.y, axis.x)); blade = [root + axis * t + across * (.23 * math.sin(math.pi * t ** .85) * s - .16 * math.sin(math.pi * t)) for s, ts in ((1, [i / 12 for i in range(13)]), (-1, [i / 12 for i in range(11, 0, -1)])) for t in ts]
    stalk = [Vector(q) for q in ((.10, .84), (.13, 1.08), (.24, 1.30))]
    left, right = [Vector((-.075, 0)) + q for q in stalk], [Vector((.075, 0)) + q for q in stalk]; turn = lambda p: ((p.x * .90 + p.y * .43) * size, (p.y * .90 - p.x * .43) * size - size * .06)
    return [[turn(p) for p in shape] for shape in (skin, blade, left + right[::-1])]

def box(bm, lo, hi, mat=0, soft=0, warp=lambda v: v):
    one = bmesh.new(); bmesh.ops.create_cube(one, size=1, matrix=Matrix.Translation([(a + b) / 2 for a, b in zip(lo, hi)]) @ Matrix.Diagonal((*[b - a for a, b in zip(lo, hi)], 1)))
    if soft: bmesh.ops.bevel(one, geom=one.edges[:], offset=soft, segments=2, profile=.5, affect="EDGES")
    new = {v: bm.verts.new(warp(v.co.copy())) for v in one.verts}
    for f in one.faces: bm.faces.new([new[v] for v in f.verts]).material_index = mat
    one.free()

def limb(bm, a, b, wide, tall, mat, ends=.5):
    """A rounded bar from a to b. wide and tall are its half sizes at both ends."""
    t = (b - a).normalized(); side = t.cross(Vector((0, 0, 1))).normalized(); up = side.cross(t); L = (b - a).length; rings = []
    for k, q in [(0, .55), (.03, .88), (.08, 1), (.35, 1), (.65, 1), (.92, 1), (.97, .88), (1, .55)]:
        w, h = (wide[0] + (wide[1] - wide[0]) * k) * q, (tall[0] + (tall[1] - tall[0]) * k) * q; ring = []
        for i in range(16):
            c, s = math.cos(math.pi / 8 * i), math.sin(math.pi / 8 * i); ring.append(bm.verts.new(a + t * L * k + side * w * math.copysign(abs(c) ** ends, c) + up * h * math.copysign(abs(s) ** ends, s)))
        rings.append(ring)
    for p, q in zip(rings, rings[1:]):
        for i in range(16): bm.faces.new([p[i], p[(i + 1) % 16], q[(i + 1) % 16], q[i]]).material_index = mat
    bm.faces.new(rings[0][::-1]).material_index = mat; bm.faces.new(rings[-1]).material_index = mat

def plate(line, z, T, soft, steps=3):
    """A flat thing with this outline, its upper side at z. Gives its rings, from the upper side down, and which way each point of the edge looks."""
    n = len(line); line = line if sum(line[i].cross(line[(i + 1) % n]) for i in range(n)) > 0 else line[::-1]; norm = []
    for i in range(n): t = (line[(i + 1) % n] - line[i - 1]).normalized(); norm.append(Vector((t.y, -t.x)))
    prof = edge(soft, steps); prof = [(i, z - y) for i, y in prof] + [(i, z - T + y) for i, y in prof[::-1]]; bm = bmesh.new(); rings = [[bm.verts.new((*(p - q * i), h)) for p, q in zip(line, norm)] for i, h in prof]
    for a, b in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new([a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]])
    return bm, rings, norm

def fillet(points, n=14):
    out = []
    for i, (x, y, r) in enumerate(points):
        p = Vector((x, y))
        if not r: out.append(p); continue
        a, b = Vector(points[i - 1][:2]) - p, Vector(points[(i + 1) % len(points)][:2]) - p; a.normalize(); b.normalize()
        half = a.angle(b) / 2; mid = p + (a + b).normalized() * (r / math.sin(half)); s, e = p + a * r / math.tan(half) - mid, p + b * r / math.tan(half) - mid
        t0 = math.atan2(s.y, s.x); turn = (math.atan2(e.y, e.x) - t0 + math.pi) % (2 * math.pi) - math.pi
        out += [mid + Vector((math.cos(t0 + turn * k / n), math.sin(t0 + turn * k / n))) * r for k in range(n + 1)]
    return out

# ---------- the top: a bean that goes around him, in pine ----------
NOTCH, FRONT = 0.575, 0.475  # room for his arms at the sides, close to his belly in front
arc = [(NOTCH * math.cos(a), FRONT * math.sin(a), 0) for a in (math.radians(-180 * i / 40) for i in range(41))]
line = fillet([(HALF, FRONT_EDGE, .40), (HALF, BACK_EDGE, .20), (NOTCH, BACK_EDGE, .12)] + arc + [(-NOTCH, BACK_EDGE, .12), (-HALF, BACK_EDGE, .20), (-HALF, FRONT_EDGE, .40)])[::-1]
T = 0.075; bm, rings, norm = plate(line, TOP, T, .016); top = bm.faces.new(rings[0]); under = bm.faces.new(rings[-1][::-1]); uv = bm.loops.layers.uv.new("UVMap")
along = {v: Vector(v.co.xy) + norm[i] * (TOP - v.co.z) for r in rings for i, v in enumerate(r)}  # the grain runs over the edge and down
bm.normal_update(); bmesh.ops.triangulate(bm, faces=[top, under])
for f in bm.faces:
    for l in f.loops: p = along[l.vert]; l[uv].uv = ((p.x + 1.2) / 2.4, (p.y + 1.05) / 1.44)
obj("Desk_Top", bm, ["pine"])

# ---------- the frame: square steel tube, a closed loop at each side and a bar under the front ----------
bm = bmesh.new(); H, X, Y0, Y1, roof = .027, .88, -.80, .10, TOP - T
for x in (-X, X):
    for y in (Y0, Y1): box(bm, (x - H, y - H, 0), (x + H, y + H, roof), 0, .005)
    for z in (H, roof - H): box(bm, (x - H + .001, Y0 + H - .004, z - H + .001), (x + H - .001, Y1 - H + .004, z + H - .001), 0, .004)
box(bm, (-X + H - .004, Y0 - H + .001, roof - 2 * H + .001), (X - H + .004, Y0 + H - .001, roof - .001), 0, .004)
obj("Desk_Legs", bm, ["frame"])

# ---------- the mat: wide, black, sewn all around, cut out for his belly ----------
a, b, wide, near, far = .625, .525, .90, -.32, -.91
arc = [(a * math.cos(t), b * math.sin(t), 0) for t in (math.radians(-50 - 80 * i / 24) for i in range(25))]; corner = a * math.sqrt(1 - (near / b) ** 2)
line = fillet([(wide, far, .11), (wide, near, .07), (corner, near, .03)] + arc + [(-corner, near, .03), (-wide, near, .07), (-wide, far, .11)], 10)
even, step, carry = [], .0085, 0
for i, p in enumerate(line):
    q = line[(i + 1) % len(line)]; L = (q - p).length; t = carry
    while t < L: even.append(p.lerp(q, t / L)); t += step
    carry = t - L
even = even[:len(even) // 2 * 2]; bm, rings, norm = plate(even, TOP + MAT, MAT + .001, .003, 2)
seam = [bm.verts.new((*(v.co.xy - n * .011), TOP + MAT + .0006)) for v, n in zip(rings[0], norm)]; inner = [bm.verts.new((*(v.co.xy - n * .013), TOP + MAT - .0004)) for v, n in zip(rings[0], norm)]; n = len(seam)
for f in bm.faces: f.material_index = 1
for i in range(n): bm.faces.new([rings[0][i], rings[0][(i + 1) % n], seam[(i + 1) % n], seam[i]]).material_index = 1 if i % 2 else 0; bm.faces.new([seam[i], seam[(i + 1) % n], inner[(i + 1) % n], inner[i]])
f = bm.faces.new(inner); bm.normal_update(); bmesh.ops.triangulate(bm, faces=[f]); obj("Desk_Mat", bm, ["cloth", "thread"])

# ---------- the monitor: thin black edges, a grey mango at the back, held by one arm ----------
m = MONITOR; place = Matrix.Translation((*m["at"], 0)) @ Matrix.Rotation(facing(m["at"]), 4, "Z"); zc = m["low"] + m["h"]; W, H = m["w"], m["h"]; BACK = Vector((0, 1, 0))
bend = lambda v: Vector(((m["curve"] + v.y) * math.sin(v.x / m["curve"]), (m["curve"] + v.y) * math.cos(v.x / m["curve"]) - m["curve"], v.z + zc)); on = lambda y, x=0, z=0: (lambda v: bend(Vector((v.x + x, y, v.y + z))))
bm = bmesh.new(); slab(bm, W, H, .016, .040, .007, 14, 3, 2, 0, lambda v: bend(v + Vector((0, .004, 0)))); slab(bm, W - .003, H - .003, .014, .012, .003, 14, 3, 1, 1, lambda v: bend(v + Vector((0, -.020, 0))))
slab(bm, .285, .132, .045, .034, .014, 12, 5, 3, 0, lambda v: bend(v + Vector((0, .026, -.016))))                          # the thick middle
for i in range(-27, 28): box(bm, (i * .0115 - .0036, .0235, .1795), (i * .0115 + .0036, .0246, .1865), 1, 0, bend)        # the air slots along the top
stroke(bm, [(-.335 + .67 * i / 24, .163 - .055 * (i / 24) ** 1.5) for i in range(25)], .0032, on(.0246), 1, BACK, False); stroke(bm, [(-.335 + .67 * i / 24, -.172 - .010 * math.sin(math.pi * i / 24)) for i in range(25)], .0032, on(.0246), 1, BACK, False)
stroke(bm, [(-.262 + .524 * i / 20, .070 - .040 * (i / 20)) for i in range(21)], .003, on(.0436), 1, BACK, False)
for shape in mango(.042): flat(bm, [(-x, y) for x, y in shape], on(.0440, -.200, -.012), 2, BACK, .012)                          # the mango of the laptop, in grey
turned(bm, puck(.0075, 0, .010, .003, 2), 14, 3, bend(Vector((-.29, .024, -.186))), Matrix.Rotation(-math.pi / 2, 3, "X"))    # its red button
obj("Monitor", bm, ["black", "dark", "line", "red"], place)
bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap"); slab(bm, W - .012, H - .014, .008, 0, 0, 14, 3, 1, 0, lambda v: bend(v + Vector((0, -.0268, .004)) - Vector((0, 0, zc)) * 0), True, uv); obj("Monitor_Screen", bm, ["code"], place)

bm = bmesh.new(); hold = Vector((0, .044, zc - .030)); out = Matrix.Rotation(-math.pi / 2, 3, "X"); knuckle, post, elbow = Vector((0, .125, zc - .030)), Vector((0, .190, TOP)), Vector((.205, .165, TOP + .098))
slab(bm, .058, .058, .012, .008, .002, 2, 3, 1, 0, lambda v: v + hold + Vector((0, .004, 0)))
for x in (-.042, .042):
    for z in (-.042, .042): turned(bm, puck(.0072, .007, .0125, .002, 2), 12, 1, hold + Vector((x, 0, z)), out)
turned(bm, puck(.034, .006, .022, .005, 2), 22, 0, hold, out); turned(bm, [(.017, .02), (.017, .085)], 16, 0, hold, out); turned(bm, puck(.027, -.034, .034, .006, 3), 22, 0, knuckle); turned(bm, puck(.012, .032, .037, .002, 2), 14, 1, knuckle)
limb(bm, elbow + Vector((0, 0, .050)), knuckle + Vector((.012, 0, -.004)), (.033, .022), (.040, .026), 0)                     # the thick upper arm with the spring
u, v = elbow + Vector((0, 0, .050)), knuckle + Vector((.012, 0, -.004)); t = (v - u).normalized(); side = t.cross(Vector((0, 0, 1))).normalized(); side = side if side.y > 0 else -side; rise = side.cross(t); rise = rise if rise.z > 0 else -rise
flat(bm, [(-.017, -.012), (.017, -.012), (.017, .012), (-.017, .012)], lambda q: u + t * (.058 + q.x) + rise * q.y + side * .0328, 2, side)
turned(bm, puck(.030, -.024, .028, .006, 3), 22, 0, elbow); turned(bm, puck(.018, .026, .058, .004, 2), 16, 0, elbow)
limb(bm, post + Vector((0, 0, .098)), elbow, (.026, .024), (.020, .020), 0); turned(bm, puck(.029, .072, .126, .006, 3), 22, 0, post); turned(bm, puck(.011, .124, .130, .002, 2), 14, 1, post)
turned(bm, [(.020, .010), (.020, .075)], 18, 0, post); turned(bm, puck(.043, .004, .018, .005, 3), 26, 0, post)
rim = .0555; box(bm, post + Vector((-.034, -.040, -.001)), post + Vector((.034, rim + .012, .011)), 0, .003); box(bm, post + Vector((-.034, rim, -.125)), post + Vector((.034, rim + .012, .010)), 0, .003); box(bm, post + Vector((-.034, -.030, -.125)), post + Vector((.034, rim + .010, -.113)), 0, .003)  # the clamp at the edge of the top
turned(bm, [(.008, -.150), (.008, -T - .006)], 12, 1, post); turned(bm, puck(.022, -T - .010, -T - .001, .003, 2), 18, 0, post); turned(bm, puck(.018, -.165, -.148, .004, 2), 16, 0, post)
obj("Monitor_Arm", bm, ["arm", "steel", "sticker"], place)

# ---------- the laptop: thin, black, a mango where you would expect another fruit ----------
l = LAPTOP; place = Matrix.Translation((*l["at"], TOP + MAT)) @ Matrix.Rotation(facing(l["at"]), 4, "Z"); W, D = l["w"], l["d"]; lie = lambda z: (lambda v: Vector((v.x, v.z, -v.y + z)))
bm = bmesh.new(); slab(bm, W, D, .024, .020, .006, 1, 5, 2, 0, lie(.0115)); slab(bm, .182, .062, .008, .002, .0005, 1, 3, 1, 1, lambda v: lie(.0213)(v) + Vector((0, .050, 0))); slab(bm, .078, .046, .008, .002, .0005, 1, 3, 1, 1, lambda v: lie(.0211)(v) + Vector((0, -.085, 0)))
for r in range(6):
    for c in range(14):
        if r == 5 and 3 < c < 9: continue
        x, y = (c - 6.5) * .0257, .050 + (2.5 - r) * .0202; box(bm, (x - .0112, y - .0085, .0222), (x + .0112, y + .0085, .0238), 2)
box(bm, (-2.5 * .0257 - .0112, .050 - 2.5 * .0202 - .0085, .0222), (1.5 * .0257 + .0112, .050 - 2.5 * .0202 + .0085, .0238), 2)
obj("Laptop_Base", bm, ["space", "dark", "black"], place)
hinge = place @ Matrix.Translation((0, D - .010, .021)) @ Matrix.Rotation(-math.atan2(EYES[2] - TOP - .19, math.dist(l["at"], EYES[:2]) + D), 4, "X") @ Matrix.Translation((0, 0, .158))
bm = bmesh.new(); slab(bm, W, .155, .024, .012, .0045, 1, 5, 2, 0); slab(bm, W - .004, .151, .021, .002, .0005, 1, 5, 1, 1, lambda v: v + Vector((0, -.0058, 0))); turned(bm, [(.0075, -W + .035), (.0075, W - .035)], 12, 1, Vector((0, 0, -.156)), Matrix.Rotation(math.pi / 2, 3, "Y"))
for n, shape in enumerate(mango(.041)): flat(bm, [(-x, y) for x, y in shape], lambda v: Vector((v.x, .0064, v.y)), 3 if n else 2, BACK)
obj("Laptop_Lid", bm, ["space", "dark", "sign", "signleaf"], hinge)
bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap"); slab(bm, W - .010, .144, .014, 0, 0, 1, 5, 1, 0, lambda v: v + Vector((0, -.0074, .002)), True, uv); obj("Laptop_Screen", bm, ["chat"], hinge)

# ---------- the keyboard: 75 %, caps from light to dark, a knob, four coloured arrows and a game pad for a space bar ----------
P, MID = .0405, .682; UNITS, ROWS = 16.15, 6.25; seat = TOP + MAT; board = bmesh.new(); inks = board.loops.layers.uv.new("UVMap")
def part(color, make):
    """One piece in one colour of the palette. In here x runs to his right and y away from him, in key widths from the upper left key."""
    one = bmesh.new(); ink = one.loops.layers.uv.new("UVMap"); make(one); one.normal_update()
    for f in one.faces:
        for lp in f.loops: lp[ink].uv = ((color % 4 + .5) / 4, (color // 4 + .5) / 4)
    me = bpy.data.meshes.new("part"); one.to_mesh(me); one.free(); board.from_mesh(me); bpy.data.meshes.remove(me)
world = lambda x, y, z: Vector((-(x - UNITS / 2) * P, -(MID + (ROWS / 2 - y) * P), seat + z + .010 * (ROWS / 2 - y) / ROWS))
def cap(x, y, w=1, h=1, color=0, tall=.040):
    def make(bm):
        rings = []
        for ins, z, r in ((.045, .018, .10), (.13, tall - .003, .12), (.17, tall, .12), (.30, tall - .0012, .10)):
            x0, x1, y0, y1 = x + ins, x + w - ins, y + ins * .8, y + h - ins * 1.1; rings.append([bm.verts.new(world(*p, z)) for p in ((x0 + r, y0), (x1 - r, y0), (x1, y0 + r), (x1, y1 - r), (x1 - r, y1), (x0 + r, y1), (x0, y1 - r), (x0, y0 + r))])
        for a, b in zip(rings, rings[1:]):
            for i in range(8): bm.faces.new([a[i], b[i], b[(i + 1) % 8], a[(i + 1) % 8]])
        bm.faces.new(rings[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        if bm.faces[-1].normal.z < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    part(color, make)
tray = lambda z: (lambda v: world(UNITS / 2 - v.x / P, ROWS / 2 - v.z / P, z - v.y)); hx, hy = UNITS * P / 2, ROWS * P / 2
part(CASE, lambda bm: (slab(bm, hx + .017, hy + .017, .016, .024, .005, 1, 4, 2, 0, tray(.013)), bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]))); part(PIT, lambda bm: (slab(bm, hx + .003, hy + .003, .006, .002, .0005, 1, 3, 1, 0, tray(.0252)), bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])))
row = lambda y, color, widths, x=0: [cap(x + sum(widths[:i]), y, w, 1, color) for i, w in enumerate(widths)]
cap(0, 0, color=0); [row(0, 0, [1] * 4, x) for x in (1.75, 6.1, 10.45)]
row(1.25, 1, [1] * 13 + [2]); row(2.25, 2, [1.5] + [1] * 12 + [1.5]); row(3.25, 3, [1.75] + [1] * 11 + [2.25]); row(4.25, 4, [2.25] + [1] * 10 + [1.75]); row(5.25, 5, [1.25] * 3); row(5.25, 5, [1.25] * 2, 10.0)
for i in range(4): cap(15.15, 1.25 + i, color=1 + i)
UPW = Vector((0, 0, 1)); arrows = ((14.15, 4.25, CYAN), (13.15, 5.25, PINK), (14.15, 5.25, SEA), (15.15, 5.25, RED)); spots = lambda x, y: (lambda v: world(x + .5 + v.x, y + .47 + v.y, .0398))
signs = ([(0, -.20), (.20, .15), (-.20, .15)], [(-.17, -.17), (.17, -.17), (.17, .17), (-.17, .17)], None, [(.20 * math.cos(a), .20 * math.sin(a)) for a in (math.pi * i / 9 for i in range(18))])
for (x, y, color), sign in zip(arrows, signs):
    cap(x, y, color=color)
    if sign: part(WHITE, lambda bm: stroke(bm, sign, .055, spots(x, y), 0, UPW))
    else: part(WHITE, lambda bm: [stroke(bm, q, .055, spots(x, y), 0, UPW, False) for q in ([(-.17, -.17), (.17, .17)], [(-.17, .17), (.17, -.17)])])
def lump(x0, y0, x1, y1, z0, z1, color, soft=0): part(color, lambda bm: (box(bm, (x0, y0, z0), (x1, y1, z1), 0, 0, lambda v: world(*v)), bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])))
def button(x, y, r, z0, z1, color): part(color, lambda bm: turned(bm, [(q * P, z) for q, z in ((r, z0), (r, z1 - .002), (r * .86, z1))], 18, 0, world(x, y, 0)))
lump(3.85, 5.31, 9.90, 6.18, .018, .036, CASE); lump(4.10, 5.45, 9.65, 6.02, .036, .0372, PANEL)
for x in (4.75, 5.55): lump(x - .30, 5.45, x + .30, 6.02, .0372, .0385, CASE); button(x, 5.735, .23, .037, .046, BUTTON)
lump(6.45, 5.52, 7.15, 5.70, .0372, .0390, CASE); [lump(7.55, y, 8.25, y + .14, .0372, .0378, 1) for y in (5.62, 5.82)]
for w, h in ((.30, .105), (.105, .30)): lump(8.95 - w, 5.735 - h, 8.95 + w, 5.735 + h, .0372, .0405, CASE)
button(15.40, .52, .60, .018, .050, CASE); button(15.40, .52, .54, .049, .0515, RING); button(15.40, .52, .42, .0505, .0525, PIT)
obj("Keyboard", board, ["caps"])

# ---------- the mouse ----------
# after the MX Master: a narrow square nose, one straight slope up to a high back, and a thumb side that caves in and runs out into a wing. The nose is at -y and looks away from him, his thumb is at +x
bm = bmesh.new(); LONG = .082
SHAPE = dict(  # along it, nose to tail: how far its right side, the edge over his thumb and the wing are from the middle, and how high it is
    right=[(-1, .030), (-.7, .0345), (-.2, .037), (.3, .0415), (.7, .041), (1, .034)], edge=[(-1, .030), (-.7, .0345), (-.2, .034), (.2, .030), (.6, .030), (1, .026)],
    wing=[(-1, .029), (-.6, .0325), (-.22, .035), (.02, .053), (.3, .0635), (.62, .058), (1, .036)], high=[(-1, .0185), (-.6, .0325), (-.15, .0485), (.2, .0565), (.45, .055), (.75, .042), (1, .022)])
def along(name, v):
    q = SHAPE[name]; i = next((i for i in range(len(q) - 1) if v <= q[i + 1][0]), len(q) - 2); at = lambda n: q[max(0, min(len(q) - 1, n))]; t = min(1, (v - q[i][0]) / (q[i + 1][0] - q[i][0]))
    slope = lambda n: (at(n + 1)[1] - at(n - 1)[1]) / (at(n + 1)[0] - at(n - 1)[0]); w = q[i + 1][0] - q[i][0]; a, b, m, o = q[i][1], q[i + 1][1], slope(i) * w, slope(i + 1) * w
    return (2 * t ** 3 - 3 * t * t + 1) * a + (t ** 3 - 2 * t * t + t) * m + (3 * t * t - 2 * t ** 3) * b + (t ** 3 - t * t) * o
def cut_(v):
    """One slice across it, from the table on the right, over the top, down to the tip of the wing."""
    r, e, w, h = (along(n, v) for n in ("right", "edge", "wing", "high")); nose, tail = max(0, (-v - .80) / .20), max(0, (v - .35) / .65); k = (1 - nose ** 2.6) ** (1 / 2.6) * .22 + .78 if nose else (1 - min(1, tail) ** 2.5) ** (1 / 2.2); r, e, w = r * k, e * k, w * k
    low = .0045 if v < 0 else .003; h = low + (h - low) * ((1 - nose ** 4) ** .25 * .45 + .55 if nose else (1 - min(1, tail) ** 5) ** .5)
    return [Vector((x, v * LONG, z)) for x, z in [(-r * .93, low), (-r, h * .22 + low), (-r * .985, h * .52), (-r * .86, h * .80), (-r * .5, h * .955), (0, h), (e * .55, h * 1.0), (e * .90, h * .90), (e * 1.02, h * .70), (e * 1.02 + (w - e) * .10, h * .46), (e + (w - e) * .45, h * .24 + .002), (w * .97, h * .10 + .0045), (w, low + .001), (w * .97, low)]]
def slice_(v, n=3):
    q = cut_(v); out = []
    for i in range(len(q) - 1):
        a, b, c, d = q[max(i - 1, 0)], q[i], q[i + 1], q[min(i + 2, len(q) - 1)]
        for t in (m / n for m in range(n)): out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [q[-1]]
rows = [-1, -.985, -.95, -.9, -.83, -.74, -.62, -.5, -.38, -.27, -.17, -.08, 0, .08, .17, .27, .38, .5, .62, .73, .82, .89, .94, .975, .995]
grid = [[bm.verts.new(p) for p in slice_(v)] for v in rows]
for a, b in zip(grid, grid[1:]):
    for i in range(len(a) - 1): bm.faces.new([a[i], b[i], b[i + 1], a[i + 1]])
for end, flip in ((grid[0], False), (grid[-1], True)): f = bm.faces.new(end[::-1] if flip else end); f.normal_update()
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
def over_(x, y, up=.0007):
    line = slice_(y / LONG, 6); a, b = next((a, b) for a, b in zip(line[8:], line[9:]) if b.x >= x); t = (x - a.x) / max(1e-6, b.x - a.x); return a.lerp(b, max(0, min(1, t))) + Vector((0, 0, up))
sunk = lambda q: over_(q.x, q.y); UPW = Vector((0, 0, 1)); steps = lambda a, b, n: [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]
stroke(bm, steps((0, -.0795), (0, -.063), 3), .0014, sunk, 2, UPW, False)                                                                           # between his two buttons
for s in (-1, 1): stroke(bm, steps((s * .0315, -.050), (s * .0315, -.031), 3) + steps((s * .029, -.0265), (s * .0085, -.0235), 3), .0011, sunk, 2, UPW, False)  # where the buttons end
flat(bm, [(-.0085, -.063), (.0085, -.063), (.0085, -.024), (-.0085, -.024)], sunk, 2, UPW, .004); flat(bm, [(-.0042, -.017), (.0042, -.017), (.0042, -.007), (-.0042, -.007)], sunk, 2, UPW)
roll = Matrix.Rotation(math.pi / 2, 3, "Y"); turned(bm, puck(.0155, -.0058, .0058, .0018, 2), 30, 3, over_(0, -.044) - Vector((0, 0, .0082)), roll)            # the steel wheel
# his thumb has a wheel too, lying along the edge in a dark bed with a small green light, and two keys under it
wall = lambda v, t: (lambda q: q[int(t)].lerp(q[int(t) + 1], t - int(t)))(slice_(v, 4)); bed = lambda q: wall(q.x, q.y) + Vector((.0009, 0, .0005)); oval = [(.10 + .27 * math.cos(a) * abs(math.cos(a)) ** -.35, 30.4 + 2.5 * math.sin(a)) for a in (2 * math.pi * (i + .5) / 20 for i in range(20))]
flat(bm, oval, bed, 2, Vector((1, 0, .4)), .05); at_ = wall(.0, 30.4); lie = (wall(.12, 30.4) - wall(-.12, 30.4)).normalized().to_track_quat("Z", "Y").to_matrix()
turned(bm, puck(.0072, -.0098, .0098, .0014, 2), 24, 3, at_ - Vector((.0022, 0, .0018)), lie)
flat(bm, [(.225, 30.0), (.29, 30.0), (.29, 30.8), (.225, 30.8)], lambda q: bed(q) + Vector((.0006, 0, .0004)), 4, Vector((1, 0, .4)))
for a, b in ((-.05, .10), (.13, .28)): flat(bm, [(a, 35.0), (b, 35.0), (b, 36.6), (a, 36.6)], bed, 2, Vector((1, 0, .3)), .05)
obj("Mouse", bm, ["gun", "skin", "dark", "rail", "signleaf"], Matrix.Translation((-.535, -.60, TOP + MAT - .001)) @ Matrix.Rotation(math.radians(-32), 4, "Z"))

# ---------- his coffee: it stands at the origin of its own space, the handle on its left ----------
R, TALL = .078, .15
bm = bmesh.new(); turned(bm, puck(R, 0, .02, .012, 3)[:4] + [(R, .05), (R + .002, TALL - .006), (R + .001, TALL - .001), (R - .004, TALL + .001), (R - .010, TALL - .002), (R - .011, TALL - .02)], 32, 0)
turned(bm, [(.001, TALL - .0178), (R - .0108, TALL - .0170)], 32, 1)
ring = [[bm.verts.new((-R + .006 - (.042 + .0125 * math.cos(b)) * math.sin(a), .0145 * math.sin(b), TALL * .5 + (.042 + .0125 * math.cos(b)) * math.cos(a) * 1.05)) for b in (2 * math.pi * k / 10 for k in range(10))] for a in (math.pi * i / 12 for i in range(13))]
for a, b in zip(ring, ring[1:]):
    for k in range(10): bm.faces.new([a[k], b[k], b[(k + 1) % 10], a[(k + 1) % 10]])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); printed(bm, R, TALL * .5, .088, 2)
obj("Mug", bm, ["white", "coffee", "dleaf", "dlow", "dtop"], Matrix.Translation((.87, -.055, TOP)))

def empty(name, at):
    o = bpy.data.objects.new(name, None); o.empty_display_size = .05; bpy.context.scene.collection.objects.link(o); o.matrix_world = at; return o
headset.build(him, obj, empty, turned, puck, slab, flat, mango, TOP)

bpy.context.view_layer.update()
for name in ("Monitor_Screen", "Laptop_Screen"):
    o = bpy.data.objects[name]; f = sorted(o.data.polygons, key=lambda p: p.center.length)[0]; c = o.matrix_world @ f.center; n = (o.matrix_world.to_3x3() @ f.normal).normalized()
    print("AIM", name, [round(x, 3) for x in c], "off by", round(math.degrees(n.angle(Vector(EYES) - c)), 1), "turned", round(math.degrees(o.matrix_world.to_euler().z), 1))
for o in [o for o in bpy.data.objects if o.type == "MESH"]: print("PART", o.name, len(o.data.vertices), [round(x, 2) for x in o.dimensions])
bpy.context.view_layer.update()
[setattr(sp.params, "directory", b"//") for sc in bpy.data.screens for a in sc.areas for sp in a.spaces if sp.type == "FILE_BROWSER" and sp.params]
bpy.ops.wm.save_as_mainfile(filepath=f"{HERE}/../3d/blender/desk.blend", compress=True)
bpy.ops.export_scene.gltf(filepath=f"{HERE}/../3d/glb/desk.glb", export_format="GLB", export_yup=True, export_morph=True, export_morph_normal=False, export_animations=False, export_image_format="WEBP", export_image_quality=80)
print("GLB", os.path.getsize(f"{HERE}/../3d/glb/desk.glb"))
