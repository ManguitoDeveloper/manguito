const MOODS = {
  Moods: ["neutral", "happy", "excited", "love", "giggle", "surprised", "curious", "thinking", "sad", "angry", "sleepy", "dizzy", "emo"],
  Gestures: ["wave", "wavethumb", "highfive", "bye", "thanks", "beg", "thumbsup", "thumbsdown", "clap", "salute", "shrug", "presentright", "presentleft", "sixseven", "wink", "dance", "rock"],
  "App status": ["loading", "success", "alert", "lowbattery", "error", "offline", "off", "on"],
};
const LABELS = { lowbattery: "Low battery", error: "ERROR", offline: "No connection", presentright: "Show this, right", presentleft: "Show this, left", off: "Turn off", on: "Turn on", sixseven: "6 7", highfive: "High five", bye: "See ya", thumbsup: "Thumbs up", wavethumb: "Wave and thumbs up", thumbsdown: "Thumbs down", thanks: "Thanks" };

const time = ({ seconds, loop, note }) => note ?? (loop ? `${seconds.toFixed(1)} s loop` : `${seconds.toFixed(1)} s`);
const make = (tag, text) => { const o = document.createElement(tag); if (text) o.textContent = text; return o; };

export const moods = (mascot) => Object.entries(MOODS).map(([title, names]) => ({ title, rows: names.map((name) => {
  const { seconds, loop } = mascot.info(name);
  return { id: name, label: LABELS[name] || name[0].toUpperCase() + name.slice(1), seconds: loop ? loop[1] - loop[0] : seconds, loop: Boolean(loop), note: name === "neutral" ? "idle" : undefined };
}) }));

export function sliders(mascot) {
  const parts = make("section");
  parts.append(make("h2", "Coat and screen"));
  for (const [name, key, value] of [["Screen size", "size", 1], ["Loose module", "module", 0], ["Face light", "light", 1], ["TV off / on", "power", 1]]) {
    const label = make("label", name), slider = make("input");
    label.className = "slide";
    Object.assign(slider, { type: "range", min: 0, max: 1, step: 0.01, value: mascot.shell[key] ?? value }); slider.oninput = () => { mascot.shell[key] = +slider.value; };
    label.append(slider); parts.append(label);
  }
  return parts;
}

export function createPanel(list) {
  let rows = {}, marked = null;
  return {
    show(sections, pick, { head, foot, drag } = {}) {
      list.replaceChildren(); rows = {}; marked = null; list.scrollTop = 0;
      if (head) list.append(head);
      for (const { title, rows: items } of sections) {
        const group = make("section"); group.append(make("h2", title));
        for (const item of items) {
          const row = make("button");
          row.type = "button"; row.className = "row"; row.dataset.state = item.id;
          row.innerHTML = `<span class="name"></span><span class="time"></span><span class="line"><i></i></span>`;
          row.querySelector(".name").textContent = item.label;
          row.querySelector(".time").textContent = time(item);
          row.onclick = () => pick(item.id);
          row.setAttribute("aria-pressed", false);
          group.append(row);
          rows[item.id] = { row, fill: row.querySelector("i") };
          if (!item.scrubs) continue;
          const slider = make("input"); Object.assign(slider, { type: "range", className: "scrub", min: 0, max: 1, step: 0.001, value: 0 }); slider.setAttribute("aria-label", `Move through: ${item.label}`);
          slider.oninput = () => drag(item.id, +slider.value);
          group.append(slider); rows[item.id].slider = slider;
        }
        list.append(group);
      }
      if (foot) list.append(foot);
    },
    mark(id) {
      if (id === marked || !rows[id]) return;
      marked = id;
      for (const [n, { row, fill, slider }] of Object.entries(rows)) { row.setAttribute("aria-pressed", n === id); fill.style.transform = "scaleX(0)"; if (slider) slider.value = 0; }
      const { row } = rows[id], box = list.getBoundingClientRect(), at = row.getBoundingClientRect();
      if (at.top < box.top || at.bottom > box.bottom) list.scrollTo({ top: list.scrollTop + at.top - box.top - box.height / 2, behavior: "smooth" });
    },
    update(progress, position) {
      if (!marked) return;
      const { fill, slider } = rows[marked];
      fill.style.transform = `scaleX(${progress.toFixed(4)})`;
      if (slider) slider.value = position;
    },
  };
}
