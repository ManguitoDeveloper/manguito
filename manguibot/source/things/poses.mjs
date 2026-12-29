// Writes poses.json, the poses of ../../../landing/src/things.js as Blender needs them. Run: node manguibot/source/things/poses.mjs
import { build } from "esbuild";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const at = (f) => fileURLToPath(new URL(f, import.meta.url));
const { outputFiles } = await build({ stdin: { contents: `export { POSES, BIGGER } from "./things.js"; export { armOf, armTo } from "./arms.js";`, resolveDir: at("../../../landing/src") }, bundle: true, write: false, format: "esm", loader: { ".glb": "empty", ".webp": "empty", ".svg": "text" }, define: { __PROPS__: "''" }, logLevel: "error" });
const { POSES, BIGGER, armOf, armTo } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`), NAMES = { megaphone: ["megaphone", "gives-orders"], clipboard: ["writes-notes", "shows-notes"], agenda: ["writes-in-agenda", "shows-agenda"], phone: ["looks-at-phone", "shows-phone"], paper: ["hands-cv"] }, LEFT = ["megaphone", "clipboard", "agenda"], other = { L: "R", R: "L" }, out = [];
for (const [kind, names] of Object.entries(NAMES)) for (const [i, name] of names.entries()) {
  const p = POSES[kind][i], side = LEFT.includes(kind) ? "L" : "R", pose = { name, turn: kind === "megaphone" ? 0.75 : p.turn * (side === "L" ? -1 : 1), arms: {}, things: {} };
  for (const [s, part] of [[side, p.hold], [other[side], p.free]]) if (part) {
    const { turns, at: from, big } = typeof part.arm[0] === "string" ? armOf(part.arm[0], s, ...part.arm.slice(1)) : armTo(part.arm[0], s), m = s === "L" ? -1 : 1;
    pose.arms[s] = { turns: turns.map((q) => q.toArray()), at: from.toArray(), big, fingers: part.fingers };
    for (const [n, t] of Object.entries(part.things ?? {})) pose.things[n] = { at: [t.at[0] * m, t.at[1], t.at[2]], turn: [t.turn[0], t.turn[1] * m, t.turn[2] * m], big: BIGGER[n] ?? 1 };
  }
  out.push(pose);
}
writeFileSync(at("poses.json"), JSON.stringify(out, null, 1)); console.log(out.length, "poses");
