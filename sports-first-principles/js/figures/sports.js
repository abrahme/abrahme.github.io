// Figure 21. The same duel in three sports, drawn to one scale in meters and then to one scale in spacings.
import { sharpCanvas, courtLines, trace, INK, PAPER, ORANGE, BLUE } from "../court.js";
import { el, choices, reducedMotion } from "../ui.js";

const NAMES = { basketball: "Basketball", soccer: "Soccer", hockey: "Hockey" }, TARGET = { basketball: 41.75, soccer: 52.5, hockey: 89 }, HALF = { basketball: [47, 25], soccer: [52.5, 34], hockey: [100, 42.5] }, PER_M = { basketball: 1 / 0.3048, soccer: 1, hockey: 1 / 0.3048 }, SIDE = 0.55;
export async function mount(root) {
  const units = await (await fetch(new URL("../../data/units.json", import.meta.url))).json(), keys = Object.keys(NAMES), st = { mode: "meters", mix: 0, from: 0, t0: 0 };
  root.appendChild(el(`<div class="fig-bar"></div>`)).append(choices({ name: "scale", legend: "Draw to scale in", options: [["meters", "Meters"], ["spacings", "Spacings"]], value: "meters", onChange: (v) => { st.mode = v; st.from = st.mix; st.t0 = performance.now(); if (reducedMotion()) { st.mix = v === "meters" ? 0 : 1; draw(); } else requestAnimationFrame(step); } }));
  const canvas = root.appendChild(el(`<div class="walk"><canvas role="img"></canvas></div>`)).firstElementChild;
  const table = root.appendChild(el(`<div class="table-scroll"><table class="units"><thead><tr><th scope="col"></th>${keys.map((k) => `<th scope="col">${NAMES[k]}</th>`).join("")}</tr></thead><tbody></tbody></table></div>`)).querySelector("tbody");
  for (const [name, f] of [["One spacing: attacker to nearest defender", (u) => `${u.spacing.toFixed(1)} m`], ["One beat: a spacing at top speed", (u) => `${u.unit.toFixed(1)} s`], ["Attacker to target, in spacings", (u) => u.goalRatio.toFixed(1)], ["Player’s top speed over the ball’s, β₀", (u) => u.beta.toFixed(2)]]) { const r = table.appendChild(el(`<table><tbody><tr><th scope="row"></th></tr></tbody></table>`).querySelector("tr")); r.firstElementChild.textContent = name; for (const k of keys) { const d = document.createElement("td"); d.textContent = f(units[k]); r.append(d); } }
  const draw = sharpCanvas(canvas, 2.9, (ctx, w, h) => {
    const cell = w / 3, floor = h - 34, size = (k, scale) => scale * 2 * HALF[k][1] / PER_M[k], fit = (per) => Math.min(...keys.map((k) => Math.min((cell - 18) / (2 * HALF[k][1] / PER_M[k] / per(k)), (floor - 14) / (HALF[k][0] / PER_M[k] / per(k)))));
    const inM = fit(() => 1), inS = fit((k) => units[k].spacing);
    keys.forEach((k, i) => {
      const u = units[k], s = Math.exp((1 - st.mix) * Math.log(inM) + st.mix * Math.log(inS / u.spacing)) / PER_M[k], o = [cell * (i + 0.5), floor - 4], to = ([x, y]) => [o[0] - s * y, o[1] - s * x];
      ctx.lineJoin = ctx.lineCap = "round"; for (const l of courtLines(k)) { ctx.beginPath(); trace(ctx, l.pts, to); ctx.strokeStyle = l.kind === "target" ? ORANGE : l.kind === "edge" ? "#1d272a90" : "#1d272a40"; ctx.lineWidth = l.kind === "target" ? 2.5 : 1; ctx.stroke(); }
      const d = u.toGoal * PER_M[k], a = [TARGET[k] - d * Math.cos(SIDE), d * Math.sin(SIDE)], q = u.spacing * PER_M[k], b = [a[0] + q * Math.cos(SIDE), a[1] - q * Math.sin(SIDE)], [ax, ay] = to(a), [bx, by] = to(b);
      ctx.beginPath(); trace(ctx, [a, [TARGET[k], 0]], to); ctx.setLineDash([2, 4]); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); trace(ctx, [a, b], to); ctx.lineWidth = 2; ctx.stroke();
      const r = 5 + 2 * st.mix; ctx.beginPath(); ctx.arc(ax, ay, r, 0, 7); ctx.fillStyle = ORANGE; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 1.5; ctx.stroke(); ctx.beginPath(); ctx.roundRect(bx - r, by - r, 2 * r, 2 * r, 2); ctx.fillStyle = BLUE; ctx.fill(); ctx.stroke();
      ctx.font = "500 13px Inter, sans-serif"; ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.fillText(NAMES[k], o[0], h - 12);
    });
    canvas.setAttribute("aria-label", `Half of a basketball court, a soccer pitch and a hockey rink drawn to the same scale in ${st.mode}, each with one attacker, the nearest defender and the target.`);
  });
  function step(now) { const u = Math.min(1, (now - st.t0) / 900), e = u * u * (3 - 2 * u), goal = st.mode === "meters" ? 0 : 1; st.mix = st.from + e * (goal - st.from); draw(); if (u < 1) requestAnimationFrame(step); }
}
