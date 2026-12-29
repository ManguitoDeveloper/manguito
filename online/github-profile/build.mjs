// Draws every picture of README.md and README.es.md into assets/. Before the first time: node src/bots.mjs, node src/frames.mjs and node src/desk.mjs. Run: node build.mjs [part of a name]
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { foot, hub, talk } from "../../landing/src/content.js";
import { banner, settle, SHAPES } from "./banners/banner.mjs";
import { browser, store, WORLDS } from "./kit.mjs";
import { button, curtain, project, shown, toolbox } from "./src/pictures.mjs";
import { PYTHON } from "../../tools/python.mjs";

const only = process.argv[2] ?? "", at = (file) => fileURLToPath(new URL(file, import.meta.url)), { show, picture, ask, send, close } = await browser();
mkdirSync(at("assets"), { recursive: true }); mkdirSync(at("work"), { recursive: true });
const draw = async (name, { size: [w, h], tall, body }, sharp = 1) => {
  if (!name.includes(only)) return;
  await show(body, Math.ceil(w), h, sharp);
  const box = await ask('(()=>{const r=document.querySelector(".sheet").getBoundingClientRect();return[Math.ceil(r.width),Math.ceil(r.height)]})()');
  if (tall || box[0] !== Math.ceil(w)) await send("Emulation.setDeviceMetricsOverride", { width: box[0], height: box[1], deviceScaleFactor: sharp, mobile: false });
  store(await picture(), at(`assets/${name}.webp`));
};
const WORDS = { hello: { en: "HELLO", es: "HOLA" }, thanks: { en: "THANKS", es: "GRACIAS" } };

for (const lang of ["en", "es"]) for (const [mode, world, last] of [["light", "lime", "paper"], ["dark", "night", "night"]]) {
  for (const shape of ["wide", "phone"]) {
    const [w, h] = SHAPES[shape].size, tag = `${shape === "phone" ? "-phone" : ""}-${mode}.${lang}`;
    if (`hello${tag}`.includes(only)) {
      await show(banner({ word: WORDS.hello[lang], name: hub.title[lang], line: hub.text[lang], world, him: "neutral" }, shape), w, h, 1, settle(shape));
      store(await picture(), at(`assets/hello-still${tag}.webp`));
      const [x, y, tall] = await ask('(()=>{const he=document.querySelector(".him"),r=he.getBoundingClientRect();he.style.visibility="hidden";return[r.left+r.width/2,r.bottom,r.height]})()');
      writeFileSync(at(`work/still${tag}.png`), await picture());
      execFileSync(PYTHON, [at("src/film.py"), at(`work/still${tag}.png`), x, y, tall, at(`assets/hello${tag}.webp`)].map(String), { stdio: "inherit" });
    }
    if (`thanks${tag}`.includes(only)) {
      await show(banner({ word: WORDS.thanks[lang], name: foot.thanks[lang], line: `${talk.reply[lang]}.`, world: last, him: "thanks" }, shape), w, h, 1.2, settle(shape));
      store(await picture(), at(`assets/thanks${tag}.webp`));
    }
  }
  await draw(`mail-${mode}.${lang}`, button("mail", { en: "Write to me", es: "Escríbeme" }[lang], true, world), 2);
  await draw(`linkedin-${mode}.${lang}`, button("linkedin", "LinkedIn", false, world), 2);
  await draw(`portfolio-${mode}.${lang}`, button("web", { en: "Portfolio", es: "Portafolio" }[lang], false, world), 2);
  for (const p of shown) await draw(`project-${p.act}-${mode}.${lang}`, project(p, lang, world, p.act === "greet" ? "wide" : "small"), 2);
  await draw(`project-greet-phone-${mode}.${lang}`, project(shown.find((p) => p.act === "greet"), lang, world, "phone"), 2);
  await draw(`curtain-${mode}.${lang}`, curtain(lang, world)); await draw(`curtain-phone-${mode}.${lang}`, curtain(lang, world, true));
  await draw(`toolbox-${mode}.${lang}`, toolbox(lang, world)); await draw(`toolbox-phone-${mode}.${lang}`, toolbox(lang, world, true));
}
for (const [mode, world] of [["light", WORLDS.lime], ["dark", WORLDS.night]]) if (`desk-${mode}`.includes(only) || `desk-still-${mode}`.includes(only)) execFileSync(PYTHON, [at("src/desk.py"), at("work/desk"), world.back, at(`assets/desk-${mode}.webp`), at(`assets/desk-still-${mode}.webp`)], { stdio: "inherit" });
await close();
process.exit();
