// "Kos Bu Endang" Season 2 Ep 2 "Wajah di Tembok": props. Apri's room with the damp face on the wall (three stages,
// then plastic taped over it, then the plaster opened, then repainted), the balcony above it with Bu Endang's new
// orchid, the board with the paint bill added under "LUNAS", and what people carry (syrup bottle, dipper, plastic roll).
import * as THREE from "three";
import { cyl, mesh, rbox, sphere, toon } from "../warga/rig";
import { flat, signTex } from "./Episode9Set";

type V3 = [number, number, number];
export const KA: V3 = [40, 0, 0];            // Apri's room, built far off to the side
export const WAJAH: V3 = [0.45, 1.85, -2.88];  // centre of the stain on the back wall (room coordinates)
export const MATA: [number, number][] = [[-0.2, 0.17], [0.2, 0.17]];   // the two "eyes", relative to WAJAH
const TEMBOK = "#e9dcc8";

/** the stain: 1 faint, 2 clear, 3 "like a passport photo" */
const wajahTex = (tahap: number) => signTex(`s2ep2-wajah-${tahap}`, 384, 448, (g, w, h) => {
  g.clearRect(0, 0, w, h);   // drawn on a clear plate, so the wall behind it keeps its own light and shadow
  const a = [0, 0.26, 0.5, 0.78][tahap];
  const blot = (x: number, y: number, rx: number, ry: number, k = 1) => {
    const gr = g.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
    gr.addColorStop(0, `rgba(96,84,70,${a * k})`); gr.addColorStop(0.6, `rgba(120,108,90,${a * k * 0.7})`); gr.addColorStop(1, "rgba(120,108,90,0)");
    g.save(); g.translate(x, y); g.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry)); g.translate(-x, -y);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, Math.max(rx, ry), 0, Math.PI * 2); g.fill(); g.restore();
  };
  blot(w / 2, h * 0.5, 170, 205, 0.45);                                  // the head: a wide damp patch
  blot(w * 0.3, h * 0.36, 44, 36, 1.5); blot(w * 0.7, h * 0.36, 44, 36, 1.5);   // eyes
  for (let i = -3; i <= 3; i++) blot(w / 2 + i * 22, h * 0.7 + i * i * 3.2, 20, 14, 1.4);   // a mouth that turns down
  if (tahap >= 2) { blot(w * 0.3, h * 0.47, 9, 40, 1.0); blot(w * 0.7, h * 0.45, 8, 30, 0.8); }   // old runs under the eyes
});
/** the plaster opened under the stain: the wet line stops two fingers above the socket */
const bukaTex = () => signTex("s2ep2-buka", 160, 512, (g, w, h) => {
  g.fillStyle = "#b9785a"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#8f5a42"; g.lineWidth = 4;
  for (let y = 0; y < h; y += 44) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 44) % 2 ? 40 : 0; x < w; x += 80) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 44); g.stroke(); } }
  const gr = g.createLinearGradient(0, 0, 0, h * 0.9); gr.addColorStop(0, "rgba(40,70,110,0.75)"); gr.addColorStop(0.85, "rgba(40,70,110,0.6)"); gr.addColorStop(1, "rgba(40,70,110,0)");
  g.fillStyle = gr; g.fillRect(w * 0.3, 0, w * 0.4, h * 0.9);
});

export function buildKamarApri() {
  const g = new THREE.Group(); g.position.set(...KA);
  // floor and side walls run far past the room both ways, and the walls are tall: no shot ever sees past an edge
  const floor = mesh(new THREE.BoxGeometry(6.4, 0.1, 30), toon("#c79a6b"), 0, -0.05, 0); floor.receiveShadow = true; g.add(floor);
  g.add(mesh(new THREE.BoxGeometry(0.2, 8, 30), toon("#e2d3bd"), -3.2, 4, 0), mesh(new THREE.BoxGeometry(0.2, 8, 30), toon("#e2d3bd"), 3.2, 4, 0));
  // the back wall and everything on it: hidden for shots taken "from the wall", looking back at the people
  const bk = new THREE.Group(); g.add(bk);
  bk.add(mesh(new THREE.BoxGeometry(6.4, 8, 0.2), toon(TEMBOK), 0, 4, -3.0));
  // the wall behind the camera, only shown for those reverse shots
  const depan = mesh(new THREE.BoxGeometry(6.4, 8, 0.2), toon("#dccbb4"), 0, 4, 3.3); g.add(depan);
  // mattress along the left wall, pillow at the far end
  g.add(mesh(rbox(1.5, 0.24, 2.9, 0.08), toon("#f3ede2"), -2.2, 0.12, -1.1), mesh(rbox(1.1, 0.16, 0.5, 0.07), toon("#bcd4ff"), -2.2, 0.32, -2.2));
  g.add(mesh(rbox(1.52, 0.05, 1.3, 0.03), toon("#8fc4a5"), -2.2, 0.26, -0.3));
  // washing hung indoors: the reason he gets the blame
  const jemur = new THREE.Group(); g.add(jemur);
  const tali = mesh(cyl(0.008, 0.008, 2.3, 4), toon("#555"), 2.0, 2.35, -1.7); tali.rotation.z = Math.PI / 2; jemur.add(tali);
  ([[1.25, "#f08a3c", 0.6, 0.7], [2.0, "#fffdf6", 0.65, 0.75], [2.7, "#5b8fd6", 0.5, 0.6]] as [number, string, number, number][]).forEach(([x, c, w, h]) => {
    const kaus = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon(c, { side: THREE.DoubleSide, key: `s2ep2-kaus-${c}` })); kaus.position.set(x, 2.35 - h / 2, -1.7); kaus.castShadow = true; jemur.add(kaus);
  });
  // the stain, one plate per stage
  const wajah = [1, 2, 3].map((t) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.46), toon("#ffffff", { map: wajahTex(t), transparent: true, key: `s2ep2-wajah-${t}` })); m.castShadow = false; m.receiveShadow = false; m.position.set(...WAJAH); bk.add(m); return m; });
  const buka = flat(0.3, 1.0, bukaTex(), "s2ep2-buka"); buka.position.set(WAJAH[0] - 0.2, 1.22, WAJAH[2] + 0.004); bk.add(buka);
  // tears: a bead and the wet line it leaves, clear and red, one pair per eye
  const tetes = MATA.map(([ex, ey]) => {
    const x = WAJAH[0] + ex, y = WAJAH[1] + ey - 0.06;
    const mk = (warna: string) => {
      const butir = mesh(sphere(0.03), new THREE.MeshBasicMaterial({ color: warna }), x, y, WAJAH[2] + 0.03); butir.scale.set(1, 1.35, 0.6); butir.castShadow = false;
      const jejak = mesh(new THREE.BoxGeometry(0.022, 1, 0.004), new THREE.MeshBasicMaterial({ color: warna, transparent: true, opacity: 0.7 }), x, y, WAJAH[2] + 0.012); jejak.castShadow = false;
      bk.add(butir, jejak);
      return { butir, jejak };
    };
    return { y, bening: mk("#9fd0f2"), merah: mk("#d9281e") };
  });
  // the socket under the stain, with his phone on the charger
  const stop = new THREE.Group(); stop.position.set(WAJAH[0] - 0.2, 0.55, WAJAH[2] + 0.02);
  stop.add(mesh(rbox(0.2, 0.2, 0.03, 0.02), toon("#fffdf6"), 0, 0, 0), mesh(rbox(0.09, 0.09, 0.06, 0.02), toon("#2b2b33"), 0, 0, 0.03));
  const kabel = mesh(cyl(0.008, 0.008, 0.5, 6), toon("#2b2b33"), 0.0, -0.27, 0.05); stop.add(kabel);
  const hp = mesh(rbox(0.19, 0.03, 0.36, 0.02), toon("#f08a3c"), 0.05, -0.53, 0.25); hp.rotation.y = 0.3; stop.add(hp);
  stop.add(mesh(rbox(0.15, 0.004, 0.3, 0.01), new THREE.MeshBasicMaterial({ color: "#bfe8ff" }), 0.05, -0.512, 0.25));
  bk.add(stop);
  // plastic taped over the stain, and the droplets that form behind it
  const plastik = new THREE.Group(); plastik.position.set(WAJAH[0], WAJAH[1] + 0.05, WAJAH[2] + 0.02);
  plastik.add(new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshStandardMaterial({ color: "#f4fbff", transparent: true, opacity: 0.28, roughness: 0.15 })));
  for (const [x, y, w, h] of [[0, 0.49, 1.05, 0.08], [0, -0.49, 1.05, 0.08], [-0.49, 0, 0.08, 1.05], [0.49, 0, 0.08, 1.05]]) { const t = mesh(new THREE.BoxGeometry(w, h, 0.004), toon("#d9b56a"), x, y, 0.003); t.castShadow = false; plastik.add(t); }
  const embun = new THREE.Group();
  for (let i = 0; i < 34; i++) { const b = mesh(sphere(0.012 + ((i * 7) % 5) * 0.003), new THREE.MeshBasicMaterial({ color: "#cfeaff" }), -0.4 + ((i * 37) % 80) / 100, -0.4 + ((i * 53) % 80) / 100, -0.006); b.scale.z = 0.4; b.castShadow = false; embun.add(b); }
  plastik.add(embun);
  bk.add(plastik);
  return { g, bk, jemur, depan, wajah, buka, tetes, plastik, embun };
}

/** the balcony above door 3 (x = 1.55 in the courtyard): the new orchid, the crack under it, what runs out */
export const BALKON: V3 = [1.55, 3.51, -3.55];
export function buildBalkon() {
  const g = new THREE.Group();
  const pot = new THREE.Group();
  pot.add(mesh(cyl(0.3, 0.22, 0.42, 18), toon("#c1673f"), 0, 0.21, 0), mesh(cyl(0.31, 0.31, 0.05, 18), toon("#a9552f"), 0, 0.42, 0), mesh(cyl(0.27, 0.27, 0.02, 18), toon("#4a3320"), 0, 0.44, 0));
  const batang = mesh(cyl(0.015, 0.015, 0.8, 6), toon("#4fae5a"), 0, 0.84, 0); batang.rotation.z = 0.12; pot.add(batang);
  for (const [x, z, r] of [[-0.16, 0.05, 0.6], [0.16, -0.04, -0.6], [0, 0.14, 0]]) { const d = mesh(sphere(0.14), toon("#3f9750"), x, 0.52, z); d.scale.set(1.5, 0.25, 0.7); d.rotation.y = r; pot.add(d); }
  for (const [x, y] of [[0.02, 1.2], [0.12, 1.05], [-0.06, 0.95], [0.14, 0.85]]) { const b = mesh(sphere(0.085), toon("#c47ad8"), x, y, 0.03); b.scale.set(1.1, 1, 0.5); pot.add(b); pot.add(mesh(sphere(0.03), toon("#ffd85c"), x, y, 0.07)); }
  const harga = flat(0.24, 0.14, signTex("s2ep2-harga", 192, 112, (c, w, h) => { c.fillStyle = "#fffdf6"; c.fillRect(0, 0, w, h); c.strokeStyle = "#d9382e"; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); c.fillStyle = "#d9382e"; c.font = "bold 44px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("Rp350rb", w / 2, h / 2 + 3); }), "s2ep2-harga");
  harga.position.set(0.02, 0.24, 0.31); pot.add(harga);
  g.add(pot);
  // the crack in the slab, right under where the pot stands
  const retak = new THREE.Group();
  for (const [x, z, r, l] of [[0, 0, 0.5, 0.3], [0.16, 0.12, -0.4, 0.26], [0.32, 0.1, 0.7, 0.22], [-0.12, -0.14, -0.7, 0.2]]) { const s = mesh(new THREE.BoxGeometry(l, 0.006, 0.03), toon("#2b2b33"), x, 0.004, z); s.rotation.y = r; s.castShadow = false; retak.add(s); }
  const tambalan = mesh(rbox(0.75, 0.012, 0.5, 0.005), toon("#b7b2a8"), 0.1, 0.006, 0); tambalan.castShadow = false;
  // what runs out of the pot: a puddle that grows, clear or red
  const mkAir = (warna: string) => { const a = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: warna, transparent: true, opacity: 0.55 })); a.rotation.x = -Math.PI / 2; a.position.y = 0.012; return a; };
  const air = mkAir("#8fc8f0"), airMerah = mkAir("#d9281e");
  g.add(retak, tambalan, air, airMerah);
  return { g, pot, retak, tambalan, air, airMerah };
}

/** under "LUNAS", a new line: the paint bill */
export const papanCatTex = () => signTex("s2ep2-papan-cat", 512, 512, (g, s) => {
  g.fillStyle = "#2f4a3c"; g.fillRect(0, 0, s, s);
  g.strokeStyle = "#8a5a3a"; g.lineWidth = s * 0.03; g.strokeRect(0, 0, s, s);
  g.textAlign = "center"; g.textBaseline = "middle";
  const text = (t: string, y: number, size: number, color: string) => { g.fillStyle = color; g.font = `bold ${Math.round(s * size)}px sans-serif`; g.fillText(t, s / 2, s * y); };
  text("APRI", 0.15, 0.14, "#fffdf6");
  g.save(); g.translate(s * 0.5, s * 0.38); g.rotate(-0.08);
  g.strokeStyle = "#ff4055"; g.lineWidth = s * 0.022; g.strokeRect(-s * 0.3, -s * 0.09, s * 0.6, s * 0.18);
  g.fillStyle = "#ff4055"; g.font = `bold ${Math.round(s * 0.15)}px sans-serif`; g.fillText("LUNAS", 0, s * 0.01); g.restore();
  text("CAT TEMBOK", 0.66, 0.1, "#ffd85c");
  text("Rp400.000", 0.83, 0.13, "#ffd85c");
});

/** things that ride on a forearm (kept level with upright() from Episode9Set) */
const slot = () => { const s = new THREE.Group(); s.position.set(0, -0.34, 0.08); return s; };
export function mkBotol() {
  const s = slot();
  s.add(mesh(cyl(0.075, 0.075, 0.3, 14), toon("#d9281e"), 0, 0.06, 0.14), mesh(cyl(0.03, 0.045, 0.1, 12), toon("#d9281e"), 0, 0.26, 0.14), mesh(cyl(0.035, 0.035, 0.04, 12), toon("#fffdf6"), 0, 0.33, 0.14));
  const label = mesh(cyl(0.077, 0.077, 0.12, 14), toon("#fffdf6"), 0, 0.06, 0.14); s.add(label);
  s.scale.setScalar(1.5);
  return s;
}
export function mkGayung() {
  const s = slot();
  s.add(mesh(cyl(0.13, 0.1, 0.16, 16), toon("#4fb8c9"), 0, 0.06, 0.16));
  const gagang = mesh(rbox(0.05, 0.03, 0.3, 0.01), toon("#4fb8c9"), 0, 0.12, -0.02); s.add(gagang);
  s.scale.setScalar(1.4);
  return s;
}
export function mkPlastik() {
  const s = slot();
  const gulung = mesh(cyl(0.06, 0.06, 0.5, 14), new THREE.MeshStandardMaterial({ color: "#f4fbff", transparent: true, opacity: 0.6, roughness: 0.2 }), 0, 0.08, 0.14); gulung.rotation.z = Math.PI / 2; s.add(gulung);
  const lakban = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.03, 8, 18), toon("#d9b56a")); lakban.position.set(0.2, -0.08, 0.14); s.add(lakban);
  s.scale.setScalar(1.3);
  return s;
}
