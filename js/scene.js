// Night-time backdrop behind every page: starry sky, glowing moon, northern lights,
// a distant snowy village and hills. Layers drift with the mouse / phone tilt (parallax),
// a shooting star crosses the sky now and then, and on Christmas Day fireworks go off.
import { IS_XMAS } from "./xmas.js";

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

const scene = document.createElement("div");
scene.id = "scene";
scene.setAttribute("aria-hidden", "true");
scene.innerHTML = `
  <div class="layer" data-depth="4"><canvas id="sc-sky"></canvas></div>
  <div class="layer aurora" data-depth="8"><i></i><i></i><i></i></div>
  <div class="layer" data-depth="0"><canvas id="sc-fireworks"></canvas><div class="shooting" id="sc-shooting"></div></div>
  <div class="layer" data-depth="14"><canvas id="sc-far"></canvas></div>
  <div class="layer" data-depth="26"><canvas id="sc-near"></canvas></div>`;
document.body.prepend(scene);
const layers = [...scene.querySelectorAll(".layer")];

// Seeded random so the village looks the same every visit
function rng(seed) {
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
}

function setup(canvas) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const w = innerWidth * 1.08, h = innerHeight * 1.08;   // a little oversized for parallax
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  canvas.style.width = w + "px"; canvas.style.height = h + "px";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function hillY(x, w, base, amp, seed) {
  const t = x / w;
  return base - amp * (0.55 * Math.sin(t * 5.1 + seed) + 0.3 * Math.sin(t * 11.7 + seed * 2.3) + 0.15 * Math.sin(t * 23 + seed * 4.1));
}

function paintSky() {
  const { ctx, w, h } = setup(document.getElementById("sc-sky"));
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#040a1f"); g.addColorStop(0.45, "#0b1a43"); g.addColorStop(0.8, "#1a2f63"); g.addColorStop(1, "#24407a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

  const R = rng(4242);
  for (let i = 0; i < Math.min(420, (w * h) / 2600); i++) {
    const x = R() * w, y = R() * h * 0.72, r = R() < 0.92 ? R() * 0.9 + 0.3 : R() * 1.4 + 1;
    ctx.globalAlpha = 0.35 + R() * 0.65 * (1 - y / h);
    ctx.fillStyle = R() < 0.15 ? "#ffe9c4" : "#ffffff";
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon
  const mr = w < 700 ? 18 : Math.max(26, Math.min(50, Math.min(w, h) * 0.045));
  const narrow = w < 700;
  const mx = w * (narrow ? 0.86 : 0.86), my = h * (narrow ? 0.30 : 0.18);
  let glow = ctx.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 6);
  glow.addColorStop(0, "rgba(255,244,214,.35)"); glow.addColorStop(0.35, "rgba(190,210,255,.10)"); glow.addColorStop(1, "rgba(150,180,255,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
  const disk = ctx.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr);
  disk.addColorStop(0, "#fffdf4"); disk.addColorStop(0.7, "#f3ead0"); disk.addColorStop(1, "#d9cfae");
  ctx.fillStyle = disk; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(170,160,130,.28)";
  for (const [dx, dy, cr] of [[-.3, -.1, .22], [.25, .2, .16], [.05, -.38, .1], [-.1, .35, .12], [.38, -.15, .08]]) {
    ctx.beginPath(); ctx.arc(mx + dx * mr, my + dy * mr, cr * mr, 0, Math.PI * 2); ctx.fill();
  }
}

function paintFar() {
  const { ctx, w, h } = setup(document.getElementById("sc-far"));
  // Farthest mountains (hazy)
  ctx.fillStyle = "#1b2c5c";
  ctx.beginPath(); ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 6) ctx.lineTo(x, hillY(x, w, h * 0.70, h * 0.07, 1.3));
  ctx.lineTo(w, h); ctx.fill();

  // Village hill
  const base = h * 0.79, amp = h * 0.035;
  const g = ctx.createLinearGradient(0, base - amp * 2, 0, h);
  g.addColorStop(0, "#a9bde0"); g.addColorStop(0.12, "#6d84b6"); g.addColorStop(1, "#3a4f86");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 6) ctx.lineTo(x, hillY(x, w, base, amp, 4.2));
  ctx.lineTo(w, h); ctx.fill();

  // Houses with lit windows
  const R = rng(777);
  const s = Math.max(0.7, Math.min(1.3, w / 1200));
  const houses = Math.floor(w / (48 * s));
  for (let i = 0; i < houses; i++) {
    if (R() < 0.35) continue;
    const x = (i + R() * 0.6) * (w / houses);
    const y = hillY(x, w, base, amp, 4.2) + 4;
    const hw = (14 + R() * 10) * s, hh = (10 + R() * 8) * s;
    const church = R() < 0.06;
    ctx.fillStyle = "#24345f";
    ctx.fillRect(x, y - hh, hw, hh);
    // snowy roof
    ctx.fillStyle = "#e8f0ff";
    ctx.beginPath(); ctx.moveTo(x - 2 * s, y - hh); ctx.lineTo(x + hw / 2, y - hh - hw * 0.45); ctx.lineTo(x + hw + 2 * s, y - hh); ctx.fill();
    if (church) {
      ctx.fillStyle = "#24345f"; ctx.fillRect(x + hw * 0.35, y - hh - hw * 1.2, hw * 0.3, hw * 0.8);
      ctx.fillStyle = "#e8f0ff"; ctx.beginPath(); ctx.moveTo(x + hw * 0.3, y - hh - hw * 1.2); ctx.lineTo(x + hw * 0.5, y - hh - hw * 1.7); ctx.lineTo(x + hw * 0.7, y - hh - hw * 1.2); ctx.fill();
    }
    // windows
    const lit = R() < 0.8;
    if (lit) {
      ctx.shadowColor = "rgba(255,190,90,.9)"; ctx.shadowBlur = 8 * s;
      ctx.fillStyle = R() < 0.5 ? "#ffd27a" : "#ffb85c";
      ctx.fillRect(x + hw * 0.18, y - hh * 0.62, hw * 0.22, hh * 0.3);
      if (hw > 18 * s) ctx.fillRect(x + hw * 0.6, y - hh * 0.62, hw * 0.22, hh * 0.3);
      ctx.shadowBlur = 0;
    }
  }
  // little pines on the village hill
  for (let i = 0; i < w / 30; i++) {
    const x = R() * w, y = hillY(x, w, base, amp, 4.2) + 6 + R() * 10, th = (8 + R() * 10) * s;
    pine(ctx, x, y, th, "#1c2b4f", "#d6e2f8");
  }
}

function pine(ctx, x, y, th, color, snow) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x, y - th); ctx.lineTo(x + th * 0.38, y); ctx.lineTo(x - th * 0.38, y); ctx.fill();
  ctx.fillStyle = snow;
  ctx.beginPath(); ctx.moveTo(x, y - th); ctx.lineTo(x + th * 0.12, y - th * 0.68); ctx.lineTo(x - th * 0.12, y - th * 0.68); ctx.fill();
}

function paintNear() {
  const { ctx, w, h } = setup(document.getElementById("sc-near"));
  const base = h * 0.9, amp = h * 0.03;
  const g = ctx.createLinearGradient(0, base - amp * 2, 0, h);
  g.addColorStop(0, "#f4f8ff"); g.addColorStop(0.35, "#c9d8f1"); g.addColorStop(1, "#8ea6d4");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 5) ctx.lineTo(x, hillY(x, w, base, amp, 9.1));
  ctx.lineTo(w, h); ctx.fill();
  // pines at the edges, leaving the middle clear for content
  const R = rng(31337);
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1;
    const x = w / 2 + side * (w * 0.3 + R() * w * 0.25);
    const y = hillY(x, w, base, amp, 9.1) + 8 + R() * 18;
    const th = 30 + R() * 60;
    pine(ctx, x, y, th, "#0f1f3d", "#e9f1ff");
  }
}

function paintAll() { paintSky(); paintFar(); paintNear(); }
paintAll();
let rz;
addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(paintAll, 150); });

// ── Parallax ──
let tx = 0, ty = 0, cx = 0, cy = 0;
if (!reduceMotion) {
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    tx = (e.clientX / innerWidth) * 2 - 1;
    ty = (e.clientY / innerHeight) * 2 - 1;
  });
  addEventListener("deviceorientation", (e) => {
    if (e.gamma == null) return;
    tx = Math.max(-1, Math.min(1, e.gamma / 25));
    ty = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
  });
  (function loop() {
    cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
    for (const l of layers) {
      const d = +l.dataset.depth;
      l.style.transform = `translate3d(${(-cx * d).toFixed(2)}px, ${(-cy * d * 0.5).toFixed(2)}px, 0)`;
    }
    document.documentElement.style.setProperty("--px", (cx * 10).toFixed(2) + "px");
    document.documentElement.style.setProperty("--py", (cy * 5).toFixed(2) + "px");
    requestAnimationFrame(loop);
  })();
}

// ── Shooting stars ──
const star = document.getElementById("sc-shooting");
function shoot() {
  if (!document.hidden && !reduceMotion) {
    star.style.left = (10 + Math.random() * 55) + "vw";
    star.style.top = (4 + Math.random() * 22) + "vh";
    star.classList.remove("go"); void star.offsetWidth; star.classList.add("go");
  }
  setTimeout(shoot, 7000 + Math.random() * 9000);
}
setTimeout(shoot, 2500);

// ── Christmas Day fireworks ──
if (IS_XMAS && !reduceMotion) {
  const fw = document.getElementById("sc-fireworks");
  let ctx, W, H;
  const size = () => { ({ ctx, w: W, h: H } = setup(fw)); };
  size(); addEventListener("resize", size);
  const COLORS = ["#ffd27a", "#ff6b81", "#7bd3ff", "#b388ff", "#7dffb0", "#ffffff"];
  const rockets = [], sparks = [];
  const start = performance.now();
  let last = 0;
  function launch() {
    rockets.push({ x: W * (0.15 + Math.random() * 0.7), y: H * 0.85, vy: -(H * 0.012 + Math.random() * H * 0.004), target: H * (0.12 + Math.random() * 0.28), c: COLORS[Math.floor(Math.random() * COLORS.length)] });
  }
  function frame(t) {
    const gap = t - start < 12000 ? 650 : 2600;
    if (t - last > gap && !document.hidden) { launch(); last = t; }
    ctx.clearRect(0, 0, W, H);
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.y += r.vy;
      ctx.fillStyle = "#fff3c4"; ctx.fillRect(r.x, r.y, 2, 6);
      if (r.y <= r.target) {
        rockets.splice(i, 1);
        const n = 60;
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2, sp = 1.2 + Math.random() * 2.6;
          sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: Math.random() < 0.2 ? "#ffffff" : r.c });
        }
      }
    }
    ctx.globalCompositeOperation = "lighter";
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.035; p.vx *= 0.985; p.vy *= 0.985; p.life -= 0.012;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = p.life; ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
