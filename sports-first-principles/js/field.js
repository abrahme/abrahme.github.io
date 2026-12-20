// The kernel potentials of the article (a port of KernelFlow._kernel in large_motion_model/metric_flow.py) and
// defenders that slide down them.
import { boundaryDiag, logMap } from "./geometry.js";

// One kernel seen from a point: E = [X, Y] is the displacement from the point to the kernel's centre in stretched
// coordinates, c the monopole weight (a well when negative), D a dipole. Returns the kernel K, the potential U and
// its gradient at the point.
export function kernel(E, sigma, c = 1, D = null) {
  const s2 = sigma * sigma, K = Math.exp(-(E[0] * E[0] + E[1] * E[1]) / (2 * s2));
  let U = c * K, g = [c * K / s2 * E[0], c * K / s2 * E[1]];
  if (D) {
    const de = (D[0] * E[0] + D[1] * E[1]) / s2;
    U -= K * de;
    g = [g[0] + K / s2 * (D[0] - E[0] * de), g[1] + K / s2 * (D[1] - E[1] * de)];
  }
  return { K, U, g };
}

// A sum of kernels at the court point x. sources: [{at: [x, y], c, sigma, D?}], sigma in tactical lengths.
// Returns U and its gradient in court components, per tactical length.
export function potential(x, sources, c, box) {
  const [a, b] = boundaryDiag(x, c, box), S = [Math.sqrt(a), Math.sqrt(b)];
  let U = 0, gx = 0, gy = 0;
  for (const s of sources) {
    if (!s.c && !s.D) continue;
    const k = kernel(logMap(x, s.at, c, box).stretched, s.sigma, s.c, s.D);
    U += k.U; gx += k.g[0]; gy += k.g[1];
  }
  return { U, g: [gx * S[0], gy * S[1]] };
}

// Straight downhill under the ruler: -alpha^-1 grad U, at most vmax
export function slide(g, x, c, box, mobility, vmax) {
  const [a, b] = boundaryDiag(x, c, box), v = [-mobility * g[0] / a, -mobility * g[1] / b], m = Math.hypot(v[0], v[1]), q = m > vmax ? vmax / m : 1;
  return [v[0] * q, v[1] * q];
}
