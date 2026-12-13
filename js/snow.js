// Gentle falling snow on a full-screen canvas behind everything.
const canvas = document.createElement("canvas");
canvas.className = "snow";
document.body.prepend(canvas);
const ctx = canvas.getContext("2d");
let flakes = [];

function resize() {
  canvas.width = innerWidth * devicePixelRatio;
  canvas.height = innerHeight * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  const count = Math.min(160, Math.floor(innerWidth / 8));
  flakes = Array.from({ length: count }, () => ({
    x: Math.random() * innerWidth,
    y: Math.random() * innerHeight,
    r: Math.random() * 2.4 + 0.6,
    s: Math.random() * 0.6 + 0.3,
    d: Math.random() * Math.PI * 2,
  }));
}

function tick() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (const f of flakes) {
    f.d += 0.01;
    f.y += f.s;
    f.x += Math.sin(f.d) * 0.4;
    if (f.y > innerHeight + 5) { f.y = -5; f.x = Math.random() * innerWidth; }
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  requestAnimationFrame(tick);
}

addEventListener("resize", resize);
resize();
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) tick();
