import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "esbuild";

const HERE = import.meta.dirname, REPO = join(HERE, "../../../.."), OUT = join(REPO, "manguibot/3d/print");
const FIGURES = ["rock", "bookend", "builds", "designs", "explores"], WEIGHTS = { 900: "Black", 700: "Bold", 500: "Medium" };
const read = (...path) => readFileSync(join(...path), "utf8");
const withFonts = (html) => Object.entries(WEIGHTS).reduce((page, [weight, name]) => page.replace(`FONT${weight}`, () => `data:font/woff2;base64,${readFileSync(join(REPO, `brand/font/woff2/Manguito-${name}.woff2`)).toString("base64")}`), html);

const { outputFiles: [js] } = await build({ entryPoints: [join(HERE, "main.js")], bundle: true, minify: true, format: "iife", write: false, nodePaths: [join(REPO, "landing/node_modules")], logLevel: "warning" });
const figures = Object.fromEntries(FIGURES.map((name) => [name, JSON.parse(read(HERE, `../work/page/${name}.json`))]));
const page = withFonts(read(HERE, "page.html")).replace("FIGURES=DATA", () => `FIGURES=${JSON.stringify(figures)}`).replace("<script>CODE", () => `<script>${js.text.replaceAll("</script", "<\\/script")}`);
writeFileSync(join(OUT, "assembly.html"), page);
writeFileSync(join(OUT, "shopping-and-paint.html"), withFonts(read(HERE, "guide.src.html")));
console.log(`assembly.html ${(page.length / 1e6).toFixed(1)} MB`);
