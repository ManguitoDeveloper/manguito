"""Work, money, technology and the small pleasures."""
import math

from everyday import both_sides
from icons import brackets, handset, icon
from pen import *


@icon("sun")
def _():
    rays = line("".join(f"M{12 + 8.9 * math.cos(a)} {12 + 8.9 * math.sin(a)}L{12 + 10 * math.cos(a)} {12 + 10 * math.sin(a)}" for a in [math.pi * i / 4 for i in range(8)]), 2.6)
    return join(dot(12, 12, 5.5), rays)


@icon("cloud")
def cloud():
    return smooth(join(dot(6.6, 14.8, 5.6), dot(12.4, 10.6, 7), dot(18.2, 15.6, 4.8), box(6.6, 12, 11.6, 8.4, 0)), .8)
icon("bolt")(lambda: soft(shape("M15.8 -1.6L2.4 14L10.2 14L8 25.6L21.6 9.6L13.6 9.6Z"), 1.2))


@icon("fire")
def _():
    flame = soft(shape("M12.400 .2C13.4 5 20.6 7.6 20.6 14.4C20.6 19.4 16.8 22.8 12 22.8C7.2 22.8 3.4 19.4 3.4 14.6C3.4 11.2 4.8 8.8 6.8 6.600C7.2 8.6 8 9.6 9 10C8.8 6.4 9.600 2.8 12.4 .2Z"), .8)
    heart = soft(shape("M12.2 11.8C12.8 14 15.8 14.8 15.8 17.6C15.8 19.6 14.2 20.8 12.1 20.8C10 20.8 8.4 19.6 8.4 17.4C8.4 15 11.2 14.2 12.2 11.8Z"), .5)
    return cut(flame, heart)


@icon("coffee")
def _():
    cup = join(box(2.2, 8.2, 14.8, 14, (1.8, 1.8, 5.8, 5.8)), line("M16.6 11.2L17.8 11.2C20 11.2 21.4 12.4 21.4 14.4C21.4 16.4 20 17.6 17.8 17.6L16.200 17.6", 2.5))
    return join(cup, line("M7.7 1.7C6.4 3.2 7.8 4.4 6.500 5.9M12.7 1.7C11.4 3.2 12.8 4.4 11.5 5.9", 2))


@icon("gift")
def _():
    parts = join(box(1.4, 7, 21.2, 5.2, 2), box(3, 13.6, 18, 8.8, (1, 1, 4, 4)))
    bow = line("M12 6.4C9 6.4 6.2 6 6.2 3.9C6.200 1.4 10.8 1.4 12 6.4C13.2 1.4 17.8 1.4 17.8 3.9C17.8 6 15 6.4 12 6.4", 2.1)
    return join(cut(parts, line("M12 8.6L12 24", 1.6)), bow)


@icon("cart")
def _():
    basket = soft(shape("M3.66 5L23.6 5L21 16.4L5.98 16.4Z"), 1.8)
    handle = line("M1.9 2.8L2.7 2.8C3.9 2.8 4.65 3.4 4.9 4.6L6.12 10.6", 2.6)
    return join(smooth(join(basket, handle), .6), dot(9.2, 20.4, 2.2), dot(18.2, 20.4, 2.2))


icon("card")(lambda: cut(box(1.2, 3.8, 21.6, 16.4, 4.8), line("M0 9.7L24 9.7", 1.9), line("M6 15.4L9.6 15.4", 1.9)))
icon("money")(lambda: cut(dot(12, 12, 10.4), line("M15.2 9.2C14.9 7.8 13.7 7.1 12 7.1C10 7.1 8.7 8 8.7 9.5C8.7 12.8 15.4 11.2 15.4 14.5C15.4 16 14 16.900 12 16.9C10.2 16.9 8.9 16.2 8.6 14.8M12 5.2L12 7M12 17L12 18.8", 1.8)))
icon("chart")(lambda: join(box(1.8, 12.6, 5.6, 9.6, 2.4), box(9.2, 7.2, 5.6, 15, 2.4), box(16.6, 1.8, 5.6, 20.4, 2.4)))


@icon("bank")
def _():
    roof = cut(soft(shape("M12 .2L24.6 9.6L-.6 9.6Z"), 1.2), dot(12, 5.9, 1.4))
    return join(roof, line("M5.2 12.6L5.2 16.6M12 12.6L12 16.6M18.8 12.6L18.8 16.6", 3), box(1.4, 19.4, 21.2, 3.2, 1.6))


def page(marks):
    """A sheet with a folded corner."""
    paper = soft(join(box(3.4, 1.4, 10, 21.2, (4.6, 0, 0, 4.6)), shape("M12 1.4L13.6 1.4L20.6 8.4L20.6 18C20.6 20.6 18.6 22.6 16 22.6L12 22.6Z")), 1)
    return cut(paper, line("M13.4 -1L13.4 6.6C13.4 8 14 8.6 15.4 8.6L23 8.6", 1.5), line(marks, 1.8))


icon("file")(lambda: page("M8 13.2L16 13.2M8 17.4L13 17.4"))


@icon("folder")
def folder():
    body = smooth(join(box(1.4, 2.8, 10.6, 12, (4, 3.4, 0, 0)), box(6.4, 5.6, 16.2, 15.8, (0, 4.6, 4.6, 0)), box(1.4, 8, 10, 13.4, (0, 0, 0, 4.6))), 1)
    return cut(body, line("M0 10.6L24 10.6", 1.5))


@icon("book")
def _():
    page = soft(shape("M1.2 3.4C4.8 2 8.6 2.4 11.25 4.6L11.25 22.2C8.6 20.2 4.8 19.8 1.2 21Z"), 1.2)
    return both_sides(page)


icon("code")(lambda: line("M6.6 6.2L2.4 12L6.6 17.8M17.4 6.2L21.6 12L17.4 17.8M13.8 3.8L10.2 20.2", 3.2))
icon("terminal")(lambda: cut(box(1.4, 2.4, 21.2, 19.2, 5.2), line("M6.6 8.4L10.2 12L6.6 15.6M12.8 15.8L17.2 15.8", 2.2)))


@icon("database")
def _():
    can = join(dot(12, 5.6, 9.4, 4.2), box(2.6, 5.6, 18.8, 12.8, 0), dot(12, 18.4, 9.4, 4.2))
    return cut(can, *[line(f"M1.6 {y}C2.8 {y + 5.2} 21.2 {y + 5.2} 22.4 {y}", 1.5) for y in (6.6, 12.8)])


@icon("laptop")
def laptop():
    return join(box(3, 2.8, 18, 13.2, 4), box(.8, 17.8, 22.4, 3.6, 1.8))


icon("laptop-code")(lambda: cut(laptop(), brackets(12, 9.4)))


@icon("robot")
def _():
    """Manguibot from the front: his mango body, his screen, his two loose arms, and the stem with its leaf."""
    body = shape("M12 6C16.6 6 18.9 9.6 19.4 14.4C20 20 17 23.4 12 23.4C7 23.4 4 20 4.6 14.4C5.1 9.6 7.4 6 12 6Z")
    screen = shape("M12 7.6C15.600 7.6 17.2 10 17.6 13.2C18 16.4 16.6 17.5 12 17.5C7.4 17.5 6 16.4 6.4 13.2C6.8 10 8.4 7.6 12 7.6Z")
    eyes = both_sides(box(8.1, 10.8, 2.4, 3.9, 1.1))
    arm = soft(cut(shape("M5 12.6C2.4 14.2 .8 17.4 1.200 20C1.5 21.8 3.6 22 4.6 20.6L7 16Z"), grow(body, 1.1)), .4)
    leaf = soft(shape("M11 5C7.4 5.4 5 3.6 4.4 .3C8 -.3 10.800 1.2 11 5Z"), .4)
    return join(cut(body, screen), eyes, both_sides(arm), leaf, line("M12.7 4.2C12.8 2.9 13.4 1.9 14.4 1.4", 1.7)).transform(1, 0, 0, 1, 0, .15 * K)


@icon("game")
def _():
    pad = smooth(join(box(1.4, 5, 21.2, 11, 5.5), both_sides(turn(box(1.7, 8.6, 6.8, 12.2, 3.4), 14, 5, 14))), 1.6)
    return cut(pad, line("M7.8 8.4L7.8 12.8M5.6 10.6L10 10.6", 1.9), dot(14.6, 12.2, 1.35), dot(17.6, 9.2, 1.35))


@icon("rocket")
def _():
    body = cut(soft(shape("M12 -1.6C16 1.6 17.4 5.8 17.4 10.4L17.4 14.6C17.4 16.2 16.6 17 15 17L9 17C7.4 17 6.6 16.2 6.6 14.6L6.6 10.4C6.6 5.8 8 1.6 12 -1.6Z"), .9), dot(12, 8.8, 2.3))
    fin = soft(cut(shape("M7.4 9.6L2 15L2 21.4L8.6 17.6Z"), grow(body, 1.4)), .6)
    return turn(join(body, both_sides(fin), line("M12 20.2L12 22.8", 3)), 45).transform(.95, 0, 0, .95, 2.24 * K, -1.04 * K)


@icon("sparkles")
def _():
    def spark(x, y, r):
        n = r * .2
        return soft(shape(f"M{x} {y - r}C{x + n} {y - n * 1.6} {x + n * 1.6} {y - n} {x + r} {y}C{x + n * 1.6} {y + n} {x + n} {y + n * 1.6} {x} {y + r}C{x - n} {y + n * 1.6} {x - n * 1.6} {y + n} {x - r} {y}C{x - n * 1.6} {y - n} {x - n} {y - n * 1.6} {x} {y - r}Z"), r * .11)
    return join(spark(9.4, 13.6, 10.4), spark(18.8, 5.6, 5.6))


@icon("branch")
def _():
    return join(line("M6 5L6 19M6 14.6C6 12 7.6 11.2 11 11.2C15.6 11.2 18 10 18 6", 2.6), dot(6, 5, 3.5), dot(6, 19, 3.5), dot(18, 5.4, 3.5))


@icon("package")
def _():
    cube = soft(shape("M12 .4L22.6 6.2L22.6 17.8L12 23.6L1.4 17.8L1.4 6.2Z"), 2)
    return cut(cube, line("M0 5.8L12 12.2L24 5.8M12 12.2L12 25", 1.5))


@icon("flag")
def _():
    cloth = soft(shape("M7 2.8C10.2 1.2 12.8 2.4 15.2 3.2C17.6 4 19.8 3.8 22.6 2.6L22.6 14C19.800 15.4 17.6 15.6 15.2 14.8C12.8 14 10.2 12.8 7 14.4Z"), 1.1)
    return join(cloth, line("M3.8 2.6L3.8 21.4", 2.8))


icon("phone")(lambda: smooth(handset(), .5).transform(1.95, 0, 0, 1.95, (12 - 12.55 * 1.95) * K, (12 - 11.45 * 1.95) * K))


@icon("chat")
def _():
    bubble = drop(12, 11, 10.4, 1, 1.03, .97, 1.05, 1.01, 1.06, .97, 1.04, tall=.88)
    bubble = smooth(join(bubble, soft(shape("M3.2 14L10.6 19C8.2 21.4 5.4 22.8 1.8 23C3.4 20.6 3.8 17.6 3.2 14Z"), .5)), .7)
    return cut(bubble, *[dot(x, 11, 1.55) for x in (7.4, 12, 16.6)])


icon("info")(lambda: cut(dot(12, 12, 10.4), dot(12, 7.3, 1.55), line("M12 11.8L12 16.8", 2.6)))
icon("warning")(lambda: cut(soft(shape("M12 -1.2L25.8 22L-1.8 22Z"), 3), line("M12 8.6L12 13.2", 2.6), dot(12, 17.6, 1.55)))
icon("shield")(lambda: cut(soft(shape("M12 .8L21.6 4L21.6 11.4C21.6 17.2 17.8 21.2 12 23.4C6.2 21.2 2.4 17.2 2.4 11.4L2.4 4Z"), 1.6), line("M8 12L11 15L16.2 8.8", 2.2)))


@icon("like")
def like():
    hand = soft(shape("M7.8 10.2L11.2 2.4C11.8 1 13.2 .8 14.4 1.6C15.800 2.6 16.2 4.2 15.8 6L15.2 8.4L19.4 8.4C22 8.400 23.200 10.2 22.7 12.6L21.4 18.8C20.9 21.2 19.6 22.2 17.4 22.2L12 22.2C10 22.2 8.8 21.6 7.8 20.4Z"), 1.1)
    return join(hand, box(1.4, 9.6, 4.9, 12.4, 2))


@icon("health")
def _():
    return smooth(soft(join(box(8, 1.8, 8, 20.4, 2.6), box(1.8, 8, 20.4, 8, 2.6)), 1), .6)


@icon("hotel")
def _():
    bed = join(box(1.2, 4, 3, 16.6, 1.5), box(19.8, 11, 3, 9.6, 1.5), box(2, 13.6, 20, 4.4, 0), box(9.6, 8, 13.2, 7, (1, 4, 0, 0)))
    return join(smooth(bed, .4), dot(6.8, 10, 2.1))


@icon("wifi")
def _():
    return join(line("M2.6 9.2C8 3.8 16 3.8 21.4 9.2M6.600 13.6C9.8 10.6 14.2 10.6 17.4 13.6", 3), dot(12, 18.6, 2.5))
