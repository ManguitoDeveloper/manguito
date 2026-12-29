export const COLORS = {
  mango: { name: "Mango", hex: "#F56F0B", job: "The main colour" }, lime: { name: "Lime", hex: "#8EDB5C", job: "Big friendly backgrounds" },
  screen: { name: "Screen", hex: "#1A1B26", job: "Dark pages, in Tokyo Night" }, paper: { name: "Paper", hex: "#FBFBF9", job: "Light pages" },
  sun: { name: "Sun", hex: "#FFE22E", job: "Top of the D" }, amber: { name: "Amber", hex: "#FFA216", job: "Middle of the D" }, ember: { name: "Ember", hex: "#DD5207", job: "Foot of the D" },
  leaf: { name: "Leaf", hex: "#7CCB30", job: "Leaf, light side" }, stem: { name: "Stem", hex: "#4F9A1B", job: "Leaf, dark side" }, cream: { name: "Cream", hex: "#FFFBE8", job: "Cards on Lime" }, palm: { name: "Palm", hex: "#0B6B45", job: "Footers on Lime" }, led: { name: "Blue", hex: "#7AA2F7", job: "Titles and footers on Screen" },
  ink: { name: "Ink", hex: "#18181B", job: "Text on light" }, grey: { name: "Grey", hex: "#555555", job: "The \"ev\" in the logo" }, forest: { name: "Forest", hex: "#053A26", job: "Text on Lime" }, bark: { name: "Bark", hex: "#1D0B00", job: "Text on Mango" },
  moon: { name: "Moon", hex: "#C0CAF5", job: "Text and buttons on Screen" },
};
/** Tokyo Night by Folke Lemaitre, "night" and "storm": what each colour does on Screen. */
export const NIGHT = [["Text", "#C0CAF5"], ["Names", "#7AA2F7"], ["Keywords", "#BB9AF7"], ["Strings", "#9ECE6A"], ["Numbers", "#FF9E64"], ["Kinds", "#7DCFFF"], ["Cards", "#24283B"]];
const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const rgb = (hex) => parts(hex).join(" ");
const light = (hex) => { const [r, g, b] = parts(hex).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** WCAG contrast between two colours, 1 to 21. */
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
