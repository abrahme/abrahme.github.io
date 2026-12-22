// Play, pause and a time slider under a figure. draw(t) shows the moment t; it runs only while the figure is on screen, and starts over at the end.
import { el, reducedMotion, whenVisible } from "../../sports-first-principles/js/ui.js";

export const clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b), ease = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };

export function player(root, { length, still, draw, label }) {
  const quiet = reducedMotion(), st = { t: quiet ? still : 0, playing: !quiet, visible: false }; let last = 0, hold = 0, running = false;       // readers who asked for less motion get a still until they press Play
  const bar = root.appendChild(el(`<div class="fig-bar foot"><button class="btn" type="button"></button><input type="range" min="0" max="${length}" step="0.01" aria-label="${label}" style="flex:1 1 160px"></div>`)), [button, scrub] = bar.children;
  const show = () => { scrub.value = st.t; draw(st.t); }, name = () => { button.textContent = st.playing ? "Pause" : "Play"; };
  const tick = (now) => {
    if (!st.visible || !st.playing) { running = false; return; }
    const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
    if (st.t < length) { st.t = Math.min(st.t + dt, length); show(); } else if ((hold += dt) > 1.2) { hold = 0; st.t = 0; show(); }
    requestAnimationFrame(tick);
  };
  const go = () => { if (!running && st.visible && st.playing) { running = true; last = performance.now(); requestAnimationFrame(tick); } };
  button.addEventListener("click", () => { st.playing = !st.playing; hold = 0; if (st.playing && st.t >= length) st.t = 0; name(); go(); });
  scrub.addEventListener("input", () => { st.playing = false; st.t = +scrub.value; name(); show(); });
  whenVisible(root, (v) => { st.visible = v; go(); }); name(); show();
  return { bar, st, show, seek(t) { st.t = t; hold = 0; show(); go(); } };
}
