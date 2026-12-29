import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import model from "../../manguibot/3d/glb/pull-cord.glb";

// The light switch of the pages: a cord. It knows how it moves, where a hand goes on it and what a touch on it asks for.
// Everything is in Manguibot's units, measured from the cord's own origin. A value is null (off) or 0, 1, 2: which page is lit.
const soft = (x) => x * x * (3 - 2 * x), mix = (a, b, k) => a + (b - a) * k, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const spring = (s, to, dt, stiff, damp) => { const n = Math.max(1, Math.round(dt * 240)), h = dt / n; for (let i = 0; i < n; i++) { s.v += ((to - s.x) * stiff - s.v * damp) * h; s.x += s.v * h; } return s.x; };
const at = new THREE.Vector3();

/** A cord from the ceiling. A pull changes the light, then it slips up and only its tip stays in sight. */
const cord = ({ sound, root, orange }) => {
  const HAND = -0.118, FAR = 0.54, LONG = 0.205, PULL = 0.24, RINGS = 26, SIDES = 10, handle = root.children[0], drop = { x: 0, v: 0 }, sway = { x: 0, v: 0 }, late = { x: 0, v: 0 };
  const string = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 1, SIDES, RINGS, true), orange); string.frustumCulled = false; string.castShadow = true; root.add(string);
  const base = string.geometry.attributes.position.clone();
  const grip = { on: false, late: 0, off: new THREE.Vector3() }, palm = new THREE.Vector3(); let value = null, away = false, top = 1, tip = 0.1, near = 0;
  const y = () => drop.x, point = () => at.set(handle.position.x + Math.sin(-handle.rotation.z) * HAND, handle.position.y + HAND * Math.cos(handle.rotation.z), handle.position.z);
  const rope = (bow) => {
    const p = string.geometry.attributes.position, { x, y: from, z } = handle.position;
    for (let i = 0; i < p.count; i++) { const k = base.getY(i) + 0.5; p.setXYZ(i, base.getX(i) + x * (1 - k) + bow * Math.sin(k * Math.PI), from + (top + 0.15 - from) * k, base.getZ(i) + z * (1 - k)); }
    p.needsUpdate = true; string.geometry.computeVertexNormals();
  };
  const hidden = () => top + LONG - tip, go = (up) => { away = up; };
  return {
    height: 1.235, depth: 0.1, half: 0.06,
    get value() { return value; },
    /** How far the top of the window is, and how much of the tip stays out. */
    fit(to, show) { top = to; tip = show; },
    set(v, now) { value = v; if (now) { away = v !== null; drop.x = away ? hidden() : 0; drop.v = 0; } },
    update(dt) {
      if (grip.on) { grip.late = Math.max(0, grip.late - dt / 0.1); return; } // his hand has it, see follow
      near *= Math.exp(-dt * 14); spring(drop, away ? hidden() : 0, dt, away ? 130 : 240, away ? 17 : 15);
      spring(sway, 0, dt, 26, 1.7); spring(late, sway.x, dt, 60, 6);
      const long = Math.max(0.1, top + 0.15 - y()), x = Math.sin(sway.x) * Math.min(long, 0.9), lift = (1 - Math.cos(sway.x)) * Math.min(long, 0.9);
      handle.position.set(x, y() + lift, near); handle.rotation.z = late.x * 1.25; rope((late.x - sway.x) * 0.25);
    },
    /** While he holds it the handle is part of his hand. Call it once his hand is where it will be drawn. */
    follow(him) {
      if (!grip.on) return;
      him.palm(palm).addScaledVector(grip.off, soft(grip.late)); const long = Math.max(0.1, top + 0.15 - palm.y), lean = Math.atan(palm.x / long);
      handle.rotation.z = lean; handle.position.set(palm.x + Math.sin(lean) * HAND, palm.y - HAND * Math.cos(lean), palm.z); near = palm.z;
      const free = Math.min(Math.max(0.1, top + 0.15 - handle.position.y), 0.9); // the swing it goes on with is exactly where his hand has it
      sway.x = Math.asin(Math.max(-0.9, Math.min(0.9, handle.position.x / free))); late.x = lean / 1.25; drop.x = handle.position.y - (1 - Math.cos(sway.x)) * free; drop.v = 0; sway.v = late.v = 0; rope(0);
    },
    async work(v, him, lit) {
      go(false); him.up(0.36); await him.stand(FAR, 240); him.look(at.set(0, 0.1, 0.1)); await him.until(() => Math.abs(y()) < 0.05 && Math.abs(drop.v) < 0.6, 1200); // it has to be down before he goes up for it
      him.squash(0.9); await him.until(() => him.y > 0.39, 620);
      him.fist(0.3); await him.grab(point, 420); // an open hand goes after the handle until it is really there, then the fingers close around it
      point(); grip.off.copy(at).sub(him.palm(palm)); grip.late = 1; grip.on = true; him.fist(1); const from = palm.clone(), low = from.clone(), to = new THREE.Vector3();
      await him.reach(() => from, 110); low.y -= PULL;
      him.up(0.1); await him.reach((k) => to.lerpVectors(from, low, k ** 1.8), 260); // he pulls with all of himself
      await him.until(() => him.palm(palm).y < low.y + PULL * 0.2, 160);
      sound("click"); lit();
      await him.reach((k) => to.copy(low).setY(low.y + 0.05 * Math.sin(k * Math.PI * 1.5) * (1 - k)), 420);
      him.fist(0.25); await him.until(() => him.open, 140); grip.on = false; him.let(); him.up(0); go(true); sway.v -= 1.2; sound("zip");
    },
    hits: () => [{ x: handle.position.x, y: handle.position.y + 0.02, w: 0.34, h: LONG * 2 + 0.24, i: 0 }],
    ask: () => ((value ?? -1) + 1) % 3,
    hover() { if (!grip.on && away) { sway.v += 0.5; drop.v -= 0.7; } },
  };
};

/** Short clicks made on the spot, so there is nothing to load. */
const createSound = (quiet) => {
  let ctx = null;
  const noise = (t, ms, freq, q, gain) => { const n = ctx.createBufferSource(), b = ctx.createBuffer(1, (ctx.sampleRate * ms) / 1000, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain; n.buffer = b; n.connect(f).connect(g).connect(ctx.destination); n.start(t); };
  const thump = (t, freq, ms, gain) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.45, t + ms / 1000); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + ms / 1000); };
  const chime = (t, freq, ms, gain) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "triangle"; o.frequency.value = freq; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + ms / 1000); };
  const SCORE = {
    click: (t) => { noise(t, 9, 4200, 1.6, 0.8); noise(t + 0.05, 12, 2700, 1.4, 0.7); thump(t + 0.05, 260, 40, 0.18); },
    zip: (t) => { for (let i = 0; i < 9; i++) noise(t + 0.02 * i, 8, 2600 + i * 260, 2, 0.12); },
    snap: (t) => { noise(t, 5, 1500, 0.9, 0.35); noise(t + 0.028, 16, 2300, 2.2, 1.5); noise(t + 0.03, 34, 1250, 3, 0.8); thump(t + 0.028, 520, 26, 0.16); },
    sparkle: (t) => [1318.5, 1975.5, 2637, 3322.4].forEach((f, i) => chime(t + 0.055 * i, f, 420 - 40 * i, 0.05)),
  };
  return (name) => { if (quiet() || !navigator.userActivation?.hasBeenActive) return; try { ctx ||= new AudioContext(); ctx.resume(); SCORE[name](ctx.currentTime + 0.005); } catch (e) { console.warn("No click sound:", e.message); } };
};

export async function createSwitch({ scene, reflections, quiet }) {
  const root = new THREE.Group(), gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(model), sound = createSound(quiet);
  root.add(gltf.scene); scene.add(root);
  root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const m = o.material; m.envMap = reflections; m.envMapIntensity = m.metalness > 0.5 ? 1 : 0.32; if (m.metalness < 0.5) m.color.multiplyScalar(0.86); } });
  const orange = new THREE.MeshStandardMaterial({ color: "#f56f0b", roughness: 0.75, envMap: reflections, envMapIntensity: 0.25 });
  const one = cord({ sound, root, orange });
  return {
    root, one, sound,
    get value() { return one.value; },
    /** A point on the switch, as a point in the scene. */
    world: (p) => root.localToWorld(p.clone()),
    update(dt) { one.update(dt); }, follow(him) { one.follow(him); },
  };
}
