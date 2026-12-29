import { APP, CREW, CURTAIN, HERITAGE, OPENINGS } from "./page.js";
import { opening } from "./parts/open.js";
import { card, jobs, own, rows, tools } from "./parts/show.js";

export default { title: "Showing things" };
const wide = (html) => `<div class="sb-wide">${html}</div>`;
export const CardWithPicture = { name: "Card with a picture", render: (args) => wide(card(args)), args: { ...HERITAGE, picture: "./work/heritage.webp" } };
export const CardWithNumber = { name: "Card without a picture", render: (args) => wide(card(args)), args: CURTAIN };
export const Rows = () => wide(rows());
export const Own = { name: "About Daniel", render: () => wide(own()) };
export const CardWithStores = { name: "Card of an app", render: (args) => wide(card(args)), args: { ...APP, picture: "./work/crediscore.svg" } };
export const Opening = { name: "First screen", render: (args) => opening(args), args: { ...OPENINGS[0], him: "./mascot/big-wave.webp" } };
export const Jobs = () => wide(jobs());
export const Manguitos = () => `<div class="sb-crew">${CREW.map(([name, job]) => `<figure><img src="./crew/${name}.webp" alt=""><figcaption>${job}<code>${name}.webp</code></figcaption></figure>`).join("")}</div>`;
export const Tools = { render: (args) => wide(tools(args)), args: { now: "Expo" } };
