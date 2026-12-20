// Figure 10. One agent on open floor: the leaves of a ruler that charges for turning, and the two arrows that say where a
// spot is. On the momentum ruler one arrow is enough.
import { settings, turning, turningPath, turningProfile, turningLeaf, turningSaddles } from "../geometry.js";
import { sharpCanvas, trace, arrow, INK, PAPER, ORANGE, BLUE, SLATE } from "../court.js";
import { el, slider, choices } from "../ui.js";
import { ROOM } from "../place.js";

const WIDE = 34, STEP = 0.25, END = 3;                                                               // feet across; beats between leaves; the last one
export async function mount(root) {
  const s = ROOM, tc = { ...s.turning.curvature, form: "curvature" }, M = { turning: { c: settings(s, { gamma: tc.gamma, kappa: 0 }), unit: tc.clock * s.L0 / s.vmax }, momentum: { c: settings(s, { kappa: 0 }), unit: s.clock * s.L0 / s.vmax } };
  const st = { ruler: "turning", speed: 0.8, t: 1.4, q: [6.5, -7.5] }, O = [0, 0]; let hold = false;
  const bar = root.appendChild(el(`<div class="fig-bar"></div>`)); bar.append(choices({ name: "steer-ruler", legend: "Ruler", options: [["turning", "Turning"], ["momentum", "Momentum"]], value: "turning", onChange: (v) => { st.ruler = v; draw(); } }));
  const pace = slider({ label: "Speed", min: 0, max: 1, step: 0.01, value: st.speed, format: (x) => (x ? `${Math.round(100 * x)}% of top` : "standing"), onInput: (x) => { st.speed = x; draw(); } }), clock = slider({ label: "Thick leaf, τ", min: 0.1, max: END, step: 0.01, value: st.t, format: (x) => `${x.toFixed(2)} beats`, onInput: (x) => { st.t = x; draw(); } });
  for (const q of [pace, clock]) { q.node.style.width = "170px"; bar.append(q.node); }
  const canvas = root.appendChild(el(`<div class="walk"><canvas tabindex="0" role="img"></canvas></div>`)).firstElementChild;
  const read = root.appendChild(el(`<dl class="readouts"><div><dt>First arrow, in spacings</dt><dd></dd></div><div><dt>Second arrow</dt><dd></dd></div><div><dt>Time to the spot</dt><dd></dd></div></dl>`)).querySelectorAll("dd");
  const frame = (w, h) => { const k = w / WIDE, o = [w / 2, h * 0.62]; return { k, to: ([x, y]) => [o[0] - k * y, o[1] - k * x], from: ([u, v]) => [(o[1] - v) / k, (o[0] - u) / k] }; };
  const say = ([x, y]) => { const d = Math.hypot(x, y), a = Math.round(Math.atan2(y, x) * 180 / Math.PI); return d < 0.05 ? "none" : `${(d / ROOM.L0).toFixed(1)}, ${Math.abs(a) < 3 ? "ahead" : Math.abs(a) > 177 ? "back" : `${Math.abs(a)}° ${a > 0 ? "left" : "right"}`}`; };
  const draw = sharpCanvas(canvas, 1.5, (ctx, w, h) => {
    const { to, k } = frame(w, h), { c, unit } = M[st.ruler], v = [st.speed * s.vmax, 0], bends = st.ruler === "turning", L0 = s.L0, shape = bends ? turningProfile(O, v, c, null, tc) : null;
    const leaf = (t) => bends ? turningLeaf(shape, t / unit).map((ring) => ring.map((e) => [e[0] * L0, e[1] * L0])) : [Array.from({ length: 180 }, (_, i) => { const a = Math.PI * i / 90, d = L0 * t / unit / (1 - c.gamma * st.speed * Math.cos(a)); return [d * Math.cos(a), d * Math.sin(a)]; })];
    const ring = (t) => { ctx.beginPath(); for (const pts of leaf(t)) trace(ctx, pts, to, true); };
    ctx.lineJoin = ctx.lineCap = "round"; ring(st.t); ctx.fillStyle = "#f6c09a55"; ctx.fill("evenodd");
    ctx.strokeStyle = "#b84300"; ctx.lineWidth = 1; ctx.globalAlpha = 0.38; for (let i = 1; i <= Math.round(END / STEP); i++) { ring(i * STEP); ctx.stroke(); } ctx.globalAlpha = 1;
    const cross = bends && st.speed > 0.02 ? turningSaddles(shape) : [];
    if (cross.length) { ring(cross[0].tau * unit * 1.0004); ctx.strokeStyle = SLATE; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]); }
    ring(st.t); ctx.strokeStyle = ORANGE; ctx.lineWidth = 3; ctx.stroke();
    const r = bends ? turning(O, v, st.q, c, null, tc) : null, m0 = r ? [(r.E[0] + r.D[0]) * L0, (r.E[1] + r.D[1]) * L0] : [0, 0], way = r ? turningPath(O, r, c, null, 40) : [O, st.q];
    ctx.beginPath(); trace(ctx, way, to); ctx.strokeStyle = PAPER; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
    if (bends) { if (Math.hypot(...m0) > 0.3) arrow(ctx, to(O), to(m0), BLUE, 3, 11); if (Math.hypot(st.q[0] - m0[0], st.q[1] - m0[1]) > 0.3) arrow(ctx, to(m0), to(st.q), "#8b5cc2", 3, 11); } else arrow(ctx, to(O), to(st.q), BLUE, 3, 11);
    for (const z of cross) { const [a, b] = to([z.at[0] * L0, z.at[1] * L0]); ctx.strokeStyle = PAPER; ctx.lineWidth = 5; for (const pass of [0, 1]) { ctx.beginPath(); ctx.moveTo(a - 4.5, b - 4.5); ctx.lineTo(a + 4.5, b + 4.5); ctx.moveTo(a + 4.5, b - 4.5); ctx.lineTo(a - 4.5, b + 4.5); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; } }
    const [px, py] = to(O), [qx, qy] = to(st.q); ctx.beginPath(); ctx.arc(px, py, 8, 0, 7); ctx.fillStyle = ORANGE; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.arc(qx, qy, 6, 0, 7); ctx.fillStyle = PAPER; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke(); ctx.beginPath(); ctx.arc(qx, qy, 1.8, 0, 7); ctx.fillStyle = INK; ctx.fill();
    const tag = (p, text, color, dx, dy, align) => { ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = align; ctx.textBaseline = "middle"; const tw = ctx.measureText(text).width + 8, x = p[0] + dx, y = p[1] + dy; ctx.fillStyle = "#fffefbd8"; ctx.fillRect(align === "right" ? x - tw + 4 : x - 4, y - 8, tw, 16); ctx.fillStyle = color; ctx.fillText(text, x, y); };
    if (bends && st.speed > 0.1) { const mid = to([m0[0] * 0.55, m0[1] * 0.55]), far = to([(m0[0] + st.q[0]) / 2, (m0[1] + st.q[1]) / 2]), side = st.q[1] > 0 ? 1 : -1; tag(mid, "first", "#1f5fae", side * 10, 0, side > 0 ? "left" : "right"); tag(far, "second", "#6f3fa8", side * -10, -10, side > 0 ? "right" : "left"); }
    const t = bends ? r.time * unit : unit * (Math.hypot(...st.q) - c.gamma * st.speed * st.q[0]) / L0;
    read[0].textContent = bends ? (st.speed ? say(m0) : "none: standing still") : say(st.q); read[1].textContent = bends ? say([st.q[0] - m0[0], st.q[1] - m0[1]]) : "not needed"; read[2].textContent = `${t.toFixed(2)} beats`;
    canvas.setAttribute("aria-label", `An agent heading up the page at ${Math.round(100 * st.speed)} percent of top speed, with curves of equal arrival time. First arrow ${read[0].textContent}, second arrow ${read[1].textContent}, time ${read[2].textContent}. Arrow keys move the spot.`);
  });
  const at = (e) => { const b = canvas.getBoundingClientRect(), V = frame(b.width, b.height), px = [Math.min(Math.max(e.clientX - b.left, 8), b.width - 8), Math.min(Math.max(e.clientY - b.top, 8), b.height - 8)], q = V.from(px), z = V.to(st.q); return { q: Math.hypot(...q) < 0.6 ? [0.6, 0] : q, on: Math.hypot(px[0] - z[0], px[1] - z[1]) < 24 }; };
  canvas.addEventListener("pointerdown", (e) => { const { q, on } = at(e); if (on || e.pointerType !== "touch") { hold = true; st.q = q; canvas.setPointerCapture(e.pointerId); draw(); } });
  canvas.addEventListener("pointermove", (e) => { const { q, on } = at(e); if (hold) { st.q = q; draw(); } else canvas.style.cursor = on ? "grab" : "crosshair"; });
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { hold = false; });
  canvas.addEventListener("touchstart", (e) => { if (e.touches.length === 1 && at(e.touches[0]).on) e.preventDefault(); }, { passive: false });
  canvas.addEventListener("keydown", (e) => { const d = { ArrowUp: [0.5, 0], ArrowDown: [-0.5, 0], ArrowLeft: [0, 0.5], ArrowRight: [0, -0.5] }[e.key]; if (d) { e.preventDefault(); st.q = [st.q[0] + d[0], st.q[1] + d[1]]; if (Math.hypot(...st.q) < 0.6) st.q = [0.6, 0]; draw(); } });
}
