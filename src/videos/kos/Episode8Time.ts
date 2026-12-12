// "Kos Bu Endang" Ep 8 "Dituduh Maling": timing shared by the 3D scene (Episode8.tsx) and the 2D overlays (Episode8UI.tsx).
// Everything hangs off voice_ep8.json (tools/voice_kos_ep8.py). Lines whose `who` is "narasi" are Apri's voice-over.
import voice from "./voice_ep8.json";
import { ArmPose } from "../warga/rig";

export { voice };
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const seg = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
export const ease = (x: number) => x * x * (3 - 2 * x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** 0 -> 1 -> 0 pulse: rises over [a, a+r], falls over [b, b+r] */
export const pulse = (f: number, a: number, b: number, r = 8) => ease(seg(f, a, a + r)) * (1 - ease(seg(f, b, b + r)));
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
  // Babak 1: the accusation
  MALING: W("j01", "Maling") - 3,
  KOPER1: W("j01", "Angkat") - 2,
  APRI2: S("j02") - 3,
  SEPAKAT: W("j02", "Dan") - 3,
  KEMARIN: S("j03") - 3,
  NUNGGAK: S("j04") - 3,
  DOMPET: W("j04", "Cocok") - 3,
  PIN: S("j05") - 5,
  LIVE1: S("j06") - 3,
  ADIT1: S("j07") - 4,
  // Babak 2: what it costs
  LEMPAR: S("j08") - 8,
  KELUAR: W("j08", "Atau") - 4,
  SEPI: E("j08") + 8,
  TURUN: W("j09", "Dia") - 4,
  DINA10: S("j10") - 6,
  JAMIN: W("j10", "Jaminan") - 4,
  CELENG: S("j11") - 6,
  HABIS: W("j11", "Buat") - 4,
  HARI: S("j12") - 5,
  SEMBUNYI: W("j12", "jadi") + 4,
  PINTU: W("j12", "Tiap") - 5,
  // Babak 3: the mystery
  SALDO: S("j13") - 9,
  SENTUH: W("j13", "Padahal") - 4,
  KOMPLOT: S("j14") - 4,
  TENGAH: E("j14") + 6,
  MELEK: S("j16") - 2,
  NYALA: W("j16", "Jam") - 4,
  LAYAR: W("j16", "HP"),
  OTP: W("j16", "Kode") - 4,
  SIAPA: W("j16", "Siapa") - 4,
  INGET: S("j17") - 4,
  PAMER: W("j17", "Minggu") - 4,
  KATANYA: W("j17", "Katanya") - 4,
  // Babak 4: the proof
  MALAM4: S("j18") - 8,
  ACARA: W("j18", "Acaranya") - 4,
  BU19: S("j19") - 6,
  PEGANG: W("j19", "Ibu", 1) - 4,
  SETELAN: S("j20") - 4,
  IZIN: W("j20", "Izin") - 3,
  SMS: W("j20", "SMS") - 3,
  DAFTAR: W("j20", "Di") - 3,
  ADA: S("j21") - 3,
  LINGKAR: W("j21", "Undangan") - 2,
  PERSIS: W("j21", "Persis") - 4,
  MAH: S("j22") - 5,
  TENANG: S("j23") - 5,
  KOTAK: S("j24") - 5,
  TERUS: W("j24", "Aplikasi") - 4,
  JEMPOL: W("j24", "Yang", 1) - 4,
  NOLEH: E("j24") + 4,
  GANTI: W("j25", "judulnya") - 6,
  RALAT: S("j26") - 5,
  // Babak 5: the answer
  PESAWAT: S("j27") - 7,
  HAPUS: W("j27", "Hapus") - 3,
  TELEPON: W("j27", "Telepon") - 4,
  HILANG: W("j27", "Uang") - 4,
  SELAMAT: W("j27", "sisanya") - 2,
  TUNJUK: S("j28") - 10,
  MAAF: W("j28", "Maaf") - 4,
  KATA: W("j28", "Satu") - 4,
  TUNDUK: S("j29") - 8,
  BALIK: S("j30") - 5,
  TERIMA: W("j30", "balik") - 2,
  SENYUM: W("j30", "ke") - 2,
  NAIK: W("j30", "malam") + 4,
  PAPAN: S("j31") - 10,
  KAMAR: S("j32") - 6,
  DEKAT: W("j32", "Masih") - 4,
  PADAM: W("j32", "maling") + 12,
  END: E("j32") + 16,
};
export const TOTAL = voice.total;
