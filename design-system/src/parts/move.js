import { DOORS, SAY, TABS } from "../page.js";
import { fruit, usa } from "./art.js";
import { icon } from "./icon.js";

/** sign: an icon in front that says where it goes. out: it opens another site. */
export const link = ({ text = "Read the code", href = "#", sign = "", out = false } = {}) => `<a class="mg-link" href="${href}">${sign ? icon(sign) : ""}${text}${out ? icon("arrow-out") : ""}</a>`;
export const nav = ({ tabs = TABS, current = 0, label = "Pages" } = {}) => `<nav class="mg-nav" aria-label="${label}">${tabs.map(([text, href, sign], i) => `<a href="${href}"${i === current ? ' aria-current="page"' : ""}>${sign ? icon(sign) : ""}${text}</a>`).join("")}</nav>`;
export const bar = ({ current = 0, sound = true } = {}) => `<div class="mg-bar"><a class="mg-home" href="#" aria-label="${SAY.home}">${fruit({ badge: true })}</a><div>${nav({ current })}<button type="button" class="mg-reach" aria-label="${SAY.reach}">${icon("send")}<span>${SAY.reach}</span></button><button type="button" class="mg-sound" aria-pressed="${sound}" aria-label="${SAY.sound}">${icon(sound ? "volume" : "mute")}</button><button type="button" class="mg-tongue" aria-label="${SAY.spanish}">${usa}<span>Hello!</span></button></div></div>`;
/** Two to four choices that each lead to a different place. leads: the ground of that place. Put class="mg-hall" on the page around them and it takes that colour while someone points at the door. */
export const doors = ({ items = DOORS, show = -1 } = {}) => `<ul class="mg-doors">${items.map(([title, hint, leads, sign], i) => `<li><a class="mg-door" href="#" data-leads="${leads}"${i === show ? ' data-show="hover"' : ""}>${sign ? `<i>${icon(sign)}</i>` : ""}<b>${title}</b><span>${hint}</span>${icon("chevron-right")}</a></li>`).join("")}</ul>`;
