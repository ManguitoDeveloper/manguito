import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// What every machine is made of: the colours of the brand on painted metal, and rounded shapes.
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), part = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => x * x * (3 - 2 * x), mix = (a, b, k) => a + (b - a) * k;
/** Up from a to b, there until c, back down at d. */
export const there = (t, a, b, c, d) => soft(part(t, a, b)) * (1 - soft(part(t, c, d)));
/** From 0 to 1 with a small jump past it. */
export const spring = (t) => (t <= 0 ? 0 : 1 - Math.exp(-9 * t) * (Math.cos(15 * t) + 0.6 * Math.sin(15 * t)));

/** The places on the belt. TOP: its height, GAP: from one stop to the next, WIDE: half its width. */
export const TOP = 0.46, GAP = 4.8, WIDE = 0.3;

const PAINT = {
  mango: ["#f0680a", 0.34, 0, 0.6], amber: ["#ffa216", 0.34, 0, 0.6], sun: ["#ffd21f", 0.34, 0, 0.6], cream: ["#fff3d6", 0.42, 0, 0.35], forest: ["#0a5a38", 0.38, 0, 0.5], palm: ["#0f7d50", 0.38, 0, 0.5],
  knit: ["#2f5f9e", 0.95, 0, 0, 1], knitcuff: ["#264d84", 0.95, 0, 0, 1], tweed: ["#c08a45", 0.95, 0, 0, 1], thread: ["#6b4526", 0.9, 0, 0], canvas: ["#c9a46a", 0.92, 0, 0, 1], leather: ["#7a4a26", 0.55, 0, 0.15], wool: ["#0f6b46", 0.95, 0, 0, 1], felt: ["#c2321f", 0.95, 0, 0, 1], feltline: ["#7d1c10", 0.9, 0, 0], serge: ["#24386a", 0.9, 0, 0, 1], towel: ["#4f7fd6", 0.95, 0, 0, 1],
  dark: ["#22232e", 0.5, 0, 0.3], rubber: ["#2b2c36", 0.78, 0, 0], steel: ["#c9ced6", 0.28, 0.9, 0], brass: ["#e9b44c", 0.28, 0.9, 0], red: ["#d8331f", 0.34, 0, 0.6], card: ["#d79a56", 0.85, 0, 0], tape: ["#f2d9a4", 0.6, 0, 0.1], wood: ["#c98a4b", 0.62, 0, 0.12], blue: ["#5f8fe8", 0.36, 0, 0.5], grey: ["#8f95a6", 0.5, 0, 0.2], navy: ["#25407a", 0.42, 0, 0.4], lime: ["#8edb5c", 0.36, 0, 0.5], lens: ["#bfe9ff", 0.08, 0, 1],
};
/** Cloth: its threads, as small bumps that fade out before they are too small to see. */
const woven = (s) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vThread;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvThread = position * 380.0;");
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vThread;").replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nfloat seen = 1.0 - smoothstep(0.5, 1.8, length(fwidth(vThread))); float weave = sin(vThread.x + vThread.y) * sin(vThread.z - vThread.y); normal = normalize(normal + seen * 0.22 * vec3(cos(vThread.x + vThread.y), cos(vThread.z - vThread.y), 0.0)); diffuseColor.rgb *= 1.0 + seen * 0.1 * weave;");
};
export function createPaint(reflections) {
  const made = {};
  return (name) => (made[name] ??= (() => { const [color, roughness, metalness, clearcoat, cloth] = PAINT[name], made2 = Object.assign(new THREE.MeshPhysicalMaterial({ color, roughness, metalness, clearcoat, clearcoatRoughness: 0.22, envMap: reflections, envMapIntensity: metalness ? 1 : cloth ? 0.3 : 0.5 }), { name }); if (cloth) { made2.onBeforeCompile = woven; made2.customProgramCacheKey = () => "cloth"; } return made2; })());
}
export const glow = (color, power = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), toneMapped: false });

export const box = (w, h, d, r = 0.03, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
/** A turned shape: [radius, height] from the bottom up. */
export const lathe = (points, seg = 32) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg);
/** A cylinder with soft edges, standing on 0. */
export const drum = (r, h, edge = 0.012, seg = 32) => { const e = Math.min(edge, h / 2, r), a = [0, 0.25, 0.5, 0.75, 1].map((k) => (k * Math.PI) / 2); return lathe([[0, 0], ...a.map((v) => [r - e + e * Math.sin(v), e - e * Math.cos(v)]), ...a.map((v) => [r - e + e * Math.cos(v), h - e + e * Math.sin(v)]), [0, h]], seg); };
export const tube = (points, r, seg = 40, round = 14) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.4), seg, r, round, false);
export const ring = (r, thin, seg = 36, arc) => new THREE.TorusGeometry(r, thin, 12, seg, arc);
export const ball = (r, seg = 24) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7));

export const mesh = (geometry, material, at = [0, 0, 0], turn = [0, 0, 0]) => { const m = new THREE.Mesh(geometry, material); m.position.set(...at); m.rotation.set(...turn); m.castShadow = m.receiveShadow = true; return m; };
export const group = (...children) => { const g = new THREE.Group(); if (children.length) g.add(...children); return g; };
/** Everything in it that never moves becomes one piece per colour. Children marked with userData.moves stay as they are. */
export function still(root) {
  root.updateMatrixWorld(true); const back = root.matrixWorld.clone().invert(), by = new Map(), gone = [], moving = (o) => { for (let p = o; p && p !== root; p = p.parent) if (p.userData.moves) return true; return false; };
  root.traverse((o) => { if (!o.isMesh || moving(o)) return; const g = o.geometry.clone().applyMatrix4(back.clone().multiply(o.matrixWorld)), flat = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(flat.attributes)) if (!["position", "normal"].includes(n)) flat.deleteAttribute(n); if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(flat); gone.push(o); });
  gone.forEach((o) => o.removeFromParent()); for (const [material, list] of by) root.add(mesh(mergeGeometries(list), material)); return root;
}
export const moves = (o) => { o.userData.moves = true; return o; };
export const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; g.lineCap = g.lineJoin = "round"; return { c, g, map }; };
