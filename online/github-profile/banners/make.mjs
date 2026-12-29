// Draws banners. All of repos.mjs:  node make.mjs        Only some:  node make.mjs pokecode-herdr
// A new one without touching the list:  node make.mjs my-repo --word BIG --name "My repo" --line "What it does." --tools react,node-js --world lime --him wave
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { browser, store } from "../kit.mjs";
import { banner, settle, SHAPES, sizeOf } from "./banner.mjs";
import { REPOS } from "./repos.mjs";

const text = { type: "string" }, { positionals, values } = parseArgs({ allowPositionals: true, options: { word: text, name: text, line: text, tools: text, world: text, him: text } });
const asked = values.word ? [{ repo: positionals[0], world: "lime", name: positionals[0], line: "", ...values, tools: values.tools?.split(",") }] : positionals.length ? REPOS.filter((r) => positionals.includes(r.repo)) : REPOS;
if (!asked.length || !asked[0].repo) throw new Error("Which repo? Names are in repos.mjs");

const { show, picture, close } = await browser();
for (const r of asked) {
  const out = new URL(`./${r.repo}/`, import.meta.url);
  mkdirSync(out, { recursive: true });
  for (const shape of Object.keys(SHAPES)) {
    const [w, h] = sizeOf(r, shape);
    await show(banner(r, shape), w, h, shape === "social" ? 1 : 1.5, settle(shape, true));
    store(await picture(), fileURLToPath(new URL(shape === "social" ? "social.png" : shape === "wide" ? "banner.webp" : "banner-phone.webp", out)));
  }
  console.log(r.repo);
}
await close();
process.exit();
