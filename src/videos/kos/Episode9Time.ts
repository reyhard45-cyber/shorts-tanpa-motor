// "Kos Bu Endang" Ep 9 "Seratus Gelas, Nol Rupiah": timing shared by the 3D scene (Episode9.tsx) and the 2D overlays
// (Episode9UI.tsx). Everything hangs off voice_ep9.json (tools/voice_kos_ep9.py). Lines whose `who` is "narasi" are
// Apri's voice-over.
import voice from "./voice_ep9.json";
import { ArmPose } from "../warga/rig";

export { voice };
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const seg = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
export const ease = (x: number) => x * x * (3 - 2 * x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** 0 -> 1 -> 0 pulse: rises over [a, a+r], falls over [b, b+r] */
export const pulse = (f: number, a: number, b: number, r = 10) => ease(seg(f, a, a + r)) * (1 - ease(seg(f, b, b + r)));
/** one sine bump over [a, a+len] */
export const bump = (f: number, a: number, len: number) => (f >= a && f < a + len ? Math.sin(seg(f, a, a + len) * Math.PI) : 0);
export const mixArm = (a: ArmPose, b: ArmPose, t: number): ArmPose => ({ swing: lerp(a.swing ?? 0, b.swing ?? 0, t), raise: lerp(a.raise ?? 0, b.raise ?? 0, t), bend: lerp(a.bend ?? 0, b.bend ?? 0, t) });
export const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const line = (id: string) => voice.lines.find((l) => l.id === id)!;
export const S = (id: string) => line(id).start;
export const E = (id: string) => line(id).end;
/** frame at which the n-th word starting with `w` begins in line `id` */
export const W = (id: string, w: string, n = 0) => line(id).words.filter((x) => x.w.toLowerCase().replace(/^\W+/, "").startsWith(w.toLowerCase()))[n].f;
/** mouth flaps: only for lines the character says on screen (never for "narasi") */
export const talking = (who: string, f: number) => {
  for (const l of voice.lines) {
    if (l.who !== who || f < l.start - 1 || f > l.end + 1) continue;
    for (const w of l.words) if (f >= w.f && f <= w.e) return (f - w.f) % 6 < 4;
  }
  return false;
};

// ---------- key frames: one per shot or insert ----------
export const K = {
  // Babak 1: the accusation. Frame 0 is the hook: a hundred empty cups, and "uang masuk: Rp0"
  BACA: W("k01", "Uang") - 4,
  NOL: W("k01", "nol") - 3,
  APRI2: S("k02") - 3,
  RP0: W("k02", "Uang") - 4,
  DIBILANG: W("k02", "Dan") - 4,
  DODI3: S("k03") - 5,
  CURANG3: W("k03", "Curang") - 5,
  ATURAN4: S("k04") - 5,
  CORET: W("k04", "Coret") - 6,
  LIVE1: E("k04") + 5,
  ADIT1: S("k05") - 5,
  // Babak 2: what it costs (this morning)
  POSTER: S("k06") - 8,
  TUNGGAK: W("k06", "Pas") - 4,
  BATAS: W("k06", "yang") - 4,
  MODAL: S("k07") - 5,
  CELENG: W("k07", "Diambil") - 4,
  ATURAN8: S("k08") - 5,
  QRIS8: W("k08", "Bayar") - 4,
  MENANG8: W("k08", "Yang") - 4,
  KASIR: S("k09") - 5,
  TIAP: W("k09", "Tiap") - 4,
  TAS: W("k09", "HP") - 4,
  DIAM: S("k10") - 14,
  SEREM: W("k10", "Itu") - 4,
  // Babak 3: the mystery
  DODI11: S("k11") - 6,
  EMPAT: W("k11", "Empat") - 4,
  SKOR12: S("k12") - 5,
  SEPI12: W("k12", "Padahal") - 5,
  TERMOS: W("k12", "Bobanya") - 4,
  REZA13: S("k13") - 6,
  BUKTI: W("k13", "Nih") - 4,
  STRUK: S("k14") - 5,
  BARIS: W("k14", "Aku") - 4,
  BUKAN: W("k14", "Nama") - 4,
  CEK: S("k15") - 5,
  SUDUT: W("k15", "Sudutnya") - 4,
  DOBEL: W("k15", "Stikernya") - 4,
  // Babak 4: the proof
  ANGKAT: S("k16") - 12,
  ISTI16: W("k16", "Isti") - 4,
  SCAN: E("k16") + 3,
  BAYAR17: S("k17") - 5,
  EH17: W("k17", "Es") - 5,
  TIPS: S("k18") - 5,
  NAMA18: W("k18", "nama") - 3,
  PIN18: W("k18", "sebelum") - 3,
  HAMPIR: W("k18", "Hampir") - 4,
  ATAS: S("k19") - 6,
  BAWAH: W("k19", "Yang", 1) - 4,
  KEDAI: E("k19") + 4,
  MUNDUR: S("k20") - 10,
  REBUT: S("k21") - 8,
  MUTASI: W("k21", "Ini") - 5,
  NOLEH: E("k21") + 5,
  REPLAY: E("k21") + 36,
  GUYS: S("k22") - 4,
  GANTI: W("k22", "judulnya") - 6,
  RALAT: S("k23") - 5,
  // Babak 5: the answer
  CENTONG: S("k24") - 10,
  BALIKIN: W("k24", "Balikin") - 4,
  TRANSFER: S("k25") - 5,
  TUNGGU: W("k25", "Kali") - 4,
  BUNYI: W("k25", "bunyi") - 2,
  ANGGUK: W("k25", "baru") - 4,
  CORET2: S("k26") - 6,
  AMPLOP: E("k26") + 6,
  AMBIL: S("k27") - 6,
  BUAT: W("k27", "Buat") - 4,
  SEPARUH: S("k28") - 5,
  CICIL: W("k28", "Kamarku") - 4,
  KEDAI28: W("k28", "Kedainya") - 4,
  NAIK: E("k28") + 4,
  WARUNG: S("k29") - 8,
  BACA29: W("k29", "namanya") - 4,
  KERAS: W("k29", "Keras") - 3,
  NORAK: W("k29", "Biarin") - 4,
  END: E("k29") + 14,
};
export const TOTAL = voice.total;

/** a made-up QR-looking pattern (three finder squares + noise). Not a real code: it decodes to nothing */
export const qrBits = (seed: number, n = 21): boolean[][] => {
  let a = seed * 2654435761 >>> 0;
  const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const m = Array.from({ length: n }, () => Array.from({ length: n }, () => rnd() < 0.5));
  for (const [r0, c0] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      const y = r0 + r, x = c0 + c;
      if (y < 0 || x < 0 || y >= n || x >= n) continue;
      const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
      m[y][x] = ring === 3 || ring <= 1;
    }
  }
  return m;
};
