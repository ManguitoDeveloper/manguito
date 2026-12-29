// Turns the banners and the pictures of the profile into artboards: work/boards-banners.json and work/boards-profile.json. It does not touch Affinity. Run: node affinity/boards.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { foot, hub, talk } from "../../../landing/src/content.js";
import { PYTHON } from "../../../tools/python.mjs";
import { banner, settle, SHAPES, sizeOf } from "../banners/banner.mjs";
import { REPOS } from "../banners/repos.mjs";
import { browser } from "../kit.mjs";
import { button, curtain, project, shown, toolbox } from "../src/pictures.mjs";

const { show, ask, close } = await browser(), look = readFileSync(new URL("measure.js", import.meta.url), "utf8");
const board = async (name, column, row, body, [w, h], script = "") => {
  await show(body, Math.ceil(w), h, 1, script); await ask(`${look};1`);
  const [width, height, items] = JSON.parse(await ask("measure()"));
  return { name, column, row, width: Math.ceil(width), height: Math.ceil(height), items };
};
const save = (file, boards) => {
  mkdirSync(new URL("../work/", import.meta.url), { recursive: true });
  writeFileSync(new URL(`../work/boards-${file}.json`, import.meta.url), execFileSync(PYTHON, [fileURLToPath(new URL("outlines.py", import.meta.url))], { input: JSON.stringify(boards), maxBuffer: 2 ** 30 }));
  console.log(file, boards.length, "artboards");
};

try {
  const banners = [];
  for (const [row, r] of REPOS.entries()) for (const [column, shape] of Object.keys(SHAPES).entries()) banners.push(await board(`${r.repo} ${shape}`, column, row, banner(r, shape), sizeOf(r, shape), settle(shape, true)));
  save("banners", banners);

  const profile = [];
  for (const [i, [lang, mode, world, last]] of [["en", "light", "lime", "paper"], ["en", "dark", "night", "night"], ["es", "light", "lime", "paper"], ["es", "dark", "night", "night"]].entries()) {
    const words = lang === "en" ? ["HELLO", "THANKS", "Write to me"] : ["HOLA", "GRACIAS", "Escríbeme"]; let column = 0;
    const put = async (name, { size, body }, script) => profile.push(await board(`${name} ${mode} ${lang}`, column++, i, body, size, script));
    for (const shape of ["wide", "phone"]) for (const [name, word, title, line, w, him] of [["hello", words[0], hub.title[lang], hub.text[lang], world, "wave"], ["thanks", words[1], foot.thanks[lang], `${talk.reply[lang]}.`, last, "thanks"]]) await put(`${name} ${shape}`, { size: SHAPES[shape].size, body: banner({ word, name: title, line, world: w, him }, shape) }, settle(shape));
    for (const p of shown) await put(`project ${p.name[lang]}`, project(p, lang, world, p.act === "greet" ? "wide" : "small"));
    await put("project Crediscore phone", project(shown.find((p) => p.act === "greet"), lang, world, "phone"));
    await put("private", curtain(lang, world)); await put("private phone", curtain(lang, world, true));
    await put("tools", toolbox(lang, world)); await put("tools phone", toolbox(lang, world, true));
    await put("button mail", button("mail", words[2], true, world)); await put("button linkedin", button("linkedin", "LinkedIn", false, world));
  }
  save("profile", profile);
} finally {
  await close();
}
process.exit();
