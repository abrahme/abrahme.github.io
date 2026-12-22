// The scripted drive of part one as the training figures use it: where all ten are, how fast they move, and how the ruler sees them.
import { boxOf, settings, turning, turningGrid, logMap, localMetric, fundamentalTensor, angle, transport } from "../../sports-first-principles/js/geometry.js";
import { drawCourt, INK, PAPER, ORANGE, BLUE } from "../../sports-first-principles/js/court.js";
import { build, driver, atFrame, ATTACK, CORNER, LENGTH } from "../../sports-first-principles/js/figures/well.js";

export const RIM = [41.75, 0], VIOLET = "#8b5cc2", NAMES = ["1", "2", "3", "4", "5", "A", "B", "C", "D", "E"], BALL = 10, TARGET = 11;       // 1 drives and A guards them, 2 to 5 are spaced around the arc, B to E guard them
export async function scene() {
  const s = { ...(await (await fetch(new URL("../../sports-first-principles/data/constants.json", import.meta.url))).json()).basketball, name: "basketball" }, bend = { ...s.turning.curvature, form: "curvature" }, c = settings(s, { gamma: bend.gamma }), box = boxOf(s), track = build(s).simulate(true), H = 0.12;
  const at = (z) => [...ATTACK.map((p, j) => (j ? p : driver(z))), ...atFrame(track, z)], moving = (z) => { const a = Math.max(z - H, 0), b = Math.min(z + H, LENGTH), A = at(a), B = at(b); return A.map((p, i) => [0, 1].map((k) => (B[i][k] - p[k]) / (b - a))); };
  const ball = (z) => { const fly = Math.min(Math.max((z - 3.75) / 0.6, 0), 1), a = driver(z), b = ATTACK[CORNER]; return [0, 1].map((k) => a[k] + fly * (b[k] - a[k]) + (fly < 1 ? [-1, -1.6][k] : 0)); };
  const time = (p, v, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.05 ? 0 : turning(p, v, q, c, box, bend).time * bend.clock * s.L0 / s.vmax), deg = ([x, y]) => Math.atan2(y, x) * 180 / Math.PI;
  return { s, c, box, at, moving, ball, time, length: LENGTH, unit: s.L0 / s.vmax,
    grid: (p, v, xs, ys) => turningGrid(p, v, s, c, box, bend, xs, ys),
    side: (p, v, q) => { const u = logMap(p, RIM, c, box).y; return deg(angle(fundamentalTensor(localMetric(p, v, c, box), u), u, logMap(p, q, c, box).y)); },            // where q lies from p, as an angle from the target's direction; left is positive
    off: (p, v, q, w, from) => { const y = logMap(p, q, c, box).y; return deg(angle(fundamentalTensor(localMetric(p, v, c, box), y), y, from ? transport(w, from, p, c, box) : w)); },       // how far the velocity w points away from the line p to q
    cost: (p, v, d) => { const m = localMetric(p, v, c, box), g = fundamentalTensor(m, v); return { g, size: Math.sqrt(g[0] * d[0] * d[0] + 2 * g[1] * d[0] * d[1] + g[2] * d[1] * d[1]) }; } };
}
export const lens = (w, far = 47) => { const k = (w - 16) / 50, to = ([x, y]) => [w / 2 - k * y, 8 + k * (far - x)]; return { k, to, from: ([u, v]) => [far - (v - 8) / k, (w / 2 - u) / k] }; };
export function floor(ctx, V, line = "#1d272a38") { const [x0, y0] = V.to([47, 25]), [x1, y1] = V.to([0, -25]); ctx.fillStyle = "#faf8f2"; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); drawCourt(ctx, "basketball", V.to, { line, width: 1.1 }); ctx.lineCap = ctx.lineJoin = "round"; }
export function body(ctx, [a, b], i, r = 8, name = true) { ctx.beginPath(); if (i < 5) ctx.arc(a, b, r, 0, 7); else ctx.roundRect(a - r + 1, b - r + 1, 2 * r - 2, 2 * r - 2, 3); ctx.fillStyle = i < 5 ? ORANGE : BLUE; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke(); if (name) { ctx.font = "600 10px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = PAPER; ctx.fillText(NAMES[i], a, b + 0.5); } }
export function dot(ctx, [a, b], r, color, edge = PAPER) { ctx.beginPath(); ctx.arc(a, b, r, 0, 7); ctx.fillStyle = color; ctx.fill(); if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1.4; ctx.stroke(); } }
export function ring(ctx, [a, b], r, color = INK, width = 2.2) { ctx.beginPath(); ctx.arc(a, b, r, 0, 7); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); }
