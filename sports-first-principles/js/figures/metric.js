// Figure 8, and 22 on the court. Choose a ruler and see what one agent can reach.
import { boxOf, settings, boundaryDiag, logMap, expMap, timeTo, timeGrid, turning, turningPath, turningGrid, localMetric, normF } from "../geometry.js";
import { sharpCanvas, view, drawCourt, trace, arrow, fillBelow, contour, INK, PAPER, ORANGE, SLATE } from "../court.js";
import { el, slider, choices } from "../ui.js";
import { place } from "../place.js";

const RULERS = [["flat", "Flat"], ["walls", "Walls"], ["momentum", "Momentum"], ["both", "Both"], ["turning", "Turning"]];
const ABOUT = {
  flat: "The same in every direction and everywhere. Circles.",
  walls: "Moving toward or away from a wall costs more the closer you are to it. Contours crowd up near the edges.",
  momentum: "Cheaper the way you are already going, more expensive against it. Each contour is an ellipse with the mover at one focus, not at its center.",
  both: "Momentum and walls together.",
  turning: "A car’s ruler. The path has to leave the way the mover is already going, and bending it costs more the faster they are. The walls count here, too. The thin lines are paths to places all around.",
};
const LEVELS = { room: { bands: [0.5, 1, 1.5, 2, 2.5, 3], more: [4, 5, 6, 7], label: [1, 2, 3, 4, 5, 6], ghost: [1, 2], T: 1 }, basketball: { bands: [0.5, 1, 1.5, 2, 2.5, 3], more: [4, 5, 6, 7], label: [1, 2, 3, 4, 5, 6], ghost: [1, 2], T: 1 }, soccer: { bands: [1, 2, 3, 4, 5, 6], more: [8, 10, 12, 14, 16], label: [2, 4, 6, 8, 10, 12], ghost: [2, 4], T: 2 } };
const TINTS = ["#f2b083", "#f6c09a", "#f9d0b1", "#fbdec7", "#fceada", "#fdf4eb"];                     // one hue, quick to slow
const START = { room: { p: [21, 8], dir: 0.35, probe: [40, -19] }, basketball: { p: [21, 8], dir: 0.35, probe: [43, -19] }, soccer: { p: [24, 11], dir: 0.35, probe: [46, -24] } };
const ARROWS = { room: 1, basketball: 0.6, soccer: 1.6 };                                            // how much movement the velocity arrow shows, beats or seconds

export async function mount(root) {
  const W = await place(root), sports = W.court ? W.sports : { room: W.s }, tick = W.court ? "s" : "", far = (x) => (W.court ? x : x / s.L0).toFixed(1);
  const st = { sport: W.court ? "basketball" : "room", ruler: "momentum", before: "flat", speed: 0.8, gamma: 0.4, kappa: 0.1, mu: 0.05 };
  const form = "curvature"; let s, box, xs, ys, ARROW, hover = null, drag = null;

  const bar = root.appendChild(el(`<div class="fig-bar"></div>`)), body = root.appendChild(el(`<div class="picker"><div class="court"><canvas tabindex="0" role="application"></canvas><div class="ruler"><canvas></canvas><div><h4>The ruler under the pointer</h4><p class="note">How far one tick of time would carry the mover from that spot, in each direction. Dotted: the flat ruler.</p></div></div></div><div class="side"></div></div>`));
  const canvas = body.querySelector("canvas"), side = body.querySelector(".side");
  const rulers = choices({ name: "ruler" + W.id, legend: "Ruler", options: RULERS, value: st.ruler, onChange: (v) => { st.before = st.ruler; st.ruler = v; sync(); } });
  bar.append(rulers); if (W.court) bar.append(choices({ name: "sport", legend: "Sport", options: [["basketball", "Basketball"], ["soccer", "Soccer"]], value: st.sport, onChange: (v) => { st.sport = v; reset(); sync(); } }));
  const about = side.appendChild(el(`<p class="note" aria-live="polite"></p>`));
  const speed = slider({ label: "Speed", min: 0, max: 1, step: 0.01, value: st.speed, format: (x) => `${Math.round(100 * x)}% of top`, onInput: (x) => { st.speed = x; draw(); } });
  const gamma = slider({ label: "Momentum, γ", min: 0, max: 0.8, step: 0.01, value: 0.4, fitted: W.court ? 0.4 : undefined, format: (x) => x.toFixed(2), onInput: (x) => { st.gamma = x; draw(); } });
  const kappa = slider({ label: "Walls, κ", min: 0, max: 3, step: 0.05, value: 0.1, fitted: W.court ? 0.1 : undefined, format: (x) => x.toFixed(2), onInput: (x) => { st.kappa = x; draw(); } });
  const mu = slider({ label: "Stiffness, μ", min: 0, max: 0.4, step: 0.005, value: 0.05, fitted: W.court ? 0.05 : undefined, format: (x) => x.toFixed(2), onInput: (x) => { st.mu = x; draw(); } });
  side.append(speed.node, gamma.node, kappa.node, mu.node);
  const table = side.appendChild(el(`<table class="reach"><caption></caption><thead><tr><th scope="col"></th><th scope="col"></th><th scope="col"></th></tr></thead><tbody>
    <tr><th scope="row">Ahead</th><td></td><td class="was"></td></tr><tr><th scope="row">Behind</th><td></td><td class="was"></td></tr><tr><th scope="row">Left</th><td></td><td class="was"></td></tr><tr><th scope="row">Right</th><td></td><td class="was"></td></tr></tbody></table>`));
  const ruler = body.querySelector(".ruler"), inset = ruler.firstElementChild;

  const nums = (ruler) => settings(s, { gamma: ruler === "turning" ? s.turning[form].gamma : ruler === "momentum" || ruler === "both" ? st.gamma : 0, kappa: ruler === "walls" || ruler === "both" ? st.kappa : ruler === "turning" ? s.kappa : 0 });
  const turn = () => ({ ...s.turning[form], mu: st.mu, form }), bent = (q) => turning(st.p, vel(), q, nums("turning"), box, turn());
  const vel = () => [st.speed * s.vmax * Math.cos(st.dir), st.speed * s.vmax * Math.sin(st.dir)];
  const time = (ruler, q) => (ruler === "turning" ? bent(q).time * turn().clock * s.L0 / s.vmax : timeTo(st.p, vel(), q, s, nums(ruler), box));
  const grid = (ruler) => (ruler === "turning" ? turningGrid(st.p, vel(), s, nums(ruler), box, turn(), xs, ys) : timeGrid(st.p, vel(), s, nums(ruler), box, xs, ys));
  const inside = ([x, y], m = 0) => [Math.min(Math.max(x, m), s.halfLength - m), Math.min(Math.max(y, -s.halfWidth + m), s.halfWidth - m)];

  function reset() {
    s = sports[st.sport]; box = boxOf(s); ARROW = ARROWS[st.sport];
    Object.assign(st, { p: [...START[st.sport].p], dir: START[st.sport].dir, probe: [...START[st.sport].probe], gamma: s.gamma, kappa: s.kappa, mu: s.turning[form].mu });
    const span = (lo, hi, n) => Float64Array.from({ length: n }, (_, i) => lo + (hi - lo) * i / (n - 1));
    xs = span(0, s.halfLength, 95); ys = span(-s.halfWidth, s.halfWidth, 101);
    gamma.set(s.gamma); kappa.set(s.kappa); mu.set(st.mu); if (W.court) { gamma.fitted(s.gamma); kappa.fitted(s.kappa); mu.fitted(st.mu); }
  }

  // How far the player gets in T seconds in a direction, stopping at a line
  function reach(ruler, dir, T) {
    const u = [Math.cos(dir), Math.sin(dir)], at = (r) => [st.p[0] + r * u[0], st.p[1] + r * u[1]];
    let lo = 0, hi = 0;
    while (hi < 200) { const q = at(hi + 0.5); if (q[0] < 0 || q[0] > s.halfLength || Math.abs(q[1]) > s.halfWidth) break; hi += 0.5; }
    if (time(ruler, at(hi)) <= T) return hi;
    for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; if (time(ruler, at(mid)) < T) lo = mid; else hi = mid; }
    return lo;
  }

  const draw = sharpCanvas(canvas, 1.02, (ctx, w, h) => {
    const V = view(s, w, h, 12), L = LEVELS[st.sport], z = grid(st.ruler), v = vel(), tip = [st.p[0] + v[0] * ARROW, st.p[1] + v[1] * ARROW], probe = hover || st.probe;
    [...L.bands].reverse().forEach((t, i) => { ctx.fillStyle = TINTS[L.bands.length - 1 - i]; fillBelow(ctx, z, xs, ys, t, V.to); });
    drawCourt(ctx, st.sport, V.to);
    ctx.lineJoin = "round";
    for (const t of [...L.bands, ...L.more]) { ctx.beginPath(); for (const c of contour(z, xs, ys, t)) trace(ctx, c, V.to); ctx.strokeStyle = "#b84300"; ctx.globalAlpha = L.label.includes(t) ? 0.85 : 0.3; ctx.lineWidth = L.label.includes(t) ? 1.4 : 1; ctx.stroke(); }
    ctx.globalAlpha = 1;
    if (st.before !== st.ruler) {                                                               // the ruler chosen before, as a ghost
      const g = grid(st.before);
      ctx.save(); ctx.setLineDash([2, 4]); ctx.lineCap = "round"; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      for (const t of L.ghost) { ctx.beginPath(); for (const c of contour(g, xs, ys, t)) trace(ctx, c, V.to); ctx.stroke(); }
      ctx.restore();
    }
    // the way to the pointer: a geodesic of the chosen ruler
    const c = nums(st.ruler), way = st.ruler === "turning" ? turningPath(st.p, bent(probe), c, box, 40) : [];
    if (st.ruler === "turning") {                                                                // quickest paths all round, as far as the first labelled contour
      ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.globalAlpha = 0.45;
      for (let i = 0; i < 24; i++) { const a = st.dir + Math.PI * (i + 0.5) / 12, d = reach("turning", a, L.label[0] * 1.5), q = [st.p[0] + d * Math.cos(a), st.p[1] + d * Math.sin(a)]; ctx.beginPath(); trace(ctx, turningPath(st.p, bent(q), c, box, 20), V.to); ctx.stroke(); }
      ctx.globalAlpha = 1;
    } else { const { y } = logMap(st.p, probe, c, box); for (let i = 0; i <= 40; i++) way.push(expMap(st.p, [y[0] * i / 40, y[1] * i / 40], c, box, 30)); }
    way[40] = probe;
    ctx.beginPath(); trace(ctx, way, V.to); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    const [qx, qy] = V.to(probe);
    ctx.beginPath(); ctx.arc(qx, qy, 4, 0, 7); ctx.fillStyle = PAPER; ctx.fill(); ctx.stroke();
    // labels on the whole seconds, where there is room
    ctx.font = "500 11px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const taken = [V.to(st.p), V.to(tip), [qx, qy], ...way.filter((_, i) => i % 4 === 0).map(V.to)];
    for (const t of L.label) {
      let best = null;
      for (const pts of contour(z, xs, ys, t)) for (let i = 0; i < pts.length; i += 3) {
        const [a, b] = V.to(pts[i]);
        if (a < 30 || a > w - 30 || b < 26 || b > h - 28) continue;
        const room = Math.min(...taken.map(([u, r]) => Math.hypot(u - a, r - b)), 90) - 0.02 * Math.abs(pts[i][1] - st.p[1]);
        if (!best || room > best.room) best = { room, a, b };
      }
      if (!best || best.room < 22) continue;
      const text = tick ? `${t} ${tick}` : `${t}`, tw = ctx.measureText(text).width + 8;
      ctx.fillStyle = "#fffefbe6"; ctx.fillRect(best.a - tw / 2, best.b - 8, tw, 16); ctx.fillStyle = INK; ctx.fillText(text, best.a, best.b + 0.5); taken.push([best.a, best.b]);
    }
    // the player
    const P = V.to(st.p), Q = V.to(tip);
    arrow(ctx, P, Q, INK, 2.5, 10);
    ctx.beginPath(); ctx.arc(...P, 8, 0, 7); ctx.fillStyle = ORANGE; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke();
    if (st.speed < 0.04) { ctx.beginPath(); ctx.arc(...Q, 12, 0, 7); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke(); }
    // the time at the pointer
    const tm = W.time(time(st.ruler, probe)); ctx.font = "600 13px Inter, sans-serif";
    const tw = ctx.measureText(tm).width + 12, tx = Math.min(Math.max(qx, tw / 2 + 4), w - tw / 2 - 4), ty = qy < 34 ? qy + 20 : qy - 18;
    ctx.fillStyle = INK; ctx.fillRect(tx - tw / 2, ty - 11, tw, 21); ctx.fillStyle = PAPER; ctx.fillText(tm, tx, ty);
    readouts(); drawInset();
  });

  const name = (r) => RULERS.find(([v]) => v === r)[1];
  function readouts() {
    const { T } = LEVELS[st.sport], rows = table.querySelectorAll("tbody tr"), heads = table.querySelectorAll("thead th"), ghost = st.before !== st.ruler;
    table.caption.textContent = `Reached in ${!W.court ? "one beat, in spacings" : T === 1 ? "one second" : "two seconds"}`;
    heads[1].textContent = name(st.ruler); heads[2].textContent = ghost ? name(st.before) : "";
    [0, Math.PI, Math.PI / 2, -Math.PI / 2].forEach((a, i) => { rows[i].children[1].textContent = `${far(reach(st.ruler, st.dir + a, T))}${W.court ? ` ${s.unit}` : ""}`; rows[i].children[2].textContent = ghost ? far(reach(st.before, st.dir + a, T)) : ""; });
    canvas.setAttribute("aria-label", `${W.court ? "A half court" : "A room"} with one ${W.who} and the time needed to reach each place. Arrow keys move them, shift with arrow keys turns and speeds them up. In ${T} ${W.court ? "s" : "beat"} they get ${rows[0].children[1].textContent} ahead and ${rows[1].children[1].textContent} behind.`);
  }

  // The ruler at one spot: how far one tick of time goes in each direction, beside the flat ruler's circle
  const drawInset = sharpCanvas(inset, 1.5, (ctx, w, h) => {
    if (!s) return;
    const at = inside(hover || st.probe, 0.02), v = vel(), pts = [], flat = 1;
    if (st.ruler === "turning") return;
    const c = nums(st.ruler), m = { alpha: boundaryDiag(at, c, box), omega: localMetric(st.p, v, c, box).omega }, F = (u) => normF(m, u);
    for (let i = 0; i < 120; i++) { const a = 2 * Math.PI * i / 120, u = [Math.cos(a), Math.sin(a)], r = 1 / F(u); pts.push([u[0] * r, u[1] * r]); }
    const reachOut = Math.max(flat, ...pts.map((q) => Math.max(Math.abs(q[0]), Math.abs(q[1]) * h / w))), k = (h / 2 - 8) / reachOut, to = ([x, y]) => [w / 2 - k * y, h / 2 - k * x];
    ctx.beginPath(); ctx.arc(w / 2, h / 2, k, 0, 7); ctx.setLineDash([2, 4]); ctx.strokeStyle = SLATE; ctx.lineWidth = 1.2; ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); trace(ctx, pts, to, true); ctx.fillStyle = "#f6c09a80"; ctx.fill(); ctx.strokeStyle = "#b84300"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 2.5, 0, 7); ctx.fillStyle = INK; ctx.fill();
  });

  function sync() { about.textContent = ABOUT[st.ruler]; gamma.enable(st.ruler === "momentum" || st.ruler === "both"); kappa.enable(st.ruler === "walls" || st.ruler === "both"); mu.enable(st.ruler === "turning"); const turn = st.ruler === "turning"; inset.hidden = turn;
    ruler.querySelector("h4").textContent = turn ? "No single ruler for a spot" : "The ruler under the pointer";
    ruler.querySelector("p").textContent = turn ? "When bends have a price, the cost of a step depends on the step before it. Where you are isn’t enough: the ruler needs to know which way you’re facing, too." : "How far one tick of time would carry the mover from that spot, in each direction. Dotted: the flat ruler."; draw(); }

  // pointer: take the player or the tip of the arrow; anywhere else is a destination
  const where = (e) => { const r = canvas.getBoundingClientRect(), V = view(s, r.width, r.height, 12); return { px: [e.clientX - r.left, e.clientY - r.top], V }; };
  const aim = (q) => { const d = [(q[0] - st.p[0]) / ARROW, (q[1] - st.p[1]) / ARROW], m = Math.hypot(...d); st.speed = Math.min(m / s.vmax, 1); if (m > 1e-3) st.dir = Math.atan2(d[1], d[0]); speed.set(st.speed); };
  const grab = (e) => {
    const { px, V } = where(e), v = vel(), far = (q) => Math.hypot(px[0] - V.to(q)[0], px[1] - V.to(q)[1]), tip = far([st.p[0] + v[0] * ARROW, st.p[1] + v[1] * ARROW]), me = far(st.p);
    return tip < 18 && tip <= me ? "aim" : me < 22 ? "move" : "probe";
  };
  canvas.addEventListener("pointerdown", (e) => { drag = grab(e); canvas.setPointerCapture(e.pointerId); moved(e); });
  canvas.addEventListener("touchstart", (e) => { if (e.touches.length === 1 && grab(e.touches[0]) !== "probe") e.preventDefault(); }, { passive: false });      // the page still scrolls unless the player is held
  const moved = (e) => {
    const { px, V } = where(e), q = inside(V.from(px), 0.5);
    if (drag === "move") st.p = inside(q, 1); else if (drag === "aim") aim(V.from(px)); else if (drag === "probe") { st.probe = q; hover = null; } else hover = e.pointerType === "touch" ? null : q;
    draw();
  };
  canvas.addEventListener("pointermove", moved);
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { drag = null; });
  canvas.addEventListener("pointerleave", () => { if (!drag) { hover = null; draw(); } });
  canvas.addEventListener("keydown", (e) => {
    const d = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, 1], ArrowRight: [0, -1] }[e.key];
    if (!d) return;
    e.preventDefault();
    if (!e.shiftKey) st.p = inside([st.p[0] + d[0], st.p[1] + d[1]], 1);
    else if (d[0]) { st.speed = Math.min(Math.max(st.speed + 0.05 * d[0], 0), 1); speed.set(st.speed); } else st.dir += 0.12 * d[1];
    draw();
  });
  reset(); sync();
}
