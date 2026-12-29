import * as THREE from "three";
import { box, canvas, group, mesh, still } from "./kit.js";

// What people say and what he makes of it: bubbles, and the cards they turn into. Nothing here moves on its own: every picture says again what is there.
const MOST = { dots: 3, yes: 2, note: 2, ask: 2, card: 4 };
export function createTalk({ scene, front, paint }) {
  const face = (draw) => { const { g, map } = canvas(192, 128); g.fillStyle = g.strokeStyle = "#0b6b45"; draw(g); return new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }); }, body = (tone, look) => { const g = still(group(mesh(box(0.34, 0.23, 0.07, 0.034, 6), paint(tone)), mesh(new THREE.ConeGeometry(0.045, 0.1, 18), paint(tone), [-0.07, -0.13, 0], [0, 0, Math.PI - 0.35]))), f = mesh(new THREE.PlaneGeometry(0.3, 0.2), look, [0, 0, 0.0365]); f.castShadow = f.receiveShadow = false; g.add(f); return g; };
  const LOOK = {
    dots: ["cream", (g) => { for (const x of [48, 96, 144]) { g.beginPath(); g.arc(x, 64, 15, 0, 7); g.fill(); } }], yes: ["sun", (g) => { g.lineWidth = 22; g.beginPath(); g.moveTo(58, 66); g.lineTo(86, 94); g.lineTo(136, 34); g.stroke(); }],
    ask: ["cream", (g) => { g.font = "900 112px Manguito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("?", 96, 68); }],
    note: ["cream", (g) => { g.fillStyle = "#f56f0b"; g.beginPath(); g.roundRect(22, 34, 56, 60, 14); g.fill(); g.lineWidth = 11; g.beginPath(); g.moveTo(92, 64); g.lineTo(114, 64); g.moveTo(105, 52); g.lineTo(117, 64); g.lineTo(105, 76); g.stroke(); g.fillStyle = "#6cc23c"; g.beginPath(); g.roundRect(128, 34, 56, 60, 14); g.fill(); }],
  }, made = {}, used = {};
  const page = (() => { const { g, map } = canvas(120, 160); g.fillStyle = "#fffdf4"; g.fillRect(0, 0, 120, 160); g.fillStyle = "#f56f0b"; g.fillRect(0, 0, 120, 38); g.fillStyle = "#0b6b45"; for (const [y, w] of [[60, 84], [84, 64], [108, 78], [132, 46]]) { g.beginPath(); g.roundRect(16, y, w, 11, 5); g.fill(); } return new THREE.MeshStandardMaterial({ map, roughness: 0.8, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.22 }); })();
  const card = () => { const g = group(mesh(box(0.15, 0.2, 0.014, 0.01, 2), paint("cream")), mesh(new THREE.PlaneGeometry(0.138, 0.186), page, [0, 0, 0.0078]), mesh(new THREE.PlaneGeometry(0.138, 0.186), page, [0, 0, -0.0078], [0, Math.PI, 0])); return g; };
  for (const [k, n] of Object.entries(MOST)) { const look = k === "card" ? null : face(LOOK[k][1]); made[k] = Array.from({ length: n }, () => { const o = k === "card" ? card() : body(LOOK[k][0], look); o.traverse((m) => { m.castShadow = m.receiveShadow = false; }); o.visible = false; scene.add(o); return o; }); used[k] = 0; }
  const talk = {
    mine: true,
    clear() { for (const k in made) { used[k] = 0; for (const o of made[k]) o.visible = false; } },
    /** Shows one: what it is, where, how big and which way it looks. The ones near you go over him, who is drawn last. */
    show(kind, at, size = 1, yaw = 0, roll = 0) { const o = made[kind][used[kind]]; if (!talk.mine || !o || size < 0.01) return null; used[kind]++; o.visible = true; const by = at.z > 0.3 ? front : scene; if (o.parent !== by) by.add(o); o.position.copy(at); o.scale.setScalar(size); o.rotation.set(0, yaw, roll); return o; },
  };
  return talk;
}
