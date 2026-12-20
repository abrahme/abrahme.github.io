// Figure 14, and 20 on three sports' floors. What a floor tells one agent: every landmark by its nearest point, with a
// distance that is negative inside an area.
import { markings } from "../geometry.js";
import { sharpCanvas, view, drawCourt, trace, arrow, INK, PAPER, ORANGE } from "../court.js";
import { el, choices } from "../ui.js";
import { ROOM, ROOM_MARKS } from "../place.js";

const PURPLE = "#8b5cc2", PAD = 12;
// names: spots, then lines and areas, then the boundary, then the target, which is a node of its own. open: lines with no inside
const FLOORS = {
  room: { start: [[19, -5], [4, -4.5]], at: 4, target: "target", open: [3], names: ["A doorway", "A lamp", "A bench", "A curb", "A pond", "A lawn", "The walls", "The target (a node)"] },
  basketball: { start: [[24.2, 19.8], [7, -5]], at: 10, target: "basket", open: [13], names: ["Left elbow", "Right elbow", "Nail", "Left block", "Right block", "Left wing", "Right wing", "Top of the key", "Left corner", "Right corner", "Three-point line", "Paint", "Restricted area", "Foul line", "Boundary", "Basket (a node)"] },
  soccer: { start: [[33.6, 13], [3.4, -1.6]], at: 11, target: "goal", open: [13], names: ["Left box corner", "Right box corner", "Penalty spot", "Left six-yard corner", "Right six-yard corner", "Left channel", "Right channel", "Top of the arc", "Left corner flag", "Right corner flag", "Final third", "Penalty area", "Six-yard box", "18-yard line", "Boundary", "Goal (a node)"] },
  hockey: { start: [[21, 13], [20, -3]], at: 10, target: "net", open: [13], names: ["Left face-off dot", "Right face-off dot", "High slot", "Left of the crease", "Right of the crease", "Left half-wall", "Right half-wall", "The point", "Left corner", "Right corner", "Blue line", "Slot", "Crease", "Tops of the circles", "Boundary", "Net (a node)"] },
};
// The whole message of one landmark: signed distance, where it lies from the direction of the target, and the speed toward it
export function message(p, v, { q, d }, target) {
  const e = [q[0] - p[0], q[1] - p[1]], r = Math.hypot(...e), ref = Math.atan2(target[1] - p[1], target[0] - p[0]);
  return { d, turn: r < 1e-6 ? 0 : Math.atan2(Math.sin(Math.atan2(e[1], e[0]) - ref), Math.cos(Math.atan2(e[1], e[0]) - ref)), closing: r < 1e-6 ? 0 : (v[0] * e[0] + v[1] * e[1]) / r };
}

export async function mount(root) {
  const court = root.dataset.place === "court", floors = court ? await (await fetch(new URL("../../data/landmarks.json", import.meta.url))).json() : { room: { ...ROOM_MARKS, halfLength: ROOM.halfLength, halfWidth: ROOM.halfWidth, target: ROOM.target } }, st = { on: court ? "basketball" : "room" }; let hold = null;
  const F = () => floors[st.on], S = () => FLOORS[st.on], spots = () => F().points.length, all = () => spots() + F().shapes.length, edge = () => all() - 1;
  if (court) root.appendChild(el(`<div class="fig-bar"></div>`)).append(choices({ name: "floor-sport", legend: "Floor", options: [["basketball", "Basketball"], ["soccer", "Soccer"], ["hockey", "Hockey"]], value: st.on, onChange: (v) => { st.on = v; fresh(); } }));
  const body = root.appendChild(el(`<div class="picker wide"><div class="court"><canvas tabindex="0" role="application"></canvas></div><div class="side"><table class="marks"><thead><tr><th scope="col">Landmark</th><th scope="col">Distance</th></tr></thead><tbody></tbody></table></div></div>`)), canvas = body.querySelector("canvas"), list = body.querySelector("tbody"); let rows = [];
  const read = root.appendChild(el(`<dl class="readouts steady"><div><dt></dt><dd></dd></div><div><dt></dt><dd></dd></div><div><dt>Speed toward it</dt><dd></dd></div></dl>`)), [title, angle] = read.querySelectorAll("dt"), say = read.querySelectorAll("dd");
  const heard = () => [...markings(st.p, F()), { q: F().target, d: Math.hypot(st.p[0] - F().target[0], st.p[1] - F().target[1]) }], num = (x) => { const y = court ? x : x / ROOM.L0; return `${y < 0 ? "−" : ""}${Math.abs(y).toFixed(Math.abs(y) < 9.95 ? 1 : 0)}`; }, unit = () => (court ? ` ${F().unit}` : "");
  const choose = (k) => { if (k === st.at) return; st.at = k; draw(); };
  const draw = sharpCanvas(canvas, court ? 1 : 1.04, (ctx, w, h) => {
    if (!st.p) return; const f = F(), s = S(), n = spots(), N = all(), V = view(f, w, h, PAD), M = heard(), me = V.to(st.p), v = s.start[1], m = message(st.p, v, M[st.at], f.target), shape = st.at >= n && st.at < N, area = shape && !s.open.includes(st.at), name = s.names[st.at].replace(" (a node)", "");
    const [x0, y0] = V.to([f.halfLength, f.halfWidth]), [x1, y1] = V.to([0, -f.halfWidth]); if (st.on !== "hockey") { ctx.fillStyle = "#faf8f2"; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); }
    if (!court) f.shapes.slice(0, -1).forEach((c, i) => { ctx.beginPath(); trace(ctx, c, V.to, !s.open.includes(n + i)); if (!s.open.includes(n + i)) { ctx.fillStyle = i === 1 ? "#d3e2e8" : "#dde6cd"; ctx.fill(); } ctx.strokeStyle = "#1d272a59"; ctx.lineWidth = 1.2; ctx.stroke(); });
    drawCourt(ctx, st.on, V.to, { line: "#1d272a3c" }); ctx.lineJoin = ctx.lineCap = "round";
    if (shape) { const c = f.shapes[st.at - n]; if (area && M[st.at].d < 0 && st.at !== edge()) { ctx.beginPath(); trace(ctx, c, V.to, true); ctx.fillStyle = "#8b5cc21c"; ctx.fill(); } ctx.beginPath(); trace(ctx, c, V.to); ctx.strokeStyle = PURPLE; ctx.lineWidth = 3; ctx.stroke(); }
    M.forEach(({ q }, k) => { const on = k === st.at, to = V.to(q); ctx.beginPath(); ctx.moveTo(...me); ctx.lineTo(...to); ctx.strokeStyle = on ? PURPLE : INK; ctx.globalAlpha = on ? 1 : court ? 0.2 : 0.35; ctx.lineWidth = on ? 2.5 : 1.2; ctx.stroke(); ctx.globalAlpha = 1; if (k < N) { ctx.beginPath(); ctx.arc(...to, on ? 5 : k < n ? 3.6 : 2.6, 0, 7); ctx.fillStyle = on ? PURPLE : k < n ? PAPER : INK; ctx.fill(); ctx.strokeStyle = on ? PAPER : INK; ctx.lineWidth = on ? 2 : 1.4; if (on || k < n) ctx.stroke(); } });
    const [bx, by] = V.to(f.target); ctx.beginPath(); ctx.arc(bx, by, 6, 0, 7); ctx.fillStyle = PAPER; ctx.fill(); ctx.strokeStyle = ORANGE; ctx.lineWidth = 3; ctx.stroke();
    arrow(ctx, me, V.to([st.p[0] + (court ? 0.5 : 0.9) * v[0], st.p[1] + (court ? 0.5 : 0.9) * v[1]]), INK, 2.2, 9); ctx.beginPath(); ctx.arc(...me, 9, 0, 7); ctx.fillStyle = ORANGE; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke();
    if (!court) { ctx.font = "500 11.5px Inter, sans-serif"; ctx.fillStyle = "#4a5356"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; for (const [t, p] of [["pond", [26.6, -14]], ["lawn", [37, 18]], ["curb", [8, 6.4]], ["doorway", [43.2, 12]], ["lamp", [11.8, 15]], ["bench", [7.8, -17]]]) ctx.fillText(t, ...V.to(p)); }
    rows.forEach((r, k) => { r.lastElementChild.textContent = `${num(M[k].d)}${unit()}`; r.classList.toggle("on", k === st.at); });
    const deg = Math.round(Math.abs(m.turn) * 180 / Math.PI), which = deg === 0 || deg === 180 ? `${deg}°` : `${deg}° ${m.turn > 0 ? "left" : "right"}`;
    title.textContent = name; angle.textContent = `Angle from the ${s.target}`; say[0].textContent = `${num(Math.abs(m.d))}${court ? ` ${f.unit}` : " spacings"}${area ? (m.d < 0 ? " inside" : " outside") : ""}`; say[1].textContent = which; say[2].textContent = court ? (Math.abs(m.closing) < 0.05 ? "none" : `${num(m.closing)} ${f.unit}/s`) : `${Math.round(100 * m.closing / ROOM.vmax)}% of top`.replace("-", "−");
    canvas.setAttribute("aria-label", `${court ? `Half a ${{ basketball: "court", soccer: "pitch", hockey: "rink" }[st.on]}` : "A floor with a pond, a lawn, a curb and walls"}, with one ${court ? "player" : "agent"} and lines to the nearest point of each landmark. ${name}: ${say[0].textContent}, ${say[1].textContent} from the direction of the ${s.target}. Arrow keys move them, N selects the next landmark.`);
  });
  const fresh = () => { st.p = S().start[0]; st.at = S().at; list.textContent = ""; rows = S().names.map((n, k) => { const r = list.appendChild(document.createElement("tr")), a = r.appendChild(document.createElement("th")); a.scope = "row"; a.textContent = n; r.appendChild(document.createElement("td")); if (k === all()) r.className = "node"; for (const t of ["pointerenter", "click"]) r.addEventListener(t, () => choose(k)); return r; }); body.querySelector("thead th:last-child").textContent = court ? "Distance" : "Spacings"; draw(); };
  const keep = ([x, y]) => [Math.min(Math.max(x, 0.5), F().halfLength - 0.5), Math.min(Math.max(y, 0.5 - F().halfWidth), F().halfWidth - 0.5)];
  const where = (e) => { const r = canvas.getBoundingClientRect(), V = view(F(), r.width, r.height, PAD), px = [e.clientX - r.left, e.clientY - r.top], me = V.to(st.p), q = V.from(px); return { q: keep(q), on: Math.hypot(me[0] - px[0], me[1] - px[1]) < 24, near: () => { let best = null, d = 16; [...markings(q, F()), { d: Math.hypot(q[0] - F().target[0], q[1] - F().target[1]) }].forEach((m, k) => { const z = Math.abs(m.d) * V.k + (k < spots() ? 0 : 4); if (z < d) { d = z; best = k; } }); return best; } }; };   // a spot wins over the line it sits on
  canvas.addEventListener("pointerdown", (e) => { const a = where(e); if (a.on) { hold = true; canvas.setPointerCapture(e.pointerId); } else { const k = a.near(); if (k !== null) choose(k); } });
  canvas.addEventListener("pointermove", (e) => { const a = where(e); if (hold) { st.p = a.q; draw(); return; } const k = a.on ? null : a.near(); canvas.style.cursor = a.on ? "grab" : k === null ? "default" : "pointer"; if (k !== null && e.pointerType === "mouse") choose(k); });
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { hold = null; });
  canvas.addEventListener("touchstart", (e) => { if (e.touches.length === 1 && where(e.touches[0]).on) e.preventDefault(); }, { passive: false });
  canvas.addEventListener("keydown", (e) => {
    const u = F().halfLength / 47, d = { ArrowUp: [u, 0], ArrowDown: [-u, 0], ArrowLeft: [0, u], ArrowRight: [0, -u] }[e.key]; if (d) { e.preventDefault(); st.p = keep([st.p[0] + d[0], st.p[1] + d[1]]); draw(); return; }
    if (e.key === "n" || e.key === "N") { st.at = (st.at + 1) % (all() + 1); draw(); }
  });
  fresh();
}
