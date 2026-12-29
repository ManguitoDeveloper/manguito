import assert from "node:assert/strict";
import { test } from "node:test";
import { LIMITS } from "../outside.js";
import { setUp, status, timesOut } from "./helpers.js";

const expect = async (response, code, body) => {
  assert.equal(response.status, code);
  assert.deepEqual(await response.json(), body);
};

test("books a video call with the page on top of the note", async (t) => {
  const { sent, post, booking } = setUp(t);
  const wanted = await booking();
  await expect(await post(wanted), 201, { ok: true });
  const made = sent.at(-1);
  assert.equal(made.headers.get("cal-api-version"), "2026-02-25");
  assert.deepEqual(JSON.parse(made.body), { start: wanted.start, eventTypeSlug: "30min", username: "host", attendee: { name: "Ana Example", email: "ana@example.com", timeZone: "America/Caracas", language: "es" }, bookingFieldsResponses: { notes: "Page: idea\n\nAbout a small app" } });
  assert.ok(sent.every((call) => call.limited));
});

test("puts the phone on top of the note", async (t) => {
  const { sent, post, booking } = setUp(t);
  await expect(await post(await booking({ how: "phone", phone: "+1 (555) 010-0199", note: undefined })), 201, { ok: true });
  assert.equal(JSON.parse(sent.at(-1).body).bookingFieldsResponses.notes, "Phone: +1 (555) 010-0199\nPage: idea");
});

const BAD = [
  ["page", "other"], ["page", undefined],
  ["start", "tomorrow"], ["start", "2027-13-40T10:00:00Z"],
  ["how", "fax"],
  ["name", "  "], ["name", "a".repeat(81)], ["name", "Ana\nExample"], ["name", 7],
  ["name", "see https://example.com"], ["name", "www.example.com"], ["name", "Ana\u200bExample"], ["name", "Ana\u202eelpmaxE"], ["name", "Ana\u2028Example"], ["name", "\u3164"],
  ["email", "ana"], ["email", "ana@example.com,bo@example.com"], ["email", `${"a".repeat(250)}@example.com`],
  ["phone", undefined, { how: "phone" }], ["phone", "123456", { how: "phone" }], ["phone", "1".repeat(16), { how: "phone" }], ["phone", "call 5550100199", { how: "phone" }],
  ["note", "a".repeat(501)], ["note", ["x"]],
  ["zone", "Mars/Base"], ["zone", "+01:00"], ["zone", ""],
  ["lang", "fr"],
  ["token", ""], ["token", "a".repeat(2049)],
];

test("names the bad field and calls nobody", async (t) => {
  const { sent, post, booking } = setUp(t);
  const good = await booking();
  sent.length = 0;
  for (const [field, value, more] of BAD) await expect(await post({ ...good, ...more, [field]: value }), 400, { error: "field", field });
  assert.equal(sent.length, 0);
});

const REFUSED_AT_THE_DOOR = [
  ["another origin", { origin: "http://evil.example.com" }, {}, 403, "forbidden"],
  ["no origin", { origin: "" }, {}, 403, "forbidden"],
  ["not JSON type", { "content-type": "text/plain" }, {}, 400, "field"],
  ["broken JSON", {}, "{", 400, "field"],
  ["a list", {}, "[]", 400, "field"],
  ["too big", {}, { note: "a".repeat(9000) }, 413, "big"],
  ["too big with a small claimed length", { "content-length": "10" }, { note: "é".repeat(5000) }, 413, "big"],
];

test("stops at the door", async (t) => {
  const { sent, post } = setUp(t);
  for (const [label, headers, body, code, error] of REFUSED_AT_THE_DOOR) {
    const response = await post(body, headers);
    assert.equal(response.status, code, label);
    assert.deepEqual(await response.json(), { error }, label);
  }
  assert.equal(sent.length, 0);
});

test("refuses a failed or misplaced Turnstile token before asking Cal.com", async (t) => {
  const { sent, post, booking } = setUp(t);
  const good = await booking();
  for (const token of ["bad", "wronghost", "wrongaction"]) {
    sent.length = 0;
    await expect(await post({ ...good, token }), 403, { error: "forbidden" });
    assert.deepEqual(sent.map((call) => call.pathname), ["/siteverify"]);
  }
});

for (const missing of ["TURNSTILE_SECRET", "TURNSTILE_HOSTNAME"]) {
  test(`lets nobody in without ${missing}`, async (t) => {
    const { post, booking } = setUp(t, { env: { [missing]: "" } });
    await expect(await post(await booking()), 502, { error: "refused" });
  });
}

test("says taken for an hour that is not offered and books nothing", async (t) => {
  const { sent, post, booking } = setUp(t);
  await expect(await post(await booking({ start: "2020-01-01T10:00:00Z" })), 409, { error: "taken" });
  assert.ok(!sent.some((call) => call.pathname === "/v2/bookings"));
});

test("does not offer a booked hour again", async (t) => {
  const { post, booking, times } = setUp(t);
  const wanted = await booking();
  await post(wanted);
  assert.ok(!(await times()).includes(wanted.start));
  await expect(await post(wanted), 409, { error: "taken" });
});

const UPSTREAM = [
  ["/v2/bookings", status(409), 409, "taken"],
  ["/v2/bookings", status(429), 429, "busy"],
  ["/v2/bookings", status(400), 502, "refused"],
  ["/v2/bookings", status(500), 502, "refused"],
  ["/v2/bookings", status(502), 504, "silent"],
  ["/v2/bookings", status(504), 504, "silent"],
  ["/v2/bookings", status(520), 504, "silent"],
  ["/v2/bookings", timesOut, 504, "silent"],
  ["/v2/slots", status(429), 429, "busy"],
  ["/v2/slots", status(500), 502, "refused"],
  ["/v2/slots", timesOut, 502, "refused"],
  ["/siteverify", status(500), 502, "refused"],
  ["/siteverify", timesOut, 502, "refused"],
];

test("answers with its own short code when an outside call fails, and never retries", async (t) => {
  const answers = {};
  const { sent, post, booking } = setUp(t, { answers });
  const good = await booking();
  for (const [path, fails, code, error] of UPSTREAM) {
    for (const key of Object.keys(answers)) delete answers[key];
    answers[path] = fails;
    sent.length = 0;
    await expect(await post(good), code, { error });
    assert.equal(sent.filter((call) => call.pathname === path).length, 1);
  }
});

test("keeps the outside limits under the page's 20 seconds", () => {
  assert.ok(Object.values(LIMITS).reduce((sum, limit) => sum + limit) < 20000);
});

test("writes nothing to the logs", async (t) => {
  const written = ["log", "info", "warn", "error", "debug"].map((name) => t.mock.method(console, name, () => {}));
  const answers = {};
  const { post, booking } = setUp(t, { answers });
  const good = await booking();
  await post(good);
  await post({ ...good, email: "bad" });
  answers["/v2/bookings"] = timesOut;
  await post(await booking());
  assert.equal(written.reduce((sum, spy) => sum + spy.mock.callCount(), 0), 0);
});
