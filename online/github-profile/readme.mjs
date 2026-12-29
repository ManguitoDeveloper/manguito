// Writes README.md and README.es.md. Every word comes from ../../landing/src/content.js. Run: node readme.mjs
import { writeFileSync } from "node:fs";
import { foot, github, hub, linkedin, mail, paths, projects, site, small, stack, talk } from "../../landing/src/content.js";

const one = (words) => [].concat(words).join(" "), PHONE = "(max-width: 767px)", DARK = "(prefers-color-scheme: dark)", STILL = "(prefers-reduced-motion: reduce)";
/** The width of every large picture: three small cells of the grid, less the clear edge around them. A phone shrinks it to fit. */
const WIDE = 792, CELL = 268;
/** A picture for light and dark, and for a phone when there is one. */
const picture = (lang, name, alt, { phone = true, still = false, words = true, size = `width="${WIDE}"` } = {}) => {
  const at = (what, mode) => `assets/${what}-${mode}${words ? `.${lang}` : ""}.webp`, row = (media, file) => `  <source media="${media.join(" and ")}" srcset="${file}">\n`;
  const set = (what, more) => (phone ? row([...more, PHONE, DARK], at(`${what}-phone`, "dark")) + row([...more, PHONE], at(`${what}-phone`, "light")) : "") + row([...more, DARK], at(what, "dark")) + (more.length ? row(more, at(what, "light")) : "");
  return `<picture>\n${still ? set(`${name}-still`, [STILL]) : ""}${set(name, [])}  <img src="${at(name, "light")}" ${size} alt="${alt.replaceAll('"', "&quot;")}">\n</picture>`;
};
const DESK = { en: "Manguibot, an orange robot with a leaf, at his desk", es: "Manguibot, un robot anaranjado con una hoja, en su escritorio" };
const mid = (inside) => `<p align="center">\n${inside}\n</p>`;
const LINK = { greet: (p) => p.stores.play, orders: (p) => p.repo, ball: () => `${github}/pokecode-herdr`, notes: (p) => p.live };

for (const lang of ["en", "es"]) {
  const other = lang === "en" ? "README.es.md" : "README.md", say = (t) => one(t[lang]), shown = projects.filter((p) => p.act !== "hide"), hidden = projects.find((p) => p.act === "hide"), me = [...paths.idea.me, ...paths.team.me.slice(0, 1)];
  const cell = (p, how) => `<a href="${LINK[p.act](p)}">${picture(lang, `project-${p.act}`, `${say(p.name)}. ${say(p.text)}`, how)}</a>`;
  const button = (href, name, alt) => `<a href="${href}">${picture(lang, name, alt, { phone: false, size: 'height="44"' })}</a>`.replace(/\n\s*/g, "");
  const by = (act) => projects.find((p) => p.act === act), list = stack.groups.map((g) => `${say(g.name)}: ${g.tools.map(([label]) => label).join(", ")}`).join(". ");
  writeFileSync(new URL(lang === "en" ? "README.md" : "README.es.md", import.meta.url), `<p align="right"><a href="${other}">${small.language[lang]}</a></p>

${mid(picture(lang, "hello", `${say(hub.title)} ${say(hub.text)}`, { still: true }))}

<p align="center">
${button(`mailto:${mail}`, "mail", mail)}
${button(linkedin, "linkedin", "LinkedIn")}
${button(site, "portfolio", { en: "Portfolio", es: "Portafolio" }[lang])}
</p>

## ${say(paths.hiring.work)}

<p align="center">
${cell(by("greet"), { size: `width="${CELL * 3}"` })}<br>
${shown.filter((p) => p.act !== "greet").map((p) => cell(p, { phone: false, size: `width="${CELL}"` }).replace(/\n\s*/g, "")).join("")}
</p>

**${say(by("greet").name)}:** [Google Play](${by("greet").stores.play}), [App Store](${by("greet").stores.apple})<br>
**${say(by("orders").name)}:** ${say(by("orders").text)} [${say(small.code)}](${by("orders").repo})<br>
**${say(by("ball").name)}:** ${say(by("ball").text)} [${say(small.code)}](${github}/pokecode-herdr)<br>
**${say(by("notes").name)}:** ${say(by("notes").text)} [${say(small.open)}](${by("notes").live}), [${say(small.code)}](${by("notes").repo})

${mid(`<a href="mailto:${mail}">${picture(lang, "curtain", `${say(hidden.name)}. ${say(hidden.text)}`)}</a>`)}

${me.map(([title, text], i) => `## ${say(title)}\n\n${i ? "" : `${mid(picture(lang, "desk", DESK[lang], { phone: false, still: true, words: false }))}\n\n`}${say(text)}`).join("\n\n")}

## ${say(stack.title)}

${mid(picture(lang, "toolbox", list))}

## ${say(paths.idea.end.title)}

${mid(`<a href="mailto:${mail}">${picture(lang, "thanks", `${say(foot.thanks)} ${talk.reply[lang]}.`)}</a>`)}
`);
}
