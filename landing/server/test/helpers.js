import { createFake } from "../fake.js";
import worker from "../worker.js";

export const ORIGIN = "http://page.example.com";
const FAKE = "http://fake.example.com";

export function setUp(t, { env: extra = {}, answers = {} } = {}) {
  const fake = createFake({ hostname: "page.example.com" });
  const sent = [];
  const env = { CAL_URL: FAKE, CAL_USER: "host", CAL_EVENT: "30min", TURNSTILE_URL: `${FAKE}/siteverify`, TURNSTILE_HOSTNAME: "page.example.com", TURNSTILE_SECRET: "fake", TIMES_CACHE_SECONDS: "0", ...extra };

  t.mock.method(globalThis, "fetch", async (url, init) => {
    const request = new Request(url, init);
    const { pathname } = new URL(request.url);
    sent.push({ pathname, url: new URL(request.url), headers: request.headers, limited: init.signal instanceof AbortSignal, body: init.body && String(init.body) });
    return answers[pathname] ? answers[pathname](request) : fake.handle(request);
  });

  const call = (path, init) => worker.fetch(new Request(`${ORIGIN}${path}`, init), env);
  const times = async () => (await call("/api/times")).json();
  const post = (body, headers = {}) => call("/api/book", { method: "POST", headers: { "content-type": "application/json", origin: ORIGIN, ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });
  const booking = async (changes = {}) => ({ page: "idea", start: (await times())[0], how: "video", name: "Ana Example", email: "ana@example.com", note: "About a small app", zone: "America/Caracas", lang: "es", token: "pass", ...changes });

  return { fake, sent, call, times, post, booking };
}

export const timesOut = () => Promise.reject(new DOMException("slow", "TimeoutError"));
export const status = (code, body = { status: "error", error: { message: "secret words from upstream" } }) => () => Response.json(body, { status: code });
