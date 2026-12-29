import math

from pen import *

ICONS = {}


def icon(name):
    def keep(draw):
        ICONS[name] = draw
        return draw
    return keep


@icon("idea")
def _():
    glass = smooth(join(dot(12, 9.4, 8), box(8, 12, 8, 10.6, (0, 0, 3.6, 3.6))), 2.2)
    bolt = soft(shape("M13.7 4L7.9 10.7L11.3 10.7L10.3 15.2L16.1 8.5L12.7 8.5Z"), .35)
    return cut(glass, bolt, line("M5 18.1C9.6 18.7 14.4 18.7 19 18.1", 1.5))


def trunk(x, y, w, h):
    """The body every person shares: a wide oval on a flatter base. y is the bottom."""
    return shape(
        f"M{x - w} {y - .4 * h}C{x - w} {y - .76 * h} {x - .58 * w} {y - h} {x} {y - h}C{x + .58 * w} {y - h} {x + w} {y - .76 * h} {x + w} {y - .4 * h}"
        f"C{x + w} {y - .1 * h} {x + .64 * w} {y} {x} {y}C{x - .64 * w} {y} {x - w} {y - .1 * h} {x - w} {y - .4 * h}Z"
    )


@icon("team")
def _():
    front = trunk(12, 21.4, 7.2, 8.8)
    sides = cut(join(trunk(5.4, 20, 5, 6.6), trunk(18.6, 20, 5, 6.6)), grow(front))
    return join(dot(12, 6.6, 4.1), front, dot(3.9, 9.6, 2.5), dot(20.1, 9.6, 2.5), soft(sides, .5))


@icon("user-search")
def _():
    lens = dot(17, 15.8, 4.5)
    glass = join(cut(lens, dot(17, 15.8, 2.1)), line("M20.3 19.1L21.9 20.7", 2.4))
    body = cut(trunk(9.6, 21.8, 8.3, 10), grow(join(lens, glass)))
    return join(dot(9.6, 6.2, 4.5), soft(body, .6), glass)


def fold():
    """The flap of an envelope, the same one closed or open."""
    return line("M.6 8C5.4 12.8 8.6 14.2 12 14.2C15.4 14.2 18.6 12.8 23.4 8", GAP)


@icon("mail")
def _():
    return cut(box(1.6, 3.8, 20.8, 16.4, 4.6), fold())


@icon("send")
def _():
    wings = shape("M24 0C16 1.6 7.4 5.2 .2 9.8L6.4 15.6L13.4 19.8L18.8 23.4C21.8 16.6 23.6 8.4 24 0Z")
    tail = shape("M5.6 13L13.8 19.4C11.6 21.4 9.4 22.6 6.6 23.2C5.8 20 5.6 16.6 5.6 13Z")
    plane = smooth(join(soft(wings, 1.7), soft(tail, .5)), .4)
    return soft(cut(plane, line("M19.4 4.6L9.8 14.6L7.4 25", GAP)), .3).transform(.95, 0, 0, .95, .06 * K, .86 * K)


@icon("sleepless")
def _():
    moon = soft(cut(dot(11.4, 12.6, 9.6), dot(16.6, 7.6, 7.6)), .9)
    star = soft(shape("M17.3 2.4C17.7 5.4 18.6 6.3 21.6 6.7C18.6 7.1 17.7 8 17.3 11C16.9 8 16 7.1 13 6.7C16 6.3 16.9 5.4 17.3 2.4Z"), .45)
    return join(moon, star)


@icon("by-hand")
def _():
    pen = soft(join(box(8.3, .2, 7.4, 17, 3), shape("M8.3 14L15.7 14L15.7 17.2L12 25.8L8.3 17.2Z")), .9)
    cuts = join(line("M6 17.6C10.2 16.2 13.8 16.2 18 17.6", 1.5), line("M6 4.4C10.2 5.8 13.8 5.8 18 4.4", 1.5))
    return turn(cut(pen, cuts), 45)


@icon("unplugged")
def _():
    plug = join(box(7.2, 14.4, 9.6, 5.8, (1.3, 1.3, 4.6, 4.6)), line("M9.9 14.6L9.9 11.8M14.1 14.6L14.1 11.8", 2), line("M12 19L12 24", 2.4))
    socket = join(box(7.2, 1.8, 9.6, 5.6, (4.6, 4.6, 1.3, 1.3)), line("M12 3L12 0", 2.4))
    return turn(join(plug, socket), 45)


@icon("bug")
def _():
    legs = line("M6.8 11.6C4.6 11.2 3.4 9.8 3.2 7.4M17.2 11.6C19.4 11.2 20.6 9.8 20.8 7.4M7 15L1.9 15M17 15L22.1 15M8.4 18.4C5.8 18.4 4.2 19.6 3.9 21.9M15.6 18.4C18.2 18.4 19.8 19.6 20.1 21.9", 2)
    skull = smooth(join(box(5.3, 8.8, 13.4, 10.6, (6.7, 6.7, 4.6, 4.6)), box(8.1, 16, 7.8, 7, (0, 0, 2, 2))), .7)
    eyes = join(dot(9.2, 14.2, 1.85, 2), dot(14.8, 14.2, 1.85, 2))
    nose = soft(shape("M12 15.9L13.3 18.2L10.7 18.2Z"), .3)
    teeth = line("M10.7 21L10.7 24M13.3 21L13.3 24", 1)
    top = soft(cut(join(dot(12, 7.4, 4.7), box(7.3, 7.4, 9.4, 3, 0)), grow(skull, 1.4), box(0, 9.3, 24, 9, 0)), .55)
    feelers = line("M9.6 4.2L8.2 2M14.4 4.2L15.8 2", 1.8)
    return join(cut(join(legs, skull), eyes, nose, teeth), top, feelers)


def heart():
    whole = soft(shape("M12 22.4C9.4 22.4 1 16.2 1 9.4C1 5.4 3.9 2.6 7.3 2.6C9.2 2.6 10.9 3.4 12 4.9C13.1 3.4 14.8 2.6 16.7 2.6C20.1 2.6 23 5.4 23 9.4C23 16.2 14.6 22.4 12 22.4Z"), 1.6)
    return smooth(whole, .8)


icon("care")(lambda: cut(heart(), line("M16.4 6.6C18.2 6.6 19.4 7.8 19.4 9.6", 1.7)))


@icon("upset")
def _():
    eyes = join(dot(8.3, 9.7, 1.6), dot(15.3, 9.7, 1.6))
    return cut(dot(12, 12, 10.2), eyes, turn(line(arc(13.2, 15.2, 3.6, -.9), 2), -19, 13.2, 15.1))


@icon("hands-off")
def _():
    fingers = line("M7.9 12L7.9 5.4M11.8 11L11.8 2.8M15.7 12L15.7 4.3M19.6 14L19.6 8.2", 2.75)
    palm = shape("M6.53 11L20.97 11L20.97 14.6C20.97 19.4 17.7 22.6 13.4 22.6C9.8 22.6 7.6 21 6 18.2L2.4 13.2C1.4 11.6 3.4 9.8 4.9 11.2L6.53 13Z")
    crease = line("M10.6 18.8C11 16.4 12.8 15 15.6 15", 1.5)
    return cut(join(fingers, soft(palm, .5)), crease)


@icon("urgent")
def _():
    lamp = box(5.8, 7.8, 12.4, 10.4, (6.2, 6.2, 1, 1))
    shine = line("M9.2 14.2C9.2 12.4 10.2 11.3 12 11.2", 1.6)
    rays = line("M12 2.2L12 3.9M4.4 4.8L5.6 6M19.6 4.8L18.4 6M1.8 11.8L2.8 11.8M22.2 11.8L21.2 11.8", 2.1)
    return join(cut(lamp, shine), box(3.2, 19.3, 17.6, 3.2, 1.6), rays)


@icon("watch")
def _():
    def eye(x):
        return cut(dot(x, 12, 5.1, 9), dot(x + 1.5, 13, 2.5, 2.9))
    return join(eye(6.2), eye(17.8))


@icon("quality")
def _():
    waves = [dot(12 + 6.5 * math.cos(math.pi * i / 5), 8.7 + 6.5 * math.sin(math.pi * i / 5), 1.9) for i in range(10)]
    badge = smooth(join(dot(12, 8.7, 7.3), *waves), 1.2)
    ribbon = soft(shape("M5.4 10L12.2 13L9.6 24.2L7.4 21L2.6 21.4Z"), .7)
    ribbons = cut(join(ribbon, ribbon.transform(-1, 0, 0, 1, 24 * K, 0)), grow(badge, 1.4))
    return join(cut(badge, line("M8.7 9L11.1 11.3L15.4 6.6", 2.1)), soft(ribbons, .45))


@icon("ask")
def _():
    front = drop(9.7, 8.9, 8.7, 1, 1.04, .96, 1.07, 1.02, 1.08, .97, 1.1, tall=.86)
    front = smooth(join(front, soft(shape("M3.4 12L9.6 15.4C7.6 17.6 5 19 2 19.2C3.4 17.2 3.8 14.8 3.4 12Z"), .4)), .6)
    back = drop(16.1, 15.4, 6.5, 1.02, 1.08, .98, 1.08, 1, 1.05, .97, 1.08, tall=.88)
    back = smooth(join(back, soft(shape("M21.6 17L16.4 20.4C18 21.8 20 22.6 22.6 22.8C21.6 21 21.4 19 21.6 17Z"), .4)), .6)
    mark = join(line("M7.2 6.5C7.4 5.1 8.4 4.4 9.8 4.4C11.4 4.4 12.5 5.3 12.5 6.7C12.5 8.6 9.8 8.5 9.8 10.2", 2), dot(9.8, 13.2, 1.2))
    return join(cut(front, mark), soft(cut(back, grow(front, 1.5)), .4))


def brackets(x=12, y=10.6, size=1, w=1.6):
    """The code mark on every screen, always this one."""
    return line("M8.9 7.8L6.7 10.6L8.9 13.4M15.1 7.8L17.3 10.6L15.1 13.4M12.9 7.2L11.1 14", w / size).transform(size, 0, 0, size, (x - 12 * size) * K, (y - 10.6 * size) * K)


@icon("mobile")
def phone():
    return cut(box(4, 1.2, 16, 21.6, 4.4), line("M10.2 18.9L13.8 18.9", 1.7))


icon("mobile-code")(lambda: cut(phone(), brackets()))


@icon("consultant")
def _():
    grip = line("M8.2 7L8.2 5.2C8.2 3.8 9.1 2.9 10.5 2.9L13.5 2.9C14.9 2.9 15.8 3.8 15.8 5.2L15.8 7", 2.2)
    case = box(1.6, 6.2, 20.8, 15.6, 4.6)
    clasp = box(10.7, 11.4, 2.6, 4.6, 1.3)
    return join(cut(case, line("M.6 11C4.6 13 8 13.7 12 13.7C16 13.7 19.4 13 23.4 11", GAP), grow(clasp, 1.4)), clasp, grip)


@icon("full-stack")
def _():
    def card(x, y):
        return soft(shape(f"M{x} {y}L{x + 12.6} {y - 1.8}L{x + 12.6} {y + 12.8}L{x} {y + 14.6}Z"), 3)
    front, mid, back = card(10, 8.2), card(5.5, 5.5), card(1, 2.8)
    return join(front, soft(cut(mid, grow(front, 1.5)), .5), soft(cut(back, grow(join(front, mid), 1.5)), .5))


@icon("web")
def _():
    rim = edge(dot(12, 12, 4.7, 11), 1.5)
    return cut(dot(12, 12, 10.4), rim, line("M.6 10.6C4 13.2 7.8 14.2 12 14.2C16.2 14.2 20 13.2 23.4 10.6", 1.5))


@icon("repairs")
def _():
    jaw = cut(dot(12, 6, 6.6), box(9.7, -3, 4.6, 9.4, (0, 0, 2.3, 2.3)))
    tool = smooth(join(soft(jaw, .7), box(8.4, 9, 7.2, 16, 3.6)), 1)
    return turn(cut(tool, dot(12, 21.2, 1.3)), 45)


@icon("second-life")
def _():
    x, y = 12, 12.7

    def three(p):
        return join(p, turn(p, 120, x, y), turn(p, 240, x, y))

    loop = shape(f"M{x} {y - 11.2}L{x + 9.7} {y + 5.6}L{x - 9.7} {y + 5.6}Z")
    band = edge(soft(loop, 2.6), 5)
    tip = soft(shape(f"M{x + 2.6} {y - .4}L{x + 2.6} {y + 11.6}L{x - 4.4} {y + 5.6}Z"), .9)
    arms = soft(cut(band, three(box(x - 5.2, y + 3, 6.4, 8, 0))), .7)
    neck = both(band, box(x + 1.2, y + 2, 2.4, 7, 0))
    return smooth(join(arms, three(join(tip, neck))), .35)


@icon("design")
def _():
    board = shape("M12 1.6C17.9 1.6 22.4 5.5 22.4 10.6C22.4 14.3 19.7 16.3 16.6 16.3L14.9 16.3C13.5 16.3 13.1 17.6 13.8 18.7C14.8 20.3 14 22.4 11.8 22.4C5.9 22.4 1.6 17.8 1.6 12C1.6 6.2 6.2 1.6 12 1.6Z")
    paint = [
        drop(5.7, 13.6, 1.2, 1, 1.1, .92, 1.08, .95),
        drop(7.1, 8.7, 1.65, 1.12, .9, 1.08, .94, 1.1),
        drop(11.5, 5.8, 2.05, .95, 1.1, .9, 1.12, .96),
        drop(16.9, 8.7, 2.6, 1.08, .9, 1.12, .92, 1.06),
    ]
    return cut(board, *paint)


@icon("degree")
def _():
    roof = "M11.6 2.4L23.8 8.8L11.6 15.2L-.6 8.8"
    cap = soft(shape(roof + "Z"), 1.2)
    band = cut(box(4.6, 9, 14, 11.8, (0, 0, 5.4, 5.4)), grow(shape(roof + "L-.6 0L23.8 0Z"), 1.5))
    return join(cap, soft(band, .5), line("M21.4 9.4L21.4 15.4", 1.8), dot(21.4, 17.6, 1.8))


@icon("languages")
def _():
    """The A in front of the kanji for fruit."""
    letter = line("M12.9 21.7L17.2 11.2L21.5 21.7M14.6 18.4L19.8 18.4", 2.7)
    fruit = join(
        line("M3.6 1.8L12.8 1.8L12.8 8.6L3.6 8.6ZM3.6 5.2L12.8 5.2M8.2 1.8L8.2 18.6", 1.8),
        line("M1.6 12L14.8 12", 1.9),
        line("M7.6 12.4C6.2 14.6 4.2 16.4 1.9 17.5M8.8 12.4C9.6 13.8 10.8 15 12 15.8", 1.9),
    )
    return join(letter, soft(cut(fruit, grow(letter, 1.4)), .3))


def handset():
    return join(box(7.3, 6.2, 3.4, 4.8, 1.7), box(13, 13.3, 4.8, 3.4, 1.7), line("M8.4 9C8.4 12.7 11.3 15.6 15 15.6", 2.2))


@icon("whatsapp")
def _():
    bubble = smooth(join(dot(12.1, 11.8, 10.2), soft(shape("M4 15L9.6 20.6L1.5 23Z"), 1)), .5)
    return cut(bubble, smooth(handset(), .5))


@icon("linkedin")
def _():
    letters = join(dot(7.3, 7.3, 1.55), line("M7.3 11.5L7.3 17M11.7 17L11.7 11.5M11.7 14C11.9 12.4 12.9 11.5 14.3 11.5C15.9 11.5 16.9 12.6 16.9 14.3L16.9 17", 2.3))
    return cut(box(1.8, 1.8, 20.4, 20.4, 5.2), letters)


@icon("github")
def _():
    ears = soft(shape("M4 1.2L11 4.2L5 10.4ZM20 1.2L13 4.2L19 10.4Z"), .75)
    face = smooth(join(drop(12, 8.9, 8.1, 1.02, 1.02, .98, 1.02, 1.02, 1, .98, 1, tall=.76), ears), 1)
    body = join(trunk(12, 23, 4.7, 9.4), box(7.3, 19, 9.4, 4, (0, 0, 1.6, 1.6)))
    tail = line("M8.6 20.4C5.4 21 5.6 17.9 3.2 17.5", 1.9)
    return smooth(join(face, body, tail), .5)
