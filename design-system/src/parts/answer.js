import { SAY } from "../page.js";
import { icon } from "./icon.js";

const ICON_BY_KIND = { good: "check", bad: "error", careful: "warning", info: "info" };
/** One line about what just happened, next to where it happened. kind: good, bad, careful or info. The icon always goes with it: on Mango the four share one colour. */
export const note = ({ kind = "good", text = SAY.got } = {}) => `<p class="mg-note" data-kind="${kind}" role="${kind === "bad" ? "alert" : "status"}">${icon(ICON_BY_KIND[kind])}<span>${text}</span></p>`;
/** A whole empty, finished or broken place, told by Manguibot. */
export const moment = ({ picture = "", title = "", text = "", action = "" } = {}) => `<div class="mg-moment"><img src="${picture}" alt="">${title ? `<h3>${title}</h3>` : ""}${text ? `<p>${text}</p>` : ""}${action}</div>`;
