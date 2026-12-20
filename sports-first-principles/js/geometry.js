// The metric of the article, in the browser: a port of large_motion_model/finsler.py, tested against it.
// Points and vectors are [x, y]. A "sport" is an entry of data/constants.json: lengths in its own unit (feet or
// metres), time in seconds. The arrival time of the model's metric is F(y) * clock * L0 / vmax.

const TINY = 1e-6;

// Gauss-Legendre nodes and weights on [0, 1]
export function gauss(n) {
  const t = [], w = [];
  for (let i = 1; i <= n; i++) {
    let x = Math.cos(Math.PI * (i - 0.25) / (n + 0.5)), dp = 1;
    for (let k = 0; k < 100; k++) {
      let a = 1, b = x;
      for (let j = 2; j <= n; j++) [a, b] = [b, ((2 * j - 1) * x * b - (j - 1) * a) / j];
      dp = n * (x * b - a) / (x * x - 1);
      const step = b / dp;
      x -= step;
      if (Math.abs(step) < 1e-15) break;
    }
    t.push(0.5 * (1 - x)); w.push(1 / ((1 - x * x) * dp * dp));
  }
  return { t, w };
}
const G8 = gauss(8);

// The playing surface: an end line behind the target and two side lines. No line at halfway.
export const boxOf = (s) => ({ xHi: s.halfLength, yLo: -s.halfWidth, yHi: s.halfWidth, ...(s.closed ? { xLo: 0 } : {}) });      // closed: a wall behind as well

// The metric's numbers: {gamma, kappa, eps, L0, vmax}. kappa = 0 removes the walls, gamma = 0 the momentum.
export const settings = (s, over = {}) => ({ gamma: s.gamma, kappa: s.kappa, eps: s.eps, L0: s.L0, vmax: s.vmax, ...over });

// alpha = diag(a, b): one plus kappa / (d^2 + eps) for each boundary line, d the distance inside it over L0
export function boundaryDiag(x, c, box) {
  let a = 1, b = 1;
  if (box && c.kappa) {
    const term = (d) => { const u = Math.max(d, 0) / c.L0; return c.kappa / (u * u + c.eps); };
    a += term(box.xHi - x[0]); if (box.xLo !== undefined) a += term(x[0] - box.xLo);
    b += term(box.yHi - x[1]) + term(x[1] - box.yLo);
  }
  return [a, b];
}

// One tensor per player at his own position: alpha = [a, b] (diagonal) and the drift one-form omega = -gamma v / vmax
export function localMetric(p, v, c, box) {
  let vx = v[0] / c.vmax, vy = v[1] / c.vmax;
  const m = Math.max(Math.hypot(vx, vy), 1);
  return { alpha: boundaryDiag(p, c, box), omega: [-c.gamma * vx / m, -c.gamma * vy / m] };
}

export const normF = ({ alpha, omega }, y) =>
  Math.sqrt(Math.max(alpha[0] * y[0] * y[0] + alpha[1] * y[1] * y[1], 0)) + omega[0] * y[0] + omega[1] * y[1];

// log_p(q): the tangent at p of the geodesic to q, with its length; and that length. Lengths over L0.
export function logMap(p, q, c, box, nodes = G8) {
  let sx = 0, sy = 0;
  for (let i = 0; i < nodes.t.length; i++) {
    sx += nodes.w[i] * Math.sqrt(boundaryDiag([p[0] + nodes.t[i] * (q[0] - p[0]), p[1]], c, box)[0]);
    sy += nodes.w[i] * Math.sqrt(boundaryDiag([p[0], p[1] + nodes.t[i] * (q[1] - p[1])], c, box)[1]);
  }
  const dX = sx * (q[0] - p[0]) / c.L0, dY = sy * (q[1] - p[1]) / c.L0, [a, b] = boundaryDiag(p, c, box);
  return { y: [dX / Math.sqrt(a), dY / Math.sqrt(b)], d: Math.hypot(dX, dY), stretched: [dX, dY] };
}

// The point reached from p along the geodesic with initial tangent y: the inverse of logMap
export function expMap(p, y, c, box, iters = 3, nodes = G8) {
  const [a0, b0] = boundaryDiag(p, c, box), r = [Math.sqrt(a0), Math.sqrt(b0)];
  let q = [p[0] + y[0] * c.L0, p[1] + y[1] * c.L0];
  for (let k = 0; k < iters; k++) {
    const got = logMap(p, q, c, box, nodes).y, [a1, b1] = boundaryDiag(q, c, box);
    q = [q[0] + (y[0] - got[0]) * c.L0 * r[0] / Math.sqrt(a1), q[1] + (y[1] - got[1]) * c.L0 * r[1] / Math.sqrt(b1)];
  }
  return q;
}

// Parallel transport of v from one point to another: each component rescaled, whatever the path
export function transport(v, from, to, c, box) {
  const [a0, b0] = boundaryDiag(from, c, box), [a1, b1] = boundaryDiag(to, c, box);
  return [v[0] * Math.sqrt(a0 / a1), v[1] * Math.sqrt(b0 / b1)];
}

// g_ab(y) = (1/2) d^2 F^2 / dy^a dy^b as [gxx, gxy, gyy]
export function fundamentalTensor({ alpha, omega }, y) {
  const a = Math.sqrt(Math.max(alpha[0] * y[0] * y[0] + alpha[1] * y[1] * y[1], TINY * TINY));
  const l = [alpha[0] * y[0] / a, alpha[1] * y[1] / a], r = (a + omega[0] * y[0] + omega[1] * y[1]) / a;
  const m = [l[0] + omega[0], l[1] + omega[1]];
  return [r * (alpha[0] - l[0] * l[0]) + m[0] * m[0], -r * l[0] * l[1] + m[0] * m[1], r * (alpha[1] - l[1] * l[1]) + m[1] * m[1]];
}

// The Finsler angle from u to w as [cos, sin]
export function angle(g, u, w) {
  const dot = (a, b) => g[0] * a[0] * b[0] + g[1] * (a[0] * b[1] + a[1] * b[0]) + g[2] * a[1] * b[1];
  const den = Math.sqrt(Math.max(dot(u, u) * dot(w, w), 0));
  if (!(den > 0)) return [0, 0];
  return [dot(u, w) / den, Math.sqrt(Math.max(g[0] * g[2] - g[1] * g[1], 0)) * (u[0] * w[1] - u[1] * w[0]) / den];
}

// Seconds for a player at p moving at v to reach q under the model's metric
export const timeTo = (p, v, q, s, c, box) => normF(localMetric(p, v, c, box), logMap(p, q, c, box).y) * s.clock * s.L0 / s.vmax;

// The same for every point of a grid. The stretched coordinates are running integrals along each axis, so one pass
// over the columns and one over the rows gives every geodesic distance.
export function timeGrid(p, v, s, c, box, xs, ys) {
  const M = localMetric(p, v, c, box), [a0, b0] = M.alpha, unit = s.clock * s.L0 / s.vmax;
  const fine = gauss(4);
  const run = (zs, z0, at) => {                                   // integral of sqrt(alpha) from z0 to each z, over L0
    const piece = (from, to) => fine.t.reduce((sum, t, i) => sum + fine.w[i] * Math.sqrt(at(from + t * (to - from))), 0) * (to - from) / c.L0;
    const out = new Float64Array(zs.length), k0 = zs.findIndex((z) => z >= z0), k = k0 < 0 ? zs.length : k0;
    for (let i = k, from = z0, sum = 0; i < zs.length; i++) { sum += piece(from, zs[i]); out[i] = sum; from = zs[i]; }
    for (let i = k - 1, from = z0, sum = 0; i >= 0; i--) { sum += piece(from, zs[i]); out[i] = sum; from = zs[i]; }
    return out;
  };
  const X = run(xs, p[0], (x) => boundaryDiag([x, p[1]], c, box)[0]), Y = run(ys, p[1], (y) => boundaryDiag([p[0], y], c, box)[1]);
  const ox = M.omega[0] / Math.sqrt(a0), oy = M.omega[1] / Math.sqrt(b0), out = new Float64Array(xs.length * ys.length);
  for (let j = 0, n = 0; j < ys.length; j++) for (let i = 0; i < xs.length; i++, n++)
    out[n] = unit * (Math.hypot(X[i], Y[j]) + ox * X[i] + oy * Y[j]);
  return out;
}

// --- Turning (finsler.turning_time): the path leaves along the player's velocity and bends toward the target, along the
// cubic that arrives from whatever direction it comes. The time is the Randers time, plus the curve's extra length, plus a
// charge for bending. t: {mu, rho, form}. form "curvature" charges |x' x x''|^2 / |x'|^3, the sideways push along the way;
// form "energy" charges |Dx - rho v|^2, which needs no integral but also charges for going straight on.
const EPS_V = 0.05;
export function turningFrom(E, p, v, c, root, t, nodes = G8) {                                        // E: the target in stretched coordinates; root: sqrt of alpha at p
  let vx = v[0] / c.vmax, vy = v[1] / c.vmax; const m = Math.max(Math.hypot(vx, vy), 1); vx /= m; vy /= m;
  const d = Math.hypot(E[0], E[1]), T0 = Math.max(d - c.gamma * (vx * E[0] / root[0] + vy * E[1] / root[1]), TINY), T = t.rho * T0, k = t.form === "energy" ? t.rho : T;
  const m0 = [vx * root[0] * k, vy * root[1] * k], D = [m0[0] - E[0], m0[1] - E[1]], v2 = vx * vx + vy * vy, gate = v2 / (v2 + EPS_V * EPS_V), cross = E[0] * D[1] - E[1] * D[0], soft = (1e-2 * Math.max(d, 1e-3)) ** 2;
  let length = 0, sum = 0;
  for (let i = 0; i < nodes.t.length; i++) {
    const u = nodes.t[i], f = 1 - 3 * u + 1.5 * u * u, s2 = (E[0] + D[0] * f) ** 2 + (E[1] + D[1] * f) ** 2;
    length += nodes.w[i] * Math.sqrt(s2); sum += nodes.w[i] * (1 - u) ** 2 / (s2 + soft) ** 1.5;
  }
  const bend = gate * (t.form === "energy" ? D[0] * D[0] + D[1] * D[1] : 9 * cross * cross * sum / (T * T));
  return { time: T0 + Math.max(length - d, 0) + t.mu * bend, bend, length, randers: T0, E, D };
}
const roots = (p, c, box) => boundaryDiag(p, c, box).map(Math.sqrt);
export const turning = (p, v, q, c, box, t) => turningFrom(logMap(p, q, c, box).stretched, p, v, c, roots(p, c, box), t);
export function turningPath(p, r, c, box, n = 24) {
  const out = [];
  for (let i = 0; i <= n; i++) { const u = i / n, f = u * (1 - u) * (2 - u) / 2, x = [p[0], p[1]], g = [r.E[0] * u + r.D[0] * f, r.E[1] * u + r.D[1] * f], s = roots(x, c, box); out.push(expMap(p, [g[0] / s[0], g[1] / s[1]], c, box)); }
  return out;
}
export function turningGrid(p, v, s, c, box, t, xs, ys) {
  const S = stretchedCourt(c, box, Math.min(-5, xs[0] - 1)), x0 = S.X(p[0]), y0 = S.Y(p[1]), root = roots(p, c, box), X = Array.from(xs, (x) => S.X(x) - x0), Y = Array.from(ys, (y) => S.Y(y) - y0), unit = t.clock * c.L0 / c.vmax, out = new Float64Array(xs.length * ys.length);
  for (let j = 0, n = 0; j < ys.length; j++) for (let i = 0; i < xs.length; i++, n++) out[n] = unit * turningFrom([X[i], Y[j]], p, v, c, root, t).time;
  return out;
}

// Who controls a point, in [-1, 1]: Boltzmann weights of how late each player is, offense minus defense over their sum.
// A player who beats the ball still waits for it. Weights are taken relative to the earliest player, which changes
// nothing in the ratio and keeps them from vanishing all at once where everyone is late or lam is large.
export function pitchControl(tauAtt, tauDef, tauBall, lam = 4) {
  let first = Infinity; for (const t of tauAtt) first = Math.min(first, Math.max(t - tauBall, 0)); for (const t of tauDef) first = Math.min(first, Math.max(t - tauBall, 0));
  const sum = (ts) => { let z = 0; for (const t of ts) z += Math.exp(-lam * (Math.max(t - tauBall, 0) - first)); return z; }, a = sum(tauAtt), d = sum(tauDef);
  return (a - d) / (a + d);
}

// The stretched coordinates (X, Y) in which the walls' ruler is an ordinary flat one, as functions of x and of y, over
// L0. Each axis is a running integral of sqrt(alpha), tabulated once: kernels on a whole surface need it every frame.
export function stretchedCourt(c, box, xLo = -5, pad = 5, step = 0.05) {
  const g = gauss(3), table = (lo, hi, at) => {
    const n = Math.ceil((hi - lo) / step), h = (hi - lo) / n, T = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) T[i + 1] = T[i] + g.t.reduce((s, t, k) => s + g.w[k] * Math.sqrt(at(lo + (i + t) * h)), 0) * h / c.L0;
    const f = (z) => { const u = Math.min(Math.max((z - lo) / h, 0), n - 1e-9), i = Math.floor(u); return T[i] + (u - i) * (T[i + 1] - T[i]); };
    f.back = (t) => { if (t <= 0) return lo; if (t >= T[n]) return hi; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= t) a = m; else b = m; } return lo + h * (a + (t - T[a]) / (T[b] - T[a])); };      // the inverse, held at the table's ends
    return f;
  };
  return { X: table(xLo, box.xHi + pad, (x) => boundaryDiag([x, 0], c, box)[0]), Y: table(box.yLo - pad, box.yHi + pad, (y) => boundaryDiag([0, y], c, box)[1]) };
}

// The leaves of the turning ruler, exactly. In stretched coordinates around the player, the time to the point at distance r
// in direction theta is A(theta) r + B(theta) / r: length and momentum scale up with distance, the cost of bending scales
// down. So along each direction a leaf has two radii, the roots of A r^2 - tau r + B = 0, or none.
export function turningProfile(p, v, c, box, t) {
  const root = roots(p, c, box), ahead = Math.atan2(v[1] * root[1], v[0] * root[0]), out = [];
  const add = (u) => { const E = [Math.cos(ahead + u), Math.sin(ahead + u)], g = turningFrom(E, p, v, c, root, t); out.push({ u, E, A: g.randers + Math.max(g.length - 1, 0), B: t.mu * g.bend }); };
  for (let i = 0; i <= 260; i++) add((Math.PI - 0.22) * i / 260); for (let i = 1; i < 200; i++) add(Math.PI - 0.22 + 0.44 * i / 200); for (let i = 0; i < 260; i++) add(Math.PI + 0.22 + (Math.PI - 0.22) * i / 260);      // finer straight behind, where B falls steeply to zero
  return out;
}
// The leaf at time tau (in the ruler's own units) as closed chains of points, in stretched coordinates from the player
export function turningLeaf(profile, tau) {
  const n = profile.length, r = profile.map(({ A, B }) => { const q = tau * tau - 4 * A * B; return q < 0 ? null : [(tau + Math.sqrt(q)) / (2 * A), (tau - Math.sqrt(q)) / (2 * A)]; }), at = (i, k) => { const j = ((i % n) + n) % n; return [r[j][k] * profile[j].E[0], r[j][k] * profile[j].E[1]]; };
  if (r.every(Boolean)) { const ring = (k) => profile.map((_, i) => at(i, k)); return profile.some((q) => q.B > 1e-12) ? [ring(0), ring(1)] : [ring(0)]; }
  const chains = []; for (let i = 0; i < n; i++) if (r[i] && !r[(i - 1 + n) % n]) { let j = i; while (r[(j + 1) % n]) j++; const run = []; for (let k = i; k <= j; k++) run.push(at(k, 0)); for (let k = j; k >= i; k--) run.push(at(k, 1)); chains.push(run); }
  return chains;
}
// The two points where a leaf crosses itself, and the time of that leaf: the saddles of A r + B / r
export function turningSaddles(profile) {
  const best = (side) => profile.reduce((m, q) => { const left = q.u < Math.PI; return left === side && q.B > 0 && (!m || q.A * q.B > m.A * m.B) ? q : m; }, null);
  return [best(true), best(false)].filter(Boolean).map((q) => { const r = Math.sqrt(q.B / q.A); return { at: [r * q.E[0], r * q.E[1]], tau: 2 * Math.sqrt(q.A * q.B), angle: q.u }; });
}

// --- the floor's markings, as each player hears them (court_objects.object_points)

// The point of a chain of segments closest to p, and its distance
export function nearestOnChain(p, chain) {
  let best = null, d = Infinity;
  for (let i = 1; i < chain.length; i++) {
    const [a, b] = [chain[i - 1], chain[i]], e = [b[0] - a[0], b[1] - a[1]], t = Math.min(Math.max(((p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1]) / Math.max(e[0] * e[0] + e[1] * e[1], 1e-9), 0), 1), q = [a[0] + t * e[0], a[1] + t * e[1]], r = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (r < d) { d = r; best = q; }
  }
  return { q: best, d };
}
export function insidePolygon(p, poly) {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[j], b = poly[i]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < a[0] + (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1])) odd = !odd; }
  return odd;
}
// Every marking of a floor (data/landmarks.json): its nearest point q and the signed distance to it, negative inside
export const markings = (p, floor) => [...floor.points.map((q) => ({ q, d: Math.hypot(p[0] - q[0], p[1] - q[1]) })), ...floor.shapes.map((c) => { const n = nearestOnChain(p, c); return { q: n.q, d: insidePolygon(p, c) ? -n.d : n.d }; })];
