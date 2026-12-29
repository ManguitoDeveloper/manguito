import { SAY } from "./page.js";
import { moment, note } from "./parts/answer.js";
import { button } from "./parts/button.js";

export default { title: "Answers" };
export const Good = { render: note, args: { kind: "good", text: SAY.got }, argTypes: { kind: { control: "inline-radio", options: ["good", "bad", "careful", "info"] } } };
export const Bad = { render: note, args: { kind: "bad", text: SAY.lost } };
export const Careful = { render: note, args: { kind: "careful", text: SAY.deaf } };
export const Info = { render: note, args: { kind: "info", text: SAY.half } };
export const Done = () => moment({ picture: "./mascot/success.webp", title: "Got it.", text: "I'll read it and write back.", action: button({ text: SAY.again, kind: "line" }) });
export const Lost = { name: "A page that isn't there", render: () => moment({ picture: "./mascot/curious.webp", title: "You've wandered off a bit.", text: "Come on, I'll walk you back.", action: button({ text: SAY.home, icon: "arrow-left" }) }) };
export const Offline = () => moment({ picture: "./mascot/error.webp", title: "I lost the connection.", text: "I'll keep trying." });
export const Waiting = () => moment({ picture: "./mascot/thinking.webp", title: SAY.calendar });
