import * as THREE from "three";
import { armOf, handOf } from "../../src/arms.js";
import { V, clamp } from "./kit.js";

// The arm of the little ones is the big Manguibot's own: the same mesh, joints and three closing shapes, as much smaller as they are. It bends in one curve and keeps its length.
const NAMES = ["Arm_R", "Arm_R_Mid", "Arm_R_Low", "Arm_R_Fore", "Arm_R_Wrist", "Arm_R_Hand", "Fingers_R", "Thumb_R"], UP = V(0, 1, 0), WAYS = { L: 1, R: -1 };
/** SIZE: how much smaller, one body beside the other. MORE: how much an arm may grow for a moment; the big one's own states make his up to 1.2. */
export const SIZE = 0.837 / 0.95, MORE = 1.08;
/** How his right arm hangs while he waits: his wrist seen from his shoulder, where his fingers point, the side his thumb is on, and how the arm leaves his shoulder. */
const HANGS = [[-0.107, -0.249, 0.003], [0.052, -0.999, 0.011], [0.403, 0.031, 0.915], [-0.532, -0.847, 0.01]];
/** The places in his hand, from his wrist: [along his fingers, towards his thumb, out of his palm]. FIST: the middle of what his closed hand is around. CROOK: a pencil, between his fingers and his thumb. FLAT: a sheet, between his fingers behind it and his thumb in front. TIP: the end of his fingers. */
export const SPOTS = { fist: [0.05, 0, 0.012], pen: [0.032, 0.074, 0], flat: [0.05, 0.02, 0.036], open: [0.078, 0, 0.012] };
/** How far his hand is closed in each hold: [curl, tuck, grip], the shapes of his own file. */
export const CLOSED = { rest: [0, 0, 0], open: [0, 0, 0], fist: [1, 1, 0], pen: [0, 0, 1], flat: [0, 1, 0] };

export function createArms(model) {
  const right = model.getObjectByName("Arm").geometry, bones = NAMES.map((n) => model.getObjectByName(n)), links = bones.slice(1, 6).map((o) => o.position.length()), LONG = links.reduce((s, v) => s + v);
  const flip = (a, k = [-1, 1, 1]) => { const out = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) for (let c = 0; c < 3; c++) out[i * 3 + c] = a.getComponent(i, c) * k[c]; return new THREE.BufferAttribute(out, 3); };
  const left = (() => { const g = new THREE.BufferGeometry(), index = right.index.clone(), { position, normal, color, skinIndex, skinWeight } = right.attributes; for (let i = 0; i < index.count; i += 3) { const a = index.getX(i); index.setX(i, index.getX(i + 1)); index.setX(i + 1, a); } g.setIndex(index).setAttribute("position", flip(position)).setAttribute("normal", flip(normal)).setAttribute("color", flip(color, [1, 1, 1])).setAttribute("skinIndex", skinIndex).setAttribute("skinWeight", skinWeight); for (const [k, list] of Object.entries(right.morphAttributes)) g.morphAttributes[k] = list.map((a) => flip(a)); g.morphTargetsRelative = true; return g; })();
  const turned = (q, k) => (k > 0 ? new THREE.Quaternion(q.x, -q.y, -q.z, q.w) : q.clone()), sides = {};
  for (const [s, k] of Object.entries(WAYS)) {
    const own = bones.map((o) => ({ at: o.position.clone().multiply(V(-k, 1, 1)), turn: turned(o.quaternion, k) })), whole = []; own.forEach(({ at, turn }, i) => { const m = new THREE.Matrix4().compose(at, turn, V(1, 1, 1)); whole.push(i ? whole[i > 5 ? 5 : i - 1].clone().multiply(m) : m); });
    const thumb = own[7].at.clone().add(V(0, 0.07, 0).applyQuaternion(own[7].turn)).setY(0).normalize(), frame = (m) => { const q = new THREE.Quaternion().setFromRotationMatrix(m); return { along: UP.clone().applyQuaternion(q), thumb: thumb.clone().applyQuaternion(q) }; }, waves = armOf("up", s), high = handOf(waves);
    sides[s] = { k, inverses: whole.map((m) => m.clone().invert()), tips: own.slice(6), basis: new THREE.Matrix4().makeBasis(thumb, UP, thumb.clone().cross(UP)).transpose(), start: V(...HANGS[3]).multiply(V(-k, 1, 1)), rest: { at: V(...HANGS[0]).multiply(V(-k, 1, 1)).multiplyScalar(SIZE), along: V(...HANGS[1]).multiply(V(-k, 1, 1)), thumb: V(...HANGS[2]).multiply(V(-k, 1, 1)) }, wave: { at: V().setFromMatrixPosition(high).sub(waves.at).multiplyScalar(SIZE / waves.big), ...frame(new THREE.Matrix4().extractRotation(high)) } };
  }
  const pts = Array.from({ length: 6 }, () => V()), c1 = V(), c2 = V(), way = V(), up = V(), third = V(), m = new THREE.Matrix4(), STEPS = 14, line = Array.from({ length: STEPS + 1 }, () => V());
  const curve = (a, b, first, last, h) => { c1.copy(a).addScaledVector(first, h); c2.copy(b).addScaledVector(last, -h); let long = 0; for (let i = 0; i <= STEPS; i++) { const u = i / STEPS, v = 1 - u; line[i].copy(a).multiplyScalar(v * v * v).addScaledVector(c1, 3 * v * v * u).addScaledVector(c2, 3 * v * u * u).addScaledVector(b, u * u * u); if (i) long += line[i].distanceTo(line[i - 1]); } return long; };
  return {
    LONG: LONG * SIZE, sides,
    /** Which way his palm looks. */
    palm: (s, along, thumb, out) => (s === "R" ? out.crossVectors(thumb, along) : out.crossVectors(along, thumb)),
    /** The side his thumb is on, for a palm that looks there. */
    thumb: (s, along, palm, out) => (s === "R" ? out.crossVectors(along, palm) : out.crossVectors(palm, along)),
    /** One more arm, on his body. */
    make(s, skin, him) {
      const side = sides[s], list = NAMES.map(() => new THREE.Bone()), mesh = new THREE.SkinnedMesh(s === "R" ? right : left, skin); mesh.frustumCulled = false; mesh.morphTargetInfluences = [0, 0, 0]; him.add(...list.slice(0, 6), mesh); list[5].add(list[6], list[7]); side.tips.forEach(({ at, turn }, i) => { list[6 + i].position.copy(at); list[6 + i].quaternion.copy(turn); }); him.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(list, side.inverses), new THREE.Matrix4());
      return {
        mesh, bones: list,
        /** from: his shoulder. to: his wrist, along: where his fingers point, thumb: the side his thumb is on. first: how the arm leaves his body. clear(p): keeps a point out of him. Gives back how far his hand is from where it should be. */
        set(from, to, along, thumb, first, clear) {
          const far = from.distanceTo(to), full = LONG * SIZE, more = clamp(far / (full * 0.992), 1, MORE), all = full * more, end = pts[5].copy(to); if (far > all * 0.996) end.sub(from).multiplyScalar((all * 0.996) / far).add(from);
          let lo = 0, hi = all * 1.6; for (let n = 0; n < 11; n++) { const h = (lo + hi) / 2; if (curve(from, end, first, along, h) < all) lo = h; else hi = h; } curve(from, end, first, along, lo);
          pts[0].copy(from); let gone = 0, i = 1, goal = 0; for (let n = 0; n < 4; n++) { goal += links[n] * SIZE * more; while (i < STEPS && gone + line[i].distanceTo(line[i - 1]) < goal) { gone += line[i].distanceTo(line[i - 1]); i++; } pts[n + 1].lerpVectors(line[i - 1], line[i], clamp((goal - gone) / (line[i].distanceTo(line[i - 1]) || 1))); }
          for (let lap = 0; lap < 9; lap++) { if (lap < 6) for (let n = 1; n < 5; n++) { pts[n].lerp(c1.addVectors(pts[n - 1], n === 4 ? c2.copy(pts[5]).addScaledVector(along, -links[4] * SIZE * more) : pts[n + 1]).multiplyScalar(0.5), n === 4 ? 0 : 0.3); clear(pts[n], 0.05 - 0.013 * (5 - n)); } for (let n = 4; n > 0; n--) pts[n].sub(pts[n + 1]).setLength(links[n] * SIZE * more).add(pts[n + 1]); for (let n = 1; n < 5; n++) pts[n].sub(pts[n - 1]).setLength(links[n - 1] * SIZE * more).add(pts[n - 1]); }
          up.copy(thumb); for (let n = 5; n >= 0; n--) { if (n === 5) way.copy(along); else way.subVectors(pts[n + 1], pts[n]).normalize(); up.addScaledVector(way, -up.dot(way)).normalize(); const o = list[n]; o.position.copy(pts[n]); o.quaternion.setFromRotationMatrix(m.makeBasis(up, way, third.crossVectors(up, way)).multiply(side.basis)); o.scale.setScalar(SIZE * more); }
          return end.distanceTo(to);
        },
        close(shape, k = 1) { const now = mesh.morphTargetInfluences; for (let n = 0; n < 3; n++) now[n] += (shape[n] - now[n]) * k; },
      };
    },
  };
}
