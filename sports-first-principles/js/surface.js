// Curved surfaces on a plain canvas: patches painted from the back to the front, with lines drawn on them.

// view: {yaw, pitch}; k: pixels per unit; mid: where the origin sits, as a share of the height. Returns [x, y, depth].
export function project({ yaw, pitch }, w, h, k, mid = 0.475) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return ([x, y, z]) => { const a = x * cy + z * sy, b = -x * sy + z * cy, up = y * cp - b * sp, deep = y * sp + b * cp, q = 6 / (6 - deep); return [w / 2 + k * a * q, h * mid - k * up * q, deep]; };
}

// s: {at(u, w) -> [x, y, z], u: [from, to], w: [from, to], closed}; lines: [{pts: [[x, y, z]], color, width, dash}]
export function paint(ctx, P, s, lines = [], [nu, nw] = [16, 16]) {
  const items = [], U = (i) => s.u[0] + (s.u[1] - s.u[0]) * i / nu, V = (j) => s.w[0] + (s.w[1] - s.w[0]) * j / nw;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => P(s.at(U(a), V(b))));
    if (s.closed && (c[2][0] - c[0][0]) * (c[3][1] - c[1][1]) - (c[3][0] - c[1][0]) * (c[2][1] - c[0][1]) < 0) continue;
    const e1 = s.at(U(i + 1), V(j + 0.5)), e0 = s.at(U(i), V(j + 0.5)), g1 = s.at(U(i + 0.5), V(j + 1)), g0 = s.at(U(i + 0.5), V(j)), a = e1.map((x, m) => x - e0[m]), b = g1.map((x, m) => x - g0[m]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], m = Math.hypot(...n) || 1;
    items.push({ d: (c[0][2] + c[1][2] + c[2][2] + c[3][2]) / 4, c, l: Math.abs((n[0] * -0.35 + n[1] * 0.85 + n[2] * 0.4) / m) });
  }
  for (const l of lines) for (let m = 1; m < l.pts.length; m++) { const a = P(l.pts[m - 1]), b = P(l.pts[m]); items.push({ d: (a[2] + b[2]) / 2 + 0.16, a, b, l }); }
  items.sort((p, q) => p.d - q.d);
  ctx.save(); ctx.lineJoin = ctx.lineCap = "round";
  for (const q of items) {
    ctx.beginPath();
    if (q.a) { ctx.moveTo(q.a[0], q.a[1]); ctx.lineTo(q.b[0], q.b[1]); ctx.strokeStyle = q.l.color; ctx.lineWidth = q.l.width || 3.5; ctx.stroke(); continue; }
    q.c.forEach((p, m) => (m ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
    const v = Math.round(196 + 52 * q.l); ctx.fillStyle = `rgb(${v},${v - 3},${v - 11})`; ctx.fill(); ctx.strokeStyle = "#1d272a2e"; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.restore();
}
