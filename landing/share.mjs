// Draws the pictures WhatsApp and LinkedIn show for the page: node share.mjs. They go to assets/share-en.jpg and assets/share-es.jpg, 1200 x 630.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PYTHON } from "../tools/python.mjs";
import { byHand, hub } from "./src/content.js";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", data = (file, type) => `data:${type};base64,${readFileSync(file).toString("base64")}`;
const colour = (name) => readFileSync("src/style.css", "utf8").match(new RegExp(`--${name}: (#\\w+)`))[1];
const work = mkdtempSync(join(tmpdir(), "share-")), font = data("../brand/font/woff2/Manguito-Black.woff2", "font/woff2"), hand = data("../brand/font/woff2/ManguitoHand.woff2", "font/woff2"), him = data("../brandbook/assets/mascot/big-wave.webp", "image/webp");
for (const lang of ["en", "es"]) {
  const page = join(work, `${lang}.html`), shot = join(work, `${lang}.png`);
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:Manguito;src:url(${font})}@font-face{font-family:"Manguito Hand";src:url(${hand})}*{margin:0;box-sizing:border-box}
body{position:relative;width:1200px;height:630px;overflow:hidden;background:${colour("paper")};color:${colour("ink")};font-family:Manguito}
h1{position:absolute;left:72px;top:50%;translate:0 -50%;width:${lang === "es" ? 600 : 620}px;font-size:${lang === "es" ? 84 : 86}px;line-height:1.04;text-wrap:balance}h1 b{display:block;font-weight:inherit}.greeting{white-space:nowrap}.hand,.mark{color:${colour("logo-leaf")}}.hand{font-family:"Manguito Hand";font-size:.9em;font-style:normal}.mark{font-feature-settings:"case"}.mark:first-child{margin-right:.02em}.mark:last-child{margin-left:.02em}
.him{position:absolute;right:-6px;bottom:-92px;height:690px}</style>
<h1><b>${byHand(hub.title[lang].replace("! ", "!<br>"))}</b><b>${hub.question[lang]}</b></h1><img class="him" src="${him}">`);
  execFileSync(CHROME, ["--headless=new", "--no-first-run", "--hide-scrollbars", `--user-data-dir=${join(work, "chrome")}`, "--window-size=1202,900", "--virtual-time-budget=3000", `--screenshot=${shot}`, page], { stdio: "ignore" });
  execFileSync(PYTHON, ["-c", "import sys;from PIL import Image;Image.open(sys.argv[1]).crop((1,1,1201,631)).convert('RGB').save(sys.argv[2],quality=88,optimize=True)", shot, `assets/share-${lang}.jpg`], { stdio: "inherit" });
}
rmSync(work, { recursive: true, force: true });
