import * as THREE from "three";

// The arms of his own states, as they are in the mascot's file: one turn for each of the six joints of the right arm, where its shoulder is and how big the arm is. The left one is the same in a mirror.
const ARMS = {
  up: [[[-0.3583, 0.6661, 0.3695, 0.5399], [0.0713, 0.0006, 0.0101, 0.9974], [0.082, 0.0062, 0.0128, 0.9946], [0.0439, 0.0036, 0.0082, 0.999], [0.0188, 0.0018, 0.0038, 0.9998], [0.011, 0.0009, 0.0026, 0.9999]], [-0.331, 0.21, 0.012], 1.02], // wave
  fist: [[[-0.6508, 0.6323, 0.3834, 0.1723], [0.0061, 0, 0.083, 0.9965], [-0.0126, 0.0015, 0.1137, 0.9895], [-0.0637, -0.0052, 0.1417, 0.9878], [-0.1162, -0.0111, 0.1211, 0.9858], [-0.0999, -0.0083, 0.0885, 0.991]], [-0.335, 0.19, 0.035], 1.05], // thumbsup
  high: [[[-0.0323, 0.1954, 0.4088, 0.8909], [0.0406, 0.1332, -0.0698, 0.9878], [0.0685, 0.1367, -0.066, 0.9858], [0.0534, 0.1372, -0.0268, 0.9887], [0.0417, 0.1371, -0.0077, 0.9896], [0.0274, 0.1356, 0.0027, 0.9904]], [-0.326, 0.278, 0.011], 1.096], // rock
  chin: [[[0.1737, -0.624, -0.7178, 0.2553], [-0.0258, -0.0002, 0.0876, 0.9958], [-0.0341, -0.0021, 0.1242, 0.9917], [-0.0351, -0.0029, 0.1509, 0.9879], [-0.0329, -0.0032, 0.1366, 0.9901], [-0.0241, -0.002, 0.1002, 0.9947]], [-0.307, 0.12, 0.207], 1.05], // thinking
  fold: [[[0.0654, 0.5349, 0.8423, 0.0127], [-0.0068, -0.0001, 0.1084, 0.9941], [-0.0056, 0.0011, 0.1377, 0.9905], [0.0017, 0.0001, 0.1167, 0.9932], [-0.0046, -0.0004, 0.1122, 0.9937], [-0.005, -0.0004, 0.0836, 0.9965]], [-0.304, 0.205, 0.205], 1.05], // loading
  tray: [[[0.8837, -0.4555, -0.0154, 0.1062], [-0.1279, -0.001, -0.07, 0.9893], [-0.4204, -0.0257, 0.1787, 0.8895], [-0.1595, -0.0131, 0.2715, 0.949], [0, 0, 0, 1], [0, 0, 0, 1]], [-0.353, 0.24, 0.025], 1.16], // sixseven
  face: [[[0.056, 0.241, 0.5412, 0.8037], [0.1279, 0.001, -0.0189, 0.9916], [0.2153, 0.0154, -0.0602, 0.9739], [0.5432, 0.0445, -0.2261, 0.8074], [0.0826, 0.0079, 0.0143, 0.9965], [-0.0125, -0.001, 0.0465, 0.9988]], [-0.325, 0.378, 0.12], 1.169], // salute
};
const BONES = [0, 0.058, 0.058, 0.055, 0.053, 0.052], e = new THREE.Euler(), q = new THREE.Quaternion();
/** side: "L" or "R". lift: turns the whole arm at his shoulder [x, y, z]. wrist: turns his hand on top of the arm. move: slides the shoulder. */
export const armOf = (name, side = "R", lift = [0, 0, 0], wrist = [0, 0, 0], move = [0, 0, 0]) => {
  const [list, from, big] = ARMS[name], turns = list.map((v) => new THREE.Quaternion(...v)), at = new THREE.Vector3(...from).add(new THREE.Vector3(...move)); turns[0].premultiply(q.setFromEuler(e.set(...lift))); turns[5].multiply(q.setFromEuler(e.set(...wrist)));
  if (side === "L") { at.x *= -1; turns.forEach((v) => v.set(v.x, -v.y, -v.z, v.w)); } return { turns, at, big };
};
/** Where his hand is with that arm, seen from what the arm hangs on. */
export const handOf = ({ turns, at, big }) => {
  const m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), out = new THREE.Matrix4().compose(at, turns[0], new THREE.Vector3(big, big, big));
  for (let i = 1; i < 6; i++) out.multiply(m.compose(new THREE.Vector3(0, BONES[i], 0), turns[i], one)); return out;
};

const SEGMENTS = BONES.slice(1), TIP = new THREE.Vector3(-0.394, 0, 0.919), OWN = new THREE.Matrix4().makeBasis(TIP, new THREE.Vector3(0, 1, 0), TIP.clone().cross(new THREE.Vector3(0, 1, 0))).transpose(); // TIP: the side of his hand his thumb is on
/** An arm that brings his hand to an exact place, in one smooth curve. at: his wrist. along: where his fingers point. thumb: the side his thumb is on. elbow: where the arm bends to. from: his shoulder. */
export const armTo = ({ at, along, thumb, elbow, from, big = 1.1 }, side = "R") => {
  const v = (a) => new THREE.Vector3(...a), a = v(from), z = v(at), way = v(along).normalize(), long = SEGMENTS.map((l) => l * big), all = long.reduce((s, l) => s + l), turns = [], pts = [a], mid = new THREE.Vector3(), out = v(elbow).normalize();
  let done = 0; for (const l of long) { done += l; const k = done / all; pts.push(a.clone().lerp(z, k).addScaledVector(out, 4 * k * (1 - k) * 0.1)); }
  for (let n = 0; n < 500; n++) {
    for (let i = 1; i < 5; i++) pts[i].lerp(mid.addVectors(pts[i - 1], pts[i + 1]).multiplyScalar(0.5), 0.12).addScaledVector(out, 0.002);
    pts[4].lerp(mid.copy(z).addScaledVector(way, -long[4]), 0.35); pts[5].copy(z);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 5; i++) { mid.subVectors(pts[i + 1], pts[i]); const off = (mid.length() - long[i]) / mid.length(), first = i === 0 ? 0 : i === 4 ? 1 : 0.5; if (first) pts[i].addScaledVector(mid, off * first); if (first < 1) pts[i + 1].addScaledVector(mid, -off * (1 - first)); }
  }
  const ways = pts.slice(1).map((p, i) => p.clone().sub(pts[i]).normalize()).concat([way]), m = new THREE.Matrix4(), up = v(thumb), whole = [];
  for (let i = 5; i >= 0; i--) { up.addScaledVector(ways[i], -up.dot(ways[i])).normalize(); whole[i] = new THREE.Quaternion().setFromRotationMatrix(m.makeBasis(up, ways[i], mid.crossVectors(up, ways[i])).multiply(OWN)); }
  whole.forEach((w, i) => turns.push(i ? whole[i - 1].clone().invert().multiply(w) : w.clone()));
  if (side === "L") { a.x *= -1; turns.forEach((t) => t.set(t.x, -t.y, -t.z, t.w)); } return { turns, at: a, big, short: pts[4].distanceTo(pts[5]) / long[4] };
};
