// "Kos Bu Endang" Season 2 Ep 3 "Nenek di Belakang Isti": props. Isti's room (it used to be Emak's): her ring light, the
// window with a curtain that does not quite close, the kos name plate on the wall behind her; the outside of that wall
// with a plastic stool under the window; and the man who stands on it.
import * as THREE from "three";
import { Spec, cyl, mesh, rbox, sphere, toon } from "../warga/rig";
import { flat, signTex } from "./Episode9Set";

type V3 = [number, number, number];
export const KI: V3 = [80, 0, 0];      // Isti's room
export const FS: V3 = [120, 0, 0];     // the outside of her wall
export const JX = 1.15;                // on the outside wall her window is at -JX (Apri's, dark, at +JX)
const DINDING = "#f0d9dc";
/** where the window is in her back wall, and how big */
export const JENDELA = { x: -1.05, y: 1.95, w: 1.1, h: 1.4 };

const nakoTutup = () => signTex("s2ep3-nako", 256, 256, (g, w, h) => {
  g.fillStyle = "#8a6a4a"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#6f543a"; for (let y = 6; y < h; y += 28) g.fillRect(8, y, w - 16, 14);
  g.strokeStyle = "#4a3320"; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
});
/** the plate every kos has by the door or on a wall: its name and where it is. The address is made up */
const papanNama = () => signTex("s2ep3-papan-nama", 640, 300, (g, w, h) => {
  g.fillStyle = "#fffdf6"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#2f4a3c"; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = "#2f4a3c"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 86px sans-serif"; g.fillText("KOS BU ENDANG", w / 2, 108);
  g.fillStyle = "#b0433a"; g.font = "bold 50px sans-serif"; g.fillText("Gg. Kenanga No. 7", w / 2, 208);
});
const kainTex = () => signTex("s2ep3-kain", 128, 128, (g, w, h) => {
  g.fillStyle = "#8fc4a5"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 6; for (let x = 10; x < w; x += 26) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x - 8, h); g.stroke(); }
});

export function buildKamarIsti() {
  const g = new THREE.Group(); g.position.set(...KI);
  const floor = mesh(new THREE.BoxGeometry(6.4, 0.1, 30), toon("#b98a62"), 0, -0.05, 0); floor.receiveShadow = true; g.add(floor);
  g.add(mesh(new THREE.BoxGeometry(0.2, 8, 30), toon("#e6ccd0"), -3.2, 4, 0), mesh(new THREE.BoxGeometry(0.2, 8, 30), toon("#e6ccd0"), 3.2, 4, 0));
  // the back wall is built round the window opening
  const { x: wx, y: wy, w: W, h: H } = JENDELA;
  const wall = toon(DINDING);
  g.add(mesh(new THREE.BoxGeometry(6.4, 8 - (wy + H / 2), 0.2), wall, 0, (8 + wy + H / 2) / 2, -3.0), mesh(new THREE.BoxGeometry(6.4, wy - H / 2, 0.2), wall, 0, (wy - H / 2) / 2, -3.0));
  g.add(mesh(new THREE.BoxGeometry(3.2 + wx - W / 2, H, 0.2), wall, (-3.2 + wx - W / 2) / 2, wy, -3.0), mesh(new THREE.BoxGeometry(3.2 - wx - W / 2, H, 0.2), wall, (3.2 + wx + W / 2) / 2, wy, -3.0));
  for (const [x, y, w, h] of [[wx, wy + H / 2 + 0.04, W + 0.16, 0.08], [wx, wy - H / 2 - 0.04, W + 0.3, 0.1], [wx - W / 2 - 0.04, wy, 0.08, H], [wx + W / 2 + 0.04, wy, 0.08, H]]) g.add(mesh(new THREE.BoxGeometry(w, h, 0.26), toon("#8a6a4a"), x, y, -2.98));
  // outside the window: night. On the wet night: wooden shutters
  g.add(mesh(new THREE.BoxGeometry(W + 0.4, H + 0.4, 0.02), new THREE.MeshBasicMaterial({ color: "#0a0e22" }), wx, wy, -3.3));
  const tutup = flat(W, H, nakoTutup(), "s2ep3-nako"); tutup.position.set(wx, wy, -2.93); g.add(tutup);
  // the curtain: two halves on a rod. They never quite meet (setTirai: 0 = the usual gap, 1 = drawn tight)
  const rel = mesh(cyl(0.02, 0.02, W + 0.5, 8), toon("#6b4a2c"), wx, wy + H / 2 + 0.16, -2.84); rel.rotation.z = Math.PI / 2; g.add(rel);
  const kain = toon("#f2a7b8", { side: THREE.DoubleSide, key: "s2ep3-tirai" });
  const tirai = [-1, 1].map((side) => {
    const half = new THREE.Group();
    for (let i = 0; i < 4; i++) { const lip = mesh(rbox(0.16, H + 0.3, 0.07, 0.03), kain, 0, 0, i % 2 ? 0.02 : -0.01); half.add(lip); }
    half.position.set(wx, wy - 0.02, -2.84);
    g.add(half);
    return { half, side };
  });
  const setTirai = (rapat: number) => {
    const celah = 0.14 * (1 - rapat);                       // metres left open in the middle
    for (const { half, side } of tirai) {
      const lebar = (W + 0.24) / 2 - celah / 2;
      half.children.forEach((lip, i) => { lip.position.x = side * (celah / 2 + (i + 0.5) * (lebar / 4)); lip.scale.x = (lebar / 4) / 0.16 * 1.12; });
    }
  };
  setTirai(0);
  // the name plate, and the cloth that hangs over it afterwards
  // (placed where the phone on the stand sees it: above her head, clear of the frame's right edge)
  const papan = flat(1.15, 0.54, papanNama(), "s2ep3-papan-nama"); papan.position.set(0.45, 2.98, -2.88); g.add(papan);
  g.add(mesh(rbox(1.25, 0.64, 0.04, 0.02), toon("#6b4a2c"), 0.45, 2.98, -2.9));
  const tutupPapan = mesh(rbox(1.36, 0.74, 0.05, 0.02), toon("#ffffff", { map: kainTex(), key: "s2ep3-kain" }), 0.45, 2.95, -2.84); g.add(tutupPapan);
  // bed, an old wardrobe that was Emak's, a string of lights
  g.add(mesh(rbox(1.7, 0.5, 2.6, 0.1), toon("#f2a7b8"), 2.1, 0.25, -1.6), mesh(rbox(1.6, 0.14, 2.0, 0.06), toon("#fffdf6"), 2.1, 0.55, -1.4), mesh(rbox(1.2, 0.2, 0.5, 0.08), toon("#ffd85c"), 2.1, 0.66, -2.5));
  // (against the side wall, clear of the window: an arm held out toward the window must not disappear into it)
  g.add(mesh(rbox(1.1, 2.4, 0.6, 0.05), toon("#6b4a2c"), -2.6, 1.2, -2.55), mesh(rbox(0.04, 2.2, 0.02, 0.01), toon("#4a3320"), -2.6, 1.2, -2.24));
  for (let i = 0; i < 9; i++) { const l = mesh(sphere(0.045), new THREE.MeshBasicMaterial({ color: ["#ffd85c", "#ff8fb0", "#8fd0ff"][i % 3] }), 0.5 + i * 0.3, 3.62 - Math.sin((i / 8) * Math.PI) * 0.18, -2.86); l.castShadow = false; g.add(l); }
  // the ring light on its stand, phone in the middle; its ring is lit or dead
  const ring = new THREE.Group(); ring.position.set(0.45, 0, 1.2);
  ring.add(mesh(cyl(0.02, 0.02, 1.35, 8), toon("#2b2b33"), 0, 0.68, 0), mesh(cyl(0.22, 0.26, 0.04, 14), toon("#2b2b33"), 0, 0.02, 0));
  const nyala = new THREE.MeshBasicMaterial({ color: "#fff6d8" });
  const lingkar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 10, 30), nyala); lingkar.position.set(0, 1.6, 0); ring.add(lingkar);
  ring.add(mesh(rbox(0.16, 0.3, 0.03, 0.02), toon("#2b2b33"), 0, 1.6, 0));
  g.add(ring);
  const setRing = (on: boolean) => { nyala.color.set(on ? "#fff6d8" : "#4a4650"); };
  return { g, tutup, ring, setRing, setTirai, tutupPapan };
}

/** the outside of her wall, seen from the strip of ground behind the kos: her window lit behind its curtain, and
 *  under it a red plastic stool that does not belong to the kos */
export function buildFasad() {
  const g = new THREE.Group(); g.position.set(...FS);
  const wall = toon("#b9c4c0");
  const W = 1.4, H = 1.5, wy = 1.9;
  g.add(mesh(new THREE.BoxGeometry(12, 8 - (wy + H / 2), 0.3), wall, 0, (8 + wy + H / 2) / 2, 0), mesh(new THREE.BoxGeometry(12, wy - H / 2, 0.3), wall, 0, (wy - H / 2) / 2, 0));
  g.add(mesh(new THREE.BoxGeometry(6 - JX - W / 2, H, 0.3), wall, -(6 + JX + W / 2) / 2, wy, 0), mesh(new THREE.BoxGeometry(6 - JX - W / 2, H, 0.3), wall, (6 + JX + W / 2) / 2, wy, 0), mesh(new THREE.BoxGeometry(2 * JX - W, H, 0.3), wall, 0, wy, 0));
  g.add(mesh(new THREE.BoxGeometry(12, 0.5, 0.36), toon("#8e9a96"), 0, 0.25, 0));
  const floor = mesh(new THREE.BoxGeometry(14, 0.1, 30), toon("#5f6f62"), 0, -0.05, 12); floor.receiveShadow = true; g.add(floor);
  const celah = new THREE.MeshBasicMaterial({ color: "#fff0c8" });
  for (const s of [-1, 1]) {
    const x = s * JX;
    for (const [dx, dy, w, h] of [[0, H / 2 + 0.05, W + 0.2, 0.1], [0, -H / 2 - 0.06, W + 0.36, 0.12], [-W / 2 - 0.05, 0, 0.1, H], [W / 2 + 0.05, 0, 0.1, H]]) g.add(mesh(new THREE.BoxGeometry(w, h, 0.4), toon("#6b4a2c"), x + dx, wy + dy, 0.02));
    for (const d of [-1, 1]) { const daun = mesh(new THREE.BoxGeometry(W / 2, H, 0.05), toon("#8a6a4a"), x + d * (W / 2 + W / 4 + 0.06), wy, 0.2); daun.castShadow = false; g.add(daun); }
    if (s < 0) {
      // hers: the curtain from behind, glowing with the ring light, and one bright slit where it does not meet
      g.add(mesh(new THREE.BoxGeometry(W, H, 0.04), new THREE.MeshBasicMaterial({ color: "#b8707e" }), x, wy, -0.12));
      const slit = mesh(new THREE.BoxGeometry(0.09, H, 0.05), celah, x, wy, -0.1); slit.castShadow = false; g.add(slit);
    } else {
      g.add(mesh(new THREE.BoxGeometry(W + 0.6, H + 0.6, 0.05), new THREE.MeshBasicMaterial({ color: "#1c1a2a" }), x, wy, -1.6));
    }
  }
  // the stool: under her window, a little to one side of the slit
  const bangku = new THREE.Group(); bangku.position.set(-JX, 0, 0.62);
  const merah = toon("#d8403a");
  bangku.add(mesh(rbox(0.42, 0.05, 0.42, 0.02), merah, 0, 0.46, 0));
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const kaki = mesh(cyl(0.03, 0.04, 0.46, 8), merah, dx * 0.17, 0.23, dz * 0.17); kaki.rotation.set(dz * -0.08, 0, dx * 0.08); bangku.add(kaki); }
  g.add(bangku);
  // sandal prints in the dirt, coming from the left and stopping at the stool
  const tapak = toon("#44503f");
  for (let i = 0; i < 7; i++) { const t = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.012, 14), tapak, -JX - 0.35 - i * 0.42, 0.012, 0.95 + (i % 2) * 0.2 + i * 0.05); t.scale.z = 1.7; t.rotation.y = 1.2; t.castShadow = false; g.add(t); }
  return { g, bangku, wy, H };
}

/** the man at the window: nobody in particular. Dark hoodie, cap-short hair, no name, no line */
export const PENGINTIP: Spec = {
  name: "Orang",
  skin: "#c79670",
  hair: "cepak",
  hairColor: "#17151a",
  top: { color: "#2b2f3a", sleeve: "long", front: "hoodie" },
  bottom: { kind: "pants", color: "#23262e" },
  sandal: "#3a3a42",
  prop: null,
  face: { skin: "#c79670", brow: "#17151a" },
};
