import { DOORS, END } from "../page.js";
import { fruit } from "./art.js";
import { icon } from "./icon.js";

const FIND = [["LinkedIn", "https://www.linkedin.com/in/manguito-dev/", "linkedin"], ["GitHub", "https://github.com/ManguitoDeveloper", "github"], ["Email", "mailto:manguito_dev@outlook.com", "mail"]];
const list = (title, links) => `<nav aria-label="${title}"><p>${title}</p><ul>${links.map(([text, href, sign]) => `<li><a href="${href}">${icon(sign)}<span>${text}</span></a></li>`).join("")}</ul></nav>`;
/** The end of every page. current: the page it is on, which it leaves out. him: a picture of Manguibot, who stands behind the name. */
export const end = ({ current = 0, him = "" } = {}) => `<footer class="mg-end"><div class="mg-thanks"><h2>${END.thanks}</h2>${list(END.find, FIND)}${list(END.other, DOORS.filter((_, i) => i !== current).map(([title, , , sign]) => [title, "#", sign]))}</div><div class="mg-name">${him ? `<img src="${him}" alt="">` : ""}<b aria-hidden="true">Manguito<i>\ue000${fruit()}</i>ev</b></div><p><span>© 2026 Daniel Hernández</span><a href="#top">${icon("arrow-up")}<span>${END.up}</span></a></p></footer>`;
