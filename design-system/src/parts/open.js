import { OPENINGS } from "../page.js";

/** The first screen of a page: one huge word, Manguibot in front of it, and a card that says hello. */
export const opening = ({ word, title, text, him = "" } = OPENINGS[0]) => `<div class="mg-open"><p class="mg-giant" aria-hidden="true">${word}</p>${him ? `<img src="${him}" alt="">` : ""}<div class="mg-intro"><h2>${title}</h2><p>${text}</p></div></div>`;
