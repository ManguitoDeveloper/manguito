"""Puts the frames of work/desk on the colour of a world and saves the loop and its still. desk.py <frames> <colour> <loop.webp> <still.webp>"""
import glob
import sys

from PIL import Image, ImageDraw

FIRST, LAST, BLEND, TYPES = 40, 161, 5, 50  # he types, takes a sip and is back where he started; the last frames melt into the ones before the first
WIDE, TALL, ROUND, DESK = 1188, 640, 60, 900

folder, colour, loop, still = sys.argv[1:5]
files = sorted(glob.glob(folder + "/*.png"))
frames = [Image.open(f).convert("RGBA") for f in files[FIRST - BLEND:LAST]]
edge = frames[0].getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox()
for f in frames:
    box = f.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox()
    edge = (min(edge[0], box[0]), min(edge[1], box[1]), max(edge[2], box[2]), max(edge[3], box[3]))
shot = frames[BLEND:]
for k in range(BLEND):
    shot[k - BLEND] = Image.blend(shot[k - BLEND], frames[k], (k + 1) / (BLEND + 1))

card = Image.new("L", (WIDE * 3, TALL * 3), 0)
ImageDraw.Draw(card).rounded_rectangle((0, 0, WIDE * 3 - 1, TALL * 3 - 1), ROUND * 3, fill=255)
page = Image.new("RGBA", (WIDE, TALL), colour)
page.putalpha(card.resize((WIDE, TALL), Image.LANCZOS))
size = (DESK, round((edge[3] - edge[1]) * DESK / (edge[2] - edge[0])))


def on_card(frame):
    out = page.copy()
    out.alpha_composite(frame.crop(edge).resize(size, Image.LANCZOS), ((WIDE - DESK) // 2, (TALL - size[1]) // 2))
    return out


made = [on_card(f) for f in shot]
made[0].save(loop, "WEBP", save_all=True, append_images=made[1:], duration=80, loop=0, quality=68, method=5)
made[TYPES - FIRST].save(still, "WEBP", quality=88, method=6)
