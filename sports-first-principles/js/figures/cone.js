// Figure 11. Something thrown along a lane: when it, a friend and a rival can be at each spot.
import { sharpCanvas, trace, INK, PAPER, ORANGE, BLUE, SLATE } from "../court.js";
import { el, slider } from "../ui.js";

const REACH = 9, TALL = 3.4, TOP = 4.4;                                                              // the strip in spacings; beats on the time axis
const gap = (p, x) => Math.hypot(p[0] - x, p[1]);
// Who can have the ball at a spot first. Nobody has it before it arrives, so an early player waits.
export function winner(x, r, d, beta) { const b = beta * x, a = Math.max(gap(r, x), b), z = Math.max(gap(d, x), b); return Math.abs(a - z) < 1e-9 ? 0 : a < z ? 1 : -1; }

export async function mount(root) {
  const st = { beta: 0.25, r: [5.1, 0.5], d: [5.9, -0.7] }; let hold = null;
  const bar = root.appendChild(el(`<div class="fig-bar"></div>`)), pace = slider({ label: "Its speed", min: 1, max: 10, step: 0.1, value: 1 / st.beta, format: (x) => `${x.toFixed(1)}× anyone’s`, onInput: (x) => { st.beta = 1 / x; draw(); } });
  bar.append(pace.node, el(`<span class="key"><i class="a"></i>Friend</span>`), el(`<span class="key"><i class="d"></i>Rival</span>`)); pace.node.style.width = "240px";
  const canvas = root.appendChild(el(`<div class="walk"><canvas tabindex="0" role="img"></canvas></div>`)).firstElementChild;
  const read = root.appendChild(el(`<dl class="readouts"><div><dt>It reaches the friend in</dt><dd></dd></div><div><dt>The rival gets there in</dt><dd></dd></div><div><dt>Open stretch of the lane</dt><dd></dd></div></dl>`)).querySelectorAll("dd");
  const frame = (w, h) => { const L = 46, k = (w - L - 16) / REACH, mid = 14 + TALL * k / 2, y0 = h - 34, yt = 14 + TALL * k + 26; return { k, L, mid, y0, yt, X: (x) => L + k * x, T: (t) => y0 - (y0 - yt) * t / TOP, to: ([x, y]) => [L + k * x, mid - k * y], from: ([u, v]) => [(u - L) / k, (mid - v) / k] }; };
  const draw = sharpCanvas(canvas, 1.22, (ctx, w, h) => {
    const F = frame(w, h), { r, d, beta } = st, xs = Array.from({ length: 361 }, (_, i) => REACH * i / 360), who = xs.map((x) => winner(x, r, d, beta)), COLOR = { 1: ORANGE, 0: "#b5b3a8", "-1": BLUE };
    ctx.fillStyle = "#f7f5ee"; ctx.fillRect(F.L, 14, F.k * REACH, F.k * TALL);
    for (let i = 0; i < 360;) { let j = i; while (j < 360 && who[j] === who[i]) j++; ctx.fillStyle = COLOR[who[i]]; ctx.globalAlpha = 0.85; ctx.fillRect(F.X(xs[i]), F.mid - 4, F.X(xs[j]) - F.X(xs[i]), 8); if (who[i] === 1) { ctx.globalAlpha = 0.13; ctx.fillRect(F.X(xs[i]), F.yt, F.X(xs[j]) - F.X(xs[i]), F.y0 - F.yt); } i = j; } ctx.globalAlpha = 1;
    ctx.strokeStyle = "#1d272a1c"; ctx.lineWidth = 1; ctx.font = "400 11px Inter, sans-serif"; ctx.fillStyle = SLATE; ctx.textAlign = "center"; ctx.textBaseline = "top";
    for (let x = 0; x <= REACH; x++) { ctx.beginPath(); ctx.moveTo(F.X(x), F.yt); ctx.lineTo(F.X(x), F.y0); ctx.stroke(); ctx.fillText(x, F.X(x), F.y0 + 5); } ctx.fillText("spacings along the lane", F.X(REACH / 2), F.y0 + 19);
    ctx.textAlign = "right"; ctx.textBaseline = "middle"; for (let s = 0; s <= TOP + 1e-9; s += 1) { const y = F.T(s); ctx.beginPath(); ctx.moveTo(F.L, y); ctx.lineTo(F.X(REACH), y); ctx.stroke(); ctx.fillText(s, F.L - 7, y); }
    ctx.save(); ctx.beginPath(); ctx.rect(F.L, F.yt, F.k * REACH, F.y0 - F.yt); ctx.clip();
    ctx.beginPath(); ctx.moveTo(F.X(0), F.T(0)); ctx.lineTo(F.X(REACH), F.T(beta * REACH)); ctx.lineTo(F.X(REACH), F.y0); ctx.closePath(); ctx.fillStyle = "#1d272a1f"; ctx.fill();          // before the ball: outside the cone
    const curve = (f, color, width, dash = []) => { ctx.beginPath(); xs.forEach((x, i) => (i ? ctx.lineTo(F.X(x), F.T(f(x))) : ctx.moveTo(F.X(x), F.T(f(x))))); ctx.setLineDash(dash); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); ctx.setLineDash([]); };
    curve((x) => gap(r, x), ORANGE, 2.5); curve((x) => gap(d, x), BLUE, 2.5); curve((x) => beta * x, INK, 2.5); ctx.restore();
    const tag = (x, t, text, align = "left", dy = -9) => { ctx.font = "500 12px Inter, sans-serif"; ctx.textAlign = align; const tw = ctx.measureText(text).width + 8, a = F.X(x), b = F.T(t) + dy; ctx.fillStyle = "#fffefbe0"; ctx.fillRect(align === "left" ? a - 4 : a - tw + 4, b - 8, tw, 16); ctx.fillStyle = INK; ctx.fillText(text, a, b); };
    const on = (p, t) => { const side = Math.sqrt(Math.max(t * t - p[1] * p[1], 0)); return p[0] - side > 0.2 ? p[0] - side : p[0] + side; }, bx = Math.min(8.9, 0.9 * TOP / beta);      // where a curve passes a given time
    tag(bx, beta * bx, "the thrown thing", "right", 12); tag(on(r, TOP * 0.66), TOP * 0.66, "friend", "right", 0); tag(on(d, TOP * 0.9), TOP * 0.9, "rival", "left", 0); tag(8.9, 0, w < 480 ? "too soon" : "too soon: it can’t be here yet", "right", -10);
    ctx.beginPath(); ctx.arc(...F.to([0, 0]), 6, 0, 7); ctx.fillStyle = "#3a2417"; ctx.fill();
    const [rx, ry] = F.to(r), [dx, dy] = F.to(d); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(rx, ry, 9, 0, 7); ctx.fillStyle = ORANGE; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.roundRect(dx - 8, dy - 8, 16, 16, 3); ctx.fillStyle = BLUE; ctx.fill(); ctx.stroke();
    let open = 0; who.forEach((z) => { if (z === 1) open += REACH / 361; }); const sec = (t) => `${t.toFixed(1)} beats`;
    read[0].textContent = sec(beta * r[0]); read[1].textContent = sec(Math.hypot(d[0] - r[0], d[1] - r[1])); read[2].textContent = `${open.toFixed(1)} spacings`;
    canvas.setAttribute("aria-label", `A lane seen from above, and below it the time at which something thrown, a friend and a rival can reach each spot. It reaches the friend in ${read[0].textContent}, the rival in ${read[1].textContent}, ${read[2].textContent} of the lane open. Arrow keys move the friend, with shift the rival.`);
  });
  const at = (e) => { const r = canvas.getBoundingClientRect(), F = frame(r.width, r.height), q = F.from([e.clientX - r.left, e.clientY - r.top]), far = (p) => Math.hypot(p[0] - q[0], p[1] - q[1]) * F.k; return { q: [Math.min(Math.max(q[0], 0.3), REACH - 0.2), Math.min(Math.max(q[1], -TALL / 2 + 0.2), TALL / 2 - 0.2)], on: far(st.r) < 24 ? "r" : far(st.d) < 24 ? "d" : null }; };
  canvas.addEventListener("pointerdown", (e) => { hold = at(e).on; if (hold) canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { const { q, on } = at(e); if (hold) { st[hold] = q; draw(); } else canvas.style.cursor = on ? "grab" : "default"; });
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { hold = null; });
  canvas.addEventListener("touchstart", (e) => { if (e.touches.length === 1 && at(e.touches[0]).on) e.preventDefault(); }, { passive: false });
  canvas.addEventListener("keydown", (e) => { const d = { ArrowUp: [0, 0.15], ArrowDown: [0, -0.15], ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0] }[e.key]; if (!d) return; e.preventDefault(); const k = e.shiftKey ? "d" : "r"; st[k] = [Math.min(Math.max(st[k][0] + d[0], 0.3), REACH - 0.2), Math.min(Math.max(st[k][1] + d[1], -1.5), 1.5)]; draw(); });
}
