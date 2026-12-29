import * as THREE from "three";

// One pose more, made of two others: his right hand waves and his left one gives a thumbs up.
const LONG = 3.4, TURN = 0.36, CHEST = new THREE.Vector3(0.36, 0.56, 0.5), ELBOW = new THREE.Vector3(1, -1, 0), BOW = 0.9, FINGERS = new THREE.Vector3(-0.5, 0.1, 1), THUMB = new THREE.Vector3(0, 1, 0); // LONG: seconds. TURN: how far he turns to the side. CHEST: where he holds his fist, ELBOW: where his elbow points, BOW: how much it bends, FINGERS where it points and THUMB where his thumb does
const smooth = (t, a, b) => THREE.MathUtils.smoothstep(t, a, b);
const mirror = (track) => { // what his right arm does, done by the left one
  const name = track.name.replace("_R", "_L"), values = Float32Array.from(track.values), size = track.getValueSize(), flip = name.endsWith("quaternion") ? [1, 2] : name.endsWith("position") ? [0] : [];
  for (let i = 0; i < values.length; i += size) for (const k of flip) values[i + k] *= -1; return [name, values];
};
const slow = (track, by, name = track.name, values = track.values) => { const next = new track.constructor(name, Float32Array.from(track.times, (t) => t * by), values); next.createInterpolant = track.createInterpolant; return next; };
const again = (list, count) => Array.from({ length: count }, (_, i) => { const x = (i / (count - 1)) * (list.length - 1), n = Math.floor(x); return THREE.MathUtils.lerp(list[n], list[Math.min(n + 1, list.length - 1)], x - n); });

// A ball in his right hand, seen from the hand: x towards the thumb, y along the fingers, z out of the palm. The palm lies on the back of the ball at PALM, the fingers bend over it and the thumb goes around its side.
const BALL = 0.085, PALM = new THREE.Vector3(0.012, -0.012, 0.052), THIN = 0.6, TIPS = 0.016, GROWN = 1.35; // BALL: its size. THIN: how thick his hand stays when it wraps around something. TIPS: how much thinner than the palm its tips are. GROWN: how much bigger his hand gets, as it is close to you
const across = (x) => 0.9 * x + 1.1 * Math.max(0, x - 0.03), along = (y) => (y > 0 ? 1.95 : 0.9) * y;
/** One more shape for his right hand: wrapped around a ball, with nothing of it inside the ball. */
export function giveHold(model) {
  const arm = model.getObjectByName("Mascot_Arm_R"), thumb = model.getObjectByName("Thumb_R"), { geometry, skeleton } = arm, { position, normal } = geometry.attributes, shapes = geometry.morphAttributes, y = new THREE.Vector3(0, 1, 0);
  const x = thumb.position.clone().add(new THREE.Vector3(0, 0.07, 0).applyQuaternion(thumb.quaternion)).setY(0).normalize(), hand = new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)), into = hand.clone().transpose().multiply(skeleton.boneInverses[skeleton.bones.findIndex((b) => b.name === "Arm_R_Hand")]).multiply(arm.bindMatrix), back = into.clone().invert();
  const middle = PALM.clone().setZ(PALM.z + BALL), whole = middle.clone().multiplyScalar(GROWN), p = new THREE.Vector3(), to = new THREE.Vector3(), q = new THREE.Quaternion(), none = new THREE.Quaternion(), out = new THREE.Vector3(), front = new THREE.Vector3(0, 0, 1), moved = [], turned = [];
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).applyMatrix4(into); const u = p.x - PALM.x, v = p.y - PALM.y, is = smooth(v, -0.05, -0.004); q.identity(); to.copy(p);
    if (is) {
      const a = across(u), b = along(v), far = Math.hypot(a, b) || 1e-6, angle = Math.min(2.1, far / BALL), high = BALL + 0.002 + Math.max(0, PALM.z - p.z - TIPS * smooth(Math.hypot(u, v), 0.02, 0.07)) * THIN;
      out.set((a / far) * Math.sin(angle), (b / far) * Math.sin(angle), -Math.cos(angle)); q.setFromUnitVectors(front, to.copy(out).negate()); to.copy(middle).addScaledVector(out, high); to.lerpVectors(p, to, is); q.slerpQuaternions(none, q.clone(), is);
    }
    to.multiplyScalar(1 + (GROWN - 1) * smooth(p.y, -0.07, -0.01)); out.subVectors(to, whole); const least = BALL * GROWN + 0.002; if (out.length() < least) to.copy(whole).addScaledVector(out.normalize(), least);
    to.applyMatrix4(back); moved.push(to.x - position.getX(i), to.y - position.getY(i), to.z - position.getZ(i));
    p.fromBufferAttribute(normal, i); to.copy(p).transformDirection(into).applyQuaternion(q).transformDirection(back); turned.push(to.x - p.x, to.y - p.y, to.z - p.z);
  }
  shapes.position.push(new THREE.Float32BufferAttribute(moved, 3)); shapes.normal?.push(new THREE.Float32BufferAttribute(turned, 3)); arm.morphTargetInfluences.push(0); arm.morphTargetDictionary.hand_hold = shapes.position.length - 1;
  return { middle: whole.applyMatrix4(hand), size: BALL * GROWN };
}

/** Keeps his arms out of a ball, however they are bent: what would be inside it slides out to its surface. The shape above can't do that alone, as the points of his palm also follow his wrist. at: its middle, size: half its width, height and depth, both in the scene. */
export function createSolid() {
  const at = new THREE.Vector3(), size = new THREE.Vector3(), ROOM = 1.03;
  return {
    at, size,
    patch(s) {
      Object.assign(s.uniforms, { uBallAt: { value: at }, uBallSize: { value: size } });
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform vec3 uBallAt, uBallSize;").replace("#include <skinning_vertex>", `#include <skinning_vertex>
      if (uBallSize.x > 0.0) {
        vec3 off = (modelMatrix * vec4(transformed, 1.0)).xyz - uBallAt; float deep = length(off / uBallSize);
        if (deep < ${ROOM.toFixed(2)}) transformed += (inverse(modelMatrix) * vec4(off * (${ROOM.toFixed(2)} / max(deep, 0.05) - 1.0), 0.0)).xyz;
      }`);
    },
  };
}

/** Only his right hand could close. Both arms are the same shape, so the left one gets it too. */
export function giveFist(model) {
  const to = model.getObjectByName("Mascot_Arm_L"), from = model.getObjectByName("Mascot_Arm_R"), a = to.geometry.attributes.position, b = from.geometry.attributes.position; if (to.morphTargetInfluences?.length) return;
  const twin = Array.from({ length: a.count }, (_, i) => { let best = Infinity, at = 0; for (let j = 0; j < b.count; j++) { const d = (b.getX(j) + a.getX(i)) ** 2 + (b.getY(j) - a.getY(i)) ** 2 + (b.getZ(j) - a.getZ(i)) ** 2; if (d < best) { best = d; at = j; } } return at; });
  for (const [kind, shapes] of Object.entries(from.geometry.morphAttributes)) to.geometry.morphAttributes[kind] = shapes.map((s) => new THREE.Float32BufferAttribute(twin.flatMap((j) => [-s.getX(j), s.getY(j), s.getZ(j)]), 3));
  to.geometry.morphTargetsRelative = true; to.updateMorphTargets();
}

/** The clips pull his thumb out to one and a half times its length for a thumb up or down. Here it only grows a little and all around, so it stays the thumb he has and still shows above his fist. */
export function keepThumb(clips) { for (const c of clips) if (/Thumbs(up|down)$/.test(c.name)) for (const t of c.tracks) if (/^Thumb_[LR]\.scale$/.test(t.name)) t.values.forEach((v, i) => { t.values[i] = 1 + (v - 1) * (i % 3 === 1 ? 0.4 : 6); }); }

export function addWaveThumb(clips, face) {
  const find = (name) => clips.find((c) => c.name === name), wave = find("State_Wave"), thumb = find("State_Thumbsup"), left = /^(Arm|Fingers|Thumb)_L/, right = /^(Arm|Fingers|Thumb)_R/;
  clips.push(new THREE.AnimationClip("State_Wavethumb", LONG, [...wave.tracks.filter((t) => !left.test(t.name)).map((t) => slow(t, LONG / wave.duration)), ...thumb.tracks.filter((t) => right.test(t.name)).map((t) => slow(t, LONG / thumb.duration, ...mirror(t)))]));
  const count = Math.round(LONG * face.fps); face.clips.State_Wavethumb = Object.fromEntries(Object.entries(face.clips.State_Wave).map(([k, v]) => [k, again(v, count)])); if (face.clips.State_Thumbsup.hand_curl) face.clips.State_Wavethumb.hand_curl_l = again(face.clips.State_Thumbsup.hand_curl, count);
}

/** What the clips can't say: he stands turned a little to the side and his thumb arm is bent, with his fist in front of him. */
export function createBent(hands, trunk) {
  const at = new THREE.Vector3(), frame = new THREE.Matrix4(); let holds = false, close = 0;
  return {
    /** How far he is turned. t: how long he has been in the pose, weight: how much of it there is. */
    turn: (t, weight) => TURN * weight * smooth(t, 0.1, 0.6) * (1 - smooth(t, LONG - 0.75, LONG - 0.15)),
    /** Call it once his body is in place. */
    hold(dt, t, weight) {
      const on = weight > 0.5 && t > 0.22 && t < LONG - 0.6; close += ((on ? 1 : 0) - close) * (1 - Math.exp(-dt * 12)); if (close > 0.004) hands.grip("L", close, FINGERS, THUMB, ELBOW, BOW); else if (close) { close = 0; hands.grip("L", 0); }
      if (on) { holds = true; hands.hold("L", at.copy(CHEST).setY(CHEST.y + 0.025 * Math.max(0, Math.sin((t - 0.9) * 7)) * smooth(t, 0.9, 1.1)).applyMatrix4(trunk(frame))); } else if (holds) { holds = false; hands.drop("L"); }
    },
  };
}
