import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { createFace } from "./face.js";
import { createBurst } from "./burst.js";
import { createHands } from "./hands.js";
import { createNub } from "./nub.js";
import { createMarks } from "./marks.js";
import { createWall } from "./wall.js";
import { createShell } from "./shell.js";
import { createFloat } from "./float.js";
import { createVine } from "./vine.js";
import { createStretch } from "./stretch.js";
import { addWaveThumb, createBent, createSolid, giveFist, giveHold, keepThumb } from "./both.js";
import { addStudioLights, createReflections, splitLight } from "./studio.js";

const SPIN_SECONDS = 1;
// these play once and go back to neutral; the ones with a loop stay until another state is played
const POSES = ["neutral", "happy", "excited", "love", "giggle", "surprised", "curious", "thinking", "sad", "angry", "sleepy", "dizzy", "emo",
  "wave", "wavethumb", "highfive", "bye", "thanks", "beg", "thumbsup", "thumbsdown", "clap", "salute", "shrug", "presentright", "presentleft", "sixseven", "wink", "dance", "rock", "loading", "success", "alert", "lowbattery", "error", "offline", "off", "on"];
// How rosy the cheeks get in each state.
const BLUSH = { love: 1, happy: 0.85, giggle: 0.9, beg: 0.6 };
const track = (name, side) => (name === "neutral" ? "Pose_neutral" : `State_${name[0].toUpperCase()}${name.slice(1)}${name === "highfive" && side === "L" ? "_L" : ""}`);
const SLAP = 11.5; // frame where the high five lands
const HOVER = { pull: 26, drag: 5.2 }, SLOWS = 1.5, HOME = { speed: 1.15, near: 1.7, ease: 3.4 };
// how freely the leaf swings
const LOOSE = { emo: 0.3, rock: 1.25 };
const FADE = 0.28;

export const STATES = POSES;

/** assets: { model, reflections, led, symbolsA, symbolsB } urls + face (the parsed face.json) */
export async function createMascot({ renderer, scene, assets }) {
  const tex = new THREE.TextureLoader();
  const [gltf, hdr, led, symA, symB] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(assets.model), new HDRLoader().loadAsync(assets.reflections),
    tex.loadAsync(assets.led), tex.loadAsync(assets.symbolsA), tex.loadAsync(assets.symbolsB),
  ]);
  led.wrapS = led.wrapT = THREE.RepeatWrapping;
  led.anisotropy = 8;
  symA.generateMipmaps = symB.generateMipmaps = false;
  symA.minFilter = symB.minFilter = THREE.LinearFilter;

  const face = createFace(assets.face, { led, symA, symB });
  const tv = { get: () => face.power, set: (v) => { face.power = v; } };
  const env = createReflections(renderer, hdr);

  const stretch = createStretch(), solid = createSolid();
  const physical = (options, patch, kind = "mascot-skin") => {
    const m = new THREE.MeshPhysicalMaterial(options);
    m.onBeforeCompile = (s) => { splitLight(s); patch?.(s); stretch.patch(s); };
    m.customProgramCacheKey = () => kind;
    return m;
  };
  const green = physical({ vertexColors: true, roughness: 0.3, clearcoat: 0.18, clearcoatRoughness: 0.1, envMap: env.studio });
  const skin = { vertexColors: true, roughness: 0.3, specularIntensity: 0.84, clearcoat: 0.6, clearcoatRoughness: 0.24, envMap: env.skin }, nub = createNub(gltf.scene), shell = createShell(gltf.scene); Object.defineProperty(shell.api, "power", tv);
  const materials = {
    Hoodie: physical(skin, (s) => { nub.patch(s); shell.coat(s); }, "mascot-body"), Arm: physical(skin, solid.patch, "mascot-arm"),
    Screen: physical({ color: new THREE.Color(0.001, 0.001, 0.002), roughness: 0.02, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.012, envMap: env.studio }, (s) => { face.patch(s); shell.glass(s); }, "mascot-face"),
    Leaf: green, Stem: green,
  };
  const root = new THREE.Group(), model = gltf.scene;
  const stage = new THREE.Group(); // the lights walk along with the mascot
  addStudioLights(stage);
  root.add(model, stage);
  const ballAt = giveHold(model); giveFist(model); keepThumb(gltf.animations); addWaveThumb(gltf.animations, assets.face);
  const fist = model.getObjectByName("Mascot_Arm_R").morphTargetInfluences, other = model.getObjectByName("Mascot_Arm_L").morphTargetInfluences; // his right hand and his left one
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.material = materials[Object.keys(materials).find((k) => o.name.includes(k))];
    o.castShadow = o.receiveShadow = !o.name.includes("Screen");
    o.frustumCulled = false; o.customDepthMaterial = stretch.depth;
  });
  scene.add(root);

  const mixer = new THREE.AnimationMixer(root);
  const tracks = {};
  for (const clip of gltf.animations) {
    const action = mixer.clipAction(clip);
    if (clip.name.startsWith("State_")) { action.setLoop(THREE.LoopOnce); action.clampWhenFinished = true; }
    tracks[clip.name] = { action, face: assets.face.clips[clip.name], loop: assets.face.loops[clip.name]?.map((f) => f / assets.face.fps), from: 0, weight: 0 };
    action.play();
    action.setEffectiveWeight(0);
  }
  const body = root.getObjectByName("Body"), bodyScale = body.scale.clone(), vine = createVine(root), hands = createHands(root), burst = createBurst(root), marks = createMarks(model, body), wall = createWall(model, root);
  let attention = 0;
  let blush = 0, anger = 0;

  let state = "neutral", active = "Pose_neutral", blend = 1, clock = 0, nextBlink = 2.5, nextGlance = 3, first = true;
  // How much each state lets the mascot look at the pointer.
  const eyesOnly = { presentleft: 0.9, presentright: 0.9, thinking: 0.7 }; // poses that hold his body still: only his eyes go to what he sees
  const follow = { neutral: 1, angry: 0.8, loading: 0.45, sad: 0.35, dance: 0.4, sixseven: 0, lowbattery: 0, error: 0, offline: 0, presentright: 0, presentleft: 0, off: 0, on: 0, rock: 0.15, thinking: 0, sleepy: 0, emo: 0.15 };
  const spring = { x: 0, z: 0, squash: 0, vx: 0, vz: 0, vs: 0 }, held = { on: false, x: 0, y: 0 };
  const air = createFloat(model, body), glass = root.getObjectByName("Mascot_Screen_Core"), aimed = new THREE.Raycaster(), tilted = new THREE.Matrix4(), stood = new THREE.Matrix4();
  body.updateWorldMatrix(true, false); const upright = body.matrixWorld.clone().invert().multiply(model.matrixWorld); // how his body stands when he does nothing
  const trunk = (out) => { body.updateWorldMatrix(true, false); return out.multiplyMatrices(body.matrixWorld, upright); };
  const bent = createBent(hands, trunk);
  glass.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity); // it moves with his bones, so it is always worth a look
  const place = model.position, speed = new THREE.Vector3(), before = new THREE.Vector3(), pull = new THREE.Vector3(), shoulder = new THREE.Vector3();
  const grip = { side: null, follow: true, point: new THREE.Vector3() }, flinch = { left: 0, l: 1, r: 1, toL: 1, toR: 1, x: 0, y: 0 };
  // a pulled leaf slides towards whoever pulls it until all of it clears his body. ROUND: his body as an egg, a little bigger than it is
  const ROUND = { center: new THREE.Vector3(0, 0.5, 0.03), size: new THREE.Vector3(0.46, 0.52, 0.5) }, tow = { on: false, point: new THREE.Vector3(), from: new THREE.Vector3() }, stalk = new THREE.Vector3(), end = new THREE.Vector3(), nearest = new THREE.Vector3(), toward = new THREE.Vector3(), egg = new THREE.Matrix4(), leafLine = new THREE.Line3(), origin = new THREE.Vector3();
  const inFront = () => {
    trunk(egg).invert(); const shrink = (v) => v.applyMatrix4(egg).sub(ROUND.center).divide(ROUND.size);
    shrink(vine.leafPoint(stalk, 0)); toward.subVectors(tow.from, tow.point).normalize();
    const clear = Math.min(1, stalk.length() * 0.99); // his stem may lean into the egg; then clearing it that far is enough
    for (let far = 0; far <= 1.1; far += 0.03) {
      shrink(end.copy(tow.point).addScaledVector(toward, far)); leafLine.set(stalk, end).closestPointToPoint(origin, true, nearest);
      if (nearest.length() >= clear) return end.copy(tow.point).addScaledVector(toward, far);
    }
    return end.copy(tow.point).addScaledVector(toward, 1.1);
  };
  let over; root.traverse((o) => { if (o.isMesh && o.name.includes("Leaf")) over = o.material; }); over.polygonOffsetFactor = 0; over.polygonOffsetUnits = -30000;
  const leafAt = new THREE.Vector3(), ouch = { pain: 0, left: 0, tear: 0 };
  const fling = new THREE.Vector3(); // the last flick, remembered for a moment so a throw does not depend on the exact instant of letting go
  const gripWas = { held: false, point: new THREE.Vector3() };
  let goHome = false, slapped = true;
  const eyeLine = new THREE.Vector3(), seenAt = { point: null, weight: 0 };
  let loose = 1;
  const glance = new THREE.Vector2(), lean = new THREE.Vector2(), glanceTo = new THREE.Vector2(), bodyTurn = body.quaternion.clone(), turn = new THREE.Quaternion(), tilt = new THREE.Euler();
  const gripLocal = new THREE.Vector3(), shoulderOffset = new THREE.Vector3();
  const listeners = new Set(), size = new THREE.Vector3();
  const start = (name, track) => {
    for (const t of Object.values(tracks)) t.from = t.weight;
    active = track; blend = 0; state = name;
    if (track.startsWith("State_")) tracks[track].action.reset();
    slapped = name !== "highfive";
    listeners.forEach((fn) => fn(name));
  };
  tracks.Pose_neutral.weight = tracks.Pose_neutral.from = 1;
  mixer.addEventListener("finished", (e) => { if (e.action === tracks[active].action) start("neutral", "Pose_neutral"); });

  const faceNow = {};
  return {
    root, states: POSES,
    get state() { return state; },
    /** 0..1 through the current state; looping states wrap around their loop. */
    get progress() {
      const { action, loop } = tracks[active], t = action.time;
      if (active === "Pose_neutral") return 1;
      return Math.min(loop ? (t < loop[0] ? t / loop[1] : (t - loop[0]) / (loop[1] - loop[0])) : t / action.getClip().duration, 1);
    },
    info(name) { const { action, loop } = tracks[track(name)]; return { seconds: action.getClip().duration, loop }; },
    /** Look at a point in the scene, or null to look around freely. */
    lookAt(point) { seenAt.point = point; },
    /** One quick look to the side. */
    glance() { nextGlance = 0; },
    /** One blink, now. */
    blink() { nextBlink = clock; },
    /** What his face says on top of doing nothing, for example { face_focused: 0.6 }. */
    mood: {},
    /** Gives one of the marks beside his head another shade: tint("rise", "#59a873"). */
    tint: marks.tint,
    /** The ball that fits in his right hand when it takes the shape hand_hold: where its middle is, seen from the bone Arm_R_Hand, and its size. */
    ballAt, solid,
    /** Push the body: x and z tilt it, squash presses it down (negative) or stretches it, hop sends it up for a moment. */
    nudge({ x = 0, z = 0, squash = 0, hop = 0 }) { spring.vx += x; spring.vz += z; spring.vs += squash; speed.y += hop; },
    /** 0 he stands on the ground, 1 he floats. */
    floating: 1,
    /** How much higher he should go than he normally floats. He gets there in his own time. */
    rise: 0,
    /** A page that moves the world instead of him says here how fast he goes, as he sees it: x to his left, z ahead. */
    wind: new THREE.Vector3(),
    /** The part that moves when the mascot is dragged around. */
    body: model,
    /** How far from the middle it may be dragged. */
    bounds: 1.1,
    hands,
    /** Pulls him like rubber from one or two ends, see stretch.js. Points are in his own upright space, see trunk. */
    stretch,
    /** The hollow coat and the screen module, see shell.js. */
    shell: shell.api,
    /** Hold a hand ("L" or "R", its own left and right) at a point in the scene; the body follows when the arm runs out. */
    /** follow = false: only the arm goes there; his body is not dragged after his hand. */
    holdHand(side, point, follow = true) { grip.side = side; grip.follow = follow; grip.point.copy(point); hands.hold(side, point); goHome = false; },
    /** still: he just lets go, without being thrown. */
    dropHand(still = false) { if (still) { grip.side = null; hands.drop(); fling.set(0, 0, 0); speed.set(0, 0, 0); return 0; } if (grip.side) speed.copy(fling); fling.set(0, 0, 0); grip.side = null; hands.drop(); speed.clampLength(0, 3.2); return speed.length(); },
    /** Drifts off a little way, then comes back. */
    stroll(v) { speed.add(v); setTimeout(() => { if (!grip.side) goHome = true; }, 1100); },
    /** Glide back to the middle. */
    home() { goHome = true; },
    /** Where his body is with everything the pose does to it: takes a point on him standing upright to the scene. */
    trunk: (out) => trunk(out),
    /** The eye a ray from the camera lands on, "L", "R" or null. */
    eyeAt(ray) { aimed.ray.copy(ray); const [first] = aimed.intersectObject(glass, false); return first ? face.eyeAt(first.uv) : null; },
    /** The eyes react to a touch at a point given in the body's own space; eye is the one that was touched, if any. */
    flinch(p, eye = null) {
      const l = eye === "L", r = eye === "R";
      flinch.left = l || r ? 0.7 : 0.45; flinch.eye = eye;
      flinch.toL = l ? 0.05 : r ? 1.2 : 0.4; flinch.toR = r ? 0.05 : l ? 1.2 : 0.4;
      const s = l || r ? -0.6 : 1;
      flinch.x = THREE.MathUtils.clamp(p.x / 0.3, -1.3, 1.3) * s; flinch.y = THREE.MathUtils.clamp((p.y - 0.62) / 0.3, -1.2, 1.1) * s;
    },
    /** His eyes squeeze shut and a tear falls, for as long as you say. */
    hurt(seconds) { ouch.left = seconds; },
    /** Hold and pull the body by x and y; null lets go. */
    pull(x, y) { held.on = x !== null; held.x = held.on ? THREE.MathUtils.clamp(x, -0.6, 0.6) : 0; held.y = held.on ? THREE.MathUtils.clamp(y, -0.5, 0.5) : 0; },
    flickLeaf(v) { vine.push(v); },
    leafPoint(out, along) { return vine.leafPoint(out, along); },
    /** Pull the leaf to a point in the scene, or null to let it snap back. It hurts. from: where it is seen from, so it goes in front of him and not through him. */
    pullLeaf(point, from = null) { tow.on = Boolean(point && from); if (tow.on) { tow.point.copy(point); tow.from.copy(from); } if (point) vine.hold(point, tow.on ? tow.from : null); else { const hard = vine.strain; vine.letGo(); if (hard > 0.3) spring.vs -= 2.6 * hard; } },
    /** Frees everything the mascot put on the graphics card. */
    dispose() {
      mixer.stopAllAction(); listeners.clear(); scene.remove(root); stretch.dispose();
      root.traverse((o) => { o.geometry?.dispose(); o.shadow?.dispose?.(); for (const m of o.material ? [o.material].flat() : []) { m.map?.dispose(); m.dispose(); } });
      for (const t of [led, symA, symB, hdr, env.studio, env.skin]) t?.dispose?.();
    },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    play(name, side) {
      if (!POSES.includes(name)) throw new Error(`Unknown state "${name}". Use one of: ${POSES.join(", ")}`);
      const next = track(name, side);
      if (next === active && (tracks[next].loop || name === "neutral")) return;
      start(name, next);
    },
    update(dt) {
      dt = Math.min(dt, 0.1);
      clock += dt;
      if (!first) { body.scale.copy(bodyScale); body.quaternion.copy(bodyTurn); }
      vine.release(); hands.release(); air.release();
      first = false;
      const fade = active.startsWith("State_") ? 0.12 : FADE;
      blend = Math.min(blend + dt / fade, 1);
      const k = 1 - (1 - blend) ** 3;
      for (const [name, t] of Object.entries(tracks)) {
        t.weight = THREE.MathUtils.lerp(t.from, name === active ? 1 : 0, k);
        t.action.setEffectiveWeight(t.weight);
      }
      mixer.update(dt);
      for (const { action, loop } of Object.values(tracks)) if (loop && action.time >= loop[1]) action.time -= loop[1] - loop[0];

      for (const key in faceNow) faceNow[key] = 0;
      for (const t of Object.values(tracks)) {
        if (t.weight < 0.001) continue;
        const frame = t.action.time * assets.face.fps - 1;
        for (const [key, v] of Object.entries(t.face)) {
          const x = THREE.MathUtils.clamp(frame, 0, v.length - 1), i = Math.floor(x);
          faceNow[key] = (faceNow[key] || 0) + t.weight * THREE.MathUtils.lerp(v[i], v[Math.min(i + 1, v.length - 1)], x - i);
        }
      }
      const beg = tracks.State_Beg, both = tracks.State_Wavethumb;
      if (beg.weight > 0.001) { const v = THREE.MathUtils.smoothstep(beg.action.time, 0.25, 0.45) * (1 - THREE.MathUtils.smoothstep(beg.action.time, beg.action.getClip().duration - 0.95, beg.action.getClip().duration - 0.75)); faceNow.face_puppy = v * beg.weight; }
      const calm = active === "Pose_neutral" ? tracks.Pose_neutral.weight : 0;
      if (clock > nextBlink + 0.24) nextBlink = clock + 2.2 + Math.random() * 3;
      const b = (clock - nextBlink) / 0.24;
      if (b > 0 && b < 1 && !active.startsWith("State_")) faceNow.face_blink = Math.max(faceNow.face_blink || 0, Math.sin(b * Math.PI) ** 0.6);
      if (clock > nextGlance) {
        const away = glanceTo.lengthSq() === 0;
        if (away) glanceTo.set((Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.5), Math.random() * 0.7 - 0.2); else glanceTo.set(0, 0);
        nextGlance = clock + (away ? 0.9 + Math.random() * 0.9 : 2.5 + Math.random() * 3.5);
      }
      for (const key in this.mood) faceNow[key] = (faceNow[key] || 0) + this.mood[key] * calm;
      let wants = 0;
      if (seenAt.point) {
        if (eyesOnly[state]) eyeLine.copy(seenAt.point).applyMatrix4(this.trunk(tilted).invert()); else model.worldToLocal(eyeLine.copy(seenAt.point));
        eyeLine.y -= 0.62;
        const yaw = Math.atan2(eyeLine.x, eyeLine.z), pitch = Math.atan2(eyeLine.y, Math.hypot(eyeLine.x, eyeLine.z));
        if (Math.abs(yaw) < 2.2) {
          wants = 1;
          glanceTo.set(THREE.MathUtils.clamp(yaw / 0.62, -1.4, 1.4), THREE.MathUtils.clamp(pitch / 0.55, -1.2, 1.1));
          nextGlance = clock + 1.2;
        }
      }
      seenAt.weight += (wants - seenAt.weight) * (1 - Math.exp(-dt * 6));
      attention += ((active === "Pose_neutral" ? calm : (follow[state] ?? 0.3) * seenAt.weight) - attention) * (1 - Math.exp(-dt * 9)); // a new pose never snaps him out of the way he was turned
      glance.lerp(glanceTo, 1 - Math.exp(-dt * 13));
      faceNow.look_x = (faceNow.look_x || 0) + glance.x * attention;
      faceNow.look_y = (faceNow.look_y || 0) + glance.y * attention;
      const eyes = (eyesOnly[state] ?? 0) * seenAt.weight;
      if (eyes) { faceNow.look_x += (glance.x - faceNow.look_x) * eyes; faceNow.look_y += (glance.y - faceNow.look_y) * eyes; }
      flinch.left -= dt;
      const carried = grip.side && place.y > air.height + 0.06, hurt = flinch.left > 0, quick = 1 - Math.exp(-dt * (hurt ? 32 : 9));
      flinch.l += ((hurt ? flinch.toL : carried ? 1.2 : 1) - flinch.l) * quick; flinch.r += ((hurt ? flinch.toR : carried ? 1.2 : 1) - flinch.r) * quick;
      flinch.look = (flinch.look || 0) + ((hurt ? 1 : 0) - (flinch.look || 0)) * (1 - Math.exp(-dt * 18));
      faceNow.look_x += (flinch.x - faceNow.look_x) * flinch.look; faceNow.look_y += (flinch.y - faceNow.look_y) * flinch.look;
      faceNow.open_l = flinch.l; faceNow.open_r = flinch.r; if (hurt && flinch.eye) faceNow.face_blink = 0; // the other eye stays wide open
      lean.lerp(glance, 1 - Math.exp(-dt * 5));
      blush += ((BLUSH[state] || 0) - blush) * (1 - Math.exp(-dt * 4));
      anger += ((state === "angry" && tracks[active].action.time > 0.35 ? 1 : 0) - anger) * (1 - Math.exp(-dt * 12));
      faceNow.vein = anger * (1 + 0.2 * Math.max(0, Math.sin(clock * 9)) ** 3);
      faceNow.blush = blush; faceNow.time = clock % 1000;
      faceNow.spin = clock / SPIN_SECONDS;
      const strain = vine.strain;
      if (strain > 0.22) ouch.left = 0.75;
      ouch.left -= dt;
      ouch.pain += ((ouch.left > 0 ? 1 : 0) - ouch.pain) * (1 - Math.exp(-dt * 15));
      if (ouch.tear > 0 || (ouch.left > 0 && ouch.pain > 0.9)) { ouch.tear += dt / 1.35; if (ouch.tear >= 1) ouch.tear = 0; }
      faceNow.pain = ouch.pain; faceNow.tear = ouch.tear;
      if (ouch.pain > 0.1) { const shake = strain * ouch.pain * 0.12; faceNow.look_x = faceNow.look_x * (1 - ouch.pain) + Math.sin(clock * 47) * shake; faceNow.look_y = faceNow.look_y * (1 - ouch.pain) + Math.sin(clock * 39) * shake * 0.6; }
      if (fist) { fist[0] = faceNow.hand_curl || 0; fist[1] = faceNow.hand_tuck || 0; fist[2] = faceNow.hand_grip || 0; }
      if (other) other[0] = faceNow.hand_curl_l || 0;
      face.set(faceNow);

      bodyScale.copy(body.scale); bodyTurn.copy(body.quaternion);
      place.y += air.drift(dt, { lift: faceNow.float_lift || 0, still: faceNow.float_still || 0, floating: this.floating });
      if (grip.side) {
        root.worldToLocal(gripLocal.copy(grip.point)); gripLocal.y = Math.max(gripLocal.y, 0.12);
        root.worldToLocal(hands.shoulder(grip.side, shoulder)); shoulderOffset.subVectors(shoulder, place);
      }
      const up = THREE.MathUtils.clamp((place.y - air.height) / 0.12, 0, 1), lifted = grip.side && !grip.follow ? (grip.side === "R" ? -0.07 : 0.07) : grip.side ? (grip.side === "R" ? 0.3 : -0.3) * up : 0;
      const tug = grip.side ? THREE.MathUtils.clamp((gripLocal.x - place.x - shoulderOffset.x) * 0.35, -0.2, 0.2) * (1 - up) : 0;
      root.worldToLocal(vine.leafPoint(leafAt)).sub(place);
      const leafX = THREE.MathUtils.clamp(leafAt.x * 0.5, -0.3, 0.3) * strain, leafY = THREE.MathUtils.clamp((leafAt.y - 1.0) * 0.45, -0.12, 0.2) * strain;
      const swing = leafX + lifted + tug;
      const steps = Math.max(1, Math.round(dt * 120)), h = dt / steps;
      for (let i = 0; i < steps; i++) {
        spring.vx += ((held.x * 0.95 + swing - spring.x) * 230 - spring.vx * 6.5) * h; spring.x += spring.vx * h;
        spring.vz += (-spring.z * 230 - spring.vz * 6.5) * h; spring.z += spring.vz * h;
        spring.vs += ((held.y * 0.55 + leafY - spring.squash) * 380 - spring.vs * 8) * h; spring.squash += spring.vs * h;
        before.copy(place);
        speed.y += ((air.height + this.rise * this.floating - place.y) * HOVER.pull - speed.y * HOVER.drag) * h;
        const far = Math.hypot(place.x, place.z), edge = far - this.bounds * 0.75;
        if (goHome) {
          const go = far < 1e-4 ? 0 : Math.min(far * HOME.near, HOME.speed) / far, ease = 1 - Math.exp(-h * HOME.ease * (1 + 0.6 / (far + 0.2)));
          speed.x += (-place.x * go - speed.x) * ease; speed.z += (-place.z * go - speed.z) * ease;
          if (far < 0.004 && Math.hypot(speed.x, speed.z) < 0.02) goHome = false;
        } else { const drag = Math.exp(-h * SLOWS); speed.x *= drag; speed.z *= drag; }
        if (edge > 0 && !grip.side && far > 0) { const push = (edge * 14 * h) / far; speed.x -= place.x * push; speed.z -= place.z * push; } // the edge slows him down, it is not a wall
        place.addScaledVector(speed, h);
        if (grip.side && grip.follow) {
          pull.copy(gripLocal).sub(shoulderOffset).sub(place);
          const over = pull.length() - hands.reach * 0.97;
          if (over > 0) place.addScaledVector(pull.normalize(), over * Math.min(1, h * 40));
        }
        if (Math.hypot(place.x, place.z) > this.bounds) { const s = this.bounds / Math.hypot(place.x, place.z); place.x *= s; place.z *= s; }
        place.y = Math.min(place.y, 0.8);
        if (grip.side && grip.follow) speed.subVectors(place, before).divideScalar(h).clampLength(0, 5);
        if (place.y < 0) { if (speed.y < -0.5) spring.vs += speed.y; place.y = 0; speed.y = Math.max(speed.y, 0); }
      }
      if (grip.side) { fling.multiplyScalar(Math.exp(-dt * 7)); if (speed.lengthSq() > fling.lengthSq()) fling.copy(speed);
        if (gripWas.held && dt > 0) { pull.subVectors(gripLocal, gripWas.point).multiplyScalar(0.7 / dt).clampLength(0, 3.2); if (pull.lengthSq() > fling.lengthSq()) fling.lerp(pull, 0.6); }
        gripWas.point.copy(gripLocal);
      }
      gripWas.held = Boolean(grip.side);
      const soft = (v, max) => max * Math.tanh(v / max), sy = 1 + soft(spring.squash, 0.24), turnBy = 0.13 + 0.17 * seenAt.weight;
      stage.position.set(place.x, place.y, place.z);
      body.scale.multiply(size.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy)));
      body.quaternion.multiply(turn.setFromEuler(tilt.set(-lean.y * (0.05 + 0.1 * seenAt.weight) * attention + soft(spring.z, 0.3), lean.x * turnBy * attention + bent.turn(both.action.time, both.weight), -soft(spring.x, 0.45) - lean.x * 0.035 * seenAt.weight * attention)));
      air.fly(dt, { wind: this.wind, arms: tracks.Pose_neutral.weight, still: faceNow.float_still || 0 });
      const breath = Math.sin(clock * 2.1) * 0.010 * calm;
      body.scale.multiply(size.set(1 - breath / 2, 1 + breath, 1 - breath / 2));
      model.updateWorldMatrix(true, true);
      bent.hold(dt, both.action.time, both.weight); hands.update(dt);
      nub.update(); shell.update(); stretch.update(dt, trunk(stood));
      if (!slapped && tracks[active].action.time * assets.face.fps >= SLAP) { slapped = true; burst.at(hands.palm(active.endsWith("_L") ? "L" : "R", shoulder)); spring.vz -= 1.4; }
      burst.update(dt); wall.update(dt, state);
      marks.update(dt, state, tracks[active].action.time, !tracks[active].loop && tracks[active].action.time > tracks[active].action.getClip().duration - 0.8);
      loose += ((LOOSE[state] ?? 1) - loose) * (1 - Math.exp(-dt * 8));
      if (this.wind.x || this.wind.z) vine.push(pull.copy(this.wind).multiplyScalar(-26 * dt));
      if (tow.on) { inFront(); vine.leafPoint(stalk, 0); vine.hold(end, tow.from, THREE.MathUtils.clamp(end.distanceTo(stalk) / Math.max(tow.point.distanceTo(stalk), 0.05), 1, 2)); }
      vine.update(dt, loose);
      over.polygonOffset = tow.on || vine.grip > 0.2; // while it is pulled across him it is drawn over his coat, so the edge of the hood never cuts it
    },
  };
}
