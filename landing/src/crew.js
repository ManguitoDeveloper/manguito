import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { splitLight } from "../../manguibot/demo/src/studio.js";
import model from "../../manguibot/3d/glb/green-manguito.small.glb";
import { createPuff } from "./snap.js";

// His agents: little manguitos that aren't ripe yet (../manguibot/source/crew). They pop up when he shouts, stand in a row, salute, and fly off to work on the card. The last one didn't hear.
const clamp = (v) => Math.min(1, Math.max(0, v)), part = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => x * x * (3 - 2 * x), mix = (a, b, k) => a + (b - a) * k;
const spring = (t) => (t <= 0 ? 0 : 1 - Math.exp(-9 * t) * (Math.cos(15 * t) + 0.6 * Math.sin(15 * t))), MOST = 5, TALL = 0.42, FIRST = 0.98, STEP = 0.46, CLOSE = 0.37; // TALL: beside him. FIRST: where the row starts, STEP: how far apart they are, CLOSE: the same where there is little room
/** The orders, in seconds: he calls them, they stand straight, they go, and the last one is called again. */
export const ORDERS = { call: 1.05, straight: 2.2, go: 3.3, again: 4.55, over: 6 };
const FACES = { open: [0.3, 0.44], wide: [0.36, 0.52], shut: [0.3, 0.05], glad: null };

/** Eyes made of dots of light. w and h: of one eye; without them they are two happy arches. */
const eyes = (shape) => {
  const c = document.createElement("canvas"), S = 512; c.width = c.height = S; const g = c.getContext("2d"), dot = document.createElement("canvas"); g.fillStyle = "#000"; g.fillRect(0, 0, S, S); g.fillStyle = "#e6f0ff"; g.strokeStyle = "#e6f0ff"; g.lineCap = "round"; g.shadowColor = "#3b7bff"; g.shadowBlur = 26;
  for (const x of [0.285, 0.715]) { g.beginPath(); if (shape) { const [w, h] = shape.map((v) => v * S * 0.62); g.roundRect(x * S - w / 2, 0.5 * S - h / 2, w, h, Math.min(w, h) / 2.4); g.fill(); } else { g.lineWidth = 40; g.ellipse(x * S, 0.545 * S, 50, 48, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); } }
  dot.width = dot.height = 9; const d = dot.getContext("2d"); d.fillStyle = "rgba(0,0,0,.72)"; d.fillRect(0, 0, 9, 1.6); d.fillRect(0, 0, 1.6, 9); g.shadowBlur = 0; g.fillStyle = g.createPattern(dot, "repeat"); g.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
export async function createCrew({ scene, reflections }) {
  const { scene: made } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(model), look = Object.fromEntries(Object.entries(FACES).map(([k, v]) => [k, eyes(v)]));
  const paint = (more) => { const m = new THREE.MeshPhysicalMaterial({ envMap: reflections, ...more }); m.onBeforeCompile = splitLight; m.customProgramCacheKey = () => "crew"; return m; };
  const skin = paint({ vertexColors: true, roughness: 0.3, specularIntensity: 0.84, clearcoat: 0.6, clearcoatRoughness: 0.24 }), leaf = paint({ vertexColors: true, roughness: 0.35, clearcoat: 0.2 });
  const under = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), f = g.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, "rgba(10,10,10,.34)"); f.addColorStop(1, "rgba(10,10,10,0)"); g.fillStyle = f; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const crew = Array.from({ length: MOST }, (_, i) => {
    const root = new THREE.Group(), him = made.clone(true), glass = paint({ color: "#010102", roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, emissive: "#ffffff", emissiveMap: look.open, emissiveIntensity: 1.5 }), arm = {}; let top = null;
    him.traverse((o) => { if (!o.isMesh) return; o.frustumCulled = false; o.material = o.name === "Face" ? glass : o.name === "Leaf" ? leaf : skin; if (o.name.startsWith("Arm")) { o.morphTargetInfluences = [0, 0, 0]; arm[o.name.at(-1)] = o.morphTargetInfluences; } if (o.name === "Leaf") top = o; });
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62), new THREE.MeshBasicMaterial({ map: under, transparent: true, depthWrite: false, toneMapped: false })); shade.rotation.x = -Math.PI / 2; root.add(him); scene.add(root, shade); root.visible = shade.visible = false; root.rotation.order = "YXZ";
    return { root, shade, glass, arm, top, puff: createPuff(scene, ["#8edb5c", "#3f9c22", "#ffd257", "#c5f08e"], TALL * 1.05), born: false, gone: false, yaw: 0, salute: 0, cheer: 0, seed: i * 1.7 };
  });
  let warm = 4, count = 0; const at = new THREE.Vector3(), from = new THREE.Vector3(), over = new THREE.Vector3(), to = new THREE.Vector3();
  const hide = () => { for (const c of crew) { c.root.visible = c.shade.visible = c.born = c.gone = false; c.yaw = c.salute = c.cheer = 0; } };
  const crewApi = {
    /** How many fit, and how far he steps back to his right to make room for them. right and left: how much window there is on each side of him, in his own size. */
    room({ right, left }) { if (right < 1) return { count: 0, first: 0, step: 0, back: 0 }; const wide = right > FIRST + (MOST - 1) * STEP + 0.3; if (wide) return { count: MOST, first: FIRST, step: STEP, back: 0 }; const back = Math.min(Math.max(0, left - 0.58), 0.8), n = Math.min(MOST, Math.max(1, Math.floor((right + back - 0.74 - 0.2) / CLOSE) + 1)); return { count: n, first: 0.74 - back, step: CLOSE, back }; },
    /** t: how long he has been giving orders, or null when he isn't. card: where it is, seen from his feet. */
    update(dt, t, card, unit) {
      if (warm > 0) { warm--; for (const c of crew) { c.root.visible = warm > 0; c.root.scale.setScalar(0.001); c.root.position.set(0, 0.5, 0); c.glass.emissiveMap = Object.values(look)[warm % 4]; } if (!warm) hide(); return; }
      for (const c of crew) c.puff.update(dt, unit); if (t === null || !card) { if (count) { for (const c of crew) if (c.born && !c.gone) c.puff.at(at.copy(c.root.position).setY(c.root.position.y + 0.2)); hide(); } count = 0; return; }
      const row = crewApi.room({ right: card.window, left: card.edge }); count = row.count;
      crew.forEach((c, i) => {
        if (i >= count) return; const last = i === count - 1 && count > 1, born = ORDERS.call + 0.16 + i * 0.12, go = last ? ORDERS.again + 0.34 : ORDERS.go + 0.22 + i * 0.13, s = t - born; from.set(row.first + i * row.step, 0, i % 2 ? 0.16 : 0.3);
        if (s < 0) return; if (!c.born) { c.born = true; c.puff.at(at.copy(from).setY(0.16)); } if (c.gone) return;
        const f = part(t, go, go + 0.62), up = spring(s * 1.05), air = 0.035 * Math.sin(t * 3.1 + c.seed), leap = 0.3 * Math.sin(Math.PI * part(s, 0, 0.36)), startled = last ? Math.sin(Math.PI * part(t, ORDERS.again + 0.05, ORDERS.again + 0.32)) : 0, ready = 1 - 0.16 * Math.sin(Math.PI * part(t, go - 0.16, go + 0.04));
        to.set(mix(card.left, card.right, (i + 0.8) / (count + 0.6)), card.bottom + 0.35 + 0.25 * (i % 2), 0.2); over.set(mix(from.x, to.x, 0.3) + 0.25, to.y * 0.35, 0.95); const k = f * f * (1.6 - 0.6 * f), a = 1 - k;
        c.root.position.copy(from).multiplyScalar(a * a).addScaledVector(over, 2 * k * a).addScaledVector(to, k * k); c.root.position.y += (0.05 + air) * (1 - f) + leap + 0.14 * startled;
        const lost = last ? part(t, ORDERS.go + 0.35, ORDERS.go + 0.5) * (1 - part(t, ORDERS.again + 0.02, ORDERS.again + 0.12)) : 0, listens = part(t, ORDERS.straight - 0.05 + i * 0.05, ORDERS.straight + 0.15 + i * 0.05), wantYaw = f > 0 ? Math.atan2(to.x - from.x, 0.9) : lost ? 0.75 * Math.sin((t - ORDERS.go) * 5.2) : mix(-0.35, -0.72, listens);
        c.yaw += (wantYaw - c.yaw) * (1 - Math.exp(-dt * 11)); c.salute += ((listens && t < ORDERS.go + 0.1 + (last ? 0.25 : 0) ? 1 : 0) - c.salute) * (1 - Math.exp(-dt * 20)); c.cheer += ((f > 0 || startled > 0.1 || s < 0.5 ? 1 : 0) - c.cheer) * (1 - Math.exp(-dt * 16));
        const tall = TALL * up * (1 - 0.94 * part(f, 0.62, 1)), press = ready * (1 + 0.16 * startled) * (1 + 0.04 * Math.exp(-6 * Math.max(0, t - ORDERS.straight)) * Math.sin(20 * (t - ORDERS.straight)) * listens); c.root.scale.set(tall / Math.sqrt(press), tall * press, tall / Math.sqrt(press)); c.root.rotation.set(0.5 * Math.sin(Math.PI * part(f, 0, 0.8)), c.yaw, 0.05 * Math.sin(t * 2.3 + c.seed) * (1 - listens) - 0.16 * lost * Math.sin((t - ORDERS.go) * 5.2));
        for (const [side, poses] of Object.entries(c.arm)) { poses[0] = side === "R" ? c.salute : 0; poses[1] = c.cheer * (1 - (side === "R" ? c.salute : 0)); } c.top.rotation.z = 0.14 * Math.sin(t * 6 + c.seed) * (0.4 + f) + 0.25 * leap;
        const blink = Math.sin(t * 1.3 + c.seed * 3) > 0.985; c.glass.emissiveMap = startled > 0.05 || (lost && t > ORDERS.go + 0.75) ? look.wide : f > 0 || s < 0.75 ? look.glad : blink ? look.shut : look.open;
        c.root.visible = tall > 0.004; const low = c.root.position.y; c.shade.visible = c.root.visible; c.shade.position.set(c.root.position.x, 0.004, c.root.position.z + 0.02); c.shade.scale.setScalar(up); c.shade.material.opacity = 0.55 * clamp(1 - low * 1.6);
        if (f === 1) { c.gone = true; c.root.visible = c.shade.visible = false; c.puff.at(at.copy(to)); }
      });
    },
  };
  return crewApi;
}
