// Cosy room backdrop drawn in code: warm walls, a big window onto the snowy night village,
// a fireplace with a flickering glow, a lantern, stockings and a wooden floor.
const cv = document.createElement("canvas");
cv.className = "room-bg";
cv.setAttribute("aria-hidden", "true");
document.body.prepend(cv);
const ctx = cv.getContext("2d");
let lastBase = null;
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

/** baseY: where the tree stands on screen (px). The floor and rug are placed to match. */
export function drawRoom(baseY) {
  if (baseY != null) lastBase = baseY;
  const dpr = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight;
  cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + "px"; cv.style.height = h + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const R = rng(99);
  const narrow = w < 700;
  const base = lastBase ?? h * 0.86;
  const floorY = Math.min(h * 0.8, base - h * (narrow ? 0.09 : 0.12));

  // Wall
  let g = ctx.createLinearGradient(0, 0, 0, floorY);
  g.addColorStop(0, "#3a1f12"); g.addColorStop(0.6, "#6b3a1d"); g.addColorStop(1, "#8a4b22");
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, floorY);
  // wallpaper stripes
  ctx.fillStyle = "rgba(255,220,170,.035)";
  for (let x = 0; x < w; x += 46) ctx.fillRect(x, 0, 18, floorY);
  // wainscot
  ctx.fillStyle = "rgba(40,18,8,.35)"; ctx.fillRect(0, floorY - h * 0.16, w, h * 0.16);
  ctx.fillStyle = "rgba(255,200,140,.12)"; ctx.fillRect(0, floorY - h * 0.16, w, 3);

  // Window
  const wy = h * (narrow ? 0.14 : 0.1);
  const ww = narrow ? w * 0.62 : Math.min(w * 0.34, 520);
  const wh = Math.max(h * 0.2, Math.min(narrow ? h * 0.36 : h * 0.5, floorY - wy - h * 0.14));
  const wx = narrow ? w * 0.19 : w * 0.1;
  const sky = ctx.createLinearGradient(0, wy, 0, wy + wh);
  sky.addColorStop(0, "#081233"); sky.addColorStop(0.7, "#1b2f66"); sky.addColorStop(1, "#2f4a86");
  ctx.fillStyle = sky; ctx.fillRect(wx, wy, ww, wh);
  ctx.save(); ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
  // aurora
  const au = ctx.createLinearGradient(wx, 0, wx + ww, 0);
  au.addColorStop(0, "rgba(60,255,170,0)"); au.addColorStop(0.5, "rgba(60,255,170,.28)"); au.addColorStop(1, "rgba(120,90,255,0)");
  ctx.fillStyle = au; ctx.beginPath(); ctx.ellipse(wx + ww * .45, wy + wh * .22, ww * .6, wh * .1, -0.15, 0, Math.PI * 2); ctx.fill();
  // stars
  ctx.fillStyle = "#fff";
  for (let i = 0; i < 90; i++) { ctx.globalAlpha = .4 + R() * .6; ctx.fillRect(wx + R() * ww, wy + R() * wh * .6, 1.3, 1.3); }
  ctx.globalAlpha = 1;
  // moon
  const mx = wx + ww * .78, my = wy + wh * .2, mr = Math.min(ww, wh) * .07;
  let mg = ctx.createRadialGradient(mx, my, mr, mx, my, mr * 5); mg.addColorStop(0, "rgba(255,244,214,.35)"); mg.addColorStop(1, "rgba(255,244,214,0)");
  ctx.fillStyle = mg; ctx.fillRect(wx, wy, ww, wh);
  ctx.fillStyle = "#f8f0d8"; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
  // hills + village
  const hill = (base, amp, seed, col) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(wx, wy + wh);
    for (let x = 0; x <= ww; x += 4) ctx.lineTo(wx + x, wy + base - amp * Math.sin(x / ww * 5 + seed));
    ctx.lineTo(wx + ww, wy + wh); ctx.fill();
  };
  hill(wh * .68, wh * .05, 1, "#2a3d72");
  hill(wh * .8, wh * .04, 3, "#b9c9e6");
  for (let i = 0; i < 9; i++) {
    const x = wx + (i + .3 + R() * .4) * ww / 9, y = wy + wh * .8 - wh * .04 * Math.sin(((x - wx) / ww) * 5 + 3) + 2;
    const hw = ww * .045, hh = ww * .035;
    ctx.fillStyle = "#26365f"; ctx.fillRect(x, y - hh, hw, hh);
    ctx.fillStyle = "#eef4ff"; ctx.beginPath(); ctx.moveTo(x - 2, y - hh); ctx.lineTo(x + hw / 2, y - hh - hw * .5); ctx.lineTo(x + hw + 2, y - hh); ctx.fill();
    ctx.shadowColor = "#ffb84d"; ctx.shadowBlur = 8; ctx.fillStyle = "#ffd27a";
    ctx.fillRect(x + hw * .3, y - hh * .65, hw * .3, hh * .32); ctx.shadowBlur = 0;
  }
  // snow on the sill
  ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.fillRect(wx, wy + wh - 6, ww, 6);
  ctx.restore();
  // frame & panes
  ctx.strokeStyle = "#2a160b"; ctx.lineWidth = 16; ctx.strokeRect(wx, wy, ww, wh);
  ctx.strokeStyle = "#5a3520"; ctx.lineWidth = 8; ctx.strokeRect(wx, wy, ww, wh);
  ctx.lineWidth = 7; ctx.strokeStyle = "#3d2213";
  ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
  // frost in the corners
  for (const [cx, cy] of [[wx, wy], [wx + ww, wy], [wx, wy + wh], [wx + ww, wy + wh]]) {
    const fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, ww * .18); fg.addColorStop(0, "rgba(230,240,255,.35)"); fg.addColorStop(1, "rgba(230,240,255,0)");
    ctx.fillStyle = fg; ctx.fillRect(wx, wy, ww, wh);
  }
  // sill
  ctx.fillStyle = "#4a2a16"; ctx.fillRect(wx - 18, wy + wh + 4, ww + 36, 14);
  // garland over the window
  ctx.strokeStyle = "#1d5a32"; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(wx - 10, wy - 4); ctx.quadraticCurveTo(wx + ww / 2, wy + 40, wx + ww + 10, wy - 4); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, x = (1 - t) * (1 - t) * (wx - 10) + 2 * t * (1 - t) * (wx + ww / 2) + t * t * (wx + ww + 10);
    const y = (1 - t) * (1 - t) * (wy - 4) + 2 * t * (1 - t) * (wy + 40) + t * t * (wy - 4);
    ctx.fillStyle = i % 2 ? "#ffcf6b" : "#ff6b81"; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(x, y + 6, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  }

  // Fireplace (right)
  if (!narrow) {
    const fx = w * .74, fw = Math.min(w * .2, 300), fh = h * .34, fy = floorY - fh;
    ctx.fillStyle = "#5b2f1a"; ctx.fillRect(fx - 20, fy - 22, fw + 40, 22);         // mantel
    ctx.fillStyle = "#7a4b33";
    for (let r = 0; r < 8; r++) for (let c2 = 0; c2 < 6; c2++) {
      ctx.fillStyle = (r + c2) % 2 ? "#7c4a32" : "#6d3f2a";
      ctx.fillRect(fx + c2 * fw / 6 + (r % 2 ? fw / 12 : 0), fy + r * fh / 8, fw / 6 - 2, fh / 8 - 2);
    }
    const ox = fx + fw * .2, ow = fw * .6, oy = fy + fh * .35, oh = fh * .65;
    ctx.fillStyle = "#140805"; ctx.beginPath(); ctx.moveTo(ox, floorY); ctx.lineTo(ox, oy + ow * .3); ctx.quadraticCurveTo(ox + ow / 2, oy - ow * .1, ox + ow, oy + ow * .3); ctx.lineTo(ox + ow, floorY); ctx.fill();
    const fire = ctx.createRadialGradient(ox + ow / 2, floorY - 10, 4, ox + ow / 2, floorY - 20, ow * .6);
    fire.addColorStop(0, "#fff3b0"); fire.addColorStop(.3, "#ffb03b"); fire.addColorStop(.7, "rgba(230,80,20,.7)"); fire.addColorStop(1, "rgba(120,20,0,0)");
    ctx.fillStyle = fire; ctx.beginPath(); ctx.ellipse(ox + ow / 2, floorY - 18, ow * .38, oh * .42, 0, 0, Math.PI * 2); ctx.fill();
    // stockings
    [["#c21f35", .18], ["#1f7a4d", .5], ["#c21f35", .82]].forEach(([col, t]) => {
      const sx = fx + fw * t - 12, sy = fy - 4;
      ctx.fillStyle = "#f4efe6"; ctx.fillRect(sx - 2, sy, 28, 12);
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(sx, sy + 12); ctx.lineTo(sx + 24, sy + 12); ctx.lineTo(sx + 24, sy + 44); ctx.quadraticCurveTo(sx + 26, sy + 60, sx + 8, sy + 58); ctx.lineTo(sx - 6, sy + 56); ctx.quadraticCurveTo(sx - 10, sy + 46, sx, sy + 42); ctx.fill();
    });
    // warm glow on the room from the fire
    const glow = ctx.createRadialGradient(ox + ow / 2, floorY, 10, ox + ow / 2, floorY, w * .5);
    glow.addColorStop(0, "rgba(255,150,60,.35)"); glow.addColorStop(1, "rgba(255,150,60,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
    // lantern on the mantel
    const lx = fx + fw * .85, ly = fy - 60;
    const lg = ctx.createRadialGradient(lx, ly + 22, 2, lx, ly + 22, 70); lg.addColorStop(0, "rgba(255,210,120,.6)"); lg.addColorStop(1, "rgba(255,210,120,0)");
    ctx.fillStyle = lg; ctx.fillRect(lx - 80, ly - 50, 160, 160);
    ctx.fillStyle = "#2a1a10"; ctx.fillRect(lx - 14, ly, 28, 38); ctx.fillStyle = "#ffd98a"; ctx.fillRect(lx - 9, ly + 5, 18, 28);
    ctx.fillStyle = "#2a1a10"; ctx.beginPath(); ctx.moveTo(lx - 17, ly); ctx.lineTo(lx, ly - 14); ctx.lineTo(lx + 17, ly); ctx.fill();
  }

  // Floor
  g = ctx.createLinearGradient(0, floorY, 0, h);
  g.addColorStop(0, "#5a3018"); g.addColorStop(1, "#2a140a");
  ctx.fillStyle = g; ctx.fillRect(0, floorY, w, h - floorY);
  ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = 1;
  for (let i = 1; i < 8; i++) { const y = floorY + (h - floorY) * Math.pow(i / 8, 1.4); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  // rug under the tree
  const rugY = Math.min(h - 20, base + h * 0.01), rugRX = Math.min(w * .45, Math.max(w * .3, 340)), rugRY = Math.max(30, Math.min((h - floorY) * .32, 90));
  const rug = ctx.createRadialGradient(w / 2, rugY, 10, w / 2, rugY, rugRX * 1.05);
  rug.addColorStop(0, "#8e1b2c"); rug.addColorStop(.85, "#6e1020"); rug.addColorStop(.86, "#d9b45a"); rug.addColorStop(.9, "#6e1020"); rug.addColorStop(1, "rgba(110,16,32,0)");
  ctx.fillStyle = rug; ctx.beginPath(); ctx.ellipse(w / 2, rugY, rugRX, rugRY, 0, 0, Math.PI * 2); ctx.fill();

  // vignette
  const v = ctx.createRadialGradient(w / 2, h * .45, Math.min(w, h) * .3, w / 2, h * .5, Math.max(w, h) * .8);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.55)");
  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
}
drawRoom();
let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => drawRoom(), 120); });
