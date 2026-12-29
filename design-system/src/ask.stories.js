import { SAY } from "./page.js";
import { check, field, missing } from "./parts/ask.js";

export default { title: "Asking" };
const stack = (...html) => `<div class="sb-stack">${html.join("")}</div>`;
export const Field = { render: (args) => stack(field(args)), args: { label: SAY.contact, type: "text", help: "", problem: "", value: "", hint: "", off: false } };
export const Problem = () => stack(field({ problem: SAY.whom }));
export const Off = () => stack(field({ value: "ana@mail.com", off: true }));
export const Long = () => stack(field({ id: "idea", label: SAY.message, type: "long", hint: SAY.hint }));
export const Choose = () => stack(field({ id: "when", label: "When do you need it?", type: "choose", value: "In a few months", options: ["This month", "In a few months", "No rush"] }));
export const Checks = () => stack(`<div role="group" aria-label="Copy">${check({ on: true })}<br>${check({ label: "Tell me about new projects", name: "news" })}<br>${check({ label: "Not available", name: "none", off: true })}</div>`, `<div role="radiogroup" aria-label="Answer by">${check({ type: "radio", name: "by", label: "Answer by email", on: true })}<br>${check({ type: "radio", name: "by", label: "Answer by phone" })}</div>`, `<div role="group" aria-label="Settings">${check({ type: "switch", name: "dark", label: "Dark page", on: true })}<br>${check({ type: "switch", name: "sound", label: "Sound" })}</div>`);
export const Big = { name: "One big question", render: () => `<div class="sb-wide">${missing()}</div>` };
