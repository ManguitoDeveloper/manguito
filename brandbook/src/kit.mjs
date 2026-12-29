// What every printed or posted piece is made of: the font, the logo, the icons and Manguibot, all inside the file, so it opens anywhere.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as page from "../../landing/src/content.js";
import { place } from "./places.mjs";

export const BOOK = join(import.meta.dirname, "..");
const KIND = { svg: "image/svg+xml", webp: "image/webp", png: "image/png", gif: "image/gif", woff2: "font/woff2" };
export const data = (file) => `data:${KIND[file.split(".").pop()]};base64,${readFileSync(join(BOOK, place(file))).toString("base64")}`;
const face = (family, file, weight) => `@font-face{font-family:"${family}";src:url(${data(file)}) format("woff2");font-weight:${weight};font-display:block}`;
export const fonts = [...[["Bold", 700], ["ExtraBold", 800], ["Black", 900]].map(([n, w]) => face("Manguito", `../brand/font/woff2/Manguito-${n}.woff2`, w)), face("Nunito Sans", "assets/fonts/NunitoSans.woff2", "200 1000"), face("Maple Mono", "assets/fonts/MapleMono-Medium.woff2", 500)].join("\n");
/** One word by hand in a big title, or a short greeting on a card. Only the pieces that have one carry the font. */
export const HAND = `${face("Manguito Hand", "../brand/font/woff2/ManguitoHand.woff2", "400 900")}.hand{font-family:"Manguito Hand";letter-spacing:0}`;
export const logo = (name, more = 'class="logo"') => `<img ${more} data-file="logo/${name}.svg" src="${data(`logo/${name}.svg`)}" alt="ManguitoDev">`;
export const him = (name, more = "") => `<img ${more} data-file="assets/mascot/${name}.webp" src="${data(`assets/mascot/${name}.webp`)}" alt="Manguibot">`;
export const icon = (name) => readFileSync(join(BOOK, `../brand/icons/svg/${name}.svg`), "utf8").trim().replace("<svg ", '<svg class="icon" ');
/** His eyes in dots, from brand/patterns/svg/eyes/. They take the colour of the text. */
export const eyes = (name) => readFileSync(join(BOOK, place(`patterns/eyes/${name}.svg`)), "utf8").trim().replace("<svg ", `<svg class="eyes" role="img" aria-label="Manguibot" `);
export const pattern = (name) => `url(${data(`patterns/${name}.svg`)})`;
const { mail, github, linkedin, whatsapp, site } = page, short = (link) => link.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "");
/** Only what the landing already shows. */
export const reach = { mail: ["mail", mail], whatsapp: ["whatsapp", whatsapp.replace(/^.*?(58)(\d{3})(\d{3})(\d{4}).*$/, "+$1 $2 $3 $4")], github: ["github", short(github)], linkedin: ["linkedin", short(linkedin)], site: ["web", short(site)] };
export const lines = (...which) => which.map((k) => `<li>${icon(reach[k][0])}<span>${reach[k][1]}</span></li>`).join("");
export { page };
export const LOOK = `*{box-sizing:border-box;margin:0;padding:0}:root{--mango:#f56f0b;--lime:#8edb5c;--forest:#053a26;--palm:#0b6b45;--cream:#fffbe8;--screen:#1a1b26;--moon:#c0caf5;--blue:#7aa2f7;--paper:#fbfbf9;--ink:#18181b;--bark:#1d0b00;--sun:#ffe22e}
body{font:400 14px/1.5 "Nunito Sans",sans-serif;color:var(--ink);-webkit-print-color-adjust:exact;print-color-adjust:exact}img{display:block}h1,h2,h3,b,th,strong{font-family:Manguito,sans-serif;font-weight:800;line-height:1.15}ul,ol{list-style:none}.icon{width:1.2em;height:1.2em;flex:none}`;
export const doc = (size, css, body) => `<!doctype html><html><head><meta charset="utf-8"><style>${fonts}
${LOOK}@page{size:${size};margin:0}${css}</style></head><body>${body}</body></html>`;
export const TONES = ".mango{background:var(--mango);color:var(--bark)}.lime{background:var(--lime);color:var(--forest)}.screen{background:var(--screen);color:var(--moon)}.cream{background:var(--cream);color:var(--forest)}.forest{background:var(--forest);color:var(--cream)}";
