// His face drawn flat, for print: every line is a vector. The shape of the screen and the eyes are the ones in brand/patterns/draw.py; scenes.py writes the eyes.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const EYES = JSON.parse(readFileSync(join(import.meta.dirname, "eyes.json"), "utf8"));
const LIGHT = { moon: ["#ffffff", "#c0caf5", "#97a8f0"], lime: ["#dcffa6", "#8edb5c", "#5cbf38"], sun: ["#fff7b8", "#ffe22e", "#ffa216"], pink: ["#ffc9d4", "#f7768e", "#df4a72"], mango: ["#ffe22e", "#ffa216", "#f56f0b"] };
const SKIN = { mango: ["#f56f0b", "#d85a04"], lime: ["#8edb5c", "#6fc43c"], sun: ["#ffe22e", "#f0c60c"], amber: ["#ffa216", "#ee8700"], palm: ["#0b6b45", "#075236"] };
export const SCREEN = "M-62 0C-62 -42 -35 -55 0 -55C35 -55 62 -42 62 0C62 35 37 45 0 45C-37 45 -62 35 -62 0Z";
const SHEEN = "M-44 -8C-44 -30 -30 -41 -12 -44C-20 -30 -26 -16 -27 0C-34 0 -40 -3 -44 -8Z";
let count = 0;
/** The screen with his eyes on. tall: how high the eyes are, in a screen of 124 x 100. */
export const screen = ({ mood = "open", light = "moon", tall = 46, glass = true, stretch = [1, 1] } = {}) => {
  const id = `f${++count}`, [a, b, c] = LIGHT[light], step = tall / 20, fit = `transform="scale(${stretch})"`, shape = SCREEN.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${+(x * stretch[0]).toFixed(2)} ${+(y * stretch[1]).toFixed(2)}`);
  return `<defs><pattern id="${id}o" width="${step}" height="${step}" patternUnits="userSpaceOnUse" x="0" y="${-4}"><circle cx="${step / 2}" cy="${step / 2}" r="${step * .19}" fill="#363b55"/></pattern><linearGradient id="${id}l" gradientUnits="userSpaceOnUse" x1="0" y1="-50" x2="0" y2="50"><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs><path d="${shape}" fill="#1a1b26"/><path d="${shape}" fill="url(#${id}o)"/><g transform="translate(0 -4) scale(${tall / 100})"><path d="${EYES[mood]}" fill="url(#${id}l)"/></g>${glass ? `<path d="${SHEEN}" ${fit} fill="#fff" opacity=".13"/>` : ""}`;
};
/** His face so close that the skin fills the card. */
export const closeUp = ({ mood, light, skin }) => `<svg class="close" viewBox="-91 -61 182 122" role="img" aria-label="Manguibot"><rect x="-91" y="-61" width="182" height="122" fill="${SKIN[skin][0]}"/><path d="M-91 61V30C-60 62 60 62 91 30V61Z" fill="${SKIN[skin][1]}"/><g transform="translate(0 4)">${screen({ mood, light, tall: 50, stretch: [1.12, 0.92] })}</g></svg>`;
export const rays = (tint, x = 78, y = 66) => `<svg class="full" viewBox="0 0 156 106" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => { const at = (d) => ((i * 20 + d) * Math.PI) / 180, p = (a) => `${(x + 200 * Math.cos(a)).toFixed(1)} ${(y + 200 * Math.sin(a)).toFixed(1)}`; return `<path fill="${tint}" d="M${x} ${y}L${p(at(4))}L${p(at(14))}Z"/>`; }).join("")}</svg>`;
/** A stamp of 25 x 30 mm with the holes on its edge, and his face waiting for the real one. */
export const stamp = () => {
  const holes = [], r = 1.05; for (let x = 0; x <= 25; x += 2.5) holes.push([x, 0], [x, 30]); for (let y = 2.5; y < 30; y += 2.5) holes.push([0, y], [25, y]);
  return `<svg viewBox="-.4 -.4 25.8 30.8" role="img" aria-label="Manguibot, where the stamp goes"><mask id="holes"><rect width="25" height="30" fill="#fff"/>${holes.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</mask><rect width="25" height="30" fill="#0b6b45" mask="url(#holes)"/><rect x="2.2" y="2.2" width="20.6" height="25.6" rx=".6" fill="#ffa216"/><path d="M2.2 27.2V20C7 27 18 27 22.8 20V27.2Q22.8 27.8 22.2 27.8H2.8Q2.2 27.8 2.2 27.2Z" fill="#ee8700"/><g transform="translate(12.5 15.4) scale(.146)">${screen({ mood: "shut", tall: 52 })}</g></svg>`;
};
