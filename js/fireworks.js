// Christmas Day fireworks on a full-screen canvas (used on the tree page).
export function startFireworks() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv = document.createElement("canvas");
  cv.className = "fireworks";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  let W, H;
  const size = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size(); addEventListener("resize", size);
  const COLORS = ["#ffd27a", "#ff6b81", "#7bd3ff", "#b388ff", "#7dffb0", "#ffffff"];
  const rockets = [], sparks = [], start = performance.now();
  let last = 0;
  function frame(t) {
    const gap = t - start < 10000 ? 700 : 3200;
    if (t - last > gap && !document.hidden) {
      last = t;
      const side = Math.random() < 0.5 ? Math.random() * 0.28 : 0.72 + Math.random() * 0.28;   // keep the tree clear
      rockets.push({ x: W * side, y: H * 0.9, vy: -(H * 0.012 + Math.random() * H * 0.004), target: H * (0.1 + Math.random() * 0.25), c: COLORS[Math.floor(Math.random() * COLORS.length)] });
    }
    ctx.clearRect(0, 0, W, H);
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i]; r.y += r.vy;
      ctx.fillStyle = "#fff3c4"; ctx.fillRect(r.x, r.y, 2, 6);
      if (r.y <= r.target) {
        rockets.splice(i, 1);
        for (let k = 0; k < 60; k++) {
          const a = (k / 60) * Math.PI * 2, sp = 1.2 + Math.random() * 2.6;
          sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: Math.random() < 0.2 ? "#fff" : r.c });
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
