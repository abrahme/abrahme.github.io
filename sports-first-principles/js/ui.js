// The page around the figures: contents rail, mathematics, reference cards, and figures loaded as they come near.
const $$ = (q, el = document) => [...el.querySelectorAll(q)];

export function el(html) { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; }

// A labelled slider. fitted: a value to mark under the track.
export function slider({ label, min, max, step, value, fitted, mark: word = "fitted", format = (x) => x, onInput }) {
  const node = el(`<label class="slider"><span></span><b></b><span class="track"><input type="range"></span></label>`), input = node.querySelector("input"), out = node.querySelector("b");
  node.firstElementChild.textContent = label;
  Object.assign(input, { min, max, step }); input.value = value;
  const show = () => { out.textContent = format(+input.value); input.setAttribute("aria-valuetext", out.textContent); };
  let mark;
  const place = (f) => { if (f === undefined) return; mark = mark || node.querySelector(".track").appendChild(el(`<span class="fitted">${word}</span>`)); mark.style.left = `calc(7px + (100% - 14px) * ${(f - min) / (max - min)})`; };
  place(fitted); show();
  input.addEventListener("input", () => { show(); onInput(+input.value); });
  return { node, input, set(v) { input.value = v; show(); }, fitted: place, enable(on) { input.disabled = !on; node.style.opacity = on ? 1 : 0.4; } };
}

// A row of choices. options: [[value, text], ...]
export function choices({ name, legend, options, value, onChange }) {
  const node = el(`<fieldset class="seg"><legend></legend></fieldset>`);
  node.firstElementChild.textContent = legend;
  for (const [v, text] of options) {
    const l = el(`<label><input type="radio"><span></span></label>`);
    Object.assign(l.firstElementChild, { name, value: v, checked: v === value }); l.lastElementChild.textContent = text;
    l.firstElementChild.addEventListener("change", () => onChange(v));
    node.append(l);
  }
  return node;
}

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function mountFigures() {
  const seen = new IntersectionObserver((es) => es.forEach(async ({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    seen.unobserve(target);
    try { const fig = await import(`./figures/${target.dataset.fig}.js`); await fig.mount(target); target.style.minHeight = ""; target.dataset.ready = "1"; }
    catch (e) { console.error(e); target.append(el(`<p class="note" style="padding:16px">This figure could not be drawn in your browser.</p>`)); }
  }), { rootMargin: "500px 0px" });
  $$("[data-fig]").forEach((n) => seen.observe(n));
}

// Calls back with true / false as the element comes on and off screen
export function whenVisible(node, fn) { new IntersectionObserver((es) => fn(es[es.length - 1].isIntersecting), { threshold: 0.05 }).observe(node); }

function contents() {
  const links = $$(".toc a"), heads = links.map((a) => document.getElementById(a.hash.slice(1)));
  const mark = () => { let k = 0; heads.forEach((h, i) => { if (h && h.getBoundingClientRect().top < innerHeight * 0.35) k = i; }); links.forEach((a, i) => a.classList.toggle("on", i === k)); };
  addEventListener("scroll", mark, { passive: true }); addEventListener("resize", mark); document.addEventListener("toggle", mark, true); mark();
}

// Sections and subsections open from their headings, from any link to something inside them, all at once, and on paper
function folds() {
  const all = $$(".fold"), start = document.querySelector(".fold");
  const reveal = (hash) => { const t = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1))); if (!t) return null; for (let d = t.closest("details"); d; d = d.parentElement.closest("details")) d.open = true; return t; };
  document.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#"]'); if (a) reveal(a.hash); });                                                              // open first, then the browser scrolls
  const follow = () => { const t = reveal(location.hash); if (t) t.scrollIntoView(); }; addEventListener("hashchange", follow); follow();
  if (!start) return;
  const bar = el(`<p class="fold-all"><button class="btn" type="button"></button></p>`), button = bar.firstElementChild, shut = () => all.some((d) => !d.open), say = () => { button.textContent = shut() ? "Open every section" : "Close every section"; };
  button.addEventListener("click", () => { const open = shut(); all.forEach((d) => { d.open = open; }); }); document.addEventListener("toggle", say, true); say(); start.before(bar);
  let closed = []; addEventListener("beforeprint", () => { closed = $$("details:not([open])"); closed.forEach((d) => { d.open = true; }); }); addEventListener("afterprint", () => closed.forEach((d) => { d.open = false; }));
}

function mathematics() {
  if (!window.katex) return;
  $$(".m, .M").forEach((n) => window.katex.render(n.textContent, n, { displayMode: n.classList.contains("M"), throwOnError: false }));
  $$(".m").forEach((n) => {                                                                          // keep a comma or a full stop on the line of the formula before it
    const next = n.nextSibling, mark = next && next.nodeType === 3 && next.data.match(/^[,.;:)’]+/), last = [...n.querySelectorAll(".katex-base")].pop();
    if (mark && last) { next.data = next.data.slice(mark[0].length); last.append(el(`<span class="after">${mark[0]}</span>`)); }
  });
}

// Pointing at a reference, or moving to it with the keyboard, shows its full entry
function referenceCards() {
  const tip = document.body.appendChild(el(`<div class="tip" role="tooltip" id="tip"></div>`));
  const show = (a) => {
    const item = document.getElementById(a.hash.slice(1));
    if (!item) return;
    tip.textContent = item.textContent; a.setAttribute("aria-describedby", "tip");
    const r = a.getBoundingClientRect(), w = Math.min(340, innerWidth - 32);
    tip.style.width = w + "px"; tip.style.left = Math.min(Math.max(16, r.left), innerWidth - w - 16) + "px"; tip.style.top = scrollY + r.bottom + 8 + "px";
    tip.classList.add("on");
  };
  $$('a[href^="#ref-"]').forEach((a) => { for (const e of ["mouseenter", "focus"]) a.addEventListener(e, () => show(a)); for (const e of ["mouseleave", "blur"]) a.addEventListener(e, () => tip.classList.remove("on")); });
}

if (typeof document !== "undefined" && document.querySelector(".article")) { mathematics(); contents(); referenceCards(); mountFigures(); folds(); }
