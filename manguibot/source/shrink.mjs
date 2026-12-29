// Packs a .glb the way the mascot is packed. Run: node manguibot/source/shrink.mjs <file.glb>
import { statSync } from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dedup, prune, quantize, reorder } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder }), from = process.argv[2], to = from.replace(/\.glb$/, ".small.glb"), doc = await io.read(from);
// positions on a fine grid (0.0002 of his height): invisible, and far smaller once packed. The parts keep their own place and size.
const GRID = 4096, done = new Set();
for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) for (const a of [p.getAttribute("POSITION"), ...p.listTargets().map((t) => t.getAttribute("POSITION"))]) if (a && !done.has(a)) { done.add(a); a.setArray(a.getArray().map((v) => Math.round(v * GRID) / GRID)); }
await doc.transform(dedup(), prune({ keepLeaves: true, keepAttributes: true }), reorder({ encoder: MeshoptEncoder }), quantize({ pattern: /^NORMAL$/, patternTargets: /^$/, quantizeNormal: 8 }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(to, doc);
const back = await io.read(to);
console.log("parts", back.getRoot().listNodes().map((n) => n.getName()).join(" "), `${(statSync(from).size / 1e3).toFixed(0)} KB -> ${(statSync(to).size / 1e3).toFixed(0)} KB`);
