import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { BRAND, HOME, LINKS, NAME, WORDS } from "./src/words.mjs";
const here = (path) => new URL(path, import.meta.url), read = (path) => readFileSync(here(path), "utf8");

const logo = read("../../brand/logo/svg/gradient-d.svg");
const paths = [...logo.matchAll(/<path d="([^"]+)" style="fill:url\(#_Linear(\d)\);"\/>/g)];
const ramps = [...logo.matchAll(/<linearGradient id="_Linear(\d)"[^>]*gradientTransform="([^"]+)">(.*?)<\/linearGradient>/gs)];
if (paths.length !== 4 || ramps.length !== 4) throw new Error("The logo changed: it no longer has four shapes with a gradient each");
const hex = (rgb) => "#" + rgb.split(",").map((n) => Number(n).toString(16).padStart(2, "0")).join("");
const stops = (ramp) => [...ramp.matchAll(/offset="([\d.]+)" style="stop-color:rgb\(([\d,]+)\)/g)].map(([, at, rgb]) => `<stop offset="${at}" stop-color="${hex(rgb)}"/>`).join("");
const drawn = paths.map(([, d, n]) => `<path fill="url(#manguito-${n})" d="${d}"/>`);
/** The D as it is in the logo file, without what the editor adds. The outer transforms of that file are folded into one. */
const mark = `<svg viewBox="190 70 620 860" aria-hidden="true"><defs>${ramps.map(([, n, matrix, ramp]) => `<linearGradient id="manguito-${n}" x2="1" gradientUnits="userSpaceOnUse" gradientTransform="${matrix}">${stops(ramp)}</linearGradient>`).join("")}</defs><g fill-rule="evenodd" transform="matrix(1.940031 0 0 1.940031 -2090.737167 -2511.989881)"><g transform="translate(1050 1050)">${drawn.slice(0, 2).join("")}</g><g transform="translate(0 1050)">${drawn.slice(2).join("")}</g></g></svg>`;

const data = (path, type) => `data:${type};base64,` + readFileSync(here(path)).toString("base64");
const font = (name) => data(`files/${name}.woff2`, "font/woff2");
const css = read("src/credit.css").trim().replace("NAMEFONT", font("manguito-name")).replace("FONT", font("manguito")).replace("BOT", data("files/manguibot.webp", "image/webp"));
const miniCss = read("src/minimal.css").trim().replace("NAMEFONT", font("manguito-mini-name")).replace("FONT", font("manguito-mini"));
const icon = (name) => read(`../../brand/icons/svg/${name}.svg`).trim().replace(' xmlns="http://www.w3.org/2000/svg"', "");
const DRAWN = { d: "196.5 76.6 607 846.8", whatsapp: "1.9 1.6 20.4 21.4", github: "2.25 1.6 18 21.4", linkedin: "1.8 1.6 20.4 21.4", robot: "1.14 .32 21.72 23.23" };
const cut = (svg, name) => svg.replace(/viewBox="[^"]+"/, `viewBox="${DRAWN[name]}"`);
const picture = `<span class="manguito-mark" aria-hidden="true">${cut(mark, "d")}<span class="manguito-bot"></span></span>`;
const AWAY = `target="_blank" rel="noopener"`;
const links = LINKS.map(({ icon: to, name, href }) => `<a href="${href}" data-to="${to}" aria-label="${name}" title="${name}" ${AWAY}>${cut(icon(to), to)}</a>`).join("");
const credit = (lang) => `<div class="manguito" lang="${lang}">${picture}<div class="manguito-text"><span class="manguito-who">${WORDS[lang]}<a class="manguito-name" href="${HOME}" ${AWAY}>${NAME}</a></span><span class="manguito-links">${links}</span></div></div>`;

const miniCredit = (lang) => `<a class="manguito-mini" lang="${lang}" href="${HOME}" ${AWAY}><span>${WORDS[lang]}</span><b>${cut(icon("robot"), "robot")}${BRAND}</b></a>`;

const CREDITS = [["snippet", css, credit], ["snippet-minimal", miniCss, miniCredit]];
for (const lang of ["es", "en"]) for (const [file, style, markup] of CREDITS) writeFileSync(here(`${file}.${lang}.html`), `<style>\n${style}\n</style>\n${markup(lang)}\n`);
const split = (style) => { const lines = style.split("\n"); return [lines.slice(0, 2).join(""), lines.slice(2).join("")]; };
const [faces, look] = split(css), [miniFaces, miniLook] = split(miniCss);
const both = (markup) => ({ es: markup("es"), en: markup("en") });
const values = { __FACES__: faces + miniFaces, __LOOK__: look + miniLook, __CREDIT__: { big: both(credit), minimal: both(miniCredit) } };
writeFileSync(here("manguito-credit.js"), read("src/element.js").replace(/__[A-Z]+__/g, (key) => JSON.stringify(values[key])));
writeFileSync(here("demo.html"), read("src/demo.html"));

// The same drawings and letters as files, for a project that builds its own component
mkdirSync(here("files"), { recursive: true });
writeFileSync(here("files/manguito-d.svg"), mark.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ').replace(' aria-hidden="true"', "") + "\n");
for (const to of [...LINKS.map((link) => link.icon), "robot"]) copyFileSync(here(`../../brand/icons/svg/${to}.svg`), here(`files/${to}.svg`));
