// Draws the cards, papers and posts as their own Affinity files, one artboard per piece: node affinity/pieces.mjs [cards|paperwork|social|patterns]...
// Run `node pieces.mjs affinity && python affinity/shapes.py pieces` first, with Affinity open and its MCP server on. Affinity may only save on the Desktop, so each file is saved there, moved to its folder and opened again.
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { draw, openFile } from "../../tools/affinity/draw.mjs";

const HERE = join(import.meta.dirname, ".."), COLUMNS = { cards: 4, paperwork: 6, social: 5, patterns: 6 }, want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(COLUMNS);
for (const set of want) {
  const file = join(HERE, `../affinity/manguito-${set}.af`), pieces = JSON.parse(readFileSync(join(HERE, `work/${set}.json`), "utf8")), boards = [], gap = set === "cards" ? 60 : 120;
  if (existsSync(file)) { console.log(`${file} is already there. Close it in Affinity and move it away first, so nobody's changes get lost.`); continue; }
  let x = 0, y = 0, tall = 0;
  for (const [i, { id, w, h }] of pieces.entries()) { if (i && i % COLUMNS[set] === 0) { x = 0; y += tall + gap; tall = 0; } boards.push([id, x, y, w, h]); x += w + gap; tall = Math.max(tall, h); }
  const { fill, look, saveNew, told } = await draw(boards, pieces[0].w, pieces[0].h, null, false, 96);
  for (const [i, { id, items }] of pieces.entries()) {
    const [, left, top] = boards[i];
    await fill(id, left, top, items);
  }
  writeFileSync(join(HERE, `work/${set}.jpg`), Buffer.from(await look(), "base64"));
  const made = await saveNew(basename(file).replace(".af", `-${Date.now()}.af`)); renameSync(made.split("\n").at(-1), file); openFile(file, { background: true });
  console.log(`${file}: ${boards.length} artboards, ${told.texts} texts`);
  for (const one of told.off) console.log("out of place:", one.join(" | "));
}
process.exit();
