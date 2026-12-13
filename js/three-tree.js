// The 3D wish tree: thousands of glittering green specks in drooping layers,
// a glowing star, gold dust, and a hand-made ornament with a name for every wish.
// Drag to spin; tap an ornament and the tree turns it to the front.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { makeOrnament, SHAPES, star as starOrnament, gift as giftOrnament } from "./ornaments.js";

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
function hash(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

function glowTexture(inner = "rgba(255,255,255,1)", mid = "rgba(255,255,255,.35)") {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, inner); gr.addColorStop(0.25, mid); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function labelSprite(text, { color = "#ffffff" } = {}) {
  const c = document.createElement("canvas"), g = c.getContext("2d");
  const fs = 76, font = `600 ${fs}px Fredoka, Nunito, system-ui, sans-serif`;
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 48; c.width = w; c.height = fs + 44;
  g.font = font; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineJoin = "round"; g.lineWidth = 12; g.strokeStyle = "rgba(40,10,10,.55)";
  g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 10; g.shadowOffsetY = 3;
  g.strokeText(text, w / 2, c.height / 2 + 3);
  g.shadowBlur = 0; g.shadowOffsetY = 0;
  g.fillStyle = color; g.fillText(text, w / 2, c.height / 2 + 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  const h = 0.2; s.scale.set(h * (w / c.height), h, 1); s.renderOrder = 10;
  return s;
}

export function webglAvailable() {
  try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
  catch { return false; }
}

/**
 * items: [{ id, name, is_mine, wish }]
 * opts:  { xmas, onPick(item), onBaseY(px), onReady }
 */
export function createTree(container, items, opts = {}) {
  const small = innerWidth < 700 || (navigator.hardwareConcurrency || 8) <= 4;
  const particleScale = small ? 0.55 : 1;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(small ? 1.5 : 2, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  scene.add(new THREE.AmbientLight("#ffe9d0", 0.35));
  const key = new THREE.PointLight("#ffd9a0", 10, 20); key.position.set(2.5, 4, 4); scene.add(key);
  const fill = new THREE.PointLight("#9fc4ff", 6, 20); fill.position.set(-3, 2, 3); scene.add(fill);

  const tree = new THREE.Group(); scene.add(tree);
  const R = rng(20261225);

  // ── Needles ──
  const TIERS = 7, H = 4.4, BASE = 1.6;
  const N = Math.round(85000 * particleScale);
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), rnd = new Float32Array(N);
  const c = new THREE.Color();
  const tiers = [];
  for (let k = 0; k < TIERS; k++) {
    const top = H - 0.05 - k * 0.52, bot = top - (k === 0 ? 1.0 : 1.15);
    const rMax = BASE * Math.pow(Math.max(0.12, (H - bot) / H), 0.78);
    tiers.push({ top, bot, rMax, w: rMax * rMax });
  }
  const wsum = tiers.reduce((a, t) => a + t.w, 0);
  for (let i = 0; i < N; i++) {
    let pick = R() * wsum, k = 0;
    while (pick > tiers[k].w && k < TIERS - 1) { pick -= tiers[k].w; k++; }
    const { top, bot, rMax } = tiers[k];
    let f = Math.pow(R(), 0.75);
    let shell = R() < 0.82 ? 0.9 + R() * 0.12 : 0.3 + R() * 0.6;
    let y = top - f * (top - bot);
    if (R() < 0.12) { f = 0.92 + R() * 0.1; shell = 0.55 + R() * 0.5; y = bot + (R() - 0.5) * 0.08; }
    const rr = rMax * f * shell, a = R() * Math.PI * 2;
    y -= (rr / rMax) * 0.03;
    const stray = R() < 0.03 ? 1 + R() * 0.12 : 1;
    pos[i * 3] = Math.cos(a) * rr * stray; pos[i * 3 + 1] = Math.max(0.42, y + (R() - .5) * 0.05); pos[i * 3 + 2] = Math.sin(a) * rr * stray;
    const edge = rr / rMax;
    if (R() < 0.025) c.setHSL(0.24 + R() * 0.06, 0.9, 0.7);
    else c.setHSL(0.35 + R() * 0.04, 0.75 + R() * 0.2, 0.12 + edge * 0.24 + R() * 0.14);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    rnd[i] = R();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("rnd", new THREE.BufferAttribute(rnd, 1));
  const needleMat = new THREE.ShaderMaterial({
    uniforms: { uSize: { value: small ? 0.032 : 0.027 }, uScale: { value: 400 }, uTime: { value: 0 }, uLight: { value: new THREE.Vector3(-0.75, 0.35, 0.55).normalize() } },
    vertexShader: `
      attribute vec3 color; attribute float rnd;
      uniform float uSize, uScale, uTime; uniform vec3 uLight;
      varying vec3 vColor; varying float vTw;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vec3 n = normalize(vec3(world.x, 0.35, world.z) + 1e-4);
        float light = 0.6 + 0.8 * max(0.0, dot(n, uLight));
        float front = smoothstep(-1.2, 1.0, world.z);
        vColor = color * light * mix(0.45, 1.0, front);
        vTw = 0.75 + 0.25 * sin(uTime * (1.5 + rnd * 3.0) + rnd * 40.0);
        vec4 mv = viewMatrix * world;
        gl_PointSize = uSize * (0.7 + rnd * 0.6) * uScale / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vTw;
      void main() {
        vec2 d = gl_PointCoord - 0.5; float r = length(d);
        if (r > 0.5) discard;
        float a = smoothstep(0.5, 0.3, r);
        gl_FragColor = vec4(vColor * vTw * (1.0 + 0.4 * (1.0 - r * 2.0)), a);
      }`,
    transparent: true, depthWrite: true,
  });
  tree.add(new THREE.Points(geo, needleMat));
  const core = new THREE.Mesh(new THREE.ConeGeometry(BASE * 0.6, H - 0.5, 28), new THREE.MeshBasicMaterial({ color: "#083a14" }));
  core.position.y = (H - 0.5) / 2 + 0.42; tree.add(core);

  const haze = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(120,255,140,.55)", "rgba(60,200,90,.18)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55 }));
  haze.scale.set(6.5, 6.5, 1); haze.position.set(0, 2.3, -1.6); scene.add(haze);

  // ── Gold dust from the star ──
  const D = small ? 260 : 500, dp = new Float32Array(D * 3), dseed = new Float32Array(D);
  for (let i = 0; i < D; i++) dseed[i] = R();
  const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  scene.add(new THREE.Points(dgeo, new THREE.PointsMaterial({ size: 0.05, color: "#ffd98a", map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  function updateDust(t) {
    for (let i = 0; i < D; i++) {
      const s0 = dseed[i], life = ((t / 9000 + s0) % 1), spread = 0.15 + life * 0.9;
      dp[i * 3] = 0.12 + Math.sin(s0 * 50 + t / 1500) * spread * 0.5 + life * 0.6;
      dp[i * 3 + 1] = H + 0.1 - life * 2.6;
      dp[i * 3 + 2] = Math.cos(s0 * 70) * spread * 0.6 + 0.4;
    }
    dgeo.attributes.position.needsUpdate = true;
  }

  // ── Christmas Day: coloured fairy lights ──
  let lightsMat = null;
  if (opts.xmas) {
    const L = 260, lp = new Float32Array(L * 3), lc = new Float32Array(L * 3);
    const cols = ["#ffd27a", "#ff5b78", "#6fd0ff", "#b98cff", "#7dffb0"].map((h) => new THREE.Color(h));
    for (let i = 0; i < L; i++) {
      const t0 = tiers[Math.floor(R() * TIERS)], f = 0.35 + R() * 0.65, a = R() * Math.PI * 2, rr = t0.rMax * f * 1.05 + 0.03;
      lp[i * 3] = Math.cos(a) * rr; lp[i * 3 + 1] = t0.top - f * (t0.top - t0.bot); lp[i * 3 + 2] = Math.sin(a) * rr;
      const cc = cols[i % cols.length]; lc[i * 3] = cc.r; lc[i * 3 + 1] = cc.g; lc[i * 3 + 2] = cc.b;
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.BufferAttribute(lp, 3)); lg.setAttribute("color", new THREE.BufferAttribute(lc, 3));
    lightsMat = new THREE.PointsMaterial({ size: 0.55, map: glowTexture("rgba(255,255,255,1)", "rgba(255,255,255,.55)"), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    tree.add(new THREE.Points(lg, lightsMat));
  }

  // ── Star, trunk, presents ──
  const topStar = starOrnament(); topStar.scale.setScalar(1.7); topStar.position.y = H + 0.12;
  topStar.traverse((m) => { if (m.isMesh && m.geometry.type === "ExtrudeGeometry") { m.material = m.material.clone(); m.material.color.set("#f6dc8a"); m.material.emissive = new THREE.Color("#8a6410"); m.material.emissiveIntensity = .8; } });
  topStar.children.filter((ch) => !ch.isMesh).forEach((ch) => topStar.remove(ch));      // no hanger on the topper
  tree.add(topStar);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(255,240,190,1)", "rgba(255,210,120,.45)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.set(opts.xmas ? 2 : 1.4, opts.xmas ? 2 : 1.4, 1); halo.position.y = H + 0.12; tree.add(halo);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.5, 16), new THREE.MeshStandardMaterial({ color: "#5a351c", roughness: .9 }));
  trunk.position.y = 0.2; tree.add(trunk);
  [[-0.75, 0.6, "#c21f35"], [0.65, 0.75, "#1f7a4d"], [0.15, 1.0, "#1f5fbf"], [-0.35, 1.05, "#efe6d2"]].forEach(([x, z, col2], i) => {
    const g = giftOrnament(col2, i === 3 ? "#c21f35" : "#f3d27a");
    g.children.filter((ch) => !ch.isMesh && ch.children.length === 2).forEach((ch) => g.remove(ch)); // drop hanger
    g.scale.setScalar(1.9 + (i % 2) * 0.6); g.position.set(x, 0.14 + (i % 2) * 0.05, z); g.rotation.y = i * 0.7; scene.add(g);
  });

  // ── Ornament slots: rings that follow the layers, spaced so nothing overlaps ──
  const radiusAt = (y) => {
    let best = 0.2;
    for (const t of tiers) if (y <= t.top && y >= t.bot - 0.05) best = Math.max(best, t.rMax * Math.min(1, (t.top - y) / (t.top - t.bot)));
    return best * 0.97 + 0.09;
  };
  function buildSlots(spacing, rowGap) {
    const out = [];
    for (let row = 0, y = 1.0; y < H - 0.7; row++, y += rowGap) {
      const r = radiusAt(y), count = Math.max(3, Math.floor((Math.PI * 2 * r) / spacing));
      for (let j = 0; j < count; j++) out.push({ y, a: ((j + (row % 2) * 0.5) / count) * Math.PI * 2 + Math.PI / 2 });
    }
    return out;
  }
  let k = 1, slots = buildSlots(0.62, 0.44);
  while (slots.length < items.length && k > 0.4) { k *= 0.9; slots = buildSlots(0.62 * k, 0.44 * k); }
  const order = [], step = (() => { let s = Math.max(1, Math.round(slots.length * 0.382)); const gcd = (a, b) => (b ? gcd(b, a % b) : a); while (gcd(s, slots.length) !== 1) s++; return s; })();
  for (let i = 0, j = 0; i < slots.length; i++, j = (j + step) % slots.length) order.push(slots[j]);
  const ornScale = 1.55 * Math.max(0.6, k) * (innerWidth < 700 ? 1.2 : 1);

  const ornaments = [];
  items.forEach((item, i) => {
    const slot = order[i % order.length];
    const kind = SHAPES[hash(item.id) % SHAPES.length];
    const body = makeOrnament(kind, hash(item.id + "c"));
    const r = radiusAt(slot.y);
    const holder = new THREE.Group();
    holder.position.set(Math.cos(slot.a) * r, slot.y + ((hash(item.id) % 7) - 3) * 0.012, Math.sin(slot.a) * r);
    body.scale.setScalar(ornScale); holder.add(body);
    let glow = null;
    if (item.is_mine) {
      glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(255,230,150,.9)", "rgba(255,200,90,.35)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      glow.scale.set(0.75 * Math.max(0.6, k), 0.75 * Math.max(0.6, k), 1); glow.position.z = -0.05; holder.add(glow);
    }
    const short = item.name.length > 12 ? item.name.slice(0, 11) + "…" : item.name;
    const label = labelSprite(item.is_mine ? "You" : short, { color: item.is_mine ? "#ffe39a" : "#ffffff" });
    label.scale.multiplyScalar(Math.max(0.7, k)); label.position.set(0, 0.01, 0.2); holder.add(label);
    holder.userData.item = item;
    body.traverse((m) => { if (m.isMesh) m.userData.holder = holder; });
    tree.add(holder);
    ornaments.push({ item, holder, body, label, glow, slotAngle: slot.a, pop: 1 });
  });

  // ── Camera framing ──
  const baseVec = new THREE.Vector3();
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h); camera.aspect = w / h;
    needleMat.uniforms.uScale.value = (h * renderer.getPixelRatio()) / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = camera.aspect < 0.9 ? 8.6 * Math.min(2.1, 0.8 / camera.aspect) : 9.6;
    const lookY = camera.aspect < 0.9 ? 2.45 : 2.75;
    camera.position.set(0, 2.1, dist); camera.lookAt(0, lookY, 0);
    camera.updateProjectionMatrix();
    baseVec.set(0, 0.1, 0.4).project(camera);
    opts.onBaseY?.(((1 - baseVec.y) / 2) * h);
  }
  resize(); addEventListener("resize", resize);

  // ── Spinning: auto-turn, drag with momentum, animated focus ──
  let angle = 0, vel = 0, dragging = false, lastX = 0, downX = 0, downY = 0, downT = 0, idleUntil = 0;
  let tween = null;
  const AUTO = reduceMotion ? 0 : 0.0022;
  const el = renderer.domElement;
  el.style.touchAction = "none";
  el.addEventListener("pointerdown", (e) => {
    dragging = true; lastX = downX = e.clientX; downY = e.clientY; downT = performance.now(); vel = 0; tween = null;
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener("pointermove", (e) => {
    if (dragging) {
      const dx = e.clientX - lastX; lastX = e.clientX;
      angle += dx * 0.008; vel = dx * 0.008; idleUntil = performance.now() + 2500;
    } else if (e.pointerType === "mouse") {
      el.style.cursor = pickAt(e.clientX, e.clientY) ? "pointer" : "grab";
    }
  });
  const end = (e) => {
    if (!dragging) return;
    dragging = false;
    const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (moved < 8 && performance.now() - downT < 500) {
      const o = pickAt(e.clientX, e.clientY);
      if (o) focus(o.item.id).then(() => opts.onPick?.(o.item));
    }
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", () => { dragging = false; });

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pickAt(x, y) {
    const rect = el.getBoundingClientRect();
    ndc.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const targets = ornaments.filter((o) => o.body.visible).flatMap((o) => [o.body, o.label]);
    const hit = ray.intersectObjects(targets, true)[0];
    if (!hit) return null;
    let n = hit.object; while (n && !n.userData.item && n.parent) n = n.parent;
    return ornaments.find((o) => o.holder === n) || null;
  }

  function nearestAngle(target) { // pick the equivalent angle closest to where we are
    return target + Math.round((angle - target) / (Math.PI * 2)) * Math.PI * 2;
  }
  function focus(id, ms = 900) {
    const o = ornaments.find((x) => x.item.id === id);
    if (!o) return Promise.resolve();
    const to = nearestAngle(o.slotAngle - Math.PI / 2), from = angle;
    vel = 0; idleUntil = performance.now() + ms + 4000;
    return new Promise((res) => { tween = { from, to, t0: performance.now(), ms, res }; if (reduceMotion) { angle = to; tween = null; res(); } });
  }

  // ── The "your wish lands on the tree" moment ──
  const fx = new THREE.Group(); scene.add(fx);
  const sparkTex = glowTexture("rgba(255,250,220,1)", "rgba(255,210,120,.5)");
  function land(id) {
    const o = ornaments.find((x) => x.item.id === id);
    if (!o) return Promise.resolve();
    o.pop = 0;
    return focus(id, 700).then(() => new Promise((res) => {
      const target = new THREE.Vector3(); o.holder.getWorldPosition(target);
      const start = new THREE.Vector3(0.2, -0.6, 4.5), ctrl = new THREE.Vector3(target.x > 0 ? -2.2 : 2.2, 3.4, 3);
      const flyer = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
      flyer.scale.set(0.55, 0.55, 1); fx.add(flyer);
      const t0 = performance.now(), dur = 1800; let lastTrail = 0;
      const trails = [];
      function step(now) {
        const t = Math.min(1, (now - t0) / dur), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, u = 1 - e;
        flyer.position.set(
          u * u * start.x + 2 * u * e * ctrl.x + e * e * target.x,
          u * u * start.y + 2 * u * e * ctrl.y + e * e * target.y,
          u * u * start.z + 2 * u * e * ctrl.z + e * e * target.z);
        const sc = 0.55 - t * 0.25; flyer.scale.set(sc, sc, 1);
        if (now - lastTrail > 20) {
          lastTrail = now;
          const tr = new THREE.Sprite(flyer.material.clone()); tr.position.copy(flyer.position); tr.scale.setScalar(0.18 + Math.random() * 0.12);
          tr.userData.born = now; fx.add(tr); trails.push(tr);
        }
        for (const tr of trails) { const age = (now - tr.userData.born) / 700; tr.material.opacity = Math.max(0, 1 - age); }
        if (t < 1) return requestAnimationFrame(step);
        fx.remove(flyer);
        setTimeout(() => trails.forEach((tr) => fx.remove(tr)), 800);
        // burst
        const n = 22, bp = new Float32Array(n * 3), dirs = [];
        for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; dirs.push([Math.cos(a), Math.sin(a), (Math.random() - .5) * .6]); }
        const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.BufferAttribute(bp, 3));
        const bm = new THREE.PointsMaterial({ size: 0.09, map: sparkTex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
        const burst = new THREE.Points(bg, bm); fx.add(burst);
        const b0 = performance.now();
        (function boom(nw) {
          const p = Math.min(1, (nw - b0) / 900);
          for (let i = 0; i < n; i++) { const d = 0.15 + p * 0.45; bp[i * 3] = target.x + dirs[i][0] * d; bp[i * 3 + 1] = target.y + dirs[i][1] * d; bp[i * 3 + 2] = target.z + dirs[i][2] * d; }
          bg.attributes.position.needsUpdate = true; bm.opacity = 1 - p;
          if (p < 1) requestAnimationFrame(boom); else fx.remove(burst);
        })(b0);
        const p0 = performance.now();
        (function pop(nw) {
          const p = Math.min(1, (nw - p0) / 600);
          o.pop = 1 + 2.70158 * Math.pow(p - 1, 3) + 1.70158 * Math.pow(p - 1, 2);   // ease-out-back
          if (p < 1) requestAnimationFrame(pop); else { o.pop = 1; res(); }
        })(p0);
      }
      requestAnimationFrame(step);
    }));
  }

  // ── Render loop ──
  const wp = new THREE.Vector3();
  function frame(t) {
    const now = performance.now();
    if (tween) {
      const p = Math.min(1, (now - tween.t0) / tween.ms), e = 1 - Math.pow(1 - p, 3);
      angle = tween.from + (tween.to - tween.from) * e;
      if (p >= 1) { const r = tween.res; tween = null; r(); }
    } else if (!dragging) {
      if (Math.abs(vel) > 0.0001) { angle += vel; vel *= 0.94; }
      else if (now > idleUntil) angle += AUTO;
    }
    tree.rotation.y = angle;
    needleMat.uniforms.uTime.value = t / 1000;
    if (lightsMat) lightsMat.opacity = 0.75 + 0.25 * Math.sin(t / 300);
    if (!reduceMotion) updateDust(t);
    for (const o of ornaments) {
      o.holder.getWorldPosition(wp);
      const facing = wp.z / (Math.hypot(wp.x, wp.z) || 1);
      const vis = Math.max(0, Math.min(1, (facing - 0.05) / 0.45));
      o.holder.rotation.y = -angle;
      o.body.visible = vis > 0.02 && o.pop > 0.01;
      o.body.scale.setScalar(ornScale * (0.6 + 0.4 * vis) * Math.max(0, o.pop));
      o.label.material.opacity = vis * Math.min(1, Math.max(0, o.pop));
      if (o.glow) { o.glow.material.opacity = vis * (0.6 + 0.4 * Math.sin(t / 400)) * Math.max(0, o.pop); }
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return { focus, land, ornaments, canvas: el };
}
