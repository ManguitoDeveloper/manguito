"""The icons any page or app needs. The ones made for the landing are in icons.py."""
import math

from icons import handset, icon, trunk
from pen import *


def mirror(p):
    return p.transform(-1, 0, 0, 1, 24 * K, 0)


def both_sides(p):
    return join(p, mirror(p))


def ring(n, r, size, x=12, y=12, start=0):
    """n dots in a circle."""
    return [dot(x + r * math.cos(start + 2 * math.pi * i / n), y + r * math.sin(start + 2 * math.pi * i / n), size) for i in range(n)]


ARROW, CHEVRON = "M4 12L20 12M13.2 5.2L20 12L13.2 18.800", "M8.6 4.8L15.8 12L8.6 19.2"

for way, deg in [("right", 0), ("down", 90), ("left", 180), ("up", 270)]:
    icon(f"arrow-{way}")(lambda deg=deg: turn(line(ARROW, 3.4), deg))
    icon(f"chevron-{way}")(lambda deg=deg: turn(line(CHEVRON, 3.8), deg))

icon("arrow-out")(lambda: line("M5.8 18.2L17.6 6.4M8 6L18 6L18 16", 3.4))
icon("check")(lambda: line("M3.8 12.8L9.4 18.4L20.2 6.4", 3.8))
icon("close")(lambda: line("M5.4 5.4L18.6 18.6M18.6 5.4L5.4 18.6", 3.8))
icon("plus")(lambda: line("M12 3.6L12 20.4M3.6 12L20.4 12", 3.8))
icon("minus")(lambda: line("M3.6 12L20.4 12", 3.8))
icon("menu")(lambda: line("M3.4 5L20.6 5M3.4 12L20.6 12M3.4 19L20.6 19", 3.4))
icon("more")(lambda: join(dot(4.3, 12, 2.6), dot(12, 12, 2.6), dot(19.7, 12, 2.6)))


def lens(hole):
    return join(cut(dot(10.4, 10.4, 8.8), hole), line("M17 17L20.4 20.4", 4))


@icon("search")
def _():
    return lens(dot(10.4, 10.4, 5))


@icon("settings")
def _():
    teeth = [turn(box(9.5, 1.3, 5, 6, 1.7), 45 * i) for i in range(8)]
    return cut(smooth(join(dot(12, 12, 7.9), *teeth), .8), dot(12, 12, 3.4))


@icon("sliders")
def _():
    rows = [("M2.2 6.2L21.8 6.2", 14.4, 6.2), ("M2.2 17.8L21.8 17.8", 9.6, 17.8)]
    return join(*[over(dot(x, y, 3.9), line(d, 2.8), gap=1.4) for d, x, y in rows])


@icon("trash")
def _():
    can = cut(box(4.2, 9.2, 15.6, 13.2, (1.2, 1.2, 4.8, 4.8)), line("M9.5 13L9.5 18.2M14.5 13L14.5 18.2", 1.7))
    return join(can, box(2, 4.4, 20, 3.3, 1.65), line("M8.6 5.4C8.6 3.2 9.4 2.5 12 2.5C14.6 2.5 15.4 3.2 15.4 5.4", 2.2))


TRAY = "M3.2 15.4C3.2 19.4 4.6 20.8 8.2 20.8L15.8 20.8C19.4 20.8 20.8 19.4 20.8 15.4"
icon("download")(lambda: join(line("M12 2.8L12 13.8M6.9 8.9L12 14L17.1 8.9", 3.2), line(TRAY, 3.2)))
icon("upload")(lambda: join(line("M12 3.2L12 14.4M6.9 8.1L12 3L17.1 8.1", 3.2), line(TRAY, 3.2)))
icon("share")(lambda: join(line("M18 5.2L5.6 12L18 18.8", 2.4), dot(18, 5.2, 3.9), dot(5.6, 12, 3.9), dot(18, 18.8, 3.9)))


@icon("link")
def _():
    half = line("M9.4 7L7 7C4.2 7 2 9.2 2 12C2 14.8 4.2 17 7 17L9.4 17", 3.2)
    return turn(join(both_sides(half), line("M8.4 12L15.6 12", 3.2)), -45)


@icon("refresh")
def _():
    loop = line("M19.4 15C18.2 18.100 15.4 20.2 12 20.2C7.500 20.2 3.8 16.5 3.8 12C3.8 7.5 7.5 3.8 12 3.8C14.2 3.8 16.2 4.700 17.6 6.2", 3.3)
    return join(loop, soft(shape("M22.4 .4L22.4 11.2L11.6 10.2Z"), 1.2))


@icon("copy")
def _():
    front = box(8, 8, 14.2, 14.2, 4.4)
    return join(front, soft(cut(box(1.8, 1.8, 14.2, 14.2, 4.4), grow(front)), .5))


@icon("home")
def _():
    house = join(soft(shape("M12 .6L24.4 12.4L-.4 12.4Z"), 1.8), box(3.8, 9, 16.4, 13.2, (0, 0, 4.2, 4.2)))
    return cut(smooth(house, .5), box(9.3, 14.4, 5.4, 10, (2.7, 2.7, 0, 0)))


icon("user")(lambda: join(dot(12, 6.5, 4.9), trunk(12, 22.4, 9.4, 9.7)))


def locked(shackle):
    keyhole = join(dot(12, 14.9, 1.8), line("M12 15L12 18", 1.7))
    return join(cut(box(3.2, 9.8, 17.6, 12.6, 4.8), keyhole), line(shackle, 2.8))


icon("lock")(lambda: locked("M7.2 11L7.2 7.4C7.2 4.4 9.2 2.8 12 2.8C14.8 2.8 16.8 4.4 16.8 7.4L16.8 11"))
icon("unlock")(lambda: locked("M7.2 11L7.2 7.4C7.2 4.4 9.2 2.8 12 2.8C14 2.8 15.6 3.6 16.4 5.2"))


@icon("key")
def _():
    head = cut(dot(6.4, 12, 6.4), dot(5, 12, 2.1))
    return turn(smooth(join(head, line("M11 12L23.2 12M17.6 12L17.6 15.6M22.6 12L22.6 14.800", 3)), .5), -45)


@icon("bell")
def _():
    body = soft(shape("M12 1.4C7 1.4 4.6 5 4.6 9.2L4.6 12.6L1.2 18L22.8 18L19.4 12.6L19.4 9.2C19.4 5 17 1.4 12 1.4Z"), 1.6)
    return join(body, line("M9.4 20.8C10.4 22 13.6 22 14.6 20.8", 2.3))


@icon("calendar")
def _():
    pins = line("M7.4 2.6L7.4 5M16.6 2.6L16.6 5", 2.8)
    days = [dot(x, y, 1.35) for y in (13.6, 17.8) for x in (7.4, 12, 16.6)]
    return join(cut(box(1.8, 3.8, 20.4, 18.4, 5), line("M0 9.8L24 9.8", 1.5), *days), pins)


icon("clock")(lambda: cut(dot(12, 12, 10.4), line("M12 6.2L12 12.2L15.800 14.6", 2.1)))
icon("pin")(lambda: cut(soft(shape("M12 23.8C8.4 20 3 15.6 3 9.8C3 4.800 7 1.4 12 1.4C17 1.4 21 4.8 21 9.8C21 15.6 15.6 20 12 23.8Z"), 1.4), dot(12, 9.8, 3.4)))


@icon("star")
def _():
    points = [(12 + r * math.sin(math.pi * i / 5), 12.9 - r * math.cos(math.pi * i / 5)) for i in range(10) for r in [13.4 if i % 2 == 0 else 6.9]]
    return smooth(soft(shape("M" + "L".join(f"{x} {y}" for x, y in points) + "Z"), 1.7), 1.2)


icon("bookmark")(lambda: soft(join(box(4.2, 1.6, 15.6, 12, (4.6, 4.6, 0, 0)), shape("M4.2 12L19.8 12L19.8 23.6L12 17.6L4.2 23.6Z")), 1.5))
icon("tag")(lambda: cut(soft(shape("M1.6 1.6L12 1.6L23.4 13L13 23.4L1.6 12Z"), 2.4), dot(7.1, 7.1, 1.9)))


LASHES = "M5.6 12.4L3.2 15.6M9.7 14.4L8.8 18.2M14.3 14.4L15.2 18.2M18.4 12.4L20.8 15.6"


@icon("show")
def _():
    """The same eye as `hide`, with its four lashes up."""
    lid = soft(shape("M.6 14C3.8 8.8 7.5 6.6 12 6.6C16.5 6.6 20.2 8.8 23.4 14C20.2 19.2 16.5 21.4 12 21.4C7.5 21.4 3.8 19.2 .6 14Z"), 2)
    lashes = line(LASHES, 2.4).transform(1, 0, 0, -1, 0, 21.4 * K)
    return join(cut(lid, dot(12, 14, 4.6)), dot(12, 14, 2.7), lashes)


icon("hide")(lambda: join(line(arc(12, 14.6, 9.6, 6), 2.7), line(LASHES, 2.4)))


@icon("camera")
def _():
    body = smooth(join(box(1.5, 6, 21, 15.4, 5), box(7, 2.8, 10, 7, 2.8)), 1)
    return join(cut(body, dot(12, 13.3, 4.7)), dot(12, 13.3, 2.8))


icon("image")(lambda: cut(box(1.7, 2.4, 20.6, 19.2, 5), dot(7.7, 8.1, 2), line("M0 19.2L6.6 14.2C7.4 13.6 8.2 13.6 9 14.2L11.400 16L15.2 11.8C16 11 16.8 11 17.6 11.8L24 17.4", 1.5)))
icon("video")(lambda: join(box(1.2, 4.6, 14.8, 14.8, 4.8), soft(shape("M17.6 10.2L23.4 6L23.4 18L17.6 13.8Z"), 1)))
icon("play")(lambda: soft(shape("M4.4 .2L23.4 12L4.4 23.8Z"), 2.6))
icon("pause")(lambda: join(box(3.9, 2.2, 6.2, 19.6, 2.7), box(13.9, 2.2, 6.2, 19.6, 2.7)))


@icon("music")
def _():
    beam = soft(shape("M7.4 4.4L21.6 1.4L21.6 7.2L7.4 10.2Z"), 1.1)
    return smooth(join(beam, line("M8.7 7L8.7 18M20.3 4.6L20.3 15.8", 2.600), dot(6, 18.6, 4, 3.4), dot(17.6, 16.4, 4, 3.4)), .4)




def speaker():
    return soft(shape("M1.2 7.4L6 7.4L13.2 1.6L13.2 22.4L6 16.6L1.2 16.6Z"), 1.7)


def microphone():
    return join(box(7.4, 1.2, 9.2, 13.6, 4.6), line("M3.8 11C3.8 15.8 7 18.4 12 18.4C17 18.4 20.2 15.8 20.2 11M12 18.4L12 21.4", 2.6))


icon("mic")(microphone)
icon("volume")(lambda: join(speaker(), line("M16.4 8.8C17.8 10.8 17.8 13.2 16.4 15.2M19.800 5.4C22.8 9.4 22.8 14.6 19.8 18.6", 2.6)))
icon("headphones")(lambda: join(line("M3.4 16L3.4 12C3.4 6.6 7 2.8 12 2.8C17 2.8 20.6 6.6 20.6 12L20.6 16", 2.7), both_sides(box(2, 12.8, 6.6, 9.4, 3))))
