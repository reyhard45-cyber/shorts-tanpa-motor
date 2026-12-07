// Indonesian scenery for the motor short: kampung houses (hip/limasan tile roofs, teras + kanopi, roster vents,
// curtained windows), two-storey ruko shophouses, asphalt road, concrete gang, KRL-style platform + train, power poles,
// potted plants. Everything goes through the template's Batch (one merged mesh per material) and two-tone lam()
// materials, so the ink / grade / lighting look of the template applies unchanged.
import * as THREE from "three";
import { Batch, V, lam, quad, tri, boxGeo } from "../bridge/build";
import { ctex, rep, roofHD } from "../bridge/paint";

const rnd = (seed: number) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const U = (r: () => number, a: number, b: number) => a + (b - a) * r();
const blotch = (g: CanvasRenderingContext2D, x: number, y: number, rad: number, rgb: string, a: number) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
};
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};

// ---------------- palettes ----------------
/** wall albedos: warm, slightly muted pastels (the two-tone shade turns pure greys lilac) */
export const WALLS = ["#eed9b0", "#b9d7b3", "#f0c3a6", "#a9cbe0", "#f2e2a0", "#d9b9de", "#f4d7c4", "#b5dccf"];
export const ROOFS = ["#c8553d", "#b84a32", "#d06a3f", "#a8453a", "#8a5a48"];
const AWN = ["#2f9e8f", "#d9534f", "#3f7fc2", "#e9a23b", "#5aa06a"];

// ---------------- painted textures ----------------
/** house facade (front): plaster wall, wooden door, curtained windows, roster vents, keramik plinth */
export const houseFacade = (key: string, wm: number, hm: number, wall: string, doorLeft: boolean, curtain: string) => {
  const PX = 64, W = Math.round(wm * PX), H = Math.round(hm * PX), m = (v: number) => v * PX;
  return ctex("hfID" + key, W, H, (g, r0) => {
    const r = r0;
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) blotch(g, U(r, 0, W), U(r, 0, H), m(U(r, 0.4, 1.4)), r() > 0.5 ? "255,255,255" : "110,80,50", 0.06);
    // keramik plinth
    g.fillStyle = "#b9a68e"; g.fillRect(0, H - m(0.55), W, m(0.55));
    g.strokeStyle = "rgba(60,45,35,0.35)"; g.lineWidth = 2;
    for (let x = 0; x < W; x += m(0.3)) { g.beginPath(); g.moveTo(x, H - m(0.55)); g.lineTo(x, H); g.stroke(); }
    g.beginPath(); g.moveTo(0, H - m(0.55)); g.lineTo(W, H - m(0.55)); g.stroke();
    // door
    const dw = m(0.95), dh = m(2.1), dx = doorLeft ? m(0.8) : W - m(0.8) - dw, dy = H - dh;
    g.fillStyle = "#5b3a24"; g.fillRect(dx - m(0.08), dy - m(0.08), dw + m(0.16), dh + m(0.08));
    g.fillStyle = "#9a6a44"; g.fillRect(dx, dy, dw, dh);
    g.strokeStyle = "rgba(50,30,15,0.55)"; g.lineWidth = 3;
    for (const [py, ph] of [[0.08, 0.38], [0.52, 0.4]]) g.strokeRect(dx + dw * 0.14, dy + dh * py, dw * 0.72, dh * ph);
    g.fillStyle = "#f2c94c"; g.beginPath(); g.arc(doorLeft ? dx + dw * 0.85 : dx + dw * 0.15, dy + dh * 0.5, m(0.04), 0, 7); g.fill();
    // roster vent above the door
    g.fillStyle = "rgba(70,55,45,0.55)";
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { rr(g, dx + i * dw / 4 + 3, dy - m(0.42) + j * m(0.17), dw / 4 - 6, m(0.13), 4); g.fill(); }
    // windows (1 or 2)
    const nW = wm > 6.5 ? 2 : 1, ww = m(1.3), wh = m(1.15), wy = H - m(2.05);
    for (let k = 0; k < nW; k++) {
      const span = doorLeft ? [m(2.2), W - m(0.3)] : [m(0.3), W - m(2.2)];
      const wx = span[0] + ((span[1] - span[0]) * (k + 0.5)) / nW - ww / 2;
      g.fillStyle = "#4a3020"; g.fillRect(wx - m(0.08), wy - m(0.08), ww + m(0.16), wh + m(0.16));
      g.fillStyle = "#9fd0e8"; g.fillRect(wx, wy, ww, wh);
      g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(wx + ww * 0.1, wy + wh * 0.08, ww * 0.12, wh * 0.84);
      // curtains
      g.fillStyle = curtain;
      g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + ww * 0.36, wy); g.quadraticCurveTo(wx + ww * 0.16, wy + wh * 0.55, wx, wy + wh); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(wx + ww, wy); g.lineTo(wx + ww * 0.64, wy); g.quadraticCurveTo(wx + ww * 0.84, wy + wh * 0.55, wx + ww, wy + wh); g.closePath(); g.fill();
      g.fillStyle = "#4a3020"; g.fillRect(wx + ww / 2 - 3, wy, 6, wh);
      // roster above window
      g.fillStyle = "rgba(70,55,45,0.5)";
      for (let i = 0; i < 5; i++) { rr(g, wx + i * ww / 5 + 3, wy - m(0.3), ww / 5 - 6, m(0.14), 4); g.fill(); }
    }
  });
};
export const plainWall = (wall: string) => ctex("pw" + wall, 256, 256, (g, r) => {
  g.fillStyle = wall; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6; i++) blotch(g, U(r, 0, 256), U(r, 0, 256), U(r, 30, 90), r() > 0.5 ? "255,255,255" : "110,80,50", 0.06);
  g.fillStyle = "#b9a68e"; g.fillRect(0, 226, 256, 30);
});
/** two-storey ruko facade: rolling shutter, shop sign band, upper windows */
export const rukoFacade = (key: string, wm: number, wall: string, sign: string, label: string) => {
  const PX = 48, W = Math.round(wm * PX), H = Math.round(7.4 * PX), m = (v: number) => v * PX;
  return ctex("ruko" + key, W, H, (g, r) => {
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 8; i++) blotch(g, U(r, 0, W), U(r, 0, H), m(U(r, 0.5, 1.6)), "110,80,50", 0.07);
    // upper windows
    const n = Math.max(2, Math.floor(wm / 1.8));
    for (let k = 0; k < n; k++) {
      const x = (W * (k + 0.5)) / n - m(0.55);
      g.fillStyle = "#3d4a5a"; g.fillRect(x - 4, m(0.9) - 4, m(1.1) + 8, m(1.5) + 8);
      g.fillStyle = "#8fc3dc"; g.fillRect(x, m(0.9), m(1.1), m(1.5));
      g.fillStyle = "rgba(255,255,255,0.3)"; g.fillRect(x + 6, m(0.9) + 6, m(0.18), m(1.3));
    }
    // sign band
    g.fillStyle = sign; g.fillRect(m(0.2), m(3.0), W - m(0.4), m(0.9));
    g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 4; g.strokeRect(m(0.2), m(3.0), W - m(0.4), m(0.9));
    g.fillStyle = "#ffffff"; g.font = `bold ${Math.round(m(0.55))}px Arial`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(label, W / 2, m(3.47));
    // rolling shutter
    g.fillStyle = "#aeb3ba"; g.fillRect(m(0.3), m(4.3), W - m(0.6), H - m(4.3));
    g.strokeStyle = "rgba(60,64,72,0.45)"; g.lineWidth = 2;
    for (let y = m(4.3); y < H; y += 7) { g.beginPath(); g.moveTo(m(0.3), y); g.lineTo(W - m(0.3), y); g.stroke(); }
  });
};
export const asphalt = () => ctex("asphaltID", 512, 512, (g, r) => {
  g.fillStyle = "#5a5d66"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
  for (let i = 0; i < 5; i++) blotch(g, U(r, 0, 512), U(r, 0, 512), U(r, 40, 120), "20,20,25", 0.12);
});
export const concrete = () => ctex("concreteID", 512, 512, (g, r) => {
  g.fillStyle = "#c9c2b2"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1500; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(60,50,40,0.06)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
  g.strokeStyle = "rgba(80,70,60,0.35)"; g.lineWidth = 3;
  for (const y of [0, 256]) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  for (let i = 0; i < 6; i++) blotch(g, U(r, 0, 512), U(r, 0, 512), U(r, 30, 90), "90,80,60", 0.1);
});
export const tiles = (col = "#e8dcc8") => ctex("tilesID" + col, 512, 512, (g) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(90,75,60,0.35)"; g.lineWidth = 3;
  for (let i = 0; i <= 512; i += 128) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
});
export const trainSide = () => ctex("trainID", 2048, 512, (g) => {
  g.fillStyle = "#f2f4f6"; g.fillRect(0, 0, 2048, 512);
  g.fillStyle = "#d63b3b"; g.fillRect(0, 330, 2048, 46);
  g.fillStyle = "#f2c94c"; g.fillRect(0, 376, 2048, 14);
  for (let k = 0; k < 4; k++) {
    const x0 = k * 512;
    // doors
    g.fillStyle = "#c9ced6"; g.fillRect(x0 + 40, 70, 110, 380); g.fillRect(x0 + 362, 70, 110, 380);
    g.fillStyle = "#3d4a5a"; g.fillRect(x0 + 52, 100, 40, 150); g.fillRect(x0 + 98, 100, 40, 150); g.fillRect(x0 + 374, 100, 40, 150); g.fillRect(x0 + 420, 100, 40, 150);
    // windows
    g.fillStyle = "#3d4a5a"; g.fillRect(x0 + 180, 100, 150, 150);
    g.fillStyle = "rgba(160,200,230,0.5)"; g.fillRect(x0 + 186, 106, 40, 138);
  }
  g.fillStyle = "#3a3f48"; g.fillRect(0, 470, 2048, 42);
});
export const signTex = (text: string, bg = "#1f3a6b", fg = "#ffffff", w = 1024, h = 256) => ctex("sign" + text + bg, w, h, (g) => {
  g.fillStyle = bg; rr(g, 8, 8, w - 16, h - 16, 26); g.fill();
  g.strokeStyle = "#ffffff"; g.lineWidth = 10; rr(g, 22, 22, w - 44, h - 44, 18); g.stroke();
  g.fillStyle = fg; g.font = `900 ${Math.round(h * 0.5)}px Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 6);
});

// ---------------- materials ----------------
export const M = {
  asphalt: () => { const m = lam("asphaltID", () => ({ map: rep(asphalt(), 1, 1) })); return m; },
  concrete: () => lam("concreteID", () => ({ map: rep(concrete(), 1, 1) })),
  tiles: (col?: string) => lam("tilesID" + (col ?? ""), () => ({ map: rep(tiles(col), 1, 1) })),
  paint: (col: string) => lam("col" + col, () => ({ color: col })),
  roof: (col: string) => lam("roofID" + col, () => ({ map: roofHD(col), side: THREE.DoubleSide })),
  wall: (col: string) => lam("pw" + col, () => ({ map: plainWall(col) })),
  unlit: (key: string, tex: () => THREE.Texture) => {
    const m = new THREE.MeshBasicMaterial({ map: tex() }); m.name = key; return m;
  },
};

/** horizontal quad on y (top face up), uv tiles per `tile` metres */
export const flat = (x0: number, x1: number, z0: number, z1: number, y = 0, tile = 4) =>
  quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), (x1 - x0) / tile, (z1 - z0) / tile);

// ---------------- builders ----------------
export type HouseOpts = { wall: number; roof: number; awning?: number | null; doorLeft?: boolean; curtain?: string; teras?: boolean; fence?: boolean };
/**
 * Kampung house, front facade facing +z in local space (yaw rotates it). x,z = centre of the front wall line.
 * w wide, d deep, h wall height; limasan roof (ridge along x); teras slab + kanopi in front (local +z).
 */
export const house = (b: Batch, x: number, z: number, yaw: number, w: number, d: number, h: number, o: HouseOpts, key: string) => {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  const wall = WALLS[o.wall % WALLS.length], roofCol = ROOFS[o.roof % ROOFS.length];
  const front = lam("hfm" + key, () => ({ map: houseFacade(key, w, h, wall, o.doorLeft ?? false, o.curtain ?? "#f7c6c6") }));
  const side = M.wall(wall);
  const hw = w / 2;
  // walls (front at local z = 0, back at -d)
  b.add(quad(V(-hw, 0, 0), V(hw, 0, 0), V(hw, h, 0), V(-hw, h, 0)), front, m);
  b.add(quad(V(hw, 0, -d), V(-hw, 0, -d), V(-hw, h, -d), V(hw, h, -d), w / 3, 1), side, m);
  b.add(quad(V(-hw, 0, -d), V(-hw, 0, 0), V(-hw, h, 0), V(-hw, h, -d), d / 3, 1), side, m);
  b.add(quad(V(hw, 0, 0), V(hw, 0, -d), V(hw, h, -d), V(hw, h, 0), d / 3, 1), side, m);
  // limasan (hip) roof with 0.6 m eaves
  const o2 = 0.6, rh = Math.min(2.2, d * 0.36), inset = Math.min(hw * 0.7, d / 2 + o2);
  const A = V(-hw - o2, h - 0.15, o2), B = V(hw + o2, h - 0.15, o2), C = V(hw + o2, h - 0.15, -d - o2), D = V(-hw - o2, h - 0.15, -d - o2);
  const R1 = V(-hw - o2 + inset, h + rh, -d / 2), R2 = V(hw + o2 - inset, h + rh, -d / 2);
  const rm = M.roof(roofCol), ru = (w + 2 * o2) / 3, rv = Math.hypot(d / 2 + o2, rh) / 3;
  b.add(quad(A, B, R2, R1, ru, rv), rm, m);
  b.add(quad(C, D, R1, R2, ru, rv), rm, m);
  b.add(tri(D, A, R1), rm, m);
  b.add(tri(B, C, R2), rm, m);
  // lisplang (fascia board) under the eaves
  const lis = M.paint("#6b4a32");
  b.add(boxGeo(V(-hw - o2, h - 0.32, o2 - 0.05), V(hw + o2, h - 0.12, o2 + 0.03)), lis, m);
  if (o.teras !== false) {
    // teras: tiled slab 2.2 m deep, two pillars, kanopi (sloped corrugated sheet) when awning set
    b.add(boxGeo(V(-hw, 0, 0), V(hw, 0.22, 2.2)), M.tiles(), m);
    if (o.awning !== null && o.awning !== undefined) {
      const ac = M.paint(AWN[o.awning % AWN.length]);
      b.add(quad(V(-hw, 2.45, 2.4), V(hw, 2.45, 2.4), V(hw, 2.75, 0), V(-hw, 2.75, 0), 1, 1), ac, m);
      b.add(quad(V(hw, 2.43, 2.4), V(-hw, 2.43, 2.4), V(-hw, 2.73, 0), V(hw, 2.73, 0), 1, 1), ac, m);
      for (const s of [-1, 1]) b.add(boxGeo(V(s * (hw - 0.15) - 0.07, 0.22, 2.1), V(s * (hw - 0.15) + 0.07, 2.47, 2.24)), M.paint("#5b6470"), m);
    }
    if (o.fence) {
      // low pagar: wall + iron bars along the teras edge (gap in the middle)
      for (const [a, c] of [[-hw, -0.6], [0.6, hw]]) {
        b.add(boxGeo(V(a, 0, 2.2), V(c, 0.45, 2.36)), M.paint("#e9e4da"), m);
        for (let xx = a + 0.12; xx < c; xx += 0.16) b.add(boxGeo(V(xx - 0.02, 0.45, 2.26), V(xx + 0.02, 1.05, 2.3)), M.paint("#2f3640"), m);
        b.add(boxGeo(V(a, 1.02, 2.24), V(c, 1.08, 2.32)), M.paint("#2f3640"), m);
      }
    }
  }
};

/** two-storey ruko (shophouse), front facing +z local */
export const ruko = (b: Batch, x: number, z: number, yaw: number, w: number, i: number) => {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  const walls = ["#e8dcc4", "#d9e4ea", "#f0d6b8", "#dfe8d4"], signs = ["#d9534f", "#2f7fc2", "#2f9e5b", "#e9a23b", "#8a5cc2"];
  const labels = ["TOKO JAYA", "WARUNG", "BENGKEL", "APOTEK", "FOTOCOPY", "SEMBAKO", "BAKSO", "PULSA"];
  const tex = lam(`ruko${i}`, () => ({ map: rukoFacade(`${i}`, w, walls[i % 4], signs[i % 5], labels[i % 8]) }));
  const hw = w / 2, h = 7.4, d = 10;
  b.add(quad(V(-hw, 0, 0), V(hw, 0, 0), V(hw, h, 0), V(-hw, h, 0)), tex, m);
  const sw = M.wall(walls[i % 4]);
  b.add(quad(V(-hw, 0, -d), V(-hw, 0, 0), V(-hw, h, 0), V(-hw, h, -d), 3, 1), sw, m);
  b.add(quad(V(hw, 0, 0), V(hw, 0, -d), V(hw, h, -d), V(hw, h, 0), 3, 1), sw, m);
  b.add(boxGeo(V(-hw - 0.1, h, -d), V(hw + 0.1, h + 0.5, 0.25)), M.paint("#cfc7b8"), m); // parapet
  b.add(boxGeo(V(-hw, 3.0, 0), V(hw, 3.12, 1.4)), M.paint("#8a8f98"), m); // shop canopy slab
};

/** concrete power pole + crossarm */
export const pole = (b: Batch, x: number, z: number) => {
  b.add(boxGeo(V(x - 0.12, 0, z - 0.12), V(x + 0.12, 8.5, z + 0.12)), M.paint("#a7a39a"));
  b.add(boxGeo(V(x - 0.9, 7.8, z - 0.06), V(x + 0.9, 7.92, z + 0.06)), M.paint("#5b6470"));
};
/** sagging wires between poles (thin tubes) */
export const wires = (b: Batch, pts: [number, number][], y = 7.9) => {
  const mat = M.paint("#26262c");
  for (let i = 0; i + 1 < pts.length; i++) for (const dx of [-0.7, 0, 0.7]) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const curve = new THREE.CatmullRomCurve3([V(x0 + dx, y, z0), V((x0 + x1) / 2 + dx, y - 0.8, (z0 + z1) / 2), V(x1 + dx, y, z1)]);
    b.add(new THREE.TubeGeometry(curve, 16, 0.025, 4), mat);
  }
};
/** potted plant: pot + a clump of leaf blades */
export const plant = (b: Batch, x: number, z: number, s = 1, seed = 1, y = 0) => {
  const r = rnd(seed);
  b.add(new THREE.CylinderGeometry(0.22 * s, 0.16 * s, 0.4 * s, 10).translate(x, y + 0.2 * s, z), M.paint("#b8643c"));
  const leaf = M.paint(["#4f9a45", "#3f8a3a", "#5aa84c"][seed % 3]);
  for (let i = 0; i < 7; i++) {
    const g = new THREE.ConeGeometry(0.07 * s, U(r, 0.6, 1.0) * s, 4);
    g.translate(0, 0.35 * s, 0);
    g.rotateZ(U(r, -0.6, 0.6)); g.rotateY(U(r, 0, 6.28));
    g.translate(x, y + 0.38 * s, z);
    b.add(g, leaf);
  }
};
/** simple tree: trunk + three leaf balls */
export const tree = (b: Batch, x: number, z: number, s = 1, seed = 1) => {
  const r = rnd(seed);
  b.add(new THREE.CylinderGeometry(0.18 * s, 0.25 * s, 3.4 * s, 8).translate(x, 1.7 * s, z), M.paint("#7a5236"));
  for (let i = 0; i < 3; i++) {
    const g = new THREE.IcosahedronGeometry(U(r, 1.2, 1.7) * s, 1);
    g.translate(x + U(r, -0.8, 0.8) * s, (3.6 + U(r, 0, 1.2)) * s, z + U(r, -0.8, 0.8) * s);
    b.add(g, M.paint(["#4f9a45", "#5aa84c", "#428a3c"][i % 3]));
  }
};
