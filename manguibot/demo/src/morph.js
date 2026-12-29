import { createLogoLetter } from "logo-letter";
import { createStage } from "../../source/morph/stage.js";
import { createTwin } from "../../source/morph/twin.js";

export function createMorph({ canvas, film, reacts }) {
  let stage = null, twin = null, made = null;
  const view = (camera) => {
    const w = canvas.clientWidth, h = canvas.clientHeight, renderer = stage?.parts.renderer;
    if (!w) return;
    if (renderer && (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio()))) renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.position.set(0, 0.6, 3.9 / Math.min(1, camera.aspect * 1.05)); camera.lookAt(0, 0.56, 0); camera.updateProjectionMatrix();
  };
  const make = async () => {
    stage = await createStage({ canvas, film, frame: (camera) => { view(camera); twin?.before(); }, onStep: () => twin?.draw() });
    twin = createTwin(stage, createLogoLetter(stage.parts.renderer)); stage.step(0);
  };
  /** from: where it starts, 0 the D, 1 awake. wait: the seconds before it sets off. */
  const entry = (id, label, seconds, from, wait) => {
    let gone = false;
    return {
      id, label, seconds, stays: true, scrubs: true,
      load: () => (made ??= make()),
      start() { gone = false; canvas.hidden = false; stage.ending = !from; stage.set(from); stage.step(0); },
      step(dt, t) {
        if (!gone && t >= wait) { gone = true; stage.ending = true; stage.go(1 - from); }
        stage.step(dt);
        if (stage.at === 1 && stage.goal === 1 && stage.alive.enabled !== reacts()) stage.alive.enabled = reacts();
      },
      seek(v) { gone = true; stage.set(v); stage.step(0); },
      get position() { return stage.at; },
      get progress() { return from ? 1 - stage.at : stage.at; },
      end() { stage.set(0); stage.mascot.play("neutral"); stage.step(0); canvas.hidden = true; },
      passes: () => [],
    };
  };
  return [entry("wakes", "The D wakes up as Manguibot", 8.4, 0, 0.4), entry("sleeps", "Back to the D", 6, 1, 1)];
}
