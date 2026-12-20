// Figure 18. Three small networks with the same crowd in front of them. Turn the room, which shouldn't matter, or the way
// one person is going, which should, and see whose predictions change. The networks are untrained: the question is what they can be fooled by, not what they know.
import { sharpCanvas, trace, arrow, INK, PAPER, ORANGE, BLUE, SLATE } from "../court.js";
import { el, slider, choices } from "../ui.js";

const PLAYERS = [[[-3, 9], [4, -5], 0], [[8, -6], [-2, 6], 0], [[-10, -5], [5, 3], 0], [[1, -1], [1, 5], 1], [[10, 6], [-6, -1], 1]], WATCH = 2;       // place (ft), velocity (ft/s), side; who turns
const spin = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)], dot = (a, b) => a[0] * b[0] + a[1] * b[1];
let seed = 20; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1, layer = (i, o) => Array.from({ length: o }, () => Array.from({ length: i + 1 }, rnd));
const NET = { raw: [layer(6, 12), layer(12, 2)], geo: [layer(6, 12), layer(12, 3)] }, run = ([a, b], x) => { const f = (W, z) => W.map((r) => r.reduce((s, w, k) => s + w * (k < z.length ? z[k] : 1), 0)); return f(b, f(a, x).map(Math.tanh)); };

// The scene with the room turned by `gym`. The watched person's velocity is turned by `turn`, and their axes with it, as
// everyone's "ahead" is the way they're going. `axes` turns only the axes that person writes in, not how they move: no
// slider does this, the tests use it to check gauge symmetry.
export const scene = (gym, axes = 0, turn = 0) => PLAYERS.map(([p, v, side], i) => { const own = i === WATCH ? turn : 0; return { p: spin(p, gym), v: spin(v, gym + own), side, face: Math.atan2(v[1], v[0]) + gym + own + (i === WATCH ? axes : 0) }; });
// One round of messages. "map": everything in the building's x and y. "own": each player sends their velocity in their own
// words (ahead, left) and the listener takes the words as their own. "translated": the listener turns them first.
export function predict(kind, S) {
  return S.map((me, i) => { const out = [0, 0]; S.forEach((you, j) => {
    if (i === j) return;
    const d = [(you.p[0] - me.p[0]) / 10, (you.p[1] - me.p[1]) / 10];
    if (kind === "map") { const o = run(NET.raw, [...d, you.v[0] / 6, you.v[1] / 6, me.v[0] / 6, me.v[1] / 6]); out[0] += 0.8 * o[0]; out[1] += 0.8 * o[1]; return; }
    const words = spin(you.v, -you.face), v = spin(kind === "own" ? words : spin(words, you.face - me.face), me.face).map((x) => x / 6), mine = me.v.map((x) => x / 6);
    const c = run(NET.geo, [dot(d, d), dot(v, v), dot(mine, mine), dot(d, v), dot(d, mine), dot(v, mine)]);       // only lengths and angles go in; only arrows come out
    for (const k of [0, 1]) out[k] += c[0] * d[k] + c[1] * v[k] + c[2] * mine[k];
  }); return out.map((x) => 0.75 * x); });
}
// The largest change in anyone's prediction, in feet, once the gym is turned back
export function change(kind, gym, axes = 0) { const a = predict(kind, scene(0)), b = predict(kind, scene(gym, axes)); return Math.max(...a.map((x, i) => { const y = spin(b[i], -gym); return Math.hypot(x[0] - y[0], x[1] - y[1]); })); }

// The largest change in what the network predicts for the other four when the watched person turns, in feet
export function notice(kind, turn) { const a = predict(kind, scene(0)), b = predict(kind, scene(0, 0, turn)); return Math.max(...a.map((x, i) => i === WATCH ? 0 : Math.hypot(x[0] - b[i][0], x[1] - b[i][1]))); }

const UNIT = 7.238, KINDS = [["map", "One shared map"], ["own", "Own axes"], ["translated", "Own axes, translated"]];
export async function mount(root) {
  const st = { kind: "map", gym: 0.6, turn: 0 }, deg = (x) => `${Math.round(x * 180 / Math.PI)}°`;
  const bar = root.appendChild(el(`<div class="fig-bar"></div>`)), gym = slider({ label: "Turn the whole room", min: 0, max: 6.28, step: 0.02, value: st.gym, format: deg, onInput: (x) => { st.gym = x; draw(); } }), one = slider({ label: "One person turns", min: -3.14, max: 3.14, step: 0.02, value: 0, format: deg, onInput: (x) => { st.turn = x; draw(); } });
  for (const q of [gym, one]) q.node.style.width = "180px"; bar.append(choices({ name: "net", legend: "Network", options: KINDS, value: "map", onChange: (v) => { st.kind = v; draw(); } }), gym.node, one.node);
  const canvas = root.appendChild(el(`<div class="walk"><canvas role="img"></canvas></div>`)).firstElementChild;
  const rows = root.appendChild(el(`<div class="table-scroll"><table class="units"><thead><tr><th scope="col">How much predictions change</th><th scope="col"></th><th scope="col"></th></tr></thead><tbody>${KINDS.map(([, t]) => `<tr><th scope="row">${t}</th><td></td><td></td></tr>`).join("")}</tbody></table></div>`)), heads = rows.querySelectorAll("thead th"), cells = rows.querySelectorAll("td");
  const draw = sharpCanvas(canvas, 1.75, (ctx, w, h) => {
    const k = h / 37, to = ([x, y]) => [w / 2 + k * x, h / 2 - k * y], S = scene(st.gym, 0, st.turn), now = predict(st.kind, S), before = predict(st.kind, scene(0)).map((v) => spin(v, st.gym));
    ctx.beginPath(); trace(ctx, [[-15, -11], [15, -11], [15, 11], [-15, 11]].map((q) => spin(q, st.gym)), to, true); ctx.fillStyle = "#f7f5ee"; ctx.fill(); ctx.strokeStyle = "#1d272ab0"; ctx.lineWidth = 1.6; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = PAPER; ctx.beginPath(); trace(ctx, [[15, -3], [15, 3]].map((q) => spin(q, st.gym)), to); ctx.stroke(); ctx.lineWidth = 1.6; ctx.strokeStyle = "#1d272ab0"; ctx.beginPath(); trace(ctx, [[15, -3], [19, 1]].map((q) => spin(q, st.gym)), to); ctx.stroke();      // a door, so that a turn can be seen
    S.forEach((q, i) => {
      const c = to(q.p), tip = (v) => to([q.p[0] + v[0], q.p[1] + v[1]]), off = Math.hypot(now[i][0] - before[i][0], now[i][1] - before[i][1]) > 0.15;
      if (off) { ctx.save(); ctx.setLineDash([3, 4]); arrow(ctx, c, tip(before[i]), SLATE, 2, 9); ctx.restore(); } arrow(ctx, c, tip(now[i]), INK, 2.8, 11);
      const r = 10; ctx.fillStyle = q.side ? ORANGE : BLUE; ctx.beginPath(); if (q.side) ctx.arc(...c, r, 0, 7); else { ctx.save(); ctx.translate(...c); ctx.rotate(-q.face); ctx.roundRect(-r, -r, 2 * r, 2 * r, 4); ctx.restore(); } ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke();
      const nose = [c[0] + 15 * Math.cos(q.face), c[1] - 15 * Math.sin(q.face)]; ctx.beginPath(); ctx.arc(...nose, 3.5, 0, 7); ctx.fillStyle = q.side ? ORANGE : BLUE; ctx.fill(); if (i === WATCH) { ctx.beginPath(); ctx.arc(...c, 19, 0, 7); ctx.strokeStyle = BLUE; ctx.setLineDash([2, 3]); ctx.lineWidth = 1.4; ctx.stroke(); ctx.setLineDash([]); }
    });
    heads[1].textContent = `Room turned ${deg(st.gym)}`; heads[2].textContent = `Others, as one turns ${deg(st.turn)}`;
    KINDS.forEach(([kind], i) => [change(kind, st.gym), notice(kind, st.turn)].forEach((x, j) => { const c = cells[2 * i + j]; c.textContent = !(j ? st.turn : st.gym) ? "–" : x < 0.02 ? "unchanged" : `up to ${(x / UNIT).toFixed(2)} spacings`; c.parentElement.classList.toggle("now", kind === st.kind); }));
    canvas.setAttribute("aria-label", `Five people in a room, each with a predicted movement. With the network that uses ${KINDS.find(([x]) => x === st.kind)[1].toLowerCase()}, with the room turned ${deg(st.gym)}, predictions: ${cells[2 * KINDS.findIndex(([x]) => x === st.kind)].textContent}; with one person turned ${deg(st.turn)}, the other four: ${cells[2 * KINDS.findIndex(([x]) => x === st.kind) + 1].textContent}.`);
  });
}
