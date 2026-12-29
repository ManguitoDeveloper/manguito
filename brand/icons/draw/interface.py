"""Buttons, signs, faces and messages."""
from everyday import both_sides, lens, mirror
from icons import fold, heart, icon, trunk
from pen import *
from working import like

FACE = (12, 12, 10.4)


def flip(p):
    return p.transform(1, 0, 0, -1, 0, 24 * K)


def corners(d, w):
    """The same corner four times, like the frame of a camera."""
    return join(*[turn(line(d, w), 90 * i) for i in range(4)])


icon("kebab")(lambda: join(dot(12, 4.3, 2.6), dot(12, 12, 2.6), dot(12, 19.7, 2.6)))
icon("filter")(lambda: soft(shape("M.8 2.2L23.2 2.2L23.2 5.8L14.9 14L14.9 20.2L9.1 24L9.1 14L.8 5.8Z"), 1.5))

BACK = "M4.4 8.6L14 8.6C17.8 8.6 20.4 11 20.4 14.4C20.4 17.8 17.8 20.2 14 20.2L9 20.2M9 3.4L3.8 8.6L9 13.8"
icon("undo")(lambda: line(BACK, 3.3))
icon("redo")(lambda: mirror(line(BACK, 3.3)))
icon("expand")(lambda: line("M14.4 3.4L20.6 3.4L20.6 9.6M20 4L14.4 9.6M9.6 20.6L3.4 20.6L3.4 14.4M4 20L9.6 14.4", 3.2))
icon("shrink")(lambda: line("M14.2 3.6L14.2 9.8L20.4 9.8M14.8 9.2L20.4 3.6M9.8 20.4L9.8 14.2L3.6 14.2M9.2 14.8L3.6 20.4", 3.2))
SWAP = "M3.6 7L20 7M15.8 2.8L20.2 7L15.8 11.2M20.4 17L4 17M8.2 12.8L3.800 17L8.2 21.2"
icon("swap")(lambda: line(SWAP, 3))
icon("sort")(lambda: turn(line(SWAP, 3), 90))
icon("grid")(lambda: join(*[box(x, y, 9.3, 9.3, 3) for x in (1.8, 12.9) for y in (1.8, 12.9)]))
icon("list")(lambda: join(*[dot(3.9, y, 2.1) for y in (5, 12, 19)], line("M10 5L20.8 5M10 12L20.8 12M10 19L20.8 19", 3.2)))
icon("drag")(lambda: join(*[dot(x, y, 2.3) for x in (8, 16) for y in (4.4, 12, 19.6)]))


@icon("edit")
def _():
    pen = turn(soft(shape("M9 -.6L15 -.6L15 13L12 18.2L9 13Z"), 1.1), 45)
    return over(pen, box(1.6, 4.4, 18, 18, 5), gap=1.5)


@icon("print")
def _():
    out = box(6, 14.2, 12, 8.4, (1, 1, 2.6, 2.6))
    body = cut(box(1.4, 7.4, 21.2, 11.4, 4), grow(out, 1.4), dot(18.4, 11, 1.1))
    return join(box(5.6, 1.4, 12.8, 4.5, (2.6, 2.6, .8, .8)), soft(body, .5), out)


CORNER = "M3 8.6L3 7.4C3 4.6 4.6 3 7.4 3L8.6 3"
icon("scan")(lambda: join(corners(CORNER, 3), line("M7 12L17 12", 3)))
icon("face-scan")(lambda: join(corners(CORNER, 2.8), dot(9, 9.6, 1.6), dot(15, 9.6, 1.6), line(arc(12, 16.9, 4, 2.4), 2.2)))


@icon("qr")
def _():
    eye = cut(box(1.8, 1.8, 9, 9, 2.8), box(4.7, 4.7, 3.2, 3.2, .9))
    return join(eye, mirror(eye), flip(eye), box(13.4, 13.4, 4, 4, 1.2), box(18.2, 18.2, 4, 4, 1.2))


icon("paperclip")(lambda: line("M20.4 11.4L11.8 19.8C9.4 22.2 5.8 22.2 3.6 20C1.500 17.8 1.6 14.4 3.9 12L12.4 3.7C14.1 2 16.8 2 18.4 3.6C20 5.200 20 7.700 18.3 9.4L10.2 17.4C9.3 18.3 8 18.3 7.2 17.5C6.4 16.7 6.4 15.4 7.3 14.500L14.4 7.5", 2.4))


@icon("scissors")
def _():
    a = math.radians(38)
    c, k = math.cos(a), math.sin(a)
    blade = shape("M-6.5 1.25L12.1 1.25C12.7 1.25 12.9 .75 12.5 .35C9.1 -2.25 5 -2.65 1.2 -2.35C-.6 -2.15 -1.4 -1.25 -3 -1.25L-6.5 -1.25Z", (c, k, k, -c, 11.2, 12))
    half = cut(join(soft(blade, 0.35), dot(5.3, 5.5, 3.9)), dot(5.3, 5.5, 1.6))
    other = half.transform(1, 0, 0, -1, 0, 24 * K)
    return cut(join(half, other), dot(11.7, 12, 0.95))


@icon("clipboard")
def _():
    clip = box(7.2, 1.2, 9.6, 5.2, 2.2)
    return over(clip, cut(box(3, 3.2, 18, 19.4, 4.8), line("M8 12L16 12M8 17L13 17", 1.8)), gap=1.4)


icon("zoom-in")(lambda: lens(line("M10.4 6.8L10.4 14M6.8 10.4L14 10.4", 2.3)))
icon("zoom-out")(lambda: lens(line("M6.8 10.4L14 10.4", 2.3)))
icon("login")(lambda: over(line("M2.6 12L14.6 12M10.2 7.2L15 12L10.2 16.8", 3), box(10.4, 1.8, 11.8, 20.4, 4.6), gap=1.4))
icon("logout")(lambda: join(over(line("M9.8 12L20.6 12", 3), box(1.8, 1.8, 11.6, 20.4, 4.6), gap=1.4), line("M16.4 7.2L21.2 12L16.4 16.8", 3)))
icon("power")(lambda: line("M12 2.6L12 11.4M6.4 6.4C4.6 8 3.6 10.2 3.6 12.8C3.6 17.4 7.2 21 12 21C16.8 21 20.4 17.4 20.4 12.8C20.4 10.2 19.4 8 17.6 6.4", 3.3))


@icon("history")
def _():
    loop = line("M4.6 15C5.8 18.1 8.6 20.2 12 20.2C16.5 20.2 20.2 16.500 20.2 12C20.2 7.5 16.5 3.8 12 3.8C9.8 3.8 7.8 4.7 6.4 6.2", 3.1)
    return join(loop, soft(shape("M1.6 .4L1.6 11.2L12.4 10.2Z"), 1.2), line("M12.6 8L12.6 12.6L15.400 14", 2.2))


@icon("save")
def _():
    disk = soft(join(box(1.8, 1.8, 14, 20.4, (4.6, 0, 0, 4.6)), box(1.8, 9, 20.4, 13.2, (0, 0, 4.6, 4.6)), shape("M12 1.8L16.4 1.8L22.2 7.6L22.2 12L12 12Z")), 1.2)
    return cut(disk, box(7, -2, 7.4, 8.6, 1.6), box(6.6, 13.6, 10.8, 12, 2.2))


icon("help")(lambda: cut(dot(*FACE), line("M9 9.2C9.2 7.4 10.4 6.4 12.1 6.4C13.9 6.4 15.2 7.5 15.2 9.1C15.2 11.3 12.1 11.3 12.1 13.4", 2.3), dot(12.1, 17.3, 1.5)))
icon("success")(lambda: cut(dot(*FACE), line("M7.4 12.4L10.6 15.6L16.8 8.6", 2.5)))
icon("error")(lambda: cut(dot(*FACE), line("M8.6 8.6L15.4 15.4M15.4 8.6L8.6 15.4", 2.5)))
icon("ban")(lambda: join(cut(dot(*FACE), dot(12, 12, 7)), line("M6 6L18 18", 3.4)))


@icon("trophy")
def _():
    cup = soft(shape("M5.8 1.6L18.2 1.6L18.2 8.4C18.2 12.6 15.6 15 12 15C8.4 15 5.8 12.6 5.8 8.4Z"), 1)
    ears = line("M6.400 4.4L2.8 4.4C2.6 8.2 4.2 10.6 7.4 11M17.6 4.4L21.2 4.4C21.4 8.2 19.8 10.6 16.6 11", 2.2)
    return join(cup, ears, line("M12 14L12 20", 3.2), box(6.2, 18.9, 11.6, 3.6, 1.8))


@icon("medal")
def _():
    disc = dot(12, 15.4, 7.2)
    band = soft(cut(both_sides(shape("M3.4 .8L9.6 .8L13.8 10L8 12Z")), grow(disc, 1.4)), .7)
    return join(cut(disc, line("M10.8 13.6L12.4 12.4L12.4 18.4", 1.9)), band)


icon("target")(lambda: join(cut(dot(*FACE), dot(12, 12, 7.4)), dot(12, 12, 4.4)))
icon("broken-heart")(lambda: soft(cut(heart(), line("M14 0L10.2 8.4L14.2 11.8L10.6 16.2L12.6 25", 1.6)), .3))


def person(mark):
    """Someone with a small sign next to them."""
    sign = line(mark, 2.8)
    return join(dot(9.6, 6.2, 4.5), soft(cut(trunk(9.6, 21.8, 8.3, 10), grow(sign, 1.4)), .6), sign)


icon("user-add")(lambda: person("M18.2 12.4L18.2 20.4M14.2 16.4L22.2 16.4"))
icon("user-check")(lambda: person("M13.8 16.6L17 19.8L22.2 13.400"))

SMILE = arc(12, 17.2, 4.4, 2.6)
icon("happy")(lambda: cut(dot(*FACE), dot(8.4, 9.4, 1.6), dot(15.6, 9.4, 1.6), line(SMILE, 2.1)))
icon("wink")(lambda: cut(dot(*FACE), dot(8.4, 9.4, 1.6), line(arc(15.6, 8.7, 1.9, -1), 1.9), line(SMILE, 2.1)))
icon("cool")(lambda: cut(dot(*FACE), box(4.8, 7.6, 6.4, 5, (.8, .8, 2.6, 2.6)), box(12.8, 7.6, 6.4, 5, (.8, .8, 2.6, 2.6)), line("M4.600 8.3L19.400 8.3", 1.4), line(arc(12, 17.6, 3.5, 1.5), 2)))


@icon("love")
def _():
    small = [heart().transform(.27, 0, 0, .27, x * K, 5.6 * K) for x in (4.7, 12.8)]
    return cut(dot(*FACE), *small, line(arc(12, 17.6, 4.4, 2.6), 2.1))


icon("crown")(lambda: join(soft(shape("M.2 3.8L7 9.4L12 .8L17 9.4L23.8 3.8L21 17L3 17Z"), 1.1), box(3, 18.6, 18, 3.4, 1.7)))
icon("dislike")(lambda: flip(like()))


@icon("ghost")
def _():
    sheet = join(box(3.2, 1.4, 17.6, 18.4, (8.8, 8.8, 0, 0)), *[dot(x, 19.6, 2.93) for x in (6.13, 12, 17.87)])
    return cut(smooth(sheet, .4), dot(9, 10, 1.7, 2.2), dot(15, 10, 1.7, 2.2))


@icon("skull")
def _():
    head = smooth(join(dot(12, 10.4, 9.8, 9), box(7, 14, 10, 8.6, (0, 0, 2.6, 2.6))), 1)
    nose = soft(shape("M12 13.6L13.9 16.8L10.1 16.8Z"), .4)
    return cut(head, dot(8.1, 11.2, 2.4, 2.6), dot(15.9, 11.2, 2.4, 2.6), nose, line("M10.4 20.2L10.4 24M13.6 20.2L13.6 24", 1.2))


icon("inbox")(lambda: cut(box(1.6, 2.4, 20.8, 19.2, 5.2), line("M0 13.2L6 13.2C7.2 13.2 7.7 13.8 8.200 14.8C8.8 16 9.8 16.600 12 16.6C14.2 16.6 15.2 16 15.8 14.8C16.3 13.8 16.8 13.2 18 13.2L24 13.2", 1.6)))
icon("at")(lambda: join(cut(dot(12, 12, 5), dot(12, 12, 2.2)), line("M15.8 8.2L15.8 13.2C15.8 15.4 16.8 16.4 18.2 16.4C20.200 16.4 21.200 14.6 21.2 12C21.2 6.8 17.2 2.8 12 2.8C6.8 2.8 2.8 6.8 2.8 12C2.8 17.2 6.8 21.2 12 21.2C13.800 21.2 15.4 20.8 16.8 20", 2.5)))


@icon("megaphone")
def _():
    horn = soft(shape("M9.8 6.2L22.6 .2L22.6 19.8L9.8 14.8Z"), 1.4)
    back = soft(cut(box(1.2, 5.6, 14, 9.8, 4), box(8.6, 0, 16, 24, 0)), .5)
    return join(horn, back, soft(cut(line("M6 15L7.4 20.8", 3.6), box(0, 0, 24, 16.6, 0)), .5))


@icon("quote")
def _():
    mark = join(dot(6.6, 14.6, 4.9), line("M3.2 14.4C3.2 9.8 5.2 6.8 8.8 5.6", 3))
    return join(mark, mark.transform(1, 0, 0, 1, 11.2 * K, 0))


icon("rss")(lambda: join(dot(5.2, 18.8, 3), line("M3.6 10.2C9.2 10.2 13.8 14.8 13.8 20.400M3.6 3.4C13 3.4 20.6 11 20.6 20.4", 3.3)))
icon("mail-open")(lambda: cut(join(soft(shape("M1.6 8.6L12 .2L22.4 8.6L22.4 18L1.6 18Z"), 2.6), box(1.6, 12, 20.8, 10.4, (0, 0, 4.6, 4.6))), fold().transform(1, 0, 0, 1, 0, 2.2 * K)))
icon("id-card")(lambda: cut(box(1.2, 3.4, 21.6, 17.2, 5), dot(7.8, 9.4, 2.300), trunk(7.8, 16.8, 3.7, 4), line("M14.6 9.8L18.600 9.8M14.6 14.4L17.2 14.4", 1.9)))


@icon("password")
def _():
    star = join(*[turn(line("M7 10.300L7 13.7", 1.3), 60 * i, 7, 12) for i in range(3)])
    return cut(box(1, 5.4, 22, 13.2, 5), *[star.transform(1, 0, 0, 1, x * K, 0) for x in (-.6, 5, 10.6)])


@icon("cookie")
def _():
    bite = join(dot(21.4, 3.4, 5), dot(22.8, 10, 2.8))
    return cut(soft(cut(dot(*FACE), bite), .8), dot(8.2, 8.2, 1.7), dot(14, 11.6, 1.5), dot(8, 14.8, 1.4), dot(14.2, 17.2, 1.7))
