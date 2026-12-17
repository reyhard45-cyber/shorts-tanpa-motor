// "Kos Bu Endang" Ep 11 "Lowongan dari Bandung": props. The kos courtyard is buildKos() (set.ts); the suitcase, Apri's
// room, the terrace table and the board come from Episode10Set, the stall and the code stand from Episode9Set. New here:
// Bu Endang's rantang, Reza's coffee machine, a glass of es kopi teh, and the terrace kedai of the last scene.
import * as THREE from "three";
import { cyl, mesh, rbox, toon } from "../warga/rig";
import { buildStall, mkStandee } from "./Episode9Set";
import { buildKoper } from "./Episode10Set";

/** rides on a forearm (kept level with upright() from Episode9Set) */
export function mkRantang() {
  const s = new THREE.Group(); s.position.set(0, -0.34, 0.08);
  ["#e8452e", "#ffd85c", "#4fae5a"].forEach((c, i) => s.add(mesh(cyl(0.15, 0.15, 0.13, 18), toon(c), 0, -0.34 + i * 0.135, 0.12)));
  s.add(mesh(cyl(0.155, 0.155, 0.03, 18), toon("#c9ccd1"), 0, 0.05, 0.12));
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.014, 6, 16, Math.PI), toon("#c9ccd1")); h.position.set(0, 0.0, 0.12); s.add(h);
  return s;
}
/** Reza's espresso machine, hugged against his chest */
export function buildMesin() {
  const g = new THREE.Group();
  const steel = toon("#c9ccd1"), dark = toon("#2b2b33");
  g.add(mesh(rbox(0.62, 0.5, 0.42, 0.05), steel, 0, 0.25, 0));
  g.add(mesh(rbox(0.66, 0.08, 0.46, 0.03), dark, 0, 0.54, 0));
  g.add(mesh(rbox(0.5, 0.05, 0.3, 0.02), dark, 0, 0.02, 0.08));
  for (const x of [-0.14, 0.14]) { g.add(mesh(cyl(0.035, 0.03, 0.12, 10), dark, x, 0.2, 0.2)); const k = mesh(cyl(0.02, 0.02, 0.16, 8), toon("#7a5230"), x + 0.08, 0.21, 0.26); k.rotation.z = Math.PI / 2; g.add(k); }
  g.add(mesh(cyl(0.05, 0.05, 0.02, 14), toon("#e5283c"), -0.2, 0.4, 0.215), mesh(cyl(0.05, 0.05, 0.02, 14), toon("#ffd85c"), 0, 0.4, 0.215));
  for (const c of g.children) if ((c as THREE.Mesh).geometry?.type === "CylinderGeometry" && c.position.z > 0.21 && c.position.y > 0.3) c.rotation.x = Math.PI / 2;
  const wand = mesh(cyl(0.012, 0.012, 0.26, 8), steel, 0.27, 0.2, 0.18); wand.rotation.z = 0.35; g.add(wand);
  return g;
}
/** a glass of es kopi teh with a straw */
export function buildGelas() {
  const g = new THREE.Group();
  const isi = mesh(cyl(0.085, 0.065, 0.24, 20), toon("#a0652e"), 0, 0.13, 0); isi.castShadow = false; g.add(isi);
  g.add(mesh(cyl(0.095, 0.072, 0.3, 20), toon("#f4efe8", { transparent: true, opacity: 0.35 }), 0, 0.15, 0));
  const straw = mesh(cyl(0.011, 0.011, 0.42, 8), toon("#e5283c"), 0.02, 0.33, 0); straw.rotation.z = -0.2; g.add(straw);
  return g;
}
/** a week later: the stall on the terrace, the code stand (no sticker this time), Dina's suitcase as a display table */
export function buildKedai() {
  const g = new THREE.Group();
  const stall = buildStall({ key: "kedai-teras", name: "KEDAI DINA", item: "ES KOPI TEH", price: "Rp10.000", cloth: "#8a5a3c", ink: "#fffdf6", awn: ["#8a5a3c", "#fbf3e4"] });
  const standee = mkStandee("dina-asli", "KEDAI DINA", 3); standee.position.set(0.55, 0.855, 0.22); stall.add(standee);
  for (let i = 0; i < 4; i++) { const c = buildGelas(); c.position.set(-0.95 + i * 0.26, 0.855, 0.05 - (i % 2) * 0.16); stall.add(c); }
  g.add(stall);
  const koper = buildKoper("#f2a7b8", "#d9799a"); koper.rotation.z = Math.PI / 2; koper.position.set(2.05, 0.3, 0.2); koper.rotation.y = 0.2; g.add(koper);
  const pot = mesh(cyl(0.14, 0.11, 0.22, 14), toon("#c1673f"), 2.0, 0.71, 0.2); g.add(pot);
  const daun = mesh(new THREE.SphereGeometry(0.2, 12, 10), toon("#4fae5a"), 2.0, 0.95, 0.2); g.add(daun);
  return g;
}
