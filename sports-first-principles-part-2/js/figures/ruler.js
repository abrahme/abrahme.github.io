// Figure 1. A player runs up a half court, veers to the sideline and follows it to the corner; the lines are how soon they could get anywhere.
import { boxOf, settings, logMap, expMap, timeTo, timeGrid, turning, turningPath, turningGrid } from "../../../sports-first-principles/js/geometry.js";
import { sharpCanvas, view, drawCourt, trace, arrow, fillBelow, contour, INK, PAPER, ORANGE } from "../../../sports-first-principles/js/court.js";
import { el, choices } from "../../../sports-first-principles/js/ui.js";
import { player, clamp, ease } from "../player.js";

const WAY = [[9, -13], [17, -9], [25.5, 0.5], [29.5, 12], [35, 20.5], [42, 21.5]], LENGTH = 10, SPEED = 0.8, WALLS = 0.5;       // feet; share of top speed; the walls' strength, five times what was measured, so that it shows
const BANDS = [0.5, 1, 1.5, 2, 2.5, 3], MORE = [4, 5, 6, 7], NAMED = [1, 2, 3, 4, 5], TINTS = ["#f2b083", "#f6c09a", "#f9d0b1", "#fbdec7", "#fceada", "#fdf4eb"];       // seconds; quick to slow
const along = (u) => { const i = Math.min(WAY.length - 2, Math.floor(u)), f = u - i, q = (j) => WAY[clamp(j, 0, WAY.length - 1)], [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3)); };       // a smooth curve through WAY

export async function mount(root) {
  const s = { ...(await (await fetch(new URL("../../../sports-first-principles/data/constants.json", import.meta.url))).json()).basketball, name: "basketball" }, box = boxOf(s), st = { ruler: "turning", probe: [41.75, 0], p: WAY[0], dir: 0 };
  const xs = Float64Array.from({ length: 80 }, (_, i) => s.halfLength * i / 79), ys = Float64Array.from({ length: 85 }, (_, j) => s.halfWidth * (2 * j / 84 - 1)), bend = { ...s.turning.curvature, form: "curvature" };
  const bar = root.appendChild(el(`<div class="fig-bar"></div>`)); bar.append(choices({ name: "ruler", legend: "Ruler", options: [["turning", "Walls, momentum and turning"], ["both", "Walls and momentum"]], value: st.ruler, onChange: (v) => { st.ruler = v; play.show(); } }));
  const body = root.appendChild(el(`<div class="picker"><div class="court"><canvas tabindex="0" role="application"></canvas></div><div class="side"><p class="note" style="min-height:4.5em"></p><table class="reach"><caption>Reached in one second, up to the wall</caption><tbody>${["Ahead", "Behind", "Left", "Right"].map((x) => `<tr><th scope="row">${x}</th><td></td></tr>`).join("")}</tbody></table></div></div>`)), canvas = body.querySelector("canvas"), note = body.querySelector(".note"), cells = body.querySelectorAll("td");
  const nums = () => settings(s, { gamma: st.ruler === "turning" ? bend.gamma : s.gamma, kappa: WALLS }), vel = () => [SPEED * s.vmax * Math.cos(st.dir), SPEED * s.vmax * Math.sin(st.dir)], bent = (q) => turning(st.p, vel(), q, nums(), box, bend);
  const time = (q) => (st.ruler === "turning" ? bent(q).time * bend.clock * s.L0 / s.vmax : timeTo(st.p, vel(), q, s, nums(), box));
  const inside = ([x, y]) => x >= 0 && x <= s.halfLength && Math.abs(y) <= s.halfWidth;
  function reach(a, T) {                                                                              // how far they get in T seconds in a direction, stopping at a line
    const at = (r) => [st.p[0] + r * Math.cos(a), st.p[1] + r * Math.sin(a)]; let lo = 0, hi = 0; while (hi < 90 && inside(at(hi + 0.5))) hi += 0.5; if (time(at(hi)) <= T) return hi;
    for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (time(at(mid)) < T) lo = mid; else hi = mid; } return lo;
  }
  const was = {}, paint = sharpCanvas(canvas, 1.0, (ctx, w, h) => {
    const V = view(s, w, h, 10), c = nums(), turn = st.ruler === "turning", v = vel(), z = turn ? turningGrid(st.p, v, s, c, box, bend, xs, ys) : timeGrid(st.p, v, s, c, box, xs, ys), tip = [st.p[0] + 0.45 * v[0], st.p[1] + 0.45 * v[1]], lines = new Map([...BANDS, ...MORE].map((t) => [t, contour(z, xs, ys, t)]));
    [...BANDS].reverse().forEach((t, i) => { ctx.fillStyle = TINTS[BANDS.length - 1 - i]; fillBelow(ctx, z, xs, ys, t, V.to); }); drawCourt(ctx, "basketball", V.to); ctx.lineJoin = "round"; ctx.strokeStyle = "#b84300";
    for (const [t, L] of lines) { const on = NAMED.includes(t); ctx.beginPath(); for (const q of L) trace(ctx, q, V.to); ctx.globalAlpha = on ? 0.85 : 0.3; ctx.lineWidth = on ? 1.4 : 1; ctx.stroke(); }
    const path = (q, n) => { if (turn) return turningPath(st.p, bent(q), c, box, n); const { y } = logMap(st.p, q, c, box); return Array.from({ length: n + 1 }, (_, i) => expMap(st.p, [y[0] * i / n, y[1] * i / n], c, box, 12)); };
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.globalAlpha = 0.42; for (let i = 0; i < 24; i++) { const a = st.dir + Math.PI * (i + 0.5) / 12, d = reach(a, 1.5); ctx.beginPath(); trace(ctx, path([st.p[0] + d * Math.cos(a), st.p[1] + d * Math.sin(a)], 14), V.to); ctx.stroke(); } ctx.globalAlpha = 1;       // quickest ways all round
    const way = path(st.probe, 36); way[36] = st.probe; ctx.beginPath(); trace(ctx, way, V.to); ctx.lineWidth = 2.2; ctx.stroke(); const [qx, qy] = V.to(st.probe); ctx.beginPath(); ctx.arc(qx, qy, 5, 0, 7); ctx.fillStyle = PAPER; ctx.fill(); ctx.stroke();
    ctx.font = "500 11px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; const taken = [V.to(st.p), V.to(tip), [qx, qy], ...way.filter((_, i) => i % 4 === 0).map(V.to)];
    for (const t of NAMED) {                                                                          // a label stays where it was while there is room for it
      let best = null; for (const L of lines.get(t)) for (let i = 0; i < L.length; i += 3) { const [a, b] = V.to(L[i]); if (a < 30 || a > w - 30 || b < 26 || b > h - 28) continue; const far = Math.min(...taken.map(([x, y]) => Math.hypot(x - a, y - b)), 90), room = far + (was[t] && Math.hypot(was[t][0] - a, was[t][1] - b) < 9 ? 40 : 0); if (far >= 22 && (!best || room > best.room)) best = { room, a, b }; }
      was[t] = best && [best.a, best.b]; if (!best) continue; ctx.fillStyle = "#fffefbe6"; ctx.fillRect(best.a - 15, best.b - 8, 30, 16); ctx.fillStyle = INK; ctx.fillText(`${t} s`, best.a, best.b + 0.5); taken.push([best.a, best.b]);
    }
    const P = V.to(st.p); arrow(ctx, P, V.to(tip), INK, 2.5, 10); ctx.beginPath(); ctx.arc(...P, 9, 0, 7); ctx.fillStyle = ORANGE; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke();
    const tm = `${time(st.probe).toFixed(1)} s`; ctx.font = "600 13px Inter, sans-serif"; const tw = ctx.measureText(tm).width + 12, tx = clamp(qx, tw / 2 + 4, w - tw / 2 - 4), ty = qy < 38 ? qy + 21 : qy - 19; ctx.fillStyle = INK; ctx.fillRect(tx - tw / 2, ty - 11, tw, 21); ctx.fillStyle = PAPER; ctx.fillText(tm, tx, ty + 0.5);
  });
  function draw(t) {
    const u = 5 * ease(t, 0.2, 9.2), a = along(Math.max(u - 0.03, 0)), b = along(Math.min(u + 0.03, 5)); st.p = along(u); st.dir = Math.atan2(b[1] - a[1], b[0] - a[0]); paint();
    [0, Math.PI, Math.PI / 2, -Math.PI / 2].forEach((q, i) => { cells[i].textContent = `${reach(st.dir + q, 1).toFixed(0)} ft`; });
    const say = st.p[1] > 13 ? "Walls: moving toward or away from the sideline costs more, so the lines bunch up and flatten there." : t < 2.6 ? "Momentum: a spot ahead is cheaper than a spot the same distance behind." : st.ruler === "turning" ? "Turning: they leave the way they’re already going, then bend. The faster they are, the wider the bend." : "This ruler doesn’t know about turning. The quickest way to the marked spot can start off in any direction."; if (note.textContent !== say) note.textContent = say;
    canvas.setAttribute("aria-label", `A basketball half court with one player on the move, and lines through the places they could reach at the same time. The marked spot is ${time(st.probe).toFixed(1)} seconds away. Arrow keys move the marked spot.`);
  }
  const play = player(root, { length: LENGTH, still: 4.6, draw, label: "Time in the run" });
  const keep = ([x, y]) => [clamp(x, 1, s.halfLength - 1), clamp(y, 1 - s.halfWidth, s.halfWidth - 1)], put = (e) => { const r = canvas.getBoundingClientRect(); st.probe = keep(view(s, r.width, r.height, 10).from([e.clientX - r.left, e.clientY - r.top])); play.show(); }; let held = false;
  canvas.addEventListener("pointerdown", (e) => { held = true; canvas.setPointerCapture(e.pointerId); put(e); }); canvas.addEventListener("pointermove", (e) => { if (held) put(e); }); for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { held = false; });
  canvas.addEventListener("touchstart", (e) => { if (e.touches.length !== 1) return; const r = canvas.getBoundingClientRect(), [a, b] = view(s, r.width, r.height, 10).to(st.probe); if (Math.hypot(e.touches[0].clientX - r.left - a, e.touches[0].clientY - r.top - b) < 30) e.preventDefault(); }, { passive: false });       // the page still scrolls unless the spot is held
  canvas.addEventListener("keydown", (e) => { const d = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, 1], ArrowRight: [0, -1] }[e.key]; if (d) { e.preventDefault(); st.probe = keep([st.probe[0] + d[0], st.probe[1] + d[1]]); play.show(); } });
}
