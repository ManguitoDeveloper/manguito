"""Puts the frames of work/wave on a still banner and saves it as a moving .webp. film.py <still.png> <x> <bottom> <height> <out.webp>: where his middle, his foot and his size are on the still."""
import glob
import sys

from PIL import Image

still, middle, foot, tall, out = Image.open(sys.argv[1]).convert("RGBA"), *map(float, sys.argv[2:5]), sys.argv[5]
frames = [Image.open(f).convert("RGBA") for f in sorted(glob.glob(sys.argv[1].rsplit("/", 1)[0] + "/wave/*.png"))][:75]  # after 75 he is back where he started
edge = lambda im: im.getchannel("A").point(lambda v: 255 if v > 6 else 0).getbbox()
boxes = [edge(f) for f in frames]
a, _, c, _ = boxes[0]
b, d = (sorted(box[side] for box in boxes)[len(boxes) // 2] for side in (1, 3))  # he floats up and down: his usual height, not the one of the first frame
left, top = min(box[0] for box in boxes), min(box[1] for box in boxes)
frames = [f.crop((left, top, max(box[2] for box in boxes), max(box[3] for box in boxes))) for f in frames]
k = tall / (d - b)
made = []
for frame in frames:
    him, page = frame.resize((round(frame.width * k), round(frame.height * k)), Image.LANCZOS), still.copy()
    page.alpha_composite(him, (round(middle - ((a + c) / 2 - left) * k), round(foot - (d - top) * k)))
    made.append(page)
made[0].save(out, "WEBP", save_all=True, append_images=made[1:], duration=50, loop=0, quality=70, method=5)
