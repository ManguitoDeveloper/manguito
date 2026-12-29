// Movement: the speeds, how Manguibot moves, what he does while he waits, and less motion. The times are read from the code that moves things.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const from = (file, find) => { const found = readFileSync(join(import.meta.dirname, "../..", file), "utf8").match(find); if (!found) throw new Error(`${file} no longer has ${find}`); return found.slice(1).map(Number); };
const TOKENS = "design-system/src/tokens.css", [QUICK] = from(TOKENS, /--mg-quick: ([\d.]+)s/), [SLOW] = from(TOKENS, /--mg-slow: ([\d.]+)s/), [x1, y1, x2, y2] = from(TOKENS, /--mg-ease: cubic-bezier\(([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+)\)/);
const [SLEEP] = from("manguibot/demo/src/alive.js", /SLEEP_AFTER = (\d+)/), [FIRST] = from("manguibot/demo/src/alive.js", /nextFidget = (\d+)/), [AGAIN, MORE] = from("manguibot/demo/src/alive.js", /nextFidget = clock \+ (\d+) \+ Math\.random\(\) \* (\d+)/), [FLOAT] = from("manguibot/demo/src/float.js", /wave\(clock, ([\d.]+)\)/);
const [OUT, IN] = from("landing/src/projects.js", /OUT = ([\d.]+), IN = ([\d.]+)/), [BLINK, LATER] = from("manguibot/demo/src/mascot.js", /nextBlink = clock \+ ([\d.]+) \+ Math\.random\(\) \* (\d+)/);

const curve = `<svg class="curve" viewBox="-6 -8 212 216" aria-hidden="true"><path d="M0 0V200H200" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".35"/><path d="M0 200C${x1 * 200} ${200 - y1 * 200} ${x2 * 200} ${200 - y2 * 200} 200 0" fill="none" stroke="#f56f0b" stroke-width="9" stroke-linecap="round"/></svg>`;
const DOTS = Array.from({ length: 26 }, (_, i) => { const a = i * 2.39996, r = 18 + 78 * Math.sqrt((i + 1) / 26); return `<circle cx="${(100 + Math.cos(a) * r).toFixed(1)}" cy="${(100 + Math.sin(a) * r).toFixed(1)}" r="${(9 - r / 15).toFixed(1)}" fill="${["#f56f0b", "#ffb01f", "#ffe22e", "#4f9a1b"][i % 4]}"/>`; }).join("");
const arrow = readFileSync(join(import.meta.dirname, "../../brand/icons/svg/arrow-right.svg"), "utf8").trim().replace("<svg ", '<svg class="way" ');
const puff = `<svg class="puff" viewBox="0 0 200 200" aria-hidden="true">${DOTS}</svg>`;

export const motion = ({ slide, head, him, cross }) => {
  const stage = (kind, pictures) => `<div class="stagelet ${kind}">${pictures}</div>`;
  return [
    slide("motion", "lime", `<div class="floating">${him("big-neutral")}</div><div class="meet"><h2>Movement</h2><p>Manguibot floats, and he never stops floating. Everything around him answers fast and lands softly.</p><p>If something moves, it's because somebody did something, or because he's alive.</p></div>`),
    slide("motion-speeds", "paper", `${head("Two speeds and one curve", "They're in the design system, so nobody has to pick a number.")}<div class="grid three speeds"><div>${stage("quick", '<span class="key">Send</span><span class="key down">Send</span>')}<h3>Quick, ${QUICK} s</h3><code>--mg-quick</code><p>For what your finger is on: a button going down, a colour, the edge of a field.</p></div><div>${stage("slow", '<span class="knob"></span><span class="knob on"></span>')}<h3>Slow, ${SLOW} s</h3><code>--mg-slow</code><p>For what changes place: a switch, a door that opens, the colour of the whole page.</p></div><div>${stage("ease", `${curve}<i class="runner"></i>`)}<h3>Ease</h3><code>${x1}, ${y1}, ${x2}, ${y2}</code><p>Starts at once and brakes for a long time. It never goes past the end and comes back.</p></div></div>`),
    slide("motion-him", "lime", `${head("How he gets around")}<div class="grid four ways">${[
      ["floats", him("big-neutral"), "He floats", `Up and down a little, every ${FLOAT} seconds. Even when he's doing nothing.`],
      ["leans", him("view-quarter"), "He leans", "Into where he's going, and back to stop. His arms come a moment later."],
      ["passes", `${arrow}${him("big-wave")}${arrow}`, "He comes and goes", `In from the left in about a second, out on the right a bit faster. Going back up, the other way round.`],
      ["snaps", `${puff}${him("wink")}`, "He snaps his fingers", "When it's too far to fly. He's gone in a puff of dots and pops out where you need him."],
    ].map(([kind, picture, title, text]) => `<div>${stage(kind, picture)}<h3>${title}</h3><p>${text}</p></div>`).join("")}</div>`),
    slide("motion-waits", "screen", `${head("What he does while he waits", `He blinks every ${Math.round(BLINK)} to ${Math.round(BLINK + LATER)} seconds and follows your pointer with his eyes. The rest comes slowly, so he never asks for attention.`)}<ol class="waits">${[
      ["view-front", "0 s", "He's here", "He floats and looks at you."],
      ["curious", `${FIRST} s`, "A small thing", `He looks around, rises, sinks or flicks his leaf. Then one more every ${AGAIN} to ${AGAIN + MORE} seconds.`],
      ["sleepy", `${SLEEP} s`, "He falls asleep", "Only in an app. On our own site he stays awake, because he's the host."],
      ["surprised", "You're back", "He wakes up", "Touch him or move the pointer."],
    ].map(([picture, when, title, text]) => `<li>${him(picture)}<strong>${when}</strong><h3>${title}</h3><p>${text}</p></li>`).join("")}</ol>`),
    slide("motion-less", "paper", `<div class="lessmotion"><div><h2>When someone asks for less motion</h2><p>Phones and computers have a setting for it, and some people get dizzy without it. We always listen.</p><dl>${[["Pages and scrolling", "Change at once, with nothing sliding"], ["Manguibot", "Stays in his place. Only his face changes"], ["Videos in a card", "Show a picture instead"], ["Buttons and switches", "Change without a transition"]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl></div><div class="nevermove"><h2>Never</h2><ul>${["Hop or walk. He floats", "Put fire or engines under him", "Cut his leaf or his hands with an edge. Only avatars cut his hands", "Make people wait for an animation", "Flash or blink a whole screen"].map((text) => `<li>${cross}<span>${text}</span></li>`).join("")}</ul></div></div>`),
  ];
};
