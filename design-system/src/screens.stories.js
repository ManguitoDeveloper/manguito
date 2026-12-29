import { talking } from "./screens.js";

export default { title: "Together" };
const him = "./mascot/big-happy.webp";
export const Talking = () => talking({ him });
export const TalkingOnScreen = { name: "Talking, dark", parameters: { ground: "screen" }, render: () => talking({ him }) };
