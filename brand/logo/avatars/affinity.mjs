// Adds every avatar to the logo file, under the logos, one artboard each: the D as curves, Manguibot as a picture, both cut by the shape they are in. Run build.mjs first, with affinity/manguito-logo.af open in Affinity and its MCP server on.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { draw } from "../../../tools/affinity/draw.mjs";
import { BOT, LOGO } from "./avatars.mjs";
import { PYTHON } from "../../../tools/python.mjs";

const at = (file) => new URL(file, import.meta.url), SIZE = 1000, K = 0.5522847 * 500, all = [...LOGO, ...BOT], boards = all.map(({ title }, i) => [title, (i % 4) * (SIZE + 50), 2100 + Math.floor(i / 4) * (SIZE + 50)]);
const circle = `M500 0C${500 + K} 0 1000 ${500 - K} 1000 500C1000 ${500 + K} ${500 + K} 1000 500 1000C${500 - K} 1000 0 ${500 + K} 0 500C0 ${500 - K} ${500 - K} 0 500 0Z`, square = "M0 0L1000 0L1000 1000L0 1000Z";
const { doc, shapes, picture, look, save } = await draw(boards, SIZE, SIZE, "manguito-logo");
for (const [i, a] of all.entries()) {
  const [board, x, y] = boards[i], back = [...Buffer.from(a.back.slice(1), "hex"), 255];
  await shapes(board, x, y, [{ name: "Background", d: a.round ? circle : square, fill: back }]);
  if (a.d) await shapes(board, x, y, [{ name: "D", group: JSON.parse(readFileSync(at(`work/${a.name}.json`))) }], "Background");
  else { const [w, pixels] = JSON.parse(execFileSync(PYTHON, ["-c", "import sys,json,base64;from PIL import Image;i=Image.open(sys.argv[1]).convert('RGBA');print(json.dumps([i.width,base64.b64encode(i.tobytes()).decode()]))", fileURLToPath(at(`work/${a.name}.png`))], { maxBuffer: 2 ** 26 })); await picture(board, x, y, { name: "Manguibot", at: [0, 0, SIZE], size: [w, w], pixels }, "Background"); }
}
writeFileSync(at("work/affinity.jpg"), Buffer.from(await look(), "base64"));
console.log(`${all.length} artboards\ndocument ${doc}`);
console.log(await save());
process.exit();
