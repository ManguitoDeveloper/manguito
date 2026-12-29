import { bar, doors, link, nav } from "./parts/move.js";

export default { title: "Moving around" };
export const Link = () => `<div class="sb-row">${link()}${link({ text: "Open it", sign: "web" })}${link({ sign: "github" })}${link({ text: "LinkedIn", out: true })}</div>`;
export const Nav = { render: nav, args: { current: 0 }, argTypes: { current: { control: { type: "range", min: 0, max: 2 } } } };
export const Bar = { name: "Top of the page", render: bar, args: { current: 0 }, argTypes: { current: { control: { type: "range", min: 0, max: 2 } } } };
export const Doors = () => `<div class="mg-hall sb-hall">${doors()}</div>`;
export const DoorOpen = { name: "Door, pointer on it", render: () => `<div class="mg-hall sb-hall">${doors({ show: 0 })}</div>` };
