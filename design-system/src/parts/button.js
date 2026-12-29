import { SAY } from "../page.js";
import { icon as draw } from "./icon.js";

const attrs = ({ show, off, busy }) => `${show ? ` data-show="${show}"` : ""}${off ? " disabled" : ""}${busy ? ' aria-busy="true"' : ""}`;
const DOTS = '<span class="mg-dots" aria-hidden="true"><i></i><i></i><i></i></span>';
/** kind: main (one per screen), line, plain. size: normal (48 px), big (60 px). show forces a state in the docs. */
export const button = ({ text = SAY.send, kind = "main", size = "normal", icon = "", after = false, href = "", ...state } = {}) => {
  const inner = `${icon && !after ? draw(icon) : ""}${state.busy ? DOTS : ""}<span>${text}</span>${icon && after ? draw(icon) : ""}`, look = `class="mg-button" data-kind="${kind}" data-size="${size}"`;
  return href ? `<a ${look} href="${href}"${attrs(state)}>${inner}</a>` : `<button type="button" ${look}${attrs(state)}>${inner}</button>`;
};
export const iconButton = ({ icon = "arrow-right", label = "Next", kind = "main", ...state } = {}) => `<button type="button" class="mg-button" data-round data-kind="${kind}" aria-label="${label}"${attrs(state)}>${state.busy ? DOTS : draw(icon)}</button>`;
