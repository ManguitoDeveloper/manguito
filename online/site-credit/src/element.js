const FACES = __FACES__, LOOK = __LOOK__, CREDIT = __CREDIT__;
const sheet = new CSSStyleSheet();
sheet.replaceSync(`:host { display: inline-flex; }${LOOK}`);
// A font declared inside a shadow root is ignored, so the two faces go on the page
const faces = new CSSStyleSheet();
faces.replaceSync(FACES);
document.adoptedStyleSheets.push(faces);

const touched = () => {};

class ManguitoCredit extends HTMLElement {
  static observedAttributes = ["lang", "minimal"];
  #watch = new MutationObserver(() => this.#draw());

  connectedCallback() {
    if (!this.shadowRoot) this.attachShadow({ mode: "open" }).adoptedStyleSheets = [sheet];
    this.addEventListener("touchstart", touched, { passive: true });
    this.#watch.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    this.#draw();
  }
  disconnectedCallback() { this.#watch.disconnect(); }
  attributeChangedCallback() { if (this.shadowRoot) this.#draw(); }

  #draw() {
    const lang = this.closest("[lang]")?.lang.toLowerCase().startsWith("en") ? "en" : "es";
    this.shadowRoot.innerHTML = CREDIT[this.hasAttribute("minimal") ? "minimal" : "big"][lang];
  }
}
if (!customElements.get("manguito-credit")) customElements.define("manguito-credit", ManguitoCredit);
