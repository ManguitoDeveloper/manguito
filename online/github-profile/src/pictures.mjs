// The pictures of the profile, besides the banner shapes: a button, a project, the private ones and the toolbox.
import { projects, stack } from "../../../landing/src/content.js";
import { WORLDS, dress, tool } from "../kit.mjs";

const COVERS = { orders: "agency.webp", ball: "pokecode.webp", notes: "heritage.webp" }, sheet = (world, style, inside) => `<main class="sheet" style="${dress(WORLDS[world])};${style}">${inside}</main>`;
export const shown = projects.filter((p) => p.act !== "hide"), hidden = projects.find((p) => p.act === "hide");

/** 48 px tall on the page, drawn once per language. The first one is mango, like "Contact me" on the landing. */
export const button = (icon, words, main, world) => ({ size: [40 + 24 + 12 + words.length * 11.5 + 24, 48], body: `<style>.sheet{width:max-content;display:flex;align-items:center;gap:10px;height:48px;padding:0 22px 0 18px;border-radius:24px;font:800 19px/1 Manguito;background:${main ? "#f56f0b" : world === "night" ? "#24283b" : "#064a30"};color:${main ? "#18181b" : world === "night" ? "#c0caf5" : "#fffbe8"}}img{height:23px}</style>${sheet(world, "", `<img src="/brand/icons/tinted/${icon}.svg?${encodeURIComponent(main ? "#18181b" : world === "night" ? "#c0caf5" : "#fffbe8")}">${words}`)}` });

/** A cell of the grid, drawn twice as sharp as its place on the page. The big one has its words, the small ones their name: the rest is written under the grid. The clear edge of each cell is the space between cells. */
export const project = (p, lang, world, shape) => {
  const small = shape === "small", phone = shape === "phone", [w, h] = small ? [268, 248] : phone ? [308, 0] : [804, 300], edge = phone ? "6px 26px" : "6px";
  const cover = `<div class="cover"><img${COVERS[p.act] ? "" : ' class="whole"'} src="/landing/assets/${COVERS[p.act] ?? "crediscore-wide.svg"}"></div>`, words = `<h2>${p.name[lang]}</h2><div class="kind">${p.kind[lang]}, ${p.year[lang]}</div>${small ? "" : `<p>${p.text[lang]}</p>`}`;
  return { size: [w, h || 400], tall: phone, body: `<style>.sheet{width:${w}px;${h ? `height:${h}px;` : ""}padding:${edge};background:none}.card{display:flex;flex-direction:${small || phone ? "column" : "row"};align-items:${small || phone ? "stretch" : "center"};gap:${small || phone ? 0 : 22}px;height:${h ? "100%" : "auto"};padding:8px;border-radius:20px;background:var(--card)}
.cover{flex:none;width:${small || phone ? 240 : 468}px;height:${small ? 150 : phone ? 144 : 272}px;overflow:hidden;border-radius:13px;background:#fff}.cover img{display:block;width:100%;height:100%;object-fit:cover;scale:1.02}.cover .whole{object-fit:contain;object-position:bottom;scale:none}
h2{font-size:${small ? 19 : phone ? 22 : 32}px;line-height:1.15;margin:${small ? "12px" : phone ? "14px" : "0"} 6px 0}.kind{margin:3px 6px 0;font:700 ${small || phone ? 13 : 16}px/1.2 Manguito;opacity:.72}p{margin:${phone ? "10px 6px 8px" : "14px 6px 0"};font-size:${phone ? 15 : 18}px;line-height:1.4;text-wrap:pretty}</style>
${sheet(world, "", `<section class="card">${cover}<div>${words}</div></section>`)}` };
};

/** He hides behind the card, as on the landing. */
export const curtain = (lang, world, phone) => {
  const [w, h, top, title, text] = phone ? [800, 660, 250, 48, 34] : [1488, 506, 242, 50, 30];
  const edge = phone ? 81 : 0; // the same width on a phone as the cells above it
  return { size: [w + edge * 2, h], body: `<style>.sheet{width:${w + edge * 2}px;height:${h}px;background:none}.him{position:absolute;height:${phone ? 380 : 372}px;right:${phone ? 60 + edge : 130}px;top:6px}.card{position:absolute;inset:${top}px ${edge}px 0;border-radius:40px;background:var(--card);padding:${phone ? "36px 40px" : "40px 48px"}}h2{font-size:${title}px;line-height:1.1}.kind{margin-top:8px;font:700 ${text - 4}px/1.2 Manguito;opacity:.72}p{margin-top:14px;font-size:${text}px;line-height:1.38;text-wrap:pretty}</style>
${sheet(world, "", `<img class="him" src="/online/github-profile/bots/neutral.webp"><section class="card"><h2>${hidden.name[lang]}</h2><div class="kind">${hidden.kind[lang]}, ${hidden.year[lang]}</div><p>${hidden.text[lang]}</p></section>`)}` };
};

export const toolbox = (lang, world, phone) => {
  const [w, name, text, logo] = phone ? [800, 38, 32, 38] : [1488, 34, 27, 36];
  return { size: [w, 1000], tall: true, body: `<style>.sheet{width:${w}px;border-radius:44px;background:var(--card);padding:${phone ? "40px" : "48px 52px"}}section{display:grid;grid-template-columns:${phone ? "1fr" : "330px 1fr"};gap:${phone ? 16 : 24}px;padding:${phone ? 26 : 22}px 0}h3{font-size:${name}px;line-height:1.2}ul{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:${phone ? "18px 30px" : "16px 32px"}}li{display:flex;align-items:center;gap:12px;font-size:${text}px;line-height:1.25}.tool{height:${logo}px;width:${logo}px;object-fit:contain}</style>
${sheet(world, "", stack.groups.map((g) => `<section><h3>${g.name[lang]}</h3><ul>${g.tools.map(([label, file]) => `<li>${tool(file, WORLDS[world])}${label}</li>`).join("")}</ul></section>`).join(""))}` };
};
