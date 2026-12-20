// Figure 16. One arrow, described by two people who face different ways.
import { sharpCanvas, arrow, INK, PAPER, ORANGE, BLUE, SLATE } from "../court.js";
import { el, slider } from "../ui.js";

const A = [-4.7, -0.2], B = [4.7, -0.2], CUT = [0, 0], MOVE = [0.9, 2.7];                          // places on a blank floor: right, up; the walker's velocity
const turn = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
// What somebody facing at angle a (0 = up, positive to their left) calls a vector: [ahead, left]
export const said = (v, a) => { const [x, y] = turn(v, -a); return [y, -x]; };
export const meant = ([ahead, left], a) => turn([-left, ahead], a);

export async function mount(root) {
  const st = { a: -1.35, b: 1.8, translate: false }, deg = (x) => `${Math.round(x * 180 / Math.PI)}°`;
  const bar = root.appendChild(el(`<div class="fig-bar"><label class="check"><input type="checkbox">B translates before listening</label></div>`)), check = bar.querySelector("input");
  const sa = slider({ label: "A faces", min: -Math.PI, max: Math.PI, step: 0.02, value: st.a, format: deg, onInput: (x) => { st.a = x; draw(); } }), sb = slider({ label: "B faces", min: -Math.PI, max: Math.PI, step: 0.02, value: st.b, format: deg, onInput: (x) => { st.b = x; draw(); } });
  for (const q of [sa, sb]) { q.node.style.width = "150px"; bar.insertBefore(q.node, bar.lastElementChild); } check.addEventListener("change", () => { st.translate = check.checked; draw(); });
  const canvas = root.appendChild(el(`<div class="walk"><canvas role="img"></canvas></div>`)).firstElementChild;
  const read = root.appendChild(el(`<dl class="readouts"><div><dt>A says the walker is going</dt><dd></dd></div><div><dt>In B’s own words that would be</dt><dd></dd></div><div><dt>B’s picture is off by</dt><dd></dd></div></dl>`)).querySelectorAll("dd");
  const words = ([f, l]) => `${Math.abs(f).toFixed(1)} ${f >= 0 ? "ahead" : "back"}, ${Math.abs(l).toFixed(1)} ${l >= 0 ? "left" : "right"}`;
  const draw = sharpCanvas(canvas, 1.9, (ctx, w, h) => {
    const k = Math.min(w / 14.5, h / 7.6), to = ([x, y]) => [w / 2 + k * x, h * 0.5 - k * y], msg = said(MOVE, st.a), heard = st.translate ? MOVE : meant(msg, st.b);
    ctx.strokeStyle = "#1d272a10"; ctx.lineWidth = 1; ctx.beginPath(); for (let x = (w / 2) % k; x < w; x += k) { ctx.moveTo(x, 0); ctx.lineTo(x, h); } for (let y = (h * 0.5) % k; y < h; y += k) { ctx.moveTo(0, y); ctx.lineTo(w, y); } ctx.stroke();
    const label = (p, text, dx, dy, color = INK) => { const [x, y] = to(p); ctx.font = "500 12px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; const tw = ctx.measureText(text).width + 8, cx = Math.min(Math.max(x + dx, tw / 2 + 2), w - tw / 2 - 2), cy = y + dy; ctx.fillStyle = "#fffefbd8"; ctx.fillRect(cx - tw / 2, cy - 8, tw, 16); ctx.fillStyle = color; ctx.fillText(text, cx, cy); };
    for (const [p, a, name] of [[A, st.a, "A"], [B, st.b, "B"]]) {
      const f = turn([0, 1.75], a), l = turn([-1.75, 0], a), c = to(p);
      arrow(ctx, c, to([p[0] + f[0], p[1] + f[1]]), BLUE, 2.2, 9); arrow(ctx, c, to([p[0] + l[0], p[1] + l[1]]), "#2a78d690", 1.6, 8);
      label([p[0] + f[0] * 1.28, p[1] + f[1] * 1.28], "ahead", 0, 0, SLATE); label([p[0] + l[0] * 1.24, p[1] + l[1] * 1.24], "left", 0, 0, SLATE);
      ctx.save(); ctx.translate(...c); ctx.rotate(-a); ctx.beginPath(); ctx.roundRect(-11, -11, 22, 22, 4); ctx.fillStyle = BLUE; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); ctx.font = "600 12px Inter, sans-serif"; ctx.fillStyle = PAPER; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(name, c[0], c[1] + 0.5);
    }
    const tip = (v) => to([CUT[0] + v[0], CUT[1] + v[1]]); ctx.save(); ctx.setLineDash([4, 5]); arrow(ctx, to(CUT), tip(heard), BLUE, 3, 12); ctx.restore();
    if (Math.hypot(heard[0] - MOVE[0], heard[1] - MOVE[1]) > 0.2) label([CUT[0] + heard[0], CUT[1] + heard[1]], "what B pictures", heard[0] < 0 ? -52 : 52, heard[1] < 0 ? 2 : -10);
    arrow(ctx, to(CUT), tip(MOVE), ORANGE, 3.5, 13); label([CUT[0] + MOVE[0], CUT[1] + MOVE[1]], "where the walker is going", 88, w < 480 ? -10 : 2);
    ctx.beginPath(); ctx.arc(...to(CUT), 10, 0, 7); ctx.fillStyle = ORANGE; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke();
    let off = Math.abs(Math.atan2(heard[1], heard[0]) - Math.atan2(MOVE[1], MOVE[0])); if (off > Math.PI) off = 2 * Math.PI - off;
    read[0].textContent = words(msg); read[1].textContent = words(said(MOVE, st.b)); read[2].textContent = deg(off);
    canvas.setAttribute("aria-label", `Two people facing different ways describe the same walker. A says ${words(msg)}. B, facing another way, would say ${words(said(MOVE, st.b))}. ${st.translate ? "B translates and pictures the right direction." : `Taking A's numbers as they are, B is off by ${deg(off)}.`}`);
  });
}
