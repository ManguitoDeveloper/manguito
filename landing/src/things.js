import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import model from "../../manguibot/3d/glb/his-things.small.glb";
import { armOf, armTo, handOf } from "./arms.js";
import { behind, resting, sheetAt, writing } from "./grips.js";
import { agenda, clipboard, phone, resume } from "./sheets.js";

// What he takes in his hands (../manguibot/source/things): a megaphone, a clipboard or an agenda with a pencil, a phone and a CV. And the headset from his desk, to listen.
// His arms take the shapes of his own states (arms.js), at their real length, and what he holds hangs on the hand that has it.
const clamp = (v) => Math.min(1, Math.max(0, v)), part = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => x * x * (3 - 2 * x), mix = (a, b, k) => a + (b - a) * k;
const spring = (t) => (t <= 0 ? 0 : 1 - Math.exp(-10 * t) * (Math.cos(15 * t) + 0.65 * Math.sin(15 * t))), V = (...a) => new THREE.Vector3(...a), FRONT = V(0, 0, 1);
const TAKE = 0.42, PUT = 0.32; // seconds to bring a thing out and to put it away
/** One pose, or two: the second is how he shows it to you. Everything is as if he used his right hand and seen from what his arms hang on (x across, y up, z to you; his shoulders are near [0.36, 0.27, 0]); the other hand is a mirror.
 *  arms: [shape, turn at the shoulder, turn of the hand], or a hand from grips.js. fingers: how far they are closed [curl, tuck, grip, hold]. at: where the middle of the thing is. turn: how it stands. */
const OPEN = [0, 0, 0, 0], RESTS = resting();
const holds = (name, sheet, arm) => ({ arm, fingers: OPEN, things: { [name]: { at: sheet.at, turn: sheet.turn } } }), LOW = { elbow: [-1, -0.4, 0.3], from: [-0.32, 0.08, 0.24], big: 1.2 }, HIGH = { elbow: [-0.6, -1, 0], from: [-0.331, 0.21, 0.012], big: 1.1 };
const NOTES = sheetAt([0, 0.14, 0.57], 0.75, true), BOOK = sheetAt([-0.07, 0.12, 0.57], 0.75, true), BOOK_OVER = sheetAt([0.07, 0.12, 0.57], 0.75, true, 0, 0.06), LOOK = sheetAt([-0.13, 0.24, 0.53], 0.5, true), SHOWN = sheetAt([-0.6, 0.55, 0.1], -0.06, false, 0.1); // BOOK_OVER: the same agenda seen from the other hand
/** He shows you a sheet with his hand behind it. */
const shows = (name, sheet, y, off) => holds(name, sheet, behind(sheet, [0, y], [-0.1, 1], off, HIGH));
/** He shows it with his thumb over its edge. out: how far its middle is from his hand. near: how much closer it is to his fingers. */
const pinched = (name, sheet, y, off, out, near = 0) => { const pose = shows(name, sheet, y, off), [x, up, z] = sheet.at; return { ...pose, fingers: [0, 1, 0, 0], things: { [name]: { at: [x - out, up, z - near], turn: sheet.turn } } }; };
const CALLS = { arm: ["fist", [-0.25, 0.45, 0], [0, 0, 0]], fingers: [0.6, 0.6, 0, 0], things: { Megaphone: { at: [-0.43, 0.31, 0.335], turn: [-0.08, -0.1, 0] } } };
export const BIGGER = { Megaphone: 1.2, Phone: 1.12 };
export const POSES = {
  megaphone: [{ hold: CALLS, free: null, turn: -0.18, lean: 0 }, { hold: CALLS, free: { arm: ["high", [0, 0, 0], [0, 0, 0]], fingers: [1, 1, 0, 0] }, turn: -0.18, lean: 0 }],
  clipboard: [{ hold: holds("Clipboard", NOTES, behind(NOTES, [-0.1, -0.09], [1, 0.27], 0.012, LOW)), free: writing(NOTES, [-0.05, -0.07], [-0.33, 0.2, 0.23]), turn: -0.35, lean: 0.1 }, { hold: shows("Clipboard", sheetAt([-0.6, 0.6, 0.1], -0.06, false, 0.1), -0.12, 0.012), free: RESTS, turn: 0.05, lean: 0 }],
  agenda: [{ hold: holds("Agenda", BOOK, behind(BOOK, [-0.12, -0.05], [1, 0.27], 0.032, LOW)), free: writing(BOOK_OVER, [-0.1, -0.02], [-0.33, 0.26, 0.22]), turn: -0.3, lean: 0.1 }, { hold: shows("Agenda", sheetAt([-0.56, 0.56, 0.1], -0.06, false, 0.08), -0.08, 0.018), free: RESTS, turn: 0.05, lean: 0 }],
  phone: [{ hold: holds("Phone", LOOK, behind(LOOK, [0, -0.06], [0.82, 0.57], 0.036, { elbow: [-1, -0.3, 0.3], from: [-0.33, 0.12, 0.22], big: 1.2, back: 0.125 })), free: null, turn: 0.15, lean: 0.06 }, { hold: pinched("Phone", SHOWN, -0.07, 0.026, 0.045, 0.02), free: null, turn: 0, lean: 0 }],
  paper: [{ hold: pinched("Paper", sheetAt([-0.6, 0.62, 0.1], -0.06, false, 0.1), -0.13, 0.006, 0.08), free: null, turn: -0.05, lean: 0 }],
};
/** aside(): the hand with the most room beside it, "L" or "R". */
export async function createThings({ stage, scene, reflections, headset, aside }) {
  const { mascot, parts: { camera } } = stage, { hands } = mascot, { scene: all } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(model), item = {}, sheet = { clipboard: clipboard(), phone: phone(), paper: resume(), agenda: agenda() };
  all.traverse((o) => { if (!o.isMesh) return; const m = o.material, page = m.name === "page" || m.name === "screen"; o.material = page ? null : new THREE.MeshPhysicalMaterial({ color: m.color, roughness: m.roughness, metalness: m.metalness, clearcoat: m.name === "paper" || m.name === "wood" ? 0 : 0.5, clearcoatRoughness: 0.2, envMap: reflections, envMapIntensity: m.metalness ? 1 : 0.5, side: m.name === "inside" ? THREE.DoubleSide : THREE.FrontSide }); o.castShadow = true; });
  for (const name of ["Megaphone", "Clipboard", "Agenda", "Pencil", "Phone", "Paper"]) { const o = all.getObjectByName(name), hold = new THREE.Group(); hold.add(o); o.position.set(0, 0, 0); hold.matrixAutoUpdate = false; hold.visible = false; scene.add(hold); item[name] = hold; }
  const lit = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.8, envMap: reflections, envMapIntensity: 0.15, color: "#d9d9d9" }), dress = (name, look) => item[name].traverse((o) => { if (o.isMesh && !o.material) o.material = look; });
  dress("Clipboard", lit(sheet.clipboard.map)); dress("Paper", lit(sheet.paper.map)); dress("Agenda", lit(sheet.agenda.map)); dress("Phone", new THREE.MeshBasicMaterial({ map: sheet.phone.map, toneMapped: false }));
  const ears = headset?.clone(true) ?? null; if (ears) { ears.traverse((o) => { if (o.morphTargetInfluences) o.morphTargetInfluences[0] = 0; }); ears.visible = false; scene.add(ears); }
  // what comes out of the megaphone
  const loud = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.085, 10, 32, 1.75).rotateZ(-0.875).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffb400", transparent: true, depthWrite: false, toneMapped: false })); m.visible = false; m.matrixAutoUpdate = false; scene.add(m); return m; });
  // what comes out of the phone
  const bubbles = [0, 1, 2].map((i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sheet.phone.bubble(i), transparent: true, depthWrite: false, toneMapped: false })); s.visible = false; s.renderOrder = 9; scene.add(s); return s; });

  let kind = null, next = null, out = 0, t = 0, idle = 9, shown = 0, wants = 0, written = 0, goal = 0, shout = 9, given = 9, level = 0, heard = 0, warm = 4, late = 0, strokes = 0;
  const now = { turn: 0, lean: 0, roll: 0, L: null, R: null, gaze: null }, eye = V(), p = V(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), body = new THREE.Matrix4(), size = V(), spot = V(), turn = new THREE.Quaternion();
  let side = "L"; const other = (s) => (s === "L" ? "R" : "L"), hand = { L: mascot.root.getObjectByName("Arm_L_Hand"), R: mascot.root.getObjectByName("Arm_R_Hand") }, e = new THREE.Euler();
  /** A pose worked out for one hand: the turns of the arm, and every thing seen from the hand that has it. */
  const ready = new Map(), work = (half, s) => {
    const key = JSON.stringify(half) + s; if (ready.has(key)) return ready.get(key); const [shape, lift, wrist, move] = half.arm, own = typeof shape === "string" ? armOf(shape, s, lift, wrist, move) : armTo(shape, s), back = handOf(own).invert(), flip = s === "L" ? -1 : 1;
    const things = Object.entries(half.things ?? {}).map(([name, { at: [x, y, z], turn: [a, b, c] }]) => { const rel = new THREE.Matrix4().compose(V(x * flip, y, z), new THREE.Quaternion().setFromEuler(e.set(a, b * flip, c * flip)), V(1, 1, 1)).premultiply(back), at = V(), t = new THREE.Quaternion(); rel.decompose(at, t, V()); return { name, at, turn: t }; });
    const done = { ...own, things, fingers: half.fingers }; ready.set(key, done); return done;
  };
  const hangs = { L: [], R: [] }, shapes = { L: Array.from({ length: 6 }, () => new THREE.Quaternion()), R: Array.from({ length: 6 }, () => new THREE.Quaternion()) }, nib = new THREE.Quaternion(), shoulder = { L: V(), R: V() };
  /** Brings an arm to between its two poses, with what it holds. k: 0 the first, 1 the second. */
  const arm = (s, first, second, k, close) => {
    hangs[s].length = 0; const a = first && work(first, s), b = second && work(second, s); if (!a && (!b || k < 0.02)) { now[s] = null; hands.drop(s); return; } const from = a ?? b, to = b ?? a;
    shapes[s].forEach((one, i) => one.slerpQuaternions(from.turns[i], to.turns[i], k)); hands.grip(s, 0); shoulder[s].lerpVectors(from.at, to.at, k); hands.shape(s, shapes[s], shoulder[s], mix(from.big, to.big, k)); now[s] = from.fingers.map((v, i) => mix(v, to.fingers[i], k) * close * (a ? 1 : k));
    from.things.forEach((x, i) => { const y = to.things[i] ?? x; hangs[s].push({ name: x.name, at: V().lerpVectors(x.at, y.at, k), turn: new THREE.Quaternion().slerpQuaternions(x.turn, y.turn, k) }); });
  };
  const drop = () => { hands.drop(); now.L = now.R = now.gaze = null; hangs.L.length = hangs.R.length = 0; };
  const writes = () => kind === "clipboard" || kind === "agenda";
  const things = {
    get pose() { return now; }, get gaze() { return out > 0.4 ? now.gaze : null; }, get kind() { return kind; }, get out() { return out; }, get on() { return out > 0 || Boolean(next); }, get ears() { return kind === "headset" ? out : 0; },
    /** He takes something out, or changes what he has for it. */
    take(what) { next = what; },
    put() { next = null; },
    /** He shouts into the megaphone. point: his other hand shows where to go. */
    shout(point = false) { shout = 0; wants = point ? 1 : 0; mascot.nudge({ squash: -1.2, z: 0.6 }); mascot.flickLeaf(V(0, 0.2, -1)); },
    /** He writes: something was typed. */
    write(much = 0.09) { idle = 0; goal = Math.min(goal + much, written + 0.6); wants = 0; },
    /** He turns what he has to you, or back to himself. */
    show(on) { wants = on ? 1 : 0; },
    /** All of it is written and ticked. code: with the code it can be found by. */
    done(code = false) { sheet.clipboard.draw(5, true, code); },
    give() { given = 0; mascot.nudge({ squash: -0.8, z: 0.8 }); },
    /** The day he writes in his agenda, and the time if one is picked: then he shows it to you. */
    day(d, time, words) { if (!sheet.agenda.draw(d, time, words)) return; idle = 0; written = 0; goal = time ? 2 : 1; wants = 0; late = time ? 1.15 : 0; },
    hear(v) { level = v; },
    get idle() { return idle; }, get state() { return { kind, out: +out.toFixed(2), shown: +shown.toFixed(2), written: +written.toFixed(2) }; }, poses: POSES,
    /** free: false when something else needs him; he drops it all at once then. trick: that something uses his right hand. */
    update(dt, free, trick = false) {
      if (!free) { next = null; if (!kind) return; out = Math.max(0, out - dt / 0.12); now.L = now.R = null; hangs.L.length = hangs.R.length = 0; hands.drop("L"); if (!trick) hands.drop("R"); if (out === 0) kind = null; return; }
      const want = next;
      if (kind !== want) { out = Math.max(0, out - dt / PUT); if (out === 0) { if (kind) drop(); kind = want; t = 0; shown = wants = late = 0; written = goal = 0; idle = given = shout = 9; level = heard = 0; Object.assign(now, { turn: 0, lean: 0, roll: 0, gaze: null }); if (kind) { side = kind === "megaphone" || writes() ? "L" : aside(); mascot.nudge({ squash: 0.8 }); if (kind === "clipboard") sheet.clipboard.draw(0); if (kind === "phone") sheet.phone.draw(0); if (kind === "agenda") { goal = 1; idle = 0; } } } }
      else if (kind) { out = Math.min(1, out + dt / TAKE); }
      if (!kind) return;
      t += dt; idle += dt; shout += dt; given += dt; heard += (clamp(level * 1.6) - heard) * (1 - Math.exp(-dt * 7)); level *= Math.exp(-dt * 5);
      if (kind === "phone") wants = t > 1.7 ? 1 : 0; if (late > 0 && out === 1 && (late -= dt) <= 0) { wants = 1; mascot.nudge({ squash: -0.8 }); } shown += (wants - shown) * (1 - Math.exp(-dt * 9)); if (shown > 0.995 && wants) shown = 1; if (shown < 0.005 && !wants) shown = 0;
      if (writes()) { if (written >= 4.98 && kind === "clipboard") { written -= 5; goal = Math.max(0, goal - 5); } const was = Math.floor(written * 12); written += (goal - written) * (1 - Math.exp(-dt * (kind === "agenda" ? 4 : 7))); if (Math.floor(written * 12) !== was && shown < 0.4) { if (kind === "clipboard") sheet.clipboard.draw(written); else sheet.agenda.write(written); } }
      if (kind === "phone") sheet.phone.draw(Math.min(3, Math.floor(t / 0.55)));
      if (kind === "headset") { hands.drop(); now.turn = 0.12 * Math.sin(t * 2.6) * heard; now.roll = 0.07 * Math.sin(t * 5.2) * heard; now.gaze = null; if (heard > 0.25 && Math.random() < dt * 5) mascot.nudge({ squash: -0.5 * heard }); return; }
      const k = soft(out), way = side === "L" ? -1 : 1, on = kind !== want ? 0 : 1, [a, b = a] = POSES[kind], pen = writes() && idle < 0.7 && shown < 0.05; if (!on) { hands.drop(); hangs.L.length = hangs.R.length = 0; now.L = now.R = null; } else { arm(side, a.hold, b.hold, shown, k); arm(other(side), a.free, b.free, shown, k); }
      // while he writes his hand runs along the line in short strokes and turns at the wrist; a shout pushes the megaphone forward
      strokes += ((pen ? 1 : 0) - strokes) * (1 - Math.exp(-dt * 12)); if (strokes > 0.01 && writes() && on) { const s = other(side), line = written % 1, w = s === "L" ? -1 : 1, side2 = ((0.14 - 0.28 * line) + 0.1 * Math.sin(t * 15)) * strokes; shapes[s][0].premultiply(nib.setFromEuler(e.set(0.6 * side2 - 0.1 * strokes, side2 * w, 0))); shapes[s].at(-1).multiply(nib.setFromEuler(e.set(0.04 * Math.sin(t * 15 + 0.9) * strokes, 0, 0.18 * Math.sin(t * 15 + 0.4) * w * strokes))); }
      if (kind === "megaphone") { const kick = Math.exp(-7 * shout) * Math.sin(Math.min(1, shout * 6) * Math.PI); shapes[side][0].premultiply(nib.setFromEuler(e.set(-0.12 * kick, 0, 0))); now.lean = 0.06 * kick; } else now.lean = mix(a.lean, b.lean, shown) * k;
      now.turn = mix(a.turn, b.turn, shown) * way * k; now.gaze = kind === "megaphone" ? eye.set(3, 0.35, 1.6) : writes() ? (shown > 0.4 || idle > 0.7 ? null : eye.set(0.05 * way, -0.5, 1.1)) : kind === "phone" && shown < 0.5 ? eye.set(-0.3 * way, 0.1, 1.2) : null;
    },
    /** Call it once he is where he will be drawn. */
    dress(dt) {
      if (warm > 0) { warm--; const seen = [...Object.values(item), ...loud, ...bubbles, ...(ears ? [ears] : [])]; for (const o of seen) { o.visible = warm > 0; if (o.isSprite) o.scale.setScalar(0.001); else o.matrix.makeScale(0.001, 0.001, 0.001).setPosition(0, 0.5, 0); } return; }
      for (const o of Object.values(item)) o.visible = false; if (ears) ears.visible = false; for (const o of [...loud, ...bubbles]) o.visible = false; if (!kind) return;
      mascot.root.updateMatrixWorld(true); mascot.trunk(body); const way = side === "L" ? 1 : -1; body.decompose(p, q, size); const all = size.x;
      for (const s of ["L", "R"]) for (const { name, at, turn: stands } of hangs[s]) {
        const o = item[name]; let big = spring((out * TAKE - 0.12) * 2.6) * all * (BIGGER[name] ?? 1); if (big < 0.01) continue; hand[s].matrixWorld.decompose(spot, turn, size); const wide = size.x; spot.add(p.copy(at).multiplyScalar((wide * big) / all).applyQuaternion(turn)); turn.multiply(stands);
        if (name === "Paper" && given < 0.9) { const f = soft(part(given, 0.1, 0.55)); if (given < 0.55) { spot.x += (side === "L" ? 1.1 : 2.4) * f; spot.y += 0.35 * Math.sin(Math.PI * f); big *= 1 - 0.85 * f; } else big *= spring((given - 0.55) * 1.6); if (big < 0.01) continue; }
        o.matrix.compose(spot, turn, size.setScalar(big)); o.visible = true; o.updateMatrixWorld(true);
      }
      if (kind === "headset" && ears) { ears.visible = out > 0.05; const down = soft(part(out, 0, 0.9)); ears.matrix.makeTranslation(0, 0.6 * (1 - down), 0).premultiply(body); ears.updateMatrixWorld(true); }
      if (kind === "megaphone" && shout < 0.75) loud.forEach((o, i) => { const a = part(shout, i * 0.09, 0.42 + i * 0.09); if (a <= 0 || a >= 1) return; const r = mix(0.09, 0.27, a); o.visible = true; o.material.opacity = Math.min(1, (1 - a) * 1.8); o.matrix.copy(item.Megaphone.matrix).multiply(m.makeTranslation(0, 0.115, 0.16 + 0.42 * a)).multiply(m.makeScale(r, r, r)); });
      if (kind === "phone") bubbles.forEach((s, i) => { const a = part(t, 0.75 + i * 0.45, 1.95 + i * 0.45); if (a <= 0 || a >= 1 || out < 1) return; s.visible = true; hands.palm(side, s.position); s.position.x += all * way * (0.12 - 0.13 * i + 0.05 * Math.sin(a * 5 + i)); s.position.y += all * (0.24 + 0.62 * soft(a)); s.position.z += 0.1; s.scale.set(0.24, 0.18, 1).multiplyScalar(all * spring(a * 1.2)); s.material.opacity = Math.min(1, (1 - a) * 4); });
    },
  };
  return things;
}
