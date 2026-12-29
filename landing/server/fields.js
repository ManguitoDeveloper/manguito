const PAGES = ["idea", "team", "hiring"];
const WAYS = ["video", "phone"];
const LANGS = ["en", "es"];
const START = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d{1,3})?)?Z$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[\d\s+().-]{7,30}$/;
const CONTROL = /\p{Cc}/u;
const UNSEEN = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}]|:\/\/|www\./iu;

const text = (value) => (typeof value === "string" ? value.trim() : "");
const line = (value, max) => value.length > 0 && value.length <= max && !CONTROL.test(value);

const isZone = (zone) => {
  if (!/^[A-Za-z]/.test(zone)) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
};

const isPhone = (phone) => {
  const digits = phone.replace(/\D/g, "").length;
  return PHONE.test(phone) && !CONTROL.test(phone) && digits >= 7 && digits <= 15;
};

const RULES = {
  page: (v) => PAGES.includes(v),
  start: (v) => START.test(v) && !Number.isNaN(Date.parse(v)),
  how: (v) => WAYS.includes(v),
  name: (v) => line(v, 80) && !UNSEEN.test(v),
  email: (v) => line(v, 254) && EMAIL.test(v),
  phone: (v, body) => body.how !== "phone" || isPhone(v),
  note: (v, body) => (body.note === undefined || typeof body.note === "string") && v.length <= 500,
  zone: (v) => line(v, 64) && isZone(v),
  lang: (v) => LANGS.includes(v),
  token: (v) => line(v, 2048),
};

export function readFields(body) {
  const values = {};
  for (const [field, valid] of Object.entries(RULES)) {
    values[field] = text(body[field]);
    if (!valid(values[field], body)) return { field };
  }
  return { values };
}
