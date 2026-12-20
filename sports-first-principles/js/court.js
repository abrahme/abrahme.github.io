// Court lines and small canvas helpers. Court coordinates: x runs from halfway to the target, y across. On screen the
// target is at the top, for every sport.
export const INK = "#1d272a", PAPER = "#fffefb", ORANGE = "#ed5700", BLUE = "#2a78d6", SLATE = "#656c6f";

const arc = (cx, cy, r, from, to, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];

// The lines of the attacking half as chains of points: {kind: "edge" | "line" | "target", pts}
export function courtLines(sport) {
  const P = Math.PI;
  if (sport === "room") return [{ kind: "edge", pts: [[0, 25], [47, 25], [47, -25], [0, -25], [0, 25]] }];                       // a floor with four walls
  if (sport === "soccer") {
    const L = 52.5, W = 34, a = Math.acos(5.5 / 9.15);
    return [{ kind: "edge", pts: [[0, W], [L, W], [L, -W], [0, -W]] }, { kind: "line", pts: [[0, -W], [0, W]] },
      { kind: "line", pts: rect(L - 16.5, -20.16, L, 20.16) }, { kind: "line", pts: rect(L - 5.5, -9.16, L, 9.16) }, { kind: "line", pts: arc(L - 11, 0, 0.25, 0, 2 * P, 12) },
      { kind: "line", pts: arc(L - 11, 0, 9.15, P - a, P + a) }, { kind: "line", pts: arc(0, 0, 9.15, -P / 2, P / 2) }, { kind: "target", pts: [[L, -3.66], [L, 3.66]] }];
  }
  if (sport === "hockey") {                                                                           // attacking half of the rink, feet
    const L = 100, W = 42.5, g = L - 11, c = 28;
    return [{ kind: "edge", pts: [[0, W], [L - c, W], ...arc(L - c, W - c, c, P / 2, 0, 16), ...arc(L - c, c - W, c, 0, -P / 2, 16), [0, -W]] }, { kind: "line", pts: [[0, -W], [0, W]] }, { kind: "line", pts: [[25, -W], [25, W]] }, { kind: "line", pts: [[g, -W + 2], [g, W - 2]] },
      { kind: "line", pts: arc(g, 0, 6, P / 2, 1.5 * P, 24) }, ...[22, -22].map((y) => ({ kind: "line", pts: arc(L - 31, y, 15, 0, 2 * P) })), { kind: "target", pts: [[g, -3], [g, 3]] }];
  }
  const [L, W, gap, r3, c3, ft, lane] = sport === "fiba" ? [46.92, 24.6, 5.17, 22.15, 21.65, 19.03, 8.04] : [47, 25, 5.25, 23.75, 22, 19, 8], bx = L - gap, a = Math.asin(c3 / r3), x3 = bx - Math.sqrt(r3 * r3 - c3 * c3);       // NBA or FIBA half court, feet
  return [{ kind: "edge", pts: [[0, W], [L, W], [L, -W], [0, -W]] }, { kind: "line", pts: [[0, -W], [0, W]] },
    { kind: "line", pts: [[L, c3], [x3, c3], ...arc(bx, 0, r3, P - a, P + a, 64), [L, -c3]] }, { kind: "line", pts: rect(L - ft, -lane, L, lane) },
    { kind: "line", pts: arc(L - ft, 0, 6, 0, 2 * P) }, { kind: "line", pts: arc(bx, 0, 4, P / 2, 1.5 * P, 24) }, { kind: "line", pts: arc(0, 0, 6, -P / 2, P / 2) },
    { kind: "line", pts: [[L - 4, -3], [L - 4, 3]] }, { kind: "target", pts: arc(bx, 0, 0.75, 0, 2 * P, 24) }];
}

// A canvas that keeps its backing store at the screen's resolution. draw(ctx, width, height) in CSS pixels.
export function sharpCanvas(canvas, aspect, draw) {
  const ctx = canvas.getContext("2d");
  const fit = () => {
    const w = canvas.clientWidth, h = Math.round(w / aspect), q = Math.min(window.devicePixelRatio || 1, 2);
    if (!w) return;
    canvas.style.height = h + "px";
    if (canvas.width !== Math.round(w * q) || canvas.height !== Math.round(h * q)) { canvas.width = Math.round(w * q); canvas.height = Math.round(h * q); }
    ctx.setTransform(q, 0, 0, q, 0, 0);
    ctx.clearRect(0, 0, w, h);
    draw(ctx, w, h);
  };
  let seen = 0; new ResizeObserver(() => { if (canvas.clientWidth !== seen) { seen = canvas.clientWidth; requestAnimationFrame(fit); } }).observe(canvas);
  return fit;
}

// Court to pixels with the target at the top, and back
export function view(s, w, h, pad = 10) {
  const k = Math.min((w - 2 * pad) / (2 * s.halfWidth), (h - 2 * pad) / s.halfLength), cx = w / 2, by = h / 2 + k * s.halfLength / 2;
  return { k, to: ([x, y]) => [cx - k * y, by - k * x], from: ([u, v]) => [(by - v) / k, (cx - u) / k] };
}

export function trace(ctx, pts, to, close = false) {
  pts.forEach((p, i) => { const [u, v] = to(p); if (i) ctx.lineTo(u, v); else ctx.moveTo(u, v); });
  if (close) ctx.closePath();
}

export function drawCourt(ctx, sport, to, { line = "#1d272a66", width = 1 } = {}) {
  ctx.save(); ctx.lineJoin = "round";
  for (const { kind, pts } of courtLines(sport)) {
    ctx.beginPath(); trace(ctx, pts, to);
    ctx.lineJoin = "round"; ctx.strokeStyle = kind === "target" ? ORANGE : kind === "edge" ? "#1d272ab0" : line; ctx.lineWidth = kind === "line" ? width : kind === "edge" ? width * 1.6 : width * 2;
    ctx.stroke();
  }
  ctx.restore();
}

export function arrow(ctx, [x0, y0], [x1, y1], color, width = 2, head = 8) {
  const a = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 2) return;
  const b = Math.min(head, len);
  ctx.save(); ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - 0.7 * b * Math.cos(a), y1 - 0.7 * b * Math.sin(a)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - b * Math.cos(a - 0.45), y1 - b * Math.sin(a - 0.45)); ctx.lineTo(x1 - b * Math.cos(a + 0.45), y1 - b * Math.sin(a + 0.45)); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// Paint a grid z[j * nx + i] (x from halfway to the target, y from right to left) over the box [x0, y0, x1, y1] of the
// court, smoothly. color(z) -> [r, g, b, alpha 0 to 255]
export function shade(ctx, z, nx, ny, color, to, [lx, ly, hx, hy]) {
  const c = document.createElement("canvas"); c.width = ny; c.height = nx; const g = c.getContext("2d"), im = g.createImageData(ny, nx);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) im.data.set(color(z[j * nx + i]), 4 * ((nx - 1 - i) * ny + (ny - 1 - j)));
  g.putImageData(im, 0, 0); const [u0, v0] = to([hx, hy]), [u1, v1] = to([lx, ly]), du = (u1 - u0) / (ny - 1) / 2, dv = (v1 - v0) / (nx - 1) / 2;
  ctx.save(); ctx.beginPath(); ctx.rect(u0, v0, u1 - u0, v1 - v0); ctx.clip(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; ctx.drawImage(c, u0 - du, v0 - dv, u1 - u0 + 2 * du, v1 - v0 + 2 * dv); ctx.restore();
}
const mix = (a, b, q) => a.map((x, i) => Math.round(x + (b[i] - x) * q));
// Height of a landscape: slate for wells, ochre for hills, paper where it is flat. top: the height drawn in full color
export const relief = (top) => (z) => { const q = Math.min(Math.abs(z) / top, 1) ** 0.85; return [...mix([250, 248, 242], z < 0 ? [86, 112, 124] : [214, 158, 62], q), 255]; };

// --- contours of a grid z[j * nx + i]

// The region z < level as one path: full runs of cells as rectangles, crossed cells as polygons
export function fillBelow(ctx, z, xs, ys, level, to) {
  const nx = xs.length, ny = ys.length;
  ctx.beginPath();
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const full = (k) => k < nx - 1 && z[j * nx + k] < level && z[j * nx + k + 1] < level && z[(j + 1) * nx + k] < level && z[(j + 1) * nx + k + 1] < level;
    if (full(i)) { let k = i; while (full(k + 1)) k++; trace(ctx, [[xs[i], ys[j]], [xs[k + 1], ys[j]], [xs[k + 1], ys[j + 1]], [xs[i], ys[j + 1]]], to, true); i = k; continue; }
    const c = [[xs[i], ys[j], z[j * nx + i]], [xs[i + 1], ys[j], z[j * nx + i + 1]], [xs[i + 1], ys[j + 1], z[(j + 1) * nx + i + 1]], [xs[i], ys[j + 1], z[(j + 1) * nx + i]]], pts = [];
    for (let m = 0; m < 4; m++) {
      const a = c[m], b = c[(m + 1) % 4];
      if (a[2] < level) pts.push([a[0], a[1]]);
      if ((a[2] < level) !== (b[2] < level)) { const t = (level - a[2]) / (b[2] - a[2]); pts.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
    }
    if (pts.length > 2) trace(ctx, pts, to, true);
  }
  ctx.fill();
}

// The line z = level as chains of points
export function contour(z, xs, ys, level) {
  const nx = xs.length, ny = ys.length, next = new Map();
  const cut = (e) => {                                                            // edge ids: 2n horizontal from node n, 2n + 1 vertical
    const n = e >> 1, i = n % nx, j = (n - i) / nx, m = e & 1 ? n + nx : n + 1, t = (level - z[n]) / (z[m] - z[n]);
    return e & 1 ? [xs[i], ys[j] + t * (ys[j + 1] - ys[j])] : [xs[i] + t * (xs[i + 1] - xs[i]), ys[j]];
  };
  const link = (a, b) => { (next.get(a) || next.set(a, []).get(a)).push(b); (next.get(b) || next.set(b, []).get(b)).push(a); };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const n = j * nx + i, s = [z[n] < level, z[n + 1] < level, z[n + nx + 1] < level, z[n + nx] < level], e = [2 * n, 2 * (n + 1) + 1, 2 * (n + nx), 2 * n + 1], hit = [];
    for (let m = 0; m < 4; m++) if (s[m] !== s[(m + 1) % 4]) hit.push(e[m]);
    if (hit.length === 2) link(hit[0], hit[1]);
    else if (hit.length === 4) { const mid = (z[n] + z[n + 1] + z[n + nx] + z[n + nx + 1]) / 4 < level; if (mid === s[0]) { link(hit[0], hit[1]); link(hit[2], hit[3]); } else { link(hit[0], hit[3]); link(hit[1], hit[2]); } }
  }
  const chains = [], used = new Set();
  const walk = (start) => {
    const pts = [cut(start)]; used.add(start);
    for (let at = start; ;) { const to = next.get(at).find((e) => !used.has(e)); if (to === undefined) { if (pts.length > 2 && next.get(at).includes(start)) pts.push(pts[0]); break; } used.add(to); pts.push(cut(to)); at = to; }
    return pts;
  };
  for (const [e, n] of next) if (n.length === 1 && !used.has(e)) chains.push(walk(e));
  for (const e of next.keys()) if (!used.has(e)) chains.push(walk(e));
  return chains;
}
