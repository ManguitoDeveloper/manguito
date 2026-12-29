import { freeTimes, makeBooking } from "./cal.js";
import { readFields } from "./fields.js";
import { fail, json } from "./reply.js";
import { forgetTimes } from "./times.js";
import { checkVisitor } from "./turnstile.js";

const MAX_BYTES = 8 * 1024;

const readLimited = async (request) => {
  const chunks = [];
  let size = 0;
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > MAX_BYTES) return null;
    chunks.push(chunk);
  }
  return new Blob(chunks).text();
};

const parse = (raw) => {
  try {
    const value = JSON.parse(raw);
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
};

const notesFrom = ({ how, phone, page, note }) => [how === "phone" ? `Phone: ${phone}` : null, `Page: ${page}`, note ? `\n${note}` : null].filter(Boolean).join("\n");

export async function book(request, env) {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return fail("field");
  if (request.headers.get("origin") !== new URL(request.url).origin) return fail("forbidden");

  const raw = await readLimited(request).catch(() => "");
  if (raw === null) return fail("big");
  const body = parse(raw);
  if (!body) return fail("field");
  const { values, field } = readFields(body);
  if (field) return fail("field", field);

  const visitor = await checkVisitor(env, values.token, request.headers.get("cf-connecting-ip"));
  if (visitor.error) return fail(visitor.error);

  const free = await freeTimes(env);
  if (free.error) return fail(free.error === "busy" ? "busy" : "refused");
  const start = new Date(values.start).toISOString();
  if (!free.times.includes(start)) {
    await forgetTimes(request, env);
    return fail("taken");
  }

  const booked = await makeBooking(env, { ...values, start, notes: notesFrom(values) });
  if (booked.error !== "refused" && booked.error !== "busy") await forgetTimes(request, env);
  return booked.error ? fail(booked.error) : json({ ok: true }, 201);
}
