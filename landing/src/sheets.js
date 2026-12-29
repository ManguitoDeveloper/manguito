import * as THREE from "three";

// What is written on the things he holds. Everything is drawn here, so it is sharp and changes while he works.
const INK = "#26241f", SOFT = "#cfc9ba", GREEN = "#2f8f2a", MANGO = "#f56f0b", RED = "#c9160c", sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4; g.lineCap = g.lineJoin = "round"; return { g, map }; };
const bar = (g, x, y, w, h, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, Math.min(w, h) / 2); g.fill(); }, tick = (g, x, y, s, color, thick) => { g.strokeStyle = color; g.lineWidth = thick; g.beginPath(); g.moveTo(x, y + s * 0.5); g.lineTo(x + s * 0.38, y + s * 0.86); g.lineTo(x + s, y + s * 0.08); g.stroke(); };
const paper = (g, w, h, fill = "#fffdf6") => { g.fillStyle = fill; g.fillRect(0, 0, w, h); };
/** draw(lines, all, code): how many of its five lines are written. all: every one is ticked. code: with its code in the corner. */
export const clipboard = () => {
  const { g, map } = sheet(320, 408), draw = (lines, all = false, code = false) => {
    paper(g, 320, 408); bar(g, 28, 30, 150, 18, INK); for (let i = 0; i < 5; i++) {
      const y = 82 + i * 52, much = Math.min(1, Math.max(0, lines - i)); g.strokeStyle = "#8d8676"; g.lineWidth = 5; g.beginPath(); g.roundRect(28, y, 30, 30, 7); g.stroke(); if (much === 1) tick(g, 32, y - 4, 32, GREEN, 9); if (!much) continue;
      const long = (code && i > 2 ? 110 : [205, 170, 220, 150, 190][i]) * much; g.strokeStyle = "#3b4a7a"; g.lineWidth = 6; g.beginPath(); for (let x = 0; x <= long; x += 4) g.lineTo(76 + x, y + 15 + 6 * Math.sin(x * 0.33 + i) * (0.6 + 0.4 * Math.sin(x * 0.11 + i * 2))); g.stroke();
    }
    if (code) { const n = 9, s = 9, x0 = 212, y0 = 298; g.fillStyle = INK; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const eye = (i, j) => a >= i && a < i + 3 && b >= j && b < j + 3, corner = eye(0, 0) || eye(6, 0) || eye(0, 6); if (corner ? !((a % 6) === 1 && (b % 6) === 1) : (a * 7 + b * 5 + a * b) % 3 === 0) g.fillRect(x0 + a * s, y0 + b * s, s + 0.5, s + 0.5); } }
    map.needsUpdate = true;
  };
  draw(0); return { map, draw };
};
export const phone = () => {
  const { g, map } = sheet(200, 412); let was = -1; const say = (x, y, w, mine) => { g.fillStyle = mine ? "#c9f5b0" : "#ffffff"; g.beginPath(); g.roundRect(x, y, w, 58, 18); g.fill(); bar(g, x + 16, y + 17, w - 46, 8, "#5c6b5a"); bar(g, x + 16, y + 34, w - 72, 8, "#5c6b5a"); };
  const draw = (n) => { if (n === was) return; was = n; paper(g, 200, 412, "#ece2d2"); g.fillStyle = "#0b6b45"; g.fillRect(0, 0, 200, 62); g.fillStyle = MANGO; g.beginPath(); g.arc(36, 34, 16, 0, 7); g.fill(); bar(g, 62, 28, 84, 11, "#fff"); if (n > 0) say(14, 84, 138, false); if (n > 1) say(44, 162, 142, true); if (n > 2) say(14, 240, 150, false); bar(g, 14, 360, 172, 34, "#fff"); map.needsUpdate = true; };
  draw(0);
  /** A message that floats up out of it. */
  const bubble = (i) => { const c = document.createElement("canvas"); c.width = 192; c.height = 144; const b = c.getContext("2d"), fill = ["#ffffff", "#25b35a", "#ffffff"][i], ink = i === 1 ? "#ffffff" : "#053a26"; b.fillStyle = fill; b.strokeStyle = "#053a26"; b.lineWidth = 7; b.lineJoin = "round"; b.beginPath(); b.roundRect(12, 12, 168, 92, 40); b.fill(); b.stroke(); b.beginPath(); b.moveTo(48, 98); b.lineTo(40, 132); b.lineTo(84, 101); b.fill(); b.stroke(); b.beginPath(); b.roundRect(16, 16, 160, 84, 36); b.fill(); if (i === 2) { b.fillStyle = "#f0436a"; b.beginPath(); b.moveTo(96, 84); b.bezierCurveTo(50, 56, 66, 26, 96, 46); b.bezierCurveTo(126, 26, 142, 56, 96, 84); b.fill(); } else if (i === 1) tick(b, 74, 38, 42, ink, 12); else for (const x of [60, 96, 132]) { b.fillStyle = ink; b.beginPath(); b.arc(x, 58, 10, 0, 7); b.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map, draw, bubble };
};
export const resume = () => {
  const { g, map } = sheet(384, 500); paper(g, 384, 500, "#fffefb"); g.strokeStyle = "#bdb6a6"; g.lineWidth = 5; g.strokeRect(2, 2, 380, 496); g.fillStyle = MANGO; g.beginPath(); g.arc(62, 66, 32, 0, 7); g.fill(); g.fillStyle = "#17171a"; g.beginPath(); g.roundRect(40, 50, 44, 26, 12); g.fill(); g.fillStyle = "#dff0ff"; for (const x of [50, 67]) g.fillRect(x, 57, 7, 12);
  g.fillStyle = INK; g.textBaseline = "middle"; const write = () => { g.fillStyle = "#fffefb"; g.fillRect(108, 34, 260, 66); g.fillStyle = INK; g.font = '800 34px "Manguito", sans-serif'; g.fillText("Daniel", 110, 54); bar(g, 110, 80, 170, 10, MANGO); map.needsUpdate = true; }; write(); document.fonts?.ready.then(write);
  for (const [y, rows] of [[132, 3], [256, 4], [404, 2]]) { bar(g, 30, y, 96, 13, INK); for (let i = 0; i < rows; i++) bar(g, 30, y + 28 + i * 21, [320, 292, 306, 240][i], 9, SOFT); } map.needsUpdate = true; return { map };
};
export const agenda = () => {
  const { g, map } = sheet(640, 420); let was = "", now = null, done = 0;
  const line = (x, y, long, seed) => { g.beginPath(); for (let a = 0; a <= long; a += 4) g.lineTo(x + a, y + 7 * Math.sin(a * 0.31 + seed) * (0.6 + 0.4 * Math.sin(a * 0.12 + seed * 2))); g.stroke(); }, word = (text, x, y, size, color, weight = 700) => { g.fillStyle = color; g.font = `${weight} ${size}px "Manguito", sans-serif`; g.fillText(text, x, y); };
  const show = () => {
    paper(g, 640, 420); g.fillStyle = "#e9e3d2"; g.fillRect(314, 0, 12, 420); if (!now) { map.needsUpdate = true; return; } const { d, time, day, month } = now, one = Math.min(1, done), two = Math.min(1, Math.max(0, done - 1));
    // the day on the left page, its hours on the right one
    g.textAlign = "center"; g.textBaseline = "middle"; word(day, 157, 74, 40, RED); g.save(); g.beginPath(); g.rect(0, 100, 24 + 280 * one, 200); g.clip(); word(String(d.getDate()), 157, 196, 170, INK, 800); g.restore(); word(month, 157, 326, 34, INK, 600);
    for (let i = 0; i < 6; i++) { g.fillStyle = SOFT; g.fillRect(352, 76 + i * 56, 256, 3); } g.strokeStyle = "#3b4a7a"; g.lineWidth = 6; line(356, 54, 130 * one, 1); line(356, 334, 90, 4);
    if (time && two > 0) { g.globalAlpha = two; bar(g, 344, 168, 272, 84, GREEN); word(time, 494, 212, 40, "#fff"); tick(g, 366, 190, 40, "#fff", 9); g.globalAlpha = 1; } map.needsUpdate = true;
  };
  show(); return { map, /** How much of it is written: 1 the day, 2 the time too. */ write(much) { done = much; show(); }, /** d: the day. time: the hour that was picked, or nothing. day and month: their names. Answers whether something changed. */ draw(d, time, { day, month } = {}) { const next = `${+d}${time}${day}`; if (next === was) return false; was = next; now = { d, time, day, month }; done = 0; show(); return true; } };
};
