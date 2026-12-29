// Draws the artboards of boards.mjs in Affinity and saves them in affinity/: manguito-banners.af and manguito-profile.af. Affinity has to be open with its MCP server on. Run: node affinity/push.mjs [banners|profile]
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { affinity } from "../../../tools/affinity/client.mjs";
import { draw } from "../../../tools/affinity/draw.mjs";

const at = (file) => fileURLToPath(new URL(file, import.meta.url)), FILES = { banners: ["manguito-banners", at("../../../affinity/manguito-banners.af")], profile: ["manguito-profile", at("../../../affinity/manguito-profile.af")] };
for (const kind of process.argv[2] ? [process.argv[2]] : Object.keys(FILES)) {
  const [title, file] = FILES[kind], all = JSON.parse(readFileSync(at(`../work/boards-${kind}.json`))), across = Math.max(...all.map((b) => b.width)) + 120, down = Math.max(...all.map((b) => b.height)) + 120;
  // Affinity can only save a document that already has a file, so a new one starts as a copy of the smallest file of the brand and is emptied before drawing.
  if (!existsSync(file)) copyFileSync(at("../../../affinity/manguito-icons.af"), file);
  execFileSync("open", ["-a", "Affinity", file]);
  const app = await affinity();
  for (let i = 0; ; i++) {
    if ((await app.run("const {Document}=require('/document.js');console.log(Document.all.map(d=>d.title).join('|'))")).split("|").includes(title)) break;
    if (i > 40) throw new Error(`${title} did not open in Affinity`);
    await new Promise((r) => setTimeout(r, 500));
  }
  const sizes = Map.groupBy(all, (b) => `${b.width}x${b.height}`); let first = true, last;
  for (const group of sizes.values()) {
    const places = group.map((b) => [b.name, b.column * across, b.row * down]);
    last = await draw(places, group[0].width, group[0].height, title, first); first = false;
    for (const [i, b] of group.entries()) {
      const [, x, y] = places[i]; let run = [];
      const flush = async () => { if (run.length) await last.shapes(b.name, x, y, run); run = []; };
      for (const item of b.items) {
        if (item.pixels) { await flush(); await last.picture(b.name, x, y, item); }
        else if (item.inside) { await flush(); await last.shapes(b.name, x, y, [item], item.inside); }
        else run.push(item);
      }
      await flush(); console.log(b.name);
    }
  }
  const seen = await last.look();
  if (seen) writeFileSync(at(`../work/${kind}.jpg`), Buffer.from(seen, "base64"));
  console.log(`${all.length} artboards in ${file}`, await last.save());
}
process.exit();
