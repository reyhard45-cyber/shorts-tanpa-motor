// "Struk dari Besok": luar ruangan. Satu ruas jalan dengan toko 24 jam di satu sisi dan halte di seberangnya,
// supaya "tinggal nyebrang" selalu kelihatan di gambar. Sumbu: jalan membentang sepanjang x; toko di z negatif
// menghadap +z, halte di z positif menghadap -z. Aspal di y 0, trotoar 0.14, lantai halte 0.28 (dua anak tangga).
import * as THREE from "three";
import { cyl, mesh, rbox, sphere, toon } from "../warga/rig";
import { emberPayung, teks } from "./toko";

const acak = (n: number) => { const x = Math.sin(n * 57.3 + 4.7) * 43758.5453; return x - Math.floor(x); };

export const Y_TROTOAR = 0.14, Y_HALTE = 0.28;
/** tinggi dudukan bangku halte di atas lantainya: pas di bawah kaki tokoh yang duduk dengan kaki lurus ke depan */
export const Y_BANGKU = 0.5;

/** payung terbuka; titik asalnya di genggaman */
export function payungTerbuka(warna = "#e5483f"): THREE.Group {
  const g = new THREE.Group();
  const kain = new THREE.Mesh(new THREE.ConeGeometry(0.98, 0.4, 8, 1, true), toon(warna, { side: THREE.DoubleSide, key: "payung-kain-" + warna }));
  kain.position.y = 1.2; kain.castShadow = true; g.add(kain);
  g.add(mesh(cyl(0.016, 0.016, 1.3, 8), toon("#2b2f3a"), 0, 0.72, 0));
  g.add(mesh(sphere(0.035), toon("#2b2f3a"), 0, 1.41, 0));
  const gagang = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16, Math.PI), toon("#2b2f3a")); gagang.rotation.z = Math.PI; gagang.position.set(0.06, 0.07, 0); g.add(gagang);
  return g;
}

/** kardus belanjaan Dina (gula dan kopi); warnanya bisa digelapkan waktu basah */
export function kardus(): { g: THREE.Group; mat: THREE.MeshToonMaterial; gula: THREE.Group } {
  const g = new THREE.Group();
  const mat = toon("#cfa06a", { key: "kardus-dina" }) as THREE.MeshToonMaterial;
  g.add(mesh(rbox(0.66, 0.44, 0.44, 0.03), mat, 0, 0.22, 0));
  g.add(mesh(rbox(0.67, 0.02, 0.09, 0.005), toon("#b98950"), 0, 0.445, 0));
  const label = teks("kardus", 256, 128, (c) => { c.fillStyle = "#fffdf2"; c.fillRect(0, 0, 256, 128); c.fillStyle = "#8a5a3c"; c.font = "bold 64px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("GULA", 128, 44); c.font = "bold 40px sans-serif"; c.fillText("& KOPI", 128, 98); });
  const tempel = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18), new THREE.MeshBasicMaterial({ map: label, toneMapped: false })); tempel.position.set(0, 0.24, 0.222); g.add(tempel);
  // gula yang mengucur dari sudut yang jebol
  const gula = new THREE.Group(); gula.visible = false; g.add(gula);
  gula.add(mesh(cyl(0.022, 0.032, 0.86, 8), toon("#ffffff"), 0.27, -0.43, 0.18));
  gula.add(mesh(cyl(0.02, 0.19, 0.1, 14), toon("#ffffff"), 0.27, -0.83, 0.18));
  return { g, mat, gula };
}

export type Jalan = {
  g: THREE.Group;
  /** dinding belakang halte: dilepas kalau kamera berdiri di belakang halte */
  halteBelakang: THREE.Group;
  /** yang ada di belakang halte (tembok, pohon, gedung): dilepas bersama dinding belakang */
  latarHalte: THREE.Group;
  /** 0 cerah .. 1 mendung tebal; mengembalikan warna langit */
  awan: (k: number) => string;
  hujan: (f: number, deras: number) => void;
  /** aspal dan trotoar menggelap waktu basah: 0..1 */
  basah: (k: number) => void;
  malam: (ya: boolean) => void;
  /** kardus Dina yang ditaruh di bangku, dan payung yang dijemur di lantai halte */
  kardusBangku: THREE.Group;
  payungJemur: THREE.Group;
  /** bukaan tong sampah di depan toko: sasaran lemparan */
  tong: [number, number, number];
};

export function buildJalan(): Jalan {
  const g = new THREE.Group();
  const datar = (warna: string) => new THREE.MeshBasicMaterial({ color: warna, toneMapped: false });

  // ---- aspal, trotoar, zebra cross ----
  const aspalMat = toon("#5d6270", { key: "jalan-aspal" }) as THREE.MeshToonMaterial;
  const trotoarMat = toon("#d9d4cc", { key: "jalan-trotoar" }) as THREE.MeshToonMaterial;
  const aspal = new THREE.Mesh(new THREE.PlaneGeometry(60, 6.6), aspalMat); aspal.rotation.x = -Math.PI / 2; aspal.receiveShadow = true; g.add(aspal);
  for (const [z, d] of [[-6.6, 6.8], [7.6, 8.8]] as const) {
    const t = mesh(rbox(60, Y_TROTOAR, d, 0.03), trotoarMat, 0, Y_TROTOAR / 2, z); t.receiveShadow = true; g.add(t);
  }
  const garis = toon("#f4f2ea");
  for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.46), garis); s.rotation.x = -Math.PI / 2; s.position.set(0, 0.006, -2.76 + i * 0.92); s.receiveShadow = true; g.add(s); }
  for (let i = -6; i <= 6; i++) { if (Math.abs(i) < 2) continue; const s = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.14), garis); s.rotation.x = -Math.PI / 2; s.position.set(i * 3.2, 0.006, 0); g.add(s); }

  // ---- toko 24 jam dari luar ----
  const toko = new THREE.Group(); toko.position.z = -6.4; g.add(toko);
  const kusen = toon("#2b2f3a");
  toko.add(mesh(rbox(10.4, 0.6, 0.3, 0.02), toon("#efe7d8"), 0, Y_TROTOAR + 0.3, 0));
  toko.add(mesh(rbox(10.4, 1.15, 0.5, 0.04), toon("#c9302c"), 0, 4.25, 0.05));
  const nama = teks("papan-toko", 1024, 128, (c) => { c.fillStyle = "#c9302c"; c.fillRect(0, 0, 1024, 128); c.fillStyle = "#fff"; c.font = "bold 96px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("TOKO 24 JAM", 512, 68); });
  const papan = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 0.95), new THREE.MeshBasicMaterial({ map: nama, toneMapped: false })); papan.position.set(0, 4.25, 0.31); toko.add(papan);
  // bagian dalam yang kelihatan dari kaca: rak warna-warni, cukup sebagai gambar
  const isi = teks("toko-dalam", 512, 256, (c) => {
    c.fillStyle = "#fff3d8"; c.fillRect(0, 0, 512, 256);
    const W = ["#e5483f", "#f2b632", "#3f9ad6", "#58b368", "#f08a3c", "#8a63c9", "#e86aa3"];
    for (let r = 0; r < 4; r++) { c.fillStyle = "#e3dccd"; c.fillRect(0, 58 + r * 54, 512, 6); for (let i = 0; i < 26; i++) { c.fillStyle = W[Math.floor(acak(r * 31 + i) * W.length)]; const h = 20 + acak(r * 7 + i * 3) * 22; c.fillRect(6 + i * 19.5, 58 + r * 54 - h, 15, h); } }
  });
  const dalamMat = new THREE.MeshBasicMaterial({ map: isi, toneMapped: false });
  const dalam = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 3.1), dalamMat); dalam.position.set(0, 2.15, -0.05); toko.add(dalam);
  for (const x of [-5.1, -2.9, -0.82, 0.82, 2.9, 5.1]) toko.add(mesh(rbox(0.14, 3.2, 0.22, 0.02), kusen, x, 2.2, 0.08));
  toko.add(mesh(rbox(10.4, 0.16, 0.22, 0.02), kusen, 0, 3.72, 0.08));
  // pintu kaca di tengah, tulisan BUKA
  const buka = teks("buka", 256, 128, (c) => { c.fillStyle = "#2f7a64"; c.fillRect(0, 0, 256, 128); c.fillStyle = "#fff"; c.font = "bold 84px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("BUKA", 128, 68); });
  const tandaBuka = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), new THREE.MeshBasicMaterial({ map: buka, toneMapped: false })); tandaBuka.position.set(0, 2.45, 0.2); toko.add(tandaBuka);
  toko.add(mesh(rbox(0.05, 0.6, 0.06, 0.02), toon("#c9cfd3"), 0.55, 1.4, 0.2));
  toko.add(mesh(rbox(1.7, 0.1, 0.9, 0.02), toon("#8a949c"), 0, Y_TROTOAR + 0.05, 0.5));   // keset
  // tenda bergaris di atas trotoar
  const tendaTex = teks("tenda", 512, 64, (c) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? "#ffffff" : "#e5483f"; c.fillRect(i * 32, 0, 32, 64); } });
  const tenda = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.08, 1.7), toon("#ffffff", { map: tendaTex, key: "tenda-toko" })); tenda.position.set(0, 3.5, 0.95); tenda.rotation.x = 0.2; tenda.castShadow = true; toko.add(tenda);
  // ember payung di kiri pintu, tong sampah di kanannya
  const ember = emberPayung(); ember.position.set(-1.75, Y_TROTOAR, 1.0); toko.add(ember);
  const tongG = new THREE.Group(); tongG.position.set(1.75, Y_TROTOAR, 1.0); toko.add(tongG);
  tongG.add(mesh(cyl(0.3, 0.25, 0.78, 20), toon("#2f7a64"), 0, 0.39, 0));
  tongG.add(mesh(cyl(0.33, 0.33, 0.07, 20), toon("#23564a"), 0, 0.8, 0));
  tongG.add(mesh(cyl(0.24, 0.24, 0.02, 20), toon("#15181f"), 0, 0.84, 0));
  // tetangga kiri dan kanan
  for (const [x, w, h, warna] of [[-10.4, 10, 6.4, "#f1d9c4"], [10.4, 10, 5.4, "#cfe3ee"]] as const) {
    toko.add(mesh(rbox(w, h, 4, 0.05), toon(warna), x, h / 2, -1.6));
    for (let i = 0; i < 6; i++) { const j = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.2), toon("#7d8ea3")); j.position.set(x - 3 + (i % 3) * 3, 1.9 + Math.floor(i / 3) * 2.2, 0.42); toko.add(j); }
  }
  toko.add(mesh(rbox(10.4, 5.0, 3.6, 0.05), toon("#efe7d8"), 0, 2.5, -1.95));
  // lampu jalan
  const tiangLampu = new THREE.Group(); tiangLampu.position.set(4.4, Y_TROTOAR, -3.7); g.add(tiangLampu);
  tiangLampu.add(mesh(cyl(0.07, 0.09, 4.6, 12), toon("#3a3f4c"), 0, 2.3, 0));
  tiangLampu.add(mesh(rbox(0.9, 0.1, 0.24, 0.03), toon("#3a3f4c"), -0.4, 4.6, 0));
  const bohlam = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), datar("#fff1c9")); bohlam.position.set(-0.75, 4.5, 0); tiangLampu.add(bohlam);

  // ---- halte ----
  const halte = new THREE.Group(); g.add(halte);
  const lantai = mesh(rbox(5.8, Y_HALTE - Y_TROTOAR, 2.6, 0.02), toon("#bfc6cc"), 0, (Y_HALTE + Y_TROTOAR) / 2, 5.5); lantai.receiveShadow = true; halte.add(lantai);
  halte.add(mesh(rbox(5.8, 0.03, 0.2, 0.01), toon("#f2b632"), 0, Y_HALTE + 0.012, 4.3));           // garis kuning di tepi: di sinilah Dina terpeleset
  for (const x of [-2.7, 2.7]) for (const z of [4.45, 6.55]) halte.add(mesh(cyl(0.07, 0.07, 3.1, 12), toon("#f4f6f7"), x, Y_HALTE + 1.55, z));
  // atap tidak menjatuhkan bayangan: di bawahnya wajah tokoh jadi gelap dan kusam (kulit dan rambut harus seperti serial)
  const atap = mesh(rbox(6.4, 0.2, 3.0, 0.05), toon("#2f7a64"), 0, Y_HALTE + 3.2, 5.4); atap.castShadow = false; halte.add(atap);
  const lis = mesh(rbox(6.44, 0.3, 0.1, 0.03), toon("#f4f6f7"), 0, Y_HALTE + 3.02, 3.92); lis.castShadow = false; halte.add(lis);   // bayangannya jatuh tepat di separuh bawah wajah orang yang duduk di bangku
  const namaHalte = teks("halte", 512, 96, (c) => { c.fillStyle = "#f4f6f7"; c.fillRect(0, 0, 512, 96); c.fillStyle = "#2f7a64"; c.font = "bold 62px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("HALTE PASAR", 256, 52); });
  const papanHalte = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.29), new THREE.MeshBasicMaterial({ map: namaHalte, toneMapped: false })); papanHalte.rotation.y = Math.PI; papanHalte.position.set(0, Y_HALTE + 3.02, 3.865); halte.add(papanHalte);
  // bangku
  halte.add(mesh(rbox(3.6, 0.1, 0.56, 0.03), toon("#f2b632"), 0, Y_HALTE + Y_BANGKU - 0.05, 6.1));
  for (const x of [-1.5, 1.5]) halte.add(mesh(rbox(0.1, Y_BANGKU - 0.1, 0.46, 0.02), toon("#8a949c"), x, Y_HALTE + (Y_BANGKU - 0.1) / 2, 6.1));
  // dinding belakang: panel bawah, kaca buram, satu poster
  const halteBelakang = new THREE.Group(); halte.add(halteBelakang);
  halteBelakang.add(mesh(rbox(5.4, 1.1, 0.08, 0.02), toon("#2f7a64"), 0, Y_HALTE + 0.55, 6.58));
  const buram = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.7), new THREE.MeshBasicMaterial({ color: "#eaf6ff", transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })); buram.position.set(0, Y_HALTE + 1.95, 6.58); halteBelakang.add(buram);
  const poster = teks("poster-halte", 256, 320, (c) => {
    c.fillStyle = "#ffd85c"; c.fillRect(0, 0, 256, 320); c.fillStyle = "#3a2333"; c.font = "bold 46px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("SEDIA", 128, 64); c.fillText("PAYUNG", 128, 122); c.fillText("SEBELUM", 128, 180); c.fillStyle = "#c9302c"; c.fillText("HUJAN", 128, 250);
  });
  const posterM = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), new THREE.MeshBasicMaterial({ map: poster, toneMapped: false })); posterM.rotation.y = Math.PI; posterM.position.set(-1.85, Y_HALTE + 1.95, 6.53); halteBelakang.add(posterM);
  // rambu bus
  const rambu = new THREE.Group(); rambu.position.set(3.6, Y_TROTOAR, 4.0); halte.add(rambu);
  rambu.add(mesh(cyl(0.045, 0.045, 2.9, 10), toon("#f4f6f7"), 0, 1.45, 0));
  rambu.add(mesh(cyl(0.34, 0.34, 0.05, 24), toon("#3f9ad6"), 0, 2.9, 0)).rotation.x = Math.PI / 2;

  // ---- di belakang halte: tembok, pohon, gedung ----
  const latarHalte = new THREE.Group(); g.add(latarHalte);
  latarHalte.add(mesh(rbox(60, 1.7, 0.3, 0.03), toon("#e9dccb"), 0, 0.99, 8.6));
  for (const [x, s] of [[-6.5, 1.1], [-1.2, 0.9], [4.8, 1.2], [10.5, 1.0], [-12, 1.0]] as const) {
    latarHalte.add(mesh(cyl(0.16, 0.2, 2.6, 10), toon("#8a5a3c"), x, 1.3, 10));
    const daun = mesh(sphere(1.5 * s), toon("#58b368"), x, 3.6, 10); daun.scale.set(1, 0.85, 0.9); latarHalte.add(daun);
    latarHalte.add(mesh(sphere(1.0 * s), toon("#6cc47c"), x + 0.8 * s, 4.3, 9.8));
  }
  for (const [x, w, h, warna] of [[-11, 8, 8, "#f3c9b5"], [-2, 9, 6.2, "#d5e6c8"], [8, 8, 9.5, "#cfd9f0"], [17, 8, 7, "#f1e3b8"]] as const) latarHalte.add(mesh(rbox(w, h, 4, 0.05), toon(warna), x, h / 2, 15));

  // ---- barang yang diletakkan di halte ----
  const kb = kardus(); kb.g.position.set(-1.42, Y_HALTE + Y_BANGKU, 6.1); kb.g.rotation.y = 0.12; kb.g.visible = false; halte.add(kb.g);
  const payungJemur = payungTerbuka(); payungJemur.position.set(2.05, Y_HALTE + 1.02, 5.3); payungJemur.rotation.set(Math.PI * 0.58, 0.4, 0.2); payungJemur.visible = false; halte.add(payungJemur);

  // ---- awan ----
  const awanMat = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
  const awanG = new THREE.Group(); g.add(awanG);
  const gumpal: { m: THREE.Mesh; x: number; z: number }[] = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), awanMat);
    const depanToko = i % 2 === 0;
    const x = -17 + acak(i) * 34, z = depanToko ? -15 - acak(i + 5) * 4 : 20 + acak(i + 5) * 4;
    m.position.set(x, 9.5 + acak(i + 9) * 3.5, z); m.scale.set(3.4 + acak(i + 2) * 2.6, 1.3 + acak(i + 3) * 0.7, 1.6);
    awanG.add(m); gumpal.push({ m, x, z });
  }
  const cerah = new THREE.Color("#8fd0ff"), mendung = new THREE.Color("#6f7d90"), putih = new THREE.Color("#ffffff"), kelabu = new THREE.Color("#59647a"), tmp = new THREE.Color();
  let gelap = false;
  const awan = (k: number) => {
    awanMat.color.copy(putih).lerp(kelabu, k);
    // awan mendung merapat dari kiri dan membesar sampai menutup langit
    gumpal.forEach((a, i) => { a.m.position.x = a.x - (1 - k) * (i % 3 === 0 ? 0 : 9) * (i % 4 < 2 ? 1 : -1); const s = 1 + k * 0.9; a.m.scale.y = (1.3 + acak(i + 3) * 0.7) * s; a.m.scale.x = (3.4 + acak(i + 2) * 2.6) * s; });
    if (gelap) return "#0c1230";
    return "#" + tmp.copy(cerah).lerp(mendung, k).getHexString();
  };

  // ---- hujan ----
  const N = 900;
  const hm = new THREE.MeshBasicMaterial({ color: "#e4edff", transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
  const tetes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.5, 0.014), hm, N); tetes.frustumCulled = false; tetes.visible = false; g.add(tetes);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.1)), S1 = new THREE.Vector3(1, 1, 1), P0 = new THREE.Vector3();
  const hujan = (f: number, deras: number) => {
    tetes.visible = deras > 0.01; if (!tetes.visible) return;
    hm.opacity = 0.5 * Math.min(1, deras * 1.4);
    const n = Math.round(N * Math.min(1, deras)); tetes.count = n;
    for (let i = 0; i < n; i++) {
      const laju = 0.42 + acak(i + 50) * 0.2;
      P0.set(-11 + acak(i + 7) * 22, 9.5 - ((f * laju + acak(i + 20) * 9.5) % 9.5), -8 + acak(i + 3) * 17);
      M.compose(P0, Q, S1); tetes.setMatrixAt(i, M);
    }
    tetes.instanceMatrix.needsUpdate = true;
  };

  const aspalKering = new THREE.Color("#5d6270"), aspalBasah = new THREE.Color("#3f4452"), trKering = new THREE.Color("#d9d4cc"), trBasah = new THREE.Color("#aeb0b3");
  const basah = (k: number) => { aspalMat.color.copy(aspalKering).lerp(aspalBasah, k); trotoarMat.color.copy(trKering).lerp(trBasah, k); };
  const malam = (ya: boolean) => { gelap = ya; awanG.visible = !ya; dalamMat.color.set(ya ? "#ffffff" : "#d9d2c4"); bohlam.visible = ya; };
  malam(false);

  return { g, halteBelakang, latarHalte, awan, hujan, basah, malam, kardusBangku: kb.g, payungJemur, tong: [1.75, Y_TROTOAR + 0.86, -5.4] };
}
