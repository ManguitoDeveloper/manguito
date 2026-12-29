import * as THREE from "three";

// The headset waits on its stand. When he reaches the desk he turns to it, takes it by the pads with both hands, brings it up in front of his face
// while it opens, lowers it, settles it with his hands still on it, and starts to type. When he leaves he puts it back.
// The order comes from a video of a person doing it, the pace is a little quicker. One clock runs all of it, forwards and backwards.
const clamp = (v) => Math.min(1, Math.max(0, v)), part = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => x * x * (3 - 2 * x), mix = (a, b, k) => a + (b - a) * k;
// in seconds. BACK: how much faster he takes it off
const LOOK = [0, 0.3], REACH = [0.02, 0.42], LIFT = [0.42, 0.98], OPEN = [0.48, 0.9], DOWN = [0.86, 1.52], SHUT = [1.5, 1.62], FIT = [1.58, 2.1], KEYS = [2.1, 2.4], END = KEYS[1], BACK = 1.8;
const WIDE = -0.3, SIDE = 1.0, START = { L: new THREE.Vector3(0.45, 0.5, 0.45), R: new THREE.Vector3(-0.4, 0.5, 0.5) }, NOD = 1.05, THICK = 0.06; // THICK: his palms stay on the outside of the pads while he brings it down. WIDE: opened further than it is worn. SIDE: how far he turns to the stand. NOD: how far the band leans forward as it passes his face
const FRONT = new THREE.Vector3(0.08, 0.06, 0.6), OVER = new THREE.Vector3(0, 0.25, 0.08), BY = 0.3; // BY: how far he moves over to the stand, so his arms stay short
// OVER and FRONT: on its way up it passes in front of his face, then he holds it above his leaf

export function createHeadset({ desk, scene, mascot }) {
  const part3 = (n) => desk.getObjectByName(n), thing = part3("Headset"), rest = part3("Headset_Rest"), at = (n) => part3(n).position.clone(), TOP = at("Grip_Top"), PAD = { L: at("Grip_L"), R: at("Grip_R") };
  const shapes = []; thing.traverse((o) => { if (o.morphTargetInfluences) shapes.push(o.morphTargetInfluences); });
  rest.updateMatrix(); const stand = rest.matrix.clone(), place = desk; scene.add(thing); thing.matrixAutoUpdate = false;
  const A = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() }, B = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() };
  const m = new THREE.Matrix4(), body = new THREE.Matrix4(), over = new THREE.Matrix4(), hand = new THREE.Vector3(), seen = new THREE.Vector3(), front = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let t = 0, shut = 1, pleased = false; const aside = new THREE.Vector3();
  const turn = () => SIDE * soft(part(t, ...LOOK)) * (1 - soft(part(t, LIFT[0] + 0.05, LIFT[1])));
  const shift = () => BY * soft(part(t, ...LOOK)) * (1 - soft(part(t, LIFT[0] + 0.05, LIFT[1])));
  const between = (from, to, k, by = null) => {
    from.decompose(A.p, A.q, A.s); to.decompose(B.p, B.q, B.s);
    if (by) A.p.multiplyScalar((1 - k) ** 2).addScaledVector(by, 2 * k * (1 - k)).addScaledVector(B.p, k * k); else A.p.lerp(B.p, k); // by: a point that pulls the way towards it
    return m.compose(A.p, A.q.slerp(B.q, k), A.s.lerp(B.s, k));
  };
  /** Tips it forward (x) and sideways (z) around the middle of its pads, the way hands do. */
  const middle = new THREE.Vector3(0, PAD.L.y, PAD.L.z), tip = new THREE.Matrix4(), step = new THREE.Matrix4(), angle = new THREE.Euler();
  const tilt = (x, z = 0, up = 0) => tip.makeTranslation(middle.x, middle.y + up, middle.z).multiply(step.makeRotationFromEuler(angle.set(x, 0, z))).multiply(step.makeTranslation(-middle.x, -middle.y, -middle.z));
  /** Puts it where it belongs right now. Call it once he is where he will be drawn. */
  const settle = () => {
    mascot.trunk(body); place.updateWorldMatrix(true, false); const home = thing.matrix.multiplyMatrices(place.matrixWorld, stand);
    if (t > LIFT[0]) {
      const fit = part(t, ...FIT), way = fit * Math.PI * 4, much = Math.sin(Math.PI * fit), rise = part(t, ...LIFT), down = soft(part(t, ...DOWN)); over.makeTranslation(OVER.x, OVER.y, OVER.z).premultiply(body);
      over.copy(between(over, body, down)); thing.matrix.copy(rise < 1 ? between(home, over, soft(rise), front.copy(FRONT).applyMatrix4(body)) : over); // it starts down before it is all the way up, so it never hangs there
      // it leans forward past his face, comes upright over his leaf, and he settles it with a little nod and a little to each side
      thing.matrix.multiply(tilt(NOD * Math.sin(Math.PI * Math.min(1, rise * 1.02)) ** 1.2 + 0.24 * soft(part(rise, 0.6, 1)) * (1 - down) + 0.05 * much * Math.sin(way * 0.5), 0.035 * much * Math.sin(way), 0.012 * much * Math.sin(way)));
    }
    shut = t < SHUT[0] ? mix(1, WIDE, soft(part(t, ...OPEN))) : WIDE * (1 - soft(part(t, ...SHUT))); for (const s of shapes) s[0] = shut;
    thing.updateMatrixWorld(true);
  };
  /** Where a hand holds its pad. Everything turns by the same angle after his arms are in place, so that is taken off here. */
  const pad = (side, yaw, way) => hand.copy(PAD[side]).setX(PAD[side].x * (1 - 0.316 * shut) + (side === "L" ? THICK : -THICK) * soft(part(t, 0.85, 1.05)) * (1 - soft(part(t, ...SHUT)))).applyMatrix4(thing.matrix).sub(aside.set(shift(), 0, 0).applyAxisAngle(UP, way)).applyAxisAngle(UP, -turn() - yaw);
  return {
    settle,
    /** How far he is turned to the stand. */
    get turn() { return turn(); }, get shift() { return shift(); },
    get busy() { return t > 0 && t < END; }, set visible(v) { thing.visible = v; },
    /** on: he is at the desk, or about to be. near: 1 there, 0 where the headset has to be back on its stand, however fast he leaves. */
    update(dt, on, near) {
      t = Math.min(END * near, Math.max(0, t + dt * (on ? 1 : -BACK)));
      if (on && t > FIT[0] && !pleased) { pleased = true; mascot.nudge({ squash: -0.5 }); mascot.flickLeaf(front.set(0.6, 0.5, -1.6)); if (mascot.state === "neutral") { mascot.play("happy"); setTimeout(() => { if (mascot.state === "happy") mascot.play("neutral"); }, 1700); } }
      if (t < DOWN[0]) pleased = false;
    },
    /** For when nobody saw it happen. */
    jump(worn) { t = worn ? END : 0; pleased = worn; },
    /** Where his hands are while he handles it. keys: where each one goes to type. yaw: how far the page has him turned. way: how far the desk is turned. */
    hold(hands, keys, yaw, way) {
      if (t < REACH[0]) return false;
      const typing = soft(part(t, ...KEYS)), out = 1 - soft(part(t, ...REACH));
      for (const side of ["L", "R"]) { pad(side, yaw, way); if (out) hand.lerp(START[side], out); if (typing) { hand.lerp(keys[side], typing); hand.x += (side === "L" ? 0.12 : -0.12) * Math.sin(Math.PI * typing); } hands.hold(side, hand); }
      return true;
    },
    /** What he looks at: the headset until it is over him, then you. */
    get gaze() { return t > 0 && t < LIFT[1] ? seen.set(0, TOP.y * 0.75, 0).applyMatrix4(thing.matrix).setZ(Math.max(0.9, seen.z)) : null; },
  };
}
