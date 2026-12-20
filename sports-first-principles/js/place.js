// Where a figure takes place. Most of the article happens in a room: a floor with four walls and nothing else, measured in
// its own units. Lengths are in spacings (L0) and times in beats (L0 / vmax), so the top speed is one spacing a beat.
// The last section puts the same figures on a basketball court, in feet and seconds (data/constants.json).
//   <div class="fig" data-fig="metric" data-place="court">

// Positions inside the figures keep the half court's feet, 47 by 50; what is shown is divided by L0. The ruler's numbers are
// the ones measured in basketball, with the clock at 1: in natural units a time is the ruler's length.
export const ROOM = { name: "room", closed: true, halfLength: 47, halfWidth: 25, target: [41.75, 0], L0: 7.238, vmax: 7.238, vball: 4 * 7.238, gamma: 0.4, kappa: 0.1, eps: 0.05, clock: 1, turning: { curvature: { gamma: 0.15, clock: 1, mu: 0.05, rho: 1.25 } } };
// Things on the room's floor: spots, then lines and areas, then the walls
export const ROOM_MARKS = { points: [[45.4, 12], [14, 15], [10, -17]], shapes: [[[0.6, 4], [22, 4], [30, -2], [46.4, -2]], Array.from({ length: 41 }, (_, i) => [31 + 7 * Math.cos(Math.PI * i / 20), -14 + 6 * Math.sin(Math.PI * i / 20)]), [[24, 10], [40, 10], [40, 22], [24, 22], [24, 10]], [[0, 25], [47, 25], [47, -25], [0, -25], [0, 25]]] };

export async function place(root) {
  const court = root.dataset.place === "court", sports = court ? await (await fetch(new URL("../data/constants.json", import.meta.url))).json() : null, s = court ? { ...sports.basketball, name: "basketball" } : ROOM;
  const len = (x, d = 1) => (court ? x : x / s.L0).toFixed(d).replace("-", "−");
  return { court, s, sports, id: court ? "-court" : "", len, length: (x, d = 1) => `${len(x, d)} ${court ? "ft" : "spacings"}`, time: (t, d = 1) => `${t.toFixed(d)} ${court ? "s" : "beats"}`, who: court ? "player" : "agent" };
}
