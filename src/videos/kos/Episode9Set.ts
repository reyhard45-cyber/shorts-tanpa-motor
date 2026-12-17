// "Kos Bu Endang" Ep 9 "Seratus Gelas, Nol Rupiah": the gang in front of the kos on contest day (three stalls, the
// score board, bunting, the arch at the end of the gang), the night warung of the last scene, and the hand props.
// Everything is built in local coordinates; Episode9.tsx places the groups in the world.
import * as THREE from "three";
import { ArmPose, cyl, mesh, rbox, sphere, stripes, toon } from "../warga/rig";
import { qrBits } from "./Episode9Time";

const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number) =>
  mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);

const TEX = new Map<string, THREE.CanvasTexture>();
/** a canvas texture with the proportions of the sign it goes on (clothTex is always square) */
export const signTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
  if (TEX.has(key)) return TEX.get(key)!;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  TEX.set(key, t);
  return t;
};
export const flat = (w: number, h: number, map: THREE.Texture, key: string) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon("#ffffff", { map, key }));
  m.castShadow = false; m.receiveShadow = false;
  return m;
};
const text = (g: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "center", rot = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = color; g.font = `bold ${Math.round(size)}px sans-serif`; g.textAlign = align; g.textBaseline = "middle";
  g.fillText(t, 0, 0); g.restore();
};
const lerp1 = (a: number, b: number, t: number) => a + (b - a) * t;
const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => {
  const d = b.clone().sub(a);
  const o = mesh(cyl(r, r, 1, 6), m);
  o.scale.y = d.length();
  o.position.copy(a).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  o.castShadow = false;
  return o;
};

// ---------- small things ----------
const drawQr = (g: CanvasRenderingContext2D, seed: number, x: number, y: number, size: number, ink = "#16181f") => {
  const bits = qrBits(seed);
  const n = bits.length, u = size / (n + 2);
  g.fillStyle = "#ffffff"; g.fillRect(x, y, size, size);
  g.fillStyle = ink;
  bits.forEach((row, r) => row.forEach((on, c) => { if (on) g.fillRect(x + (c + 1) * u, y + (r + 1) * u, u + 0.6, u + 0.6); }));
};
/** the little acrylic stand with the payment code. `sticker`: a second code stuck over the first, a corner already lifting */
export const mkStandee = (key: string, name: string, seed: number, sticker?: number) => {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.22, 0.025, 0.12, 0.01), toon("#c9ccd1"), 0, 0.012, 0));
  const board = new THREE.Group(); board.position.set(0, 0.02, 0); board.rotation.x = -0.2;
  board.add(mesh(rbox(0.27, 0.38, 0.016, 0.006), toon("#f6f4ee"), 0, 0.19, 0));
  const face = flat(0.25, 0.36, signTex(`ep9-standee-${key}`, 300, 432, (c, w, h) => {
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#d9382e"; c.fillRect(0, 0, w, 70);
    text(c, "QRIS", w / 2, 38, 46, "#ffffff");
    text(c, name, w / 2, 100, 26, "#23252f");
    drawQr(c, seed, 40, 130, 220);
    if (sticker !== undefined) {
      c.save(); c.translate(w / 2, 240); c.rotate(0.05); c.translate(-116, -116);
      c.shadowColor = "rgba(0,0,0,0.35)"; c.shadowBlur = 8; c.fillStyle = "#fff"; c.fillRect(0, 0, 232, 232); c.shadowBlur = 0;
      drawQr(c, sticker, 0, 0, 232);
      // the lifted corner
      c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(232, 0); c.lineTo(232, 46); c.lineTo(186, 0); c.closePath(); c.fill();
      c.fillStyle = "#cfd3dc"; c.beginPath(); c.moveTo(186, 0); c.lineTo(232, 46); c.lineTo(186, 46); c.closePath(); c.fill();
      c.restore();
    }
    text(c, "scan di sini", w / 2, 392, 26, "#7c8194");
  }), `ep9-standee-${key}`);
  face.position.set(0, 0.19, 0.0085);
  board.add(face);
  g.add(board);
  return g;
};
const mkCupStack = (n: number, lean = 0) => {
  const g = new THREE.Group();
  const a = toon("#fbf7ef", { transparent: true, opacity: 0.86, key: "ep9-cup-a" }), b = toon("#e6dccb", { transparent: true, opacity: 0.86, key: "ep9-cup-b" });
  for (let i = 0; i < n; i++) {
    const c = mesh(cyl(0.085, 0.06, 0.2, 16), i % 2 ? a : b, lean * i * 0.004, 0.1 + i * 0.043, 0);
    c.castShadow = i === n - 1;
    g.add(c);
  }
  return g;
};
const mkTrophy = (s: number) => {
  const g = new THREE.Group();
  const gold = toon("#f2c230"), dark = toon("#c9951e");
  g.add(mesh(rbox(0.16, 0.06, 0.16, 0.01), toon("#5b3a26"), 0, 0.03, 0));
  g.add(mesh(cyl(0.022, 0.04, 0.14, 12), dark, 0, 0.13, 0));
  g.add(mesh(cyl(0.1, 0.035, 0.16, 18), gold, 0, 0.28, 0));
  for (const x of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 14), dark); h.position.set(x * 0.115, 0.28, 0); h.castShadow = true; g.add(h); }
  g.scale.setScalar(s);
  return g;
};
const mkBobaCup = () => {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.075, 0.055, 0.2, 14), toon("#c99363"), 0, 0.1, 0));
  g.add(mesh(cyl(0.078, 0.078, 0.014, 14), toon("#f6f4ee"), 0, 0.207, 0));
  const st = mesh(cyl(0.012, 0.012, 0.16, 6), toon("#e94b4b"), 0.02, 0.28, 0); st.rotation.z = -0.15; g.add(st);
  return g;
};
export const mkPiggy = () => {
  const g = new THREE.Group();
  const pink = toon("#f29bb5"), dark = toon("#d9799a");
  const body = mesh(sphere(0.19), pink, 0, 0.21, 0); body.scale.set(1.25, 1, 1.05); g.add(body);
  const snout = mesh(cyl(0.065, 0.065, 0.07, 16), dark, 0.25, 0.21, 0); snout.rotation.z = Math.PI / 2; g.add(snout);
  for (const z of [-0.08, 0.08]) { const ear = mesh(sphere(0.05), dark, 0.13, 0.39, z); ear.scale.set(0.7, 1.2, 0.8); g.add(ear); }
  for (const x of [-0.11, 0.11]) for (const z of [-0.09, 0.09]) g.add(mesh(cyl(0.035, 0.035, 0.07, 10), dark, x, 0.035, z));
  g.add(mesh(sphere(0.016), toon("#2b2233"), 0.2, 0.28, 0.08));
  g.add(mesh(rbox(0.1, 0.012, 0.025, 0.005), toon("#3a2333"), -0.02, 0.402, 0));
  const tag = flat(0.24, 0.11, signTex("ep9-kedai", 240, 110, (c, w, h) => {
    c.fillStyle = "#fffdf6"; c.fillRect(0, 0, w, h); c.strokeStyle = "#e57aa0"; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
    text(c, "KEDAI", w / 2, h / 2 + 3, 60, "#3a2333");
  }), "ep9-kedai");
  tag.position.set(-0.02, 0.2, 0.202); g.add(tag);
  return g;
};
/** a phone that rides on a forearm; `upright` turns it back to the body's frame whatever the arm does.
 *  `out`: the lit screen faces away from its owner (someone showing their screen) */
export const mkPhone = (caseColor: string, out = false, screen = "#a8ecd0") => {
  const c = toon(caseColor), lit = toon(screen);
  const slot = new THREE.Group(); slot.position.set(0, -0.3, 0.05); slot.scale.setScalar(1.35);
  const ph = mesh(rbox(0.18, 0.34, 0.03, 0.03), out ? [c, c, c, c, lit, c] : [c, c, c, c, c, lit], 0, 0.1, 0.07);
  ph.rotation.x = out ? 0.1 : -0.15; slot.add(ph);
  if (!out) slot.add(mesh(rbox(0.05, 0.05, 0.012, 0.01), toon("#25222b"), -0.045, 0.2, 0.088));
  return slot;
};
export const upright = (slot: THREE.Object3D, arm: ArmPose | undefined) => {
  const a = arm ?? {};
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-(a.swing ?? 0), 0, 0.12 + (a.raise ?? 0)));
  slot.quaternion.copy(q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-(a.bend ?? 0), 0, 0))).invert());
};
export const buildUang = () => {
  const g = new THREE.Group();
  ["#e0667c", "#d9586f", "#e8748a", "#5b8fd6"].forEach((c, i) => {
    const b = mesh(rbox(0.3, 0.008, 0.14, 0.003), toon(c), 0, i * 0.01, 0);
    b.rotation.y = (i - 1.5) * 0.16; b.castShadow = false; g.add(b);
  });
  g.rotation.x = 0.9;
  return g;
};
export const buildAmplop = () => {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.56, 0.32, 0.02, 0.008), toon("#f3e6c8"), 0, 0, 0));
  const f = flat(0.54, 0.3, signTex("ep9-amplop", 540, 300, (c, w, h) => {
    c.fillStyle = "#f6ebd2"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#d9382e"; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20);
    text(c, "JUARA 1", w / 2, 88, 62, "#d9382e");
    text(c, "Rp1.500.000", w / 2, 190, 82, "#23252f");
  }), "ep9-amplop");
  f.position.z = 0.011; g.add(f);
  return g;
};
/** the kos board, as Ep 8 left it */
export const kosBoardTex = () => signTex("ep9-papan-kos", 512, 512, (g, s) => {
  g.fillStyle = "#2f4a3c"; g.fillRect(0, 0, s, s);
  g.strokeStyle = "#8a5a3a"; g.lineWidth = s * 0.03; g.strokeRect(0, 0, s, s);
  text(g, "APRI", s / 2, s * 0.26, s * 0.2, "#fffdf6");
  text(g, "BUKAN", s / 2, s * 0.5, s * 0.15, "#9be8b0");
  text(g, "MALING", s / 2, s * 0.67, s * 0.15, "#9be8b0");
  text(g, "masih nunggak 3 bulan", s / 2, s * 0.87, s * 0.072, "#ffd85c");
});

// ---------- the score board ----------
const SKOR: [string, string][][] = [
  [["BANG DODI", "1.320.000"], ["REZA", "690.000"], ["DINA & APRI", "0"]],
  [["BANG DODI", "1.320.000"], ["REZA", "690.000"], ["DINA & APRI", "0"]],
  [["BANG DODI", "1.320.000"], ["REZA", "690.000"], ["DINA & APRI", "0"]],
  [["DINA & APRI", "1.000.000"], ["REZA", "690.000"], ["BANG DODI", "—"]],
  [["BANG DODI", ""], ["REZA", ""], ["DINA & APRI", ""]],
];
/** 0 as announced, 1 Dina & Apri struck out, 2 Dodi struck out as well, 3 the corrected ranking, 4 this morning (no numbers yet) */
const skorTex = (state: number) => signTex(`ep9-skor-${state}`, 768, 768, (g, s) => {
  g.fillStyle = "#fffdf6"; g.fillRect(0, 0, s, s);
  g.fillStyle = "#2f4a3c"; g.fillRect(0, 0, s, 190);
  text(g, "PAPAN SKOR", s / 2, 78, 96, "#fffdf6");
  text(g, "uang masuk hari ini (Rp)", s / 2, 152, 44, "#ffd85c");
  const strike = (y: number, word: string) => {
    g.strokeStyle = "#e5283c"; g.lineWidth = 16; g.lineCap = "round";
    g.beginPath(); g.moveTo(34, y + 12); g.lineTo(s - 34, y - 14); g.stroke();
    g.save(); g.translate(s - 150, y - 58); g.rotate(-0.12);
    g.fillStyle = "#e5283c"; g.fillRect(-112, -32, 224, 64); text(g, word, 0, 3, 46, "#ffffff"); g.restore();
  };
  SKOR[state].forEach(([name, amount], i) => {
    const y = 290 + i * 172;
    const out = state === 3 && i === 2;
    const win = state === 3 && i === 0;
    g.fillStyle = win ? "#e3f6e6" : i % 2 ? "#f3ecdc" : "#fbf5e8"; g.fillRect(20, y - 72, s - 40, 150);
    text(g, name, 46, y - 26, 58, out ? "#9aa0b2" : "#23252f", "left");
    text(g, amount, s - 46, y + 34, amount === "0" ? 84 : 70, out ? "#9aa0b2" : win ? "#1f8a4c" : amount === "0" ? "#e5283c" : "#23252f", "right");
    if (win) text(g, "★ JUARA", 46, y + 36, 46, "#1f8a4c", "left");
    if (out) text(g, "dicoret: curang", 46, y + 36, 40, "#e5283c", "left");
    if (state >= 1 && state <= 2 && i === 2) strike(y, "CORET");
    if (state === 2 && i === 0) strike(y, "CURANG");
  });
  g.strokeStyle = "#8a5a3a"; g.lineWidth = 18; g.strokeRect(0, 0, s, s);
});

// ---------- a stall ----------
type StallOpt = { key: string; name: string; item: string; price: string; cloth: string; ink: string; awn: [string, string] };
export const buildStall = (o: StallOpt) => {
  const g = new THREE.Group();
  const wood = toon("#b98352"), leg = toon("#7a5230"), bamboo = toon("#d9b56a");
  g.add(mesh(rbox(2.3, 0.07, 0.85, 0.02), wood, 0, 0.82, 0));
  for (const x of [-1.05, 1.05]) for (const z of [-0.34, 0.34]) g.add(box(0.07, 0.8, 0.07, leg, x, 0.4, z));
  // the cloth on the front says what is sold and for how much
  const front = flat(2.3, 0.74, signTex(`ep9-kain-${o.key}`, 1024, 330, (c, w, h) => {
    c.fillStyle = o.cloth; c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(255,255,255,0.16)"; for (let i = 0; i < 12; i++) c.fillRect(i * 90 - 10, 0, 34, h);
    let size = 104;
    c.font = `bold ${size}px sans-serif`;
    while (c.measureText(o.item).width > w - 540 && size > 40) { size -= 4; c.font = `bold ${size}px sans-serif`; }
    text(c, o.item, 36, h / 2 + 4, size, o.ink, "left");
    c.fillStyle = "#fffdf6"; c.beginPath(); c.roundRect(w - 460, 60, 426, 210, 40); c.fill();
    let ps = 108;
    c.font = `bold ${ps}px sans-serif`;
    while (c.measureText(o.price).width > 370 && ps > 40) { ps -= 4; c.font = `bold ${ps}px sans-serif`; }
    text(c, o.price, w - 247, h / 2 + 6, ps, "#d9382e");
  }), `ep9-kain-${o.key}`);
  front.position.set(0, 0.45, 0.431);
  g.add(front);
  for (const x of [-1.151, 1.151]) { const s = box(0.02, 0.74, 0.86, toon(o.cloth), x, 0.45, 0); s.castShadow = false; g.add(s); }
  // back poles, the name banner between them, a striped awning on top
  for (const x of [-1.14, 1.14]) g.add(mesh(cyl(0.035, 0.035, 3.4, 10), bamboo, x, 1.7, -1.15));
  const banner = flat(2.2, 0.62, signTex(`ep9-nama-${o.key}`, 1024, 288, (c, w, h) => {
    c.fillStyle = "#fffdf6"; c.fillRect(0, 0, w, h);
    c.fillStyle = o.cloth; c.fillRect(0, 0, w, 26); c.fillRect(0, h - 26, w, 26);
    text(c, o.name, w / 2, h / 2 + 4, o.name.length > 12 ? 104 : 130, o.cloth);
  }), `ep9-nama-${o.key}`);
  banner.position.set(0, 2.84, -1.13);
  g.add(banner);
  const awn = mesh(new THREE.BoxGeometry(2.6, 0.06, 1.7), toon("#ffffff", { map: stripes(o.awn[0], o.awn[1], 6), key: `ep9-awn-${o.key}` }), 0, 3.38, -0.45);
  awn.rotation.x = 0.2; awn.castShadow = false;
  g.add(awn);
  return g;
};

export type Gang = ReturnType<typeof buildGang>;
/** Local frame: the gang runs along x, the kos fence and the neighbours' houses stand at z = -4.5, the camera side (+z)
 *  is open. Dina's stall is at x = -4.2, the committee in the middle, Bang Dodi's stall at x = 5, Reza's at x = -9.2. */
export function buildGang() {
  const root = new THREE.Group();
  const add = <T extends THREE.Object3D>(o: T) => { root.add(o); return o; };
  const roofM = toon("#c9643c"), cream = toon("#e8dccb"), pot = toon("#c1673f"), leaf = toon("#4fae5a"), leaf2 = toon("#3f9750");

  // ---- ground: paving blocks ----
  const pave = signTex("ep9-paving", 256, 256, (g, s) => {
    g.fillStyle = "#d4cabb"; g.fillRect(0, 0, s, s);
    g.fillStyle = "#cbbfae"; g.fillRect(0, 0, s / 2, s / 2); g.fillRect(s / 2, s / 2, s / 2, s / 2);
    g.strokeStyle = "#b9ac99"; g.lineWidth = 4; g.strokeRect(0, 0, s, s); g.beginPath(); g.moveTo(s / 2, 0); g.lineTo(s / 2, s); g.moveTo(0, s / 2); g.lineTo(s, s / 2); g.stroke();
  });
  pave.wrapS = pave.wrapT = THREE.RepeatWrapping; pave.repeat.set(30, 16);
  const floor = add(new THREE.Mesh(new THREE.PlaneGeometry(90, 48), toon("#ffffff", { map: pave, key: "ep9-paving" })));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 6); floor.receiveShadow = true;
  add(box(40, 0.04, 0.35, toon("#9a8f84"), 0, 0.02, -4.1));   // gutter along the fences

  // ---- the kos, seen from the street: fence, gate, the building behind ----
  add(box(1.9, 2.3, 0.3, cream, -5.05, 1.15, -4.5));
  add(box(6.2, 2.3, 0.3, cream, 3.0, 1.15, -4.5));
  for (const x of [-4.1, -0.1]) add(box(0.5, 2.6, 0.5, toon("#d9cbb6"), x, 1.3, -4.5));
  const gateM = toon("#2f8a5f");
  for (const y of [0.15, 1.1, 1.95]) add(box(3.5, y === 1.1 ? 0.06 : 0.08, 0.06, gateM, -2.1, y, -4.5));
  for (let k = 0; k <= 16; k++) add(box(0.035, 1.85, 0.035, gateM, -3.8 + k * 0.2125, 1.05, -4.5));
  const sign = add(flat(1.2, 1.2, signTex("ep9-kos-sign", 512, 512, (g) => {
    g.fillStyle = "#fdf6e6"; g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#2f7a64"; g.fillRect(0, 0, 512, 150);
    text(g, "KOS", 256, 82, 96, "#ffffff");
    text(g, "BU ENDANG", 256, 230, 72, "#2f7a64");
    text(g, "putra / putri", 256, 318, 44, "#4a3a32");
    text(g, "ADA KAMAR", 256, 400, 50, "#c8493e");
    text(g, "KOSONG", 256, 458, 50, "#c8493e");
  }), "ep9-kos-sign"));
  sign.position.set(4.6, 1.45, -4.34);
  add(box(11, 6.6, 5, toon("#a6dccb"), 0.5, 3.3, -9.5));
  const kr = add(box(11.6, 0.16, 5.8, roofM, 0.5, 6.9, -9.3)); kr.rotation.x = 0.2;
  for (const x of [-2.2, 0.6, 3.4]) { add(box(0.9, 0.9, 0.06, toon("#f5efe2"), x, 4.9, -6.98)); add(box(0.74, 0.74, 0.02, toon("#3d4d55"), x, 4.9, -6.94)); }

  // ---- the neighbours ----
  const house = (x: number, w: number, h: number, c: string, door: string) => {
    add(box(w, h, 4, toon(c), x, h / 2, -6.7));
    const r = add(box(w + 0.5, 0.14, 4.8, roofM, x, h + 0.25, -6.5)); r.rotation.x = 0.2;
    add(box(1.0, 2.1, 0.06, toon(door), x - w * 0.18, 1.05, -4.68));
    add(mesh(sphere(0.05), toon("#e8c35a"), x - w * 0.18 + 0.34, 1.05, -4.62));
    add(box(1.3, 1.0, 0.06, toon("#f5efe2"), x + w * 0.2, 1.75, -4.68));
    add(box(1.12, 0.84, 0.02, toon("#9cc4d2"), x + w * 0.2, 1.75, -4.64));
    add(box(w, 0.5, 0.08, toon("#b9a892"), x, 0.25, -4.68));
  };
  house(-10.2, 8, 3.5, "#f4d7d7", "#8a5a3a");
  house(-19, 8.6, 3.2, "#f7e3b5", "#6b7f5a");
  house(10.6, 8, 3.3, "#c9dff0", "#8a5a3a");
  house(19.2, 8.4, 3.6, "#e3d6f0", "#7a5230");
  for (const [x, s] of [[-13.2, 1], [-7.2, 0.85], [-5.6, 0.9], [6.6, 1.05], [8.2, 0.8], [13.5, 0.9]] as [number, number][]) {
    add(mesh(cyl(0.22 * s, 0.17 * s, 0.34 * s, 18), pot, x, 0.17 * s, -4.0));
    add(mesh(sphere(0.34 * s), leaf, x, 0.55 * s, -4.0));
    add(mesh(sphere(0.22 * s), leaf2, x + 0.18 * s, 0.75 * s, -3.9));
  }
  // far side and far end, so that a look along the gang ends on houses, not on sky
  for (const [x, w, h, c] of [[-14, 9, 3.4, "#e3d6f0"], [-4, 9, 3.0, "#f0c9a0"], [6, 9, 3.6, "#c9dff0"], [16, 9, 3.2, "#f4d7d7"]] as [number, number, number, string][]) {
    add(box(w, h, 4, toon(c), x, h / 2, 17));
    const r = add(box(w + 0.5, 0.14, 4.8, roofM, x, h + 0.25, 17)); r.rotation.x = -0.2;
  }
  add(box(4, 3.8, 20, toon("#f0c9a0"), 24, 1.9, 4));
  const er = add(box(4.6, 0.14, 21, roofM, 24, 4.05, 4)); er.rotation.z = 0.18;
  // a tree by the gate
  add(mesh(cyl(0.12, 0.16, 2.8, 12), toon("#7a5230"), 7.4, 1.4, -4.9));
  for (const [dx, dy, r] of [[0, 3.0, 0.95], [0.55, 2.6, 0.62], [-0.5, 2.7, 0.66], [0.1, 3.6, 0.6]]) add(mesh(sphere(r), leaf, 7.4 + dx, dy, -4.9));

  // ---- the arch at the end of the gang (x = -14.5), with wing walls ----
  const arch = toon("#f5efe2"), archG = toon("#2f7a64");
  for (const z of [-1.4, 1.8]) { add(box(0.6, 3.1, 0.6, arch, -14.5, 1.55, z)); add(box(0.7, 0.16, 0.7, archG, -14.5, 3.18, z)); }
  add(box(0.5, 0.62, 4.4, archG, -14.5, 3.05, 0.2));
  const gs = add(flat(3.4, 0.46, signTex("ep9-gapura", 1024, 138, (g, w, h) => { g.fillStyle = "#2f7a64"; g.fillRect(0, 0, w, h); text(g, "GANG KENANGA", w / 2, h / 2 + 4, 104, "#fffdf6"); }), "ep9-gapura"));
  gs.position.set(-14.76, 3.05, 0.2); gs.rotation.y = -Math.PI / 2;
  add(box(0.3, 2.3, 2.9, cream, -14.5, 1.15, -3.0));
  add(box(0.3, 2.3, 13, cream, -14.5, 1.15, 8.6));

  // ---- bunting ----
  const flagG = new THREE.BufferGeometry();
  flagG.setAttribute("position", new THREE.Float32BufferAttribute([-0.12, 0, 0, 0.12, 0, 0, 0, -0.28, 0], 3));
  flagG.computeVertexNormals();
  const flagM = ["#e94b4b", "#ffd85c", "#4fb8c9", "#4cc26a", "#f28cb6"].map((c) => toon(c, { side: THREE.DoubleSide, key: `ep9-flag-${c}` }));
  const stringM = toon("#6b6259");
  const bunting = (a: [number, number, number], b: [number, number, number], sag: number) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const n = Math.round(A.distanceTo(B) / 0.34);
    const at = (t: number) => A.clone().lerp(B, t).setY(lerp1(a[1], b[1], t) - Math.sin(t * Math.PI) * sag);
    const head = Math.atan2(b[2] - a[2], b[0] - a[0]);
    let prev = at(0);
    for (let i = 1; i <= n; i++) {
      const p = at(i / n);
      add(rod(prev, p, 0.008, stringM));
      if (i < n) { const fl = new THREE.Mesh(flagG, flagM[i % flagM.length]); fl.position.copy(p); fl.rotation.y = -head; add(fl); }
      prev = p;
    }
  };
  const poleM = toon("#d9b56a");
  for (const x of [-13, -6.7, 6.9, 13.5]) add(mesh(cyl(0.04, 0.04, 4.6, 8), poleM, x, 2.3, -4.2));
  bunting([-13, 4.5, -4.2], [-6.7, 4.5, -4.2], 0.5);
  bunting([6.9, 4.5, -4.2], [13.5, 4.5, -4.2], 0.5);
  bunting([-6.7, 4.5, -4.2], [-2.75, 4.75, -4.2], 0.3);
  bunting([2.75, 4.75, -4.2], [6.9, 4.5, -4.2], 0.3);
  for (const [x0, x1] of [[-13, -9], [-6.7, -3.2], [6.9, 3.4], [13.5, 10]]) bunting([x0, 4.5, -4.2], [x1, 6.6, 14], 0.9);

  // ---- the contest banner ----
  for (const x of [-2.75, 2.75]) add(mesh(cyl(0.045, 0.045, 4.9, 8), poleM, x, 2.45, -4.2));
  const spanduk = add(flat(5.3, 1.2, signTex("ep9-spanduk", 1400, 317, (g, w, h) => {
    g.fillStyle = "#d9382e"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#fffdf6"; g.fillRect(0, h - 22, w, 22); g.fillRect(0, 0, w, 22);
    text(g, "LOMBA RACIK MINUMAN GANG", w / 2, 112, 92, "#fffdf6");
    text(g, "HADIAH Rp1.500.000", w / 2, 222, 100, "#ffd85c");
  }), "ep9-spanduk"));
  spanduk.position.set(0, 3.9, -4.14);

  // ---- the committee: score board on an easel, a small table with this year's trophy ----
  const SB: [number, number, number] = [1.45, 2.0, -3.3];
  const legM = toon("#7a5230");
  for (const x of [-0.62, 0.62]) { const l = add(box(0.06, 2.9, 0.06, legM, SB[0] + x, 1.4, SB[2] - 0.06)); l.rotation.x = -0.05; }
  const back = add(box(0.06, 2.6, 0.06, legM, SB[0], 1.25, SB[2] - 0.5)); back.rotation.x = 0.28;
  add(box(1.62, 1.62, 0.05, toon("#8a5a3a"), SB[0], SB[1], SB[2]));
  const skor = [0, 1, 2, 3, 4].map((i) => { const m = add(flat(1.5, 1.5, skorTex(i), `ep9-skor-${i}`)); m.position.set(SB[0], SB[1], SB[2] + 0.03); return m; });
  const meja = new THREE.Group(); meja.position.set(-1.3, 0, -3.35);
  meja.add(mesh(rbox(1.15, 0.06, 0.62, 0.02), toon("#b98352"), 0, 0.78, 0));
  meja.add(box(1.16, 0.7, 0.63, toon("#ffd85c"), 0, 0.42, 0));
  const piala = mkTrophy(1.9); piala.position.set(-0.2, 0.81, 0); meja.add(piala);
  meja.add(mesh(rbox(0.3, 0.16, 0.22, 0.03), toon("#7a8aa0"), 0.32, 0.89, 0.05));
  root.add(meja);

  // ---- Dina's stall. This morning: a hundred fresh cups in ten towers and a full jar. This afternoon: sold out ----
  const dina = buildStall({ key: "dina", name: "KEDAI DINA", item: "ES KOPI TEH", price: "Rp10.000", cloth: "#8a5a3c", ink: "#fffdf6", awn: ["#8a5a3c", "#fbf3e4"] });
  dina.position.set(-4.2, 0, -2.6);
  const cups = new THREE.Group();
  for (let i = 0; i < 10; i++) {
    const s = mkCupStack(10, i % 3 - 1); s.position.set(-1.04 + (i % 5) * 0.19, 0.855, i < 5 ? -0.2 : 0.14); s.rotation.y = i; cups.add(s);
  }
  dina.add(cups);
  // the drink jar: full in the morning, empty by the afternoon
  const jar = new THREE.Group(); jar.position.set(0.68, 0.855, -0.2);
  jar.add(mesh(cyl(0.19, 0.2, 0.06, 20), toon("#7a5230"), 0, 0.03, 0));
  const kaca = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.3, 20), new THREE.MeshStandardMaterial({ color: "#e6f6f8", transparent: true, opacity: 0.4, roughness: 0.15 }));
  kaca.position.y = 0.21; jar.add(kaca);
  const isi = mesh(cyl(0.155, 0.155, 0.25, 20), toon("#9a6238"), 0, 0.19, 0); isi.castShadow = false; jar.add(isi);
  jar.add(mesh(cyl(0.185, 0.185, 0.045, 20), toon("#7a5230"), 0, 0.38, 0));
  jar.add(box(0.05, 0.04, 0.09, toon("#39455c"), 0, 0.1, 0.2));
  dina.add(jar);
  // "HABIS": sold out
  const habis = new THREE.Group(); habis.position.set(-0.64, 0.855, 0.08); habis.rotation.y = 0.12;
  const papan = flat(0.78, 0.4, signTex("ep9-habis", 512, 262, (c, w, h) => {
    c.fillStyle = "#fffdf6"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#d9382e"; c.lineWidth = 22; c.strokeRect(11, 11, w - 22, h - 22);
    text(c, "HABIS", w / 2, h / 2 + 8, 150, "#d9382e");
  }), "ep9-habis");
  papan.position.set(0, 0.21, 0.02); papan.rotation.x = -0.16;
  habis.add(papan, box(0.78, 0.4, 0.02, toon("#e8dccb"), 0, 0.21, 0));
  habis.children[1].rotation.x = -0.16;
  dina.add(habis);
  const standee = mkStandee("dina", "KEDAI DINA", 3, 7); standee.position.set(0, 0.855, 0.24); dina.add(standee);
  // the code stand as it was meant to be (after the sticker is off)
  const standeeClean = mkStandee("dina-asli", "KEDAI DINA", 3); standeeClean.position.copy(standee.position); standeeClean.visible = false; dina.add(standeeClean);
  const phone = new THREE.Group(); phone.position.set(0.32, 0.868, -0.08); phone.rotation.y = -0.3;
  phone.add(mesh(rbox(0.2, 0.024, 0.38, 0.01), toon("#f2a7b8"), 0, 0, 0));
  const dark = mesh(rbox(0.17, 0.004, 0.34, 0.001), toon("#1a1f3a"), 0, 0.014, 0);
  const lit = mesh(rbox(0.17, 0.004, 0.34, 0.001), new THREE.MeshBasicMaterial({ color: "#d8fff2" }), 0, 0.016, 0);
  dark.castShadow = false; lit.castShadow = false;
  phone.add(dark, lit);
  dina.add(phone);
  // her bag on the back pole: this is where the phone spent the day
  const tas = new THREE.Group(); tas.position.set(-1.42, 1.5, -1.02);
  tas.add(mesh(rbox(0.5, 0.46, 0.16, 0.05), toon("#d9b98a"), 0, -0.3, 0.06));
  tas.add(box(0.3, 0.03, 0.03, toon("#d9b56a"), 0.14, 0.12, 0.06));
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.016, 6, 18, Math.PI), toon("#8a5a3c")); strap.position.set(0, -0.08, 0.06); tas.add(strap);
  // ... and here it is, sticking out of the bag
  const tasPhone = new THREE.Group(); tasPhone.position.set(0.06, 0.0, 0.07); tasPhone.rotation.z = -0.22;
  tasPhone.add(mesh(rbox(0.2, 0.3, 0.03, 0.012), toon("#f2a7b8"), 0, 0, 0), box(0.16, 0.26, 0.004, toon("#1a1f3a"), 0, 0, 0.017));
  tas.add(tasPhone);
  dina.add(tas);
  root.add(dina);

  // ---- Bang Dodi's stall: three trophies, a full cooler, a row of cups nobody bought ----
  const dodi = buildStall({ key: "dodi", name: "ES BOBA BANG DODI", item: "ES BOBA", price: "Rp8.000", cloth: "#e8452e", ink: "#fffdf6", awn: ["#e8452e", "#ffd85c"] });
  dodi.position.set(5.0, 0, -2.6);
  const trophies = [0.95, 1.2, 1.05].map((s, i) => { const t = mkTrophy(s); t.position.set(-0.98 + i * 0.26, 0.855, 0.12 - (i % 2) * 0.16); dodi.add(t); return t; });
  const termos = new THREE.Group(); termos.position.set(0.74, 0.855, -0.05);
  termos.add(mesh(cyl(0.25, 0.22, 0.52, 22), toon("#f08a3c"), 0, 0.3, 0));
  termos.add(mesh(cyl(0.26, 0.26, 0.07, 22), toon("#f6f4ee"), 0, 0.595, 0));
  termos.add(mesh(cyl(0.06, 0.06, 0.05, 12), toon("#f6f4ee"), 0, 0.65, 0));
  const tap = mesh(cyl(0.025, 0.025, 0.09, 8), toon("#f6f4ee"), 0, 0.1, 0.25); tap.rotation.x = Math.PI / 2; termos.add(tap);
  termos.add(mesh(cyl(0.2, 0.22, 0.04, 22), toon("#2a2a2e"), 0, 0.02, 0));
  dodi.add(termos);
  for (let i = 0; i < 6; i++) { const c = mkBobaCup(); c.position.set(-0.22 + i * 0.17, 0.855, -0.2 + (i % 2) * 0.05); dodi.add(c); }
  const standeeDodi = mkStandee("dodi", "ES BOBA BANG DODI", 7); standeeDodi.position.set(0.1, 0.855, 0.24); dodi.add(standeeDodi);
  root.add(dodi);

  // ---- Reza's stall, further down ----
  const reza = buildStall({ key: "reza", name: "KOPI REZA", item: "KOPI SUSU", price: "Rp10.000", cloth: "#5a86b8", ink: "#fffdf6", awn: ["#5a86b8", "#fffdf6"] });
  reza.position.set(-9.2, 0, -2.6);
  for (const [x, n] of [[-0.9, 6], [-0.66, 4], [0.9, 5]] as [number, number][]) { const s = mkCupStack(n); s.position.set(x, 0.855, -0.1); reza.add(s); }
  root.add(reza);

  return { root, skor, cups, isi, habis, standee, standeeClean, phone, tasPhone, lit, trophies, termos, dina, dodi };
}
/** Pak Hendar's warung at night: a counter seen side-on (the buyer left, the seller right), shelves behind, one bulb */
export function buildWarung() {
  const root = new THREE.Group();
  const add = <T extends THREE.Object3D>(o: T) => { root.add(o); return o; };
  const wood = toon("#b98352"), dark = toon("#7a5230");
  const floor = add(new THREE.Mesh(new THREE.PlaneGeometry(40, 30), toon("#b8ad9c")));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 4); floor.receiveShadow = true;
  // back wall with shelves full of small things
  add(box(6.4, 3.6, 0.2, toon("#e9dcc8"), 0.4, 1.8, -2.9));
  for (const y of [1.25, 1.95, 2.65]) add(box(3.4, 0.06, 0.34, wood, 1.2, y, -2.66));
  const cols = ["#e94b4b", "#ffd85c", "#4fb8c9", "#4cc26a", "#f28cb6", "#f39a6b", "#7a4fa3", "#fffdf6"];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) {
    const h = 0.26 + ((i * 7 + r * 3) % 4) * 0.05;
    add(mesh(rbox(0.2, h, 0.16, 0.03), toon(cols[(i * 3 + r * 5) % cols.length]), -0.3 + i * 0.27, 1.28 + r * 0.7 + h / 2, -2.66));
  }
  // sachets hanging in strips
  for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) {
    const s = add(box(0.16, 0.2, 0.02, toon(cols[(i * 2 + k) % cols.length]), -2.1 + i * 0.26, 2.9 - k * 0.22, -2.5)); s.castShadow = false;
  }
  // roof edge and the name board
  const awn = add(mesh(new THREE.BoxGeometry(6.6, 0.08, 2.6), toon("#ffffff", { map: stripes("#2f7a64", "#fffdf6", 6), key: "ep9-warung-awn" }), 0.4, 3.72, -1.7));
  awn.rotation.x = 0.16; awn.castShadow = false;
  const nama = add(flat(3.6, 0.62, signTex("ep9-warung-nama", 1024, 176, (g, w, h) => { g.fillStyle = "#2f7a64"; g.fillRect(0, 0, w, h); text(g, "WARUNG PAK HENDAR", w / 2, h / 2 + 4, 84, "#fffdf6"); }), "ep9-warung-nama"));
  nama.position.set(0.4, 3.28, -2.78);
  // the counter runs toward the camera, between buyer and seller
  add(mesh(rbox(0.62, 1.02, 1.9, 0.03), wood, 0.12, 0.51, -1.35));
  add(mesh(rbox(0.72, 0.06, 2.0, 0.02), dark, 0.12, 1.05, -1.35));
  const standee = mkStandee("warung", "WARUNG PAK HENDAR", 11); standee.position.set(0.12, 1.08, -0.62); standee.rotation.y = -0.5; standee.scale.setScalar(1.25); add(standee);
  // a jar of krupuk
  add(mesh(cyl(0.16, 0.16, 0.34, 16), toon("#f4efe8", { transparent: true, opacity: 0.5, key: "ep9-toples" }), 0.12, 1.25, -1.75));
  add(mesh(cyl(0.165, 0.165, 0.04, 16), toon("#e94b4b"), 0.12, 1.44, -1.75));
  add(mesh(sphere(0.11), toon("#f3d9a0"), 0.12, 1.2, -1.75));
  // the bulb
  add(mesh(cyl(0.006, 0.006, 0.7, 4), toon("#3a3a3a"), 0.1, 3.3, -1.2));
  const bulb = add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshBasicMaterial({ color: "#fff1c4" })));
  bulb.position.set(0.1, 2.92, -1.2);
  return { root };
}
