// "Kos Bu Endang" Ep 11 "Lowongan dari Bandung": timing shared by the 3D scene (Episode11.tsx) and the 2D overlays
// (Episode11UI.tsx). Everything hangs off voice_ep11.json (tools/voice_kos_ep11.py). Lines whose `who` is "narasi" are
// Apri's voice-over.
import voice from "./voice_ep11.json";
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
  // Babak 1: the accusation. Frame 0 is the hook: accepted for a job in ten minutes, on one condition
  APRI2: S("m02") - 3,
  GAJI: W("m02", "Gajinya") - 4,
  CUMA: W("m02", "Cuma") - 4,
  JAHAT: W("m02", "dan") - 4,
  ENDANG3: S("m03") - 5,
  ADIT4: S("m04") - 8,
  MUKA: S("m05") - 6,
  BUKAN: W("m05", "Tapi") - 4,
  // Babak 2: what it costs
  GRUP: S("m06") - 10,
  NGELAMAR: W("m06", "Dina") - 4,
  DITERIMA: W("m06", "Sepuluh") - 4,
  SYARAT: S("m07") - 5,
  TRANSFER: W("m07", "Transfer") - 3,
  SEJUTA: W("m07", "Sejuta") - 4,
  PALING: W("m07", "Paling") - 4,
  CELENG: S("m08") - 5,
  NANYA: S("m09") - 5,
  KERJA: W("m09", "Kerja") - 4,
  KATA: W("m09", "Kata") - 4,
  PADAHAL: W("m09", "Padahal") - 4,
  ABIS: S("m10") - 6,
  BESOK: W("m10", "Padahal") - 4,
  // Babak 3: he looks again, slowly
  KAMAR: S("m11") - 18,
  BUKA: W("m11", "Aku") - 4,
  SATU: S("m12") - 5,
  DUA: S("m13") - 5,
  TIGA: S("m14") - 5,
  DIBAYAR: W("m14", "Kerja") - 4,
  PETA: S("m15") - 5,
  NOMOR: W("m15", "Jadi") - 4,
  // Babak 4: the proof, five minutes before nine
  TERAS: E("m15") + 6,
  TAHAN: S("m17") - 8,
  PANGGIL: E("m17") + 4,
  HALO: S("m18") - 3,
  MBAK: S("m19") - 5,
  JAWAB: S("m20") - 10,
  NGGAK: W("m20", "Nggak") - 4,
  PENIPUAN: W("m20", "Itu") - 4,
  HENING: E("m20") + 6,
  CHAT21: E("m20") + 40,
  KASIH: S("m22") - 6,
  BLOKIR: W("m22", "Saya") - 4,
  ISTI23: S("m23") - 8,
  NGAKU: W("m23", "aku") - 2,
  RALAT: S("m24") - 5,
  // Babak 5: the answer
  MAAF: S("m25") - 10,
  BUKAN25: W("m25", "Kamu") - 4,
  KETIPU: W("m25", "Kamu", 1) - 4,
  SAMA: S("m26") - 6,
  SUKA: S("m27") - 6,
  NOLEH: E("m27") + 4,
  TAHU: S("m28") - 6,
  LUBER: E("m28") + 4,
  TERAS29: S("m29") - 6,
  SEWA: W("m29", "Sewanya") - 4,
  REZA30: S("m30") - 6,
  MINGGU: S("m31") - 30,
  KEDAI31: W("m31", "Kedainya") - 4,
  PERTAMA: W("m31", "Pelanggan") - 4,
  SEPULUH: S("m32") - 5,
  BAYAR33: S("m33") - 6,
  BENER: W("m33", "Bener") - 4,
  TING: E("m33") + 6,
  TEPAT: W("m34", "tepat") - 12,
  END: E("m34") + 14,
};
export const TOTAL = voice.total;
