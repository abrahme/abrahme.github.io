// Figure 17. The same arrow carried along two routes: on a globe, and on a floor whose ruler stretches near the walls.
import { boundaryDiag, transport } from "../geometry.js";
import { project, paint } from "../surface.js";
import { sharpCanvas, trace, arrow, INK, PAPER, ORANGE, BLUE } from "../court.js";
import { el, slider, reducedMotion } from "../ui.js";

const N = 160, unit = (v) => { const m = Math.hypot(...v); return v.map((x) => x / m); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const globe = (lat, lon) => [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
// Carry v along points of the unit sphere without turning it: at each small step, drop the part that leaves the surface
export function carry(v, pts) { const out = [v]; for (let i = 1; i < pts.length; i++) { const n = pts[i], d = dot(v, n); v = unit(v.map((x, m) => x - d * n[m])); out.push(v); } return out; }
// Two routes from the equator to the pole, a trip of `wide` apart, and the arrow along each
export function globeTrip(wide, n = N) {
  const a = -wide / 2, b = wide / 2, up = (lon) => Array.from({ length: n + 1 }, (_, i) => globe(Math.PI / 2 * i / n, lon)), first = up(a), along = Array.from({ length: n + 1 }, (_, i) => globe(0, a + wide * i / n)), second = [...along, ...up(b).slice(1)], v = [0, 1, 0];
  const A = carry(v, first), B = carry(v, second), end = [A[A.length - 1], B[B.length - 1]];
  return { routes: [{ pts: first, v: A }, { pts: second, v: B }], angle: Math.acos(Math.min(1, Math.max(-1, dot(...end)))) };
}
const FLOOR = { gamma: 0, kappa: 1.2, eps: 0.05, L0: 7.238, vmax: 1 }, BOX = { xLo: 0, xHi: 47, yLo: -25, yHi: 25 };          // the walls are twelve times as strong as elsewhere in the article, so that the stretching shows
export function courtTrip(n = N) {
  const p = [12, 4], q = [42, -19.5], leg = (a, b, k) => Array.from({ length: k + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k]), m = n / 2;
  const routes = [[...leg(p, [42, 4], m), ...leg([42, 4], q, m).slice(1)], [...leg(p, [12, -19.5], m), ...leg([12, -19.5], q, m).slice(1)]].map((pts) => { let v = [5.5, 4]; return { pts, v: pts.map((x, i) => (i ? (v = transport(v, pts[i - 1], x, FLOOR, BOX)) : v)) }; });
  const [a, b] = routes.map((r) => r.v[r.v.length - 1]); return { routes, angle: Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1])) };
}

export async function mount(root) {
  const st = { t: 1, wide: 1.4, playing: false }; let last = 0;
  const bar = root.appendChild(el(`<div class="fig-bar"><button class="btn" type="button">Carry</button><input type="range" min="0" max="1" step="0.005" value="1" aria-label="How far the arrows have been carried" style="flex:1 1 140px"></div>`)), [button, scrub] = bar.children;
  const wide = slider({ label: "How far apart the routes are", min: 0.3, max: 2.2, step: 0.02, value: st.wide, format: (x) => `${Math.round(x * 180 / Math.PI)}°`, onInput: (x) => { st.wide = x; draw(); } }); wide.node.style.width = "220px"; bar.append(wide.node);
  const row = root.appendChild(el(`<div class="pair"><section><h4>On a globe</h4><p class="note">Both arrows start out pointing north.</p><canvas role="img"></canvas><dl class="found"><dt>The two arrows disagree by</dt><dd></dd></dl></section><section><h4>On a floor with walls</h4><p class="note">The ruler stretches near the walls.</p><canvas role="img"></canvas><dl class="found"><dt>The two arrows disagree by</dt><dd></dd></dl></section></div>`)), [c1, c2] = row.querySelectorAll("canvas"), read = row.querySelectorAll("dd"), court = courtTrip();
  const at = (r, t) => { const i = Math.min(Math.round(t * (r.pts.length - 1)), r.pts.length - 1); return [r.pts[i], r.v[i], i]; }, deg = (x) => `${Math.round(x * 180 / Math.PI)}°`;
  const drawGlobe = sharpCanvas(c1, 1.12, (ctx, w, h) => {
    const trip = globeTrip(st.wide), P = project({ yaw: 0, pitch: 0.72 }, w, h, Math.min(w, h) / 2.75, 0.52), lines = [];
    trip.routes.forEach((r, m) => { const [p, v, i] = at(r, st.t), color = m ? BLUE : ORANGE, q = p.map((x, z) => 1.012 * x + 0.36 * v[z]); lines.push({ color, width: 2.5, pts: r.pts.slice(0, i + 1).map((x) => x.map((z) => 1.004 * z)) }); r.tip = [P(p.map((x) => 1.012 * x)), P(q)]; r.color = color; });
    paint(ctx, P, { at: (u, w2) => globe(u, w2), u: [-Math.PI / 2, Math.PI / 2], w: [-Math.PI, Math.PI], closed: true }, lines, [18, 36]);
    const start = globe(0, -st.wide / 2), s = P(start), e = P([0, 1.012, 0]); for (const [q, text, dy] of [[s, "start", 15], [e, "finish", -14]]) { ctx.beginPath(); ctx.arc(q[0], q[1], 3.5, 0, 7); ctx.fillStyle = INK; ctx.fill(); if (st.t < 0.9 || text === "start") { ctx.font = "500 12px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, q[0], q[1] + dy); } }
    trip.routes.forEach((r) => arrow(ctx, r.tip[0], r.tip[1], r.color, 3.5, 11)); read[0].textContent = st.t > 0.995 ? deg(trip.angle) : "not there yet";
    c1.setAttribute("aria-label", `A globe with one arrow carried to the pole along two routes ${deg(st.wide)} apart. On arrival they differ by ${deg(trip.angle)}.`);
  });
  const drawCourt2 = sharpCanvas(c2, 1.12, (ctx, w, h) => {
    const k = Math.min((w - 20) / 50, (h - 20) / 47), to = ([x, y]) => [w / 2 - k * y, h / 2 + k * 23.5 - k * x], X = (z, axis) => (axis ? Math.sqrt(boundaryDiag([20, z], FLOOR, BOX)[1]) : Math.sqrt(boundaryDiag([z, 0], FLOOR, BOX)[0]));
    ctx.fillStyle = "#f7f5ee"; ctx.fillRect(...to([47, 25]), 50 * k, 47 * k); ctx.strokeStyle = "#1d272a30"; ctx.lineWidth = 1;          // grid lines one equal step apart under the ruler: they crowd where it stretches
    const ticks = (lo, hi, axis) => { const out = []; let s = 0; for (let z = lo; z < hi; z += 0.05) { s += 0.05 * X(z, axis); if (s >= 4) { out.push(z); s -= 4; } } return out; };
    ctx.beginPath(); for (const x of ticks(0, 47, 0)) { ctx.moveTo(...to([x, 25])); ctx.lineTo(...to([x, -25])); } for (const y of ticks(-25, 25, 1)) { ctx.moveTo(...to([0, y])); ctx.lineTo(...to([47, y])); } ctx.stroke();
    ctx.strokeStyle = "#1d272ab0"; ctx.lineWidth = 1.6; ctx.beginPath(); trace(ctx, [[0, 25], [47, 25], [47, -25], [0, -25], [0, 25]], to); ctx.stroke(); ctx.lineJoin = "round";
    court.routes.forEach((r, m) => { const [, , i] = at(r, st.t); ctx.beginPath(); trace(ctx, r.pts.slice(0, i + 1), to); ctx.strokeStyle = m ? BLUE : ORANGE; ctx.lineWidth = 2.5; ctx.stroke(); });
    const ends = [court.routes[0].pts[0], court.routes[0].pts[N]]; ["start", "finish"].forEach((t, i) => { const [a, b] = to(ends[i]); ctx.beginPath(); ctx.arc(a, b, 3.5, 0, 7); ctx.fillStyle = INK; ctx.fill(); ctx.font = "500 12px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(t, a + (i ? -4 : 20), b + (i ? 16 : 8)); });
    court.routes.forEach((r, m) => { const [p, v] = at(r, st.t); ctx.save(); if (m && st.t > 0.995) ctx.setLineDash([5, 5]); arrow(ctx, to(p), to([p[0] + 1.35 * v[0], p[1] + 1.35 * v[1]]), m ? BLUE : ORANGE, 3.5, 11); ctx.restore(); });
    read[1].textContent = st.t > 0.995 ? deg(court.angle) : "not there yet"; c2.setAttribute("aria-label", "A room with one arrow carried along two routes to the same corner. On arrival they agree exactly.");
  });
  const draw = () => { scrub.value = st.t; drawGlobe(); drawCourt2(); };
  const tick = (now) => { if (!st.playing) return; st.t = Math.min(1, st.t + Math.min(Math.max(now - last, 0) / 1000, 0.05) / 3.5); last = now; draw(); if (st.t >= 1) { st.playing = false; button.textContent = "Carry"; } else requestAnimationFrame(tick); };
  button.addEventListener("click", () => { if (reducedMotion()) { st.t = st.t >= 1 ? 0 : 1; draw(); return; } st.playing = !st.playing; button.textContent = st.playing ? "Pause" : "Carry"; if (st.playing) { if (st.t >= 1) st.t = 0; last = performance.now(); requestAnimationFrame(tick); } });
  scrub.addEventListener("input", () => { st.playing = false; button.textContent = "Carry"; st.t = +scrub.value; draw(); });
}
