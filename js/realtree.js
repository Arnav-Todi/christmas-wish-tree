// Paints a realistic fir tree on a canvas: thousands of shaded needles on
// drooping branch tiers, snow on the tips, trunk, snowy ground and presents.
// Works in a 600 × 760 coordinate space (same as the SVG drawn on top).
// The random generator is seeded, so the tree looks identical on every visit.

export const TREE = { TOP: 62, BOTTOM: 655, CX: 300, MAX_HALF: 268 };
export const halfWidthAt = (y) => Math.max(6, ((y - TREE.TOP) / (TREE.BOTTOM - TREE.TOP)) * TREE.MAX_HALF);

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function paintTree(canvas) {
  const W = 600, H = 760;
  const scale = Math.min(2.5, Math.max(1.5, devicePixelRatio || 1)) * (canvas.clientWidth / W || 1);
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.lineCap = "round";
  const R = rng(20261225);

  drawGround(ctx, R);
  drawTrunk(ctx, R);
  drawFoliage(ctx, R);
  drawPresents(ctx);
}

function drawGround(ctx, R) {
  // Elliptical snow drift that fades out softly at the edges
  ctx.save();
  ctx.translate(300, 708); ctx.scale(1, 0.19);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 300);
  g.addColorStop(0, "#f4f8ff"); g.addColorStop(0.55, "#dde8f8"); g.addColorStop(0.85, "rgba(190,208,238,.45)"); g.addColorStop(1, "rgba(190,208,238,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 300, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // soft shadow under the tree
  const s = ctx.createRadialGradient(300, 690, 5, 300, 690, 170);
  s.addColorStop(0, "rgba(30,45,80,.45)"); s.addColorStop(1, "rgba(30,45,80,0)");
  ctx.fillStyle = s;
  ctx.beginPath(); ctx.ellipse(300, 690, 200, 26, 0, 0, Math.PI * 2); ctx.fill();
  // sparkles in the snow
  ctx.fillStyle = "rgba(255,255,255,.9)";
  for (let i = 0; i < 70; i++) {
    const a = R() * Math.PI * 2, r = Math.sqrt(R());
    ctx.fillRect(300 + Math.cos(a) * r * 280, 708 + Math.sin(a) * r * 44, 1.2, 1.2);
  }
}

function drawTrunk(ctx, R) {
  const g = ctx.createLinearGradient(276, 0, 324, 0);
  g.addColorStop(0, "#2e1a0e"); g.addColorStop(0.45, "#6e4325"); g.addColorStop(1, "#24140a");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(284, 560); ctx.lineTo(316, 560); ctx.lineTo(324, 698);
  ctx.quadraticCurveTo(300, 706, 276, 698); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(20,10,4,.55)"; ctx.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    const x = 282 + R() * 36, y = 600 + R() * 90;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (R() - 0.5) * 3, y + 6 + R() * 10); ctx.stroke();
  }
}

function drawFoliage(ctx, R) {
  const { TOP, BOTTOM, CX } = TREE;

  // Dark core so no gaps show through the needles.
  ctx.fillStyle = "#06200f";
  ctx.beginPath();
  ctx.moveTo(CX, TOP + 18);
  ctx.lineTo(CX + halfWidthAt(BOTTOM) * 0.8, BOTTOM - 10);
  ctx.quadraticCurveTo(CX, BOTTOM + 14, CX - halfWidthAt(BOTTOM) * 0.8, BOTTOM - 10);
  ctx.closePath(); ctx.fill();

  const TIERS = 12;
  const tiers = [];
  for (let t = 0; t < TIERS; t++) {
    const a = t / TIERS, b = (t + 1) / TIERS;
    const y0 = TOP + (BOTTOM - TOP) * Math.pow(a, 1.08);
    const y1 = TOP + (BOTTOM - TOP) * Math.pow(b, 1.08);
    tiers.push([y0, y1]);
  }

  // Bottom tier first, so each upper tier's branches hang over the one below it.
  for (let t = TIERS - 1; t >= 0; t--) {
    const [y0, y1] = tiers[t];
    const tipHalf = halfWidthAt(y1 + 10);
    const count = 14 + t * 7;
    const branches = [];
    for (let i = 0; i < count; i++) {
      const side = R() < 0.5 ? -1 : 1;
      const s = side * Math.pow(R(), 0.6);             // −1 … 1, more branches toward the edges
      const z = R();                                    // depth: 0 = back, 1 = front
      branches.push({ s, z });
    }
    branches.sort((p, q) => p.z - q.z);

    for (const pass of ["back", "front"]) {
      const buckets = new Map();
      const snow = new Path2D();
      for (const br of branches) {
        if ((pass === "back") !== (br.z < 0.45)) continue;
        drawBranch(br, y0, y1, tipHalf, t, TIERS, R, buckets, snow, pass === "front");
      }
      ctx.lineWidth = 1.15;
      for (const [L, path] of [...buckets].sort((p, q) => p[0] - q[0])) {
        ctx.strokeStyle = `hsl(${138 + (L % 3) * 4}, ${38 + (L % 5) * 3}%, ${L}%)`;
        ctx.stroke(path);
      }
      if (pass === "front") {
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = "rgba(235,244,255,.8)";
        ctx.stroke(snow);
      }
    }
  }
}

function drawBranch(br, y0, y1, tipHalf, t, TIERS, R, buckets, snow, front) {
  const { CX } = TREE;
  const ox = CX + (R() - 0.5) * 4;
  const oy = y0 + (y1 - y0) * (0.05 + R() * 0.35);
  const reach = 0.72 + R() * 0.32;
  const tx = CX + br.s * tipHalf * reach;
  // Branches pointing at the viewer look shorter and hang lower.
  const ty = y1 + 4 + (1 - Math.abs(br.s)) * 10 + R() * 8;
  const cx = ox + (tx - ox) * 0.55, cy = oy + (ty - oy) * 0.15 - 4;
  const len = Math.hypot(tx - ox, ty - oy);
  const steps = Math.max(6, Math.floor(len / 4.2));
  const yNorm = (t + 0.5) / TIERS;

  for (let k = 2; k <= steps; k++) {
    const u = k / steps, iu = 1 - u;
    const px = iu * iu * ox + 2 * iu * u * cx + u * u * tx;
    const py = iu * iu * oy + 2 * iu * u * cy + u * u * ty;
    const dx = 2 * iu * (cx - ox) + 2 * u * (tx - cx);
    const dy = 2 * iu * (cy - oy) + 2 * u * (ty - cy);
    const ang = Math.atan2(dy, dx);
    const needles = u > 0.9 ? 4 : 6;
    for (let n = 0; n < needles; n++) {
      const off = (n % 2 ? 1 : -1) * (0.55 + R() * 0.6);
      const a = ang + off + 0.25;                        // a little gravity
      const nl = (4.5 + R() * 6) * (0.6 + 0.5 * u);
      // Light from the upper left; outer tips catch more light; back branches are in shadow.
      let L = 9 + br.z * 17 + u * 7 - (br.s * 4) - yNorm * 4 + (R() - 0.5) * 7;
      L = Math.max(6, Math.min(40, Math.round(L)));
      let p = buckets.get(L);
      if (!p) buckets.set(L, (p = new Path2D()));
      p.moveTo(px, py);
      p.lineTo(px + Math.cos(a) * nl, py + Math.sin(a) * nl);
    }
    // Snow resting on top of the outer part of front branches.
    if (front && u > 0.55 && br.z > 0.7 && R() < 0.16) {
      const w = 1 + R() * 2.2;
      snow.moveTo(px - w, py - 2.2 + (R() - 0.5));
      snow.lineTo(px + w, py - 2.2 + (R() - 0.5));
    }
  }
}

function drawPresents(ctx) {
  const gifts = [
    { x: 150, y: 668, w: 62, h: 44, c: ["#b3122e", "#7a0b1e"], r: "#f5c96a" },
    { x: 205, y: 684, w: 42, h: 30, c: ["#1d5fa8", "#123d6e"], r: "#e9eef7" },
    { x: 382, y: 664, w: 56, h: 50, c: ["#1f7a4d", "#11502f"], r: "#c8324a" },
    { x: 434, y: 686, w: 38, h: 28, c: ["#f2efe6", "#c9c2b0"], r: "#b3122e" },
  ];
  for (const g of gifts) {
    const top = g.y - g.h;
    const grad = ctx.createLinearGradient(g.x, 0, g.x + g.w, 0);
    grad.addColorStop(0, g.c[0]); grad.addColorStop(1, g.c[1]);
    ctx.fillStyle = grad; ctx.fillRect(g.x, top, g.w, g.h);
    ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fillRect(g.x, top, g.w, 6);          // lid
    ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(g.x, top + 6, g.w, 2);
    ctx.fillStyle = g.r;
    ctx.fillRect(g.x + g.w / 2 - 3, top, 6, g.h);                                     // ribbon
    ctx.fillRect(g.x, top + 1, g.w, 4);
    ctx.beginPath();                                                                  // bow
    ctx.ellipse(g.x + g.w / 2 - 7, top - 4, 8, 5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(g.x + g.w / 2 + 7, top - 4, 8, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
