"""Music, money, food, trips and the rest of the day."""
from everyday import both_sides, microphone, mirror, speaker
from icons import brackets, heart, icon
from interface import flip
from pen import *
from working import cloud


def skip():
    return join(soft(shape("M1.6 .6L17.4 12L1.6 23.4Z"), 2.4), box(18.2, 2.2, 4, 19.6, 2))


icon("next")(skip)
icon("previous")(lambda: mirror(skip()))
icon("stop")(lambda: box(2.6, 2.6, 18.8, 18.8, 5))
icon("record")(lambda: join(cut(dot(12, 12, 10.4), dot(12, 12, 7.6)), dot(12, 12, 5.6)))
icon("shuffle")(lambda: line("M2.8 17.4L5 17.4C10.8 17.4 11.4 6.6 17 6.6L20 6.6M2.8 6.6L5 6.6C7.2 6.6 8.6 7.900 9.6 9.6M13.2 14.8C14.2 16.4 15.400 17.4 17 17.4L20 17.4M17.6 3L21.2 6.6L17.6 10.2M17.6 13.8L21.2 17.4L17.6 21", 2.7))
icon("repeat")(lambda: line("M3.4 11L3.4 10C3.4 7.6 5 6 7.4 6L19.4 6M16.2 2.2L20.2 6L16.2 9.8M20.6 13L20.6 14C20.6 16.4 19 18 16.6 18L4.6 18M7.8 14.2L3.8 18L7.8 21.8", 2.9))
icon("mute")(lambda: join(speaker(), line("M17 9.4L22 14.6M22 9.4L17 14.6", 2.6)))


@icon("mic-off")
def _():
    slash = line("M3.4 3.4L20.6 20.6", 2.7)
    return join(cut(microphone(), grow(slash, 1.4), box(6.9, 9.6, 4.6, 4.3, 0), box(8.6, 9.6, 3, 5.3, 0)), slash)


icon("radio")(lambda: join(cut(box(1.2, 7, 21.6, 15.2, 4.6), dot(8, 14.6, 3.6), line("M15 12L18.6 12", 1.9), dot(16.8, 17.2, 1.4)), dot(8, 14.6, 1.8), line("M6 7.4L17.6 2.4", 2.3)))
icon("speaker")(lambda: join(cut(box(3.6, 1.2, 16.8, 21.6, 4.8), dot(12, 6.2, 1.8), dot(12, 14.8, 4.6)), dot(12, 14.8, 2.4)))


@icon("tv")
def tv():
    return join(cut(box(1.2, 6.2, 21.6, 15.6, 4.8), box(4.4, 9.4, 12, 9.2, 2.4), dot(19.4, 11.6, 1.2), dot(19.4, 16, 1.2)), line("M7.4 2.4L12 7L16.6 2.4", 2.4))


icon("tv-code")(lambda: join(tv(), brackets(10.4, 14, .74, 1.5)))

icon("vinyl")(lambda: join(cut(dot(12, 12, 10.4), dot(12, 12, 3.4), line("M12 5.2C8.200 5.2 5.2 8.2 5.2 12M18.8 12C18.8 15.8 15.8 18.8 12 18.8", 1.5)), dot(12, 12, 1.5)))
icon("dice")(lambda: cut(box(1.8, 1.8, 20.4, 20.4, 5.4), *[dot(x, y, 1.8) for x, y in ((7.4, 7.4), (16.6, 7.4), (12, 12), (7.4, 16.6), (16.6, 16.6))]))


@icon("wallet")
def _():
    purse = cut(box(1.4, 4.2, 21, 17.6, 5), box(14, 9.8, 12, 6.4, 3.2))
    return join(purse, box(15.6, 11.3, 7.6, 3.4, 1.7))


@icon("coins")
def _():
    front = dot(8.8, 15, 7.4)
    return join(cut(front, line("M8.8 12L8.8 18", 2.2)), soft(cut(dot(16.2, 8, 6.6), grow(front, 1.4)), .5))


@icon("receipt")
def _():
    edge_of_paper = "L20.4 23.2L17.6 20.6L14.8 23.2L12 20.6L9.2 23.2L6.4 20.6L3.6 23.2Z"
    paper = soft(join(box(3.6, 1.4, 16.8, 14, (4.6, 4.6, 0, 0)), shape("M3.6 12L20.4 12" + edge_of_paper)), .6)
    return cut(paper, line("M8.2 7.4L15.8 7.4M8.2 12.4L13 12.4", 1.9))


icon("percent")(lambda: join(line("M18.8 5.2L5.2 18.8", 3.2), *[cut(dot(v, v, 4.4), dot(v, v, 1.7)) for v in (6.2, 17.8)]))


def trend():
    return line("M2.8 17.2L8.8 11.2L12.8 15.2L20.6 7.4M14.4 6.8L21.2 6.8L21.2 13.6", 3.3)


icon("trend-up")(trend)
icon("trend-down")(lambda: flip(trend()))


@icon("pie")
def _():
    rest = soft(cut(dot(11, 13, 9.6), box(11, -1, 14, 14, 0)), .8)
    return join(rest, soft(both(dot(12.8, 11.2, 9.8), box(12.8, 0, 12, 11.2, 0)), .8))


@icon("store")
def _():
    awning = join(box(1.4, 1.8, 21.2, 7.4, (3.4, 3.4, 0, 0)), *[dot(4.05 + 5.3 * i, 9.2, 2.65) for i in range(4)])
    walls = cut(box(3, 8, 18, 14.4, (0, 0, 4, 4)), grow(awning, 1.4), box(9.4, 16.2, 5.2, 9, (1.8, 1.8, 0, 0)))
    return join(awning, soft(walls, .4))


@icon("truck")
def _():
    wheels = [dot(6.6, 18, 3.2), dot(17.8, 18, 3.2)]
    back, front = box(.8, 4, 13.2, 14, (3.6, 1.2, 1.2, 3)), soft(shape("M15.5 7.6L19.8 7.6L23.4 12.2L23.4 18L15.5 18Z"), 1.2)
    return join(cut(join(back, front), *[grow(w, 1.4) for w in wheels]), *[cut(w, dot(x, 18, 1.1)) for w, x in zip(wheels, (6.6, 17.8))])


icon("building")(lambda: cut(box(3.6, 1.4, 16.8, 21.200, (4.2, 4.2, 1.6, 1.6)), *[box(x, y, 2.8, 2.8, .9) for x in (7.4, 13.8) for y in (5.6, 10.6)], box(9.6, 16.4, 4.8, 8, (1.8, 1.8, 0, 0))))
icon("calculator")(lambda: cut(box(3.2, 1.2, 17.6, 21.6, 4.800), box(6.8, 4.8, 10.4, 4.4, 1.5), *[dot(x, y, 1.45) for x in (8.2, 12, 15.8) for y in (13.4, 18.2)]))
icon("bag")(lambda: join(cut(box(2.2, 7.2, 19.6, 15.2, (2.8, 2.8, 5.4, 5.4)), line(arc(12, 15.4, 3.7, 3.3), 1.9)), line("M7.6 8.4L7.6 6.8C7.6 4.2 9.4 2.7 12 2.7C14.6 2.7 16.4 4.2 16.4 6.8L16.4 8.4", 2.4)))

icon("alarm")(lambda: join(cut(dot(12, 13, 9), line("M12 8.4L12 13.2L15 15", 2)), line("M2.7 6L5.8 3M21.3 6L18.2 3", 3), both_sides(soft(cut(line("M7.6 19L5 21.8", 2.8), dot(12, 13, 9)), .3))))


@icon("hourglass")
def _():
    glass = smooth(soft(shape("M5.4 5.8L18.6 5.8C18.6 9.4 15.6 10.6 13.2 12C15.6 13.4 18.6 14.6 18.6 18.2L5.4 18.2C5.4 14.6 8.4 13.4 10.8 12C8.4 10.6 5.4 9.4 5.4 5.8Z"), .6), .6)
    return join(box(3.6, 1.2, 16.8, 3.2, 1.6), glass, box(3.6, 19.6, 16.8, 3.2, 1.6))


icon("rain")(lambda: join(cloud().transform(.96, 0, 0, .96, .5 * K, -2.2 * K), line("M7.4 19.6L6.6 21.6M12.6 19.6L11.8 21.6M17.8 19.6L17 21.6", 2.4)))
icon("snow")(lambda: join(*[turn(line("M12 12L12 2.4M8.8 3.4L12 6.6L15.2 3.4", 2.2), 60 * i) for i in range(6)]))


@icon("umbrella")
def _():
    top = both(dot(12, 13, 10.8, 10.4), box(0, 0, 24, 13, 0))
    top = soft(cut(top, *[dot(4.8 + 7.2 * i, 14.4, 3, 2.6) for i in range(3)]), .7)
    return join(top, line("M12 2.4L12 1.7M12 12L12 19.2C12 22.2 16.8 22.2 16.8 19.2", 2.4))


icon("drop")(lambda: cut(soft(shape("M12 -.6C15.6 4.8 20.4 9.8 20.4 14.4C20.4 19.200 16.6 22.8 12 22.8C7.4 22.8 3.6 19.2 3.6 14.4C3.6 9.8 8.4 4.8 12 -.6Z"), 1.2), line("M7.8 14.8C8 17 9.4 18.4 11.4 18.8", 1.8)))


@icon("pizza")
def _():
    slice_ = soft(shape("M12 24.8L.6 6.2C7.4 1.600 16.6 1.6 23.4 6.2Z"), 1.8)
    return soft(cut(slice_, line("M-.4 9.4C7.4 5 16.6 5 24.4 9.4", 1.5), dot(9.6, 11.4, 1.6), dot(14.6, 12.6, 1.5), dot(11.8, 17, 1.4)), .3)


@icon("cutlery")
def _():
    fork = line("M3.2 2.6L3.2 7C3.2 9.8 4.600 11 7 11C9.4 11 10.8 9.8 10.8 7L10.8 2.6M7 2.6L7 21.4", 2.3)
    return join(fork, soft(shape("M14.4 14.6L14.4 8.4C14.4 4.4 16.6 1.8 20.6 1.2L20.6 14.6Z"), 1), line("M19.1 12L19.1 21.4", 3))


@icon("cake")
def _():
    base = cut(box(1.8, 11.4, 20.4, 11.2, (4, 4, 2.6, 2.6)), line("M0 16.6C3 16.6 3.6 18.4 6 18.400C8.6 18.4 9.2 16.4 12 16.4C14.8 16.4 15.4 18.4 18 18.4C20.4 18.4 21 16.6 24 16.6", 1.5))
    return join(base, line("M7 8.6L7 12M12 8.6L12 12M17 8.6L17 12", 2.2), *[dot(x, 4, 1.4, 2.1) for x in (7, 12, 17)])


@icon("beer")
def _():
    foam = smooth(join(dot(5, 6.2, 3.8), dot(10, 4.8, 3.8), dot(14.6, 6.6, 3.4), box(4, 5, 11, 5, 1)), .6)
    glass = cut(box(2.4, 11.6, 14.4, 11, (1, 1, 4, 4)), line("M7.4 15L7.4 18.8M11.8 15L11.800 18.8", 1.7))
    return join(foam, glass, line("M16 13.6L18.4 13.6C20.3 13.6 21.6 14.8 21.6 16.500C21.6 18.2 20.3 19.4 18.4 19.4L16 19.4", 2.4))


@icon("burger")
def _():
    top = cut(box(1.6, 1.8, 20.8, 9.2, (8.4, 8.4, 2, 2)), dot(8, 6.4, 1), dot(12, 5.2, 1), dot(16, 6.4, 1))
    return join(top, box(1, 12.5, 22, 3.4, 1.7), box(1.6, 17.4, 20.8, 5, (1.2, 1.2, 4.4, 4.4)))


@icon("car")
def _():
    body = smooth(join(soft(shape("M3.4 11L6.2 2.4L17.8 2.4L20.6 11Z"), 1.8), box(1.4, 8.6, 21.2, 10.4, 4), both_sides(box(3, 15, 4.8, 7, 1.8))), .5)
    glass = soft(shape("M6.6 9L8 4.9L16 4.9L17.4 9Z"), .7)
    return cut(body, glass, dot(6.4, 13.6, 1.6), dot(17.6, 13.6, 1.6))


@icon("piggy-bank")
def _():
    legs = join(box(5, 15, 4.4, 7.4, 1.5), box(13, 15, 4.4, 7.4, 1.5))
    ear = soft(shape("M12 7.8C13.2 5.2 15.6 3.6 18.4 3.4C19 6 18.9 8 18.2 10.4Z"), 1.1)
    pig = smooth(join(dot(11.2, 13, 8.6, 7), box(17, 10.2, 6, 6, 1.9), legs, ear), .9)
    tail = line("M3.4 12.6C1.9 12.2 1.2 11 1.6 9.400", 1.9)
    return join(cut(pig, dot(16.4, 11.4, 1.2), line("M7.4 9.5C8.8 8.8 10.6 8.6 12 8.9", 1.6)), tail, dot(9, 3.2, 2.6))


@icon("plane")
def _():
    wing = soft(shape("M11 7.4L-1 14L-1 17.4L11 14.8Z"), 1)
    tail = soft(shape("M13 17L6.6 21.8L6.6 24.2L15 22.4Z"), .7)
    return turn(smooth(join(box(9.8, -2.4, 4.4, 24.6, (2.2, 2.2, 0, 0)), both_sides(join(wing, tail))), .5), 45).transform(.92, 0, 0, .92, 1.7 * K, .22 * K)


icon("heartbeat")(lambda: cut(heart(), line("M-1 11.6L7 11.6L9.4 7.6L13 15.4L15 11.6L25 11.6", 1.7)))
icon("pill")(lambda: turn(cut(box(6.8, -.2, 10.4, 24.4, 5.2), line("M4 12L20 12", 1.5), line("M10 5.200L10 7.8", 1.7)), 45))
icon("ball")(lambda: cut(dot(12, 12, 10.4), line("M12 0L12 24M0 12L24 12M4 3.6C8.8 8.2 8.8 15.8 4 20.4M20 3.6C15.200 8.2 15.2 15.8 20 20.4", 1.4)))
icon("paw")(lambda: join(drop(12, 16.8, 5.6, 1.08, 1.02, .82, 1.02, 1.08, 1, 1, 1, tall=.92), both_sides(join(dot(4, 11.8, 2.4, 3), dot(8.8, 5.6, 2.6, 3.4)))))


@icon("sofa")
def _():
    arms = join(both_sides(box(1, 9.4, 5.2, 10.4, 2.6)), box(4, 15, 16, 4.8, 0))
    back = soft(cut(box(3.8, 3, 16.4, 12, 4.4), grow(arms, 1.4)), .6)
    return join(back, arms, line("M5.4 19L5.4 21.4M18.6 19L18.6 21.4", 2.4))


@icon("suitcase")
def _():
    case = cut(box(2.6, 6.4, 18.8, 13.8, (4.4, 4.4, 2.6, 2.6)), line("M8 0L8 24M16 0L16 24", 1.5))
    return join(case, line("M9.75 7L9.75 2.4L14.25 2.4L14.25 7", 2), line("M6.1 19L6.1 21.7M17.9 19L17.9 21.7", 2.2))
