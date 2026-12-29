import { server, whatsapp, mail } from "./content.js";
/** The small server that receives what is sent from the page (server in content.js). Until there is one, the page only shows what needs it on this computer, to try it. */
export const connected = Boolean(server), rehearsal = !connected && (location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname));
export const send = async (path, body) => {
  if (!connected) throw Object.assign(new Error("No server yet"), { rehearsal }); const form = body instanceof FormData, r = await fetch(server + path, body ? { method: "POST", body: form ? body : JSON.stringify(body), headers: form ? {} : { "content-type": "application/json" }, signal: AbortSignal.timeout(20000) } : { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`${path} ${r.status}`); return r.json();
};
export const chat = (text) => `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`, letter = (subject, text) => `mailto:${mail}?subject=${encodeURIComponent(subject)}${text ? `&body=${encodeURIComponent(text)}` : ""}`;
