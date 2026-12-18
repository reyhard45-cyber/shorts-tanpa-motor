// "Kos Bu Endang" Season 2 Ep 3 "Arwah di Live Isti": props. Isti's room (it used to be Emak's) with the window the
// dust comes in by and her ring light; the outside wall with her window and Apri's side by side, his pillow on the sill
// and the cloud it gives off; the board with "SEWA NAIK"; and what people carry (the pillow, a new pillowcase).
import * as THREE from "three";
import { cyl, mesh, rbox, sphere, toon } from "../warga/rig";
import { flat, signTex } from "./Episode9Set";

type V3 = [number, number, number];
export const KI: V3 = [80, 0, 0];      // Isti's room
export const FS: V3 = [120, 0, 0];     // the outside wall, two windows
export const JX = 1.15;                // window centres on the outside wall: Isti's at -JX, Apri's at +JX
const DINDING = "#f0d9dc";

const nakoTutup = () => signTex("s2ep3-nako", 256, 256, (g, w, h) => {
  g.fillStyle = "#8a6a4a"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#6f543a"; for (let y = 6; y < h; y += 28) g.fillRect(8, y, w - 16, 14);
  g.strokeStyle = "#4a3320"; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
});

export function buildKamarIsti() {
  const g = new THREE.Group(); g.position.set(...KI);
  const floor = mesh(new THREE.BoxGeometry(6.4, 0.1, 30), toon("#b98a62"), 0, -0.05, 0); floor.receiveShadow = true; g.add(floor);
  g.add(mesh(new THREE.BoxGeometry(0.2, 8, 30), toon("#e6ccd0"), -3.2, 4, 0), mesh(new THREE.BoxGeometry(0.2, 8, 30), toon("#e6ccd0"), 3.2, 4, 0));
  // the back wall is built round the window opening
  const W = 1.1, H = 1.4, wx = -1.05, wy = 1.95;
  const wall = toon(DINDING);
  g.add(mesh(new THREE.BoxGeometry(6.4, 8 - (wy + H / 2), 0.2), wall, 0, (8 + wy + H / 2) / 2, -3.0), mesh(new THREE.BoxGeometry(6.4, wy - H / 2, 0.2), wall, 0, (wy - H / 2) / 2, -3.0));
  g.add(mesh(new THREE.BoxGeometry(3.2 + wx - W / 2, H, 0.2), wall, (-3.2 + wx - W / 2) / 2, wy, -3.0), mesh(new THREE.BoxGeometry(3.2 - wx - W / 2, H, 0.2), wall, (3.2 + wx + W / 2) / 2, wy, -3.0));
  for (const [x, y, w, h] of [[wx, wy + H / 2 + 0.04, W + 0.16, 0.08], [wx, wy - H / 2 - 0.04, W + 0.3, 0.1], [wx - W / 2 - 0.04, wy, 0.08, H], [wx + W / 2 + 0.04, wy, 0.08, H]]) g.add(mesh(new THREE.BoxGeometry(w, h, 0.26), toon("#8a6a4a"), x, y, -2.98));
  // outside the window: night. Shut: wooden shutters
  const malam = mesh(new THREE.BoxGeometry(W + 0.4, H + 0.4, 0.02), new THREE.MeshBasicMaterial({ color: "#131a3a" }), wx, wy, -3.3); g.add(malam);
  const tutup = flat(W, H, nakoTutup(), "s2ep3-nako"); tutup.position.set(wx, wy, -2.93); g.add(tutup);
  const gorden = mesh(new THREE.BoxGeometry(0.22, H + 0.1, 0.05), toon("#f2a7b8"), wx + W / 2 + 0.02, wy, -2.86); g.add(gorden);
  // bed, an old wardrobe that was Emak's, a string of lights
  g.add(mesh(rbox(1.7, 0.5, 2.6, 0.1), toon("#f2a7b8"), 2.1, 0.25, -1.6), mesh(rbox(1.6, 0.14, 2.0, 0.06), toon("#fffdf6"), 2.1, 0.55, -1.4), mesh(rbox(1.2, 0.2, 0.5, 0.08), toon("#ffd85c"), 2.1, 0.66, -2.5));
  g.add(mesh(rbox(1.3, 2.4, 0.6, 0.05), toon("#6b4a2c"), -2.4, 1.2, -2.55), mesh(rbox(0.04, 2.2, 0.02, 0.01), toon("#4a3320"), -2.4, 1.2, -2.24));
  for (let i = 0; i < 9; i++) { const l = mesh(sphere(0.045), new THREE.MeshBasicMaterial({ color: ["#ffd85c", "#ff8fb0", "#8fd0ff"][i % 3] }), 0.5 + i * 0.3, 2.95 - Math.sin((i / 8) * Math.PI) * 0.18, -2.86); l.castShadow = false; g.add(l); }
  // the ring light on its stand, phone in the middle
  const ring = new THREE.Group(); ring.position.set(0.45, 0, 1.2);
  ring.add(mesh(cyl(0.02, 0.02, 1.35, 8), toon("#2b2b33"), 0, 0.68, 0), mesh(cyl(0.22, 0.26, 0.04, 14), toon("#2b2b33"), 0, 0.02, 0));
  const lingkar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 10, 30), new THREE.MeshBasicMaterial({ color: "#fff6d8" })); lingkar.position.set(0, 1.6, 0); ring.add(lingkar);
  ring.add(mesh(rbox(0.16, 0.3, 0.03, 0.02), toon("#2b2b33"), 0, 1.6, 0));
  g.add(ring);
  // the wall behind the ring light, for shots that look back from the bed
  return { g, tutup, ring };
}

/** the outside wall: Isti's window on the left, Apri's on the right, seen from the yard behind the kos */
export function buildFasad() {
  const g = new THREE.Group(); g.position.set(...FS);
  const wall = toon("#b9c4c0");
  const W = 1.4, H = 1.5, wy = 1.9;
  g.add(mesh(new THREE.BoxGeometry(12, 8 - (wy + H / 2), 0.3), wall, 0, (8 + wy + H / 2) / 2, 0), mesh(new THREE.BoxGeometry(12, wy - H / 2, 0.3), wall, 0, (wy - H / 2) / 2, 0));
  g.add(mesh(new THREE.BoxGeometry(6 - JX - W / 2, H, 0.3), wall, -(6 + JX + W / 2) / 2, wy, 0), mesh(new THREE.BoxGeometry(6 - JX - W / 2, H, 0.3), wall, (6 + JX + W / 2) / 2, wy, 0), mesh(new THREE.BoxGeometry(2 * JX - W, H, 0.3), wall, 0, wy, 0));
  g.add(mesh(new THREE.BoxGeometry(12, 0.5, 0.36), toon("#8e9a96"), 0, 0.25, 0));
  const floor = mesh(new THREE.BoxGeometry(14, 0.1, 30), toon("#7a8a7c"), 0, -0.05, 12); floor.receiveShadow = true; g.add(floor);
  const dalam: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const x = s * JX;
    for (const [dx, dy, w, h] of [[0, H / 2 + 0.05, W + 0.2, 0.1], [0, -H / 2 - 0.06, W + 0.36, 0.12], [-W / 2 - 0.05, 0, 0.1, H], [W / 2 + 0.05, 0, 0.1, H]]) g.add(mesh(new THREE.BoxGeometry(w, h, 0.4), toon("#6b4a2c"), x + dx, wy + dy, 0.02));
    // shutters swung open against the wall
    for (const d of [-1, 1]) { const daun = mesh(new THREE.BoxGeometry(W / 2, H, 0.05), toon("#8a6a4a"), x + d * (W / 2 + W / 4 + 0.06), wy, 0.2); daun.castShadow = false; g.add(daun); }
    // the room behind: dark, or lit warm by a ring light
    const r = mesh(new THREE.BoxGeometry(W + 0.6, H + 0.6, 0.05), new THREE.MeshBasicMaterial({ color: s < 0 ? "#ffcf9a" : "#2a2438" }), x, wy, -1.6); g.add(r); dalam.push(r);
  }
  // Apri's pillow on his sill: grey with age, never once washed
  const bantal = new THREE.Group(); bantal.position.set(JX, wy - H / 2 + 0.2, 0.22);
  bantal.add(mesh(rbox(0.95, 0.32, 0.5, 0.14), toon("#b7ad98"), 0, 0, 0));
  for (const [x, z, r] of [[-0.25, 0.1, 0.1], [0.2, -0.05, 0.13], [0.05, 0.16, 0.07]]) { const n = mesh(sphere(r), toon("#8f8672"), x, 0.13, z); n.scale.y = 0.2; n.castShadow = false; bantal.add(n); }
  g.add(bantal);
  // the cloud: each speck has its own speed and drift
  const debu = Array.from({ length: 36 }, (_, i) => {
    const b = mesh(sphere(0.05 + ((i * 7) % 5) * 0.014), new THREE.MeshBasicMaterial({ color: "#f4efe2", transparent: true, opacity: 0.85 }), 0, 0, 0); b.castShadow = false; g.add(b);
    return { b, v: 0.55 + ((i * 37) % 100) / 110, y: ((i * 53) % 100) / 100 - 0.35, z: ((i * 29) % 100) / 160, w: (i * 1.7) % 6.28 };
  });
  return { g, dalam, bantal, debu, wy, H };
}

/** the board: "SEWA NAIK", and the same struck through */
export const papanSewaTex = (batal: boolean) => signTex(`s2ep3-papan-${batal ? "batal" : "naik"}`, 512, 512, (g, s) => {
  g.fillStyle = "#2f4a3c"; g.fillRect(0, 0, s, s);
  g.strokeStyle = "#8a5a3a"; g.lineWidth = s * 0.03; g.strokeRect(0, 0, s, s);
  g.textAlign = "center"; g.textBaseline = "middle";
  const text = (t: string, y: number, size: number, color: string) => { g.fillStyle = color; g.font = `bold ${Math.round(s * size)}px sans-serif`; g.fillText(t, s / 2, s * y); };
  text("KOS ANGKER", 0.2, 0.1, "#fffdf6");
  text("SEWA", 0.47, 0.24, batal ? "#8f9c8f" : "#ffd85c");
  text("NAIK", 0.76, 0.24, batal ? "#8f9c8f" : "#ffd85c");
  if (batal) { g.strokeStyle = "#ff4055"; g.lineWidth = s * 0.04; g.lineCap = "round"; g.beginPath(); g.moveTo(s * 0.1, s * 0.86); g.lineTo(s * 0.9, s * 0.36); g.stroke(); }
});

/** things that ride on a forearm (kept level with upright() from Episode9Set) */
const slot = () => { const s = new THREE.Group(); s.position.set(0, -0.34, 0.08); return s; };
export function mkBantal() {
  const s = slot();
  s.add(mesh(rbox(0.8, 0.5, 0.26, 0.12), toon("#b7ad98"), -0.12, 0.05, 0.22));
  for (const [x, y, r] of [[-0.3, 0.15, 0.09], [0.05, -0.05, 0.12]]) { const n = mesh(sphere(r), toon("#8f8672"), x, y, 0.35); n.scale.z = 0.2; n.castShadow = false; s.add(n); }
  return s;
}
export function mkSarung() {
  const s = slot();
  s.add(mesh(rbox(0.42, 0.1, 0.32, 0.03), toon("#8fd0ff"), 0, 0.02, 0.16), mesh(rbox(0.44, 0.03, 0.06, 0.01), toon("#fffdf6"), 0, 0.08, 0.16));
  return s;
}
/** the pillow hung out in the yard, with a note pinned to it */
export function buildJemurBantal() {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.03, 0.03, 2.6, 8), toon("#6b4a2c"), -1.2, 1.3, 0), mesh(cyl(0.03, 0.03, 2.6, 8), toon("#6b4a2c"), 1.2, 1.3, 0));
  const tali = mesh(cyl(0.01, 0.01, 2.4, 4), toon("#555"), 0, 2.45, 0); tali.rotation.z = Math.PI / 2; g.add(tali);
  g.add(mesh(rbox(0.95, 0.6, 0.26, 0.12), toon("#b7ad98"), 0, 2.1, 0));
  const nota = flat(0.62, 0.26, signTex("s2ep3-tersangka", 372, 156, (c, w, h) => { c.fillStyle = "#fffdf6"; c.fillRect(0, 0, w, h); c.strokeStyle = "#d9382e"; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = "#d9382e"; c.font = "bold 62px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("TERSANGKA", w / 2, h / 2 + 4); }), "s2ep3-tersangka");
  nota.position.set(0, 2.1, 0.14); nota.rotation.z = -0.06; g.add(nota);
  return g;
}
