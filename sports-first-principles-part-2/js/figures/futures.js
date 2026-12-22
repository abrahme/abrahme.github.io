// Figure 6. Real plays the model never saw, and the futures it made up for them (../../data/futures.json, written by export_futures.py of the
// private repository): an NBA drive picked as a good example, 20 futures against what really happened, the closest first.
import { sharpCanvas, trace, drawCourt, INK, PAPER, ORANGE, BLUE } from "../../../sports-first-principles/js/court.js";
import { el } from "../../../sports-first-principles/js/ui.js";
import { player, clamp } from "../player.js";
import { lens } from "../scene.js";

const DT = 0.2, END = 3, LEAD = 0.5;       // seconds between two spots; how long the start is held

export async function mount(root) {
  const D = await (await fetch(new URL("../../data/futures.json", import.meta.url))).json(), st = { play: 0, k: 0, all: true, real: true, who: -1, t: 0 }; let before = 0;
  D.plays = [D.example];
  const tools = root.appendChild(el(`<div class="fig-bar"><button class="btn" type="button">Next future</button><label class="check"><input type="checkbox" checked>All ${D.samples} futures</label><label class="check"><input type="checkbox" checked>What really happened</label><span></span></div>`)), [next, every, real, which] = [tools.children[0], ...tools.querySelectorAll("input"), tools.lastElementChild];
  const canvas = root.appendChild(el(`<canvas tabindex="0" role="application"></canvas>`)), P = () => D.plays[st.play], start = (i) => P().past[i][P().past[i].length - 1], full = (path, i) => [start(i), ...path], at = (path, t) => { const u = clamp(t / DT, 0, path.length - 1), i = Math.min(Math.floor(u), path.length - 2), f = u - i; return [0, 1].map((c) => path[i][c] + f * (path[i + 1][c] - path[i][c])); };
  const mean = (i) => P().real[i].map((_, h) => [0, 1].map((c) => P().futures.reduce((s, F) => s + F[i][h][c], 0) / P().futures.length));
  const read = root.appendChild(el(`<dl class="readouts"><div><dt>This future is off by</dt><dd></dd></div><div><dt>The average of all ${D.samples}</dt><dd></dd></div><div><dt>If everyone just kept going</dt><dd></dd></div></dl>`)).querySelectorAll("dd"), off = (f, t) => { let s = 0; for (let i = 0; i < 10; i++) { const a = f(i), b = at(full(P().real[i], i), t); s += Math.hypot(a[0] - b[0], a[1] - b[1]); } return `${(s / 10).toFixed(1)} ft`; };
  const draw = sharpCanvas(canvas, 1.12, (ctx, w) => {
    const V = lens(w, 47), { k, t, who } = st, Q = P(), R = clamp(w / 66, 7, 10), dim = (i) => (who < 0 || who === i ? 1 : 0.14); ctx.fillStyle = "#faf8f2"; const [x0, y0] = V.to([47, 25]), [x1, y1] = V.to([0, -25]); ctx.fillRect(x0, y0, x1 - x0, y1 - y0); drawCourt(ctx, Q.court || "fiba", V.to, { line: "#1d272a30", width: 1.2 }); ctx.lineCap = ctx.lineJoin = "round";
    const line = (pts, color, width, alpha, dash = []) => { ctx.beginPath(); trace(ctx, pts, V.to); ctx.setLineDash(dash); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }, color = (i) => (i < 5 ? ORANGE : BLUE), shape = ([a, b], i, r) => { ctx.beginPath(); if (i < 5) ctx.arc(a, b, r, 0, 7); else ctx.roundRect(a - r + 0.5, b - r + 0.5, 2 * r - 1, 2 * r - 1, 3); };
    for (let i = 0; i < 10; i++) line(Q.past[i], color(i), 5, 0.16 * dim(i));                         // the three seconds the model was given
    if (st.all) Q.futures.forEach((F, n) => { if (n !== k) for (let i = 0; i < 10; i++) line(full(F[i], i), color(i), 1.1, (who === i ? 0.42 : 0.2) * dim(i)); });
    if (st.real) for (let i = 0; i < 10; i++) line(full(Q.real[i], i), INK, 2, 0.85 * dim(i), [1.5, 5]);
    for (let i = 0; i < 10; i++) line(full(Q.futures[k][i], i), color(i), 2.8, 0.95 * dim(i));
    const u = 14 + t / DT, who0 = Q.holder[Math.round(u)], ball = at(Q.ballpath, u * DT); line(Q.ballpath.slice(0, Math.floor(u) + 1).concat([ball]), "#3a2417", 1.6, 0.45, [2, 4]);       // the ball where it really went, and who really has it
    for (let i = 0; i < 10; i++) { ctx.globalAlpha = dim(i); if (st.real) { shape(V.to(at(full(Q.real[i], i), t)), i, R); ctx.fillStyle = "#fffefbb0"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); } } for (let i = 0; i < 10; i++) { ctx.globalAlpha = dim(i); shape(V.to(at(full(Q.futures[k][i], i), t)), i, R); ctx.fillStyle = color(i); ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 1.8; ctx.stroke(); } ctx.globalAlpha = 1;
    if (who0 >= 0) for (const p of [at(full(Q.futures[k][who0], who0), t), ...(st.real ? [at(full(Q.real[who0], who0), t)] : [])]) { const [x, y] = V.to(p); ctx.beginPath(); ctx.arc(x, y, R + 5, 0, 7); ctx.strokeStyle = "#3a2417"; ctx.lineWidth = 2.6; ctx.stroke(); }
    { const [x, y] = V.to(ball); ctx.beginPath(); ctx.arc(x, y, 5.6, 0, 7); ctx.fillStyle = "#3a2417"; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 1.5; ctx.stroke(); }
  });
  const who0txt = () => { const h = P().holder[Math.round(14 + st.t / DT)]; return h < 0 ? "The ball is in the air." : `Player ${h < 5 ? h + 1 : "ABCDE"[h - 5]} has the ball.`; };
  const show = (clock) => {
    if (clock < before - 1) st.k = (st.k + 1) % D.samples; before = clock; st.t = clamp(clock - LEAD, 0, END); const Q = P(), t = st.t; which.textContent = `Future ${st.k + 1} of ${D.samples}`; draw();
    read[0].textContent = off((i) => at(full(Q.futures[st.k][i], i), t), t); read[1].textContent = off((i) => at(full(mean(i), i), t), t); read[2].textContent = off((i) => { const v = Q.vel[i], p = start(i); return [p[0] + v[0] * t, p[1] + v[1] * t]; }, t);
    canvas.setAttribute("aria-label", `A real play with ten players, ${t.toFixed(1)} seconds after the model was asked. Filled shapes follow future ${st.k + 1} of ${D.samples}, outlines follow what really happened. ${who0txt()} On average they are ${read[0].textContent} apart. N shows the next future.`);
  };
  const go = player(root, { length: END + LEAD, still: END + LEAD, draw: show, label: "Time after the model was asked" }); go.bar.append(el(`<span class="key"><i class="a"></i>Offense</span>`), el(`<span class="key"><i class="d"></i>Defense</span>`), el(`<span class="key"><i style="background:none;border:2px solid var(--ink);width:7px;height:7px"></i>What really happened</span>`), el(`<span class="key"><i style="background:none;border:2.5px solid #3a2417;border-radius:50%;width:7px;height:7px"></i>Has the ball</span>`));
  const more = () => { st.k = (st.k + 1) % D.samples; go.show(); }; next.addEventListener("click", more); every.addEventListener("change", () => { st.all = every.checked; draw(); }); real.addEventListener("change", () => { st.real = real.checked; draw(); });
  const near = (e) => { const r = canvas.getBoundingClientRect(), V = lens(r.width, 47); let best = -1, d = 24; for (let i = 0; i < 10; i++) { const [a, b] = V.to(at(full(P().futures[st.k][i], i), st.t)), m = Math.hypot(a - e.clientX + r.left, b - e.clientY + r.top); if (m < d) { d = m; best = i; } } return best; };
  canvas.addEventListener("click", (e) => { const i = near(e); st.who = i === st.who ? -1 : i; draw(); }); canvas.addEventListener("pointermove", (e) => { canvas.style.cursor = near(e) < 0 ? "default" : "pointer"; }); canvas.addEventListener("keydown", (e) => { if (e.key === "n" || e.key === "N") more(); });
}
