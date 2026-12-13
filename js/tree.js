import { api, editTimeLeft, showDemoBanner, escapeHtml } from "./data.js";
import { paintTree, TREE, halfWidthAt } from "./realtree.js";

const $ = (id) => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";
const COLORS = ["#b3122e", "#1f5fbf", "#7b2d9e", "#c9a227", "#0f7f78", "#c2185b", "#c0c6cf", "#d4542a"];

showDemoBanner();
main().catch((e) => { console.error(e); $("count").textContent = "Couldn't load the tree: " + e.message; });

async function main() {
  const user = await api.getUser();
  if (!user) { location.replace("index.html"); return; }

  const [ornaments, admin] = await Promise.all([api.getTree(), api.isAdmin()]);
  const mine = ornaments.find((o) => o.is_mine);

  $("who").innerHTML = `Signed in as <b>${escapeHtml(mine?.name || user.name || user.email)}</b>`;
  $("btn-admin").hidden = !admin;
  $("btn-make").hidden = !!mine;
  $("count").textContent = ornaments.length === 1 ? "1 wish on the tree" : `${ornaments.length} wishes on the tree`;

  drawTree(ornaments, admin);
}

$("btn-signout").onclick = async () => { await api.signOut(); location.href = "index.html"; };

// ───────── Drawing ─────────
function el(tag, attrs = {}, parent) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
}

function drawTree(ornaments, admin) {
  const svg = $("tree");
  svg.innerHTML = "";
  paintTree($("tree-canvas"));

  const defs = el("defs", {}, svg);
  defs.innerHTML = `
    <radialGradient id="g-shine" cx=".32" cy=".28" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".25" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="g-cap" x1="0" x2="1"><stop offset="0" stop-color="#8a7032"/><stop offset=".45" stop-color="#f3dc92"/><stop offset="1" stop-color="#7a6128"/></linearGradient>
    <radialGradient id="g-star" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fffbe6"/><stop offset=".5" stop-color="#f5c96a"/><stop offset="1" stop-color="#b8862b"/></radialGradient>
    <radialGradient id="g-light" r=".5"><stop offset="0" stop-color="#fff6d8" stop-opacity=".95"/><stop offset=".35" stop-color="#ffcf6b" stop-opacity=".55"/><stop offset="1" stop-color="#ff9f2e" stop-opacity="0"/></radialGradient>
    <filter id="f-glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="f-shadow" x="-.5" y="-.5" width="2" height="2"><feGaussianBlur stdDeviation="2.5"/></filter>`;

  drawLights(svg);

  // Star with a warm halo
  el("circle", { cx: 300, cy: 50, r: 46, fill: "url(#g-light)", opacity: .9 }, svg).classList.add("twinkle");
  el("path", { d: starPath(300, 52, 34, 14), fill: "url(#g-star)", stroke: "#fff3c4", "stroke-width": 1.5 }, svg);

  const slots = layoutSlots(ornaments.length);
  ornaments.forEach((o, i) => drawOrnament(svg, o, slots[i], i, admin));
}

/** Warm fairy lights scattered through the branches (same every visit). */
function drawLights(svg) {
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 95; i++) {
    const y = TREE.TOP + 40 + Math.pow(rand(), 0.8) * (TREE.BOTTOM - TREE.TOP - 50);
    const x = TREE.CX + (rand() * 2 - 1) * halfWidthAt(y) * 0.88;
    const g = el("g", {}, svg);
    el("circle", { cx: x, cy: y, r: 9, fill: "url(#g-light)" }, g);
    el("circle", { cx: x, cy: y, r: 1.8, fill: "#fffaf0" }, g);
    if (i % 3 === 0) { g.classList.add("twinkle"); g.style.animationDelay = `${(i % 9) * 0.27}s`; }
  }
}

/** Rows of increasing width that fit inside the tree, top to bottom. */
function layoutSlots(n) {
  if (n === 0) return [];
  let rows = 3;
  while ((rows * (rows + 3)) / 2 < n) rows++;           // row r holds r+2 slots
  const top = 165, bottom = 600, slots = [];
  for (let r = 0; r < rows && slots.length < n; r++) {
    const y = top + ((r + 0.5) / rows) * (bottom - top);
    const half = halfWidthAt(y) * 0.78;
    const count = Math.min(r + 2, n - slots.length);
    for (let j = 0; j < count; j++) {
      const x = 300 - half + ((j + 0.5) / count) * half * 2;
      slots.push({ x, y: y + (j % 2 ? 6 : -6), size: Math.max(9, Math.min(25, 160 / rows)) });
    }
  }
  return slots;
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function drawOrnament(svg, o, slot, i, admin) {
  const g = el("g", { tabindex: 0, role: "button", "aria-label": `${o.name}'s wish${o.is_mine ? " (yours)" : ""}` }, svg);
  g.classList.add("ornament");
  if (o.is_mine) g.classList.add("mine");
  const { x, y, size } = slot;
  const color = o.is_mine ? "#e8b84a" : COLORS[i % COLORS.length];
  const gid = `g-ball-${i}`;
  const grad = el("radialGradient", { id: gid, cx: ".38", cy: ".32", r: ".75" }, svg.querySelector("defs"));
  grad.innerHTML = `<stop offset="0" stop-color="${shade(color, .45)}"/><stop offset=".45" stop-color="${color}"/><stop offset="1" stop-color="${shade(color, -.65)}"/>`;

  el("line", { x1: x, y1: y - size - 10, x2: x, y2: y - size, stroke: "#d8c38a", "stroke-width": 1 }, g);
  el("circle", { cx: x + size * .25, cy: y + size * .3, r: size, fill: "rgba(0,0,0,.45)", filter: "url(#f-shadow)" }, g);
  if (o.is_mine) { const h = el("circle", { cx: x, cy: y, r: size + 8, fill: "url(#g-light)" }, g); h.classList.add("halo"); }
  const ball = el("circle", { cx: x, cy: y, r: size, fill: `url(#${gid})` }, g); ball.classList.add("ball");
  el("ellipse", { cx: x - size * .3, cy: y - size * .35, rx: size * .38, ry: size * .24, fill: "url(#g-shine)", transform: `rotate(-30 ${x - size * .3} ${y - size * .35})` }, g);
  el("rect", { x: x - size * .28, y: y - size - 4, width: size * .56, height: Math.max(4, size * .3), rx: 1.5, fill: "url(#g-cap)" }, g);

  const short = o.name.length > 11 ? o.name.slice(0, 10) + "…" : o.name;
  const label = o.is_mine ? "You ⭐" : o.wish ? short : `${short} 🎁`;
  el("text", { x, y: y + size + Math.max(11, size * .8), "text-anchor": "middle", "font-size": Math.max(9, size * .62) }, g).textContent = label;

  const open = () => openModal(o, admin);
  g.addEventListener("click", open);
  g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
}

function starPath(cx, cy, R, r) {
  let d = "";
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5, rad = k % 2 ? r : R;
    d += `${k ? "L" : "M"}${cx + Math.cos(a) * rad} ${cy + Math.sin(a) * rad}`;
  }
  return d + "Z";
}

// ───────── Modal ─────────
function openModal(o, admin) {
  const card = $("modal-card");
  if (o.wish) {
    const canEdit = o.is_mine && editTimeLeft(o.created_at) > 0;
    card.innerHTML = `
      <div class="big">${o.is_mine ? "⭐" : "🔑"}</div>
      <h3>${o.is_mine ? "Your wish" : escapeHtml(o.name) + "'s wish"}</h3>
      <div class="wish-text">${escapeHtml(o.wish)}</div>
      ${admin && !o.is_mine ? `<p class="hint" style="color:#7a6450">Only you can see this, admin.</p>` : ""}
      <div class="row">
        ${canEdit ? `<a class="btn ghost" style="color:var(--ink);border-color:#ccb" href="index.html">Edit ✏️</a>` : ""}
        <button class="btn" type="button" data-close>Close</button>
      </div>`;
  } else {
    card.innerHTML = `
      <div class="big">🎁</div>
      <h3>${escapeHtml(o.name)}</h3>
      <p class="sealed">has hung a sealed wish on the tree.<br />Only ${escapeHtml(o.name)} and Santa know what it says.</p>
      <button class="btn" type="button" data-close>Close</button>`;
  }
  $("modal").classList.add("open");
  card.querySelector("[data-close]").focus();
}
$("modal").addEventListener("click", (e) => {
  if (e.target.id === "modal" || e.target.closest("[data-close]")) $("modal").classList.remove("open");
});
addEventListener("keydown", (e) => { if (e.key === "Escape") $("modal").classList.remove("open"); });
