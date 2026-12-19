// "Kos Bu Endang" Season 2 Ep 3 "Nenek di Belakang Isti" (rewritten 19 Des 2026: a real apparition instead of dust
// orbs): timing shared by the 3D scene (S2Episode3.tsx) and the 2D overlays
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
  // Babak 1: the oddity. Frame 0 is the hook: her live, and an old woman standing behind her
  SELALU: W("s2c01", "Selalu") - 4,
  LANGSUNG: S("s2c02") - 4,                    // seen from inside the room: nobody
  KAMERA: W("s2c02", "Dilihat", 1) - 4,        // seen through the phone: there
  SENYUM: W("s2c02", "Senyum") - 4,
  NAIK3: S("s2c03") - 4,
  SEPAKAT: W("s2c03", "Malam", 1) - 4,
  NIPU: W("s2c03", "Isti") - 4,                // somebody else's clip about her, full screen
  ADIT4: S("s2c04") - 6,
  SUMPAH: S("s2c05") - 6,
  // Babak 2: what it costs
  LAPOR: S("s2c06") - 6,                       // the report, full screen
  UANGKOS: W("s2c06", "Padahal") - 4,
  BERHENTI: S("s2c07") - 8,
  KATA8: S("s2c08") - 4,
  JADI: W("s2c08", "Jadi") - 2,                // the ring light is unplugged
  DINA9: S("s2c09") - 8,
  // Babak 3: looking into it
  TONTON: S("s2c10") - 8,
  STRUK: W("s2c10", "aku", 1) - 4,             // the back of the receipt, full screen
  SITU: W("s2c10", "Dia") - 4,                 // a replay: always the same spot
  RABU: S("s2c11") - 4,                        // the wet night's replay: nobody behind her
  HUJAN: W("s2c11", "Rabu", 1) - 4,
  DINA12: S("s2c12") - 8,
  JENDELA12: W("s2c12", "Dia", 1) - 4,         // the replay again: she is turned to the window
  LEWAT: S("s2c13") - 6,
  LAP: S("s2c14") - 8,
  GANTI14: W("s2c14", "HP-nya") - 4,
  TETEP: W("s2c14", "Neneknya") - 4,           // through his phone: still there
  KEKAMERA: W("s2c14", "Sekali") - 4,          // and this once she turns to the lens
  BERDIRI: S("s2c15") - 10,
  ARAH: W("s2c15", "ngadep") - 4,
  JENDELA15: W("s2c15", "Jendela") - 4,
  LUAR16: S("s2c16") - 8,
  BANGKU: W("s2c16", "ada") - 4,
  BUKAN: W("s2c16", "Bukan") - 4,
  TINGGI: W("s2c16", "Tingginya") - 4,
  JAM17: S("s2c17") - 8,
  ORANG: W("s2c17", "Itu", 1) - 4,           // (the first "itu" is inside the sentence before)
  // Babak 4: the proof
  MINGGU: S("s2c18") - 10,
  NUNGGU: W("s2c18", "Kami") - 4,
  NUNJUK: S("s2c19") - 8,
  NAIK20: S("s2c20") - 8,
  TEMPEL: W("s2c20", "HP-nya") - 4,
  KAMU: S("s2c21") - 10,
  HPNYA: S("s2c22") - 8,                       // his phone, full screen
  HAFAL: W("s2c22", "Dia") - 4,
  TAHUNYA: W("s2c22", "Tahunya") - 4,
  PAPAN: W("s2c22", "Papan") - 4,
  GUYS: S("s2c23") - 8,
  GANTI23: W("s2c23", "judulnya") - 4,
  RALAT: S("s2c24") - 6,
  // Babak 5: the answer
  LANJUT: S("s2c25") - 8,
  TIRAI: W("s2c25", "Tapi") - 4,
  PAKRT: S("s2c26") - 8,
  DICABUT: W("s2c26", "Laporannya") - 4,       // the reports withdrawn, full screen
  PAPAN26: W("s2c26", "Papan") - 4,
  // the tail
  EKOR: S("s2c27") - 10,
  ULANG27: W("s2c27", "nenek") - 4,
  EMAK: S("s2c28") - 14,
  FOTO: W("s2c28", "Itu", 1) - 4,
  TAMU: W("s2c28", "Emak", 2) - 4,
  GESER: E("s2c28") + 6,
  BISIK: S("s2c29") - 8,
  END: E("s2c29") + 14,
};
export const TOTAL = voice.total;
