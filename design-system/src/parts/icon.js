import { GROUPS, ICONS } from "../../../brand/icons/manguito-icons.js";

export { GROUPS, ICONS };
export const icon = (name) => `<svg class="mg-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICONS[name]}"/></svg>`;
