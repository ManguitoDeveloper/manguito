"""The small things: the scouts' table, the books, the test bench, and the tools somebody holds."""
import math, os, re
import bmesh
from mathutils import Vector
from shapes import aside, boards, DESK, TAU, Shape, V, arc, borrowed, fillet, model, rnd, rounded, turn

P = math.pi


def bound(s, long, high, deep, at, yaw, tone):
    """A closed book on its side, its back to +x, sewn into boards that stand out around the pages."""
    t, w, h = .0055, long / 2, high / 2
    back = [(w - .012, -h), (w - .002, -h * .72), (w + .001, 0), (w - .002, h * .72), (w - .012, h)]
    inner = [(w - .012, h - t), (w - .008, h * .6), (w - .006, 0), (w - .008, -h * .6), (w - .012, -h + t)]
    with s.at(*at, ry=yaw):
        s.sheet([(-w, -h), *back, (-w, h), (-w, h - t), *inner, (-w, -h + t)], -deep / 2, deep / 2, tone, .0008)
        s.box(long - .020, high - 2 * t + .0004, deep - .014, (-.004, 0, 0), "paper", 0)
        for x in (w - .030, w - .044):
            s.box(.004, .0012, deep - .02, (x, h + .0001, 0), "sun", 0)


LAND = [  # the coasts, as longitude and latitude
    [(-166, 66), (-156, 71), (-128, 70), (-110, 68), (-95, 69), (-83, 68), (-93, 61), (-91, 57), (-82, 55), (-79, 52), (-77, 58), (-71, 61), (-64, 58), (-56, 52), (-65, 48), (-67, 44), (-74, 40), (-76, 35), (-81, 31), (-80, 26), (-84, 29), (-90, 30), (-97, 27), (-97, 21), (-91, 18), (-87, 20), (-88, 16), (-83, 13), (-80, 8.5), (-85, 9), (-93, 15), (-105, 20), (-112, 28), (-119, 34), (-124, 41), (-125, 48), (-133, 56), (-148, 60), (-161, 56), (-160, 61)],
    [(-44, 60), (-52, 66), (-57, 75), (-68, 78), (-50, 82), (-26, 82), (-20, 74), (-33, 68)],
    [(-78, 8), (-72, 12), (-62, 10), (-51, 4), (-44, -2), (-35, -6), (-39, -14), (-41, -22), (-48, -26), (-54, -34), (-62, -39), (-66, -46), (-69, -54), (-74, -50), (-73, -38), (-71, -28), (-71, -18), (-77, -12), (-81, -5), (-79, 1)],
    [(-6, 35), (10, 37), (20, 32), (32, 31), (36, 22), (43, 12), (51, 11), (46, 3), (40, -4), (40, -14), (35, -22), (31, -30), (20, -35), (15, -26), (12, -16), (13, -6), (9, 3), (-1, 5), (-8, 5), (-16, 13), (-17, 21), (-10, 30)],
    [(-9, 37), (-9, 43), (-1, 44), (-4, 48), (4, 52), (9, 57), (6, 61), (13, 66), (25, 71), (40, 67), (55, 69), (70, 72), (85, 74), (105, 77), (125, 73), (150, 71), (178, 68), (170, 61), (163, 57), (157, 52), (155, 59), (142, 59), (137, 54), (140, 47), (130, 42), (128, 36), (124, 39), (119, 38), (121, 31), (117, 24), (108, 21), (109, 13), (105, 10), (101, 12), (103, 2), (99, 7), (97, 16), (91, 22), (85, 19), (80, 14), (77, 8), (73, 18), (67, 25), (58, 25), (59, 21), (52, 16), (43, 14), (39, 21), (35, 29), (36, 36), (28, 37), (26, 40), (22, 37), (19, 42), (14, 43), (9, 44), (3, 42), (-1, 37), (-6, 36)],
    [(114, -22), (122, -17), (130, -12), (136, -12), (139, -17), (142, -11), (146, -19), (153, -27), (150, -37), (140, -38), (131, -32), (115, -34)],
]


def continent(s, coast, n=3, r=.1667):
    """Land on the globe: a smooth line through the points, filled, and cut fine enough to lie on the ball."""
    ball = lambda lon, lat: V(math.cos(math.radians(lat)) * math.sin(math.radians(lon)), math.sin(math.radians(lat)), math.cos(math.radians(lat)) * math.cos(math.radians(lon)))
    points = [ball(*p) for p in coast]
    mid = sum(points, V(0, 0, 0)).normalized()
    e = V(0, 1, 0).cross(mid).normalized()
    up = mid.cross(e)
    flat = [V(p.dot(e), p.dot(up), 0).normalized() * mid.angle(p) for p in points]
    line, m = [], len(flat)
    for i in range(m):
        a, b, c, d = (flat[(i + k) % m] for k in (-1, 0, 1, 2))
        for j in range(n):
            t = j / n
            line.append((b * 2 + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t * t + (b * 3 - a - c * 3 + d) * t ** 3) / 2)
    one = bmesh.new()
    one.faces.new([one.verts.new(p) for p in line])
    for way in (V(1, 0, 0), V(0, 1, 0)):
        for k in range(-11, 12):
            bmesh.ops.bisect_plane(one, geom=one.verts[:] + one.edges[:] + one.faces[:], plane_co=way * k * .17, plane_no=way)
    bmesh.ops.triangulate(one, faces=one.faces[:])
    for v in one.verts:
        d = v.co.length
        v.co = (mid * math.cos(d) + (e * v.co.x + up * v.co.y) * (math.sin(d) / d if d > 1e-6 else 1)) * r
    one.normal_update()
    for f in one.faces:
        if f.normal.dot(f.calc_center_median()) < 0:
            f.normal_flip()
    for f in one.faces:
        f.tag = False
    with aside():
        s.put(one, "land", fix=False)


def table():
    s, X, Z = Shape(), .72, -.8
    s.lathe([(.225, 0), (.225, .010), (.215, .018), (.060, .034), (.034, .046), (.030, .060), (.030, .700), (.046, .712), (.046, .724)], "black", 40, (X, 0, Z), open_=True)
    s.lathe([(.228, 0), (.228, .006)], "rubber", 40, (X, 0, Z), open_=True)
    for a in (.3, .3 + P / 2):
        with s.at(X, .728, Z, ry=a):
            s.box(.62, .018, .034, mat="black", r=.004)
    disc = lambda r: arc(0, 0, r, 0, TAU, 56)[:-1]
    s.sheet(disc(.42), .738, .790, "pine", .004, at=(X, 0, Z), rot=(-P / 2, 0, 0), seg=2)
    s.lathe([(.4205, .7445), (.4225, .746), (.4225, .758), (.4205, .7595)], "black", 56, (X, 0, Z), open_=True)
    y = .790
    for tone, long, high, yaw in (("palm", .34, .066, .03), ("kraft", .30, .044, -.08), ("print", .32, .058, .12), ("mango", .27, .036, -.05), ("graphite", .30, .046, .09)):
        bound(s, long, high, .22, (.52, y + high / 2, -.78), yaw, tone)
        y += high + .0005
    with s.at(.93, 0, -.78):
        s.lathe([(.100, .790), (.100, .797), (.094, .803), (.040, .812), (.016, .824), (.011, .836), (.011, .893)], "black", 32, open_=True)
        with s.at(0, 1.07, 0, rz=.35):                               # the meridian it hangs in
            s.tube([(.181 * math.sin(a), .181 * math.cos(a), 0) for a in ((P + .36) * i / 28 for i in range(29))], .0052, "steel", 8)
            for y2 in (-1, 1):
                s.rod(.009, .020, (0, y2 * .181 - .010, 0), "steel", 10, .002)
    g = Shape()
    g.ball(.165, mat="sea", seg=32)
    g.lathe([(.1655, -.0012), (.1655, .0012)], "print", 36, open_=True)
    for line in LAND:
        continent(g, line)
    for lon, lat, wide, high, lean in ((-3, 54, 3, 5, -.3), (138, 37, 3, 8, -.6), (47, -19, 3, 7, -.3), (114, 1, 6, 6, .4), (102, 0, 2.5, 8, .8), (141, -5, 9, 4, -.3), (173, -41, 3, 8, -.6), (-78, 21, 6, 1.6, -.3)):
        continent(g, [(lon + (wide * math.cos(a) * math.cos(lean) - high * math.sin(a) * math.sin(lean)) / math.cos(math.radians(lat)), lat + wide * math.cos(a) * math.sin(lean) + high * math.sin(a) * math.cos(lean)) for a in (TAU * i / 7 for i in range(7))], 2)
    for _ in range(10):
        rnd.random()
    model("table", body=s, globe=(g, (.93, 1.07, -.78), "", (0, 0, .35)))


def pages(s, w, h, thick, z, lean):
    """The two halves of an open book: they rise from the fold and fall to the edge."""
    for k in (-1, 1):
        up = [(0, .002), (w * .05, thick * .72), (w * .16, thick), (w * .40, thick * .93), (w * .72, thick * .74), (w, thick * .56)]
        line = [(x, y) for x, y in up]
        rows = [[(k * x, yy, z + y + x * lean) for x, y in line] for yy in (-h / 2, h / 2)]
        s.grid(rows if k > 0 else [r[::-1] for r in rows], "paper")
        for yy, front in ((-h / 2, True), (h / 2, False)):
            top, low = [(k * x, yy, z + y + x * lean) for x, y in line], [(k * x, yy, z + x * lean) for x, _ in line]
            a, b = (low, top) if front == (k > 0) else (top, low)
            s.grid([a, b], "paper")
        x, y = line[-1]
        edge = [[(k * x, yy, z + x * lean), (k * x, yy, z + y + x * lean)] for yy in ((-h / 2, h / 2) if k < 0 else (h / 2, -h / 2))]
        s.grid(edge[::-1], "paper")


def books():
    s = Shape()                                                         # the one that is read in the air
    for k in (-1, 1):
        s.box(.166, .228, .0055, (k * .0865, 0, .026 * .5 - .004), "palm", .0015, rot=(0, -k * .3, 0))
    s.box(.020, .228, .0055, (0, 0, -.0125), "palm", .0015)
    pages(s, .157, .210, .024, -.0065, .309)
    s.box(.007, .235, .0012, (.012, -.014, .0225), "mango", 0)
    model("book", body=s)
    b = Shape()                                                         # the one of the notes, on its stand
    for k in (-1, 1):
        b.box(.248, .334, .007, (k * .131, 0, .0005), "palm", .002, rot=(0, -k * .1, 0))
        for y in (-.150, .150):
            b.box(.030, .030, .0082, (k * .241, y, .0115), "steel", .001, rot=(0, -k * .1, 0))
    b.box(.026, .334, .007, (0, 0, -.0125), "palm", .002)
    for k in (-1, 1):                                                   # flat pages, so what is written lies on them
        b.box(.234, .312, .017, (k * .1185, 0, .0055), "paper", .0015, rot=(0, -k * .1, 0))
    b.sheet(fillet([(-.040, 0, .004), (.050, 0, .008), (.050, .030, .003), (.044, .030, 0), (.044, .006, .004), (-.040, .006, 0)], 3), -.20, .20, "steel", .001, at=(0, -.1755, -.002), rot=(0, -P / 2, 0))
    b.sheet(rounded(.36, .26, .02), -.030, -.024, "black", .001, [rounded(.24, .15, .02)], at=(0, -.02, 0))
    b.box(.050, .27, .006, (0, -.055, -.080), "black", .002, rot=(.40, 0, 0))
    b.rod(.005, .07, (-.035, .058, -.034), "steel", 10, .001, "x")
    model("ledger", body=b)


def folder(s, tone, tab):
    """A card folder with its paper, .2 high and .25 deep, its face to -x."""
    for x, h in ((-.0065, .188), (.0065, .200)):
        s.box(.0022, h, .25, (x, (h - .2) / 2, 0), tone, 0)
    s.box(.0095, .180, .236, (0, -.004, 0), "paper", 0)
    s.sheet(fillet([(-.036, 0, 0), (.036, 0, 0), (.028, .022, .006), (-.028, .022, .006)], 2), -.0011, .0011, tab, 0, at=(.0065, .0995, .07 * {"sun": -1, "palm": 0, "mango": 1, "print": .5, "enamel": -.5}[tab]), rot=(0, P / 2, 0))


def rack():
    s = Shape()                                                          # a tray of folded sheet metal
    s.box(.488, .005, .312, (0, .0065, 0), "locker", .001)
    s.box(.440, .004, .270, (0, .0020, 0), "rubber", 0)
    side = fillet([(-.155, 0, .008), (.155, 0, .008), (.155, .080, .014), (.02, .160, .03), (-.155, .160, .014)])
    for k in (-1, 1):
        s.sheet(side, -.0015, .0015, "locker", 0, [rounded(.016, .070, .008, x, .070, 3) for x in (-.105, -.065, -.025)], at=(k * .2465, .004, 0), rot=(0, -P / 2, 0))
        s.tube([(k * .2465, y + .004, x) for x, y in side], .0032, "locker", 6, closed=True)
        for z in (-.13, .13):
            s.rivet((k * .248, .022, z), (k, 0, 0), .0042)
    for z, high in ((.1535, .082), (-.1535, .154)):
        s.box(.490, high, .003, (0, .004 + high / 2, z), "locker", 0)
        s.rod(.0036, .490, (-.245, .004 + high, z), "locker", 8, 0, "x")
    with s.at(-.13, .045, .1552):
        s.link("label", (0, 0, 0), (0, 0, 1), 1)
    for i, tab in enumerate(("palm", "sun", "enamel", "print", "palm")):
        with s.at(-.19 + i * .042, .125, 0, rz=.1):
            folder(s, "kraft", tab)
    cards = {}
    for i, tab in enumerate(("sun", "palm", "mango")):
        c = Shape()
        folder(c, "kraft", tab)
        cards[f"card{i + 1}"] = (c, (.035 + i * .045, .125, 0), "", (0, 0, .1))
    model("rack", body=s, **cards)


def bench():
    s = Shape()
    s.box(1.22, .040, .62, (0, .765, 0), "pine", .004, 2)
    X, Z = .54, .24
    for x in (-X, X):
        for z in (-Z, Z):
            s.box(.042, .690, .042, (x, .405, z), "black", .004)
            s.lathe([(.030, 0), (.030, .008), (.024, .013), (.012, .016), (.012, .062)], "rubber", 16, (x, 0, z), open_=True)
            s.bolt((x + math.copysign(.021, x), .700, z), (math.copysign(1, x), 0, 0), .009)
        s.box(.036, .036, 2 * Z - .042, (x, .725, 0), "black", .003)
        s.box(.030, .030, 2 * Z - .042, (x, .20, 0), "black", .003)
    for z in (-Z, Z):
        s.box(2 * X - .042, .036, .036, (0, .725, z), "black", .003)
    s.box(2 * X - .012, .018, .40, (0, .224, 0), "pine", .003)
    with s.at(-.36, .7125, Z + .018):                                    # a power strip under the edge of the top
        s.box(.26, .030, .020, (0, 0, .010), "graphite", .004)
        for i in range(3):
            s.lathe([(.0105, 0), (.0105, .0015), (.0085, .0015)], "steel", 14, (-.075 + i * .062, 0, .020), "z", open_=True)
            s.flat(arc(0, 0, .0086, 0, TAU, 12)[:-1], .0205, "dark", (-.075 + i * .062, 0, 0))
        s.box(.018, .014, .005, (.105, 0, .021), "mango", .002)
    model("bench", body=s)


def mug():
    s, R, T, k = Shape(), .078, .15, .7
    with s.at(k=k):
        s.lathe([(.058, 0), (.066, 0), (.0745, .0045), (R, .0125), (R, .05), (R + .002, T - .006), (R + .001, T - .001), (R - .004, T + .001), (R - .010, T - .002), (R - .011, T - .02)], "enamel", 40, open_=True)
        s.lathe([(R - .0108, T - .017), (0, T - .0178)], "coffee", 32, open_=True)
        s.tube([(R - .006 + .045 * math.sin(a), T * .5 + .044 * math.cos(a), 0) for a in (P * i / 14 for i in range(15))], .0125, "enamel", 10, caps=False)
        logo, printed = borrowed("logo", "printed")
        for f in (logo, printed):
            f.__globals__.update(re=re, os=os, Vector=Vector, bmesh=bmesh, HERE=DESK)
        one = bmesh.new()
        printed(one, R, T * .5, .088, 0)
        one.transform(turn(rx=-P / 2))
        s.put(one, lambda f: ("leaf", "low", "top")[f.material_index], fix=False)
    model("mug", body=s)


def holders():
    b = Shape()                                                          # the bin for paper
    b.lathe([(.150, .012), (.153, .010), (.160, .022), (.184, .392)], "graphite", 48, open_=True)
    b.lathe([(.178, .392), (.152, .030), (0, .030)], "dark", 40, open_=True)
    b.tube([(.183 * math.cos(TAU * k / 48), .394, .183 * math.sin(TAU * k / 48)) for k in range(48)], .0075, "steel", 7, closed=True)
    b.lathe([(.158, 0), (.158, .012), (.152, .016)], "rubber", 40, open_=True)
    for y in (.130, .270):
        r = .160 + .024 * (y - .022) / .37
        b.lathe([(r, y - .006), (r + .0025, y - .003), (r + .0025, y + .003), (r + .0005, y + .006)], "graphite", 48, open_=True)
    b.sheet(rounded(.074, .074, .010), 0, .002, "enamel", .0006, at=(0, .200, .1728), rot=(.065, 0, 0), back=False)
    for k in range(3):                                                   # goes round: what it is for
        with b.at(0, .200, .1752, rx=.065):
            with b.at(rz=TAU * k / 3):
                b.flat([(-.014, .0125), (.004, .0125), (.004, .0075), (.0145, .0165), (.004, .0255), (.004, .0205), (-.014, .0205)], 0, "palm")
    model("bin", body=b)
    s, paint = Shape(), Shape()                                          # a tin of paint
    s.lathe([(.090, .004), (.094, 0), (.097, .004), (.097, .010), (.094, .012), (.094, .143), (.097, .145), (.0985, .150), (.096, .155), (.089, .155), (.086, .150), (.086, .122)], "steel", 40, open_=True)
    s.lathe([(.0946, .030), (.0948, .031), (.0948, .118), (.0946, .119)], "enamel", 40, open_=True)
    for x in (-1, 1):
        s.lathe([(.013, 0), (.013, .004), (.006, .008), (0, .0085)], "steel", 14, (x * .0945, .125, 0), "x", rot=turn(rz=-x * P / 2), open_=True)
    s.tube([(.102 * math.cos(a), .125 - .085 * math.sin(a) * .55, .118 * math.sin(a)) for a in (P * i / 16 for i in range(17))], .0024, "zinc", 5)
    paint.lathe([(.0955, .058), (.0957, .059), (.0957, .092), (.0955, .093)], "mango", 40, open_=True)
    paint.lathe([(.0862, .130), (0, .1302)], "mango", 32, open_=True)
    paint.sheet(fillet([(-.012, .150, 0), (.014, .150, 0), (.012, .112, .003), (.004, .098, .003), (.001, .112, .002), (-.006, .121, .003)], 2), .0975, .0992, "mango", 0)
    model("pot", body=s, paint=paint)
    c = Shape()                                                          # a clipboard, .24 x .31
    c.sheet(rounded(.24, .31, .014), -.0065, -.0010, "pine", .0015, grain="y")
    c.sheet(rounded(.216, .270, .002, 0, -.010), -.0010, .0006, "paper", 0, back=False)
    c.sheet(fillet([(-.055, .118, .005), (.055, .118, .005), (.050, .141, .006), (.022, .144, .006), (.016, .160, .010), (-.016, .160, .010), (-.022, .144, .006), (-.050, .141, .006)], 3), .0006, .0075, "steel", .0015, [arc(0, .1505, .0045, 0, TAU, 10)[:-1]])
    c.rod(.0045, .086, (-.043, .137, .0085), "graphite", 10, .001, "x")
    leaf = Shape()
    leaf.flat(rounded(.216, .270, .002, 0, -.010), 0, "sheet", uv=True)
    model("clipboard", body=c, sheet=(leaf, (0, 0, .0010)))
    f = Shape()                                                          # the socket the drill gets its power from
    f.sheet(rounded(.22, .18, .014), 0, .010, "black", .002, rot=(-P / 2, 0, 0))
    f.box(.034, .10, .034, (0, .055, 0), "steel", .004)
    f.box(.176, .150, .080, (0, .176, 0), "graphite", .010, 2)
    f.box(.150, .124, .004, (0, .176, .0410), "sun", .0015)
    for x in (-.034, .034):
        f.lathe([(.027, .043), (.027, .047), (.0245, .049), (.0225, .049), (.0205, .044)], "black", 24, (x, .185, 0), "z", open_=True)
        f.flat(arc(0, 0, .0206, 0, TAU, 18)[:-1], .0442, "dark", (x, .185, 0))
    for x in (-.064, .064):
        f.screw((x, .125, .0430), r=.0055)
    model("socket", body=f)
    p = Shape()                                                          # its plug: the pins look to -x, the cable leaves at +x
    p.lathe([(.0205, .018), (.0225, .021), (.0225, .046), (.018, .054), (.0165, .072), (.0115, .092), (.0085, .118)], "mango", 20, axis="x")
    for y in (.080, .090, .100):
        p.lathe([(.0125, y - .002), (.0135, y), (.0125, y + .002)], "mango", 12, axis="x", open_=True)
    for z in (-.0095, .0095):
        p.rod(.0030, .020, (-.001, 0, z), "steel", 8, .001, "x")
    model("plug", body=p)


def held():
    """Tools: the origin is where today's code holds them."""
    h = Shape()
    h.lathe([(.0125, -.112), (.0165, -.106), (.0170, -.060), (.0150, -.010), (.0120, .060), (.0115, .135)], "pine", 18)
    h.lathe([(.0171, -.100), (.0178, -.096), (.0178, -.040), (.0160, -.018), (.0155, -.014)], "rubber", 18, open_=True)
    h.sheet(fillet([(-.028, .132, .004), (.026, .132, .004), (.026, .178, .004), (-.028, .178, .004)]), -.0145, .0145, "graphite", .003)
    h.lathe([(.0145, .026), (.0115, .030), (.0115, .044), (.0190, .049), (.0205, .053), (.0205, .070), (.0185, .073)], "steel", 24, (0, .155, 0), "x")
    claw = fillet([(-.026, .143, 0), (-.026, .176, 0), (-.052, .172, .02), (-.082, .150, .010), (-.080, .146, .002), (-.054, .154, .02)], 3)
    for z in (-.0095, .0095):
        h.sheet(claw[::-1], z - .0045, z + .0045, "steel", .0012)
    h.lathe([(.0085, .178), (.0085, .1800), (.006, .1815)], "steel", 12)
    model("hammer", body=h)

    d = Shape()                                                          # the bit looks to +x at y .045
    d.sheet(fillet([(-.078, .012, .010), (.040, .012, .006), (.040, .078, .006), (-.078, .080, .016)]), -.026, .026, "palm", .007, seg=2)
    d.box(.004, .046, .030, (-.0785, .046, 0), "dark", .001)
    for k in range(4):
        d.box(.028, .0032, .054, (-.052, .032 + k * .009, 0), "dark", 0)
    d.lathe([(.0245, .038), (.0245, .058), (.0225, .060)], "black", 24, (0, .045, 0), "x")
    d.lathe([(.0215, .060), (.0215, .084), (.0125, .104)], "graphite", 20, (0, .045, 0), "x")
    for k in range(10):
        a = TAU * k / 10
        d.box(.018, .0018, .0022, (.072, .045 + .0215 * math.cos(a), .0215 * math.sin(a)), "dark", 0, rot=(a, 0, 0))
    d.lathe([(.0036, .104), (.0036, .160), (0, .170)], "steel", 8, (0, .045, 0), "x", open_=True)
    d.sheet(fillet([(-.036, .016, 0), (.012, .016, 0), (.008, -.090, .006), (-.034, -.090, .006)][::-1]), -.0165, .0165, "graphite", .006, seg=2)
    d.sheet(fillet([(-.0385, .006, 0), (-.030, .006, 0), (-.0265, -.080, 0), (-.0365, -.080, .004)][::-1]), -.0145, .0145, "rubber", .003)
    d.sheet(fillet([(.008, .012, 0), (.021, .012, .003), (.016, -.016, .004), (.007, -.016, 0)][::-1]), -.006, .006, "mango", .002)
    d.box(.092, .038, .058, (-.010, -.109, 0), "black", .006, 2)
    d.box(.094, .008, .060, (-.010, -.099, 0), "palm", .002)
    d.sheet(rounded(.040, .018, .003), 0, .0008, "enamel", 0, at=(-.010, -.113, .029), back=False)
    model("drill", body=d)

    r = Shape()
    r.lathe([(.030, -.085), (.036, -.080), (.036, .080), (.030, .085)], "mango", 28, axis="x")
    for x in (-1, 1):
        r.lathe([(.0285, .0852), (.0285, .0862), (.010, .0875), (0, .0880)], "steel", 16, rot=turn(rz=-x * P / 2), open_=True)
    r.tube([(.084, 0, 0), (.110, 0, 0), (.120, 0, .012), (.120, 0, .070), (.127, -.004, .086), (.150, -.020, .090), (.196, -.050, .090)], .0048, "steel", 8, 3)
    with r.at(.196, -.042, .09, rz=-1.95):
        r.lathe([(.0085, -.012), (.0125, -.004), (.0145, .010), (.0135, .030), (.0170, .080), (.0165, .125), (.0120, .142), (0, .145)], "pine", 18, open_=True)
        r.lathe([(.0040, -.0165), (.0105, -.016), (.0125, -.014), (.0135, .008), (.0135, .012)], "steel", 16, open_=True)
    model("roller", body=r)

    b = Shape()                                                          # a flat brush: bristles up, held at the origin
    b.sheet(fillet([(-.010, -.120, .009), (.010, -.120, .009), (.013, -.040, .02), (.012, .020, .02), (.028, .058, .010), (.028, .070, 0), (-.028, .070, 0), (-.028, .058, .010), (-.012, .020, .02), (-.013, -.040, .02)], 4), -.0065, .0065, "pine", .0035, [arc(0, -.106, .0035, 0, TAU, 8)[:-1]], grain="y", seg=2)
    b.box(.062, .038, .018, (0, .084, 0), "steel", .003)
    for y in (.074, .094):
        b.box(.0632, .0028, .0192, (0, y, 0), "zinc", .001)
    b.sheet([(-.029, .100), (.029, .100), (.027, .150), (.012, .154), (-.006, .151), (-.026, .155)], -.0062, .0062, "kraft", .003)
    b.sheet([(-.0282, .132), (.0282, .132), (.0272, .1505), (.012, .1548), (-.006, .1518), (-.0262, .1558)], -.0066, .0066, "mango", .003)
    model("brush", body=b)

    m = Shape()
    m.ring(.075, .0068, "steel", axis="z", seg=48, sides=8)
    m.lathe([(.0765, -.009), (.0815, -.006), (.0815, .006), (.0765, .009)], "black", 48, axis="z", open_=True)
    m.lathe([(.0060, -.110), (.0060, -.078)], "steel", 12)
    m.lathe([(.010, -.258), (.0145, -.254), (.0155, -.235), (.0135, -.180), (.0125, -.125), (.0105, -.108)], "pine", 18)
    m.lathe([(.0115, -.112), (.0125, -.110), (.0125, -.104), (.0085, -.100)], "steel", 16)
    glass = Shape()
    glass.lathe([(.072, 0), (.050, .0038), (.025, .0062), (0, .007)], "glass", 32, axis="z", open_=True)
    model("magnifier", body=m, glass=glass)

    t = Shape()                                                          # its light leaves at +y .155
    t.lathe([(.0150, -.056), (.0165, -.053), (.0165, .066)], "graphite", 24)
    for y in (-.036, -.024, -.012, 0, .012, .024):
        t.lathe([(.0166, y - .0032), (.0176, y - .0018), (.0176, y + .0018), (.0166, y + .0032)], "rubber", 20, open_=True)
    t.lathe([(.0165, .066), (.0190, .070), (.0290, .102), (.0320, .108), (.0320, .148), (.0300, .152), (.0280, .152), (.0270, .148)], "graphite", 32, open_=True)
    for y in (.118, .128, .138):
        t.lathe([(.0322, y - .0016), (.0322, y + .0016)], "dark", 32, open_=True)
    t.lathe([(.0272, .147), (.010, .128), (0, .126)], "zinc", 24, open_=True)
    t.lathe([(.0165, -.0565), (.0150, -.0600), (.006, -.0610)][::-1], "mango", 20, open_=True)
    t.box(.010, .018, .005, (0, .050, .0170), "mango", .002)
    light = Shape()
    light.lathe([(.0278, .1485), (.0140, .1505), (0, .1512)], "lamp", 24, open_=True)
    model("torch", body=t, light=light)

    c = Shape()                                                          # its point is the origin
    c.lathe([(0, 0), (.0028, .0068)], "ink", 6, open_=True)
    c.lathe([(.0028, .0068), (.0128, .036)], "kraft", 6, open_=True)
    c.lathe([(.0128, .036), (.0132, .038), (.0132, .200)], "mango", 6, open_=True)
    c.lathe([(.0134, .198), (.0140, .200), (.0134, .206), (.0140, .212), (.0134, .218)], "steel", 14, open_=True)
    c.lathe([(.0126, .217), (.0126, .232), (.0095, .238), (0, .239)], "enamel", 14, open_=True)
    model("pencil", body=c)

    w = Shape()                                                          # an open spanner, its jaw around the origin
    jaw = [(.0165, -.034, .004), (.0300, -.030, .012), (.0400, .008, .02), (.0140, .052, .02), (.0100, .080, .02), (.0088, .215, .02), (.0175, .240, .014), (.0175, .268, .014), (0, .284, .014)]
    line = fillet(jaw + [(-x, y, r) for x, y, r in jaw[-2::-1]] + [(-.0165, .006, .006), (.0165, .006, .006)], 4)
    w.sheet(line, -.0075, .0075, "steel", .002, [arc(0, .254, .0095, 0, TAU, 12)[:-1]], rot=(0, P / 2, 0), seg=1)
    w.sheet(rounded(.0085, .110, .003, 0, .148), .0076, .0080, "zinc", 0, back=False, rot=(0, P / 2, 0))
    model("wrench", body=w)

    u = Shape()                                                          # reads what a box says; its window looks to +z
    u.sheet(fillet([(-.022, -.104, .010), (.016, -.110, .010), (.026, .030, 0), (-.018, .030, 0)], 4), -.017, .017, "graphite", .006, rot=(0, -P / 2, 0), seg=2)
    u.sheet(fillet([(-.036, .020, .014), (.122, .012, .008), (.134, .082, .010), (-.026, .084, .024)], 4), -.031, .031, "palm", .008, rot=(0, -P / 2, 0), seg=2)
    u.box(.062, .064, .012, (0, .0475, .130), "black", .005, rot=(-.17, 0, 0))
    u.sheet(fillet([(.020, .016, 0), (.034, .016, .004), (.028, -.018, .005), (.018, -.018, 0)], 2), -.007, .007, "mango", .002, rot=(0, -P / 2, 0))
    u.lathe([(.008, 0), (.008, .003), (0, .004)], "steel", 12, (0, .084, .02))
    ray = Shape()
    ray.box(.046, .038, .003, (0, .0485, .1362), "lamp", .001, rot=(-.17, 0, 0))
    model("scanner", body=u, light=ray)

    k = Shape()                                                          # the switch of the check gate
    k.lathe([(.0170, -.095), (.0215, -.090), (.0225, -.060), (.0205, .030), (.0235, .075), (.0235, .086)], "graphite", 22)
    for y in (-.060, -.040, -.020, 0, .020):
        k.lathe([(.0226, y - .004), (.0240, y - .002), (.0240, y + .002), (.0222, y + .004)], "rubber", 20, open_=True)
    k.lathe([(.034, .086), (.036, .088), (.036, .099), (.033, .102), (.024, .102)], "sun", 26, open_=True)
    k.lathe([(.024, .084), (.034, .0862)], "sun", 26, open_=True)
    q = Shape()
    q.lathe([(.022, 0), (.022, .016), (.018, .024), (0, .026)], "mango", 24, open_=True)
    model("switch", body=k, knob=(q, (0, .098, 0)))

    a = Shape()                                                          # the stamp: its face looks to -z
    a.lathe([(.086, 0), (.088, .003), (.088, .018)], "rubber", 40, axis="z")
    a.lathe([(.080, .0175), (.094, .0175), (.095, .020), (.095, .036), (.090, .042), (.034, .046)], "steel", 40, axis="z", open_=True)
    a.lathe([(.034, .046), (.026, .056), (.0165, .090), (.0175, .130), (.0300, .165), (.0370, .195), (.0330, .222), (.0180, .238), (0, .241)], "pine", 26, axis="z", open_=True)
    a.lathe([(.0345, .045), (.0360, .047), (.0330, .053), (.0290, .055)], "steel", 26, axis="z", open_=True)
    model("stamp", body=a)

    o = Shape()                                                          # what the rocket is waved off with
    o.lathe([(.0130, -.062), (.0160, -.058), (.0165, -.010), (.0145, .050), (.0100, .066)], "rubber", 18)
    o.box(.012, .020, .005, (0, .070, 0), "steel", .001)
    disc = lambda r: arc(0, .125, r, 0, TAU, 32)[:-1]
    o.sheet(disc(.058), -.0045, .0045, "mango", .002)
    for back in (0, P):
        with o.at(ry=back):
            o.flat(disc(.040), .0048, "enamel")
            o.flat(disc(.026), .0051, "mango")
    model("paddle", body=o)


def build():
    table()
    books()
    with boards(78):
        rack()
    bench()
    mug()
    holders()
    held()
