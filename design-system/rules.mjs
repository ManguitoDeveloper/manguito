const STEP = /^(0|auto|var\(--mg-(4|8|12|16|24|32|48|64|80|120)\))$/, SPACING = /^(margin|padding)(-[a-z-]+)?$|^(grid-)?((row|column)-)?gap$/i;
const BY_HAND = [
  '.mg-dots { gap: .22em }',
  '.mg-card figure[data-big] { padding: 1.6rem 1.8rem }',
  '.mg-rows div:has(.mg-icon) dd { margin-left: calc(var(--mg-size-subtitle) * 1.12 + var(--mg-12)) }',
  '.mg-own p { margin: var(--mg-12) 0 0 calc(var(--mg-size-subtitle) * 1.12 + var(--mg-12)) }',
  '.mg-field p .mg-icon { margin-top: .02em }',
  '.mg-check input[type="checkbox"]:not([role]):checked::before { margin-top: -.16rem }',
  '.mg-check input[role="switch"] { padding-inline: .22rem }',
  ':is(.mg-says, .mg-mine) { padding: .8rem var(--mg-24) .85rem }',
  '.mg-says .mg-status { gap: 0 1.3rem }',
  '.mg-writer > div { margin-left: calc(-1 * var(--mg-12)) }',
  '.mg-reach { gap: .45em }',
  '.mg-reach { padding: 0 1.15rem 0 .95rem }',
  '.mg-name:has(img) { margin-top: 18cqw }',
  '.mg-name:has(img) { margin-top: 5cqw }',
  '[data-ground="screen"] .mg-giant { padding: .1em .06em }',
  '.mg-jobs li { padding: var(--mg-24) 0 var(--mg-24) calc(var(--mg-size-subtitle) * 1.12 + var(--mg-12)) }',
  '.mg-tools li { gap: .34rem }',
  '.mg-tools li { padding: .28rem .44rem .28rem .36rem }',
  '.mg-stores { gap: .6rem }',
  '.mg-store { gap: .55rem }',
  '.mg-store { padding: .35rem .85rem .35rem .7rem }',
  '.mg-missing input { padding: 0 0 .06em }',
];
const TIGHT = [[".mg-card h3", 1], [".sb-stack > :is(h2, h3)", 1]];
const LONG = [[".mg-lead", 94], [".mg-text", 88], [".mg-jobs p", 84], [".mg-own p", 104]];

const HIDDEN = /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|url\((?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^)"'])*\)/gi;

function declarations(css) {
  const hide = (fill) => css.replace(HIDDEN, (found) => (found.startsWith("/*") ? "" : fill(found)));
  const text = hide((found) => found), bare = hide((found) => "_".repeat(found.length)), selectors = [], read = [];
  let from = 0;
  for (const { 0: mark, index } of bare.matchAll(/[{};]/g)) {
    const chunk = text.slice(from, index).trim();
    from = index + 1;
    if (mark === "{") { selectors.push(chunk); continue; }
    const [, property, value] = chunk.match(/^([^:]+):([\s\S]*)$/) ?? [];
    if (SPACING.test(property?.trim())) read.push({ value: value.trim(), name: `${selectors.at(-1)} { ${property.trim()}: ${value.trim()} }` });
    if (mark === "}") selectors.pop();
  }
  return read;
}
const offStep = (value) => !value.replace("!important", "").trim().split(/\s+(?![^(]*\))/).every((part) => STEP.test(part));

export function spacingProblems(css) {
  const off = declarations(css).filter((d) => offStep(d.value)).map((d) => d.name);
  const unused = [...BY_HAND];
  const added = off.filter((name) => { const at = unused.indexOf(name); if (at >= 0) unused.splice(at, 1); return at < 0; });
  return [...added.map((name) => `spacing off the scale: ${name}`), ...unused.map((name) => `spacing exception no longer in the CSS: ${name}`)];
}

function inPage(tight, long) {
  const allowed = (e, list, usual) => list.find(([selector]) => e.matches(selector))?.[1] ?? usual;
  const all = (selector, from = document.querySelector(".sb-ground")) => [...from.querySelectorAll(selector)];
  const family = (e) => getComputedStyle(e).fontFamily.split(",")[0].replace(/["']/g, "").trim();
  const words = (e) => (e.textContent || e.value || e.placeholder || "").trim().replace(/\s+/g, " ").slice(0, 40);
  const shown = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden";
  const hasText = (e) => e.matches("input,textarea,select") || [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
  const spaced = all("*").filter((e) => hasText(e) && shown(e) && family(e) === "Manguito" && !["normal", "0px"].includes(getComputedStyle(e).letterSpacing)).map((e) => `letter spacing on Manguito text (${getComputedStyle(e).letterSpacing}): ${words(e)}`);
  const twice = all("h1,h2,h3,.mg-display,.mg-title,.mg-subtitle").filter((e) => all(".mg-hand", e).length > 1).map((e) => `more than one word by hand in a title: ${words(e)}`);
  const tiny = all(".mg-hand").filter((e) => shown(e) && parseFloat(getComputedStyle(e).fontSize) < 24).map((e) => `handwriting under 24 px (${parseFloat(getComputedStyle(e).fontSize).toFixed(1)} px): ${words(e)}`);
  const texts = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), found = root.nodeType === 3 ? [root] : [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) found.push(node);
    return found.filter((node) => !node.parentElement.closest("code"));
  };
  const lines = (root) => {
    const range = document.createRange(), found = [""];
    let top;
    for (const node of texts(root)) for (let i = 0; i < node.length; i++) {
      range.setStart(node, i); range.setEnd(node, i + 1);
      const box = range.getClientRects()[0];
      if (!box?.width) continue;
      if (box.top > top + box.height / 2) found.push("");
      top = found.at(-1) ? Math.max(top, box.top) : box.top;
      found[found.length - 1] += /\s/.test(node.data[i]) ? " " : node.data[i];
    }
    return found.map((line) => line.trim().length);
  };
  const apart = (e) => (/flex|grid/.test(getComputedStyle(e).display) ? [...e.childNodes] : [e]);
  const overlong = all("p,dd").filter((e) => shown(e) && family(e) === "Nunito Sans").map((e) => [e, apart(e).flatMap(lines)]).filter(([e, found]) => Math.max(...found) > allowed(e, long, 75)).map(([e, found]) => `line over 75 characters (${Math.max(...found)}): ${words(e)}`);
  const inFlow = (e) => e && shown(e) && !["absolute", "fixed"].includes(getComputedStyle(e).position);
  const near = (e, side) => {
    for (let at = e; at && !at.matches(".sb-ground"); at = at.parentElement) {
      let next = at[side];
      while (next && !inFlow(next)) next = next[side];
      if (next) return next.getBoundingClientRect();
    }
  };
  const crowded = all("h1,h2,h3,h4,h5,h6,.mg-display,.mg-title,.mg-subtitle").filter((e) => inFlow(e)).flatMap((e) => {
    const box = e.getBoundingClientRect(), before = near(e, "previousElementSibling"), after = near(e, "nextElementSibling");
    const stacked = (upper, lower) => upper.bottom <= lower.top + 1 && upper.left < lower.right && lower.left < upper.right;
    if (!before || !after || !stacked(before, box) || !stacked(box, after)) return [];
    const above = box.top - before.bottom, below = after.top - box.bottom;
    return above + 1 < below * allowed(e, tight, 1.5) ? [`too little space above a title (${Math.round(above)} px above, ${Math.round(below)} px below): ${words(e)}`] : [];
  });
  return [...spaced, ...twice, ...tiny, ...overlong, ...crowded];
}

export const RULES = `(${inPage})(${JSON.stringify(TIGHT)}, ${JSON.stringify(LONG)})`;
