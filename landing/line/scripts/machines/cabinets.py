"""The two cabinets: folded sheet metal, powder-coated, with drawers that fit inside the frame and an even gap all around."""
import math
from shapes import Shape, boards, model, rounded
from signs import carved

GAP = .005


def frame(s, xs, ys, deep, tube, body="locker"):
    """A frame of square steel tube around a grid. xs, ys: the middles of the tubes, from left to right and from low to high; its front is z = 0."""
    t = tube / 2
    for x in (xs[0], xs[-1]):
        for z in (-t, -deep + t):
            s.box(tube, ys[-1] - ys[0] + tube, tube, (x, (ys[0] + ys[-1]) / 2, z), "shell", .004)
    for y in (ys[0], ys[-1]):
        for z in (-t, -deep + t):
            s.box(xs[-1] - xs[0] - tube + .002, tube - .001, tube - .001, ((xs[0] + xs[-1]) / 2, y, z), "shell", .004)
        for x in (xs[0], xs[-1]):
            s.box(tube - .001, tube - .001, deep - tube * 2 + .002, (x, y, -deep / 2), "shell", .004)
    for x in xs[1:-1]:
        s.box(tube * .8, ys[-1] - ys[0] - tube + .002, tube, (x, (ys[0] + ys[-1]) / 2, -t - .001), "shell", .003)
    for y in ys[1:-1]:
        s.box(xs[-1] - xs[0] - tube + .002, tube * .8, tube, ((xs[0] + xs[-1]) / 2, y, -t - .001), "shell", .003)
    mid, low, high = (ys[0] + ys[-1]) / 2, ys[0] + t, ys[-1] - t
    for k, x in ((-1, xs[0]), (1, xs[-1])):  # its sides are sheet metal with a pressed panel
        s.sheet(rounded(deep - tube * 2, high - low, .002), -.003, .003, body, .001, at=(x, mid, -deep / 2), rot=(0, k * math.pi / 2, 0))
        s.sheet(rounded(deep - tube * 2 - .07, high - low - .07, .014), 0, .0075, body, .004, at=(x, mid, -deep / 2), rot=(0, k * math.pi / 2, 0), back=False)
        for y in (low + .016, high - .016):
            for z in (-tube - .016, -deep + tube + .016):
                s.rivet((x + k * .003, y, z), (k, 0, 0), .0045)
        for i in range(5):  # air for what is in there
            for y in (high - .085 - i * .018, low + .085 + i * .018)[:1 if high - low < .6 else 2]:
                s.box(.0012, .006, .150, (x + k * .0076, y - .0055, -deep / 2), "dark", 0)
                s.box(.0060, .007, .156, (x + k * .0092, y + .0010, -deep / 2), body, .0015, rot=(0, 0, -k * .5))
    s.box(xs[-1] - xs[0], high - low + tube, .004, ((xs[0] + xs[-1]) / 2, mid, -deep + .004), body, 0)
    for x, x2 in zip(xs, xs[1:]):  # it is dark in there
        for y, y2 in zip(ys, ys[1:]):
            s.flat([(x, y), (x2, y), (x2, y2), (x, y2)], -.034, "dark")


def drawer(w, h, sign, tint, sign_at, high, deep, tabs, pull_at, label_at=None):
    """A drawer with its middle at 0 and its front on z = 0: a folded front with a sign pressed into it, a recessed handle, a lock, and a box on rails behind."""
    s = Shape()
    carved(s, rounded(w, h, .007), -.018, 0, [(sign, 0, sign_at, high)], "locker", tint, .007, .005, seg=2)
    s.link("pull", (0, pull_at, 0), (0, 0, 1), 1)
    s.link("lock", (w / 2 - .030, pull_at, 0), (0, 0, 1), 1)
    for i in range(3):
        s.box(.028, .0036, .0012, (-w / 2 + .031, pull_at + (i - 1) * .010, .0002), "dark", 0)
    if label_at:
        s.link("label", (0, label_at, 0), (0, 0, 1), 1)
    side = h - .075
    for x in (-1, 1):
        s.box(.005, side, deep, (x * (w / 2 - .012), -.020, -.018 - deep / 2), "zinc", 0)
        s.box(.005, .022, deep, (x * (w / 2 - .0075), -.020, -.018 - deep / 2), "steel", 0)
    s.box(w - .024, .005, deep, (0, -.020 - side / 2, -.018 - deep / 2), "zinc", 0)
    s.box(w - .024, side, .005, (0, -.020, -.018 - deep), "zinc", 0)
    for i, tone in enumerate(tabs):  # folders, each with its tab
        z = -.060 - i * (deep - .07) / len(tabs)
        s.box(w - .05, side + .002, .006, (0, -.012, z), tone, .001)
        s.box(.056, .020, .005, ((-1 + i % 3) * (w - .13) / 2, side / 2 - .003, z), tone, .001)
    return s


def scouts():
    PITCH_X, PITCH_Y, T, DEEP, HIGH = .34, .37, .030, .44, 1.40
    xs = [-PITCH_X - .001, 0, PITCH_X + .001]
    ys = [HIGH + PITCH_Y / 2 - PITCH_Y * k for k in (3, 2, 1, 0)]
    s = Shape()
    frame(s, xs, ys, DEEP, T)
    top = ys[-1] + T / 2
    s.sheet(rounded(.76, .49, .012), top, top + .030, "shell", .007, at=(0, 0, -DEEP / 2 + .002), rot=(-math.pi / 2, 0, 0), seg=2)
    for x in (xs[0], xs[-1]):
        for z in (-T / 2, -DEEP + T / 2):
            s.box(T - .002, ys[0] - .055, T - .002, (x, (ys[0] + .055) / 2, z), "shell", .004)
            s.foot(x, z)
    s.box(xs[-1] - xs[0] - T, .024, .020, (0, .16, -T / 2), "shell", .003)
    s.box(xs[-1] - xs[0] - T, .024, .020, (0, .16, -DEEP + T / 2), "shell", .003)
    w, h = PITCH_X - T * .9 - GAP * 2, PITCH_Y - T * .9 - GAP * 2
    fronts = [("braces", "mark"), ("tag", "mark2"), ("round", "mark2"), ("hash", "mark"), ("square", "mark"), ("arrow", "mark2")]
    tabs = ["enamel", "sun", "enamel", "palm"]
    parts = {f"drawer{i + 1}": (drawer(w, h, sign, tint, .046, .200, .34, tabs, -.112), ((.17 if i % 2 else -.17), HIGH - i // 2 * PITCH_Y, .002)) for i, (sign, tint) in enumerate(fronts)}
    model("cabinet", body=s, **parts)


def notes():
    T, DEEP, P = .030, .44, .345
    xs, ys = [-1.5 * P, -.5 * P, .5 * P, 1.5 * P], [.520, .972]
    s = Shape()
    frame(s, xs, ys, DEEP, T)
    s.sheet(rounded(1.13, .52, .014), .987, 1.020, "shell", .007, at=(0, 0, -DEEP / 2 + .004), rot=(-math.pi / 2, 0, 0), seg=2)
    for x in (xs[0], xs[-1]):
        for z in (-T / 2, -DEEP + T / 2):
            s.box(T - .002, ys[0] - .055, T - .002, (x, (ys[0] + .055) / 2, z), "shell", .004)
            s.foot(x, z)
    for z in (-T / 2, -DEEP + T / 2):
        s.box(xs[-1] - xs[0] - T, .024, .020, (0, .20, z), "shell", .003)
    w, h = P - T * .9 - GAP * 2, ys[1] - ys[0] - T - GAP * 2
    y = (ys[0] + ys[1]) / 2
    fronts = [("tick", "mark"), ("clock", "mark2"), ("idea", "mark")]
    parts = {f"drawer{i + 1}": (drawer(w, h, sign, tint, .074, .200, .34, ["enamel", "sun", "palm"], -.150, -.078), ((i - 1) * P, y, .002)) for i, (sign, tint) in enumerate(fronts)}
    model("notes", body=s, **parts)


def build():
    with boards(386):
        scouts()
        notes()
