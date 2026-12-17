// "Kos Bu Endang" Ep 10 "Udah Ada yang Bayar": timing shared by the 3D scene (Episode10.tsx) and the 2D overlays
// (Episode10UI.tsx). Everything hangs off voice_ep10.json (tools/voice_kos_ep10.py). Lines whose `who` is "narasi" are
// Apri's voice-over.
import voice from "./voice_ep10.json";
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
  // Babak 1: turned away. Frame 0 is the hook: he holds the money out, she pushes it back
  APRI2: S("l02") - 3,
  NOLAK: W("l02", "Bu") - 4,
  KATANYA: W("l02", "Katanya") - 4,
  SIAPA: S("l03") - 4,
  RAHASIA: S("l04") - 4,
  PASAR: W("l04", "Ibu", 1) - 4,
  INGET: S("l05") - 6,
  PERNAH: W("l05", "Bu") - 4,
  GANTENG: W("l05", "Yang") - 4,
  SEMALAM: S("l06") - 5,
  NUNJUK: W("l06", "Sambil") - 4,
  REZA7: S("l07") - 5,
  BARENG: W("l07", "tiap") - 4,
  AMBIL: W("l07", "Sekarang") - 4,
  // Babak 2: what it costs
  BERES: S("l08") - 20,
  KOPER: W("l08", "Ternyata") - 4,
  ADIT9: S("l09") - 6,
  SEBAR: S("l10") - 5,
  LIVE: W("l10", "Isti") - 4,
  LIMA: W("l10", "Lima") - 4,
  // Babak 3: the accusation (his, this time)
  REZA11: S("l11") - 8,
  EH: W("l11", "Eh") - 4,
  KUNCI: S("l12") - 6,
  NIH: W("l12", "Nih") - 4,
  LHO: S("l13") - 5,
  ADUH: W("l13", "Aduh") - 4,
  NYANGKAL: S("l14") - 5,
  CUKUP: W("l14", "Buatku") - 4,
  DOANG: S("l15") - 5,
  NGEREBUT: W("l15", "Ngerebut") - 4,
  // Babak 4: the proof
  PULANG: S("l16") - 22,
  KOPER16: W("l16", "Kok") - 4,
  KAN: S("l17") - 5,
  IYA: S("l18") - 5,
  BACA: W("l18", "Baca") - 4,
  KUITANSI: S("l19") - 4,
  TIGA: W("l19", "Tiga") - 3,
  DARI: W("l19", "Dari") - 3,
  BERAPA: W("l19", "berapa") - 3,
  BUAT: W("l19", "buat") - 3,
  KETIGA: W("l19", "Baris") - 4,
  TANYA: W("l19", "yang") - 4,
  BISA: S("l20") - 5,
  STEMPEL: W("l20", "Kuitansi") - 8,
  NOLEH: E("l20") + 6,
  GUYS: S("l21") - 4,
  GANTI: W("l21", "ganti") - 2,
  RALAT: S("l22") - 5,
  // Babak 5: the answer
  KAKU: S("l23") - 10,
  SEKARANG: W("l23", "Sekarang") - 4,
  DUA: W("l23", "Ternyata") - 4,
  CENTONG: S("l24") - 6,
  MAAF: S("l25") - 24,
  TAPI: S("l26") - 5,
  CUMA: S("l27") - 5,
  KATA: W("l27", "Kata") - 4,
  DINA28: S("l28") - 10,
  SEPUPU: W("l28", "Namanya") - 4,
  BEKU: E("l28") + 6,
  SELAMA: W("l29", "Selama") - 4,
  NIH30: S("l30") - 6,
  SISA: W("l30", "Sisanya") - 4,
  MANA: S("l31") - 6,
  IBU: S("l32") - 5,
  TULIS: S("l33") - 12,
  NUNGGAK: W("l33", "Sekarang") - 4,
  KALI: W("l33", "Tapi") - 4,
  END: E("l33") + 14,
};
export const TOTAL = voice.total;
