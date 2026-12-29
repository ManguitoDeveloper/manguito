// Draws the finished icons in Affinity, one named curve each: node affinity.mjs "<title of the open file>" empties that file and draws them again, and saves it; without a title it makes a new one, for you to save. Affinity has to be open, with its MCP server on.
import { readFileSync, writeFileSync } from "node:fs";
import { draw } from "../../tools/affinity/draw.mjs";

const NAME = "Manguito icons", svg = readFileSync(`${import.meta.dirname}/manguito-icons.svg`, "utf8"), [, w, h] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).map(Number);
/** Only M, L and C, which is what draw() reads. */
const plain = (d) => { let x = 0, y = 0; return d.replace(/([MLCHVZ])([^MLCHVZ]*)/g, (_, op, rest) => { const n = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number); if (op === "Z") return "Z"; if (op === "H") x = n.at(-1); else if (op === "V") y = n.at(-1); else [x, y] = n.slice(-2); return "HV".includes(op) ? `L${x} ${y}` : op === "M" && n.length > 2 ? `M${n[0]} ${n[1]}L${n.slice(2).join(" ")}` : `${op}${n.join(" ")}`; }); };
const items = [...svg.matchAll(/<path id="([^"]+)" fill="#(\w{6})" fill-rule="evenodd" d="([^"]+)"/g)].map(([, name, fill, d]) => ({ name: name.replace(/^(Title|Name)-/, "$1: "), d: plain(d), fill: [0, 2, 4].map((i) => parseInt(fill.slice(i, i + 2), 16)).concat(255) }));
const { shapes, look, save } = await draw([[NAME, 0, 0]], w, h, process.argv[2], true);
for (let i = 0; i < items.length; i += 24) await shapes(NAME, 0, 0, items.slice(i, i + 24));
if (process.argv[3]) writeFileSync(process.argv[3], Buffer.from(await look(), "base64"));
console.log(items.length, "pieces", process.argv[2] ? await save() : "");
process.exit();
