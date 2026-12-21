// "Struk dari Besok": TES GAYA (20 Des 2026), adegan pembuka di toko, sekitar 27 detik. Bukan episode.
// Yang diuji, sesuai permintaan user hari itu:
//   - wajah yang digambar ulang tiap frame (warga/wajah.ts): raut berpindah lewat gerak antara, mulut mengikuti kata,
//     mata melirik dan berkedip sendiri, yang mendengarkan ikut bereaksi
//   - ciri khas baru: kepala bantal yang benar-benar penyok dan mengembang (Warga.setBantal), kasir pengunyah kerupuk
//   - pembawaan: dialog pendek saling potong, tanpa teriakan, bunyi dari dunia tokonya sendiri, banyak hening
// Semua waktu diambil dari voice_tes.json (tools/voice_struk_tes.py). Set: toko.ts.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, BlendFunction, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { APRI, KASIR } from "../warga/cast";
import { Expr } from "../warga/face";
import { ArmPose, Pose, Warga, mesh, sphere, toon } from "../warga/rig";
import { Kata, Kunci, Muka, hidupkan, mukaPada, raut, sejakKunci } from "../warga/wajah";
import { Cam, V3, bicaraAt, ease, goyangKamera, hidup, lerp, lerp3, seg } from "../kos/S2Engine";
import { CL, Hook, Labels, RED, Subtitle, YELLOW, chip, clamp01, fadeIn, fontFamily, popIn } from "../kos/S2UI";
import voice from "./voice_tes.json";
import { buildToko } from "./toko";

export const STRUK_TES_FRAMES = voice.total;

// ---------- waktu ----------
const baris = (id: string) => voice.lines.find((l) => l.id === id)!;
const S = (id: string) => baris(id).start;
const E = (id: string) => baris(id).end;
const W = (id: string, w: string) => baris(id).words.find((x) => x.w.toLowerCase().replace(/^\W+/, "").startsWith(w))!.f;
const kataOf = (who: string): Kata[] => voice.lines.filter((l) => l.who === who).flatMap((l) => l.words);
const KATA = { apri: kataOf("apri"), kasir: kataOf("kasir") };
const bicara = (who: string, f: number) => voice.lines.some((l) => l.who === who && f >= l.start - 1 && f <= l.end + 1 && l.words.some((w) => f >= w.f && f <= w.e));

const F = {
  DUA: 98,                       // gambar lebar: siapa di mana
  APRI1: S("st02") - 6,          // "Mas, ini struk siapa?"
  KASIR1: S("st03") - 8,         // "Punya situ."
  APRI2: S("st04") - 6,          // "Saya nggak beli payung."
  KASIR2: S("st05") - 4,         // "Belum."
  APRI3: E("st05") + 8,          // Apri mencerna: penyok kecil
  BANDING: S("st06") - 10,       // tanggal struk di sebelah kalender
  APRI4: W("st06", "besok") - 4, // "...besok."
  KASIR3: S("st07") - 16,        // kasir akhirnya menoleh
  APRI5: E("st07") + 12,         // kepala penyok besar
  PINTU: S("st08") - 10,         // "Besoknya, hujan."
  END: voice.total,
};
// sentakan besar datang beberapa frame SESUDAH gambar pindah ke Apri, supaya penyoknya kelihatan terjadi
const SENTAK_KECIL = E("st05") - 10, SENTAK_BESAR = F.APRI5 + 5, PETIR = F.APRI5 + 30;
const GIGIT = [F.KASIR1 + 3, E("st03") + 4, E("st07") + 3];

// ---------- tempat dan kamera ----------
const AP: V3 = [1.0, 0, 0.45], KS: V3 = [1.55, 0, -2.05], PT: V3 = [0.15, 0, 4.55];
const dorong = (c: Cam, k = 0.94): Cam => ({ ...c, pos: lerp3(c.look, c.pos, k) });
const CK: Cam = { pos: [2.3, 1.8, 3.35], look: [1.55, 1.5, -2.05], fov: 30 };
const CA: Cam = { pos: [0.5, 1.98, -5.05], look: [1.0, 1.72, 0.45], fov: 30 };
const CD: Cam = { pos: [3.5, 2.8, 4.1], look: [1.2, 1.45, -1.5], fov: 34 };
const CS: Cam = { pos: [2.45, 1.95, 1.3], look: [2.3, 1.5, -0.95], fov: 30 };
const CP: Cam = { pos: [-0.3, 1.85, 11.0], look: [-0.3, 1.38, 4.6], fov: 34 };
type Mode = "struk" | "dua" | "apri" | "kasir" | "pintu";
type Shot = { from: number; mode: Mode; a: Cam; b?: Cam };
const SHOTS: Shot[] = [
  { from: 0, mode: "struk", a: CS, b: dorong(CS, 0.9) },
  { from: F.DUA, mode: "dua", a: CD, b: dorong(CD, 0.95) },
  { from: F.APRI1, mode: "apri", a: CA, b: dorong(CA, 0.97) },
  { from: F.KASIR1, mode: "kasir", a: CK, b: dorong(CK, 0.97) },
  { from: F.APRI2, mode: "apri", a: dorong(CA, 0.97), b: dorong(CA, 0.94) },
  { from: F.KASIR2, mode: "kasir", a: dorong(CK, 0.9) },
  { from: F.APRI3, mode: "apri", a: dorong(CA, 0.93), b: dorong(CA, 0.9) },
  { from: F.BANDING, mode: "struk", a: CS },
  { from: F.APRI4, mode: "apri", a: dorong(CA, 0.9), b: dorong(CA, 0.84) },
  { from: F.KASIR3, mode: "kasir", a: dorong(CK, 0.93), b: dorong(CK, 0.82) },
  { from: F.APRI5, mode: "apri", a: dorong(CA, 0.96), b: dorong(CA, 1.0) },
  { from: F.PINTU, mode: "pintu", a: CP, b: dorong(CP, 0.93) },
];
const shotAt = (f: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && f >= SHOTS[i + 1].from) i++;
  const to = i + 1 < SHOTS.length ? SHOTS[i + 1].from : F.END;
  return { s: SHOTS[i], k: seg(f, SHOTS[i].from, to) };
};

// ---------- raut ----------
// Satu garis waktu raut per tokoh. `lama` = berapa frame perpindahannya; mesin di wajah.ts menambah ancang-ancang,
// kebablasan, kedip, lirikan kecil dan gerak mulut.
const APRI_RAUT: Kunci[] = [
  { f: 0, muka: "bingung" },
  { f: E("st03") - 12, muka: "curiga", lama: 9 },
  { f: S("st04") - 5, muka: "protes", lama: 6 },
  { f: SENTAK_KECIL - 1, muka: "cengo", lama: 5, lenting: 0.36 },
  { f: F.APRI3 + 22, muka: "bingung", lama: 10 },
  { f: F.APRI4 - 6, muka: "sadar", lama: 16 },
  { f: W("st06", "besok") + 9, muka: "kaget", lama: 6, lenting: 0.3 },
  { f: E("st06") + 8, muka: "sadar", lama: 12 },
  { f: SENTAK_BESAR, muka: "melotot", lama: 4, lenting: 0.45 },
  { f: PETIR + 4, muka: raut("panik", { getar: 0.5, mulutBuka: 0.2 }), lama: 7 },
  { f: F.PINTU - 1, muka: raut("sinis", { kelopak: 0.5, senyum: -0.35, mulutLebar: 0.62 }), lama: 1 },
  { f: F.PINTU + 58, muka: raut("malas", { senyum: -0.5, alisLM: 0.3, alisRM: 0.3 }), lama: 12 },
];
const KASIR_RAUT: Kunci[] = [
  { f: 0, muka: "datar" },
  { f: S("st05") - 1, muka: raut("datar", { alisLY: 0.06, alisLM: 0.05, kelopak: 0.42 }), lama: 5 },
  { f: E("st05") + 2, muka: "datar", lama: 9 },
  { f: W("st07", "besoknya") - 8, muka: "senyumTipis", lama: 20, lenting: 0.1 },
  { f: E("st07") + 1, muka: raut("senyumTipis", { alisLY: 0.075, senyum: 0.55 }), lama: 8 },
];
/** arah pandang (x: + kanan layar, y: + bawah), dihaluskan di antara titik-titiknya */
const jalur = (titik: [number, number, number][], f: number): [number, number] => {
  let a = titik[0];
  for (const t of titik) if (f >= t[0]) a = t;
  const i = titik.indexOf(a), p = titik[Math.max(0, i - 1)];
  const k = ease(seg(f, a[0], a[0] + 4));                       // mata pindah dalam 4 frame: cepat, seperti mata sungguhan
  return [lerp(p[1], a[1], k), lerp(p[2], a[2], k)];
};
const APRI_TATAP: [number, number, number][] = [
  [0, 0.05, 0.72], [S("st02") + 2, -0.22, 0.02], [W("st02", "struk") - 2, 0.05, 0.6], [W("st02", "siapa") + 2, -0.22, 0],
  [E("st03") - 10, 0.05, 0.66], [S("st04") - 2, -0.22, 0], [SENTAK_KECIL + 16, 0.3, -0.1], [SENTAK_KECIL + 26, -0.22, 0],
  [F.APRI3 + 22, 0.05, 0.7], [F.APRI4 - 2, 0.42, -0.2], [W("st06", "besok") + 9, 0.05, 0.55], [E("st06") + 8, -0.2, 0],
  [SENTAK_BESAR, -0.2, 0], [PETIR + 2, 0.55, -0.12], [F.PINTU - 1, 0, -0.3], [F.PINTU + 58, -0.66, 0.4],
];
const KASIR_TATAP: [number, number, number][] = [
  [0, 0.14, 0.8], [S("st05") + 1, -0.06, 0.04], [E("st05") + 4, 0.14, 0.8], [F.KASIR3 + 6, -0.08, 0.02],
];
const tenang = (k: Kunci) => (typeof k.muka === "string" ? raut(k.muka) : { ...raut("netral"), ...k.muka }).buka <= 1.1;
const KEDIP_APRI = [...APRI_RAUT.filter(tenang).map((k) => k.f + 1), E("st03") - 10, F.APRI3 + 22, SENTAK_KECIL + 9, SENTAK_KECIL + 17];
const KEDIP_KASIR = [E("st05") + 4, F.KASIR3 + 5, E("st07") + 14];

// ---------- kepala bantal ----------
/** naik cepat, tahan, lepas dengan lentingan balik (negatif = memanjang sebentar) */
const pukul = (d: number, tahan: number) => {
  if (d < 0) return 0;
  if (d < 3) return ease(d / 3);
  if (d < 3 + tahan) return 1;
  const v = (d - 3 - tahan) / 9;
  return Math.exp(-2.4 * v) * Math.cos(5.2 * v);
};
const bantalApri = (f: number, mode: Mode): { tekan: number; penyok: number } => {
  if (mode === "pintu") return { tekan: 0.2 + Math.sin(f * 0.07) * 0.015, penyok: 0 };     // kehujanan: kempes
  const kecil = pukul(f - SENTAK_KECIL, 5), besar = pukul(f - SENTAK_BESAR, 2);
  const sisa = f >= SENTAK_BESAR + 3 ? 0.62 * (1 - ease(seg(f, PETIR + 6, PETIR + 20))) : 0;   // lekuknya bertahan sampai ia tersentak petir
  return { tekan: 0.14 * kecil + 0.78 * besar, penyok: Math.max(0.42 * Math.max(0, kecil), 0.9 * Math.max(0, besar), sisa) };
};

// ---------- pose ----------
const mix = (a: ArmPose, b: ArmPose, t: number): ArmPose => ({ swing: lerp(a.swing ?? 0, b.swing ?? 0, t), raise: lerp(a.raise ?? 0, b.raise ?? 0, t), bend: lerp(a.bend ?? 0, b.bend ?? 0, t) });
const PEGANG: ArmPose = { swing: 0.78, bend: 1.32, raise: 0.04 }, TURUN: ArmPose = { swing: 0.2, bend: 0.5, raise: 0.02 };
function poseApri(f: number, mode: Mode): Pose {
  if (mode === "pintu") return { headNod: lerp(-0.12, 0.1, ease(seg(f, F.PINTU + 56, F.PINTU + 70))), headTurn: lerp(0, -0.34, ease(seg(f, F.PINTU + 56, F.PINTU + 70))), leanFwd: 0.05, armR: TURUN, armL: { bend: 0.2 } };
  const [, ty] = jalur(APRI_TATAP, f);
  const baca = clamp01(ty / 0.7);                                    // menunduk ke struk seiring matanya turun
  const sodor = Math.max(0, Math.sin(seg(f, W("st02", "struk") - 4, W("st02", "struk") + 26) * Math.PI));   // menyodorkan struknya
  const mundur = pukul(f - SENTAK_BESAR, 2);
  return {
    headNod: baca * 0.2 - Math.max(0, mundur) * 0.16, headTurn: -0.06, headTilt: 0.05 * Math.sin(f * 0.04),
    leanFwd: 0.04 + sodor * 0.08 - Math.max(0, mundur) * 0.14, bob: -Math.max(0, mundur) * 0.03,
    armR: mix(PEGANG, { swing: 1.15, bend: 0.75, raise: 0.1 }, sodor), armL: { swing: Math.max(0, mundur) * 0.5, raise: Math.max(0, mundur) * 0.35, bend: 0.25 + Math.max(0, mundur) * 0.9 },
  };
}
function poseKasir(f: number): Pose {
  const angkat = ease(seg(f, F.KASIR3 + 9, F.KASIR3 + 30));           // kepala menyusul matanya
  const gigit = Math.max(...GIGIT.map((g) => Math.sin(seg(f, g - 9, g + 5) * Math.PI)));
  return {
    headNod: lerp(0.2, 0.02, angkat) + gigit * 0.06, headTurn: lerp(-0.2, 0.03, angkat), headTilt: lerp(0.03, -0.07, angkat),
    armR: mix({ swing: 0.52, bend: 1.5, raise: 0.06 }, { swing: 1.05, bend: 2.25, raise: -0.42 }, gigit), armL: { swing: 0.35, bend: 0.55, raise: 0.03 },
  };
}

// ---------- adegan 3D ----------
const KAPUK = Array.from({ length: 9 }, (_, i) => { const r = (n: number) => { const x = Math.sin((i + 1) * n) * 43758.5453; return x - Math.floor(x); }; return { vx: -0.035 - r(12.9) * 0.05, vy: 0.03 + r(78.2) * 0.06, vz: (r(3.3) - 0.5) * 0.04, s: 0.05 + r(41.1) * 0.06 }; });

const Scene: React.FC<{ f: number }> = ({ f }) => {
  const { scene, camera } = useThree();
  const apri = useMemo(() => {
    const w = new Warga({ ...APRI, prop: null });
    const struk = mesh(new THREE.PlaneGeometry(0.2, 0.36), toon("#fffdf2", { side: THREE.DoubleSide, key: "struk-tangan" }), 0, 0.1, 0.15);
    struk.rotation.x = -0.5; w.handR.add(struk);
    return { w, struk };
  }, []);
  const kasir = useMemo(() => new Warga(KASIR), []);
  const toko = useMemo(() => buildToko(), []);
  const kapuk = useMemo(() => { const g = new THREE.Group(); KAPUK.forEach((k) => g.add(mesh(sphere(k.s), toon("#fffdf6")))); return g; }, []);
  const lights = useMemo(() => {
    // warna dan kuat lampu disamakan dengan look "sore" serial (Episode11.tsx): kulit hangat, rambut cokelat tua tetap berbentuk
    const hemi = new THREE.HemisphereLight("#fff4e8", "#d2bcc6", 1.16);
    const depan = new THREE.DirectionalLight("#ffe6cc", 2.2);
    depan.position.set(-3, 9, 7); depan.target.position.set(1, 1, -1);
    depan.castShadow = true; depan.shadow.mapSize.set(2048, 2048);
    const c = depan.shadow.camera as THREE.OrthographicCamera; c.left = -10; c.right = 10; c.top = 10; c.bottom = -10; c.near = 0.5; c.far = 40;
    depan.shadow.bias = -0.0004; depan.shadow.normalBias = 0.02; depan.shadow.radius = 4;
    const balik = new THREE.DirectionalLight("#ffe6cc", 0.85);
    balik.position.set(3, 7, -9); balik.target.position.set(1, 1.2, 0.5);
    const g = new THREE.Group(); g.add(hemi, depan, depan.target, balik, balik.target);
    return { g, hemi, depan, balik };
  }, []);
  const fx = useMemo(() => ({
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.42, luminanceThreshold: 0.9, mipmapBlur: true }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
  }), []);

  const { s, k } = shotAt(f);
  const mode = s.mode;
  if (!(scene.background instanceof THREE.Color)) scene.background = new THREE.Color();
  (scene.background as THREE.Color).set("#0c1230");

  // kamera: dorong pelan, sedikit goyang tangan
  const b = s.b ?? s.a, e = ease(k);
  const pos = lerp3(s.a.pos, b.pos, e), look = lerp3(s.a.look, b.look, e);
  const [gx, gy] = goyangKamera(f, 0.35);
  const guncang = Math.max(0, pukul(f - SENTAK_BESAR, 0)) * (f < SENTAK_BESAR + 14 ? 1 : 0);   // layar ikut tersentak sekali
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(pos[0] + gx, pos[1] + gy + Math.sin((f - SENTAK_BESAR) * 2.4) * 0.03 * guncang, pos[2]);
  cam.fov = lerp(s.a.fov, b.fov, e); cam.updateProjectionMatrix();
  cam.lookAt(look[0], look[1], look[2]);

  // set: dinding belakang kasir dilepas kalau kamera berdiri di baliknya
  toko.belakang.visible = mode !== "apri";
  toko.kertas.scale.y = mode === "struk" && f < F.DUA ? lerp(0.7, 1, ease(seg(f, 0, 14))) : 1;
  const kil = f - PETIR;
  toko.kilat.intensity = kil >= 0 && kil < 16 ? [9, 14, 3, 0, 11, 16, 7, 3, 1.5, 0.8, 0.4, 0.2, 0.1, 0, 0, 0][kil] * 6 : 0;
  toko.hujan(f, seg(f, PETIR + 4, PETIR + 40));
  lights.hemi.intensity = 1.16 + (kil >= 0 && kil < 8 ? 0.5 : 0);
  // User, 21 Des 2026: "rambut asli apri jangan lupa. itu kaya beda". Dengan lampu utama dari belakang kamera lain,
  // rambut cokelat tuanya jatuh ke pita tergelap dan jambulnya jadi gumpalan hitam. Lampu utama selalu dari sisi kamera.
  const dariBalik = mode === "apri";
  lights.balik.intensity = dariBalik ? 2.2 : 0.85; lights.depan.intensity = dariBalik ? 0.85 : 2.2;
  // lampu utama: kiri-atas-depan tokoh dilihat dari kamera, seperti di serial
  lights.balik.position.set(7, 7, -8.5); lights.depan.position.set(mode === "pintu" ? -6 : -4.5, 7, mode === "pintu" ? 13.5 : 7);

  // ---- Apri ----
  const aw = apri.w;
  aw.root.visible = mode !== "kasir" && mode !== "struk";
  if (aw.root.visible) {
    const di = mode === "pintu" ? PT : AP;
    const dasar = poseApri(f, mode);
    const sejak = sejakKunci(APRI_RAUT, f);
    const exprBadan: Expr = f >= SENTAK_BESAR && f < PETIR ? "melotot" : f >= SENTAK_KECIL && f < SENTAK_KECIL + 30 ? "kaget" : "netral";
    const { pose, dx } = hidup(dasar, { f, seed: 0.4, expr: exprBadan, ganti: sejak, potong: false, bicara: bicaraAt(bicara, "apri", f), tanganL: false, tanganR: true });
    aw.root.rotation.set(0, 0, 0);
    aw.setPose({ ...pose, turn: mode === "pintu" ? 0 : Math.PI });
    aw.root.position.set(di[0] + dx, di[1], di[2]);
    apri.struk.visible = mode !== "pintu";
    const bt = bantalApri(f, mode);
    aw.setBantal(bt.tekan, bt.penyok, 1);
    const m: Muka = mukaPada(APRI_RAUT, f);
    m.kerut = bt.penyok; m.kerutSisi = 1;
    aw.setMuka(hidupkan(m, { f, seed: 1, kata: KATA.apri, tatap: jalur(APRI_TATAP, f), kedipDi: KEDIP_APRI, toleh: (pose.headTurn ?? 0) * 0.6, angguk: (pose.headNod ?? 0) * 0.5 }));
    aw.root.updateMatrixWorld(true);
  }
  // kapuk yang terlontar dari lekuk
  const dk = f - SENTAK_BESAR - 1;
  kapuk.visible = mode === "apri" && dk >= 0 && dk < 30;
  if (kapuk.visible) kapuk.children.forEach((o, i) => {
    const q = KAPUK[i];
    o.position.set(AP[0] - 0.6 + q.vx * dk * 1.4, 1.72 + q.vy * dk - 0.0022 * dk * dk, AP[2] - 0.15 + q.vz * dk);
    o.scale.setScalar(Math.max(0.01, 1 - dk / 30) * (dk < 3 ? dk / 3 : 1));
  });

  // ---- kasir ----
  kasir.root.visible = mode !== "apri";
  if (kasir.root.visible) {
    const dasar = poseKasir(f);
    const { pose, dx } = hidup(dasar, { f, seed: 2.9, expr: "netral", ganti: 99, potong: false, bicara: bicaraAt(bicara, "kasir", f) * 0.45, tanganL: true, tanganR: true });
    kasir.root.rotation.set(0, 0, 0);
    kasir.setPose({ ...pose, turn: 0 });
    kasir.root.position.set(KS[0] + dx, KS[1], KS[2]);
    const m: Muka = mukaPada(KASIR_RAUT, f);
    const sedangBicara = bicara("kasir", f);
    const habisGigit = GIGIT.some((g) => f >= g && f < g + 70);
    m.kunyah = sedangBicara ? 0.3 : habisGigit ? 1 : 0.25;
    kasir.setMuka(hidupkan(m, { f, seed: 7, kata: KATA.kasir, tatap: jalur(KASIR_TATAP, f), kedipDi: KEDIP_KASIR, toleh: (pose.headTurn ?? 0) * 0.6, angguk: (pose.headNod ?? 0) * 0.5 }));
    kasir.root.updateMatrixWorld(true);
  }

  return (
    <>
      <primitive object={lights.g} dispose={null} />
      <primitive object={toko.g} dispose={null} />
      <primitive object={aw.root} dispose={null} />
      <primitive object={kasir.root} dispose={null} />
      <primitive object={kapuk} dispose={null} />
      <EffectComposer multisampling={4}>
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
      </EffectComposer>
    </>
  );
};

// ---------- lapisan 2D ----------
const MONO = "'Courier New', 'Liberation Mono', monospace";
const BARANG: [string, string, number][] = [["PAYUNG", "1", 20], ["PLESTER", "1", 32], ["ES TEH", "2", 44]];
const Kertas: React.FC<{ f: number }> = ({ f }) => {
  const naik = interpolate(f, [0, 12], [70, 0], CL);
  const garis = <div style={{ borderTop: "5px dashed #8d8a7c", margin: "18px 0" }} />;
  const cincin = interpolate(f, [56, 64, 68], [0, 1.06, 1], CL);
  return (
    <div style={{ position: "absolute", left: 190, top: 520 + naik, width: 700, background: "#fffdf2", padding: "44px 48px 70px", fontFamily: MONO, fontWeight: 700, color: "#23252f", transform: "rotate(-2deg)", boxShadow: "0 30px 70px rgba(0,0,0,0.55)", clipPath: "polygon(0 0, 100% 0, 100% 96%, 92% 100%, 84% 96%, 76% 100%, 68% 96%, 60% 100%, 52% 96%, 44% 100%, 36% 96%, 28% 100%, 20% 96%, 12% 100%, 4% 96%, 0 100%)" }}>
      <div style={{ fontSize: 56, textAlign: "center", letterSpacing: 4 }}>TOKO 24 JAM</div>
      {garis}
      <div style={{ position: "relative", fontSize: 50, textAlign: "center", padding: "4px 0" }}>
        SABTU, 21 DES 2026
        {cincin > 0 && <div style={{ position: "absolute", inset: "-8px 34px", border: `10px solid ${RED}`, borderRadius: 26, transform: `scale(${cincin}) rotate(-1.5deg)` }} />}
      </div>
      {garis}
      {BARANG.map(([nama, n, at]) => {
        const nyala = interpolate(f, [at, at + 4, at + 14], [0, 1, 0], CL);
        return (
          <div key={nama} style={{ display: "flex", justifyContent: "space-between", fontSize: 66, lineHeight: 1.36, background: `rgba(255,216,92,${nyala * 0.9})`, padding: "0 10px", transform: `scale(${1 + nyala * 0.04})` }}>
            <span>{nama}</span><span>{n}</span>
          </div>
        );
      })}
      {garis}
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

const NAMA: Record<string, string> = { st02: "APRI", st04: "APRI", st06: "APRI", st03: "KASIR", st05: "KASIR", st07: "KASIR" };
const LABEL = [
  { at: F.APRI1 + 3, name: "APRI", sub: "cuma beli mi instan", color: "#f08a3c" },
  { at: F.KASIR1 + 3, name: "KASIR", sub: "toko 24 jam", color: "#c9302c" },
];

const sfx = (n: string) => staticFile(`sfx/kos/${n}.wav`);
// [frame, bunyi, keras]. Sengaja jarang: di antaranya cuma dengung neon
const BUNYI: [number, string, number][] = [
  [0, "struk_cetak", 0.5], [20, "struk_baris", 0.3], [32, "struk_baris", 0.3], [44, "struk_baris", 0.3],
  ...GIGIT.map((g): [number, string, number] => [g, "kerupuk", 0.34]),
  [SENTAK_KECIL, "pof_kecil", 0.42], [SENTAK_BESAR, "pof", 0.5], [PETIR, "petir", 0.4],
];

export const StrukTesGaya: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { s } = shotAt(frame);
  const buram = s.mode === "struk";
  const vol = (base: number, len: number, masuk = 12, keluar = 12) => (fr: number) => base * interpolate(fr, [0, masuk, len - keluar, len], [0, 1, 1, 0], CL);
  return (
    <AbsoluteFill style={{ background: "#0c1230" }}>
      <AbsoluteFill style={{ filter: buram ? "blur(7px) brightness(0.55)" : undefined }}>
        <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 30, near: 0.1, far: 220 }}>
          <Scene f={frame} />
        </ThreeCanvas>
      </AbsoluteFill>
      {frame < F.DUA && <Kertas f={frame} />}
      {frame < F.DUA - 6 && <Hook f={frame} until={F.DUA - 6} a="STRUK INI" b="TANGGALNYA BESOK" sizeA={76} sizeB={84} />}
      {frame >= F.BANDING && frame < F.APRI4 && <Banding f={frame} />}
      <Labels f={frame} labels={LABEL} />
      <Subtitle f={frame} lines={voice.lines} end={F.END} names={NAMA} />
      {frame >= F.PINTU + 72 && (
        <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", opacity: fadeIn(frame, F.PINTU + 72, 10), fontFamily }}><span style={chip(YELLOW, "#3a2333", 44)}>tes gaya · belum final</span></div>
      )}

      {voice.lines.filter((l) => l.file).map((l) => (
        <Sequence key={l.id} from={l.start} durationInFrames={l.end - l.start + 20}>
          <Audio src={staticFile(l.file!)} />
        </Sequence>
      ))}
      {BUNYI.map(([at, n, v], i) => (
        <Sequence key={i} from={Math.max(0, at)} durationInFrames={120}>
          <Audio src={sfx(n)} volume={v} />
        </Sequence>
      ))}
      <Sequence from={0} durationInFrames={PETIR + 20}>
        <Audio src={sfx("neon")} loop volume={vol(0.1, PETIR + 20, 8, 30)} />
      </Sequence>
      <Sequence from={PETIR + 2} durationInFrames={F.END - PETIR - 2}>
        <Audio src={sfx("hujan")} loop volume={vol(0.3, F.END - PETIR - 2, 40, 20)} />
      </Sequence>
    </AbsoluteFill>
  );
};
