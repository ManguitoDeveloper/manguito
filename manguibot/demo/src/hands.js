import * as THREE from "three";

const PARTS = ["", "_Mid", "_Low", "_Fore", "_Wrist", "_Hand"];
// How much longer the arm (never the hand) can get, and how close the hand can come to the shoulder.
const STRETCH = 1.5, SHRINK = 0.72, CLOSEST = 0.93;
const PALM = 0.08, BAR = [0.032, 0.074]; // BAR: where a bar lies in his closed hand, along it and towards his thumb
const BODY = { center: new THREE.Vector3(0, 0.5, 0.03), radius: new THREE.Vector3(0.5, 0.56, 0.54) };

/** Half the turn of an arc whose ends are `chord` apart, for a length of 1. */
const arcTurn = (chord) => {
  let lo = 0, hi = Math.PI;
  for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; if (Math.sin(mid) / mid > chord) lo = mid; else hi = mid; }
  return lo;
};

/** Lets a hand be held: the arm follows in one smooth curve, stretches, then eases back into the animation. */
export function createHands(root) {
  root.updateWorldMatrix(true, true);
  const arms = Object.fromEntries(["L", "R"].map((side) => {
    const bones = PARTS.map((p) => root.getObjectByName(`Arm_${side}${p}`)), thumb = root.getObjectByName(`Thumb_${side}`);
    const u = thumb.position.clone().add(new THREE.Vector3(0, 0.07, 0).applyQuaternion(thumb.quaternion)).setY(0).normalize(), y = new THREE.Vector3(0, 1, 0);
    return [side, {
      bones, tip: root.getObjectByName(`Fingers_${side}`), rest: bones.map((o) => o.position.clone()), out: side === "L" ? 1 : -1,
      own: new THREE.Matrix4().makeBasis(u, y, u.clone().cross(y)).transpose(),
      base: PARTS.map(() => new THREE.Quaternion()), solved: PARTS.map(() => new THREE.Quaternion()), round: PARTS.map(() => 1), grip: null, close: 0, shape: null, from: null, big: 1, moved: false, home: new THREE.Vector3(), size: new THREE.Vector3(1, 1, 1), touched: false, held: false, most: Infinity, fresh: false, weight: 0, change: 0, stretch: 1, target: new THREE.Vector3(),
    }];
  }));
  const center = arms.L.bones[0].parent.worldToLocal(root.localToWorld(BODY.center.clone()));
  const chain = arms.L.rest.slice(1).reduce((s, p) => s + p.length(), 0), full = chain + PALM;
  const at = new THREE.Vector3(), end = new THREE.Vector3(), along = new THREE.Vector3(), sag = new THREE.Vector3(), way = new THREE.Vector3(), side3 = new THREE.Vector3(), third = new THREE.Vector3(), inward = new THREE.Vector3();
  const frame = new THREE.Matrix4(), want = new THREE.Quaternion(), parent = new THREE.Quaternion(), skip = new THREE.Vector3(), sphere = new THREE.Sphere(), found = new THREE.Vector3(), skipTurn = new THREE.Quaternion();
  const flat = new THREE.Vector3(), bar = new THREE.Vector3(), point = new THREE.Vector3(), point2 = new THREE.Vector3(), point3 = new THREE.Vector3();
  const baseWay = new THREE.Quaternion(), solvedWay = new THREE.Quaternion(), wayNow = new THREE.Quaternion(), wayBefore = new THREE.Quaternion();
  /** Between the animation and the held arm. Every part of the arm swings straight from one direction to the other: turning the joints one by one adds up along the arm and throws the hand forward. */
  const blend = ({ bones, base, solved, weight, round }) => {
    baseWay.identity(); solvedWay.identity(); wayBefore.identity();
    bones.forEach((o, i) => { 
      baseWay.multiply(base[i]); wayNow.copy(solvedWay.multiply(solved[i])); const same = baseWay.dot(wayNow);
      if (weight < 0.02 || weight > 0.98) round[i] = same < 0 ? -1 : 1; // which way round it goes is settled at the ends, never halfway
      const apart = Math.acos(THREE.MathUtils.clamp(same * round[i], -0.999, 1)), whole = Math.sin(apart), a = whole < 1e-4 ? 1 - weight : Math.sin((1 - weight) * apart) / whole, b = (whole < 1e-4 ? weight : Math.sin(weight * apart) / whole) * round[i];
      wayNow.set(baseWay.x * a + wayNow.x * b, baseWay.y * a + wayNow.y * b, baseWay.z * a + wayNow.z * b, baseWay.w * a + wayNow.w * b).normalize();
      o.quaternion.copy(wayBefore.invert()).multiply(wayNow); wayBefore.copy(wayNow); });
  };
  const palm = (arm, out) => {
    arm.tip.localToWorld(out.set(0, 0.02, 0)); if (arm.close < 0.001) return out;
    arm.bones[5].localToWorld(bar.set(arm.own.elements[0], 0, arm.own.elements[8]).multiplyScalar(BAR[1]).setY(BAR[0])); return out.lerp(bar, arm.close);
  };

  const solve = (arm, dt) => {
    if (arm.shape) { arm.stretch += (1 - arm.stretch) * (1 - Math.exp(-dt * 30)); arm.shape.forEach((q, i) => arm.solved[i].copy(q)); arm.fresh = false; return; }
    const { bones, solved, out } = arm, body = bones[0].parent;
    body.worldToLocal(end.copy(arm.target)).sub(center).divide(BODY.radius);
    const low = 1 - THREE.MathUtils.smoothstep(end.y, 0.1, 0.8); // too short to reach over the belly
    const g = arm.close, elbow = g && arm.grip.elbow ? g : 0, near = THREE.MathUtils.lerp(api.near, 0.2, elbow);
    end.x = out * Math.max(end.x * out, near * low - 1.5 * (1 - low));
    const across = end.x * end.x + end.y * end.y; // in front of the body, never behind or inside it
    if (across < 1) end.z = Math.max(end.z, Math.sqrt(1 - across));
    const front = THREE.MathUtils.clamp(end.z, 0, 1);
    end.multiply(BODY.radius).add(center);
    const pad = PALM * (1 - g); // holding a bar, his hand has a direction of its own and the arm only has to bring it there
    if (g) { point.copy(arm.grip.along).normalize(); point2.copy(arm.grip.thumb).addScaledVector(point, -arm.grip.thumb.dot(point)).normalize(); end.lerp(flat.copy(end).addScaledVector(point, -BAR[0]).addScaledVector(point2, -BAR[1]), g); }
    at.copy(bones[0].position); along.subVectors(end, at);
    const scale = bones[0].scale.y, far = along.length() / scale;
    along.normalize();
    const bow = THREE.MathUtils.lerp(front * 1.05, arm.grip?.bow || 0, elbow), needed = far * (bow > 0.01 ? bow / Math.sin(bow) : 1);
    const stretch = THREE.MathUtils.clamp((needed - pad) / chain, SHRINK, Math.min(api.most, arm.most));
    arm.stretch += (stretch - arm.stretch) * (1 - Math.exp(-dt * 30));
    const long = pad + chain * stretch, bend = far >= long * 0.995 ? 0 : arcTurn(Math.max(far / long, Math.min(CLOSEST, bow > 0.01 ? Math.sin(bow) / bow : 1)));
    sag.set(out * (0.7 + front * 0.5), front * 0.7 - 1, 0.1 + front * 1.3); if (elbow) sag.lerp(point3.copy(arm.grip.elbow), elbow); sag.addScaledVector(along, -sag.dot(along)).normalize();
    inward.set(-out * 0.8, 0.5, 0.25);
    const ease = arm.fresh ? 1 : 1 - Math.exp(-dt * 28);
    let done = 0;
    parent.identity();
    bones.forEach((o, i) => {
      const length = i < 5 ? arm.rest[i + 1].length() : pad, turn = bend * (1 - (2 * (done + length / 2)) / (chain + pad)), held = i === 5 ? g : 0;
      done += length;
      way.copy(along).multiplyScalar(Math.cos(turn)).addScaledVector(sag, Math.sin(turn)).normalize();
      if (held) way.lerp(point, held).normalize();
      const thumb = g ? flat.copy(inward).lerp(point2, g * ((i + 1) / 6)) : inward; side3.copy(thumb).addScaledVector(way, -thumb.dot(way)).normalize();
      frame.makeBasis(side3, way, third.crossVectors(side3, way)).multiply(arm.own);
      want.setFromRotationMatrix(frame);
      solved[i].slerp(skipTurn.copy(parent).invert().multiply(want), ease);
      parent.copy(want);
    });
    arm.fresh = false;
  };

  const api = {
    /** How much longer an arm can get. A page can let him reach a bit further. */
    most: STRETCH,
    /** How close to the middle of his belly a low hand can come: 0 is the middle, 1 his side. */
    near: 0.66,
    /** How far from the shoulder a held hand can be before the whole body follows. */
    reach: PALM + chain * STRETCH,
    /** Which hand a ray touches first, and where. */
    hit(ray, radius = 0.095) {
      let best = null;
      for (const [side, arm] of Object.entries(arms)) {
        sphere.set(palm(arm, skip), radius);
        if (!ray.intersectSphere(sphere, found)) continue;
        const distance = found.distanceTo(ray.origin);
        if (!best || distance < best.distance) best = { side, distance, point: skip.clone() };
      }
      return best;
    },
    palm(side, out) { return palm(arms[side], out); },
    /** Which way his palm looks. */
    facing(side, out) { const { bones, own } = arms[side]; bar.set(own.elements[0], 0, own.elements[8]); return out.crossVectors(bar, flat.set(0, 1, 0)).applyQuaternion(bones[5].getWorldQuaternion(skipTurn)); },
    shoulder(side, out) { return out.setFromMatrixPosition(arms[side].bones[0].matrixWorld); },
    /** Brings a hand to a point. longest: how much longer this arm can get for it, if less than the most. */
    hold(side, point, longest = Infinity) { const arm = arms[side]; arm.shape = null; arm.most = longest; if (!arm.held) { arm.held = true; arm.fresh = arm.weight < 0.05; if (arm.fresh) arm.change = 0; } arm.target.copy(point); },
    /** Puts an arm in a shape of its own: one turn for each of its six joints, where its shoulder is and how big it is. */
    shape(side, turns, at, big) { const arm = arms[side]; arm.shape = turns; arm.from = at; arm.big = big; arm.held = true; },
    /** Lets go of one hand, or of both. */
    drop(side) { for (const [name, arm] of Object.entries(arms)) if (!side || name === side) arm.held = false; },
    /** Turns a held hand so it can close around a bar: along is where his fingers point, thumb the side his thumb is on. close: 0 to 1. palm() is then the middle of the bar. elbow and bow: where his elbow points and how much it bends, half the turn. */
    grip(side, close, along, thumb, elbow, bow) { const arm = arms[side]; arm.close = close; if (along) arm.grip = { along, thumb, elbow, bow }; },
    /** Call before the animation mixer, so it never sees the bent arm. */
    release() { for (const arm of Object.values(arms)) if (arm.touched) { arm.bones.forEach((o, i) => { o.quaternion.copy(arm.base[i]); if (i) o.position.copy(arm.rest[i]); }); if (arm.moved) { arm.bones[0].position.copy(arm.home); arm.bones[0].scale.copy(arm.size); arm.moved = false; } arm.touched = false; } },
    update(dt) {
      for (const arm of Object.values(arms)) {
        const pace = arm.held ? 26 : 11, steps = Math.max(1, Math.round(dt * 240)), h = dt / steps; // it gathers speed and slows down again, so a hand never leaves or lands in one frame
        for (let n = 0; n < steps; n++) { arm.change += (((arm.held ? 1 : 0) - arm.weight) * pace - 2 * arm.change) * pace * h; arm.weight = THREE.MathUtils.clamp(arm.weight + arm.change * h, 0, 1); }
        if (!arm.held && arm.weight < 0.002) { arm.stretch = 1; arm.weight = arm.change = 0; arm.from = null; continue; }
        const { bones, base, solved, rest } = arm;
        bones.forEach((o, i) => base[i].copy(o.quaternion)); arm.touched = true;
        if (arm.held) solve(arm, dt); else arm.stretch += (1 - arm.stretch) * (1 - Math.exp(-dt * 12));
        const longer = 1 + (arm.stretch - 1) * arm.weight;
        blend(arm); bones.forEach((o, i) => { if (i) o.position.copy(rest[i]).multiplyScalar(longer); });
        if (arm.from) { const [o] = bones; arm.home.copy(o.position); arm.size.copy(o.scale); o.position.lerp(arm.from, arm.weight); o.scale.lerp(skip.setScalar(arm.big), arm.weight); arm.moved = true; if (!arm.shape && arm.held) arm.from = null; }
        bones[0].updateWorldMatrix(false, true);
      }
    },
  };
  return api;
}
