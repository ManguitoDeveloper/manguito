export const HSTS = "max-age=31536000";
const STATUS = { field: 400, forbidden: 403, taken: 409, big: 413, busy: 429, refused: 502, silent: 504 };

export const json = (body, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store", "x-content-type-options": "nosniff", "strict-transport-security": HSTS } });
export const fail = (error, field) => json(field ? { error, field } : { error }, STATUS[error]);
