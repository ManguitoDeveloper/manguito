// Draws the brandbook again in manguito-brandbook.af, open in Affinity, and saves it: one artboard per slide, every piece named. Run affinity/shapes.py first.
import { readFileSync, writeFileSync } from "node:fs";
import { draw } from "../../tools/affinity/draw.mjs";

const file = readFileSync(new URL("../work/slides.jsonl", import.meta.url)), slides = [];
for (let at = 0, end; at < file.length; at = end + 1) { end = file.indexOf(10, at); if (end < 0) end = file.length; slides.push(JSON.parse(file.toString("utf8", at, end))); }
const W = 1920, H = 1080, GAP = 160, COLUMNS = 5;
const boards = slides.map(({ id }, i) => [`${String(i + 1).padStart(2, "0")} ${id}`, (i % COLUMNS) * (W + GAP), Math.floor(i / COLUMNS) * (H + GAP)]);
const { doc, fill, look, save } = await draw(boards, W, H, "manguito-brandbook", true);

const only = process.argv[2]?.split(",").map(Number), began = Date.now();
for (const [i, { items }] of slides.entries()) {
  if (only && !only.includes(i + 1)) continue;
  const [name, x, y] = boards[i];
  await fill(name, x, y, items);
  if (process.env.TIMES) console.log(name, ((Date.now() - began) / 1000).toFixed(1));
}
const picture = await look();
if (picture) writeFileSync(new URL("../work/affinity.jpg", import.meta.url), Buffer.from(picture, "base64"));
console.log(`${slides.length} artboards\ndocument ${doc}`);
if (!only) console.log(await save());
process.exit();
