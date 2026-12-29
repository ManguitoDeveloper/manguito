import { LIMITS, reach, readJson } from "./outside.js";

const DAYS = 28;
const UNSURE = [408, 502, 504, 520, 524];
const day = (time) => new Date(time).toISOString().slice(0, 10);

const startsIn = (data) => {
  const starts = Object.values(data).flat().map((slot) => Date.parse(slot?.start));
  if (starts.some(Number.isNaN)) return null;
  return starts.filter((time) => time > Date.now()).sort((a, b) => a - b).map((time) => new Date(time).toISOString());
};

export async function freeTimes(env) {
  const query = new URLSearchParams({ eventTypeSlug: env.CAL_EVENT, username: env.CAL_USER, start: day(Date.now()), end: day(Date.now() + DAYS * 864e5), timeZone: "UTC" });
  const response = await reach(`${env.CAL_URL}/v2/slots?${query}`, { headers: { "cal-api-version": "2024-09-04" } }, LIMITS.slots);
  if (!response) return { error: "silent" };
  if (!response.ok) return { error: response.status === 429 ? "busy" : "refused" };
  const data = (await readJson(response))?.data;
  const times = data && typeof data === "object" ? startsIn(data) : null;
  return times ? { times } : { error: "refused" };
}

export async function makeBooking(env, { start, name, email, zone, lang, notes }) {
  const response = await reach(`${env.CAL_URL}/v2/bookings`, {
    method: "POST",
    headers: { "cal-api-version": "2026-02-25", "content-type": "application/json" },
    body: JSON.stringify({ start, eventTypeSlug: env.CAL_EVENT, username: env.CAL_USER, attendee: { name, email, timeZone: zone, language: lang }, bookingFieldsResponses: { notes } }),
  }, LIMITS.booking);
  if (!response) return { error: "silent" };
  await response.body?.cancel().catch(() => {});
  if (response.ok) return {};
  if (response.status === 409) return { error: "taken" };
  if (response.status === 429) return { error: "busy" };
  return { error: UNSURE.includes(response.status) ? "silent" : "refused" };
}
