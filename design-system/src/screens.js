import { SAY } from "./page.js";
import { bar } from "./parts/move.js";
import { mine, says, thread, writer } from "./parts/talk.js";

/** A real screen made only of parts: the end of the idea page, after "I'll tell you here". */
export const talking = ({ him = "" } = {}) => `<div class="mg-screen">${bar()}<div><img src="${him}" alt="">${thread(mine(), says({ text: SAY.listening }), writer())}</div></div>`;
