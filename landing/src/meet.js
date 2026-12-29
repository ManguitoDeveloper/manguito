import { hours, talk } from "./content.js";
import { h, icon, press } from "./dom.js";
import { chat, connected, send } from "./post.js";

const local = () => (document.documentElement.lang === "es" ? "es-VE" : "en-US"), dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
/** The times he proposes himself: his hours (content.js) on the next working days, Venezuela being four hours behind UTC all year. */
const own = () => { const list = [], day = new Date(Date.now() - 4 * 36e5); for (let n = 0; n < 5;) { day.setUTCDate(day.getUTCDate() + 1); if (day.getUTCDay() % 6 === 0) continue; n++; for (const x of hours) list.push(new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), Math.floor(x) + 4, (x % 1) * 60))); } return list; };
/** His calendar, drawn by the page. With a server the times are really free and the meeting is booked. Without one the visitor asks for a time on WhatsApp and Daniel confirms. */
export function createMeet({ page, say, react, hold }) {
  const root = h("div.meet"), M = talk.meet; let times = connected ? null : own(), books = connected, day = 0, slot = null, how = "video", name = "", reach = "", hint = null, busy = false, done = false, asked = false;
  const load = async () => { if (!connected || asked) return; asked = true; try { times = (await send("/times")).map((t) => new Date(t)); if (!times.length) throw new Error("Nothing free"); } catch { times = own(); books = false; } draw(); };
  const hour = (d) => d.toLocaleTimeString(local(), { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "\u00a0"), when = (d, long) => `${d.toLocaleDateString(local(), long ? { weekday: "long", day: "numeric", month: "long" } : { weekday: "long" })}, ${hour(d)}`, tell = (words, field) => { hint = words; draw(); root.querySelector(field)?.focus({ preventScroll: true }); };
  const calm = () => { hint = null; root.querySelector(".hint")?.remove(); };
  const go = async () => {
    if (busy) return; if (!name.trim()) { tell(M.noName, ".who input"); return; } const phone = how === "phone"; if (phone ? reach.replace(/\D/g, "").length < 7 : books && !/\S+@\S+\.\S+/.test(reach)) { tell(phone ? M.noPhone : M.noEmail, ".who input:last-of-type"); return; }
    if (!books) { const t = say(phone ? M.askPhone : M.ask).replace("{name}", name.trim()).replace("{when}", when(slot, true)).replace("{zone}", Intl.DateTimeFormat().resolvedOptions().timeZone.split("/").at(-1).replaceAll("_", " ")).replace("{phone}", reach.trim()); open(chat(t), "_blank", "noopener"); done = true; react("excited"); draw(); return; }
    busy = true; hint = null; draw(); try { await send("/book", { page, start: slot.toISOString(), how, name: name.trim(), reach: reach.trim(), zone: Intl.DateTimeFormat().resolvedOptions().timeZone, lang: document.documentElement.lang }); done = true; react("thumbsup"); } catch { hint = M.lost; books = false; } finally { busy = false; draw(); }
  };
  const byDay = () => { const by = {}; for (const t of times ?? []) (by[dayKey(t)] ??= []).push(t); return Object.values(by); };
  /** He writes in his agenda the day you are looking at, and the time once you pick one. */
  const mark = () => { const d = slot ?? byDay()[day]?.[0]; if (d) hold()?.day(d, slot ? hour(slot) : "", { day: d.toLocaleDateString(local(), { weekday: "long" }), month: d.toLocaleDateString(local(), { month: "long" }) }); };
  function draw() {
    mark(); if (!times) { root.replaceChildren(h("p", { role: "status" }, say(M.looking))); return; }
    if (done) { root.replaceChildren(h("p.got", { role: "status" }, say(books ? M.booked : M.asked).replace("{when}", when(slot, true)).replace("..", ".")), h("button.quiet", { onclick() { done = false; slot = null; draw(); } }, say(M.another))); return; }
    const days = byDay().slice(0, 5), list = days[day] ?? days[0], focus = document.activeElement?.dataset.key, chip = (text, sign, on, pick, key) => press(h("button.line", { "data-key": key, onclick: pick }, icon(sign), text), on);
    root.replaceChildren(
      h("div.days", {}, days.map((d, i) => press(h("button", { "data-key": `d${i}`, "aria-label": d[0].toLocaleDateString(local(), { weekday: "long", day: "numeric", month: "long" }), onclick: () => { day = i; slot = null; hint = null; draw(); } }, h("small", {}, d[0].toLocaleDateString(local(), { weekday: "short" }).replace(".", "")), h("b", {}, String(d[0].getDate()))), i === day))),
      h("div.times", {}, list.map((t) => press(h("button", { "data-key": `t${+t}`, onclick: () => { slot = t; hint = null; react("happy"); draw(); } }, hour(t)), slot && +t === +slot))),
      ...(slot ? [h("div.who", {}, page === "idea" ? h("div.how", {}, chip(say(M.video), "video", how === "video", () => { how = "video"; draw(); }, "video"), chip(say(M.phone), "phone", how === "phone", () => { how = "phone"; draw(); }, "phone")) : null,
        h("input.in", { value: name, autocomplete: "name", placeholder: say(M.name), "aria-label": say(M.name), oninput: (e) => { name = e.target.value; calm(); } }), books || how === "phone" ? h("input.in", { value: reach, type: how === "phone" ? "tel" : "email", autocomplete: how === "phone" ? "tel" : "email", placeholder: say(how === "phone" ? M.number : M.email), "aria-label": say(how === "phone" ? M.number : M.email), oninput: (e) => { reach = e.target.value; calm(); } }) : null,
        h("button.solid", { onclick: go, "aria-disabled": busy }, icon(books ? "check" : "whatsapp"), say(busy ? M.busy : books ? M.book : M.askFor).replace("{when}", when(slot))))] : [h("p.note", {}, say(books ? M.zone : M.zoneAsk))]),
      ...(hint ? [h("p.hint", { role: "status" }, say(hint))] : []));
    if (focus) root.querySelector(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
  }
  draw(); return { root, draw, load, mark };
}
