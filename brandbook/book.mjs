// Turns slides into one offline slide show (index.html), a PDF and work/flat.html, the plain slides the PDF and Affinity are made from. The design system uses it too.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { PYTHON } from "../tools/python.mjs";
import { place } from "./src/places.mjs";

const HERE = import.meta.dirname, CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const read = (file) => readFileSync(join(HERE, file), "utf8");
const KIND = { svg: "image/svg+xml", webp: "image/webp", woff2: "font/woff2" };
const inline = (file) => `data:${KIND[file.split(".").pop()]};base64,${readFileSync(join(HERE, place(file))).toString("base64")}`;
const asText = (svg) => `data:image/svg+xml;charset=utf-8,${svg.toString().replace(/[%#"&\r\n\t]/g, encodeURIComponent)}`;
const picture = (src) => {
  const base64 = src.match(/^data:image\/svg\+xml;base64,(.*)$/)?.[1];
  if (!base64) return `src="${src}"`;
  const svg = Buffer.from(base64, "base64");
  return svg.length > 100_000 ? `data-zip="${gzipSync(svg, { level: 9 }).toString("base64")}"` : `src="${asText(svg)}"`;
};
const lighten = (body) => {
  const seen = new Set();
  return body.replace(/data-file="([^"]+)" src="([^"]*)"/g, (_, file, src) => {
    if (seen.has(file)) return `data-file="${file}"`;
    seen.add(file);
    return `data-file="${file}" ${picture(src)}`;
  });
};

/** folder: where the book lives. styles: its own css, added after the shared look. Pictures in slides start with logo/, assets/, patterns/, work/ or logos/, and the last two are the landing's. */
export const makeBook = ({ folder, title, pdf, chapters, slides, styles = [] }) => {
const face = (family, file, weight) => `@font-face{font-family:"${family}";src:url(${inline(file)}) format("woff2");font-weight:${weight};font-display:block}`;
const fonts = [
  ...[["ExtraLight", 200], ["Light", 300], ["Regular", 400], ["Medium", 500], ["SemiBold", 600], ["Bold", 700], ["ExtraBold", 800], ["Black", 900]].map(([n, w]) => face("Manguito", `../brand/font/woff2/Manguito-${n}.woff2`, w)),
  face("Nunito Sans", "assets/fonts/NunitoSans.woff2", "200 1000"), face("Maple Mono", "assets/fonts/MapleMono-Medium.woff2", 500),
  ...(slides.some((s) => /class="(mg-)?hand"/.test(s)) ? [face("Manguito Hand", "../brand/font/woff2/ManguitoHand.woff2", "400 900")] : []),
].join("\n");
const page = (id) => slides.findIndex((s) => s.includes(`id="${id}"`)) + 1;
const body = slides.join("\n").replace(/data-page="(\w+)"><\/i>/g, (_, id) => `>${page(id)}</i>`).replace(/src="((?:logo|logos|assets|work|patterns)\/[^"]+)"/g, (_, file) => `data-file="${file}" src="${inline(file)}"`);
const wrap = (files, content) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><link rel="icon" href="${inline("logo/d-color.svg")}"><style>${fonts}
${files.map(read).join("\n")}${styles.map((file) => readFileSync(join(folder, file), "utf8")).join("\n")}</style></head><body>
${content}</body></html>`;
const html = wrap(["node_modules/reveal.js/dist/reveal.css", "src/style.css", "src/player.css"], `<div class="frame"><div class="show reveal"><main class="slides">${lighten(body)}</main></div></div>
<div class="bar"><nav class="chapters" aria-label="Chapters">${chapters.map(([id, name]) => `<a href="#${id}">${name}</a>`).join("")}</nav><div class="steps"><button type="button" class="back" aria-label="Previous slide"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg></button><output aria-live="polite">1 / ${slides.length}</output><button type="button" class="next" aria-label="Next slide"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button><button type="button" class="plain full" aria-label="Full screen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div></div>
<script>${read("node_modules/reveal.js/dist/reveal.js").replaceAll("</script", "<\\/script")}</script>
<script type="module">${read("src/page.js")}</script>`);
writeFileSync(join(folder, "index.html"), html);
mkdirSync(join(folder, "work"), { recursive: true });
writeFileSync(join(folder, "work/flat.html"), wrap(["src/style.css"], `<main>${body}</main>`));

const profile = mkdtempSync(join(tmpdir(), "brandbook-")), paper = join(folder, pdf), raw = join(folder, "work", pdf);
rmSync(raw, { force: true });
try {
  execFileSync(CHROME, ["--headless=new", `--user-data-dir=${profile}`, "--no-first-run", "--no-pdf-header-footer", `--print-to-pdf=${raw}`, `file://${join(folder, "work/flat.html")}`], { stdio: "ignore", timeout: 60000 });
} catch (error) {
  // On a busy computer Chrome can fail while closing, after the PDF is written.
  if (!existsSync(raw) || !readFileSync(raw).subarray(-1024).includes("%%EOF")) throw error;
  console.warn("Chrome closed badly, but the PDF is complete");
} finally {
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
execFileSync(PYTHON, [join(HERE, "../tools/slim-pdf.py"), raw], { stdio: "inherit" });
renameSync(raw, paper);
console.log(`${slides.length} slides, ${(html.length / 1e6).toFixed(1)} MB`);
};
