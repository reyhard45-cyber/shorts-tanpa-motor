// "Kos Bu Endang" Season 2 Ep 3 "Arwah di Live Isti": timing shared by the 3D scene (S2Episode3.tsx) and the 2D overlays
// (S2Episode3UI.tsx). Everything hangs off voice_s2ep3.json (tools/voice_kos_s2ep3.py). Lines whose `who` is "narasi" are
// Apri's voice-over.
import voice from "./voice_s2ep3.json";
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
  // Babak 1: the oddity. Frame 0 is the hook: Isti live, white orbs drifting behind her
  JAM11: W("s2c01", "Selalu") - 4,
  LANGSUNG: S("s2c02") - 4,
  KAMERA: W("s2c02", "Dilihat", 1) - 4,
  NAIK3: S("s2c03") - 4,
  SEPAKAT: W("s2c03", "Malam", 1) - 4,
  NIPU: W("s2c03", "Isti") - 4,
  ADIT4: S("s2c04") - 8,
  SUMPAH: S("s2c05") - 6,
  // Babak 2: what it costs
  LAPOR: S("s2c06") - 6,
  UANGKOS: W("s2c06", "Padahal") - 4,
  JUJUR: S("s2c07") - 6,
  BIASANYA: W("s2c07", "Biasanya") - 4,
  SEKARANG: W("s2c07", "Sekarang") - 4,
  SEWA: S("s2c08") - 10,
  DINA9: S("s2c09") - 6,
  // Babak 3: looking into it
  TONTON: S("s2c10") - 8,
  STRUK: W("s2c10", "Bolanya") - 4,
  RABU: W("s2c10", "Cuma") - 4,
  HUJAN: S("s2c11") - 6,
  MALAMLAIN: W("s2c11", "Malam") - 4,
  DINA12: S("s2c12") - 6,
  NEMPEL: W("s2c12", "Nempel") - 4,
  LEWAT: S("s2c13") - 5,
  BEDAK: S("s2c14") - 8,
  PENUH: W("s2c14", "Layarnya") - 4,
  DEBU: S("s2c15") - 6,
  RING: W("s2c15", "Isti") - 4,
  SIAPA: W("s2c15", "Tinggal") - 4,
  JENDELA: S("s2c16") - 10,
  NEPUK: W("s2c16", "Dan") - 4,
  SEBELUM: W("s2c16", "nepuk") - 8,
  // Babak 4: the proof
  KLARIF: S("s2c17") - 12,
  MARAH: W("s2c17", "Yang") - 4,
  LIAT: S("s2c18") - 5,
  MASAPRI: W("s2c18", "Mas") - 4,
  TEPUK: S("s2c19") - 10,
  SATURT: E("s2c19") + 4,
  GUYS: S("s2c21") - 6,
  GANTI21: W("s2c21", "ganti") - 2,
  RALAT: S("s2c22") - 6,
  // Babak 5: the answer
  CUCI: S("s2c23") - 10,
  PERTAMA: S("s2c24") - 6,
  DICABUT: S("s2c25") - 6,
  SARUNG: W("s2c25", "Aku") - 4,
  MASBANTAL: W("s2c25", "Mas") - 4,
  SEWA26: S("s2c26") - 6,
  ANGKER: W("s2c26", "Kosnya") - 4,
  BANTALKU: W("s2c26", "Yang") - 4,
  // the tail
  EKOR: S("s2c27") - 12,
  PUNDAK: W("s2c27", "Tapi") - 4,
  EMAK: S("s2c28") - 8,
  FOTO: W("s2c28", "Emak", 1) - 4,
  GESER: E("s2c28") + 4,
  BISIK: S("s2c29") - 8,
  END: E("s2c29") + 14,
};
export const TOTAL = voice.total;
