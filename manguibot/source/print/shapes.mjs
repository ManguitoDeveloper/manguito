import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { withPage } from "./browser.mjs";

const HERE = import.meta.dirname, REPO = join(HERE, "../../.."), OUT = join(HERE, "work/shapes");
const POSES = { rock: 1.2, neutral: 0.9, presentright: 1.6, wavethumb: 1.3 };
const PAGE = `
import * as THREE from "three";
import { createMascot } from "../../demo/src/mascot.js";
import model from "../../3d/glb/manguibot.glb";
import reflections from "../../demo/assets/reflections.hdr";
import led from "../../demo/assets/led.png";
import symbolsA from "../../demo/assets/symbols_a.png";
import symbolsB from "../../demo/assets/symbols_b.png";
import face from "../../demo/assets/face.json";
import { shapes } from "./shapes.js";
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(64, 64);
window.shapes = async (name, seconds) => {
  const scene = new THREE.Scene(), mascot = await createMascot({ renderer, scene, assets: { model, reflections, led, symbolsA, symbolsB, face } });
  mascot.play(name);
  for (let t = 0; t < seconds; t += 1 / 60) mascot.update(1 / 60);
  return shapes(mascot.root, scene);
};
window.ready = true;`;

mkdirSync(OUT, { recursive: true });
const folder = mkdtempSync(join(tmpdir(), "shapes-")), file = join(folder, "shapes.html");
const { outputFiles: [js] } = await build({ stdin: { contents: PAGE, resolveDir: HERE }, bundle: true, minify: true, format: "esm", target: "es2022", write: false, alias: { three: join(REPO, "landing/node_modules/three") }, loader: { ".glb": "dataurl", ".hdr": "dataurl", ".png": "dataurl" } });
writeFileSync(file, `<!doctype html><meta charset="utf-8"><script type="module">${js.text.replaceAll("</script", "<\\/script")}</script>`);
await withPage({ url: pathToFileURL(file).href, ready: "Boolean(window.ready)" }, async ({ ask }) => {
  for (const [name, seconds] of Object.entries(POSES)) writeFileSync(join(OUT, `bot-${name}.json`), await ask(`window.shapes(${JSON.stringify(name)}, ${seconds})`));
});
rmSync(folder, { recursive: true, force: true });
execFileSync(process.execPath, [join(REPO, "manguibot/source/crew/crew.mjs"), "--shapes", OUT, "builds", "designs", "explores"], { stdio: "inherit" });
