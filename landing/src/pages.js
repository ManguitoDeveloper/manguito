import { readFileSync } from "node:fs";
import { again, FULL, lines, says, stepOf } from "../line/src/content.js";
import { byHand, dock as reach, foot, github, hub as start, linkedin, mail, missing, paths, projects, site, small, stack, whatsapp } from "./content.js";

// Both languages are in the page and the one on <html lang> shows, so switching is instant.
const esc = (s) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;"), say = ({ en, es }) => (en === es ? en : `<span lang="en">${en}</span><span lang="es">${es}</span>`);
/** A title with one word by hand. */
const titled = ({ en, es }) => say({ en: byHand(en), es: byHand(es) });
/** An attribute with words in it. The page changes it together with the language. */
const attr = (name, { en, es }) => `${name}="${esc(en)}" data-en-${name}="${esc(en)}" data-es-${name}="${esc(es)}"`, join = (a, text) => ({ en: `${a.en}${text.en ?? text}`, es: `${a.es}${text.es ?? text}` });
const url = (start, words) => ({ en: start + encodeURIComponent(words.en), es: start + encodeURIComponent(words.es) });
const drawing = (name) => readFileSync(`../brand/icons/svg/${name}.svg`, "utf8").trim();
/** The drawing in front of a title. */
const sign = (name) => `<i class="sign">${drawing(name)}</i>`;
const out = (href, text, extra = "") => `<a href="${href}" target="_blank" rel="noopener" ${extra}>${text}</a>`;
const card = (p) => `<li data-act="${p.act}" class="card ${p.picture ? "pictured" : "typed"}">
  <figure>${p.film ? `<video src="${p.film}" poster="${p.picture}"${p.from ? ` style="object-position:${p.from}"` : ""} ${attr("aria-label", join(join(p.name, ", "), small.screen))} role="img" width="930" height="696" muted loop playsinline preload="none"></video>` : p.picture ? `${p.wide ? `<picture><source media="(max-width: 820px), (max-aspect-ratio: 21/20)" srcset="${p.wide}">` : ""}<img src="${p.picture}"${p.from ? ` style="object-position:${p.from}"` : ""} ${attr("alt", join(join(p.name, ", "), small.screen))} width="1120" height="560" loading="lazy">${p.wide ? "</picture>" : ""}` : `<strong>${say(p.big)}</strong><figcaption>${say(p.under)}</figcaption>`}</figure>
  <div class="about"><p class="kind"><b>${say(p.kind)}</b><span>${say(p.year)}</span></p><h3>${say(p.name)}</h3><p>${say(p.text)}</p>
  ${p.stores ? `<p class="stores">${[["play", "google-play"], ["apple", "app-store"]].map(([k, logo]) => out(p.stores[k], `<svg aria-hidden="true"><use href="#logo-${logo}"/></svg><span><small>${say(small[k][0])}</small>${small[k][1]}</span>`, 'class="store"')).join("")}</p>` : ""}
  ${p.live || p.repo ? `<p class="links">${p.live ? out(p.live, `${drawing("web")}<span>${say(small.open)}</span>`, attr("aria-label", join(join(small.open, ": "), p.name))) : ""}${p.repo ? out(p.repo, `${drawing("github")}<span>${say(small.code)}</span>`, attr("aria-label", join(join(small.code, ": "), p.name))) : ""}</p>` : ""}</div></li>`;

const list = (s) => {
  if (s.jobs) return `<ol class="jobs">${s.jobs.map(([when, role, where, what, icon]) => `<li><time>${say(when)}</time><div><h3>${sign(icon)}${say(role)}</h3><p class="where">${say(where)}</p><p>${say(what)}</p></div></li>`).join("")}</ol>
    <ul class="facts">${s.facts.map(([f, icon]) => `<li>${sign(icon)}${say(f)}</li>`).join("")}</ul>`;
  return `<dl class="hurts">${s.rows.map(([a, b, icon]) => `<div><dt>${sign(icon)}${say(a)}</dt><dd>${say(b)}</dd></div>`).join("")}</dl>`;
};
// ---------- the toolbox ----------
const id = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), tools = stack.groups.flatMap((g) => g.tools);
/** The icons of the conversation at the end (talk.js). */
const ICONS = ["whatsapp", "mail", "send", "mic", "stop", "play", "pause", "trash", "file", "edit", "calendar", "download", "share", "video", "phone", "check", "chevron-down", "arrow-left"];
/** Every logo once, for the list and for the piece he takes out of the box. Its own names get the name of the logo in front, so two logos never share one. */
export const sprite = `<svg class="sprite" aria-hidden="true">${[...new Set([...tools.map(([, logo]) => logo).filter(Boolean), "google-play", "app-store"])].map((logo) => {
  const file = readFileSync(`logos/${logo}.svg`, "utf8"), box = file.match(/viewBox="([^"]+)"/)[1], inside = file.slice(file.indexOf(">", file.indexOf("<svg")) + 1, file.lastIndexOf("</svg>"));
  return `<symbol id="logo-${logo}" viewBox="${box}">${inside.replace(/<!--[\s\S]*?-->/g, "").replace(/ (affinity:id|xml:space|serif:id)="[^"]*"/g, "").replace(/\bid="([^"]+)"/g, `id="${logo}-$1"`).replace(/url\(#([^)]+)\)/g, `url(#${logo}-$1)`).replace(/href="#([^"]+)"/g, `href="#${logo}-$1"`).replaceAll("currentColor", "#000").replace(/>\s+</g, "><")}</symbol>`;
}).join("")}${ICONS.map((n) => `<symbol id="icon-${n}" viewBox="0 0 24 24">${drawing(n).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</symbol>`).join("")}</svg>`;
const tool = ([name, logo, letters], group) => `<li><button type="button" class="tool${stack.ink.includes(logo) ? " ink" : ""}" tabindex="-1" data-tool="${id(name)}" data-group="${group}" data-${logo ? `logo="${logo}"` : `letters="${letters}"`}>${logo ? `<svg aria-hidden="true"><use href="#logo-${logo}"/></svg>` : `<i class="cap" aria-hidden="true">${letters}</i>`}${name}</button></li>`;
const kit = `<section class="kit"><h2>${say(stack.title)}</h2><div class="whys">${stack.groups.map((g, i) => `<p${i ? "" : ' class="on"'}>${say(g.text)}</p>`).join("")}</div>
  <p class="hint">${say(stack.hint)}</p>${stack.groups.map((g, i) => `<div class="group"><h3>${say(g.name)}</h3><ul>${g.tools.map((t) => tool(t, i)).join("")}</ul></div>`).join("")}</section>`;
const flex = `<section class="flex" data-shot="flex" data-state="neutral"><form class="hold"><label for="missing">${say(missing.title)}</label><div class="slot"><textarea id="missing" rows="1" maxlength="28" autocomplete="off" spellcheck="false" enterkeyhint="go" ${attr("placeholder", missing.type)}></textarea></div><p role="status">${say(missing.how)}</p><button class="unseen">${say(missing.go)}</button></form></section>`;
/** The production line (line.js). Every step is there to read, also without its scene; the long line is the one that is open. */
const making = (id) => {
  const { title, order, full } = lines[id], steps = (names, long) => `<ol class="steps ${long ? "long" : "short"}"${full && !long ? " hidden" : ""}>${names.map((n) => { const [name, text] = stepOf(id, n, long); return `<li><h3>${say(name)}</h3><p>${say(text)}</p>${n === "end" ? `<div class="after"><button type="button" class="to-talk">${drawing("send")}${say(reach.contact)}</button><button type="button" class="again">${drawing("refresh")}${say(again)}</button></div>` : ""}</li>`; }).join("")}</ol>`, arrow = (way, name) => `<button type="button" class="turn" ${attr("aria-label", name)}>${drawing(`arrow-${way}`)}</button>`;
  return `<section class="belt" data-line="${id}"><div class="hall" aria-hidden="true"></div><div class="words"><h2>${say(title)}</h2>${full ? steps(FULL, true) : ""}${steps(order, false)}</div>
    <nav class="drive" ${attr("aria-label", title)}>${full ? `<button type="button" class="whole" aria-expanded="true"><i aria-hidden="true"></i><span data-is="more" hidden>${say(says.more)}</span><span data-is="less">${say(says.less)}</span></button>` : ""}<div class="picks">${arrow("left", says.before)}<ol class="dots"></ol><b class="count" aria-hidden="true"><span lang="en"></span><span lang="es"></span></b>${arrow("right", says.next)}</div></nav></section>`;
};
const parts = (p) => `${p.parts.map((s) => `<h2>${say(s.title)}</h2>${list(s)}`).join("")}<div class="me">${p.me.map(([a, b, icon]) => `<div><h3>${sign(icon)}${say(a)}</h3><p>${say(b)}</p></div>`).join("")}</div>`;

/** The D of the logo, cut to the box of the leafed D of Manguito Black (U+E000): it is the same drawing. */
const mango = readFileSync("../brand/logo/svg/gradient-d.svg", "utf8").replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/ (affinity:id|xml:space)="[^"]*"/g, "").replace(/_Linear/g, "mango").replace(/ id="(?!mango)[^"]*"/g, "").replace(/>\s+</g, "><").replace("</svg>", "").trim();
export const fruit = `<svg class="sprite" aria-hidden="true">${mango.match(/<defs>[\s\S]*<\/defs>/)[0]}<symbol id="mango" viewBox="196.5 76.6 606.9 846.8" fill-rule="evenodd">${mango.replace(/<defs>[\s\S]*<\/defs>/, "")}</symbol></svg>`;
const to = (sign, href, text, more = "") => `<li><a ${typeof href === "string" ? `href="${href}"` : attr("href", href)}${more}>${drawing(sign)}<span>${say(text)}</span></a></li>`, away = ' target="_blank" rel="noopener"';
/** The foot of a page: where else he is, the other two pages, and his name with Manguibot behind it (SHOTS.foot in app.js). */
const bottom = (id) => `<footer class="bottom" data-shot="foot" data-state="wave"><div class="thanks"><h2>${titled(foot.thanks)}</h2>
    <nav ${attr("aria-label", foot.find)}><p>${say(foot.find)}</p><ul>${to("linkedin", linkedin, reach.linkedin, away)}${to("github", github, reach.github, away)}${to("mail", url(`mailto:${mail}?subject=`, reach.subject), reach.mail)}</ul></nav>
    <nav ${attr("aria-label", foot.other)}><p>${say(foot.other)}</p><ul>${Object.entries(paths).filter(([other]) => other !== id).map(([other, p]) => to(p.door[2], `#${other}`, p.door[0], ` data-go="${other}"`)).join("")}</ul></nav></div>
  <div class="brand"><b aria-hidden="true">Manguito<i>\ue000<svg><use href="#mango"/></svg></i>ev</b><div class="fine"><span>© ${new Date().getFullYear()} Daniel Hernández</span><button type="button" class="rise">${drawing("arrow-up")}<span>${say(foot.up)}</span></button></div></div></footer>`;

export const pages = Object.entries(paths).map(([id, p]) => `
<main class="page ${id}" id="page-${id}" data-path="${id}" hidden>
  <div class="flight"><div class="deck"><section class="top" data-shot="top" data-state="${p.pose}">
    <p class="word" aria-hidden="true">${say(p.word)}</p>
    <div class="say"><h1 tabindex="-1">${say(p.title)}</h1><p>${say(p.lead)}</p></div>
  </section>
  <section class="skills" data-shot="side" data-state="${p.second}"><div class="window"><div class="inner">${parts(p)}</div></div></section>${p.line && p.box ? making(id) : ""}${p.box ? kit : ""}</div></div>${p.line && !p.box ? making(id) : ""}${p.box ? flex.replaceAll("missing", `missing-${id}`) : ""}
  <section class="work" data-shot="walk" data-state="neutral" style="--n:${projects.length}">
    ${projects.map((_, i) => `<i class="stop" style="--i:${i}"></i>`).join("")}<div class="pin"><h2>${say(p.work)}</h2><ul class="track">${projects.map(card).join("")}</ul></div>
  </section>
  <section class="end" data-shot="end" data-state="${p.bye}"><div class="thread" data-talk="${id}"><div class="says"><h2>${titled(p.end.title)}</h2></div></div></section>
  ${bottom(id)}
</main>`).join("");

export const doors = Object.entries(paths).map(([id, p]) => `<li><a class="door ${id}" href="#${id}" data-go="${id}">${sign(p.door[2])}<b>${say(p.door[0])}</b><span class="hint">${say(p.door[1])}</span></a></li>`).join("");
export const tabs = Object.entries(paths).map(([id, p]) => `<a href="#${id}" data-go="${id}">${sign(p.door[2])}${say(p.tab)}</a>`).join("");
const icon = (name) => `${drawing(name)}<span aria-hidden="true">${say(reach[name === "send" ? "contact" : name])}</span>`;
const way = (name, href, away = true) => `<li><a class="${name}" ${typeof href === "string" ? `href="${href}"` : attr("href", href)} ${attr("aria-label", reach[name])}${away ? ' target="_blank" rel="noopener"' : ""}>${icon(name)}</a></li>`;
export const dock = `<nav class="dock" ${attr("aria-label", reach.title)}><div class="reveal"><ul>${way("whatsapp", url(`https://wa.me/${whatsapp}?text=`, reach.hello))}${way("mail", url(`mailto:${mail}?subject=`, reach.subject), false)}${way("linkedin", linkedin)}${way("github", github)}<li><a class="contact" href="#idea" data-go="idea" data-contact ${attr("aria-label", reach.contact)}>${icon("send")}</a></li></ul></div></nav>`;
const flag = (of) => `<i class="flag">${readFileSync(`icons/flag-${of}.svg`, "utf8").trim()}</i>`;
const tongue = `<button class="tongue" type="button" ${attr("aria-label", small.language)}><span class="reel" aria-hidden="true"><b>${flag("us")}<em>Hello!</em></b><b>${flag("ve")}<em>¡Hola!</em></b></span></button>`;
/** The sound of the first screen and of the switch, on or off. */
const noise = `<button class="sound" type="button" aria-pressed="true" ${attr("aria-label", small.sound)}>${drawing("volume")}${drawing("mute")}</button>`;
/** The way to the conversation at the end, from anywhere on the page. */
const talkTo = `<button class="reach" type="button" ${attr("aria-label", reach.contact)}>${drawing("send")}<span aria-hidden="true">${say(reach.contact)}</span></button>`;
/** What WhatsApp, LinkedIn and the rest show when someone shares the page. They read it without running the page, so it is in English and points to a picture of its own. */
const meta = (kind, name, text) => `<meta ${kind}="${name}" content="${esc(text)}">`, picture = `${site}${site && "/"}assets/share-en.jpg`;
const share = [["property", "og:type", "website"], ["property", "og:title", `${start.title.en} ${start.question.en}`], ["property", "og:description", small.about.en], ["property", "og:site_name", small.title.en], ["property", "og:locale", "en_US"], ["property", "og:locale:alternate", "es_VE"], ...(site ? [["property", "og:url", `${site}/`]] : []), ["property", "og:image", picture], ["property", "og:image:width", "1200"], ["property", "og:image:height", "630"], ["property", "og:image:alt", small.picture.en], ["name", "twitter:card", "summary_large_image"], ["name", "twitter:title", `${start.title.en} ${start.question.en}`], ["name", "twitter:description", small.about.en], ["name", "twitter:image", picture]].map((row) => meta(...row)).join("\n");
/** What the frame of the page (page.html) says. */
export const frame = {
  "<!--TITLE-->": titled(start.title), "<!--QUESTION-->": say(start.question), "<!--TEXT-->": say(start.text), "<!--ASK-->": say(start.ask), "<!--ABOUT-->": esc(small.about.en),
  "<!--HOME-->": attr("aria-label", small.home), "<!--WHO-->": attr("aria-label", small.who), "<!--REACH-->": talkTo, "<!--TONGUE-->": noise + tongue, "<!--SHARE-->": share,
};
