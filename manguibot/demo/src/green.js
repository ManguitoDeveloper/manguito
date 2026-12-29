export const TRADES = { explores: "Explores", researches: "Researches", plans: "Plans", explains: "Explains", keeps: "Takes notes", designs: "Designs", builds: "Builds", stores: "Stores", reviews: "Reviews", guards: "Guards", tests: "Tests", launches: "Launches" };

const named = (...names) => (o) => names.includes(o.name), first = (o) => o.children[0]?.geometry?.type;
const JOBS = {
  explores: { stop: "scout", who: 0, seconds: 5, keep: (o) => o.name === "torch" || Boolean(o.material?.uniforms?.uOn), frame: [1.45, 1.2], lift: 0.22, lean: -0.22 },
  researches: { stop: "scout", who: 1, seconds: 4.6, keep: named("book"), frame: [0.95, 1.1], lift: 0.27, az: 30 },
  plans: { stop: "draw", who: 0, seconds: 5, keep: (o) => o.name === "board" || o.name === "pencil" || first(o) === "PlaneGeometry", frame: [2.3, 2.15], lift: 0.2, lean: -0.55, at: [0.3, 1.05, -0.35] },
  explains: { stop: "stamp", who: 0, seconds: 3.6, keep: named("clipboard"), frame: [0.8, 0.85], lift: 0.22 },
  keeps: { stop: "notes", who: 0, seconds: 5.2, keep: (o) => o.name === "pencil" || Boolean(o.getObjectByName("ledger")), frame: [2.1, 2.25], lift: -0.12, lean: 0.45 },
  designs: { stop: "shop", who: 1, seconds: 4.4, keep: named("roller"), shapes: ["phone"], tray: true, frame: [1.95, 1.4], lift: 0.2, lean: -0.3 },
  builds: { stop: "shop", who: 0, seconds: 7.6, keep: named("drill"), shapes: ["phone"], tray: true, frame: [1.45, 1.25], lift: 0.2, lean: 0.3 },
  stores: { stop: "shop", who: 2, seconds: 7.4, keep: (o) => o.name === "plug" || o.name === "socket" || o.geometry?.type === "TubeGeometry" || o.geometry?.type === "SphereGeometry", shapes: ["phone"], tray: true, frame: [2.1, 1.85], lift: 0.25, lean: 0 },
  reviews: { stop: "review", who: 0, seconds: 5, keep: named("magnifier"), shapes: ["phone"], tray: true, frame: [1.35, 1.2], lift: 0.22, lean: 0.25 },
  guards: { stop: "review", who: 1, seconds: 5, keep: (o) => o.name !== "review" && o.name !== "magnifier", shapes: ["phone"], tray: true, frame: [1.7, 1.85], lift: -0.04, lean: -0.35, az: 25 },
  tests: { stop: "review", who: 2, seconds: 4.4, keep: () => false, shapes: ["tablet"], tray: true, frame: [1.35, 1.1], lift: 0.22, lean: -0.25 },
  launches: { stop: "out", who: 1, seconds: 8, keep: named("paddle"), frame: [1.1, 1], lift: 0.27 },
};
const FACES = { open: "His working face", wide: "Wide eyes", startle: "Startled", shut: "Eyes shut", glad: "Glad", focus: "Focused", doubt: "In doubt", calm: "Calm" };
const MOVES = {
  hovers: { label: "Hovers", seconds: 4, face: "open" },
  waves: { label: "Waves", seconds: 3, face: "glad", raise: "R" },
  cheers: { label: "Cheers", seconds: 3, face: "glad", cheer: true },
};

export function createSolo({ line, trade }) {
  const own = new Map();
  let world = null;
  const who = () => { if (!own.has(trade())) own.set(trade(), world.green(trade())); return own.get(trade()); };
  const move = (id, { label, seconds, face, raise, cheer }, loop = true) => {
    let g = null;
    return {
      id, label, seconds, loop, frame: { at: [0, 0.34, 0], w: 0.8, h: 0.72 },
      load: async () => { world = await line(); },
      start() { world.clear(); g = who(); g.raise(null); },
      step(dt, t) {
        const up = cheer ? Math.min(1, t * 2.5) * Math.min(1, Math.max(0, seconds - 0.35 - (t % seconds)) * 3) : 0;
        g.at(0, 0.1, 0, 0, 0.5); g.face(face); g.looks(null); g.raise(raise && t % seconds < seconds - 0.5 ? raise : null); g.update(dt, t, up);
      },
      end() { g.raise(null); g.hide(); },
      passes: () => [world.scene],
    };
  };
  const job = {
    id: "works", label: "His own job", loop: true,
    get seconds() { return JOBS[trade()].seconds; },
    get frame() { const { frame: [w, h] } = JOBS[trade()]; return { at: [0, 0.5, 0], w, h, az: JOBS[trade()].az }; },
    async load() { world = await line(); this.row = await world.stop(JOBS[trade()].stop); },
    start() { world.clear(); this.spec = JOBS[trade()]; for (const g of own.values()) g.hide(); },
    step(dt, t) {
      const { stop, who: i, seconds, keep, shapes, tray } = this.spec;
      world.run(stop, t % seconds, t, dt); world.only(this.row, { who: [i], keep, shapes, tray });
    },
    follow(out) { const { who: i, lift, lean = 0, at } = this.spec, p = this.row[2][i].root.position; if (at) out.set(...at); else out.set(p.x + lean, p.y + lift, p.z); return true; },
    end() { world.clear(); },
    passes: () => [world.scene],
  };
  return {
    sections: () => [
      { title: TRADES[trade()], rows: [job, ...Object.entries(MOVES).map(([id, m]) => move(id, m))] },
      { title: "Faces", rows: Object.entries(FACES).map(([id, label]) => move(id, { label, seconds: 3, face: id })) },
    ],
  };
}
