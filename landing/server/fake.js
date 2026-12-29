export const MODES = ["ok", "taken", "silent", "down", "refused", "busy"];

const HOURS = Array.from({ length: 16 }, (_, i) => 13 + i / 2);

const slots = () => {
  const list = [];
  const date = new Date();
  for (let n = 0; n < 28; n++) {
    date.setUTCDate(date.getUTCDate() + 1);
    if (date.getUTCDay() % 6 === 0) continue;
    for (const hour of HOURS) list.push(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), Math.floor(hour), (hour % 1) * 60)).toISOString());
  }
  return list;
};

const TOKENS = { bad: { success: false }, wronghost: { hostname: "elsewhere.example.com" }, wrongaction: { action: "other" } };
const answer = (body, status = 200) => Response.json(body, { status });
const hang = (signal) => new Promise((_, reject) => signal?.addEventListener("abort", () => reject(signal.reason)));

export function createFake({ hostname = "localhost" } = {}) {
  const state = { mode: "ok", taken: new Set(), calls: [] };

  const free = () => answer({ status: "success", data: Object.groupBy(slots().filter((start) => !state.taken.has(start)).map((start) => ({ start })), (slot) => slot.start.slice(0, 10)) });

  const booking = async (request) => {
    const { start } = await request.json();
    if (state.mode === "silent") return hang(request.signal);
    if (state.mode === "refused") return answer({ status: "error" }, 400);
    const already = state.taken.has(start);
    state.taken.add(start);
    if (already || state.mode === "taken") return answer({ status: "error" }, 409);
    return answer({ status: "success", data: { uid: "fake", start } }, 201);
  };

  const siteverify = async (request) => {
    const form = new URLSearchParams(await request.text());
    return answer({ success: Boolean(form.get("secret")), hostname, action: "book", ...TOKENS[form.get("response")] });
  };

  const control = (url) => {
    const mode = url.searchParams.get("set");
    if (mode !== null && !MODES.includes(mode)) return answer({ modes: MODES }, 400);
    if (mode !== null) Object.assign(state, { mode, taken: mode === "ok" ? new Set() : state.taken });
    return answer({ mode: state.mode, modes: MODES });
  };

  const handle = async (request) => {
    const url = new URL(request.url);
    if (url.pathname === "/_mode") return control(url);
    state.calls.push(url.pathname);
    if (url.pathname === "/siteverify") return siteverify(request);
    if (state.mode === "down") return answer({ status: "error" }, 500);
    if (state.mode === "busy") return answer({ status: "error" }, 429);
    if (url.pathname === "/v2/slots") return free();
    if (url.pathname === "/v2/bookings") return booking(request);
    return answer({ status: "error" }, 404);
  };

  return { state, handle };
}
