// The production line as one self-contained page. Run it here: node build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { resolve } from "node:path";
import { build } from "esbuild";
const read = (f) => readFileSync(f, "utf8"), modules = resolve("../node_modules");
const { outputFiles: [js], metafile } = await build({ entryPoints: ["src/main.js"], bundle: true, minify: true, format: "esm", target: "es2022", write: false, metafile: true, alias: { three: `${modules}/three` }, loader: { ".glb": "dataurl", ".hdr": "dataurl", ".png": "dataurl", ".webp": "dataurl", ".svg": "dataurl" } });
const font = (family, weight, file) => `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(file).toString("base64")}) format("woff2")}`, fonts = [["Bold", 700], ["ExtraBold", 800], ["Black", 900]].map(([n, w]) => font("Manguito", w, `../../brand/font/woff2/Manguito-${n}.woff2`)).join("") + font("Nunito Sans", "200 1000", `${modules}/@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2`);
const html = read("src/page.html").replace("/*FONT*/", () => fonts).replace("/*CSS*/", () => read("src/style.css")).replace("/*JS*/", () => js.text.replaceAll("</script", "<\\/script")); writeFileSync("index.html", html);
const own = Object.entries(Object.values(metafile.outputs)[0].inputs).filter(([f]) => f.startsWith("src/") || f.startsWith("assets/")).reduce((s, [, v]) => s + v.bytesInOutput, 0); console.log(`index.html ${(html.length / 1e6).toFixed(2)} MB (${(gzipSync(html).length / 1e6).toFixed(2)} zipped), of which only this scene: ${(own / 1e3).toFixed(0)} KB`);
