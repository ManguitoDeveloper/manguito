// The stickers. Each one is its art plus a cut line worked out from the shape of the art: the same white all around, hollows closed and loose parts joined, so a blade can follow it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "./face.mjs";
import { BOOK, HAND, doc, him, icon, logo } from "./kit.mjs";

export const EDGE = 2, AIR = 7;
const INK = { cream: "#fffbe8", mango: "#f56f0b", sun: "#ffe22e", lime: "#8edb5c", forest: "#053a26", palm: "#0b6b45", bark: "#1d0b00", screen: "#1a1b26", moon: "#c0caf5", blue: "#7aa2f7", red: "#c2264b" };
const word = (text, back, ink, size, wide, more = "") => `<svg class="word ${more}" width="${size * wide / 10}mm" height="${size * 1.7}mm" viewBox="0 0 ${wide} 17"><text x="3" y="11.6" font-size="10" fill="${INK[ink]}" stroke="${INK[back]}" stroke-width="3.5" stroke-linejoin="round" paint-order="stroke">${text}</text></svg>`;
const thing = (name, back, ink, size) => `<span class="thing" style="width:${size}mm;height:${size}mm"><i style="color:${INK[back]}">${icon(name).replaceAll("<path ", '<path stroke="currentColor" stroke-width="3.4" stroke-linejoin="round" ')}</i><b style="color:${INK[ink]}">${icon(name)}</b></span>`;
const eyes = (mood, light, wide) => `<svg style="display:block;width:${wide}mm" viewBox="-62 -55 124 100">${screen({ mood, light, tall: 52 })}</svg>`;
const bot = (name, wide) => him(name, `style="width:${wide}mm"`);
/** [name, art, plate]. The plate is the colour behind the art: it fills the hollows, so no white shows inside a letter or an eye. The size is the one on the A6 sheet; on their own they can be as big as you want. */
export const SET = [
  ["wave", bot("big-wave", 45.5)], ["phone", bot("holds-phone", 36)], ["thumbs-up", bot("thumbsup", 43.5)], ["salute", bot("salute", 41.5)],
  ["d", logo("d-color", 'style="width:20mm"')], ["epale", word("¡Épale!", "forest", "sun", 10.5, 37), "forest"], ["got-it", word("Got it.", "sun", "bark", 10.5, 33), "sun"], ["and", word("a &amp;&amp; b", "screen", "blue", 10.5, 38), "screen"], ["dale", word("Dale", "mango", "cream", 11, 23, "hand"), "mango"],
  ["eyes-love", eyes("love", "pink", 25)], ["eyes-open", eyes("open", "moon", 22)],
  ["pizza", thing("pizza", "bark", "sun", 15), "bark"], ["rocket", thing("rocket", "blue", "cream", 15), "blue"], ["coffee", thing("coffee", "palm", "cream", 13), "palm"], ["then", word("=&gt;", "lime", "forest", 12.5, 13.3), "lime"], ["game", thing("game", "mango", "cream", 14), "mango"], ["code", word("&lt;/&gt;", "screen", "moon", 9.2, 20.3), "screen"], ["bolt", thing("bolt", "sun", "mango", 10.5), "sun"], ["heartbeat", thing("heartbeat", "red", "cream", 10.5), "red"], ["star", thing("star", "mango", "sun", 9.5), "mango"],
];
const LOOKS = HAND + ".word{display:block;overflow:visible;font-weight:900}.word:not(.hand){font-family:Manguito}.thing{position:relative;display:block}.thing b{position:relative;display:block}.thing i{position:absolute;inset:0}.icon{display:block;width:100%;height:100%;overflow:visible}";
/** One art alone on nothing, so its shape can be read. */
export const alone = (art) => doc("auto", `body{background:none}${LOOKS}.art{position:absolute;left:${AIR}mm;top:${AIR}mm;width:max-content}`, `<div class="art">${art}</div>`);

/** Runs in the page. Reads a picture and gives back the cut line in mm: points and an svg path. edge: the white around it. join: hollows and gaps under twice this are closed. */
export const cutter = async (picture, perMm, edge, join) => {
  const im = new Image(); im.src = picture; await im.decode(); const pad = Math.ceil(join * perMm), W = im.width + 2 * pad, H = im.height + 2 * pad, c = new OffscreenCanvas(W, H).getContext("2d"); c.drawImage(im, pad, pad); const px = c.getImageData(0, 0, W, H).data;
  const line = (f, n) => { const d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); let k = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; } return d; };
  const far = (inside) => { const g = Float64Array.from(inside, (v) => (v ? 0 : 1e9)); for (let x = 0; x < W; x++) { const col = new Float64Array(H); for (let y = 0; y < H; y++) col[y] = g[y * W + x]; const d = line(col, H); for (let y = 0; y < H; y++) g[y * W + x] = d[y]; } for (let y = 0; y < H; y++) g.set(line(g.slice(y * W, y * W + W), W), y * W); return g.map(Math.sqrt); };
  const art = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) art[i] = px[i * 4 + 3] > 127;
  const out = far(art), wide = (edge + join) * perMm, back = far(Uint8Array.from(out, (d) => d > wide)), level = back.map((d, i) => (out[i] > wide ? -1 : d) - join * perMm + 0.7);
  const at = (x, y) => level[y * W + x], next = new Map(), key = (p) => p.map((v) => v.toFixed(3)).join();
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const v = [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)], n = v.reduce((s, k, i) => s + (k > 0 ? 1 << i : 0), 0); if (!n || n === 15) continue;
    const mid = (i) => { const j = (i + 1) % 4, t = v[i] / (v[i] - v[j]), P = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]]; return [P[i][0] + (P[j][0] - P[i][0]) * t, P[i][1] + (P[j][1] - P[i][1]) * t]; };
    for (const [a, b] of { 1: [[0, 3]], 2: [[1, 0]], 3: [[1, 3]], 4: [[2, 1]], 5: [[0, 3], [2, 1]], 6: [[2, 0]], 7: [[2, 3]], 8: [[3, 2]], 9: [[0, 2]], 10: [[1, 0], [3, 2]], 11: [[1, 2]], 12: [[3, 1]], 13: [[0, 1]], 14: [[3, 0]] }[n]) next.set(key(mid(a)), mid(b));
  }
  const rings = []; while (next.size) { const ring = []; let k = next.keys().next().value; while (next.has(k)) { const p = next.get(k); next.delete(k); ring.push(p); k = key(p); } rings.push(ring); }
  const area = (r) => r.reduce((s, [x, y], i) => { const [u, w] = r[(i + 1) % r.length]; return s + x * w - u * y; }, 0) / 2; rings.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
  const outer = rings.filter((r) => Math.sign(area(r)) === Math.sign(area(rings[0])) && Math.abs(area(r)) > 0.3 * perMm * perMm).length, ring = rings[0], long = ring.map((p, i) => Math.hypot(p[0] - ring[(i + 1) % ring.length][0], p[1] - ring[(i + 1) % ring.length][1])), total = long.reduce((a, b) => a + b), many = Math.round(total / perMm / 0.7);
  const even = []; let i = 0, gone = 0; for (let k = 0; k < many; k++) { const want = (total * k) / many; while (gone + long[i] < want) gone += long[i++]; const t = (want - gone) / long[i], a = ring[i], b = ring[(i + 1) % ring.length]; even.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  const soft = even.map((_, k) => [0, 1].map((d) => ([1, 4, 6, 4, 1].reduce((s, w, j) => s + w * even[(k + j - 2 + many) % many][d], 0) / 16 + 0.5 - pad) / perMm)), n = (v) => +v.toFixed(3), P = (k) => soft[(k + many) % many];
  const d = `M${soft[0].map(n).join(" ")}${soft.map((_, k) => { const [a, b, e, f] = [P(k - 1), P(k), P(k + 1), P(k + 2)]; return `C${[b[0] + (e[0] - a[0]) / 6, b[1] + (e[1] - a[1]) / 6, e[0] - (f[0] - b[0]) / 6, e[1] - (f[1] - b[1]) / 6, e[0], e[1]].map(n).join(" ")}`; }).join("")}Z`;
  return { w: im.width / perMm, h: im.height / perMm, parts: outer, points: soft.map((p) => p.map(n)), d };
};
/** The art on its white, w x h mm. */
export const cutOut = ([name, art, plate], cut, more = "") => `<div class="sticker" data-name="${name}" style="width:${cut.w}mm;height:${cut.h}mm;${more}"><svg class="paper" viewBox="0 0 ${cut.w} ${cut.h}"><path d="${cut.d}" fill="#fff"/>${plate ? `<path d="${cut.plate}" fill="${INK[plate]}"/>` : ""}</svg><div class="art">${art}</div></div>`;
export const STICKER = `${LOOKS}.sticker{position:absolute}.sticker .paper{position:absolute;inset:0;width:100%;height:100%}.sticker .art{position:absolute;left:${AIR}mm;top:${AIR}mm}`;

/** Where the middle of each one goes and its turn: on the A6 sheet, and loose on a table of 148 x 122 mm. */
const ON_SHEET = { "phone": [24.19, 21.73, -2.91], "wave": [62.91, 24.08, -4.92], "eyes-love": [23.31, 57.2, -12.37], "d": [53.53, 54.81, -2.86], "epale": [23.78, 80.22, -7.9], "thumbs-up": [88.27, 45.62, 10.1], "dale": [77.16, 75.24, 12.87], "salute": [54.74, 92.73, 6.92], "got-it": [22.8, 98.54, -7.58], "and": [24.64, 117.09, 6.41], "eyes-open": [81.3, 97.93, -7.49], "code": [89.9, 13.6, -10], "coffee": [12, 135.33, -2.45], "pizza": [53.5, 120.03, -2.14], "game": [75.52, 119.37, -3.53], "rocket": [91.98, 132.99, -10.77], "then": [31.6, 134.77, -5.48], "heartbeat": [66.62, 136.23, 13.69], "star": [49.32, 137.82, -7.04], "bolt": [43.58, 11.58, -8.57] };
const ON_TABLE = { "phone": [72.64, 60.11, 3.75], "wave": [100.77, 46.23, -4.67], "epale": [61.69, 32.25, -10.05], "d": [48.62, 75.6, -6.27], "dale": [106.61, 77.52, -13.69], "thumbs-up": [88.13, 101.82, -14], "eyes-open": [29.45, 47.68, -8.87], "got-it": [57.85, 12.49, 0.76], "eyes-love": [17.3, 73.48, -0.32], "salute": [133.76, 40.24, 0.12], "and": [49.61, 103.52, -4.22], "code": [89.65, 13.79, 7.4], "pizza": [113.32, 97.09, -8.22], "game": [114.6, 14.33, 6.5], "rocket": [28.55, 24.13, -3.33], "then": [131.7, 68.23, -8.06], "coffee": [135.23, 90.18, -8.35], "star": [12.98, 32.89, -8.4], "bolt": [8.07, 50.68, -5.78], "heartbeat": [24.39, 94.3, -1.33] };
const turned = (cut, [x, y, turn]) => { const a = (turn * Math.PI) / 180, [c, s] = [Math.cos(a), Math.sin(a)]; return cut.points.map(([u, v]) => [x + (u - cut.w / 2) * c - (v - cut.h / 2) * s, y + (u - cut.w / 2) * s + (v - cut.h / 2) * c]); };
/** What a print shop would send back: a cut in two parts, two cuts closer than 2 mm, or one closer than 3 mm to the edge. */
export const check = (cuts) => {
  const all = SET.map(([name]) => [name, turned(cuts[name], ON_SHEET[name])]), bad = SET.filter(([name]) => cuts[name].parts !== 1).map(([name]) => `${name} is cut in ${cuts[name].parts} parts`);
  for (const [i, [a, pa]] of all.entries()) {
    if (pa.some(([x, y]) => x < 3 || y < 3 || x > 102 || y > 145)) bad.push(`${a} is too close to the edge`);
    for (const [b, pb] of all.slice(i + 1)) if (pa.some(([x, y]) => pb.some(([u, v]) => Math.hypot(x - u, y - v) < 1.95))) bad.push(`${a} touches ${b}`);
  }
  if (bad.length) throw new Error(`Stickers: ${bad.join(", ")}`);
};
const place = (cuts, spots, shift = 0) => SET.map((one) => { const [x, y, turn] = spots[one[0]], cut = cuts[one[0]]; return cutOut(one, cut, `left:${x + shift - cut.w / 2}mm;top:${y + shift - cut.h / 2}mm;rotate:${turn}deg`); }).join("");
const knife = (d, more = "") => `<path d="${d}" ${more} fill="none" stroke="#ec008c" stroke-width=".25"/>`;
const knives = (cuts, shift) => SET.map(([name]) => { const cut = cuts[name], [x, y, turn] = ON_SHEET[name]; return knife(cut.d, `transform="translate(${x + shift} ${y + shift}) rotate(${turn}) translate(${-cut.w / 2} ${-cut.h / 2})"`); }).join("");
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}mm" height="${h}mm">${body}</svg>`;
const PAGE = `${STICKER}.leaf{position:relative;overflow:hidden;break-after:page}.leaf>svg{display:block}`;
/** The A6 sheet with 3 mm to cut: page one is the picture, page two the lines for the blade. */
export const sheet = (cuts) => doc("111mm 154mm", PAGE, `<div class="leaf" style="width:111mm;height:154mm;background:#053a26">${place(cuts, ON_SHEET, 3)}</div><div class="leaf" style="width:111mm;height:154mm">${svg(111, 154, knives(cuts, 3))}</div>`);
export const sheetCut = (cuts) => svg(105, 148, knives(cuts, 0));
export const oneCut = (cut) => svg(+cut.w.toFixed(2), +cut.h.toFixed(2), knife(cut.d));
export const stickerSvg = ([, art, plate], cut) => {
  if (art.includes('data-file="assets/mascot/')) return null;
  const back = `<path d="${cut.d}" fill="#fff"/>${plate ? `<path d="${cut.plate}" fill="${INK[plate]}"/>` : ""}`;
  const cutLayer = `<g id="cut-line" display="none">${knife(cut.d)}</g>`;
  let artLayer = "";
  if (art.includes('data-file="logo/')) {
    const file = art.match(/data-file="logo\/([^"]+)"/)[1];
    const wide = +art.match(/width:([\d.]+)mm/)[1];
    const raw = readFileSync(join(BOOK, "../brand/logo/svg", file), "utf8");
    const [vx, vy, vw] = raw.match(/viewBox="([^"]+)"/)[1].trim().split(/[\s,]+/).map(Number);
    const styleMatch = raw.match(/<svg[^>]*\sstyle="([^"]+)"/);
    const styleAttr = styleMatch ? ` style="${styleMatch[1]}"` : "";
    const inner = raw.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/\s+affinity:\w+="[^"]*"/g, "").trim();
    const k = +(wide / vw).toFixed(6);
    artLayer = `<g transform="translate(${AIR} ${AIR}) scale(${k}) translate(${-vx} ${-vy})"${styleAttr}>${inner}</g>`;
  } else if (art.startsWith('<span class="thing"')) {
    const size = +art.match(/width:([\d.]+)mm/)[1];
    const backColor = art.match(/<i style="color:([^"]+)"/)[1];
    const inkColor = art.match(/<b style="color:([^"]+)"/)[1];
    const iconSvg = art.match(/<b[^>]*>([\s\S]*?)<\/b>/)[1];
    const [vx, vy, vw] = iconSvg.match(/viewBox="([^"]+)"/)[1].trim().split(/[\s,]+/).map(Number);
    const inner = iconSvg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").trim();
    const k = +(size / vw).toFixed(6);
    const shift = vx || vy ? ` translate(${-vx} ${-vy})` : "";
    artLayer = `<g transform="translate(${AIR} ${AIR}) scale(${k})${shift}"><g fill="${backColor}" stroke="${backColor}" stroke-width="3.4" stroke-linejoin="round">${inner}</g><g fill="${inkColor}">${inner}</g></g>`;
  } else {
    const openTag = art.match(/<svg[^>]*>/)[0];
    const [vx, vy, vw] = openTag.match(/viewBox="([^"]+)"/)[1].trim().split(/[\s,]+/).map(Number);
    const wide = +openTag.match(/(?:width="|width:)([\d.]+)mm/)[1];
    const inner = art.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").trim();
    const k = +(wide / vw).toFixed(6);
    const shift = vx || vy ? ` translate(${-vx} ${-vy})` : "";
    const isWord = /class="[^"]*\bword\b/.test(openTag);
    const isHand = /class="[^"]*\bhand\b/.test(openTag);
    const fontAttrs = isWord ? ` font-family="${isHand ? "Manguito Hand" : "Manguito"}" font-weight="900"` : "";
    artLayer = `<g transform="translate(${AIR} ${AIR}) scale(${k})${shift}"${fontAttrs}>${inner}</g>`;
  }
  return svg(+cut.w.toFixed(2), +cut.h.toFixed(2), `${back}${artLayer}${cutLayer}`);
};
/** The A4 sheet of the bold ones, placed by src/mockups/pack.py. */
export const bigSheet = (cuts, set, spots) => {
  const all = spots.filter(([name]) => cuts[name]).map(([name, x, y, turn, k]) => [set.find(([n]) => n === name), cuts[name], x, y, turn, k]);
  return doc("210mm 297mm", PAGE, `<div class="leaf" style="width:210mm;height:297mm;background:#0b6b45">${all.map(([one, cut, x, y, turn, k]) => cutOut(one, cut, `left:${x - cut.w / 2}mm;top:${y - cut.h / 2}mm;rotate:${turn}deg;scale:${k}`)).join("")}</div><div class="leaf" style="width:210mm;height:297mm">${svg(210, 297, all.map(([, cut, x, y, turn, k]) => knife(cut.d, `transform="translate(${x} ${y}) rotate(${turn}) scale(${k}) translate(${-cut.w / 2} ${-cut.h / 2})"`)).join(""))}</div>`);
};
export const table = (cuts) => doc("auto", `body{background:none}${STICKER}`, place(cuts, ON_TABLE));
const ring = (r) => `M33 ${33 + r}A${r} ${r} 0 1 1 33 ${33 - r}A${r} ${r} 0 1 1 33 ${33 + r}`;
/** 60 mm across, colour to the edge and 3 mm more. */
export const round = (lang, line) => { const r = 22.6; return doc("66mm 66mm", `${PAGE}.leaf .logo{position:absolute;left:23.2mm;top:18.6mm;width:19.6mm}`, `<div class="leaf" style="width:66mm;height:66mm;background:#053a26">${svg(66, 66, `<path id="ring" d="${ring(r)}" fill="none"/><text font-family="Manguito" font-weight="900" font-size="${lang === "es" ? 5.7 : 6.2}" fill="#8edb5c"><textPath href="#ring" textLength="${(2 * Math.PI * r - 2.6).toFixed(1)}">${line}</textPath></text>`)}${logo("d-color")}</div><div class="leaf" style="width:66mm;height:66mm">${svg(66, 66, '<circle cx="33" cy="33" r="30" fill="none" stroke="#ec008c" stroke-width=".25"/>')}</div>`); };
