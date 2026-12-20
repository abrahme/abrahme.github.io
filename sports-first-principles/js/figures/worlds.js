// Figure 6. Three worlds, one question. Every path is found by the same function; only the ruler F(x, step) differs.
import { sharpCanvas, trace, INK, PAPER, ORANGE, SLATE, arrow } from "../court.js";
import { el } from "../ui.js";

const GLASS = 0.5, HILL = [0.5, 0.47, 0.13, 0.62], FLOW = 0.82;                                      // where the glass starts; the hill's centre, width and height; midstream current over the boat's speed
const height = (x, y) => HILL[3] * Math.exp(-((x - HILL[0]) ** 2 + (y - HILL[1]) ** 2) / (2 * HILL[2] ** 2));
export const current = (x) => FLOW * Math.max(0, 1 - ((x - 0.5) / 0.36) ** 2);
// Cost of the step (dx, dy) starting at (x, y). y grows downward, as on screen.
export const RULERS = {
  light: (x, y, dx, dy) => (x + dx / 2 < GLASS ? 1 : 1.6) * Math.hypot(dx, dy),
  hiker: (x, y, dx, dy) => Math.hypot(dx, dy, height(x + dx, y + dy) - height(x, y)),
  boat: (x, y, dx, dy) => { const w = current(x + dx / 2), q = 1 - w * w; return Math.sqrt((dx * dx + dy * dy) / q + (w * dy / q) ** 2) - w * dy / q; },      // Zermelo's river as a Randers ruler
};
export const total = (F, p) => p.slice(1).reduce((s, b, i) => s + F(p[i][0], p[i][1], b[0] - p[i][0], b[1] - p[i][1]), 0);

// The cheapest path between two points: a chain of points, each moved up or down until nothing helps, on ever finer chains
export function cheapest(F, a, b, tries = [0]) {
  let best = null;
  for (const bow of tries) {
    let n = 4, p = Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n + bow * Math.sin(Math.PI * i / n)]);
    for (;;) {
      for (let sweep = 0, d = 0.04; sweep < 90; sweep++) {
        let moved = 0;
        for (let i = 1; i < n; i++) {
          const [u, v] = [p[i - 1], p[i + 1]], x = p[i][0], c = (y) => F(u[0], u[1], x - u[0], y - u[1]) + F(x, y, v[0] - x, v[1] - y), y = p[i][1], c0 = c(y), c1 = c(y - d), c2 = c(y + d), curve = c1 + c2 - 2 * c0;
          let to = curve > 1e-14 ? y + Math.max(-2 * d, Math.min(2 * d, 1.7 * d * (c1 - c2) / (2 * curve))) : c1 < c2 ? y - d : y + d;
          if (c(to) > c0 + 1e-13) to = y;
          moved = Math.max(moved, Math.abs(to - y)); p[i][1] = to;
        }
        if (moved < 2e-6) break; if (moved < d / 4) d = Math.max(d / 2, 1e-4);
      }
      if (n >= 64) break;
      p = p.flatMap((q, i) => (i ? [[(p[i - 1][0] + q[0]) / 2, (p[i - 1][1] + q[1]) / 2], q] : [q])); n *= 2;
    }
    const t = total(F, p); if (!best || t < best.t) best = { t, p };
  }
  return best;
}

const WORLDS = [["light", "Light entering glass", "The ruler: slower inside the glass"], ["hiker", "A hiker and a hill", "The ruler: slopes count for more"], ["boat", "A boat on a river", "The ruler: cheaper with the current"]];
export async function mount(root) {
  const st = { a: 0.3, b: 0.72 }, X = [0.08, 0.92], row = root.appendChild(el(`<div class="worlds"></div>`)), draws = [];
  for (const [key, title, note] of WORLDS) {
    const box = row.appendChild(el(`<section><h4></h4><canvas tabindex="0" role="img"></canvas><p class="note"></p><p class="gain"></p></section>`)), canvas = box.querySelector("canvas"), F = RULERS[key]; let hold = null;
    box.querySelector("h4").textContent = title; box.querySelector(".note").textContent = note;
    const draw = sharpCanvas(canvas, 0.92, (ctx, w, h) => {
      const to = ([x, y]) => [x * w, y * h], a = [X[0], st.a], b = [X[1], st.b], { p, t } = cheapest(F, a, b, key === "hiker" ? [-0.3, 0.3] : [0]);
      if (key === "light") { ctx.fillStyle = "#f7f5ee"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#cfd9dc"; ctx.fillRect(GLASS * w, 0, w, h); ctx.fillStyle = "#1d272a50"; ctx.fillRect(GLASS * w - 0.5, 0, 1, h); }
      if (key === "hiker") { ctx.fillStyle = "#f3f1e6"; ctx.fillRect(0, 0, w, h); for (const z of [0.08, 0.22, 0.4, 0.6, 0.8, 0.95]) { const r = HILL[2] * Math.sqrt(-2 * Math.log(z)); ctx.beginPath(); ctx.ellipse(HILL[0] * w, HILL[1] * h, r * w, r * h, 0, 0, 7); ctx.fillStyle = "#656c6f1c"; ctx.fill(); ctx.strokeStyle = "#656c6f60"; ctx.lineWidth = 1; ctx.stroke(); } }
      if (key === "boat") { ctx.fillStyle = "#e7e3d7"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#dbe5e9"; ctx.fillRect(0.14 * w, 0, 0.72 * w, h); for (const x of [0.24, 0.37, 0.5, 0.63, 0.76]) for (const y of [0.12, 0.5, 0.88]) { const l = 0.2 * current(x) * h; arrow(ctx, [x * w, y * h - l / 2], [x * w, y * h + l / 2], "#656c6f80", 1.2, 5); } }
      ctx.lineJoin = ctx.lineCap = "round"; ctx.beginPath(); trace(ctx, [a, b], to); ctx.setLineDash([2, 5]); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); trace(ctx, p, to); ctx.strokeStyle = PAPER; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = ORANGE; ctx.lineWidth = 3; ctx.stroke();
      for (const q of [a, b]) { ctx.beginPath(); ctx.arc(...to(q), 6.5, 0, 7); ctx.fillStyle = INK; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke(); }
      const line = total(F, Array.from({ length: 129 }, (_, i) => [a[0] + (b[0] - a[0]) * i / 128, a[1] + (b[1] - a[1]) * i / 128])), gain = Math.max(0, 100 * (1 - t / line));
      box.querySelector(".gain").textContent = gain < 0.5 ? "Straight is best here" : `The bend saves ${gain.toFixed(0)}%`;
      canvas.setAttribute("aria-label", `${title}: the cheapest path from left to right. ${box.querySelector(".gain").textContent}. Up and down keys move the right end, with shift the left end.`);
    });
    draws.push(draw);
    const all = () => draws.forEach((d) => d()), y = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, Math.min(Math.max((e.clientY - r.top) / r.height, 0.06), 0.94)]; };
    const near = (e) => { const [u, v] = y(e); return Math.hypot(u - X[0], v - st.a) < 0.14 ? "a" : Math.hypot(u - X[1], v - st.b) < 0.14 ? "b" : null; };
    canvas.addEventListener("pointerdown", (e) => { hold = near(e); if (hold) canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", (e) => { if (hold) { st[hold] = y(e)[1]; all(); } else canvas.style.cursor = near(e) ? "ns-resize" : "default"; });
    for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { hold = null; });
    canvas.addEventListener("touchstart", (e) => { if (e.touches.length === 1 && near(e.touches[0])) e.preventDefault(); }, { passive: false });
    canvas.addEventListener("keydown", (e) => { const d = { ArrowUp: -0.03, ArrowDown: 0.03 }[e.key]; if (!d) return; e.preventDefault(); const k = e.shiftKey ? "a" : "b"; st[k] = Math.min(Math.max(st[k] + d, 0.06), 0.94); all(); });
  }
}
