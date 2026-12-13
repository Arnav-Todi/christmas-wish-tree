// Polished, toy-like Christmas ornaments built in code (no model files).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const glossy = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .22, metalness: .05, clearcoat: 1, clearcoatRoughness: .08, ...o });
const gold = (o = {}) => new THREE.MeshPhysicalMaterial({ color: "#f2c45a", metalness: 1, roughness: .22, clearcoat: .6, ...o });
const matte = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .75, metalness: 0, ...o });

/** thin gold string + little hook ring on top */
function hanger(topY, len = 0.16) {
  const g = new THREE.Group();
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, len, 6), gold({ roughness: .4 }));
  str.position.y = topY + len / 2; g.add(str);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 8, 16), gold());
  ring.position.y = topY + 0.006; g.add(ring);
  return g;
}

function puffy(shape, depth, bevel, segs = 10) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel * 1.1, bevelSegments: segs, curveSegments: 32 });
  geo.center(); geo.computeVertexNormals();
  return geo;
}

export function heart() {
  const s = new THREE.Shape(), k = 0.1;
  s.moveTo(0, -1.05 * k);
  s.bezierCurveTo(-0.55 * k, -0.6 * k, -1.25 * k, -0.15 * k, -1.2 * k, 0.45 * k);
  s.bezierCurveTo(-1.15 * k, 1.05 * k, -0.35 * k, 1.2 * k, 0, 0.65 * k);
  s.bezierCurveTo(0.35 * k, 1.2 * k, 1.15 * k, 1.05 * k, 1.2 * k, 0.45 * k);
  s.bezierCurveTo(1.25 * k, -0.15 * k, 0.55 * k, -0.6 * k, 0, -1.05 * k);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(puffy(s, 0.02, 0.045, 12), glossy("#8e0a1e", { clearcoatRoughness: .05, envMapIntensity: .7 })));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.03, 16), gold());
  cap.position.y = 0.075; g.add(cap);
  g.add(hanger(0.09));
  return g;
}

export function gingerbread() {
  const k = 0.0125, s = new THREE.Shape();
  // one continuous chubby outline: head, arms, legs
  s.moveTo(0, 10.5 * k);
  s.bezierCurveTo(3.8 * k, 10.5 * k, 4.2 * k, 5.2 * k, 1.6 * k, 4.4 * k);
  s.lineTo(6 * k, 4 * k); s.bezierCurveTo(8.5 * k, 3.8 * k, 8.5 * k, 0.6 * k, 6 * k, 0.8 * k);
  s.lineTo(3.2 * k, 1 * k);
  s.lineTo(4.6 * k, -5.6 * k); s.bezierCurveTo(5 * k, -8.6 * k, 1.6 * k, -8.6 * k, 1.4 * k, -6 * k);
  s.lineTo(0, -3 * k); s.lineTo(-1.4 * k, -6 * k);
  s.bezierCurveTo(-1.6 * k, -8.6 * k, -5 * k, -8.6 * k, -4.6 * k, -5.6 * k);
  s.lineTo(-3.2 * k, 1 * k); s.lineTo(-6 * k, 0.8 * k);
  s.bezierCurveTo(-8.5 * k, 0.6 * k, -8.5 * k, 3.8 * k, -6 * k, 4 * k);
  s.lineTo(-1.6 * k, 4.4 * k);
  s.bezierCurveTo(-4.2 * k, 5.2 * k, -3.8 * k, 10.5 * k, 0, 10.5 * k);
  const g = new THREE.Group();
  const body = new THREE.Mesh(puffy(s, 0.03, 0.016, 6), new THREE.MeshPhysicalMaterial({ color: "#7a3510", roughness: .55, clearcoat: .2, sheen: .35, sheenColor: "#e07a30", envMapIntensity: .6 }));
  g.add(body);
  const icing = matte("#fffaf2", { roughness: .4 });
  const z = 0.036;
  // eyes, smile, buttons
  for (const x of [-0.016, 0.016]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 12, 10), matte("#2a1408", { roughness: .3 })); e.position.set(x, 0.068, z); g.add(e); }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0035, 8, 16, Math.PI), icing); smile.rotation.z = Math.PI; smile.position.set(0, 0.053, z); g.add(smile);
  [["#e23a4c", 0.02], ["#ffffff", -0.002]].forEach(([c, y]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 10), glossy(c)); b.position.set(0, y, z); g.add(b); });
  // icing zig-zags on wrists and ankles
  const zig = (x, y, w, rot) => {
    const pts = []; for (let i = 0; i <= 6; i++) pts.push(new THREE.Vector3((i / 6 - .5) * w, (i % 2 ? .006 : -.006), 0));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0032, 6), icing);
    m.position.set(x, y, z - 0.004); m.rotation.z = rot; g.add(m);
  };
  zig(-0.072, 0.03, 0.03, Math.PI / 2); zig(0.072, 0.03, 0.03, Math.PI / 2);
  zig(-0.042, -0.072, 0.034, -0.25); zig(0.042, -0.072, 0.034, 0.25);
  g.add(hanger(0.13));
  return g;
}

function bow(color = "#a8102a", size = 1) {
  const g = new THREE.Group(), m = glossy(color, { roughness: .35, envMapIntensity: .7 });
  for (const sx of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.038 * size, 0.016 * size, 12, 24), m);
    loop.scale.set(1.25, 0.8, 0.55); loop.position.x = sx * 0.04 * size; loop.rotation.z = sx * 0.35; g.add(loop);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.022 * size, 0.06 * size, 0.008 * size), m);
    tail.position.set(sx * 0.018 * size, -0.04 * size, 0); tail.rotation.z = sx * 0.45; g.add(tail);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.02 * size, 16, 12), m); knot.scale.set(1, 1, .8); g.add(knot);
  return g;
}

export function bell() {
  const prof = [[0, 0.1], [0.022, 0.098], [0.04, 0.085], [0.05, 0.055], [0.055, 0.01], [0.068, -0.04], [0.095, -0.075], [0.104, -0.088], [0.1, -0.095], [0, -0.095]];
  const geo = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 64, 0, Math.PI * 2);
  // fluted grooves
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x);
    const f = 1 + 0.045 * Math.cos(a * 14) * Math.min(1, Math.max(0, (0.09 - y) / 0.08));
    p.setX(i, x * f); p.setZ(i, z * f);
  }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, gold({ roughness: .18 })));
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), gold()); clapper.position.y = -0.1; g.add(clapper);
  const b = bow(); b.position.set(0, 0.11, 0.02); g.add(b);
  g.add(hanger(0.12));
  return g;
}

export function star() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.05 : 0.12;
    const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y);
  }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(puffy(s, 0.02, 0.025, 8), gold({ color: "#f5cd5c", roughness: .2 })));
  g.add(hanger(0.12));
  return g;
}

function stripeTexture(a, b, n = 8) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 32;
  const g = c.getContext("2d");
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect((i / n) * 256, 0, 256 / n + 1, 32); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function ball(color) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 48, 32), glossy(color, { metalness: .3, roughness: .12 })));
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.008, 10, 64), gold());
  band.rotation.x = Math.PI / 2; g.add(band);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.035, 20), gold());
  cap.position.y = 0.105; g.add(cap);
  g.add(hanger(0.122));
  return g;
}

export function gift(color, ribbon = "#f3d27a") {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.15, 0.17, 4, 0.02), glossy(color, { clearcoat: .5, roughness: .4 })));
  const rm = glossy(ribbon, { metalness: .5, roughness: .25 });
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.176, 0.156, 0.032), rm));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.156, 0.176), rm));
  const b = bow(ribbon, 0.8); b.position.y = 0.09; g.add(b);
  g.add(hanger(0.12));
  return g;
}

export function candyCane() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, -0.11, 0), new THREE.Vector3(0.02, 0.03, 0), new THREE.Vector3(0.015, 0.075, 0),
    new THREE.Vector3(-0.02, 0.1, 0), new THREE.Vector3(-0.055, 0.075, 0), new THREE.Vector3(-0.06, 0.045, 0),
  ]);
  const tex = stripeTexture("#fff6ee", "#b3122c", 14); tex.repeat.set(1, 1);
  const geo = new THREE.TubeGeometry(curve, 64, 0.024, 16);
  // diagonal stripes: shift u by v
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 6 + uv.getY(i) * 0.8);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: tex, roughness: .25, clearcoat: 1, envMapIntensity: .6 })));
  return g;
}

export const SHAPES = ["heart", "gingerbread", "bell", "star", "ball", "gift", "candy"];
const BALLS = ["#c8324a", "#2f6fd6", "#8e3fc4", "#1aa38f", "#e0a12a"];
export function makeOrnament(kind, i) {
  switch (kind) {
    case "heart": return heart();
    case "gingerbread": return gingerbread();
    case "bell": return bell();
    case "star": return star();
    case "gift": return gift(["#c21f35", "#1f5fbf", "#1f7a4d"][i % 3]);
    case "candy": return candyCane();
    default: return ball(BALLS[i % BALLS.length]);
  }
}
