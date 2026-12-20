// Figure 9. Two rivals, two foliations of the floor by arrival time, and the frontier their leaves trace out.
import { boxOf, settings, timeGrid, timeTo, logMap, expMap, stretchedCourt, turning, turningGrid, turningPath, turningProfile, turningLeaf } from "../geometry.js";
import { sharpCanvas, view, drawCourt, trace, arrow, contour, INK, PAPER, ORANGE, BLUE } from "../court.js";
import { el, choices, reducedMotion } from "../ui.js";
import { ROOM } from "../place.js";

const STEP = 0.25, END = 4, ARROW = 0.8;                                                             // beats between leaves; the last one; beats shown by an arrow
export async function mount(root) {
  const s = ROOM, box = boxOf(s), t2 = { ...s.turning.curvature, form: "curvature" }, RULERS = { both: settings(s), turning: settings(s, { gamma: t2.gamma }) }, unit = t2.clock * s.L0 / s.vmax, span = (lo, hi, n) => Float64Array.from({ length: n }, (_, i) => lo + (hi - lo) * i / (n - 1)), xs = span(0, 47, 72), ys = span(-25, 25, 77), xr = span(0, 47, 40), yr = span(-25, 25, 43);      // the leaves behind are drawn from a coarser grid
  const st = { ruler: "both", t: 1.3, playing: false, spot: [29, 10], P: [{ p: [17, 11], v: [0.62, -0.12], color: ORANGE }, { p: [30, -6], v: [0.1, 0.5], color: BLUE }] }; let hold = null, last = 0;
  const bar = root.appendChild(el(`<div class="fig-bar"><button class="btn" type="button">Grow</button><input type="range" min="0" max="${END}" step="0.01" aria-label="Arrival time of the highlighted leaves" style="flex:1 1 160px"><span class="key"><i class="a"></i>Orange’s leaf</span><span class="key"><i class="d"></i>Blue’s leaf</span></div>`)), [button, scrub] = bar.children;
  bar.append(choices({ name: "leaf-ruler", legend: "Ruler", options: [["both", "Momentum and walls"], ["turning", "Turning and walls"]], value: "both", onChange: (v) => { st.ruler = v; cache = null; draw(); } }));
  const canvas = root.appendChild(el(`<div class="walk"><canvas tabindex="0" role="application"></canvas></div>`)).firstElementChild;
  const read = root.appendChild(el(`<dl class="readouts"><div><dt>Marked spot, orange’s leaf</dt><dd></dd></div><div><dt>Marked spot, blue’s leaf</dt><dd></dd></div><div><dt>So it belongs to</dt><dd></dd></div></dl>`)).querySelectorAll("dd");
  const vel = (q) => [q.v[0] * s.vmax, q.v[1] * s.vmax]; let cache = null;
  const time = (q, x) => (st.ruler === "turning" ? turning(q.p, vel(q), x, RULERS.turning, box, t2).time * unit : timeTo(q.p, vel(q), x, s, RULERS.both, box));
  const flat = stretchedCourt(RULERS.turning, box, -40, 5), court = (q, e) => [flat.X.back(flat.X(q.p[0]) + e[0]), flat.Y.back(flat.Y(q.p[1]) + e[1])];
  const leaf = (m, t) => (st.ruler === "turning" ? turningLeaf(cache.shape[m], t / unit).map((ring) => [...ring, ring[0]].map((e) => court(st.P[m], e))) : contour(cache.T[m], xs, ys, t));
  const way = (q, x) => { if (st.ruler === "turning") return turningPath(q.p, turning(q.p, vel(q), x, RULERS.turning, box, t2), RULERS.turning, box, 40); const { y } = logMap(q.p, x, RULERS.both, box); return Array.from({ length: 21 }, (_, i) => expMap(q.p, [y[0] * i / 20, y[1] * i / 20], RULERS.both, box)); };
  const layers = () => {                                                                             // the leaves and the frontier, recomputed only when a player moves
    const old = cache, keep = (m) => old && old.key[m] === String(st.P[m].p), T = st.P.map((q, m) => (keep(m) ? old.T[m] : st.ruler === "turning" ? turningGrid(q.p, vel(q), s, RULERS.turning, box, t2, xs, ys) : timeGrid(q.p, vel(q), s, RULERS.both, box, xs, ys))), gap = T[0].map((z, i) => z - T[1][i]);
    cache = { T, key: st.P.map((q) => String(q.p)), shape: st.P.map((q, m) => (st.ruler !== "turning" ? null : keep(m) ? old.shape[m] : turningProfile(q.p, vel(q), RULERS.turning, box, t2))) };
    cache.leaves = st.P.map((q, m) => { if (keep(m)) return old.leaves[m]; if (st.ruler === "turning") return Array.from({ length: END / STEP }, (_, i) => leaf(m, STEP * (i + 1))); const rough = timeGrid(q.p, vel(q), s, RULERS.both, box, xr, yr); return Array.from({ length: END / STEP }, (_, i) => contour(rough, xr, yr, STEP * (i + 1))); });
    cache.frontier = contour(gap, xs, ys, 0).map((pts) => pts.map((q) => [q, time(st.P[0], q)]));
  };
  const draw = sharpCanvas(canvas, 1.28, (ctx, w, h) => {
    if (!cache || st.P.some((q, m) => cache.key[m] !== String(q.p))) layers();
    const V = view(s, w, h, 10); ctx.fillStyle = "#faf8f2"; const [x0, y0] = V.to([47, 25]), [x1, y1] = V.to([0, -25]); ctx.fillRect(x0, y0, x1 - x0, y1 - y0); drawCourt(ctx, "room", V.to);
    ctx.lineJoin = ctx.lineCap = "round"; ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
    cache.leaves.forEach((set, m) => { ctx.strokeStyle = st.P[m].color; ctx.lineWidth = 1; ctx.globalAlpha = 0.34; ctx.beginPath(); for (const leaf of set) for (const pts of leaf) trace(ctx, pts, V.to); ctx.stroke(); }); ctx.globalAlpha = 1;
    for (const line of cache.frontier) {                                                             // dotted where the growing leaves have not met yet
      ctx.beginPath(); trace(ctx, line.map((q) => q[0]), V.to); ctx.setLineDash([1, 6]); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); let pen = false; for (const [q, t] of line) { const [a, b] = V.to(q); if (t <= st.t) { if (pen) ctx.lineTo(a, b); else ctx.moveTo(a, b); pen = true; } else pen = false; } ctx.lineWidth = 3; ctx.stroke();
    }
    if (st.t > 0.02) st.P.forEach((q, m) => { ctx.beginPath(); for (const pts of leaf(m, st.t)) trace(ctx, pts, V.to); ctx.strokeStyle = q.color; ctx.lineWidth = 3; ctx.stroke(); });
    for (const q of st.P) { ctx.beginPath(); trace(ctx, way(q, st.spot), V.to); ctx.strokeStyle = q.color; ctx.lineWidth = 1.8; ctx.setLineDash([5, 5]); ctx.stroke(); ctx.setLineDash([]); } ctx.restore();
    for (const line of cache.frontier) for (let i = 1; i < line.length; i++) if ((line[i - 1][1] - st.t) * (line[i][1] - st.t) <= 0) { const [a, b] = V.to(line[i][0]); ctx.beginPath(); ctx.arc(a, b, 5.5, 0, 7); ctx.fillStyle = INK; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke(); }
    st.P.forEach((q, m) => { const [a, b] = V.to(q.p), v = vel(q); arrow(ctx, [a, b], V.to([q.p[0] + v[0] * ARROW, q.p[1] + v[1] * ARROW]), INK, 2.2, 9); ctx.beginPath(); if (m) ctx.roundRect(a - 8, b - 8, 16, 16, 3); else ctx.arc(a, b, 9, 0, 7); ctx.fillStyle = q.color; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke(); });
    const [sx, sy] = V.to(st.spot), t = st.P.map((q) => time(q, st.spot)); ctx.beginPath(); ctx.arc(sx, sy, 5, 0, 7); ctx.fillStyle = PAPER; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.arc(sx, sy, 1.5, 0, 7); ctx.fillStyle = INK; ctx.fill();
    ctx.font = "600 12px Inter, sans-serif"; const text = `τ = ${st.t.toFixed(2)}`, tw = ctx.measureText(text).width + 12; ctx.fillStyle = INK; ctx.fillRect(x0 + 8, y1 - 30, tw, 21); ctx.fillStyle = PAPER; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(text, x0 + 14, y1 - 19);
    t.forEach((z, m) => { read[m].textContent = `${z.toFixed(2)} beats`; }); read[2].textContent = Math.abs(t[0] - t[1]) < 0.02 ? "neither: a tie" : t[0] < t[1] ? "orange" : "blue"; scrub.value = st.t;
    canvas.setAttribute("aria-label", `A room with an orange agent and a blue one, each surrounded by curves of equal arrival time. At ${st.t.toFixed(2)} beats the two curves cross on the frontier. The marked spot is ${read[0].textContent} from orange and ${read[1].textContent} from blue. Arrow keys move the spot.`);
  });
  const keep = ([x, y]) => [Math.min(Math.max(x, 1), 46), Math.min(Math.max(y, -24), 24)];
  const at = (e) => { const r = canvas.getBoundingClientRect(), V = view(s, r.width, r.height, 10), px = [e.clientX - r.left, e.clientY - r.top], far = (p) => { const [a, b] = V.to(p); return Math.hypot(a - px[0], b - px[1]); }; return { q: keep(V.from(px)), on: far(st.P[0].p) < 22 ? 0 : far(st.P[1].p) < 22 ? 1 : "spot" }; };
  canvas.addEventListener("pointerdown", (e) => { const { q, on } = at(e); hold = on; canvas.setPointerCapture(e.pointerId); if (on === "spot") { st.spot = q; draw(); } });
  canvas.addEventListener("pointermove", (e) => { const { q, on } = at(e); if (hold === null) { canvas.style.cursor = on === "spot" ? "crosshair" : "grab"; return; } if (hold === "spot") st.spot = q; else st.P[hold].p = q; draw(); });
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { hold = null; });
  canvas.addEventListener("touchstart", (e) => { if (e.touches.length === 1 && at(e.touches[0]).on !== "spot") e.preventDefault(); }, { passive: false });
  canvas.addEventListener("keydown", (e) => { const d = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, 1], ArrowRight: [0, -1] }[e.key]; if (d) { e.preventDefault(); st.spot = keep([st.spot[0] + d[0], st.spot[1] + d[1]]); draw(); } });
  const tick = (now) => { if (!st.playing) return; st.t = Math.min(END, st.t + Math.min(Math.max(now - last, 0) / 1000, 0.05) * 0.8); last = now; draw(); if (st.t >= END) { st.playing = false; button.textContent = "Grow"; } else requestAnimationFrame(tick); };
  button.addEventListener("click", () => { if (reducedMotion()) { st.t = END; draw(); return; } st.playing = !st.playing; button.textContent = st.playing ? "Pause" : "Grow"; if (st.playing) { if (st.t >= END) st.t = 0; last = performance.now(); requestAnimationFrame(tick); } });
  scrub.addEventListener("input", () => { st.playing = false; button.textContent = "Grow"; st.t = +scrub.value; draw(); });
}
