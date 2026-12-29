import { book } from "./book.js";
import { HSTS } from "./reply.js";
import { times } from "./times.js";

const ROUTES = { "GET /api/times": times, "POST /api/book": book };

export default {
  fetch(request, env) {
    const route = ROUTES[`${request.method} ${new URL(request.url).pathname}`];
    return route ? route(request, env) : new Response(null, { status: 404, headers: { "strict-transport-security": HSTS } });
  },
};
