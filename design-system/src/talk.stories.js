import { MEET, SAY } from "./page.js";
import "../../online/site-credit/manguito-credit.js";
import { end } from "./parts/end.js";
import { meeting, mine, paper, replies, says, thread, writer } from "./parts/talk.js";

export default { title: "Talking" };
const wide = (html) => `<div class="sb-wide">${html}</div>`;
export const Question = () => wide(thread(says({ title: SAY.ask, status: SAY.status }), replies()));
export const Answer = () => wide(thread(mine(), says({ text: SAY.listening })));
export const End = { name: "End of the page", render: () => end({ him: "./mascot/big-neutral.webp" }) };
export const Writing = () => wide(thread(writer()));
export const Meeting = () => wide(thread(meeting()));
export const Booking = () => wide(thread(meeting({ time: 2, problem: MEET.problem })));
export const Paper = { name: "CV", render: () => wide(thread(paper({ picture: "./work/cv-en.webp" }))) };
export const Credit = { name: "Credit on other sites", render: () => `<div class="sb-wide"><manguito-credit lang="es"></manguito-credit></div>` };
