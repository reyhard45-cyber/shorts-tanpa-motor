// "Kos Bu Endang" Season 2 Ep 2 "Wajah di Tembok": timing shared by the 3D scene (S2Episode2.tsx) and the 2D overlays
// (S2Episode2UI.tsx). Everything hangs off voice_s2ep2.json (tools/voice_kos_s2ep2.py). Lines whose `who` is "narasi" are
// Apri's voice-over.
import voice from "./voice_s2ep2.json";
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
  // Babak 1: the oddity. Frame 0 is the hook: a face on the wall, one drop running from its eye
  JAM5: W("s2b01", "Tiap") - 4,
  SENIN: S("s2b02") - 4,
  JUMAT: W("s2b02", "Jumat") - 4,
  ADIT3: S("s2b03") - 8,
  GANTI4: S("s2b04") - 10,
  KATANYA: S("s2b05") - 5,
  SEBULAN: W("s2b05", "Baru") - 4,
  EMPAT: W("s2b05", "Empat") - 4,
  // Babak 2: what it costs
  TIDUR: S("s2b06") - 12,
  MUNGGUNG: W("s2b06", "Tidur", 1) - 4,
  LIVE7: S("s2b07") - 5,
  NONTON: W("s2b07", "Yang") - 4,
  NOL: W("s2b07", "Yang", 1) - 4,
  DINA8: S("s2b08") - 10,
  BASAH8: W("s2b08", "Tapi") - 4,
  // Babak 3: looking into it
  TEMPEL: S("s2b09") - 6,
  KALAU: W("s2b09", "Kalau") - 4,
  SALAHKU: W("s2b09", "Berarti") - 4,
  BESOK: S("s2b10") - 6,
  BALIKNYA: W("s2b10", "Tapi") - 4,
  DALEM: W("s2b10", "Airnya") - 4,
  STRUK: S("s2b11") - 6,
  CATAT: W("s2b11", "jam") - 4,
  SELALU: W("s2b11", "Selalu") - 4,
  ADIT12: S("s2b12") - 6,
  PULANG: S("s2b13") - 5,
  SUMBER: W("s2b13", "Yang") - 4,
  KELUAR: S("s2b14") - 12,
  ATAS: W("s2b14", "Tepat") - 4,
  GAYUNG: W("s2b14", "Segayung") - 6,
  // Babak 4: the proof
  MANA: S("s2b15") - 14,
  BENTAR: S("s2b16") - 5,
  NAIK: W("s2b16", "Dit") - 4,
  TUANG: W("s2b16", "Tuang") - 4,
  SIRUP: S("s2b17") - 10,
  SIRAM: W("s2b17", "warnanya") - 8,
  DUA: S("s2b18") - 12,
  TIGA: W("s2b18", "Tiga") - 4,
  MERAH: W("s2b18", "Terus") - 6,
  DARAH: S("s2b19") - 6,
  COLEK: E("s2b19") + 4,
  MANIS: S("s2b20") - 3,
  POTIBU: W("s2b20", "Dari") - 4,
  JALUR: S("s2b21") - 8,
  TIAPSORE: W("s2b21", "Tiap") - 4,
  GUYS: S("s2b22") - 6,
  GANTI22: W("s2b22", "ganti") - 2,
  RALAT: S("s2b23") - 6,
  // Babak 5: the answer
  BALAS: S("s2b24") - 10,
  IYA: S("s2b25") - 6,
  UTANG: W("s2b25", "Tapi") - 4,
  TAMBAL: S("s2b26") - 8,
  DIGESER: W("s2b26", "potnya") - 3,
  DICAT: W("s2b26", "temboknya") - 3,
  BAYAR: W("s2b26", "Yang") - 4,
  // the tail
  TUKANG: S("s2b27") - 12,
  COLOKAN: W("s2b27", "Colokan", 1) - 4,
  NOLEH: E("s2b27") + 6,
  EMAK: S("s2b28") - 5,
  FOTO: W("s2b28", "Dulu") - 4,
  BISIK: S("s2b29") - 16,
  END: E("s2b29") + 14,
};
export const TOTAL = voice.total;
