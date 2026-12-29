import { readFileSync } from "node:fs";
import { APP, CREW, CURTAIN, HERITAGE, HURTS, JOBS, MEET, OPENINGS, PAPER, SAY, STACK } from "./page.js";
import { moment, note } from "./parts/answer.js";
import { check, field, missing } from "./parts/ask.js";
import { button, iconButton } from "./parts/button.js";
import { end } from "./parts/end.js";
import { ICONS, icon } from "./parts/icon.js";
import { bar, doors, link } from "./parts/move.js";
import { opening } from "./parts/open.js";
import { card, jobs, own, rows, tools } from "./parts/show.js";
import { meeting, mine, paper, replies, says, thread, writer } from "./parts/talk.js";
import { talking } from "./screens.js";

const slide = (id, ground, inner) => `<section id="${id}"><div class="sheet${id === "moving-doors" ? " mg-hall" : ""}" data-ground="${ground}">${inner}</div></section>`;
const head = (title, text = "") => `<header><h2>${title}</h2>${text ? `<p>${text}</p>` : ""}</header>`;
const live = (html, more = "") => `<div class="live ${more}">${html}</div>`;
const code = (text) => `<pre class="code"><code>${text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</code></pre>`;
const him = (name) => `<img src="assets/mascot/${name}.webp" alt="">`;
const snippet = (name) => readFileSync(new URL(`../../online/site-credit/${name}.en.html`, import.meta.url), "utf8").split("</style>");
const [LOOK, CREDIT] = snippet("snippet"), [MINI_LOOK, MINI] = snippet("snippet-minimal");
const little = (name) => `<img src="assets/crew/${name}.webp" alt="">`;

export const CHAPTERS = [["base", "Base"], ["buttons", "Buttons"], ["moving", "Move"], ["showing", "Show"], ["talking", "Talk"], ["asking", "Ask"], ["answers", "Answer"]];
const NAMES = { base: "Base", buttons: "Buttons", moving: "Moving around", showing: "Showing things", talking: "Talking", asking: "Asking", answers: "Answers" };
const GROUNDS = [["paper", "Paper"], ["lime", "Lime"], ["mango", "Mango"], ["screen", "Screen"]];
const KINDS = [["main", "Main", "The one thing you want people to do. One per screen."], ["line", "Line", "The other good option."], ["plain", "Plain", "A way out: cancel, close, not now."]];
const STATES = [["Rest", {}], ["Hover", { show: "hover" }], ["Press", { show: "press" }], ["Focus", { show: "focus" }], ["Busy", { busy: true, text: SAY.sending }], ["Off", { off: true }]];
const CORNERS = [["small", "8", "Checkboxes"], ["field", "20", "Fields, days to pick"], ["card", "28", "Cards"], ["round", "Full", "Buttons, menus"]];

export const slides = [
  slide("cover", "lime", `<p class="giant" aria-hidden="true">PARTS</p>${him("big-happy").replace("alt", 'class="hero" alt')}<div class="tag"><h1>Design system</h1><p>The parts every Manguito page is built from.</p></div>`),
  slide("contents", "paper", `<nav class="toc">${CHAPTERS.map(([id]) => `<a href="#${id}"><span>${NAMES[id]}</span><i data-page="${id}"></i></a>`).join("")}</nav>`),

  slide("base", "paper", `<div class="grounds">${GROUNDS.map(([id, name]) => `<div data-ground="${id}">${live(`<h3 class="mg-subtitle">${name}</h3><p class="mg-text">The same parts change colour by themselves.</p><p class="mg-row">${button({ text: "Send it" })}${button({ text: SAY.other, kind: "line" })}</p>`)}</div>`).join("")}</div>`),
  slide("base-corners", "paper", `${head("Small things, small corners", "The bigger the part, the rounder it is. Every button is fully round.")}<div class="corners">${CORNERS.map(([id, px, job]) => `<div><i style="border-radius:calc(var(--mg-corner-${id}) * var(--k))"></i><h3>${px}</h3><p>${job}</p></div>`).join("")}</div>`),
  slide("base-icons", "screen", `${head(`${Object.keys(ICONS).length} icons`, "Solid, round and drawn here. They take the colour of the text next to them.")}<div class="icons">${Object.keys(ICONS).map(icon).join("")}</div>`),

  slide("buttons", "paper", `${head("Three buttons")}<div class="kinds">${KINDS.map(([kind, name, job]) => `<div>${live(button({ kind, size: "big", ...{ main: { text: SAY.whatsapp, icon: "whatsapp" }, line: { text: SAY.meet, icon: "calendar" }, plain: { text: SAY.other, icon: "arrow-left" } }[kind] }))}<h3>${name}</h3><p>${job}</p></div>`).join("")}</div>`),
  slide("buttons-states", "paper", `${head("What a button does")}${live(`<div class="states">${STATES.map(([name, state]) => `<b>${name}</b>${KINDS.map(([kind]) => `<span>${button({ text: "Send it", kind, ...state })}</span>`).join("")}<span>${iconButton(state)}</span>`).join("")}</div>`, "states-live")}`),

  slide("moving", "paper", `<div class="topped">${live(bar())}<div class="two"><div><h2>Moving around</h2><p>The logo goes home, the menu says where you are, the orange button goes to the conversation and the flag changes the language. The icon in front of a link says what you will find there.</p></div>${live(`<div class="pile"><p class="mg-row wide">${link({ text: "Open it", sign: "web" })}${link({ sign: "github" })}</p><p class="mg-row">${iconButton({ icon: "arrow-left", label: "Back" })}${iconButton()}</p></div>`)}</div></div>`),
  slide("moving-doors", "paper", `<div class="two"><div><h2>Doors</h2><p>For two to four big choices. Point at one: the others fade and the whole page takes the colour of the place it opens.</p></div>${live(doors())}</div>`),
  slide("moving-doors-open", "paper", `<div class="halls">${[0, 1, 2].map((show) => `<div class="mg-hall">${live(doors({ show }))}</div>`).join("")}</div>`),

  slide("showing", "lime", `<div class="first">${live(opening({ ...OPENINGS[0], him: "assets/mascot/big-wave.webp" }))}</div>`),
  slide("showing-openings", "paper", `<div class="halves">${[[1, "big-neutral"], [2, "big-wave"]].map(([i, him]) => `<div data-ground="${OPENINGS[i].ground}">${live(opening({ ...OPENINGS[i], him: `assets/mascot/${him}.webp` }))}</div>`).join("")}</div>`),
  slide("showing-app", "paper", `${head("Cards", "One project each: a picture, what it was and where to find it.")}${live(card({ ...APP, picture: "work/crediscore.svg", logos: "logos" }), "one-card")}`),
  slide("showing-cards", "lime", `${head("Links instead of stores", "The icon says where each one goes.")}${live(card({ ...HERITAGE, picture: "work/heritage.webp" }), "one-card")}`),
  slide("showing-private", "screen", `${head("When there's no picture", "One big sign on a colour does the job.")}${live(card(CURTAIN), "one-card")}`),
  slide("showing-rows", "lime", `<div class="rows-own"><div><h2>Rows</h2>${live(rows({ items: HURTS.slice(0, 3) }))}</div><div><p>What someone needs, and what Daniel does about it. After them, one card about how he works.</p>${live(own())}</div></div>`),
  slide("showing-jobs", "paper", `<div class="rows-own"><div><h2>Jobs</h2><p>The newest first: when, what he was, where, and what he did there.</p></div>${live(jobs({ items: JOBS.slice(0, 2) }))}</div>`),
  slide("showing-tools", "screen", `<div class="rows-own"><div><h2>${STACK.title}</h2><p>Every tool wears its own logo. The one Manguibot has in his hands gets a ring.</p></div>${live(tools({ logos: "logos", now: "Expo" }))}</div>`),
  slide("showing-crew", "paper", `${head("Manguitos", "Manguibot's crew, for a list of steps or a team at work. Pick the one who does the job you're telling.")}<div class="crew">${CREW.map(([name, job]) => `<figure>${little(name)}<figcaption>${job}</figcaption><code>${name}.webp</code></figure>`).join("")}</div>`),
  slide("showing-crew-sizes", "screen", `<div class="crew-use"><div>${head("Three sizes", "Each picture is a clear square of 900 px, so they line up on their own.")}<div class="sizes">${[["builds", "320", "Alone"], ["designs", "200", "In a step"], ["explores", "120", "In a row"]].map(([name, px, where]) => `<figure>${little(name).replace("alt", `style="--p:${px}" alt`)}<figcaption>${px}</figcaption><p>${where}</p></figure>`).join("")}</div></div><div class="crew-rules"><h3>Do</h3><ul><li>Write the job next to them. A hat won't say it all.</li><li>Use Paper or Screen. On Mango their orange tools get lost.</li><li>Under 120 px, use an icon.</li></ul><h3>Don't</h3><ul><li>Put one where Manguibot goes: the logo, the first screen, the end of a page, an answer.</li><li>Change their colour, or paint Manguibot green.</li><li>Cut their leaves, or give them a mouth or fingers.</li></ul></div></div>`),

  slide("talking", "lime", `<div class="two"><div><h2>Talking</h2><p>A page ends in a conversation. Daniel speaks from the left, the visitor from the right, and there are never more than three answers to choose from.</p></div>${live(thread(says({ title: SAY.ask, status: SAY.status }), replies()))}</div>`),
  slide("talking-next", "screen", `<div class="two"><div><h2>One thing at a time</h2><p>The answer someone picks becomes their bubble. Then only what that answer needs shows up.</p></div>${live(thread(mine(), says({ text: SAY.listening }), writer()))}</div>`),
  slide("talking-meet", "paper", `<div class="two"><div><h2>Picking a time</h2><p>A month of days, and the free times of the one you pick.</p></div>${live(thread(mine({ text: MEET.ask }), says({ text: MEET.answer }), meeting({ free: 6 })))}</div>`),
  slide("talking-cv", "screen", `<div class="two"><div><h2>Handing over the CV</h2><p>A sheet of paper to take or to read here, and a link to send the page to someone.</p></div>${live(thread(mine({ text: PAPER.ask }), says({ text: PAPER.answer }), paper({ picture: "work/cv-en.webp" })))}</div>`),
  slide("talking-hands", "lime", `${head("He takes out what you need", "Point at an answer and Manguibot already has it in his hands. It goes away when the answer does.")}<div class="hands">${[["phone", "WhatsApp"], ["clipboard", "A message"], ["headset", "A voice note"], ["cv", "The CV"], ["agenda", "A meeting"]].map(([thing, name]) => `<figure>${him(`holds-${thing}`)}<figcaption>${name}</figcaption></figure>`).join("")}</div>`),
  slide("talking-end", "lime", `<div class="ending">${live(end({ him: "assets/mascot/big-neutral.webp" }))}</div>`),
  slide("talking-credit", "paper", `${LOOK}</style>${MINI_LOOK}</style><div class="credits"><div>${head("My name on other sites", "The credit at the foot of the sites I make. The D waits, and Manguibot comes out when someone points at it. My name opens my page.")}</div>${[["#fff", "#5c5c66", "A shop"], ["#101114", "#b9bcc6", "At night"], ["#f6f2ea", "#6b5f52", "An archive"]].map(([ground, ink, name], i) => `<div class="credit-foot${i === 1 ? " is-pointed" : ""}" style="background:${ground};color:${ink}"><span>© 2026 ${name}</span>${CREDIT.replaceAll("manguito-1", `manguito-${i}1`).replaceAll("manguito-2", `manguito-${i}2`).replaceAll("manguito-3", `manguito-${i}3`).replaceAll("manguito-4", `manguito-${i}4`)}</div>`).join("")}<div class="credits-end"><ul><li>For stricter brands: the minimal one, a single line in their own colour.</li><li>Never on orange: the D and Manguibot get lost there.</li><li>If the code is open, "Código abierto" opens its repo.</li></ul><div class="minis">${[["#fff", "#5c5c66"], ["#0b3d91", "#fff"]].map(([ground, ink]) => `<div class="credit-foot" style="background:${ground};color:${ink}">${MINI}</div>`).join("")}</div></div></div>`),

  slide("asking", "paper", `<div class="two"><div><h2>Fields</h2><p>The name stays above the field. Help goes below, and turns into the problem when there is one.</p></div>${live(`<div class="pile">${field({ id: "f1", label: SAY.name })}${field({ id: "f2", problem: SAY.whom })}${field({ id: "f3", label: SAY.message, type: "long", hint: SAY.hint })}</div>`)}</div>`),
  slide("asking-big", "screen", `${head("One big question", "When a screen asks for a single thing, the answer is as big as the question. The line under it lights up while you type.")}<div class="alone">${live(missing())}</div>`),
  slide("asking-checks", "paper", `${head("Pick and switch")}<div class="kinds">${[["checkbox", "Boxes", "Pick as many as you like.", [["Send me a copy", true], ["Tell me about new projects", false]]], ["radio", "Circles", "Pick only one.", [["Answer by email", true], ["Answer by phone", false]]], ["switch", "Switches", "On or off, and it happens right away.", [["Dark page", true], ["Sound", false]]]].map(([type, name, job, items]) => `<div>${live(`<div class="pile tight">${items.map(([label, on]) => check({ label, type, on, name: `s-${type}` })).join("")}</div>`)}<h3>${name}</h3><p>${job}</p></div>`).join("")}</div>`),

  slide("answers", "paper", `<div class="two"><div><h2>Short answers</h2><p>One or two lines, right next to what you just did. It says what happened and what to do now. The icon goes with every one, because nobody should have to tell them apart by colour.</p></div>${live(`<div class="pile">${note()}${note({ kind: "bad", text: SAY.lost })}${note({ kind: "careful", text: SAY.deaf })}${note({ kind: "info", text: SAY.half })}</div>`)}</div>`),
  slide("answers-moments", "screen", `${head("When there's nothing to show", "Manguibot tells it, and says what comes next.")}<div class="moments">${[["success", "Got it.", "I'll read it and write back.", button({ text: SAY.again, kind: "line" })], ["curious", "You've wandered off a bit.", "Come on, I'll walk you back.", button({ text: SAY.home })], ["error", "I lost the connection.", "I'll keep trying.", ""]].map(([picture, title, text, action]) => live(moment({ picture: `assets/mascot/${picture}.webp`, title, text, action }))).join("")}</div>`),

  slide("together", "mango", `<div class="screenshot" data-ground="lime">${live(talking({ him: "assets/mascot/big-happy.webp" }))}</div>`),
  slide("use", "screen", `<div class="two"><div><h2>Use it</h2><p>Two files and plain HTML. The background you choose sets all the colours.</p></div>${code(`<link rel="stylesheet" href="fonts.css">
<link rel="stylesheet" href="manguito.css">

<body data-ground="paper">
  <a class="mg-button"
     data-kind="main"
     href="#contact">
    ${SAY.send}
  </a>
</body>`)}</div>`),
];
