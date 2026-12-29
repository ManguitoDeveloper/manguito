import assert from "node:assert/strict";
import { test } from "node:test";
import { setUp, status, timesOut } from "./helpers.js";

const slot = (start) => ({ start });

test("turns Cal.com's days into one sorted list of UTC times still to come", async (t) => {
  const data = { "2099-01-02": [slot("2099-01-02T13:00:00.000Z")], "2099-01-01": [slot("2099-01-01T09:30:00.000-04:00")], "2020-01-01": [slot("2020-01-01T10:00:00.000Z")] };
  const { sent, times } = setUp(t, { answers: { "/v2/slots": status(200, { status: "success", data }) } });
  assert.deepEqual(await times(), ["2099-01-01T13:30:00.000Z", "2099-01-02T13:00:00.000Z"]);
  const [asked] = sent;
  assert.equal(asked.headers.get("cal-api-version"), "2024-09-04");
  assert.equal(Date.parse(asked.url.searchParams.get("end")) - Date.parse(asked.url.searchParams.get("start")), 28 * 864e5);
});

const ANSWERS = [
  ["nothing free", status(200, { status: "success", data: {} }), 200, []],
  ["busy", status(429), 429, { error: "busy" }],
  ["broken", status(500), 502, { error: "refused" }],
  ["odd shape", status(200, { status: "success" }), 502, { error: "refused" }],
  ["odd slot", status(200, { data: { "2099-01-01": [{}] } }), 502, { error: "refused" }],
  ["no answer", timesOut, 504, { error: "silent" }],
];

for (const [label, answer, code, body] of ANSWERS) {
  test(`times: ${label}`, async (t) => {
    const { call } = setUp(t, { answers: { "/v2/slots": answer } });
    const response = await call("/api/times");
    assert.equal(response.status, code);
    assert.deepEqual(await response.json(), body);
  });
}

test("keeps the list at the edge and drops it after a booking", async (t) => {
  const kept = new Map();
  globalThis.caches = { default: { match: async (key) => kept.get(key)?.clone(), put: async (key, response) => void kept.set(key, response), delete: async (key) => kept.delete(key) } };
  t.after(() => delete globalThis.caches);
  const { sent, times, post, booking } = setUp(t, { env: { TIMES_CACHE_SECONDS: "45" } });
  const wanted = await booking();
  await times();
  assert.equal(sent.length, 1);
  await post(wanted);
  assert.equal(kept.size, 0);
  assert.ok(!(await times()).includes(wanted.start));
});

test("has no other routes", async (t) => {
  const { call } = setUp(t);
  for (const [method, path] of [["GET", "/api/book"], ["POST", "/api/times"], ["GET", "/api/other"], ["GET", "/server/worker.js"]]) {
    assert.equal((await call(path, { method })).status, 404);
  }
});

test("tells the browser to stay on https", async (t) => {
  const { call } = setUp(t);
  for (const path of ["/api/times", "/api/other"]) assert.equal((await call(path)).headers.get("strict-transport-security"), "max-age=31536000");
});
