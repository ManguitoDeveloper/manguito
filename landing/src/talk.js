import { byHand, cv, paths, small, talk } from "./content.js";
import { bubble } from "./bubble.js";
import { h, icon } from "./dom.js";
import { createMeet } from "./meet.js";
import { chat } from "./post.js";
import { createWrite } from "./write.js";

/** The end of a page is a conversation: he asks, the visitor answers with one of three replies, and what that needs opens under it. react(state): he does something. hold(): the things he can have in his hands (things.js), or nothing. turn(): an answer opened or closed, so the talk has another length. */
export function createTalk({ root, page, react, hold, turn }) {
  const say = (t) => t[document.documentElement.lang === "es" ? "es" : "en"], main = page === "idea" ? "whatsapp" : "cv", write = createWrite({ page, say, react, hold }), meet = createMeet({ page, say, react, hold }); let step = null, low = 0, over = null, off = 0;
  const HOLDS = { whatsapp: "phone", cv: "paper", write: "clipboard", meet: "agenda" }, peek = (k) => ({ onpointerenter: (e) => { if (e.pointerType === "mouse") { clearTimeout(off); over = HOLDS[k]; } }, onpointerleave: () => { clearTimeout(off); off = setTimeout(() => { over = null; }, 450); }, onfocus: (e) => { if (e.currentTarget.matches(":focus-visible")) { clearTimeout(off); over = HOLDS[k]; } }, onblur: () => { over = null; } });
  const time = () => new Intl.DateTimeFormat(document.documentElement.lang === "es" ? "es-VE" : "en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "America/Caracas" }).format(new Date());
  const told = (t) => say(t).replace("{time}", time()).replace("son las 1:", "es la 1:");
  const status = () => h("p.status", {}, [page === "hiring" ? talk.hear : talk.open, talk.clock, ...(page === "idea" ? [talk.reply] : [])].map((t) => h("span", {}, told(t))));
  const share = async (e) => {
    const b = e.currentTarget, words = b.lastChild; if (matchMedia("(pointer: coarse)").matches && navigator.share) { navigator.share({ url: location.href, title: say(small.title) }).catch(() => {}); return; }
    try { await navigator.clipboard.writeText(location.href); react("thumbsup"); words.textContent = say(small.copied); setTimeout(() => { words.textContent = say(talk.share); }, 2200); } catch { words.textContent = location.href; }
  };
  const paper = () => { const file = say(cv), lang = document.documentElement.lang === "es" ? "es" : "en"; return h("div.paper", {}, h("a.sheet", { href: file, target: "_blank", rel: "noopener", "aria-label": say(talk.read) }, h("img", { src: `assets/cv-${lang}.webp`, alt: "", width: 420, height: 544 })), h("div.acts", {}, h("a.solid", { href: file, download: true, onclick: () => { hold()?.give(); react("happy"); } }, icon("download"), say(talk.take)), h("a.quiet", { href: file, target: "_blank", rel: "noopener" }, say(talk.read)), page === "hiring" ? h("button.quiet", { onclick: share }, icon("share"), h("span", {}, say(talk.share))) : null)); };
  const STEPS = { cv: { sign: "file", part: paper }, write: { sign: "edit", part: () => write.root }, meet: { sign: "calendar", part: () => meet.root } };
  const to = (next) => {
    if (step === "write") write.leave(); if (step === "meet") meet.leave(); step = next; over = null; draw(); turn(); react(step ? "happy" : "neutral"); if (step === "meet") meet.load();
    if (step === "write" && matchMedia("(hover: hover) and (pointer: fine)").matches) write.focus(); else (step ? root.querySelector(".says") : root.querySelector(".replies").firstChild).focus({ preventScroll: true });
  };
  const reply = (k) => (k === "whatsapp" ? h("a.solid", { href: chat(say(talk.hello[page])), target: "_blank", rel: "noopener", ...peek(k), onclick: () => { react("excited"); clearTimeout(off); over = HOLDS[k]; off = setTimeout(() => { over = null; }, 9000); } }, icon("whatsapp"), say(talk.replies.whatsapp)) : h(k === main ? "button.solid" : "button.line", { ...peek(k), onclick: () => to(k) }, icon(STEPS[k].sign), say((k === "write" && page === "idea" ? talk.replies.tell : talk.replies[k]))));
  /** The open answer stays where it is in the page: the check of a booking breaks if its box is moved. */
  const unfold = () => {
    const words = (k) => say(step === "write" && page === "idea" ? talk[k].tell : talk[k][step]), mine = bubble("p.mine", {}, words("replies")), says = bubble("div.says", { tabindex: -1 }, h("p", {}, words("answers"))), back = h("button.quiet.back", { onclick: () => to(null) }, icon("arrow-left"), say(talk.back)), inside = STEPS[step].part();
    if (root.querySelector(":scope > .part")?.firstChild !== inside) { root.replaceChildren(mine, says, h("div.part", {}, inside), back); return; }
    root.children[0].replaceWith(mine); root.children[1].replaceWith(says); root.lastChild.replaceWith(back);
  };
  const draw = () => {
    if (!step) root.replaceChildren(bubble("div.says", {}, Object.assign(h("h2"), { innerHTML: byHand(say(paths[page].end.title)) }), status()), h("div.replies", {}, reply(main), reply("write"), reply("meet")));
    else unfold();
    measure();
  };
  /** low: where the conversation ends on the page. On a phone he stands under it. */
  const measure = () => { low = root.getBoundingClientRect().bottom + scrollY; under(); };
  const under = () => root.classList.toggle("under", root.classList.contains("on") && low - scrollY > 64);
  draw(); new ResizeObserver(measure).observe(root); addEventListener("scroll", under, { passive: true }); setInterval(() => { const s = root.querySelector(".status span:nth-child(2)"); if (s) s.textContent = told(talk.clock); }, 20000);
  return { get low() { return low; }, measure, /** What he should have in his hands now. */ get wish() { return step === "write" && write.listening ? "headset" : step ? HOLDS[step] : over; }, mark: meet.mark, speak() { write.draw(); meet.draw(); draw(); }, focus: () => root.querySelector(".replies")?.firstChild.focus({ preventScroll: true }), /** He is here: he says it. */ here(on) { root.classList.toggle("on", on); under(); } };
}
