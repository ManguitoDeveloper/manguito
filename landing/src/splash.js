// The sound of the first screen. This is the first thing in the page, before the fonts, so it is decoded before anything moves, and the film waits for it.
// A browser may refuse sound until the visitor touches the page. Then the first touch or key turns it on where the film is, and only the next one skips the film.
window.__splashSound = (() => {
  const LATEST = 1200, WAKE = 400, LANDED = 7.3, OFF = 0.06, TOUCHES = ["pointerdown", "pointerup", "click", "keydown"]; // LATEST: ms the film waits for its sound at most. WAKE: ms it waits for the speakers. LANDED: when the film is over. OFF: how far the sound may be from the film, in seconds
  const audio = document.head.appendChild(Object.assign(new Audio(), { id: "sp-audio", preload: "auto", src: "<!--SOUND-->" }));
  try { audio.muted = localStorage.getItem("sound") === "off"; } catch {}
  const loaded = new Promise((done) => { if (audio.readyState > 3) done(); for (const name of ["canplaythrough", "error"]) audio.addEventListener(name, done, { once: true }); });
  const looking = new Promise((done) => { const look = () => { if (!document.hidden) { document.removeEventListener("visibilitychange", look); done(); } }; document.addEventListener("visibilitychange", look); look(); }); // opened in a tab behind, it waits for you
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  let at = () => 0, over = false, refused = false, asking = false;
  const listen = (on) => { for (const name of TOUCHES) window[on ? "addEventListener" : "removeEventListener"](name, touched, true); };
  const meet = () => { if (Math.abs(audio.currentTime - at()) > OFF) audio.currentTime = at(); }; // only when it has to: moving it throws away what is decoded
  const play = async () => {
    if (over || asking || audio.muted || at() > LANDED) return; asking = true; meet();
    try { await audio.play(); refused = false; listen(false); if (over) audio.pause(); else meet(); } catch { if (!refused) { refused = true; listen(true); } }
    asking = false;
  };
  const touched = (e) => { if (e.key !== "Escape" && !e.target.closest?.("a, button")) play(); };
  audio.load();
  return {
    /** Starts the sound and then the film, once someone is looking. from: where to begin. time: where the film is from then on. go: starts the film, at the second the sound is at. */
    async start(from, time, go) {
      await looking; await Promise.race([loaded, pause(LATEST)]); at = () => from; await Promise.race([play(), pause(WAKE)]);
      for (const t0 = performance.now(); !over && !refused && !audio.muted && audio.currentTime <= from && performance.now() - t0 < WAKE; ) await pause(4); // the speakers need a moment to wake up
      at = time; go(over || refused ? from : Math.max(from, audio.currentTime));
    },
    stop() { over = true; listen(false); audio.pause(); },
    get on() { return !audio.muted; },
    /** Turns the sound on or off and remembers it. On again in the middle of the film, it goes on where the film is. */
    turn(on) { audio.muted = !on; try { localStorage.setItem("sound", on ? "on" : "off"); } catch {} if (on) play(); },
    /** The browser is still waiting for a touch to let it sound. */
    get waiting() { return refused && !over && at() < LANDED; },
  };
})();
