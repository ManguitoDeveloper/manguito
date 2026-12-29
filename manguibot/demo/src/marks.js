import * as THREE from "three";

const INK = { heart: "#ff4f7b", z: "#3f7bff", ask: "#3f7bff", lines: "#ff8a00", star: "#ffb400", spark: "#ffb400", flower: "#ff7fa8", scribble: "#7a5cff", glint: "#cde0fa", rise: "#86bd45" };
const RISE = ["m428.96 247.76 5.87 8.48a7.8 7.8 0 0 0 7.49 3.26c15.87-2.35 66.74-13.99 92.04-68.33l-31.56-16s-10.04 47.29-71.55 65.93a4.37 4.37 0 0 0-2.3 6.66Z", "m530.03 151.93-44.9 17.23a6.15 6.15 0 0 0-.78 11.11l56.11 31.15a6.15 6.15 0 0 0 9.02-6.54l-9.11-47.22a7.7 7.7 0 0 0-10.33-5.74Z"]; // the arrow next to Crediman
const petals = (g, r, n) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; g.moveTo(Math.cos(a) * r + 30, Math.sin(a) * r); g.arc(Math.cos(a) * r, Math.sin(a) * r, 30, 0, 7); } };
// Each picture is drawn around (0,0) in a 256 square.
const DRAW = {
  heart(g) { g.moveTo(0, 74); g.bezierCurveTo(-118, -8, -70, -96, 0, -36); g.bezierCurveTo(70, -96, 118, -8, 0, 74); g.closePath(); return "fill"; },
  z(g) { g.moveTo(-58, -62); g.lineTo(58, -62); g.lineTo(-58, 62); g.lineTo(58, 62); },
  ask(g) { g.arc(0, -40, 42, Math.PI * 1.05, Math.PI * 2.35); g.quadraticCurveTo(0, 12, 0, 34); g.moveTo(0, 84); g.lineTo(0, 85); },
  lines(g) { for (const a of [-1.25, -0.72, -0.2]) { g.moveTo(-80 + Math.cos(a) * 66, 70 + Math.sin(a) * 66); g.lineTo(-80 + Math.cos(a) * 138, 70 + Math.sin(a) * 138); } },
  star(g) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 38 : 84; g[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); return "fill"; },
  spark(g) { for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; g[i ? "lineTo" : "moveTo"](Math.cos(a) * 88, Math.sin(a) * 88); g.quadraticCurveTo(0, 0, Math.cos(a + Math.PI / 2) * 88, Math.sin(a + Math.PI / 2) * 88); } g.closePath(); return "fill"; },
  glint(g) { return DRAW.spark(g); },
  rise(g) { g.scale(1.6, 1.6); g.translate(-492, -205); g.fillStyle = INK.rise; for (const d of RISE) g.fill(new Path2D(d)); return "done"; },
  flower(g) { petals(g, 40, 5); return "fill"; },
  scribble(g) { for (let i = 0; i <= 90; i++) { const t = i / 90, a = t * 25, r = 18 + 34 * Math.sin(t * Math.PI); g[i ? "lineTo" : "moveTo"](50 - 95 * t + Math.cos(a) * r, -46 + 100 * t + Math.sin(a) * r * 0.8); } return "thin"; },
};
const picture = (name) => {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d"); g.lineCap = g.lineJoin = "round";
  g.save(); g.translate(128, 128); g.beginPath();
  const kind = DRAW[name](g);
  g.strokeStyle = g.fillStyle = INK[name]; g.lineWidth = kind === "thin" ? 11 : kind === "fill" ? 10 : 26;
  if (kind === "fill") g.fill();
  if (kind !== "done") g.stroke(); g.restore();
  if (name === "flower") { g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(128, 128, 22, 0, 7); g.fill(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  return map;
};

// [picture, x, y, size, move, delay]: x to the viewer's right of the head, delay in seconds after the state starts.
const MARKS = {
  love: [["heart", 0.36, 0.95, 0.17, "float", 0.3], ["heart", 0.5, 0.82, 0.11, "float", 0.55]],
  happy: [["flower", 0.38, 0.98, 0.15, "sway", 0.35], ["flower", 0.5, 0.86, 0.1, "sway", 0.5]],
  wavethumb: [["glint", -0.66, 1.12, 0.19, "blink", 0.55], ["glint", -0.5, 0.98, 0.09, "blink", 0.75], ["rise", 0.62, 0.92, 0.28, "rise", 0.7], ["glint", 0.82, 0.62, 0.1, "blink", 0.95]],
  thanks: [["heart", 0.42, 0.95, 0.13, "float", 0.8]],
  giggle: [["lines", 0.4, 0.98, 0.17, "blink", 0.2]],
  surprised: [["lines", 0.38, 1.0, 0.2, "blink", 0.25]],
  curious: [["ask", 0.38, 1.0, 0.2, "sway", 0.4]],
  thinking: [["ask", 0.38, 1.0, 0.18, "sway", 1]],
  wink: [["star", 0.46, 0.8, 0.13, "sway", 0.45]],
  excited: [["spark", 0.42, 0.98, 0.15, "blink", 0.3], ["spark", -0.5, 0.72, 0.1, "blink", 0.5]],
  success: [["spark", 0.42, 0.98, 0.15, "blink", 0.4], ["spark", 0.54, 0.8, 0.09, "blink", 0.6]],
  dizzy: [["scribble", 0.4, 1.0, 0.2, "sway", 0.4]],
  sleepy: [0, 1, 2].map((i) => ["z", 0.24, 0.98, 0.2, "drift", 1.4, i / 3]),
};

/** Comic marks beside the head: hearts, a question mark, sparkles, drifting Zs. */
export function createMarks(model, body) {
  const maps = Object.fromEntries(Object.keys(DRAW).map((n) => [n, picture(n)]));
  const sprites = Object.entries(MARKS).flatMap(([state, list]) => list.map(([name, x, y, size, move, delay, phase = 0]) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: maps[name], transparent: true, depthTest: false, toneMapped: false, opacity: 0 }));
    const home = body.worldToLocal(model.localToWorld(new THREE.Vector3(x, y, 0.12)));
    sprite.renderOrder = 9; sprite.visible = false; body.add(sprite);
    return { state, sprite, home, size, move, delay, phase, on: 0, kick: 0 };
  }));
  let clock = 0;
  return {
    /** Darkens one of the pictures, for a page of nearly its own colour. */
    tint(name, color) { for (const m of sprites) if (m.sprite.material.map === maps[name]) m.sprite.material.color.set(color); },
    /** since: seconds the state has been playing, ending: true once it is on its way back to neutral. */
    update(dt, state, since, ending) {
      clock += dt;
      for (const m of sprites) {
        const want = m.state === state && since > m.delay && !ending ? 1 : 0;
        m.kick += ((want - m.on) * 420 - m.kick * 20) * Math.min(dt, 0.03); m.on += m.kick * Math.min(dt, 0.03);
        m.sprite.visible = m.on > 0.02;
        if (!m.sprite.visible) continue;
        const t = (clock / 3.6 + m.phase) % 1, s = m.sprite, wave = Math.sin(clock * 3 + m.home.x * 20);
        let size = m.size * m.on, fade = 1;
        s.position.copy(m.home);
        s.material.rotation = 0;
        if (m.move === "float") { s.position.y += wave * 0.02; size *= 1 + 0.1 * Math.max(0, Math.sin(clock * 7 + m.home.y * 9)) ** 2; s.material.rotation = -0.2 + wave * 0.08; }
        else if (m.move === "sway") { s.position.y += wave * 0.012; s.material.rotation = wave * 0.16; }
        else if (m.move === "rise") { const go = Math.max(0, Math.sin((since - m.delay) * 4.2)) ** 2 * 0.05 - 0.14 * (1 - m.on); s.position.x += go * 0.8; s.position.y += go; } // it shoots up and keeps pushing
        else if (m.move === "blink") size *= 0.88 + 0.18 * Math.sin(clock * 9 + m.home.x * 12);
        else { s.position.x += 0.3 * t + Math.sin(t * 9 + m.phase * 9) * 0.03; s.position.y += 0.42 * t; s.material.rotation = Math.sin(t * 7 + m.phase * 6) * 0.2; size *= 0.35 + 0.65 * t; fade = Math.min(1, t * 6) * Math.min(1, (1 - t) * 3.5); }
        s.scale.setScalar(size); s.material.opacity = Math.min(1, m.on * 1.4) * fade;
      }
    },
  };
}
