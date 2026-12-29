// Packs the exported model: drops tracks that never move, packs the rest. Positions stay exact, the face shader reads them.
import { NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression, KHRMeshQuantization } from "@gltf-transform/extensions";
import { dedup, prune, quantize, reorder, resample } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { statSync } from "node:fs";

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const doc = await io.read("../3d/glb/manguibot.glb");
let kept = 0, dropped = 0;
for (const clip of doc.getRoot().listAnimations()) for (const channel of clip.listChannels()) {
  const path = channel.getTargetPath(), node = channel.getTargetNode(), values = channel.getSampler().getOutput().getArray();
  const rest = { translation: node.getTranslation(), rotation: node.getRotation(), scale: node.getScale() }[path], n = rest.length;
  const near = (sign) => values.every((v, i) => Math.abs(v - sign * rest[i % n]) < 1e-5);
  if (clip.listChannels().length > 1 && (near(1) || (path === "rotation" && near(-1)))) { const s = channel.getSampler(); channel.dispose(); s.dispose(); dropped++; } else kept++;
}
await doc.transform(resample({ tolerance: 1e-5 }), dedup(), prune({ keepLeaves: true, keepAttributes: true }), reorder({ encoder: MeshoptEncoder }),
  quantize({ pattern: /^(NORMAL|WEIGHTS_0)$/, patternTargets: /^$/, quantizeNormal: 14, quantizeWeight: 16, normalizeWeights: false }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write("../3d/glb/manguibot.small.glb", doc);
console.log(`tracks kept ${kept}, dropped ${dropped}; ${(statSync("../3d/glb/manguibot.glb").size / 1e6).toFixed(2)} MB -> ${(statSync("../3d/glb/manguibot.small.glb").size / 1e6).toFixed(2)} MB`);
