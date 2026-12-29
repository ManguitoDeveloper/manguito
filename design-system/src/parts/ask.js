import { MISSING, SAY } from "../page.js";
import { icon } from "./icon.js";

/** type: text, email, long or choose. A problem replaces the help text. */
export const field = ({ id = "contact", label = SAY.contact, type = "text", help = "", problem = "", value = "", hint = "", options = [], off = false, show = "" } = {}) => {
  const under = problem || help, all = `id="${id}" class="mg-input"${under ? ` aria-describedby="${id}-note"` : ""}${problem ? ' aria-invalid="true"' : ""}${off ? " disabled" : ""}${show ? ` data-show="${show}"` : ""}`;
  const INPUT_BY_TYPE = {
    long: () => `<textarea ${all} rows="4" placeholder="${hint}">${value}</textarea>`,
    choose: () => `<span class="mg-choose"><select ${all}>${options.map((o) => `<option${o === value ? " selected" : ""}>${o}</option>`).join("")}</select>${icon("chevron-down")}</span>`,
  };
  const input = INPUT_BY_TYPE[type]?.() ?? `<input ${all} type="${type}" value="${value}" placeholder="${hint}">`;
  return `<div class="mg-field"><label for="${id}">${label}</label>${input}${under ? `<p id="${id}-note"${problem ? " data-problem" : ""}>${problem ? icon("error") : ""}<span>${under}</span></p>` : ""}</div>`;
};
/** type: checkbox (several), radio (one of them) or switch (on or off, right away). */
export const check = ({ label = "Send me a copy", type = "checkbox", name = "copy", on = false, off = false } = {}) => `<label class="mg-check"><input type="${type === "switch" ? "checkbox" : type}"${type === "switch" ? ' role="switch"' : ""} name="${name}"${on ? " checked" : ""}${off ? " disabled" : ""}><span>${label}</span></label>`;
/** One question, alone on its screen, with an answer as big as the question. */
export const missing = ({ title = MISSING.title, hint = MISSING.type, help = MISSING.how } = {}) => `<div class="mg-missing"><label for="missing">${title}</label><input id="missing" type="text" maxlength="28" autocomplete="off" placeholder="${hint}" aria-describedby="missing-help"><p id="missing-help">${help}</p></div>`;
