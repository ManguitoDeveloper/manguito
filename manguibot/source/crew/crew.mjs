// Pictures of the twelve little manguitos of the production line, each one with its hat and its tool, on a clear background. They come from ../../../landing/line, so run it again when somebody changes there.
// Run: node manguibot/source/crew/crew.mjs [explores plans ...]. It writes ../../../brandbook/assets/crew/. With --look folder it writes big ones there instead, from the front and close to each hand, to check them. With --shapes folder it saves their shapes there, for the printable figures.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";
import { startChrome } from "../../../tools/chrome.mjs";

const HERE = import.meta.dirname, LINE = join(HERE, "../../../landing/line/src"), MODULES = join(HERE, "../../../landing/node_modules"), OUT = join(HERE, "../../../brandbook/assets/crew");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const PAGE = `
import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import hdr from "../../../manguibot/demo/assets/reflections.hdr";
import whole from "../../../manguibot/3d/glb/green-manguito.glb";
import { createReflections } from "../../../manguibot/demo/src/studio.js";
import { createGreens } from "./greens.js";
import { createMachines } from "./machines.js";
import { V, canvas, createPaint, glow } from "./kit.js";
import { shapes } from "../../../manguibot/source/print/shapes.js";

const SIZE = 900, TALL = 0.5, TIME = 1.7, renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, 0.1, 40), mirror = createReflections(renderer, await new HDRLoader().loadAsync(hdr)).skin, paint = createPaint(mirror), machines = await createMachines({ reflections: mirror }), green = await createGreens({ scene, reflections: mirror, paint, calm: true });
// the line draws him with few triangles, and in a picture this big his edge would show them: these are his whole model's, and every triangle of his body becomes sixteen that follow its curve
const { scene: full } = await new GLTFLoader().loadAsync(whole), rounder = (from) => { const g = from.index ? from.toNonIndexed() : from, names = Object.keys(g.attributes).filter((n) => g.attributes[n].count), out = new THREE.BufferGeometry(), rows = Object.fromEntries(names.map((n) => [n, []])), p = [0, 1, 2].map(() => V()), n = [0, 1, 2].map(() => V()), mid = V(), off = V();
  for (let i = 0; i < g.attributes.position.count; i += 3) { for (let k = 0; k < 3; k++) { p[k].fromBufferAttribute(g.attributes.position, i + k); n[k].fromBufferAttribute(g.attributes.normal, i + k); } const pair = (a, b) => { mid.lerpVectors(p[a], p[b], 0.5); const x = mid.clone(); for (const k of [a, b]) x.addScaledVector(n[k], -0.375 * off.subVectors(mid, p[k]).dot(n[k])); return x; }, half = [pair(0, 1), pair(1, 2), pair(2, 0)];
    for (const name of names) { const a = g.attributes[name], own = [0, 1, 2].map((k) => Array.from({ length: a.itemSize }, (_, c) => a.getComponent(i + k, c))), between = [[0, 1], [1, 2], [2, 0]].map(([x, y], k) => (name === "position" ? half[k].toArray() : own[x].map((v, c) => (v + own[y][c]) / 2))); if (name === "normal") for (const v of between) { const l = Math.hypot(...v) || 1; v.forEach((x, c) => { v[c] = x / l; }); } for (const v of [own[0], between[0], between[2], between[0], own[1], between[1], between[2], between[1], own[2], ...between]) rows[name].push(...v); } }
  for (const name of names) out.setAttribute(name, new THREE.Float32BufferAttribute(rows[name], g.attributes[name].itemSize)); return out; }, parts = ["Body", "Face", "Leaf"].map((n) => full.getObjectByName(n).geometry); parts[0] = rounder(rounder(parts[0]));
// the light of the line, with a little more from the ground
const sun = new THREE.DirectionalLight("#ffe9c4", 2.7), warm = new THREE.DirectionalLight("#ffd9a0", 0.5); sun.position.set(-2.4, 5.2, 3.6); sun.target.position.set(0, 0.5, 0); warm.position.set(4, 1.5, 3); scene.add(sun, sun.target, warm, new THREE.HemisphereLight("#fff8e2", "#a9d67a", 2.1));
sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -0.5, right: 0.5, top: 0.5, bottom: -0.5, near: 1, far: 11 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 9; sun.shadow.blurSamples = 12; sun.shadow.normalBias = 0.01; sun.shadow.bias = -0.0004;

const at = V(), way = V(), front = V(), quarter = new THREE.Euler();
const bare = (name, size = 1) => { const { root } = machines.get(name, { loose: [] }); root.scale.setScalar(size); scene.add(root); return root; };
/** A thing in front of him: where and how it is turned, seen from him. */
const put = (g, o, x, y, z, turn = [0, 0, 0]) => { g.root.localToWorld(o.position.set(x, y, z)); o.quaternion.copy(g.root.quaternion).multiply(new THREE.Quaternion().setFromEuler(quarter.set(...turn))); o.updateMatrixWorld(true); };
/** His hand around a handle that goes that way, there on the thing. */
const holds = (g, side, o, grip, along = [0, 1, 0], r = 0.021, hold = null) => { g.reach(side, o.localToWorld(at.set(...grip)), 1, way.set(...along).transformDirection(o.matrixWorld), r, hold); g.carry(side, 1, o); };
const pinch = (g, side, o, edge, along, r, thumb = [0, 0, 1]) => g.reach(side, o.localToWorld(at.set(...edge)), 1, way.set(...along).transformDirection(o.matrixWorld), r, front.set(...thumb).transformDirection(o.matrixWorld));
/** He carries it by its handle, with his right hand there, as he does on the line. */
const carries = (name, size, { grip, along, r, hold, by = [-0.55, 0.36, 0.2], turn = [0.15, 0, 0.3] }) => (g) => { const o = bare(name, size); put(g, o, 0, 0, 0, turn); o.position.set(0, 0, 0); o.updateMatrixWorld(true); const off = o.localToWorld(V(...grip)); g.root.localToWorld(o.position.set(...by)).sub(off); o.updateMatrixWorld(true); holds(g, "R", o, grip, along, r, hold); };
/** The points of the plan, as they are on the line. */
const points = () => { const { g, map } = canvas(324, 405); g.fillStyle = "#fffdf4"; g.fillRect(0, 0, 324, 405); g.fillStyle = "#0b6b45"; g.beginPath(); g.roundRect(30, 48, 170, 26, 13); g.fill(); [0, 1, 2, 3].forEach((i) => { const y = 122 + i * 66; g.fillStyle = i < 2 ? "#0b6b45" : "#f0680a"; g.beginPath(); g.roundRect(30, y, 34, 34, 9); g.fill(); g.fillStyle = "#8f95a6"; for (const [k, wide] of [[0, [200, 170, 214, 150][i]], [1, [130, 188, 96, 176][i]]]) { g.beginPath(); g.roundRect(84, y + k * 22, wide, 12, 6); g.fill(); } }); map.flipY = false; map.needsUpdate = true; return map; };
const CREW = {
  explores: (g) => { const { root: o, parts } = machines.get("torch"); parts.light.material = glow("#fff0b0"); scene.add(o); put(g, o, -0.52, 0.36, 0.3); o.quaternion.multiply(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(-0.8, 0.45, 0.35).normalize())); o.updateMatrixWorld(true); holds(g, "R", o, [0, 0, 0]); },
  researches: (g) => { const o = bare("book", 0.85); put(g, o, 0, 0.2, 0.55, [-0.8, Math.PI, 0]); for (const [s, k] of [["L", -1], ["R", 1]]) pinch(g, s, o, [k * 0.168, -0.07, 0.044], [-k, 0, -0.3], 0.016); g.carry("LR", 1, o); },
  plans: carries("pencil", 1, { grip: [0, 0.15, 0], r: 0.014, hold: "pen", turn: [-0.35, 0, 0.35] }),
  explains: (g) => { const { root: o, parts: { sheet } } = machines.get("clipboard"); sheet.material = new THREE.MeshStandardMaterial({ map: points(), roughness: 0.8 }); o.scale.setScalar(0.78); scene.add(o); put(g, o, 0, 0.2, 0.412, [-0.04, 0, 0]); for (const [s, k] of [["L", -1], ["R", 1]]) pinch(g, s, o, [-k * 0.094, 0.05, -0.005], [k, -0.1, 0], 0.006, [0, -1.4, -1]); g.carry("LR", 1, o); },
  designs: carries("roller", 1, { grip: [0.3, -0.086, 0.09], along: [-Math.sin(1.95), -Math.cos(1.95), 0], turn: [0.2, 0, -1] }),
  builds: carries("hammer", 1, { grip: [0, -0.08, 0] }),
  stores: carries("wrench", 1, { grip: [0, 0.235, 0], along: [0, -1, 0], turn: [Math.PI - 0.3, 0, -0.3] }),
  reviews: carries("magnifier", 1.15, { grip: [0, -0.2, 0] }),
  guards: carries("scanner", 1, { grip: [0, -0.06, 0], r: 0.026, turn: [0.1, 0, 0] }),
  tests: carries("switch", 1, { grip: [0, 0.03, 0], r: 0.027, turn: [0.1, 0, 0.2] }),
  keeps: (g) => { carries("pencil", 1, { grip: [0, 0.13, 0], r: 0.014, hold: "pen", turn: [-0.35, 0, 0.35] })(g); const o = bare("book", 0.65); put(g, o, 0.06, 0.2, 0.55, [-0.8, Math.PI, 0]); pinch(g, "L", o, [-0.168, -0.07, 0.044], [1, 0, -0.3], 0.014); g.carry("L", 1, o); },
  launches: (g) => { for (const [s, k] of [["L", 1], ["R", -1]]) { const o = bare("paddle"); put(g, o, k * 0.5, 0.54, 0.22, [0, 0, -k * 0.3]); holds(g, s, o, [0, -0.02, 0]); } },
};
window.crew = Object.keys(CREW); const made = Object.fromEntries(window.crew.map((trade) => [trade, { g: green(trade), own: [] }]));
/** turn: which way he looks. near: the hand or place the camera goes to, and wide how much it sees. */
window.shoot = (trade, { turn = 0.5, up = 0.1, near = [0, 0.48, 0], wide = 1.62, px = SIZE, type = "image/webp" } = {}) => {
  for (const o of [...scene.children]) if (!o.isLight && o !== sun.target) o.visible = false;
  for (const o of made[trade].own) scene.remove(o); const { g } = made[trade], before = new Set(scene.children); g.root.children[0].children.filter((o) => o.isMesh && !o.isSkinnedMesh).forEach((o, i) => { o.geometry = parts[i]; }); g.at(0, 0, 0, turn, TALL); CREW[trade](g); g.face("open"); g.looks(null); g.update(0, TIME, 0); made[trade].own = scene.children.filter((o) => !before.has(o));
  for (const o of scene.children) if (o.isMesh && o.material.type === "MeshBasicMaterial" && o.material.map) o.visible = false; // the soft spot under him
  const to = typeof near === "string" ? V().setFromMatrixPosition(g.arms[near].bones[5].matrixWorld) : g.root.localToWorld(V(...near)), far = (wide * TALL) / (2 * Math.tan((camera.fov * Math.PI) / 360)); camera.position.set(to.x, to.y + far * Math.sin(up), to.z + far * Math.cos(up)); camera.lookAt(to);
  renderer.setSize(px * 2, px * 2, false); renderer.render(scene, camera); const c = document.createElement("canvas"); c.width = c.height = px; const p = c.getContext("2d"); p.imageSmoothingQuality = "high"; p.drawImage(renderer.domElement, 0, 0, px, px); return c.toDataURL(type, 0.9);
};
window.shapes = (trade) => { window.shoot(trade, { px: 64, turn: 0 }); return shapes(made[trade].g.root, scene); };
window.ready = true;`;

const args = process.argv.slice(2), option = (name) => args.includes(name) ? args.splice(args.indexOf(name), 2)[1] : null, look = option("--look"), shapes = option("--shapes"), folder = mkdtempSync(join(tmpdir(), "crew-")), file = join(folder, "crew.html");
const { outputFiles: [js] } = await build({ stdin: { contents: PAGE, resolveDir: LINE }, bundle: true, minify: true, format: "esm", target: "es2022", write: false, alias: { three: join(MODULES, "three") }, loader: { ".glb": "dataurl", ".hdr": "dataurl", ".png": "dataurl", ".webp": "dataurl", ".svg": "dataurl" } });
writeFileSync(file, `<!doctype html><meta charset="utf-8"><script type="module">${js.text.replaceAll("</script", "<\\/script")}</script>`);
const chrome = startChrome(folder, ["--headless=new", `--remote-debugging-port=${process.env.PORT ?? 0}`, `--user-data-dir=${join(folder, "chrome")}`, "--no-first-run", "--use-angle=metal", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
try {
  const ws = await chrome.ready(async () => {
    const port = await new Promise((r) => { chrome.child.stderr.on("data", (d) => { const m = String(d).match(/127\.0\.0\.1:(\d+)\/devtools/); if (m) r(m[1]); }); });
    let tab; while (!(tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"))) await wait(100);
    const socket = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => { socket.onopen = r; });
    return socket;
  });
  const asked = new Map(); let id = 0;
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.method === "Runtime.exceptionThrown") console.error(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); asked.get(m.id)?.(m.result ?? m); };
  const send = (method, params = {}) => new Promise((r) => { asked.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }), ask = async (expression) => { const { result, exceptionDetails: bad } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (bad) throw new Error(bad.exception?.description ?? bad.text); return result.value; };
  await send("Runtime.enable"); await send("Page.enable"); await send("Page.navigate", { url: `file://${file}` });
  for (let i = 0; !(await ask("Boolean(window.ready)")); i++) { if (i > 400) throw new Error("The line did not open"); await wait(100); }
  const save = async (name, trade, how) => writeFileSync(name, Buffer.from((await ask(`window.shoot(${JSON.stringify(trade)}, ${JSON.stringify(how)})`)).split(",")[1], "base64"));
  const all = args.length ? args : await ask("window.crew"); mkdirSync(shapes ?? look ?? OUT, { recursive: true });
  for (const trade of all) {
    if (shapes) { writeFileSync(join(shapes, `${trade}.json`), await ask(`window.shapes(${JSON.stringify(trade)})`)); continue; }
    if (!look) { await save(join(OUT, `${trade}.webp`), trade, {}); continue; }
    const big = { px: 1000, type: "image/png" }; await save(join(look, `${trade}.png`), trade, big); await save(join(look, `${trade}-front.png`), trade, { ...big, turn: 0 });
    for (const s of ["L", "R"]) for (const [name, turn] of [["", 0.5], ["-front", 0]]) await save(join(look, `${trade}-${s}${name}.png`), trade, { ...big, near: s, wide: 0.5, turn });
  }
  console.log(`${all.join(" ")} in ${shapes ?? look ?? OUT}`); ws.close();
} finally {
  await chrome.stop();
}
