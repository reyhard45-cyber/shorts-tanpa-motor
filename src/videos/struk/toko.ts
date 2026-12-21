// "Struk dari Besok": toko 24 jam. Satu ruangan yang harus enak dilihat dari dua arah: dari pintu ke kasir
// (rak rokok, kalender sobek, tulisan neon) dan dari balik meja ke pembeli (lorong rak, kaca depan, malam di luar).
// Dinding belakang dan bagian depan ada di grup terpisah supaya kamera bisa "menembus" salah satunya.
import * as THREE from "three";
import { clothTex, cyl, mesh, rbox, sphere, toon } from "../warga/rig";

const acak = (n: number) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };
const WARNA = ["#e5483f", "#f2b632", "#3f9ad6", "#58b368", "#f08a3c", "#8a63c9", "#f7f1e3", "#e86aa3", "#2f7a64", "#ffd85c"];

export const teks = (kunci: string, w: number, h: number, gambar: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  gambar(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  void kunci;
  return t;
};

/** papan rak dengan deretan kotak barang warna-warni */
function rak(panjang: number, tingkat: number, benih: number, dalam = 0.42): THREE.Group {
  const g = new THREE.Group();
  const papan = toon("#eef0ee"), tiang = toon("#c9cfd3");
  for (let i = 0; i < tingkat; i++) {
    const y = 0.35 + i * 0.62;
    g.add(mesh(rbox(panjang, 0.05, dalam, 0.02), papan, 0, y, 0));
    let x = -panjang / 2 + 0.08, k = 0;
    while (x < panjang / 2 - 0.14) {
      const r = acak(benih + i * 31 + k * 7), w = 0.16 + r * 0.2, h = 0.2 + acak(benih + k * 3 + i) * 0.3;
      const kotak = mesh(rbox(w, h, dalam * 0.7, 0.025), toon(WARNA[Math.floor(acak(benih * 2 + k + i * 5) * WARNA.length)]), x + w / 2, y + 0.025 + h / 2, 0.02);
      g.add(kotak);
      x += w + 0.03; k++;
    }
  }
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.06, 0.35 + tingkat * 0.62, dalam, 0.02), tiang, sx * (panjang / 2 + 0.03), (0.35 + tingkat * 0.62) / 2, 0));
  return g;
}

/** ember berisi tiga payung tertutup dengan label harga: ada di dalam toko dan di depan pintunya */
export function emberPayung(): THREE.Group {
  const ember = new THREE.Group();
  ember.add(mesh(cyl(0.3, 0.24, 0.55, 20), toon("#3f9ad6"), 0, 0.275, 0));
  ["#e5483f", "#ffd85c", "#2f7a64"].forEach((c, i) => {
    const p = new THREE.Group(); p.position.set((i - 1) * 0.12, 0.3, (i % 2) * 0.1 - 0.05); p.rotation.z = (i - 1) * 0.16;
    p.add(mesh(cyl(0.065, 0.03, 0.95, 12), toon(c), 0, 0.5, 0));
    p.add(mesh(cyl(0.012, 0.012, 0.3, 8), toon("#2b2f3a"), 0, 1.1, 0));
    const gagang = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 16, Math.PI), toon("#2b2f3a")); gagang.position.set(0.06, 1.25, 0); p.add(gagang);
    ember.add(p);
  });
  const harga = teks("harga", 256, 128, (c) => { c.fillStyle = "#ffd85c"; c.fillRect(0, 0, 256, 128); c.fillStyle = "#23252f"; c.font = "bold 44px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("PAYUNG", 128, 42); c.fillText("Rp35.000", 128, 92); });
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), new THREE.MeshBasicMaterial({ map: harga, side: THREE.DoubleSide }));
  tag.position.set(0, 0.72, 0.33); ember.add(tag);
  return ember;
}

export type Toko = {
  g: THREE.Group;
  /** dinding di belakang kasir: disembunyikan waktu kamera melihat dari balik meja */
  belakang: THREE.Group;
  /** lorong rak, kaca depan, malam */
  depan: THREE.Group;
  meja: THREE.Group;
  /** kertas struk yang menjulur dari printer: skala y 0..1 */
  kertas: THREE.Mesh;
  kilat: THREE.PointLight;
  /** hujan di luar kaca: 0 = tidak ada */
  hujan: (f: number, deras: number) => void;
  /** kalender sobek di dinding: Jumat 20 (malam struk pertama) atau Sabtu 21 */
  hari: (h: "jumat" | "sabtu") => void;
  /** yang terlihat di balik kaca depan */
  luar: (mode: "malam" | "siang" | "hujan") => void;
  /** botol di kulkas minuman: disembunyikan = kulkas kosong, tinggal dua gelas es teh di rak tengah */
  kulkasIsi: THREE.Group;
  /** barang di meja kasir, semuanya mulai tersembunyi kecuali mi */
  barang: { mi: THREE.Group; payung: THREE.Group; plester: THREE.Group; esteh: THREE.Group; uang: THREE.Group };
};

/** segelas es teh plastik dengan sedotan */
export function gelasEsTeh(): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.085, 0.064, 0.24, 20), toon("#c97a22"), 0, 0.12, 0));
  g.add(mesh(cyl(0.09, 0.09, 0.028, 20), toon("#f4f6f7"), 0, 0.25, 0));
  const sedotan = mesh(cyl(0.013, 0.013, 0.26, 8), toon("#2f7a64"), 0.02, 0.33, 0); sedotan.rotation.z = -0.18; g.add(sedotan);
  return g;
}

export function buildToko(): Toko {
  const g = new THREE.Group(), belakang = new THREE.Group(), depan = new THREE.Group(), meja = new THREE.Group();
  g.add(belakang, depan, meja);

  // ---- lantai keramik ----
  const ubin = clothTex("toko-ubin", (c, s) => {
    c.fillStyle = "#e9ecee"; c.fillRect(0, 0, s, s);
    c.fillStyle = "#dfe4e8"; c.fillRect(0, 0, s / 2, s / 2); c.fillRect(s / 2, s / 2, s / 2, s / 2);
    c.strokeStyle = "rgba(120,130,140,0.35)"; c.lineWidth = 3; c.strokeRect(0, 0, s / 2, s / 2); c.strokeRect(s / 2, s / 2, s / 2, s / 2);
  });
  const lt = ubin.clone(); lt.repeat.set(7, 7); lt.needsUpdate = true;
  const lantai = new THREE.Mesh(new THREE.PlaneGeometry(16, 18), toon("#ffffff", { map: lt }));
  lantai.rotation.x = -Math.PI / 2; lantai.position.set(0.5, 0, 1.5); lantai.receiveShadow = true;
  g.add(lantai);
  const dinding = toon("#dcebe4"), dindingBawah = toon("#c7dcd2");
  for (const sx of [-1, 1]) {
    g.add(mesh(rbox(0.2, 4.6, 12, 0.02), dinding, 0.5 + sx * 5.2, 2.3, 1.6));
    g.add(mesh(rbox(0.24, 1.0, 12, 0.02), dindingBawah, 0.5 + sx * 5.2, 0.5, 1.6));
  }

  // ---- dinding belakang kasir ----
  belakang.add(mesh(rbox(10.6, 4.6, 0.2, 0.02), dinding, 0.5, 2.3, -3.35));
  belakang.add(mesh(rbox(10.6, 1.0, 0.24, 0.02), dindingBawah, 0.5, 0.5, -3.33));
  const rakRokok = rak(3.6, 3, 5, 0.3); rakRokok.position.set(2.1, 1.25, -3.1); belakang.add(rakRokok);
  // kalender sobek: HARI INI. Tanggal di struk satu hari sesudahnya
  const lembar = (tgl: string, nama: string) => teks("kalender" + tgl, 256, 320, (c) => {
    c.fillStyle = "#fffdf5"; c.fillRect(0, 0, 256, 320);
    c.fillStyle = "#d63a3a"; c.fillRect(0, 0, 256, 70);
    c.fillStyle = "#fff"; c.font = "bold 40px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("DESEMBER", 128, 37);
    c.fillStyle = "#23252f"; c.font = "bold 170px sans-serif"; c.fillText(tgl, 128, 170);
    c.font = "bold 46px sans-serif"; c.fillStyle = "#d63a3a"; c.fillText(nama, 128, 280);
  });
  const kalJumat = lembar("20", "JUMAT"), kalSabtu = lembar("21", "SABTU");
  const kalMat = new THREE.MeshBasicMaterial({ map: kalJumat, toneMapped: false });
  const kalender = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.78), kalMat);
  const hari = (h: "jumat" | "sabtu") => { const m = h === "jumat" ? kalJumat : kalSabtu; if (kalMat.map !== m) { kalMat.map = m; kalMat.needsUpdate = true; } };
  kalender.position.set(-0.55, 2.55, -3.23); belakang.add(kalender);
  belakang.add(mesh(rbox(0.7, 0.08, 0.05, 0.02), toon("#8a5a3c"), -0.55, 2.97, -3.22));
  // tulisan neon
  const neon = teks("neon", 512, 160, (c) => {
    c.fillStyle = "#12161f"; c.fillRect(0, 0, 512, 160);
    c.font = "bold 92px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    c.shadowColor = "#ff5a7a"; c.shadowBlur = 26; c.fillStyle = "#fff1f4"; c.fillText("BUKA 24 JAM", 256, 84);
  });
  const papanNeon = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.72), new THREE.MeshBasicMaterial({ map: neon, toneMapped: false }));
  papanNeon.position.set(2.1, 3.72, -3.22); belakang.add(papanNeon);
  // jam dinding: hampir tengah malam
  const jam = teks("jam", 256, 256, (c) => {
    c.fillStyle = "#fffdf5"; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill();
    c.strokeStyle = "#23252f"; c.lineWidth = 12; c.beginPath(); c.arc(128, 128, 114, 0, 7); c.stroke();
    c.lineCap = "round"; c.lineWidth = 12; c.beginPath(); c.moveTo(128, 128); c.lineTo(112, 64); c.stroke();
    c.lineWidth = 8; c.beginPath(); c.moveTo(128, 128); c.lineTo(190, 86); c.stroke();
  });
  const jamD = new THREE.Mesh(new THREE.CircleGeometry(0.3, 40), toon("#ffffff", { map: jam }));
  jamD.position.set(-1.9, 3.3, -3.23); belakang.add(jamD);

  // ---- meja kasir ----
  meja.add(mesh(rbox(3.3, 1.2, 0.85, 0.05), toon("#efe7d8"), 1.4, 0.6, -1.0));
  meja.add(mesh(rbox(3.34, 0.2, 0.89, 0.03), toon("#c9302c"), 1.4, 1.02, -1.0));
  meja.add(mesh(rbox(3.34, 0.12, 0.89, 0.03), toon("#c9302c"), 1.4, 0.1, -1.0));
  meja.add(mesh(rbox(3.42, 0.09, 0.97, 0.04), toon("#f6f2ea"), 1.4, 1.245, -1.0));
  // mesin kasir + printer struk
  meja.add(mesh(rbox(0.6, 0.3, 0.5, 0.04), toon("#2b2f3a"), 2.72, 1.44, -1.05));
  const layar = mesh(rbox(0.46, 0.3, 0.05, 0.02), toon("#2b2f3a"), 2.72, 1.75, -1.18);
  layar.rotation.x = -0.25; meja.add(layar);
  const nyala = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.22), new THREE.MeshBasicMaterial({ color: "#7fe0c0", toneMapped: false }));
  nyala.position.set(2.72, 1.752, -1.15); nyala.rotation.x = -0.25; meja.add(nyala);
  meja.add(mesh(rbox(0.3, 0.16, 0.3, 0.03), toon("#3a3f4c"), 2.3, 1.37, -0.92));
  const kertas = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.42), toon("#fffdf2", { side: THREE.DoubleSide, key: "kertas-struk" }));
  kertas.geometry.translate(0, 0.21, 0);
  kertas.position.set(2.3, 1.45, -0.86); kertas.rotation.x = -0.35; meja.add(kertas);
  // toples kerupuk
  meja.add(mesh(cyl(0.2, 0.2, 0.42, 24), toon("#eaf4f7", { transparent: true, opacity: 0.45 }), 0.02, 1.5, -1.05));
  for (let i = 0; i < 5; i++) { const k = mesh(cyl(0.15, 0.15, 0.03, 16), toon("#f6ecd2"), 0.02 + (acak(i) - 0.5) * 0.08, 1.33 + i * 0.07, -1.05 + (acak(i + 9) - 0.5) * 0.08); k.rotation.set(acak(i + 2) * 0.6, 0, acak(i + 4) * 0.6); meja.add(k); }
  meja.add(mesh(cyl(0.21, 0.21, 0.05, 24), toon("#d63a3a"), 0.02, 1.735, -1.05));
  // yang baru dibeli: sebungkus mi instan
  const mi = new THREE.Group(); meja.add(mi);
  const bungkus = mesh(rbox(0.34, 0.07, 0.26, 0.03), toon("#f2b632"), 1.25, 1.325, -0.82); bungkus.rotation.y = 0.3; mi.add(bungkus);
  mi.add(mesh(rbox(0.2, 0.075, 0.12, 0.02), toon("#e5483f"), 1.25, 1.33, -0.82));
  // yang "sudah disiapkan" kasir sebelum Apri bicara. Semuanya di sisi kasir (x sekitar 1,7 sampai 2,1): dari kamera di balik meja
  // barang di depan Apri akan menutupi mulutnya, karena layar tegak itu sempit
  const payung = new THREE.Group(); payung.position.set(1.85, 1.36, -0.66); payung.rotation.set(0, -0.06, -Math.PI / 2);   // gagang ke arah mesin kasir, ujung ke arah pembeli meja.add(payung);
  payung.add(mesh(cyl(0.07, 0.035, 0.95, 12), toon("#e5483f"), 0, 0, 0));
  payung.add(mesh(cyl(0.013, 0.013, 0.3, 8), toon("#2b2f3a"), 0, 0.6, 0));
  const gagangP = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 8, 16, Math.PI), toon("#2b2f3a")); gagangP.position.set(0.06, 0.75, 0); payung.add(gagangP);
  const plester = new THREE.Group(); plester.position.set(1.85, 1.29, -0.7); plester.rotation.y = -0.25; meja.add(plester);
  const tutupPlester = teks("plester", 256, 160, (c) => {
    c.fillStyle = "#f7efe0"; c.fillRect(0, 0, 256, 160); c.fillStyle = "#4fa3d8"; c.fillRect(0, 0, 256, 44);
    c.fillStyle = "#23252f"; c.font = "bold 50px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("PLESTER", 128, 98);
    c.fillStyle = "#e9c9a0"; c.beginPath(); c.roundRect(60, 128, 136, 22, 11); c.fill();
  });
  plester.add(mesh(rbox(0.34, 0.1, 0.22, 0.02), toon("#f7efe0"), 0, 0.05, 0));
  const atasPlester = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.21), new THREE.MeshBasicMaterial({ map: tutupPlester, toneMapped: false })); atasPlester.rotation.x = -Math.PI / 2; atasPlester.position.y = 0.102; plester.add(atasPlester);
  // es teh di sisi pembeli yang jauh dari kasir: di x 1,1 sampai 2,3 gelasnya menutupi wajah kasir dari kamera pembeli
  const esteh = new THREE.Group(); esteh.position.set(0.31, 1.29, -0.74); meja.add(esteh);
  // berjajar depan-belakang, bukan kiri-kanan: dari kamera di balik meja keduanya tetap di tepi layar, tidak menutupi pipi Apri
  for (const dz of [-0.13, 0.13]) { const gl = gelasEsTeh(); gl.position.set(dz * 0.3, 0, dz); esteh.add(gl); }
  const uang = new THREE.Group(); uang.position.set(1.28, 1.295, -0.72); meja.add(uang);
  const lembarUang = (warna: string, x: number, ry: number) => { const u = mesh(rbox(0.32, 0.012, 0.15, 0.004), toon(warna), x, 0, 0); u.rotation.y = ry; uang.add(u); };
  lembarUang("#4fa3d8", 0, 0.2); lembarUang("#58b368", 0.05, -0.15);
  payung.visible = plester.visible = esteh.visible = uang.visible = false;

  // ---- lorong rak, kaca depan, malam ----
  for (const [x, benih] of [[-2.6, 11], [3.4, 23]] as const) {
    const r = rak(3.4, 3, benih); r.rotation.y = Math.PI / 2; r.position.set(x, 0, 3.6); depan.add(r);
    const r2 = rak(3.4, 3, benih + 40); r2.rotation.y = -Math.PI / 2; r2.position.set(x + 0.46, 0, 3.6); depan.add(r2);
  }
  const rakTengah = rak(3.2, 4, 61, 0.46); rakTengah.position.set(1.0, 0, 3.5); rakTengah.rotation.y = Math.PI; depan.add(rakTengah);
  const luarMalam = new THREE.Group(), luarSiang = new THREE.Group(); depan.add(luarMalam, luarSiang);
  for (let i = 0; i < 9; i++) {
    const titik = new THREE.Mesh(new THREE.CircleGeometry(0.1 + acak(i + 300) * 0.16, 16), new THREE.MeshBasicMaterial({ color: ["#ffd9a0", "#ff8f6b", "#9fd0ff", "#fff1c9"][i % 4], transparent: true, opacity: 0.75, toneMapped: false }));
    titik.position.set(-7 + acak(i + 310) * 15, 1.2 + acak(i + 320) * 4.2, 12.8); titik.rotation.y = Math.PI; luarMalam.add(titik);
  }
  // siang: jalan dan halte di seberang (tempat Dina menunggu) kelihatan dari dalam
  const datar = (warna: string) => new THREE.MeshBasicMaterial({ color: warna });
  const aspalLuar = new THREE.Mesh(new THREE.BoxGeometry(40, 0.3, 5.6), datar("#5a5f6c")); aspalLuar.position.set(0.5, 0.0, 9.4); luarSiang.add(aspalLuar);
  const atapHalte = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 1.2), datar("#2f7a64")); atapHalte.position.set(-0.3, 3.1, 12.4); luarSiang.add(atapHalte);
  for (const x of [-2.3, 1.7]) { const tiang = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.0, 0.16), datar("#dfe4e8")); tiang.position.set(x, 1.6, 12.5); luarSiang.add(tiang); }
  const bangkuHalte = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 0.5), datar("#f2b632")); bangkuHalte.position.set(-0.3, 0.9, 12.6); luarSiang.add(bangkuHalte);
  // kulkas minuman di sisi kanan
  // (lokal: muka kulkas menghadap +z; di toko ia menghadap ke tengah ruangan)
  const kulkas = new THREE.Group(); kulkas.position.set(4.75, 0, 0.8); kulkas.rotation.y = -Math.PI / 2; depan.add(kulkas);
  const putih = toon("#f4f6f7");
  kulkas.add(mesh(rbox(1.7, 2.9, 0.1, 0.03), putih, 0, 1.45, -0.35));
  for (const sx of [-1, 1]) kulkas.add(mesh(rbox(0.1, 2.9, 0.8, 0.03), putih, sx * 0.8, 1.45, 0));
  kulkas.add(mesh(rbox(1.7, 0.36, 0.8, 0.03), putih, 0, 0.18, 0));
  kulkas.add(mesh(rbox(1.7, 0.34, 0.8, 0.03), toon("#3f9ad6"), 0, 2.73, 0));
  const dalam = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.2), new THREE.MeshBasicMaterial({ color: "#d4f1ff", toneMapped: false })); dalam.position.set(0, 1.46, -0.29); kulkas.add(dalam);
  const merek = teks("kulkas", 512, 96, (c) => { c.fillStyle = "#3f9ad6"; c.fillRect(0, 0, 512, 96); c.fillStyle = "#fff"; c.font = "bold 58px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("MINUMAN DINGIN", 256, 50); });
  const papanMerek = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.28), new THREE.MeshBasicMaterial({ map: merek, toneMapped: false })); papanMerek.position.set(0, 2.73, 0.405); kulkas.add(papanMerek);
  const kulkasIsi = new THREE.Group(); kulkas.add(kulkasIsi);
  const RAK_Y = [0.4, 0.95, 1.5, 2.05];
  RAK_Y.forEach((y, r) => {
    kulkas.add(mesh(rbox(1.5, 0.04, 0.6, 0.01), toon("#c9d3d9"), 0, y, 0));
    for (let i = 0; i < 7; i++) {
      if (r === 2 && (i === 3 || i === 4)) continue;             // tempat dua gelas es teh
      const x = -0.6 + i * 0.2, w = WARNA[Math.floor(acak(r * 17 + i * 5 + 3) * WARNA.length)];
      kulkasIsi.add(mesh(cyl(0.07, 0.07, 0.3, 14), toon(w), x, y + 0.17, 0.08));
      kulkasIsi.add(mesh(cyl(0.035, 0.05, 0.1, 12), toon("#f4f6f7"), x, y + 0.37, 0.08));
    }
  });
  for (const x of [0.0, 0.2]) { const gl = gelasEsTeh(); gl.position.set(x, RAK_Y[2] + 0.02, 0.1); kulkas.add(gl); }
  const pintuKaca = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.2), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.1, depthWrite: false })); pintuKaca.position.set(0, 1.46, 0.39); kulkas.add(pintuKaca);
  kulkas.add(mesh(rbox(0.05, 0.7, 0.06, 0.02), toon("#8a949c"), 0.66, 1.5, 0.42));
  // kaca depan: kusen, lalu malam biru tua di baliknya
  const kusen = toon("#2b2f3a");
  depan.add(mesh(rbox(10.6, 0.5, 0.2, 0.02), kusen, 0.5, 4.35, 6.3));
  depan.add(mesh(rbox(10.6, 0.3, 0.2, 0.02), kusen, 0.5, 0.15, 6.3));
  for (const x of [-4.7, -1.9, 0.9, 3.0, 5.7]) depan.add(mesh(rbox(0.14, 4.2, 0.2, 0.02), kusen, x, 2.2, 6.3));
  const langitMat = new THREE.MeshBasicMaterial({ color: "#0c1230" });
  const malam = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), langitMat);
  malam.position.set(0.5, 5, 13); malam.rotation.y = Math.PI; depan.add(malam);
  const luar = (mode: "malam" | "siang" | "hujan") => {
    langitMat.color.set(mode === "malam" ? "#0c1230" : mode === "siang" ? "#bfe3ff" : "#8493a6");
    luarMalam.visible = mode === "malam"; luarSiang.visible = mode !== "malam";
  };
  // lampu jalan dan aspal basah di luar
  const lampu = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), new THREE.MeshBasicMaterial({ color: "#ffd9a0", toneMapped: false }));
  lampu.position.set(-3.4, 3.9, 12.6); lampu.rotation.y = Math.PI; luarMalam.add(lampu);
  luarMalam.add(mesh(rbox(0.12, 4, 0.12, 0.02), toon("#1c2038"), -3.4, 2, 12.7));
  luar("malam");
  // ember payung di dekat pintu
  const ember = emberPayung(); ember.position.set(-1.0, 0, 4.9);
  depan.add(ember);

  // ---- lampu neon di langit-langit (terlihat di gambar lebar) ----
  for (const z of [-1.6, 2.2, 5]) {
    const n = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.16), new THREE.MeshBasicMaterial({ color: "#f4fbff", toneMapped: false }));
    n.position.set(0.9, 4.45, z); g.add(n);
  }
  const kilat = new THREE.PointLight("#bcd4ff", 0, 30, 1.2); kilat.position.set(0.5, 3.4, 8.2); g.add(kilat);

  // ---- hujan: garis-garis tipis di luar kaca ----
  const tetes: THREE.Mesh[] = [];
  const hg = new THREE.Group(); depan.add(hg);
  const hm = new THREE.MeshBasicMaterial({ color: "#a9c6ff", transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 340; i++) {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.22 + acak(i) * 0.3), hm);
    t.rotation.z = 0.12; hg.add(t); tetes.push(t);
  }
  hg.visible = false;
  const hujan = (f: number, deras: number) => {
    hg.visible = deras > 0.01; hm.opacity = 0.55 * Math.min(1, deras);
    tetes.forEach((t, i) => {
      const laju = 0.34 + acak(i + 50) * 0.16, x = -2.6 + acak(i + 7) * 5, z = 6.6 + acak(i + 3) * 2.0;
      t.position.set(x, 5.2 - ((f * laju + acak(i + 20) * 6) % 6), z);
      t.visible = acak(i + 90) < deras;
    });
  };
  void sphere;
  return { g, belakang, depan, meja, kertas, kilat, hujan, hari, luar, kulkasIsi, barang: { mi, payung, plester, esteh, uang } };
}
