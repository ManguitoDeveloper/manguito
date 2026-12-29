"""The conveyor and the short ones above it, in pieces that repeat along x."""
import math
from shapes import TAU, Shape, V, arc, fillet, model, rounded
from signs import carved

TOP, SIDE = .46, .345            # the height of the belt and where its rails run
AXLE, DRUM = TOP - .075, .073    # the middle of the end drums and how thick they are


def rail(z, top, low, thick, slots, face):
    """The section of an aluminium rail, its outside at +x: a lip on top and slots for the bolts."""
    a, b = z - thick / 2, z + thick / 2
    out = [(a, low), (b, low)]
    for y in slots:
        out += [(b, y - .012), (b - .005, y - .008), (b - .005, y - .013), (b - .015, y - .013), (b - .015, y + .013), (b - .005, y + .013), (b - .005, y + .008), (b, y + .012)]
    return out + [(b, top - .006), (b - .006, top), (a - .008, top), (a - .008, top - .012), (a, top - .012)]


def rails(section, long=1):
    """Rails for both sides, from x = 0 to x = long. Only their length changes, so they can be scaled along x."""
    s = Shape()
    line = [(-z, y) for z, y in section]
    with s.at(ry=math.pi / 2):
        s.sheet(line, 0, long, "steel", 0)
    s.mirror()
    return s


def main_belt():
    slots = (TOP - .118, TOP - .038)
    long = rails(rail(SIDE, TOP - .006, TOP - .155, .052, slots, 0))

    # a painted strip between the slots, in the green of the line
    long.sheet([(0, TOP - .100), (1, TOP - .100), (1, TOP - .056), (0, TOP - .056)], SIDE + .026, SIDE + .0285, "palm", 0)

    legs = Shape()
    H = .0225
    legs.box(H * 2, .245, H * 2, (0, .1825, SIDE), "black", .005)
    legs.sheet(fillet([(-.085, TOP - .150, .008), (-.045, TOP - .215, .012), (.045, TOP - .215, .012), (.085, TOP - .150, .008), (.085, TOP - .022, .012), (-.085, TOP - .022, .012)]), 0, .007, "black", .0015, at=(0, 0, SIDE + .0265))
    for x in (-.058, .058):
        for y in slots:
            legs.bolt((x, y, SIDE + .0335), r=.0095)
    legs.bolt((0, TOP - .185, SIDE + .0335), r=.0085)
    legs.foot(0, SIDE)
    legs.box(.034, .034, .30, (0, .235, SIDE / 2), "black", .004)
    legs.box(.030, .030, .30, (0, .105, SIDE / 2), "black", .004)
    legs.sheet([(0, 0), (.06, 0), (0, .06)], -.003, .003, "black", .001, at=(0, .12, SIDE - H), rot=(0, math.pi / 2, 0))
    legs.mirror()

    roller = Shape()
    roller.lathe([(.024, -.285), (.028, -.281), (.028, .281), (.024, .285)], "steel", 16, axis="z")
    roller.lathe([(.009, -.318), (.009, .318)], "zinc", 8, axis="z")
    hung = Shape()
    hung.lathe([(.020, -.285), (.024, -.281), (.024, .281), (.020, .285)], "steel", 14, axis="z")
    hung.lathe([(.008, -.335), (.008, .335)], "zinc", 8, axis="z")
    hung.sheet(fillet([(-.028, .050, .004), (-.018, -.018, .012), (.018, -.018, .012), (.028, .050, .004)]), 0, .005, "black", .001, at=(0, 0, .312))
    hung.bolt((0, 0, .317), r=.010)
    hung.sheet(fillet([(-.028, .050, .004), (-.018, -.018, .012), (.018, -.018, .012), (.028, .050, .004)]), 0, .005, "black", .001, at=(0, 0, -.317))
    hung.bolt((0, 0, -.317), (0, 0, -1), .010)

    end = Shape()  # the plates that hold the drum. The belt goes on to +x
    z = SIDE + .0265
    end.sheet(fillet([(.17, TOP - .160, .010), (.17, TOP + .000, .010), (-.02, TOP + .012, .02), (-.092, AXLE + .06, .05), (-.092, AXLE - .06, .05), (-.02, TOP - .160, .02)]), 0, .009, "palm", .002, at=(0, 0, z), seg=1)
    for x, y in ((.085, TOP - .038), (.145, TOP - .038), (.085, TOP - .118), (.145, TOP - .118)):
        end.bolt((x, y, z + .009), r=.0095)
    bearing = fillet([(-.072, 0, .016), (0, -.050, .050), (.072, 0, .016), (0, .050, .050)], 6)
    with end.at(0, AXLE, z + .009, rz=math.pi / 2):
        end.sheet(bearing, 0, .011, "graphite", .003)
        for x in (-.050, .050):
            end.bolt((x, 0, .011), r=.0075, washer=False)
    end.lathe([(.034, .009), (.033, .022), (.029, .026), (.023, .026), (.022, .021), (.0135, .021), (.0135, .040), (.0115, .042)], "graphite", 24, (0, AXLE, z), "z", open_=True)
    end.lathe([(.0225, .0225), (.0140, .0225)], "steel", 24, (0, AXLE, z), "z", open_=True)
    end.rod(.0128, .046, (0, AXLE, z), "steel", 18, .002, "z")
    end.mirror()

    drum = Shape()
    drum.lathe([(.020, -.284), (DRUM - .012, -.284), (DRUM - .008, -.280), (DRUM - .008, -.274), (DRUM, -.272), (DRUM, .272), (DRUM - .008, .274), (DRUM - .008, .280), (DRUM - .012, .284), (.020, .284)], "steel", 32, axis="z")
    drum.rod(.015, .7, (0, 0, -.35), "steel", 14, .001, "z")
    for k in range(5):
        a = TAU * k / 5
        for z2 in (-.2842, .2842):
            drum.flat(arc(0, 0, .011, 0, TAU, 10)[:-1], 0, "dark", (.042 * math.cos(a), .042 * math.sin(a), z2), (0, 0 if z2 > 0 else math.pi, 0))

    motor = Shape()  # a geared motor on the front plate: it stands around the axle of the drum
    z = SIDE + .058
    motor.box(.128, .150, .070, (0, 0, z + .035), "graphite", .010, 2)
    motor.lathe([(.046, 0), (.046, .010), (.040, .013), (.018, .013), (.018, .009), (0, .009)], "steel", 28, (0, 0, z + .070), "z", open_=True)
    motor.rod(.012, .008, (0, 0, z + .077), "zinc", 6, .001, "z")
    for x in (-.050, .050):
        for y in (-.061, .061):
            motor.bolt((x, y, z + .070), r=.0068, washer=False)
    body, r = [(.050, .064), (.058, .066), (.058, .080)], .058
    for k in range(9):
        x = .084 + k * .0155
        body += [(r - .010, x), (r - .010, x + .0075), (r, x + .0085), (r, x + .0150)]
    body += [(r - .004, .232)]
    with motor.at(0, -.006, z + .040):
        motor.lathe(body, "palm", 20, axis="x")
        motor.lathe([(.0600, .228), (.0600, .272), (.054, .281), (.030, .281), (.030, .277), (0, .277)], "black", 28, axis="x")
        motor.box(.074, .036, .062, (.150, .072, 0), "graphite", .006, 2)  # the box of its cable
        for x in (-.028, .028):
            for w in (-.022, .022):
                motor.screw((.150 + x, .090, w), (0, 1, 0), .0052)
        motor.lathe([(.013, 0), (.013, .010), (.010, .014), (.009, .024)], "zinc", 12, (.187, .070, .0), "x")
        motor.tube([(.205, .070, 0), (.245, .071, .002), (.285, .045, .010), (.296, -.05, .016), (.292, -.18, .014), (.300, -.300, .012), (.335, -.352, .0), (.42, -.3665, -.03), (.50, -.3665, -.12), (.52, -.3665, -.30), (.50, -.3665, -.55)], .0085, "mango", 7, 3)

    stop = Shape()  # the button that stops the belt, on the rail
    stop.box(.078, .092, .036, (0, 0, .018), "sun", .006, 2)
    stop.lathe([(.027, 0), (.027, .004), (.018, .006), (.016, .014), (.024, .018), (.0255, .024), (.022, .030), (0, .031)], "mango", 24, (0, .008, .036), "z", open_=True)
    stop.sheet(rounded(.050, .013, .003), 0, .001, "dark", 0, at=(0, -.033, .036))

    tray = Shape()  # whatever comes along stands on it: rubber under steel, and a top of pine
    tray.lathe([(.205, -.012), (.216, -.010), (.216, 0)], "rubber", 48, open_=True)
    tray.lathe([(.216, 0), (.226, .001), (.2295, .0045), (.2295, .0175), (.226, .0225), (.2175, .0240), (.2090, .0240), (.2090, .0225)], "steel", 64, open_=True)
    tray.flat(arc(0, 0, .2092, 0, TAU, 64)[:-1], .0228, "dark", rot=(-math.pi / 2, 0, 0))
    tray.sheet(arc(0, 0, .2065, 0, TAU, 64)[:-1], .010, .0242, "pine", .0022, rot=(-math.pi / 2, 0, 0), back=False)
    model("belt", rails=long, legs=legs, roller=(roller, (0, TOP - .031, 0)), hung=(hung, (0, TOP - .184, 0)), end=end, drum=(drum, (0, AXLE, 0)), motor=(motor, (0, AXLE, 0)), stop=(stop, (.40, TOP - .078, SIDE + .0265)), tray=(tray, (0, TOP + .012, 0)))


def lanes():
    """The belts that stand higher: the same rail, smaller. The top of the belt is y = 0."""
    side, axle = .2, -.05
    long = rails(rail(side, -.006, -.098, .036, (-.052,), 0))
    end = Shape()
    z = side + .0185
    end.sheet(fillet([(.105, -.102, .008), (.105, .000, .008), (-.02, .006, .015), (-.060, axle + .040, .036), (-.060, axle - .040, .036), (-.02, -.102, .015)]), 0, .007, "palm", .0016, at=(0, 0, z))
    for x in (.052, .086):
        end.bolt((x, -.052, z + .007), r=.0075)
    end.lathe([(.027, .007), (.026, .016), (.022, .019), (.012, .019)], "graphite", 20, (0, axle, z), "z")
    end.rod(.010, .032, (0, axle, z), "steel", 14, .0015, "z")
    end.mirror()
    drum = Shape()
    drum.lathe([(.034, -.166), (.0385, -.163), (.0385, .163), (.034, .166)], "steel", 24, axis="z")
    drum.rod(.009, .40, (0, 0, -.20), "steel", 10, .001, "z")
    roller = Shape()
    roller.lathe([(.014, -.170), (.0165, -.167), (.0165, .167), (.014, .170)], "steel", 12, axis="z")
    roller.lathe([(.006, -.188), (.006, .188)], "zinc", 6, axis="z")

    def post(high):
        s, H = Shape(), .026
        s.box(H * 2, high - .150, H * 2, (0, (high - .150) / 2 + .012, 0), "black", .005)
        s.sheet(rounded(.20, .20, .018), 0, .012, "black", .002, rot=(-math.pi / 2, 0, 0))
        for x in (-.074, .074):
            for w in (-.074, .074):
                s.bolt((x, .012, w), (0, 1, 0), .010)
        for k in range(4):
            s.sheet([(H, .012), (H + .046, .012), (H, .085)], -.003, .003, "black", .001, rot=(0, k * math.pi / 2, 0))
        s.box(.060, .036, side * 2 + .012, (0, high - .124, 0), "black", .004)
        for w in (-side, side):
            s.sheet(fillet([(-.052, -.030, .006), (.052, -.030, .006), (.052, .034, .006), (-.052, .034, .006)]), -.003, .003, "black", .001, at=(0, high - .078, w + math.copysign(.0215, w)))
            for x in (-.034, .034):
                s.bolt((x, high - .052, w + math.copysign(.0245, w)), (0, 0, math.copysign(1, w)), .0070)
        for w in (-1, 1):
            s.bar((0, high - .27, w * .02), (0, high - .142, w * (side - .02)), .022, .022, "black", .003)
        return s
    sign = Shape()  # which way the return runs: a plate bolted to its rail
    carved(sign, rounded(.26, .082, .012), 0, .006, [("back", 0, 0, .15)], "enamel", "mango", .004, .0012)
    for x in (-.112, .112):
        sign.screw((x, 0, .006), r=.0055)
    model("lane", rails=long, end=end, drum=(drum, (0, axle, 0)), roller=(roller, (0, -.0305, 0)), post=post(1.06), sign=(sign, (0, -.052, side + .0185)))


def build():
    main_belt()
    lanes()
