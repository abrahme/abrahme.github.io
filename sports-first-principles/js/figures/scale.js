// Figure 7. One chase in three worlds of different size and speed. In their own units, spacings and beats, they are the same.
import { sharpCanvas, trace, INK, PAPER, ORANGE, BLUE, SLATE } from "../court.js";
import { el, slider, choices, reducedMotion, whenVisible } from "../ui.js";

// Made-up worlds: spacing (m), top speed (m/s)
export const WORLDS = [["Children in a yard", 1.6, 2.8], ["Runners in a park", 3.4, 6.5], ["Cyclists on a square", 7.5, 9]], SIZE = [5.2, 6], END = 4.2;      // the floor, in spacings; beats
const THROW = 1.1, GOAL = [4.7, 4.2], unit = (a, b) => { const d = [b[0] - a[0], b[1] - a[1]], m = Math.hypot(...d) || 1; return [d[0] / m, d[1] / m, m]; };
// The chase in its own units. Orange runs for the corner, blue runs at orange, a friend crosses; at THROW orange throws to
// the friend something 1 / beta times as fast as the top speed. Returns the state at every beat / 50.
export function chase(beta) {
  let a = [0.6, 0.7], b = [2.9, 0.5], f = [0.8, 3.4], x = null, got = null; const out = [], dt = 0.02;
  for (let i = 0; i <= END / dt; i++) {
    const t = i * dt; out.push({ a, b, f, x: x || (got ? f : a), free: !!x, got }); const goal = unit(a, GOAL), hunt = unit(b, got ? f : a), run = [0.75, 0.42];
    a = [a[0] + 0.8 * dt * goal[0], a[1] + 0.8 * dt * goal[1]]; b = [b[0] + Math.min(1, hunt[2] / dt) * dt * hunt[0], b[1] + Math.min(1, hunt[2] / dt) * dt * hunt[1]]; f = [f[0] + dt * run[0], f[1] + dt * run[1]];
    if (!x && !got && t >= THROW) x = [...a]; if (x) { const u = unit(x, f), s = dt / beta; if (u[2] <= s) { x = null; got = t; } else x = [x[0] + s * u[0], x[1] + s * u[1]]; }
  }
  return out;
}

export async function mount(root) {
  const st = { own: false, mix: 0, t: 1.5, beta: 0.25, playing: false, visible: false }; let run = chase(st.beta), last = 0;
  const bar = root.appendChild(el(`<div class="fig-bar"></div>`)); bar.append(choices({ name: "scale-units", legend: "Measure in", options: [["si", "Meters and seconds"], ["own", "Spacings and beats"]], value: "si", onChange: (v) => { st.own = v === "own"; if (st.own) st.t = Math.min(st.t / tempo(1), END); else st.t *= tempo(1); limit(); if (reducedMotion()) { st.mix = +st.own; draw(); } else requestAnimationFrame(ease); } }));
  const b = slider({ label: "Top speed over the throw’s, β₀", min: 0.08, max: 1, step: 0.01, value: st.beta, format: (x) => x.toFixed(2), onInput: (x) => { st.beta = x; run = chase(x); draw(); } }); b.node.style.width = "230px"; bar.append(b.node);
  const canvas = root.appendChild(el(`<div class="walk"><canvas role="img"></canvas></div>`)).firstElementChild, foot = root.appendChild(el(`<div class="fig-bar foot"><button class="btn" type="button">Play</button><input type="range" min="0" step="0.01" aria-label="Time" style="flex:1 1 60px;min-width:0"><span></span></div>`)), [button, scrub, clock] = foot.children;
  const rows = root.appendChild(el(`<div class="table-scroll"><table class="units"><thead><tr><th scope="col"></th>${WORLDS.map(([n]) => `<th scope="col">${n}</th>`).join("")}</tr></thead><tbody><tr><th scope="row">One spacing, L₀</th>${WORLDS.map(([, l]) => `<td>${l.toFixed(1)} m</td>`).join("")}</tr><tr><th scope="row">Top speed</th>${WORLDS.map(([, , v]) => `<td>${v.toFixed(1)} m/s</td>`).join("")}</tr><tr><th scope="row">One beat, L₀ over top speed</th>${WORLDS.map(([, l, v]) => `<td>${(l / v).toFixed(2)} s</td>`).join("")}</tr></tbody></table></div>`));
  const tempo = (i) => WORLDS[i][1] / WORLDS[i][2], limit = () => { const m = st.own ? END : END * Math.max(...WORLDS.map((_, i) => tempo(i))); scrub.max = m; st.t = Math.min(st.t, m); };
  const draw = sharpCanvas(canvas, 2.35, (ctx, w, h) => {
    const cell = w / 3, floor = h - 30, big = Math.min((cell - 16) / SIZE[0], (floor - 10) / SIZE[1]), most = Math.max(...WORLDS.map((x) => x[1]));
    WORLDS.forEach(([name, l], i) => {
      const k = big * Math.exp((1 - st.mix) * Math.log(l / most)), o = [cell * (i + 0.5) - k * SIZE[0] / 2, floor - 4], to = ([x, y]) => [o[0] + k * x, o[1] - k * y], t = st.own ? st.t : st.t / tempo(i), n = Math.min(Math.round(t * 50), run.length - 1), q = run[n], r = 3 + 4 * k / big;
      ctx.fillStyle = "#faf8f2"; ctx.fillRect(...to([0, SIZE[1]]), k * SIZE[0], k * SIZE[1]); ctx.strokeStyle = "#1d272a90"; ctx.lineWidth = 1.2; ctx.strokeRect(...to([0, SIZE[1]]), k * SIZE[0], k * SIZE[1]);
      for (const [z, c] of [["a", ORANGE], ["f", ORANGE], ["b", BLUE]]) { ctx.beginPath(); trace(ctx, run.slice(0, n + 1).map((p) => p[z]), to); ctx.strokeStyle = c; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.6; ctx.stroke(); ctx.globalAlpha = 1; }
      for (const [z, c] of [["a", ORANGE], ["f", ORANGE], ["b", BLUE]]) { const [x, y] = to(q[z]); ctx.beginPath(); if (z === "b") ctx.roundRect(x - r, y - r, 2 * r, 2 * r, 2); else ctx.arc(x, y, r, 0, 7); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 1.5; ctx.stroke(); }
      const [x, y] = to(q.x); ctx.beginPath(); ctx.arc(x + (q.free ? 0 : 0.8 * r), y + (q.free ? 0 : 0.7 * r), 0.55 * r, 0, 7); ctx.fillStyle = "#3a2417"; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 1; ctx.stroke();
      ctx.font = `500 ${w < 480 ? 11 : 13}px Inter, sans-serif`; ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(w < 480 ? name.split(" ")[0] : name, cell * (i + 0.5), h - 13);
    });
    scrub.value = st.t; clock.textContent = st.own ? `${st.t.toFixed(1)} beats` : `${st.t.toFixed(1)} s`; canvas.setAttribute("aria-label", `The same chase in three worlds of different size, drawn in ${st.own ? "spacings and beats, where the three pictures are identical" : "meters and seconds, where they differ in size and pace"}.`);
  });
  const halt = () => { st.playing = false; button.textContent = "Play"; }; let from = 0, began = 0;
  function ease(now) { if (!began) { began = now; from = st.mix; } const u = Math.min(1, Math.max(now - began, 0) / 700), e = u * u * (3 - 2 * u); st.mix = from + e * (+st.own - from); draw(); if (u < 1) requestAnimationFrame(ease); else began = 0; }
  const tick = (now) => { if (!st.playing || !st.visible) return; st.t += Math.min(Math.max(now - last, 0) / 1000, 0.05); last = now; if (st.t >= +scrub.max) { st.t = +scrub.max; halt(); } draw(); if (st.playing) requestAnimationFrame(tick); };
  button.addEventListener("click", () => { if (reducedMotion()) { st.t = st.t > 1 ? 0 : +scrub.max; draw(); return; } st.playing = !st.playing; button.textContent = st.playing ? "Pause" : "Play"; if (st.playing) { if (st.t >= +scrub.max) st.t = 0; last = performance.now(); requestAnimationFrame(tick); } }); scrub.addEventListener("input", () => { halt(); st.t = +scrub.value; draw(); }); whenVisible(root, (v) => { st.visible = v; if (v && st.playing) { last = performance.now(); requestAnimationFrame(tick); } }); limit(); draw();
}
