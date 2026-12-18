// "Kos Bu Endang" Season 2 Ep 1 "Speaker Ketawa Jam Dua": timing shared by the 3D scene (S2Episode1.tsx) and the 2D overlays
// (S2Episode1UI.tsx). Everything hangs off voice_s2ep1.json (tools/voice_kos_s2ep1.py). Lines whose `who` is "narasi" are
// Apri's voice-over.
import voice from "./voice_s2ep1.json";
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
  // Babak 1: the oddity. Frame 0 is the hook: 02.00, the speaker lit blue, laughing on its own
  JAM2: W("s2a01", "Selalu") - 4,
  DICABUT: S("s2a02") - 4,
  MASIH: W("s2a02", "Masih") - 4,
  BAYI: W("s2a02", "Suaranya") - 4,
  TUTUP: S("s2a03") - 10,
  KATA4: S("s2a04") - 5,
  JADI: W("s2a04", "Jadi") - 4,
  ADIT5: S("s2a05") - 8,
  // Babak 2: what it costs
  SEHARI: S("s2a06") - 10,
  FOTO: W("s2a06", "Yang") - 4,
  BARU: S("s2a07") - 8,
  BENERIN: S("s2a08") - 8,
  NANTI: S("s2a09") - 4,
  // Babak 3: looking into it
  STRUK: S("s2a10") - 8,
  CATAT: W("s2a10", "Tiga") - 4,
  HANTU: W("s2a10", "Hantu") - 4,
  MALAM4: S("s2a11") - 10,
  JAM2PAS: W("s2a11", "Jam") - 4,
  TERIAK: S("s2a12") - 12,
  LAGI: W("s2a12", "Adit", 1) - 4,
  DUA13: S("s2a13") - 5,
  NGGAK14: S("s2a14") - 4,
  BENTAR: S("s2a15") - 8,
  BERARTI: W("s2a15", "Berarti") - 4,
  MIC: S("s2a16") - 5,
  BUKAN16: W("s2a16", "Ini") - 4,
  ADA16: W("s2a16", "Ada", 1) - 4,
  // Babak 4: the proof, carried on foot
  PAGAR: S("s2a17") - 8,
  PUTUS: W("s2a17", "Suaranya") - 4,
  BALIK: S("s2a18") - 6,
  DALAM: W("s2a18", "HP-nya") - 4,
  PINTU: E("s2a18") + 6,
  BUKA: E("s2a19") + 8,
  KELUAR: S("s2a21") - 8,
  KILAS: S("s2a22") - 10,
  SEJAK: W("s2a22", "Sejak") - 4,
  JAUH: S("s2a23") - 5,
  SORE: W("s2a23", "Di", 1) - 4,
  TIGA23: W("s2a23", "Tiga") - 4,
  TANPA: W("s2a23", "Tanpa") - 4,
  GUYS: S("s2a24") - 6,
  GANTI: W("s2a24", "ganti") - 2,
  RALAT: S("s2a25") - 5,
  // Babak 5: the answer
  MATIIN: S("s2a26") - 8,
  DENGER: W("s2a26", "Malam") - 4,
  DINA27: S("s2a27") - 8,
  BUKA28: S("s2a28") - 6,
  JATAH: W("s2a28", "Tapi") - 4,
  PAGI29: S("s2a29") - 10,
  TOMBOL: W("s2a29", "bukan") - 4,
  // the tail
  EKOR: S("s2a30") - 10,
  IBU31: S("s2a31") - 6,
  NGAKAK: W("s2a31", "Yang") - 4,
  KOSINI: W("s2a31", "Kos") - 4,
  BISIK: S("s2a32") - 14,
  END: E("s2a32") + 14,
};
export const TOTAL = voice.total;
