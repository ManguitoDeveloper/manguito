import { booking, server, turnstileKey, whatsapp, mail } from "./content.js";
/** The small server that receives what is sent from the page (server in content.js). Until there is one, the page only shows what needs it on this computer, to try it. */
export const connected = Boolean(server), rehearsal = !connected && (location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname));
export const bookable = Boolean(booking) && location.protocol !== "file:";
export const send = async (path, body, base = server) => {
  if (!base) throw Object.assign(new Error("No server yet"), { rehearsal }); const form = body instanceof FormData, r = await fetch(base + path, body ? { method: "POST", body: form ? body : JSON.stringify(body), headers: form ? {} : { "content-type": "application/json" }, signal: AbortSignal.timeout(20000) } : { signal: AbortSignal.timeout(8000) });
  if (!r.ok) { const { error: code, field } = await r.json().catch(() => ({})); throw Object.assign(new Error(`${path} ${r.status}`), { status: r.status, code, field }); } return r.json();
};
let script = null;
export const guard = () => (script ??= new Promise((done, fail) => {
  const tag = document.createElement("script"), drop = () => { clearTimeout(late); script = null; tag.remove(); fail(new Error("No Turnstile")); }, late = setTimeout(drop, 10000);
  Object.assign(tag, { src: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit", onerror: drop, onload: () => { if (!window.turnstile) { drop(); return; } clearTimeout(late); done(window.turnstile); } }); document.head.append(tag);
}));
/** A token works once, so every booking asks for a new one. box shows the check only when it needs a touch, and appeared() says so; while it waits for that touch no time runs. back() is where the focus goes when it leaves. signal drops it. */
export const proof = async (box, look, back, { signal, appeared }) => {
  const check = await guard(); let id, late; signal.throwIfAborted();
  try {
    return await new Promise((done, fail) => {
      const no = () => { fail(new Error("Not proven")); return true; }, wait = () => { clearTimeout(late); late = setTimeout(no, 15000); }; wait(); signal.addEventListener("abort", no);
      id = check.render(box, { ...look, sitekey: turnstileKey, action: "book", appearance: "interaction-only", size: "flexible", retry: "never", callback: done, "error-callback": no, "timeout-callback": no, "expired-callback": no, "unsupported-callback": no, "before-interactive-callback": () => { clearTimeout(late); box.classList.add("open"); appeared(); }, "after-interactive-callback": wait });
    });
  } finally { clearTimeout(late); if (box.contains(document.activeElement)) back()?.focus({ preventScroll: true }); if (id !== undefined) check.remove(id); box.classList.remove("open"); }
};
export const chat = (text) => `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`, letter = (subject, text) => `mailto:${mail}?subject=${encodeURIComponent(subject)}${text ? `&body=${encodeURIComponent(text)}` : ""}`;
