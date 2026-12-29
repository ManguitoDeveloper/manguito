import * as THREE from "three";

// He floats. Nothing pushes him up: he hangs in the air, drifts slowly, leans into where he goes and back to stop, and his arms
// come after him. HEIGHT and the drift are the same as in the Blender file (manguibot/source/body/float.py).
const HEIGHT = 0.14, MIDDLE = 0.34, LEAN = { speed: 0.13, push: 0.045, most: 0.42, pull: 62, drag: 11 }, TRAIL = { back: 0.32, fall: 0.4, most: 0.75, pull: 34, drag: 6.4 };
const wave = (t, seconds, late = 0) => Math.sin((Math.PI * 2 * t) / seconds - late);

export function createFloat(model, body) {
  model.updateWorldMatrix(true, true);
  const own = model.getWorldQuaternion(new THREE.Quaternion()).invert(), q = new THREE.Quaternion(), back = new THREE.Quaternion(), turn = new THREE.Quaternion(), tilt = new THREE.Euler();
  const toParent = body.parent.getWorldQuaternion(new THREE.Quaternion()).premultiply(own).invert(), shift = new THREE.Vector3();
  const arms = ["L", "R"].flatMap((s) => [["", 0.7], ["_Low", 0.4]].map(([part, much]) => ({ bone: model.getObjectByName(`Arm_${s}${part}`), side: s === "L" ? 1 : -1, much, kept: new THREE.Quaternion() })));
  const at = new THREE.Vector3(), was = new THREE.Vector3(), going = new THREE.Vector3(), before = new THREE.Vector3(), push = new THREE.Vector3(), bodyAt = new THREE.Vector3();
  const lean = { x: 0, z: 0, vx: 0, vz: 0 }, trail = { x: 0, z: 0, o: 0, vx: 0, vz: 0, vo: 0 };
  const less = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1;
  let clock = 0, lift = 0, height = 0, touched = false, first = true, loose = 0;
  const pullTo = (s, k, v, to, { pull, drag }, h) => { s[v] += ((to - s[k]) * pull - s[v] * drag) * h; s[k] += s[v] * h; };
  return {
    /** How high he floats right now. */
    get height() { return height; },
    /** Call before the animation mixer, so it never sees the lean. */
    release() { if (!touched) return; body.position.copy(bodyAt); for (const a of arms) a.bone.quaternion.copy(a.kept); touched = false; },
    /** Moves the height he floats at; returns how much it changed. */
    drift(dt, { lift: to, still, floating }) {
      clock += dt; lift += (to - lift) * (first ? 1 : 1 - Math.exp(-dt * 10)); loose = THREE.MathUtils.clamp(1 + lift, 0, 1) * (1 - still) * floating * less;
      const last = height; height = floating * HEIGHT * (1 + lift) + loose * (0.022 * wave(clock, 3.4) + 0.004 * wave(clock, 2.1, 1));
      return height - last;
    },
    /** Leans him and lets his arms trail, from how he really moved since the last frame. */
    fly(dt, { wind, arms: free, still }) {
      at.copy(model.position); going.subVectors(at, was).divideScalar(Math.max(dt, 1e-3)); was.copy(at);
      if (first || going.length() > 9) going.set(0, 0, 0);
      const y = model.rotation.y; if (y) going.applyAxisAngle(shift.set(0, 1, 0), -y);
      going.add(wind); if (first) before.copy(going); first = false;
      push.lerp(shift.subVectors(going, before).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 14), 1 - Math.exp(-dt * 12)); before.copy(going);
      const on = 1 - still, soft = (v, most) => most * Math.tanh(v / most), steps = Math.max(1, Math.round(dt * 120)), h = dt / steps;
      const lx = soft(going.x * LEAN.speed + push.x * LEAN.push, LEAN.most) * on, lz = soft(going.z * LEAN.speed + push.z * LEAN.push, LEAN.most) * on;
      const tx = soft(going.x * TRAIL.back, TRAIL.most) * on, tz = soft(going.z * TRAIL.back, TRAIL.most) * on, to = soft(-going.y * TRAIL.fall, 0.45) * on;
      for (let i = 0; i < steps; i++) {
        pullTo(lean, "x", "vx", lx, LEAN, h); pullTo(lean, "z", "vz", lz, LEAN, h);
        pullTo(trail, "x", "vx", tx, TRAIL, h); pullTo(trail, "z", "vz", tz, TRAIL, h); pullTo(trail, "o", "vo", to, TRAIL, h);
      }
      bodyAt.copy(body.position); touched = true;
      const roll = -lean.x + loose * 0.02 * wave(clock, 6.8, 1.1), pitch = lean.z + loose * 0.014 * wave(clock, 3.4, 0.9);
      body.position.add(shift.set(MIDDLE * Math.sin(roll) + loose * 0.012 * wave(clock, 6.8, 0.4), 0, -MIDDLE * Math.sin(pitch) + loose * 0.008 * wave(clock, 5.3, 1.1)).applyQuaternion(toParent)); // he turns around his middle
      turn.setFromEuler(tilt.set(pitch, 0, roll)); body.quaternion.premultiply(back.copy(toParent).invert()).premultiply(turn).premultiply(toParent);
      const much = 0.35 + 0.65 * free, hang = 0.5 * free; // in the middle of a gesture his arms trail less
      model.getWorldQuaternion(own).invert(); body.updateWorldMatrix(true, false);
      for (const a of arms) {
        a.kept.copy(a.bone.quaternion);
        const open = free * loose * (0.1 + 0.05 * wave(clock, 3.4, 1.5 + 0.5 * a.side)) + trail.o * much, out = Math.max(-0.05, open - a.side * trail.x * much) * a.side - roll * hang;
        turn.setFromEuler(tilt.set((trail.z * much - pitch * hang) * a.much, 0, out * a.much));
        a.bone.parent.updateWorldMatrix(false, false); a.bone.parent.getWorldQuaternion(q).premultiply(own); // the joint's own axes, seen from him
        a.bone.quaternion.premultiply(q).premultiply(turn).premultiply(q.invert());
      }
    },
  };
}
