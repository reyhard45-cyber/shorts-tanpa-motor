// "Kos Bu Endang" Ep 10 "Udah Ada yang Bayar": props. The kos courtyard itself is buildKos() (set.ts); what is added
// here is what this story needs: Apri's suitcase and room, his room key, Bu Endang's shopping bag and receipt book, an
// envelope, the terrace table, and the board in three states (as Ep 8 left it, the arrears line struck out, stamped LUNAS).
import * as THREE from "three";
import { cyl, mesh, rbox, sphere, toon } from "../warga/rig";
import { flat, signTex } from "./Episode9Set";

type V3 = [number, number, number];
export const ROOM: V3 = [40, 0, 0];               // Apri's room, built far off to the side
export const TABLE: V3 = [-0.55, 0, -3.45];       // the terrace table

/** 0: "APRI BUKAN MALING · masih nunggak 3 bulan" (the end of Ep 8), 1: the arrears line struck out, 2: stamped LUNAS */
export const boardTex = (state: number) => signTex(`ep10-papan-${state}`, 512, 512, (g, s) => {
  g.fillStyle = "#2f4a3c"; g.fillRect(0, 0, s, s);
  g.strokeStyle = "#8a5a3a"; g.lineWidth = s * 0.03; g.strokeRect(0, 0, s, s);
  g.textAlign = "center"; g.textBaseline = "middle";
  const text = (t: string, y: number, size: number, color: string, rot = 0) => { g.save(); g.translate(s / 2, s * y); g.rotate(rot); g.fillStyle = color; g.font = `bold ${Math.round(s * size)}px sans-serif`; g.fillText(t, 0, 0); g.restore(); };
  text("APRI", 0.19, 0.17, "#fffdf6");
  text("BUKAN MALING", 0.36, 0.085, "#9be8b0");
  text("masih nunggak 3 bulan", 0.51, 0.068, state === 0 ? "#ffd85c" : "#8f9c8f");
  if (state > 0) {
    g.strokeStyle = "#fffdf6"; g.lineWidth = s * 0.018; g.lineCap = "round";
    g.beginPath(); g.moveTo(s * 0.1, s * 0.52); g.lineTo(s * 0.9, s * 0.5); g.stroke();
  }
  if (state === 2) {
    g.save(); g.translate(s * 0.5, s * 0.76); g.rotate(-0.1);
    g.strokeStyle = "#ff4055"; g.lineWidth = s * 0.03; g.strokeRect(-s * 0.38, -s * 0.14, s * 0.76, s * 0.28);
    g.fillStyle = "#ff4055"; g.font = `bold ${Math.round(s * 0.23)}px sans-serif`; g.fillText("LUNAS", 0, s * 0.014);
    g.restore();
  }
});

export function buildKoper(color = "#7cc3b0", trim = "#3c6f63") {
  const g = new THREE.Group();
  const shell = toon(color), dark = toon(trim), metal = toon("#c9ccd1");
  g.add(mesh(rbox(0.55, 0.72, 0.3, 0.07), shell, 0, 0.42, 0));
  for (const x of [-0.14, 0.14]) g.add(mesh(rbox(0.04, 0.7, 0.32, 0.015), dark, x, 0.42, 0));
  g.add(mesh(rbox(0.2, 0.05, 0.06, 0.02), dark, 0, 0.8, 0));
  for (const x of [-0.2, 0.2]) g.add(mesh(cyl(0.012, 0.012, 0.36, 8), metal, x * 0.6, 0.95, -0.11));
  g.add(mesh(rbox(0.3, 0.04, 0.05, 0.02), dark, 0, 1.13, -0.11));
  for (const x of [-0.22, 0.22]) for (const z of [-0.1, 0.1]) { const w = mesh(cyl(0.035, 0.035, 0.03, 12), toon("#2a2a2e"), x, 0.04, z); w.rotation.z = Math.PI / 2; g.add(w); }
  return g;
}

/** Apri's room: the mattress, and (while he packs, Ep 10) a rolled poster and clothes going into the open suitcase */
export function buildRoom(packing = true) {
  const g = new THREE.Group(); g.position.set(...ROOM);
  const floor = mesh(new THREE.BoxGeometry(5.4, 0.1, 6.4), toon("#c79a6b"), 0, -0.05, 0); floor.receiveShadow = true; g.add(floor);
  g.add(mesh(new THREE.BoxGeometry(5.4, 3, 0.2), toon("#e9dcc8"), 0, 1.5, -3.0));
  g.add(mesh(rbox(1.7, 0.24, 3.1, 0.08), toon("#f3ede2"), -1.2, 0.12, -0.6));
  g.add(mesh(rbox(1.0, 0.16, 0.5, 0.07), toon("#bcd4ff"), -1.2, 0.32, -1.75));
  // the suitcase lies open on the floor: two shells, clothes in one of them
  const open = new THREE.Group(); open.position.set(1.0, 0, 0.3); open.rotation.y = -0.25;
  for (const x of [-0.39, 0.39]) open.add(mesh(rbox(0.74, 0.16, 0.56, 0.05), toon("#7cc3b0"), x, 0.08, 0));
  ["#f08a3c", "#5b8fd6", "#fffdf6", "#e0667c"].forEach((c, i) => open.add(mesh(rbox(0.3, 0.07, 0.24, 0.03), toon(c), -0.52 + (i % 2) * 0.3, 0.18, -0.13 + Math.floor(i / 2) * 0.27)));
  if (packing) g.add(open);
  // the rolled poster and the empty glass
  const roll = mesh(cyl(0.06, 0.06, 0.9, 12), toon("#fffdf6"), 0.3, 0.06, 1.5); roll.rotation.z = Math.PI / 2; roll.rotation.y = 0.4; if (packing) g.add(roll);
  g.add(mesh(rbox(1.3, 0.02, 0.9, 0.01), toon("#e57aa0"), -1.2, 0.01, 1.8));
  // a pale rectangle on the wall where the poster was
  g.add(mesh(new THREE.BoxGeometry(1.1, 1.4, 0.02), toon(packing ? "#f5ecdc" : "#5a86b8"), 0.9, 1.7, -2.89));
  return g;
}

export function buildTable() {
  const table = new THREE.Group(); table.position.set(...TABLE);
  const wood = toon("#b98352"), leg = toon("#7a5230");
  table.add(mesh(rbox(1.0, 0.06, 0.6, 0.02), wood, 0, 0.72, 0));
  for (const x of [-0.42, 0.42]) for (const z of [-0.22, 0.22]) table.add(mesh(rbox(0.07, 0.7, 0.07, 0.01), leg, x, 0.35, z));
  return table;
}

/** things that ride on a forearm (kept level with upright() from Episode9Set) */
const slot = () => { const s = new THREE.Group(); s.position.set(0, -0.34, 0.08); return s; };
export function mkKey() {
  const s = slot(); const brass = toon("#e0b84a");
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 8, 18), brass); ring.position.set(0, 0.1, 0.12); s.add(ring);
  s.add(mesh(rbox(0.03, 0.18, 0.02, 0.008), brass, 0, -0.05, 0.12), mesh(rbox(0.07, 0.03, 0.02, 0.006), brass, 0.035, -0.11, 0.12));
  const tag = flat(0.16, 0.12, signTex("ep10-kunci", 128, 96, (c, w, h) => { c.fillStyle = "#e5283c"; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = "bold 72px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("3", w / 2, h / 2 + 4); }), "ep10-kunci");
  tag.position.set(0.12, 0.1, 0.125); s.add(tag);
  s.scale.setScalar(2.3);
  return s;
}
export function mkBag() {
  const s = slot();
  s.add(mesh(rbox(0.46, 0.42, 0.2, 0.05), toon("#4fae5a"), -0.02, -0.34, 0.1));
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.016, 6, 16, Math.PI), toon("#2f7a3c")); strap.position.set(-0.02, -0.12, 0.1); s.add(strap);
  const daun = mesh(sphere(0.1), toon("#8fd46a"), 0.08, -0.1, 0.1); daun.scale.set(1.3, 0.8, 0.8); s.add(daun);
  s.add(mesh(cyl(0.03, 0.03, 0.3, 8), toon("#f3ede2"), -0.12, -0.02, 0.1));
  return s;
}
/** the receipt book, held open toward whoever she shoves it at */
export function mkBook() {
  const s = slot();
  s.add(mesh(rbox(0.4, 0.26, 0.03, 0.01), toon("#3a6fb0"), 0, 0.1, 0.12));
  const page = flat(0.36, 0.22, signTex("ep10-kuitansi-kecil", 256, 160, (c, w, h) => {
    c.fillStyle = "#fff8e4"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#d9382e"; c.font = "bold 30px sans-serif"; c.fillText("KUITANSI", 12, 34);
    c.fillStyle = "#9aa0b4"; for (let i = 0; i < 3; i++) c.fillRect(12, 58 + i * 28, w - 24, 8);
    c.strokeStyle = "#d9382e"; c.lineWidth = 6; c.strokeRect(w - 96, h - 48, 84, 36);
  }), "ep10-kuitansi-kecil");
  page.position.set(0, 0.1, 0.137); s.add(page);
  s.scale.setScalar(1.25);
  return s;
}
export function buildEnvelope() {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.34, 0.2, 0.012, 0.004), toon("#fff8e4"), 0, 0, 0));
  const flap = mesh(rbox(0.34, 0.012, 0.012, 0.003), toon("#d9c7a0"), 0, 0.03, 0.008); flap.castShadow = false; g.add(flap);
  return g;
}
