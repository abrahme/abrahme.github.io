// Figure 8. Gravity from the trained model, per player over a season (../../data/gravity.json, from the private repository's
// 38_flow_gravity.py through export_gravity.py): the top and bottom ten of each measure, with each player's value in the two halves
// of their games as marks on the bar.
import { el, choices } from "../../../sports-first-principles/js/ui.js";

const CSS = `.ld{display:grid;grid-template-columns:1fr 1fr;gap:6px 26px;padding:14px 16px 16px}.ld h4{font:600 13px/1.4 var(--sans);margin:0 0 6px;color:var(--ink)}.ld ol{list-style:none;margin:0;padding:0}
.ld li{display:grid;grid-template-columns:1.9em minmax(0,9.5em) 1fr 3.6em;align-items:center;gap:8px;margin:0;padding:3px 0;font-size:13px;line-height:1.3;color:var(--ink-2)}.ld li::before{display:none}.ld li span:first-child{color:var(--ink-3);font-variant-numeric:tabular-nums;text-align:right}.ld li b{font-weight:500;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ld .bar{position:relative;height:12px}.ld .bar i{position:absolute;top:2px;height:8px}.ld .bar u{position:absolute;top:-1px;width:2px;height:14px;background:var(--ink);opacity:.55}.ld .bar s{position:absolute;top:-3px;bottom:-3px;width:1px;background:var(--ink-3)}.ld em{font-style:normal;font-weight:600;color:var(--ink);text-align:right;font-variant-numeric:tabular-nums}
@media (max-width:760px){.ld{grid-template-columns:1fr}}`;

export async function mount(root) {
  const D = await (await fetch(new URL("../../data/gravity.json", import.meta.url))).json(), WHAT = { off: ["Gravity, off the ball", D.gravity.off, "#ed5700"], on: ["Gravity, with the ball", D.gravity.on, "#ed5700"] }; let now = "off";
  root.append(el(`<style>${CSS}</style>`)); const bar = root.appendChild(el(`<div class="fig-bar"></div>`)); bar.append(choices({ name: "leaders", legend: "Measure", options: Object.entries(WHAT).map(([k, v]) => [k, v[0]]), value: now, onChange: (v) => { now = v; draw(); } }));
  const board = root.appendChild(el(`<div class="ld"><div><h4>Top 10</h4><ol></ol></div><div><h4>Bottom 10</h4><ol></ol></div></div>`)), note = root.appendChild(el(`<p class="note" style="padding:0 16px 14px;font-size:13px"></p>`));
  function draw() {
    const [, M, color] = WHAT[now], all = [...M.top, ...M.bottom].flatMap((r) => [r.v, ...r.halves]), lo = Math.min(0, ...all), hi = Math.max(0, ...all), x = (v) => `${(100 * (v - lo) / (hi - lo)).toFixed(2)}%`, zero = x(0);
    [M.top, M.bottom].forEach((rows, c) => { const ol = board.querySelectorAll("ol")[c]; ol.replaceChildren(...rows.map((r, i) => { const n = el(`<li><span>${c ? M.players - rows.length + i + 1 : i + 1}</span><b></b><span class="bar"><s style="left:${zero}"></s><i></i><u style="left:${x(r.halves[0])}"></u><u style="left:${x(r.halves[1])}"></u></span><em>${Math.abs(r.v) < 1 ? r.v.toFixed(2) : r.v.toFixed(1)}</em></li>`); n.querySelector("b").textContent = r.name; const a = Math.min(r.v, 0), b = Math.max(r.v, 0); Object.assign(n.querySelector("i").style, { left: x(a), width: `calc(${x(b)} - ${x(a)})`, background: color }); n.title = `${r.name}: ${r.v.toFixed(2)} ft (halves ${r.halves.map((h) => h.toFixed(2)).join(" and ")}), measured in ${r.games} games, give or take ${r.se.toFixed(2)} ft`; return n; })); });
    note.textContent = `${M.unit} ${M.players} players with at least ${M.min_minutes} minutes on that side of the floor, from ${M.games} games. The two marks on each bar are the player’s value in each half of their games. Between the halves, the rankings correlate at ${M.split_half.toFixed(2)}. Point at a player for the number of games and the margin of error.`;
  }
  draw();
}
