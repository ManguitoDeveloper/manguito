"""The big machines of the line, each one where its stop has it: x from the middle of the stop, z = 0 on the belt."""
import math
from shapes import TAU, UP, Shape, V, arc, fillet, flow, model, rounded, turn
from signs import carved

HIGH, P = .496, math.pi


def housing(s, w, h, d, at, mat="palm", r=.014):
    """A box of folded sheet metal, with the seam of its back lid."""
    s.box(w, h, d, at, mat, r, 2)


def lens(r, deep=.014):
    """The glass of a lamp, looking to +z."""
    s = Shape()
    s.lathe([(r, 0), (r, deep * .3), (r * .93, deep * .62), (r * .72, deep * .85), (r * .38, deep), (0, deep * 1.03)], "lamp", 28, axis="z", open_=True)
    return s


def check():
    MID, SIDE = .2, .6
    s = Shape()
    for x in (MID - SIDE, MID + SIDE):
        s.stand(x, -.55, 1.70)
        s.box(.022, 1.34, .010, (x, 1.01, -.511), "steel", .002)          # the rail the frame runs on
        for y in (.40, .70, 1.0, 1.3, 1.6):
            s.screw((x, y, -.506), r=.0048)
        s.box(.095, .05, .095, (x, .36, -.55), "rubber", .006)             # where it stops
        s.box(.11, .09, .012, (x, 1.76, -.594), "black", .003)
        for y in (1.735, 1.785):
            s.bolt((x, y, -.600), (0, 0, -1), .009)
    s.box(2 * SIDE - .07, .045, .045, (MID, .28, -.55), "black", .005)
    for w in (-1, 1):
        s.joint(MID + w * SIDE, .28, -.5275, -w)
    with s.at(MID, 1.88, -.50):
        housing(s, 1.40, .35, .17, (0, 0, 0))
        hole = rounded(1.074, .222, .012)
        s.sheet(rounded(1.30, .275, .02), .083, .108, "graphite", .004, [hole], seg=2, back=False)
        s.flat(hole, .0855, "lens")
        for x in (-.625, .625):
            for y in (-.112, .112):
                s.screw((x, y, .108), r=.0085)
        for k in range(5):                                                 # air for its insides, at both sides
            for w in (-1, 1):
                s.box(.004, .010, .10, (w * .7, -.06 + k * .03, 0), "dark", 0)
        s.box(.16, .012, .10, (-.45, .181, 0), "graphite", .003)
        s.lathe([(.016, 0), (.016, .012), (.012, .018), (.010, .028)], "zinc", 12, (-.45, .187, 0))
        s.tube([(-.45, .21, 0), (-.45, .245, -.004), (-.49, .264, -.03), (-.555, .235, -.075), (-.578, .13, -.098), (-.578, .10, -.090)], .0085, "mango", 7, 3)
    screen = Shape()
    screen.flat(rounded(1.06, .2087, .006), 0, "sheet", uv=True)
    beam, light = Shape(), Shape()
    ring, inner = rounded(1.04, .48, .10, n=6), rounded(.92, .36, .06, n=6)
    with beam.at(rx=-P / 2):
        beam.sheet(ring, -.030, .030, "palm", .005, [inner], seg=2)
        beam.sheet(rounded(1.046, .486, .103, n=6), -.007, .007, "graphite", .001, [rounded(.98, .42, .08, n=6)])
    with light.at(rx=-P / 2):
        light.sheet(rounded(.924, .364, .062, n=6), -.016, .016, "lamp", .002, [rounded(.904, .344, .052, n=6)])
    light.box(.86, .009, .004, (0, .018, .2412), "lamp", 0)
    for x in (-.42, .42):
        beam.box(.050, .040, .27, (x, 0, -.355), "black", .005)
        beam.sheet(rounded(.12, .07, .01), 0, .006, "black", .001, at=(x, .031, -.212), rot=(-P / 2, 0, 0))
        for w in (-.04, .04):
            beam.bolt((x + w, .037, -.212), (0, 1, 0), .0075)
    beam.box(1.11, .046, .046, (0, 0, -.468), "black", .005)
    for x in (-SIDE, SIDE):                                                # the carriages
        beam.sheet(rounded(.118, .118, .008), -.045, .045, "graphite", .005, [rounded(.076, .076, .004)], at=(x, 0, -.55), rot=(-P / 2, 0, 0))
        beam.box(.030, .066, .022, (x, 0, -.482), "graphite", .003)
        for y in (-.028, .028):
            for w in (-.042, .042):
                beam.screw((x + w, y, -.491), r=.0065)
    beam.stripes(.24, .034, .2432)
    model("check", body=s, screen=(screen, (MID, 1.88, -.4115)), beam=(beam, (MID, 1.42, 0)), light=(light, (0, 0, 0), "beam"))


def review():
    s, X = Shape(), .46
    for x in (-X, X):
        s.stand(x, -.68, 1.76)
        s.box(.12, .10, .012, (x, 1.79, -.728), "black", .003)
        for w in (-.036, .036):
            s.bolt((x + w, 1.79, -.734), (0, 0, -1), .009)
    s.box(2 * X - .07, .045, .045, (0, .30, -.68), "black", .005)
    for w in (-1, 1):
        s.joint(w * X, .30, -.6575, -w)
        s.slot_in(w * X, -.68, .16, 1.70)
    side = -X - .0425
    s.cable([(side, 1.745, -.68), (side, 1.5, -.68), (side, .5, -.68), (side, .13, -.68), (side - .03, .03, -.69), (side - .10, .010, -.73)], [(side, y, -.68, -1) for y in (1.6, 1.25, .9, .55, .2)])
    with s.at(0, 1.98, -.64):
        housing(s, 1.16, .49, .15, (0, 0, .005))
        s.sheet(rounded(1.13, .46, .026), .078, .104, "black", .004, [rounded(1.046, .396, .020)], seg=2, back=False)
        carved(s, rounded(1.040, .390, .018), .078, .098, [("search", -.31, .045, .215), ("lock", 0, .045, .215), ("tap", .31, .045, .215)], "enamel", "palm", .009, .0025)
        for x in (-.495, .495):
            for y in (-.170, .170):
                s.screw((x, y, .098), r=.0085)
        for i in range(3):
            s.lathe([(.031, 0), (.031, .006), (.028, .009), (.0225, .009), (.0225, .003)], "steel", 24, (-.31 + .31 * i, -.128, .098), "z", open_=True)
        for x in (-.31, .31):                                              # two small lamps that light the sign
            s.tube([(x, .245, .02), (x, .30, .03), (x, .325, .08), (x, .315, .14)], .0085, "black", 8, 4)
            s.lathe([(.040, 0), (.036, .024), (.018, .044), (.012, .060), (0, .062)], "black", 18, (x, .285, .150))
            s.flat(arc(0, 0, .037, 0, TAU, 18)[:-1], 0, "enamel", (x, .2865, .150), (P / 2, 0, 0))
    model("review", body=s, **{f"lamp{i + 1}": (lens(.0225), (-.31 + .31 * i, 1.852, -.539)) for i in range(3)})


def crane():
    CX, CZ = .92, -.78
    s = Shape()
    s.stand(CX, CZ, 1.93, .13, .40, brace=.10)
    s.lathe([(.098, 1.93), (.098, 1.945), (.080, 1.950), (.080, 1.985), (.092, 1.990), (.092, 2.012)], "steel", 28, (CX, 0, CZ))
    with s.at(CX, 1.12, CZ + .066):                                        # the box of its switches
        s.box(.17, .24, .07, (0, 0, .035), "enamel", .008, 2)
        s.sheet(rounded(.146, .216, .006), .070, .073, "enamel", .0015, back=False)
        s.lathe([(.020, 0), (.020, .008), (.017, .011), (.017, .022), (0, .024)], "mango", 18, (-.030, .045, .073), "z", open_=True)
        s.lathe([(.014, 0), (.014, .010), (0, .012)], "palm", 16, (.034, .045, .073), "z", open_=True)
        s.box(.012, .034, .006, (.056, -.050, .075), "steel", .002)
        s.tube([(0, .12, .03), (0, .17, .03), (.0, .21, .012), (0, .30, .006), (0, .74, .006)], .0085, "rubber", 8, 4)
    boom = Shape()                                                         # a steel beam that turns on the column
    boom.lathe([(.088, -.106), (.088, -.090), (.066, -.082), (.066, .070), (.052, .078), (.052, .250), (.044, .258)], "palm", 28)
    for x0, x1 in ((.055, 1.27), (-.29, -.055)):
        w, m = x1 - x0, (x0 + x1) / 2
        boom.box(w, .080, .012, (m, 0, 0), "palm", 0)
        for y in (-.045, .045):
            boom.box(w, .010, .086, (m, y, 0), "palm", .002)
    for x in (1.245, .16):
        boom.box(.012, .030, .070, (x, -.026, 0), "rubber", .002)
    boom.box(.006, .10, .096, (1.273, 0, 0), "steel", .001)
    boom.stripes(.13, .066, .0065, (1.165, 0, 0))
    for z in (-.026, .026):                                                # what keeps it level
        boom.bar((.03, .235, z), (.80, .062, z), .012, .012, "steel", .002)
        boom.bar((-.03, .235, z), (-.255, .062, z), .012, .012, "steel", .002)
    boom.box(.07, .034, .070, (.80, .060, 0), "black", .003)
    boom.rod(.010, .084, (.80, .062, -.042), "steel", 12, .001, "z")
    boom.lathe([(.056, -.085), (.060, -.081), (.060, .081), (.056, .085)], "graphite", 28, (-.235, .108, 0), "z")
    boom.lathe([(.030, 0), (.030, .008), (.010, .010)], "steel", 20, (-.235, .108, .085), "z")
    boom.box(.13, .050, .13, (-.235, .070, 0), "graphite", .005)
    trolley = Shape()
    for z in (-1, 1):
        trolley.sheet(fillet([(-.070, -.040, .008), (.070, -.040, .008), (.070, .086, .02), (-.070, .086, .02)]), -.003, .003, "black", .001, at=(0, 0, z * .056))
        for x in (-.040, .040):
            trolley.lathe([(.0125, 0), (.0185, .002), (.0185, .013), (.0125, .015)], "steel", 16, (x, .0645, z * .053 - (.015 if z > 0 else 0)), "z")
            trolley.bolt((x, .0645, z * .059), (0, 0, z), .0075)
    trolley.box(.128, .050, .106, (0, -.012, 0), "graphite", .005)
    trolley.lathe([(.026, -.030), (.030, -.026), (.030, .026), (.026, .030)], "steel", 20, (0, -.040, 0), "z")
    rope = Shape()
    for z in (-.012, .012):
        rope.lathe([(.0045, -1), (.0045, 0)], "steel", 8, (0, 0, z), open_=True)
    claw = Shape()                                                         # it holds a glass by its upper edge
    claw.box(.058, .056, .040, (0, .044, 0), "sun", .006, 2)
    claw.lathe([(.020, 0), (.020, .008)], "steel", 18, (0, .046, .020), "z")
    claw.box(.27, .026, .034, (0, .010, 0), "black", .004)
    for x in (-.11, .11):
        claw.box(.040, .030, .076, (x, .004, 0), "graphite", .004)
        for z in (-1, 1):
            claw.box(.036, .074, .008, (x, -.040, z * .031), "graphite", .002)
            claw.box(.030, .034, .008, (x, -.054, z * .0235), "rubber", .002)
        claw.lathe([(.012, 0), (.012, .014), (.008, .018)], "mango", 14, (x, .004, .038), "z", open_=True)
    model("crane", body=s, boom=(boom, (CX, 2.12, CZ)), trolley=(trolley, (CX - .92, 2.03, 0)), rope=(rope, (0, 2.02, 0)), claw=(claw, (0, 1.62, 0)))


def press():
    s = Shape()
    for x in (-.42, .42):
        s.stand(x, -.55, 1.58, .10, .24, brace=.07)
        s.sheet([(0, 0), (.30, 0), (.27, .022), (.03, -.24), (0, -.24)][::-1], -.005, .005, "black", .001, at=(x, 1.578, -.50), rot=(0, -P / 2, 0))
    s.box(.74, .055, .055, (0, .30, -.55), "black", .005)
    for w in (-1, 1):
        s.joint(w * .42, .30, -.5225, -w, .10)
        s.slot_in(w * .42, -.55, .20, 1.28, .10)
    with s.at(0, 1.75, -.20):
        housing(s, 1.02, .34, .80, (0, 0, 0), r=.016)
        s.box(1.05, .018, .83, (0, .176, 0), "graphite", .004)
        s.box(1.05, .018, .83, (0, -.172, 0), "graphite", .004)
        s.sheet(rounded(.93, .235, .014), .400, .412, "graphite", .003, [rounded(.142, .072, .006, -.25 + .19 * i, .02) for i in range(3)], deep=.006, floor="dark", back=False, at=(0, -.005, 0))
        for x in (-.445, .445):
            for y in (-.097, .087):
                s.screw((x, y, .412), r=.0075)
        s.lathe([(.068, 0), (.068, .008), (.064, .012), (.0555, .012), (.0555, .004)], "steel", 28, (.34, 0, .412), "z", open_=True)
        s.stripes(.93, .024, .4005, (0, -.140, 0), n=26)
        for w in (-1, 1):
            for k in range(6):
                s.box(.004, .008, .26, (w * .511, -.075 + k * .028, .10), "dark", 0)
    with s.at(0, 1.94, 0):                                                 # the cylinder that pushes, and its hose
        s.lathe([(.130, 0), (.130, .016), (.126, .020), (.092, .020), (.092, .215), (.104, .218), (.104, .240), (.098, .246), (.030, .246), (.030, .256), (0, .258)], "steel", 32, open_=True)
        for k in range(6):
            s.bolt((.111 * math.cos(TAU * k / 6), .020, .111 * math.sin(TAU * k / 6)), (0, 1, 0), .0085)
        s.rod(.014, .040, (-.128, .17, 0), "zinc", 6, .002, "x")
        s.tube([(-.125, .17, 0), (-.18, .17, -.005), (-.26, .13, -.04), (-.30, .04, -.12), (-.30, -.012, -.16)], .011, "rubber", 8, 4)
    s.lathe([(.075, 1.500), (.084, 1.506), (.084, 1.548), (.120, 1.556), (.120, 1.572)], "steel", 28)
    for x in (-.17, .17):
        s.lathe([(.030, 1.530), (.034, 1.534), (.034, 1.572)], "steel", 18, (x, 0, 0))
    s.lathe([(.062, 0), (.062, .010), (.050, .014), (.036, .014), (.036, .030)], "steel", 24, (.516, 1.74, -.12), "x")
    ram = Shape()
    ram.lathe([(.054, .11), (.054, 1.02)], "steel", 28)
    ram.lathe([(.100, .098), (.100, .112), (.080, .122), (.062, .126), (.054, .126)], "graphite", 28)
    for k in range(4):
        ram.bolt((.082 * math.cos(TAU * (k + .5) / 4), .118, .082 * math.sin(TAU * (k + .5) / 4)), (0, 1, 0), .0085)
    for x in (-.17, .17):
        ram.lathe([(.018, .098), (.018, .72), (.014, .724)], "steel", 16, (x, 0, 0))
        ram.lathe([(.032, .098), (.032, .110), (.028, .114)], "graphite", 16, (x, 0, 0))
    ram.box(.50, .062, .40, (0, .068, 0), "black", .008, 2)
    ram.stripes(.44, .026, .2003, (0, .068, 0), n=14)
    ram.box(.47, .038, .37, (0, .019, 0), "rubber", .006)
    lever = Shape()
    lever.lathe([(.034, -.016), (.034, .016)], "graphite", 20, axis="x")
    lever.lathe([(.013, .02), (.0095, .36)], "steel", 14, open_=True)
    lever.lathe([(.013, .355), (.022, .365), (.034, .385), (.040, .415), (.034, .445), (.018, .462), (0, .465)], "mango", 20)
    words = {}
    for i in range(3):
        w = Shape()
        w.sheet(rounded(.136, .066, .005), -.003, .001, "lamp", .001, back=False)
        words[f"word{i + 1}"] = (w, (-.25 + .19 * i, 1.765, .2115))
    model("press", body=s, ram=(ram, (0, 1.13, 0)), lever=(lever, (.56, 1.74, -.12)), light=(lens(.055, .016), (.34, 1.75, .216)), **words)


def board():
    W, H = 1.16, .76
    s = Shape()
    for x in (-.42, .42):
        s.box(.046, 1.52, .046, (x, .83, -.800), "black", .005)
        s.bar((x, .072, -.80), (x, .072, -.50), .044, .044, "black", .005, .046)
        s.bar((x, .60, -.80), (x, .09, -.53), .030, .030, "black", .004)
        s.foot(x, -.50)
        s.foot(x, -.80)
        s.box(.070, .12, .060, (x, 1.545, -.752), "graphite", .005)         # the joint it tilts on
        s.lathe([(.024, 0), (.024, .010), (.030, .016), (.030, .030), (.024, .036), (0, .037)], "mango", 12, (x + math.copysign(.035, x), 1.555, -.755), rot=turn(rz=math.copysign(P / 2, -x)), open_=True)
    s.box(.794, .038, .038, (0, .34, -.80), "black", .004)
    s.box(.794, .038, .038, (0, 1.30, -.80), "black", .004)
    b = Shape()
    b.sheet(rounded(W + .10, H + .10, .008), -.030, -.002, "pine", .003)
    for y in (-1, 1):                                                       # a black edge of angle steel around the wood
        b.box(W + .13, .024, .040, (0, y * (H / 2 + .056), -.014), "black", .003)
    for x in (-1, 1):
        b.box(.024, H + .09, .0395, (x * (W / 2 + .053), 0, -.014), "black", .003)
        for y in (-1, 1):
            b.screw((x * (W / 2 + .053), y * (H / 2 + .040), .006), r=.0065)
    b.sheet(fillet([(-.030, .014, 0), (-.030, .000, 0), (.075, .000, .006), (.082, .030, .003), (.079, .030, 0), (.072, .004, .005), (-.026, .004, 0), (-.026, .014, 0)]), -W / 2 - .02, W / 2 + .02, "steel", 0, at=(0, -H / 2 - .094, .006), rot=(0, -P / 2, 0))
    b.lathe([(.0095, 0), (.0095, .17)], "mango", 6, (-.42, -H / 2 - .080, .050), "x")
    b.lathe([(.0095, 0), (.003, .024), (0, .025)], "enamel", 6, (-.25, -H / 2 - .080, .050), "x", open_=True)
    b.box(.10, .018, .030, (.36, -H / 2 - .080, .048), "enamel", .004)
    with b.at(0, H / 2 + .100, .030):                                       # the roll the paper comes from
        b.lathe([(.012, -W / 2 - .07), (.012, W / 2 + .07)], "steel", 12, axis="x")
        b.lathe([(.020, -W / 2 - .002), (.044, -W / 2), (.044, W / 2), (.020, W / 2 + .002)], "print", 28, axis="x")
        for x in (-1, 1):
            b.sheet(fillet([(-.050, -.066, .004), (.004, -.066, .004), (.022, .0, .02), (0, .024, .02), (-.022, .0, .02)]), -.004, .004, "black", .001, at=(x * (W / 2 + .040), 0, 0), rot=(0, -P / 2, 0))
            b.lathe([(.022, 0), (.022, .014), (.018, .018), (0, .018)], "graphite", 16, (x * (W / 2 + .052), 0, 0), rot=turn(rz=math.copysign(P / 2, -x)), open_=True)
    slope = [(.0022, H / 2 - .004), (.0040, H / 2 + .035), (-.0118, H / 2 + .096)]
    for (z0, y0), (z1, y1) in zip(slope, slope[1:]):
        L = math.hypot(z1 - z0, y1 - y0)
        b.flat([(-W / 2, 0), (W / 2, 0), (W / 2, L), (-W / 2, L)], 0, "print", (0, y0, z0), (math.atan2(z1 - z0, y1 - y0), 0, 0))
    sheet = Shape()
    sheet.flat([(-W / 2, -H / 2), (W / 2, -H / 2), (W / 2, H / 2), (-W / 2, H / 2)], 0, "sheet", uv=True)
    model("board", body=s, board=(b, (-.02, 1.52, -.66), "", (-.2, 0, 0)), sheet=(sheet, (0, 0, .002), "board"))


def light():
    s = Shape()
    X, Z = .12, -.72
    s.sheet(rounded(.26, .26, .02), 0, .014, "black", .002, at=(X, 0, Z), rot=(-P / 2, 0, 0))
    for i in (-1, 1):
        for k in (-1, 1):
            s.bolt((X + i * .098, .014, Z + k * .098), (0, 1, 0), .011)
    s.lathe([(.075, .014), (.075, .026), (.052, .060), (.042, .066), (.042, 2.18), (.036, 2.188), (0, 2.19)], "black", 24, (X, 0, Z), open_=True)
    for y in (1.62, 2.03):
        s.box(.12, .034, .11, (X, y, Z + .01), "steel", .004)
        for w in (-.048, .048):
            s.bolt((X + w, y, Z - .045), (0, 0, -1), .008)
    with s.at(X, 1.825, Z + .06):
        s.sheet(rounded(.44, .78, .05, n=6), 0, .006, "sun", .001)           # the plate behind it, so it shows on any ground
        s.sheet(rounded(.412, .752, .038, n=6), .006, .009, "black", .001, back=False)
        s.box(.30, .64, .075, (0, 0, .045), "graphite", .016, 2)
        for y in (.155, -.155):
            s.lathe([(.122, .082), (.122, .092), (.118, .096), (.104, .096), (.104, .086)], "black", 32, (0, y, 0), "z", open_=True)
            a0, a1 = -.08, P + .08
            s.sheet(arc(0, 0, .120, a0, a1, 18) + arc(0, 0, .1165, a1, a0, 18), .09, .205, "black", 0, at=(0, y, 0))
        for x in (-.128, .128):
            for y in (-.298, .298):
                s.screw((x, y, .0825), r=.0065)
    lamps = {n: (lens(.104, .020), (X, y, Z + .147)) for n, y in (("stop", 1.98), ("go", 1.67))}
    with s.at(X, 1.06, Z + .042):                                            # the button of whoever decides
        s.box(.12, .19, .05, (0, 0, .025), "palm", .008, 2)
        s.lathe([(.036, 0), (.036, .006), (.032, .010), (.026, .010), (.026, .005), (.023, .004), (.022, .016), (0, .019)], "enamel", 24, (0, .025, .05), "z", open_=True)
        s.sheet(rounded(.076, .030, .004), .050, .052, "enamel", 0, at=(0, -.058, 0), back=False)
    model("light", body=s, **lamps)


def barrier():
    X, Z = 1.02, .460
    s = Shape()
    s.sheet(rounded(.24, .17, .014), 0, .012, "black", .002, at=(X, 0, Z), rot=(-P / 2, 0, 0))
    for i in (-1, 1):
        for k in (-1, 1):
            s.bolt((X + i * .099, .012, Z + k * .066), (0, 1, 0), .0085)
    s.box(.15, .940, .104, (X, .482, Z), "palm", .008, 2)
    s.box(.170, .030, .124, (X, .966, Z), "black", .008, 2)
    s.sheet(rounded(.116, .50, .008), .052, .056, "palm", .0015, at=(X, .40, Z), back=False)
    s.lathe([(.011, 0), (.011, .006), (0, .007)], "steel", 14, (X + .040, .44, Z + .056), "z", open_=True)
    for k in range(4):
        s.box(.070, .006, .002, (X, .215 + k * .018, Z + .0563), "dark", 0)
    s.stripes(.150, .040, .0525, (X, .70, Z), n=4)
    s.lathe([(.040, .981), (.040, .990), (.034, .994), (.034, 1.012), (.030, 1.034), (.016, 1.046), (0, 1.048)], "mango", 24, (X, 0, Z), open_=True)
    s.lathe([(.046, .052), (.046, .060), (.038, .064), (.024, .064)], "steel", 24, (X, .86, Z), "z", open_=True)
    arm = Shape()
    LONG = .80
    bar = [(-LONG, -.026), (.02, -.038), (.02, .038), (-LONG, .026)]
    arm.sheet(bar, -.012, .012, "enamel", .003)
    n = 7
    for i in range(n):                                                       # orange bands, printed around it
        a, b = -.085 - i * (LONG - .10) / n, -.085 - (i + .5) * (LONG - .10) / n
        h = lambda x: .026 + .012 * (x + LONG) / (LONG + .02) - .003
        for z, back in ((.0124, 0), (-.0124, P)):
            q = [(a, -h(a)), (a - .018, h(a)), (b - .018, h(b)), (b, -h(b))]
            arm.flat(q if not back else [(-x, y) for x, y in q], abs(z), "mango", rot=(0, back, 0))
    arm.sheet(rounded(.030, .062, .006), -.016, .016, "rubber", .004, at=(-LONG - .004, 0, 0))
    arm.sheet(rounded(.20, .100, .012), -.018, -.012, "black", .0015, at=(.035, 0, 0))
    arm.sheet(rounded(.20, .100, .012), .012, .018, "black", .0015, at=(.035, 0, 0))
    arm.box(.090, .110, .050, (.130, 0, 0), "graphite", .008, 2)
    arm.lathe([(.024, -.026), (.024, .018), (.030, .018), (.030, .026), (.026, .030)], "steel", 20, axis="z")
    arm.bolt((0, 0, .030), r=.014)
    for y in (-.034, .034):
        arm.bolt((-.032, y, .018), r=.006, washer=False)
    model("barrier", body=s, arm=(arm, (X, .86, Z + .092)))


def ear():
    s = Shape()
    X, Z = .1, -.66
    s.stand(X, Z, 1.50, .07, .26, brace=.07)
    way, mouth = V(-.62, .3, .72).normalized(), V(-.42, 1.52, -.52)
    pipe = [mouth - way * .035, mouth - way * .12, V(-.17, 1.485, -.625), V(.06, 1.56, -.62), V(.24, 1.78, -.56), V(.2, 1.98, -.36), V(.02, 1.98, -.1), V(0, 1.78, 0), V(0, 1.60, 0)]
    path = flow(pipe, 5)
    n = len(path) - 1
    s.tube(path, .0515, "rubber", 16)
    fine = flow(pipe, 40)
    far = [0]
    for a, b in zip(fine, fine[1:]):
        far.append(far[-1] + (b - a).length)
    count = round((far[-1] - .05) / .0315)
    for k in range(count):
        d = .03 + (far[-1] - .06) * k / (count - 1)
        i = next(i for i in range(1, len(far)) if far[i] >= d)
        s.link("rib", fine[i - 1].lerp(fine[i], (d - far[i - 1]) / (far[i] - far[i - 1])), (fine[i] - fine[i - 1]), 1)
    old, s.M = s.M, s.facing(mouth, way)
    s.lathe([(.070, -.045), (.074, -.040), (.074, .010), (.066, .018)], "steel", 28)
    s.lathe([(.060, .012), (.066, .05), (.080, .11), (.112, .18), (.170, .245), (.245, .290), (.292, .308)], "palm", 56, open_=True)
    s.lathe([(.288, .309), (.240, .294), (.164, .249), (.105, .184), (.072, .112), (.052, .05), (0, .045)], "enamel", 56, open_=True)
    s.tube([V(.292 * math.cos(TAU * k / 56), .309, .292 * math.sin(TAU * k / 56)) for k in range(56)], .0075, "steel", 6, closed=True)
    s.M = old
    for i in (15, 30):                                                       # couplings of the hose
        p, t = path[i], (path[i + 1] - path[i - 1]).normalized()
        s.lathe([(.058, -.024), (.0655, -.022), (.0655, .022), (.058, .024)], "steel", 24, p, rot=UP.rotation_difference(t).to_matrix().to_4x4())
    p = path[15]
    s.bar((X, 1.47, Z), (p.x + .035, p.y - .055, p.z), .034, .030, "black", .004)
    s.lathe([(.148, 1.456), (.140, 1.462), (.076, 1.530), (.068, 1.565), (.074, 1.575)], "palm", 32, open_=True)
    s.lathe([(0, 1.556), (.050, 1.555), (.070, 1.530), (.136, 1.462), (.146, 1.456)], "enamel", 32, open_=True)
    s.tube([V(.147 * math.cos(TAU * k / 32), 1.456, .147 * math.sin(TAU * k / 32)) for k in range(32)], .006, "steel", 6, closed=True)
    s.lathe([(.074, 1.578), (.080, 1.582), (.080, 1.604), (.074, 1.608)], "steel", 28)
    with s.at(X, .98, -.60):
        housing(s, .42, .44, .20, (0, 0, .0), r=.016)
        s.sheet(rounded(.37, .39, .012), .100, .108, "graphite", .002, back=False)
        for x in (-.165, .165):
            for y in (-.175, .175):
                s.screw((x, y, .108), r=.0075)
        s.lathe([(.104, 0), (.104, .012), (.098, .018), (.088, .018), (.088, .008)], "steel", 40, (0, .075, .108), "z", open_=True)
        s.flat(arc(0, 0, .089, 0, TAU, 36)[:-1], .1165, "enamel", (0, .075, 0))
        for k in range(9):                                                   # its scale, the last part in orange
            a = P / 2 + 1.1 - 2.1 * k / 8
            s.sheet([(-.002, -.007), (.002, -.007), (.002, .007), (-.002, .007)], .1168, .1172, "mango" if k > 6 else "ink", 0, at=(.072 * math.cos(a), .068 + .072 * math.sin(a), 0), rot=(0, 0, a - P / 2), back=False)
        s.sheet(rounded(.27, .072, .012), .108, .111, "black", .001, at=(0, -.118, 0), back=False)
        for i in range(3):
            s.lathe([(.030, 0), (.030, .005), (.027, .008), (.0225, .008), (.0225, .003)], "steel", 22, (-.08 + .08 * i, -.118, .111), "z", open_=True)
        s.lathe([(.040, 0), (.040, .008), (.030, .012), (.020, .012), (.020, .020)], "steel", 22, (.210, 0, .02), "x")
        s.lathe([(.046, .218), (.046, .230), (.032, .236), (.032, .52)], "steel", 20, (-.10, 0, 0))   # what it hears goes up into the hose
        for k in range(4):
            a = TAU * (k + .5) / 4
            s.bolt((-.10 + .039 * math.cos(a), .231, .039 * math.sin(a)), (0, 1, 0), .005, False)
        for k in range(6):
            s.box(.004, .008, .10, (-.2105, -.09 + k * .03, 0), "dark", 0)
        for w in (-.10, .10):
            s.box(.05, .10, .035, (0, w, -.095), "black", .003)
    needle = Shape()
    needle.sheet([(-.0045, -.018), (.0045, -.018), (.0014, .066), (-.0014, .066)], 0, .002, "mango", 0)
    needle.lathe([(.010, 0), (.010, .004), (.006, .006)], "ink", 14, axis="z")
    crank = Shape()
    crank.lathe([(.013, 0), (.013, .085)], "steel", 14, axis="x")
    crank.sheet(fillet([(-.016, -.018, .015), (.016, -.018, .015), (.012, .156, .011), (-.012, .156, .011)]), .080, .092, "steel", .002, rot=(0, P / 2, 0))
    crank.lathe([(.020, 0), (.020, .006), (.012, .008)], "steel", 16, (.092, 0, 0), "x")
    crank.lathe([(.008, 0), (.008, .012), (.017, .016), (.0195, .045), (.0180, .085), (.013, .100), (0, .102)], "pine", 18, (.092, .14, 0), "x")
    swell = Shape()
    swell.lathe([(.05, -.075), (.066, -.05), (.060, -.040), (.076, -.024), (.069, -.012), (.080, 0), (.069, .012), (.076, .024), (.060, .040), (.066, .05), (.05, .075)], "rubber", 18)
    model("ear", body=s, needle=(needle, (X, 1.048, -.4825)), crank=(crank, (.31, .98, -.58)), swell=(swell, tuple(mouth)), **{f"lamp{i + 1}": (lens(.0225), (.02 + .08 * i, .862, -.4865)) for i in range(3)})


def build():
    check()
    review()
    crane()
    press()
    board()
    light()
    barrier()
    ear()
