// Figure 3. Two walkers set out side by side and never turn. Whether they drift is what curvature means.
import { sharpCanvas, INK, ORANGE, BLUE, PAPER } from "../court.js";
import { project, paint } from "../surface.js";
import { el, choices, whenVisible, reducedMotion } from "../ui.js";

const SEP = 0.34, N = 240;                                                                          // half the starting gap; points along a walk
const graph = (f, fu, fw, fuu, fuw, fww, L) => {                                                     // a surface z = f(u, w), with straight-ahead walks found step by step
  const walk = (w0) => {
    let u = -L, w = w0, du = 1, dw = 0; const pts = [], ds = 2 * L / N, n0 = Math.sqrt(du * du + (fu(u, w) * du) ** 2); du /= n0;
    const acc = (u, w, a, b) => { const p = fu(u, w), q = fw(u, w), k = (fuu(u, w) * a * a + 2 * fuw(u, w) * a * b + fww(u, w) * b * b) / (1 + p * p + q * q); return [-p * k, -q * k]; };
    for (let i = 0; i <= N; i++) { pts.push([u, w]); const a = acc(u, w, du, dw), um = u + du * ds / 2, wm = w + dw * ds / 2, b = acc(um, wm, du + a[0] * ds / 2, dw + a[1] * ds / 2); u += (du + a[0] * ds / 2) * ds; w += (dw + a[1] * ds / 2) * ds; du += b[0] * ds; dw += b[1] * ds; }
    return pts;
  };
  return { at: (u, w) => [w, f(u, w), -u], walk, u: [-L, L], w: [-L, L], gap: (a, b) => { let s = 0; for (let i = 0; i < 40; i++) { const t = (i + 0.5) / 40, u = a[0] + t * (b[0] - a[0]), w = a[1] + t * (b[1] - a[1]), dz = (fu(u, w) * (b[0] - a[0]) + fw(u, w) * (b[1] - a[1])); s += Math.hypot(b[0] - a[0], b[1] - a[1], dz) / 40; } return s; } };
};
const zero = () => 0, S = 0.42, ARCH = 1.45;
export const SHAPES = {
  flat: { ...graph(zero, zero, zero, zero, zero, zero, 1.25), say: "They stay side by side.", pitch: 0.62, yaw: 0.5 },
  bent: { at: (u, w) => [ARCH / 2 * 1.2 * Math.sin(u / 0.87), 0.87 * Math.cos(u / 0.87) - 0.35, w], walk: (w0) => Array.from({ length: N + 1 }, (_, i) => [-1.25 + 2.5 * i / N, w0]), u: [-1.25, 1.25], w: [-1.25, 1.25], gap: (a, b) => Math.abs(a[1] - b[1]), say: "They stay side by side. Bending the sheet changed nothing they can measure.", pitch: 0.62, yaw: 0.5 },
  globe: { at: (u, w) => [Math.cos(u) * Math.sin(w), Math.sin(u), Math.cos(u) * Math.cos(w)], walk: (w0) => Array.from({ length: N + 1 }, (_, i) => [Math.PI / 2 * i / N, w0]), u: [-Math.PI / 2, Math.PI / 2], w: [-Math.PI, Math.PI], gap: (a, b) => Math.abs(a[1] - b[1]) * Math.cos(a[0]), say: "They drift together, and meet at the pole.", pitch: 0.55, yaw: 0.25, closed: true },
  saddle: { ...graph((u, w) => S * (u * u - w * w), (u) => 2 * S * u, (u, w) => -2 * S * w, () => 2 * S, zero, () => -2 * S, 1.25), say: "They drift apart.", pitch: 0.62, yaw: 0.75 },
};
SHAPES.bent.at = (u, w) => [0.87 * Math.sin(u / 0.87), 0.87 * Math.cos(u / 0.87) - 0.45, w];          // an arc of the same length as the flat sheet

export async function mount(root) {
  const st = { shape: "flat", t: 0.62, playing: false, visible: false, yaw: 0, pitch: 0 };
  const bar = root.appendChild(el(`<div class="fig-bar"></div>`));
  bar.append(choices({ name: "surface", legend: "Surface", options: [["flat", "Flat sheet"], ["bent", "Bent sheet"], ["globe", "Globe"], ["saddle", "Saddle"]], value: st.shape, onChange: (v) => { st.shape = v; st.t = 0; turn(); play(true); } }));
  const canvas = root.appendChild(el(`<div class="surface"><canvas role="img"></canvas></div>`)).firstElementChild;
  const foot = root.appendChild(el(`<div class="fig-bar foot"><button class="btn" type="button">Walk</button><input type="range" min="0" max="1" step="0.005" aria-label="How far they have walked" style="flex:1 1 160px"></div>`)), [button, scrub] = foot.children;
  const read = root.appendChild(el(`<dl class="readouts two"><div><dt>Gap between them, start = 100</dt><dd></dd></div><div><dt>What happens</dt><dd></dd></div></dl>`)).querySelectorAll("dd");
  let walks;
  const turn = () => { const s = SHAPES[st.shape]; st.yaw = s.yaw; st.pitch = s.pitch; walks = [s.walk(-SEP), s.walk(SEP)]; };
  const at = (w, t) => { const x = t * N, i = Math.min(Math.floor(x), N - 1), f = x - i; return [0, 1].map((k) => w[i][k] + f * (w[i + 1][k] - w[i][k])); };

  const draw = sharpCanvas(canvas, 1.75, (ctx, w, hh) => {
    if (!walks) return;
    const s = SHAPES[st.shape], P = project(st, w, hh, Math.min(w / 4.1, hh / 2.75)), last = Math.max(1, Math.round(st.t * N)), lines = [];
    walks.forEach((path, i) => lines.push({ color: i ? BLUE : ORANGE, pts: path.slice(0, last + 1).filter((_, m) => m % 3 === 0 || m === last).map((q) => s.at(...q)) }));
    paint(ctx, P, s, lines, st.shape === "globe" ? [18, 36] : [16, 16]);
    const here = walks.map((p) => at(p, st.t)), now = here.map((q) => P(s.at(...q)));
    ctx.beginPath(); for (let m = 0; m <= 20; m++) { const q = P(s.at(here[0][0] + (here[1][0] - here[0][0]) * m / 20, here[0][1] + (here[1][1] - here[0][1]) * m / 20)); if (m) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
    ctx.setLineDash([2, 5]); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke(); ctx.setLineDash([]);
    now.forEach((p, i) => { ctx.beginPath(); if (i) ctx.roundRect(p[0] - 7, p[1] - 7, 14, 14, 3); else ctx.arc(p[0], p[1], 8, 0, 7); ctx.fillStyle = i ? BLUE : ORANGE; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke(); });
    read[0].textContent = Math.round(100 * s.gap(...here) / s.gap(walks[0][0], walks[1][0])); read[1].textContent = st.t < 0.04 ? "They set out side by side." : s.say;
    scrub.value = st.t; canvas.setAttribute("aria-label", `Two walkers on a ${{ flat: "flat sheet", bent: "bent sheet", globe: "globe", saddle: "saddle" }[st.shape]}. ${s.say}`);
  });
  let last = 0;
  const tick = (now) => { if (!st.playing || !st.visible) return; st.t = Math.min(1, st.t + Math.min(Math.max(now - last, 0) / 1000, 0.05) / 3.2); last = now; draw(); if (st.t >= 1) { st.playing = false; button.textContent = "Walk"; } else requestAnimationFrame(tick); };
  const play = (on) => { if (reducedMotion()) { st.t = on ? 1 : st.t; draw(); return; } st.playing = on; button.textContent = on ? "Pause" : "Walk"; if (on) { if (st.t >= 1) st.t = 0; last = performance.now(); requestAnimationFrame(tick); } draw(); };
  button.addEventListener("click", () => play(!st.playing));
  scrub.addEventListener("input", () => { st.playing = false; button.textContent = "Walk"; st.t = +scrub.value; draw(); });
  let grip = null;
  canvas.addEventListener("pointerdown", (e) => { grip = [e.clientX, st.yaw]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (grip) { st.yaw = grip[1] + (e.clientX - grip[0]) * 0.008; draw(); } });
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { grip = null; });
  turn(); draw(); whenVisible(root, (v) => { st.visible = v; if (v && st.playing) { last = performance.now(); requestAnimationFrame(tick); } });
}
