// Figure 5. How tightly a car, or a person, can turn at speed, and the shortest way to a spot (Dubins 1957).
import { sharpCanvas, trace, INK, PAPER, ORANGE } from "../court.js";
import { el, slider, choices } from "../ui.js";

const MPH = 5280 / 3600;                                                                            // feet per second
// grip: the largest sideways acceleration, ft/s^2. The car's is 0.8 g, a typical dry road; the runner's is the 95th
// percentile measured in athletes (half-court basketball, a_lat in finsler.CONSTANTS), and 12 ft/s a quick run.
const WHO = {
  car: { grip: 0.8 * 32.174, max: 45, min: 5, start: 30, unit: "mph", per: MPH, view: 330, target: [88, -100], far: "ft" },
  runner: { grip: 15.807, max: 12, min: 1, start: 12, unit: "ft/s", per: 1, view: 36, target: [10.6, -12], far: "ft" },
};

// Shortest path from the origin, heading along +x, to q with no demand on the arrival direction, never tighter than R.
export function drive(q, R, n = 60) {
  const s = q[1] >= 0 ? 1 : -1, y = q[1] * s, x = q[0], d = Math.hypot(x, y - R), arc = (c, r0, a0, a1) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [c[0] + r0 * Math.cos(a), c[1] + r0 * Math.sin(a)]; });
  let pts, length, tight = false;
  if (d >= R) {                                                                                     // steer, then straight on along the tangent
    const L = Math.sqrt(Math.max(d * d - R * R, 0)); let a = Math.atan2(x, R - y) - Math.acos(Math.min(1, R / d)); while (a < -1e-9) a += 2 * Math.PI;
    pts = [...arc([0, R], R, -Math.PI / 2, -Math.PI / 2 + a), [x, y]]; length = R * a + L;
  } else {                                                                                          // inside the turning circle: swing out the other way first
    tight = true; let best = null; const c1 = [0, -R], D = Math.hypot(x, y + R), m = (D * D + 4 * R * R - R * R) / (2 * D), h = Math.sqrt(Math.max(4 * R * R - m * m, 0)), u = [x / D, (y + R) / D];
    for (const k of [1, -1]) {
      const c2 = [c1[0] + m * u[0] - k * h * u[1], c1[1] + m * u[1] + k * h * u[0]], t1 = Math.atan2(c2[1] - c1[1], c2[0] - c1[0]); let a1 = Math.PI / 2 - t1; while (a1 < -1e-9) a1 += 2 * Math.PI;
      const b0 = t1 + Math.PI; let a2 = Math.atan2(y - c2[1], x - c2[0]) - b0; while (a2 < -1e-9) a2 += 2 * Math.PI;
      if (!best || a1 + a2 < best.a) best = { a: a1 + a2, pts: [...arc(c1, R, Math.PI / 2, Math.PI / 2 - a1), ...arc(c2, R, b0, b0 + a2)] };
    }
    pts = best.pts; length = R * best.a;
  }
  return { pts: pts.map(([a, b]) => [a, b * s]), length, tight };
}

export async function mount(root) {
  const st = { who: "car", speed: WHO.car.start, q: [...WHO.car.target] }; let hold = false;
  const bar = root.appendChild(el(`<div class="fig-bar"></div>`)), pace = slider({ label: "Speed", min: 5, max: 45, step: 0.5, value: 30, format: (x) => `${x.toFixed(0)} ${WHO[st.who].unit}`, onInput: (x) => { st.speed = x; draw(); } });
  bar.append(choices({ name: "who", legend: "Who", options: [["car", "A car"], ["runner", "A runner"]], value: "car", onChange: (v) => { const w = WHO[v]; st.who = v; st.q = [...w.target]; st.speed = w.start; Object.assign(pace.input, { min: w.min, max: w.max, step: v === "car" ? 0.5 : 0.1 }); pace.set(w.start); draw(); } }), pace.node); pace.node.style.width = "220px";
  const canvas = root.appendChild(el(`<div class="walk"><canvas tabindex="0" role="img"></canvas></div>`)).firstElementChild;
  const read = root.appendChild(el(`<dl class="readouts"><div><dt>Tightest turn, radius</dt><dd></dd></div><div><dt>Straight line to the spot</dt><dd></dd></div><div><dt>Shortest way there</dt><dd></dd></div></dl>`)).querySelectorAll("dd");
  const frame = (w, h) => { const k = w / WHO[st.who].view, o = [w / 2, h * 0.74]; return { k, to: ([x, y]) => [o[0] - k * y, o[1] - k * x], from: ([u, v]) => [(o[1] - v) / k, (o[0] - u) / k] }; };
  const draw = sharpCanvas(canvas, 1.75, (ctx, w, h) => {
    const W = WHO[st.who], v = st.speed * W.per, R = v * v / W.grip, { k, to } = frame(w, h), path = drive(st.q, R), step = st.who === "car" ? 25 : 2.5;
    ctx.strokeStyle = "#1d272a12"; ctx.lineWidth = 1; ctx.beginPath(); for (let x = (w / 2) % (k * step); x < w; x += k * step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); } for (let y = (h * 0.74) % (k * step); y < h; y += k * step) { ctx.moveTo(0, y); ctx.lineTo(w, y); } ctx.stroke();
    for (const s of [1, -1]) { ctx.beginPath(); ctx.arc(...to([0, s * R]), k * R, 0, 7); ctx.fillStyle = "#f6c09a66"; ctx.fill(); ctx.strokeStyle = "#b8430080"; ctx.setLineDash([3, 4]); ctx.stroke(); ctx.setLineDash([]); }
    ctx.beginPath(); trace(ctx, [[0, 0], st.q], to); ctx.setLineDash([2, 5]); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke(); ctx.setLineDash([]);
    ctx.lineJoin = ctx.lineCap = "round"; ctx.beginPath(); trace(ctx, path.pts, to); ctx.strokeStyle = PAPER; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = ORANGE; ctx.lineWidth = 3; ctx.stroke();
    const [cx, cy] = to([0, 0]), [qx, qy] = to(st.q);
    if (st.who === "car") { ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(cx - 8, cy - 16, 16, 32, 5); ctx.fill(); ctx.fillStyle = "#cfd9dc"; ctx.beginPath(); ctx.roundRect(cx - 6, cy - 9, 12, 7, 2); ctx.fill(); ctx.beginPath(); ctx.roundRect(cx - 6, cy + 6, 12, 5, 2); ctx.fill(); }
    else { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(cx, cy, 12, 6, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(cx, cy - 2, 5.5, 0, 7); ctx.fillStyle = ORANGE; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.beginPath(); ctx.arc(qx, qy, 7, 0, 7); ctx.fillStyle = PAPER; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke(); ctx.beginPath(); ctx.arc(qx, qy, 2, 0, 7); ctx.fillStyle = INK; ctx.fill();
    ctx.font = "500 12px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#b84300"; if (k * R > 46) for (const s of [1, -1]) { const [a, b] = to([0, s * R]); if (a > 30 && a < w - 30) ctx.fillText("can’t turn this tight", a, b); }
    const num = (x) => `${x < 10 ? x.toFixed(1) : x.toFixed(0)} ft`; read[0].textContent = num(R); read[1].textContent = num(Math.hypot(...st.q)); read[2].textContent = num(path.length) + (path.tight ? ", swinging wide" : "");
    canvas.setAttribute("aria-label", `A ${st.who} heading up the page at ${st.speed} ${W.unit} can turn no tighter than ${num(R)}. The shortest way to the marked spot is ${num(path.length)}. Arrow keys move the spot.`);
  });
  const where = (e) => { const r = canvas.getBoundingClientRect(), V = frame(r.width, r.height); return [V.from([Math.min(Math.max(e.clientX - r.left, 8), r.width - 8), Math.min(Math.max(e.clientY - r.top, 8), r.height - 8)]), Math.hypot(e.clientX - r.left - V.to(st.q)[0], e.clientY - r.top - V.to(st.q)[1]) < 24]; };
  canvas.addEventListener("pointerdown", (e) => { const [q, on] = where(e); if (on || e.pointerType !== "touch") { hold = true; st.q = q; canvas.setPointerCapture(e.pointerId); draw(); } });
  canvas.addEventListener("pointermove", (e) => { const [q, on] = where(e); if (hold) { st.q = q; draw(); } else canvas.style.cursor = on ? "grab" : "crosshair"; });
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { hold = false; });
  canvas.addEventListener("touchstart", (e) => { if (e.touches.length === 1 && where(e.touches[0])[1]) e.preventDefault(); }, { passive: false });
  canvas.addEventListener("keydown", (e) => { const d = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, 1], ArrowRight: [0, -1] }[e.key], z = WHO[st.who].view / 60; if (d) { e.preventDefault(); st.q = [st.q[0] + d[0] * z, st.q[1] + d[1] * z]; draw(); } });
}
