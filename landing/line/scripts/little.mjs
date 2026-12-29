// The little manguito again with fewer triangles, as many of them work at the belt, and with the arm of the big Manguibot: the same mesh, joints and closing hand, in his green. Run: node scripts/little.mjs
import { statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { compactPrimitive, dedup, dequantize, prune, quantize, reorder, simplifyPrimitive, weldPrimitive } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
const at = (f) => fileURLToPath(new URL(f, import.meta.url));
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder }), read = (f) => io.read(at(f)), doc = await read("../../../manguibot/3d/glb/green-manguito.glb"), big = await read("../../../manguibot/3d/glb/manguibot.glb"), to = at("../assets/little.glb");
const KEEP = { Body: 0.4, Face: 0.12, Leaf: 0.12 }, ARM = 2200, nodes = (d) => Object.fromEntries(d.getRoot().listNodes().map((n) => [n.getName(), n])), simple = (p, ratio, error) => { weldPrimitive(p); simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio, error }); }; // ARM: triangles of one arm
await big.transform(dequantize()); const own = nodes(doc), his = nodes(big), few = [];
// the green of his own arm, from his shoulder to his hand
const old = own.Arm_L.getMesh().listPrimitives()[0], spots = old.getAttribute("POSITION"), inks = old.getAttribute("COLOR_0"), order = Array.from({ length: spots.getCount() }, (_, i) => i).sort((a, b) => spots.getElement(b, [])[1] - spots.getElement(a, [])[1]), from = inks.getElement(order[0], []).slice(0, 3), low = inks.getElement(order.at(-1), []).slice(0, 3), hand = low.map((v, i) => v + (from[i] - v) * 0.45);
for (const [name, node] of Object.entries(own)) { const keep = KEEP[name]; if (keep) simple(node.getMesh().listPrimitives()[0], keep, 0.004); else { node.getMesh().dispose(); node.dispose(); } }
// the big one's right arm. The left one is the same in a mirror
const mesh = his.Mascot_Arm_R.getMesh(), arm = mesh.listPrimitives()[0]; weldPrimitive(arm);
{ // what its closing shapes move counts too, and how its skin shines, so a closed hand stays as round as an open one
  const spots = arm.getAttribute("POSITION"), n = spots.getCount(), ways = arm.listTargets().map((t) => t.getAttribute("POSITION")), skin = [arm.getAttribute("NORMAL"), ...arm.listTargets().map((t) => t.getAttribute("NORMAL"))].filter(Boolean), wide = 9 + skin.length * 3, more = new Float32Array(n * wide), e = []; for (let i = 0; i < n; i++) { ways.forEach((w, k) => more.set(w.getElement(i, e), i * wide + k * 3)); skin.forEach((w, k) => more.set(w.getElement(i, e), i * wide + 9 + k * 3)); } const at3 = new Float32Array(n * 3); for (let i = 0; i < n; i++) at3.set(spots.getElement(i, e), i * 3);
  const [index] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(arm.getIndices().getArray()), at3, 3, more, wide, Array.from({ length: wide }, (_, i) => (i < 9 ? 7 : 0.12)), null, ARM * 3, 0.05, []); arm.setIndices(big.createAccessor().setType("SCALAR").setArray(index)); compactPrimitive(arm);
}
const buffer = doc.getRoot().listBuffers()[0], copy = (a, values = a.getArray().slice(), type = a.getType()) => doc.createAccessor().setType(type).setArray(values).setBuffer(buffer), place = arm.getAttribute("POSITION"), many = place.getCount(), names = his.Mascot_Arm_R.getSkin().listJoints().map((j) => j.getName()), CHAIN = ["Arm_R", "Arm_R_Mid", "Arm_R_Low", "Arm_R_Fore", "Arm_R_Wrist", "Arm_R_Hand", "Fingers_R", "Thumb_R"];
const color = new Float32Array(many * 3), joint = new Uint8Array(many * 4), top = place.getMax([])[1], tall = top - place.getMin([])[1];
for (let i = 0; i < many; i++) { const u = Math.min(1, ((top - place.getElement(i, [])[1]) / tall) * 1.5), k = u * u * (3 - 2 * u); for (let c = 0; c < 3; c++) color[i * 3 + c] = from[c] + (hand[c] - from[c]) * k; arm.getAttribute("JOINTS_0").getElement(i, []).forEach((j, n) => { joint[i * 4 + n] = arm.getAttribute("WEIGHTS_0").getElement(i, [])[n] > 0 ? CHAIN.indexOf(names[j]) : 0; }); }
const made = doc.createPrimitive().setIndices(copy(arm.getIndices())).setAttribute("POSITION", copy(place)).setAttribute("NORMAL", copy(arm.getAttribute("NORMAL"))).setAttribute("COLOR_0", copy(place, color)).setAttribute("JOINTS_0", copy(arm.getAttribute("JOINTS_0"), joint)).setAttribute("WEIGHTS_0", copy(arm.getAttribute("WEIGHTS_0")));
for (const t of arm.listTargets()) { const next = doc.createPrimitiveTarget(); for (const k of t.listSemantics()) next.setAttribute(k, copy(t.getAttribute(k))); made.addTarget(next); }
const scene = doc.getRoot().listScenes()[0], shape = doc.createMesh("Arm").addPrimitive(made).setExtras({ targetNames: mesh.getExtras().targetNames }).setWeights([0, 0, 0]); scene.addChild(doc.createNode("Arm").setMesh(shape));
// its joints, as they are in the big one
const bones = Object.fromEntries(CHAIN.map((n) => [n, doc.createNode(n).setTranslation(his[n].getTranslation()).setRotation(his[n].getRotation())])); bones.Arm_R.setTranslation(his.Arm_R.getWorldTranslation()).setRotation(his.Arm_R.getWorldRotation()); scene.addChild(bones.Arm_R); CHAIN.slice(1).forEach((n) => bones[his[n].getParentNode().getName()].addChild(bones[n]));
await doc.transform(prune({ keepAttributes: true, keepLeaves: true }), dedup(), reorder({ encoder: MeshoptEncoder }), quantize({ pattern: /^(NORMAL|COLOR_0|WEIGHTS_0)$/, quantizeNormal: 8, quantizeColor: 8, quantizeWeight: 8 }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(to, doc); const back = await io.read(to);
for (const n of back.getRoot().listNodes()) { const p = n.getMesh()?.listPrimitives()[0], a = p?.getAttribute("POSITION"); if (p) console.log(n.getName(), p.getIndices().getCount() / 3, "from", a.getMin([]).map((v) => +v.toFixed(3)), "to", a.getMax([]).map((v) => +v.toFixed(3)), p.listTargets().length); else console.log(n.getName(), n.getTranslation().map((v) => +v.toFixed(3)), n.getRotation().map((v) => +v.toFixed(3))); }
console.log(`${(statSync(to).size / 1e3).toFixed(0)} KB`);
