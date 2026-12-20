// Figure 1. A walk across town: every place has a cost, the path is the cheapest one, and many walks give the map away.
import { march, descend, smooth } from "../eikonal.js";
import { sharpCanvas, trace, INK, PAPER, ORANGE, SLATE } from "../court.js";
import { el, slider, reducedMotion } from "../ui.js";

const W = 120, H = 72, h = 0.5, nx = W / h + 1, ny = H / h + 1, HALF = 1.7, WALL = 30;               // the town in blocks of about 8 m; a street's half-width; what a building costs
const STREETS = [[[0, 9], [120, 9]], [[0, 26], [54, 26], [98, 24], [120, 24]], [[0, 44], [54, 45]], [[98, 43], [120, 42]], [[0, 63], [120, 63]],
  [[10, 0], [10, 72]], [[31, 0], [32, 72]], [[54, 0], [54, 72]], [[98, 0], [98, 72]], [[112, 0], [112, 72]], [[76, 0], [76, 25]], [[10, 44], [31, 26]]];
const PARK = [[54, 26], [98, 24], [98, 63], [54, 63]], HILL = [76, 42, 7.5];                         // centre and width of the hill
const START = { from: [5, 63], to: [114, 12], shop: [43, 9] };

const toStreet = (x, y) => Math.min(...STREETS.map((s) => Math.min(...s.slice(1).map((b, k) => { const a = s[k], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(Math.max(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0), 1); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); }))));
const inPark = (x, y) => x > 54 && x < 98 && y > 25 && y < 63;
const bump = (x, y, [a, b, r]) => Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (2 * r * r));

// What one step costs at every place
export function costs({ streets, hill, pull, shop }) {
  const c = new Float64Array(nx * ny);
  for (let j = 0, n = 0; j < ny; j++) for (let i = 0; i < nx; i++, n++) {
    const x = i * h, y = j * h, shut = streets && !inPark(x, y) && OPEN[n] > HALF;
    c[n] = shut ? WALL : (1 + (hill ? 3.2 * bump(x, y, HILL) : 0)) * (1 - 0.82 * pull * bump(x, y, [...shop, 12]));
  }
  return c;
}
const OPEN = new Float64Array(nx * ny); for (let j = 0, n = 0; j < ny; j++) for (let i = 0; i < nx; i++, n++) OPEN[n] = toStreet(i * h, j * h);
// Walks between random pairs of places: the next few on each call
export function walker(c, spot) {
  return (list) => {
    const to = spot(), T = march(c, nx, ny, h, to);
    for (let k = 0; k < 5; k++) { const from = spot(); if (Math.hypot(from[0] - to[0], from[1] - to[1]) > 25) list.push(smooth(descend(T, nx, ny, h, from, to))); }
  };
}
export const dice = (seed = 7) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
export const path = (c, from, to) => smooth(descend(march(c, nx, ny, h, to), nx, ny, h, from, to));
const length = (p) => p.slice(1).reduce((s, q, k) => s + Math.hypot(q[0] - p[k][0], q[1] - p[k][1]), 0);

// The nearest place one can stand when the streets are there
export function standing([x, y]) {
  x = Math.min(Math.max(x, 1), W - 1); y = Math.min(Math.max(y, 1), H - 1);
  if (inPark(x, y) || toStreet(x, y) < HALF * 0.6) return [x, y];
  let best = [x, y], d = Infinity;
  for (let j = 2; j < ny - 2; j++) for (let i = 2; i < nx - 2; i++) if (OPEN[j * nx + i] < HALF * 0.5 || inPark(i * h, j * h)) { const q = (i * h - x) ** 2 + (j * h - y) ** 2; if (q < d) { d = q; best = [i * h, j * h]; } }
  return best;
}

export async function mount(root) {
  const st = { streets: true, hill: true, pull: 0.8, from: [...START.from], to: [...START.to], shop: [...START.shop], map: true, walks: [] };
  const bar = root.appendChild(el(`<div class="fig-bar"><label class="check"><input type="checkbox" checked>Streets</label><label class="check"><input type="checkbox" checked>A hill in the park</label><button class="btn" type="button" style="margin-left:auto">Hide the map, show 100 walks</button></div>`));
  const [streets, hill] = bar.querySelectorAll("input"), flip = bar.querySelector("button");
  const pull = slider({ label: "The coffee shop’s pull", min: 0, max: 1, step: 0.01, value: st.pull, format: (x) => (x ? `${Math.round(100 * x)}%` : "none"), onInput: (x) => { st.pull = x; update(); } });
  pull.node.style.width = "190px"; bar.insertBefore(pull.node, flip);
  const canvas = root.appendChild(el(`<div class="walk"><canvas tabindex="0" role="img"></canvas></div>`)).firstElementChild;
  const read = root.appendChild(el(`<dl class="readouts"><div><dt>As the crow flies</dt><dd></dd></div><div><dt>The way I walk</dt><dd></dd></div><div><dt>Extra distance</dt><dd></dd></div></dl>`)).querySelectorAll("dd");
  const layer = document.createElement("canvas"); let cost, way, timer = 0, hold = null, drawn = 0;      // the walks are kept on a layer of their own, so that only new ones are drawn

  const free = (p) => (st.streets ? standing(p) : [Math.min(Math.max(p[0], 1), W - 1), Math.min(Math.max(p[1], 1), H - 1)]);
  function update() {
    if (st.streets) for (const k of ["from", "to", "shop"]) if (hold !== k) st[k] = free(st[k]);
    cost = costs(st); way = path(cost, free(st.from), free(st.to));
    const crow = 8 * Math.hypot(st.to[0] - st.from[0], st.to[1] - st.from[1]), mine = 8 * length(way);
    read[0].textContent = `${Math.round(crow / 10) * 10} m`; read[1].textContent = `${Math.round(mine / 10) * 10} m`; read[2].textContent = `${Math.max(0, Math.round(100 * (mine / crow - 1)))}%`;
    canvas.setAttribute("aria-label", `Map of a small town with a path across it. The straight line is ${read[0].textContent}, the walk is ${read[1].textContent}.`);
    if (!st.map) collect(); else draw();
  }
  // A hundred walks between places all over town, added a few at a time
  function collect() {
    clearTimeout(timer); st.walks = []; drawn = 0;
    const rnd = dice(), next = walker(cost, () => free([rnd() * W, rnd() * H]));
    const more = () => {
      next(st.walks);
      if (st.walks.length < 100) { if (reducedMotion()) more(); else { draw(); timer = setTimeout(more, 60); } } else draw();
    };
    more();
  }
  const draw = sharpCanvas(canvas, W / H, (ctx, w) => {
    if (!cost) return;
    const k = w / W, to = ([x, y]) => [x * k, y * k];
    ctx.lineJoin = ctx.lineCap = "round";
    if (st.map) {
      ctx.fillStyle = st.streets ? "#e7e3d7" : "#f7f5ee"; ctx.fillRect(0, 0, w, H * k);
      if (st.streets) {
        ctx.strokeStyle = PAPER; ctx.lineWidth = 2 * HALF * k; for (const s of STREETS) { ctx.beginPath(); trace(ctx, s, to); ctx.stroke(); }
        ctx.beginPath(); trace(ctx, PARK, to, true); ctx.fillStyle = "#eef0e4"; ctx.fill();
      }
      if (st.hill) for (const z of [0.15, 0.35, 0.6, 0.85]) { ctx.beginPath(); ctx.arc(HILL[0] * k, HILL[1] * k, HILL[2] * Math.sqrt(-2 * Math.log(z)) * k, 0, 7); ctx.fillStyle = "#656c6f18"; ctx.fill(); ctx.strokeStyle = "#656c6f55"; ctx.lineWidth = 1; ctx.stroke(); }
      if (st.pull) { const g = ctx.createRadialGradient(...to(st.shop), 0, ...to(st.shop), 26 * k); g.addColorStop(0, `rgba(237,87,0,${0.3 * st.pull})`); g.addColorStop(1, "rgba(237,87,0,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, H * k); }
      ctx.beginPath(); trace(ctx, [st.from, st.to], to); ctx.setLineDash([2, 6]); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); trace(ctx, way, to); ctx.strokeStyle = PAPER; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = ORANGE; ctx.lineWidth = 3; ctx.stroke();
    } else {
      const g = layer.getContext("2d"), q = canvas.width / w;
      if (layer.width !== canvas.width || layer.height !== canvas.height) { layer.width = canvas.width; layer.height = canvas.height; drawn = 0; }
      if (!drawn) g.clearRect(0, 0, layer.width, layer.height);
      g.setTransform(q, 0, 0, q, 0, 0); g.lineJoin = g.lineCap = "round"; g.strokeStyle = "#b843002c"; g.lineWidth = 2.2;
      for (; drawn < st.walks.length; drawn++) { g.beginPath(); trace(g, st.walks[drawn], to); g.stroke(); }
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(layer, 0, 0); ctx.restore();
      return;
    }
    const label = (p, text, dx = 0, dy = -15) => { const [x, y] = to(p); ctx.font = "500 12px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; const tw = ctx.measureText(text).width + 10, cx = Math.min(Math.max(x + dx, tw / 2 + 2), w - tw / 2 - 2), cy = y + dy < 12 ? y + 18 : y + dy; ctx.fillStyle = "#fffefbe8"; ctx.fillRect(cx - tw / 2, cy - 9, tw, 18); ctx.fillStyle = INK; ctx.fillText(text, cx, cy + 0.5); };
    if (st.hill) label([HILL[0], HILL[1]], "Hill", 0, 0);
    if (st.pull) { const [x, y] = to(st.shop); ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fillStyle = "#3a2417"; ctx.fill(); ctx.beginPath(); ctx.arc(x + 7, y, 3.5, -1.4, 1.4); ctx.strokeStyle = "#3a2417"; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fillStyle = "#9a6a45"; ctx.fill(); label(st.shop, "Coffee", 0, 19); }
    for (const [p, text] of [[st.from, "Start"], [st.to, "End"]]) { ctx.beginPath(); ctx.arc(...to(p), 6, 0, 7); ctx.fillStyle = INK; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke(); label(p, text); }
  });
  streets.addEventListener("change", () => { st.streets = streets.checked; update(); });
  hill.addEventListener("change", () => { st.hill = hill.checked; update(); });
  flip.addEventListener("click", () => { st.map = !st.map; clearTimeout(timer); flip.textContent = st.map ? "Hide the map, show 100 walks" : "Show the map again"; if (st.map) draw(); else collect(); });

  const where = (e) => { const r = canvas.getBoundingClientRect(), k = W / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  const near = (e) => { const q = where(e), reach = 22 * W / canvas.clientWidth; let best = null, d = reach; for (const k of ["from", "to", ...(st.pull ? ["shop"] : [])]) { const z = Math.hypot(st[k][0] - q[0], st[k][1] - q[1]); if (z < d) { d = z; best = k; } } return st.map ? best : null; };
  canvas.addEventListener("pointerdown", (e) => { hold = near(e); if (hold) canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (hold) { st[hold] = free(where(e)); update(); } else canvas.style.cursor = near(e) ? "grab" : "default"; });
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { hold = null; });
  canvas.addEventListener("touchstart", (e) => { if (e.touches.length === 1 && near(e.touches[0])) e.preventDefault(); }, { passive: false });
  canvas.addEventListener("keydown", (e) => { const d = { ArrowUp: [0, -2], ArrowDown: [0, 2], ArrowLeft: [-2, 0], ArrowRight: [2, 0] }[e.key]; if (!d || !st.map) return; e.preventDefault(); const k = e.shiftKey ? "from" : "to", p = [Math.min(Math.max(st[k][0] + d[0], 1), W - 1), Math.min(Math.max(st[k][1] + d[1], 1), H - 1)]; st[k] = free(p); update(); });
  update();
}
