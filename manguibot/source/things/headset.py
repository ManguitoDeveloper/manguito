"""Daniel's headset, after a photo of it, fitted to his real body (manguibot/3d/glb/manguibot.glb, only read) and modelled where he wears it."""
import math
import bpy, bmesh
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

PAD = dict(y=0.005, z=0.64, wide=0.098, tall=0.118)     # middle of an ear pad on his side
BAND = dict(side=0.0, top=0.125, low=math.radians(21))  # how far back it runs, and where it ends in the pads
CLOSED = dict(inward=0.15, turn=math.radians(13))       # each pad when nobody wears it: this much closer, and straighter
REST = dict(at=(0.66, 0.06), turn=math.radians(58), size=0.70)
GREY, SKIN, BLACK, GLOSS, ROSE, STEEL, MARK = range(7)  # the slots of its materials, in the order obj() gets them


def smooth(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def measure(glb):
    """His parts as he stands still on the web, before he floats."""
    bpy.ops.import_scene.gltf(filepath=glb)
    rig = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    act = next(a for a in bpy.data.actions if a.name.startswith("Pose_neutral"))
    rig.animation_data.use_nla = False
    rig.animation_data.action = act
    rig.animation_data.action_slot = act.slots[0]
    bpy.context.scene.frame_set(1)
    bpy.context.view_layer.update()
    out, dg = {}, bpy.context.evaluated_depsgraph_get()
    for o in bpy.data.objects:
        if o.type == "MESH" and o.name.startswith("Mascot_"):
            e = o.evaluated_get(dg)
            me = e.to_mesh()
            out[o.name.split(".")[0]] = BVHTree.FromPolygons([o.matrix_world @ v.co for v in me.vertices], [p.vertices[:] for p in me.polygons])
            e.to_mesh_clear()
    bpy.data.batch_remove(list(bpy.data.objects))
    for kind in (bpy.data.meshes, bpy.data.armatures, bpy.data.actions, bpy.data.materials, bpy.data.images):
        for x in list(kind):
            kind.remove(x)
    return out


def sweep(bm, line, normals, wide, thick, mat, seg, tip, square=None, aside=0):
    """A soft strip along a line. tip: how many steps at each end shrink to a rounded end. wide can be one size or one for each point; square: small for sharp corners; aside: how far next to the line."""
    rings, last = [], len(line) - 1
    for i, p in enumerate(line):
        t = (line[min(i + 1, last)] - line[max(i - 1, 0)]).normalized()
        n = (normals[i] - t * normals[i].dot(t)).normalized()
        b, e = t.cross(n), min(1, min(i, last - i) / tip)
        w = wide[i] if isinstance(wide, list) else wide
        k, power, ring = math.sqrt(max(1 - (1 - e) ** 2, .06)), square or (.55 if w > thick * 1.2 else 1), []
        for j in range(seg):
            x, y = math.cos(2 * math.pi * j / seg), math.sin(2 * math.pi * j / seg)
            ring.append(bm.verts.new(p + b * (aside + w * k * math.copysign(abs(x) ** power, x)) + n * (thick * k * math.copysign(abs(y) ** power, y))))
        rings.append(ring)
    join(bm, rings, mat)


def join(bm, rings, mat):
    seg = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        for j in range(seg):
            bm.faces.new([a[j], a[(j + 1) % seg], b[(j + 1) % seg], b[j]]).material_index = mat
    for r in (rings[0], rings[-1]):
        bm.faces.new(r).material_index = mat


def flow(pts, steps=5):
    """A smooth line through a few points."""
    out = []
    for i in range(len(pts) - 1):
        a, b, c, d = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        for t in (k / steps for k in range(steps)):
            out.append(b * (2 * t**3 - 3 * t**2 + 1) + (c - a) * .5 * (t**3 - 2 * t**2 + t) + c * (3 * t**2 - 2 * t**3) + (d - b) * .5 * (t**3 - t**2))
    return out + [pts[-1]]


def build(him, obj, empty, turned, puck, slab, flat, mango, TOP):
    coat = next(t for n, t in him.items() if "Hoodie" in n)
    bm, role = bmesh.new(), {}  # role: which side a point closes with, 0 for the band

    def note(k):
        for v in bm.verts:
            role.setdefault(v, k)

    grips, hubs, plates = {}, {}, {}
    for side in (1, -1):
        hit, n, *_ = coat.ray_cast(Vector((side * 2, PAD["y"], PAD["z"])), Vector((-side, 0, 0)))
        n = Vector((n.x, 0, n.z)).normalized()
        ey, ez = Vector((0, 1, 0)), Vector((-n.z * side, 0, n.x * side))
        hubs[side] = hit

        def spot(u, v, h, c=1.0):
            """A point of the pad, h above him; c: how closely it follows his shape."""
            p = hit + ey * u + ez * v
            q = coat.ray_cast(p + n * .4, -n)[0]
            return p + n * (h + (c * (q - p).dot(n) if q else 0))

        def shell(rows, mat, seg=28):
            turns = [2 * math.pi * i / seg for i in range(seg)]
            join(bm, [[bm.verts.new(spot(math.cos(a) * rho * PAD["wide"], math.sin(a) * rho * PAD["tall"], h, c)) for a in turns] for rho, h, c in rows], mat)

        shell([(.50, .020, 1), (.52, .008, 1), (.60, -.002, 1), (.74, -.005, 1), (.88, -.001, 1), (.98, .012, 1), (1.02, .028, .8), (.99, .042, .5), (.90, .050, .2)], SKIN)
        shell([(.60, .014, 1), (.60, .018, 1)], BLACK, 20)
        shell([(.86, .040, .2), (.95, .044, .15), (.985, .052, .05), (.985, .066, 0), (.95, .070, 0)], BLACK, 36)
        shell([(.93, .062, .05), (1.0, .067, 0), (1.01, .075, 0), (.985, .087, 0), (.93, .096, 0), (.85, .1, 0), (.81, .0995, 0), (.80, .094, 0)], GREY, 40)
        shell([(.82, .090, 0), (.795, .0955, 0), (.70, .098, 0), (.40, .0995, 0), (.10, .1, 0)], GLOSS, 40)
        rim = [math.radians(a) for a in range(112, 262, 6)]
        sweep(bm, [spot(math.cos(a) * 1.0 * PAD["wide"], math.sin(a) * 1.0 * PAD["tall"], .056, .05) for a in rim], [n] * len(rim), .0034, .0042, ROSE, 8, 2)
        plates[side] = lambda v, hit=hit, n=n, ey=ey, ez=ez, side=side: hit + ey * v.x * side + ez * v.y + n * .1012
        grips["L" if side == 1 else "R"] = hit + n * .105

        if side == -1:  # the microphone, on his right
            def near(turn, z, out):
                d = Vector((-math.cos(turn), -math.sin(turn), 0))
                return coat.ray_cast(Vector((0, .02, z)) + d * 2, -d)[0] + d * out
            line = flow([spot(-.060, -.066, .078, 0), spot(-.098, -.076, .074, 0), near(math.radians(27), .555, .058), near(math.radians(34), .535, .049), near(math.radians(41), .522, .044)], 6)
            up = Vector((0, 0, 1))
            sweep(bm, line, [up] * len(line), .0075, .0125, BLACK, 12, 1, .35)
            sweep(bm, line[:5], [up] * 5, .0125, .0185, GREY, 12, 1, .4)
            sweep(bm, line[-7:], [up] * 7, .0125, .0185, BLACK, 12, 1, .35)
        note(side)

    def touch(a):
        d = Vector((math.cos(a), 0, math.sin(a)))
        q, n, *_ = coat.ray_cast(Vector((0, BAND["side"] + (BAND["top"] - BAND["side"]) * math.sin(a) ** 1.4, .5)) + d * 2, -d)
        return q, n

    way = [touch(math.pi * i / 120) for i in range(121)]
    for _ in range(14):  # evens out the facets of his body, so the band is one clean arc
        way = [way[0]] + [tuple((a[k] + b[k] * 2 + c[k]) / 4 for k in (0, 1)) for a, b, c in zip(way, way[1:], way[2:])] + [way[-1]]

    def over(a, out):
        """A point above him on the band's way from his left side (0) over his head to his right (pi)."""
        t = min(119.999, max(0, a / math.pi * 120))
        (p, m), (q, n) = way[int(t)], way[int(t) + 1]
        n = m.lerp(n, t % 1).normalized()
        return p.lerp(q, t % 1) + n * out, n

    def arch(low, steps, out):
        return zip(*[over(a, out(a)) for a in (low + (math.pi - 2 * low) * i / steps for i in range(steps + 1))])

    low = BAND["low"]
    lift = lambda a: .034 + .026 * (1 - smooth(low + .05, low + .75, min(a, math.pi - a)))
    line, normals = arch(low, 40, lift)
    sweep(bm, line, normals, .031, .0095, BLACK, 14, 1)
    line, normals = arch(math.radians(44), 26, lambda a: .0115)
    sweep(bm, line, normals, .031, .0150, SKIN, 14, 3)

    def piece(a, b, steps, out, wide, thick, mat, tip=1, square=.4, aside=0):
        """A part of the band between two angles."""
        line, normals = zip(*[over(t, lift(t) + out) for t in (math.radians(a + (b - a) * i / steps) for i in range(steps + 1))])
        sweep(bm, line, normals, [wide(i / steps) for i in range(steps + 1)] if callable(wide) else wide, thick, mat, 16, tip, square, aside)
    for flip in (lambda a: a, lambda a: 180 - a):
        piece(flip(24), flip(45), 14, .015, lambda t: .037 + .036 * (1 - smooth(0, .75, t)), .0135, GREY, 3, .6)  # the neck that opens over the cup
        piece(flip(44), flip(66), 12, .0085, .0385, .0105, GREY)
        for x in (-.0165, .0165):
            piece(flip(63), flip(78), 8, .0065, .0125, .0075, STEEL, 1, .35, x)                                      # the slider, two steel rails
    piece(75, 105, 16, .0085, .0385, .0105, GREY)
    grips["Top"] = over(math.pi / 2, .0485)[0]
    note(0)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for side, on in plates.items():
        for shape in mango(.044):
            flat(bm, shape, on, MARK, Vector((side, 0, 0)))
        note(side)
    parts = [role[v] for v in bm.verts]
    sink, gap = dict.fromkeys(him, 0), dict.fromkeys(him, 9)
    for v in bm.verts:
        for n, t in him.items():
            q, m, _, d = t.find_nearest(v.co)
            if (v.co - q).dot(m) < 0 and d < .08:
                sink[n] = max(sink[n], d)
            else:
                gap[n] = min(gap[n], d)
    print("FIT sinks", {n: round(x, 4) for n, x in sink.items()}, "gap", {n: round(x, 3) for n, x in gap.items()})

    o = obj("Headset", bm, ["gun", "skin", "dark", "gloss", "rose", "rail", "mark"])
    o.shape_key_add(name="Basis")
    key = o.shape_key_add(name="Closed")
    key.value = 0
    for i, v in enumerate(o.data.vertices):
        c, s = v.co.copy(), parts[i]
        if s:
            c = Matrix.Rotation(CLOSED["turn"] * s, 3, "Y") @ (c - hubs[s]) + hubs[s]
            c.x -= s * CLOSED["inward"]
        else:
            c.x -= math.copysign(CLOSED["inward"] * min(1, abs(c.x) / .40), c.x)
        key.data[i].co = c
    shut = [d.co.copy() for d in key.data]
    print("CLOSED width", round(max(v.x for v in shut) - min(v.x for v in shut), 3), "worn", round(o.dimensions.x, 3))

    k = REST["size"]
    under = min(v.z for v, s in zip(shut, parts) if s == 0 and abs(v.x) < .02)
    lift = TOP + .036 - min(v.z for v in shut) * k
    hang = under * k + lift
    place = Matrix.Translation((*REST["at"], 0)) @ Matrix.Rotation(REST["turn"], 4, "Z")
    rest = place @ Matrix.Translation((0, -over(math.pi / 2, 0)[0].y * k, lift)) @ Matrix.Scale(k, 4)
    for n, g in grips.items():
        empty(f"Grip_{n}", Matrix.Translation(g)).parent = o
    empty("Headset_Rest", rest)

    bm = bmesh.new()
    turned(bm, puck(.082, TOP - .002, TOP + .026, .013, 4), 30, 0, Vector())
    turned(bm, [(.040, TOP + .022), (.026, TOP + .036), (.0185, TOP + .06), (.0175, hang - .02)], 18, 0, Vector())
    turned(bm, puck(.027, TOP + .050, TOP + .064, .006, 3), 18, 1, Vector())
    slab(bm, .052, .018, .0175, .046, .012, 4, 5, 3, 1, lambda v: Vector((v.x, v.y, v.z + hang - .0175 - 1.6 * v.x * v.x)))
    obj("Headset_Stand", bm, ["arm", "arm"], place)
    print("REST", [[round(x, 4) for x in row] for row in rest], "BAND TOP ON STAND", [round(x, 3) for x in rest @ grips["Top"]], "GRIPS", {n: [round(x, 4) for x in g] for n, g in grips.items()})
