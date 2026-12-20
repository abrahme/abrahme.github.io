// Figure 4. A symmetric ruler beside a lopsided one, for someone already running.
import { normF } from "../geometry.js";
import { sharpCanvas, trace, arrow, INK, PAPER, ORANGE, SLATE } from "../court.js";
import { el, slider } from "../ui.js";

const PUSH = 0.6, FAR = 10;                                                                         // how much momentum counts at full speed; steps to each marker
export async function mount(root) {
  const row = root.appendChild(el(`<div class="pair"></div>`));
  const panel = (title, note, control, ruler) => {
    const box = row.appendChild(el(`<section><h4></h4><p class="note"></p><canvas role="img"></canvas><div class="control"></div><table class="reach"><thead><tr><th scope="col">Cost of ten steps</th><th scope="col"></th></tr></thead><tbody><tr><th scope="row">Ahead</th><td></td></tr><tr><th scope="row">Behind</th><td></td></tr></tbody></table></section>`)), cells = box.querySelectorAll("td");
    box.querySelector("h4").textContent = title; box.querySelector(".note").textContent = note;
    const draw = sharpCanvas(box.querySelector("canvas"), 1.12, (ctx, w, h) => {
      const { M, speed } = ruler(), k = h / 44, low = speed ? 10 * speed : 0, to = ([x, y]) => [w / 2 - k * y, h / 2 + low * k - k * x], F = (a) => normF(M, [Math.cos(a), Math.sin(a)]);
      [["#fbdec7", 15], ["#f6c09a", 10], ["#f2b083", 5]].forEach(([fill, t]) => { ctx.beginPath(); trace(ctx, Array.from({ length: 96 }, (_, i) => { const a = 2 * Math.PI * i / 96, r = t / F(a); return [r * Math.cos(a), r * Math.sin(a)]; }), to, true); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = t === 10 ? "#b84300" : "#b8430055"; ctx.lineWidth = t === 10 ? 1.8 : 1; ctx.stroke(); });
      ctx.beginPath(); trace(ctx, [[-FAR, 0], [FAR, 0]], to); ctx.setLineDash([2, 5]); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke(); ctx.setLineDash([]);
      for (const x of [FAR, -FAR]) { const [a, b] = to([x, 0]); ctx.beginPath(); ctx.moveTo(a, b - 7); ctx.lineTo(a + 6, b + 5); ctx.lineTo(a - 6, b + 5); ctx.closePath(); ctx.fillStyle = INK; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 1.5; ctx.stroke(); }
      if (speed) arrow(ctx, to([0, 0]), to([1.5 + 5.5 * speed, 0]), INK, 2.5, 10);
      ctx.beginPath(); ctx.arc(...to([0, 0]), 8, 0, 7); ctx.fillStyle = ORANGE; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = "500 12px Inter, sans-serif"; ctx.fillStyle = INK; ctx.textBaseline = "middle"; for (const [x, t] of [[FAR, "ahead"], [-FAR, "behind"]]) ctx.fillText(t, to([x, 0])[0] + 12, to([x, 0])[1]);
      const cost = [0, Math.PI].map((a) => (FAR * F(a)).toFixed(1)); cells[0].textContent = cost[0]; cells[1].textContent = cost[1];
      box.querySelector("canvas").setAttribute("aria-label", `${title}: ten steps ahead cost ${cost[0]}, ten steps behind cost ${cost[1]}.`);
    });
    box.querySelector(".control").append(control(draw).node);
  };
  let stretch = 1.35, speed = 0.8;
  panel("Symmetric", "Riemannian. Ahead and behind always match.", (draw) => slider({ label: "Stretch along my path", min: 0.6, max: 1.8, step: 0.01, value: stretch, format: (x) => `${x.toFixed(2)}×`, onInput: (x) => { stretch = x; draw(); } }), () => ({ M: { alpha: [1 / (stretch * stretch), 1], omega: [0, 0] }, speed: 0 }));
  panel("With momentum", "Randers. A discount ahead, a surcharge behind.", (draw) => slider({ label: "How fast I’m running", min: 0, max: 1, step: 0.01, value: speed, format: (x) => (x ? `${Math.round(100 * x)}%` : "standing"), onInput: (x) => { speed = x; draw(); } }), () => ({ M: { alpha: [1, 1], omega: [-PUSH * speed, 0] }, speed }));
}
