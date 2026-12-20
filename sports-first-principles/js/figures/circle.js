// Figure 2. Two points on a round track. Straight Euclidean steps between them add up to the distance along the track.
import { sharpCanvas, INK, PAPER, ORANGE, SLATE } from "../court.js";
import { el, slider } from "../ui.js";

export const R = 50;                                                                                 // the track's radius, meters
// The way round from angle a to angle b, signed, never more than half a turn
export const between = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
// n equal straight steps from a to b with their ends on the circle: the points, and their total length
export function steps(a, b, n) { const t = between(a, b); return { pts: Array.from({ length: n + 1 }, (_, i) => [R * Math.cos(a + t * i / n), R * Math.sin(a + t * i / n)]), total: n * 2 * R * Math.abs(Math.sin(t / (2 * n))) }; }

export async function mount(root) {
  const st = { a: 3.75, b: 0.35, n: 1 }; let hold = null;
  const bar = root.appendChild(el(`<div class="fig-bar"></div>`)), many = slider({ label: "Number of steps", min: 1, max: 24, step: 1, value: st.n, format: (x) => `${x}`, onInput: (x) => { st.n = x; draw(); } }); many.node.style.flex = "1 1 200px"; bar.append(many.node);
  const canvas = root.appendChild(el(`<div class="walk"><canvas tabindex="0" role="application"></canvas></div>`)).firstElementChild;
  const read = root.appendChild(el(`<dl class="readouts"><div><dt>Straight across, like Euclid</dt><dd></dd></div><div><dt>Adding up the steps</dt><dd></dd></div><div><dt>Along the track, R × angle</dt><dd></dd></div></dl>`)).querySelectorAll("dd");
  const frame = (w, h) => { const k = (h / 2 - 30) / R, o = [w / 2, h / 2]; return { k, o, to: ([x, y]) => [o[0] + k * x, o[1] - k * y], angle: ([u, v]) => Math.atan2(o[1] - v, u - o[0]) }; };
  const draw = sharpCanvas(canvas, innerWidth < 760 ? 1.3 : 1.85, (ctx, w, h) => {
    const F = frame(w, h), t = between(st.a, st.b), S = steps(st.a, st.b, st.n), arc = (from, turn, color, width) => { ctx.beginPath(); ctx.arc(...F.o, F.k * R, -from, -(from + turn), turn > 0); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); };
    ctx.beginPath(); ctx.arc(...F.o, F.k * (R - 5), 0, 7); ctx.fillStyle = "#d3e2e8"; ctx.fill(); ctx.beginPath(); ctx.arc(...F.o, F.k * R, 0, 7); ctx.strokeStyle = "#e3d3b4"; ctx.lineWidth = F.k * 9; ctx.stroke(); ctx.lineCap = "butt"; arc(st.a, t, "#1d272a", 2); ctx.lineCap = ctx.lineJoin = "round";
    const mid = st.a + t / 2, lab = (text, p, color, align = "center") => { ctx.font = "500 12px Inter, sans-serif"; ctx.textAlign = align; ctx.textBaseline = "middle"; const tw = ctx.measureText(text).width + 8, [x, y] = F.to(p); ctx.fillStyle = "#fffefbd8"; ctx.fillRect(align === "left" ? x - 4 : align === "right" ? x - tw + 4 : x - tw / 2, y - 8, tw, 16); ctx.fillStyle = color; ctx.fillText(text, x, y); };
    ctx.beginPath(); for (const q of [st.a, st.b]) { ctx.moveTo(...F.o); ctx.lineTo(...F.to([R * Math.cos(q), R * Math.sin(q)])); } ctx.setLineDash([2, 4]); ctx.strokeStyle = "#4a535688"; ctx.lineWidth = 1.2; ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(...F.o, 16, -st.a, -(st.a + t), t > 0); ctx.strokeStyle = SLATE; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); S.pts.forEach((p, i) => (i ? ctx.lineTo(...F.to(p)) : ctx.moveTo(...F.to(p)))); ctx.strokeStyle = PAPER; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = ORANGE; ctx.lineWidth = 3; ctx.stroke(); S.pts.slice(1, -1).forEach((p) => { ctx.beginPath(); ctx.arc(...F.to(p), 3.5, 0, 7); ctx.fillStyle = PAPER; ctx.fill(); ctx.strokeStyle = ORANGE; ctx.lineWidth = 2; ctx.stroke(); });
    lab("pond", [0, -R * 0.45 * (Math.sin(mid) < 0 ? -1 : 1)], SLATE); const out = (R + 13) , m = [out * Math.cos(mid), out * Math.sin(mid)]; lab("the track", m, INK, Math.cos(mid) > 0.35 ? "left" : Math.cos(mid) < -0.35 ? "right" : "center");
    for (const [q, n] of [[st.a, "A"], [st.b, "B"]]) { const p = F.to([R * Math.cos(q), R * Math.sin(q)]); ctx.beginPath(); ctx.arc(...p, 11, 0, 7); ctx.fillStyle = INK; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = PAPER; ctx.font = "600 12px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(n, p[0], p[1] + 0.5); }
    const num = (x) => `${x.toFixed(1)} m`; read[0].textContent = num(2 * R * Math.abs(Math.sin(t / 2))); read[1].textContent = num(S.total); read[2].textContent = num(R * Math.abs(t)); canvas.setAttribute("aria-label", `A round track around a pond with two points on it. In ${st.n} straight step${st.n > 1 ? "s" : ""} the way from A to B adds up to ${num(S.total)}; along the track it is ${num(R * Math.abs(t))}. Arrow keys move B.`);
  });
  const at = (e) => { const r = canvas.getBoundingClientRect(), F = frame(r.width, r.height), px = [e.clientX - r.left, e.clientY - r.top], far = (q) => { const p = F.to([R * Math.cos(q), R * Math.sin(q)]); return Math.hypot(p[0] - px[0], p[1] - px[1]); }; return { angle: F.angle(px), on: far(st.a) < 24 ? "a" : far(st.b) < 24 ? "b" : null }; };
  canvas.addEventListener("pointerdown", (e) => { hold = at(e).on; if (hold) canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener("pointermove", (e) => { const { angle, on } = at(e); if (hold) { st[hold] = angle; draw(); } else canvas.style.cursor = on ? "grab" : "default"; }); for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { hold = null; });
  canvas.addEventListener("touchstart", (e) => { if (e.touches.length === 1 && at(e.touches[0]).on) e.preventDefault(); }, { passive: false }); canvas.addEventListener("keydown", (e) => { const d = { ArrowLeft: 0.06, ArrowUp: 0.06, ArrowRight: -0.06, ArrowDown: -0.06 }[e.key]; if (d) { e.preventDefault(); st.b += d; draw(); } });
}
