// Figure 19. A landscape made of parts: wells, hills, wells that lean and whirlpools, each one a kernel on the floor.
import { boxOf, settings, stretchedCourt } from "../geometry.js";
import { kernel } from "../field.js";
import { sharpCanvas, view, drawCourt, trace, shade, relief, contour, INK, PAPER, BLUE, ORANGE } from "../court.js";
import { el, slider, choices, reducedMotion } from "../ui.js";
import { ROOM } from "../place.js";

const NAMES = { well: "Well", hill: "Hill", lean: "Leaning well", spin: "Whirlpool" }, PAD = 10;
const P = (kind, x, y, size, width, angle = 0) => ({ kind, at: [x, y], size, width, angle });
const START = { driver: [P("lean", 27, -4, 1.1, 1.3, 0.35)], rim: [P("well", 41.75, 0, 1.1, 2.4), P("hill", 37, 1, 1.0, 0.8)], shooter: [P("well", 41, 21, 0.9, 1.1), P("well", 24, -3, 0.9, 1.1)], net: [P("hill", 36, 0, 0.8, 0.9), P("spin", 36, 0, 1.2, 1.3)] };
// A part as the weights of a kernel: monopole c, dipole D (stretched components), curl b
export const weights = ({ kind, size, angle, width }) => ({ c: kind === "hill" ? size : kind === "spin" ? 0 : -size, D: kind === "lean" ? [-size * width * 0.75 * Math.cos(angle), -size * width * 0.75 * Math.sin(angle)] : null, b: kind === "spin" ? size : 0 });
// Height U and the velocity -g^-1 grad U + J grad Psi at a court point, in spacings per unit of flow time
export function field(x, parts, S) {
  const e = [S.X(x[0]), S.Y(x[1])], h = 1e-3, sx = (S.X(x[0] + h) - S.X(x[0] - h)) / (2 * h), sy = (S.Y(x[1] + h) - S.Y(x[1] - h)) / (2 * h); let U = 0, g = [0, 0], q = [0, 0];      // sx, sy: stretched lengths per foot
  for (const p of parts) { const E = [S.X(p.at[0]) - e[0], S.Y(p.at[1]) - e[1]], w = weights(p), k = kernel(E, p.width, w.c, w.D); U += k.U; g[0] += k.g[0]; g[1] += k.g[1]; if (w.b) { const r = kernel(E, p.width, w.b); q[0] += r.g[0]; q[1] += r.g[1]; } }
  return { U, v: [(-g[0] - q[1]) / sx, (-g[1] + q[0]) / sy], pull: Math.hypot(g[0], g[1]) };          // feet per unit of flow time
}

export async function mount(root) {
  const s = ROOM, S = stretchedCourt(settings(s), boxOf(s)), st = { parts: START.driver.map((p) => ({ ...p })), on: 0, mouse: null, team: null }; let hold = null;
  const nx = 64, ny = 68, xs = Float64Array.from({ length: nx }, (_, i) => 47 * i / (nx - 1)), ys = Float64Array.from({ length: ny }, (_, j) => -25 + 50 * j / (ny - 1));
  const bar = root.appendChild(el(`<div class="fig-bar"></div>`)); bar.append(choices({ name: "build-start", legend: "Start from", options: [["driver", "Someone in a hurry"], ["shooter", "Two attractions"], ["rim", "A guarded prize"], ["net", "Around a hill"]], value: "driver", onChange: (v) => { st.parts = START[v].map((p) => ({ ...p })); st.on = 0; st.team = null; pick(); } }));
  const add = root.appendChild(el(`<div class="fig-bar"><span>Put down</span></div>`)); for (const [k, n] of Object.entries(NAMES)) { const b = add.appendChild(el(`<button class="btn" type="button"></button>`)); b.textContent = n; b.addEventListener("click", () => { if (st.parts.length >= 8) return; st.parts.push(P(k, 14 + 4 * (st.parts.length % 4), -12 + 8 * (st.parts.length % 4), 1, 1.1, 0.4)); st.on = st.parts.length - 1; pick(); }); }
  const drop = add.appendChild(el(`<button class="btn" type="button">Remove</button>`)); drop.addEventListener("click", () => { st.parts.splice(st.on, 1); st.on = Math.max(0, st.on - 1); pick(); });
  const canvas = root.appendChild(el(`<div class="walk"><canvas tabindex="0" role="application"></canvas></div>`)).firstElementChild, foot = root.appendChild(el(`<div class="fig-bar foot"><button class="btn" type="button">Let five walkers go</button></div>`)), go = foot.firstElementChild;
  const now = () => st.parts[st.on], size = slider({ label: "Strength", min: 0.1, max: 2, step: 0.05, value: 1, format: (x) => x.toFixed(1), onInput: (x) => { if (now()) now().size = x; draw(); } }), wide = slider({ label: "Width", min: 0.4, max: 2.6, step: 0.05, value: 1, format: (x) => `${x.toFixed(1)} spacings`, onInput: (x) => { if (now()) now().width = x; draw(); } }), lean = slider({ label: "Leans", min: -180, max: 180, step: 5, value: 0, format: (x) => (x === 0 ? "up" : `${Math.abs(x)}° ${x > 0 ? "left" : "right"}`), onInput: (x) => { if (now()) now().angle = x * Math.PI / 180; draw(); } });
  for (const z of [size, wide, lean]) { z.node.style.width = "130px"; foot.append(z.node); }
  const read = root.appendChild(el(`<dl class="readouts"><div><dt></dt><dd></dd></div><div><dt>Height there</dt><dd></dd></div><div><dt>Steepness there</dt><dd></dd></div></dl>`)), [where] = read.querySelectorAll("dt"), say = read.querySelectorAll("dd");
  let land = null;                                                                                    // the landscape without players, redrawn only when a part changes
  const ground = (ctx, w, h, V) => {
    const z = new Float64Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z[j * nx + i] = field([xs[i], ys[j]], st.parts, S).U;
    shade(ctx, z, nx, ny, relief(1.5), V.to, [0, -25, 47, 25]); ctx.save(); const [x0, y0] = V.to([47, 25]), [x1, y1] = V.to([0, -25]); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
    ctx.strokeStyle = "#1d272a"; ctx.globalAlpha = 0.16; ctx.lineWidth = 1; for (let l = -2.6; l <= 2.6; l += 0.2) { if (Math.abs(l) < 0.05) continue; ctx.beginPath(); for (const c of contour(z, xs, ys, l)) trace(ctx, c, V.to); ctx.stroke(); } ctx.globalAlpha = 1;
    for (let a = 0; a < 10; a++) for (let b = 0; b < 11; b++) {                                        // short paths of the flow, so that direction and speed can both be seen
      let p = [2.6 + 4.6 * a, -22.5 + 4.5 * b + (a % 2 ? 1.1 : -1.1)]; const pts = [p]; for (let i = 0; i < 10; i++) { const v = field(p, st.parts, S).v; p = [p[0] + 0.065 * v[0], p[1] + 0.065 * v[1]]; pts.push(p); }
      const A = V.to(pts[9]), B = V.to(pts[10]), len = pts.slice(1).reduce((q, r, i) => q + Math.hypot(r[0] - pts[i][0], r[1] - pts[i][1]), 0) * V.k; if (len < 2.5) continue;
      ctx.globalAlpha = Math.min(0.25 + len / 30, 0.8); ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 1.3; ctx.beginPath(); trace(ctx, pts, V.to); ctx.stroke(); const t = Math.atan2(B[1] - A[1], B[0] - A[0]); ctx.beginPath(); ctx.moveTo(B[0] + 4 * Math.cos(t), B[1] + 4 * Math.sin(t)); ctx.lineTo(B[0] + 3 * Math.cos(t + 2.2), B[1] + 3 * Math.sin(t + 2.2)); ctx.lineTo(B[0] + 3 * Math.cos(t - 2.2), B[1] + 3 * Math.sin(t - 2.2)); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.restore(); drawCourt(ctx, "room", V.to);
  };
  const draw = sharpCanvas(canvas, 1.22, (ctx, w, h) => {
    const V = view(s, w, h, PAD), key = JSON.stringify([st.parts, canvas.width, canvas.height]); if (!land || land.key !== key) { const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height; const g = c.getContext("2d"); g.scale(c.width / w, c.height / h); ground(g, w, h, V); land = { key, c }; } ctx.drawImage(land.c, 0, 0, w, h);
    if (st.team) for (const tr of st.team) { ctx.beginPath(); trace(ctx, tr, V.to); ctx.strokeStyle = BLUE; ctx.lineWidth = 2; ctx.stroke(); const [a, b] = V.to(tr[tr.length - 1]); ctx.beginPath(); ctx.roundRect(a - 7, b - 7, 14, 14, 3); ctx.fillStyle = BLUE; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke(); }
    st.parts.forEach((p, i) => { const [a, b] = V.to(p.at), on = i === st.on; if (p.kind === "lean") { const [c, d] = V.to([p.at[0] + 3.4 * Math.cos(p.angle), p.at[1] + 3.4 * Math.sin(p.angle)]); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke(); } ctx.beginPath(); ctx.arc(a, b, on ? 9 : 7, 0, 7); ctx.fillStyle = p.kind === "hill" ? "#b27a1e" : p.kind === "spin" ? "#8b5cc2" : "#3f565f"; ctx.fill(); ctx.strokeStyle = on ? INK : PAPER; ctx.lineWidth = on ? 3 : 2; ctx.stroke(); ctx.fillStyle = PAPER; ctx.font = "600 11px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(p.kind === "hill" ? "+" : p.kind === "spin" ? "↻" : "−", a, b + 0.5); });
    const p = now(), at = st.mouse || (p && [p.at[0] - p.width * s.L0, p.at[1]]) || [20, 0], f = field(at, st.parts, S); if (!st.mouse && p) { const [a, b] = V.to(at); ctx.beginPath(); ctx.arc(a, b, 4, 0, 7); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke(); }
    where.textContent = st.mouse ? "Spot" : "Spot (small ring)"; say[0].textContent = st.mouse ? "under the pointer" : p ? "one width away" : "mid-floor"; say[1].textContent = f.U.toFixed(2).replace("-", "−"); say[2].textContent = f.pull.toFixed(2);
    canvas.setAttribute("aria-label", `A room drawn as a landscape with ${st.parts.length} part${st.parts.length === 1 ? "" : "s"}: ${st.parts.map((q) => NAMES[q.kind].toLowerCase()).join(", ") || "flat"}. ${p ? `${NAMES[p.kind]} ${st.on + 1} is selected. Arrow keys move it, N selects the next.` : ""}`);
  });
  const pick = () => { const p = now(); drop.disabled = !p; if (p) { size.set(p.size); wide.set(p.width); lean.set(Math.round(p.angle * 180 / Math.PI)); } lean.enable(!!p && p.kind === "lean"); draw(); };
  const release = () => { const D = [[10, -15], [12, 2], [14, 17], [33, 14], [33, -15]], run = (n) => D.map((d) => { let p = d; const out = [p]; for (let i = 0; i < n; i++) { const v = field(p, st.parts, S).v; p = [Math.min(Math.max(p[0] + 0.02 * v[0], 0.5), 46.5), Math.min(Math.max(p[1] + 0.02 * v[1], -24.5), 24.5)]; out.push(p); } return out; }); if (reducedMotion()) { st.team = run(260); draw(); return; } const full = run(260), t0 = performance.now(), mine = (st.run = {}); const tick = (t) => { if (st.run !== mine || !st.team) return; const n = Math.min(261, 2 + Math.floor((t - t0) / 12)); st.team = full.map((q) => q.slice(0, n)); draw(); if (n < 261) requestAnimationFrame(tick); }; st.team = full.map((q) => q.slice(0, 1)); requestAnimationFrame(tick); };
  go.addEventListener("click", release);
  const keep = ([x, y]) => [Math.min(Math.max(x, 1), 46), Math.min(Math.max(y, -24), 24)], at = (e) => { const r = canvas.getBoundingClientRect(), V = view(s, r.width, r.height, PAD), px = [e.clientX - r.left, e.clientY - r.top]; let on = null, d = 20; st.parts.forEach((p, i) => { const [a, b] = V.to(p.at), m = Math.hypot(a - px[0], b - px[1]); if (m < d || (m === d && i === st.on)) { d = m; on = i; } }); return { q: keep(V.from(px)), on }; };
  canvas.addEventListener("pointerdown", (e) => { const { on } = at(e); if (on === null) return; hold = st.on = on; st.team = null; canvas.setPointerCapture(e.pointerId); pick(); });
  canvas.addEventListener("pointermove", (e) => { const { q, on } = at(e); if (hold !== null) { st.parts[hold].at = q; st.mouse = null; } else { canvas.style.cursor = on === null ? "crosshair" : "grab"; if (e.pointerType !== "mouse") return; st.mouse = q; } draw(); });
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { hold = null; }); canvas.addEventListener("pointerleave", () => { if (st.mouse) { st.mouse = null; draw(); } });
  canvas.addEventListener("touchstart", (e) => { if (e.touches.length === 1 && at(e.touches[0]).on !== null) e.preventDefault(); }, { passive: false });
  canvas.addEventListener("keydown", (e) => { const d = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, 1], ArrowRight: [0, -1] }[e.key], p = now(); if (d && p) { e.preventDefault(); p.at = keep([p.at[0] + d[0], p.at[1] + d[1]]); st.team = null; draw(); } else if ((e.key === "n" || e.key === "N") && st.parts.length) { st.on = (st.on + 1) % st.parts.length; pick(); } });
  pick();
}
