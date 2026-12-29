import { MEET, PAPER, SAY } from "../page.js";
import { field } from "./ask.js";
import { button } from "./button.js";
import { icon } from "./icon.js";
import { link } from "./move.js";

/** What Daniel says, on the left. A title asks, a text answers. status: small facts under it. */
export const says = ({ title = "", text = "", status = [] } = {}) => `<div class="mg-says">${title ? `<h2>${title}</h2>` : ""}${text ? `<p>${text}</p>` : ""}${status.length ? `<p class="mg-status">${status.map((s) => `<span>${s}</span>`).join("")}</p>` : ""}</div>`;
/** What the visitor chose, on the right. */
export const mine = ({ text = SAY.tell } = {}) => `<p class="mg-mine">${text}</p>`;
const REPLIES = [[SAY.whatsapp, "whatsapp", "main"], [SAY.tell, "edit", "line"], [SAY.meet, "calendar", "line"]];
/** Three answers at most, the easiest one first. */
export const replies = ({ items = REPLIES } = {}) => `<div class="mg-replies">${items.map(([text, icon, kind]) => button({ text, icon, kind })).join("")}</div>`;
export const thread = (...inside) => `<div class="mg-thread">${inside.join("")}</div>`;
/** The box to write in, with the voice note and the button inside it, and the way back under it. */
export const writer = ({ hint = SAY.hint, text = SAY.onWhatsapp, sign = "whatsapp" } = {}) => `<div class="mg-writer"><textarea rows="3" placeholder="${hint}" aria-label="${SAY.message}"></textarea><div><button type="button" class="mg-button" data-round data-kind="plain" aria-label="${SAY.speak}">${icon("mic")}</button>${button({ text, icon: sign })}</div></div>${link({ text: SAY.other, sign: "arrow-left" })}`;
const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], TIMES = Array.from({ length: 16 }, (_, i) => `${((Math.floor(i / 2) + 8) % 12) + 1}:${i % 2 ? "30" : "00"} ${i < 6 ? "AM" : "PM"}`);
const CELLS = Array.from({ length: 35 }, (_, i) => ({ number: i < 5 ? 27 + i : i - 4, month: i < 5 ? "December" : "January", weekday: i % 7, free: i > 3 && i < 27 && i % 7 > 0 && i % 7 < 6, today: i === 3 }));
const cell = ({ number, month, weekday, free, today }, picked) => `<button type="button" aria-label="${number === 1 ? "Jan " : ""}${number}, ${FULL[weekday]}, ${month}, ${free ? MEET.free : MEET.full}"${free ? ` aria-pressed="${picked}"` : " disabled"}${today ? ' data-today aria-current="date"' : ""}>${number === 1 ? "<i>Jan</i>" : ""}${number}</button>`;
const slots = (free) => [[MEET.morning, 0, 6], [MEET.afternoon, 6, 16]].map(([name, from, to]) => `<div role="group" aria-label="${name}"><p>${name}</p>${TIMES.slice(from, Math.min(to, from + free)).map((text) => `<button type="button">${text}</button>`).join("")}</div>`).join("");
const calendar = (day, free) => `<div class="mg-month"><div><h3>December – January 2027</h3><div class="mg-cal" role="group" aria-label="December – January 2027">${WEEK.map((name) => `<small aria-hidden="true">${name}</small>`).join("")}${CELLS.map((d, i) => cell(d, i === day)).join("")}</div></div><div class="mg-slots"><h3>${FULL[CELLS[day].weekday]}, ${CELLS[day].month} ${CELLS[day].number}</h3>${slots(free)}</div></div><p>${MEET.note}</p>`;
const who = (day, time, problem) => `<div class="mg-when"><p>${icon("calendar")}<span>${FULL[CELLS[day].weekday]}, ${CELLS[day].month} ${CELLS[day].number}, ${TIMES[time]}</span></p>${button({ text: MEET.change, kind: "plain" })}</div><div class="mg-how">${[[MEET.video, "video"], [MEET.phone, "phone"]].map(([text, sign], i) => `<button type="button" aria-pressed="${i === 0}">${icon(sign)}${text}</button>`).join("")}</div><div class="mg-who">${field({ id: "meet-name", label: MEET.name })}${field({ id: "meet-email", label: MEET.email, type: "email", value: problem ? "ana@" : "", problem })}</div>${field({ id: "meet-note", label: MEET.extra, type: "long" })}${button({ text: MEET.book, icon: "check" })}<p>${MEET.details}</p>`;
export const meeting = ({ day = 4, time = -1, problem = "", free = 10 } = {}) => `<div class="mg-meet">${time < 0 ? calendar(day, free) : who(day, time, problem)}</div>`;
/** The CV as a sheet of paper, with everything you can do with it. */
export const paper = ({ picture = "", href = "#" } = {}) => `<div class="mg-paper"><a class="mg-sheet" href="${href}" aria-label="${PAPER.read}"><img src="${picture}" alt=""></a><div>${button({ text: PAPER.take, icon: "download" })}${link({ text: PAPER.read, sign: "file" })}${link({ text: PAPER.share, sign: "share" })}</div></div>`;
