import * as THREE from "three";
import { createMascot } from "../../demo/src/mascot.js";
import { createAlive } from "../../demo/src/alive.js";
import { createShade } from "../../demo/src/shade.js";
import model from "../../3d/glb/manguibot.small.glb";
import reflections from "../../demo/assets/reflections.hdr";
import led from "../../demo/assets/led.png";
import symbolsA from "../../demo/assets/symbols_a.png";
import symbolsB from "../../demo/assets/symbols_b.png";
import face from "../../demo/assets/face.json";
import fields from "./fields.bin";
import grid from "./fields.json";
import leafPlace from "../hero/assets/leaf.json";
import { createGoo } from "./goo.js";
import { createLetter } from "./letter.js";

// seconds for the whole change, and when each part happens
// the letter becomes a mango, the mango opens into his empty coat, the screen swells up inside it, the arms push out
const SECONDS = 5.6, when = (...seconds) => seconds.map((t) => t / SECONDS);
const SHAPE = when(0.2, 1.6), TURN = when(0.08, 1.85), OPEN = when(1.62, 2.26), SLIM = when(2.26, 2.46), SCREEN = when(1.86, 2.46), TV = 2.44; // the second his screen turns on, like an old TV
const [COAT, FIT, HELLO] = when(2.26, 2.4, 5.04), REACH = [when(2.39, 2.75), when(2.43, 2.79)], DROP = [when(2.8, 3.4), when(2.86, 3.46)], ARM = 0.36;
// he leaves the ground as he starts to change and never comes back down
const RISE = when(0, 1.4);
// the burst: he presses down and leans back as the screen fills him, then springs up while the arms shoot out. [second, taller, forward, sideways]
const BURST = [[2.17, 0, 0, 0], [2.39, -0.15, -0.09, 0.06], [2.58, 0.13, 0.08, -0.05], [2.79, -0.05, -0.02, 0.015], [3.01, 0.015, 0, 0], [3.2, 0, 0, 0],
  [4.36, 0, 0, 0], [4.45, -0.07, 0.03, 0], [4.58, 0.07, -0.1, 0], [4.74, -0.02, -0.05, 0], [4.92, 0, -0.04, 0], [5.18, 0.01, 0.05, 0.035], [5.38, 0, 0.03, -0.03], [5.58, 0, 0, 0]];
// once the surprise is blinked away he looks left, then sweeps past you to the right; there it sinks in, he darts back through the air, and glides to you waving
// [second, turn, height of what he looks at]
const CALM = 3.02, LOOK = [[3.02, 0, 0.6], [3.26, -0.85, 0.95], [3.46, -0.85, 0.95], [4.02, 0.85, 0.72], [4.3, 0.85, 0.72], [4.4, 0, 0.6]];
// his eyes catch on you as he goes by, and jiggle. [second, how far they stay behind]
const CATCH = [[3.74, 0], [3.88, -0.42], [3.96, -0.24], [4.04, -0.4], [4.2, 0]];
// [second, back and forth] and [second, higher]: back in one go, then to you in one glide
const STEP = [[4.42, 0], [4.78, -0.5], [4.96, -0.5], [5.58, 0]], HIGH = [[4.4, 0], [4.7, 0.1], [4.96, 0.07], [5.4, -0.02], [5.58, 0]];
const STARTLE = [[4.4, 0], [4.48, 1], [4.98, 1], [5.14, 0]], FLAIL = [[4.44, 0], [4.6, 0.6], [4.8, 0.5], [5.06, 0]];
// the way back is its own scene: startled, he goes up with his arms wide, treading the air, and only then folds into the D
const ADRIFT = 1.85, GROUND = 3.5, FLAP = 6.5;
const part = (t, [a, b]) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const glide = (x) => x ** 3 * (x * (6 * x - 15) + 10), soft = (x) => x * x * (3 - 2 * x), pop = (x, over = 1.4) => (x <= 0 ? 0 : 1 + (over + 1) * (x - 1) ** 3 + over * (x - 1) ** 2);
const keyed = (rows, t, k = 1) => {
  const n = rows.findIndex(([end]) => t < end); if (n < 1) return n ? rows.at(-1)[k] : rows[0][k];
  const from = rows[n - 1], to = rows[n]; return from[k] + (to[k] - from[k]) * soft((t - from[0]) / (to[0] - from[0]));
};
const EYE = ["cx", "cy", "w", "h", "tH", "tA", "tC", "bH", "bA", "bC", "ring"]; // the order his face keeps them in
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The D, the mascot and the change between them, on one canvas. The page calls step(dt) once per frame.
 * frame(camera) places the camera, touch is the element that receives the pointer, onStep(stage) runs after each drawn frame.
 */
export async function createStage({ canvas, touch = canvas, film = false, frame, onStep = () => {} }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: film });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  let sharp = 2, best = 0, lately = [], late = 0, shaded = 1;
  const resize = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, sharp)); renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    if (frame) { frame(camera); return; }
    camera.position.set(0, 0.6, 3.9 / Math.min(1, camera.aspect * 1.05)); camera.lookAt(0, 0.56, 0); camera.updateProjectionMatrix();
  };
  resize(); addEventListener("resize", resize);

  let sight = null;
  const mascot = await createMascot({ renderer, scene, assets: { model, reflections, led, symbolsA, symbolsB, face } });
  const { root, body } = mascot, bone = (n) => root.getObjectByName(n), own = [], { shell } = mascot;
  // each arm waits inside the body, stretched out to its side
  const arms = ["Arm_L", "Arm_R"].map((n, i) => {
    const b = bone(n), side = i ? -1 : 1, out = new THREE.Vector3(side * 0.93, 0.34, 0.12).normalize();
    return { bone: b, place: b.position.clone(), kept: new THREE.Quaternion(), out, lift: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(side * 0.2, -0.98, 0).normalize(), out), mesh: root.getObjectByName(`Mascot_${n}`) };
  });
  root.traverse((o) => { if (o.isMesh && /Hoodie|Screen|Arm/.test(o.name)) own.push(o); });
  const leafs = []; root.traverse((o) => { if (o.isSkinnedMesh && /Leaf|Stem/.test(o.name)) leafs.push(o); });
  const skin = own.find((o) => o.name.includes("Arm")).material, letter = createLetter(skin), goo = createGoo(fields, grid, { skin, map: letter.map });
  const coat = own.find((o) => o.name.includes("Hoodie")), glass = own.find((o) => o.name.includes("Screen")), light = glass.material.onBeforeCompile;
  glass.material.onBeforeCompile = (s) => { light(s); sight = s.uniforms; };
  root.updateMatrixWorld(true); for (const m of [letter.mesh, goo.mesh]) { body.add(m); bone("Body").attach(m); }
  // on the letter, his stem and leaf stand where the logo has them
  const aside = new THREE.Vector3(leafPlace.move[0], leafPlace.move[2], 0).applyQuaternion(bone("Body").getWorldQuaternion(new THREE.Quaternion()).invert());
  arms.forEach((a) => a.kept.copy(a.bone.quaternion));
  const vine = ["Stem_Base", "Leaf_Base"].map((n) => ({ bone: bone(n), rest: bone(n).position.clone() }));

  const leafRest = ["Stem_Base", "Stem_Tip", "Leaf_Base", "Leaf_Mid", "Leaf_Tip"].map((n) => ({ bone: bone(n), rest: bone(n).quaternion.clone() }));

  const shade = createShade(), floor = shade.mesh; scene.add(floor);

  const alive = createAlive({ mascot, camera, element: touch });
  alive.enabled = false;
  let at = 0, goal = 0, awake = false, before = 0, lift = 0, forth = 1; // forth: 0 on the way back to the D, which skips the second surprise
  // how much he is adrift; once he is folding up, the change itself holds him in the air
  const drift = () => soft(part(lift, [0.16, 0.85])) * part(at * SECONDS, [2, 2.6]), scared = () => soft(part(lift, [0.02, 0.14]));
  const settle = () => { const on = at === 1 && goal === 1; if (on === awake) return; awake = on; alive.enabled = on; if (on && stage.ending && mascot.state !== "wave") mascot.play("wave"); };
  const place = () => {
    const shape = glide(part(at, SHAPE)), dressed = at >= COAT, rise = part(at, SCREEN), grown = Math.max(0.001, Math.sin(part(rise, [0, 0.94]) * Math.PI / 2) ** 1.25);
    // the screen snaps into the opening: the glass bulges forward, then settles
    const since = Math.max(0, at - FIT) * SECONDS, snap = calm ? 0 : Math.exp(-5.5 * since) * Math.sin(15 * since);
    stage.shape = shape; letter.mesh.visible = shape < 0.004; goo.mesh.visible = !dressed && !letter.mesh.visible;
    coat.visible = dressed; glass.visible = rise > 0; arms.forEach((a, i) => { a.mesh.visible = at >= REACH[i][0]; });
    if (goo.mesh.visible) goo.set(shape, 0.92 * soft(part(at, OPEN)));
    shell.plump = 0.0105 * (1 - soft(part(at, SLIM))); // the flowing shape is a little fatter than his coat
    shell.size = grown; shell.bulge = 0.075 * snap; shell.power = part(at * SECONDS, [TV, TV + 0.38 + 0.32 * scared()]); shell.module = 1 - soft(part(rise, [0.4, 0.97])); shell.hollow = 1 - part(rise, [0.95, 1]);
    vine.forEach((v) => { v.bone.position.copy(v.rest).addScaledVector(aside, 1 - shape); });
  };
  const q = new THREE.Quaternion(), turn = new THREE.Quaternion(), up = new THREE.Quaternion(), way = new THREE.Vector3();
  /** Pushes the arms out of the body hand first, holds them wide, then lets them swing down. */
  const pushArms = () => arms.forEach((a, i) => {
    a.kept.copy(a.bone.quaternion); a.place.copy(a.bone.position); // a gesture may move the shoulder too
    const flap = soft(part(lift, [0.12, 0.4])) * part(at * SECONDS, [2.6, 3]), out = 1 - soft(part(at, DROP[i]));
    const lifted = out + (1 - out) * 0.6 * flap + 0.2 * flap * Math.sin(FLAP * lift + i * 0.7) + (calm ? 0 : forth * keyed(FLAIL, at * SECONDS)), inside = 1 - pop(part(at, REACH[i]), 1.2);
    a.bone.parent.getWorldQuaternion(q); body.getWorldQuaternion(up); q.premultiply(up.invert()); up.copy(q).invert(); // the joint's own axes, seen from the body
    a.bone.position.copy(a.place).addScaledVector(way.copy(a.out).applyQuaternion(up), -ARM * inside);
    a.bone.quaternion.premultiply(q).premultiply(turn.identity().slerp(a.lift, Math.max(0, lifted))).premultiply(up);
  });
  const trunk = bone("Body");
  let forward = 0, hello = Infinity;
  const float = (dt) => {
    const lost = calm ? 0 : drift(), t = at * SECONDS;
    mascot.floating = calm ? part(at, [0.4, 0.6]) : soft(part(at, RISE));
    root.position.set(0, lost * (0.08 + 0.02 * Math.sin(FLAP * lift + 1.2)) + (calm ? 0 : forth * keyed(HIGH, t)), calm ? 0 : forth * keyed(STEP, t));
    root.rotation.set(0, 0, lost * 0.05 * Math.sin(lift * 3.1)); root.scale.setScalar(1);
    if (dt) mascot.wind.copy(stage.wind).setZ(stage.wind.z + (root.position.z - forward) / dt); forward = root.position.z;
  };
  /** His screen turns on as he springs up, with surprised eyes, until he blinks it away. */
  const surprise = () => {
    if (!sight || at === 0) return;
    const t = at * SECONDS, again = calm ? 0 : forth * keyed(STARTLE, t), held = scared() + (1 - scared()) * (1 - soft(part(t, [CALM - 0.03, CALM + 0.03])) + again), lid = 1 - 0.95 * (1 - scared()) * Math.max(0, 1 - Math.abs(t - CALM) / 0.1), look = sight.uFace.value;
    if (held) for (const [side, eye] of [["L", sight.uEyeL.value], ["R", sight.uEyeR.value]]) EYE.forEach((k, i) => { eye[i] += held * (face.eye[`${side}_${k}`].add?.face_surprised || 0); });
    if (!calm) look.x += forth * keyed(CATCH, t);
    look.x *= 1 - held; look.y *= 1 - held; if (at < HELLO) look.z = lid;
  };
  /** A gesture cuts his breath, tilt and gaze short in one frame; here they fade into it. */
  const was = { size: new THREE.Vector3(1, 1, 1), turn: new THREE.Quaternion(), look: new THREE.Vector2() }, gap = { size: new THREE.Vector3(1, 1, 1), turn: new THREE.Quaternion(), look: new THREE.Vector2() }, one = new THREE.Vector3(1, 1, 1), none = new THREE.Quaternion(), size = new THREE.Vector3(), tilt = new THREE.Quaternion();
  const linger = () => {
    const look = sight?.uFace.value;
    if (hello === 0) { gap.size.copy(was.size).divide(trunk.scale); gap.turn.copy(trunk.quaternion).invert().multiply(was.turn); if (look) gap.look.set(was.look.x - look.x, was.look.y - look.y); }
    was.size.copy(trunk.scale); was.turn.copy(trunk.quaternion); if (look) was.look.set(look.x, look.y);
    const left = 1 - soft(part(hello, [0, 0.35]));
    if (!left) return;
    trunk.scale.multiply(size.lerpVectors(one, gap.size, left)); trunk.quaternion.multiply(tilt.slerpQuaternions(none, gap.turn, left));
    if (look) { look.x += gap.look.x * left; look.y += gap.look.y * left; }
  };
  const seen = new THREE.Vector3();
  const target = () => {
    const t = at * SECONDS; if (goal < at || t < CALM || t > LOOK.at(-1)[0]) return camera.position;
    const turned = keyed(LOOK, t); return seen.set(3 * Math.sin(turned), keyed(LOOK, t, 2), 3 * Math.cos(turned));
  };
  const cross = (mark, fn) => { if ((before < mark && at >= mark) || (before >= mark && at < mark)) fn(at > before); };
  /** A screen that asks for more than this computer can draw gets a little less sharpness instead of missing frames. best: how long a frame takes here when nothing is in the way. */
  const ease = (dt) => {
    if (dt > 0.049) return; lately.push(dt); if (lately.length >= 60) { const quick = lately.sort((a, b) => a - b)[15]; best = best ? Math.min(best, quick) : quick; lately = []; }
    if (!best) return; late = Math.max(0, late + (dt > best * 1.5 && dt > 0.0105 ? 1 : -0.12)); const now = Math.min(devicePixelRatio, sharp); if (late > 8 && now > 1.25) { sharp = Math.max(1.25, now * 0.82); late = 0; resize(); }
  };
  const step = (dt) => {
    before = at;
    const leaving = goal < at && !calm;
    if (at === 0) lift = 0; else if (!leaving) lift = Math.max(0, Math.min(lift, 0.85) - dt * 1.6); else if (lift > 0 || at * SECONDS >= GROUND) lift += dt;
    const least = leaving && lift < stage.adrift && at * SECONDS >= GROUND ? GROUND / SECONDS : goal;
    if (at !== goal) at = goal > at ? Math.min(goal, at + (dt * stage.rate) / SECONDS) : Math.max(least, at - dt * stage.rate * (at * SECONDS > LOOK[2][0] ? 3 : 1.25) / SECONDS);
    forth += ((goal >= at && stage.ending ? 1 : 0) - forth) * (1 - Math.exp(-dt * 9));
    if (!calm) {
      cross(HELLO, (on) => { if (on && stage.ending) { mascot.play("wave"); hello = 0; } });
    }
    arms.forEach((a) => { a.bone.quaternion.copy(a.kept); a.bone.position.copy(a.place); });
    float(dt); settle(); place(); body.rotation.y = 0; alive.update(dt); if (!awake) mascot.lookAt(at > 0 ? target() : null); if (stage.gaze) mascot.lookAt(stage.gaze); mascot.update(dt); surprise(); pushArms();
    linger();
    hello += dt;
    // the turn comes after his physics, so the leaf does not whip around while he is still a letter
    body.rotation.y = Math.PI * 2 * (calm ? 0 : glide(part(at, TURN)));
    const still = 0.85 * part(at, [0, 0.05]) * (1 - part(at, SHAPE));
    if (still) for (const l of leafRest) l.bone.quaternion.slerp(l.rest, still);
    stage.pose?.(root, body);
    shade.under(body.position.x, body.position.y + root.position.y, body.position.z + root.position.z, stage.over);
    if (!calm) {
      const t = at * SECONDS, much = (t > CALM + 0.3 ? forth : 1) * stage.spring, tall = 1 + much * keyed(BURST, t, 1) - 0.1 * Math.sin(Math.PI * part(lift, [0, 0.24])) + 0.07 * Math.sin(Math.PI * part(lift, [0.24, 0.7])), wide = 1 / Math.sqrt(tall);
      root.scale.multiply(way.set(wide, tall, wide)); root.position.y += 0.45 * (1 - tall); root.rotation.x = much * keyed(BURST, t, 2); root.rotation.z += much * keyed(BURST, t, 3);
    }
    frame?.(camera); if (dt && !film) ease(dt);
    // on a fast screen his shadow is drawn every other frame: nobody sees it and it is a quarter of the work
    shaded += dt; if (!dt || film || shaded > 0.012) { renderer.shadowMap.needsUpdate = true; shaded = 0; }
    if (stage.apart) { stage.apart(camera, "rest"); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); stage.apart(camera, "him"); renderer.autoClear = false; renderer.clearDepth(); renderer.shadowMap.needsUpdate = true; }
    renderer.render(scene, camera); if (stage.apart) { renderer.autoClear = true; stage.apart(camera, "all"); } onStep(stage);
  };
  const go = (to) => { goal = to; if (!goal) { mascot.play("neutral"); alive.enabled = false; } };
  const stage = {
    step, go, mascot, alive, seconds: SECONDS,
    /** Jump to a moment, 0 the letter, 1 awake. */
    set(v) { at = goal = v; },
    get at() { return at; }, get goal() { return goal; },
    /** How many dots of the drawing go into one of the page. */
    get sharp() { return renderer.getPixelRatio(); },
    /** How fast the change runs. */
    rate: 1,
    /** false leaves out the jump back and the wave, for a page that has its own next move. */
    ending: true,
    /** Seconds he floats, startled, before he folds back into the D. */
    adrift: ADRIFT,
    /** How much he squashes and stretches while he changes, 0 to 1. */
    spring: 1,
    /** A point he must look at, or null. */
    gaze: null,
    /** How fast the page carries him, as he sees it. He leans into it and his arms and leaf trail. */
    wind: new THREE.Vector3(),
    /** How far the page carries him above the ground. His shade stays down there. */
    over: 0,
    /** pose(root, body) moves him after everything else, just before he is drawn. */
    pose: null,
    /** apart(camera, what) for something the page shows from another place than him. It is drawn first: "rest" hides him and sets its camera, "him" hides the rest and sets his, "all" shows everything again. */
    apart: null,
    /** 0 the letter, 1 the mango. */
    shape: 0,
    /** For a page that lights the letter its own way. */
    parts: { renderer, scene, camera, letter: letter.mesh, goo: goo.mesh, leaf: leafs, floor },
  };
  // draw everything once, so nothing has to be prepared in the middle of the change
  place(); goo.set(0.5, 0.5); goo.mesh.visible = letter.mesh.visible = true; own.forEach((o) => { o.visible = true; }); mascot.update(0); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = false;
  step(0);
  return stage;
}
