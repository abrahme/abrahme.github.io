// Cheapest paths over a map of costs: the arrival time T with |grad T| = cost, by fast marching (Sethian 1996), and the
// path that runs straight down it. Grids are z[j * nx + i] with square cells of side h.

export function march(cost, nx, ny, h, [sx, sy]) {
  const N = nx * ny, T = new Float64Array(N).fill(Infinity), done = new Uint8Array(N), fixed = new Uint8Array(N), heap = new Int32Array(N + 1), at = new Int32Array(N).fill(-1);
  let size = 0;
  const up = (k) => { const n = heap[k]; while (k > 0) { const p = (k - 1) >> 1, m = heap[p]; if (T[m] <= T[n]) break; heap[k] = m; at[m] = k; k = p; } heap[k] = n; at[n] = k; };
  const down = (k) => { const n = heap[k]; for (;;) { let c = 2 * k + 1; if (c >= size) break; if (c + 1 < size && T[heap[c + 1]] < T[heap[c]]) c++; if (T[heap[c]] >= T[n]) break; heap[k] = heap[c]; at[heap[k]] = k; k = c; } heap[k] = n; at[n] = k; };
  const push = (n, t) => { if (t >= T[n]) return; T[n] = t; if (at[n] < 0) { heap[size] = n; at[n] = size++; } up(at[n]); };
  // plain distances close to the source, where the scheme is at its worst: as far out as the cost is the same all round
  const ci = sx / h, cj = sy / h, c0 = cost[Math.round(cj) * nx + Math.round(ci)], box = (r, fn) => { for (let j = Math.max(0, Math.floor(cj) - r); j <= Math.min(ny - 1, Math.floor(cj) + r + 1); j++) for (let i = Math.max(0, Math.floor(ci) - r); i <= Math.min(nx - 1, Math.floor(ci) + r + 1); i++) fn(j * nx + i, i, j); };
  let r = 1; for (let same = true; same && r < 12;) { box(r + 1, (n) => { if (Math.abs(cost[n] - c0) > 1e-9) same = false; }); if (same) r++; }
  box(r, (n, i, j) => { push(n, Math.hypot(i - ci, j - cj) * h * cost[n]); if (r > 1) fixed[n] = 1; });       // exact there, so the scheme may not touch them
  while (size) {
    const n = heap[0]; size--; if (size) { heap[0] = heap[size]; at[heap[0]] = 0; down(0); }
    at[n] = -1; done[n] = 1;
    const i = n % nx, j = (n - i) / nx;
    for (const [m, ok] of [[n - 1, i > 0], [n + 1, i < nx - 1], [n - nx, j > 0], [n + nx, j < ny - 1]]) {
      if (!ok || done[m] || fixed[m]) continue;
      const a = m % nx, b = (m - a) / nx, f = cost[m] * h;
      // along each axis the cheaper finished neighbor, with the one behind it for a second-order slope where there is one
      let A = 0, B = 0, C = -f * f, one = Infinity, high = 0;
      for (const [lo, hi, s, at0, end] of [[a > 0, a < nx - 1, 1, a, nx - 1], [b > 0, b < ny - 1, nx, b, ny - 1]]) {
        const p = lo && done[m - s] ? T[m - s] : Infinity, q = hi && done[m + s] ? T[m + s] : Infinity, v = Math.min(p, q), way = p <= q ? -1 : 1;
        if (v === Infinity) continue;
        const far = m + 2 * way * s, two = (way < 0 ? at0 > 1 : at0 < end - 1) && done[far] && T[far] <= v, w = two ? 2.25 : 1, t0 = two ? (4 * v - T[far]) / 3 : v;
        A += w; B += w * t0; C += w * t0 * t0; one = Math.min(one, t0 + f / Math.sqrt(w)); high = Math.max(high, t0);
      }
      const root = B * B - A * C, t = root >= 0 ? (B + Math.sqrt(root)) / A : Infinity;
      push(m, t >= high && t < Infinity ? Math.min(t, one) : one);
    }
  }
  return T;
}

// From a point down to the source of T, as a chain of points
export function descend(T, nx, ny, h, from, to, step = 0.5) {
  const val = (i, j) => T[Math.min(Math.max(j, 0), ny - 1) * nx + Math.min(Math.max(i, 0), nx - 1)], pts = [from];
  let [x, y] = from;
  for (let k = 0; k < 6 * (nx + ny) / step; k++) {
    if (Math.hypot(x - to[0], y - to[1]) < 1.6 * h) break;
    const u = x / h, v = y / h, i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j;
    const gx = (1 - t) * (val(i + 1, j) - val(i, j)) + t * (val(i + 1, j + 1) - val(i, j + 1)), gy = (1 - s) * (val(i, j + 1) - val(i, j)) + s * (val(i + 1, j + 1) - val(i + 1, j)), m = Math.hypot(gx, gy);
    if (!(m > 0) || !isFinite(m)) break;
    x -= step * h * gx / m; y -= step * h * gy / m;
    pts.push([x, y]);
  }
  pts.push(to);
  return pts;
}

// Even out the small zigzags a path picks up beside a steep step in cost, and thin it
export function smooth(pts, rounds = 24, keep = 3) {
  let p = pts;
  for (let r = 0; r < rounds; r++) p = p.map((q, i) => (i && i < p.length - 1 ? [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4] : q));
  return p.filter((_, i) => i % keep === 0 || i === p.length - 1);
}
