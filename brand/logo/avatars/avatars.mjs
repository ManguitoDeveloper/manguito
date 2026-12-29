// Every avatar, on a board of 1000 x 1000. The D stands big, cut by the edge at the right and at the bottom.
import { COLORS } from "../../../brandbook/src/colors.mjs";

const { ink, paper, lime, screen } = Object.fromEntries(Object.entries(COLORS).map(([key, { hex }]) => [key, hex]));
/** d: [x, y, scale] of the logo's own 1000 x 1000. */
export const LOGO = [
  { name: "d-square", title: "Avatar", back: "#FFFFFF", d: [-63.5, -80.8, 1.439] },
  { name: "d-circle", title: "AvatarCircle", round: true, back: ink, d: [183.8, 50.5, 1.098] },
];
/** pose: [state, seconds into it]. see: [left, top, size] of the part of the photo that shows, in parts of its width. */
export const BOT = [
  { name: "bot-square", title: "Manguibot", back: "#FFFFFF", pose: ["neutral", 0.9], see: [0.125, 0.134, 0.56] },
  { name: "bot-circle", title: "ManguibotCircle", round: true, back: ink, pose: ["neutral", 0.9], see: [0.075, 0.07, 0.68] },
  { name: "bot-giggle", title: "ManguibotGiggle", round: true, back: lime, pose: ["giggle", 1], see: [0.145, 0.07, 0.7] },
  { name: "bot-wink", title: "ManguibotWink", round: true, back: screen, pose: ["wink", 0.6], see: [0.17, 0.06, 0.74] },
  { name: "bot-love", title: "ManguibotLove", round: true, back: paper, pose: ["love", 1.6], see: [0.155, 0.02, 0.7] },
];
