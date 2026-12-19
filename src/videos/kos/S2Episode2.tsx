// "Kos Bu Endang" Season 2 Ep 2 "Wajah di Tembok" (pola cerita keanehan): a damp face appears on Apri's wall and weeps
// at five every afternoon; Bu Endang bills him Rp400.000 for paint because he dries washing indoors. Dina's plastic test
// says the water comes from inside the wall, Apri's receipt says five o'clock, and syrup poured into Bu Endang's new
// orchid on the balcony above comes out of the wall's eyes, red. Told by Apri in voice-over ("narasi": mouth shut).
// Frame 0 has to explain itself with the sound off. Stage: S2Engine.tsx. Timing: S2Episode2Time.ts.
// Props: S2Episode2Set.ts. 2D layers: S2Episode2UI.tsx. Voices: tools/voice_kos_s2ep2.py.
import * as THREE from "three";
import { ADIT, APRI, BU_ENDANG, DINA, ISTI, WARGA_GANG } from "../warga/cast";
import { Expr } from "../warga/face";
import { Penampakan } from "../warga/penampakan";
import { ArmPose, Pose } from "../warga/rig";
import { buildKos } from "./set";
import { buildBoard } from "./EpisodeV3";
import { E, K, S, TOTAL, W, talking, voice } from "./S2Episode2Time";
import { flat, upright } from "./Episode9Set";
import { boardTex } from "./Episode10Set";
import { buildKedai } from "./Episode11Set";
import { KAMAR, buildKamarEndang } from "./S2Episode1Set";
import { BALKON, KA, buildBalkon, buildKamarApri, mkBotol, mkGayung, mkPlastik, papanCatTex } from "./S2Episode2Set";
import { Cam, Look, P, Shot, Stage, V3, World, around, cu, ease, lerp, lerp3, makeEpisode, mixArm, pulse, push, seg, two } from "./S2Engine";
import { Overlays } from "./S2Episode2UI";

export const KOS_S2EP2_FRAMES = TOTAL;

type Who = "apri" | "dina" | "endang" | "isti" | "adit" | "x1";
type LookName = "sore" | "pagi" | "kamar" | "kamarSore" | "kamarMalam" | "emak" | "kamarSeram" | "kamarSeramBalik" | "kamarEkor";
/** wajah: stage of the stain (0 = painted over). tetes: how far the drop has run from each eye, 0..1. belakang: false
 *  hides the back wall for shots that look back at the people. pot: where the orchid stands. air / airMerah: puddle size. */
type Pr = {
  wajah?: 0 | 1 | 2 | 3; plastik?: number; embun?: boolean; buka?: boolean; tetes?: [number, number]; merah?: boolean; belakang?: boolean;
  papan?: "cat" | "lunas"; gate?: boolean; pot?: V3; air?: number; airMerah?: number; tambal?: boolean;
  apri?: "botol"; dina?: "plastik"; endang?: "gayung"; adit?: "botol" | "gayung";
  /** the old woman of the tail, standing somewhere behind the living. Nobody in the scene ever looks at her
   *  (user, 19 Des 2026: "remake ep 1-2 juga", after choosing a real apparition for Ep 3) */
  emak?: { at: V3; turn?: number; toleh?: number; tunduk?: number };
};

// ---------- places ----------
const rp = (x: number, y: number, z: number): V3 => [KA[0] + x, y, KA[2] + z];
const AL = rp(-0.8, 0, -0.9);              // two people either side of the stain
const ER = rp(1.6, 0, -0.9);
// seen "from the wall": three in front, two behind in the gaps
const RV = { apri: rp(-0.55, 0, -0.3), endang: rp(0.45, 0, -0.5), adit: rp(1.4, 0, -1.2), dina: rp(-0.1, 0, 0.9), isti: rp(1.25, 0, 0.7) };
const BOARD_AT: V3 = [2.6, 2.76, -2.25];
const EB: V3 = [1.75, 0, -1.9];
const GATE: V3 = [5.9, 0, 2.55];
const KEDAI: V3 = [-0.9, 0, -1.6];
const D3: V3 = [1.55, 0, -1.3];            // in the courtyard, under the balcony over door 3
const POT0: V3 = [BALKON[0] + 0.95, BALKON[1], BALKON[2] + 0.1];
const POT1: V3 = [BALKON[0] - 0.75, BALKON[1], BALKON[2] + 0.1];
const BE: V3 = [BALKON[0] + 0.1, BALKON[1], BALKON[2]];    // whoever is watering

// ---------- arms ----------
const CUP: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.4 };
const SIP: ArmPose = { swing: 0.95, raise: 0.05, bend: 1.9 };
const REST: ArmPose = { swing: 0.25, raise: 0.08, bend: 0.55 };
const POINT: ArmPose = { swing: 1.42, raise: 0.05, bend: 0.12 };
const HUG: ArmPose = { swing: 0.7, raise: -0.05, bend: 1.75 };
const FILM: ArmPose = { swing: 0.95, raise: 0.1, bend: 1.25 };
const HOLD: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.3 };
const SHOW: ArmPose = { swing: 1.05, raise: 0.12, bend: 0.7 };
const GIVE: ArmPose = { swing: 1.0, raise: 0.2, bend: 0.5 };
const DOWN: ArmPose = { swing: 0.1, raise: 0.05, bend: 0.2 };
const SIDE: ArmPose = { swing: 0.1, raise: 1.35, bend: 0.1 };
const UP: ArmPose = { swing: 0.3, raise: 2.2, bend: 0.6 };
const PALM: ArmPose = { swing: 0.9, raise: 0.25, bend: 0.9 };
const REACH: ArmPose = { swing: 1.7, raise: 0.1, bend: 0.25 };      // a hand up on the wall
const POUR: ArmPose = { swing: 1.2, raise: 0.25, bend: 0.5 };
const WRITE: ArmPose = { swing: 0.8, raise: -0.1, bend: 1.6 };
const BOARD: ArmPose = { swing: 1.75, raise: 0.1, bend: 0.2 };
const WAVE = (t: number): ArmPose => ({ swing: 0.4, raise: 1.9 + Math.sin(t * 7) * 0.25, bend: 0.5 });

// ---------- cameras ----------
// the opening frame, top to bottom: the two hook lines, the face on the wall with one drop running, Apri frozen below it
const HOOK: Cam = { pos: rp(0.7, 1.6, 3.9), look: rp(0.7, 1.5, -2.9), fov: 34 };
const WJ: Cam = { pos: rp(0.45, 1.9, 1.9), look: rp(0.45, 1.85, -2.9), fov: 30 };            // the face
const WJ_LOW: Cam = { pos: rp(0.35, 1.35, 3.2), look: rp(0.35, 1.25, -2.9), fov: 32 };       // the face and the socket under it
const MATA: Cam = { pos: rp(0.3, 1.95, 0.5), look: rp(0.3, 1.8, -2.9), fov: 28 };
const DUO = around(rp(0.4, 0, -0.9), 0, 9.4, 1.75, 1.45, 34);
const REV: Cam = { pos: rp(0.45, 2.0, -9.6), look: rp(0.45, 1.2, 0.0), fov: 36 };           // from the wall, back at the people
const JEMUR: Cam = { pos: rp(0.9, 1.8, 5.2), look: rp(1.5, 1.7, -1.7), fov: 34 };
const SISI: Cam = { pos: rp(0.3, 1.9, 2.4), look: rp(0.5, 1.8, -2.9), fov: 32 };             // the face, with someone working at it
const BOARD_CAM: Cam = { pos: [1.8, 2.0, 3.7], look: [2.3, 2.02, -2.2], fov: 30 };
const BOARD_CU: Cam = { pos: [2.3, 2.7, 1.2], look: [2.6, 2.74, -2.25], fov: 30 };
const GATE_CAM: Cam = { pos: [10.6, 1.45, 2.9], look: [5.6, 1.2, 2.55], fov: 32 };
const HALAMAN = around([1.55, 0, -2.2], 0.1, 8.6, 1.7, 1.35, 34);
const UP_CAM: Cam = { pos: [1.2, 1.3, 4.0], look: [1.95, 3.9, -3.5], fov: 42 };                // from the yard, up at the balcony
const POT_CAM: Cam = { pos: [2.3, 4.9, 2.4], look: [2.05, 4.4, -3.5], fov: 34 };
const TAMBAL_CAM: Cam = { pos: [1.7, 5.1, 3.2], look: [1.6, 4.1, -3.5], fov: 40 };
const WJ_ADIT: Cam = { pos: rp(0.65, 1.35, 3.4), look: rp(0.65, 1.2, -2.9), fov: 36 };
const TERIAK_CAM: Cam = { pos: [1.4, 2.6, 4.6], look: [1.9, 4.6, -3.3], fov: 34 };
const FOTO_CAM: Cam = { pos: [KAMAR[0] + 0.75, 1.9, 1.6], look: [KAMAR[0] + 0.75, 1.9, -2.9], fov: 30 };

type Sh = Shot<Who, LookName, Pr>;
type St = Stage<Who>;
const aditGate = (expr: Expr) => (f: number, d: number): St => {
  const pos = lerp3([3.3, 0, 2.3], GATE, ease(seg(d, 0, 16)));
  const hop = d > 14 ? Math.abs(Math.sin(d * 0.3)) * 0.1 : 0;
  return { adit: P([pos[0], hop, pos[2]], Math.PI / 2, expr, d < 16 ? {} : { armL: { swing: 1.2, raise: 0.25, bend: 1.9 }, armR: { swing: 0.5, raise: 1.7, bend: 0.3 }, leanFwd: 0.12 }, d < 16 ? { walk: d / 6 } : {}) };
};
/** everyone, seen from the wall. `e`: one expression for all, or one each */
const semua = (e: Expr | Partial<Record<Who, Expr>>, more: St = {}): St => {
  const x = (w: Who): Expr => (typeof e === "string" ? e : e[w] ?? "kaget");
  return {
    apri: P(RV.apri, Math.PI, x("apri")), endang: P(RV.endang, Math.PI, x("endang")), adit: P(RV.adit, Math.PI, x("adit"), {}, { noProp: true }),
    dina: P(RV.dina, Math.PI, x("dina")), isti: P(RV.isti, Math.PI, x("isti")), ...more,
  };
};
const BELAKANG = { belakang: false } as const;

const SHOTS: Sh[] = [
  // ===== Babak 1: the oddity =====
  { from: 0, look: "kamarSeram", a: HOOK, b: push(HOOK, 0.97),
    cast: () => ({ apri: P(rp(1.2, -0.62, -1.5), 0.1, "ngeri", { armL: HUG, headNod: 0.1 }, { sit: 1.45, blink: 0 }) }),
    props: (f) => ({ tetes: [0.25 + 0.75 * seg(f, 0, 86), 0] }) },
  { from: K.JAM5, look: "kamarSeram", a: MATA, b: push(MATA, 0.92), cast: () => ({}),
    props: (f, d) => ({ tetes: [seg(d, 0, 70), seg(d, 40, 110) * 0.6] }) },
  // (K.SENIN .. K.ADIT3: three photos, full screen)
  { from: K.SENIN, look: "kamarSeram", a: WJ, cast: () => ({}) },
  { from: K.ADIT3, look: "sore", a: GATE_CAM, cast: aditGate("melotot"), props: () => ({ gate: true }) },
  { from: K.GANTI4, look: "kamarSeram", a: DUO, b: push(DUO, 0.965),
    cast: (f, d) => ({
      apri: P(AL, 0.6, "panik", { headTurn: 0.25 }),
      endang: P(ER, -0.5, f < W("s2b04", "Ganti") - 4 ? "kesal" : "ngamuk", { armR: mixArm(REST, { swing: 1.2, raise: -0.5, bend: 0.2 }, ease(seg(d, 2, 16))), headTurn: -0.25, leanFwd: 0.05 }),
    }) },
  { from: K.KATANYA, look: "kamarSeram", a: JEMUR, b: push(JEMUR, 0.95),
    cast: () => ({ apri: P(rp(0.95, 0, -0.9), 0.3, "sedih", { headTurn: -0.2, headNod: 0.1 }) }) },
  { from: K.SEBULAN, look: "sore", a: BOARD_CAM, b: push(BOARD_CAM, 0.965),
    cast: (f) => ({ endang: P(EB, 0.85, "licik", { armL: { ...BOARD, bend: 0.2 + Math.sin(f * 0.5) * 0.06 }, headNod: -0.12, headTurn: 0.3 }) }),
    props: () => ({ papan: "cat" }) },
  { from: K.EMPAT, look: "sore", a: BOARD_CU, b: push(BOARD_CU, 0.95), cast: () => ({}), props: () => ({ papan: "cat" }) },

  // ===== Babak 2: what it costs =====
  { from: K.TIDUR, look: "kamarMalam", a: { pos: rp(0.3, 1.5, 3.8), look: rp(0.3, 1.35, -2.9), fov: 34 }, b: { pos: rp(0.3, 1.5, 3.5), look: rp(0.3, 1.35, -2.9), fov: 34 },
    cast: () => ({ apri: P(rp(-0.05, -0.55, -1.0), Math.PI, "netral", { armL: HUG, armR: HUG }, { sit: 1.45, noProp: true }) }) },
  { from: K.MUNGGUNG, look: "kamarMalam", a: { pos: rp(0.3, 1.5, 3.5), look: rp(0.3, 1.35, -2.9), fov: 34 }, b: { pos: rp(0.3, 1.5, 3.1), look: rp(0.3, 1.35, -2.9), fov: 34 },
    cast: (f, d) => ({ apri: P(rp(-0.05, -0.55, -1.0), 0.1, d < 44 ? "lirik" : "ngeri", { armL: HUG, armR: HUG }, { sit: 1.45, noProp: true, blink: 0 }) }),
    props: (f, d) => ({ tetes: [seg(d, 30, 90) * 0.5, 0], emak: { at: rp(1.02, 0, -2.4), toleh: -0.45, tunduk: 0.22 } }) },
  { from: K.LIVE7, look: "kamar", wob: true, a: { pos: rp(0.2, 1.7, 2.8), look: rp(0.25, 1.6, -2.9), fov: 34 }, b: { pos: rp(0.2, 1.7, 2.5), look: rp(0.25, 1.6, -2.9), fov: 34 },
    cast: () => ({ apri: P(rp(-1.0, 0, -1.7), 0.35, "malas", { headTurn: 0.3 }) }) },
  { from: K.NOL, look: "kamar", a: cu(rp(-1.0, 0, -1.7), 0.2, 5.0, 0.15), b: cu(rp(-1.0, 0, -1.7), 0.2, 4.75, 0.15),
    cast: () => ({ apri: P(rp(-1.0, 0, -1.7), 0.35, "sinis", {}) }) },
  { from: K.DINA8, look: "kamar", a: DUO, b: push(DUO, 0.965),
    cast: (f, d) => {
      const u = ease(seg(d, 0, 40));
      return { apri: P(AL, 0.6, "sedih", { headTurn: 0.25 }), dina: P([lerp(ER[0] + 2.4, ER[0], u), 0, ER[2]], -0.6, "senyum", { headTurn: -0.25 }, u < 1 ? { walk: d / 8 } : {}) };
    }, props: () => ({ dina: "plastik" }) },
  { from: K.BASAH8, look: "kamar", a: cu(ER, -0.2, 5.4, 0.12), b: cu(ER, -0.2, 5.15, 0.12),
    cast: () => ({ dina: P(ER, -0.3, "licik", { armL: SHOW, headTilt: 0.06 }) }), props: () => ({ dina: "plastik" }) },

  // ===== Babak 3: looking into it =====
  { from: K.TEMPEL, look: "kamar", a: SISI, b: push(SISI, 0.95),
    cast: (f, d) => ({ dina: P(rp(1.45, 0, -2.25), Math.PI + 0.75, "netral", { armL: REACH, armR: mixArm(DOWN, REACH, pulse(d, 20, 70, 12)) }) }),
    props: (f, d) => ({ plastik: ease(seg(d, 6, 26)) }) },
  // (K.KALAU .. K.SALAHKU: what the test tells you, full screen)
  { from: K.SALAHKU, look: "kamar", a: cu(AL, 0.15, 5.4, 0.2), b: cu(AL, 0.15, 5.15, 0.2),
    cast: () => ({ apri: P(AL, 0.2, "panik", { headNod: 0.14 }) }), props: () => ({ plastik: 1 }) },
  { from: K.BESOK, look: "kamar", a: { pos: rp(0.45, 1.92, 0.7), look: rp(0.45, 1.9, -2.9), fov: 30 }, b: { pos: rp(0.45, 1.92, 0.2), look: rp(0.45, 1.9, -2.9), fov: 30 },
    cast: () => ({}), props: () => ({ plastik: 1, embun: true }) },
  { from: K.BALIKNYA, look: "kamar", a: SISI, b: push(SISI, 0.95),
    cast: (f, d) => ({ apri: P(rp(-0.45, 0, -2.25), Math.PI - 0.75, "kaget", { armR: mixArm(CUP, REACH, ease(seg(d, 2, 16))), headTurn: -0.3 }, { noProp: true }) }),
    props: () => ({ plastik: 1, embun: true }) },
  { from: K.DALEM, look: "kamar", a: DUO, b: push(DUO, 0.965),
    cast: (f) => ({ apri: P(AL, 0.5, "senyum", { armL: mixArm(DOWN, UP, pulse(f, K.DALEM + 30, K.DALEM + 80, 10)), headTurn: 0.25 }), dina: P(ER, -0.5, "senyum", { headTurn: -0.25 }) }),
    props: () => ({ plastik: 1, embun: true }) },
  { from: K.STRUK, look: "kamar", a: cu(AL, 0.15, 5.4, 0.15), b: cu(AL, 0.15, 5.15, 0.15),
    cast: (f) => ({ apri: P(AL, 0.2, "malas", { armL: { swing: 0.85, raise: 0, bend: 1.6 }, armR: { ...WRITE, bend: 1.6 + Math.sin(f * 0.5) * 0.06 }, headNod: 0.26 }, { noProp: true }) }),
    props: () => ({ plastik: 1, embun: true }) },
  // (K.CATAT .. K.ADIT12: the back of the receipt, full screen)
  { from: K.ADIT12, look: "kamarSeram", a: WJ_ADIT, b: push(WJ_ADIT, 0.96),
    cast: (f, d) => ({ adit: P(rp(1.3, 0, -1.6), -1.9, "ngeri", { armL: mixArm(REACH, { swing: 0.9, raise: 0.1, bend: 0.15 }, ease(seg(d, 34, 56))), headTurn: 1.0 }, { noProp: true }) }),
    props: (f, d) => ({ tetes: [seg(d, 0, 80) * 0.7, 0] }) },
  { from: K.PULANG, look: "kamarSeram", a: DUO, b: push(DUO, 0.965),
    cast: (f, d) => ({ apri: P(AL, 0.7, "malas", { armL: WAVE(f / 30), headTurn: 0.25 }), adit: P([lerp(ER[0], ER[0] + 2.6, ease(seg(d, 6, 50))), 0, ER[2]], Math.PI / 2, "sedih", {}, { walk: d / 7 }) }) },
  { from: K.SUMBER, look: "kamarSeram", a: cu(AL, 0.15, 5.4, 0.15), b: cu(AL, 0.15, 5.1, 0.15),
    cast: () => ({ apri: P(AL, 0.2, "sinis", { headTilt: 0.08 }) }) },
  { from: K.KELUAR, look: "sore", a: HALAMAN, b: push(HALAMAN, 0.965),
    cast: (f, d) => {
      const u = ease(seg(d, 0, 50));
      return { apri: P([1.55, 0, lerp(-3.3, D3[2], u)], 0, d < 80 ? "malas" : "kaget", { headNod: -0.4 * ease(seg(d, 70, 96)) }, u < 1 ? { walk: d / 8 } : {}) };
    } },
  { from: K.ATAS, look: "sore", a: UP_CAM, b: push(UP_CAM, 0.97),
    cast: (f) => ({
      apri: P(D3, Math.PI, "kaget", { headNod: -0.45 }),
      endang: P(BE, 0.95, "senyum", { armL: { ...POUR, swing: 1.2 + Math.sin(f * 0.16) * 0.12 } }, { noProp: true }),
    }), props: (f, d) => ({ endang: "gayung", air: 0.35 + 0.45 * seg(d, 0, 110) }) },
  { from: K.GAYUNG, look: "sore", a: POT_CAM, b: push(POT_CAM, 0.94),
    cast: (f) => ({ endang: P(BE, 0.95, "ketawa", { armL: { ...POUR, swing: 1.35, bend: 0.3 } }, { noProp: true }) }),
    props: (f, d) => ({ endang: "gayung", air: 0.8 + 0.2 * seg(d, 0, 50) }) },

  // ===== Babak 4: the proof =====
  { from: K.MANA, look: "kamarSeram", a: DUO, b: push(DUO, 0.965),
    cast: (f, d) => ({ apri: P(AL, 0.6, "netral", { headTurn: 0.25 }), endang: P(ER, -0.6, "kesal", { armL: mixArm(DOWN, PALM, ease(seg(d, 4, 20))), headTurn: -0.25 }) }) },
  { from: K.BENTAR, look: "kamarSeram", a: cu(AL, 0.2, 5.4, 0.15), b: cu(AL, 0.2, 5.2, 0.15),
    cast: (f, d) => ({ apri: P(AL, 0.4, "licik", { armL: mixArm(HOLD, SHOW, ease(seg(d, 2, 16))) }) }), props: () => ({ apri: "botol" }) },
  { from: K.NAIK, look: "kamarSeramBalik", a: { pos: rp(1.2, 1.7, -6.4), look: rp(1.4, 1.15, -1.2), fov: 32 }, b: { pos: rp(1.2, 1.7, -6.1), look: rp(1.4, 1.15, -1.2), fov: 32 },
    cast: () => ({ adit: P(RV.adit, Math.PI, "kaget", { armR: { swing: 0.4, raise: 1.5, bend: 2.0 } }, { noProp: true }) }), props: () => BELAKANG },
  { from: K.TUANG, look: "kamarSeram", a: two(rp(-0.6, 0, -0.6), rp(0.95, 0, -0.6), 8.8), b: push(two(rp(-0.6, 0, -0.6), rp(0.95, 0, -0.6), 8.8), 0.965),
    cast: (f, d) => ({
      apri: P(rp(-0.6, 0, -0.6), 0.75, "senyum", { armL: d < 46 ? mixArm(HOLD, GIVE, ease(seg(d, 6, 26))) : mixArm(GIVE, DOWN, ease(seg(d, 46, 60))), headTurn: 0.2 }),
      adit: P(rp(0.95, 0, -0.6), -0.75, d < 46 ? "kaget" : "senyum", { armL: mixArm(DOWN, HOLD, ease(seg(d, 30, 46))), headTurn: -0.2 }, { noProp: true }),
    }), props: (f, d) => (d < 46 ? { apri: "botol" } : { adit: "botol" }) },
  { from: K.SIRUP, look: "sore", a: POT_CAM, b: push(POT_CAM, 0.96),
    cast: (f, d) => ({ adit: P([BE[0] + 0.2, BE[1], BE[2]], 0.95, "senyum", { armL: mixArm(HOLD, { ...POUR, swing: 1.5 }, ease(seg(d, 6, 26))) }, { noProp: true }) }),
    props: (f, d) => ({ adit: "botol", air: 0.5, airMerah: 0.5 * seg(d, 30, 69) }) },
  { from: K.SIRAM, look: "sore", a: POT_CAM, b: push(POT_CAM, 0.96),
    cast: (f) => ({ adit: P([BE[0] + 0.2, BE[1], BE[2]], 0.95, "ngakak", { armL: { ...POUR, swing: 1.35 + Math.sin(f * 0.3) * 0.1, bend: 0.3 } }, { noProp: true }) }),
    props: (f, d) => ({ adit: "gayung", air: 0.5, airMerah: 0.5 + 0.5 * seg(d, 0, 60) }) },
  { from: K.DUA, look: "kamarSeramBalik", a: REV, b: push(REV, 0.97),
    cast: () => semua({ apri: "netral", endang: "kesal", adit: "panik", dina: "panik", isti: "senyum" }), props: () => BELAKANG },
  { from: K.TIGA, look: "kamarSeram", a: WJ, b: push(WJ, 0.96), cast: () => ({}) },
  { from: K.MERAH, look: "kamarSeram", a: WJ, b: push(WJ, 0.9), cast: () => ({}),
    props: (f, d) => ({ merah: true, tetes: [seg(d, 8, 62), seg(d, 34, 81) * 0.8] }) },
  { from: K.DARAH, look: "kamarSeramBalik", a: REV, b: push(REV, 0.95),
    cast: (f) => semua({ apri: "kaget", adit: "ngeri", dina: "ngeri" }, { endang: P([RV.endang[0], Math.abs(Math.sin(f * 0.5)) * 0.05, RV.endang[2]], Math.PI, "teriak", { armL: HUG, armR: HUG }, { blink: 0 }), isti: P(RV.isti, Math.PI, "kosong", {}, { blink: 0 }) }),
    props: () => BELAKANG },
  { from: K.COLEK, look: "kamarSeram", a: SISI, b: push(SISI, 0.95),
    cast: (f, d) => ({ apri: P(rp(-0.45, 0, -2.25), Math.PI - 0.75, "netral", { armR: mixArm(CUP, REACH, ease(seg(d, 0, 12))) }, { noProp: true }) }),
    props: () => ({ merah: true, tetes: [1, 0.8] }) },
  { from: K.MANIS, look: "kamarSore", a: cu(rp(-0.45, 0, -2.0), 0.25, 5.2, 0.15), b: cu(rp(-0.45, 0, -2.0), 0.25, 4.95, 0.15),
    cast: (f) => ({ apri: P(rp(-0.45, 0, -2.0), 0.35, f < W("s2b20", "Ini") - 4 ? "malas" : "sinis", { armR: SIP }, { noProp: true }) }),
    props: () => ({ merah: true, tetes: [1, 0.8] }) },
  { from: K.POTIBU, look: "kamarSore", a: { pos: rp(0.45, 1.75, -6.4), look: rp(0.45, 1.55, -0.5), fov: 30 }, b: { pos: rp(0.45, 1.75, -6.1), look: rp(0.45, 1.55, -0.5), fov: 30 },
    cast: (f, d) => ({ endang: P(RV.endang, Math.PI, d < 26 ? "cengo" : "malu", { armL: HUG, armR: HUG }) }), props: () => BELAKANG },
  // (K.JALUR .. K.GUYS: where the water goes, full screen)
  { from: K.GUYS, look: "kamarSore", a: { pos: rp(1.25, 1.75, -5.2), look: rp(1.25, 1.55, 0.7), fov: 30 }, b: { pos: rp(1.25, 1.75, -4.9), look: rp(1.25, 1.55, 0.7), fov: 30 },
    cast: (f) => ({ isti: P(RV.isti, Math.PI, f < K.GANTI22 - 8 ? "kaget" : "senyum", { armR: mixArm(FILM, { swing: 0.7, raise: 0.05, bend: 1.5 }, ease(seg(f, K.GUYS, K.GUYS + 18))), headNod: 0.12 }) }), props: () => BELAKANG },
  { from: K.GANTI22, look: "kamarSore", wob: true, a: { pos: rp(0.45, 1.9, -6.8), look: rp(0.45, 1.5, -0.5), fov: 30 }, cast: () => ({ endang: P(RV.endang, Math.PI, "malu", { headNod: 0.2 }) }), props: () => BELAKANG },
  { from: K.RALAT, look: "sore", a: TERIAK_CAM, b: push(TERIAK_CAM, 0.97),
    cast: (f, d) => ({ adit: P([BE[0] + 0.4, BE[1] + Math.abs(Math.sin(d * 0.3)) * 0.1, BE[2] + 0.3], 0.2, "ngakak", { armL: { swing: 1.2, raise: 0.25, bend: 1.9 }, armR: { swing: 0.5, raise: 1.7, bend: 0.3 }, leanFwd: 0.14 }, { noProp: true }) }),
    props: () => ({ air: 0.5, airMerah: 1 }) },

  // ===== Babak 5: the answer =====
  { from: K.BALAS, look: "kamarSore", a: DUO, b: push(DUO, 0.965),
    cast: (f, d) => ({ apri: P(AL, 0.6, "licik", { armR: mixArm(CUP, { swing: 1.3, raise: 0.05, bend: 0.5 }, ease(seg(d, 4, 18))), headTurn: 0.25, leanFwd: 0.05 }), endang: P(ER, -0.6, "mewek", { headTurn: -0.25, headNod: 0.14 }) }),
    props: () => ({ merah: true, tetes: [1, 0.8] }) },
  { from: K.IYA, look: "kamarSore", a: cu(ER, -0.14, 5.5, 0.1), b: cu(ER, -0.14, 5.3, 0.1),
    cast: () => ({ endang: P(ER, -0.2, "mewek", { headNod: 0.1 }) }), props: () => ({ merah: true, tetes: [1, 0.8] }) },
  { from: K.UTANG, look: "kamarSore", a: cu(ER, -0.14, 5.3, 0.1), b: cu(ER, -0.14, 5.0, 0.1),
    cast: (f, d) => ({ endang: P(ER, -0.2, d < 34 ? "licik" : "duit", { armR: { swing: 1.2, raise: 0.5, bend: 1.2 }, headTilt: 0.06 }) }), props: () => ({ merah: true, tetes: [1, 0.8] }) },
  { from: K.TAMBAL, look: "pagi", a: TAMBAL_CAM, b: push(TAMBAL_CAM, 0.97),
    cast: (f) => ({ x1: P([POT0[0] - 0.5, BE[1], BE[2] - 0.25], 0.5, "netral", { armL: { swing: 1.0, raise: 0, bend: 0.5 + Math.sin(f * 0.4) * 0.15 }, leanFwd: 0.3 }) }),
    props: (f) => ({ tambal: true, pot: lerp3(POT0, POT1, ease(seg(f, K.DIGESER, K.DIGESER + 30))) }) },
  { from: K.DICAT, look: "kamar", a: SISI, b: push(SISI, 0.96),
    cast: (f) => ({ x1: P(rp(1.45, 0, -2.25), Math.PI + 0.75, "netral", { armL: { ...REACH, swing: 1.7 + Math.sin(f * 0.4) * 0.2 } }) }), props: () => ({ wajah: 0 }) },
  { from: K.BAYAR, look: "pagi", a: BOARD_CAM, b: push(BOARD_CAM, 0.965),
    cast: (f) => ({ endang: P(EB, 0.85, "mewek", { armL: { ...BOARD, swing: 1.75 + Math.sin(f * 0.5) * 0.12 }, headNod: -0.12, headTurn: 0.3 }) }),
    props: (f) => ({ papan: f < K.BAYAR + 26 ? "cat" : "lunas", pot: POT1, tambal: true }) },

  // ===== the tail =====
  { from: K.TUKANG, look: "kamarEkor", a: { pos: rp(0.25, 1.15, 1.3), look: rp(0.25, 1.05, -2.9), fov: 30 }, b: { pos: rp(0.25, 1.05, 0.6), look: rp(0.25, 0.95, -2.9), fov: 30 },
    cast: () => ({}), props: () => ({ buka: true }) },
  { from: K.COLOKAN, look: "kamarEkor", a: cu(AL, 0.15, 5.4, 0.2), b: cu(AL, 0.15, 5.0, 0.2),
    cast: () => ({ apri: P(AL, 0.2, "ngeri", {}, { blink: 0 }) }), props: () => ({ buka: true }) },
  { from: K.NOLEH, look: "kamarEkor", a: REV, b: push(REV, 0.97),
    cast: (f, d) => { const u = ease(seg(d, 4, 30)); return semua({ apri: "kosong", endang: "senyum", adit: "cengo", dina: "kaget", isti: "kaget" }, {
      apri: P(RV.apri, Math.PI, "kosong", { headTurn: 0.6 * u }), dina: P(RV.dina, Math.PI, "kaget", { headTurn: 0.5 * u }), isti: P(RV.isti, Math.PI, "kaget", { headTurn: 0.35 * u }) }); },
    props: () => BELAKANG },
  { from: K.EMAK, look: "kamarEkor", a: { pos: rp(0.45, 1.75, -6.4), look: rp(0.45, 1.55, -0.5), fov: 30 }, b: { pos: rp(0.45, 1.75, -6.1), look: rp(0.45, 1.55, -0.5), fov: 30 },
    cast: () => ({ endang: P(RV.endang, Math.PI, "senyum", { headTilt: 0.06 }) }), props: () => ({ ...BELAKANG, emak: { at: rp(1.3, 0, 1.9), turn: Math.PI } }) },
  { from: K.FOTO, look: "emak", a: FOTO_CAM, b: push(FOTO_CAM, 0.9), cast: () => ({}) },
  { from: K.BISIK, look: "kamarEkor", a: { pos: rp(1.35, 1.45, -6.2), look: rp(1.4, 1.15, -1.2), fov: 30 }, b: { pos: rp(1.35, 1.45, -5.8), look: rp(1.4, 1.15, -1.2), fov: 30 },
    cast: () => ({ adit: P(RV.adit, Math.PI, "mewek", { armL: { swing: 1.0, raise: 0.1, bend: 2.0 } }, { noProp: true }) }), props: () => ({ ...BELAKANG, emak: { at: rp(0.75, 0, 1.4), turn: Math.PI } }) },
];

/** Apri's es teh: sinks when the bill goes on the board, comes back when it comes off, dips at the socket */
const teaAt = (f: number) => {
  if (f < K.SEBULAN) return 0.8;
  if (f < K.BAYAR) return lerp(0.8, 0.25, ease(seg(f, K.SEBULAN + 10, K.SEBULAN + 60)));
  if (f < K.COLOKAN) return lerp(0.25, 1, ease(seg(f, K.BAYAR + 26, K.BAYAR + 56)));
  return lerp(1, 0.55, ease(seg(f, K.COLOKAN + 10, K.COLOKAN + 60)));
};

// ---------- looks ----------
const LOOKS: Record<LookName, Look> = {
  sore: { bg: "#ffd9b0", fog: [24, 50], key: ["#ffd9a8", 2.2, [-7, 6, 8]], hemi: ["#fff0dc", "#d2b6c4", 1.12], rim: ["#ffc9a0", 0.9], lamp: 0, teras: 0, bloom: [0.28, 0.93], vig: "120,60,30,0.12" },
  pagi: { bg: "#ffe3c4", fog: [24, 50], key: ["#ffe6c4", 2.2, [-6, 7, 8]], hemi: ["#fff4e6", "#d9b8c0", 1.15], rim: ["#ffd0b0", 0.9], lamp: 0, teras: 0, bloom: [0.28, 0.93], vig: null },
  kamar: { bg: "#e9dcc8", fog: [40, 90], key: ["#ffe6c8", 1.9, [1.2, 6, 9]], hemi: ["#fff0e0", "#b9a090", 1.05], rim: ["#ffd0b0", 0.4], lamp: 0, teras: 0, bloom: [0.25, 0.93], vig: "60,40,30,0.2" },
  // five in the afternoon: low orange light through the door
  kamarSore: { bg: "#e6cdb0", fog: [40, 90], key: ["#ffc890", 2.0, [1.6, 4.2, 9]], hemi: ["#ffe6cc", "#a8907e", 0.95], rim: ["#ffb880", 0.5], lamp: 0, teras: 0, bloom: [0.28, 0.92], vig: "80,40,20,0.3" },
  // (darker since 19 Des 2026, user: "gelapin adegan seramnya")
  kamarMalam: { bg: "#0f1326", fog: [40, 90], key: ["#93a6ff", 0.62, [1.4, 6, 9]], hemi: ["#6878d0", "#101022", 0.4], rim: ["#7f95ff", 0.9], lamp: 0, teras: 0, bloom: [0.5, 0.8], vig: "3,4,14,0.78", goyang: 1 },
  // the same five o'clock while the face is still a face: the room has gone dim and cool, and the only warmth is the low
  // light from the door. "kamarSore" is the room once it is only a leak.
  kamarSeram: { bg: "#4a3a30", fog: [30, 70], key: ["#ff9c56", 1.5, [1.6, 4.2, 9]], hemi: ["#8a84a8", "#241c28", 0.42], rim: ["#ff9a60", 0.5], lamp: 0, teras: 0, bloom: [0.4, 0.86], vig: "16,8,16,0.68", goyang: 1 },
  // the same room seen from the wall, looking back at the people. They face the wall, so the key is behind them and in
  // the GitHub render of 19 Des their faces came out at a third of the brightness of the other shots, right at "nangis
  // darah". One lamp with fall-off where the wall is (the wall itself is hidden in these shots) gives the faces back.
  kamarSeramBalik: { bg: "#4a3a30", fog: [30, 70], key: ["#ff9c56", 1.5, [1.6, 4.2, 9]], hemi: ["#8a84a8", "#241c28", 0.42], rim: ["#ff9a60", 0.5], lamp: 0, teras: 0, bloom: [0.4, 0.86], vig: "16,8,16,0.68", goyang: 1,
    sorot: ["#ffb078", 15, [0.45, 2.1, -4.4], 10] },
  // the tail: daylight, but the room has not quite let go
  kamarEkor: { bg: "#857a6e", fog: [40, 90], key: ["#ffe2c4", 1.3, [1.2, 6, 9]], hemi: ["#c4c0d6", "#383040", 0.58], rim: ["#ffd0b0", 0.4], lamp: 0, teras: 0, bloom: [0.3, 0.9], vig: "22,14,26,0.6", goyang: 0.7 },
  emak: { bg: "#2a1f2c", fog: [30, 70], key: ["#ffd9b0", 1.5, [3, 7, 8]], hemi: ["#e8c8d8", "#3a2c38", 0.75], rim: ["#7f95ff", 0.5], lamp: 0, teras: 0, bloom: [0.3, 0.9], vig: "30,16,30,0.45" },
};

// ---------- world ----------
const build = (cast: Record<Who, import("../warga/rig").Warga>): World<Who, Pr> => {
  const set = buildKos();
  set.ember.visible = false;
  // the washing that hangs on the balcony right where the orchid stands would hide whoever waters it
  set.root.children.forEach((o) => { if (o.position.y > 4.9 && o.position.y < 5.6 && o.position.x > 0.2 && o.position.x < 4.4) o.visible = false; });
  const board = buildBoard();
  const mkFace = (map: THREE.Texture, key: string) => { const m = flat(0.8, 0.8, map, key); m.position.set(BOARD_AT[0], BOARD_AT[1], BOARD_AT[2] + 0.03); return m; };
  const papanCat = mkFace(papanCatTex(), "s2ep2-papan-cat"), papanLunas = mkFace(boardTex(2), "ep10-papan-2");
  const kedai = buildKedai(); kedai.position.set(...KEDAI);
  const kamar = buildKamarApri();
  const balkon = buildBalkon();
  balkon.retak.position.set(POT0[0], POT0[1], POT0[2] + 0.2); balkon.tambalan.position.set(POT0[0], POT0[1], POT0[2] + 0.2);
  balkon.air.position.set(POT0[0] + 0.1, POT0[1] + 0.012, POT0[2] + 0.35); balkon.airMerah.position.set(POT0[0] + 0.1, POT0[1] + 0.016, POT0[2] + 0.35);
  const emak = buildKamarEndang();
  const nenek = new Penampakan("emak");
  const g = new THREE.Group();
  g.add(set.root, board.fixed, board.swing, papanCat, papanLunas, kedai, kamar.g, balkon.g, emak.g, nenek.root);
  const botolApri = mkBotol(), botolAdit = mkBotol(), gayungEndang = mkGayung(), gayungAdit = mkGayung(), plastikDina = mkPlastik();
  cast.apri.foreL.add(botolApri); cast.adit.foreL.add(botolAdit, gayungAdit); cast.endang.foreL.add(gayungEndang); cast.dina.foreL.add(plastikDina);
  const PANJANG = 0.78;
  return {
    g,
    update: ({ pr, f }) => {
      nenek.root.visible = !!pr.emak;
      if (pr.emak) { nenek.root.position.set(...pr.emak.at); nenek.root.rotation.y = pr.emak.turn ?? 0; nenek.setRaut("senyum"); nenek.setPose(f / 30, { toleh: pr.emak.toleh ?? 0, tunduk: pr.emak.tunduk ?? 0, melayang: 0.2 }); }
      const belakang = pr.belakang ?? true;
      kamar.bk.visible = belakang; kamar.jemur.visible = belakang; kamar.depan.visible = !belakang;
      const tahap = pr.wajah ?? 3;
      kamar.wajah.forEach((m, i) => { m.visible = i + 1 === tahap; });
      kamar.buka.visible = !!pr.buka;
      kamar.plastik.visible = (pr.plastik ?? 0) > 0; kamar.plastik.scale.setScalar(Math.max(0.01, pr.plastik ?? 0));
      kamar.embun.visible = !!pr.embun;
      kamar.tetes.forEach((t, i) => {
        const u = (pr.tetes ?? [0, 0])[i];
        for (const [x, on] of [[t.bening, !pr.merah], [t.merah, !!pr.merah]] as const) {
          const show = on && u > 0.01 && tahap > 0;
          x.butir.visible = show; x.jejak.visible = show;
          x.butir.position.y = t.y - u * PANJANG; x.jejak.scale.y = Math.max(0.001, u * PANJANG); x.jejak.position.y = t.y - (u * PANJANG) / 2;
        }
      });
      papanCat.visible = pr.papan === "cat"; papanLunas.visible = pr.papan !== "cat";
      set.gateL.rotation.y = pr.gate ? 1.3 : 0; set.gateR.rotation.y = pr.gate ? -1.3 : 0;
      balkon.pot.position.set(...(pr.pot ?? POT0));
      balkon.retak.visible = !pr.tambal; balkon.tambalan.visible = !!pr.tambal;
      balkon.air.visible = (pr.air ?? 0) > 0 && !pr.tambal; balkon.air.scale.setScalar(Math.max(0.01, pr.air ?? 0));
      balkon.airMerah.visible = (pr.airMerah ?? 0) > 0; balkon.airMerah.scale.setScalar(Math.max(0.01, (pr.airMerah ?? 0) * 0.8));
      botolApri.visible = pr.apri === "botol"; botolAdit.visible = pr.adit === "botol"; gayungAdit.visible = pr.adit === "gayung";
      gayungEndang.visible = pr.endang === "gayung"; plastikDina.visible = pr.dina === "plastik";
      emak.baling.rotation.z += 0;
    },
    defPose: (who, pr): Pose => {
      if (who === "apri") return { armR: CUP, ...(pr.apri ? { armL: HOLD } : {}) };
      if (who === "endang") return { armR: REST };
      if (who === "isti") return { armR: FILM };
      if (who === "dina" && pr.dina) return { armL: HOLD };
      return {};
    },
    after: (who, w, pose, pr, f) => {
      if (who === "apri") { w.setTea(teaAt(f)); upright(botolApri, pose.armL); }
      if (who === "adit") { upright(botolAdit, pose.armL); upright(gayungAdit, pose.armL); }
      if (who === "endang") upright(gayungEndang, pose.armL);
      if (who === "dina") upright(plastikDina, pose.armL);
    },
  };
};

// ---------- audio ----------
// User, 19 Des 2026: "kurang mencekam suasananya. sound effectnya terlalu ceria buat cerita horror."
// So until the oddity is explained nothing here is funny: no pop, ding, boing, womp or buzzer. The dark set comes from
// tools/sfx_seram.py. The old comedy sounds return only afterwards, and sparingly.
const SFX: [number, string, number][] = [
  // the face
  [0, "jreng", 0.45], [30, "tetes", 0.5], [K.JAM5, "tit", 0.3], [K.JAM5 + 50, "tetes", 0.45], [K.SENIN, "hembus", 0.25], [K.SENIN + 8, "tik", 0.35], [K.SENIN + 30, "tik", 0.35], [K.JUMAT, "dentum", 0.4],
  [K.ADIT3, "gesek", 0.2], [K.GANTI4 + 4, "hembus", 0.25], [W("s2b04", "Tembok") - 2, "gedor", 0.45], [W("s2b04", "Ganti") - 2, "gedor", 0.6], [K.KATANYA, "turun", 0.16],
  [K.SEBULAN + 6, "scratch", 0.3], [K.EMPAT, "gedor", 0.55], [K.EMPAT + 14, "srooot", 0.3],
  // the night
  [K.TIDUR, "balik", 0.25], [K.TIDUR + 40, "tetes", 0.35], [K.MUNGGUNG, "jreng", 0.3], [K.MUNGGUNG + 44, "bisik", 0.3], [K.LIVE7, "notif", 0.4], [K.LIVE7 + 14, "tik", 0.25], [K.LIVE7 + 28, "tik", 0.25], [K.NOL, "turun", 0.14],
  // the test and the receipt
  [K.BASAH8 + 6, "denting", 0.3], [K.TEMPEL + 6, "scratch", 0.3], [K.TEMPEL + 30, "tik", 0.35], [K.KALAU, "hembus", 0.2], [K.KALAU + 20, "tik", 0.35], [K.SALAHKU, "turun", 0.14],
  [K.BESOK, "hembus", 0.2], [K.BESOK + 14, "denting", 0.3], [K.BALIKNYA + 8, "tetes", 0.45], [K.DALEM + 4, "dentum", 0.4], [K.DALEM + 34, "lonceng", 0.25],
  [K.STRUK + 6, "scratch", 0.2], [K.CATAT, "hembus", 0.2], [K.CATAT + 10, "tik", 0.35], [K.CATAT + 24, "tik", 0.35], [K.CATAT + 38, "tik", 0.35], [K.SELALU + 4, "dentum", 0.35],
  [K.ADIT12 + 34, "bisik", 0.25], [K.PULANG + 6, "hembus", 0.2],
  // the balcony
  [K.KELUAR + 4, "creak", 0.35], [K.KELUAR + 70, "tit", 0.3], [K.ATAS, "jreng", 0.3], [K.ATAS + 20, "splash", 0.35], [K.GAYUNG + 4, "splash", 0.45], [K.GAYUNG + 30, "denting", 0.3],
  // the syrup: a heartbeat that speeds up, a breath of nothing, then the red tear
  [K.MANA + 6, "hembus", 0.25], [K.BENTAR + 4, "denting", 0.3], [K.TUANG + 46, "tik", 0.35], [K.SIRUP + 30, "splash", 0.3], [K.SIRAM + 6, "splash", 0.45],
  [K.DUA, "detak", 0.55], [K.DUA + 30, "detak", 0.55], [K.TIGA, "detak", 0.65], [K.TIGA + 22, "detak", 0.7], [K.MERAH + 8, "jreng", 0.5], [K.MERAH + 34, "tetes", 0.45], [K.DARAH, "dentum", 0.5],
  // explained: the old sounds may come back
  [K.COLEK + 8, "tik", 0.35], [K.MANIS + 4, "srooot", 0.3], [W("s2b20", "Ini") - 2, "ding", 0.3],
  [K.JALUR, "whoosh", 0.2], [K.JALUR + 30, "tik", 0.3], [K.JALUR + 70, "tik", 0.3], [K.JALUR + 110, "tik", 0.3], [K.TIAPSORE, "ding", 0.3], [K.GANTI22, "ding", 0.35], [K.RALAT, "whoosh", 0.25],
  [K.BALAS + 4, "whoosh", 0.2], [W("s2b24", "Tembok") - 2, "dug", 0.3], [W("s2b24", "Ganti") - 2, "dug", 0.4], [K.UTANG + 34, "kaching", 0.3],
  [K.TAMBAL, "whoosh", 0.2], [K.TAMBAL + 10, "scratch", 0.3], [K.DIGESER + 4, "creak", 0.3], [K.DICAT + 4, "whoosh", 0.25], [K.BAYAR + 26, "scratch", 0.35], [K.BAYAR + 34, "chime", 0.3],
  // the tail: the one thing nobody explains
  [K.TUKANG, "hembus", 0.25], [K.TUKANG + 60, "dentum", 0.35], [K.COLOKAN, "jreng", 0.35], [K.COLOKAN + 16, "srooot", 0.22], [K.FOTO, "lonceng", 0.4],
  [K.END, "dentum", 0.45], [K.END + 24, "denting", 0.3],
];
// Music follows the act (user note after S1 Ep 8), kept low under the voices, and since 19 Des 2026 dark until "manis".
//   the face: a low drone · the bill: heartbeat · the night: drone and wind · the test and the receipt: a clock and a slow bass ·
//   the balcony: heartbeat · the wait: the drone, cut just before the red tear · "manis": a calm pad · the tail: the drone, then a music box
const MUSIC: [number, number, string, number][] = [
  [0, K.GANTI4, "seram", 0.2],
  [K.GANTI4, K.TIDUR, "cekam", 0.2],
  [K.TIDUR, K.LIVE7, "seram", 0.22], [K.TIDUR, K.LIVE7, "angin", 0.16],
  [K.TEMPEL, K.ADIT12, "selidik", 0.24],
  [K.ADIT12, K.PULANG, "seram", 0.16],
  [K.KELUAR, K.MANA, "cekam", 0.22],
  [K.BENTAR, K.DUA, "selidik", 0.24],
  [K.DUA, K.MERAH, "seram", 0.22],
  [K.MERAH + 8, K.COLEK, "seram", 0.24],
  [K.MANIS, K.GUYS, "lega", 0.12],
  [K.RALAT, K.TUKANG, "lega", 0.13],
  [K.TUKANG, K.FOTO, "seram", 0.16],
  [K.FOTO, K.END, "kotakmusik", 0.16],
];

export const KosS2Ep2 = makeEpisode<Who, LookName, Pr>({
  end: K.END,
  shots: SHOTS,
  looks: LOOKS,
  center: (look) => (look === "emak" ? KAMAR : look === "sore" || look === "pagi" ? [0, 0, 0] : KA),
  cast: { apri: APRI, dina: { ...DINA, prop: null }, endang: BU_ENDANG, isti: ISTI, adit: ADIT, x1: WARGA_GANG[1] },
  build,
  talking,
  voice,
  sfx: SFX,
  bed: (look) => (look === "sore" || look === "pagi" ? "burung" : look === "kamarMalam" ? "jangkrik" : ""),
  music: MUSIC,
  Overlays,
});
void E; void S; void SIDE; void POINT; void GIVE;
