const { Reveal } = window, phone = matchMedia("(max-width: 820px)"), links = [...document.querySelectorAll(".chapters a")];
const [frame, back, next, full, count] = [".frame", ".back", ".next", ".full", ".steps output"].map((s) => document.querySelector(s));
const deck = new Reveal(document.querySelector(".reveal"), {
  embedded: true, width: 1920, height: 1080, margin: 0, minScale: 0.05, maxScale: 6, center: false, disableLayout: phone.matches, scrollActivationWidth: null,
  hash: true, overview: false, controls: false, progress: false, transition: matchMedia("(prefers-reduced-motion: reduce)").matches ? "none" : "slide", transitionSpeed: "fast",
});
for (const packed of document.querySelectorAll("img[data-zip]")) {
  const bytes = Uint8Array.from(atob(packed.dataset.zip), (c) => c.charCodeAt(0)), svg = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  packed.src = URL.createObjectURL(new Blob([await new Response(svg).arrayBuffer()], { type: "image/svg+xml" }));
}
for (const repeat of document.querySelectorAll("img[data-file]:not([src])")) repeat.src = document.querySelector(`img[data-file="${repeat.dataset.file}"][src]`).src;
await deck.initialize();

const slides = deck.getSlides(), indexOf = (hash) => slides.findIndex((s) => `#${s.id}` === hash), starts = links.map((a) => indexOf(a.hash));
const update = () => {
  const at = deck.getIndices().h, chapter = starts.findLastIndex((s) => s <= at);
  links.forEach((a, i) => (i === chapter ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  const now = links[chapter], bar = links[0].parentElement; bar.scrollLeft = now ? now.offsetLeft - bar.offsetLeft - (bar.clientWidth - now.offsetWidth) / 2 : 0; // on a phone the chapters don't all fit
  back.disabled = deck.isFirstSlide(); next.disabled = deck.isLastSlide();
  count.textContent = `${at + 1} / ${slides.length}`;
};
const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : frame.requestFullscreen()).catch((error) => console.warn("Full screen is not available", error));
const copy = async (swatch) => {
  const code = swatch.querySelector("code");
  try { await navigator.clipboard.writeText(swatch.dataset.copy); code.textContent = "Copied"; } catch (error) { console.warn("Could not copy the colour", error); code.textContent = "Not copied"; }
  setTimeout(() => { code.textContent = swatch.dataset.copy; }, 1200);
};

deck.on("slidechanged", update);
deck.addKeyBinding({ keyCode: 70, key: "F", description: "Full screen" }, toggleFull);
back.addEventListener("click", () => deck.prev());
next.addEventListener("click", () => deck.next());
full.hidden = !document.fullscreenEnabled;
full.addEventListener("click", toggleFull);
new ResizeObserver(() => deck.layout()).observe(frame);
phone.addEventListener("change", () => location.reload());
document.addEventListener("click", (e) => {
  const link = e.target.closest('a[href^="#"]'), swatch = e.target.closest("[data-copy]");
  if (link) { e.preventDefault(); e.stopPropagation(); deck.slide(indexOf(link.hash)); }
  if (swatch) copy(swatch);
}, true);
update();
