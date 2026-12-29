"""What it takes to make things: computers, code, files and tools."""
from everyday import both_sides
from icons import ICONS, brackets, icon
from pen import *
from working import folder, page


@icon("server")
def _():
    return join(*[cut(box(1.6, y, 20.8, 9, 3.4), dot(6.4, y + 4.5, 1.5), line(f"M12.4 {y + 4.5}L17.6 {y + 4.5}", 1.9)) for y in (2.2, 12.8)])


@icon("chip")
def _():
    pins = line("M8.6 2.4L8.6 21.6M15.4 2.4L15.4 21.6M2.4 8.6L21.6 8.6M2.4 15.4L21.6 15.4", 2.2)
    return join(cut(join(pins, box(4.6, 4.6, 14.8, 14.8, 3.8)), box(8.4, 8.4, 7.2, 7.2, 1.8)), box(10, 10, 4, 4, 1))


icon("keyboard")(lambda: cut(box(1, 4.4, 22, 15.2, 4.6), *[dot(x, 9.3, 1.25) for x in (5.7, 9.9, 14.1, 18.3)], line("M8 14.8L16 14.8", 2)))
icon("mouse")(lambda: cut(box(4.6, 1.2, 14.8, 21.6, 7.4), line("M12 6.2L12 9.8", 2.2)))


@icon("monitor")
def monitor():
    return join(box(1.2, 1.8, 21.6, 15.6, 4.6), box(10, 16, 4, 5, 0), box(6.2, 19.4, 11.600, 3.2, 1.6))


@icon("tablet")
def tablet():
    return cut(box(3, 1.2, 18, 21.6, 4.4), line("M10.4 18.8L13.6 18.8", 1.8))


@icon("browser")
def browser():
    return cut(box(1.2, 2.2, 21.6, 19.6, 5), line("M0 8.6L24 8.6", 1.5), dot(6, 5.500, 1.1), dot(9.6, 5.5, 1.1))


icon("monitor-code")(lambda: cut(monitor(), brackets(12, 9.6)))
icon("tablet-code")(lambda: cut(tablet(), brackets(12, 10.2)))
icon("browser-code")(lambda: cut(browser(), brackets(12, 15.2)))
icon("plug")(lambda: join(box(4.8, 7, 14.4, 9.6, (1.8, 1.8, 6.6, 6.6)), line("M8.6 8L8.6 2.9M15.4 8L15.4 2.9", 2.9), line("M12 15L12 21.2", 3)))
icon("merge")(lambda: join(line("M6 5L6 19M6 6C6.4 10.8 10 13.2 17 13.2", 2.6), dot(6, 5, 3.5), dot(6, 19, 3.5), dot(18, 13.2, 3.5)))
icon("commit")(lambda: cut(join(dot(12, 12, 6), line("M1.9 12L22.1 12", 3)), dot(12, 12, 2.5)))
icon("pull-request")(lambda: join(line("M5.4 5L5.4 19M18.6 18L18.6 9C18.6 6.2 17.2 5 14.6 5L12.4 5M14.8 1.9L11.6 5L14.8 8.1", 2.6), dot(5.4, 5, 3.5), dot(5.4, 19, 3.5), dot(18.6, 19, 3.5)))
icon("braces")(lambda: both_sides(line("M8.8 3.2C6.2 3.2 5.4 4.6 5.4 7L5.4 8.8C5.4 10.8 4.600 12 2.6 12C4.6 12 5.4 13.2 5.4 15.2L5.4 17C5.4 19.4 6.2 20.8 8.8 20.8", 3)))
icon("cursor")(lambda: soft(shape("M1.6 1.6L23.6 10L14.2 14.2L10 23.600Z"), 1.6))


@icon("flask")
def _():
    glass = smooth(soft(join(box(8, 3, 8, 8, 0), shape("M8 9L16 9L23.4 22.6L.6 22.6Z")), 1.4), 1)
    return join(cut(glass, line("M2 15.8C6 14.2 8.6 17.6 12.4 16C15.6 14.6 18.4 14.8 22 16.4", 1.5)), box(6.2, 1.2, 11.6, 3.2, 1.6))


@icon("puzzle")
def _():
    piece = join(box(1.8, 6.4, 15.8, 15.8, 3), dot(9.7, 5, 3.2), dot(19, 14.3, 3.2))
    return smooth(cut(piece, dot(2.8, 14.3, 2.6), dot(9.7, 21.2, 2.6)), .5)


def battery(*inside):
    shell = cut(box(1, 5.2, 19.4, 13.6, 4.6), box(3.4, 7.6, 14.6, 8.8, 2.4))
    return join(shell, *inside, box(21.3, 9.4, 2, 5.2, 1))


for name, full in {"battery": 1, "battery-high": .75, "battery-half": .5, "battery-low": .25}.items():
    icon(name)(lambda full=full: battery(box(4.8, 9, 11.8 * full, 6, 1.3)))
icon("battery-empty")(battery)


@icon("battery-charging")
def _():
    bolt = ICONS["bolt"]().transform(.62, 0, 0, .62, 3.26 * K, 4.56 * K)
    return join(cut(battery(), grow(bolt, 1.3)), bolt)


icon("accessibility")(lambda: cut(dot(12, 12, 10.4), dot(12, 6.4, 1.8), line("M7 9.9C10 10.9 14 10.9 17 9.9M12 10.8L12 14L9.4 18.4M12 14L14.6 18.4", 1.9)))
icon("command")(lambda: cut(join(box(6.6, 6.6, 10.8, 10.8, 0), *[dot(x, y, 4.4) for x in (6, 18) for y in (6, 18)]), *[dot(x, y, 1.7) for x in (6, 18) for y in (6, 18)], box(9.6, 9.6, 4.8, 4.8, .3), *[box(x, y, 1.7, 1.7, 0) for x in (6, 16.3) for y in (6, 16.3)]))

icon("file-code")(lambda: page("M9.8 12L7.4 14.8L9.8 17.6M14.2 12L16.6 14.8L14.2 17.6"))
icon("file-add")(lambda: page("M12 11.6L12 18.4M8.6 15L15.4 15"))
icon("folder-add")(lambda: cut(folder(), line("M12 13.2L12 18.6M9.3 15.9L14.7 15.9", 1.8)))


@icon("note")
def _():
    paper = soft(shape("M1.8 1.8L22.2 1.8L22.2 14.6L14.6 22.2L1.8 22.2Z"), 2.6)
    return cut(paper, line("M25 13.8L17.4 13.8C15 13.8 13.8 15 13.8 17.4L13.8 25", 1.5), line("M7 7.800L17 7.8M7 12.2L10.6 12.2", 1.8))


icon("archive")(lambda: join(box(1.2, 2.2, 21.6, 6.2, 2.4), cut(box(2.6, 10, 18.8, 12.2, (1, 1, 4.8, 4.8)), line("M9.8 14.4L14.2 14.4", 2.1))))


@icon("brush")
def _():
    handle = box(9.6, -3, 4.8, 14.6, 2.4)
    tip = soft(shape("M7.8 13.2L16.2 13.2C17.4 17.6 15.600 21.4 11.4 27C9.4 23 6.8 17.6 7.8 13.2Z"), 1)
    return turn(join(handle, tip), 45)


@icon("ruler")
def _():
    marks = "".join(f"M{x} 6L{x} {11.6 if i % 2 else 10}" for i, x in enumerate((3.8, 7.9, 12, 16.1, 20.2)))
    return turn(cut(box(-.6, 7.2, 25.2, 9.6, 2.6), line(marks, 1.6)), -45)


icon("crop")(lambda: line("M6.6 1.9L6.6 17.4L22.1 17.4M1.9 6.6L17.4 6.6L17.4 22.1", 3.1))


@icon("glasses")
def _():
    return both_sides(cut(join(dot(5.8, 15, 4.9), line("M2.28 14.05L4.6 5.4", 2.5), line(arc(12, 13.4, 2.3, -.6), 2.2)), dot(5.8, 15, 2.4)))


@icon("books")
def _():
    first, second = [cut(box(x, 1.8, 5.5, 20.4, 1.9), line(f"M{x - 1} 17L{x + 7} 17", 1.5)) for x in (.5, 7.4)]
    third = turn(cut(box(16.2, 2.6, 5.4, 19.4, 1.9), line("M15 17L23 17", 1.5)), -9, 19, 22)
    return join(first, second, third.transform(1, 0, 0, 1, .7 * K, .1 * K))


@icon("map")
def _():
    side = soft(shape("M1.2 5.4L7.4 2L7.4 19.2L1.2 22.6Z"), 1)
    return join(side, soft(shape("M8.9 2L15.1 5L15.1 22.2L8.9 19.2Z"), 1), side.transform(1, 0, 0, 1, 15.4 * K, -.2 * K))


icon("compass")(lambda: join(cut(dot(12, 12, 10.4), soft(shape("M18 6L14.2 14.2L6 18L9.8 9.8Z"), .6)), dot(12, 12, 1.4)))


icon("shapes")(lambda: join(soft(shape("M12 -.4L19.4 11.6L4.6 11.6Z"), 1.5), box(1.8, 13, 9.4, 9.4, 2.6), dot(17.5, 17.7, 4.9)))
icon("text")(lambda: line("M3.8 7.4L3.8 3.8L20.2 3.8L20.2 7.4M12 3.8L12 20.2M8.6 20.2L15.4 20.2", 3.3))
icon("table")(lambda: cut(box(1.4, 2.2, 21.2, 19.6, 5), line("M0 8.6L24 8.6M0 15.2L24 15.2M9 8.6L9 24", 1.5)))
