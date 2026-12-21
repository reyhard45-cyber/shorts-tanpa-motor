// "Warga Bantal": wajah yang digambar ulang tiap frame.
//
// face.ts menyimpan satu gambar jadi per ekspresi (25 buah), mulut bicara cuma dua keadaan dan kedip hidup-mati.
// User, 20 Des 2026: "ekspresinya dibuat dinamis ngga cuma tempelan aja". Di sini wajah adalah sekumpulan angka
// (alis, kelopak, bola mata, bentuk mulut) yang berubah terus, jadi ekspresi berpindah lewat gerak antara:
// ancang-ancang, kebablasan sedikit, lalu diam. Mulut mengikuti huruf hidup kata yang sedang diucapkan, mata
// melirik dan berkedip sendiri. Gaya gambarnya sengaja sama dengan face.ts (mata kacang hitam, alis tebal).
// face.ts tidak diubah: episode lama tetap memakai gambar jadinya.
import * as THREE from "three";
import { FaceSpec } from "./face";

const S = 512;
const INK = "#2b1b17";

export type Muka = {
  /** alis kiri/kanan LAYAR. y: naik (+) atau turun (-), satuan sama dengan browY di face.ts. miring: + ujung dalam naik (cemas), - turun (marah) */
  alisLY: number; alisLM: number; alisRY: number; alisRM: number;
  /** kelopak: 0 tertutup, 1 biasa, sampai 1.5 melotot (matanya ikut membesar) */
  buka: number;
  /** kelopak atas turun 0..1 (malas, curiga) */
  kelopak: number;
  /** kelopak bawah naik 0..1 (mata tersenyum; 1 = lengkung "^") */
  sipit: number;
  /** 1 = mata kacang hitam penuh, 0.2 = titik kecil di tengah putih (kaget, ngeri) */
  iris: number;
  /** arah lirikan -1..1 (x: + kanan layar, y: + bawah) */
  lirikX: number; lirikY: number;
  /** mulut: buka 0..1.4, lebar 0.35..1.7 (1 = biasa), senyum -1..1, bulat 0..1, miring -1..1 (+ sudut kanan layar naik) */
  mulutBuka: number; mulutLebar: number; senyum: number; bulat: number; miring: number;
  /** gigi atas terlihat 0..1, bibir bergetar 0..1 */
  gigi: number; getar: number;
  /** rona pipi (1 = biasa), keringat 0..1, bayangan ngeri 0..1 */
  pipi: number; keringat: number; bayang: number;
  /** ukuran seluruh fitur (1.2 = biasa) dan gesernya di kanvas (px): dipakai untuk paralaks waktu kepala menoleh */
  besar: number; dx: number; dy: number;
  /** regang wajah (1 = biasa): gepeng waktu kepala bantal ditekan */
  regangX: number; regangY: number;
  /** mengunyah 0..1 (fase lewat `fase`), garis kerut bantal di pipi 0..1 pada sisi -1 (kiri layar) atau 1 */
  kunyah: number; kerut: number; kerutSisi: number;
  /** jam untuk gerak berulang (kunyah, getar): biasanya nomor frame */
  fase: number;
};

export const DASAR: Muka = {
  alisLY: 0, alisLM: 0, alisRY: 0, alisRM: 0,
  buka: 1, kelopak: 0, sipit: 0, iris: 1, lirikX: 0, lirikY: 0,
  mulutBuka: 0, mulutLebar: 0.75, senyum: 0, bulat: 0, miring: 0, gigi: 0, getar: 0,
  pipi: 1, keringat: 0, bayang: 0, besar: 1.2, dx: 0, dy: 0, regangX: 1, regangY: 1,
  kunyah: 0, kerut: 0, kerutSisi: 1, fase: 0,
};

const alis = (y: number, m: number): Partial<Muka> => ({ alisLY: y, alisRY: y, alisLM: m, alisRM: m });

/** raut dasar. Yang bertanda (baru) tidak ada di face.ts: raut "antara" yang dulu tidak bisa digambar */
export const RAUT: Record<string, Partial<Muka>> = {
  netral: {},
  senyum: { ...alis(0.01, 0.05), senyum: 0.7, sipit: 0.22, pipi: 1.2, mulutLebar: 0.95 },
  ketawa: { ...alis(0.03, 0.12), mulutBuka: 0.9, mulutLebar: 1.4, senyum: 0.9, sipit: 1, gigi: 0.8, pipi: 1.4 },
  kaget: { ...alis(0.07, 0.05), buka: 1.3, iris: 0.42, mulutBuka: 0.55, bulat: 0.9, mulutLebar: 0.7 },
  melotot: { ...alis(0.13, 0.1), buka: 1.5, iris: 0.2, mulutBuka: 1.3, mulutLebar: 1.1, keringat: 1, besar: 1.36 },
  sedih: { ...alis(0, 0.45), senyum: -0.6 },
  kesal: { ...alis(-0.02, -0.55), kelopak: 0.45, senyum: -0.6 },
  malas: { ...alis(-0.03, 0), kelopak: 0.5 },
  licik: { ...alis(0.01, -0.3), kelopak: 0.4, senyum: 0.5, miring: 0.8 },
  panik: { ...alis(0.05, 0.5), buka: 1.2, iris: 0.32, getar: 1, mulutLebar: 1.1, keringat: 1 },
  ngeri: { ...alis(0.085, 0.8), buka: 1.3, iris: 0.3, mulutBuka: 0.35, getar: 1, gigi: 0.6, bayang: 1, pipi: 0, keringat: 1, besar: 1.32 },
  cengo: { ...alis(0.08, 0.15), buka: 1.08, iris: 0.26, mulutBuka: 0.3, mulutLebar: 0.5, pipi: 0.8 },
  sinis: { ...alis(-0.02, -0.05), kelopak: 0.66, sipit: 0.25, mulutLebar: 0.4, pipi: 0.6 },
  malu: { ...alis(0.02, 0.5), sipit: 0.92, getar: 0.7, pipi: 2.3 },
  // (baru) satu alis naik, satu turun, mulut mengecil
  bingung: { alisLY: 0.085, alisLM: 0.1, alisRY: -0.015, alisRM: -0.28, mulutLebar: 0.48, senyum: -0.18 },
  // (baru) mata menyipit dari atas dan bawah, mulut miring
  curiga: { alisLY: 0.035, alisLM: -0.15, alisRY: -0.025, alisRM: -0.3, kelopak: 0.36, sipit: 0.22, mulutLebar: 0.55, miring: -0.6 },
  // (baru) alis terangkat di tengah, mulut siap membantah
  protes: { ...alis(0.05, 0.3), buka: 1.08, iris: 0.8, mulutLebar: 0.85, senyum: -0.25 },
  // (baru) pelan-pelan sadar: mata membesar, mulut sedikit terbuka
  sadar: { ...alis(0.075, 0.28), buka: 1.24, iris: 0.5, mulutBuka: 0.18, mulutLebar: 0.55 },
  // (baru) wajah datar yang tidak peduli: kelopak setengah, alis rendah
  datar: { ...alis(-0.035, 0), kelopak: 0.52, mulutLebar: 0.6 },
  // (baru) senyum tipis sebelah
  senyumTipis: { alisLY: 0.03, alisLM: 0, alisRY: -0.02, alisRM: -0.1, kelopak: 0.4, senyum: 0.42, miring: 0.55, mulutLebar: 0.8 },
};

export const raut = (nama: string, tambah: Partial<Muka> = {}): Muka => ({ ...DASAR, ...(RAUT[nama] ?? {}), ...tambah });

const KUNCI = Object.keys(DASAR) as (keyof Muka)[];
/** campuran dua wajah; t boleh di luar 0..1 (ancang-ancang dan kebablasan) */
export function campur(a: Muka, b: Muka, t: number): Muka {
  const o = { ...a };
  for (const k of KUNCI) o[k] = a[k] + (b[k] - a[k]) * t;
  o.kerutSisi = t < 0.5 ? a.kerutSisi : b.kerutSisi;
  o.fase = b.fase;
  return rapikan(o);
}
const jepit = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
function rapikan(m: Muka): Muka {
  m.buka = jepit(m.buka, 0, 1.6); m.kelopak = jepit(m.kelopak, 0, 1); m.sipit = jepit(m.sipit, 0, 1); m.iris = jepit(m.iris, 0.16, 1);
  m.mulutBuka = jepit(m.mulutBuka, 0, 1.5); m.mulutLebar = jepit(m.mulutLebar, 0.3, 1.8); m.bulat = jepit(m.bulat, 0, 1);
  m.gigi = jepit(m.gigi, 0, 1); m.getar = jepit(m.getar, 0, 1); m.pipi = jepit(m.pipi, 0, 2.6); m.keringat = jepit(m.keringat, 0, 1);
  m.bayang = jepit(m.bayang, 0, 1); m.kunyah = jepit(m.kunyah, 0, 1); m.kerut = jepit(m.kerut, 0, 1);
  return m;
}

// ---------- garis waktu raut ----------
/** raut `muka` mulai dituju di frame `f`. lama = panjang perpindahan (frame), lenting = seberapa kebablasan */
export type Kunci = { f: number; muka: string | Partial<Muka>; lama?: number; lenting?: number };
const jadi = (k: Kunci): Muka => (typeof k.muka === "string" ? raut(k.muka) : { ...DASAR, ...k.muka });
/** 0 -> 1 dengan ancang-ancang kecil ke arah berlawanan lalu kebablasan yang meredam */
export function lentur(u: number, lenting = 0.22): number {
  if (u <= 0) return 0;
  if (u < 0.16) return -0.1 * lenting / 0.22 * Math.sin((u / 0.16) * Math.PI);
  const v = (u - 0.16) / 0.84;
  return 1 - Math.exp(-4.6 * v) * Math.cos(7.4 * v) * (1 + (lenting - 0.22) * 2);
}
export function mukaPada(kunci: Kunci[], f: number): Muka {
  let m = jadi(kunci[0]);
  for (let i = 1; i < kunci.length; i++) {
    const k = kunci[i];
    if (f < k.f) break;
    m = campur(m, jadi(k), lentur((f - k.f) / (k.lama ?? 7), k.lenting ?? 0.22));
  }
  return m;
}
/** frame sejak raut terakhir berganti (untuk sentakan badan, bunyi) */
export const sejakKunci = (kunci: Kunci[], f: number) => { let t = 999; for (const k of kunci) if (f >= k.f) t = f - k.f; return t; };

// ---------- lapisan hidup ----------
const acak = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const KEDIP = [0.5, 0.08, 0, 0.22, 0.68];
/** pengali `buka`: kedip alami tiap 2-4 detik, kadang dobel; `paksa` = frame-frame yang wajib kedip (mis. saat raut berganti) */
export function kedip(f: number, seed = 0, paksa: number[] = [], alami = true): number {
  let k = 1;
  const coba = (mulai: number) => { const d = f - mulai; if (d >= 0 && d < KEDIP.length) k = Math.min(k, KEDIP[d]); };
  for (const p of paksa) coba(p);
  if (!alami) return k;
  // jadwal acak yang tetap untuk satu seed: tiap slot 30 frame boleh memulai satu kedip
  for (let s = Math.floor(f / 30) - 1; s <= Math.floor(f / 30); s++) {
    if (s < 0) continue;
    const r = acak(s * 3.3 + seed * 17.7);
    if (r < 0.36) { const mulai = s * 30 + Math.floor(acak(s + seed * 5.1) * 24); coba(mulai); if (r < 0.07) coba(mulai + 7); }
  }
  return k;
}
/** lirikan kecil yang berpindah tiap setengah sampai dua detik: mata tidak pernah benar-benar diam */
export function sakade(f: number, seed = 0): [number, number] {
  const slot = Math.floor(f / 22), r = acak(slot * 1.9 + seed * 9.1);
  const d = f - slot * 22;
  const tuju: [number, number] = r < 0.55 ? [0, 0] : [(acak(slot + seed) - 0.5) * 0.36, (acak(slot * 2.7 + seed) - 0.5) * 0.2];
  const sr = acak((slot - 1) * 1.9 + seed * 9.1);
  const dari: [number, number] = sr < 0.55 ? [0, 0] : [(acak(slot - 1 + seed) - 0.5) * 0.36, (acak((slot - 1) * 2.7 + seed) - 0.5) * 0.2];
  const t = Math.min(1, d / 3);
  return [dari[0] + (tuju[0] - dari[0]) * t, dari[1] + (tuju[1] - dari[1]) * t];
}

// ---------- mulut mengikuti kata ----------
export type Kata = { f: number; e: number; w: string };
type Bentuk = { buka: number; lebar: number; bulat: number };
const HIDUP: Record<string, Bentuk> = {
  a: { buka: 0.92, lebar: 1.05, bulat: 0 }, i: { buka: 0.3, lebar: 1.32, bulat: 0 }, e: { buka: 0.5, lebar: 1.18, bulat: 0 },
  o: { buka: 0.7, lebar: 0.72, bulat: 0.85 }, u: { buka: 0.36, lebar: 0.55, bulat: 1 },
};
const DIAM: Bentuk = { buka: 0, lebar: 0.75, bulat: 0 };
function bentukMentah(kata: Kata[], f: number): Bentuk | null {
  for (const k of kata) {
    if (f < k.f - 1 || f > k.e + 1) continue;
    const huruf = k.w.toLowerCase().replace(/[^a-z]/g, "");
    const suku: { v: string; rapat: boolean }[] = [];
    for (let i = 0; i < huruf.length; i++) if ("aiueo".includes(huruf[i])) suku.push({ v: huruf[i], rapat: i > 0 && "mbp".includes(huruf[i - 1]) });
    if (!suku.length) return { buka: 0.12, lebar: 0.8, bulat: 0 };
    const p = jepit((f - k.f) / Math.max(1, k.e - k.f), 0, 0.999) * suku.length;
    const s = suku[Math.floor(p)], q = p - Math.floor(p);
    const b = HIDUP[s.v];
    // tiap suku kata: mulai rapat (apalagi sesudah m/b/p), terbuka di tengah, mengatup sedikit di ujung
    const amp = s.rapat && q < 0.28 ? 0.04 : 0.45 + 0.55 * Math.sin(Math.min(1, q * 1.25) * Math.PI);
    return { buka: b.buka * amp, lebar: 0.75 + (b.lebar - 0.75) * Math.min(1, amp * 1.3), bulat: b.bulat * Math.min(1, amp * 1.4) };
  }
  return null;
}
/** bentuk mulut di frame f, sudah dihaluskan dengan frame sebelumnya; null kalau tidak sedang bicara */
export function ucap(kata: Kata[], f: number): Bentuk | null {
  const a = bentukMentah(kata, f), b = bentukMentah(kata, f - 1);
  if (!a && !b) return null;
  const x = a ?? DIAM, y = b ?? DIAM;
  return { buka: x.buka * 0.65 + y.buka * 0.35, lebar: x.lebar * 0.65 + y.lebar * 0.35, bulat: x.bulat * 0.65 + y.bulat * 0.35 };
}

export type Hidupkan = {
  f: number; seed?: number;
  /** kata-kata yang diucapkan tokoh ini (frame global) */
  kata?: Kata[];
  /** ke mana mata diarahkan (-1..1); sakade kecil ditambahkan sendiri */
  tatap?: [number, number];
  /** frame yang wajib kedip (orang berkedip waktu memindahkan pandangan dan waktu rautnya berubah) */
  kedipDi?: number[];
  /** kepala menoleh sejauh ini (radian): fitur bergeser sedikit ke arah itu supaya wajah tidak terasa tempelan datar */
  toleh?: number; angguk?: number;
};
/** raut dasar + yang membuatnya hidup: kedip, lirikan, mulut mengikuti kata, paralaks */
export function hidupkan(m: Muka, x: Hidupkan): Muka {
  const o = { ...m, fase: x.f };
  const seed = x.seed ?? 0;
  o.buka *= kedip(x.f, seed, x.kedipDi, o.buka <= 1.15);        // mata yang sedang melotot tidak berkedip sendiri
  const [sx, sy] = sakade(x.f, seed);
  const diam = o.iris < 0.45 ? 0.3 : 1;                         // mata ngeri terpaku, hampir tidak bergerak
  o.lirikX = jepit(o.lirikX + (x.tatap?.[0] ?? 0) + sx * diam, -1, 1);
  o.lirikY = jepit(o.lirikY + (x.tatap?.[1] ?? 0) + sy * diam, -1, 1);
  const u = x.kata ? ucap(x.kata, x.f) : null;
  if (u) {
    // mulut bicara menimpa bukaan raut, tapi lengkung senyum/cemberut dan miringnya tetap milik raut
    o.mulutBuka = Math.max(u.buka, o.mulutBuka * 0.35);
    o.mulutLebar = o.mulutLebar * 0.35 + u.lebar * 0.65 * (0.8 + o.mulutLebar * 0.25);
    o.bulat = Math.max(o.bulat * 0.4, u.bulat);
    o.alisLY += u.buka * 0.012; o.alisRY += u.buka * 0.012;     // alis ikut naik sedikit di suku kata yang terbuka
  }
  o.dx += (x.toleh ?? 0) * 46; o.dy += (x.angguk ?? 0) * 40;
  return rapikan(o);
}

// ---------- menggambar ----------
function gambarMata(g: CanvasRenderingContext2D, x: number, y: number, side: number, m: Muka, lashes: boolean, sparkle: boolean) {
  g.save(); g.translate(x, y);
  g.lineCap = "round"; g.lineJoin = "round";
  const lebar = 1 + 0.38 * Math.max(0, m.buka - 1) / 0.5;                 // melotot: mata membesar
  const rx = 21 * lebar + (1 - m.iris) * 8, ry = 31 * lebar + (1 - m.iris) * 5;
  const o = Math.min(1, m.buka);                                           // 0..1 bukaan kelopak
  if (o < 0.1 || m.sipit > 0.9) {
    // tertutup: lengkung ke bawah untuk kedip, lengkung ke atas untuk mata tersenyum
    g.strokeStyle = INK; g.lineWidth = 10; g.beginPath();
    if (m.sipit > 0.9) g.arc(0, 10, 20, Math.PI * 1.1, Math.PI * 1.9); else g.arc(0, -14, 20, Math.PI * 0.15, Math.PI * 0.85);
    g.stroke(); g.restore(); return;
  }
  const atas = -ry + Math.max(m.kelopak * ry * 1.05, (1 - o) * ry * 1.15);   // tepi kelopak atas
  const bawah = ry - Math.max(m.sipit * ry * 0.95, (1 - o) * ry * 0.75);     // tepi kelopak bawah
  g.save();
  g.beginPath(); g.rect(-rx - 14, atas, rx * 2 + 28, Math.max(2, bawah - atas)); g.clip();
  // putih mata + garis tepi; kacang hitam menutupinya penuh selama iris = 1
  const iris = Math.min(m.iris, 1 - 0.3 * Math.min(1, Math.hypot(m.lirikX, m.lirikY)));
  g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 7;
  g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  const k = (iris - 0.16) / 0.84;                                          // 0 titik .. 1 penuh
  const irx = 6 + (rx + 2 - 6) * k, iry = 6 + (ry + 2 - 6) * k;
  const ix = m.lirikX * Math.max(3, rx - irx + 4), iy = m.lirikY * Math.max(3, ry - iry + 4);
  g.fillStyle = INK; g.beginPath(); g.ellipse(ix, iy, irx, iry, 0, 0, Math.PI * 2); g.fill();
  if (iris < 0.5) { g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(ix, iy, irx + 6, 0, Math.PI * 2); g.stroke(); }
  // kilau: dua titik putih di kacang hitam, ikut lirikan
  if (k > 0.35) {
    g.fillStyle = "#fff";
    g.beginPath(); g.arc(ix + irx * 0.33, iy - iry * 0.36, 8 * Math.min(1, k * 1.1), 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(ix - irx * 0.29, iy + iry * 0.39, 3.5 * k, 0, Math.PI * 2); g.fill();
    if (sparkle && k > 0.8) { g.beginPath(); for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI * 2, r = j % 2 ? 3 : 9; g.lineTo(ix - 7 + Math.cos(a) * r, iy + 6 + Math.sin(a) * r); } g.closePath(); g.fill(); }
  }
  g.restore();
  // garis kelopak: tebal di atas kalau kelopaknya turun, tipis di bawah kalau matanya menyipit
  g.strokeStyle = INK;
  if (atas > -ry + 4) { g.lineWidth = 8; g.beginPath(); g.moveTo(-rx - 5, atas); g.quadraticCurveTo(0, atas - 3 + m.kelopak * 4, rx + 5, atas); g.stroke(); }
  if (bawah < ry - 4) { g.lineWidth = 6; g.beginPath(); g.moveTo(-rx - 3, bawah); g.quadraticCurveTo(0, bawah - 8 * m.sipit, rx + 3, bawah); g.stroke(); }
  if (lashes) { g.lineWidth = 6; g.beginPath(); g.moveTo(side * (rx - 2), Math.max(atas, -ry * 0.55)); g.lineTo(side * (rx + 12), Math.max(atas, -ry * 0.55) - ry * 0.3); g.stroke(); }
  g.restore();
}

function gambarMulut(g: CanvasRenderingContext2D, m: Muka, lip: string | undefined) {
  const kunyah = m.kunyah * Math.sin(m.fase * 0.62);
  const x = S / 2 + kunyah * 9, y = 330 + m.kunyah * Math.abs(Math.cos(m.fase * 0.62)) * 3;
  const W = 22 * m.mulutLebar * (1 - 0.42 * m.bulat) * (1 + m.kunyah * 0.12 * Math.cos(m.fase * 1.24));
  const naikKa = m.senyum * 11 + m.miring * 11, naikKi = m.senyum * 11 - m.miring * 5;   // sudut kanan/kiri layar naik (px)
  const H = 44 * m.mulutBuka;
  g.save(); g.lineCap = "round"; g.lineJoin = "round";
  if (H < 3.5) {
    // mulut tertutup: satu garis, melengkung menurut senyum, bergerigi kalau bergetar
    g.strokeStyle = lip ?? INK; g.lineWidth = 9; g.beginPath();
    if (m.getar > 0.05) {
      const n = 7;
      for (let i = 0; i <= n; i++) {
        const u = i / n, px = x - W * 1.25 + u * W * 2.5;
        const py = y - (naikKi + (naikKa - naikKi) * u) * (Math.abs(u - 0.5) * 2) + (i % 2 ? -1 : 1) * 5 * m.getar * (0.7 + 0.3 * Math.sin(m.fase * 2.3 + i));
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
    } else {
      g.moveTo(x - W, y - naikKi);
      g.quadraticCurveTo(x, y + m.senyum * 15 + Math.abs(m.miring) * 3, x + W, y - naikKa);
    }
    g.stroke(); g.restore(); return;
  }
  const jalur = () => {
    g.beginPath();
    if (m.bulat > 0.72) { g.ellipse(x, y + H * 0.35, W * 1.05, Math.max(6, H * 0.62), 0, 0, Math.PI * 2); return; }
    const gz = m.getar * 4 * Math.sin(m.fase * 2.3);
    g.moveTo(x - W * 1.15, y - naikKi + gz);
    g.quadraticCurveTo(x, y - 4 - H * 0.12 + m.senyum * 6, x + W * 1.15, y - naikKa - gz);
    g.quadraticCurveTo(x + W * 0.95, y + H * 1.05, x, y + H * 1.12);
    g.quadraticCurveTo(x - W * 0.95, y + H * 1.05, x - W * 1.15, y - naikKi + gz);
    g.closePath();
  };
  g.fillStyle = "#5a1f22"; jalur(); g.fill();
  g.save(); jalur(); g.clip();
  if (H > 13) { g.fillStyle = "#e46a72"; g.beginPath(); g.ellipse(x, y + H * 1.02, W * 0.8, H * 0.42, 0, 0, Math.PI * 2); g.fill(); }
  if (m.gigi > 0.15) { g.fillStyle = "#fff"; g.fillRect(x - W * 1.3, y - 14 - Math.max(naikKa, naikKi), W * 2.6, 13 + 9 * m.gigi + Math.max(naikKa, naikKi)); }
  g.restore();
  g.strokeStyle = lip ?? INK; g.lineWidth = 7; jalur(); g.stroke();
  g.restore();
}

function gambarAlis(g: CanvasRenderingContext2D, x: number, y: number, side: number, tilt: number, color: string) {
  g.save(); g.translate(x, y); g.rotate(side * tilt * 0.6);
  g.strokeStyle = color; g.lineWidth = 13; g.lineCap = "round";
  g.beginPath(); g.moveTo(-22, 3); g.quadraticCurveTo(0, -6, 22, 3); g.stroke();
  g.restore();
}

/** gambar satu wajah ke kanvas 512x512 (dan kanvas bantu `lapis` untuk mata) */
export function gambarMuka(g: CanvasRenderingContext2D, lg: CanvasRenderingContext2D, spec: FaceSpec, m: Muka) {
  const ex = spec.extras ?? {};
  g.resetTransform(); g.globalCompositeOperation = "source-over";
  g.fillStyle = spec.skin; g.fillRect(0, 0, S, S);
  g.translate(256 + m.dx, 280 + m.dy); g.scale(m.besar * m.regangX, m.besar * m.regangY); g.translate(-256, -255);
  // rona pipi; pipi yang sedang mengunyah menggembung bergantian
  const kk = m.kunyah * Math.sin(m.fase * 0.62);
  for (const [cx, sisi] of [[160, -1], [352, 1]] as const) {
    const gembung = 1 + Math.max(0, kk * sisi) * 0.5;
    g.fillStyle = `rgba(240,110,120,${0.32 + Math.max(0, kk * sisi) * 0.12})`;
    g.beginPath(); g.ellipse(cx, 305, 34 * Math.max(0.01, m.pipi) * gembung, 20 * Math.max(0.01, m.pipi) * gembung, 0, 0, Math.PI * 2); g.fill();
    if (m.kunyah > 0.2 && kk * sisi > 0.15) { g.strokeStyle = "rgba(60,30,20,0.4)"; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.arc(cx + sisi * 6, 312, 30 * gembung, sisi > 0 ? -0.5 : Math.PI - 0.6, sisi > 0 ? 0.9 : Math.PI + 0.5 + 0.4); g.stroke(); }
  }
  if (ex.freckles) { g.fillStyle = "rgba(120,70,40,0.5)"; for (const [fx, fy] of [[150, 290], [168, 300], [140, 304], [362, 290], [344, 300], [372, 304]]) { g.beginPath(); g.arc(fx, fy, 4, 0, Math.PI * 2); g.fill(); } }
  if (m.bayang > 0.02) {
    g.save(); g.resetTransform();
    const gr = g.createLinearGradient(0, S * 0.1, 0, S * 0.66);
    gr.addColorStop(0, `rgba(34,42,104,${0.52 * m.bayang})`); gr.addColorStop(0.55, `rgba(40,50,116,${0.32 * m.bayang})`); gr.addColorStop(1, "rgba(40,50,116,0)");
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.restore();
  }
  // mata di lapisan sendiri (potongan kelopak tidak boleh melubangi kulit)
  const ey = 250, exL = 196, exR = 316;
  lg.resetTransform(); lg.clearRect(0, 0, S, S); lg.setTransform(g.getTransform());
  gambarMata(lg, exL, ey, -1, m, !!ex.lashes, !!ex.sparkle);
  gambarMata(lg, exR, ey, 1, m, !!ex.lashes, !!ex.sparkle);
  g.save(); g.resetTransform(); g.drawImage(lg.canvas, 0, 0); g.restore();
  if (ex.bags && m.buka > 0.3 && m.sipit < 0.6) {
    g.strokeStyle = "rgba(90,60,80,0.55)"; g.lineWidth = 5; g.lineCap = "round";
    const turun = 22 + Math.max(0, m.buka - 1) * 26;
    for (const x of [exL, exR]) { g.beginPath(); g.arc(x, ey + turun, 20, Math.PI * 0.25, Math.PI * 0.75); g.stroke(); }
  }
  gambarAlis(g, exL, 192 - m.alisLY * 400, -1, m.alisLM, spec.brow);
  gambarAlis(g, exR, 192 - m.alisRY * 400, 1, m.alisRM, spec.brow);
  g.strokeStyle = "rgba(60,30,20,0.35)"; g.lineWidth = 5; g.lineCap = "round";
  g.beginPath(); g.arc(S / 2, 292, 8, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
  if (ex.kumis) {
    g.fillStyle = "#1d1512"; g.beginPath(); g.moveTo(S / 2, 302);
    g.bezierCurveTo(S / 2 - 30, 290, S / 2 - 70, 300, S / 2 - 76, 326); g.bezierCurveTo(S / 2 - 50, 314, S / 2 - 24, 318, S / 2, 314);
    g.bezierCurveTo(S / 2 + 24, 318, S / 2 + 50, 314, S / 2 + 76, 326); g.bezierCurveTo(S / 2 + 70, 300, S / 2 + 30, 290, S / 2, 302); g.fill();
  }
  gambarMulut(g, m, ex.lipstick);
  if (ex.plester) {
    g.save(); g.translate(355, 280); g.rotate(-0.5);
    g.fillStyle = "#f2c38e"; g.strokeStyle = "rgba(120,80,40,0.6)"; g.lineWidth = 3;
    g.beginPath(); g.roundRect(-32, -11, 64, 22, 10); g.fill(); g.stroke();
    g.fillStyle = "#e3a96d"; g.fillRect(-10, -9, 20, 18); g.restore();
  }
  if (m.keringat > 0.05) {
    g.save(); g.globalAlpha = Math.min(1, m.keringat * 1.4); g.translate(0, (1 - m.keringat) * -14);
    g.fillStyle = "rgba(120,190,245,0.95)";
    g.beginPath(); g.moveTo(392, 150); g.quadraticCurveTo(410, 185, 400, 198); g.quadraticCurveTo(380, 205, 378, 185); g.closePath(); g.fill();
    g.restore();
  }
  if (m.kerut > 0.05) {
    // bantal yang ditekan: garis kerut pendek memancar dari titik lekuk di pipi
    const cx = m.kerutSisi > 0 ? 404 : 108, cy = 300;
    g.save(); g.globalAlpha = Math.min(1, m.kerut * 1.3); g.strokeStyle = "rgba(70,36,26,0.55)"; g.lineWidth = 6; g.lineCap = "round";
    for (const a of [-0.9, -0.3, 0.3, 0.9]) {
      const d = m.kerutSisi > 0 ? Math.PI + a : a, r0 = 14, r1 = 14 + 34 * m.kerut;
      g.beginPath(); g.moveTo(cx + Math.cos(d) * r0, cy + Math.sin(d) * r0); g.quadraticCurveTo(cx + Math.cos(d + 0.15) * (r0 + r1) / 2, cy + Math.sin(d + 0.15) * (r0 + r1) / 2, cx + Math.cos(d) * r1, cy + Math.sin(d) * r1); g.stroke();
    }
    g.restore();
  }
}

/** kanvas wajah milik satu tokoh: digambar ulang lalu dikirim ke GPU tiap frame */
export class KanvasMuka {
  private c = document.createElement("canvas");
  private l = document.createElement("canvas");
  tex: THREE.CanvasTexture;
  constructor() {
    this.c.width = this.c.height = this.l.width = this.l.height = S;
    this.tex = new THREE.CanvasTexture(this.c);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
  }
  gambar(spec: FaceSpec, m: Muka) {
    gambarMuka(this.c.getContext("2d")!, this.l.getContext("2d")!, spec, m);
    this.tex.needsUpdate = true;
  }
}
