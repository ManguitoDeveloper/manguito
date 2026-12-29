const TOP = 56, D_SPAN = 718, D_SINK = 66;
let words = 0, foot = 0; // the hero is hidden while he is away, so its last height is kept
/** On phones the letter takes the room the words leave above them. VIEW_H is how many hero units fill the window, y how far up it floats. */
export const nest = (w = innerWidth, h = innerHeight) => {
  words = document.querySelector("#sp-hero").offsetHeight || words || h * 0.5; foot = document.querySelector(".dock").offsetHeight || foot;
  const free = Math.max(120, h - words - foot - 38 - TOP);
  const VIEW_H = Math.max(1350, 1026 / (w / h), (D_SPAN * h) / (free * 0.94));
  return { VIEW_H, y: 0.5 - (TOP + free / 2) / h + D_SINK / VIEW_H };
};
