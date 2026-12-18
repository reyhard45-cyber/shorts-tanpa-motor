// "Kos Bu Endang" Season 2 Ep 1 "Speaker Ketawa Jam Dua": props. The courtyard is buildKos() (set.ts) and the terrace
// kedai is buildKedai() (Episode11Set). New here: the little Bluetooth speaker, the tarp that shuts the kedai, a bag for
// the speaker, and Bu Endang's room with the old photo of Emak.
import * as THREE from "three";
import { cyl, mesh, rbox, toon } from "../warga/rig";
import { flat, signTex } from "./Episode9Set";

type V3 = [number, number, number];
export const KAMAR: V3 = [60, 0, 0];   // Bu Endang's room, built far off to the side

/** the speaker: a small fabric cylinder lying on its side, a ring of light that turns blue when something is connected */
export function buildSpeaker() {
  const g = new THREE.Group();
  const body = mesh(cyl(0.11, 0.11, 0.34, 20), toon("#2b3046"), 0, 0.11, 0); body.rotation.z = Math.PI / 2; g.add(body);
  for (const x of [-0.17, 0.17]) { const cap = mesh(cyl(0.112, 0.112, 0.02, 20), toon("#c9ccd1"), x, 0.11, 0); cap.rotation.z = Math.PI / 2; g.add(cap); }
  const mati = mesh(cyl(0.035, 0.035, 0.012, 14), toon("#5c6274"), 0, 0.11, 0.108); mati.rotation.x = Math.PI / 2; mati.castShadow = false;
  const nyala = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.014, 14), new THREE.MeshBasicMaterial({ color: "#4fb8ff" })); nyala.position.set(0, 0.11, 0.109); nyala.rotation.x = Math.PI / 2;
  g.add(mati, nyala);
  const mic = flat(0.11, 0.043, signTex("s2ep1-mic", 128, 50, (c, w, h) => { c.fillStyle = "#2b3046"; c.fillRect(0, 0, w, h); c.fillStyle = "#c9ccd1"; c.font = "bold 34px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("MIC", w / 2 + 8, h / 2 + 2); c.beginPath(); c.arc(16, h / 2, 6, 0, Math.PI * 2); c.fill(); }), "s2ep1-mic");
  mic.position.set(-0.115, 0.11, 0.113); g.add(mic);
  // a thin plastic bag, shown while Dina hugs the "haunted" speaker
  const kresek = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), new THREE.MeshStandardMaterial({ color: "#f4f6f8", transparent: true, opacity: 0.55, roughness: 0.4 }));
  kresek.scale.set(1.15, 0.85, 0.85); kresek.position.y = 0.12; kresek.visible = false; g.add(kresek);
  return { g, nyala, kresek };
}
/** the blue tarp over the kedai table, and the sign hung on it */
export function buildTerpal() {
  const g = new THREE.Group();
  g.add(mesh(rbox(2.6, 1.0, 1.15, 0.12), toon("#2f7fd0"), 0, 0.52, 0));
  for (const x of [-0.9, 0, 0.9]) { const lipat = mesh(rbox(0.05, 1.0, 1.17, 0.02), toon("#2468b0"), x, 0.52, 0); lipat.castShadow = false; g.add(lipat); }
  const papan = flat(1.1, 0.5, signTex("s2ep1-tutup", 440, 200, (c, w, h) => { c.fillStyle = "#fffdf6"; c.fillRect(0, 0, w, h); c.strokeStyle = "#d9382e"; c.lineWidth = 16; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = "#d9382e"; c.font = "bold 120px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("TUTUP", w / 2, h / 2 + 8); }), "s2ep1-tutup");
  papan.position.set(0, 0.62, 0.59); papan.rotation.z = -0.06; g.add(papan);
  return g;
}
/** Bu Endang's room: bed, fan, and on the wall the old photo of Emak, laughing with her whole face */
export function buildKamarEndang() {
  const g = new THREE.Group(); g.position.set(...KAMAR);
  const floor = mesh(new THREE.BoxGeometry(5.4, 0.1, 6.4), toon("#b98a62"), 0, -0.05, 0); floor.receiveShadow = true; g.add(floor);
  g.add(mesh(new THREE.BoxGeometry(5.4, 3.2, 0.2), toon("#e6d3d8"), 0, 1.6, -3.0));
  g.add(mesh(rbox(2.0, 0.5, 3.0, 0.1), toon("#7a4fa3"), -1.3, 0.25, -1.3), mesh(rbox(1.9, 0.14, 2.2, 0.06), toon("#f3ede2"), -1.3, 0.55, -1.0), mesh(rbox(1.3, 0.2, 0.55, 0.08), toon("#ffd85c"), -1.3, 0.66, -2.4));
  // the fan that drowns out everything outside
  const kipas = new THREE.Group(); kipas.position.set(1.7, 0, -2.2);
  kipas.add(mesh(cyl(0.22, 0.26, 0.06, 16), toon("#c9ccd1"), 0, 0.03, 0), mesh(cyl(0.03, 0.03, 1.1, 8), toon("#c9ccd1"), 0, 0.58, 0));
  const kepala = mesh(cyl(0.34, 0.34, 0.1, 20), toon("#eef1f5"), 0, 1.2, 0.05); kepala.rotation.x = Math.PI / 2; kipas.add(kepala);
  const baling = mesh(rbox(0.56, 0.08, 0.02, 0.01), toon("#4fb8c9"), 0, 1.2, 0.11); kipas.add(baling);
  g.add(kipas);
  const foto = flat(0.9, 1.1, signTex("s2-emak", 360, 440, (c, w, h) => {
    c.fillStyle = "#6b4a2c"; c.fillRect(0, 0, w, h);                       // frame
    c.fillStyle = "#d9c7a0"; c.fillRect(26, 26, w - 52, h - 52);           // faded print
    c.fillStyle = "#b99b6a"; c.beginPath(); c.ellipse(w / 2, h * 0.86, 120, 90, 0, 0, Math.PI * 2); c.fill();       // shoulders
    c.fillStyle = "#c9a074"; c.beginPath(); c.roundRect(w / 2 - 92, h * 0.26, 184, 170, 50); c.fill();              // a pillow head, like everyone here
    c.fillStyle = "#e9e4d8"; c.beginPath(); c.ellipse(w / 2, h * 0.27, 96, 48, 0, Math.PI, 0); c.fill(); c.beginPath(); c.arc(w / 2, h * 0.17, 30, 0, Math.PI * 2); c.fill();   // white hair in a bun
    c.strokeStyle = "#4a3320"; c.lineWidth = 8; c.lineCap = "round";
    for (const x of [-38, 38]) { c.beginPath(); c.arc(w / 2 + x, h * 0.44, 18, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }   // eyes shut with laughing
    c.fillStyle = "#5a1f22"; c.beginPath(); c.moveTo(w / 2 - 50, h * 0.5); c.lineTo(w / 2 + 50, h * 0.5); c.quadraticCurveTo(w / 2 + 44, h * 0.62, w / 2, h * 0.625); c.quadraticCurveTo(w / 2 - 44, h * 0.62, w / 2 - 50, h * 0.5); c.fill();
    c.fillStyle = "#fffdf6"; c.fillRect(w / 2 - 44, h * 0.5, 88, 12);
    c.fillStyle = "rgba(120,90,50,0.18)"; c.fillRect(26, 26, w - 52, h - 52);
  }), "s2-emak");
  foto.position.set(0.75, 1.9, -2.88); g.add(foto);
  return { g, baling };
}
