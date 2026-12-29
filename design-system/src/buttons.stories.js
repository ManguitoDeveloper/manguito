import { SAY } from "./page.js";
import { button, iconButton } from "./parts/button.js";
import { ICONS } from "./parts/icon.js";

export default { title: "Buttons", render: button, args: { text: SAY.send, kind: "main", size: "normal", icon: "", busy: false, off: false }, argTypes: { kind: { control: "inline-radio", options: ["main", "line", "plain"], description: "One main button per screen" }, size: { control: "inline-radio", options: ["normal", "big"] }, icon: { control: "select", options: ["", ...Object.keys(ICONS)] }, busy: { control: "boolean" }, off: { control: "boolean" } } };
const KINDS = ["main", "line", "plain"], STATES = [["Rest", {}], ["Hover", { show: "hover" }], ["Press", { show: "press" }], ["Focus", { show: "focus" }], ["Busy", { busy: true, text: SAY.sending }], ["Off", { off: true }]];
export const Main = {};
export const Line = { args: { kind: "line", text: SAY.meet, icon: "calendar" } };
export const Plain = { args: { kind: "plain", text: SAY.other, icon: "arrow-left" } };
export const Big = { args: { size: "big", text: SAY.whatsapp, icon: "whatsapp" } };
export const Round = () => `<div class="sb-row">${iconButton({ icon: "arrow-left", label: "Back" })}${iconButton()}${iconButton({ icon: "close", label: "Close", kind: "line" })}${iconButton({ icon: "menu", label: "Menu", kind: "plain" })}</div>`;
export const States = () => `<div class="sb-states">${STATES.map(([name, state]) => `<div><span class="mg-label">${name}</span><div class="sb-row">${KINDS.map((kind) => button({ text: "Send it", kind, ...state })).join("")}</div></div>`).join("")}</div>`;
