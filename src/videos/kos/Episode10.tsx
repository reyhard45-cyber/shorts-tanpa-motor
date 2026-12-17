// "Kos Bu Endang" Ep 10 "Udah Ada yang Bayar" (pola cerita tuduhan, dibalik): Apri comes to pay part of his arrears and
// is turned away, "kamar kamu udah ada yang bayar". He decides Reza has bought his room, packs, and accuses him in
// front of the whole kos. The receipt says otherwise: Reza paid Apri's arrears. Told by Apri in voice-over ("narasi"
// lines: his mouth stays shut). Frame 0 has to explain itself with the sound off: money held out, a hand pushing it back.
// Motion is kept slow (user note after Ep 8), music changes with the act.
// Timing: Episode10Time.ts. Props: Episode10Set.ts. 2D layers: Episode10UI.tsx. Voices: tools/voice_kos_ep10.py.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { ADIT, APRI, BU_ENDANG, DINA, ISTI, REZA } from "../warga/cast";
import { Expr } from "../warga/face";
import { ArmPose, Pose, Warga, blinkAt, idlePose, walkPose } from "../warga/rig";
import { buildKos } from "./set";
import { buildBoard } from "./EpisodeV3";
import { CL, E, K, S, TOTAL, V3, W, bump, ease, lerp, lerp3, mixArm, pulse, seg, talking, voice } from "./Episode10Time";
import { buildUang, flat, upright } from "./Episode9Set";
import { ROOM, boardTex, buildEnvelope, buildKoper, buildRoom, buildTable, mkBag, mkBook, mkKey } from "./Episode10Set";
import { Overlays } from "./Episode10UI";

export const KOS_EP10_FRAMES = TOTAL;

type Who = "apri" | "endang" | "dina" | "isti" | "adit" | "reza";
const WHO: Who[] = ["apri", "endang", "dina", "isti", "adit", "reza"];

// ---------- places (the kos courtyard, as in Ep 8) ----------
const A2: V3 = [-0.75, 0, -1.2];           // two people face to face
const E2: V3 = [0.75, 0, -1.2];
const AG: V3 = [0, 0, 0.5];                // the whole kos in one tall frame: the accused in front, the rest behind
const IG: V3 = [-1.7, 0, -1.8];
const EG: V3 = [1.7, 0, -1.8];
const KG: V3 = [-1.4, 0, 2.3];             // Adit, front left
const DG: V3 = [1.2, 0, 2.2];              // front right, half turned to the accused
const EB: V3 = [1.75, 0, -1.9];            // Bu Endang at the board
const BOARD_AT: V3 = [2.6, 2.76, -2.25];
const GATE: V3 = [5.9, 0, 2.55];
const KOPER_AT: V3 = [-1.75, 0, -0.7];     // the suitcase, parked beside him
const SIDE_A: V3 = [-4.7, 0, 0.9];         // by the stairs: where Reza and Dina laugh
const SIDE_B: V3 = [-3.3, 0, 0.9];
const T_A: V3 = [-0.75, 0, -2.9];          // on the terrace, last night
const T_B: V3 = [0.75, 0, -2.9];

// ---------- arms ----------
const CUP: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.4 };
const REST: ArmPose = { swing: 0.25, raise: 0.08, bend: 0.55 };
const POINT: ArmPose = { swing: 1.42, raise: 0.05, bend: 0.12 };
const HUG: ArmPose = { swing: 0.7, raise: -0.05, bend: 1.75 };
const FILM: ArmPose = { swing: 0.95, raise: 0.1, bend: 1.25 };
const KOPI: ArmPose = { swing: 0.4, raise: 0, bend: 1.4 };
const GIVE: ArmPose = { swing: 1.0, raise: 0.2, bend: 0.5 };
const HOLD: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.3 };       // a bag or a book carried at the waist
const SHOVE: ArmPose = { swing: 1.25, raise: 0.1, bend: 0.5 };      // "baca, tuh"
const STOP: ArmPose = { swing: 1.4, raise: 0.35, bend: 0.75 };     // a flat hand: no
const DOWN: ArmPose = { swing: 0.1, raise: 0.05, bend: 0.2 };
const SIDE: ArmPose = { swing: 0.1, raise: 1.35, bend: 0.1 };
const BOARD: ArmPose = { swing: 1.75, raise: 0.1, bend: 0.2 };
const PALM: ArmPose = { swing: 0.9, raise: 0.25, bend: 0.9 };       // a hand held out, waiting
const WAVE = (t: number): ArmPose => ({ swing: 0.4, raise: 1.9 + Math.sin(t * 7) * 0.25, bend: 0.5 });

// ---------- shots ----------
type Act = { pos: V3; turn?: number; expr: Expr; pose?: Pose; walk?: number; blink?: number; noProp?: boolean };
type Stage = Partial<Record<Who, Act>>;
/** board: 0 as Ep 8 left it, 1 arrears line struck, 2 LUNAS. apri: what is in his left hand. endang: what is in hers. */
type Props = { board?: number; boardPop?: number; koper?: { pos: V3; rot?: V3 }; apri?: "uang" | "kunci"; endang?: "tas" | "buku"; uang?: V3; amplop?: { pos: V3; rot?: V3 }; gate?: boolean; glowReza?: boolean };
type Cam = { pos: V3; look: V3; fov: number };
type LookName = "pagi" | "siang" | "malam" | "kamar";
type Shot = { from: number; look: LookName; a: Cam; b?: Cam; bw?: boolean; wob?: boolean; cast: (f: number, d: number, k: number) => Stage; props?: (f: number, d: number, k: number) => Props };

const around = (target: V3, ang: number, dist: number, y: number, lookY: number, fov: number): Cam => ({
  pos: [target[0] + Math.sin(ang) * dist, y, target[2] + Math.cos(ang) * dist], look: [target[0], lookY, target[2]], fov,
});
const push = (c: Cam, k = 0.955): Cam => ({ ...c, pos: lerp3(c.look, c.pos, k) });
/** close-up of someone standing at `p`. `up` lowers the face in the frame (room for a caption), `h` is for tall or short people */
const cu = (p: V3, ang: number, d = 5.3, up = 0, h = 0): Cam => around(p, ang, d, p[1] + 1.7 + up + h, p[1] + 1.55 + up + h, 30);
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2];
const two = (a: V3, b: V3, d = 9.4): Cam => around(mid(a, b), 0, d, 1.7, 1.3, 32);

// the opening frame, top to bottom: the two hook lines, two faces, the money and the hand that refuses it
const HOOK = around([0, 0, -1.2], 0, 9.5, 1.75, 1.45, 32);
const TWO = two(A2, E2);
const TWO_WIDE = around([-0.35, 0, -1.0], 0, 10.8, 1.8, 1.2, 32);
const GROUP: Cam = { pos: [0, 3.3, 11.0], look: [0, 1.15, -0.4], fov: 40 };
const HAND: Cam = { pos: [-0.3, 2.0, 3.6], look: [-0.5, 1.2, -1.0], fov: 30 };
const BOARD_CAM: Cam = { pos: [1.8, 2.0, 3.7], look: [2.3, 2.02, -2.2], fov: 30 };
const BOARD_CU: Cam = { pos: [2.3, 2.7, 1.2], look: [2.6, 2.74, -2.25], fov: 30 };
const GATE_CAM: Cam = { pos: [10.6, 1.45, 2.9], look: [5.6, 1.2, 2.55], fov: 32 };   // from the street, through the open gate
const GATE_IN = around([4.7, 0, 2.5], -1.0, 7.8, 1.75, 1.35, 32);                    // from the yard, toward the gate
const GATE_OUT: Cam = { pos: [0.8, 2.1, 7.2], look: [6.6, 1.2, 2.9], fov: 36 };      // the same way, wider: someone leaves
const PERNAH_CAM: Cam = { pos: [1.5, 1.9, 4.8], look: [2.15, 1.8, -2.2], fov: 32 };
const SIDE_CAM = two(SIDE_A, SIDE_B, 9.0);
const TERRACE = around([0, 0, -2.9], 0.12, 9.2, 1.9, 1.35, 32);
const ROOM_CAM: Cam = { pos: [ROOM[0] + 0.3, 2.3, 7.6], look: [ROOM[0] + 0.3, 1.0, 0], fov: 34 };
const ROOM_NEAR: Cam = { pos: [ROOM[0] + 0.6, 2.3, 5.0], look: [ROOM[0] + 0.45, 0.85, 0.3], fov: 32 };
const KOPER_CAM = around([KOPER_AT[0] + 0.5, 0, KOPER_AT[2]], 0.15, 7.2, 1.5, 1.0, 32);

const P = (pos: V3, turn: number, expr: Expr, pose: Pose = {}, extra: Partial<Act> = {}): Act => ({ pos, turn, expr, pose, ...extra });
const NONE = (): Stage => ({});
const koperUp = { pos: KOPER_AT, rot: [0, 0.3, 0] as V3 };
const aditGate = (expr: Expr) => (f: number, d: number): Stage => {
  const pos = lerp3([3.3, 0, 2.3], GATE, ease(seg(d, 0, 16)));
  const hop = d > 14 ? Math.abs(Math.sin(d * 0.3)) * 0.1 : 0;
  return { adit: P([pos[0], hop, pos[2]], Math.PI / 2, expr, d < 16 ? {} : { armL: { swing: 1.2, raise: 0.25, bend: 1.9 }, armR: { swing: 0.5, raise: 1.7, bend: 0.3 }, leanFwd: 0.12 }, d < 16 ? { walk: d / 6 } : {}) };
};

const SHOTS: Shot[] = [
  // ===== Babak 1: turned away =====
  // the hook: readable with the sound off
  { from: 0, look: "pagi", a: HOOK, b: push(HOOK, 0.97),
    cast: (f) => ({
      apri: P(A2, 0.65, "melotot", { armL: GIVE, headTurn: 0.2, leanFwd: 0.04 }, { blink: 0 }),
      endang: P(E2, -0.65, "senyum", { armR: { ...STOP, swing: 1.4 + bump(f, 6, 26) * 0.1 }, headTurn: -0.2, headTilt: 0.05 }, { noProp: true, blink: 0 }),
    }), props: () => ({ apri: "uang", endang: "tas" }) },
  { from: K.APRI2, look: "pagi", a: cu(A2, 0.12, 5.4, 0.25), b: cu(A2, 0.12, 5.15, 0.25),
    cast: (f) => ({ apri: P(A2, 0.1, f < K.APRI2 + 44 ? "kaget" : "cengo", { armL: HOLD }) }), props: () => ({ apri: "uang" }) },
  { from: K.NOLAK, look: "pagi", a: cu(E2, -0.12, 5.5, 0.1), b: cu(E2, -0.12, 5.25, 0.1),
    cast: (f) => ({ endang: P(E2, -0.1, "senyum", { armR: STOP, headTurn: 0.25 * Math.sin((f - K.NOLAK) * 0.16) }, { noProp: true }) }), props: () => ({ endang: "tas" }) },
  { from: K.KATANYA, look: "pagi", a: HAND, b: push(HAND, 0.93),
    cast: () => ({ apri: P(A2, 0.3, "sedih", { armL: HOLD, headNod: 0.3 }) }), props: () => ({ apri: "uang" }) },
  { from: K.SIAPA, look: "pagi", a: GATE_CAM, b: push(GATE_CAM, 0.97),
    cast: (f, d) => ({
      endang: P([lerp(3.6, 5.2, ease(seg(d, 0, 50))), 0, 2.45], Math.PI / 2, "senyum", {}, { walk: d / 9 }),
      apri: P([lerp(1.6, 3.6, ease(seg(d, 0, 46))), 0, 3.45], Math.PI / 2 - 0.1, "panik", { armL: GIVE }, { walk: d / 7 }),
    }), props: () => ({ apri: "uang", endang: "tas", gate: true }) },
  { from: K.RAHASIA, look: "pagi", a: cu([5.2, 0, 2.45], -0.9, 5.4, 0.1), b: cu([5.2, 0, 2.45], -0.9, 5.15, 0.1),
    cast: (f) => ({ endang: P([5.2, 0, 2.45], -0.9, "licik", { armR: { swing: 0.9, raise: 0.2, bend: 1.5 }, headTilt: 0.08 }) }), props: () => ({ endang: "tas", gate: true }) },
  { from: K.PASAR, look: "pagi", a: GATE_OUT, b: push(GATE_OUT, 0.97),
    cast: (f, d) => ({
      endang: P([lerp(6.4, 8.4, ease(seg(d, 0, 60))), 0, lerp(2.6, 3.6, ease(seg(d, 0, 60)))], Math.PI / 2 + 0.5, "senyum", { armR: WAVE(f / 30) }, { walk: d / 9 }),
      apri: P([5.2, 0, 2.5], Math.PI / 2, "panik", { armL: HOLD, leanFwd: 0.06 }),
    }), props: () => ({ apri: "uang", endang: "tas", gate: true }) },
  // what he remembers (black and white): "udah ada yang nanya. Yang ganteng itu."
  { from: K.INGET, look: "pagi", a: cu(A2, 0.1, 5.4, 0.15), b: cu(A2, 0.1, 5.1, 0.15),
    cast: () => ({ apri: P(A2, 0.1, "malas", { armL: HOLD, headTilt: 0.1 }) }), props: () => ({ apri: "uang" }) },
  { from: K.PERNAH, look: "siang", bw: true, a: PERNAH_CAM, b: push(PERNAH_CAM, 0.965),
    cast: (f) => ({ endang: P(EB, 0.6, "licik", { armL: BOARD, headTurn: -0.35 }) }) },
  { from: K.GANTENG, look: "siang", bw: true, a: cu(SIDE_B, -0.2, 5.6, 0.2, 0.2), b: cu(SIDE_B, -0.2, 5.3, 0.2, 0.2),
    cast: () => ({ reza: P(SIDE_B, -0.15, "senyum", { headTilt: 0.06 }, { blink: 0 }) }), props: () => ({ glowReza: true }) },
  // last night, on the terrace: an envelope changes hands
  { from: K.SEMALAM, look: "malam", a: TERRACE, b: push(TERRACE, 0.965),
    cast: (f, d) => ({ reza: P(T_A, 0.6, "senyum", { armL: mixArm(HOLD, GIVE, ease(seg(d, 4, 22))), headTurn: 0.2 }, { noProp: true }), endang: P(T_B, -0.6, "kaget", { armR: mixArm(REST, GIVE, ease(seg(d, 22, 40))), headTurn: -0.2 }, { noProp: true }) }),
    props: (f, d) => ({ amplop: { pos: lerp3([-0.25, 1.22, -2.45], [0.3, 1.22, -2.45], ease(seg(d, 26, 46))), rot: [0, 0, 0.1] } }) },
  { from: K.NUNJUK, look: "malam", a: cu(T_A, 0.3, 5.6, 0.15, 0.2), b: cu(T_A, 0.3, 5.3, 0.15, 0.2),
    cast: (f, d) => ({ reza: P(T_A, 0.3, "senyum", { armR: mixArm(DOWN, SIDE, ease(seg(d, 2, 18))), headTurn: -0.35 * ease(seg(d, 6, 22)) }, { noProp: true }) }) },
  // Reza: handsome, smells nice, with Dina every day
  { from: K.REZA7, look: "siang", a: cu(SIDE_B, -0.2, 5.6, 0.2, 0.2), b: cu(SIDE_B, -0.2, 5.3, 0.2, 0.2),
    cast: () => ({ reza: P(SIDE_B, -0.15, "senyum", { headTilt: 0.06 }, { blink: 0 }) }), props: () => ({ glowReza: true }) },
  { from: K.BARENG, look: "siang", a: SIDE_CAM, b: push(SIDE_CAM, 0.965),
    cast: (f) => ({ dina: P(SIDE_A, 0.55, "ketawa", { headTurn: 0.2, bob: Math.abs(Math.sin(f * 0.16)) * 0.025 }), reza: P(SIDE_B, -0.55, "ketawa", { headTurn: -0.2, bob: Math.abs(Math.sin(f * 0.16 + 1)) * 0.025 }) }) },
  { from: K.AMBIL, look: "pagi", a: cu(A2, 0.1, 5.4, 0.2), b: cu(A2, 0.1, 5.05, 0.2),
    cast: (f) => ({ apri: P(A2, 0.1, "kesal", { armL: HOLD, headNod: 0.14 * ease(seg(f, K.AMBIL + 10, K.AMBIL + 40)) }) }), props: () => ({ apri: "uang" }) },

  // ===== Babak 2: what it costs =====
  { from: K.BERES, look: "kamar", a: ROOM_CAM, b: push(ROOM_CAM, 0.96),
    cast: (f, d) => ({ apri: P([ROOM[0] - 0.1, 0, 0.5], 0.75, "sedih", { leanFwd: 0.22 + 0.1 * Math.sin(d * 0.08), armL: { swing: 0.9, raise: 0.1, bend: 0.6 }, armR: { swing: 0.8, raise: 0, bend: 0.8 }, headNod: 0.2 }, { noProp: true }) }) },
  { from: K.KOPER, look: "kamar", a: ROOM_NEAR, b: push(ROOM_NEAR, 0.94),
    cast: () => ({ apri: P([ROOM[0] - 0.1, 0, 0.5], 0.75, "mewek", { leanFwd: 0.3, armL: { swing: 0.9, raise: 0.1, bend: 0.6 }, armR: { swing: 0.8, raise: 0, bend: 0.8 }, headNod: 0.28 }, { noProp: true }) }) },
  { from: K.ADIT9, look: "pagi", a: GATE_CAM, cast: aditGate("melotot"), props: () => ({ gate: true }) },
  { from: K.SEBAR, look: "pagi", a: cu([2.2, 0, 1.2], 0.2, 5.6, 0.1, -0.35), b: cu([2.2, 0, 1.2], 0.2, 5.3, 0.1, -0.35),
    cast: (f, d) => ({ adit: P([2.2, Math.abs(Math.sin(d * 0.3)) * 0.1, 1.2], 0.2, "ngakak", { armL: { swing: 1.2, raise: 0.25, bend: 1.9 }, armR: { swing: 0.5, raise: 1.7, bend: 0.3 } }) }) },
  { from: K.LIVE, look: "pagi", wob: true, a: TWO_WIDE, b: push(TWO_WIDE, 0.97),
    cast: () => ({ apri: P([-0.6, 0, -0.9], 0.1, "sedih", { headNod: 0.22 }) }), props: () => ({ koper: koperUp }) },
  { from: K.LIMA, look: "pagi", a: GROUP, b: push(GROUP, 0.965),
    cast: (f) => ({
      apri: P(AG, 0, "sedih", { headNod: 0.2 }),
      isti: P(IG, 0.4, "terpesona", { headTurn: 0.25 }),
      dina: P(EG, -0.45, "sedih", { headTurn: -0.25 }),
      adit: P(KG, 0.9, "kaget", { headTurn: -0.5, armL: SIDE, bob: Math.abs(Math.sin(f / 30 * 4)) * 0.03 }),
    }), props: () => ({ koper: { pos: [0.95, 0, 0.9], rot: [0, 0.3, 0] } }) },

  // ===== Babak 3: the accusation (his) =====
  { from: K.REZA11, look: "pagi", a: GATE_IN, b: push(GATE_IN, 0.965),
    cast: (f, d) => ({ reza: P([lerp(6.4, 4.6, ease(seg(d, 0, 40))), 0, 2.5], -Math.PI / 2 + 0.4, "senyum", { armL: mixArm(DOWN, WAVE(f / 30), pulse(d, 10, 50, 10)) }, d < 40 ? { walk: d / 8 } : {}) }), props: () => ({ gate: true }) },
  { from: K.EH, look: "pagi", a: cu([4.6, 0, 2.5], -0.6, 5.7, 0.2, 0.2), b: cu([4.6, 0, 2.5], -0.6, 5.45, 0.2, 0.2),
    cast: (f) => ({ reza: P([4.6, 0, 2.5], -0.6, "kaget", { headTurn: 0.35 * Math.sin((f - K.EH) * 0.09) }) }), props: () => ({ gate: true }) },
  { from: K.KUNCI, look: "pagi", a: TWO_WIDE, b: push(TWO_WIDE, 0.965),
    cast: (f, d) => ({ apri: P(A2, 0.6, "kesal", { headTurn: 0.25, armL: mixArm(HOLD, GIVE, ease(seg(f, K.NIH - 10, K.NIH + 6))) }), reza: P(E2, -0.6, "kaget", { headTurn: -0.25, leanFwd: -0.05 }) }),
    props: () => ({ koper: koperUp, apri: "kunci" }) },
  { from: K.NIH, look: "pagi", a: cu(A2, 0.3, 5.3, 0.15), b: cu(A2, 0.3, 5.05, 0.15),
    cast: () => ({ apri: P(A2, 0.45, "kesal", { armL: GIVE, headTurn: 0.15 }) }), props: () => ({ apri: "kunci" }) },
  { from: K.LHO, look: "pagi", a: cu(E2, -0.2, 5.7, 0.2, 0.2), b: cu(E2, -0.2, 5.45, 0.2, 0.2),
    cast: (f) => ({ reza: P(E2, -0.3, f < K.LHO + 40 ? "melotot" : "panik", { headTurn: 0.4 * Math.sin((f - K.LHO) * 0.1), leanFwd: -0.05 }) }) },
  { from: K.ADUH, look: "pagi", a: TWO, b: push(TWO, 0.965),
    cast: () => ({ apri: P(A2, 0.6, "kesal", { armL: GIVE, headTurn: 0.25 }), reza: P(E2, -0.6, "panik", { armL: { swing: 0.9, raise: 0.1, bend: 1.9 }, headTurn: -0.2, headNod: 0.14 }) }), props: () => ({ apri: "kunci" }) },
  { from: K.NYANGKAL, look: "pagi", wob: true, a: cu(E2, -0.25, 5.6, -0.12, 0.2), b: cu(E2, -0.25, 5.3, -0.12, 0.2),
    cast: (f) => ({ reza: P(E2, -0.3, "pusing", { headTurn: 0.25 * Math.sin(f * 0.07), headNod: 0.12 }) }) },
  { from: K.CUKUP, look: "pagi", a: cu(A2, 0.2, 5.4, 0.2), b: cu(A2, 0.2, 5.1, 0.2),
    cast: () => ({ apri: P(A2, 0.35, "kesal", { headNod: 0.08 }) }) },
  { from: K.DOANG, look: "pagi", a: TWO, b: push(TWO, 0.965),
    cast: (f, d) => ({ apri: P(A2, 0.6, "kesal", { armR: mixArm(CUP, { swing: 1.3, raise: 0.05, bend: 0.5 }, ease(seg(d, 2, 16))), headTurn: 0.25, leanFwd: 0.06 }), reza: P(E2, -0.6, "sedih", { headTurn: -0.2, leanFwd: -0.06 }) }) },
  { from: K.NGEREBUT, look: "pagi", a: GROUP, b: push(GROUP, 0.965),
    cast: (f) => ({
      reza: P(AG, 0, "sedih", { headNod: 0.2 }),
      apri: P(DG, -1.05, "kesal", { headTurn: -0.15, armR: { swing: 1.3, raise: 0.05, bend: 0.5 } }),
      isti: P(IG, 0.4, "kaget", { headTurn: 0.25 }),
      dina: P(EG, -0.45, "kaget", { headTurn: -0.25 }),
      adit: P(KG, 0.9, "licik", { headTurn: -0.5, armL: SIDE }),
    }) },

  // ===== Babak 4: the proof =====
  { from: K.PULANG, look: "pagi", a: GATE_IN, b: push(GATE_IN, 0.965),
    cast: (f, d) => ({ endang: P([lerp(6.6, 4.4, ease(seg(d, 0, 40))), 0, 2.5], -Math.PI / 2 + 0.4, d < 30 ? "senyum" : "kaget", {}, d < 40 ? { walk: d / 8 } : {}) }), props: () => ({ endang: "tas", gate: true }) },
  { from: K.KOPER16, look: "pagi", a: KOPER_CAM, b: push(KOPER_CAM, 0.95),
    cast: () => ({ endang: P([-0.55, 0, -0.8], -0.7, "melotot", { armR: POINT, headNod: 0.2, headTurn: -0.2 }) }), props: () => ({ koper: koperUp, endang: "tas" }) },
  { from: K.KAN, look: "pagi", a: TWO, b: push(TWO, 0.965),
    cast: (f, d) => ({ apri: P(A2, 0.5, "kesal", { armL: mixArm(DOWN, SIDE, ease(seg(d, 4, 18))), headTurn: 0.25 }), endang: P(E2, -0.6, "kaget", { headTurn: -0.25 }) }), props: () => ({ endang: "tas" }) },
  { from: K.IYA, look: "pagi", a: cu(E2, -0.12, 5.5, 0.1), b: cu(E2, -0.12, 5.2, 0.1),
    cast: (f, d) => ({ endang: P(E2, -0.2, "kesal", { armL: mixArm(DOWN, HOLD, ease(seg(d, 6, 22))), headTurn: -0.1 }) }), props: () => ({ endang: "buku" }) },
  { from: K.BACA, look: "pagi", a: TWO, b: push(TWO, 0.965),
    cast: (f, d) => ({ apri: P(A2, 0.6, "kaget", { headTurn: 0.25, leanFwd: -0.1 * ease(seg(d, 2, 14)) }), endang: P(E2, -0.6, "kesal", { armL: mixArm(HOLD, SHOVE, ease(seg(d, 0, 12))), headTurn: -0.25, leanFwd: 0.08 }) }), props: () => ({ endang: "buku" }) },
  // (K.KUITANSI .. K.TANYA: the receipt, full screen)
  { from: K.TANYA, look: "pagi", a: cu(A2, 0.12, 5.4, 0.25), b: cu(A2, 0.12, 5.1, 0.25),
    cast: (f) => ({ apri: P(A2, 0.1, "kosong", { headNod: 0.1 * ease(seg(f, K.TANYA + 8, K.TANYA + 40)), squash: 0.04 * ease(seg(f, K.TANYA + 8, K.TANYA + 40)) }) }) },
  { from: K.BISA, look: "pagi", a: BOARD_CAM, b: push(BOARD_CAM, 0.965),
    cast: (f) => ({ endang: P(EB, 0.85, "senyum", { armL: { ...BOARD, swing: 1.75 + bump(f, K.BISA + 28, 16) * 0.25 }, headNod: -0.12, headTurn: 0.3 }) }),
    props: (f) => ({ board: f < K.BISA + 34 ? 0 : 1, boardPop: K.BISA + 34 }) },
  { from: K.STEMPEL, look: "pagi", a: BOARD_CU, b: push(BOARD_CU, 0.95), cast: NONE,
    props: (f) => ({ board: f < K.STEMPEL + 12 ? 1 : 2, boardPop: K.STEMPEL + 12 }) },
  { from: K.NOLEH, look: "pagi", a: GROUP, b: push(GROUP, 0.97),
    cast: () => ({
      apri: P(AG, 0, "malu", { headNod: 0.16 }),
      reza: P(IG, 0.4, "senyum", { headTurn: 0.25 }),
      endang: P(EG, -0.45, "kesal", { headTurn: -0.25, armR: REST }),
      adit: P(KG, 0.9, "kaget", { headTurn: -0.5, armL: SIDE }),
      dina: P(DG, -1.05, "kaget", { headTurn: -0.15 }),
    }), props: () => ({ koper: { pos: [0.95, 0, 0.3], rot: [0, 0.3, 0] } }) },
  { from: K.GUYS, look: "pagi", a: cu([-0.2, 0, 2.6], 0.15, 5.4, 0.1), b: cu([-0.2, 0, 2.6], 0.15, 5.15, 0.1),
    cast: (f) => ({ isti: P([-0.2, 0, 2.6], 0.15, f < K.GANTI - 10 ? "kaget" : "senyum", { armR: mixArm(FILM, { swing: 0.7, raise: 0.05, bend: 1.5 }, ease(seg(f, S("l21"), S("l21") + 18))), headNod: 0.12 }) }) },
  { from: K.GANTI, look: "pagi", wob: true, a: cu(A2, 0.1, 5.8, -0.12), b: cu(A2, 0.1, 5.5, -0.12),
    cast: (f) => ({ apri: P(A2, 0.1, "malu", { headNod: 0.2, headTurn: 0.2 * Math.sin(f * 0.07) }) }) },
  { from: K.RALAT, look: "pagi", a: GATE_CAM, cast: aditGate("ngakak"), props: () => ({ gate: true }) },

  // ===== Babak 5: the answer =====
  { from: K.KAKU, look: "pagi", a: TWO_WIDE, b: push(TWO_WIDE, 0.97),
    cast: () => ({ apri: P([-0.6, 0, -0.9], 0.1, "sedih", { headNod: 0.26, squash: 0.03 }) }), props: () => ({ koper: koperUp }) },
  { from: K.SEKARANG, look: "pagi", a: cu(E2, -0.2, 5.7, 0.2, 0.2), b: cu(E2, -0.2, 5.45, 0.2, 0.2),
    cast: () => ({ reza: P(E2, -0.3, "sedih", { headNod: 0.14 }) }) },
  { from: K.DUA, look: "pagi", a: cu(A2, 0.12, 5.4, 0.2), b: cu(A2, 0.12, 5.1, 0.2),
    cast: () => ({ apri: P(A2, 0.1, "sedih", { headNod: 0.22 }) }) },
  { from: K.CENTONG, look: "pagi", a: cu([1.9, 0, -0.4], -0.3, 5.4, 0.1), b: cu([1.9, 0, -0.4], -0.3, 5.15, 0.1),
    cast: (f, d) => ({ endang: P([1.9, 0, -0.4], -0.5, f < W("l24", "Sekarang") - 4 ? "kesal" : "ngamuk", { armR: mixArm(REST, { swing: 1.35, raise: 0.1, bend: 0.2 }, ease(seg(d, 2, 16))), headTurn: -0.15, leanFwd: 0.05 }) }) },
  { from: K.MAAF, look: "pagi", a: TWO, b: push(TWO, 0.965),
    cast: (f) => {
      const bow = pulse(f, S("l25") - 10, E("l25") + 6, 12);
      return { apri: P(A2, 0.6, bow > 0.5 ? "mewek" : "sedih", { headTurn: 0.25 * (1 - bow), headNod: 0.2 + 0.12 * bow, leanFwd: 0.22 * bow }), reza: P(E2, -0.6, "kaget", { headTurn: -0.25 }) };
    } },
  { from: K.TAPI, look: "pagi", a: cu(A2, 0.25, 5.3, 0.15), b: cu(A2, 0.25, 5.05, 0.15),
    cast: (f) => ({ apri: P(A2, 0.4, f < W("l26", "Aku") - 4 ? "kesal" : "sedih", { headNod: -0.05, headTurn: 0.1 }) }) },
  { from: K.CUMA, look: "pagi", a: cu(E2, -0.2, 5.7, 0.2, 0.2), b: cu(E2, -0.2, 5.45, 0.2, 0.2),
    cast: () => ({ reza: P(E2, -0.3, "senyum", { headTilt: 0.07 }) }) },
  { from: K.KATA, look: "pagi", a: TWO, b: push(TWO, 0.965),
    cast: () => ({ apri: P(A2, 0.6, "kaget", { headTurn: 0.25 }), reza: P(E2, -0.6, "senyum", { headTurn: -0.25, armL: PALM }) }) },
  { from: K.DINA28, look: "pagi", a: TWO_WIDE, b: push(TWO_WIDE, 0.965),
    cast: (f, d) => {
      const u = ease(seg(d, 0, 26));
      return { apri: P([-1.5, 0, -1.2], 0.6, "kaget", { headTurn: 0.2 }), reza: P([1.0, 0, -1.2], -0.6, "senyum", { headTurn: -0.2 }), dina: P([-0.25, 0, lerp(-3.4, -1.5, u)], 0, "senyum", {}, u < 1 ? { walk: d / 8 } : {}) };
    } },
  { from: K.SEPUPU, look: "pagi", a: cu([-0.25, 0, -1.5], 0.05, 5.4, 0.12), b: cu([-0.25, 0, -1.5], 0.05, 5.15, 0.12),
    cast: () => ({ dina: P([-0.25, 0, -1.5], 0.05, "senyum", { headTilt: 0.07 }) }) },
  { from: K.BEKU, look: "pagi", a: cu(A2, 0.12, 5.6, 0.2), b: cu(A2, 0.12, 5.0, 0.2),
    cast: (f) => ({ apri: P(A2, 0.1, f < K.BEKU + 16 ? "kaget" : "kosong", {}, { blink: 0 }) }) },
  { from: K.SELAMA, look: "pagi", a: two([-0.1, 0, -1.4], [1.3, 0, -1.4], 9.2), b: push(two([-0.1, 0, -1.4], [1.3, 0, -1.4], 9.2), 0.965),
    cast: (f) => ({ dina: P([-0.1, 0, -1.4], 0.15, "ngakak", { armR: WAVE(f / 30) }), reza: P([1.3, 0, -1.4], -0.15, "ngakak", { armL: WAVE(f / 30 + 1) }) }) },
  { from: K.NIH30, look: "pagi", a: TWO, b: push(TWO, 0.965),
    cast: (f, d) => ({ apri: P(A2, 0.6, "netral", { headTurn: 0.25, armL: mixArm(HOLD, GIVE, ease(seg(d, 2, 18))) }), reza: P(E2, -0.6, "kaget", { headTurn: -0.25 }) }), props: () => ({ apri: "uang" }) },
  { from: K.SISA, look: "pagi", a: cu(A2, 0.25, 5.3, 0.15), b: cu(A2, 0.25, 5.05, 0.15),
    cast: () => ({ apri: P(A2, 0.4, "senyum", { armL: GIVE, headNod: 0.05 }) }), props: () => ({ apri: "uang" }) },
  { from: K.MANA, look: "pagi", a: TWO, b: push(TWO, 0.965),
    cast: (f, d) => ({ apri: P(A2, 0.6, "sinis", { headTurn: 0.25, armL: mixArm(DOWN, PALM, ease(seg(d, 4, 18))) }), reza: P(E2, -0.6, "kaget", { headTurn: -0.25, armL: HOLD }) }),
    props: () => ({ uang: [0.42, 1.2, -0.72] }) },
  { from: K.IBU, look: "pagi", a: cu([1.9, 0, -0.4], -0.3, 5.4, 0.1), b: cu([1.9, 0, -0.4], -0.3, 5.15, 0.1),
    cast: (f, d) => ({ endang: P([1.9, 0, -0.4], -0.5, f < W("l32", "Selembar") - 4 ? "licik" : "duit", { armL: mixArm(HOLD, SHOVE, ease(seg(d, 8, 24))), headTilt: 0.06 }) }), props: () => ({ endang: "buku" }) },
  { from: K.TULIS, look: "pagi", a: around([-0.05, 0, -0.6], 0.05, 9.0, 1.9, 1.15, 32), b: around([-0.05, 0, -0.6], 0.05, 8.5, 1.9, 1.15, 32),
    cast: (f) => ({ reza: P([0.75, 0, -0.75], -0.9, "senyum", { leanFwd: 0.3, armL: { swing: 0.9, raise: 0, bend: 0.7 + Math.sin(f * 0.5) * 0.08 }, headNod: 0.25 }, { noProp: true }), apri: P([-0.85, 0, -0.9], 0.8, "senyum", { headNod: 0.15, headTurn: 0.15 }) }),
    props: () => ({ koper: { pos: [0.05, 0, -0.35], rot: [0, 0.1, 0] }, board: 2 }) },
  { from: K.NUNGGAK, look: "pagi", a: BOARD_CU, b: push(BOARD_CU, 0.95), cast: NONE, props: () => ({ board: 2 }) },
  // (K.KALI .. K.END: his own receipt, full screen)
];
const shotAt = (f: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && f >= SHOTS[i + 1].from) i++;
  const s = SHOTS[i];
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].from : K.END;
  return { s, d: f - s.from, k: seg(f, s.from, end) };
};
const boardAt = (f: number) => (f < K.BISA + 34 ? 0 : f < K.STEMPEL + 12 ? 1 : 2);
/** Apri's es teh: sinks when he is turned away, empty once he packs, and runs over at "sepupu" */
const teaAt = (f: number) => {
  if (f < K.BERES) return lerp(0.7, 0.3, ease(seg(f, K.APRI2 + 10, K.APRI2 + 60)));
  if (f < K.BEKU) return 0;
  return ease(seg(f, K.BEKU + 10, K.BEKU + 60));
};
const KICKS: [number, number][] = [[K.STEMPEL + 12, 0.4], [K.BACA + 8, 0.25]];
const shake = (f: number) => {
  let x = 0, y = 0;
  for (const [at, s] of KICKS) {
    const d = f - at;
    if (d < 0 || d > 14) continue;
    const a = s * (1 - d / 14) * 0.05;
    x += Math.sin(d * 2.2) * a; y += Math.cos(d * 2.7) * a;
  }
  return [x, y];
};

// ---------- looks ----------
type Look = { bg: string; fog: [number, number]; key: [string, number, V3]; hemi: [string, string, number]; rim: [string, number]; lamp: number; teras: number; bloom: [number, number]; vig: string | null };
const LOOKS: Record<LookName, Look> = {
  pagi: { bg: "#ffe3c4", fog: [24, 50], key: ["#ffe6c4", 2.2, [-6, 7, 8]], hemi: ["#fff4e6", "#d9b8c0", 1.15], rim: ["#ffd0b0", 0.9], lamp: 0, teras: 0, bloom: [0.28, 0.93], vig: null },
  siang: { bg: "#bfe3ff", fog: [22, 45], key: ["#fff0d6", 2.4, [5, 11, 8]], hemi: ["#fff6ea", "#c9b0d6", 1.2], rim: ["#bcd4ff", 1.0], lamp: 0, teras: 0, bloom: [0.25, 0.95], vig: null },
  malam: { bg: "#10152f", fog: [26, 62], key: ["#ffd9a8", 1.6, [4, 5.5, 9]], hemi: ["#8496f0", "#232040", 0.62], rim: ["#7f95ff", 1.3], lamp: 12, teras: 3.5, bloom: [0.4, 0.86], vig: "16,21,47,0.5" },
  kamar: { bg: "#e9dcc8", fog: [30, 70], key: ["#ffe6c8", 2.0, [3, 7, 8]], hemi: ["#fff0e0", "#b9a090", 1.05], rim: ["#ffd0b0", 0.5], lamp: 0, teras: 0, bloom: [0.25, 0.93], vig: "60,40,30,0.22" },
};

// ---------- 3D scene ----------
const Scene: React.FC<{ f: number }> = ({ f }) => {
  const { scene, camera } = useThree();
  const world = useMemo(() => {
    const set = buildKos();
    set.ember.visible = false;
    const board = buildBoard();
    const faces = [0, 1, 2].map((i) => { const m = flat(0.8, 0.8, boardTex(i), `ep10-papan-${i}`); m.position.set(BOARD_AT[0], BOARD_AT[1], BOARD_AT[2] + 0.03); return m; });
    const koper = buildKoper();
    const uang = buildUang();
    const amplop = buildEnvelope();
    const g = new THREE.Group();
    g.add(set.root, board.fixed, board.swing, ...faces, buildTable(), koper, uang, amplop, buildRoom());
    return { g, gateL: set.gateL, gateR: set.gateR, faces, koper, uang, amplop };
  }, []);
  const cast = useMemo(() => ({ apri: new Warga(APRI), endang: new Warga(BU_ENDANG), dina: new Warga({ ...DINA, prop: null }), isti: new Warga(ISTI), adit: new Warga(ADIT), reza: new Warga(REZA) }) as Record<Who, Warga>, []);
  const held = useMemo(() => {
    const uang = new THREE.Group(); uang.position.set(0, -0.34, 0.08);
    const wad = buildUang(); wad.scale.setScalar(1.25); wad.position.set(0, 0.02, 0.14); uang.add(wad);
    const kunci = mkKey();
    cast.apri.foreL.add(uang, kunci);
    const tas = mkBag(), buku = mkBook();
    cast.endang.foreL.add(tas, buku);
    return { uang, kunci, tas, buku };
  }, [cast]);
  const lights = useMemo(() => {
    const hemi = new THREE.HemisphereLight();
    const key = new THREE.DirectionalLight();
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    const c = key.shadow.camera as THREE.OrthographicCamera;
    c.left = -11; c.right = 11; c.top = 11; c.bottom = -11; c.near = 0.5; c.far = 44;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
    const rim = new THREE.DirectionalLight();
    const lamp = new THREE.PointLight("#ffd9a0", 0, 13, 2); lamp.position.set(3.1, 4.3, -0.5);
    const teras = new THREE.PointLight("#ffe2b0", 0, 8, 2); teras.position.set(0, 2.9, -3.3);
    const halo = new THREE.PointLight("#fff2c8", 0, 5, 2);                               // "yang ganteng itu": Reza glows
    const g = new THREE.Group(); g.add(hemi, key, key.target, rim, rim.target, lamp, teras, halo);
    return { g, hemi, key, rim, lamp, teras, halo };
  }, []);
  const fx = useMemo(() => ({
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.3, luminanceThreshold: 0.92, mipmapBlur: true }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
  }), []);

  const { s, d, k } = shotAt(f);
  const t = f / 30;
  const stage = s.cast(f, d, k);
  const pr: Props = s.props ? s.props(f, d, k) : {};

  // ---- look ----
  const L = LOOKS[s.look];
  if (!(scene.background instanceof THREE.Color)) scene.background = new THREE.Color();
  (scene.background as THREE.Color).set(L.bg);
  if (!(scene.fog instanceof THREE.Fog)) scene.fog = new THREE.Fog(L.bg, L.fog[0], L.fog[1]);
  const fog = scene.fog as THREE.Fog; fog.color.set(L.bg); fog.near = L.fog[0]; fog.far = L.fog[1];
  const c0: V3 = s.look === "kamar" ? ROOM : [0, 0, 0];
  lights.hemi.color.set(L.hemi[0]); lights.hemi.groundColor.set(L.hemi[1]); lights.hemi.intensity = L.hemi[2];
  lights.key.color.set(L.key[0]); lights.key.intensity = L.key[1];
  lights.key.position.set(c0[0] + L.key[2][0], L.key[2][1], c0[2] + L.key[2][2]);
  lights.key.target.position.set(...c0); lights.key.target.updateMatrixWorld();
  lights.rim.color.set(L.rim[0]); lights.rim.intensity = L.rim[1];
  lights.rim.position.set(c0[0] - 7, 6, c0[2] - 8);
  lights.rim.target.position.set(...c0); lights.rim.target.updateMatrixWorld();
  lights.lamp.intensity = L.lamp; lights.teras.intensity = L.teras;
  const rz = stage.reza;
  lights.halo.intensity = pr.glowReza && rz ? 2.2 : 0;
  if (rz) lights.halo.position.set(rz.pos[0] + 0.4, 2.3, rz.pos[2] + 1.6);
  fx.bloom.intensity = pr.glowReza ? 0.55 : L.bloom[0];
  (fx.bloom as unknown as { luminanceMaterial: { threshold: number } }).luminanceMaterial.threshold = pr.glowReza ? 0.84 : L.bloom[1];

  // ---- camera ----
  const b = s.b ?? s.a, e = ease(k);
  const pos = lerp3(s.a.pos, b.pos, e), look = lerp3(s.a.look, b.look, e);
  const [sx, sy] = shake(f);
  const wx = s.wob ? Math.sin(f * 0.13) * 0.03 + Math.sin(f * 0.29) * 0.012 : 0, wy = s.wob ? Math.cos(f * 0.11) * 0.025 : 0;
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(pos[0] + sx + wx, pos[1] + sy + wy, pos[2]);
  cam.fov = lerp(s.a.fov, b.fov, e);
  cam.updateProjectionMatrix();
  cam.lookAt(look[0] + sx * 0.5, look[1] + sy * 0.5, look[2]);

  // ---- props ----
  const bs = pr.board ?? boardAt(f);
  world.faces.forEach((m, i) => { m.visible = i === bs; m.scale.setScalar(i === bs && pr.boardPop !== undefined ? interpolate(f, [pr.boardPop, pr.boardPop + 5, pr.boardPop + 10], [1.16, 0.98, 1], CL) : 1); });
  world.koper.visible = !!pr.koper;
  if (pr.koper) { world.koper.position.set(...pr.koper.pos); world.koper.rotation.set(...(pr.koper.rot ?? [0, 0, 0])); }
  world.uang.visible = !!pr.uang;
  if (pr.uang) world.uang.position.set(...pr.uang);
  world.amplop.visible = !!pr.amplop;
  if (pr.amplop) { world.amplop.position.set(...pr.amplop.pos); world.amplop.rotation.set(...(pr.amplop.rot ?? [0, 0, 0])); }
  world.gateL.rotation.y = pr.gate ? 1.3 : 0;
  world.gateR.rotation.y = pr.gate ? -1.3 : 0;
  held.uang.visible = pr.apri === "uang";
  held.kunci.visible = pr.apri === "kunci";
  held.tas.visible = pr.endang === "tas";
  held.buku.visible = pr.endang === "buku";

  // ---- cast ----
  WHO.forEach((who, i) => {
    const w = cast[who];
    const a = stage[who];
    w.root.visible = !!a;
    if (!a) return;
    const base = a.walk !== undefined ? walkPose(a.walk, 1.1) : idlePose(t * 0.8, i * 1.7);
    const def: Pose = {};
    if (who === "apri") { def.armR = CUP; if (pr.apri) def.armL = HOLD; }
    if (who === "endang") { def.armR = REST; if (pr.endang) def.armL = HOLD; }
    if (who === "isti") def.armR = FILM;
    const kopi = who === "reza" && f < K.KUNCI;
    if (kopi) def.armR = KOPI;
    const pose: Pose = { ...base, ...def, ...a.pose, turn: a.turn ?? 0 };
    w.root.rotation.set(0, 0, 0);
    w.setPose(pose);
    w.root.position.set(...a.pos);
    w.handR.visible = !a.noProp && (who !== "reza" || kopi);
    w.setFace(a.expr, talking(who, f), a.blink ?? (a.expr === "terpesona" || a.expr === "ketawa" ? 0 : blinkAt(f, i)));   // the loud expressions ignore blinks (face.ts)
    if (who === "apri") { w.setTea(teaAt(f)); upright(held.uang, pose.armL); upright(held.kunci, pose.armL); }
    if (who === "endang") { upright(held.tas, pose.armL); upright(held.buku, pose.armL); }
    w.root.updateMatrixWorld(true);
  });

  return (
    <>
      <primitive object={lights.g} dispose={null} />
      <primitive object={world.g} dispose={null} />
      {WHO.map((who) => <primitive key={who} object={cast[who].root} dispose={null} />)}
      <EffectComposer multisampling={4}>
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
      </EffectComposer>
    </>
  );
};

// ---------- audio ----------
const sfx = (name: string) => staticFile(`sfx/kos/${name}.wav`);
const SFX: [number, string, number][] = [
  [0, "thud", 0.45], [8, "tetot", 0.28], [K.APRI2, "whoosh", 0.2], [K.APRI2 + 14, "srooot", 0.4], [K.NOLAK, "pop", 0.25], [K.KATANYA, "womp", 0.3],
  [K.SIAPA, "whoosh", 0.25], [K.RAHASIA + 4, "ding", 0.3], [K.PASAR + 6, "mobil", 0.3], [K.INGET, "whoosh", 0.2], [K.PERNAH, "scratch", 0.3], [K.GANTENG + 2, "chime", 0.4],
  [K.SEMALAM, "whoosh", 0.2], [K.SEMALAM + 30, "pop", 0.3], [K.NUNJUK + 8, "dug", 0.35], [K.REZA7, "chime", 0.35], [K.BARENG, "whoosh", 0.2], [K.AMBIL + 6, "thud", 0.4],
  [K.BERES, "whoosh", 0.25], [K.BERES + 30, "thud", 0.3], [K.KOPER + 20, "creak", 0.3], [K.KOPER + 50, "thud", 0.4],
  [K.ADIT9, "whoosh", 0.3], [K.SEBAR, "pop", 0.3], [K.LIVE, "notif", 0.45], [K.LIVE + 12, "pop", 0.22], [K.LIVE + 24, "pop", 0.22], [K.LIMA, "whoosh", 0.25],
  [K.REZA11 + 6, "creak", 0.3], [K.EH, "boing", 0.28], [K.KUNCI, "whoosh", 0.2], [K.NIH + 2, "ding", 0.3], [K.LHO, "dug", 0.35], [K.NYANGKAL, "notif", 0.35], [K.CUKUP, "thud", 0.35],
  [K.DOANG + 6, "whoosh", 0.25], [K.NGEREBUT, "dug", 0.4],
  [K.PULANG + 4, "creak", 0.3], [K.PULANG + 30, "scratch", 0.35], [K.KOPER16, "boing", 0.28], [K.IYA + 10, "whoosh", 0.25], [K.BACA + 8, "thud", 0.45],
  [K.KUITANSI, "whoosh", 0.25], [K.DARI, "pop", 0.3], [K.BERAPA, "pop", 0.3], [K.BUAT, "pop", 0.3], [K.KETIGA + 6, "thud", 0.45], [K.KETIGA + 8, "ding", 0.3], [K.TANYA + 4, "womp", 0.3],
  [K.BISA + 34, "scratch", 0.4], [K.STEMPEL + 12, "thud", 0.6], [K.STEMPEL + 14, "kaching", 0.35],
  [K.NOLEH, "whoosh", 0.3], [K.GANTI, "ding", 0.45], [K.RALAT, "whoosh", 0.3],
  [K.CENTONG + 4, "whoosh", 0.25], [W("l24", "Minta") - 2, "dug", 0.3], [W("l24", "Sekarang") - 2, "dug", 0.35], [K.TAPI, "pop", 0.2],
  [K.DINA28 + 6, "chime", 0.3], [K.BEKU, "scratch", 0.4], [K.BEKU + 14, "splash", 0.35], [K.SELAMA, "boing", 0.3],
  [K.NIH30 + 8, "kaching", 0.35], [K.MANA + 10, "pop", 0.3], [K.IBU + 12, "creak", 0.3], [W("l32", "seribu") - 2, "kaching", 0.35],
  [K.TULIS + 6, "scratch", 0.2], [K.NUNGGAK, "whoosh", 0.2], [K.KALI, "whoosh", 0.25], [K.KALI + 16, "thud", 0.4], [K.KALI + 18, "ding", 0.35],
  [K.END, "sting", 0.4], [K.END + 10, "pop", 0.35], [K.END + 24, "ding", 0.4],
];
/** birds by day, crickets last night */
const BEDS = (() => {
  const out: { from: number; to: number; name: string }[] = [];
  SHOTS.forEach((sh, i) => {
    const to = i + 1 < SHOTS.length ? SHOTS[i + 1].from : K.END;
    const name = sh.look === "malam" ? "jangkrik" : sh.look === "kamar" ? "" : "burung";
    const last = out[out.length - 1];
    if (last && last.name === name) last.to = to; else out.push({ from: sh.from, to, name });
  });
  return out.filter((b) => b.name);
})();
// Music follows the act (user note after Ep 8). Kept low under the voices so a trending sound can be laid over the upload.
//   turned away: tension · what he remembers: sneaky pizzicato · packing: sad keys · the kos gathers: the cheerful loop, quietly ·
//   his accusation: tension · the receipt: silence · LUNAS: the win loop · the apology: sad keys · "sepupu" onward: warm pad, then cheerful
const MUSIC: [number, number, string, number][] = [
  [0, K.INGET, "tegang", 0.18],
  [K.INGET, K.BERES, "misteri", 0.28],
  [K.BERES, K.ADIT9, "sedih", 0.2],
  [K.ADIT9, K.REZA11, "bgm", 0.1],
  [K.KUNCI, K.PULANG, "tegang", 0.2],
  [K.STEMPEL + 12, K.KAKU, "menang", 0.14],
  [K.KAKU, K.CUMA, "sedih", 0.18],
  [K.CUMA, K.NIH30, "love", 0.2],
  [K.NIH30, K.END, "bgm", 0.1],
];

export const KosEp10: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { s } = shotAt(frame);
  const L = LOOKS[s.look];
  const vol = (base: number, len: number, fadeIn = 15, fadeOut = 15) => (fr: number) => base * interpolate(fr, [0, fadeIn, len - fadeOut, len], [0, 1, 1, 0], CL);
  const in3d = frame < K.END;
  return (
    <AbsoluteFill style={{ background: "#10152f" }}>
      <AbsoluteFill style={{ filter: s.bw ? "grayscale(1) contrast(1.08) brightness(1.04)" : undefined }}>
        <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 38, near: 0.1, far: 220 }}>
          <Scene f={frame} />
        </ThreeCanvas>
      </AbsoluteFill>
      {in3d && L.vig && <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 60% at 50% 48%, rgba(${L.vig.replace(/,[^,]+$/, "")},0) 55%, rgba(${L.vig}) 100%)` }} />}
      {in3d && s.bw && <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 58% at 50% 48%, rgba(255,255,255,0) 50%, rgba(255,255,255,0.55) 100%)" }} />}
      <Overlays f={frame} />

      {voice.lines.filter((l) => l.file).map((l) => (
        <Sequence key={l.id} from={l.start} durationInFrames={l.end - l.start + 20}>
          <Audio src={staticFile(l.file!)} volume={1} />
        </Sequence>
      ))}
      {SFX.map(([at, name, v], i) => (
        <Sequence key={i} from={Math.max(0, at)} durationInFrames={90}>
          <Audio src={sfx(name)} volume={v} />
        </Sequence>
      ))}
      {BEDS.map((b) => (
        <Sequence key={b.from} from={b.from} durationInFrames={b.to - b.from}>
          <Audio src={sfx(b.name)} loop volume={vol(b.name === "burung" ? 0.2 : 0.24, b.to - b.from, 8, 8)} />
        </Sequence>
      ))}
      {MUSIC.map(([from, to, name, v]) => (
        <Sequence key={from} from={from} durationInFrames={to - from}>
          <Audio src={sfx(name)} loop volume={vol(v, to - from)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
