import { nest } from "./nest.js";

// The page without WebGL. The D of the start screen is its drawing, the text and the doors stand there at once, and the pages open without Manguibot, laid out as for someone who asked for less motion. app.js looks at hero.flat.
const KEY = "flat";
/** The last try had WebGL and still could not build him: this time the page does not try. */
export const wantsFlat = () => { try { const on = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); return Boolean(on); } catch { return false; } };
export const retryFlat = () => { try { sessionStorage.setItem(KEY, "1"); } catch { return; } location.reload(); };

const still = (rules) => { for (const rule of rules) { if (rule.media) rule.media.mediaText = rule.media.mediaText.replaceAll("(prefers-reduced-motion: reduce)", "(min-width: 0px)").replaceAll("(prefers-reduced-motion: no-preference)", "(max-width: 0px)"); if (rule.cssRules) still(rule.cssRules); } };
export const goFlat = (hero) => {
  const logo = document.querySelector("#sp-flat"), { body } = document; hero.flat = hero.settled = true; body.classList.add("flat"); for (const sheet of document.styleSheets) { try { still(sheet.cssRules); } catch {} }
  const lay = () => { // the same place and size the 3D letter has (home in app.js)
    const w = innerWidth, h = innerHeight, aspect = w / h, mobile = w <= 820 || aspect < 1.05; body.classList.toggle("mobile", mobile); const { VIEW_H, y } = mobile ? nest(w, h) : { VIEW_H: aspect >= 1.6 ? 1080 : (1080 * 1.6) / aspect, y: 0 }, box = (512 * 1.5 * h) / VIEW_H;
    Object.assign(logo.style, { width: `${box}px`, height: `${box}px`, left: `${w * (mobile ? 0.5 : 0.765) - box / 2}px`, top: `${h * (0.5 - y) - box / 2}px` });
  };
  lay(); addEventListener("resize", lay); document.fonts.ready.then(lay); hero.start();
};
