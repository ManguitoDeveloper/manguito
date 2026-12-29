import "../src/fonts.css";
import "../src/tokens.css";
import "../src/parts.css";
import "./preview.css";

const GROUNDS = [["paper", "Paper"], ["lime", "Lime"], ["mango", "Mango"], ["screen", "Screen"]];
export default {
  tags: ["autodocs"],
  globalTypes: { ground: { description: "The background", toolbar: { title: "Ground", icon: "paintbrush", items: GROUNDS.map(([value, title]) => ({ value, title })), dynamicTitle: true } } },
  initialGlobals: { ground: "paper" },
  parameters: { layout: "fullscreen", controls: { expanded: true }, a11y: { test: "error" } },
  decorators: [(story, { globals, parameters }) => `<div class="sb-ground" data-ground="${parameters.ground ?? globals.ground}">${story()}</div>`],
};
