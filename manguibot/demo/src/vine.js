import * as THREE from "three";

// speed: wobbles per second, settle: 0 swings forever, 1 no swing, limit: most it may bend (radians), wind: breeze push
const BONES = [
  { name: "Stem_Base", length: 0.11, speed: 2.6, settle: 0.3, limit: 0.16, wind: 0.5 },
  { name: "Stem_Tip", length: 0.11, speed: 2.3, settle: 0.26, limit: 0.24, wind: 0.8 },
  { name: "Leaf_Base", length: 0.1, speed: 1.7, settle: 0.28, limit: 0.34, wind: 0.8 },
  { name: "Leaf_Mid", length: 0.1, speed: 2.0, settle: 0.26, limit: 0.2, wind: 0.9 },
  { name: "Leaf_Tip", length: 0.1, speed: 2.2, settle: 0.24, limit: 0.24, wind: 1.1 },
];
const STEP = 1 / 120;
// How much of the body's movement the tips feel: 1 is a loose whip, 0 is glued on.
const TRAIL = 0.3;
// How long the pulled leaf can get, and where along it (from its base) it can be held.
const LONGEST = 2.1, HOLD = [0.14, 0.3];

/** Stem and leaf trail behind whatever the body does, then wobble to rest. */
export function createVine(root) {
  const chain = BONES.map((o) => {
    const k = (2 * Math.PI * o.speed) ** 2;
    return { ...o, bone: root.getObjectByName(o.name), k, drag: 2 * o.settle * Math.sqrt(k), animated: new THREE.Quaternion(),
      tip: new THREE.Vector3(), speedNow: new THREE.Vector3(), target: new THREE.Vector3(), last: null };
  });
  const head = new THREE.Vector3(), dir = new THREE.Vector3(), now = new THREE.Vector3(), aim = new THREE.Vector3(), force = new THREE.Vector3(), breeze = new THREE.Vector3(), shift = new THREE.Vector3();
  const turn = new THREE.Quaternion(), parent = new THREE.Quaternion(), twist = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), none = new THREE.Quaternion();
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let time = 0;
  const leaf = chain[2].bone, held = { on: false, at: 0.22, target: new THREE.Vector3(), weight: 0, speed: 0, scale: null, strain: 0, reach: 1, twist: 0, from: null }, spot = new THREE.Vector3(), flat = new THREE.Vector3(0, 0, 1), side = new THREE.Vector3();
  // the thin side of the leaf, so a pulled leaf can turn its broad side to whoever looks
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isSkinnedMesh || !o.name.includes("Leaf")) return;
    const box = new THREE.Box3(); for (let i = 0; i < o.geometry.attributes.position.count; i += 3) box.expandByPoint(leaf.worldToLocal(o.localToWorld(o.getVertexPosition(i, spot))));
    box.getSize(spot); flat.set(spot.x < spot.z ? 1 : 0, 0, spot.x < spot.z ? 0 : 1);
  });

  const windAt = (t, lag) => {
    const gust = 0.45 + 0.55 * Math.max(0, Math.sin(t * 0.53) * Math.sin(t * 0.31 + 1)) ** 2 * 2;
    return breeze.set(Math.sin(t * 1.9 - lag) + 0.5 * Math.sin(t * 3.7 - lag * 1.6), 0.35 * Math.sin(t * 2.6 - lag), 0.7 * Math.sin(t * 1.4 - lag + 2)).multiplyScalar(still ? 0 : gust);
  };

  const stretchLeaf = (dt) => {
    const steps = Math.max(1, Math.round(dt / STEP)), h = dt / steps;
    for (let s = 0; s < steps && dt > 0; s++) {
      if (held.on) { held.weight += (1 - held.weight) * (1 - Math.exp(-h * 26)); held.speed = 0; } else { held.speed += (-held.weight * 900 - held.speed * 11) * h; held.weight += held.speed * h; }
    }
    held.strain = 0;
    if (!held.on && Math.abs(held.weight) + Math.abs(held.speed) * 0.03 < 0.004) { held.weight = held.speed = 0; return; }
    head.setFromMatrixPosition(leaf.matrixWorld);
    leaf.localToWorld(spot.set(0, held.at, 0)).sub(head); aim.subVectors(held.target, head);
    const rest = spot.length(), far = aim.length() / rest, most = LONGEST * held.reach, long = far <= 1 ? Math.max(far, 0.8) : 1 + (most - 1) * Math.tanh((far - 1) / (most - 1));
    if (held.on) held.strain = THREE.MathUtils.clamp((far / held.reach - 1) / 0.8, 0, 1);
    spot.normalize(); aim.normalize();
    const back = held.weight < 0 ? held.weight * 0.3 : held.weight, angle = spot.angleTo(aim), by = Math.max(0.75, 1 + (long - 1) * back); // back: let go, it swings a little past its place, never behind him
    if (angle > 1e-4) {
      turn.setFromAxisAngle(now.crossVectors(spot, aim).normalize(), angle * back);
      leaf.parent.matrixWorld.decompose(head, parent, now);
      leaf.quaternion.premultiply(turn.premultiply(parent.clone().invert()).multiply(parent)).normalize();
    }
    if (held.from) {
      leaf.updateWorldMatrix(false, false); head.setFromMatrixPosition(leaf.matrixWorld);
      dir.set(0, 1, 0).transformDirection(leaf.matrixWorld); side.copy(flat).transformDirection(leaf.matrixWorld);
      aim.subVectors(held.from, head).addScaledVector(dir, -aim.dot(dir)); // seen along the leaf
      const off = Math.atan2(now.crossVectors(side, aim).dot(dir), side.dot(aim)) - held.twist;
      if (held.on) held.twist += (off - Math.PI * Math.round(off / Math.PI)) * (1 - Math.exp(-dt * 16)); // both faces are the same, so it takes the shorter way
      leaf.quaternion.multiply(twist.setFromAxisAngle(up, held.twist * THREE.MathUtils.clamp(held.weight, 0, 1)));
    }
    held.scale = leaf.scale.clone();
    leaf.scale.multiply(now.set(1 / Math.sqrt(by), by, 1 / Math.sqrt(by)));
    leaf.updateWorldMatrix(false, true);
  };

  return {
    /** Hold the leaf at a point in the scene; it stretches after it. from: who looks at it; reach: how much longer than usual it may get. */
    hold(point, from = null, reach = 1) {
      held.from = from; held.reach = reach;
      if (!held.on) { held.on = true; held.twist = 0; held.at = THREE.MathUtils.clamp(leaf.worldToLocal(spot.copy(point)).y, ...HOLD); }
      held.target.copy(point);
    },
    /** Let the leaf snap back. */
    letGo() { held.on = false; },
    /** 0 relaxed, 1 pulled as far as it hurts. */
    get strain() { return held.strain; },
    /** 0 the leaf is free, 1 somebody holds it. */
    get grip() { return Math.max(held.weight, 0); },
    leafPoint(out, along = 0.2) { return leaf.localToWorld(out.set(0, along, 0)); },
    /** Call before the animation mixer, so it never sees the added wobble. */
    /** A sudden push, in world space: a gust, a flick, a poke. */
    push(v) { chain.forEach((b, i) => { b.speedNow.addScaledVector(v, 0.45 + i * 0.14); }); },
    release() { for (const b of chain) if (b.last) b.bone.quaternion.copy(b.animated); if (held.scale) { leaf.scale.copy(held.scale); held.scale = null; } },
    /** loose: 1 swings freely, 0 stays exactly where the animation puts it. */
    update(dt, loose = 1) {
      root.updateMatrixWorld(true);
      const steps = Math.max(1, Math.round(dt / STEP)), h = dt / steps;
      chain.forEach((b, i) => {
        b.animated.copy(b.bone.quaternion);
        b.bone.updateWorldMatrix(false, false);
        head.setFromMatrixPosition(b.bone.matrixWorld);
        dir.set(0, 1, 0).transformDirection(b.bone.matrixWorld);
        b.target.copy(head).addScaledVector(dir, b.length);
        if (!b.last) { b.last = b.target.clone(); b.tip.copy(b.target); }
        shift.subVectors(b.target, b.last);
        for (let s = 1; s <= steps && dt > 0; s++) {
          aim.lerpVectors(b.last, b.target, s / steps);
          b.tip.addScaledVector(shift, (1 - TRAIL) / steps);
          force.subVectors(aim, b.tip).multiplyScalar(b.k).addScaledVector(b.speedNow, -b.drag);
          force.addScaledVector(windAt(time + s * h, i * 0.55), b.wind * 1.1);
          b.speedNow.addScaledVector(force, h);
          b.tip.addScaledVector(b.speedNow, h);
        }
        b.last.copy(b.target);
        now.subVectors(b.tip, head).normalize();
        const angle = dir.angleTo(now);
        if (angle < 1e-5) return;
        turn.setFromUnitVectors(dir, now);
        turn.slerpQuaternions(none, turn.clone(), (loose * b.limit * Math.tanh(angle / b.limit)) / angle);
        b.bone.parent.matrixWorld.decompose(head, parent, now);
        b.bone.quaternion.premultiply(turn.premultiply(parent.clone().invert()).multiply(parent));
        if (b.name === "Leaf_Base") b.bone.quaternion.multiply(twist.setFromAxisAngle(up, loose * (windAt(time, 1.2).z * 0.09 + THREE.MathUtils.clamp(b.speedNow.x * 0.35, -0.25, 0.25))));
        b.bone.quaternion.normalize();
        b.bone.updateWorldMatrix(false, true);
      });
      stretchLeaf(dt);
      time += dt;
    },
  };
}
