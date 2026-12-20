// Figure 12, and 23 on the court. Two sides of five and a prize: each spot shared out by Boltzmann weights of how late everyone is.
import { boxOf, settings, timeGrid, turningGrid, pitchControl } from "../geometry.js";
import { sharpCanvas, view, drawCourt, courtLines, trace, arrow, contour, INK, PAPER, ORANGE, BLUE } from "../court.js";
import { el, slider, choices } from "../ui.js";
import { place } from "../place.js";

// In the room the temperature 1 / lambda is half a beat, a round number. On the court it is a quarter of basketball's tempo in
// seconds, as finsler.pitch_control is used. ARROW: how much movement an arrow shows.
// side, place, velocity in shares of top speed
export const START = [[1, 29, -7, 0.85, 0.35], [1, 24, 14, 0.1, 0.2], [1, 42, 22, 0, 0], [1, 41, -21.5, 0, 0.1], [1, 37, 8, -0.2, 0.35], [0, 31.5, -3.5, 0.7, 0.2], [0, 29, 9, 0.35, -0.35], [0, 40.5, 15, -0.1, -0.55], [0, 39.5, -14, -0.2, 0.5], [0, 38.5, 3.5, -0.5, -0.4]];
// Basketball's half court on top of the colors: white lines with a dark edge, the backboard, the rim, and the names of its parts
function hardwood(ctx, V) {
  ctx.save(); ctx.lineJoin = ctx.lineCap = "round"; const L = courtLines("basketball"), run = (on, color, width) => { ctx.strokeStyle = color; ctx.lineWidth = width; for (const c of L) { if (!on(c)) continue; ctx.beginPath(); trace(ctx, c.pts, V.to); ctx.stroke(); } };
  run((c) => c.kind === "line", "#1d272a80", 3.6); run((c) => c.kind === "line", "#ffffff", 2); run((c) => c.kind === "edge", INK, 2.4); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); trace(ctx, [[43, -3], [43, 3]], V.to); ctx.stroke(); run((c) => c.kind === "target", "#ffffff", 6); run((c) => c.kind === "target", "#c8380a", 3);
  ctx.font = `600 ${V.k < 9 ? 9.5 : 11.5}px Inter, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; for (const [name, at] of [["Paint", [30.2, 0]], ["Three-point line", [17.2, 14.5]], ["Half court", [1.6, -18]]]) { const [x, y] = V.to(at); ctx.strokeStyle = "#ffffffd0"; ctx.lineWidth = 3.5; ctx.strokeText(name, x, y); ctx.fillStyle = INK; ctx.fillText(name, x, y); }
  ctx.restore();
}
function basketball(ctx, x, y, r = 6.5) {
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = "#b9541a"; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 3; ctx.stroke(); ctx.fill(); ctx.clip(); ctx.strokeStyle = "#2a1408"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke(); for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(x + k * 1.45 * r, y, r, 0, 7); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(x, y, r - 0.5, 0, 7); ctx.stroke(); ctx.restore();
}
export async function mount(root) {
  const W = await place(root), { s, court } = W, COOL = court ? 1.122 / 4 : 0.5, ARROW = court ? 0.5 : 0.8, box = boxOf(s), span = (lo, hi, n) => Float64Array.from({ length: n }, (_, i) => lo + (hi - lo) * i / (n - 1)), xs = span(0, 47, 72), ys = span(-25, 25, 77);
  const st = { ruler: "both", pace: 1, heat: COOL, P: START.map(([side, x, y, u, v]) => ({ side, p: [x, y], v: [u, v] })), sel: 0 }; let hold = null;
  const bar = root.appendChild(el(`<div class="fig-bar"></div>`)), pace = slider({ label: "Everyone’s speed", min: 0, max: 1.2, step: 0.01, value: 1, format: (x) => (x ? `${Math.round(100 * x)}%` : "standing"), onInput: (x) => { st.pace = x; draw(); } });
  bar.append(choices({ name: "control-ruler" + W.id, legend: "Ruler", options: [["flat", "Flat"], ["momentum", "Momentum"], ["both", court ? "Momentum and sidelines" : "Momentum and walls"], ["turning", "Turning"], ["full", court ? "Turning and sidelines" : "Turning and walls"]], value: st.ruler, onChange: (v) => { st.ruler = v; draw(); } }), pace.node); pace.node.style.width = "170px";
  const heat = slider({ label: "Temperature, 1/λ", min: Math.log(0.02), max: Math.log(4), step: 0.01, value: Math.log(COOL), fitted: Math.log(COOL), mark: "ours", format: (x) => W.time(Math.exp(x), 2), onInput: (x) => { st.heat = Math.exp(x); draw(); } }); heat.node.style.width = "190px"; bar.append(heat.node);
  const canvas = root.appendChild(el(`<div class="walk"><canvas tabindex="0" role="application"></canvas></div>`)).firstElementChild;
  const read = root.appendChild(el(`<dl class="readouts"><div><dt></dt><dd></dd></div><div><dt></dt><dd></dd></div><div><dt></dt><dd></dd></div></dl>`)).querySelectorAll("dd"), small = document.createElement("canvas");
  (court ? ["Floor the offense controls", "Inside the paint", "Beyond the arc"] : ["Floor that orange holds", "Floor that blue holds", "Too close to call"]).forEach((t, i) => { read[i].previousElementSibling.textContent = t; });
  const vel = (q) => [q.v[0] * st.pace * s.vmax, q.v[1] * st.pace * s.vmax];
  const grid = (q) => st.ruler === "turning" || st.ruler === "full" ? turningGrid(q.p, vel(q), s, settings(s, { gamma: s.turning.curvature.gamma, ...(st.ruler === "full" ? {} : { kappa: 0 }) }), box, { ...s.turning.curvature, form: "curvature" }, xs, ys) : timeGrid(q.p, vel(q), s, settings(s, { flat: { gamma: 0, kappa: 0 }, momentum: { kappa: 0 }, both: {} }[st.ruler]), box, xs, ys);
  const kept = new Map(), times = (q) => { const key = `${st.ruler}|${q.p}|${vel(q)}`, old = kept.get(q); if (old && old.key === key) return old.grid; const g = grid(q); kept.set(q, { key, grid: g }); return g; };       // only whoever moved is worked out again
  const draw = sharpCanvas(canvas, 1.28, (ctx, w, h) => {
    const V = view(s, w, h, 10), T = st.P.map(times), nx = xs.length, ny = ys.length, phi = new Float64Array(nx * ny), holder = st.P[0].p, share = [[0, 0], [0, 0], [0, 0]];
    small.width = ny; small.height = nx; const g = small.getContext("2d"), img = g.createImageData(ny, nx), A = [237, 110, 40], D = [58, 128, 214], N = [246, 244, 236];
    for (let j = 0, n = 0; j < ny; j++) for (let i = 0; i < nx; i++, n++) {
      const ball = Math.hypot(xs[i] - holder[0], ys[j] - holder[1]) / s.vball, f = pitchControl(T.slice(0, 5).map((t) => t[n]), T.slice(5).map((t) => t[n]), ball, 1 / st.heat); phi[n] = f;
      const dist = Math.hypot(xs[i] - 41.75, ys[j]), beyond = Math.abs(ys[j]) > 22 || dist > 23.75, paint = xs[i] > 28 && Math.abs(ys[j]) < 8; (court ? [[true, f > 0], [paint, f > 0], [beyond, f > 0]] : [[true, f > 1 / 3], [true, f < -1 / 3], [true, Math.abs(f) <= 1 / 3]]).forEach(([on, yes], m) => { if (on) { share[m][0] += yes; share[m][1]++; } });
      const c = f > 0 ? A : D, q = Math.min(Math.abs(f), 1) * 0.78, o = 4 * ((nx - 1 - i) * ny + (ny - 1 - j)); for (let m = 0; m < 3; m++) img.data[o + m] = N[m] + q * (c[m] - N[m]); img.data[o + 3] = 255;
    }
    g.putImageData(img, 0, 0); const [x0, y0] = V.to([47, 25]), [x1, y1] = V.to([0, -25]); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; ctx.drawImage(small, x0, y0, x1 - x0, y1 - y0);
    if (court) hardwood(ctx, V); else drawCourt(ctx, s.name, V.to, { line: "#1d272a70" }); ctx.beginPath(); for (const c of contour(phi, xs, ys, 0)) trace(ctx, c, V.to); ctx.strokeStyle = INK; ctx.lineWidth = court ? 2.4 : 1.8; ctx.lineJoin = "round"; ctx.stroke();
    st.P.forEach((q, i) => { const [a, b] = V.to(q.p), v = vel(q), tip = V.to([q.p[0] + v[0] * ARROW, q.p[1] + v[1] * ARROW]); if (Math.hypot(tip[0] - a, tip[1] - b) > 10) arrow(ctx, [a, b], tip, INK, 2, 8); ctx.beginPath(); if (q.side) ctx.arc(a, b, 8.5, 0, 7); else ctx.roundRect(a - 7.5, b - 7.5, 15, 15, 3); ctx.fillStyle = q.side ? ORANGE : BLUE; ctx.fill(); ctx.strokeStyle = document.activeElement === canvas && i === st.sel ? INK : PAPER; ctx.lineWidth = 2; ctx.stroke(); });
    const [bx, by] = V.to(holder); if (court) basketball(ctx, bx + 10, by + 9); else { ctx.beginPath(); ctx.arc(bx + 8, by + 7, 4.5, 0, 7); ctx.fillStyle = "#3a2417"; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 1.5; ctx.stroke(); }
    share.forEach(([a, b], m) => { read[m].textContent = `${Math.round(100 * a / b)}%`; });
    canvas.setAttribute("aria-label", court ? `Half court with five attackers and five defenders. The offense controls ${read[0].textContent} of the floor and ${read[1].textContent} of the paint. Arrow keys move the selected player, N selects the next.` : `A room with five orange agents and five blue ones. Orange holds ${read[0].textContent} of the floor and blue ${read[1].textContent}. Arrow keys move the selected agent, N selects the next.`);
  });
  const at = (e) => { const r = canvas.getBoundingClientRect(), V = view(s, r.width, r.height, 10), px = [e.clientX - r.left, e.clientY - r.top], q = V.from(px); let best = null, d = 24; st.P.forEach((z, i) => { const [a, b] = V.to(z.p), m = Math.hypot(a - px[0], b - px[1]); if (m < d) { d = m; best = i; } }); return { q: keep(q), on: best }; };
  const keep = ([x, y]) => [Math.min(Math.max(x, 1), 46), Math.min(Math.max(y, -24), 24)];
  canvas.addEventListener("pointerdown", (e) => { hold = at(e).on; if (hold !== null) { st.sel = hold; canvas.setPointerCapture(e.pointerId); } });
  canvas.addEventListener("pointermove", (e) => { const { q, on } = at(e); if (hold !== null) { st.P[hold].p = q; draw(); } else canvas.style.cursor = on !== null ? "grab" : "default"; });
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { hold = null; });
  for (const t of ["focus", "blur"]) canvas.addEventListener(t, () => draw());
  canvas.addEventListener("touchstart", (e) => { if (e.touches.length === 1 && at(e.touches[0]).on !== null) e.preventDefault(); }, { passive: false });
  canvas.addEventListener("keydown", (e) => { if (e.key === "n" || e.key === "N") { st.sel = (st.sel + 1) % 10; draw(); return; } const d = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, 1], ArrowRight: [0, -1] }[e.key]; if (d) { e.preventDefault(); const q = st.P[st.sel]; q.p = keep([q.p[0] + d[0], q.p[1] + d[1]]); draw(); } });
}
