"""The rocket and its pad, the stage at the end, and the stands things are shown on."""
import math
from shapes import TAU, Shape, V, arc, fillet, flow, model, rounded, turn

P, FACE, SEG = math.pi, -.32, 48
STEP = TAU / SEG
DOOR = 11                                  # how many steps of the hull its door is wide
OPEN = FACE - DOOR * STEP / 2              # and where it begins


def smooth(points, n):
    return [(p.x, p.y) for p in flow([V(x, y, 0) for x, y in points], n)]


def rocket():
    hull = [(.17, 0), (.215, .045), (.245, .10), (.272, .16), (.297, .26), (.312, .38), (.3155, .50), (.312, .62), (.304, .72), (.286, .86), (.262, .97), (.247, 1.03)]
    s = Shape()
    low, high = 3, 8
    s.round_(hull, SEG, lambda i, j: low <= i < high and j < DOOR, "enamel", OPEN)
    s.round_([(.242, 1.03), (.246, 1.034), (.246, 1.056), (.242, 1.060)], SEG, mat="black")
    nose = smooth([(.243, 1.060), (.205, 1.17), (.140, 1.31)], 4)
    s.round_(nose, SEG, mat="palm")
    s.round_([(.1405, 1.311), (.143, 1.314), (.143, 1.324), (.139, 1.327)], SEG, mat="steel")
    s.round_([(.139, 1.327), (.110, 1.372), (.070, 1.415), (.034, 1.440), (.012, 1.449), (.0001, 1.4505)], 28, mat="mango")
    for y, r in ((.160, .2725), (.720, .3045), (.860, .2865)):      # where its plates meet
        s.round_([(r + .0004, y - .0016), (r + .0004, y + .0016)], SEG, (lambda i, j: j < DOOR) if y < .8 else (lambda i, j: False), "graphite", OPEN)
    for k in range(3):
        a = OPEN + (DOOR + 9 + k * 10) * STEP
        s.tube([(math.sin(a) * (r + .0004), y, math.cos(a) * (r + .0004)) for r, y in hull[3:]], .0016, "graphite", 4)
    radius = lambda y: next(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) for a, b in zip(hull, hull[1:]) if a[1] <= y <= b[1])
    side = lambda a, y: s.rivet((math.sin(a) * (radius(y) - .0004), y, math.cos(a) * (radius(y) - .0004)), (math.sin(a), 0, math.cos(a)))
    free = lambda a: DOOR * STEP + .10 < (a - OPEN) % TAU < TAU - .10
    for y in (.143, .737, .843, .877, 1.012):                       # every plate is riveted along its edges
        for k in range(36):
            a = OPEN + TAU * (k + .5) / 36
            near = abs((a - FACE + P) % TAU - P) * .28
            if (free(a) or y in (.143, .737)) and not (y in (.843, .877) and near < .115):
                side(a, y)
    for k in range(3):
        for y in (.26, .35, .44, .53, .62):
            side(OPEN + (DOOR + 9 + k * 10) * STEP + .055, y)
    inside = [(r - .012, y) for r, y in hull[low:high + 1]]
    s.round_(inside[::-1], SEG, mat="graphite")
    for y, r, up in ((.160, .262, -1), (.718, .294, 1)):
        s.flat(arc(0, 0, r, 0, TAU, 32)[:-1], 0, "black", (0, y, 0), (up * P / 2, 0, 0))
    edge = lambda j, out=.002: [(math.sin(OPEN + j * STEP) * (r + out), y, math.cos(OPEN + j * STEP) * (r + out)) for r, y in hull[low:high + 1]]
    for j in (0, DOOR):
        s.tube(edge(j), .0085, "steel", 8)
    for r, y in (hull[low], hull[high]):
        s.tube([(math.sin(OPEN + j * STEP) * (r + .002), y, math.cos(OPEN + j * STEP) * (r + .002)) for j in range(DOOR + 1)], .0085, "steel", 8)
    way = V(math.sin(FACE), .12, math.cos(FACE)).normalized()     # the porthole
    old, s.M = s.M, s.facing(V(math.sin(FACE) * .279, .865, math.cos(FACE) * .279), way)
    s.lathe([(.088, -.02), (.088, .010), (.082, .018), (.066, .018), (.062, .008)], "steel", 32, open_=True)
    s.lathe([(.063, .004), (.050, .010), (.026, .014), (0, .015)], "lens", 28, open_=True)
    for k in range(8):
        s.bolt((.076 * math.cos(TAU * k / 8), .017, .076 * math.sin(TAU * k / 8)), (0, 1, 0), .0052, False)
    s.M = old
    fin = [(.066, .40, 0), (.105, .335, .08), (.205, .14, .10), (.235, -.10, .022), (.175, -.115, .03), (.125, .030, .06), (.046, .085, 0), (.062, .20, 0), (.070, .30, 0)]
    for k in range(3):
        a = .95 + k * TAU / 3
        with s.at(ry=a):
            s.sheet(fillet(fin, 4), -.013, .013, "palm", .005, at=(.238, .075, 0))
            s.sheet(fillet([(.206, -.112, .012), (.238, -.114, .015), (.232, .01, 0), (.206, .01, 0)], 3), -.0145, .0145, "mango", .002, at=(.236, .078, 0))
            for z in (-.017, .017):                                 # the angles it is bolted to
                s.box(.010, .19, .018, (.3105, .330, z), "black", .002, rot=(0, 0, -.095))
    s.lathe([(.120, -.012), (.176, -.008), (.176, .010), (.168, .016)], "black", 40, open_=True)                 # the engine
    s.lathe([(.150, -.075), (.142, -.050), (.118, -.012), (.088, .010)], "steel", 36, open_=True)
    s.lathe([(.082, .008), (.112, -.014), (.137, -.050), (.145, -.076)], "dark", 36, open_=True)
    s.lathe([(.145, -.076), (.1455, -.079), (.150, -.078), (.150, -.075)], "steel", 36, open_=True)
    s.flat(arc(0, 0, .125, 0, TAU, 24)[:-1], -.011, "black", (0, 0, 0), (P / 2, 0, 0))
    for r, y in ((.126, -.022), (.141, -.046)):
        s.ring(r, .0042, "zinc", (0, y, 0), seg=36, sides=5)
    door = Shape()
    hinge = V(math.sin(OPEN + DOOR * STEP) * .318, 0, math.cos(OPEN + DOOR * STEP) * .318)
    with door.at(-hinge.x, 0, -hinge.z):
        gap = .16
        skin = [(r, y) for r, y in hull[low:high + 1]]
        skin[0], skin[-1] = (.2735, .1705), (.3050, .7095)
        a0, wide = OPEN + STEP * gap, STEP * (DOOR - 2 * gap)
        point = lambda r, y, t: (r * math.sin(a0 + wide * t), y, r * math.cos(a0 + wide * t))
        rim = [[point(r + .004, y, t / DOOR) for t in range(DOOR + 1)] for r, y in skin]
        back = [[point(r - .012, y, t / DOOR) for t in range(DOOR + 1)] for r, y in skin]
        door.grid(rim, "palm")
        door.grid([row[::-1] for row in back], "graphite")
        for a, b in ((rim[0], back[0]), (back[-1], rim[-1])):
            door.grid([a, b], "palm")
        for t, flip in ((0, True), (DOOR, False)):
            a, b = [row[t] for row in rim], [row[t] for row in back]
            door.grid([a, b] if flip else [b, a], "palm")
        for y in (.245, .625):                                      # its hinges
            r = .300 if y < .4 else .312
            door.box(.070, .030, .010, V(*point(r + .012, y, .93)), "steel", .003, rot=(0, a0 + wide * .93, 0))
            door.rod(.0095, .062, V(*point(r + .008, y - .031, 1.012)), "steel", 12, .002)
        mid = V(*point(.3115, .565, .5))                             # its window
        look = V(mid.x, -.012, mid.z).normalized()
        old, door.M = door.M, door.facing(mid, look)
        door.lathe([(.064, -.004), (.064, .009), (.059, .014), (.048, .014), (.045, .007)], "steel", 32, open_=True)
        door.lathe([(.046, .0105), (.034, .0125), (.018, .014), (0, .0145)], "lens", 24, open_=True)
        for k in range(8):
            a = TAU * (k + .5) / 8
            door.rivet((.0545 * math.cos(a), .0132, .0545 * math.sin(a)), (0, 1, 0), .0038)
        door.M = door.M @ turn(rx=P)
        door.lathe([(.064, .008), (.064, .014), (.047, .015), (.045, .010), (0, .010)], "steel", 28, open_=True)
        door.M = old
        q = point(.316, .40, .12)
        with door.at(*q, ry=a0 + wide * .13):
            for y in (-.050, .050):
                door.box(.014, .020, .026, (0, y, .012), "steel", .003)
            door.box(.016, .130, .012, (0, 0, .029), "steel", .004)
    model("rocket", body=s, door=(door, tuple(hinge)))


def pad():
    H = .52
    s = Shape()
    for k in range(4):
        a = TAU * (k + .5) / 4
        s.stand(.36 * math.cos(a), .36 * math.sin(a), H - .10, .075, .17, brace=0)
    s.lathe([(.485, H - .100), (.495, H - .096), (.495, H - .012), (.489, H - .004), (.474, H - .002)], "graphite", 64, open_=True)
    s.lathe([(.4965, H - .100), (.4985, H - .098), (.4985, H - .088), (.4965, H - .086)], "steel", 64, open_=True)
    disc = lambda r: arc(0, 0, r, 0, TAU, 64)[:-1]
    s.sheet(disc(.476), H - .020, H - .002, "black", .001, [disc(.185)[::2]], rot=(-P / 2, 0, 0), back=False)
    s.lathe([(.200, H - .002), (.200, H + .006), (.190, H + .008), (.183, H + .002), (.183, H - .06)], "steel", 48, open_=True)
    s.lathe([(.30, .10), (.17, .20), (.05, .34), (0, .37)], "zinc", 32, open_=True)
    s.lathe([(.20, H - .30), (.185, H - .02)][::-1], "dark", 32, open_=True)
    n = 32
    for k in range(n):                                              # keep off
        a, b = TAU * k / n, TAU * (k + 1) / n
        s.flat(arc(0, 0, .458, a, b, 2) + arc(0, 0, .425, b, a, 2), H - .0014, "ink" if k % 2 else "sun", rot=(-P / 2, 0, 0))
    for k in range(3):                                              # the arms it stands on until it leaves
        a = .95 + (k + .5) * TAU / 3
        with s.at(ry=a):
            s.box(.075, .014, .060, (.268, H + .005, 0), "steel", .003)
            s.sheet(fillet([(.305, 0, .004), (.255, 0, .004), (.185, .092, .010), (.185, .112, .006), (.222, .112, .010)]), -.016, .016, "graphite", .003, at=(0, H + .010, 0))
            s.bolt((.284, H + .012, .022), (0, 1, 0), .007)
            s.bolt((.284, H + .012, -.022), (0, 1, 0), .007)
            s.lathe([(.013, -.022), (.013, .022)], "steel", 14, (.205, H + .108, 0), "z")
    with s.at(.415, 0, -.325):                                      # the mast that feeds it
        s.box(.060, 1.38, .060, (0, H + .69, 0), "black", .005)
        s.box(.130, .014, .130, (0, H + .005, 0), "black", .002)
        s.box(.052, .010, .052, (0, H + 1.385, 0), "graphite", .002)
        for x in (-.046, .046):
            for z in (-.046, .046):
                s.bolt((x, H + .012, z), (0, 1, 0), .008)
        for k in range(11):
            s.rod(.0055, .13, (-.065, H + .12 + k * .10, .034), "steel", 6, 0, "x")
        for x in (-.065, .065):
            s.box(.010, 1.12, .010, (x, H + .62, .034), "steel", .001)
        to = V(-.171, 0, .134)
        for y in (.62, 1.12):
            e = to * (.875 if y < 1 else 1.165)
            s.bar((0, H + y, 0), (e.x, H + y, e.z), .034, .034, "palm", .004)
            s.lathe([(.020, 0), (.020, .012), (.026, .014), (.026, .024)], "rubber", 16, (e.x, H + y, e.z), rot=turn(ry=math.atan2(-e.z, e.x)) @ turn(rz=-P / 2))
        s.tube([(.018, H + .02, -.036), (.018, H + .5, -.038), (.016, H + 1.0, -.038), (.0, H + 1.18, -.030), (-.05, H + 1.17, .045), (-.115, H + 1.145, .085)], .010, "mango", 7, 3)
        s.lathe([(.020, 0), (.020, .010), (.015, .014), (.015, .034), (.010, .042), (0, .043)], "mango", 16, (0, H + 1.39, 0), open_=True)
    lamps = {}
    for i in range(3):
        x = -.2 + .13 * i
        z = math.sqrt(.4955 ** 2 - x * x)
        a = math.atan2(x, z)
        s.lathe([(.031, -.004), (.031, .004), (.027, .008), (.0225, .008), (.0225, .002)], "steel", 20, (x, H - .05, z), rot=turn(ry=a) @ turn(rx=P / 2), open_=True)
        g = Shape()
        g.lathe([(.0225, 0), (.0225, .006), (.016, .011), (.008, .0135), (0, .014)], "lamp", 20, axis="z", open_=True)
        lamps[f"lamp{i + 1}"] = (g, (x, H - .05, z), "", (0, a, 0))
    model("pad", body=s, **lamps)


def bend(k):
    a = P * (1 - k)
    return V(math.cos(a) * 1.3, .12 + math.sin(a) ** .8 * 2.02, -.6)


def stage():
    s, Q = Shape(), .62
    oval = lambda r, n=72: [(r * math.cos(TAU * k / n), r * Q * math.sin(TAU * k / n)) for k in range(n)]
    lay = lambda line, y0, y1, mat, r=.004, **more: s.sheet(line, y0, y1, mat, r, rot=(-P / 2, 0, 0), back=False, **more)
    lay(oval(1.004), 0, .012, "rubber", 0)
    lay(oval(1.018), .012, .128, "palm", .004)
    lay(oval(1.024), .122, .134, "steel", .004)
    lay(oval(.950), .13, .226, "black", .002)
    lay(oval(.962), .222, .240, "steel", .005)
    lay(oval(.948), .230, .2445, "pine", .003, seg=2)
    riser = lambda r: [(r * 1.5 * math.cos(TAU * k / 56), r * .88 * math.sin(TAU * k / 56) + .24) for k in range(56)]
    lay(riser(.428), .24, .398, "black", .002)
    lay(riser(.440), .394, .412, "steel", .005)
    lay(riser(.430), .400, .4165, "pine", .003, seg=2)
    for i in range(26):
        a = P * (.04 + .92 * i / 25)
        n = V(-math.cos(a) * Q, 0, math.sin(a)).normalized()
        s.cup(V(-math.cos(a) * 1.018, .07, math.sin(a) * 1.018 * Q), n, .85)
    path = [bend(k / 56) for k in range(57)]
    section = [(-.066, -.036), (.066, -.036), (.066, .036), (.059, .036), (.056, .020), (-.056, .020), (-.059, .036), (-.066, .036)]
    rings = []
    for i, p in enumerate(path):
        t = (path[min(i + 1, 56)] - path[max(i - 1, 0)]).normalized()
        n = V(-t.y, t.x, 0)
        rings.append([tuple(p + n * u + V(0, 0, w)) for u, w in section])
    for k in range(8):
        a, b = [r[k] for r in rings], [r[(k + 1) % 8] for r in rings]
        s.grid([b, a], "enamel" if k == 4 else "steel" if k in (2, 6) else "palm")
    for i in range(25):
        p = bend((i + .5) / 25)
        s.cup((p.x, p.y, p.z + .020), (0, 0, 1), 1.15)
    for k in (0, 1):
        p = bend(k)
        s.box(.150, .145, .088, (p.x, .082, p.z), "black", .006)
        s.sheet(rounded(.30, .24, .02), 0, .014, "black", .002, at=(p.x, 0, p.z), rot=(-P / 2, 0, 0))
        for x in (-.118, .118):
            for z in (-.088, .088):
                s.bolt((p.x + x, .014, p.z + z), (0, 1, 0), .0115)
            s.sheet([(0, 0), (.055, 0), (0, .10)], -.004, .004, "black", 0, at=(p.x + math.copysign(.074, x), .014, p.z), rot=(0, 0 if x > 0 else P, 0))
        for y in (.055, .115):
            for x in (-.045, .045):
                s.bolt((p.x + x, y, p.z + .044), r=.0085)
    model("stage", body=s)


def stands():
    d = Shape()                                                     # on the tray: a block of pine with a slot
    d.sheet(fillet([(-.056, 0, .004), (.056, 0, .004), (.056, .030, .010), (.047, .044, .005), (.022, .046, .002), (.022, .019, .0), (-.022, .019, .0), (-.022, .050, .002), (-.050, .050, .006), (-.056, .043, .006)], 3), -.135, .135, "pine", .0025, rot=(0, -P / 2, 0), grain="z")
    d.box(.262, .003, .042, (0, .0195, 0), "rubber", 0)
    d.box(.262, .026, .003, (0, .034, -.0215), "rubber", 0)
    d.box(.262, .024, .003, (0, .033, .0215), "rubber", 0)
    for x in (-1, 1):
        d.sheet(rounded(.106, .030, .004, 0, .018), 0, .003, "steel", .001, at=(x * .1345, 0, 0), rot=(0, x * P / 2, 0))
    model("dock", body=d)
    t = Shape()                                                     # for the tablet, which leans back on it
    t.sheet(rounded(.30, .20, .022), 0, .010, "black", .0025, at=(0, .002, -.02), rot=(-P / 2, 0, 0), seg=2)
    t.sheet(rounded(.27, .17, .014), 0, .002, "rubber", 0, at=(0, 0, -.02), rot=(-P / 2, 0, 0))
    t.box(.060, .010, .044, (0, .016, -.085), "graphite", .003)
    for x in (-.018, .018):
        t.tube([(x, .014, -.088), (x, .10, -.106), (x, .20, -.104), (x, .275, -.084)], .0062, "steel", 10, 4)
        t.screw((x, .021, -.070), (0, 1, 0), .0055)
    t.sheet(rounded(.13, .10, .010), -.004, .004, "black", .002, at=(0, .28, -.0775), rot=(-.16, 0, 0))
    t.sheet(rounded(.118, .088, .008), .004, .0075, "rubber", .001, at=(0, .28, -.0775), rot=(-.16, 0, 0), back=False)
    lip = [(-.012, .012, 0), (.050, .012, .008), (.050, .043, .003), (.044, .043, 0), (.044, .026, .004), (-.012, .034, 0)]
    t.sheet([(-z, y) for z, y in fillet(lip, 3)][::-1], -.10, .10, "steel", .0012, rot=(0, P / 2, 0))
    model("stand", body=t)


def build():
    rocket()
    pad()
    stage()
    stands()
