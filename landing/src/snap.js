import * as THREE from "three";
import { createBurst } from "../../manguibot/demo/src/burst.js";
import { ARM } from "./voyage.js";

// The magic trick. Far down the page he snaps his fingers, is gone in a puff of dots and pops out where the page starts, so nothing has to rewind.
const clamp = (v) => Math.min(1, Math.max(0, v)), part = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => x * x * (3 - 2 * x), mix = (a, b, k) => a + (b - a) * k;
const pop = (x) => 1 + 2.9 * (x - 1) ** 3 + 1.9 * (x - 1) ** 2, frame = () => new Promise(requestAnimationFrame);
const SNAP = 0.52, GONE = [0.2, 0.3], REVEAL = 460, LAND = 0.14; // seconds: when his fingers snap, how long after it he goes (from, to), and when he lands once the start of the page shows. REVEAL: how long the circle takes, in ms
const HAND = new THREE.Vector3(-0.49, 0.73, 0.18), LONG = 1.05, UP = new THREE.Vector3(0.35, 1, 0.1), OUT = new THREE.Vector3(-0.42, 1, 0.2), THUMB = new THREE.Vector3(0.75, 0, 0.66); // where he holds his hand beside his head, where his fingers point before and after, and the side of his thumb. LONG: his arm keeps its own length
const PINCH = [[0, 0, -0.45], [0.45, 0, 0]]; // how far his thumb and his fingers turn to press on each other
const COLOURS = ["#f56f0b", "#ffb01f", "#ffd257", "#6fbf2a"], DOTS = 64;

/** A round cloud of dots that flies apart and shrinks away. */
export const createPuff = (scene, colours = COLOURS, scale = 1) => {
  const way = [], look = [], ink = [], c = new THREE.Color();
  for (let i = 0; i < DOTS; i++) { const y = 1 - (2 * (i + 0.5)) / DOTS, r = Math.sqrt(1 - y * y), a = i * 2.39996; way.push(Math.cos(a) * r, y, Math.sin(a) * r); look.push(0.55 + 0.45 * Math.random(), 0.022 + 0.05 * Math.random() ** 1.6); c.set(colours[i % colours.length]); ink.push(c.r, c.g, c.b); }
  const u = { uAge: { value: 1 }, uPx: { value: 1 } }, geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(way, 3)).setAttribute("aLook", new THREE.Float32BufferAttribute(look, 2)).setAttribute("aInk", new THREE.Float32BufferAttribute(ink, 3));
  const dots = new THREE.Points(geometry, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `attribute vec2 aLook; attribute vec3 aInk; uniform float uAge, uPx; varying vec3 vInk; varying float vSize;
      void main() { float gone = 1.0 - pow(1.0 - uAge, 3.0); vec3 p = position * vec3(0.5, 0.52, 0.5) * mix(0.55, 0.95 + 1.1 * aLook.x, gone); p.y += 0.1 * uAge * uAge;
        vec4 at = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * at; vInk = aInk; vSize = aLook.y * 2.0 * smoothstep(1.0, 0.25, uAge) * uPx / -at.z + 1.0; gl_PointSize = vSize; }`,
    fragmentShader: `varying vec3 vInk; varying float vSize;
      void main() { if (vSize < 1.3) discard; gl_FragColor = vec4(vInk, clamp((vSize - 1.0) * 0.5 - length(gl_PointCoord - 0.5) * vSize + 0.5, 0.0, 1.0));
        #include <colorspace_fragment>
      }` }));
  dots.scale.setScalar(scale); dots.frustumCulled = false; dots.renderOrder = 9; dots.visible = false; scene.add(dots);
  return { stop() { dots.visible = false; }, at(point) { dots.position.copy(point); u.uAge.value = 0; dots.visible = true; }, update(dt, px) { if (!dots.visible) return; u.uPx.value = px * scale; u.uAge.value = Math.min(1, u.uAge.value + dt / 0.55); dots.visible = u.uAge.value < 1; } };
};

/** size: how big he is drawn, 0 to 1. sound: plays "snap" and "sparkle". */
export function createSnap({ stage, scene, sound, size }) {
  const { mascot } = stage, { hands } = mascot, puff = createPuff(scene), burst = createBurst(scene), point = new THREE.Vector3(), middle = new THREE.Vector3(), eye = new THREE.Vector3();
  const now = { t: 0, turn: 0, pinch: 0, curl: 0, tuck: 0, grip: 0, face: 0, along: new THREE.Vector3(), thumb: THUMB, gaze: eye }; let on = false, held = false, rate = () => 1, turn = 0;
  const heart = () => mascot.body.localToWorld(middle.set(0, 0.5, 0));
  const gone = Symbol(), next = async (mine) => { await frame(); if (mine !== turn) throw gone; }, until = async (t, mine) => { while (now.t < t) await next(mine); };
  /** Where his fingers are in the window. */
  const fingers = () => { hands.palm("R", point).project(stage.parts.camera); return { x: (point.x / 2 + 0.5) * innerWidth, y: (0.5 - point.y / 2) * innerHeight }; };
  /** Shows the start of the page. The old view is a still picture under it. */
  const reveal = async (from, jump) => {
    if (!document.startViewTransition) { jump(); return; }
    const change = document.startViewTransition(jump), far = Math.hypot(Math.max(from.x, innerWidth - from.x), Math.max(from.y, innerHeight - from.y));
    try { await change.ready; } catch (e) { console.warn("The start of the page appeared without its circle:", e.message); await change.updateCallbackDone; return; }
    document.documentElement.animate({ clipPath: [`circle(0px at ${from.x}px ${from.y}px)`, `circle(${far}px at ${from.x}px ${from.y}px)`] }, { duration: REVEAL / rate(), easing: "cubic-bezier(.5, 0, .2, 1)", fill: "both", pseudoElement: "::view-transition-new(root)" });
  };
  const joints = ["Thumb_R", "Fingers_R"].map((n) => ({ bone: scene.getObjectByName(n), was: new THREE.Quaternion(), set: new THREE.Quaternion(9), by: new THREE.Quaternion() })), bent = new THREE.Euler();
  return {
    PINCH, HAND, UP, THUMB,
    /** Bends his thumb and fingers on top of what the animation does. */
    shape() {
      joints.forEach(({ bone, was, set, by }, i) => { if (bone.quaternion.equals(set)) bone.quaternion.copy(was); was.copy(bone.quaternion); if (on && held && now.pinch > 0.001) { bone.quaternion.multiply(by.setFromEuler(bent.set(...PINCH[i].map((v) => v * now.pinch)))); } set.copy(bone.quaternion); });
    },
    /** His hand and face during the trick, for the frame that is about to be drawn. */
    get now() { return on && held ? now : null; },
    /** Call it after everything else moved him. */
    tick(dt) {
      const px = (innerHeight * stage.sharp) / (2 * Math.tan((15 * Math.PI) / 180)); puff.update(dt, px); burst.update(dt); if (!on) return;
      if (this.hold?.(now.t)) dt = 0;
      now.t += dt * rate(); hands.most = LONG; const { t } = now, snapped = part(t, SNAP, SNAP + 0.035), press = soft(part(t, 0.3, SNAP - 0.06)) * (1 - snapped), closed = soft(part(t, 0.1, 0.28)) * (1 - snapped), after = Math.max(0, t - SNAP);
      // his fingertips come down on his thumb and press, then slip off it into his palm while his wrist flicks out
      now.face = soft(part(t, 0, 0.2)); now.turn = soft(part(t, 0.02, 0.2)); now.pinch = closed * mix(0.7, 1, press); now.grip = 0.8 * closed; now.curl = 0.2 * closed + snapped; now.along.lerpVectors(UP, OUT, snapped * (1 + 0.55 * Math.exp(-after * 13) * Math.cos(after * 34))); eye.copy(stage.parts.camera.position);
      if (!held) return; const flick = snapped * Math.exp(-after * 11) * Math.cos(after * 30), shake = press * 0.004 * Math.sin(t * 150);
      mascot.mood = { face_focused: 0.45 * press, face_wink: snapped }; hands.hold("R", mascot.body.localToWorld(point.set(HAND.x + 0.03 * press - 0.05 * flick + shake, HAND.y + 0.035 * press - 0.1 * flick, HAND.z)));
    },
    cancel() { if (!on) return; turn++; on = held = false; this.shape(); hands.most = ARM; mascot.mood = {}; mascot.dropHand(true); puff.stop(); burst.update(1); },
    /** seen: he is in the window. If he isn't, the page opens from `from`. jump: takes the page and him to the start, in one frame. */
    async run({ seen, from, jump, pace }) {
      const mine = turn; rate = pace; now.t = seen ? 0 : SNAP; on = true; held = seen; mascot.play("neutral");
      try {
        await until(SNAP, mine); sound("snap");
        if (seen) { burst.at(hands.palm("R", new THREE.Vector3())); mascot.nudge({ squash: 1.4 }); await until(SNAP + GONE[0], mine); from = fingers(); puff.at(heart());
          for (;;) { const k = part(now.t, SNAP + GONE[0], SNAP + GONE[1]); size(Math.max(0.001, 1 - k * k)); if (k === 1) break; await next(mine); } }
        await reveal(from, () => { if (mine !== turn) return; size(0.001); puff.stop(); burst.update(1); jump(); }); if (mine !== turn) return;
        now.t = 1; held = true; await until(1 + LAND, mine); puff.at(middle.set(0, 0.5, 0)); sound("sparkle"); const start = now.t;
        for (;;) { const k = part(now.t, start, start + 0.42); size(Math.max(0.001, pop(k))); if (k === 1) break; await next(mine); }
        on = held = false; hands.most = ARM; mascot.mood = {}; mascot.dropHand(true);
      } catch (e) { if (e !== gone) throw e; }
    },
  };
}
