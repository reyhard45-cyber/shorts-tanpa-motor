// Timeline of "Sebulan Tanpa Motor": shots timed to the ElevenLabs word timings in voice.json (frames @30 fps),
// camera grammar from the template (cuts on big jumps, smootherstep glides 18-40 f, every hold creeps in,
// flip-sign kicks on impacts), DOF per beat, crossfades at place/time changes, white flash after the hook.
import voice from "./voice.json";

export const FPS = 30;
export const TOTAL: number = voice.total;
export type V3 = [number, number, number];
export type Light = "day" | "golden";

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------- words ----------------
type Word = { f: number; e: number; w: string };
type Line = { id: string; start: number; end: number; file: string; kid: boolean; words: Word[] };
export const LINES = voice.lines as Line[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** frame of the nth occurrence of `word` (prefix match) in line `id` */
export const W = (id: string, word: string, nth = 0): number => {
  const l = LINES.find((x) => x.id === id);
  if (!l) throw new Error(`no line ${id}`);
  const hits = l.words.filter((w) => norm(w.w).startsWith(norm(word)));
  if (!hits[nth]) throw new Error(`no word ${word} in ${id}`);
  return hits[nth].f;
};
export const lineOf = (id: string) => LINES.find((x) => x.id === id)!;

// ---------------- places ----------------
/** road (hook + walk): along x at z = 0 */
export const ROAD = { x: 0 };
/** kampung gang: along x at z = 0, centred on x = 400; north row fronts at z = -4 (teras to z = -1.8) */
export const GANG = { x: 400, front: -4.0, teras: 0.22 };
/** Darto's house: north row, centred x = 400; bench, parking spot, table on its teras */
export const HOME = { x: 400, spot: [402.1, 0.22, -2.75] as V3, bench: [397.9, 0.22, -3.25] as V3 };
/** station platform: x around 700, platform top y = 1.1 from z = -2 to 6, train at z = -4 */
export const STATION = { x: 700, top: 1.1 };

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: Light; place: "road" | "gang" | "station" | "teras" };
const B = (id: string) => lineOf(id).start;
const S2 = B("b02") - 7, S3 = W("b03", "motornya") - 2, S4 = B("b04") - 5, S5 = B("b05") - 4, S6 = B("b06") - 4,
  S7 = B("b07") - 4, S7b = W("b07", "sialnya") - 4, S8 = B("b08") - 4, S8b = W("b08", "motor", 1) - 6, S9 = B("b09") - 6,
  S10 = B("b10") - 4, S11 = B("b11") - 6, S12 = B("b12") - 8;
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: S2, light: "day", place: "road" },
  { id: 2, a: S2, b: S3, light: "golden", place: "gang" },
  { id: 3, a: S3, b: S4, light: "golden", place: "gang" },
  { id: 4, a: S4, b: S5, light: "day", place: "station" },
  { id: 5, a: S5, b: S6, light: "day", place: "road" },
  { id: 6, a: S6, b: S7, light: "day", place: "teras" },
  { id: 7, a: S7, b: S7b, light: "day", place: "gang" },
  { id: 8, a: S7b, b: S8, light: "day", place: "teras" },
  { id: 9, a: S8, b: S8b, light: "day", place: "gang" },
  { id: 10, a: S8b, b: S9, light: "day", place: "teras" },
  { id: 11, a: S9, b: S10, light: "golden", place: "gang" },
  { id: 12, a: S10, b: S11, light: "day", place: "teras" },
  { id: 13, a: S11, b: S12, light: "day", place: "teras" },
  { id: 14, a: S12, b: TOTAL, light: "day", place: "teras" },
];
export const XFADE: Record<number, number> = { 4: 8, 5: 8, 11: 12, 12: 10 };
export const FLASH_AT = S2 - 6;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story motion (shared by world.ts and the camera) ----------------
/** shot 5: Darto walks +x along the empty road; passenger waits ahead, then follows */
export const WALK = { f0: S5, x0: -4, v: 1.25, z: 1.6, pax: 6.2 };
export const dartoWalkX = (f: number) => WALK.x0 + (WALK.v * (f - WALK.f0)) / FPS;
export const PICKUP = WALK.f0 + Math.round(((WALK.pax - 1.3 - WALK.x0) / WALK.v) * FPS); // he reaches the passenger
/** shot 11 (golden): Darto + kid stroll +x along the gang */
export const STROLL = { f0: S9, x0: 386, v: 0.95 };
export const strollX = (f: number) => STROLL.x0 + (STROLL.v * (f - STROLL.f0)) / FPS;

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 38, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixCam(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
/** dolly push toward the look point: k = exp(-rate * frames since f0) */
const push = (pos: V3, look: V3, f: number, f0: number, rate = 0.0025, rest: Partial<Cam> = {}): Shot => {
  const k = Math.exp(-rate * Math.max(0, f - f0));
  return { pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest };
};
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

const HX = HOME.x, SP = HOME.spot, BE = HOME.bench;
const CAMS: Record<number, Key[]> = {
  // 1 hook: high 3/4 over the busy road, creeping in; punch on "Barengan"
  1: [
    { f: 0, s: (f) => push([-13, 3.6, 11.5], [5, 0.7, -1.5], f, 0, 0.0016, { fov: 44 }) },
    { f: W("b01", "barengan") - 8, dur: 20, s: (f) => push([-10, 3.0, 9.0], [5, 0.7, -1.5], f, W("b01", "barengan"), 0.004, { fov: 44 }) },
  ],
  // 2 Darto in front of his house at dawn, full figure -> MS as the helmet goes on
  2: [
    { f: S2, s: (f) => push([HX - 0.6, 1.55, 3.4], [HX - 0.8, 1.35, -2.9], f, S2, 0.0012) },
    { f: W("b02", "waktu") - 6, dur: 30, s: (f) => push([HX - 0.7, 1.7, 0.9], [HX - 0.8, 1.6, -2.9], f, W("b02", "waktu"), 0.002) },
  ],
  // 3 the empty spot -> Darto yells -> neighbours -> crane up over the whole gang
  3: [
    { f: S3, s: (f) => push([SP[0] + 0.5, 1.35, 1.6], [SP[0], 0.45, SP[2]], f, S3, 0.003) },
    { f: W("b03", "dia") - 4, dur: 20, s: (f) => push([HX + 0.2, 1.5, 1.4], [HX - 0.6, 1.5, -2.9], f, W("b03", "teriak"), 0.004) },
    { f: W("b03", "tetangganya") - 2, cut: true, s: (f) => push([HX - 6.5, 1.8, 0.9], [HX + 6, 1.45, -1.0], f, W("b03", "tetangganya"), 0.0015, { fov: 44 }) },
    { f: W("b03", "satu") - 8, dur: 34, s: () => ({ pos: [HX - 16, 11, 4.5], look: [HX + 4, 0, -1.2], fov: 46 }) },
  ],
  // 4 station: wide over the packed platform, punch on "lebaran"
  4: [
    { f: S4, s: (f) => push([STATION.x - 18, 3.6, 4.8], [STATION.x + 3, 1.9, 1.6], f, S4, 0.002, { fov: 44 }) },
    { f: W("b04", "lebaran") - 4, dur: 18, s: (f) => push([STATION.x - 13, 3.0, 4.2], [STATION.x + 3, 1.9, 1.6], f, W("b04", "lebaran"), 0.003, { fov: 44 }) },
  ],
  // 5 the walk: trucking alongside Darto; widen to show the passenger behind him
  5: [
    { f: S5, s: (f) => ({ pos: [dartoWalkX(f) + 0.8, 1.55, 6.6], look: [dartoWalkX(f) + 0.8, 1.25, WALK.z] }) },
    { f: W("b05", "penumpangnya", 1) - 10, dur: 30, s: (f) => ({ pos: [dartoWalkX(f) + 0.2, 2.2, 10.5], look: [dartoWalkX(f) - 0.6, 1.1, WALK.z], fov: 40 }) },
  ],
  // 6 exhausted on the bench
  6: [{ f: S6, s: (f) => push([BE[0] + 0.5, 1.2, 1.5], [BE[0], 0.95, BE[2]], f, S6, 0.0025) }],
  // 7 tilt up to the bluer sky
  7: [
    { f: S7, s: () => ({ pos: [HX + 1.5, 1.6, 0.6], look: [HX + 1.5, 2.0, -4] }) },
    { f: W("b07", "langit") - 10, dur: 40, s: () => ({ pos: [HX + 1.5, 1.4, 0.8], look: [HX + 2.0, 9, -16], fov: 46 }) },
  ],
  // 8 the bill lands on his lap
  8: [
    { f: S7b, s: (f) => push([BE[0] + 0.5, 1.2, 1.4], [BE[0], 0.95, BE[2]], f, S7b, 0.002) },
    { f: W("b07", "sepuluh") - 4, dur: 16, s: (f) => push([BE[0] + 0.35, 1.2, -0.4], [BE[0], 0.95, BE[2]], f, W("b07", "sepuluh"), 0.004) },
  ],
  // 9 down the gang: motors pop onto 8 of 10 terraces
  9: [{ f: S8, s: (f) => push([HX - 16, 2.3, 1.3], [HX + 10, 0.7, -2.8], f, S8, 0.0012, { fov: 44 }) }],
  // 10 the spoon gag at the teras table
  10: [
    { f: S8b, s: (f) => push([SP[0] + 0.2, 1.4, 0.7], [SP[0], 1.2, SP[2] - 0.45], f, S8b, 0.0022) },
    { f: W("b08", "dan") - 8, dur: 24, s: (f) => push([SP[0] + 0.1, 1.55, 1.3], [SP[0], 1.4, SP[2] - 0.6], f, W("b08", "dan"), 0.002) },
  ],
  // 11 golden stroll with the kid, trucking with them; neighbours wave
  11: [{ f: S9, s: (f) => ({ pos: [strollX(f) + 4.4, 1.45, 0.7], look: [strollX(f), 1.0, -0.05], fov: 40 }) }],
  // 12 day 31: the motor is back; glide to the kid on "Anaknya"
  12: [
    { f: S10, s: (f) => push([SP[0] - 0.8, 1.45, 2.6], [SP[0] - 0.8, 1.0, SP[2]], f, S10, 0.0015) },
    { f: W("b10", "anaknya") - 8, dur: 24, s: (f) => push([SP[0] - 1.6, 1.35, 1.6], [SP[0] - 1.9, 1.0, SP[2]], f, W("b10", "anaknya"), 0.002) },
  ],
  // 13 kid CU
  13: [{ f: S11, s: (f) => push([SP[0] - 2.4, 1.0, 0.1], [SP[0] - 2.45, 0.92, SP[2]], f, S11, 0.003, { fov: 36 }) }],
  // 14 Darto CU at the motor; the engine stops
  14: [{ f: S12, s: (f) => push([SP[0] - 1.2, 1.65, 0.5], [SP[0] - 1.3, 1.45, SP[2]], f, S12, 0.0022, { fov: 36 }) }],
};

const KICKS: [number, number][] = [
  [W("b01", "hilang"), 0.6], [W("b01", "barengan"), 0.4], [W("b03", "satu") + 2, 0.5], [W("b04", "lebaran"), 0.6],
  [W("b06", "pensiun"), 1.0], [W("b07", "sepuluh"), 0.6], [W("b10", "balik"), 0.5],
];
export const kickAt = (f: number) => {
  let a = 0;
  for (const [f0, g] of KICKS) { const n = f - f0; if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5; }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: add(c.look, [-(d[2] / h) * m, 0.6 * m, (d[0] / h) * m]), roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 }, // hook wide stays sharp
  { f: S2, cInf: 10 }, { f: W("b02", "waktu") - 6, dur: 30, cInf: 14 },
  { f: S3, cInf: 14 }, { f: W("b03", "tetangganya") - 2, cInf: 0 },
  { f: S4, cInf: 0 }, { f: S5, cInf: 9 }, { f: W("b05", "penumpangnya", 1) - 10, dur: 30, cInf: 4 },
  { f: S6, cInf: 13 }, { f: S7, cInf: 0 }, { f: S7b, cInf: 13 }, { f: S8, cInf: 0 }, { f: S8b, cInf: 14 },
  { f: S9, cInf: 7 }, { f: S10, cInf: 11 }, { f: S11, cInf: 15 }, { f: S12, cInf: 15 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k };
};
