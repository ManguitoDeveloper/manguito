// One banner in its three shapes: `wide` for the README on a computer, `phone` for the README on a phone, `social` for the picture GitHub shows when somebody shares the link.
import { WORLDS, dress, tool } from "../kit.mjs";
import { lockup, school } from "./lockup.mjs";

export const SHAPES = {
  wide: { size: [1280, 480], word: { x: 44, y: 38, w: 1130, h: 208 }, him: { h: 404, right: 92, bottom: 40 }, card: { x: 44, bottom: 36, w: 640, pad: 28 }, text: [40, 25], tools: 36, cell: 9, round: 36, art: 80, logos: 72, column: { w: 340, h: 370, right: 40 } },
  phone: { size: [800, 780], word: { x: 32, y: 36, w: 736, h: 230 }, him: { h: 0, right: 48, bottom: 0 }, card: { x: 28, bottom: 28, w: 744, pad: 34 }, text: [54, 35], tools: 50, cell: 9, round: 44, art: 106, logos: 80, tall: 960 },
  social: { size: [1280, 640], word: { x: 56, y: 58, w: 1168, h: 270 }, him: { h: 520, right: 60, bottom: 52 }, card: { x: 56, bottom: 52, w: 640, pad: 38 }, text: [54, 34], tools: 50, cell: 12, round: 0, art: 120, logos: 88, artCard: 720, column: { w: 372, h: 430, right: 44 } },
};

/** On a phone he goes under a word that has to stay whole, or under the logos, so that picture is taller. */
export const sizeOf = ({ word = "", clear, logos }, shape) => [SHAPES[shape].size[0], ((word.includes("\n") || clear || logos) && SHAPES[shape].tall) || SHAPES[shape].size[1]];

/** repo: { word, name, line, tools, world, him }. A word with a line break is set in two lines. clear: nothing covers the word (two lines are always clear). logos: the client's logos instead of the word. art: a drawing from ./logos, bigger, before the tools. ink: another colour for the word. logos can be "school": the university's shield and the school's mark. */
export function banner(repo, shape) {
  const { word = "", name, line, tools = [], world, him = "wave", logos, art, clear, ink } = repo;
  const w = WORLDS[world], s = SHAPES[shape], [W, H] = sizeOf(repo, shape), [title, text] = s.text, stacked = word.includes("\n");
  if (!w) throw new Error(`No world called "${world}". There are: ${Object.keys(WORLDS).join(", ")}`);
  return `<style>
.sheet{width:${W}px;height:${H}px;border-radius:${s.round}px;--cell:${s.cell}px}
.word{left:${s.word.x}px;top:${s.word.y}px}
.him{position:absolute;height:${s.him.h}px;right:${s.him.right}px;bottom:${s.him.bottom}px}
.shade{position:absolute;border-radius:50%;background:var(--shade)}
.card{position:absolute;left:${s.card.x}px;bottom:${s.card.bottom}px;max-width:${(art && s.artCard) || s.card.w}px;${shape === "phone" ? `width:${s.card.w}px;` : ""}padding:${s.card.pad * 0.86}px ${s.card.pad}px ${s.card.pad * 0.93}px;border-radius:${s.card.pad}px;background:var(--card)}
h1{font-size:${title}px;line-height:1.1;text-wrap:balance}
p{font-size:${text}px;line-height:1.36;margin-top:${text * 0.36}px;text-wrap:pretty}
${stacked ? `.word.stack{line-height:.86;--cell:${Math.round(s.cell * 0.56)}px;opacity:1}${shape === "phone" ? ".word.stack{color:var(--word);background:none}" : ""}.card{width:${s.card.w}px}` : ""}${ink ? `.sheet .word{color:${ink};opacity:1}` : ""}
.tools{display:flex;align-items:center;gap:${s.tools * 0.42}px;margin-top:${text * 0.72}px}.art{width:${s.art}px;height:${s.art}px;margin-right:${s.tools * 0.2}px}.tool{height:${s.tools}px;width:auto;max-width:${s.tools * 1.5}px;object-fit:contain}
</style><main class="sheet${w.dots ? " dots" : ""}" style="${dress(w)}" data-shape="${shape}">${logos === "school" ? school(s.logos * 1.6, [373 / 463, 517 / 481]) : logos ? lockup(s.logos) : `<div class="word${stacked ? " stack" : ""}${clear ? " clear" : ""}">${word.replace("\n", "<br>")}</div>`}<div class="shade"></div><img class="him" src="/online/github-profile/bots/${him}.webp" alt="Manguibot"><section class="card"><h1>${name}</h1><p>${line}</p>${tools.length ? `<div class="tools">${art ? `<img class="art" src="/online/github-profile/banners/logos/${art}.png" alt="${art}">` : ""}${tools.map((t) => tool(t, w)).join("")}</div>` : ""}</section></main>`;
}

/** Runs in the page: the word grows until it fills its place, and the shade goes under him. On a phone he takes the room the card leaves. whole: the card never covers the word, for words that have to be read. */
export const settle = (shape, whole = false) => {
  const { word: { x, y, w, h }, him, column, card: at } = SHAPES[shape];
  return `const q=(s)=>document.querySelector(s),word=q(".word"),he=q(".him"),shade=q(".shade"),logos=q(".lockup"),top=q(".card").offsetTop,H=q(".sheet").offsetHeight,W=q(".sheet").offsetWidth;
if(logos){logos.style.left="${at.x + at.pad}px";logos.style.top=(${him.h}?(top-logos.offsetHeight)/2+6:${y + 24})+"px"}
if(word&&word.matches(".stack")){
const probe=word.cloneNode();probe.innerHTML="MCA-<br>PHONE-NOTIFY";probe.style.fontSize="100px";word.after(probe);const longest=probe.getBoundingClientRect().width;probe.remove();
word.style.fontSize=Math.min((${column ? `W-${x + column.w + column.right + 24}` : w})/longest*100,(top-${y}-24)/1.72)+"px";
}else if(word)word.style.fontSize=Math.min(${w}/word.getBoundingClientRect().width*100,${h}/.7${whole ? `,(q(".card").offsetTop-${y}-8)/.72` : ""})+"px";
let foot=${him.bottom};
const above=logos||(word&&word.matches(".stack,.clear")?word:null);
if(!${him.h}){foot=H-top+22;he.style.bottom=foot+"px";he.style.height=Math.min(430,H-foot-(above?above.offsetTop+above.offsetHeight+10:28))+"px";if(above)he.style.right=(W-he.offsetWidth)/2+"px"}
const card=q(".card").getBoundingClientRect(),free=he.getBoundingClientRect().right-card.right-14;
if(${him.h}&&word&&word.matches(".stack")){he.style.height="${column?.h}px";if(he.offsetWidth>${column?.w})he.style.height=he.offsetHeight*${column?.w}/he.offsetWidth+"px";he.style.right=${column?.right}+(${column?.w}-he.offsetWidth)/2+"px"}
else if(${him.h}&&he.offsetWidth>free)he.style.height=he.offsetHeight*free/he.offsetWidth+"px";
const b=he.getBoundingClientRect();
if(${him.h}&&word&&word.matches(".clear"))word.style.fontSize=Math.min(1,(b.left-${x}-16)/word.getBoundingClientRect().width,(top-${y}-30)/.72/parseFloat(word.style.fontSize))*parseFloat(word.style.fontSize)+"px";
shade.style.cssText+=";width:"+b.width*.6+"px;height:"+b.height*.045+"px;filter:blur("+b.height*.016+"px)";
shade.style.left=b.left+(b.width-shade.offsetWidth)/2+"px";shade.style.top=H-foot+(${him.h}?${Math.round(him.bottom * 0.3)}:2)+"px";`;
};
