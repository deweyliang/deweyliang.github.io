const root = document.documentElement;
document.getElementById("theme").addEventListener("click", () => {
  const next = getComputedStyle(root).colorScheme === "dark" ||
    (!root.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches) ? "light" : "dark";
  root.dataset.theme = next;
  try { localStorage.setItem("theme", next); } catch {}
});

// Online, /writing opens writing.html. When opened as a file on a computer, links need the full name
if (location.protocol === "file:") {
  document.querySelector('.tabs a[href="./"]').href = "index.html";
  document.querySelector('.tabs a[href="writing"]').href = "writing.html";
}

const card = document.getElementById("preview");
const img = card.querySelector("img");
let active = null, timer;

function place() {
  if (!active) return;
  const r = active.getClientRects()[0];
  const below = r.bottom + 8;
  const top = below + card.offsetHeight > innerHeight - 8 ? r.top - card.offsetHeight - 8 : below;
  card.style.top = Math.max(8, top) + "px";
  card.style.left = Math.max(16, Math.min(r.left, document.documentElement.clientWidth - card.offsetWidth - 16)) + "px";
}
function show(link) {
  clearTimeout(timer);
  if (active === link) return;
  hide();
  active = link;
  link.setAttribute("aria-describedby", "preview");
  card.href = link.href;
  card.querySelector("strong").textContent = link.dataset.title || link.textContent;
  card.querySelector("span").textContent = (link.dataset.note || new URL(link.href).hostname.replace(/^www\./, "")) + " ↗";
  img.hidden = !link.dataset.img;
  if (link.dataset.img) img.src = link.dataset.img;
  place();
  card.classList.add("open");
}
function hide() {
  clearTimeout(timer);
  if (active) active.removeAttribute("aria-describedby");
  active = null;
  card.classList.remove("open");
}
const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };

// Leaving one link must not close a preview another link has opened
const leave = link => { if (!active || active === link) later(hide, 180); };

// Fetch the pictures once the page has settled, so previews open instantly
addEventListener("load", () => setTimeout(() => {
  for (const src of new Set([...document.querySelectorAll(".peek[data-img]")].map(l => l.dataset.img))) new Image().src = src;
}, 500));

// If a picture is missing, fall back to a text-only card
img.addEventListener("error", () => { img.hidden = true; place(); });

for (const link of document.querySelectorAll(".peek")) {
  let touch = false;
  link.addEventListener("pointerdown", e => { touch = e.pointerType === "touch"; });
  link.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") later(() => show(link), 80); });
  link.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") leave(link); });
  link.addEventListener("focus", () => { if (link.matches(":focus-visible")) show(link); });
  link.addEventListener("blur", () => leave(link));
  // On phones the first tap previews and the second opens the link
  link.addEventListener("click", e => { if (touch && active !== link) { e.preventDefault(); show(link); } });
}
card.addEventListener("pointerenter", () => clearTimeout(timer));
card.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") later(hide, 180); });
document.addEventListener("pointerdown", e => { if (!e.target.closest(".peek, #preview")) hide(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") hide(); });
addEventListener("scroll", place, { passive: true });
addEventListener("resize", place);

/* ---------- Pixel art: koi behind the page, skyline at the bottom ---------- */
const pond = document.getElementById("pond"), pc = pond.getContext("2d");
const sky = document.getElementById("skyline"), sc = sky.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const rand = (a, b) => a + Math.random() * (b - a);
let P, W, H, SW, city, tick = 0, fish = [], pads = [], glints = [];
const SH = 76, GROUND = 68;

const ART = {
  light: { shadow: "#bdd6df", ripple: ["#c3dee7", "#dcedf2", "#f3fafc"], glint: "#cde4eb",
           pad: ["#7fae86", "#93c098", "#6b9a75"], petal: ["#f4a9bd", "#fbd3dd", "#f6d375"], far: "#dfe5ec", near: "#d3dae2", snow: "#f3f6f9", sail: "#fbfcfd",
           b: ["#c0c8d3", "#afb8c5", "#9ca6b5"], dark: "#828d9d", win: "#eef1f5", water: "#c3dfe8", wave: "#e3f1f5", tree: "#c3d0c8" },
  dark:  { shadow: "#081117", ripple: ["#091319", "#0e1a21", "#1b3441"], glint: "#13232c",
           pad: ["#2f5a43", "#3b6b50", "#234635"], petal: ["#b76a82", "#d795a8", "#c79a45"], far: "#1a1b1f", near: "#212329", snow: "#3d414a", sail: "#aab0bc",
           b: ["#2a2d34", "#343841", "#3f444f"], dark: "#555b68", win: "#d9a94f", water: "#132733", wave: "#21404f", tree: "#1f2b26" }
};
const isDark = () => root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
let art = ART.light;

// Each koi: base colour, fin colour, and patches [from, to, side from, side to, colour]
// measured from nose (0) to tail (1) and from left (-1) to right (1)
const KOI = [
  { base: "#fdf6ec", edge: "#e2cbb2", fin: "#eed6bd", spots: [[.05, .2, -.7, .8, "#e8492a"], [.32, .52, -1, .5, "#e8492a"], [.62, .76, -.4, 1, "#e8492a"]] },
  { base: "#f28a2e", edge: "#d96f1c", fin: "#f9bd7c", spots: [[.3, .8, -.25, .25, "#f7a653"]] },
  { base: "#fdf6ec", edge: "#d6c7ba", fin: "#ddd0c5", spots: [[.04, .24, -1, .3, "#e04426"], [.26, .36, -.2, 1, "#2c2c33"], [.42, .58, -1, .4, "#e04426"], [.6, .7, -.9, .9, "#2c2c33"]] },
  { base: "#fdf6ec", edge: "#e2cbb2", fin: "#eed6bd", spots: [[.08, .2, -.6, .6, "#e8492a"]] },
  { base: "#efbf4a", edge: "#d69f2b", fin: "#f7dd98", spots: [[.35, .75, -.3, .3, "#f6d175"]] }
];
const LEN = 34, STEP = .5, N = LEN / STEP;

function newTarget(f) {
  // On wide screens, spend most of the time beside the text
  const side = (W - 640 / P) / 2;
  f.tx = side > 30 && Math.random() < .75 ? (Math.random() < .5 ? rand(0, side) : rand(W - side, W)) : rand(-15, W + 15);
  f.ty = rand(-15, H + 15);
}
function makeFish(i) {
  const f = { look: KOI[i % KOI.length], x: rand(0, W), y: rand(0, H), a: rand(0, 6.28), v: rand(.28, .48), wag: rand(0, 6), trail: [] };
  for (let k = 0; k <= N + 6; k++) f.trail.push([f.x - Math.cos(f.a) * k * STEP, f.y - Math.sin(f.a) * k * STEP]);
  newTarget(f);
  return f;
}
// Keep the koi where they were when moving between pages
function savedFish() {
  try {
    const s = JSON.parse(sessionStorage.getItem("fish"));
    sessionStorage.removeItem("fish");
    if (s && s.W === W && s.H === H) return s.fish.map(f => ({ ...f, look: KOI[f.look] }));
  } catch {}
  return null;
}
addEventListener("pagehide", () => {
  try { sessionStorage.setItem("fish", JSON.stringify({ W, H, fish: fish.map(f => ({ ...f, look: KOI.indexOf(f.look) })) })); } catch {}
});
function swim(f) {
  if (Math.hypot(f.tx - f.x, f.ty - f.y) < 18 || Math.random() < .002) newTarget(f);
  const want = Math.atan2(f.ty - f.y, f.tx - f.x);
  const diff = Math.atan2(Math.sin(want - f.a), Math.cos(want - f.a));
  f.a += Math.max(-.035, Math.min(.035, diff * .05));
  f.wag += .12 + f.v * .3;
  f.x += Math.cos(f.a) * f.v; f.y += Math.sin(f.a) * f.v;
  let [lx, ly] = f.trail[0], d = Math.hypot(f.x - lx, f.y - ly);
  while (d >= STEP) {
    lx += (f.x - lx) / d * STEP; ly += (f.y - ly) / d * STEP;
    f.trail.unshift([lx, ly]); f.trail.pop();
    d = Math.hypot(f.x - lx, f.y - ly);
  }
}
// Half-width of the fish at u (0 = nose, 1 = tail tip)
const girth = u => u < .3 ? 1.4 + 3 * Math.sin(u / .3 * 1.57) : u < .8 ? 4.4 - 3.5 * (u - .3) / .5 : .9 + 3.6 * (u - .8) / .2;

function drawFish(f, shadow) {
  const dot = (x, y, c) => { pc.fillStyle = shadow || c; pc.fillRect(Math.round(x) + (shadow ? 2 : 0), Math.round(y) + (shadow ? 3 : 0), 1, 1); };
  const at = i => {
    const u = i / N, p = f.trail[i], a = f.trail[Math.max(0, i - 4)], b = f.trail[Math.min(N + 6, i + 4)];
    const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, dx = (a[0] - b[0]) / l, dy = (a[1] - b[1]) / l;
    const w = Math.sin(f.wag - u * 4.5) * 2.6 * u ** 1.6;
    return { x: p[0] - dy * w, y: p[1] + dx * w, dx, dy };
  };
  // Side fins sit under the body
  for (const [u, size] of [[.26, 5], [.56, 2.5]]) {
    const q = at(Math.round(u * N)), base = girth(u) - 1, flap = .7 + Math.sin(f.wag * .5) * .2;
    for (const s of [-1, 1]) for (let r = 0; r <= size; r += .5) {
      const wide = 1.2 + size * .55 * Math.sin((r + 1) / (size + 1) * 2.6), out = (base + r) * s;
      for (let t = 0; t <= wide; t += .5) dot(q.x - q.dy * out - q.dx * (r * flap + t), q.y + q.dx * out - q.dy * (r * flap + t), f.look.fin);
    }
  }
  for (let i = N; i >= 0; i--) {
    const u = i / N, q = at(i), r = girth(u);
    for (let s = -r; s <= r; s += .5) {
      if (u > .9 && Math.abs(s) < (u - .9) * 18) continue; // forked tail
      let c = u > .82 ? f.look.fin : Math.abs(s) > r - .8 ? f.look.edge : f.look.base;
      for (const [a, b, l, m, col] of f.look.spots) if (u >= a && u <= b && s / r >= l && s / r <= m) c = col;
      dot(q.x - q.dy * s, q.y + q.dx * s, c);
    }
  }
  const e = at(Math.round(.09 * N));
  for (const s of [-2, 2]) dot(e.x - e.dy * s, e.y + e.dx * s, "#26262b");
}
/* Water: a small height map. Each step, every pixel follows its neighbours, which spreads ripples */
const water = document.getElementById("water"), wc = water.getContext("2d");
let now, old, image, px, shades, ripplesUntil = 0;
function splash(x, y, power, size) {
  ripplesUntil = tick + 60;
  x = Math.round(x); y = Math.round(y);
  for (let j = -size; j <= size; j++) for (let i = -size; i <= size; i++) {
    const X = x + i, Y = y + j, d = Math.hypot(i, j) / (size + 1);
    if (d < 1 && X > 0 && Y > 0 && X < W - 1 && Y < H - 1) now[Y * W + X] += power * (1 - d * d);
  }
}
function flow() {
  for (let y = 1; y < H - 1; y++) for (let i = y * W + 1, end = i + W - 2; i < end; i++)
    old[i] = ((now[i - 1] + now[i + 1] + now[i - W] + now[i + W]) * .5 - old[i]) * .9;
  [now, old] = [old, now];
}
function drawWater() {
  px.fill(shades[1]);
  if (ripplesUntil > tick) for (let y = 1; y < H - 1; y++) for (let i = y * W + 1, end = i + W - 2; i < end; i++) {
    const s = now[i - 1] - now[i + 1] + now[i - W] - now[i + W];
    if (s > .2) px[i] = shades[2]; else if (s < -.2) px[i] = shades[0];
  }
  wc.putImageData(image, 0, 0);
  wc.fillStyle = art.glint;
  for (const g of glints) if (Math.sin(tick * .025 + g.t) > .2) { wc.fillRect(g.x, g.y, g.w, 1); wc.fillRect(g.x + 2, g.y + 1, g.w - 2, 1); }
}

function makePads() {
  pads = [];
  const side = (W - 640 / P) / 2;
  const spots = side > 45 ? [[.3, .2, 11, 1], [.62, .27, 7], [.2, .64, 8], [W - side * .3, .5, 12, 1], [W - side * .68, .58, 7], [W - side * .25, .7, 8]]
                          : [[2, .12, 9], [W - 3, .55, 10, 1], [4, .74, 7]];
  for (const [x, y, size, flower] of spots) pads.push({ x: Math.round(x < 1 ? x * side : x), y: Math.round(y * H), r: size, flower, a: x * 7 + y * 9 });
}
function drawPad(p) {
  const disc = (dx, dy, color) => {
    for (let y = -p.r; y <= p.r; y++) for (let x = -p.r; x <= p.r; x++) {
      const d = Math.hypot(x, y), a = Math.atan2(y, x) - p.a, turn = Math.atan2(Math.sin(a), Math.cos(a));
      if (d > p.r + .3 || (Math.abs(turn) < .3 && d > 1.5)) continue; // the notch
      const vein = d > 2 && Math.abs(Math.sin(a * 3.5)) < .9 / d;
      pc.fillStyle = color || art.pad[d > p.r - 1 ? 2 : vein ? 1 : 0];
      pc.fillRect(p.x + x + dx, p.y + y + dy, 1, 1);
    }
  };
  disc(2, 3, art.shadow); disc(0, 0);
  if (p.flower) for (const [n, len, c] of [[8, 5, 0], [6, 3, 1], [1, 0, 2]]) for (let k = 0; k < n; k++) for (let d = 0; d <= len; d += .5) {
    const a = k / n * 6.283 + len; pc.fillStyle = art.petal[c];
    pc.fillRect(Math.round(p.x - 2 + Math.cos(a) * d), Math.round(p.y - 2 + Math.sin(a) * d), 2, 2);
  }
}
function drawPond() {
  pc.clearRect(0, 0, W, H);
  for (const f of fish) drawFish(f, art.shadow);
  for (const f of fish) drawFish(f);
  pads.forEach(drawPad);
}

// Small ripples start where the pointer is, but only while it is over actual words
let drop = null;
function overText(e) {
  const el = e.target.closest?.("main h1, main h2, main p, main a, main .date");
  if (!el) return false;
  const words = document.createRange();
  words.selectNodeContents(el);
  return [...words.getClientRects()].some(b => e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom);
}
function ripple(e) {
  const x = e.clientX / P, y = e.clientY / P;
  if (still.matches || (drop && Math.hypot(x - drop[0], y - drop[1]) < 6) || !overText(e)) return;
  splash(x, y, 4, 1);
  drop = [x, y];
}
addEventListener("pointermove", ripple, { passive: true });
addEventListener("pointerdown", e => { drop = null; ripple(e); }, { passive: true });

function drawCity() {
  city = document.createElement("canvas"); city.width = SW; city.height = SH;
  const c = city.getContext("2d");
  const box = (x, h, w, t, col) => { c.fillStyle = col; c.fillRect(Math.round(x), GROUND - h, w, t); }; // h = height of top edge
  const tower = (x, w, h, shade, lit = 1) => {
    box(x, h, w, h, art.b[shade]);
    for (let y = h - 2; y > 2; y -= 3) for (let k = 1; k < w - 1; k += 2) if (lit && (x * 7 + y * 13 + k * 5) % 4 < 2) box(x + k, y, 1, 1, art.win);
  };
  const dome = (cx, r, col, dots) => {
    for (let y = 0; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); box(cx - w, y + 1, w * 2 + 1, 1, col); }
    if (dots) for (let y = 1; y < r; y += 2) for (let k = -r + 2; k < r - 1; k += 3) if (Math.hypot(k, y) < r - 1) box(cx + k + y % 4 / 2, y + 1, 1, 1, art.win);
  };
  // North Shore mountains fade out toward the middle, low hills carry on east
  const ridge = (pts, x) => { let i = 1; while (i < pts.length - 1 && pts[i][0] < x) i++; const [a, h] = pts[i - 1], [b, g] = pts[i]; return h + (g - h) * Math.min(1, (x - a) / (b - a)); };
  const back = [[0, 34], [12, 42], [20, 35], [31, 50], [36, 43], [41, 51], [54, 33], [68, 40], [84, 24], [100, 29], [122, 10], [150, 5], [SW + 160, 4]];
  const front = [[0, 20], [16, 27], [34, 18], [52, 26], [74, 15], [92, 19], [114, 5], [SW + 160, 2]];
  for (let x = 0; x < SW; x++) {
    const h = Math.round(ridge(back, x)), g = Math.round(ridge(front, x));
    box(x, h, 1, h, art.far);
    if (h > 34) box(x, h, 1, Math.min(6, h - 33) - x % 2, art.snow);
    box(x, g, 1, g, art.near);
  }
  // Trees along the way
  for (let x = 98; x < SW - 98; x += 5 + x * 3 % 7) { box(x + 1, 6, 1, 1, art.tree); box(x, 5, 3, 2, art.tree); box(x - 1, 3, 5, 2, art.tree); box(x + 1, 1, 1, 1, art.dark); }

  // Vancouver: Science World, condos, Harbour Centre, Canada Place
  dome(9, 7, art.b[2], true);
  tower(19, 6, 20, 0); tower(26, 7, 33, 1); tower(34, 6, 24, 0); tower(41, 5, 17, 2);
  box(48, 27, 5, 27, art.b[2]); box(45, 29, 11, 3, art.dark); box(46, 30, 9, 1, art.win); box(47, 31, 7, 1, art.dark); box(50, 39, 1, 8, art.dark);
  tower(57, 6, 21, 1); tower(64, 5, 14, 0);
  box(68, 3, 25, 3, art.dark);
  for (let k = 0; k < 5; k++) for (let y = 0; y < 7; y++) { const w = Math.ceil((7 - y) * .7); box(69 + k * 5 + (5 - w >> 1), 4 + y, w, 1, art.sail); }

  // Toronto: Rogers Centre, CN Tower, Financial District
  const t = SW - 92;
  tower(t, 5, 12, 0); tower(t + 6, 5, 18, 1);
  dome(t + 19, 9, art.b[0]); box(t + 10, 3, 19, 3, art.b[2]); box(t + 19, 10, 1, 7, art.b[2]);
  box(t + 32, 14, 5, 14, art.dark); box(t + 33, 40, 3, 27, art.dark);
  box(t + 31, 39, 7, 1, art.dark); box(t + 29, 42, 11, 2, art.dark); box(t + 30, 43, 9, 1, art.win); box(t + 31, 45, 7, 2, art.dark);
  box(t + 33, 52, 3, 7, art.dark); box(t + 32, 53, 5, 2, art.dark); box(t + 34, 66, 1, 13, art.dark); box(t + 34, 67, 1, 1, "#e5484d");
  tower(t + 41, 6, 22, 0); tower(t + 48, 8, 38, 1); tower(t + 57, 6, 29, 2);
  tower(t + 64, 8, 33, 0); box(t + 64, 36, 4, 3, art.b[0]); tower(t + 73, 5, 24, 1); tower(t + 79, 7, 28, 2); tower(t + 87, 5, 16, 0);

  c.fillStyle = art.water; c.fillRect(0, GROUND, SW, SH - GROUND);
}
function drawSky() {
  sc.clearRect(0, 0, SW, SH);
  sc.drawImage(city, 0, 0);
  sc.fillStyle = art.wave;
  for (let k = 0; k < SW / 7; k++) { const y = k * 5 % 6; sc.fillRect(Math.round((k * 31 + tick * .05 * (y % 2 ? 1 : -1) % SW + SW * 9) % SW), GROUND + 1 + y, 3 + k % 4, 1); }
  // A little plane, flying Vancouver to Toronto
  const x = Math.round(still.matches ? SW * .55 : tick * .22 % (SW + 80) - 30), y = 9;
  sc.fillStyle = art.dark;
  for (const [a, b, w] of [[0, 0, 1], [0, 1, 2], [0, 2, 10], [3, 3, 4], [2, 4, 3]]) sc.fillRect(x + a, y + b, w, 1);
  sc.fillStyle = art.b[0];
  for (let k = 4; k < 22; k += 4) sc.fillRect(x - k, y + 2, 2, 1);
}

function setup() {
  P = innerWidth < 700 ? 2 : 3;
  const w = Math.ceil(innerWidth / P), h = Math.ceil(innerHeight / P);
  if (w !== W || h !== H) {
    const grew = !W || w !== W;
    W = pond.width = w; H = pond.height = h;
    water.width = W; water.height = H;
    for (const c of [pond, water]) { c.style.width = W * P + "px"; c.style.height = H * P + "px"; }
    now = new Float32Array(W * H); old = new Float32Array(W * H);
    image = wc.createImageData(W, H); px = new Uint32Array(image.data.buffer);
    glints = Array.from({ length: W * H / 1300 }, () => ({ x: rand(0, W) | 0, y: rand(0, H) | 0, w: rand(4, 9) | 0, t: rand(0, 6.28) }));
    makePads();
    if (grew) fish = savedFish() || Array.from({ length: Math.max(3, Math.min(8, Math.round(W * H / 14000))) }, (_, i) => makeFish(i));
  }
  SW = sky.width = Math.ceil(document.documentElement.clientWidth / P); sky.height = SH;
  sky.style.width = SW * P + "px"; sky.style.height = SH * P + "px";
  paint();
}
function paint() { 
  art = isDark() ? ART.dark : ART.light;
  shades = art.ripple.map(c => { const n = parseInt(c.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0; });
  drawCity(); drawWater(); drawPond(); drawSky(); }

let last = 0;
function frame(time) {
  requestAnimationFrame(frame);
  if (still.matches || time - last < 32) return; // about 30 frames a second
  last = time; tick++;
  fish.forEach(swim);
  if (ripplesUntil > tick) flow();
  drawWater();
  drawPond();
  if (sky.getBoundingClientRect().top < innerHeight) drawSky();
}
setup();
requestAnimationFrame(frame);
addEventListener("resize", setup);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", paint);
document.getElementById("theme").addEventListener("click", paint);

// View counter, left of About. Counts once per visit, and only on the live site.
// Uses abacus.jasoncameron.dev (free, no account); nothing shows if it is down
(async () => {
  let counted = location.hostname !== "deweyliang.github.io";
  try { counted ||= !!sessionStorage.getItem("counted"); } catch {}
  try {
    const reply = await fetch("https://abacus.jasoncameron.dev/" + (counted ? "get" : "hit") + "/t7f124fe6ad0a/views", { referrerPolicy: "no-referrer" });
    if (!reply.ok) return;
    const { value } = await reply.json();
    if (!Number.isFinite(value)) return;
    try { if (!counted) sessionStorage.setItem("counted", "1"); } catch {}
    const views = document.createElement("p");
    views.id = "views";
    views.textContent = value.toLocaleString("en") + (value === 1 ? " view" : " views");
    document.querySelector(".tabs").before(views);
  } catch {}
})();
