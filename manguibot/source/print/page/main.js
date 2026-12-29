import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const NAMES = { rock: "Manguibot", bookend: "Bookend", builds: "Builder", designs: "Designer", explores: "Explorer" };
const FACES = { star: "Stars", cool: "Confident", focus: "Focused", calm: "Calm", open: "Awake", smile: "Smile", heart: "Hearts", wink: "Wink" };
const FIRST = { rock: "star", bookend: "cool", builds: "focus", designs: "calm", explores: "open" };
const STEPS = {
  arms: ["Glue the arms", "Paint first. Then a drop of glue in each socket. Each arm only fits its own side."],
  hat: ["Put the hat on", "Put glue on the round seat inside the hat and press it on his head. Line up the two holes, because the stem goes through both."],
  stem: ["Add the stem", "Push it into the hole on top. A drop of glue holds it."],
  leaf: ["Add the leaves", "Glue them where they touch the stem and hold for a minute."],
  belt: ["Wrap the belt", "It slides on from below. Two or three drops of glue at the back."],
  tool: ["Hand over the tool", "The handle goes through the mitt. Glue it once it looks right."],
  magnets: ["Set the magnets", "Two 6 x 3 mm magnets in the body and two in the back of the screen. Mark the sides that pull before you glue."],
  dots: ["Fill the eyes", "Press the clear piece into the black screen from behind. Every dot goes in its hole."],
  light: ["Put the lights in", "Feed the cable into the tunnel behind the face until it comes out below. Then one white LED behind each eye, pointing out. Skip the light steps if you don't want light."],
  back: ["Close the screen", "Two M2 x 6 mm screws hold the back. The lights shine in through its two round windows."],
  screen: ["Click the screen on", "The magnets hold it. Pull it off any time to change the face. It has no wires."],
  plate: ["Glue the name plate", "It sits in the shallow pocket at the front of the base."],
  button: ["Hide the button", "From below, set the key in its window at the back. Then slide the switch up behind it and tighten its nut until the key is level with the wall."],
  battery: ["Connect the battery", "The red wire goes through the switch and the black one goes straight to the battery. Join them as the guide shows, then set the battery box in its frame on the lid."],
  lid: ["Close the lid", "Stick weights in the free space, then put in the two screws. Always use them: a coin cell can badly hurt a child who swallows it."],
  press: ["Turn him on", "Press the hidden key at the back until it clicks. Press again to turn him off."],
  neck: ["Thread the neck", "Feed the cable through it, then slide it up into his body. The oval shape stops him from turning."],
  base: ["Let him float", "Feed the cable through the hole in the base and push the neck in. A drop of glue holds it."],
};
const ORDER = ["arms", "hat", "stem", "leaf", "belt", "tool", "magnets", "light", "dots", "back", "screen", "plate", "button", "neck", "base", "battery", "lid", "press"];
const LONG = { press: 2.6, light: 2.4, button: 1.6, neck: 2.2, base: 2, battery: 1.8 };
const LABELS = { arms: "Arms", hat: "Hat", stem: "Stem", leaf: "Leaves", belt: "Belt", tool: "Tool", magnets: "Magnets", dots: "Clear eyes", light: "Lights and cable", button: "On and off button", battery: "Battery", back: "Back of the screen", front: "Black screen", plate: "Name plate", lid: "Lid", neck: "Neck", base: "Base", body: "Body" };
const ONE = { leaf: ["Add the leaf", "Glue it where it touches the stem and hold for a minute."] };
const TAIL = ["Hide the button in the tail", "Push the switch into the hole in his tail and tighten its nut from inside. Then glue the tail tip to the switch, not to the body, so it can move."];
const PRESS_TAIL = ["Turn him on", "Press the tip of his tail until it clicks. Press again to turn him off."];
const say = (s) => (s === "press" && view.name === "bookend" ? PRESS_TAIL : s === "button" && view.name === "bookend" ? TAIL : s === "leaf" && ["rock", "bookend"].includes(view.name) ? ONE.leaf : s === "lid" && view.name === "bookend" ? ["Fill him and close him", "Put steel balls in a small closed bag inside him, for weight. Then put in the two screws. Always use them: a coin cell can badly hurt a child who swallows it."] : STEPS[s]);
const $ = (q) => document.querySelector(q);
const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const quiet = matchMedia("(prefers-reduced-motion: reduce)").matches;

const stage = $("#stage");
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.02;
stage.prepend(renderer.domElement);
renderer.domElement.setAttribute("aria-hidden", "true");
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
scene.environmentIntensity = 1.05;
const key = new THREE.DirectionalLight("#fff4e2", 2.3);
key.position.set(-300, -500, 600);
scene.add(key);
const camera = new THREE.PerspectiveCamera(24, 1, 10, 6000);
camera.up.set(0, 0, 1);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = !quiet;
controls.enablePan = false;

const shade = document.createElement("canvas");
shade.width = shade.height = 256;
const pen = shade.getContext("2d");
const fade = pen.createRadialGradient(128, 128, 20, 128, 128, 128);
[[0, 0.34], [0.45, 0.2], [0.75, 0.06], [1, 0]].forEach(([at, a]) => fade.addColorStop(at, `rgba(24,24,27,${a})`));
pen.fillStyle = fade;
pen.fillRect(0, 0, 256, 256);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shade), transparent: true, depthWrite: false }));
scene.add(ground);

function smooth(pos, index, limit = 0.8) {
  const nf = index.length / 3, nv = pos.length / 3, face = new Float32Array(index.length), unit = new Float32Array(index.length), start = new Uint32Array(nv + 1), out = new Float32Array(index.length * 3);
  for (let f = 0; f < nf; f++) {
    const [a, b, c] = [index[f * 3] * 3, index[f * 3 + 1] * 3, index[f * 3 + 2] * 3];
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...n) || 1;
    for (let k = 0; k < 3; k++) { face[f * 3 + k] = n[k]; unit[f * 3 + k] = n[k] / l; start[index[f * 3 + k] + 1]++; }
  }
  for (let v = 0; v < nv; v++) start[v + 1] += start[v];
  const list = new Uint32Array(index.length), fill = start.slice();
  for (let i = 0; i < index.length; i++) list[fill[index[i]]++] = Math.floor(i / 3) * 3;
  const least = Math.cos(limit);
  for (let i = 0; i < index.length; i++) {
    const f = Math.floor(i / 3) * 3, v = index[i];
    let x = 0, y = 0, z = 0;
    for (let j = start[v]; j < start[v + 1]; j++) {
      const g = list[j];
      if (unit[f] * unit[g] + unit[f + 1] * unit[g + 1] + unit[f + 2] * unit[g + 2] < least) continue;
      x += face[g]; y += face[g + 1]; z += face[g + 2];
    }
    const l = Math.hypot(x, y, z) || 1;
    out.set([x / l, y / l, z / l], i * 3);
  }
  return out;
}

const cache = {};
const view = { name: "rock", p: 0, face: "star", lit: true, painted: true, playing: false, fig: null, scale: 1 };

async function unpack(name) {
  const src = window.FIGURES[name];
  const bytes = Uint8Array.from(atob(src.bin), (c) => c.charCodeAt(0));
  const buf = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const root = new THREE.Group();
  const has = new Set(src.parts.map((e) => e.g));
  const steps = ORDER.filter((s) => has.has(s) || (s === "screen" && has.has("front")) || s === "press");
  const parts = src.parts.map((e) => {
    let at = e.at;
    const raw = new Uint16Array(buf, at, e.nv * 3);
    at += Math.ceil(raw.byteLength / 4) * 4;
    const index = new Uint32Array(buf, at, e.nf * 3);
    at += index.byteLength;
    const pos = new Float32Array(e.nv * 3).map((_, i) => raw[i] * e.sc + e.min[i % 3]);
    let geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    if (e.paint) geo.setAttribute("color", new THREE.BufferAttribute(new Uint16Array(buf, at, e.nv * 3), 3, true));
    geo.setIndex(new THREE.BufferAttribute(index, 1));
    geo = geo.toNonIndexed();
    geo.setAttribute("normal", new THREE.BufferAttribute(smooth(pos, index), 3));
    const glossy = e.g === "front";
    const mat = new THREE.MeshPhysicalMaterial({ color: e.paint ? "#ffffff" : e.col, roughness: e.rough, vertexColors: e.paint, metalness: ["magnets"].includes(e.g) || e.n === "battery" ? 0.9 : 0, specularIntensity: glossy ? 0.3 : 1, clearcoat: glossy ? 0.2 : 0.15, clearcoatRoughness: glossy ? 0.1 : 0.45, envMap: scene.environment, envMapIntensity: glossy ? 0.27 : ["base", "neck"].includes(e.g) || (e.n === "key" && !e.paint) ? 0.55 : 1.05 });
    const mesh = new THREE.Mesh(geo, mat);
    geo.computeBoundingBox();
    root.add(mesh);
    return { ...e, mesh, mat, box: geo.boundingBox, off: new THREE.Vector3(...e.off) };
  });
  const sizes = steps.map((s) => LONG[s] ?? 1), total = sizes.reduce((a, b) => a + b, 0), marks = [0];
  sizes.forEach((q) => marks.push(marks.at(-1) + q / total));
  return { root, parts, steps, marks, total, tracks: tracks(parts, steps, marks, src.cable.f), cable: cable(src.cable, parts, root) };
}

const stepAt = ({ marks }, p) => {
  const i = Math.min(marks.length - 2, marks.findLastIndex((m) => p >= m));
  return i + (p - marks[i]) / (marks[i + 1] - marks[i]);
};
const markAt = ({ marks }, i, part) => THREE.MathUtils.lerp(marks[i], marks[i + 1], part);
const part = (x, a, b) => ease(THREE.MathUtils.clamp((x - a) / (b - a), 0, 1));

const HALF = 0.42;
const MOVES = { neck: [0.52, 0.92], base: [0.46, 0.9] };
function tracks(parts, steps, marks, scale) {
  const slot = (s, [from, to] = MOVES[s] ?? [0, 0.86]) => { const i = steps.indexOf(s); return [markAt({ marks }, i, from), markAt({ marks }, i, to)]; };
  const find = (g) => parts.find((e) => e.g === g)?.off ?? new THREE.Vector3();
  const back = find("back"), front = find("front"), base = find("base");
  const none = new THREE.Vector3();
  return new Map(parts.filter((e) => e.g !== "light").map((e) => {
    const low = new THREE.Vector3(0, 0, (steps.includes("base") ? -28 : -18) * scale);
    const on = {
      body: [], front: [["back", back], ["screen", none]], dots: [["dots", front], ["back", back], ["screen", none]],
      button: steps.includes("base") ? [["button", base], ["base", none]] : [["button", none]], back: [["screen", none]],
      plate: [["plate", base], ["base", none]], neck: [["neck", none]], base: [["base", none]],
      battery: [["battery", low.add(e.off).sub(find("battery")), [0, HALF]], ["battery", none, [0.56, 0.9]]],
    }[e.g] ?? [[e.g, none]];
    if (e.g === "button" && steps.includes("base")) {
      const under = base.clone().add(new THREE.Vector3(0, -5.1, -26 * scale)), behind = base.clone().add(new THREE.Vector3(0, -5.1, 0));
      on.splice(0, 1, ...(e.n === "key" ? [["button", under, [0, 0.25]], ["button", behind, [0.25, 0.48]], ["button", base, [0.48, 0.6]]] : [["button", base, [0.6, 0.94]]]));
    }
    return [e, on.map(([s, to, when]) => ({ span: slot(s, when), to }))];
  }));
}

const line = (pts) => pts.slice(1).reduce((s, q, i) => s + q.distanceTo(pts[i]), 0);
function cut(pts, from, to) {
  const out = [];
  let at = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = a.distanceTo(b), s = Math.max(from, at), e = Math.min(to, at + l);
    if (e > s) out.push(a.clone().lerp(b, (s - at) / l), a.clone().lerp(b, (e - at) / l));
    at += l;
  }
  return out;
}
function bow(a, da, b, db, length, side) {
  const gap = a.distanceTo(b);
  if (length <= gap * 1.001) return [a.clone(), b.clone()];
  const reachOut = gap * 0.4 + length * 0.15, wide = new THREE.Vector3().crossVectors(side, b.clone().sub(a)).normalize();
  const curve = (w) => {
    const h = reachOut * Math.min(w, 1), m = Math.max(0, w - 1) * length;
    return new THREE.CubicBezierCurve3(a, a.clone().addScaledVector(da, h).addScaledVector(side, m).addScaledVector(wide, m * 0.45), b.clone().addScaledVector(db, -h).addScaledVector(side, m).addScaledVector(wide, -m * 0.45), b).getPoints(48);
  };
  let lo = 0, hi = 3;
  for (let i = 0; i < 22; i++) { const mid = (lo + hi) / 2; if (line(curve(mid)) < length) lo = mid; else hi = mid; }
  return curve(lo);
}

const DOTS = 170, RING = 8;
function strand(color, root) {
  const geo = new THREE.BufferGeometry(), face = [];
  for (const key of ["position", "normal"]) geo.setAttribute(key, new THREE.BufferAttribute(new Float32Array(DOTS * RING * 3), 3));
  for (let i = 0; i < DOTS - 1; i++) for (let k = 0; k < RING; k++) { const a = i * RING + k, b = i * RING + (k + 1) % RING; face.push(a, b, a + RING, b, b + RING, a + RING); }
  geo.setIndex(face);
  const mesh = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.15, envMap: scene.environment }));
  mesh.frustumCulled = false;
  root.add(mesh);
  return mesh;
}

function cable(src, parts, root) {
  const v = (q) => new THREE.Vector3(...q), f = src.f, out = v(src.fwd), body = src.body.map(v), neck = src.neck?.map(v);
  const rim = 20 * f, mouth = body[0].clone().addScaledVector(out, rim), tunnel = [mouth, ...body], through = line(tunnel);
  const spare = neck ? 62 * f : 60 * f;
  const end = body.at(-1), length = through - rim + spare + (neck ? line(neck) - neck[0].distanceTo(end) : 0);
  const down = end.clone().sub(body.at(-2)).normalize();
  const cords = ["#d8261c", "#22242c"].map((color) => strand(color, root)), leads = ["#d8261c", "#d8261c"].map((color) => strand(color, root));
  const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(1.15, 4.2, 6, 14), new THREE.MeshPhysicalMaterial({ color: "#8d1710", roughness: 0.6, envMap: scene.environment }));
  root.add(sleeve);
  return { f, out, body, neck, rim, mouth, tunnel, through, length, down, end, term: v(src.term), top: src.top, chute: src.chute?.map(v), plug: v(src.plug), push: v(src.push), pole: v(src.box), leads, sleeve, cords, far: parts.find((e) => e.g === "light").off.length(), box: new THREE.Box3(), pts: [] };
}

const LOW = new THREE.Vector3(0, 0, -1), LEFT = new THREE.Vector3(-1, 0, 0), INWARD = new THREE.Vector3(0.1, -0.35, -1).normalize();
function hang(from, dir, length, side, f, room = 60) {
  const k = THREE.MathUtils.smoothstep(length, 6 * f, room * f), aside = room < 60 ? 0.72 : 0.55;
  const tip = from.clone().addScaledVector(dir, length * (0.97 - (room < 60 ? 0.6 : 0.42) * k)).addScaledVector(side, length * aside * k);
  return { tip, dir: dir.clone().addScaledVector(side, 0.5 * k).normalize(), side };
}
function swing(from, dir, rest, to, toDir, q, length, lift) {
  const tip = rest.tip.clone().lerp(to, q).addScaledVector(lift, Math.sin(Math.PI * q));
  return bow(from, dir, tip, rest.dir.clone().lerp(toDir, q).normalize(), length, rest.side);
}

function into(from, da, to, db, length, side, lead) {
  const near = Math.min(lead, from.distanceTo(to) * 0.4);
  return [...bow(from, da, to.clone().addScaledVector(db, -near), db, length - near, side), to.clone()];
}

function route(fig, p) {
  const c = fig.cable, { f, out, mouth, tunnel, through, length, rim, down, end } = c, now = stepAt(fig, p);
  const local = (s) => { const i = fig.steps.indexOf(s); return i < 0 ? 0 : THREE.MathUtils.clamp(now - i, 0, 1); };
  const off = (g) => fig.parts.find((e) => e.g === g).mesh.position;
  const back = out.clone().negate(), sag = LOW.clone().addScaledVector(out, 0.45).normalize(), lit = local("light");
  const fed = (length + rim) * part(lit, 0.2, 0.92), left = length - fed;
  const far = left > 0 ? Math.min(c.far, rim + left) : rim + left, lamp = c.body[0].clone().addScaledVector(out, far);
  const done = (pts) => ({ pts, far });
  if (fed <= 0) {
    const rest = { tip: mouth.clone().addScaledVector(out, 17 * f).addScaledVector(LOW, 12 * f), dir: LOW.clone().negate().addScaledVector(back, 0.4).normalize(), side: sag };
    return done(swing(lamp, back, rest, mouth, back, part(lit, 0, 0.2), length, out.clone().multiplyScalar(4 * f)));
  }
  const pts = left > 0 ? bow(lamp, back, mouth, back, left, sag) : [];
  if (lit < 1 && fed < through) return done([...pts, ...cut(tunnel, Math.max(0, -left), fed)]);
  const loose = fed - through, first = cut(tunnel, Math.max(0, -left), through);
  const drop = (from, dir, spare) => {
    const q = local("battery"), at = c.term.clone().add(off("battery")), low = { tip: from.clone().addScaledVector(LOW, spare * 0.985), dir: LOW, side: new THREE.Vector3(-0.35, 0, -1).normalize() };
    if (!c.neck) low.side.set(0.1, -0.5, -1).normalize();
    const flat = part(q, 0.5, c.neck ? 0.9 : 0.64), turn = c.neck ? new THREE.Vector3(0, -1, 0) : new THREE.Vector3(0, -0.1, -1).normalize();
    if (!c.neck) low.tip.set(c.term.x + 4, c.term.y + 2, from.z - spare * 0.9);
    low.side = low.side.lerp(c.neck ? new THREE.Vector3(-1, 0, 0.1) : new THREE.Vector3(-0.5, 0.1, 0.8), flat).normalize();
    return swing(from, c.neck ? dir.clone().lerp(turn, part(q, 0.45, 0.85)).normalize() : dir, low, at, turn, part(q, 0.08, 0.5), spare, new THREE.Vector3());
  };
  if (!c.neck) {
    const room = part(loose / c.length, 0, 0.12);
    if (lit < 1) return done([...pts, ...first, ...bow(end, down, end.clone().lerp(new THREE.Vector3(c.term.x + 4, c.term.y + 2, end.z - loose * 0.9), room), LOW, loose, INWARD)]);
    return done([...first, ...drop(end, down, loose)]);
  }
  const n = local("neck"), shift = off("neck"), entry = c.neck[0].clone().add(shift), gap = entry.clone().sub(end).dot(down);
  if (n < 0.2) {
    const rest = hang(end, down, loose, LEFT, f);
    const above = entry.clone().addScaledVector(down, -5 * f), lead = 5 * f * part(n, 0.15, 0.2);
    return done([...pts, ...first, ...swing(end, down, rest, above, down, part(n, 0, 0.15), loose - lead, down.clone().multiplyScalar(-10 * f)), ...(lead > 0 ? [above.clone().addScaledVector(down, lead)] : [])]);
  }
  const open = Math.max(gap, 0), slack = (loose - open) * (1 - part(n, 0.2, 0.5));
  const link = gap > 0 ? into(end, down, entry, down, gap + slack, LEFT, 5 * f) : [];
  const start = gap > 0 ? first : cut(tunnel, Math.max(0, -left), through + gap);
  const inside = c.neck.map((q) => q.clone().add(shift)), run = line(inside), deep = loose - gap - slack;
  const upTo = [...start, ...link, ...cut(inside, 0, Math.min(run, deep))], spare = deep - run;
  if (spare <= 0) return done(upTo);
  const exit = inside.at(-1), b = local("base");
  if (b < 0.2) return done([...upTo, ...swing(exit, LOW, hang(exit, LOW, spare, LEFT, f, 26), exit.clone().setZ(c.top + off("base").z), LOW, part(b, 0, 0.2), spare, new THREE.Vector3())]);
  const hole = exit.clone().setZ(c.top + off("base").z), rise = Math.max(0, exit.z - hole.z);
  const more = Math.max(0, spare - rise) * (1 - part(b, 0.2, 0.44)), chute = [hole, ...c.chute.map((q) => q.clone().add(off("base")))];
  const under = spare - rise - more, passed = Math.max(0, hole.z - exit.z), slide = line(chute) - passed;
  const run2 = [...(rise > 0 ? into(exit, LOW, hole, LOW, rise + more, LEFT, 5 * f) : []), ...cut(chute, passed, passed + Math.min(under, slide))];
  const rest = under - slide, foot = chute.at(-1);
  if (b < 1) return done([...upTo, ...run2, ...(rest > 0 ? [foot, foot.clone().setZ(foot.z - rest)] : [])]);
  return done([...upTo, ...run2, ...drop(foot, LOW, rest)]);
}

function lay(fig, p) {
  const c = fig.cable, { pts, far } = route(fig, p), clean = pts.filter((q, i) => !i || q.distanceTo(pts[i - 1]) > 1e-3);
  for (const e of fig.parts) if (e.g === "light") e.mesh.position.copy(c.out).multiplyScalar(far);
  const { run, dots } = spread(clean, DOTS);
  for (let r = 0; r < 3; r++) { const was = dots.map((q) => q.clone()); for (let i = 1; i < DOTS - 1; i++) dots[i].addScaledVector(was[i - 1], 1).addScaledVector(was[i + 1], 1).divideScalar(3); }
  c.pts = dots;
  c.run = run;
  c.box.setFromPoints(dots);
  const across = new THREE.Vector3().crossVectors(c.out, new THREE.Vector3(0, 0, 1)).normalize();
  const joint = Math.round(DOTS * 0.93), joined = [...dots.slice(0, joint), ...Array(DOTS - joint).fill(dots[joint - 1])];
  c.cords.forEach((mesh, i) => draw3(mesh, i ? dots : joined, across, i ? 0.75 : -0.75));
  wires(fig, p, dots[joint - 1], dots[joint - 2]);
}

function spread(pts, count) {
  const clean = pts.filter((q, i) => !i || q.distanceTo(pts[i - 1]) > 1e-3), run = line(clean), dots = [];
  for (let i = 0, at = 0, k = 1; i < count; i++) {
    const want = run * i / (count - 1);
    while (k < clean.length - 1 && at + clean[k].distanceTo(clean[k - 1]) < want) { at += clean[k].distanceTo(clean[k - 1]); k++; }
    dots.push(clean[k - 1].clone().lerp(clean[k], Math.min(1, (want - at) / clean[k].distanceTo(clean[k - 1]))));
  }
  return { dots, run };
}

function draw3(mesh, dots, across, shift) {
  const { position, normal } = mesh.geometry.attributes, side = across.clone(), u = new THREE.Vector3(), up = new THREE.Vector3(), n = new THREE.Vector3(), where = new THREE.Vector3();
  dots.forEach((q, i) => {
    u.subVectors(dots[Math.min(dots.length - 1, i + 1)], dots[Math.max(0, i - 1)]);
    if (u.lengthSq() > 1e-9) side.addScaledVector(u.normalize(), -side.dot(u)).normalize(), up.crossVectors(u, side);
    where.copy(q).addScaledVector(side, shift);
    for (let k = 0; k < RING; k++) {
      const a = k * 2 * Math.PI / RING;
      n.set(0, 0, 0).addScaledVector(side, Math.cos(a)).addScaledVector(up, Math.sin(a));
      normal.setXYZ(i * RING + k, n.x, n.y, n.z);
      position.setXYZ(i * RING + k, where.x + n.x * 0.65, where.y + n.y * 0.65, where.z + n.z * 0.65);
    }
  });
  position.needsUpdate = normal.needsUpdate = true;
}

function wires(fig, p, joint, before) {
  const c = fig.cable, { f } = c, now = stepAt(fig, p) - fig.steps.indexOf("battery"), move = (g) => fig.parts.find((e) => e.g === g).mesh.position;
  const inward = c.push.clone().negate(), tail = c.plug.clone().addScaledVector(c.push, -22).add(fig.parts.find((e) => e.n === "button").mesh.position);
  const length = (c.neck ? 36 : 62) * f, reach = part(now, 0.08, 0.5), pack = part(now, 0.5, c.neck ? 0.9 : 0.64), hall = c.plug.clone().addScaledVector(c.push, -24);
  c.wires = c.leads.map((mesh, i) => {
    const s = i ? -1 : 1, shift = new THREE.Vector3(s * 1.2, 0, 0), start = tail.clone().add(shift), goal = i ? joint.clone() : c.pole.clone().add(move("battery"));
    const from = c.neck ? start : hall.clone().add(shift), left = c.neck ? length : length - start.distanceTo(from);
    const free = c.neck
      ? from.clone().addScaledVector(inward, length * 0.12).add(new THREE.Vector3(s * length * 0.34, 0, -length * 0.5))
      : new THREE.Vector3(c.term.x + 4 + s * 5, c.term.y + 1, from.z).add(new THREE.Vector3(0, 0, -Math.sqrt(Math.max(1, (left * 0.95) ** 2 - (from.y - c.term.y + 2) ** 2))));
    const tip = free.lerp(goal, reach), end = LOW.clone().lerp(i ? before.clone().sub(joint).normalize() : c.neck ? new THREE.Vector3(0, -1, 0) : LOW, reach).normalize();
    const bend = new THREE.Vector3(0, c.neck ? 0 : -0.6, -1).lerp(c.neck ? new THREE.Vector3(-1, 0.25, 0.1) : new THREE.Vector3(s * 0.1, 0.15, 0.95), pack).normalize();
    const { dots } = spread([...(c.neck ? [] : [start]), ...bow(from, inward, tip, end, left, bend)], DOTS);
    draw3(mesh, dots, new THREE.Vector3(1, 0, 0), 0);
    return dots;
  });
  c.sleeve.visible = reach >= 1;
  c.sleeve.position.copy(joint);
  c.sleeve.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), before.clone().sub(joint).normalize());
}

function pressed(fig, p) {
  const x = stepAt(fig, p) - fig.steps.indexOf("press");
  return 2.5 * part(x, 0.3, 0.4) - 1.5 * part(x, 0.46, 0.56);
}

function place(fig, p) {
  for (const [e, keys] of fig.tracks) {
    const at = e.off.clone();
    for (const { span: [a, b], to } of keys) if (p > a) at.lerp(to, ease(Math.min(1, (p - a) / (b - a))));
    if (e.n === "key" || e.n === "push") at.addScaledVector(fig.cable.push, -pressed(fig, p));
    e.mesh.position.copy(at);
  }
  lay(fig, p);
}

const boxAt = (fig, p) => {
  place(fig, p);
  const all = fig.cable.box.clone();
  for (const e of fig.parts) if (e.mesh.visible) all.union(e.box.clone().translate(e.mesh.position));
  return all;
};

const SHOTS = 60;
function frame(p) {
  const at = Math.min(SHOTS - 1e-6, p * SHOTS), i = Math.floor(at), { path } = view.fig;
  return { mid: path[i].mid.clone().lerp(path[i + 1].mid, at - i), r: THREE.MathUtils.lerp(path[i].r, path[i + 1].r, at - i) };
}
function survey(fig) {
  const raw = Array.from({ length: SHOTS + 1 }, (_, i) => {
    const box = boxAt(fig, i / SHOTS), size = box.getSize(new THREE.Vector3());
    return { mid: box.getCenter(new THREE.Vector3()), r: Math.max(size.z, Math.hypot(size.x, size.y) * 0.94) * 0.57 };
  });
  return raw.map((_, i) => {
    const near = raw.slice(Math.max(0, i - 5), i + 6), mid = near.reduce((s, q) => s.add(q.mid), new THREE.Vector3()).divideScalar(near.length);
    return { mid, r: Math.max(...near.map((q) => q.r + q.mid.distanceTo(mid) * 0.5)) };
  });
}
const reach = (r) => r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.min(1, camera.aspect);

function look(az = -34, el = 13) {
  const { mid, r } = frame(view.p), d = reach(r), A = THREE.MathUtils.degToRad(az), E = THREE.MathUtils.degToRad(el);
  controls.target.copy(mid);
  camera.position.set(mid.x + d * Math.sin(A) * Math.cos(E), mid.y - d * Math.cos(A) * Math.cos(E), mid.z + d * Math.sin(E));
  view.r = d;
  camera.lookAt(mid);
}

function set(p) {
  view.p = THREE.MathUtils.clamp(p, 0, 1);
  const fig = view.fig;
  place(fig, view.p);
  light();
  const { mid, r } = frame(view.p), d = reach(r);
  const dir = camera.position.clone().sub(controls.target).multiplyScalar(d / view.r);
  controls.target.copy(mid);
  camera.position.copy(mid).add(dir);
  view.r = d;
  const low = Math.min(...fig.parts.filter((e) => e.mesh.visible).map((e) => e.box.min.z + e.mesh.position.z));
  ground.position.set(fig.path[SHOTS].mid.x, fig.path[SHOTS].mid.y, low - 0.6);
  ground.scale.setScalar(fig.path[SHOTS].r * 2.1);
  $("#apart").value = Math.round(view.p * 1000);
  const n = Math.min(fig.steps.length, Math.floor(stepAt(fig, view.p) + 1e-6));
  const now = view.p === 0 || view.p === 1 ? -1 : n;
  document.querySelectorAll("#steps li").forEach((li, i) => {
    li.classList.toggle("done", view.p === 1 || i < n);
    const on = i === now;
    if (on !== li.classList.contains("now")) {
      li.classList.toggle("now", on);
      li.firstChild.toggleAttribute("aria-current", on);
      if (on && view.playing) { const list = $("#steps"); list.scrollTo({ top: li.offsetTop - list.offsetTop - 80, behavior: quiet ? "auto" : "smooth" }); }
    }
  });
  const cap = $("#caption");
  cap.textContent = now >= 0 ? `${now + 1}. ${say(fig.steps[now])[0]}` : view.p === 1 ? "All together" : `${fig.steps.length} steps`;
}

function light() {
  const { steps, parts } = view.fig, on = view.lit ? THREE.MathUtils.smoothstep(stepAt(view.fig, view.p) - steps.indexOf("press"), 0.39, 0.42) : 0;
  for (const e of parts) {
    if (e.glow) { e.mat.color.set("#7fb2e0").lerp(new THREE.Color("#ffffff"), on); e.mat.emissive.set("#eef6ff"); e.mat.emissiveIntensity = 1.15 * on; }
    if (e.n === "led") { e.mat.emissive.set("#fff1c2"); e.mat.emissiveIntensity = on; }
  }
}

function looks() {
  for (const e of view.fig.parts) {
    if (e.g === "front" || e.g === "dots") e.mesh.visible = (e.x ?? FIRST[view.name]) === view.face;
    if (e.paint) { e.mat.vertexColors = view.painted; e.mat.color.set(view.painted ? "#ffffff" : e.col); e.mat.needsUpdate = true; }
  }
}

const labels = $("#labels"), lines = $("#lines");
function tag() {
  const w = stage.clientWidth, h = renderer.domElement.clientHeight, on = view.p < 0.004 && w > 700;
  labels.classList.toggle("on", on);
  lines.classList.toggle("on", on);
  if (!on) return;
  const groups = {};
  for (const e of view.fig.parts) {
    if (!e.mesh.visible || !LABELS[e.g]) continue;
    const box = e.box.clone().translate(e.mesh.position), size = box.getSize(new THREE.Vector3()).length();
    if (!(groups[e.g]?.size > size)) groups[e.g] = { box, size };
  }
  const spots = Object.entries(groups).map(([g, { box }]) => {
    const v = box.getCenter(new THREE.Vector3()).project(camera);
    return { g, x: (v.x + 1) * w / 2, y: (1 - v.y) * h / 2 };
  });
  const middle = spots.reduce((s, q) => s + q.x, 0) / spots.length;
  let svg = "";
  for (const side of [-1, 1]) {
    const col = spots.filter((q) => (q.x < middle ? -1 : 1) === side).sort((a, b) => a.y - b.y);
    const gap = 36;
    let last = 24;
    col.forEach((q) => { q.ly = Math.max(q.y, last); last = q.ly + gap; });
    const over = last - gap - (h - 24);
    if (over > 0) for (let i = col.length - 1, top = h - 24; i >= 0; i--) { col[i].ly = Math.min(col[i].ly, top); top = col[i].ly - gap; }
    for (const q of col) {
      const el = labels.querySelector(`[data-g="${q.g}"]`), lx = side < 0 ? 24 : w - 24;
      el.style.transform = `translate(${lx}px,${q.ly}px) translate(${side < 0 ? 0 : -100}%,-50%)`;
      const edge = lx - side * (el.offsetWidth + 8);
      svg += `<path d="M${edge} ${q.ly}L${edge - side * 16} ${q.ly}L${q.x} ${q.y}"/><circle cx="${q.x}" cy="${q.y}" r="3"/>`;
    }
  }
  lines.innerHTML = svg;
}

function options(box, items, chosen, pick) {
  box.replaceChildren(...items.map(([id, text]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.setAttribute("aria-pressed", id === chosen);
    b.onclick = () => { box.querySelectorAll("button").forEach((o) => o.setAttribute("aria-pressed", o === b)); pick(id); };
    return b;
  }));
}

async function open(name) {
  stop();
  view.name = name;
  view.face = FIRST[name];
  $("#film").href = `videos/${NAMES[name].toLowerCase()}.mp4`;
  const fig = (cache[name] ??= await unpack(name));
  if (view.name !== name) return;
  if (view.fig) scene.remove(view.fig.root);
  view.fig = fig;
  scene.add(fig.root);
  looks();
  fig.path = survey(fig);
  $("#steps").replaceChildren(...fig.steps.map((s, i) => {
    const li = document.createElement("li"), b = document.createElement("button");
    b.type = "button";
    const n = document.createElement("span"), t = document.createElement("strong"), d = document.createElement("span");
    n.className = "n"; n.textContent = i + 1; [t.textContent, d.textContent] = say(s); d.className = "d";
    b.append(n, t, d);
    b.onclick = () => glide(markAt(fig, i, 0.93));
    li.append(b);
    return li;
  }));
  labels.replaceChildren(...[...new Set(fig.parts.map((e) => e.g))].filter((g) => LABELS[g]).map((g) => { const s = document.createElement("span"); s.dataset.g = g; s.textContent = g === "leaf" && ["rock", "bookend"].includes(name) ? "Leaf" : LABELS[g]; return s; }));
  options($("#faces"), [...new Set(fig.parts.filter((e) => e.g === "front").map((e) => e.x ?? FIRST[name]))].map((k) => [k, FACES[k]]), view.face, (k) => { view.face = k; looks(); });
  look();
  set(0);
}

let run = 0;
function stop() { view.playing = false; run++; $("#play").textContent = "Put it together"; }
function glide(to, ms = 1100) {
  stop();
  if (quiet) return set(to);
  const mine = run, from = view.p, t0 = performance.now();
  const tick = (t) => { if (mine !== run) return; const q = Math.min(1, (t - t0) / ms); set(from + (to - from) * ease(q)); if (q < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
function play() {
  if (view.playing) return stop();
  stop();
  view.playing = true;
  $("#play").textContent = "Pause";
  const mine = run, from = view.p >= 1 ? 0 : view.p, ms = view.fig.total * 1500, t0 = performance.now();
  const tick = (t) => { if (mine !== run) return; const p = from + (t - t0) / ms; set(p); if (p < 1) requestAnimationFrame(tick); else stop(); };
  requestAnimationFrame(tick);
}

function size() {
  const w = stage.clientWidth, h = renderer.domElement.clientHeight;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (view.fig) set(view.p);
}
new ResizeObserver(size).observe(stage);
size();
$("#play").onclick = play;
$("#open").onclick = () => glide(0);
$("#apart").oninput = (e) => { stop(); set(e.target.value / 1000); };
for (const [id, k] of [["#lit", "lit"], ["#painted", "painted"]]) $(id).onchange = (e) => { view[k] = e.target.checked; looks(); light(); };
const wanted = new URLSearchParams(location.search).get("figure"), first = NAMES[wanted] ? wanted : "rock";
options($("#who"), Object.entries(NAMES), first, open);
const draw = () => { if (!view.fig) return; renderer.render(scene, camera); tag(); };
const aside = (p) => {
  const { smootherstep } = THREE.MathUtils, now = stepAt(view.fig, p), x = now - view.fig.steps.indexOf("button"), y = now - view.fig.steps.indexOf("press");
  return smootherstep(x, -1.6, 0) - smootherstep(x, 1, 1.45) + smootherstep(y, -0.7, 0.2) - smootherstep(y, 0.62, 0.98);
};
window.film = { async open(n) { await open(n); document.body.classList.add("film"); size(); }, shot(p, az, el) { set(p); look(az + 150 * aside(p), el); draw(); }, steps: () => view.fig.total, state(p) { place(view.fig, p); const c = view.fig.cable; return { pts: c.pts.map((q) => q.toArray()), run: c.run, length: c.length, wires: c.wires.map((w) => w.map((q) => q.toArray())), now: stepAt(view.fig, p), off: Object.fromEntries(view.fig.parts.map((e) => [e.n, e.mesh.position.toArray()])) }; }, order: () => view.fig.steps, at(s, part, az, el, zoom = 1) { set(markAt(view.fig, view.fig.steps.indexOf(s), part)); look(az, el); camera.zoom = zoom; camera.updateProjectionMatrix(); draw(); camera.zoom = 1; camera.updateProjectionMatrix(); }, face(k) { view.face = k; looks(); } };
open(first).then(() => { document.body.dataset.ready = "1"; });
renderer.setAnimationLoop(() => { if (!document.body.classList.contains("film")) { controls.update(); draw(); } });
