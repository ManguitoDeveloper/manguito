# The white glove: one sculpted mesh for each pose. Every hand is a palm and five round digits melted together, and the melting is what makes the grooves.
# Run: python3 -m venv /tmp/glove && /tmp/glove/bin/pip install numpy scipy scikit-image fast-simplification==0.1.9 && /tmp/glove/bin/python scripts/glove.py
import json, os, subprocess, tempfile
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes
import fast_simplification

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../assets/glove.glb')
STEP = .016; FACES = 8000
# The palm is about 1 wide. The fingers go to +y, the back of the hand looks to +z and the thumb is at -x: a right hand. The wrist is on 0.
np.seterr(all="ignore")
P = lambda *v: np.array(v, float)
ease = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))

def smin(a, b, k):
    """The two shapes as one, melted together over k."""
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * h * k / 6
def curve(points, n=26):
    """A soft line through [x, y, z, thickness]."""
    p = np.array(points, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p[:, :3], axis=0), axis=1) ** .5)]; m = np.zeros_like(p)
    m[1:-1] = ((p[1:-1] - p[:-2]) / (d[1:-1] - d[:-2])[:, None] * (d[2:] - d[1:-1])[:, None] + (p[2:] - p[1:-1]) / (d[2:] - d[1:-1])[:, None] * (d[1:-1] - d[:-2])[:, None]) / (d[2:] - d[:-2])[:, None]
    m[0] = 1.5 * (p[1] - p[0]) / (d[1] - d[0]) - .5 * m[1]; m[-1] = 1.5 * (p[-1] - p[-2]) / (d[-1] - d[-2]) - .5 * m[-2]
    t = np.linspace(0, d[-1], n); i = np.clip(np.searchsorted(d, t, side='right') - 1, 0, len(p) - 2); h = (d[i + 1] - d[i])[:, None]; f = ((t - d[i])[:, None]) / h
    return (2 * f**3 - 3 * f**2 + 1) * p[i] + (f**3 - 2 * f**2 + f) * h * m[i] + (3 * f**2 - 2 * f**3) * p[i + 1] + (f**3 - f**2) * h * m[i + 1]
def tube(p, line):
    out = np.full(len(p), 9.)
    for a, b in zip(line[:-1], line[1:]): v = b[:3] - a[:3]; t = np.clip((p - a[:3]) @ v / (v @ v), 0, 1); out = np.minimum(out, np.linalg.norm(p - a[:3] - t[:, None] * v, axis=1) - (a[3] + (b[3] - a[3]) * t))
    return out
def egg(p, c, r):
    q = (p - P(*c)) / P(*r); l = np.linalg.norm(q, axis=1); g = np.linalg.norm(q / P(*r), axis=1); return l * (l - 1) / np.maximum(g, 1e-6)

# ---------- the hands ----------
def pillow(p, c, r, n=2.5):
    """A cushion: rounder than a box and squarer than an egg."""
    q = np.abs(p - P(*c)) / P(*r) + 1e-9; l = (q ** n).sum(1) ** (1 / n); g = np.linalg.norm((q / l[:, None]) ** (n - 1) / P(*r), axis=1); return (l - 1) / g
def away(p, *ends): return np.min([np.linalg.norm(p - e, axis=1) for e in ends], axis=0)
def palm(p):
    d = pillow(p, (.035, .465, .0), (.49, .465, .285), 2.25); d = smin(d, pillow(p, (.05, .68, .0), (.455, .20, .15), 2.4), .16)
    return smin(d, egg(p, (-.215, .43, -.15), (.29, .37, .28)), .035 + .20 * ease((p[:, 2] + .28) / .22))
def folded(x, top, r, lean=0, fan=0, z=0):
    """A finger that goes up from the back of the hand, over its knuckle, and rests on the palm."""
    return curve([(x - fan * .8, top - .62, .04, r * .9), (x - fan * .16, top - .32, .045, r), (x, top - r, -.05, r * 1.03), (x + lean * .3, top - r - .035, -.24 + z, r * 1.03), (x + lean * .7, top - .29, -.375 + z, r), (x + lean, top - .40, -.385 + z, r * .97)], 30)
TIPS = {}; HANDS = {}  # TIPS: where the end of the index finger is
def point(p):
    d = palm(p); index = curve([(-.225, .48, .02, .22), (-.290, .80, .015, .215), (-.330, 1.12, -.02, .183), (-.342, 1.42, -.075, .177), (-.342, 1.54, -.095, .176)]); d = smin(d, tube(p, index), .10)
    three = [folded(.000, 1.175, .140, 0, .03), folded(.252, 1.115, .136, .01, .08), folded(.485, 1.005, .128, -.02, .13)]; t = smin(smin(tube(p, three[0]), tube(p, three[1]), .035), tube(p, three[2]), .035)
    d = smin(d, t, .03 + .05 * ease((away(p, *[f[-1, :3] for f in three]) - .30) / .3))
    thumb = curve([(-.24, .36, -.17, .24), (-.33, .48, -.23, .225), (-.295, .625, -.345, .186), (-.150, .645, -.435, .168)])
    return smin(d, tube(p, thumb), .025 + .10 * ease((away(p, thumb[-1, :3]) - .20) / .26))
HANDS['Point'] = point; TIPS['Point'] = (-.342, 1.711, -.125)
def ok(p):
    d = palm(p); four = [folded(-.290, 1.085, .158, .01, -.02, .02), folded(-.040, 1.130, .160, .005, .02, .02), folded(.207, 1.103, .156, 0, .06, .02), folded(.445, 1.02, .148, -.02, .12, .02)]; t = tube(p, four[0])
    for f in four[1:]: t = smin(t, tube(p, f), .11)
    for f in four: d = smin(d, egg(p, (f[-1, 0] * .97, f[-1, 1] + .08, -.19), (.155, .19, .165)), .09)  # what is inside the fist
    d = smin(d, t, .03 + .07 * ease((away(p, *[f[-1, :3] for f in four]) - .30) / .3))
    d = smin(d, egg(p, (-.31, .85, -.16), (.15, .19, .15)), .14); thumb = curve([(-.05, .42, -.10, .28), (-.40, .50, -.105, .270), (-.72, .52, -.095, .222), (-1.00, .465, -.07, .196), (-1.10, .435, -.06, .188)]); return smin(d, tube(p, thumb), .03 + .20 * ease((away(p, thumb[-1, :3]) - .35) / .4))
HANDS['Ok'] = ok; TIPS['Ok'] = (0, 1.1, .28)
def straight(at, spread, long, r, curl):
    """A finger that is open and bends a little towards the palm."""
    a = np.radians(spread); q = P(*at); out = [(*(q - .42 * P(np.sin(a) * 1.0, 1, 0)), r * .92), (*q, r * 1.04)]
    for k in range(4): b = np.radians(curl * (k + .6) / 4); q = q + (long - r) / 4 * P(np.sin(a) * np.cos(b), np.cos(a) * np.cos(b), -np.sin(b)); out.append((*q, r * (1, 1, 1.03, 1)[k]))
    return curve(out)
INDEX = (-.315, .85, .0), -14, .78, .173, 24
def open_hand(p):
    d = palm(p); four = [straight(*INDEX), straight((-.025, .91, .01), -2, .89, .176, 34), straight((.258, .86, .0), 9, .79, .169, 46), straight((.478, .73, -.01), 23, .64, .155, 58)]; t = tube(p, four[0])
    for f in four[1:]: t = smin(t, tube(p, f), .05)
    d = smin(d, t, .12); thumb = curve([(-.16, .36, -.14, .27), (-.38, .52, -.19, .242), (-.61, .74, -.25, .200), (-.76, .96, -.29, .186)]); return smin(d, tube(p, thumb), .03 + .14 * ease((away(p, thumb[-1, :3]) - .25) / .3))
HANDS['Open'] = open_hand; TIPS['Open'] = (-.50, 1.61, -.20)

# ---------- from a shape to a mesh ----------
def sculpt(name, f):
    lo, hi = P(-1.5, -.2, -.85), P(.95, 2.15, .6); n = np.ceil((hi - lo) / STEP).astype(int); ax = [lo[i] + np.arange(n[i]) * STEP for i in range(3)]; grid = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
    field = np.concatenate([f(g) for g in np.array_split(grid, 24)]).reshape(n); assert field[0].min() > 0 and field[-1].min() > 0 and field[:, 0].min() > 0 and field[:, -1].min() > 0 and field[..., 0].min() > 0 and field[..., -1].min() > 0, name + ' does not fit'
    field = gaussian_filter(field, .016 / STEP); v, t, _, _ = marching_cubes(field, 0, spacing=(STEP,) * 3); at = lambda q: map_coordinates(field, (q / STEP).T, order=1, mode='nearest')
    v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), target_count=FACES, agg=3); v = v.astype(float)
    e = STEP; normal = np.stack([map_coordinates(field, ((v + np.eye(3)[i] * e) / STEP).T, order=3) - map_coordinates(field, ((v - np.eye(3)[i] * e) / STEP).T, order=3) for i in range(3)], 1); normal /= np.linalg.norm(normal, axis=1)[:, None]
    face = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); t = t if (face * normal[t[:, 0]]).sum() > 0 else t[:, ::-1]
    # the shade: how much of what it looks at is glove
    u = (np.arange(96) + .5) / 96; phi = np.arange(96) * 2.399963; rays = np.stack([np.sqrt(u) * np.cos(phi), np.sqrt(u) * np.sin(phi), np.sqrt(1 - u)], 1); side = np.cross(normal, np.where(np.abs(normal[:, 2:]) < .9, P(0, 0, 1), P(1, 0, 0))); side /= np.linalg.norm(side, axis=1)[:, None]; other = np.cross(normal, side); open_ = np.zeros(len(v)); FAR = .34; walk = np.linspace(.03, FAR, 14)
    for r in rays:
        way = side * r[0] + other * r[1] + normal * r[2]; dark = np.zeros(len(v))
        for s in walk: dark = np.maximum(dark, (at(v + normal * .012 + way * s) < 0) * (1 - (s / FAR) ** 1.5))
        open_ += 1 - dark
    open_ /= len(rays); pairs = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); many = np.bincount(pairs.ravel(), minlength=len(v))
    for _ in range(2): total = np.zeros(len(v)); np.add.at(total, pairs[:, 0], open_[pairs[:, 1]]); np.add.at(total, pairs[:, 1], open_[pairs[:, 0]]); open_ = .5 * open_ + .5 * total / many
    deep = map_coordinates(gaussian_filter(field, .055 / STEP), (v / STEP).T, order=1); open_ = (.25 + .75 * open_) * (1 - .8 * ease((-deep - .002) / .022))
    print(name, len(v), 'points', len(t), 'triangles, shade from', open_.min().round(2)); v = v + lo
    if name == 'Ok': v, normal = (np.stack([q[:, 2], q[:, 1], -q[:, 0]], 1) for q in (v, normal))  # the whole hand on its side, so that its thumb looks up
    return dict(name=name, position=v.ravel().round(5).tolist(), normal=normal.ravel().round(4).tolist(), light=open_.round(4).tolist(), index=t.ravel().tolist(), tip=[float(x) for x in TIPS[name]])

PACK = '''
import { createRequire } from "node:module"; import { readFileSync, statSync } from "node:fs"; const [, , from, to, home] = process.argv, need = createRequire(home), { Document, NodeIO } = need("@gltf-transform/core"), { EXTMeshoptCompression, KHRMeshQuantization } = need("@gltf-transform/extensions"), { quantize, reorder } = need("@gltf-transform/functions"), { MeshoptEncoder, MeshoptDecoder } = need("meshoptimizer"); await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const raw = JSON.parse(readFileSync(from)), doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(), put = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
for (const { name, position, normal, light, index, tip } of raw) { const shade = put("VEC4", Uint8Array.from(light.flatMap((v) => [v, v, v, 1]), (v) => Math.round(Math.min(1, Math.max(0, v)) * 255))).setNormalized(true), prim = doc.createPrimitive().setIndices(put("SCALAR", Uint16Array.from(index))).setAttribute("POSITION", put("VEC3", Float32Array.from(position))).setAttribute("NORMAL", put("VEC3", Float32Array.from(normal))).setAttribute("COLOR_0", shade); scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)).setExtras({ tip })); }
await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize({ pattern: /^(POSITION|NORMAL)$/, quantizePosition: 14, quantizeNormal: 10 })); doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }); await new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder }).write(to, doc); console.log(`glove.glb ${(statSync(to).size / 1e3).toFixed(0)} KB`);
'''
made = [sculpt(name, shape) for name, shape in HANDS.items()]
with tempfile.TemporaryDirectory() as t:
    src, js = os.path.join(t, 'glove.json'), os.path.join(t, 'pack.mjs'); json.dump(made, open(src, 'w')); open(js, 'w').write(PACK); subprocess.run(['node', js, src, os.path.abspath(OUT), os.path.abspath(os.path.join(HERE, '../../../package.json'))], check=True)
