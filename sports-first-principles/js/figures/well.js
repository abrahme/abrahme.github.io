// Figure 24. A scripted drive. The surface is a sum of geodesic kernels, one around the spot each attacker has to be
// guarded from, and the defenders do nothing but slide down it.
import { boxOf, settings, stretchedCourt, boundaryDiag } from "../geometry.js";
import { courtLines, trace, ORANGE, BLUE, INK } from "../court.js";
import { el, reducedMotion, whenVisible } from "../ui.js";

export const LENGTH = 6.6; const RIM = [41.75, 0], DT = 1 / 60, DEPTH = 4.2, SAG = 0.2;                          // feet, seconds; feet of depth per unit of U
export const ATTACK = [[17, 3], [25, -19.5], [42, -22], [25, 19.5], [42, 22]], CORNER = 4;                  // the driver, then the four spaced around the arc
const PATH = [[0, 17, 3], [0.9, 17.3, 2], [1.5, 20.5, -3.6], [2.2, 28, -4.4], [2.9, 34.2, 1.2], [3.4, 37, 4], [6.6, 37.4, 4.4]];      // the driver: time, x, y
const PASS = [3.75, 4.35];                                                                           // the kick-out leaves his hands, arrives in the corner
// Set by hand, for the picture: depths and widths of the wells, how fast a slope moves a defender, how hard teammates push apart
export const HAND = { speed: 0.7, rim: 2.4, shot: 0.7, driverWidth: 0.9, width: 0.7, mobility: 46, push: 0.6, pushWidth: 0.45 };
const clamp = (x, lo = 0, hi = 1) => Math.min(Math.max(x, lo), hi), smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

export function driver(t) {                                                                                 // a smooth curve through PATH
  let i = 0; while (i < PATH.length - 2 && t > PATH[i + 1][0]) i++;
  const a = PATH[i], b = PATH[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h), m = (j) => { const p = PATH[Math.max(j - 1, 0)], q = PATH[Math.min(j + 1, PATH.length - 1)]; return [1, 2].map((k) => (q[k] - p[k]) / (q[0] - p[0])); };
  const ma = m(i), mb = m(i + 1);
  return [1, 2].map((k) => (2 * u ** 3 - 3 * u * u + 1) * a[k] + (u ** 3 - 2 * u * u + u) * h * ma[k - 1] + (3 * u * u - 2 * u ** 3) * b[k] + (u ** 3 - u * u) * h * mb[k - 1]);
}

// The wells at time t: [{at, c, sigma}], lengths of sigma in tactical lengths
export function wells(t, deep, vmax) {
  const p = driver(t), q = driver(t + 0.02), toRim = [RIM[0] - p[0], RIM[1] - p[1]], d = Math.hypot(...toRim) || 1;
  const toward = clamp(((q[0] - p[0]) * toRim[0] + (q[1] - p[1]) * toRim[1]) / d / 0.02 / vmax), near = clamp(1 - (d - 3) / 22), gone = smooth((t - PASS[0]) / 0.5), caught = smooth((t - PASS[0] - 0.15) / 0.6);
  const threat = deep ? (HAND.speed * toward + HAND.rim * near * near) * (1 - gone) : 0, shot = deep ? HAND.shot * caught : 0;
  return ATTACK.map((a, j) => { const at = j ? a : p, sag = j ? SAG : SAG + 0.1 * near; return { at: [at[0] + sag * (RIM[0] - at[0]), at[1] + sag * (RIM[1] - at[1])], c: -(1 + (j === 0 ? threat : j === CORNER ? shot : 0)), sigma: j ? HAND.width : HAND.driverWidth }; });
}

export function build(s) {
  const c = settings(s), box = boxOf(s), S = stretchedCourt(c, box), ex = (x) => [S.X(x[0]), S.Y(x[1])];
  const field = (x, src, skip = -1) => {                                                             // U and its downhill direction at a point, per tactical length
    const e = ex(x); let U = 0, gx = 0, gy = 0;
    src.forEach((k, i) => { if (i === skip) return; const f = k.e || (k.e = ex(k.at)), dx = f[0] - e[0], dy = f[1] - e[1], s2 = k.sigma * k.sigma, K = k.c * Math.exp(-(dx * dx + dy * dy) / (2 * s2)); U += K; gx += K * dx / s2; gy += K * dy / s2; });
    return { U, gx, gy };
  };
  const simulate = (deep) => {
    let D = wells(0, deep, s.vmax).map((w) => [...w.at]);
    const step = (t, record) => {
      const src = wells(t, deep, s.vmax), push = D.map((p) => ({ at: p, c: HAND.push, sigma: HAND.pushWidth }));
      D = D.map((p, k) => {
        const f = field(p, src), r = field(p, push, k), [a, b] = boundaryDiag(p, c, box), v = [-HAND.mobility * (f.gx + r.gx) / Math.sqrt(a), -HAND.mobility * (f.gy + r.gy) / Math.sqrt(b)], m = Math.hypot(...v), q = m > s.vmax ? s.vmax / m : 1;
        return [p[0] + v[0] * q * DT, p[1] + v[1] * q * DT];
      });
      if (record) record.push(D.map((p) => [...p]));
    };
    for (let i = 0; i < 240; i++) step(0);                                                           // settle before the play starts
    const frames = [D.map((p) => [...p])];
    for (let i = 1; i <= Math.round(LENGTH / DT); i++) step(i * DT, frames);
    return frames;
  };
  return { field, simulate, S, ex };
}

export const atFrame = (frames, t) => { const u = clamp(t / DT, 0, frames.length - 1.001), i = Math.floor(u), f = u - i; return frames[i].map((p, k) => [p[0] + f * (frames[i + 1][k][0] - p[0]), p[1] + f * (frames[i + 1][k][1] - p[1])]); };

export async function mount(root) {
  const s = (await (await fetch(new URL("../../data/constants.json", import.meta.url))).json()).basketball, M = build(s), tracks = { true: M.simulate(true), false: M.simulate(false) };
  const still = reducedMotion(), st = { t: still ? 3.3 : 0, deep: true, playing: !still, visible: false };
  const stage = root.appendChild(el(`<div class="well"><canvas role="img" aria-label="Three-dimensional half court drawn as a sheet. As the driver nears the rim a deep well opens under them and the other defenders slide into it; when the pass goes to the corner the well moves there."></canvas></div>`)), canvas = stage.firstElementChild;
  const bar = root.appendChild(el(`<div class="fig-bar foot"><button class="btn" type="button"></button><input type="range" min="0" max="${LENGTH}" step="0.01" aria-label="Time in the play" style="flex:1 1 160px"><label class="check"><input type="checkbox" checked>The driver digs a well</label><button class="btn" type="button">View from above</button><span class="key"><i class="a"></i>Offense</span><span class="key"><i class="d"></i>Defense</span></div>`));
  const [play, scrub, , above] = [bar.children[0], bar.children[1], bar.children[2], bar.children[3]], deep = bar.querySelector("[type=checkbox]");
  const read = root.appendChild(el(`<dl class="readouts"><div><dt>Defenders within 10 ft of the ball</dt><dd></dd></div><div><dt>Space for the corner shooter</dt><dd></dd></div><div><dt>What is happening</dt><dd></dd></div></dl>`)).querySelectorAll("dd");

  const T = await import("../../vendor/three/three.min.js");
  let gl;
  try { gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch (e) { canvas.replaceWith(el(`<img src="${new URL("../../assets/well.webp", import.meta.url)}" alt="Still of the figure: a deep well under the driver near the rim, with help defenders sliding into it.">`)); bar.remove(); read[0].closest("dl").remove(); return; }
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.setClearColor(0xfffefb, 0);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1.6, 1, 400), put = (x, y, z) => new T.Vector3(-y, z, -x);          // court to scene: the rim is away from the viewer
  scene.add(new T.HemisphereLight(0xffffff, 0xcfcac0, 1.55));
  const sun = new T.DirectionalLight(0xfffaf2, 1.75); sun.position.set(-34, 60, 6); sun.target.position.set(0, 0, -26); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.25; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 10, far: 130 }); scene.add(sun, sun.target);

  // the sheet, with the court and a 5 ft grid printed on it
  const nx = 72, ny = 76, lo = [-1.5, -26.5], hi = [48.5, 26.5], geo = new T.BufferGeometry(), pos = new Float32Array(nx * ny * 3), uv = new Float32Array(nx * ny * 2), col = new Float32Array(nx * ny * 3), idx = [];
  const gridX = Float64Array.from({ length: nx }, (_, i) => lo[0] + (hi[0] - lo[0]) * i / (nx - 1)), gridY = Float64Array.from({ length: ny }, (_, j) => lo[1] + (hi[1] - lo[1]) * j / (ny - 1)), SX = gridX.map((x) => M.S.X(x)), SY = gridY.map((y) => M.S.Y(y));
  for (let j = 0, n = 0; j < ny; j++) for (let i = 0; i < nx; i++, n++) {
    pos[3 * n] = -gridY[j]; pos[3 * n + 2] = -gridX[i]; uv[2 * n] = i / (nx - 1); uv[2 * n + 1] = j / (ny - 1);
    if (i < nx - 1 && j < ny - 1) idx.push(n, n + nx, n + 1, n + 1, n + nx, n + nx + 1);
  }
  geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("uv", new T.BufferAttribute(uv, 2)); geo.setAttribute("color", new T.BufferAttribute(col, 3)); geo.setIndex(idx);
  const print = document.createElement("canvas"); print.width = 2048; print.height = 2172;
  { const g = print.getContext("2d"), to = ([x, y]) => [(x - lo[0]) / (hi[0] - lo[0]) * print.width, (1 - (y - lo[1]) / (hi[1] - lo[1])) * print.height];
    g.fillStyle = "#fff"; g.fillRect(0, 0, print.width, print.height); g.strokeStyle = "#1d272a"; g.lineJoin = "round";
    g.globalAlpha = 0.3; g.lineWidth = 3; g.beginPath(); for (let x = 2; x <= 47; x += 2.5) trace(g, [[x, -25], [x, 25]], to); for (let y = -25; y <= 25; y += 2.5) trace(g, [[0, y], [47, y]], to); g.stroke();
    g.globalAlpha = 0.85; for (const l of courtLines("basketball")) { if (l.kind === "target") continue; g.lineWidth = l.kind === "edge" ? 9 : 6; g.beginPath(); trace(g, l.pts, to); g.stroke(); } }
  const tex = new T.CanvasTexture(print); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = gl.capabilities.getMaxAnisotropy();
  const sheet = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.95, side: T.DoubleSide })); sheet.receiveShadow = true; scene.add(sheet);
  const pale = new T.Color("#f4f1e9"), dark = new T.Color("#4f636b"), mix = new T.Color();

  const solid = (color, rough = 0.5) => new T.MeshStandardMaterial({ color, roughness: rough, emissive: color, emissiveIntensity: 0.22 }), shade = (m) => { m.castShadow = true; scene.add(m); return m; };
  const offense = ATTACK.map((_, j) => shade(new T.Mesh(new T.SphereGeometry(j ? 1.15 : 1.4, 32, 20), solid(ORANGE)))), defense = ATTACK.map(() => shade(new T.Mesh(new T.RoundedBoxGeometry(2.1, 2.1, 2.1, 3, 0.35), solid(BLUE))));
  const ball = shade(new T.Mesh(new T.SphereGeometry(0.55, 20, 14), solid("#3a2417"))), ink = solid(INK, 0.8);
  const bare = (m) => { scene.add(m); return m; }, hoop = bare(new T.Mesh(new T.TorusGeometry(0.85, 0.11, 10, 40), solid(ORANGE))); hoop.rotation.x = Math.PI / 2; hoop.position.copy(put(RIM[0], 0, 10));
  const board = bare(new T.Mesh(new T.BoxGeometry(6, 3.5, 0.15), new T.MeshBasicMaterial({ color: "#e9e5da", transparent: true, opacity: 0.9 }))); board.position.copy(put(43, 0, 11));
  const pole = bare(new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 1, 10), ink));
  const tags = [["Driver", offense[0]], ["Corner shooter", offense[CORNER]]].map(([text, m]) => { const n = stage.appendChild(el(`<span class="tag"></span>`)); n.textContent = text; return [n, m]; });

  const controls = new T.OrbitControls(camera, canvas); Object.assign(controls, { enablePan: false, enableZoom: false, minPolarAngle: 0.02, maxPolarAngle: 1.4, enableDamping: false, rotateSpeed: 0.6 }); canvas.style.touchAction = "pan-y";
  const aim = put(27, 0, -3); controls.target.copy(aim);
  const VIEWS = { low: { polar: 0.9, turn: 0.46 }, above: { polar: 0.03, turn: 0 } };
  const look = ({ polar, turn }) => { const R = camera.aspect < 1.2 ? 112 : 88; camera.position.set(aim.x + R * Math.sin(polar) * Math.sin(turn), aim.y + R * Math.cos(polar), aim.z + R * Math.sin(polar) * Math.cos(turn)); camera.lookAt(aim); controls.update(); };
  let from = null, up = false;

  const normal = new T.Vector3(), up3 = new T.Vector3(0, 1, 0), tmp = new T.Vector3();
  function rest(mesh, p, r, src, turn) {                                                             // set a body on the sheet, square to the slope
    const f = M.field(p, src), [a, b] = boundaryDiag(p, settings(s), boxOf(s)), k = DEPTH / s.L0;
    normal.set(f.gy * Math.sqrt(b) * k, 1, f.gx * Math.sqrt(a) * k).normalize();
    mesh.position.copy(put(p[0], p[1], f.U * DEPTH)).addScaledVector(normal, r);
    if (turn) mesh.quaternion.setFromUnitVectors(up3, normal);
    return f.U * DEPTH;
  }
  function place() {
    const { t } = st, src = wells(t, st.deep, s.vmax), D = atFrame(tracks[st.deep], t), e = src.map((w) => M.ex(w.at)), P = ATTACK.map((a, j) => (j ? a : driver(t)));
    for (let j = 0, n = 0; j < ny; j++) for (let i = 0; i < nx; i++, n++) {
      let U = 0;
      for (let k = 0; k < src.length; k++) { const dx = e[k][0] - SX[i], dy = e[k][1] - SY[j]; U += src[k].c * Math.exp(-(dx * dx + dy * dy) / (2 * src[k].sigma * src[k].sigma)); }
      pos[3 * n + 1] = U * DEPTH; mix.copy(pale).lerp(dark, clamp((-U - 0.1) / 3.9) ** 0.8); col[3 * n] = mix.r; col[3 * n + 1] = mix.g; col[3 * n + 2] = mix.b;
    }
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
    P.forEach((p, j) => rest(offense[j], p, j ? 1.15 : 1.4, src)); D.forEach((p, k) => rest(defense[k], p, 1.05, src, true));
    const zRim = M.field([46, 0], src).U * DEPTH; pole.scale.y = 11 - zRim; pole.position.copy(put(43.4, 0, (11 + zRim) / 2));
    const fly = clamp((t - PASS[0]) / (PASS[1] - PASS[0])), A = offense[0].position, B = offense[CORNER].position;
    ball.position.lerpVectors(tmp.copy(A).setY(A.y + 1.6), B.clone().setY(B.y + 1.4), fly); ball.position.y += 5 * Math.sin(Math.PI * fly); if (t < 2.1) ball.position.y -= 1.3 * Math.abs(Math.sin(t * 7)), ball.position.x += 1.5;
    const at = fly < 1 ? P[0] : P[CORNER], hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    read[0].textContent = `${D.filter((d) => hyp(d, at) < 10).length} of 5`; read[1].textContent = `${Math.min(...D.map((d) => hyp(d, P[CORNER]))).toFixed(0)} ft`;
    read[2].textContent = t < 1.0 ? "Everyone spaced" : t < 2.9 ? "The drive" : t < PASS[0] ? (st.deep ? "Help collapses" : "No help comes") : t < PASS[1] ? "Kick-out pass" : st.deep ? "Racing back out" : "Defenders at home";
    scrub.value = t;
  }
  function render() {
    gl.render(scene, camera);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    for (const [n, m] of tags) { tmp.copy(m.position).setY(m.position.y + 2.6).project(camera); n.style.transform = `translate(calc(${((tmp.x + 1) / 2 * w).toFixed(1)}px - 50%), calc(${((1 - tmp.y) / 2 * h).toFixed(1)}px - 100%))`; }
  }
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return; const before = camera.aspect; const q = Math.min(devicePixelRatio || 1, 2); gl.setPixelRatio(1); gl.setSize(Math.round(w * q), Math.round(h * q), false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (Math.abs(before - camera.aspect) > 0.2) look(up ? VIEWS.above : VIEWS.low); render(); };
  let last = 0, hold = 0, running = false;
  function tick(now) {
    if (!st.visible) { running = false; return; }
    const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05); last = now;
    let again = false;
    if (from) { from.u += dt / 0.7; const u = smooth(from.u), b = up ? VIEWS.above : VIEWS.low; look({ polar: from.polar + u * (b.polar - from.polar), turn: from.turn + u * (b.turn - from.turn) }); if (from.u >= 1) from = null; again = true; }
    if (st.playing) { if (st.t >= LENGTH) { hold += dt; if (hold > 1.2) { st.t = 0; hold = 0; } } else st.t = Math.min(st.t + dt, LENGTH); place(); again = true; }
    render();
    if (again) requestAnimationFrame(tick); else running = false;
  }
  const go = () => { if (!running && st.visible) { running = true; last = performance.now(); requestAnimationFrame(tick); } };
  const label = () => { play.textContent = st.playing ? "Pause" : "Play"; };
  play.addEventListener("click", () => { st.playing = !st.playing; if (st.playing && st.t >= LENGTH) st.t = 0; label(); go(); });
  scrub.addEventListener("input", () => { st.playing = false; st.t = +scrub.value; label(); place(); render(); });
  deep.addEventListener("change", () => { st.deep = deep.checked; place(); render(); });
  above.addEventListener("click", () => { const d = camera.position.clone().sub(aim); from = { u: 0, polar: Math.acos(clamp(d.y / d.length(), -1, 1)), turn: Math.atan2(d.x, d.z) }; up = !up; above.textContent = up ? "View from the side" : "View from above"; if (reducedMotion()) { from = null; look(up ? VIEWS.above : VIEWS.low); render(); } else go(); });
  controls.addEventListener("change", () => { if (!running) render(); });
  look(VIEWS.low); label(); place(); size(); new ResizeObserver(size).observe(canvas);
  whenVisible(root, (v) => { st.visible = v; if (v) go(); });
  root.well = { st, place, render, tracks };                                                         // for the checks
}
