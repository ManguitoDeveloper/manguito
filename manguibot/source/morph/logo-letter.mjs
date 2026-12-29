// The D as the hero has it, taken from the hero's own page, so its shape, colours and lights live in one place only.
import { readFileSync } from "node:fs";

const cut = (text, from, to) => { const a = text.indexOf(from), b = text.indexOf(to, a); if (a < 0 || b < 0) throw new Error(`Not in the hero: ${a < 0 ? from : to}`); return text.slice(a, b + to.length); };
const swap = (text, rows) => rows.reduce((t, [from, to]) => { if (t.split(from).length !== 2) throw new Error(`Not once in the hero: ${from}`); return t.replace(from, () => to); }, text);

export const logoLetter = (file) => ({
  name: "logo-letter",
  setup(b) {
    b.onResolve({ filter: /^logo-letter$/ }, () => ({ path: "logo-letter", namespace: "logo-letter" }));
    b.onLoad({ filter: /.*/, namespace: "logo-letter" }, () => {
      const page = readFileSync(file, "utf8");
      const letter = swap(cut(page, "const scene = new THREE.Scene();", "pivot.add(new THREE.Mesh(dGeo, dMat));"), [
        ["const camera = new THREE.PerspectiveCamera(FOV, W / H, 10, CAM_Z * 3);", ""], ["camera.position.set(0, 0, CAM_Z);", ""],
        ["function studioEnvironment() {", "function studioEnvironment(on = renderer) {"], ["new THREE.PMREMGenerator(renderer)", "new THREE.PMREMGenerator(on)"],
      ]);
      const ground = cut(page, "const shadowMat = new THREE.MeshBasicMaterial({", "anchor.add(aura);"), exposure = page.match(/toneMappingExposure = ([\d.]+)/)[1];
      // at rest: the light has walked to the right, and the drawing is fully 3D
      return { resolveDir: ".", loader: "js", contents: `import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export const createLogoLetter = (renderer) => {
${letter}
${ground}
U.uFlatMix.value = 0; keyLight.position.set(4.5, 7.5, 9); scene.environmentIntensity = 0.55; shadowMat.opacity = 1; auraMat.opacity = 0.8;
return { geometry: dGeo, material: dMat, room: studioEnvironment, scene, exposure: ${exposure}, shadow, aura, leaf: null };
};` };
    });
  },
});
