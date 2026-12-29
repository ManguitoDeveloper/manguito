import { dock, talk } from "./content.js";
import { h, icon, menu } from "./dom.js";
import { chat, connected, letter, rehearsal, send } from "./post.js";
import { canRecord, record } from "./voice.js";

const SIGN = { whatsapp: "whatsapp", email: "mail", here: "send" }, clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
/** One box for a text or a voice note, and one button for every way to send it. What was written stays when the language or the step changes. */
export function createWrite({ page, say, react, hold }) {
  const here = connected || rehearsal, ways = [...(page === "idea" ? ["whatsapp"] : ["whatsapp", "email"]), ...(here ? ["here"] : [])], root = h("div.write"), W = talk.write; let way = ways[0], text = "", contact = "", tape = null, note = null, asking = false, busy = false, hint = null, done = false, player = null;
  const quiet = () => { player?.pause(); player = null; }, tell = (words) => { hint = words; draw(); }, calm = () => { hint = null; root.querySelector(".hint")?.remove(); };
  const bars = (levels) => h("i.wave", { "aria-hidden": "true" }, levels.map((v) => h("b", { style: `height:${Math.round(12 + v * 88)}%` })));
  const start = async () => {
    if (asking) return; asking = true; hint = null;
    try { let shown = false; tape = await record({ onLevel(levels, s) { hold()?.hear(levels.at(-1) ?? 0); if (!shown) { shown = true; draw(); root.querySelector(".stop-it")?.focus({ preventScroll: true }); } const w = root.querySelector(".wave"); if (w) { w.replaceWith(bars([...Array(36 - levels.length).fill(0), ...levels])); root.querySelector("time").textContent = clock(s); } }, onEnd(n) { note = n; tape = null; react("happy"); draw(); root.querySelector(".go")?.focus({ preventScroll: true }); } }); react("neutral"); }
    catch { tell(W.deaf); } finally { asking = false; }
  };
  const drop = () => { quiet(); tape?.drop(); tape = null; if (note) URL.revokeObjectURL(note.url); note = null; draw(); };
  const play = (e) => { const b = e.currentTarget; if (player) { quiet(); b.replaceChildren(icon("play")); return; } player = new Audio(note.url); b.replaceChildren(icon("pause")); player.onended = () => { player = null; b.replaceChildren(icon("play")); }; player.play(); };
  const go = async () => {
    const by = note ? "here" : way, words = text.trim(); if (busy) return;
    if (by === "whatsapp") { open(chat(words || say(talk.hello[page])), "_blank", "noopener"); react("excited"); return; } if (by === "email") { location.href = letter(say(dock.subject), words); react("excited"); return; }
    if (!note && !words) { tell(W.blank); root.querySelector("textarea").focus({ preventScroll: true }); return; } if (!/\S+@\S+\.\S+/.test(contact) && contact.replace(/\D/g, "").length < 7) { tell(W.whom); root.querySelector("input").focus({ preventScroll: true }); return; }
    busy = true; hint = null; quiet(); draw(); const form = new FormData(); for (const [k, v] of Object.entries({ page, contact: contact.trim(), text: words, lang: document.documentElement.lang })) form.append(k, v); if (note) form.append("voice", note.blob, "voice");
    try { await send("/message", form); done = true; hold()?.done(); hold()?.show(true); react("happy"); } catch (e) { hint = e.rehearsal ? W.rehearsal : W.lost; } finally { busy = false; draw(); }
  };
  function draw() {
    if (done) { root.replaceChildren(h("p.got", { role: "status" }, say(W.got)), h("button.quiet", { onclick() { done = false; text = ""; drop(); } }, say(W.again))); return; }
    const box = h("div.box"), foot = h("div.foot"), by = note ? "here" : way;
    if (tape) box.append(h("div.tape", {}, h("button.round.stop-it", { "aria-label": say(W.stop), onclick: () => tape.stop() }, icon("stop")), bars(Array(36).fill(0)), h("time", {}, "0:00")));
    else if (note) box.append(h("div.tape", {}, h("button.round", { "aria-label": say(W.play), onclick: play }, icon("play")), bars(note.levels), h("time", {}, clock(note.seconds)))), foot.append(h("button.round.plain", { "aria-label": say(W.drop), title: say(W.drop), onclick: drop }, icon("trash")));
    else { box.append(h("textarea", { rows: 3, value: text, placeholder: say(W.hint[page]), "aria-label": say(W.label), oninput: (e) => { text = e.target.value; hold()?.write(); calm(); }, onfocus: () => react("neutral") })); if (page === "idea" && here && canRecord()) foot.append(h("button.round.plain", { "aria-label": say(W.speak), title: say(W.speak), onclick: start }, icon("mic"))); }
    if (!tape) { const split = h("div.split", {}, h("button.go", { onclick: go, "aria-disabled": busy }, icon(SIGN[by]), say(busy ? W.sending : W.by[by]))); if (!note && ways.length > 1) split.append(h("button.more", { "aria-label": say(W.choose), "aria-haspopup": "menu", "aria-expanded": "false", onclick: () => menu(split, ways.map((w) => [w, SIGN[w], say(W.ways[w])]), (w) => { way = w; hint = null; draw(); root.querySelector(w === "here" ? "input" : ".go").focus({ preventScroll: true }); }) }, icon("chevron-down"))); foot.append(split); }
    if (foot.children.length) box.append(foot);
    root.replaceChildren(box, ...(by === "here" && !tape ? [h("input.in", { type: "text", autocomplete: "email", value: contact, placeholder: say(W.contact), "aria-label": say(W.contact), oninput: (e) => { contact = e.target.value; calm(); } })] : []), ...(hint ? [h("p.hint", { role: "status" }, say(hint), hint === W.lost ? h("a.quiet", { href: chat(text.trim() || say(talk.hello[page])), target: "_blank", rel: "noopener" }, say(W.instead)) : null)] : []));
  }
  draw(); return { root, draw, get listening() { return Boolean(tape); }, focus: () => root.querySelector("textarea")?.focus({ preventScroll: true }), leave() { quiet(); tape?.stop(); } };
}
