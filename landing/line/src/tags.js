import * as THREE from "three";
import { TOP, WIDE, canvas } from "./kit.js";

// The name of each trade, on a small plate on the front of the belt, under the one who does it.
const TALL = 0.142, PIXELS = 96, GAP = 0.05, COLORS = { explores: "#c9a46a", researches: "#e9b44c", plans: "#ffd21f", explains: "#c08a45", designs: "#d8331f", builds: "#ffa216", stores: "#5f8fe8", reviews: "#17a35b", guards: "#25407a", tests: "#0f7d50", launches: "#ffd21f", keeps: "#5f8fe8" };
export function createTags({ scene, names }) {
  const made = new Map(), pool = [], look = (word, color) => { const k = word + color; if (made.has(k)) return made.get(k); const probe = canvas(8, 8).g; probe.font = "800 60px Manguito, sans-serif"; const w = Math.ceil(probe.measureText(word).width) + 78, { g, map } = canvas(w, PIXELS); g.fillStyle = "#053a26"; g.beginPath(); g.roundRect(0, 0, w, PIXELS, 26); g.fill(); g.fillStyle = "#fffbe8"; g.beginPath(); g.roundRect(5, 5, w - 10, PIXELS - 10, 22); g.fill(); g.fillStyle = color; g.beginPath(); g.arc(35, PIXELS / 2, 13, 0, 7); g.fill(); g.fillStyle = "#053a26"; g.font = "800 60px Manguito, sans-serif"; g.textBaseline = "middle"; g.fillText(word, 58, PIXELS / 2 + 4); map.needsUpdate = true; const one = { map, wide: (w / PIXELS) * TALL }; made.set(k, one); return one; };
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false })); m.visible = false; m.renderOrder = 4; scene.add(m); pool.push(m); }
  let next = 0; const row = [];
  return {
    clear() { next = 0; for (const m of pool) m.visible = false; },
    /** g.stands: where the plate of somebody who goes far stays, from the middle of the stop. x: the middle of the stop. least: how far to the left there is room. on: how much of them you see. */
    put(x, crew, least, on) {
      if (on < 0.02) return; row.length = 0; for (const g of crew) if (g.trade && g.root.visible) row.push({ at: g.stands ?? g.root.position.x - x, ...look(names()[g.trade], COLORS[g.trade]) }); row.sort((a, b) => a.at - b.at); let edge = least;
      for (const r of row) { r.at = Math.max(r.at, edge + r.wide / 2); edge = r.at + r.wide / 2 + GAP; } let right = 1.27; for (const r of [...row].reverse()) { r.at = Math.min(r.at, right - r.wide / 2); right = r.at - r.wide / 2 - GAP; }
      for (const r of row) { const m = pool[next++]; if (!m) return; m.visible = true; m.material.map = r.map; m.material.opacity = on; m.scale.set(r.wide, TALL, 1); m.position.set(x + r.at, TOP - 0.078, WIDE + 0.095); }
    },
  };
}
