import { CARE, HERITAGE, HURTS, JOBS, TOOLS } from "../page.js";
import { icon } from "./icon.js";
import { link } from "./move.js";

const store = ({ of, logo, href, over, name }, from) => `<a class="mg-store" data-of="${of}" href="${href}" target="_blank" rel="noopener"><img src="${from}/${logo}.svg" alt=""><span><small>${over}</small>${name}</span></a>`;
/** Give it a picture, or something big with what it means under it. links: [text, address, icon]. stores: where the app can be downloaded. logos: the folder of the logos. */
export const card = ({ title, kind, year, text, picture = "", alt = "", big = "", under = "", links = [], stores = [], logos = "./logos" } = HERITAGE) =>
  `<article class="mg-card"><div><figure${big ? " data-big" : ""}>${big ? `<strong>${big}</strong><figcaption>${under}</figcaption>` : `<img src="${picture}" alt="${alt}">`}</figure><div class="mg-about"><p class="mg-card-kind"><b>${kind}</b><span>${year}</span></p><h3>${title}</h3><p>${text}</p>${stores.length ? `<p class="mg-stores">${stores.map((one) => store(one, logos)).join("")}</p>` : ""}${links.length ? `<p class="mg-card-links">${links.map(([name, href, sign]) => link({ text: name, href, sign })).join("")}</p>` : ""}</div></div></article>`;
export const rows = ({ items = HURTS } = {}) => `<dl class="mg-rows">${items.map(([title, text, { icon: sign, code } = {}]) => `<div><dt>${sign ? icon(sign) : ""}<span>${title}</span></dt><dd>${text}${code ? `<code>${code}</code>` : ""}</dd></div>`).join("")}</dl>`;
/** Something about Daniel, in its own card after the rows. */
export const own = ({ title, text, icon: sign } = CARE) => `<div class="mg-own"><h3>${icon(sign)}<span>${title}</span></h3><p>${text}</p></div>`;
/** Jobs, the newest first. */
export const jobs = ({ items = JOBS } = {}) => `<ol class="mg-jobs">${items.map(({ when, role, where, what, icon: sign }) => `<li><time>${when}</time><h3>${icon(sign)}<span>${role}</span></h3><p class="mg-where">${where}</p><p>${what}</p></li>`).join("")}</ol>`;
/** Tools by group, each with its logo. ink: drawn in black, so it turns white on a dark page. now: the one Manguibot has in his hands. */
export const tools = ({ groups = TOOLS, logos = "./logos", now = "" } = {}) => `<div class="mg-tools">${groups.map(({ name, tools: list }) => `<div><h3>${name}</h3><ul>${list.map((tool) => `<li${tool.name === now ? ' aria-current="true"' : ""}><img src="${logos}/${tool.logo}.svg" alt=""${tool.ink ? " data-ink" : ""}>${tool.name}</li>`).join("")}</ul></div>`).join("")}</div>`;
