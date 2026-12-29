import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { logoLetter } from "../source/morph/logo-letter.mjs";
const r = await build({ entryPoints: ["src/main.js"], bundle: true, minify: true, format: "esm", target: "es2022", write: false, alias: { three: resolve("node_modules/three") }, plugins: [logoLetter("../source/hero/hero.part.html")],
  loader: { ".glb": "dataurl", ".hdr": "dataurl", ".png": "dataurl", ".webp": "dataurl", ".svg": "dataurl", ".bin": "binary" } });
const js = r.outputFiles[0].text.replaceAll("</script", "<\\/script");
const fonts = [["Bold", 700], ["ExtraBold", 800], ["Black", 900]].map(([name, weight]) => `@font-face{font-family:"Manguito";font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(`../../brand/font/woff2/Manguito-${name}.woff2`).toString("base64")}) format("woff2")}`).join("");
writeFileSync("index.html", readFileSync("src/page.html", "utf8").replace("/*FONT*/", () => fonts).replace("/*APP*/", () => js));
console.log("index.html", (js.length / 1e6).toFixed(1), "MB");
