import { TRADES } from "./green.js";

const PLACE = { wide: { x: -1.42, y: -0.06, z: 0.45, tall: 0.88, turn: 0.3 }, slim: { x: -0.86, y: 0.03, z: 0.95, tall: 0.74, turn: 0.32 } };

export function createCrowd({ line, bot, narrow }) {
  let world = null;
  const names = Object.keys(TRADES);
  const together = () => {
    let crew = null;
    return {
      id: "twelve", label: "All twelve together", seconds: 9, loop: true,
      get frame() { return narrow() ? { at: [0, 0.92, 0], w: 2.6, h: 2.7 } : { at: [0, 0.66, 0], w: 5, h: 1.7 }; },
      load: async () => { world = await line(); crew ??= names.map((n) => world.green(n)); },
      start() { world.clear(); },
      step(dt, t) {
        const s = t % 9, cheer = Math.min(1, Math.max(0, (s - 5.6) * 3)) * Math.min(1, Math.max(0, (8.4 - s) * 3)), per = narrow() ? 3 : 6;
        crew.forEach((g, i) => {
          const row = Math.floor(i / per), col = i % per - (per - 1) / 2, back = 12 / per - 1 - row;
          g.at(col * 0.76 + (narrow() ? 0 : (row ? -0.07 : 0.07)), 0.08 + back * (narrow() ? 0.55 : 0.66), -0.34 * back, -0.12 * col / per, 0.5);
          g.face(cheer > 0.3 ? "glad" : "open"); g.looks(undefined); g.update(dt, t, cheer);
        });
      },
      end() { for (const g of crew) g.hide(); },
      passes: () => [world.scene],
    };
  };
  const last = () => {
    let row = null, foreman = null;
    return {
      id: "party", label: "The last stop celebrates", seconds: 9.2,
      get frame() { return narrow() ? { at: [0.02, 1, 0.2], w: 3.45, h: 2.6 } : { at: [0.05, 1, 0], w: 4.9, h: 2.5, lift: 0.08 }; },
      load: async () => { world = await line(); row = await world.stop("end"); foreman = await bot.boss(); },
      start() { world.clear(); foreman.begin("end", 0, false); },
      step(dt, t) {
        const slim = narrow(); world.run("end", t, t, dt, slim); world.all(row);
        foreman.update(dt, t, 0, slim ? PLACE.slim : PLACE.wide, t); bot.shade();
      },
      end() { bot.rested(foreman); world.clear(); },
      passes: () => [world.scene, bot.scene],
      stays: true,
    };
  };
  const call = { ...bot.calls, note: `${bot.calls.seconds.toFixed(1)} s loop` }, party = last(), all = together();
  return { sections: [{ title: "The crowd", rows: [call, all, party] }] };
}
