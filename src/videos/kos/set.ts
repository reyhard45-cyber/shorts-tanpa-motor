// "Kos Bu Endang" courtyard set: two-storey kos with balcony + jemuran, tiled halaman, bench, ember,
// side wall with a green iron gate on the right (x = +6). Same toon look as the Warga Bantal cast.
import * as THREE from "three";
import { clothTex, cyl, mesh, rbox, sphere, toon } from "../warga/rig";

const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number) =>
  mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);

const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const t = clothTex(key, (g) => draw(g), Math.max(w, h));
  return t;
};

const tileTex = () => clothTex("kos-tiles", (g, s) => {
  g.fillStyle = "#efe2cf"; g.fillRect(0, 0, s, s);
  g.fillStyle = "#e6d5bd"; g.fillRect(0, 0, s / 2, s / 2); g.fillRect(s / 2, s / 2, s / 2, s / 2);
  g.strokeStyle = "#cdb89b"; g.lineWidth = 4; g.strokeRect(0, 0, s, s); g.beginPath(); g.moveTo(s / 2, 0); g.lineTo(s / 2, s); g.moveTo(0, s / 2); g.lineTo(s, s / 2); g.stroke();
}, 256);

const numberTex = (n: string) => canvasTex(`kos-no-${n}`, 128, 128, (g) => {
  g.fillStyle = "#f6efe2"; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = "#7a5230"; g.lineWidth = 8; g.strokeRect(4, 4, 120, 120);
  g.fillStyle = "#3a2a22"; g.font = "bold 84px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(n, 64, 70);
});

const signTex = () => canvasTex("kos-sign", 512, 512, (g) => {
  g.fillStyle = "#fdf6e6"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#2f7a64"; g.fillRect(0, 0, 512, 150);
  g.fillStyle = "#fff"; g.font = "bold 92px sans-serif"; g.textAlign = "center"; g.fillText("KOS", 256, 110);
  g.fillStyle = "#2f7a64"; g.font = "bold 70px sans-serif"; g.fillText("BU ENDANG", 256, 245);
  g.fillStyle = "#4a3a32"; g.font = "bold 44px sans-serif"; g.fillText("putra / putri", 256, 320);
  g.fillStyle = "#c8493e"; g.font = "bold 50px sans-serif"; g.fillText("ADA KAMAR", 256, 410);
  g.fillText("KOSONG", 256, 468);
});

// jalousie (nako) window
const nakoTex = () => canvasTex("kos-nako", 128, 128, (g) => {
  g.fillStyle = "#3d4d55"; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? "#a8c8d4" : "#c4dde6"; g.fillRect(6, 6 + i * 17, 116, 12); }
});

const WALL = "#a6dccb", DADO = "#6bb5a1", TRIM = "#f5efe2", WOOD = "#9b6a43", ROOF = "#c9643c";

export type KosSet = { root: THREE.Group; ember: THREE.Group; gateL: THREE.Group; gateR: THREE.Group; splash: THREE.Group; doors: THREE.Group[] };

export function buildKos(): KosSet {
  const root = new THREE.Group();
  const add = <T extends THREE.Object3D>(o: T) => { root.add(o); return o; };

  // ---- floor ----
  const tiles = tileTex().clone(); tiles.needsUpdate = true; tiles.repeat.set(9, 9);
  const floor = add(new THREE.Mesh(new THREE.PlaneGeometry(26, 26), toon("#ffffff", { map: tiles })));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 1); floor.receiveShadow = true;
  // gutter in front of the building
  add(box(14, 0.04, 0.35, toon("#9a8f84"), 0, 0.02, -3.9));

  // ---- ground floor ----
  const zW = -4.5;
  add(box(14, 3.3, 0.3, toon(WALL), 0, 1.65, zW));
  add(box(14, 0.9, 0.32, toon(DADO), 0, 0.45, zW));
  const doorsX = [-4.6, -1.55, 1.55, 4.6];
  const doors: THREE.Group[] = [];
  doorsX.forEach((x, i) => {
    add(box(1.12, 2.32, 0.08, toon(TRIM), x, 1.16, zW + 0.17));
    // dark room behind the door (only visible when the leaf swings open)
    add(box(0.96, 2.2, 0.01, toon("#2a1f1c"), x, 1.1, zW + 0.215));
    // door leaf on a hinge at its left edge; rotation.y < 0 swings it out into the courtyard
    const leaf = new THREE.Group();
    leaf.position.set(x - 0.48, 0, zW + 0.2);
    leaf.add(box(0.96, 2.2, 0.1, toon(WOOD), 0.48, 1.1, 0.04));
    leaf.add(box(0.82, 0.9, 0.02, toon("#875a36"), 0.48, 1.55, 0.1));
    leaf.add(mesh(sphere(0.05), toon("#e8c35a"), 0.84, 1.05, 0.12));
    root.add(leaf);
    doors.push(leaf);
    const no = add(new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), toon("#ffffff", { map: numberTex(String(i + 1)) })));
    no.position.set(x, 2.05, zW + 0.26);
    // nako window beside the door
    add(box(0.9, 0.95, 0.06, toon(TRIM), x + 1.05, 1.75, zW + 0.17));
    const w = add(new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.82), toon("#ffffff", { map: nakoTex() })));
    w.position.set(x + 1.05, 1.75, zW + 0.21);
    // sandals by the door
    for (const dx of [-0.18, 0.02]) add(mesh(rbox(0.12, 0.03, 0.26, 0.012), toon(["#2f9bd6", "#e5487a", "#4cc26a", "#f39a6b"][i]), x - 0.5 + dx, 0.02, zW + 0.6));
  });

  // ---- balcony + upper floor ----
  add(box(14.2, 0.22, 1.9, toon("#e9e1d3"), 0, 3.4, zW + 0.8));
  add(box(14.2, 0.08, 0.06, toon("#d4c8b5"), 0, 3.29, zW + 1.74));
  // posts
  for (const x of [-6.8, -3.1, 0, 3.1, 6.8]) add(box(0.22, 3.3, 0.22, toon(TRIM), x, 1.65, zW + 1.6));
  add(box(14, 3.0, 0.3, toon(WALL), 0, 5.0, zW - 0.05));
  [-4.6, -1.55, 1.55, 4.6].forEach((x, i) => {
    add(box(0.96, 2.1, 0.1, toon(WOOD), x, 4.56, zW + 0.15));
    add(box(0.9, 0.9, 0.06, toon(TRIM), x + 1.05, 4.9, zW + 0.12));
    const w = add(new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.76), toon("#ffffff", { map: nakoTex() })));
    w.position.set(x + 1.05, 4.9, zW + 0.16);
    void i;
  });
  // railing
  const rail = toon("#f4f1ea");
  add(box(14, 0.09, 0.09, rail, 0, 4.45, zW + 1.66));
  add(box(14, 0.06, 0.06, rail, 0, 3.62, zW + 1.66));
  for (let x = -6.8; x <= 6.81; x += 0.36) add(box(0.04, 0.85, 0.04, rail, x, 4.03, zW + 1.66));
  // roof
  const roofM = toon(ROOF);
  const roof = add(box(15, 0.16, 3.4, roofM, 0, 6.85, zW + 0.5));
  roof.rotation.x = 0.32;
  add(box(15, 0.12, 0.12, toon("#8a3f25"), 0, 6.33, zW + 2.1));

  // ---- jemuran on the balcony ----
  const line = add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 9, 4), toon("#555")));
  line.rotation.z = Math.PI / 2; line.position.set(-1.0, 5.7, zW + 1.55);
  const clothes: [number, string, number, number][] = [[-4.8, "#f28cb6", 0.55, 0.7], [-3.9, "#5fa8e8", 0.7, 0.85], [-2.9, "#ffd85c", 0.45, 0.55], [-2.0, "#ffffff", 0.8, 0.6], [-0.9, "#e94b4b", 0.6, 0.75], [0.3, "#8fc4a5", 0.9, 1.0], [1.5, "#7a4fa3", 0.55, 0.7], [2.5, "#f39a6b", 0.5, 0.5]];
  for (const [x, c, w, h] of clothes) {
    const p = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon(c, { side: THREE.DoubleSide, key: `cl|${c}` })));
    p.position.set(x, 5.7 - h / 2, zW + 1.55); p.castShadow = true;
    p.rotation.y = (x * 7) % 0.3 - 0.15;
  }

  // ---- stairs on the left ----
  const step = toon("#ddd3c2");
  for (let i = 0; i < 11; i++) add(box(1.1, 0.12, 0.42, step, -6.35, 0.31 * (i + 1), 1.0 - i * 0.37));
  add(box(0.08, 3.6, 0.08, rail, -5.78, 2.0, 0.9));
  const hand = add(box(0.06, 0.06, 4.8, rail, -5.78, 2.6, -1.0));
  hand.rotation.x = 0.68;

  // ---- side walls + gate (right) ----
  const fence = toon("#e8dccb");
  add(box(0.3, 2.3, 4.3, fence, -7.2, 1.15, -2.3));
  add(box(0.3, 2.3, 8.5, fence, -7.2, 1.15, 4.4));
  add(box(0.3, 2.3, 5.1, fence, 6.6, 1.15, -2.0));
  add(box(0.3, 2.3, 4.0, fence, 6.6, 1.15, 6.6));
  for (const z of [0.55, 4.6]) add(box(0.5, 2.6, 0.5, toon("#d9cbb6"), 6.6, 1.3, z));
  const gateM = toon("#2f8a5f");
  const mkLeaf = (z0: number, dir: number) => {
    const g = new THREE.Group();
    g.position.set(6.6, 0, z0);
    const w = 1.95;
    g.add(box(0.06, 0.08, w, gateM, 0, 1.95, dir * w / 2));
    g.add(box(0.06, 0.08, w, gateM, 0, 0.15, dir * w / 2));
    g.add(box(0.06, 0.06, w, gateM, 0, 1.1, dir * w / 2));
    for (let k = 0; k <= 9; k++) g.add(box(0.035, 1.85, 0.035, gateM, 0, 1.05, dir * (0.06 + k * (w - 0.1) / 9)));
    root.add(g);
    return g;
  };
  const gateL = mkLeaf(0.8, 1);
  const gateR = mkLeaf(4.35, -1);
  // sign on the wall next to the gate (faces into the courtyard)
  const sign = add(new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), toon("#ffffff", { map: signTex() })));
  sign.position.set(6.43, 1.5, -1.6); sign.rotation.y = -Math.PI / 2;

  // neighbour roofs behind the walls
  for (const [x, z, w, h, c] of [[10, 0, 4, 3.4, "#f0c9a0"], [10, 6, 4, 2.8, "#c9dff0"], [-10, 2, 4, 3.2, "#f4d7d7"], [3, -9, 6, 8.5, "#e3d6f0"], [-5, -9, 5, 7.5, "#f7e3b5"]] as [number, number, number, number, string][]) {
    add(box(w, h, 4, toon(c), x, h / 2, z));
    const r = add(box(w + 0.4, 0.14, 4.6, roofM, x, h + 0.2, z));
    r.rotation.x = 0.18;
  }

  // ---- props ----
  // bench (bangku kayu)
  const benchM = toon("#b98352"), legM = toon("#7a5230");
  const bench = new THREE.Group(); bench.position.set(-2.1, 0, 0.3);
  bench.add(mesh(rbox(2.2, 0.1, 0.55, 0.03), benchM, 0, 0.46, 0));
  for (const x of [-0.95, 0.95]) for (const z of [-0.2, 0.2]) bench.add(box(0.08, 0.44, 0.08, legM, x, 0.22, z));
  root.add(bench);
  // ember + gayung
  const ember = new THREE.Group(); ember.position.set(0.7, 0, 1.55);
  ember.add(mesh(cyl(0.3, 0.24, 0.48, 28), toon("#2f7fd6"), 0, 0.24, 0));
  ember.add(mesh(cyl(0.28, 0.28, 0.02, 28), toon("#7cc3f0"), 0, 0.44, 0));
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.015, 6, 24, Math.PI), toon("#1d5aa0")); handle.position.y = 0.48; ember.add(handle);
  const gay = mesh(cyl(0.11, 0.09, 0.12, 18), toon("#ef6aa0"), 0.08, 0.5, 0.05); ember.add(gay);
  root.add(ember);
  // potted plants along the building
  const pot = toon("#c1673f"), leaf = toon("#4fae5a"), leaf2 = toon("#3f9750");
  for (const [x, s] of [[-6.0, 1], [-3.05, 0.8], [0.05, 0.9], [3.1, 1.1], [5.9, 0.85]] as [number, number][]) {
    root.add(mesh(cyl(0.22 * s, 0.17 * s, 0.34 * s, 18), pot, x, 0.17 * s, -3.75));
    root.add(mesh(sphere(0.34 * s), leaf, x, 0.55 * s, -3.75));
    root.add(mesh(sphere(0.22 * s), leaf2, x + 0.18 * s, 0.75 * s, -3.65));
  }
  // galon + jemuran stand (front-left)
  root.add(mesh(cyl(0.18, 0.18, 0.5, 18), toon("#8fd0f0", { transparent: true, opacity: 0.85 }), -5.6, 0.25, 2.8));
  // small tree in the back-left corner
  root.add(mesh(cyl(0.12, 0.16, 2.6, 12), toon("#7a5230"), -6.3, 1.3, 4.6));
  for (const [dx, dy, r] of [[0, 2.8, 0.9], [0.5, 2.4, 0.6], [-0.5, 2.5, 0.65], [0.1, 3.4, 0.6]]) root.add(mesh(sphere(r), leaf, -6.3 + dx, dy, 4.6));

  // water splash (hidden until the trip shot)
  const splash = new THREE.Group(); splash.visible = false;
  const water = toon("#8fd3ff", { transparent: true, opacity: 0.8, key: "water" });
  for (let i = 0; i < 22; i++) {
    const a = i * 2.39, r = 0.15 + (i % 5) * 0.12;
    const d = mesh(sphere(0.05 + (i % 3) * 0.03), water, Math.cos(a) * r, 0.3 + (i % 7) * 0.13, Math.sin(a) * r * 0.6);
    d.castShadow = false;
    splash.add(d);
  }
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 32), toon("#a9dcf5", { transparent: true, opacity: 0.75, key: "puddle" }));
  puddle.rotation.x = -Math.PI / 2; puddle.position.y = 0.012; puddle.scale.set(1.3, 0.8, 1);
  splash.add(puddle);
  root.add(splash);

  return { root, ember, gateL, gateR, splash, doors };
}
