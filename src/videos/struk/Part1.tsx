// "Struk dari Besok", Part 1: Tiga Barang. Naskah: STRUK-DARI-BESOK.md (disetujui user 21 Des 2026).
// Gaya: klip tes TesGaya.tsx (wajah parametris, kepala bantal penyok, dialog pendek, bunyi dari dunianya sendiri).
// Semua waktu dibaca dari voice_p1.json (tools/voice_struk_p1.py). Selama `voice.sketsa` masih true, suaranya belum
// dibuat dan waktunya perkiraan; begitu suara dibuat, semua potongan dan gerak di bawah ikut bergeser sendiri.
// Set: toko.ts (dalam toko), jalan.ts (toko dari luar, jalan, halte). Mesin bersama: mesin.tsx.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, BlendFunction, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { APRI, DINA, KASIR } from "../warga/cast";
import { ArmPose, Pose, mesh, rbox, sphere, toon } from "../warga/rig";
import { Kunci, Muka, raut } from "../warga/wajah";
import { Cam, V3, bicaraAt, ease, goyangKamera, lerp, lerp3, pulse, seg } from "../kos/S2Engine";
import { CL, Hook, Labels, RED, Subtitle, YELLOW, chip, clamp01, fadeIn, fontFamily, popIn } from "../kos/S2UI";
import voiceJson from "./voice_p1.json";
import { Bantal, Blok, Pemain, Suara, Titik, jalur, mix, pindah, pukul, waktu } from "./mesin";
import { buildToko } from "./toko";
import { Y_HALTE, Y_TROTOAR, buildJalan, kardus, payungTerbuka } from "./jalan";

const voice = voiceJson as unknown as Suara;
export const STRUK_P1_FRAMES = voice.total;
const { S, E, W, kata, bicara } = waktu(voice);

// ---------- waktu ----------
const F = {
  DUA: 98,                          // gambar lebar: siapa di mana
  APRI1: S("sa02") - 6, KASIR1: S("sa03") - 8, APRI2: S("sa04") - 6, KASIR2: S("sa05") - 4,
  APRI3: E("sa05") + 8,             // Apri mencerna: penyok kecil
  BANDING: S("sa06") - 10,          // tanggal struk di sebelah kalender
  APRI4: W("sa06", "besok") - 4,
  KASIR3: S("sa07") - 16,           // kasir akhirnya menoleh
  APRI5: E("sa07") + 12,            // kepala penyok besar
  LUAR: S("sa08") - 28,             // Apri keluar toko
  EMBER: W("sa08", "orang") + 6,    // ember payung di sebelah pintu
  PAGI: S("sa09") - 36,             // Sabtu pagi di halte
  END: voice.total,
};
const SENTAK_KECIL = E("sa05") - 10, SENTAK_BESAR = F.APRI5 + 5;
const LEMPAR = W("sa08", "kubuang") + 3;       // struk yang diremas dilempar ke tong
const GELAP = E("sa10") + 8;                   // langit mulai menggelap
const TETES = S("sa11") + 10;                  // satu tetes di hidung
const DERAS0 = TETES + 12;                     // hujan turun
const ROBEK = S("sa15") - 14;                  // sudut kardus jebol
const K15 = W("sa15", "justru");               // kapuk nongol
const LARI1 = E("sa15") + 6;                   // lari menyeberang
const TOKO1 = S("sa16") - 24;                  // payung sudah di meja
const BALIK = E("sa18") + 14;                  // lari balik dengan payung
const JATUH = S("sa19") - 9;                   // Dina terpeleset
const LARI2 = E("sa22") + 5;
const TOKO2 = S("sa23") - 42;                  // plester sudah di meja
const BANGKU = E("sa24") + 16;                 // hujan reda
const KULKAS = E("sa28") + 8;                  // kulkas kosong
const TOKO3 = S("sa29") - 9;
const DUA_GELAS = W("sa34", "dua") - 3;
const BAYAR = W("sa35", "tiga") - 8;
const CETAK = E("sa37") + 14;                  // printer berbunyi sendiri
const BESOK = S("sa39") - 34;                  // struk hari Minggu memenuhi layar
const P39 = W("sa39", "aku", 1) - 2;           // "Aku belum tahu...": penyok
const AKHIR = E("sa39") + 12;                  // kartu akhir
const GIGIT = [F.KASIR1 + 3, E("sa03") + 4, E("sa07") + 3, E("sa18") + 3, TOKO2 + 4, E("sa24") + 5, E("sa32") + 4, E("sa38") + 8];

const mendung = (f: number) => (f < BANGKU ? ease(seg(f, GELAP, GELAP + 70)) : 0.28);
const deras = (f: number) => (f < BANGKU ? ease(seg(f, DERAS0, DERAS0 + 50)) : 0);
const basah = (f: number) => (f < BANGKU ? ease(seg(f, DERAS0 + 10, DERAS0 + 90)) : 0.85);

// ---------- tempat dan kamera ----------
const AP: V3 = [1.0, 0, 0.45], KS: V3 = [1.55, 0, -2.05];
const AH: V3 = [0.62, Y_HALTE, 5.25], DH: V3 = [-0.62, Y_HALTE, 5.25];     // berdiri di halte, menghadap jalan
const TEPI: V3 = [-0.3, Y_HALTE, 4.5], JATUH_DI: V3 = [-0.3, -0.27, 4.16];  // Dina terduduk di tepi lantai halte
const AJ: V3 = [0.95, Y_TROTOAR, 3.55];                                     // Apri di samping Dina yang jatuh
const AB: V3 = [0.7, Y_HALTE - 0.05, 5.88], DB: V3 = [-0.55, Y_HALTE - 0.05, 5.88]; // duduk di tepi bangku, kaki menggantung
const HADAP = Math.PI;
const dorong = (c: Cam, k = 0.94): Cam => ({ ...c, pos: lerp3(c.look, c.pos, k) });
// dalam toko
const CK: Cam = { pos: [2.3, 1.8, 3.35], look: [1.55, 1.5, -2.05], fov: 30 };
const CA: Cam = { pos: [0.5, 1.98, -5.05], look: [1.0, 1.72, 0.45], fov: 30 };
const CD: Cam = { pos: [3.5, 2.8, 4.1], look: [1.2, 1.45, -1.5], fov: 34 };
const CS: Cam = { pos: [2.45, 1.95, 1.3], look: [2.3, 1.5, -0.95], fov: 30 };
const CM: Cam = { pos: [1.25, 2.4, 2.7], look: [1.72, 1.3, -1.2], fov: 52 };          // meja kasir dan kasirnya (lebar: layar tegak sempit)
const CFR: Cam = { pos: [-1.2, 1.6, 2.0], look: [4.35, 1.45, 0.9], fov: 40 };         // kulkas minuman
const CFR2: Cam = { pos: [1.6, 1.62, 1.0], look: [4.65, 1.62, 0.9], fov: 26 };        // dua gelas di rak tengah
// luar
const CT: Cam = { pos: [0.1, 2.0, 3.6], look: [0.05, 1.7, -5.6], fov: 50 };           // toko dari seberang
const CE: Cam = { pos: [-1.3, 1.55, -1.6], look: [-1.75, 0.95, -5.4], fov: 28 };      // ember payung
const CEH: Cam = { pos: [-1.15, 1.6, -5.9], look: [0.1, 1.75, 5.25], fov: 44 };        // halte dari depan toko, ember payung di depan kamera
const CPV: Cam = { pos: [0.2, 1.95, 3.5], look: [-0.5, 1.9, -5.6], fov: 46 };         // toko dilihat dari halte
const CH2: Cam = { pos: [0, 2.25, -2.2], look: [0, 1.72, 5.25], fov: 38 };            // berdua di halte
const CL1: Cam = { pos: [0, 1.2, 1.6], look: [0, 7.6, -8], fov: 46 };                 // langit di atas toko
const CKD: Cam = { pos: [1.0, 1.35, 1.9], look: [-0.42, 0.98, 4.8], fov: 32 };        // kardus di pelukan Dina
const CSL: Cam = { pos: [0.35, 1.55, -2.9], look: [0.3, 1.15, 4.3], fov: 48 };        // tepi halte dari jalan
const CKN: Cam = { pos: [-1.9, 2.25, 1.6], look: [-0.42, 0.58, 3.95], fov: 30 };      // Dina terduduk, lututnya di tengah gambar
const CDJ: Cam = { pos: [0.5, 2.5, 0.2], look: [-0.3, 1.25, 4.16], fov: 30 };         // Dina mendongak dari bawah
const CTJ: Cam = { pos: [1.7, 1.75, 6.4], look: [0, 1.2, -5.2], fov: 36 };            // Apri lari ke toko, Dina di depan
const CBF: Cam = { pos: [0.08, 1.8, -0.2], look: [0.08, 1.38, 5.9], fov: 44 };        // bangku halte
const CMB: Cam = { pos: [0.3, 2.4, 2.7], look: [0.98, 1.3, -1.2], fov: 52 };          // meja kasir: dua es teh dan uangnya
/** close-up tokoh yang berdiri atau duduk di `p` dilihat dari sisi jalan */
const cuH = (p: V3, sisi: number, turun = 0): Cam => ({ pos: [p[0] + sisi * 0.9, p[1] + 1.95 + turun, p[2] - 5.4], look: [p[0], p[1] + 1.68 + turun, p[2]], fov: 30 });

// ---------- raut ----------
const APRI_RAUT: Kunci[] = [
  { f: 0, muka: "bingung" },
  { f: E("sa03") - 12, muka: "curiga", lama: 9 },
  { f: S("sa04") - 5, muka: "protes", lama: 6 },
  { f: SENTAK_KECIL - 1, muka: "cengo", lama: 5, lenting: 0.36 },
  { f: F.APRI3 + 22, muka: "bingung", lama: 10 },
  { f: F.APRI4 - 6, muka: "sadar", lama: 16 },
  { f: W("sa06", "besok") + 9, muka: "kaget", lama: 6, lenting: 0.3 },
  { f: E("sa06") + 8, muka: "sadar", lama: 12 },
  { f: SENTAK_BESAR, muka: "melotot", lama: 4, lenting: 0.45 },
  { f: SENTAK_BESAR + 24, muka: raut("cengo", { mulutBuka: 0.18 }), lama: 12 },
  // keluar toko: masih kesal, belum percaya
  { f: F.LUAR, muka: raut("sinis", { kelopak: 0.5, senyum: -0.3, mulutLebar: 0.62 }), lama: 1 },
  // Sabtu pagi
  { f: F.PAGI, muka: "netral", lama: 1 },
  { f: S("sa09") + 18, muka: raut("senyum", { senyum: 0.45 }), lama: 12 },
  { f: S("sa10") - 4, muka: "senyum", lama: 8 },
  { f: GELAP + 4, muka: "bingung", lama: 14 },
  { f: TETES, muka: raut("cengo", { buka: 1.02 }), lama: 4, lenting: 0.3 },
  { f: TETES + 18, muka: "datar", lama: 10 },
  { f: S("sa12") + 14, muka: "curiga", lama: 10 },
  { f: S("sa13") - 3, muka: raut("curiga", { senyum: 0.2, kelopak: 0.25 }), lama: 6 },
  { f: S("sa14") + 16, muka: raut("datar", { alisLM: -0.22, alisRM: -0.22, senyum: -0.25 }), lama: 10 },
  { f: ROBEK + 2, muka: "kaget", lama: 5, lenting: 0.3 },
  { f: K15, muka: raut("panik", { getar: 0.5 }), lama: 6 },
  // toko, basah kuyup, payungnya sudah menunggu
  { f: TOKO1, muka: raut("cengo", { mulutBuka: 0.2 }), lama: 1 },
  { f: S("sa17") - 6, muka: "sinis", lama: 8 },
  { f: E("sa18") + 2, muka: "kesal", lama: 8 },
  // balik dengan payung: lega sebentar
  { f: BALIK, muka: raut("senyum", { senyum: 0.4 }), lama: 1 },
  { f: JATUH + 1, muka: "kaget", lama: 4, lenting: 0.35 },
  { f: S("sa20") - 12, muka: raut("sedih", { buka: 1.08 }), lama: 10 },
  { f: W("sa20", "sekali"), muka: "sadar", lama: 14 },
  { f: W("sa20", "benar"), muka: raut("sadar", { getar: 0.5, mulutBuka: 0.08 }), lama: 8 },
  { f: E("sa21") - 2, muka: raut("datar", { alisLM: -0.3, alisRM: -0.3, kelopak: 0.2, senyum: -0.3 }), lama: 8 },
  { f: TOKO2, muka: raut("kesal", { kelopak: 0.3 }), lama: 1 },
  { f: E("sa23") + 3, muka: "curiga", lama: 8 },
  { f: E("sa24") - 6, muka: raut("kesal", { kelopak: 0.55, senyum: -0.45 }), lama: 8 },
  // bangku
  { f: BANGKU, muka: "malas", lama: 1 },
  { f: S("sa25") + 14, muka: "curiga", lama: 10 },
  { f: S("sa26") - 3, muka: raut("curiga", { senyum: 0.12 }), lama: 6 },
  { f: S("sa28") - 4, muka: raut("kesal", { kelopak: 0.25, senyum: -0.4 }), lama: 6 },
  // kulkas kosong
  { f: TOKO3, muka: raut("datar", { alisLM: -0.25, alisRM: -0.25, kelopak: 0.25 }), lama: 1 },
  { f: E("sa30") - 2, muka: "bingung", lama: 8 },
  { f: S("sa31") - 3, muka: raut("protes", { buka: 1 }), lama: 6 },
  { f: E("sa32") - 2, muka: "cengo", lama: 6, lenting: 0.3 },
  { f: S("sa33") - 9, muka: raut("malas", { buka: 0.05, senyum: -0.4, alisLM: 0.25, alisRM: 0.25 }), lama: 9 },
  { f: E("sa34") + 2, muka: raut("sedih", { kelopak: 0.45 }), lama: 12 },
  { f: S("sa35") + 24, muka: raut("malas", { senyum: -0.5, alisLM: 0.3, alisRM: 0.3 }), lama: 16 },
  // struk berikutnya
  { f: S("sa36") + 10, muka: raut("kaget", { mulutBuka: 0.1, buka: 1.18 }), lama: 8 },
  { f: S("sa37") - 3, muka: "protes", lama: 5 },
  { f: CETAK + 6, muka: "cengo", lama: 6, lenting: 0.3 },
  { f: E("sa38") + 6, muka: "sadar", lama: 14 },
  { f: P39, muka: raut("panik", { mulutBuka: 0.25, getar: 0.6 }), lama: 5, lenting: 0.4 },
];
const KASIR_RAUT: Kunci[] = [
  { f: 0, muka: "datar" },
  { f: S("sa05") - 1, muka: raut("datar", { alisLY: 0.06, alisLM: 0.05, kelopak: 0.42 }), lama: 5 },
  { f: E("sa05") + 2, muka: "datar", lama: 9 },
  { f: W("sa07", "besoknya") - 8, muka: "senyumTipis", lama: 20, lenting: 0.1 },
  { f: E("sa07") + 1, muka: raut("senyumTipis", { alisLY: 0.075, senyum: 0.55 }), lama: 8 },
  { f: F.LUAR, muka: "datar", lama: 1 },
  { f: S("sa34") - 2, muka: raut("datar", { alisLY: 0.03, senyum: 0.12 }), lama: 8 },
  { f: E("sa34") + 14, muka: "datar", lama: 10 },
  { f: W("sa36", "besoknya") - 10, muka: "senyumTipis", lama: 18, lenting: 0.1 },
  { f: E("sa36") + 2, muka: raut("senyumTipis", { alisLY: 0.075, senyum: 0.55 }), lama: 8 },
  { f: CETAK, muka: raut("datar", { senyum: 0.15 }), lama: 10 },
];
const DINA_RAUT: Kunci[] = [
  { f: 0, muka: "senyum" },
  { f: W("sa09", "doain") - 4, muka: raut("senyum", { senyum: 0.85, sipit: 0.5 }), lama: 8 },
  { f: E("sa09") + 10, muka: raut("senyum", { senyum: 0.4 }), lama: 12 },
  { f: GELAP + 20, muka: "bingung", lama: 14 },
  { f: S("sa12") - 8, muka: raut("sedih", { buka: 1.1, mulutBuka: 0.1 }), lama: 8 },
  { f: E("sa13") + 2, muka: "bingung", lama: 8 },
  { f: S("sa14") - 2, muka: raut("netral", { alisLY: 0.04, alisRY: 0.04, senyum: 0.1 }), lama: 6 },
  { f: ROBEK, muka: "kaget", lama: 4, lenting: 0.35 },
  { f: ROBEK + 20, muka: "panik", lama: 8 },
  { f: BALIK, muka: raut("senyum", { senyum: 0.8, sipit: 0.4 }), lama: 1 },
  { f: JATUH, muka: "melotot", lama: 3, lenting: 0.4 },
  { f: S("sa19") + 6, muka: raut("sedih", { sipit: 0.9, senyum: -0.5, getar: 0.5 }), lama: 6 },
  { f: S("sa21") - 6, muka: raut("bingung", { senyum: -0.3 }), lama: 10 },
  { f: BANGKU, muka: "malas", lama: 1 },
  { f: S("sa25") + 10, muka: raut("senyum", { senyum: 0.35 }), lama: 10 },
  { f: S("sa27") - 4, muka: "bingung", lama: 6 },
  { f: E("sa28") - 6, muka: raut("bingung", { senyum: 0.25, alisRM: 0 }), lama: 10 },
];
// arah pandang babak 1 (dalam toko): x + kanan layar, y + bawah
const APRI_TATAP: Titik[] = [
  [0, 0.05, 0.72], [S("sa02") + 2, -0.22, 0.02], [W("sa02", "struk") - 2, 0.05, 0.6], [W("sa02", "siapa") + 2, -0.22, 0],
  [E("sa03") - 10, 0.05, 0.66], [S("sa04") - 2, -0.22, 0], [SENTAK_KECIL + 16, 0.3, -0.1], [SENTAK_KECIL + 26, -0.22, 0],
  [F.APRI3 + 22, 0.05, 0.7], [F.APRI4 - 2, 0.42, -0.2], [W("sa06", "besok") + 9, 0.05, 0.55], [E("sa06") + 8, -0.2, 0],
  [SENTAK_BESAR, -0.2, 0], [SENTAK_BESAR + 30, 0.05, 0.6],
];
// kasir: melihat kerupuknya, kecuali di saat-saat ini
const LIHAT: [number, number][] = [[S("sa05") + 1, E("sa05") + 4], [F.KASIR3 + 6, F.LUAR], [S("sa36") - 8, E("sa37") + 6], [S("sa38") - 2, E("sa38") + 26]];
const KASIR_TATAP: Titik[] = [[0, 0.14, 0.8], ...LIHAT.flatMap(([a, b]): Titik[] => [[a, -0.06, 0.03], [b, 0.14, 0.8]])];

// ---------- kepala bantal ----------
const bantalApri = (f: number): Bantal => {
  const kecil = pukul(f - SENTAK_KECIL, 5), besar = pukul(f - SENTAK_BESAR, 2), k15 = pukul(f - K15, 4), p39 = pukul(f - P39, 3);
  const sisa1 = f >= SENTAK_BESAR + 3 && f < F.LUAR ? 0.62 : 0, sisa39 = f >= P39 + 3 ? 0.7 : 0;
  // kehujanan (lari pertama tanpa payung) dan kalah (es teh): kempes
  const kuyup = pulse(f, TOKO1 - 1, E("sa18") + 12, 1) * 0.2 + pulse(f, TOKO2 - 1, E("sa24") + 12, 1) * 0.08;
  const kalah = 0.42 * ease(seg(f, S("sa35") + 8, E("sa35") - 24)) * (1 - ease(seg(f, S("sa37") - 6, S("sa37") + 5)));
  const napas = kuyup + kalah > 0.01 ? Math.sin(f * 0.07) * 0.012 : 0;
  return {
    tekan: 0.14 * kecil + 0.78 * besar + 0.12 * k15 + 0.72 * p39 + kuyup + kalah + napas,
    penyok: Math.max(0.42 * Math.max(0, kecil), 0.9 * Math.max(0, besar), sisa1, 0.4 * Math.max(0, k15), 0.9 * Math.max(0, p39), sisa39),
  };
};

// ---------- pose ----------
const PEGANG: ArmPose = { swing: 0.78, bend: 1.32, raise: 0.04 }, TURUN: ArmPose = { swing: 0.2, bend: 0.5, raise: 0.02 };
const PELUK: ArmPose = { swing: 0.86, bend: 1.12, raise: -0.03 };       // Dina memeluk kardus
const PAYUNG_R: ArmPose = { swing: 0.55, bend: 1.85, raise: 0.02 };     // Apri memegang gagang payung
const LEMAS: ArmPose = { swing: 0.06, bend: 0.14 };
function poseApri1(f: number): Pose {
  const [, ty] = jalur(APRI_TATAP, f);
  const baca = clamp01(ty / 0.7);
  const sodor = Math.max(0, Math.sin(seg(f, W("sa02", "struk") - 4, W("sa02", "struk") + 26) * Math.PI));
  const mundur = Math.max(0, pukul(f - SENTAK_BESAR, 2));
  return {
    headNod: baca * 0.2 - mundur * 0.16, headTurn: -0.06, headTilt: 0.05 * Math.sin(f * 0.04),
    leanFwd: 0.04 + sodor * 0.08 - mundur * 0.14, bob: -mundur * 0.03,
    armR: mix(PEGANG, { swing: 1.15, bend: 0.75, raise: 0.1 }, sodor), armL: { swing: mundur * 0.5, raise: mundur * 0.35, bend: 0.25 + mundur * 0.9 },
  };
}
function poseKasir(f: number): Pose {
  const angkat = Math.max(...LIHAT.map(([a, b]) => pulse(f, a + 3, b, 18)));          // kepala menyusul matanya
  const gigit = Math.max(...GIGIT.map((g) => Math.sin(seg(f, g - 9, g + 5) * Math.PI)));
  const dua = pulse(f, S("sa34") - 4, E("sa34") + 12, 7);                              // "Es teh. Dua.": tangan kiri terangkat, mata tetap di kerupuk
  const bahu = Math.sin(seg(f, S("sa38") - 2, S("sa38") + 22) * Math.PI);              // "Udah kecetak.": angkat bahu
  return {
    headNod: lerp(0.2, 0.02, angkat) + gigit * 0.06, headTurn: lerp(-0.2, 0.03, angkat), headTilt: lerp(0.03, -0.07, angkat), bob: bahu * 0.025,
    armR: mix({ swing: 0.52, bend: 1.5, raise: 0.06 }, { swing: 1.05, bend: 2.25, raise: -0.42 }, gigit),
    armL: mix({ swing: 0.35, bend: 0.55, raise: 0.03 + bahu * 0.2 }, { swing: 1.5, bend: 1.25, raise: 0.3 }, dua),
  };
}

// ---------- blok per tokoh ----------
type Atur = (f: number, d: number) => Blok;
const A_KASIR: [number, number] = [-0.22, 0];
const apri1: Atur = (f) => ({ pos: AP, turn: HADAP, pose: poseApri1(f), tatap: jalur(APRI_TATAP, f), expr: f >= SENTAK_BESAR && f < SENTAK_BESAR + 24 ? "melotot" : f >= SENTAK_KECIL && f < SENTAK_KECIL + 30 ? "kaget" : "netral" });
/** Apri di depan meja kasir pada hari Sabtu */
const apriT = (pose: Pose = {}, tatap: [number, number] = A_KASIR, pos: V3 = AP): Atur => () => ({ pos, turn: HADAP, tatap, pose: { headTurn: -0.06, leanFwd: 0.04, armR: TURUN, armL: { bend: 0.25 }, ...pose } });
const kasirT: Atur = (f) => ({ pos: KS, turn: 0, pose: poseKasir(f), tatap: jalur(KASIR_TATAP, f) });
/** berdiri di halte. `toleh` + = berputar ke kanan layar (dilihat dari jalan) */
const apriH = (pose: Pose = {}, tatap: [number, number] = [0.42, 0.05], pos: V3 = AH, turn = HADAP + 0.22): Atur => () => ({ pos, turn, tatap, pose: { armL: LEMAS, armR: LEMAS, ...pose } });
const dinaH = (pose: Pose = {}, tatap: [number, number] = [-0.42, 0.05], pos: V3 = DH, turn = HADAP - 0.22): Atur => () => ({ pos, turn, tatap, pose: { armL: PELUK, armR: PELUK, ...pose } });
const dinaJatuh = (pose: Pose = {}, tatap: [number, number] = [0.1, 0.6]): Atur => () => ({ pos: JATUH_DI, turn: HADAP + 0.15, duduk: true, tatap, pose: { legL: 1.34, legR: 1.2, leanFwd: -0.1, armL: { swing: -0.45, bend: 0.2, raise: 0.25 }, armR: { swing: 0.55, bend: 1.0 }, ...pose } });
const apriJ = (pose: Pose = {}, tatap: [number, number] = [0.5, 0.7]): Atur => () => ({ pos: AJ, turn: HADAP + 0.5, tatap, pose: { armR: PAYUNG_R, armL: LEMAS, ...pose } });
const apriB = (pose: Pose = {}, tatap: [number, number] = [0.42, 0.05]): Atur => (f) => ({ pos: AB, turn: HADAP + 0.12, duduk: true, tatap, pose: { legL: 0.5 + Math.sin(f * 0.11) * 0.1, legR: 0.44 - Math.sin(f * 0.11) * 0.1, armL: { swing: 0.3, bend: 0.5 }, armR: { swing: 0.3, bend: 0.5 }, ...pose } });
const dinaB = (pose: Pose = {}, tatap: [number, number] = [-0.42, 0.05]): Atur => () => ({ pos: DB, turn: HADAP - 0.12, duduk: true, tatap, pose: { legL: 0.62, legR: 0.4, armL: { swing: 0.3, bend: 0.5 }, armR: { swing: 0.3, bend: 0.5 }, ...pose } });

// baris 8: keluar toko, struk diremas, dilempar ke tong, lalu pergi
const PINTU_A: V3 = [0.05, Y_TROTOAR, -5.8], DEPAN_TONG: V3 = [0.75, Y_TROTOAR, -4.75], PERGI: V3 = [6.8, Y_TROTOAR, -4.3];
const keluarToko: Atur = (f) => {
  const tiba = F.LUAR + 24, lempar = Math.max(0, Math.sin(seg(f, LEMPAR - 7, LEMPAR + 9) * Math.PI));
  if (f < tiba) { const p = pindah(f, F.LUAR, tiba, PINTU_A, DEPAN_TONG); return { pos: p.pos, turn: p.turn * 0.4, jalan: p.jalan, pose: { armR: PEGANG }, tatap: [0, 0.2] }; }
  if (f < LEMPAR + 19) return { pos: DEPAN_TONG, turn: 0.25, tatap: f < LEMPAR - 6 ? [0.05, 0.7] : [0.6, 0.25], pose: { headNod: f < LEMPAR - 6 ? 0.2 : 0.06, headTurn: f < LEMPAR - 6 ? 0 : -0.38, armR: mix(mix(PEGANG, { swing: 0.6, bend: 1.9 }, ease(seg(f, tiba + 4, LEMPAR - 8))), { swing: 1.55, bend: 0.35, raise: -0.5 }, lempar), armL: LEMAS } };
  const p = pindah(f, LEMPAR + 19, LEMPAR + 77, DEPAN_TONG, PERGI);
  return { pos: p.pos, turn: p.turn, jalan: p.jalan, tatap: [0, 0.1] };
};
// baris 16: lari menyeberang ke toko, kehujanan
const lariKeToko = (f0: number, f1: number, dari: V3, payung: boolean): Atur => (f) => {
  const p = pindah(f, f0, f1, dari, [0.05, Y_TROTOAR, -5.6], 0.8);
  const y = lerp(dari[1], Y_TROTOAR, seg(f, f0, f0 + 8));
  return { pos: [p.pos[0], Math.max(0, y - Math.sin(seg(f, f0 + 6, f1 - 8) * Math.PI) * Y_TROTOAR), p.pos[2]], turn: p.turn, jalan: p.jalan ?? 0, lari: true, pose: payung ? { armR: PAYUNG_R } : { headNod: 0.15 } };
};
// baris 19: lari balik dengan payung terbuka, Dina menyambut lalu terpeleset
const lariBalik: Atur = (f) => {
  const tiba = JATUH - 8;
  if (f < tiba) { const p = pindah(f, BALIK, tiba, [1.05, 0, 0.2], AJ, 0.8); return { pos: p.pos, turn: p.turn, jalan: p.jalan ?? 0, lari: true, pose: { armR: PAYUNG_R } }; }
  return apriJ({ leanFwd: f > JATUH ? 0.1 : 0 }, f > JATUH ? [0.5, 0.7] : [0.5, 0.1])(f, 0);
};
const dinaSambut: Atur = (f) => {
  const jalan0 = BALIK + 12;
  if (f < jalan0) return { pos: DH, turn: HADAP - 0.1, tatap: [-0.3, 0.1], pose: { armL: LEMAS, armR: { swing: 1.6, bend: 0.4, raise: 0.3 } } };          // melambai
  if (f < JATUH) { const p = pindah(f, jalan0, JATUH, DH, TEPI); return { pos: p.pos, turn: HADAP, jalan: p.jalan, tatap: [-0.3, 0.1], pose: { armR: { swing: 1.0, bend: 0.6 }, armL: LEMAS } }; }
  const k = ease(seg(f, JATUH, JATUH + 8)), akhir = dinaJatuh()(f, 0), terbang = Math.sin(k * Math.PI);
  return {
    ...akhir, pos: [lerp(TEPI[0], JATUH_DI[0], k), lerp(TEPI[1], JATUH_DI[1], k) + terbang * 0.18, lerp(TEPI[2], JATUH_DI[2], k)], duduk: false, expr: "kaget",
    pose: { ...akhir.pose, legL: lerp(0, 1.34, k) + terbang * 0.5, legR: lerp(0, 1.2, k) + terbang * 0.3, leanFwd: -0.1 - terbang * 0.45, armL: { swing: -0.45 + terbang * 1.6, bend: 0.2, raise: 0.25 + terbang * 0.6 }, armR: { swing: 0.55 + terbang * 1.2, bend: 1.0 - terbang * 0.6, raise: terbang * 0.6 } },
  };
};

// ---------- potongan gambar ----------
/** `jemur`: payung yang dijemur ikut tampil (hanya di gambar lebar bangku; di close-up ia menutupi latar) */
type Shot = { from: number; t: "toko" | "luar"; a: Cam; b?: Cam; apri?: Atur; kasir?: Atur; dina?: Atur; buram?: boolean; balik?: boolean; jemur?: boolean };
const toko = (from: number, a: Cam, b: Cam | undefined, x: Partial<Shot> = {}): Shot => ({ from, t: "toko", a, b, ...x });
const luar = (from: number, a: Cam, b: Cam | undefined, x: Partial<Shot> = {}): Shot => ({ from, t: "luar", a, b, ...x });
const mendongak = (f: number) => ease(seg(f, W("sa10", "asal") - 4, W("sa10", "asal") + 10));
const SHOTS: Shot[] = [
  // ===== babak 1: struk (Jumat malam) =====
  toko(0, CS, dorong(CS, 0.9), { kasir: kasirT, buram: true }),
  toko(F.DUA, CD, dorong(CD, 0.95), { apri: apri1, kasir: kasirT }),
  toko(F.APRI1, CA, dorong(CA, 0.97), { apri: apri1, balik: true }),
  toko(F.KASIR1, CK, dorong(CK, 0.97), { kasir: kasirT }),
  toko(F.APRI2, dorong(CA, 0.97), dorong(CA, 0.94), { apri: apri1, balik: true }),
  toko(F.KASIR2, dorong(CK, 0.9), undefined, { kasir: kasirT }),
  toko(F.APRI3, dorong(CA, 0.93), dorong(CA, 0.9), { apri: apri1, balik: true }),
  toko(F.BANDING, CS, undefined, { kasir: kasirT, buram: true }),
  toko(F.APRI4, dorong(CA, 0.9), dorong(CA, 0.84), { apri: apri1, balik: true }),
  toko(F.KASIR3, dorong(CK, 0.93), dorong(CK, 0.82), { kasir: kasirT }),
  toko(F.APRI5, dorong(CA, 0.96), dorong(CA, 1.0), { apri: apri1, balik: true }),
  luar(F.LUAR, CT, dorong(CT, 0.92), { apri: keluarToko }),
  luar(F.EMBER, CE, dorong(CE, 0.88)),
  // ===== babak 2: payung (Sabtu pagi) =====
  luar(F.PAGI, CEH, dorong(CEH, 0.96), { apri: apriH(), dina: dinaH() }),
  luar(S("sa09") - 5, CH2, dorong(CH2, 0.96), { apri: apriH(), dina: dinaH() }),
  luar(W("sa09", "doain") - 4, cuH(DH, -1), dorong(cuH(DH, -1), 0.96), { dina: dinaH({ headTilt: -0.08 }) }),
  luar(S("sa10") - 8, cuH(AH, 1), dorong(cuH(AH, 1, 0.12), 0.95), { apri: (f) => apriH({ headNod: -0.3 * mendongak(f), armL: { swing: 0.2, bend: 0.3 } }, [lerp(0.42, 0.1, mendongak(f)), lerp(0.05, -0.75, mendongak(f))])(f, 0) }),
  luar(GELAP, CL1, dorong(CL1, 0.93)),
  luar(S("sa11") - 6, cuH(AH, 1), dorong(cuH(AH, 1), 0.93), { apri: (f) => apriH({ headNod: f < TETES ? -0.22 : 0.02 }, f < TETES ? [0.1, -0.7] : f < TETES + 16 ? [0, 0.5] : [0, 0])(f, 0) }),
  luar(S("sa12") - 10, CH2, dorong(CH2, 0.95), { apri: apriH({}, [0.42, 0.3]), dina: dinaH({ headNod: 0.16 }, [0, 0.7]) }),
  luar(W("sa12", "basah") - 4, cuH(DH, -1), dorong(cuH(DH, -1), 0.95), { dina: dinaH() }),
  luar(E("sa12") + 5, dorong(CE, 0.9), dorong(CE, 0.84)),
  luar(S("sa13") - 8, cuH(AH, 1), dorong(cuH(AH, 1), 0.96), { apri: (f) => { const k = ease(seg(f, W("sa13", "tunggu") - 4, W("sa13", "tunggu") + 6)); return apriH({ headTurn: -0.42 * k }, [lerp(-0.15, 0.62, k), 0.05])(f, 0); } }),
  luar(S("sa14") - 6, cuH(DH, -1), dorong(cuH(DH, -1), 0.96), { dina: (f) => { const k = Math.sin(seg(f, W("sa14", "depan") - 4, W("sa14", "depan") + 22) * Math.PI); return dinaH({ headNod: -0.2 * k, headTurn: 0.1 * k }, [lerp(-0.42, 0, k), 0])(f, 0); } }),
  luar(W("sa14", "payung") - 8, CPV, { ...CPV, look: [-1.75, 1.0, -5.4], fov: 24 }),
  luar(ROBEK - 10, CKD, dorong(CKD, 0.9), { dina: dinaH({ headNod: 0.2 }, [0, 0.8]) }),
  luar(K15 - 16, cuH(AH, 1), dorong(cuH(AH, 1), 0.93), { apri: apriH({}, [0.4, 0.55]), }),
  luar(LARI1, { pos: [0.9, 1.9, 5.0], look: [0, 1.4, -5.6], fov: 46 }, undefined, { apri: lariKeToko(LARI1 + 2, TOKO1 + 2, [0.45, Y_HALTE, 4.4], false) }),
  toko(TOKO1, CM, dorong(CM, 0.92), { kasir: kasirT }),
  toko(S("sa17") - 8, CA, dorong(CA, 0.96), { apri: apriT({ bob: -0.02, leanFwd: 0.1, armR: LEMAS, armL: LEMAS }), balik: true }),
  toko(S("sa18") - 6, dorong(CK, 0.92), dorong(CK, 0.88), { kasir: kasirT }),
  // ===== babak 3: plester =====
  luar(BALIK, CSL, dorong(CSL, 0.94), { apri: lariBalik, dina: dinaSambut }),
  luar(S("sa20") - 24, CKN, dorong(CKN, 0.9), { dina: dinaJatuh({ headNod: 0.25 }) }),
  luar(W("sa20", "nyebrang") - 6, cuH(AJ, 1, 0.1), dorong(cuH(AJ, 1, 0.1), 0.94), { apri: (f) => { const ke = f < W("sa20", "sekali") ? 0 : f < W("sa20", "struk") ? 1 : 2; return apriJ({ headNod: ke === 1 ? -0.02 : 0.22 }, ke === 1 ? [-0.1, -0.05] : [0.5, 0.75])(f, 0); } }),
  luar(W("sa20", "struk") - 4, { pos: [0.3, 1.7, 3.0], look: [0, 2.3, -6.0], fov: 30 }, { pos: [0.3, 1.7, 3.0], look: [0, 3.2, -6.0], fov: 24 }),
  luar(S("sa21") - 8, CDJ, dorong(CDJ, 0.95), { dina: dinaJatuh({ headNod: -0.3, headTurn: -0.2 }, [-0.3, -0.5]) }),
  luar(S("sa22") - 8, cuH(AJ, 1, 0.1), dorong(cuH(AJ, 1, 0.1), 0.96), { apri: apriJ({ headNod: 0.12 }, [0.45, 0.5]) }),
  luar(LARI2, CTJ, undefined, { apri: lariKeToko(LARI2, TOKO2 + 6, AJ, true), dina: dinaJatuh({}, [0, 0]) }),
  toko(TOKO2, dorong(CM, 0.96), dorong(CM, 0.9), { kasir: kasirT }),
  toko(S("sa23") - 6, CA, dorong(CA, 0.96), { apri: (f) => { const k = pulse(f, S("sa23") - 4, E("sa23") + 6, 6); return apriT({ armR: mix(LEMAS, { swing: 1.42, bend: 0.95, raise: -0.05 }, k), armL: LEMAS, leanFwd: 0.04 + k * 0.06 })(f, 0); }, balik: true }),
  toko(S("sa24") - 6, dorong(CK, 0.94), dorong(CK, 0.9), { kasir: kasirT }),
  // ===== babak 4: es teh =====
  luar(BANGKU, CBF, dorong(CBF, 0.93), { apri: apriB({ headNod: 0.08 }, [0, 0.2]), dina: dinaB({}, [0, 0.1]), jemur: true }),
  luar(S("sa26") - 6, cuH(AB, 1), dorong(cuH(AB, 1), 0.96), { apri: apriB() }),
  luar(S("sa27") - 5, cuH(DB, -1), dorong(cuH(DB, -1), 0.97), { dina: dinaB({ headTilt: 0.1 }) }),
  luar(S("sa28") - 5, dorong(CBF, 0.86), dorong(CBF, 0.82), { apri: apriB({ armL: { swing: 0.5, bend: 1.5, raise: -0.25 }, armR: { swing: 0.5, bend: 1.5, raise: -0.25 } }, [0, 0]), dina: dinaB({ headTurn: 0.25 }, [-0.5, 0]) }),
  toko(KULKAS, CFR, dorong(CFR, 0.84)),
  toko(TOKO3, CA, dorong(CA, 0.97), { apri: apriT({ armR: LEMAS, armL: LEMAS }), balik: true }),
  toko(S("sa30") - 4, dorong(CK, 0.94), undefined, { kasir: kasirT }),
  toko(S("sa31") - 4, dorong(CA, 0.95), dorong(CA, 0.93), { apri: apriT({ armR: LEMAS, armL: LEMAS }), balik: true }),
  toko(S("sa32") - 4, dorong(CK, 0.88), undefined, { kasir: kasirT }),
  toko(S("sa33") - 10, dorong(CA, 0.9), dorong(CA, 0.86), { apri: apriT({ armR: LEMAS, armL: LEMAS, headNod: 0.1 }, [0, 0.3]), balik: true }),
  toko(S("sa34") - 6, dorong(CK, 0.94), dorong(CK, 0.9), { kasir: kasirT }),
  toko(DUA_GELAS, CFR2, dorong(CFR2, 0.88)),
  toko(S("sa35") - 16, dorong(CA, 0.96), dorong(CA, 0.86), { apri: apriT({ armR: LEMAS, armL: LEMAS, headNod: 0.12 }, [0.05, 0.5]), balik: true }),
  toko(BAYAR, CMB, dorong(CMB, 0.9), { kasir: kasirT }),
  // ===== babak 5: struk berikutnya =====
  toko(S("sa36") - 10, dorong(CK, 0.93), dorong(CK, 0.82), { kasir: kasirT }),
  toko(S("sa37") - 5, dorong(CA, 0.94), CA, { apri: (f) => apriT({ armR: LEMAS, armL: { swing: 0.6, bend: 1.2, raise: 0.2 }, leanFwd: -0.06 }, A_KASIR, [AP[0], 0, lerp(0.45, 0.9, ease(seg(f, S("sa37") - 2, S("sa37") + 9)))])(f, 0), balik: true }),
  toko(CETAK - 5, CS, dorong(CS, 0.88), { kasir: kasirT }),
  toko(S("sa38") - 6, dorong(CK, 0.92), dorong(CK, 0.88), { kasir: kasirT }),
  toko(E("sa38") + 8, dorong(CA, 0.94), dorong(CA, 0.9), { apri: apriT({ armR: LEMAS, armL: LEMAS }, [0.3, 0.45], [AP[0], 0, 0.9]), balik: true }),
  toko(BESOK, dorong(CS, 0.9), undefined, { kasir: kasirT, buram: true }),
  toko(P39 - 8, dorong(CA, 0.92), dorong(CA, 0.84), { apri: (f) => { const m = Math.max(0, pukul(f - P39, 3)); return apriT({ armR: PEGANG, armL: { swing: m * 0.4, bend: 0.3 + m * 0.6 }, headNod: 0.18 - m * 0.2, leanFwd: 0.02 - m * 0.1 }, f < P39 + 30 ? [0.05, 0.68] : [-0.2, 0.05], [AP[0], 0, 0.9])(f, 0); }, balik: true }),
];
const shotAt = (f: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && f >= SHOTS[i + 1].from) i++;
  const to = i + 1 < SHOTS.length ? SHOTS[i + 1].from : F.END;
  return { s: SHOTS[i], k: seg(f, SHOTS[i].from, to), d: f - SHOTS[i].from };
};
/** semua potongan harus maju: dipakai skrip pemeriksa */
export const STRUK_P1_SHOTS = SHOTS.map((s) => s.from);

// ---------- adegan 3D ----------
const rnd = (i: number, n: number) => { const x = Math.sin((i + 1) * n) * 43758.5453; return x - Math.floor(x); };
const KAPUK = Array.from({ length: 9 }, (_, i) => ({ vx: -0.035 - rnd(i, 12.9) * 0.05, vy: 0.03 + rnd(i, 78.2) * 0.06, vz: (rnd(i, 3.3) - 0.5) * 0.04, s: 0.05 + rnd(i, 41.1) * 0.06 }));
// [frame, kepala siapa di mana, banyaknya]
const LONTAR: { at: number; di: V3; n: number }[] = [{ at: SENTAK_BESAR + 1, di: AP, n: 9 }, { at: K15 + 1, di: AH, n: 4 }, { at: P39 + 1, di: [AP[0], 0, 0.9], n: 9 }];

const Scene: React.FC<{ f: number }> = ({ f }) => {
  const { scene, camera } = useThree();
  const apri = useMemo(() => {
    const p = new Pemain({ ...APRI, prop: null }, 0.4, APRI_RAUT, kata("apri"), APRI_TATAP);
    const struk = mesh(new THREE.PlaneGeometry(0.2, 0.36), toon("#fffdf2", { side: THREE.DoubleSide, key: "struk-tangan" }), 0, 0.1, 0.15);
    struk.rotation.x = -0.5; p.w.handR.add(struk);
    const payung = payungTerbuka(); payung.position.set(-0.47, 1.32, 0.36); payung.rotation.z = -0.2; payung.rotation.x = -0.1; p.w.root.add(payung);
    return { p, struk, payung };
  }, []);
  const kasir = useMemo(() => new Pemain(KASIR, 2.9, KASIR_RAUT, kata("kasir"), KASIR_TATAP), []);
  const dina = useMemo(() => {
    const p = new Pemain(DINA, 5.3, DINA_RAUT, kata("dina"));
    const k = kardus(); k.g.position.set(0, 0.84, 0.52); p.w.root.add(k.g);
    // lutut kiri: lecet, lalu plester
    // (lutut = bagian kaki yang keluar dari badan waktu duduk: 0,36 dari pangkal; lebih dekat dari itu tertutup badan)
    const lecet = mesh(sphere(0.085), toon("#e0524a"), 0, -0.36, 0.112); lecet.scale.set(1, 0.85, 0.35); p.w.legL.add(lecet);
    const plester = mesh(rbox(0.2, 0.09, 0.03, 0.012), toon("#f1d3a8"), 0, -0.36, 0.135); p.w.legL.add(plester);
    return { p, k, lecet, plester };
  }, []);
  const tk = useMemo(() => buildToko(), []);
  const jl = useMemo(() => buildJalan(), []);
  const kapuk = useMemo(() => { const g = new THREE.Group(); KAPUK.forEach((k) => g.add(mesh(sphere(k.s), toon("#fffdf6")))); return g; }, []);
  const bola = useMemo(() => mesh(sphere(0.115), toon("#fffdf2")), []);          // struk yang sudah diremas
  const tetes = useMemo(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshBasicMaterial({ color: "#bfe1ff", toneMapped: false })); m.scale.set(0.7, 1.5, 0.7); return m; }, []);
  const lights = useMemo(() => {
    const hemi = new THREE.HemisphereLight("#fff4e8", "#d2bcc6", 1.16);
    const utama = new THREE.DirectionalLight("#ffe6cc", 2.2);
    utama.castShadow = true; utama.shadow.mapSize.set(2048, 2048);
    const c = utama.shadow.camera as THREE.OrthographicCamera; c.left = -11; c.right = 11; c.top = 11; c.bottom = -11; c.near = 0.5; c.far = 44;
    utama.shadow.bias = -0.0004; utama.shadow.normalBias = 0.02; utama.shadow.radius = 4;
    const isi = new THREE.DirectionalLight("#ffe6cc", 0.85);
    const g = new THREE.Group(); g.add(hemi, utama, utama.target, isi, isi.target);
    return { g, hemi, utama, isi };
  }, []);
  const fx = useMemo(() => ({
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.42, luminanceThreshold: 0.9, mipmapBlur: true }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
  }), []);

  const { s, k, d } = shotAt(f);
  const diToko = s.t === "toko", malam = f < F.PAGI;
  const hj = deras(f), md = mendung(f);

  // ---- kamera ----
  const b = s.b ?? s.a, e = ease(k);
  const pos = lerp3(s.a.pos, b.pos, e), look = lerp3(s.a.look, b.look, e);
  const [gx, gy] = goyangKamera(f, 0.35);
  const sentak = Math.max(...[SENTAK_BESAR, P39].map((t) => (f >= t && f < t + 14 ? Math.max(0, pukul(f - t, 0)) * Math.sin((f - t) * 2.4) * 0.03 : 0)));
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(pos[0] + gx, pos[1] + gy + sentak, pos[2]);
  cam.fov = lerp(s.a.fov, b.fov, e); cam.updateProjectionMatrix();
  cam.lookAt(look[0], look[1], look[2]);

  // ---- set ----
  tk.g.visible = diToko; jl.g.visible = !diToko;
  if (!(scene.background instanceof THREE.Color)) scene.background = new THREE.Color();
  const bg = scene.background as THREE.Color;
  jl.malam(malam);
  const langit = jl.awan(md);
  if (diToko) {
    bg.set(malam ? "#0c1230" : hj > 0.05 ? "#8493a6" : "#bfe3ff");
    tk.belakang.visible = !s.balik;
    tk.hari(malam ? "jumat" : "sabtu");
    tk.luar(malam ? "malam" : hj > 0.05 ? "hujan" : "siang");
    tk.hujan(f, hj);
    tk.kilat.intensity = 0;
    tk.kertas.scale.y = malam ? (f < F.DUA ? lerp(0.7, 1, ease(seg(f, 0, 14))) : 1) : Math.max(0.02, ease(seg(f, CETAK, CETAK + 42)));
    tk.kulkasIsi.visible = malam;
    tk.barang.mi.visible = malam;
    tk.barang.payung.visible = f >= TOKO1 - 2 && f < BALIK;
    tk.barang.plester.visible = f >= TOKO2 - 2 && f < BANGKU;
    tk.barang.esteh.visible = f >= BAYAR - 2;
    tk.barang.uang.visible = f >= BAYAR + 14;
  } else {
    bg.set(langit);
    jl.hujan(f, hj); jl.basah(basah(f));
    jl.halteBelakang.visible = !s.balik; jl.latarHalte.visible = !s.balik;
    jl.kardusBangku.visible = f >= BALIK;
    jl.payungJemur.visible = f >= BANGKU && !!s.jemur;
  }

  // ---- lampu: hangat seperti serial, lampu utama selalu dari kiri-atas kamera (catatan user soal rambut Apri, 21 Des) ----
  const dx = pos[0] - look[0], dz = pos[2] - look[2], n = Math.hypot(dx, dz) || 1, ux = dx / n, uz = dz / n;
  lights.utama.position.set(look[0] + ux * 8 - uz * 5, look[1] + 7, look[2] + uz * 8 + ux * 5);
  lights.utama.target.position.set(look[0], look[1] - 0.4, look[2]);
  lights.isi.position.set(look[0] - ux * 8 + uz * 3, look[1] + 6, look[2] - uz * 8 - ux * 3);
  lights.isi.target.position.set(look[0], look[1], look[2]);
  if (diToko) { lights.hemi.color.set("#fff4e8"); lights.hemi.groundColor.set("#d2bcc6"); lights.hemi.intensity = 1.16; lights.utama.intensity = 2.2; lights.isi.intensity = 0.85; lights.utama.color.set("#ffe6cc"); }
  else if (malam) { lights.hemi.color.set("#a9b4ff"); lights.hemi.groundColor.set("#2c2a44"); lights.hemi.intensity = 0.5; lights.utama.intensity = 1.75; lights.isi.intensity = 0.3; lights.utama.color.set("#ffdcb4"); }
  else { lights.hemi.color.set("#fff6ea").lerp(new THREE.Color("#eef1f6"), md); lights.hemi.groundColor.set("#c9b0d6"); lights.hemi.intensity = lerp(1.2, 1.04, md); lights.utama.intensity = lerp(2.4, 1.7, md); lights.isi.intensity = lerp(0.6, 0.8, md); lights.utama.color.set("#fff0d6"); }

  // ---- Apri ----
  const ba = bantalApri(f);
  const blokA = s.apri ? s.apri(f, d) : null;
  apri.p.atur(f, blokA, bicaraAt(bicara, "apri", f), ba);
  apri.struk.visible = f < LEMPAR - 8 || f >= P39 - 8;
  apri.payung.visible = !diToko && f >= BALIK && f < BANGKU;
  // struk yang diremas: di tangan, lalu melayang ke tong
  bola.visible = !diToko && f >= LEMPAR - 8 && f < LEMPAR + 16 && !!blokA;
  if (bola.visible) {
    const tangan = apri.p.w.handR.getWorldPosition(new THREE.Vector3());
    const u = seg(f, LEMPAR + 2, LEMPAR + 13);
    bola.position.set(lerp(tangan.x, jl.tong[0], u), lerp(tangan.y, jl.tong[1], u) + Math.sin(u * Math.PI) * 0.95, lerp(tangan.z, jl.tong[2], u));
    bola.scale.setScalar(u >= 1 ? 0.01 : 1);
  }
  // satu tetes di hidung
  const dt = f - (TETES - 9);
  tetes.visible = !diToko && dt >= 0 && dt < 9 && !!blokA;
  if (tetes.visible) tetes.position.set(AH[0] + 0.03, AH[1] + lerp(3.3, 1.72, (dt / 9) ** 1.6), AH[2] - 0.5);

  // kapuk yang terlontar dari lekuk
  const lt = LONTAR.find((x) => f >= x.at && f < x.at + 30);
  kapuk.visible = !!lt && !!blokA;
  if (lt && kapuk.visible) kapuk.children.forEach((o, i) => {
    const q = KAPUK[i], dk = f - lt.at;
    o.visible = i < lt.n;
    o.position.set(lt.di[0] - 0.6 + q.vx * dk * 1.4, lt.di[1] + 1.72 + q.vy * dk - 0.0022 * dk * dk, lt.di[2] - 0.15 + q.vz * dk);
    o.scale.setScalar(Math.max(0.01, 1 - dk / 30) * (dk < 3 ? dk / 3 : 1));
  });

  // ---- kasir ----
  kasir.atur(f, s.kasir ? s.kasir(f, d) : null, bicaraAt(bicara, "kasir", f) * 0.45, undefined, (m: Muka) => {
    m.kunyah = bicara("kasir", f) ? 0.3 : GIGIT.some((g) => f >= g && f < g + 70) ? 1 : 0.25;
  });

  // ---- Dina ----
  dina.p.atur(f, s.dina ? s.dina(f, d) : null, bicaraAt(bicara, "dina", f));
  dina.k.g.visible = f < BALIK;
  dina.k.mat.color.set("#cfa06a").lerp(new THREE.Color("#8f6a42"), basah(f));
  dina.k.gula.visible = f >= ROBEK;
  dina.lecet.visible = f >= JATUH + 8 && f < BANGKU;
  dina.plester.visible = f >= BANGKU;

  return (
    <>
      <primitive object={lights.g} dispose={null} />
      <primitive object={tk.g} dispose={null} />
      <primitive object={jl.g} dispose={null} />
      <primitive object={apri.p.w.root} dispose={null} />
      <primitive object={kasir.w.root} dispose={null} />
      <primitive object={dina.p.w.root} dispose={null} />
      <primitive object={kapuk} dispose={null} />
      <primitive object={bola} dispose={null} />
      <primitive object={tetes} dispose={null} />
      <EffectComposer multisampling={4}>
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
      </EffectComposer>
    </>
  );
};

// ---------- lapisan 2D ----------
const MONO = "'Courier New', 'Liberation Mono', monospace";
const SOBEK = "polygon(0 0, 100% 0, 100% 96%, 92% 100%, 84% 96%, 76% 100%, 68% 96%, 60% 100%, 52% 96%, 44% 100%, 36% 96%, 28% 100%, 20% 96%, 12% 100%, 4% 96%, 0 100%)";
const garisPutus = <div style={{ borderTop: "5px dashed #8d8a7c", margin: "18px 0" }} />;
/** struk yang memenuhi layar. `baris` = [nama, jumlah, frame menyala]; `at` = frame muncul */
const Kertas: React.FC<{ f: number; at: number; tanggal: string; baris: [string, string, number][]; cincin: number; total?: [string, number] }> = ({ f, at, tanggal, baris, cincin, total }) => {
  const naik = interpolate(f, [at, at + 12], [70, 0], CL);
  const ring = interpolate(f, [cincin, cincin + 8, cincin + 12], [0, 1.06, 1], CL);
  return (
    <div style={{ position: "absolute", left: 190, top: 520 + naik, width: 700, background: "#fffdf2", padding: "44px 48px 70px", fontFamily: MONO, fontWeight: 700, color: "#23252f", transform: "rotate(-2deg)", boxShadow: "0 30px 70px rgba(0,0,0,0.55)", clipPath: SOBEK, opacity: fadeIn(f, at, 4) }}>
      <div style={{ fontSize: 56, textAlign: "center", letterSpacing: 4 }}>TOKO 24 JAM</div>
      {garisPutus}
      <div style={{ position: "relative", fontSize: 54, textAlign: "center", padding: "4px 0" }}>
        {tanggal}
        {ring > 0 && <div style={{ position: "absolute", inset: "-8px 60px", border: `10px solid ${RED}`, borderRadius: 26, transform: `scale(${ring}) rotate(-1.5deg)` }} />}
      </div>
      {garisPutus}
      {baris.map(([nama, n, nyalaDi]) => {
        const nyala = interpolate(f, [nyalaDi, nyalaDi + 4, nyalaDi + 14], [0, 1, 0], CL);
        return (
          <div key={nama} style={{ display: "flex", justifyContent: "space-between", fontSize: nama.length > 9 ? 54 : 66, lineHeight: 1.36, background: `rgba(255,216,92,${nyala * 0.9})`, padding: "0 10px", transform: `scale(${1 + nyala * 0.04})` }}>
            <span>{nama}</span><span>{n}</span>
          </div>
        );
      })}
      {garisPutus}
      {total && (
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 60, lineHeight: 1.3, padding: "0 10px", marginBottom: 14, background: `rgba(255,216,92,${interpolate(f, [total[1], total[1] + 4, total[1] + 16], [0, 1, 0.45], CL)})` }}>
          <span>TOTAL</span><span>{total[0]}</span>
        </div>
      )}
      <div style={{ fontSize: 40, textAlign: "center", color: "#8d8a7c" }}>TERIMA KASIH</div>
    </div>
  );
};
/** tanggal di struk di sebelah kalender di dinding */
const Banding: React.FC<{ f: number }> = ({ f }) => {
  const at = F.BANDING;
  const kartu = (top: number, judul: string, hari: string, tgl: string, warna: string, mulai: number, miring: number) => (
    <div style={{ position: "absolute", left: 110, top, width: 860, transform: `scale(${popIn(f, mulai)}) rotate(${miring}deg)`, fontFamily }}>
      <div style={{ ...chip(warna, "#fff", 46), borderRadius: "22px 22px 0 0", boxShadow: "none" }}>{judul}</div>
      <div style={{ background: "#fffdf2", borderRadius: "0 30px 30px 30px", padding: "14px 40px 26px", boxShadow: "0 24px 50px rgba(0,0,0,0.5)", display: "flex", alignItems: "baseline", gap: 30 }}>
        <span style={{ fontWeight: 700, fontSize: 250, lineHeight: 1, color: "#23252f" }}>{tgl}</span>
        <span style={{ fontWeight: 700, fontSize: 110, color: warna }}>{hari}</span>
      </div>
    </div>
  );
  return (
    <>
      {kartu(300, "DI DINDING: HARI INI", "JUMAT", "20", "#2f7a64", at + 2, -2)}
      {kartu(800, "DI STRUK", "SABTU", "21", RED, at + 16, 1.5)}
    </>
  );
};
/** struk kecil di atas layar: tiga barang, dicoret satu per satu begitu terbeli. `cap` = frame tiap barang dicap */
const BARANG3: [string, string][] = [["PAYUNG", "1"], ["PLESTER", "1"], ["ES TEH", "2"]];
const Ceklis: React.FC<{ f: number; a: number; b: number; cap: number[]; besar?: boolean; semua?: number }> = ({ f, a, b, cap, besar, semua }) => {
  if (f < a || f >= b) return null;
  const o = Math.min(clamp01((f - a) / 6), clamp01((b - f) / 8)), z = besar ? 1.32 : 1;
  return (
    <div style={{ position: "absolute", top: besar ? 190 : 150, left: (1080 - 470 * z) / 2, width: 470, transform: `scale(${z}) translateY(${(1 - popIn(f, a)) * -30}px) rotate(-1.5deg)`, transformOrigin: "top left", opacity: o, background: "#fffdf2", padding: "20px 30px 34px", fontFamily: MONO, fontWeight: 700, color: "#23252f", boxShadow: "0 18px 40px rgba(0,0,0,0.45)", clipPath: SOBEK }}>
      <div style={{ fontSize: 32, textAlign: "center", color: "#8d8a7c", borderBottom: "4px dashed #8d8a7c", paddingBottom: 8, marginBottom: 8 }}>SABTU, 21 DES</div>
      {BARANG3.map(([nama, n], i) => {
        const at = cap[i] ?? 1e9, kena = f >= at, s = interpolate(f, [at, at + 3, at + 8], [2.2, 0.9, 1], CL);
        return (
          <div key={nama} style={{ position: "relative", display: "flex", justifyContent: "space-between", fontSize: 46, lineHeight: 1.34, color: kena ? "#23252f" : "#a7a394" }}>
            <span>{nama}</span><span>{n}</span>
            {kena && <span style={{ position: "absolute", left: "42%", top: -4, fontFamily, fontSize: 34, color: "#fff", background: RED, padding: "0 14px", borderRadius: 10, transform: `scale(${s}) rotate(-7deg)` }}>TERBELI</span>}
          </div>
        );
      })}
      {semua !== undefined && f >= semua && (
        <div style={{ marginTop: 10, textAlign: "center", fontFamily, fontSize: 36, color: RED, border: `6px solid ${RED}`, borderRadius: 14, transform: `scale(${interpolate(f, [semua, semua + 3, semua + 8], [2, 0.92, 1], CL)}) rotate(-3deg)` }}>3 DARI 3</div>
      )}
    </div>
  );
};
const KartuAkhir: React.FC<{ f: number }> = ({ f }) => (
  <AbsoluteFill style={{ background: `rgba(13,15,24,${0.78 * fadeIn(f, AKHIR, 12)})`, alignItems: "center", justifyContent: "center", fontFamily }}>
    <div style={{ transform: `scale(${popIn(f, AKHIR + 6)})`, textAlign: "center" }}>
      <div style={{ fontWeight: 700, fontSize: 110, color: YELLOW, WebkitTextStroke: "12px #3a2333", paintOrder: "stroke fill", letterSpacing: 2 }}>BERSAMBUNG</div>
      <div style={{ marginTop: 16 }}><span style={chip(RED, "#fff", 60)}>PART 2</span></div>
    </div>
    <div style={{ marginTop: 90, padding: "0 90px", textAlign: "center", fontWeight: 700, fontSize: 64, lineHeight: 1.25, color: "#fff", opacity: fadeIn(f, AKHIR + 22, 10) }}>
      Menurutmu, bunganya<br />buat <span style={{ color: YELLOW }}>siapa</span>?
    </div>
  </AbsoluteFill>
);

const NAMA: Record<string, string> = Object.fromEntries(voice.lines.filter((l) => l.who === "kasir").map((l) => [l.id, "KASIR"]));
const LABEL = [
  { at: F.APRI1 + 3, name: "APRI", sub: "cuma beli mi instan", color: "#f08a3c" },
  { at: F.KASIR1 + 3, name: "KASIR", sub: "toko 24 jam", color: "#c9302c" },
  { at: W("sa09", "doain") - 1, name: "DINA", sub: "besok buka kios kopi", color: "#8a5a3c" },
];

const sfx = (nm: string) => staticFile(`sfx/kos/${nm}.wav`);
// [frame, bunyi, keras]. Sengaja jarang: di antaranya cuma dengung neon, hujan, atau jalanan
const BUNYI: [number, string, number][] = [
  [0, "struk_cetak", 0.5], [20, "struk_baris", 0.3], [32, "struk_baris", 0.3], [44, "struk_baris", 0.3],
  ...GIGIT.map((g): [number, string, number] => [g, "kerupuk", 0.34]),
  [SENTAK_KECIL, "pof_kecil", 0.42], [SENTAK_BESAR, "pof", 0.5],
  [LEMPAR + 13, "thud", 0.22],
  [GELAP + 2, "angin", 0.3], [TETES, "tetes", 0.55], [DERAS0 + 16, "petir", 0.2],
  [ROBEK, "gesek", 0.4], [K15, "pof_kecil", 0.4],
  [LARI1 + 12, "splash", 0.25], [TOKO1 + 1, "ding", 0.26], [TOKO1 + 16, "kaching", 0.26],
  [JATUH, "whoosh", 0.32], [JATUH + 8, "thud", 0.45],
  [LARI2 + 8, "splash", 0.22], [TOKO2 + 1, "ding", 0.26], [TOKO2 + 16, "kaching", 0.26],
  [KULKAS + 4, "dug", 0.28], [TOKO3, "ding", 0.22],
  [DUA_GELAS + 2, "kaching", 0.28],
  [W("sa35", "payung"), "struk_baris", 0.3], [W("sa35", "plester"), "struk_baris", 0.3], [W("sa35", "es"), "struk_baris", 0.3], [W("sa35", "tiga"), "thud", 0.3],
  [CETAK, "struk_cetak", 0.55], [BESOK + 22, "struk_baris", 0.34], [BESOK + 40, "kaching", 0.24], [P39, "pof", 0.5],
];

export const StrukPart1: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { s } = shotAt(frame);
  const neon = (fr: number) => (shotAt(fr).s.t === "toko" ? 0.1 : 0);
  const hujan = (fr: number) => deras(fr) * (shotAt(fr).s.t === "toko" ? 0.1 : 0.3) * interpolate(fr, [BANGKU - 30, BANGKU], [1, 0], CL);
  const burung = (fr: number) => (shotAt(fr).s.t === "luar" && fr >= F.PAGI ? (fr < GELAP ? 0.2 : fr >= BANGKU ? 0.14 : 0) : 0);
  const jangkrik = (fr: number) => (shotAt(fr).s.t === "luar" && fr < F.PAGI ? 0.16 : 0);
  return (
    <AbsoluteFill style={{ background: "#0c1230" }}>
      <AbsoluteFill style={{ filter: s.buram || frame >= AKHIR ? `blur(${frame >= AKHIR ? 5 : 7}px) brightness(0.55)` : undefined }}>
        <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 30, near: 0.1, far: 220 }}>
          <Scene f={frame} />
        </ThreeCanvas>
      </AbsoluteFill>
      {frame < F.DUA && <Kertas f={frame} at={0} tanggal="SABTU, 21 DES" baris={[["PAYUNG", "1", 20], ["PLESTER", "1", 32], ["ES TEH", "2", 44]]} cincin={56} />}
      {frame < F.DUA - 6 && <Hook f={frame} until={F.DUA - 6} a="STRUK INI" b="TANGGALNYA BESOK" sizeA={76} sizeB={84} />}
      {frame >= F.BANDING && frame < F.APRI4 && <Banding f={frame} />}
      {frame >= F.PAGI && frame < F.PAGI + 62 && (
        <div style={{ position: "absolute", top: 170, left: 0, right: 0, textAlign: "center", opacity: interpolate(frame, [F.PAGI, F.PAGI + 8, F.PAGI + 52, F.PAGI + 62], [0, 1, 1, 0], CL), fontFamily }}><span style={chip(YELLOW, "#3a2333", 50)}>SABTU PAGI</span></div>
      )}
      <Ceklis f={frame} a={TOKO1 + 10} b={S("sa17") - 8} cap={[TOKO1 + 16]} />
      <Ceklis f={frame} a={TOKO2 + 10} b={S("sa23") + 26} cap={[0, TOKO2 + 16]} />
      <Ceklis f={frame} a={DUA_GELAS} b={S("sa35") - 16} cap={[0, 0, DUA_GELAS + 2]} />
      <Ceklis f={frame} a={S("sa35") - 6} b={BAYAR} cap={[W("sa35", "payung"), W("sa35", "plester"), W("sa35", "es")]} besar semua={W("sa35", "tiga")} />
      {frame >= BESOK && frame < P39 - 8 && <Kertas f={frame} at={BESOK} tanggal="MINGGU, 22 DES" baris={[["KARANGAN BUNGA", "1", BESOK + 22]]} cincin={BESOK + 12} total={["Rp750.000", BESOK + 40]} />}
      <Labels f={frame} labels={LABEL} />
      <Subtitle f={frame} lines={voice.lines} end={AKHIR} names={NAMA} />
      {frame >= AKHIR && <KartuAkhir f={frame} />}
      {voice.sketsa && (
        <div style={{ position: "absolute", top: 60, left: 0, right: 0, textAlign: "center", fontFamily }}><span style={chip("rgba(13,15,24,0.8)", "#fff", 30)}>SKETSA · suara belum dibuat, waktu masih perkiraan</span></div>
      )}

      {voice.lines.filter((l) => l.file).map((l) => (
        <Sequence key={l.id} from={l.start} durationInFrames={l.end - l.start + 20}>
          <Audio src={staticFile(l.file!)} />
        </Sequence>
      ))}
      {BUNYI.map(([at, nm, v], i) => (
        <Sequence key={i} from={Math.max(0, at)} durationInFrames={120}>
          <Audio src={sfx(nm)} volume={v} />
        </Sequence>
      ))}
      <Audio src={sfx("neon")} loop volume={neon} />
      <Sequence from={DERAS0} durationInFrames={BANGKU - DERAS0}><Audio src={sfx("hujan")} loop volume={(fr) => hujan(fr + DERAS0)} /></Sequence>
      <Sequence from={F.PAGI} durationInFrames={F.END - F.PAGI}><Audio src={sfx("burung")} loop volume={(fr) => burung(fr + F.PAGI)} /></Sequence>
      <Sequence from={F.LUAR} durationInFrames={F.PAGI - F.LUAR}><Audio src={sfx("jangkrik")} loop volume={(fr) => jangkrik(fr + F.LUAR)} /></Sequence>
    </AbsoluteFill>
  );
};
