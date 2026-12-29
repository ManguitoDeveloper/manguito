import { foot, hub, paths, small } from "../../landing/src/content.js";
import { signed } from "./page.js";
import { GROUPS, icon } from "./parts/icon.js";

export default { title: "Base" };
const COLOURS = [["ground", "The page"], ["text", "Text"], ["soft", "Help text"], ["line", "Lines between things"], ["edge", "Edge of a field or button"], ["main", "Main button"], ["on-main", "Text on the main button"], ["field", "Inside a field"], ["card", "Card"], ["on-card", "Text on a card"], ["hot", "Accent text"], ["tray", "Menu"], ["say", "What Daniel says"], ["foot", "End of the page"], ["word", "The big name at the end"], ["good", "It worked"], ["bad", "It didn't"], ["careful", "Look at this first"], ["info", "Good to know"]];
const STEPS = [4, 8, 12, 16, 24, 32, 48, 64, 80, 120];
export const Colours = () => `<div class="sb-swatches">${COLOURS.map(([name, job]) => `<div class="sb-swatch"><i style="background:var(--mg-${name})"></i>${job}<code>--mg-${name}</code></div>`).join("")}</div>`;
export const Text = () => `<div class="sb-stack sb-wide"><p class="mg-display">${hub.title.en}</p><h2 class="mg-title">${paths.team.end.title.en}</h2><h3 class="mg-subtitle">${paths.idea.me[0][0].en}</h3><p class="mg-lead">${paths.idea.lead.en}</p><p class="mg-text">${paths.idea.me[0][1].en}</p><span class="mg-label">${small.code.en}</span></div>`;
export const Handwriting = () => `<div class="sb-stack sb-wide"><h2 class="mg-title">${signed(paths.idea.end.title)}</h2><h2 class="mg-title">${signed(foot.thanks)}</h2><p class="mg-text">One word by hand in a big title, the same size as the rest. On a card, a short greeting. Never in small text.</p></div>`;
export const Space = () => `<div class="sb-steps">${STEPS.map((n) => `<div><span>${n}</span><i style="width:var(--mg-${n})"></i></div>`).join("")}</div>`;
export const Corners = () => `<div class="sb-corners">${["small", "field", "card", "round"].map((n) => `<div><i style="border-radius:var(--mg-corner-${n})"></i><span class="mg-label">${n}</span></div>`).join("")}</div>`;
export const Icons = () => `<div class="sb-stack sb-groups">${Object.entries(GROUPS).map(([title, icons]) => `<section><h2 class="mg-subtitle">${title}</h2><div class="sb-icons">${Object.keys(icons).map((n) => `<figure>${icon(n)}<figcaption>${n}</figcaption></figure>`).join("")}</div></section>`).join("")}</div>`;
