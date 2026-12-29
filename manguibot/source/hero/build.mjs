// Takes the original hero and changes only its stem and leaf, its colours and where its sound lives. A patch that no longer fits stops the build.
import { build } from "esbuild";
import { NodeIO } from "@gltf-transform/core";
import { KHRMeshQuantization } from "@gltf-transform/extensions";
import { dedup, prune, quantize } from "@gltf-transform/functions";
import { readFileSync, writeFileSync } from "node:fs";

const io = new NodeIO().registerExtensions([KHRMeshQuantization]), doc = await io.read("../../3d/glb/logo-leaf.glb");
await doc.transform(dedup(), prune({ keepLeaves: true, keepAttributes: true }), quantize({ pattern: /^(NORMAL|WEIGHTS_0)$/, patternTargets: /^$/, quantizeNormal: 12, quantizeWeight: 16, normalizeWeights: false }));
const glb = Buffer.from(await io.writeBinary(doc)).toString("base64");
const flat = JSON.parse(readFileSync("assets/leaf.json", "utf8")), LIFT = 1.9;
const srgb = (v) => Math.round(255 * Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
const color = (c) => `rgb(${c.map((v) => srgb(v * LIFT)).join(", ")})`;
// The hero already loads three.js from the web; the leaf code shares that copy.
const CDN = "https://cdn.jsdelivr.net/npm/three@0.184.0", shared = { name: "shared-three", setup(b) {
  b.onResolve({ filter: /^three$/ }, () => ({ path: `${CDN}/+esm`, external: true }));
  b.onResolve({ filter: /^three\/examples/ }, (a) => ({ path: `${CDN}${a.path.slice(5)}/+esm`, external: true }));
} };
const js = (await build({ stdin: { contents: readFileSync("leaf.js", "utf8").replace("/*LIFT*/1", LIFT), resolveDir: ".", loader: "js" }, bundle: true, format: "esm", write: false, plugins: [shared] })).outputFiles[0].text;
const code = js.replace(/export\s*\{[^}]*\};?\s*$/, "").replace(/import \* as THREE\d* from "[^"]*";\n/g, "").replace(/\bTHREE\d+\./g, "THREE.");

let html = readFileSync("./original/portfolio-hero.html", "utf8");
const swap = (from, to, all) => {
  const n = html.split(from).length - 1;
  if (n < 1 || (n > 1 && !all)) throw new Error(`Found ${n} times: ${from.slice(0, 70)}`);
  html = html.replaceAll(from, () => to);
};
const cut = (from, until, to) => {
  const a = html.indexOf(from), b = html.indexOf(until, a);
  if (a < 0 || b < 0) throw new Error(`Not found: ${from.slice(0, 70)}`);
  html = html.slice(0, a) + to + html.slice(b);
};
// the sound travels inside the page
swap('src="splash-sound.m4a"', `src="data:audio/mp4;base64,${readFileSync("assets/splash-sound.m4a").toString("base64")}"`);
// flat drawing
const line = (id, ramp) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${flat.y[1].toFixed(1)}" x2="0" y2="${flat.y[0].toFixed(1)}">
            <stop offset="0%" stop-color="${color(ramp[1])}" />
            <stop offset="100%" stop-color="${color(ramp[0])}" />
          </linearGradient>
          `;
cut('<linearGradient id="grad-leaf"', '<linearGradient id="sheen-grad"', line("grad-leaf", flat.Mascot_Leaf_ramp) + line("grad-stem", flat.Mascot_Stem_ramp));
swap("M 116 40 C 176 34 218 74 216 126 C 156 130 114 92 116 40 Z", flat.Mascot_Leaf, true);
swap('stroke="#70BA40"', `stroke="${color(flat.Mascot_Leaf_ramp[1])}"`);
swap('stroke="#5CA935"', `stroke="${color(flat.Mascot_Stem_ramp[1])}"`);
swap('setAttribute("d", stem.d)', `setAttribute("d", "${flat.Mascot_Stem}")`, true);
// the D's colours, shared by the drawing and the 3D letter
const palette = JSON.parse(readFileSync("../../../brand/logo/palette.json", "utf8"));
["#FFEF63", "#FBC234", "#F5A122"].forEach((c, i) => swap(c, palette.upper[i], true));
["#F3911E", "#EC791B", "#E56219"].forEach((c, i) => swap(c, palette.lower[i], true));
swap('stroke="#F08A1C"', `stroke="${palette.line}"`, true);
// 3D
swap("      const host = window.__splashWeb;", `${code}\n      const LEAF = Uint8Array.from(atob("${glb}"), (c) => c.charCodeAt(0)).buffer;\n      const host = window.__splashWeb;`);
cut("      // Pillowed leaf whose equator", "      const anchor = new THREE.Group();", "");
cut("      const leafTexture = canvasTex(", "      const radialTexture =", "");
cut("      // B. Leaf.", "      // D. Soft contact shadow", `      // B, C. The mascot's stem and leaf.
      const leafFlat = { value: 1 };
      dGeo.computeBoundingBox();
      const leaf = await createLeaf(LEAF, { flat: leafFlat, body: dGeo.boundingBox });
      anchor.add(leaf.group);
      document.getElementById("sp-stem-fill").setAttribute("d", "${flat.Mascot_Stem}");
      document.getElementById("sp-stem-stroke").setAttribute("d", "${flat.Mascot_Stem}");

`);
cut("        // Leaf and stem lag behind", "        // Big liquid shine", "");
swap("        stemRZ: 0, stemRX: 0, stemDY: 0, leafRX: 0, leafRY: 0, leafRZ: 0, leafDY: 0,\n", "");
cut("        stemMesh.position.set(", "        U.uFlatMix.value", `        leafFlat.value = Math.max(0, (S.flat - 0.32) / 0.68);
        leaf.update(performance.now() / 1000, pivot.rotation, S.depth);

`);
swap("      const M = host.mouse;", `      // The leaf can be brushed and pulled, as on the mascot.
      let held = null, brush = null;
      const near = (e) => leaf.distance(e.clientX, e.clientY, camera, W, H) < Math.max(46, H * 0.06);
      window.addEventListener("pointermove", (e) => {
        if (held === e.pointerId) leaf.pull(e.clientX, e.clientY, camera, W, H);
        else if (e.pointerType === "mouse") {
          const over = near(e);
          document.body.style.cursor = over ? "grab" : "";
          if (over && brush) leaf.push(((e.clientX - brush.x) / W) * 4.4, ((brush.y - e.clientY) / H) * 4.4);
          brush = { x: e.clientX, y: e.clientY };
        }
      });
      window.addEventListener("pointerdown", (e) => {
        if (e.target.closest("a, button") || !near(e)) return;
        e.preventDefault();
        held = e.pointerId;
        leaf.pull(e.clientX, e.clientY, camera, W, H);
      });
      for (const end of ["pointerup", "pointercancel"]) window.addEventListener(end, (e) => { if (e.pointerId === held) { held = null; leaf.letGo(); } });

      const M = host.mouse;`);
for (const gone of ["stemMesh", "leafGeo", "sculptedStem", "S.leaf", "S.stem"]) if (html.includes(gone)) throw new Error(`Left behind: ${gone}`);
writeFileSync("hero.part.html", html);
console.log("hero.part.html", (html.length / 1e6).toFixed(2), "MB");
