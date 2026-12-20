// Figure 25. One player's part of the landscape, taken out of the drive of Figure 24, and what it adds up to: their gravity.
import { boxOf } from "../geometry.js";
import { sharpCanvas, view, drawCourt, trace, shade, relief, contour, INK, PAPER, ORANGE, BLUE, SLATE } from "../court.js";
import { el, choices, reducedMotion, whenVisible } from "../ui.js";
import { wells, build, driver, atFrame, ATTACK, CORNER, LENGTH } from "./well.js";

const WING = 1, PURPLE = "#8b5cc2", WHO = { 0: "The driver", [CORNER]: "The corner shooter", [WING]: "A teammate at the arc" };
// Minus the integral of one well over the floor, in spacings squared. In stretched coordinates the area is plain, and a bump is a product
export function gravity(w, M, box) {
  const [x, y] = M.ex(w.at), n = 80, along = (lo, hi, m) => { const h = (hi - lo) / n; let z = 0; for (let i = 0; i < n; i++) z += Math.exp(-((lo + (i + 0.5) * h - m) ** 2) / (2 * w.sigma ** 2)); return z * h; };
  return -w.c * along(M.S.X(0), M.S.X(box.xHi), x) * along(M.S.Y(box.yLo), M.S.Y(box.yHi), y);
}
// Everybody's gravity at time t, as a multiple of what a teammate standing at the arc has
export function shares(t, s, M) { const W = wells(t, true, s.vmax), box = boxOf(s), g = W.map((w) => gravity(w, M, box)); return g.map((x) => x / g[WING]); }

export async function mount(root) {
  const s = (await (await fetch(new URL("../../data/constants.json", import.meta.url))).json()).basketball, M = build(s), track = M.simulate(true), st = { t: 3.1, who: 0, all: false, playing: false }; let last = 0;
  const nx = 60, ny = 64, xs = Float64Array.from({ length: nx }, (_, i) => 47 * i / (nx - 1)), ys = Float64Array.from({ length: ny }, (_, j) => -25 + 50 * j / (ny - 1)), line = Array.from({ length: 133 }, (_, i) => [i * LENGTH / 132, shares(i * LENGTH / 132, s, M)]), TOP = Math.ceil(Math.max(...line.map(([, g]) => Math.max(...g))));
  const bar = root.appendChild(el(`<div class="fig-bar"></div>`));
  bar.append(choices({ name: "gravity-show", legend: "Show", options: [["one", "One player’s well"], ["all", "Everyone’s"]], value: "one", onChange: (v) => { st.all = v === "all"; draw(); } }), choices({ name: "gravity-who", legend: "Player", options: [["0", "Driver"], [String(CORNER), "Corner shooter"], [String(WING), "Teammate at the arc"]], value: "0", onChange: (v) => { st.who = +v; draw(); } }));
  const court = root.appendChild(el(`<div class="walk"><canvas role="img"></canvas></div>`)).firstElementChild, plot = root.appendChild(el(`<div class="walk gravity-plot"><canvas role="img"></canvas></div>`)).firstElementChild;
  const foot = root.appendChild(el(`<div class="fig-bar foot"><button class="btn" type="button">Play</button><input type="range" min="0" max="${LENGTH}" step="0.01" aria-label="Time in the play" style="flex:1 1 160px"></div>`)), [play, scrub] = foot.children; scrub.value = st.t;
  const read = root.appendChild(el(`<dl class="readouts"><div><dt>Depth, next to a teammate’s</dt><dd></dd></div><div><dt>Width</dt><dd></dd></div><div><dt>Gravity, next to a teammate’s</dt><dd></dd></div></dl>`)).querySelectorAll("dd");
  const floor = sharpCanvas(court, 1.28, (ctx, w, h) => {
    const V = view(s, w, h, 10), W = wells(st.t, true, s.vmax), src = st.all ? W : [W[st.who]], z = new Float64Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z[j * nx + i] = M.field([xs[i], ys[j]], src).U;
    shade(ctx, z, nx, ny, relief(3.2), V.to, [0, -25, 47, 25]); ctx.save(); const [x0, y0] = V.to([47, 25]), [x1, y1] = V.to([0, -25]); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip(); ctx.strokeStyle = INK; ctx.globalAlpha = 0.18; ctx.lineWidth = 1; for (let l = -0.25; l > -4.5; l -= 0.5) { ctx.beginPath(); for (const c of contour(z, xs, ys, l)) trace(ctx, c, V.to); ctx.stroke(); } ctx.restore();
    drawCourt(ctx, "basketball", V.to, { line: "#1d272a60" });
    const at = ATTACK.map((a, j) => (j ? a : driver(st.t)));
    atFrame(track, st.t).forEach((p) => { const [a, b] = V.to(p); ctx.beginPath(); ctx.roundRect(a - 7.5, b - 7.5, 15, 15, 3); ctx.fillStyle = BLUE; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke(); });
    at.forEach((p, j) => { const [a, b] = V.to(p); ctx.beginPath(); ctx.arc(a, b, 8.5, 0, 7); ctx.fillStyle = ORANGE; ctx.fill(); ctx.strokeStyle = j === st.who ? INK : PAPER; ctx.lineWidth = j === st.who ? 3 : 2; ctx.stroke(); });
  });
  const value = (j) => shares(st.t, s, M)[j], chart = sharpCanvas(plot, root.clientWidth < 560 ? 2.1 : 4.1, (ctx, w, h) => {
    const L = 34, R = w - 16, T = 26, B = h - 24, X = (t) => L + (R - L) * t / LENGTH, Y = (g) => B - (B - T) * g / TOP; ctx.font = "12px Inter, sans-serif"; ctx.textBaseline = "middle";
    for (const g of [0, 1, 2, 4]) { if (g === 1) { ctx.fillStyle = SLATE; ctx.textAlign = "right"; ctx.fillText("1×", L - 6, Y(1)); continue; } ctx.strokeStyle = g ? "#1d272a14" : "#1d272a50"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(L, Y(g)); ctx.lineTo(R, Y(g)); ctx.stroke(); ctx.fillStyle = SLATE; ctx.textAlign = "right"; ctx.fillText(`${g}×`, L - 6, Y(g)); }
    ctx.textAlign = "center"; for (let t = 0; t <= LENGTH; t++) ctx.fillText(t ? String(t) : "0 s", X(t), B + 13); ctx.textAlign = "left"; ctx.fillText("Gravity, next to a teammate’s at the arc", L, 10);
    ctx.strokeStyle = "#1d272a66"; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(L, Y(1)); ctx.lineTo(R, Y(1)); ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = "#1d272a80"; ctx.beginPath(); ctx.moveTo(X(st.t), T); ctx.lineTo(X(st.t), B); ctx.stroke();
    for (const [j, color, name, when] of [[0, ORANGE, "Driver", 2.05], [CORNER, PURPLE, "Corner shooter", 2.3]]) {
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.beginPath(); line.forEach(([t, g], i) => { if (i) ctx.lineTo(X(t), Y(g[j])); else ctx.moveTo(X(t), Y(g[j])); }); ctx.stroke(); const g = value(j); ctx.beginPath(); ctx.arc(X(st.t), Y(g), 5, 0, 7); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke();
      const at = line.reduce((a, b) => (Math.abs(b[0] - when) < Math.abs(a[0] - when) ? b : a)), y = Y(at[1][j]) - 13; ctx.textAlign = j ? "center" : "right"; const tx = X(at[0]) - (j ? 0 : 10), tw = ctx.measureText(name).width, bx = j ? tx - tw / 2 : tx - tw; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(bx - 8, y, 3.5, 0, 7); ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 4; ctx.strokeText(name, tx, y); ctx.fillStyle = INK; ctx.fillText(name, tx, y);
    }
  });
  const draw = () => {
    const w = wells(st.t, true, s.vmax)[st.who], g = value(st.who); floor(); chart(); read[0].textContent = `${(-w.c).toFixed(1)}×`; read[1].textContent = `${(w.sigma * s.L0).toFixed(1)} ft`; read[2].textContent = `${g.toFixed(1)}×`;
    court.setAttribute("aria-label", `Half court ${st.t.toFixed(1)} seconds into the drive, shaded by ${st.all ? "everyone’s wells together" : `the well of ${WHO[st.who].toLowerCase()} alone`}. ${WHO[st.who]} has ${g.toFixed(1)} times the gravity of a teammate at the arc.`); plot.setAttribute("aria-label", `Gravity over the play. The driver goes from ${line[0][1][0].toFixed(1)} to ${Math.max(...line.map(([, q]) => q[0])).toFixed(1)} and back; the corner shooter from ${line[0][1][CORNER].toFixed(1)} to ${line.at(-1)[1][CORNER].toFixed(1)}.`);
  };
  const stop = () => { st.playing = false; play.textContent = "Play"; }, set = (t) => { st.t = Math.min(Math.max(t, 0), LENGTH); scrub.value = st.t; draw(); };
  const tick = (now) => { if (!st.playing) return; set(st.t + Math.min(Math.max(now - last, 0) / 1000, 0.05) * 0.8); last = now; if (st.t >= LENGTH) { stop(); return; } requestAnimationFrame(tick); };
  play.addEventListener("click", () => { if (st.playing) { stop(); return; } if (reducedMotion()) { set(st.t >= LENGTH ? 0 : st.t + 0.6); return; } if (st.t >= LENGTH) set(0); st.playing = true; play.textContent = "Pause"; last = performance.now(); requestAnimationFrame(tick); });
  scrub.addEventListener("input", () => { stop(); set(+scrub.value); }); whenVisible(root, (on) => { if (!on && st.playing) stop(); });
  const pick = (e) => { const r = plot.getBoundingClientRect(); stop(); set(LENGTH * (e.clientX - r.left - 34) / (r.width - 50)); }; let held = false;
  plot.addEventListener("pointerdown", (e) => { held = true; plot.setPointerCapture(e.pointerId); pick(e); }); plot.addEventListener("pointermove", (e) => { if (held) pick(e); }); for (const n of ["pointerup", "pointercancel"]) plot.addEventListener(n, () => { held = false; });
  draw();
}
