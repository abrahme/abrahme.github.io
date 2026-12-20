// Figure 15. You, standing on a floor, turning on the spot. Nobody else does anything.
import { sharpCanvas, arrow, trace, INK, PAPER, ORANGE, BLUE, SLATE } from "../court.js";
import { el, slider, choices, reducedMotion } from "../ui.js";
import { said } from "./compass.js";

// Places (ft) and velocities (ft/s) on the floor, seen from the ceiling: right, up. You are at the origin.
export const OTHERS = [["A", [-9, 15], [7, -2], ORANGE], ["B", [14, 7], [-5, -6], BLUE], ["C", [7, -15], [-3, 6], "#4a5356"], ["D", [-17, -3], [5, 5], "#1b8a6b"], ["E", [4, 24], [-5, -5], "#8b5cc2"]];
// What you can say about somebody when you face at angle a (0 = up the map, positive to your left)
export function describe(p, v, a) { const dist = Math.hypot(...p); return { where: said(p, a), going: said(v, a), dist, speed: Math.hypot(...v), closing: -(p[0] * v[0] + p[1] * v[1]) / dist }; }
// Ways to paint the same floor, in feet: lines to draw, their color and width. None of them changes a number
const ring = (r, n = 72) => Array.from({ length: n + 1 }, (_, i) => [r * Math.cos(2 * Math.PI * i / n), 14 + r * Math.sin(2 * Math.PI * i / n)]), WIDE = 320;
const FLOORS = {
  bare: { name: "Bare", color: "#ece8dc", sets: [] },
  plaza: { name: "A plaza", color: "#e3d3b4", sets: [{ ink: "#8a7350", width: 0.6, lines: [9, 22, 38, 60, 90].map((r) => ring(r)) }, { ink: "#8a735099", width: 0.35, lines: Array.from({ length: 16 }, (_, i) => [[9 * Math.cos(Math.PI * i / 8), 14 + 9 * Math.sin(Math.PI * i / 8)], [90 * Math.cos(Math.PI * i / 8), 14 + 90 * Math.sin(Math.PI * i / 8)]]) }] },
  crossing: { name: "A crossing", color: "#c9cccd", sets: [{ ink: "#fffefb", width: 0.5, lines: [[[-160, 28], [-12, 28], [-12, 160]], [[160, 28], [20, 28], [20, 160]], [[-160, -4], [-12, -4], [-12, -160]], [[160, -4], [20, -4], [20, -160]]] }, { ink: "#fffefb", width: 1.5, lines: [...Array.from({ length: 8 }, (_, i) => [[-9 + 3.7 * i, 30], [-9 + 3.7 * i, 38]]), ...Array.from({ length: 8 }, (_, i) => [[-9 + 3.7 * i, -6], [-9 + 3.7 * i, -14]])] }] },
  garden: { name: "A garden", color: "#bcd0a8", sets: [{ ink: "#e6d9bb", width: 5, lines: [[[-160, -26], [-40, -8], [-6, 30], [10, 70], [60, 160]], [[160, 34], [60, 20], [2, 18], [-60, 44], [-160, 60]]] }] },
};

export async function mount(root) {
  const st = { a: 0, floor: "bare", playing: false }; let last = 0;
  const turned = (x) => { const d = Math.round(x * 180 / Math.PI); return d ? `${Math.abs(d)}° ${d > 0 ? "left" : "right"}` : "straight up the map"; };
  const bar = root.appendChild(el(`<div class="fig-bar"><button class="btn" type="button">Look around</button></div>`)), button = bar.firstElementChild;
  const face = slider({ label: "You’ve turned", min: -Math.PI, max: Math.PI, step: 0.01, value: 0, format: turned, onInput: (x) => { st.a = x; stop(); show(); } }); face.node.style.width = "230px"; bar.append(face.node);
  bar.append(choices({ name: "floor", legend: "Paint the floor", options: Object.entries(FLOORS).map(([k, f]) => [k, f.name]), value: "bare", onChange: (v) => { st.floor = v; paintFloor(); show(); } }));
  const stage = root.appendChild(el(`<div class="well look"><canvas tabindex="0" role="img"></canvas></div>`)), canvas = stage.firstElementChild;
  const row = root.appendChild(el(`<div class="pair keep"><section><h4>Your list</h4><p class="note">Egocentric: you’re always in the middle, always facing up.</p><canvas role="img" aria-label="The same people drawn relative to you"></canvas></section><section><h4>The ceiling’s map</h4><p class="note">Allocentric: one fixed set of axes. Only your arrow turns.</p><canvas role="img" aria-label="The same people drawn on a fixed map"></canvas></section></div>`)), [mine, map] = row.querySelectorAll("canvas");
  const table = root.appendChild(el(`<div class="table-scroll"><table class="units list"><thead><tr><th></th><th colspan="2" scope="colgroup">Changes as you turn</th><th colspan="3" scope="colgroup">Stays the same</th></tr><tr><th scope="col"></th><th scope="col">Where</th><th scope="col">Going</th><th scope="col">Distance</th><th scope="col">Speed</th><th scope="col">Closing in</th></tr></thead><tbody>${OTHERS.map(([n]) => `<tr><th scope="row">${n}</th><td></td><td></td><td></td><td></td><td></td></tr>`).join("")}</tbody></table></div>`)), rows = table.querySelectorAll("tbody tr");
  const words = ([f, l]) => `${Math.round(Math.abs(f))} ${f >= 0 ? "ahead" : "back"}, ${Math.round(Math.abs(l))} ${l >= 0 ? "left" : "right"}`;

  const plan = (cv, own) => sharpCanvas(cv, 1.12, (ctx, w, h) => {
    const k = Math.min(w, h) / 54, o = [w / 2, h / 2], at = (p) => { if (!own) return [o[0] + k * p[0], o[1] - k * p[1]]; const [f, l] = said(p, st.a); return [o[0] - k * l, o[1] - k * f]; }, turn = own ? 0 : st.a, dot = w < 220 ? 6.5 : 9;
    ctx.beginPath(); ctx.moveTo(...o); ctx.arc(o[0], o[1], 25 * k, -Math.PI / 2 - turn - sight(), -Math.PI / 2 - turn + sight()); ctx.closePath(); ctx.fillStyle = "#f3b48c55"; ctx.fill();
    ctx.strokeStyle = "#1d272a20"; ctx.lineWidth = 1; for (const r of [10, 20]) { ctx.beginPath(); ctx.arc(...o, r * k, 0, 7); ctx.stroke(); }
    for (const [n, p, v, color] of OTHERS) { const c = at(p); arrow(ctx, c, at([p[0] + v[0], p[1] + v[1]]), color, 2.4, 9); ctx.beginPath(); ctx.arc(...c, dot, 0, 7); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = PAPER; ctx.lineWidth = 2; ctx.stroke(); ctx.font = `600 ${dot < 8 ? 9 : 11}px Inter, sans-serif`; ctx.fillStyle = PAPER; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(n, c[0], c[1] + 0.5); }
    ctx.save(); ctx.translate(...o); ctx.rotate(-turn); ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(8, 9); ctx.lineTo(0, 4.5); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fillStyle = INK; ctx.fill(); ctx.restore();
  });
  const sight = () => (canvas.clientWidth ? Math.atan(Math.tan((canvas.clientWidth / canvas.clientHeight < 1.5 ? 58 : 44) * Math.PI / 360) * canvas.clientWidth / canvas.clientHeight) : 0.7);      // half the angle in view
  const draws = [plan(mine, true), plan(map, false)];

  const T = await import("../../vendor/three/three.min.js"); let gl = null, scene, camera, floor, tags = [];
  try { gl = new T.WebGLRenderer({ canvas, antialias: true }); } catch (e) { canvas.replaceWith(el(`<img src="${new URL("../../assets/look.webp", import.meta.url)}" alt="Still of the figure: three people on a bare floor, seen from where you stand.">`)); }
  const put = ([x, y], z = 0) => new T.Vector3(x, z, -y);
  if (gl) {
    scene = new T.Scene(); scene.background = new T.Color("#f6f4ed"); scene.fog = new T.Fog("#f6f4ed", 45, 150); camera = new T.PerspectiveCamera(44, 2.1, 0.1, 400); camera.position.set(0, 5.6, 0); camera.rotation.order = "YXZ";
    scene.add(new T.HemisphereLight(0xffffff, 0xd8d2c4, 2.3)); const sun = new T.DirectionalLight(0xffffff, 1.5); sun.position.set(30, 60, 20); scene.add(sun);
    floor = new T.Mesh(new T.PlaneGeometry(WIDE, WIDE), new T.MeshBasicMaterial()); floor.rotation.x = -Math.PI / 2; scene.add(floor);
    for (const [n, p, v, color] of OTHERS) {
      const g = new T.Group(), skin = new T.MeshStandardMaterial({ color, roughness: 0.65, emissive: color, emissiveIntensity: 0.15 }), body = new T.Mesh(new T.CapsuleGeometry(0.78, 2.9, 8, 24), skin), head = new T.Mesh(new T.SphereGeometry(0.56, 24, 16), skin), nose = new T.Mesh(new T.ConeGeometry(0.2, 0.5, 12), skin);
      body.position.y = 2.4; head.position.y = 5.35; nose.position.set(0, 5.35, -0.68); nose.rotation.x = -Math.PI / 2; g.add(body, head, nose); g.position.copy(put(p)); g.rotation.y = Math.atan2(-v[0], v[1]); scene.add(g);
      const m = Math.hypot(...v), u = [v[0] / m, v[1] / m], s = [-u[1], u[0]], q = (f, l, z = 0.06) => put([p[0] + f * u[0] + l * s[0], p[1] + f * u[1] + l * s[1]], z), pts = [q(1, 0.24), q(1, -0.24), q(m - 1.5, -0.24), q(1, 0.24), q(m - 1.5, -0.24), q(m - 1.5, 0.24), q(m - 1.5, 0.8), q(m - 1.5, -0.8), q(m, 0)];       // one second of movement, painted on the floor
      const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(pts.flatMap((z) => [z.x, z.y, z.z]), 3)); scene.add(new T.Mesh(geo, new T.MeshBasicMaterial({ color, side: T.DoubleSide })));
      const disc = new T.Mesh(new T.CircleGeometry(1.05, 32), new T.MeshBasicMaterial({ color: "#1d272a", transparent: true, opacity: 0.18 })); disc.rotation.x = -Math.PI / 2; disc.position.copy(put(p, 0.04)); scene.add(disc);
      const tag = stage.appendChild(el(`<span class="tag"></span>`)); tags.push([tag, n, p]);
    }
  }
  function paintFloor() {
    if (!gl) return;
    const f = FLOORS[st.floor], c = document.createElement("canvas"), N = 2048, k = N / WIDE; c.width = c.height = N; const g = c.getContext("2d"), to = ([x, y]) => [N / 2 + k * x, N / 2 - k * y];
    g.fillStyle = f.color; g.fillRect(0, 0, N, N); g.strokeStyle = "#1d272a22"; g.lineWidth = 1.2; g.beginPath(); for (let z = -160; z <= 160; z += 5) { trace(g, [[z, -160], [z, 160]], to); trace(g, [[-160, z], [160, z]], to); } g.stroke();
    g.lineJoin = g.lineCap = "round"; for (const set of f.sets) { g.strokeStyle = set.ink; g.lineWidth = set.width * k; for (const pts of set.lines) { g.beginPath(); trace(g, pts, to); g.stroke(); } }
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = gl.capabilities.getMaxAnisotropy(); if (floor.material.map) floor.material.map.dispose(); floor.material.map = tex; floor.material.needsUpdate = true;
  }
  function render() {
    if (!gl) return;
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return; camera.rotation.set(-0.07, st.a, 0); gl.render(scene, camera); camera.updateMatrixWorld();
    for (const [tag, n, p] of tags) {                                                                // a name over each head, or at the edge for whoever is out of sight
      const [f, l] = said(p, st.a), q = put(p, 6.7).project(camera), seen = f > 0 && Math.abs(q.x) < 0.97, d = Math.round(Math.hypot(...p)); tag.textContent = seen ? `${n}, ${d} ft` : l > 0 ? `← ${n}` : `${n} →`;
      tag.style.transform = seen ? `translate(calc(${((q.x + 1) / 2 * w).toFixed(1)}px - 50%), calc(${((1 - q.y) / 2 * h).toFixed(1)}px - 100%))` : l > 0 ? `translate(8px, ${10 + 25 * OTHERS.findIndex((z) => z[0] === n)}px)` : `translate(calc(${w - 8}px - 100%), ${10 + 25 * OTHERS.findIndex((z) => z[0] === n)}px)`;
    }
  }
  function show() {
    render(); draws.forEach((d) => d());
    OTHERS.forEach(([, p, v], i) => { const d = describe(p, v, st.a); [words(d.where), words(d.going), `${Math.round(d.dist)} ft`, `${d.speed.toFixed(1)} ft/s`, `${Math.abs(d.closing).toFixed(1)} ft/s${d.closing < 0 ? " away" : ""}`].forEach((t, j) => { rows[i].children[j + 1].textContent = t; }); });
    canvas.setAttribute("aria-label", `View from where you stand, turned ${turned(st.a)}. ${OTHERS.map(([n, p]) => `${n} is ${words(said(p, st.a))}`).join("; ")}. Left and right arrow keys turn you.`);
  }
  const set = (a) => { st.a = Math.atan2(Math.sin(a), Math.cos(a)); face.set(st.a); show(); }, stop = () => { st.playing = false; button.textContent = "Look around"; };
  const tick = (now) => { if (!st.playing) return; const d = Math.min(Math.max(now - last, 0) / 1000, 0.05) * 0.75; last = now; st.gone += d; set(st.a + d); if (st.gone >= 2 * Math.PI) { stop(); return; } requestAnimationFrame(tick); };
  button.addEventListener("click", () => { if (st.playing) { stop(); return; } if (reducedMotion()) { set(st.a + Math.PI / 4); return; } st.playing = true; st.gone = 0; button.textContent = "Stop"; last = performance.now(); requestAnimationFrame(tick); });
  let grip = null;
  canvas.addEventListener("pointerdown", (e) => { stop(); grip = [e.clientX, st.a]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (grip) set(grip[1] + (e.clientX - grip[0]) * 1.55 / canvas.clientWidth); });
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { grip = null; });
  canvas.addEventListener("keydown", (e) => { const d = { ArrowLeft: 0.1, ArrowRight: -0.1 }[e.key]; if (d) { e.preventDefault(); stop(); set(st.a + d); } });
  if (gl) { const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return; const q = Math.min(devicePixelRatio || 1, 2); gl.setPixelRatio(1); gl.setSize(Math.round(w * q), Math.round(h * q), false); camera.aspect = w / h; camera.fov = w / h < 1.5 ? 58 : 44; camera.updateProjectionMatrix(); render(); }; new ResizeObserver(() => requestAnimationFrame(size)).observe(canvas); paintFloor(); size(); }
  show(); root.look = { st, set };
}
