import { addons } from "storybook/manager-api";
import { create } from "storybook/theming";

addons.setConfig({ theme: create({ base: "light", brandTitle: "Manguito Dev", brandImage: "./logo/dev-color.svg", brandUrl: "./", colorPrimary: "#c94f00", colorSecondary: "#c94f00", appBg: "#f1efea", appContentBg: "#fbfbf9", appBorderColor: "#d8d6d0", appBorderRadius: 12, inputBorderRadius: 12, textColor: "#18181b", barSelectedColor: "#c94f00", barHoverColor: "#c94f00" }) });
