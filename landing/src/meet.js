import { booking, hours, talk } from "./content.js";
import { h, icon, press } from "./dom.js";
import { bookable, chat, guard, proof, send } from "./post.js";

const local = () => (document.documentElement.lang === "es" ? "es-VE" : "en-US"), dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`, zoneName = () => Intl.DateTimeFormat().resolvedOptions().timeZone.split("/").at(-1).replaceAll("_", " ");
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1), short = (d, part) => d.toLocaleDateString(local(), { [part]: "short" }).replace(".", ""), MOVES = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }, SURE = ["field", "big", "busy", "refused"];
/** The times he proposes himself: his hours (content.js) on the next working days, Venezuela being four hours behind UTC all year. */
const own = () => { const list = [], day = new Date(Date.now() - 4 * 36e5); for (let n = 0; n < 5;) { day.setUTCDate(day.getUTCDate() + 1); if (day.getUTCDay() % 6 === 0) continue; n++; for (const x of hours) list.push(new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), Math.floor(x) + 4, (x % 1) * 60))); } return list; };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, PHONE = /^[\d\s+().-]{7,30}$/, digits = (text) => text.replace(/\D/g, "").length;
const move = (e) => { const by = MOVES[e.key]; if (!by) return; e.preventDefault(); const all = [...e.currentTarget.querySelectorAll("button")]; for (let i = all.indexOf(e.target) + by; all[i]; i += by) if (!all[i].disabled) { all[i].focus({ preventScroll: true }); return; } };
const show = (e, block = "nearest") => { if (e.offsetWidth) e.scrollIntoView({ block, behavior: "instant" }); };
/** His calendar, drawn by the page. With a server the times are really free and the meeting is booked. Without one the visitor asks for a time on WhatsApp and Daniel confirms. */
export function createMeet({ page, say, react, hold }) {
  const M = talk.meet, part = h("div.pick"), gate = h("div.gate"), said = h("p", { role: "status" }), then = h("div.then"), card = h("div.booking", {}, part, gate, said, then), root = h("div.meet", {}, card);
  let times = bookable ? null : own(), books = bookable, day = null, slot = null, how = "video", hint = null, wrong = null, busy = false, done = false, asked = false, asks = 0, check = null, shown = null, wide = 0;
  const FIELDS = { name: { label: M.name, autocomplete: "name", maxlength: 80 }, email: { label: M.email, type: "email", autocomplete: "email", maxlength: 254 }, phone: { label: M.number, type: "tel", autocomplete: "tel", maxlength: 30 }, note: { label: M.note, rows: 2, maxlength: 500 } };
  const WRONG = { name: M.badName, email: M.badEmail, phone: M.badPhone, note: M.badNote }, inputs = {}, value = (k) => inputs[k]?.value.trim() ?? "";
  const load = async (again) => {
    if (!bookable || (asked && !again)) return; asked = true; const mine = ++asks; let list = null;
    try { list = (await send("/times", undefined, booking)).map((t) => new Date(t)); } catch {}
    if (mine !== asks || busy || done || (!list && again)) return;
    books = Boolean(list?.length); times = books ? list : own(); if (slot && !times.some((t) => +t === +slot)) { slot = null; hint = books ? M.taken : null; } draw();
  };
  const hour = (d) => d.toLocaleTimeString(local(), { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "\u00a0"), long = (d) => d.toLocaleDateString(local(), { weekday: "long", day: "numeric", month: "long" }), when = (d) => `${long(d)}, ${hour(d)}`;
  const zone = () => `${zoneName()} (${new Intl.DateTimeFormat("en", { timeZoneName: "shortOffset" }).formatToParts(slot ?? new Date()).find((p) => p.type === "timeZoneName").value.replace("-", "-\u2060")})`;
  const invalid = (input, id) => { for (const [name, v] of [["aria-invalid", "true"], ["aria-describedby", id]]) { if (id) input.setAttribute(name, v); else input.removeAttribute(name); } };
  const calm = (k) => { if (wrong?.field !== k) return; wrong = null; root.querySelector(".wrong")?.remove(); invalid(inputs[k]); };
  const point = () => { const input = wrong && inputs[wrong.field]; if (!input) return; input.focus({ preventScroll: true }); show(input.closest(".ask")); };
  const missing = () => {
    const email = value("email"), phone = value("phone"), size = digits(phone);
    if (!value("name")) return { field: "name", words: M.noName };
    if (books && !EMAIL.test(email)) return { field: "email", words: email ? M.badEmail : M.noEmail };
    if (how === "phone" && (books ? !PHONE.test(phone) || size < 7 || size > 15 : size < 7)) return { field: "phone", words: books && phone ? M.badPhone : M.noPhone };
    return null;
  };
  const ask = () => { const t = say(how === "phone" ? M.askPhone : M.ask).replace("{name}", value("name")).replace("{when}", when(slot)).replace("{zone}", zoneName()).replace("{phone}", value("phone")); open(chat(t), "_blank", "noopener"); done = true; react("excited"); draw('[data-key="another"]'); };
  const forget = () => { times = times.filter((t) => +t !== +slot); slot = null; if (!times.length) { times = own(); books = false; } };
  /** Only a booking request that may have reached him is unsure: a short code from the server says it did not book. */
  const failed = (e) => {
    if (e.status === 409) { hint = M.taken; forget(); return true; }
    if (e.status === 400 && WRONG[e.field]) wrong = { field: e.field, words: WRONG[e.field] };
    else if (e.code === "forbidden") hint = M.unchecked;
    else { hint = SURE.includes(e.code) ? M.lost : M.unsure; books = false; }
    return false;
  };
  const token = async (lang) => {
    const { signal } = (check = new AbortController()), appeared = () => { hint = M.check; tell(); setTimeout(() => show(said), 400); };
    try { return await proof(gate, { language: lang, theme: page === "team" ? "dark" : "light" }, () => root.querySelector('[data-key="book"]'), { signal, appeared }); }
    catch { hint = signal.aborted ? null : window.turnstile ? M.unchecked : M.lost; if (hint === M.lost) books = false; return null; }
  };
  const book = async () => {
    const lang = document.documentElement.lang; let taken = false; busy = true; draw();
    try {
      const proven = await token(lang); if (!proven) return;
      hint = null; tell();
      await send("/book", { page, start: slot.toISOString(), how, name: value("name"), email: value("email"), phone: how === "phone" ? value("phone") : undefined, note: value("note") || undefined, zone: Intl.DateTimeFormat().resolvedOptions().timeZone, lang, token: proven }, booking);
      done = true; react("thumbsup");
    } catch (e) { taken = failed(e); } finally {
      busy = false; const inside = root.contains(document.activeElement); draw(done && inside ? '[data-key="another"]' : null); if (taken) load(true);
      if (wrong) point(); else if (hint && slot) show(said);
    }
  };
  const go = () => { if (busy) return; hint = null; wrong = missing(); if (wrong) { draw(); point(); return; } if (books) book(); else ask(); };
  const byDay = () => { const by = {}; for (const t of times ?? []) (by[dayKey(t)] ??= []).push(t); return by; };
  const looking = (by) => by[day] ?? Object.values(by)[0] ?? [];
  /** He writes in his agenda the day you are looking at, and the time once you pick one. */
  const mark = () => { const d = slot ?? looking(byDay())[0]; if (d) hold()?.day(d, slot ? hour(slot) : "", { day: d.toLocaleDateString(local(), { weekday: "long" }), month: d.toLocaleDateString(local(), { month: "long" }) }); };
  const choose = (change, focus) => () => { if (busy) return; change(); hint = null; wrong = null; draw(focus?.()); };
  const field = (k) => {
    const { label, ...props } = FIELDS[k], input = (inputs[k] ??= h(k === "note" ? "textarea.in" : "input.in", { id: `meet-${page}-${k}`, "data-key": k, "aria-required": k !== "note" && "true", ...props, oninput: () => calm(k), onkeydown: k !== "note" && ((e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); go(); } }) })), bad = wrong?.field === k ? `${input.id}-wrong` : null;
    invalid(input, bad);
    return h("div.ask", {}, h("label", { for: input.id }, say(label)), input, bad ? h("p.wrong", { id: bad }, say(wrong.words)) : null);
  };
  const form = () => {
    const way = (text, sign, key) => press(h("button.way", { "data-key": `how-${key}`, onclick: choose(() => { how = key; }) }, icon(sign), text), how === key);
    const back = choose(() => { day = dayKey(slot); slot = null; }, () => '.cal [aria-pressed="true"]');
    return [
      h("div.when", {}, h("p", { tabindex: -1, "data-key": "when" }, icon("calendar"), h("span", {}, cap(when(slot)))), h("button.quiet", { "data-key": "change", "aria-disabled": busy && "true", onclick: back }, say(M.change))),
      page === "idea" ? h("div.how", {}, way(say(M.video), "video", "video"), way(say(M.phone), "phone", "phone")) : null,
      h("div.pair", {}, field("name"), books ? field("email") : null, how === "phone" ? field("phone") : null), books ? field("note") : null,
      h("button.solid", { "data-key": "book", onclick: go, "aria-disabled": busy && "true" }, icon(books ? "check" : "whatsapp"), say(busy ? M.busy : books ? M.book : M.askFor)),
      books ? h("p.note", {}, say(M.details)) : null,
    ];
  };
  const calendar = () => {
    const by = byDay(), list = looking(by), today = new Date(), offset = (today.getDay() + (document.documentElement.lang === "es" ? 6 : 0)) % 7;
    const cells = Array.from({ length: 35 }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset + i)), [from, to] = [cells[0], cells.at(-1)].map((d) => d.toLocaleDateString(local(), { month: "long", year: "numeric" }));
    const cell = (d) => {
      const key = dayKey(d), free = Boolean(by[key]), month = d.getDate() === 1 ? short(d, "month") : "", label = [`${month} ${d.getDate()}`.trim(), d.toLocaleDateString(local(), { weekday: "long" }), d.toLocaleDateString(local(), { month: "long" }), say(free ? M.free : M.full)].join(", ");
      const button = h("button", { "data-key": `d${key}`, "aria-label": label, disabled: !free, onclick: choose(() => { day = key; }) }, month ? h("i", {}, month) : null, String(d.getDate()));
      if (key === dayKey(today)) { button.classList.add("today"); button.setAttribute("aria-current", "date"); }
      return free ? press(button, key === dayKey(list[0])) : button;
    };
    const half = (early, words) => { const some = list.filter((d) => d.getHours() < 12 === early), id = `meet-${page}-${early ? "am" : "pm"}`; return some.length ? h("div.half", { role: "group", "aria-labelledby": id }, h("p.tag", { id }, say(words)), some.map((t) => h("button.time", { "data-key": `t${+t}`, onclick: choose(() => { slot = t; day = dayKey(t); react("happy"); if (books) guard().catch(() => {}); }, () => (matchMedia("(hover: hover) and (pointer: fine)").matches ? '[data-key="name"]' : '[data-key="when"]')) }, hour(t)))) : null; };
    const title = from === to ? cap(from) : `${cap(from.split(" ")[0])} – ${to}`;
    return [h("div.month", {},
      h("div", {}, h("p.head", {}, title), h("div.cal", { role: "group", "aria-label": title, onkeydown: move }, cells.slice(0, 7).map((d) => h("small", { "aria-hidden": "true" }, cap(short(d, "weekday")))), cells.map(cell))),
      h("div.slots", { role: "group", "aria-labelledby": `meet-${page}-day` }, h("p.head", { id: `meet-${page}-day` }, cap(long(list[0]))), half(true, M.morning), half(false, M.afternoon))),
      h("p.zone", {}, say(M.zone).replace("{zone}", zone()), books ? "" : ` ${say(M.confirm)}`)];
  };
  const view = () => (!times ? "wait" : done ? "done" : slot ? "form" : "pick");
  const VIEWS = { wait: () => [], done: () => [icon("calendar")], form, pick: calendar };
  const tell = () => {
    const words = !times ? M.looking : done ? (books ? M.booked : M.asked) : hint, text = !words ? "" : done ? say(words).replace("{when}", when(slot)).replace("..", ".") : say(words);
    said.className = !times || !words ? "" : done ? "got" : "hint"; if (said.textContent !== text) said.textContent = text;
  };
  function draw(focus) {
    mark(); const had = root.contains(document.activeElement), key = document.activeElement?.dataset.key, now = view(), swap = shown !== null && shown !== now;
    if (swap && card.offsetHeight) card.style.minHeight = `${card.offsetHeight}px`;
    shown = card.dataset.view = now; part.replaceChildren(...VIEWS[now]().filter(Boolean)); tell();
    then.replaceChildren(...(now === "done" ? [h("button.quiet", { "data-key": "another", onclick() { done = false; if (books) forget(); else slot = null; draw('.cal [aria-pressed="true"]'); load(true); } }, say(M.another))] : []));
    const to = (focus && root.querySelector(focus)) || (had && (root.querySelector(`[data-key="${key}"]`) ?? root.querySelector('[aria-pressed="true"]') ?? root.querySelector("[data-key]")));
    if (to) to.focus({ preventScroll: true });
    if (swap && card.offsetWidth && card.getBoundingClientRect().top < parseFloat(getComputedStyle(card).scrollMarginTop)) show(card, "start");
  }
  new ResizeObserver(() => { if (card.offsetWidth && card.offsetWidth !== wide) { wide = card.offsetWidth; card.style.minHeight = ""; } }).observe(card);
  draw(); return { root, draw, load: () => load(), mark, leave: () => check?.abort() };
}
