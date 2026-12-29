import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvas, clamp, drum, group, mesh, mix, moves, still } from "./kit.js";

// The laptop on its own: a base cut out of one piece of aluminium, a thin lid, and the hinge that carries it. No maker's name on it.
const HALF = Math.PI / 2, FLAT = [-HALF, 0, 0], THICK = 0.028, FOOT = 0.002, DECK = FOOT + THICK, UNIT = 0.0655, ROW = 0.0605, GAP = 0.0075, WELL = 0.0072, OPEN = -0.2;
/** Every row of keys: how wide each one is, in keys, and what is printed on it. */
const ROWS = [
  [[1, "esc"], ...Array.from({ length: 12 }, (_, i) => [1, `F${i + 1}`]), [1.5, ""]],
  [..."`1234567890-="].map((c) => [1, c]).concat([[1.5, "delete", 1]]),
  [[1.5, "tab", -1], ..."QWERTYUIOP[]\\".split("").map((c) => [1, c])],
  [[1.75, "caps", -1], ..."ASDFGHJKL;'".split("").map((c) => [1, c]), [1.75, "return", 1]],
  [[2.25, "shift", -1], ..."ZXCVBNM,./".split("").map((c) => [1, c]), [2.25, "shift", 1]],
  [[1, "fn"], [1, "ctrl"], [1, "alt"], [1.25, "cmd"], [5, ""], [1.25, "cmd"], [1, "alt"], [1, "◀"], [1, "▲", 0, "up"], [1, "▶"]],
];

const corner = (s, x, y, r, a) => s.absarc(x, y, r, a, a + HALF);
const rounded = (w, h, r, shape = new THREE.Shape()) => { const a = w / 2 - r, b = h / 2 - r; shape.moveTo(-a, -b - r); corner(shape, a, -b, r, -HALF); corner(shape, a, b, r, 0); corner(shape, -a, b, r, HALF); corner(shape, -a, -b, r, Math.PI); return shape; };
const at = (shape, x, y) => { const p = new THREE.Path(shape.getPoints(8).map((v) => new THREE.Vector2(v.x + x, v.y + y))); return p; };
/** The outline of the base with the thumb notch at its front edge. */
const notched = (w, h, r, wide, deep) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r, y = -h / 2, k = deep * 1.1; s.moveTo(-a, y); s.lineTo(-wide / 2 - k, y); s.bezierCurveTo(-wide / 2 - k * 0.3, y, -wide / 2 - k * 0.3, y + deep, -wide / 2 + k * 0.6, y + deep); s.lineTo(wide / 2 - k * 0.6, y + deep); s.bezierCurveTo(wide / 2 + k * 0.3, y + deep, wide / 2 + k * 0.3, y, wide / 2 + k, y); corner(s, a, -b, r, -HALF); corner(s, a, b, r, 0); corner(s, -a, b, r, HALF); corner(s, -a, -b, r, Math.PI); return s; };
/** A plate cut out of a shape, from 0 up to thick, with its edges bevelled: the shape is its outside. */
const plate = (shape, thick, edge, { holes = [], curve = 8, steps = 3 } = {}) => { shape.holes.push(...holes); const g = new THREE.ExtrudeGeometry(shape, { depth: thick - edge * 2, bevelEnabled: true, bevelSize: edge, bevelOffset: -edge, bevelThickness: edge, bevelSegments: steps, curveSegments: curve }).translate(0, 0, edge), [flat] = g.groups, out = toCreasedNormals(g, 1), n = out.attributes.normal, p = out.attributes.position; for (let i = flat.start; i < flat.start + flat.count; i++) n.setXYZ(i, 0, 0, p.getZ(i) > thick / 2 ? 1 : -1); return out; };
/** Metal that keeps its own colour under a coloured sky, and whose bright side never burns out. */
const clean = (shader) => { shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight = mix(vec3(dot(outgoingLight, vec3(0.3, 0.59, 0.11))) * vec3(0.985, 0.995, 1.03), outgoingLight, 0.14); outgoingLight = min(outgoingLight, 0.62 + 0.36 * (1.0 - exp(-max(outgoingLight - 0.62, 0.0) / 0.36)));\n#include <opaque_fragment>"); };

/** A key cap standing on 0: straight sides, a soft edge and a flat top. Without a bottom, as nobody sees it. */
const cap = (w, h, high, x, y, r = 0.0085, round = 3) => {
  const out = [], E = 0.0022, rings = [[0, 0, 0], [0, high - E, 0], [E, high, HALF * 0.8]].map(([inset, z, tilt]) => { const list = []; for (let c = 0; c < 4; c++) for (let i = 0; i <= round; i++) { const a = (c + i / round) * HALF, cx = (c === 0 || c === 3 ? 1 : -1) * (w / 2 - r), cy = (c < 2 ? 1 : -1) * (h / 2 - r); list.push([x + cx + Math.cos(a) * (r - inset), y + cy + Math.sin(a) * (r - inset), z, Math.cos(a) * Math.cos(tilt), Math.sin(a) * Math.cos(tilt), Math.sin(tilt)]); } return list; });
  for (let k = 0; k < rings.length - 1; k++) rings[k].forEach((p, i) => { const j = (i + 1) % rings[k].length, q = rings[k][j], a = rings[k + 1][i], b = rings[k + 1][j]; out.push(p, q, b, p, b, a); });
  const top = rings.at(-1).map((p) => [p[0], p[1], p[2], 0, 0, 1]); for (let i = 1; i < top.length - 1; i++) out.push(top[0], top[i], top[i + 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(out.flatMap((p) => p.slice(0, 3)), 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(out.flatMap((p) => p.slice(3)), 3)); return g;
};

function build({ w, h, d, deep }, paint) {
  const from = paint("steel"), metal = (color, roughness, more) => Object.assign(from.clone(), { name: "laptop", metalness: 0.92, clearcoat: 0.25, clearcoatRoughness: 0.35, envMapIntensity: 1.15, roughness, ...more, color: new THREE.Color(color), onBeforeCompile: clean, customProgramCacheKey: () => "laptop" });
  const alu = metal("#c6cad2", 0.4), bright = metal("#eef1f6", 0.18), pad = metal("#c3c8d1", 0.3, { metalness: 0.7, clearcoat: 1, clearcoatRoughness: 0.12 }), dark = metal("#16171d", 0.55, { metalness: 0.3 }), keys = metal("#15171e", 0.55, { metalness: 0.05, clearcoat: 0.2 }), glass = metal("#07080c", 0.08, { metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.9 }), lens = metal("#1b2c55", 0.04, { metalness: 0, clearcoat: 1, envMapIntensity: 1.8 });
  const long = 14.5 * UNIT - GAP, tall = 5.72 * ROW - GAP, back = -deep / 2 + 0.082, keysY = -(back + tall / 2), padW = 0.44, padH = 0.215, padY = -(deep / 2 - 0.026 - padH / 2), low = 0.011;
  const lie = (g, m, y) => mesh(g, m, [0, y, 0], FLAT), well = rounded(long + 0.022, tall + 0.022, 0.016), bed = rounded(padW + 0.006, padH + 0.006, 0.0155);
  const port = (side, z, wide, high, round = high / 2 - 0.0002) => { const o = group(mesh(plate(rounded(wide, high, round), 0.0016, 0.0005, { steps: 1, curve: 6 }), bright), mesh(plate(rounded(wide - 0.003, high - 0.003, round - 0.0012), 0.002, 0.0003, { steps: 1, curve: 6 }), dark)); o.position.set(side * (w / 2 - 0.0009), DECK - 0.0094, z); o.rotation.y = side * HALF; return o; };
  const dot = () => new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 6 }, (_, i) => new THREE.Vector2(0.0025 * Math.cos((i * Math.PI) / 3), 0.0025 * Math.sin((i * Math.PI) / 3))))), dots = (side) => { const list = [], pitch = 0.0088, cols = 5, rows = Math.floor(tall / pitch), x0 = (long / 2 + 0.011 + w / 2) / 2; for (let r = 0; r <= rows; r++) for (let c = 0; c < cols - (r % 2); c++) list.push(dot().translate(side * x0 + (c - (cols - 1 - (r % 2)) / 2) * pitch * 1.12, keysY + (r - rows / 2) * pitch, 0)); return mergeGeometries(list); };
  const caps = [], words = [], top = keysY + tall / 2; let y = top;
  ROWS.forEach((row, r) => { const high = (r ? ROW : ROW * 0.72) - GAP, all = r === 5 ? 14.5 : 0; let x = -long / 2; row.forEach(([wide, word, side = 0, up], i) => { const kw = wide * UNIT - GAP; if (up) { const half = (high - 0.003) / 2; caps.push(cap(kw, half, WELL - 0.0008, x + kw / 2, y - half / 2, 0.005), cap(kw, half, WELL - 0.0008, x + kw / 2, y - high + half / 2, 0.005)); words.push([word, x + kw / 2, y - half / 2, 0, 0.55], ["▼", x + kw / 2, y - high + half / 2, 0, 0.55]); } else if (word === "◀" || word === "▶") { const half = (high - 0.003) / 2; caps.push(cap(kw, half, WELL - 0.0008, x + kw / 2, y - high + half / 2, 0.005)); words.push([word, x + kw / 2, y - high + half / 2, 0, 0.55]); } else { caps.push(cap(kw, high, WELL - 0.0008, x + kw / 2, y - high / 2)); if (word) words.push([word, x + kw / 2 + side * (kw / 2 - 0.0095), y - high / 2, side, word.length > 1 ? 0.62 : 1]); } x += wide * UNIT; if (all && i === row.length - 1 && Math.abs(x + long / 2 - all * UNIT) > 1e-6) throw new Error("The last row of keys is not as long as the others"); }); y -= high + GAP; });
  const sheet = canvas(1024, Math.round((1024 * (tall + 0.02)) / (long + 0.02))), k = 1024 / (long + 0.02); { const { g } = sheet; g.fillStyle = "#dfe4f0"; g.textBaseline = "middle"; for (const [word, x, wy, side, size] of words) { g.font = `600 ${0.02 * k * size}px "Nunito Sans", sans-serif`; g.textAlign = side < 0 ? "left" : side > 0 ? "right" : "center"; g.fillText(word, 512 + x * k, sheet.c.height / 2 - (wy - keysY) * k); } }
  const print = new THREE.MeshBasicMaterial({ map: sheet.map, transparent: true, depthWrite: false, opacity: 0.86 }), legends = moves(mesh(new THREE.PlaneGeometry(long + 0.02, tall + 0.02), print, [0, DECK - 0.0002, -keysY], FLAT)); legends.castShadow = legends.receiveShadow = false; legends.renderOrder = 1;
  const base = still(group(
    lie(plate(rounded(w - 0.004, deep - 0.004, 0.043), low, 0.004), alu, FOOT), lie(plate(notched(w, deep, 0.045, 0.19, 0.0125), THICK - low + 0.0006, 0.0026, { holes: [at(well, 0, keysY), at(bed, 0, padY)], curve: 10 }), alu, FOOT + low - 0.0006),
    lie(new THREE.ShapeGeometry(rounded(long + 0.03, tall + 0.03, 0.018), 4).translate(0, keysY, 0), dark, DECK - WELL), lie(mergeGeometries(caps), keys, DECK - WELL), lie(new THREE.ShapeGeometry(rounded(padW + 0.012, padH + 0.012, 0.018), 4).translate(0, padY, 0), dark, DECK - 0.004), lie(plate(rounded(padW, padH, 0.0135), 0.004, 0.0008, { steps: 2 }).translate(0, padY, 0), pad, DECK - 0.0046),
    ...[-1, 1].map((s) => lie(dots(s), dark, DECK + 0.0003)), port(-1, -0.25, 0.034, 0.0095), port(-1, -0.196, 0.034, 0.0095), port(-1, -0.142, 0.0105, 0.0105), port(1, -0.25, 0.034, 0.0095), port(1, -0.18, 0.062, 0.0125, 0.003),
    ...[-1, 1].flatMap((x) => [-1, 1].map((z) => mesh(drum(0.024, 0.006, 0.002, 14), paint("rubber"), [x * (w / 2 - 0.1), 0, z * (deep / 2 - 0.09)]))), ...[-1, 1].map((x) => mesh(plate(rounded(0.13, 0.006, 0.0028), 0.001, 0.0003, { steps: 1 }), dark, [x * 0.2, FOOT + 0.0075, -deep / 2 + 0.0004], [0, Math.PI, 0])),
  )); base.add(legends);
  const face = d / 2, lid = still(group(mesh(plate(rounded(w, h, 0.04), d - 0.0028, 0.0045, { curve: 10 }), alu, [0, h / 2, -face]), mesh(plate(rounded(w - 0.0035, h - 0.0035, 0.0385), 0.004, 0.0016, { curve: 10, steps: 2 }), glass, [0, h / 2, face - 0.004]), mesh(new THREE.RingGeometry(0.0042, 0.0062, 20), dark, [0, h - 0.0125, face + 0.0003]), mesh(new THREE.CircleGeometry(0.0042, 18), lens, [0, h - 0.0125, face + 0.0004])));
  return { base, lid, dark };
}

const UP = [DECK, 0.012], SHUT = [DECK + 0.0006, 0.004];
/** screen: the material with the app drawn. size: LAPTOP in devices.js. root: its origin is the middle of its underside, the front looks at +z. lid: its own origin is the middle of its lower edge, x to the right, y up, and the glass at z = size.d / 2. open(k): 0 shut, 1 open. */
export function createLaptop({ paint, screen, size }) {
  const { w, h, d, sw, sh, deep } = size, kept = (createLaptop.made ??= new WeakMap()), made = kept.get(paint) ?? kept.set(paint, build(size, paint)).get(paint), pane = new THREE.ShapeGeometry(rounded(sw, sh, 0.014), 8), spot = pane.attributes.position, uv = pane.attributes.uv; for (let i = 0; i < spot.count; i++) uv.setXY(i, spot.getX(i) / sw + 0.5, spot.getY(i) / sh + 0.5);
  const lit = mesh(pane, screen, [0, h / 2, d / 2 + 0.0016]), lid = group(made.lid.clone(), lit); lit.castShadow = lit.receiveShadow = false;
  // The lid turns around one axis: the only point that carries it from lying on the keys to where it stands open.
  const y0 = SHUT[0] + d / 2 + 0.0012, z0 = -deep / 2 + SHUT[1], y1 = UP[0], z1 = -deep / 2 + UP[1], turn = OPEN - HALF, t = 1 / Math.tan(turn / 2) / 2, axis = [(y0 + y1) / 2 - (z1 - z0) * t, (z0 + z1) / 2 + (y1 - y0) * t], arm = [y1 - axis[0], z1 - axis[1]], R = 0.0085;
  const bar = (r, long, x, material) => mesh(drum(r, long, 0.0015, 14), material, [x - long / 2, axis[0], axis[1]], [0, 0, -HALF]), hinge = still(group(bar(R, 0.6, 0, made.dark), ...[-1, 1].map((s) => bar(R, 0.06, s * 0.336, made.dark))));
  const open = (k) => { const a = mix(HALF, OPEN, clamp(k)), b = a - OPEN, c = Math.cos(b), s = Math.sin(b); lid.rotation.x = a; lid.position.set(0, axis[0] + arm[0] * c - arm[1] * s, axis[1] + arm[0] * s + arm[1] * c); }; open(1);
  return { root: group(made.base.clone(), hinge, lid), lid, open };
}
