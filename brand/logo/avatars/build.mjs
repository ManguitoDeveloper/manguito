// Writes every avatar of avatars.mjs: the D as .svg and .png, Manguibot as .png. Run: node build.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { BOT, LOGO } from "./avatars.mjs";
import { studio } from "./studio.mjs";

const at = (file) => new URL(file, import.meta.url), logo = readFileSync(at("../svg/gradient-d.svg"), "utf8"), art = logo.slice(logo.indexOf(">", logo.indexOf("<svg")) + 1, logo.lastIndexOf("</svg>")).replace(/ affinity:id="[^"]*"/g, "");
const wrap = ({ round, back }, inside) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1000 1000" width="1000" height="1000"><clipPath id="edge">${round ? '<circle cx="500" cy="500" r="500"/>' : '<rect width="1000" height="1000"/>'}</clipPath><g clip-path="url(#edge)"><rect width="1000" height="1000" fill="${back}"/>${inside}</g></svg>`;
const { him, frame, curves, close } = await studio(), save = (name, data) => writeFileSync(at(name), data);

mkdirSync(at("work"), { recursive: true }); mkdirSync(at("../../../brandbook/assets/avatars"), { recursive: true });
const book = async (name, svg) => save(`../../../brandbook/assets/avatars/${name}.webp`, await frame(svg, 760, "webp")); // the same pictures for the brandbook
for (const a of LOGO) { const [x, y, k] = a.d, svg = wrap(a, `<g transform="translate(${x} ${y}) scale(${k})" style="fill-rule:evenodd;clip-rule:evenodd">${art}</g>`); save(`${a.name}.svg`, svg); save(`${a.name}.png`, await frame(svg, 1024)); await book(a.name, svg); save(`work/${a.name}.json`, JSON.stringify(await curves(svg))); }
const poses = [...new Map(BOT.map((a) => [a.pose[0], [a.pose[0], ...a.pose]])).values()], shots = await him(poses);
for (const a of BOT) {
  const [x, y, size] = a.see, k = 1000 / size, photo = `data:image/png;base64,${shots[a.pose[0]].toString("base64")}`;
  const svg = wrap(a, `<image href="${photo}" x="${-x * k}" y="${-y * k}" width="${k}" height="${k}"/>`); save(`${a.name}.png`, await frame(svg, 1024)); await book(a.name, svg);
  save(`work/${a.name}.png`, await frame(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><image href="${photo}" x="${-x * k}" y="${-y * k}" width="${k}" height="${k}"/></svg>`, 1024)); // only him, for Affinity
}
await close();
console.log([...LOGO, ...BOT].map((a) => a.name).join(" "));
process.exit();
