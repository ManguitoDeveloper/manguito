// The words of the parts come from the landing, in English, so both always say the same.
import { byHand, dock, foot, github, linkedin, mail, missing, paths, projects, small, stack, talk } from "../../landing/src/content.js";
import { trades } from "../../landing/line/src/content.js";

const words = (x) => (typeof x === "string" ? x : x.en);
/** The one word written by hand. */
export const signed = (x) => byHand(words(x)).replace('class="hand"', 'class="mg-hand"');
export const TABS = Object.entries(paths).map(([id, p]) => [words(p.tab), `#${id}`, p.door[2]]);
const LEADS = { idea: "lime", team: "screen", hiring: "paper" };
export const DOORS = Object.entries(paths).map(([id, p]) => [words(p.door[0]), words(p.door[1]), LEADS[id], p.door[2]]);
export const HURTS = paths.idea.parts[0].rows.map(([title, text, icon]) => [words(title), words(text), { icon }]);
export const CARE = { title: words(paths.idea.me[0][0]), text: words(paths.idea.me[0][1]), icon: paths.idea.me[0][2] };
export const [HERITAGE, CURTAIN] = ["notes", "hide"].map((act) => {
  const p = projects.find((one) => one.act === act);
  const links = [[p.live, small.open, "web"], [p.repo, small.code, "github"]].filter(([href]) => href).map(([href, text, icon]) => [words(text), href, icon]);
  return { title: words(p.name), kind: words(p.kind), year: words(p.year), text: words(p.text), big: p.big ? words(p.big) : "", under: p.under ? words(p.under) : "", links };
});
export const SAY = {
  ask: signed(paths.idea.end.title), status: [words(talk.open), words(talk.reply)], whatsapp: words(talk.replies.whatsapp), tell: words(talk.replies.tell), listening: words(talk.answers.tell), meet: words(talk.replies.meet), other: words(talk.back),
  send: words(talk.write.by.here), sending: words(talk.write.sending), message: words(talk.write.label), hint: words(talk.write.hint.idea), contact: words(talk.write.contact), got: words(talk.write.got), lost: words(talk.write.lost), whom: words(talk.write.whom), again: words(talk.write.again), calendar: words(talk.meet.looking), cv: words(talk.take), name: words(talk.meet.name), home: words(small.home), reach: words(dock.contact), sound: words(small.sound), spanish: small.language.en, onWhatsapp: words(talk.write.by.whatsapp), speak: words(talk.write.speak), deaf: words(talk.write.deaf), half: "Half an hour, in your own time zone. You ask on WhatsApp and I confirm.",
};
export const END = { thanks: signed(foot.thanks), find: words(foot.find), other: words(foot.other), up: words(foot.up) };
export const FIND = [["LinkedIn", linkedin, "linkedin"], ["GitHub", github, "github"], ["Email", `mailto:${mail}`, "mail"]];
/** The manguitos, by the name of their picture and what they do. */
export const CREW = Object.entries(trades.en);
/** The first screen of each page: its background, the big word, and what the card under it says. */
export const OPENINGS = Object.entries(paths).map(([id, p]) => ({ ground: LEADS[id], word: words(p.word), title: words(p.title), text: words(p.lead) }));
export const JOBS = paths.hiring.parts.find((part) => part.jobs).jobs.map(([when, role, where, what, icon]) => ({ when: words(when), role: words(role), where: words(where), what: words(what), icon }));
export const TOOLS = stack.groups.map((group) => ({ name: words(group.name), tools: group.tools.map(([name, logo]) => ({ name, logo, ink: stack.ink.includes(logo) })) }));
export const STACK = { title: words(stack.title), text: words(stack.groups[0].text) };
export const MISSING = { title: words(missing.title), type: words(missing.type), how: words(missing.how) };
export const MEET = { ask: words(talk.replies.meet), answer: words(talk.answers.meet), note: words(talk.meet.zone).replace("{zone}", "Caracas (GMT-\u20604)"), name: words(talk.meet.name), email: words(talk.meet.email), extra: words(talk.meet.note), book: words(talk.meet.book), details: words(talk.meet.details), problem: words(talk.meet.badEmail), morning: words(talk.meet.morning), afternoon: words(talk.meet.afternoon), change: words(talk.meet.change), free: words(talk.meet.free), full: words(talk.meet.full), video: words(talk.meet.video), phone: words(talk.meet.phone) };
export const PAPER = { ask: words(talk.replies.cv), answer: words(talk.answers.cv), take: words(talk.take), read: words(talk.read), share: words(talk.share) };
const app = projects.find((one) => one.stores);
export const APP = { title: words(app.name), kind: words(app.kind), year: words(app.year), text: words(app.text), stores: [["play", "google-play"], ["apple", "app-store"]].map(([of, logo]) => ({ of, logo, href: app.stores[of], over: words(small[of][0]), name: small[of][1] })) };
