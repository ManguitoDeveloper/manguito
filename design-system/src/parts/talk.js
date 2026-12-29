import { MEET, PAPER, SAY } from "../page.js";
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
const DAYS = [["Mon", 28, "Monday 28"], ["Tue", 29, "Tuesday 29"], ["Wed", 30, "Wednesday 30"], ["Thu", 31, "Thursday 31"], ["Fri", 1, "Friday 1"]], TIMES = ["9:00 AM", "10:30 AM", "2:00 PM", "4:00 PM"];
/** Five days and the free times of the one that is picked. */
export const meeting = ({ day = 0, time = -1, note = MEET.note } = {}) => `<div class="mg-meet"><div class="mg-days">${DAYS.map(([short, number, full], i) => `<button type="button" aria-label="${full}" aria-pressed="${i === day}"><small>${short}</small><b>${number}</b></button>`).join("")}</div><div class="mg-times">${TIMES.map((text, i) => `<button type="button" aria-pressed="${i === time}">${text}</button>`).join("")}</div><p>${note}</p></div>`;
/** The CV as a sheet of paper, with everything you can do with it. */
export const paper = ({ picture = "", href = "#" } = {}) => `<div class="mg-paper"><a class="mg-sheet" href="${href}" aria-label="${PAPER.read}"><img src="${picture}" alt=""></a><div>${button({ text: PAPER.take, icon: "download" })}${link({ text: PAPER.read, sign: "file" })}${link({ text: PAPER.share, sign: "share" })}</div></div>`;
