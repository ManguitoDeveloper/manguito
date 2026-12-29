import io, sys
import numpy as np
from PIL import Image

SIDE, WIDTH, HEIGHT, COLORS, LIMIT = 720, 180, 180, 64, 250_000
FILM_FPS, FPS, SPEED, FIRST, HOLD = 30, 10, 1.85, 6.0, 700

def filmed(stream):
    step, k, n, kept, last = FILM_FPS / FPS * SPEED, FIRST, 0, [], None
    while raw := stream.read(SIDE * SIDE * 4):
        if n == round(k):
            kept.append((k, raw))
            k += step
        last, n = raw, n + 1
    return [Image.frombytes("RGBA", (SIDE, SIDE), raw) for raw in [*(raw for k, raw in kept if k < n - 1), last]]

def cropped(frames):
    ys, xs = np.where(np.any([np.asarray(f)[..., 3] > 127 for f in frames], axis=0))
    box = (int(xs.min()), int(ys.min()) - 4, int(xs.max()) + 5, int(ys.max()) + 5)
    width = round((box[2] - box[0]) * HEIGHT / (box[3] - box[1]) / 2) * 2
    if width != WIDTH:
        sys.exit(f"His shape changed: the picture would be {width} px wide and the signature expects {WIDTH}")
    return box

def small(frame, box):
    a = np.asarray(frame.crop(box)).astype(np.float32)
    flat = np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3]])
    s = np.dstack([np.asarray(Image.fromarray(flat[..., k]).resize((WIDTH, HEIGHT), Image.LANCZOS)) for k in range(4)])
    return np.clip(s[..., :3] / (np.clip(s[..., 3:], 1, 255) / 255), 0, 255).astype(np.uint8), s[..., 3] > 127

def palette(frames):
    px = np.concatenate([rgb[solid] for rgb, solid in frames[::2]]).astype(int)
    green = px[px[:, 1] > px[:, 0] + 15]
    pale = px[(px[:, 2] > 110) & (px[:, 2] >= px[:, 0])]
    weighted = np.concatenate([px, *[green] * 3, *[pale] * 6]).astype(np.uint8)
    n = int(np.ceil(np.sqrt(len(weighted))))
    return Image.fromarray(np.resize(weighted, (n * n, 3)).reshape(n, n, 3)).quantize(COLORS - 1, method=Image.MEDIANCUT)

def make(out):
    frames = filmed(sys.stdin.buffer)
    box = cropped(frames)
    frames = [small(f, box) for f in frames]
    base = palette(frames)
    colors = base.getpalette()[: (COLORS - 1) * 3]
    colors += [255] * (768 - len(colors))
    pictures = []
    for rgb, solid in frames:
        a = np.asarray(Image.fromarray(rgb).quantize(palette=base, dither=Image.NONE)).copy()
        a[~solid] = COLORS - 1
        picture = Image.fromarray(a)
        picture.putpalette(colors)
        pictures.append(picture)
    gif = io.BytesIO()
    pictures[0].save(gif, format="GIF", save_all=True, append_images=pictures[1:], duration=[HOLD] + [1000 // FPS] * (len(pictures) - 1), transparency=COLORS - 1, disposal=[2] * (len(pictures) - 1) + [1], optimize=False)
    size = len(gif.getvalue())
    if size > LIMIT:
        sys.exit(f"The GIF is {size} bytes, over the {LIMIT} allowed")
    with open(out, "wb") as file:
        file.write(gif.getvalue())
    print(f"signature GIF: {len(pictures)} frames, {size} bytes")

def last(path):
    gif = Image.open(path)
    gif.seek(gif.n_frames - 1)
    gif.convert("RGBA").save(sys.stdout.buffer, format="PNG")

{"make": make, "last": last}[sys.argv[1]](sys.argv[2])
