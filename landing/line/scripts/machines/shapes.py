"""What every machine of the line is built with. Sizes and places are the ones of the page: x to the right, y up, z towards you.
The wood and a few helpers come straight from the desk's own scripts in manguibot/source/things, which are only read."""
import ast, contextlib, math, os, random, re, sys
import bpy, bmesh
import numpy as np
from mathutils import Euler, Matrix, Vector
from mathutils.geometry import tessellate_polygon

LINE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DESK = os.path.join(LINE, "..", "..", "manguibot", "source")
sys.path.insert(0, os.path.join(DESK, "things"))
from headset import flow

TONES = ["black", "graphite", "steel", "rubber", "enamel", "palm", "mango", "sun", "dark", "paper", "print", "zinc", "sea", "land", "coffee", "leaf", "low", "top", "kraft", "ink", "lens", "locker", "shell", "mark", "mark2"]
TAU, UP, Z_UP = math.tau, Vector((0, 1, 0)), Matrix.Rotation(math.pi / 2, 4, "X")
rnd = random.Random(4)


@contextlib.contextmanager
def aside():
    """What is made in here does not change where the boards of the others are cut from."""
    old = rnd.getstate()
    yield
    rnd.setstate(old)


@contextlib.contextmanager
def boards(n):
    """The same for something that used to be of wood: it took n cuts, and the others keep theirs."""
    with aside():
        yield
    for _ in range(n):
        rnd.random()


def borrowed(*names):
    """Functions of the desk's script, taken without running the script."""
    tree = ast.parse(open(os.path.join(DESK, "things", "build_desk.py")).read())
    room = dict(bpy=bpy, np=np, math=math)
    exec(compile(ast.Module([n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name in names], []), "desk", "exec"), room)
    return [room[n] for n in names]


def V(*p):
    return Vector(p)


def turn(rx=0, ry=0, rz=0):
    return (Matrix.Rotation(rx, 4, "X") @ Matrix.Rotation(ry, 4, "Y") @ Matrix.Rotation(rz, 4, "Z"))


AXIS = dict(y=Matrix(), x=turn(rz=-math.pi / 2), z=turn(rx=math.pi / 2))


def arc(x, y, r, a, b, n=8):
    return [(x + r * math.cos(a + (b - a) * i / n), y + r * math.sin(a + (b - a) * i / n)) for i in range(n + 1)]


def rounded(w, h, r, x=0, y=0, n=4):
    a, b, q = w / 2 - r, h / 2 - r, math.pi / 2
    return [p for cx, cy, s in ((a, b, 0), (-a, b, 1), (-a, -b, 2), (a, -b, 3)) for p in arc(cx + x, cy + y, r, s * q, s * q + q, n)]


def fillet(points, n=5):
    """A closed outline from corners (x, y, how round)."""
    out = []
    for i, (x, y, r) in enumerate(points):
        p = Vector((x, y))
        if not r:
            out.append((x, y))
            continue
        a, b = (Vector(points[i - 1][:2]) - p).normalized(), (Vector(points[(i + 1) % len(points)][:2]) - p).normalized()
        half = a.angle(b) / 2
        mid = p + (a + b).normalized() * (r / math.sin(half))
        s, e = p + a * r / math.tan(half) - mid, p + b * r / math.tan(half) - mid
        t0 = math.atan2(s.y, s.x)
        way = (math.atan2(e.y, e.x) - t0 + math.pi) % TAU - math.pi
        out += arc(mid.x, mid.y, r, t0, t0 + way, n)
    return out


def area(line):
    return sum(line[i - 1][0] * line[i][1] - line[i][0] * line[i - 1][1] for i in range(len(line))) / 2


def shrink(line, d):
    """The outline moved to its inside by d; it has to run against the clock. One that runs with it grows."""
    out, n = [], len(line)
    for i in range(n):
        p, q, r = Vector(line[i - 1]), Vector(line[i]), Vector(line[(i + 1) % n])
        a, b = (q - p).normalized(), (r - q).normalized()
        na, nb = Vector((-a.y, a.x)), Vector((-b.y, b.x))
        m = na + nb
        out.append(tuple(q + m * (d / max(.5, 1 + na.dot(nb)))))
    return out


def tidy(line, ccw=True):
    line = [p for i, p in enumerate(line) if (Vector(p) - Vector(line[i - 1])).length > 1e-5]
    return line if (area(line) > 0) == ccw else line[::-1]


def puck(r, h, soft=.004, n=1, foot=True):
    """The side of a round piece that stands on 0: (radius, height) from the bottom up."""
    s = min(soft, h / 2, r)
    low = [(r - s + s * math.sin(math.pi / 2 * i / n), s - s * math.cos(math.pi / 2 * i / n)) for i in range(n + 1)] if foot else [(r, 0)]
    return low + [(r - s + s * math.cos(math.pi / 2 * i / n), h - s + s * math.sin(math.pi / 2 * i / n)) for i in range(n + 1)]


class Shape:
    """One object while it grows. mat is a tone, "pine", or a material of its own."""

    def __init__(self):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.strong = self.bm.faces.layers.int.new("strong")
        self.mats, self.links, self.twice, self.M = [], [], False, Matrix()

    @contextlib.contextmanager
    def at(self, x=0, y=0, z=0, rx=0, ry=0, rz=0, k=1):
        old = self.M
        self.M = old @ Matrix.Translation((x, y, z)) @ turn(rx, ry, rz) @ Matrix.Scale(k, 4)
        yield self
        self.M = old

    def slot(self, name):
        name = "paint" if name in TONES else name
        if name not in self.mats:
            self.mats.append(name)
        return self.mats.index(name)

    def put(self, one, mat, grain="x", fix=True, uvs=None):
        """Takes over a piece made in its own space. mat can also be a function of a face. fix: work out which side is the outside."""
        flat = [f.tag for f in one.faces]
        if fix:
            bmesh.ops.recalc_face_normals(one, faces=one.faces[:])
        one.normal_update()
        new = {v: self.bm.verts.new(self.M @ v.co) for v in one.verts}
        g = "xyz".index(grain)
        side = [i for i in range(3) if i != g]
        lo = [min((v.co[i] for v in one.verts), default=0) for i in range(3)]
        span = [max((v.co[i] for v in one.verts), default=0) - lo[i] for i in range(3)]
        shift = rnd.uniform(0, max(0, 1 - span[g] / 2.4)), rnd.uniform(0, max(0, 1 - (span[side[0]] + span[side[1]]) / 1.44))
        flip = self.M.determinant() < 0
        for f, still in zip(one.faces, flat):
            vs = [new[v] for v in f.verts]
            try:
                h = self.bm.faces.new(vs[::-1] if flip else vs)
            except ValueError:
                continue
            tone = mat(f) if callable(mat) else mat
            h.material_index, h[self.strong] = self.slot(tone), int(still)
            loops = list(f.loops)[::-1] if flip else list(f.loops)
            across = side[1] if abs(f.normal[side[0]]) > abs(f.normal[side[1]]) else side[0]
            end = abs(f.normal[g]) > .7
            for a, b in zip(h.loops, loops):
                p = b.vert.co
                if uvs:
                    a[self.uv].uv = uvs(b)
                elif tone == "pine":
                    u, v = (p[g] - lo[g], p[across] - lo[across] + (span[side[0]] if across == side[1] else 0)) if not end else ((p[side[0]] - lo[side[0]]) * .3, p[side[1]] - lo[side[1]])
                    a[self.uv].uv = (shift[0] + u / 2.4, shift[1] + v / 1.44)
                elif tone in TONES:
                    a[self.uv].uv = ((TONES.index(tone) + .5) / 32, .5)
        one.free()

    # ---------- pieces ----------
    def box(self, w, h, d, at=(0, 0, 0), mat="black", r=.004, seg=1, rot=(0, 0, 0), grain="x"):
        one = bmesh.new()
        bmesh.ops.create_cube(one, size=1, matrix=Matrix.Diagonal((w, h, d, 1)))
        r = min(r, w * .45, h * .45, d * .45)
        if r > 1e-5:
            bmesh.ops.bevel(one, geom=one.edges[:], offset=r, segments=seg, profile=.5, affect="EDGES")
        one.normal_update()
        for f in one.faces:
            f.tag = max(map(abs, f.normal)) > .999
        with self.at(*at, *rot):
            self.put(one, mat, grain)

    def bar(self, a, b, w, h, mat="black", r=.004, ends=0):
        """A square bar from a to b, w wide, h high where it can."""
        a, b = V(*a), V(*b)
        t = (b - a).normalized()
        s = t.cross(UP).normalized() if abs(t.y) < .99 else V(0, 0, 1)
        old, u = self.M, s.cross(t)
        self.M = old @ Matrix.Translation((a + b) / 2) @ Matrix((t, u, s)).transposed().to_4x4()
        self.box((b - a).length + ends, h, w, mat=mat, r=r)
        self.M = old

    def lathe(self, prof, mat="steel", seg=24, at=(0, 0, 0), axis="y", rot=None, a0=0, open_=False):
        """A turned piece from (radius, height), bottom to top, around y or another axis."""
        one, rings = bmesh.new(), []
        for r, y in prof:
            rings.append([one.verts.new((r * math.cos(a0 + TAU * i / seg), y, -r * math.sin(a0 + TAU * i / seg))) for i in range(seg)] if r > 1e-6 else [one.verts.new((0, y, 0))])
        for a, b in zip(rings, rings[1:]):
            for i in range(seg):
                j = (i + 1) % seg
                if len(a) == 1 and len(b) == 1:
                    break
                one.faces.new([a[0], b[j], b[i]] if len(a) == 1 else [a[i], a[j], b[0]] if len(b) == 1 else [a[i], a[j], b[j], b[i]])
        if not open_:
            for ring, up in ((rings[0], False), (rings[-1], True)):
                if len(ring) > 1:
                    one.faces.new(ring if up else ring[::-1]).tag = True
        old = self.M
        self.M = old @ Matrix.Translation(at) @ (rot if rot is not None else AXIS[axis])
        self.put(one, mat, "y", fix=False)
        self.M = old

    def rod(self, r, h, at=(0, 0, 0), mat="steel", seg=20, soft=.003, axis="y", n=1, rot=None):
        self.lathe(puck(r, h, soft, n), mat, seg, at, axis, rot)

    def ring(self, r, thin, mat="steel", at=(0, 0, 0), axis="y", seg=32, sides=8, flat=1):
        self.tube([V(r * math.cos(a), 0, r * math.sin(a)) for a in (TAU * i / seg for i in range(seg))], thin, mat, sides, at=at, axis=axis, closed=True, flat=flat)

    def tube(self, pts, r, mat="black", sides=10, steps=0, at=(0, 0, 0), axis="y", closed=False, flat=1, caps=True):
        """A round pipe through the points. steps: how many to put between them. r can be a function of 0 to 1."""
        pts = flow([V(*p) for p in pts], steps) if steps else [V(*p) for p in pts]
        n, one, rings = len(pts), bmesh.new(), []
        way = [((pts[(i + 1) % n] - pts[i - 1]) if closed else (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)])).normalized() for i in range(n)]
        u = way[0].orthogonal().normalized() if not closed else UP.copy()
        for i, p in enumerate(pts):
            u = (u - way[i] * u.dot(way[i])).normalized()
            v, q = way[i].cross(u), r(i / (n - 1)) if callable(r) else r
            rings.append([one.verts.new(p + (u * math.cos(a) * flat + v * math.sin(a)) * q) for a in (TAU * k / sides for k in range(sides))])
        for i in range(n if closed else n - 1):
            a, b = rings[i], rings[(i + 1) % n]
            for k in range(sides):
                one.faces.new([a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k]])
        if not closed and caps:
            for e in (rings[0], rings[-1]):
                one.faces.new(e).tag = True
        old = self.M
        self.M = old @ Matrix.Translation(at) @ AXIS[axis]
        self.put(one, mat, "x")
        self.M = old

    def sheet(self, line, z0, z1, mat="black", r=.003, holes=(), seg=1, grain="x", at=(0, 0, 0), rot=(0, 0, 0), back=True, deep=None, floor=None):
        """A flat piece with this outline, from z0 to z1, with soft edges. holes go through, or only deep into it with a painted floor."""
        one, prof = bmesh.new(), [(r * (1 - math.sin(math.pi / 2 * i / seg)), r * (1 - math.cos(math.pi / 2 * i / seg))) for i in range(seg + 1)] if r else [(0, 0)]
        lines, tops, lows = [tidy(line)] + [tidy(h, False) for h in holes], [], []
        for n, l in enumerate(lines):
            cut = n and deep
            low = z1 - deep if cut else z0
            layers = [(i, z1 - y) for i, y in prof] + ([(0, low)] if cut else [(i, low + y) for i, y in prof[::-1]])
            rings = [[one.verts.new((*p, z)) for p in (shrink(l, i) if i else l)] for i, z in layers]
            for a, b in zip(rings, rings[1:]):
                for k in range(len(l)):
                    one.faces.new([a[k], b[k], b[(k + 1) % len(l)], a[(k + 1) % len(l)]])
            tops.append(rings[0])
            if not cut:
                lows.append(rings[-1])
        for rows, up in ((tops, True), (lows, False)):
            if not up and not back:
                continue
            flat = [v for row in rows for v in row]
            for t in tessellate_polygon([[v.co for v in row] for row in rows]):
                a, b, c = (flat[i] for i in t)
                if (b.co - a.co).cross(c.co - a.co).length < 1e-12:
                    continue
                if ((b.co - a.co).cross(c.co - a.co).z > 0) != up:
                    b, c = c, b
                try:
                    one.faces.new([a, b, c]).tag = True
                except ValueError:
                    pass
        with self.at(*at, *rot):
            self.put(one, mat, grain, fix=False)
            if deep:
                for h in holes:
                    self.flat(h, z1 - deep, floor)

    def flat(self, line, z, mat, at=(0, 0, 0), rot=(0, 0, 0), uv=False):
        """A flat face that looks to +z. uv: it shows a picture of its own from edge to edge."""
        one, line = bmesh.new(), tidy(line)
        vs = [one.verts.new((*p, z)) for p in line]
        for t in tessellate_polygon([[v.co for v in vs]]):
            a, b, c = (vs[i] for i in t)
            if (b.co - a.co).cross(c.co - a.co).z < 0:
                b, c = c, b
            one.faces.new([a, b, c]).tag = True
        xs, ys = [p[0] for p in line], [p[1] for p in line]
        with self.at(*at, *rot):
            self.put(one, mat, fix=False, uvs=(lambda l: ((l.vert.co.x - min(xs)) / (max(xs) - min(xs)), (l.vert.co.y - min(ys)) / (max(ys) - min(ys)))) if uv else None)

    def ball(self, r, at=(0, 0, 0), mat="steel", seg=16, squash=1):
        n = seg // 2
        self.lathe([(r * math.sin(math.pi * i / n) if 0 < i < n else 0, -r * squash * math.cos(math.pi * i / n)) for i in range(n + 1)], mat, seg, at)

    def cap(self, r, y, mat, seg):
        one = bmesh.new()
        one.faces.new([one.verts.new((r * math.cos(TAU * i / seg), y, -r * math.sin(TAU * i / seg))) for i in range(seg)]).tag = True
        self.put(one, mat, fix=False)

    def stand(self, x, z, high, size=.07, plate=.19, y=0, brace=.05):
        """A square column on a plate that is bolted to the ground, with a gusset on every side."""
        h = size / 2
        self.box(size, high - .012, size, (x, y + .012 + (high - .012) / 2, z), "black", .006)
        self.sheet(rounded(plate, plate, .016), y, y + .012, "black", .002, at=(x, 0, z), rot=(-math.pi / 2, 0, 0))
        self.box(size - .014, .004, size - .014, (x, y + high + .002, z), "graphite", 0)
        d = plate / 2 - .024
        for i in (-1, 1):
            for k in (-1, 1):
                self.bolt((x + i * d, y + .012, z + k * d), (0, 1, 0), .0095)
        for k in range(4 if brace else 0):
            self.sheet([(h - .001, .012), (h + brace, .012), (h - .001, .012 + brace * 1.7)], -.003, .003, "black", 0, at=(x, y, z), rot=(0, k * math.pi / 2, 0))

    @aside()
    def slot_in(self, x, z, y0, y1, size=.07):
        """The groove a frame profile has down its front, with the caps that close it."""
        self.box(.013, y1 - y0, .0016, (x, (y0 + y1) / 2, z + size / 2 + .0002), "dark", 0)
        for y in (y0, y1):
            self.box(.019, .012, .004, (x, y, z + size / 2 + .001), "graphite", .001)

    @aside()
    def joint(self, x, y, z, way=1, size=.07):
        """The bracket that holds a cross bar at a post, with its bolts. way: to which side the bar goes."""
        self.sheet([(0, -.045), (.085, -.022), (.085, .022), (0, .045)] if way > 0 else [(0, -.045), (0, .045), (-.085, .022), (-.085, -.022)], 0, .005, "graphite", .0012, at=(x + way * (size / 2 - .001), y, z), back=False)
        for a in (.022, .064):
            self.bolt((x + way * (size / 2 + a), y, z + .005), (0, 0, 1), .0075)

    @aside()
    def cable(self, points, straps, r=.0065, tone="mango"):
        """A cable down the outside of a post. straps: where it is held, as x, y, z of the cable and the side it is held from."""
        self.tube(points, r, tone, 7, 3)
        for x, y, z, side in straps:
            self.box(.004, .012, .034, (x + side * (r + .0012), y, z), "steel", .001)
            self.box(r * 2 + .003, .012, .0035, (x, y, z - .0155), "steel", .0008)
            self.box(r * 2 + .003, .012, .0035, (x, y, z + .0155), "steel", .0008)

    def stripes(self, w, h, z, at=(0, 0, 0), rot=(0, 0, 0), n=None):
        """Black and yellow, for whatever moves by itself."""
        n = n or round(w / h / 1.1)
        p = w / n
        self.sheet([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], z, z + .002, "sun", 0, at=at, rot=rot, back=False)
        for i in range(n):
            x = -w / 2 + p * i
            self.flat([(x, -h / 2), (x + p / 2, -h / 2), (min(w / 2, x + p), h / 2), (x + p / 2, h / 2)], z + .0026, "ink", at, rot)

    def facing(self, at, way):
        return self.M @ Matrix.Translation(at) @ UP.rotation_difference(V(*way).normalized()).to_matrix().to_4x4()

    # ---------- small parts that come back everywhere: kept once in the file, and put in their places when the page loads it ----------
    def link(self, kind, at, way, k):
        p, w = self.M @ V(*at), (self.M.to_3x3() @ V(*way)).normalized()
        self.links.append((kind, *p, *w, k * self.M.to_scale().x))

    def bolt(self, at, way=(0, 0, 1), r=.011, washer=True):
        self.link("bolt" if washer else "nut", at, way, r / .01)

    def screw(self, at, way=(0, 0, 1), r=.007):
        self.link("screw", at, way, r / .01)

    def rivet(self, at, way, r=.0042):
        self.link("rivet", at, way, r / .01)

    def foot(self, x, z, r=.036, y=0):
        """An adjustable foot, .07 high: rubber on the ground, a steel cup, a threaded rod and its nut."""
        self.link("foot", (x, y, z), (0, 1, 0), 1)

    def handle(self, at=(0, 0, 0), way=(0, 0, 1), k=1):
        """A bent steel handle, .135 between its feet."""
        self.link("handle", at, way, k)

    def cup(self, at, way=(0, 0, 1), k=1):
        self.link("cup", at, way, k)

    def round_(self, rows, seg, skip=lambda i, j: False, mat="enamel", phi=0, only=None):
        """A turned skin with openings: rows of (radius, height), skip says which faces are left out. phi: where it begins, from the front."""
        one, n = bmesh.new(), seg if only is None else only
        grid = [[one.verts.new((r * math.sin(phi + TAU * j / seg), y, r * math.cos(phi + TAU * j / seg))) for j in range(seg if only is None else only + 1)] for r, y in rows]
        for i, (a, b) in enumerate(zip(grid, grid[1:])):
            for j in range(n):
                if not skip(i, j):
                    k = (j + 1) % seg if only is None else j + 1
                    one.faces.new([a[j], a[k], b[k], b[j]])
        self.put(one, mat, "y", fix=False)

    def grid(self, rows, mat, grain="x"):
        """A skin through rows of points, from low to high, each one against the clock."""
        one = bmesh.new()
        vs = [[one.verts.new(p) for p in row] for row in rows]
        for a, b in zip(vs, vs[1:]):
            for i in range(len(a) - 1):
                one.faces.new([a[i], a[i + 1], b[i + 1], b[i]])
        self.put(one, mat, grain, fix=False)

    def mirror(self):
        """The same again on the other side of z = 0."""
        self.twice = True


def repeats():
    """The small parts themselves."""
    def head(washer):
        s, r = Shape(), .01
        if washer:
            s.lathe([(r * 1.45, 0), (r * 1.45, r * .16), (r * 1.3, r * .28), (r * .9, r * .28)], "steel", 14, open_=True)
        s.lathe([(r, r * .2 if washer else 0), (r, r * .85), (r * .86, r * 1.05)], "steel", 6, open_=True)
        s.cap(r * .86, r * 1.05, "steel", 6)
        return s
    screw = Shape()
    screw.lathe([(.01, 0), (.0092, .004), (.0062, .0062)], "steel", 10, open_=True)
    screw.cap(.0062, .0062, "steel", 10)
    screw.cap(.0034, .0066, "dark", 6)
    foot = Shape()
    foot.lathe([(.036, 0), (.036, .009), (.033, .014), (.018, .014)], "rubber", 18, open_=True)
    foot.lathe([(.022, .014), (.020, .022), (.012, .026)], "steel", 16, open_=True)
    foot.lathe([(.0085, .02), (.0085, .07)], "zinc", 8, open_=True)
    foot.lathe([(.017, .052), (.017, .066), (.013, .068)], "steel", 6)
    grip, a, b, r = Shape(), .0675, .030, .0062
    grip.tube([(-a, 0, 0), (-a, b * .55, 0), (-a + b * .13, b * .87, 0), (-a + b * .45, b, 0), (a - b * .45, b, 0), (a - b * .13, b * .87, 0), (a, b * .55, 0), (a, 0, 0)], r, "steel", 8, caps=False)
    for x in (-a, a):
        grip.lathe([(r * 1.7, 0), (r * 1.7, .003), (r * 1.2, .005)], "steel", 12, (x, 0, 0), open_=True)
    cup = Shape()  # the socket of a small bulb
    cup.lathe([(.030, 0), (.030, .004), (.024, .008), (.022, .024), (.018, .024), (.018, .012), (0, .012)], "steel", 14, open_=True)
    rib = Shape()  # one ring of a hose
    with aside():
        rib.lathe([(.0500, -.0125), (.0575, -.0095), (.0610, -.0045), (.0610, .0045), (.0575, .0095), (.0500, .0125)], "rubber", 20, open_=True)
    pull, lock, label = Shape(), Shape(), Shape()  # what is on a drawer, drawn as you see it
    with aside():
        for s in (pull, lock, label):
            s.M = turn(rx=-math.pi / 2)
        hole = rounded(.106, .027, .006, n=3)
        pull.sheet(rounded(.124, .044, .010), 0, .0036, "steel", .0013, [hole], back=False)
        pull.flat(hole, .0007, "dark")
        pull.box(.106, .0085, .0125, (0, .0095, .0078), "steel", .0028, 2)
        lock.lathe([(.0115, 0), (.0115, .0026), (.0100, .0040), (.0078, .0040), (.0074, .0030), (0, .0030)], "steel", 16, axis="z", open_=True)
        lock.box(.0022, .0090, .0006, (0, 0, .0033), "dark", 0)
        hole = rounded(.092, .026, .002, n=2)
        label.sheet(rounded(.108, .040, .005, n=3), 0, .0030, "steel", .0010, [hole], back=False)
        label.flat(hole, .0008, "paper")
        for y, long in ((.0045, .058), (-.0050, .040)):
            label.flat([(-.036, y - .0013), (-.036 + long, y - .0013), (-.036 + long, y + .0013), (-.036, y + .0013)], .0013, "ink")
    rivet = Shape()
    rivet.lathe([(.010, 0), (.0085, .0042), (.0045, .0066), (0, .0072)], "steel", 7, open_=True)
    model("repeats", pull=pull, lock=lock, label=label, rib=rib, rivet=rivet, cup=cup, bolt=head(True), nut=head(False), screw=screw, foot=foot, handle=grip)


# ---------- from shapes to objects ----------
made = {}


def material(name):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    look = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    look.inputs["Roughness"].default_value = .1 + .1 * len(bpy.data.materials)  # two that look the same would become one in the file
    if name == "pine":
        t = m.node_tree.nodes.new("ShaderNodeTexImage")
        t.image = made["pine"]
        m.node_tree.links.new(t.outputs["Color"], look.inputs["Base Color"])
    return m


def normals(bm, strong):
    """Flat faces stay flat, and the narrow ones at their edges take the light around the corner."""
    out, lean = [], math.cos(math.radians(50))
    bm.normal_update()
    sizes = {f: f.calc_area() for f in bm.faces}
    for f in bm.faces:
        for l in f.loops:
            if f[strong]:
                out.append(f.normal.copy())
                continue
            near = [g for g in l.vert.link_faces if g.normal.dot(f.normal) > lean]
            hard = [g for g in near if g[strong]]
            n = sum(((g.normal * sizes[g]) for g in (hard or near)), Vector())
            out.append(n.normalized() if n.length > 1e-12 else f.normal.copy())
    return out


def model(name, **parts):
    """parts: name = (shape, where its origin is, what it hangs from, how it is turned) or a shape at the origin. They hang from an empty with the model's name."""
    root = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(root)
    nodes = {"": root}
    for key, what in parts.items():
        shape, at, *more = what if isinstance(what, tuple) else (what, (0, 0, 0))
        part = f"{name}-{key}"
        bm = shape.bm
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        split = normals(bm, shape.strong)
        me = bpy.data.meshes.new(part)
        bm.transform(Z_UP)
        bm.to_mesh(me)
        bm.free()
        for m in shape.mats:
            me.materials.append(material(m))
        me.shade_smooth()
        me.normals_split_custom_set([Z_UP.to_3x3() @ n for n in split])
        o = bpy.data.objects.new(part, me)
        bpy.context.scene.collection.objects.link(o)
        nodes[key] = o
        o.parent = nodes[(more[0] or "") if more else ""]
        o.matrix_local = Z_UP @ Matrix.Translation(at) @ turn(*(more[1] if len(more) > 1 else (0, 0, 0))) @ Z_UP.inverted()
        text = lambda v: f"{v:.4f}".rstrip("0").rstrip(".").replace("-0.", "-.").removeprefix("0") or "0"
        if shape.links:
            o["more"] = ";".join(" ".join([k, *map(text, v)]) for k, *v in shape.links)
        if shape.twice:
            o["twice"] = 1
        made.setdefault("links", []).append((o, shape.links, shape.twice))
        made.setdefault("count", []).append((name, key, sum(len(p.vertices) - 2 for p in me.polygons)))
    return root


def pack():
    """For the file: every part becomes an empty with a number, and all their faces go together in one mesh, so the file is not full of tables of contents.
    A face knows its number by its uv: 4 further up for each part. Parts that are the same share a number."""
    parts, seen, at, faces, slots, uvs, light = [o for o, *_ in made["links"]], {}, [], [], [], [], []
    names = list(bpy.data.materials.keys())
    twins = {}
    for o in parts:
        me, name = o.data, o.name
        n = len(me.loops)
        co, uv, no = np.empty(len(me.vertices) * 3, "f"), np.empty(n * 2, "f"), np.empty(n * 3, "f")
        me.vertices.foreach_get("co", co)
        me.uv_layers[0].uv.foreach_get("vector", uv)
        me.corner_normals.foreach_get("vector", no)
        key = (co.tobytes(), uv.tobytes())
        if key not in seen:
            number = seen[key] = len(seen)
            base = len(at) and sum(map(len, at)) // 3
            at.append(co)
            uv[1::2] += 4 * number
            uvs.append(uv)
            light.append(no)
            for f in me.polygons:
                faces.append([base + v for v in f.vertices])
                slots.append(names.index(me.materials[f.material_index].name))
        o.name = f"{name}~"
        e = twins[o] = bpy.data.objects.new(name, None)
        bpy.context.scene.collection.objects.link(e)
        e["id"] = seen[key]
        for k in ("more", "twice"):
            if k in o:
                e[k] = o[k]
        e.parent = twins.get(o.parent, o.parent)
        e.matrix_local = o.matrix_local
    me = bpy.data.meshes.new("pack")
    me.from_pydata(np.concatenate(at).reshape(-1, 3), [], faces)
    for n in names:
        me.materials.append(bpy.data.materials[n])
    me.polygons.foreach_set("material_index", slots)
    me.uv_layers.new(name="UVMap").uv.foreach_set("vector", np.concatenate(uvs))
    me.shade_smooth()
    me.normals_split_custom_set(np.concatenate(light).reshape(-1, 3))
    all_ = bpy.data.objects.new("pack", me)
    bpy.context.scene.collection.objects.link(all_)
    for o in bpy.context.scene.objects:
        o.select_set(o not in twins)

    def undo():
        for o, e in twins.items():
            name = e.name
            bpy.data.objects.remove(e)
            o.name = name
        bpy.data.objects.remove(all_)
    return undo


def painted(page):
    """Gives the paint its colours in the .blend too. They live in the page's module, so there is one list of them."""
    rows = [re.search(rf"\b{t}: \[\"#(\w{{6}})\", ([\d.]+), ([\d.]+), ([\d.]+)\]", page).groups() for t in TONES]
    look = next(n for n in bpy.data.materials["paint"].node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    tree = bpy.data.materials["paint"].node_tree
    for name, space in (("tones", "sRGB"), ("finish", "Non-Color")):
        i = bpy.data.images.new(name, 32, 1)
        i.colorspace_settings.name = space
        i.pixels[:] = [v for k in range(len(rows)) for v in ((*[int(rows[k][0][j:j + 2], 16) / 255 for j in (0, 2, 4)], 1) if name == "tones" else (float(rows[k][3]), float(rows[k][1]), float(rows[k][2]), 1))] + [0] * 4 * (32 - len(rows))
        i.pack()
        t = tree.nodes.new("ShaderNodeTexImage")
        t.image, t.interpolation = i, "Closest"
        if name == "tones":
            tree.links.new(t.outputs["Color"], look.inputs["Base Color"])
        else:
            split = tree.nodes.new("ShaderNodeSeparateColor")
            tree.links.new(t.outputs["Color"], split.inputs["Color"])
            for a, b in (("Red", "Coat Weight"), ("Green", "Roughness"), ("Blue", "Metallic")):
                tree.links.new(split.outputs[a], look.inputs[b])
    for name, rough in (("pine", .5), ("lamp", .2), ("glass", .05), ("sheet", .8)):
        m = next(n for n in bpy.data.materials[name].node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        m.inputs["Roughness"].default_value = rough
        if name == "glass":
            m.inputs["Alpha"].default_value = .22


def lined_up():
    """In the .blend the models stand beside each other."""
    x = 0
    for o in [o for o in bpy.context.scene.objects if not o.parent]:
        o.location.x = x
        x += 4


def unfold():
    """Puts the repeated parts in their places for the .blend. The .glb leaves that to the page."""
    link = bpy.context.scene.collection.objects.link
    for o, links, twice in made["links"]:
        for kind, *v in links:
            c = bpy.data.objects.new(f"{o.name}~{kind}", bpy.data.objects[f"repeats-{kind}"].data)
            link(c)
            c.parent = o
            c.matrix_local = Z_UP @ Matrix.Translation(v[:3]) @ UP.rotation_difference(V(*v[3:6])).to_matrix().to_4x4() @ Matrix.Scale(v[6], 4) @ Z_UP.inverted()
        if twice:
            for c in [o, *[c for c in o.children if "~" in c.name]]:
                d = bpy.data.objects.new(f"{c.name}~back", c.data)
                link(d)
                d.parent = o
                d.matrix_local = Matrix.Scale(-1, 4, V(0, 1, 0)) @ (Matrix() if c is o else c.matrix_local)
