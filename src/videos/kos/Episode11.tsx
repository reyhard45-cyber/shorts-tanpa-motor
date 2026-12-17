// "Kos Bu Endang" Ep 11 "Lowongan dari Bandung" (pola cerita tuduhan, final Season 1): Dina is accepted for a job in
// Bandung within ten minutes, on condition that she transfers Rp1.500.000 before nine tonight. Apri is the only one who
// says don't, and the whole kos decides he just can't bear to be left. He finds three things wrong with the ad, phones
// the real cafe from a number he looked up himself, and the kedai ends up on the kos terrace. Told by Apri in voice-over
// ("narasi" lines: his mouth stays shut). Frame 0 has to explain itself with the sound off.
// Timing: Episode11Time.ts. Props: Episode11Set.ts (+ Episode9Set, Episode10Set). 2D layers: Episode11UI.tsx.
// Voices: tools/voice_kos_ep11.py.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { ADIT, APRI, BU_ENDANG, DINA, ISTI, REZA, WARGA_GANG } from "../warga/cast";
import { Expr } from "../warga/face";
import { ArmPose, Pose, Warga, blinkAt, idlePose, walkPose } from "../warga/rig";
import { buildKos } from "./set";
import { buildBoard } from "./EpisodeV3";
import { CL, E, K, S, TOTAL, V3, W, bump, ease, lerp, lerp3, mixArm, pulse, seg, talking, voice } from "./Episode11Time";
import { flat, mkPhone, mkPiggy, upright } from "./Episode9Set";
import { ROOM, boardTex, buildKoper, buildRoom, buildTable } from "./Episode10Set";
import { buildGelas, buildKedai, buildMesin, mkRantang } from "./Episode11Set";
import { Overlays } from "./Episode11UI";

export const KOS_EP11_FRAMES = TOTAL;

type Who = "apri" | "dina" | "endang" | "isti" | "adit" | "reza" | "x1" | "x2";
const WHO: Who[] = ["apri", "dina", "endang", "isti", "adit", "reza", "x1", "x2"];

// ---------- places (the kos courtyard) ----------
const A2: V3 = [-0.75, 0, -1.2];
const E2: V3 = [0.75, 0, -1.2];
const AG: V3 = [0, 0, 0.5];                // the whole kos in one tall frame: the accused in front, the rest behind
const IG: V3 = [-1.7, 0, -1.8];
const EG: V3 = [1.7, 0, -1.8];
const KG: V3 = [-1.4, 0, 2.3];
const DG: V3 = [1.2, 0, 2.2];
const BOARD_AT: V3 = [2.6, 2.76, -2.25];
const GATE: V3 = [5.9, 0, 2.55];
const KOPER_AT: V3 = [-1.85, 0, -0.75];    // Dina's suitcase, beside her
const DOOR: V3 = [-1.55, 0, -3.75];        // her door
const TD: V3 = [0, 0, -2.6];               // on the terrace tonight: Dina in the middle, thumb over the button
const TE: V3 = [1.5, 0, -2.9];
const TI: V3 = [-1.5, 0, -2.9];
const TK: V3 = [-1.9, 0, -1.0];
const TA: V3 = [-0.75, 0, -1.9];           // Apri and Dina, once he has run in
const TB: V3 = [0.75, 0, -1.9];
const KEDAI: V3 = [-0.9, 0, -1.6];         // a week later
const KD: V3 = [-1.15, 0, -2.35];          // Dina behind the stall, and her first customer at the end of the table
const KA: V3 = [0.55, 0, -2.0];

// ---------- arms ----------
const CUP: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.4 };
const SIP: ArmPose = { swing: 0.95, raise: 0.05, bend: 1.9 };
const HIDE: ArmPose = { swing: 1.15, raise: 0.0, bend: 2.1 };       // the glass held up in front of his face
const PHONE: ArmPose = { swing: 0.75, raise: 0, bend: 1.45 };
const NEAR: ArmPose = { swing: 1.0, raise: 0.02, bend: 1.95 };
const SHOW: ArmPose = { swing: 1.05, raise: 0.12, bend: 0.7 };
const UP: ArmPose = { swing: 0.3, raise: 2.2, bend: 0.6 };
const REST: ArmPose = { swing: 0.25, raise: 0.08, bend: 0.55 };
const POINT: ArmPose = { swing: 1.42, raise: 0.05, bend: 0.12 };
const HUG: ArmPose = { swing: 0.7, raise: -0.05, bend: 1.75 };
const FILM: ArmPose = { swing: 0.95, raise: 0.1, bend: 1.25 };
const HOLD: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.3 };
const GIVE: ArmPose = { swing: 1.0, raise: 0.2, bend: 0.5 };
const DOWN: ArmPose = { swing: 0.1, raise: 0.05, bend: 0.2 };
const SIDE: ArmPose = { swing: 0.1, raise: 1.35, bend: 0.1 };
const PIG_L: ArmPose = { swing: 0.75, raise: 0, bend: 1.25 };
const PIG_R: ArmPose = { swing: 0.7, raise: -0.05, bend: 1.3 };
const SCRATCH: ArmPose = { swing: 0.5, raise: 2.0, bend: 2.0 };     // a hand at the back of his head
const wag = (t: number): ArmPose => ({ swing: 0.9, raise: 0.2, bend: 1.2 + Math.sin(t * 9) * 0.2 });

// ---------- shots ----------
type Act = { pos: V3; turn?: number; expr: Expr; pose?: Pose; walk?: number; blink?: number; noProp?: boolean };
type Stage = Partial<Record<Who, Act>>;
/** dina / apri: what is in their left hand. koper: Dina's suitcase. gelas: the glass that changes hands at the end. */
type Props = { dina?: "hp" | "celengan"; apri?: "hp"; rantang?: boolean; koper?: { pos: V3; rot?: V3 }; mesin?: V3; gelas?: V3; gate?: boolean; kedai?: boolean; glow?: V3; door?: number };
type Cam = { pos: V3; look: V3; fov: number };
type LookName = "sore" | "pagi" | "malam" | "gelap";
type Shot = { from: number; look: LookName; a: Cam; b?: Cam; wob?: boolean; cast: (f: number, d: number, k: number) => Stage; props?: (f: number, d: number, k: number) => Props };

const around = (target: V3, ang: number, dist: number, y: number, lookY: number, fov: number): Cam => ({
  pos: [target[0] + Math.sin(ang) * dist, y, target[2] + Math.cos(ang) * dist], look: [target[0], lookY, target[2]], fov,
});
const push = (c: Cam, k = 0.955): Cam => ({ ...c, pos: lerp3(c.look, c.pos, k) });
/** close-up of someone standing at `p`. `up` lowers the face in the frame (room for a caption), `h` is for tall or short people */
const cu = (p: V3, ang: number, d = 5.3, up = 0, h = 0): Cam => around(p, ang, d, p[1] + 1.7 + up + h, p[1] + 1.55 + up + h, 30);
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2];
const two = (a: V3, b: V3, d = 9.4): Cam => around(mid(a, b), 0, d, 1.7, 1.3, 32);

// the opening frame, top to bottom: the two hook lines, her phone ("DITERIMA"), two faces, the suitcase
const HOOK = around([-0.35, 0, -1.1], 0, 10.2, 1.8, 1.4, 32);
const TWO = two(A2, E2);
const GROUP: Cam = { pos: [0, 3.3, 11.0], look: [0, 1.15, -0.4], fov: 40 };
const GATE_CAM: Cam = { pos: [10.6, 1.45, 2.9], look: [5.6, 1.2, 2.55], fov: 32 };
const GATE_IN = around([4.7, 0, 2.5], -1.0, 7.8, 1.75, 1.35, 32);
const DOOR_CAM = around([-1.2, 0, -2.6], 0.1, 9.6, 1.9, 1.35, 32);
const TERAS_CAM = around([0, 0, -2.3], 0, 12.6, 2.2, 1.25, 36);
const TERAS_TWO = two(TA, TB);
const ROOM_CAM: Cam = { pos: [ROOM[0] + 0.3, 2.3, 7.6], look: [ROOM[0] + 0.3, 1.0, 0], fov: 34 };
const KEDAI_FAR: Cam = { pos: [0.1, 2.5, 11.0], look: [0.0, 1.7, -1.8], fov: 36 };
const KEDAI_MID = around([-0.3, 0, -2.0], 0.06, 10.0, 2.0, 1.55, 32);
const KEDAI2 = around([-0.3, 0, -2.15], 0, 9.0, 1.7, 1.3, 32);
const EMPTY: Cam = { pos: [0.4, 2.2, 8.6], look: [0.2, 1.4, -3.2], fov: 34 };

const P = (pos: V3, turn: number, expr: Expr, pose: Pose = {}, extra: Partial<Act> = {}): Act => ({ pos, turn, expr, pose, ...extra });
const koperUp = { pos: KOPER_AT, rot: [0, 0.3, 0] as V3 };
const aditGate = (expr: Expr) => (f: number, d: number): Stage => {
  const pos = lerp3([3.3, 0, 2.3], GATE, ease(seg(d, 0, 16)));
  const hop = d > 14 ? Math.abs(Math.sin(d * 0.3)) * 0.1 : 0;
  return { adit: P([pos[0], hop, pos[2]], Math.PI / 2, expr, d < 16 ? {} : { armL: { swing: 1.2, raise: 0.25, bend: 1.9 }, armR: { swing: 0.5, raise: 1.7, bend: 0.3 }, leanFwd: 0.12 }, d < 16 ? { walk: d / 6 } : {}) };
};
/** tonight on the terrace: everyone has come to see her off */
const teras = (dina: Expr, f: number, more: Stage = {}): Stage => ({
  dina: P(TD, 0, dina, { armL: NEAR, headNod: 0.2 }),
  endang: P(TE, -0.45, "senyum", { headTurn: -0.2 }),
  isti: P(TI, 0.45, "senyum", { headTurn: 0.2 }),
  adit: P(TK, 0.9, "senyum", { headTurn: -0.4, bob: Math.abs(Math.sin(f / 30 * 4)) * 0.03 }),
  ...more,
});

const SHOTS: Shot[] = [
  // ===== Babak 1: the accusation =====
  // the hook: readable with the sound off
  { from: 0, look: "sore", a: HOOK, b: push(HOOK, 0.97),
    cast: () => ({
      dina: P([-1.0, 0, -1.2], 0.55, "sedih", { armL: SHOW, headTurn: 0.2 }, { blink: 0 }),
      apri: P([0.75, 0, -1.2], -0.6, "sedih", { headTurn: -0.2, headNod: 0.1 }, { blink: 0 }),
    }), props: () => ({ dina: "hp", koper: { pos: [-0.12, 0, -0.45], rot: [0, 0.2, 0] } }) },
  { from: K.APRI2, look: "sore", a: cu([0.75, 0, -1.2], -0.12, 5.4, 0.25), b: cu([0.75, 0, -1.2], -0.12, 5.15, 0.25),
    cast: () => ({ apri: P([0.75, 0, -1.2], -0.1, "sedih", { headNod: 0.12 }) }) },
  { from: K.GAJI, look: "sore", a: cu([-1.0, 0, -1.2], 0.12, 5.4, 0.25), b: cu([-1.0, 0, -1.2], 0.12, 5.15, 0.25),
    cast: () => ({ dina: P([-1.0, 0, -1.2], 0.1, "duit", { armL: NEAR }) }), props: () => ({ dina: "hp" }) },
  { from: K.CUMA, look: "sore", a: TWO, b: push(TWO, 0.965),
    cast: (f, d) => ({ dina: P(A2, 0.6, "kesal", { armL: HOLD, headTurn: 0.25 }), apri: P(E2, -0.6, "panik", { armL: mixArm(DOWN, { swing: 1.1, raise: 0.3, bend: 0.6 }, ease(seg(d, 2, 18))), headTurn: -0.25 }) }),
    props: () => ({ dina: "hp" }) },
  { from: K.JAHAT, look: "sore", wob: true, a: GROUP, b: push(GROUP, 0.965),
    cast: (f) => ({
      apri: P(AG, 0, "sedih", { headNod: 0.2 }),
      isti: P(IG, 0.4, "kesal", { headTurn: 0.25 }),
      endang: P(EG, -0.45, "kesal", { armR: POINT, headTurn: -0.2, leanFwd: 0.06 }),
      adit: P(KG, 0.9, "licik", { headTurn: -0.5, armL: SIDE, bob: Math.abs(Math.sin(f / 30 * 4)) * 0.03 }),
      dina: P(DG, -1.05, "sedih", { armL: HOLD, headTurn: -0.15 }),
    }), props: () => ({ dina: "hp" }) },
  { from: K.ENDANG3, look: "sore", a: cu(EG, -0.3, 5.4, 0.1), b: cu(EG, -0.3, 5.15, 0.1),
    cast: (f, d) => ({ endang: P(EG, -0.4, d < 40 ? "kesal" : "ngamuk", { armR: { swing: 1.35, raise: 0.1, bend: 0.2 + Math.sin(f * 0.3) * 0.05 }, headTurn: -0.1, leanFwd: 0.06 }) }) },
  { from: K.ADIT4, look: "sore", a: GATE_CAM, cast: aditGate("ngakak"), props: () => ({ gate: true }) },
  { from: K.MUKA, look: "sore", a: cu(AG, 0.1, 5.4, 0.15), b: cu(AG, 0.1, 5.1, 0.15),
    cast: (f, d) => ({ apri: P(AG, 0.1, "malu", { armR: mixArm(CUP, HIDE, ease(seg(d, 2, 18))), headNod: 0.14 }) }) },
  { from: K.BUKAN, look: "sore", a: cu(AG, 0.1, 5.3, 0.15), b: cu(AG, 0.1, 4.95, 0.15),
    cast: (f, d) => ({ apri: P(AG, 0.1, "sedih", { armR: mixArm(HIDE, CUP, ease(seg(d, 0, 16))), headNod: 0.04 }) }) },

  // ===== Babak 2: what it costs =====
  // (K.GRUP .. K.NGELAMAR: the group chat, full screen)
  { from: K.NGELAMAR, look: "pagi", a: cu(A2, 0.12, 5.4, 0.2), b: cu(A2, 0.12, 5.15, 0.2),
    cast: () => ({ dina: P(A2, 0.1, "senyum", { armL: NEAR, headNod: 0.2 }) }), props: () => ({ dina: "hp" }) },
  // (K.DITERIMA .. K.SEJUTA: the chat, full screen)
  { from: K.SEJUTA, look: "pagi", a: cu(A2, 0.12, 5.4, 0.2), b: cu(A2, 0.12, 5.2, 0.2),
    cast: () => ({ dina: P(A2, 0.1, "kaget", { armL: NEAR, headNod: 0.16 }) }), props: () => ({ dina: "hp" }) },
  // (K.PALING .. K.CELENG: the deadline, full screen)
  { from: K.CELENG, look: "pagi", a: two(A2, E2, 9.0), b: push(two(A2, E2, 9.0), 0.96),
    cast: (f) => ({ dina: P(A2, 0.4, "sedih", { headNod: 0.24 }), apri: P(E2, -0.5, "panik", { headTurn: -0.25 }) }), props: () => ({ dina: "celengan" }) },
  { from: K.NANYA, look: "pagi", a: TWO, b: push(TWO, 0.965),
    cast: (f, d) => ({ apri: P(A2, 0.6, "panik", { armL: mixArm(DOWN, UP, ease(seg(d, 2, 16))), headTurn: 0.25 }), endang: P(E2, -0.6, "malas", { headTurn: -0.25 }) }) },
  { from: K.KERJA, look: "pagi", a: cu(A2, 0.25, 5.3, 0.15), b: cu(A2, 0.25, 5.05, 0.15),
    cast: () => ({ apri: P(A2, 0.4, "sinis", { headTilt: 0.08 }) }) },
  { from: K.KATA, look: "pagi", a: cu(E2, -0.14, 5.5, 0.1), b: cu(E2, -0.14, 5.2, 0.1),
    cast: (f) => ({ endang: P(E2, -0.2, "malas", { armR: wag(f / 30), headTilt: 0.06 }) }) },
  { from: K.PADAHAL, look: "pagi", a: cu(E2, -0.14, 5.2, 0.1), b: cu(E2, -0.14, 4.9, 0.1),
    cast: (f, d) => ({ endang: P(E2, -0.2, d < 34 ? "senyum" : "cengo", { armR: REST }) }) },
  { from: K.ABIS, look: "malam", a: DOOR_CAM, b: push(DOOR_CAM, 0.965),
    cast: (f, d) => ({
      dina: P([lerp(-0.6, DOOR[0], ease(seg(d, 0, 60))), 0, lerp(-1.6, DOOR[2] + 0.45, ease(seg(d, 0, 60)))], Math.PI + 0.35, "sedih", {}, { walk: d / 9 }),
      apri: P([0.9, 0, -1.3], -0.7, "sedih", { headTurn: -0.2, armL: mixArm(DOWN, GIVE, pulse(d, 6, 40, 12)) }),
    }),
    props: (f, d) => ({ koper: { pos: [lerp(-1.1, DOOR[0] - 0.55, ease(seg(d, 0, 60))), 0, lerp(-1.5, DOOR[2] + 0.5, ease(seg(d, 0, 60)))], rot: [0, 0.6, 0] }, door: 1 - ease(seg(d, 56, 74)) }) },
  { from: K.BESOK, look: "malam", a: cu([0.9, 0, -1.3], -0.2, 5.6, 0.2), b: cu([0.9, 0, -1.3], -0.2, 5.25, 0.2),
    cast: () => ({ apri: P([0.9, 0, -1.3], -0.3, "mewek", { headNod: 0.16 }) }) },

  // ===== Babak 3: he looks again, slowly =====
  { from: K.KAMAR, look: "gelap", a: ROOM_CAM, b: push(ROOM_CAM, 0.955),
    cast: () => ({ apri: P([ROOM[0] + 0.2, 0, 0.4], 0.2, "malas", { armL: NEAR, headNod: 0.24, leanFwd: 0.1 }, { noProp: true }) }),
    props: () => ({ apri: "hp", glow: [ROOM[0] + 0.35, 1.5, 1.2] }) },
  { from: K.BUKA, look: "gelap", a: cu([ROOM[0] + 0.2, 0, 0.4], 0.25, 4.8, 0.05), b: cu([ROOM[0] + 0.2, 0, 0.4], 0.25, 4.4, 0.05),
    cast: () => ({ apri: P([ROOM[0] + 0.2, 0, 0.4], 0.2, "malas", { armL: NEAR, headNod: 0.2, leanFwd: 0.1 }, { noProp: true }) }),
    props: () => ({ apri: "hp", glow: [ROOM[0] + 0.35, 1.5, 1.2] }) },
  // (K.SATU .. K.TERAS: the ad, the chat and the map, full screen)

  // ===== Babak 4: the proof =====
  { from: K.TERAS, look: "malam", a: TERAS_CAM, b: push(TERAS_CAM, 0.97),
    cast: (f) => teras("senyum", f), props: () => ({ dina: "hp", rantang: true, koper: { pos: [0.85, 0, -2.2], rot: [0, -0.3, 0] } }) },
  { from: K.TAHAN, look: "malam", a: TERAS_CAM, b: push(TERAS_CAM, 0.97),
    cast: (f, d) => {
      const u = ease(seg(d, 0, 30));
      return teras("kaget", f, {
        dina: P(TD, 0, "kaget", { armL: NEAR, headTurn: -0.4 * u }),
        adit: P(TK, 0.9, "kaget", { headTurn: -0.4 }),
        apri: P([lerp(4.6, 1.9, u), 0, lerp(1.6, -0.9, u)], -1.0, "panik", { armL: UP }, u < 1 ? { walk: d / 5, noProp: true } : { noProp: true }),
      });
    }, props: () => ({ dina: "hp", apri: "hp", rantang: true, koper: { pos: [0.85, 0, -2.2], rot: [0, -0.3, 0] } }) },
  // (K.PANGGIL .. K.MBAK: the call screen)
  { from: K.MBAK, look: "malam", a: TERAS_TWO, b: push(TERAS_TWO, 0.965),
    cast: (f, d) => ({ dina: P(TA, 0.6, "kaget", { armL: HOLD, headTurn: 0.25 }), apri: P(TB, -0.6, "netral", { armL: mixArm(PHONE, SHOW, ease(seg(d, 4, 22))), headTurn: -0.25 }, { noProp: true }) }),
    props: () => ({ dina: "hp", apri: "hp" }) },
  { from: K.JAWAB, look: "malam", a: TERAS_CAM, b: push(TERAS_CAM, 0.94),
    cast: (f) => ({
      dina: P(TA, 0.6, "kaget", { armL: HOLD, headTurn: 0.25 }), apri: P(TB, -0.6, "netral", { armL: SHOW, headTurn: -0.25 }, { noProp: true }),
      endang: P([2.2, 0, -2.9], -0.7, "kaget", { headTurn: -0.2, leanFwd: 0.1 }), isti: P([-2.2, 0, -2.9], 0.7, "kaget", { headTurn: 0.2, leanFwd: 0.1 }),
      adit: P([-1.9, 0, -0.6], 1.1, "kaget", { headTurn: -0.4 }),
    }), props: () => ({ dina: "hp", apri: "hp", rantang: true }) },
  // (K.NGGAK .. K.PENIPUAN: the call screen)
  { from: K.PENIPUAN, look: "malam", a: cu(TA, 0.2, 5.4, 0.15), b: cu(TA, 0.2, 5.0, 0.15),
    cast: () => ({ dina: P(TA, 0.3, "kosong", { armL: HOLD }, { blink: 0 }) }), props: () => ({ dina: "hp" }) },
  { from: K.HENING, look: "malam", a: TERAS_CAM, b: push(TERAS_CAM, 0.97),
    cast: () => ({
      dina: P(TA, 0.6, "kosong", { armL: HOLD, headNod: 0.2 }), apri: P(TB, -0.6, "netral", { armL: PHONE, headTurn: -0.25 }, { noProp: true }),
      endang: P([2.2, 0, -2.9], -0.7, "cengo", { headTurn: -0.2 }), isti: P([-2.2, 0, -2.9], 0.7, "kosong", { headTurn: 0.2, armR: DOWN }),
      adit: P([-1.9, 0, -0.6], 1.1, "melotot", { headTurn: -0.4 }),
    }), props: () => ({ dina: "hp", apri: "hp", rantang: true }) },
  // (K.CHAT21 .. K.KASIH: "1 menit lagi", full screen)
  { from: K.KASIH, look: "malam", a: cu(TA, 0.2, 5.4, 0.15), b: cu(TA, 0.2, 5.1, 0.15),
    cast: () => ({ dina: P(TA, 0.3, "kesal", { armL: NEAR, headNod: 0.16 }) }), props: () => ({ dina: "hp" }) },
  // (K.BLOKIR .. K.ISTI23: the chat, blocked)
  { from: K.ISTI23, look: "malam", a: cu([-2.2, 0, -2.9], 0.3, 5.4, 0.12), b: cu([-2.2, 0, -2.9], 0.3, 5.1, 0.12),
    cast: (f) => ({ isti: P([-2.2, 0, -2.9], 0.4, f < K.NGAKU ? "kosong" : "mewek", { armR: mixArm(FILM, DOWN, ease(seg(f, K.ISTI23 + 4, K.ISTI23 + 30))), headNod: 0.2 }) }) },
  { from: K.RALAT, look: "malam", a: GATE_CAM, cast: aditGate("ngakak"), props: () => ({ gate: true }) },

  // ===== Babak 5: the answer =====
  { from: K.MAAF, look: "malam", a: TERAS_TWO, b: push(TERAS_TWO, 0.965),
    cast: (f, d) => ({ dina: P([lerp(-1.6, TA[0], ease(seg(d, 0, 28))), 0, TA[2]], 0.6, "sedih", { headTurn: 0.25, headNod: 0.12 }, d < 28 ? { walk: d / 8 } : {}), apri: P(TB, -0.6, "netral", { headTurn: -0.25 }) }) },
  { from: K.BUKAN25, look: "malam", a: cu(TA, 0.2, 5.4, 0.12), b: cu(TA, 0.2, 5.15, 0.12),
    cast: () => ({ dina: P(TA, 0.4, "sedih", { headTilt: 0.06 }) }) },
  { from: K.KETIPU, look: "malam", a: TERAS_TWO, b: push(TERAS_TWO, 0.965),
    cast: () => ({ dina: P(TA, 0.6, "senyum", { headTurn: 0.25 }), apri: P(TB, -0.6, "senyum", { headTurn: -0.25 }) }) },
  { from: K.SAMA, look: "malam", a: cu(TB, -0.2, 5.4, 0.15), b: cu(TB, -0.2, 5.1, 0.15),
    cast: (f, d) => ({ apri: P(TB, -0.3, "malu", { armL: mixArm(DOWN, SCRATCH, ease(seg(d, 6, 24))), headTurn: 0.3 * ease(seg(d, 10, 30)), headNod: 0.1 }) }) },
  { from: K.SUKA, look: "malam", a: GATE_IN, b: push(GATE_IN, 0.97),
    cast: (f, d) => ({ adit: P([5.0, 0, 2.5], lerp(Math.PI / 2, -Math.PI / 2 + 0.5, ease(seg(d, 0, 12))), "ngakak", { armL: { swing: 1.2, raise: 0.25, bend: 1.9 }, armR: mixArm(DOWN, SIDE, ease(seg(d, 6, 18))), bob: Math.abs(Math.sin(d * 0.3)) * 0.08 }) }), props: () => ({ gate: true }) },
  { from: K.NOLEH, look: "malam", a: cu(TB, -0.2, 5.4, 0.15), b: cu(TB, -0.2, 5.2, 0.15),
    cast: () => ({ apri: P(TB, -0.3, "melotot", {}, { blink: 0 }) }) },
  { from: K.TAHU, look: "malam", a: cu(TA, 0.2, 5.4, 0.12), b: cu(TA, 0.2, 5.1, 0.12),
    cast: () => ({ dina: P(TA, 0.4, "senyum", { headTilt: 0.08 }) }) },
  { from: K.LUBER, look: "malam", a: cu(TB, -0.2, 5.6, 0.15), b: cu(TB, -0.2, 5.1, 0.15),
    cast: (f, d) => ({ apri: P(TB, -0.3, d < 20 ? "kosong" : "malu", {}, { blink: 0 }) }) },
  { from: K.TERAS29, look: "malam", a: two([-0.2, 0, -1.6], [1.4, 0, -1.6], 9.2), b: push(two([-0.2, 0, -1.6], [1.4, 0, -1.6], 9.2), 0.965),
    cast: (f, d) => ({ dina: P([-0.2, 0, -1.6], 0.5, "kaget", { headTurn: 0.25 }), endang: P([1.4, 0, -1.6], -0.5, "senyum", { armR: mixArm(REST, { swing: 1.2, raise: 0.9, bend: 0.2 }, ease(seg(d, 4, 20))), headTurn: -0.2 }) }) },
  { from: K.SEWA, look: "malam", a: EMPTY, b: push(EMPTY, 0.96), cast: () => ({}) },
  { from: K.REZA30, look: "malam", a: cu([4.5, 0, 2.5], -0.7, 6.2, 0.1, 0.2), b: cu([4.5, 0, 2.5], -0.7, 5.9, 0.1, 0.2),
    cast: (f, d) => ({ reza: P([lerp(5.6, 4.5, ease(seg(d, 0, 22))), 0, 2.5], -0.7, "ngakak", { armL: HUG, armR: HUG }, d < 22 ? { walk: d / 7, noProp: true } : { noProp: true }) }),
    props: (f, d) => ({ gate: true, mesin: [lerp(5.6, 4.5, ease(seg(d, 0, 22))) - 0.28, 0.78, 2.5 + 0.38] }) },
  // a week later
  { from: K.MINGGU, look: "pagi", a: KEDAI_FAR, b: push(KEDAI_FAR, 0.965),
    cast: (f) => ({ dina: P(KD, 0.2, "senyum", { armL: { swing: 0.7, raise: 0, bend: 1.2 + Math.sin(f * 0.2) * 0.15 }, armR: { swing: 0.7, raise: 0, bend: 1.2 - Math.sin(f * 0.2) * 0.15 } }), x1: P([2.0, 0, -1.7], -1.2, "senyum"), x2: P([3.2, 0, -1.5], -1.2, "senyum") }),
    props: () => ({ kedai: true }) },
  { from: K.KEDAI31, look: "pagi", a: KEDAI_MID, b: push(KEDAI_MID, 0.965),
    cast: (f) => ({ dina: P(KD, 0.2, "ngakak", {}), x1: P([2.0, 0, -1.7], -1.2, "senyum"), x2: P([3.2, 0, -1.5], -1.2, "senyum") }), props: () => ({ kedai: true }) },
  { from: K.PERTAMA, look: "pagi", a: KEDAI2, b: push(KEDAI2, 0.965),
    cast: (f, d) => ({ dina: P(KD, 0.75, "senyum", { headTurn: 0.2 }), apri: P([lerp(KA[0] + 1.4, KA[0], ease(seg(d, 0, 20))), 0, KA[2]], -0.85, "terpesona", { headTurn: -0.2 }, d < 20 ? { walk: d / 7 } : {}) }), props: () => ({ kedai: true }) },
  { from: K.SEPULUH, look: "pagi", a: cu(KD, 0.4, 5.4, 0.1), b: cu(KD, 0.4, 5.15, 0.1),
    cast: (f, d) => ({ dina: P(KD, 0.6, "licik", { armL: mixArm(GIVE, HOLD, ease(seg(d, 14, 30))), headTilt: 0.07 }) }),
    props: (f, d) => ({ kedai: true, gelas: lerp3([KD[0] + 0.75, 1.28, KD[2] + 0.55], [KD[0] + 0.5, 1.28, KD[2] + 0.4], ease(seg(d, 14, 30))) }) },
  // (K.BAYAR33 .. K.BENER: the pay screen)
  { from: K.BENER, look: "pagi", a: cu(KA, -0.4, 5.3, 0.12), b: cu(KA, -0.4, 5.1, 0.12),
    cast: () => ({ apri: P(KA, -0.6, "senyum", { armL: NEAR, headNod: 0.14 }, { noProp: true }) }), props: () => ({ kedai: true, apri: "hp" }) },
  { from: K.TING, look: "pagi", a: KEDAI2, b: push(KEDAI2, 0.965),
    cast: (f, d) => ({ dina: P(KD, 0.75, d < 24 ? "netral" : "senyum", { headTurn: 0.2, armL: mixArm(HOLD, GIVE, ease(seg(d, 26, 44))), headNod: 0.2 * pulse(d, 4, 22, 8) }), apri: P(KA, -0.85, "senyum", { headTurn: -0.2, armL: mixArm(DOWN, GIVE, ease(seg(d, 30, 46))) }, { noProp: true }) }),
    props: (f, d) => ({ kedai: true, gelas: lerp3([KD[0] + 0.45, 1.28, KD[2] + 0.42], [KA[0] - 0.42, 1.28, KA[2] + 0.4], ease(seg(d, 30, 50))) }) },
  { from: K.TEPAT, look: "pagi", a: KEDAI_MID, b: push(KEDAI_MID, 0.95),
    cast: () => ({ dina: P(KD, 0.6, "senyum", { headTurn: 0.2 }), apri: P(KA, -0.4, "terpesona", { armR: SIP }), x1: P([2.0, 0, -1.7], -1.2, "senyum"), x2: P([3.2, 0, -1.5], -1.2, "senyum") }), props: () => ({ kedai: true }) },
];
const shotAt = (f: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && f >= SHOTS[i + 1].from) i++;
  const s = SHOTS[i];
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].from : K.END;
  return { s, d: f - s.from, k: seg(f, s.from, end) };
};
/** Apri's es teh: sinks at the accusation, gone by the time her door shuts, runs over at "udah tahu" */
const teaAt = (f: number) => {
  if (f < K.GRUP) return lerp(0.7, 0.3, ease(seg(f, K.APRI2 + 10, K.APRI2 + 60)));
  if (f < K.ABIS) return 0.9;
  if (f < K.SAMA) return 0.25 * (1 - ease(seg(f, K.BESOK + 6, K.BESOK + 50)));
  if (f < K.LUBER) return 0.5 * ease(seg(f, K.SAMA + 20, K.SAMA + 60));
  if (f < K.MINGGU) return lerp(0.5, 1, ease(seg(f, K.LUBER + 6, K.LUBER + 30)));
  return 1;
};

// ---------- looks ----------
type Look = { bg: string; fog: [number, number]; key: [string, number, V3]; hemi: [string, string, number]; rim: [string, number]; lamp: number; teras: number; bloom: [number, number]; vig: string | null };
const LOOKS: Record<LookName, Look> = {
  sore: { bg: "#ffdcb8", fog: [24, 50], key: ["#ffe2c2", 2.2, [-6, 7, 9]], hemi: ["#fff4e8", "#d2b6c4", 1.18], rim: ["#ffc9a0", 0.85], lamp: 0, teras: 0, bloom: [0.28, 0.93], vig: "120,60,30,0.12" },
  pagi: { bg: "#ffe3c4", fog: [24, 50], key: ["#ffe6c4", 2.2, [-6, 7, 8]], hemi: ["#fff4e6", "#d9b8c0", 1.15], rim: ["#ffd0b0", 0.9], lamp: 0, teras: 0, bloom: [0.28, 0.93], vig: null },
  malam: { bg: "#10152f", fog: [26, 62], key: ["#ffd9a8", 1.6, [4, 5.5, 9]], hemi: ["#8496f0", "#232040", 0.66], rim: ["#7f95ff", 1.2], lamp: 12, teras: 5, bloom: [0.4, 0.86], vig: "16,21,47,0.5" },
  gelap: { bg: "#0b0d1c", fog: [30, 70], key: ["#a9b8ff", 0.5, [-3, 8, 7]], hemi: ["#6878d8", "#16162c", 0.42], rim: ["#7f95ff", 0.5], lamp: 0, teras: 0, bloom: [0.3, 0.9], vig: "6,8,24,0.6" },
};

// ---------- 3D scene ----------
const Scene: React.FC<{ f: number }> = ({ f }) => {
  const { scene, camera } = useThree();
  const world = useMemo(() => {
    const set = buildKos();
    set.ember.visible = false;
    const board = buildBoard();
    const face = flat(0.8, 0.8, boardTex(2), "ep10-papan-2");
    face.position.set(BOARD_AT[0], BOARD_AT[1], BOARD_AT[2] + 0.03);
    const table = buildTable();
    const koper = buildKoper("#f2a7b8", "#d9799a");
    const mesin = buildMesin();
    const gelas = buildGelas();
    const kedai = buildKedai(); kedai.position.set(...KEDAI);
    const g = new THREE.Group();
    g.add(set.root, board.fixed, board.swing, face, table, koper, mesin, gelas, kedai, buildRoom(false));
    return { g, doors: set.doors, gateL: set.gateL, gateR: set.gateR, table, koper, mesin, gelas, kedai };
  }, []);
  const cast = useMemo(() => ({
    apri: new Warga(APRI), dina: new Warga({ ...DINA, prop: null }), endang: new Warga(BU_ENDANG), isti: new Warga(ISTI), adit: new Warga(ADIT),
    reza: new Warga(REZA), x1: new Warga(WARGA_GANG[1]), x2: new Warga(WARGA_GANG[0]),
  }) as Record<Who, Warga>, []);
  const held = useMemo(() => {
    const dinaHp = mkPhone("#f2a7b8"), apriHp = mkPhone("#f08a3c");
    const pig = new THREE.Group(); pig.position.set(0, -0.34, 0.08);
    const body = mkPiggy(); body.scale.setScalar(0.9); body.position.set(-0.14, -0.2, 0.16); pig.add(body);
    cast.dina.foreL.add(dinaHp, pig);
    cast.apri.foreL.add(apriHp);
    const rantang = mkRantang();
    cast.endang.foreL.add(rantang);
    return { dinaHp, apriHp, pig, rantang };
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
    const teras = new THREE.PointLight("#ffe2b0", 0, 9, 2); teras.position.set(0, 2.9, -2.6);
    const fill = new THREE.PointLight("#ffe2b0", 0, 9, 2); fill.position.set(8.2, 2.4, 3.4);   // a street lamp, for the shots at the gate
    const glow = new THREE.PointLight("#bfe0ff", 0, 5, 2);                                       // a phone screen in a dark room
    const g = new THREE.Group(); g.add(hemi, key, key.target, rim, rim.target, lamp, teras, fill, glow);
    return { g, hemi, key, rim, lamp, teras, fill, glow };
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
  const c0: V3 = s.look === "gelap" ? ROOM : [0, 0, 0];
  lights.hemi.color.set(L.hemi[0]); lights.hemi.groundColor.set(L.hemi[1]); lights.hemi.intensity = L.hemi[2];
  lights.key.color.set(L.key[0]); lights.key.intensity = L.key[1];
  lights.key.position.set(c0[0] + L.key[2][0], L.key[2][1], c0[2] + L.key[2][2]);
  lights.key.target.position.set(...c0); lights.key.target.updateMatrixWorld();
  lights.rim.color.set(L.rim[0]); lights.rim.intensity = L.rim[1];
  lights.rim.position.set(c0[0] - 7, 6, c0[2] - 8);
  lights.rim.target.position.set(...c0); lights.rim.target.updateMatrixWorld();
  lights.lamp.intensity = L.lamp; lights.teras.intensity = L.teras;
  lights.fill.intensity = pr.gate && s.look === "malam" ? 9 : 0;
  lights.glow.intensity = pr.glow ? 0.9 : 0;
  if (pr.glow) lights.glow.position.set(...pr.glow);
  fx.bloom.intensity = L.bloom[0];
  (fx.bloom as unknown as { luminanceMaterial: { threshold: number } }).luminanceMaterial.threshold = L.bloom[1];

  // ---- camera ----
  const b = s.b ?? s.a, e = ease(k);
  const pos = lerp3(s.a.pos, b.pos, e), look = lerp3(s.a.look, b.look, e);
  const wx = s.wob ? Math.sin(f * 0.13) * 0.03 + Math.sin(f * 0.29) * 0.012 : 0, wy = s.wob ? Math.cos(f * 0.11) * 0.025 : 0;
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(pos[0] + wx, pos[1] + wy, pos[2]);
  cam.fov = lerp(s.a.fov, b.fov, e);
  cam.updateProjectionMatrix();
  cam.lookAt(look[0], look[1], look[2]);

  // ---- props ----
  world.koper.visible = !!pr.koper;
  if (pr.koper) { world.koper.position.set(...pr.koper.pos); world.koper.rotation.set(...(pr.koper.rot ?? [0, 0, 0])); }
  world.mesin.visible = !!pr.mesin;
  if (pr.mesin) { world.mesin.position.set(...pr.mesin); world.mesin.rotation.y = -0.7; }
  world.gelas.visible = !!pr.gelas;
  if (pr.gelas) world.gelas.position.set(...pr.gelas);
  world.kedai.visible = !!pr.kedai;
  world.table.visible = !pr.kedai;
  world.gateL.rotation.y = pr.gate ? 1.3 : 0;
  world.gateR.rotation.y = pr.gate ? -1.3 : 0;
  world.doors.forEach((leaf, i) => { leaf.rotation.y = i === 1 ? -1.15 * (pr.door ?? 0) : 0; });
  held.dinaHp.visible = pr.dina === "hp";
  held.pig.visible = pr.dina === "celengan";
  held.apriHp.visible = pr.apri === "hp";
  held.rantang.visible = !!pr.rantang;

  // ---- cast ----
  WHO.forEach((who, i) => {
    const w = cast[who];
    const a = stage[who];
    w.root.visible = !!a;
    if (!a) return;
    const base = a.walk !== undefined ? walkPose(a.walk, 1.1) : idlePose(t * 0.8, i * 1.7);
    const def: Pose = {};
    if (who === "apri") { def.armR = CUP; if (pr.apri) def.armL = PHONE; }
    if (who === "dina") { if (pr.dina === "hp") def.armL = PHONE; if (pr.dina === "celengan") { def.armL = PIG_L; def.armR = PIG_R; } }
    if (who === "endang") { def.armR = REST; if (pr.rantang) def.armL = HOLD; }
    if (who === "isti") def.armR = FILM;
    const pose: Pose = { ...base, ...def, ...a.pose, turn: a.turn ?? 0 };
    w.root.rotation.set(0, 0, 0);
    w.setPose(pose);
    w.root.position.set(...a.pos);
    w.handR.visible = !a.noProp && who !== "reza";
    w.setFace(a.expr, talking(who, f), a.blink ?? (a.expr === "terpesona" || a.expr === "ketawa" ? 0 : blinkAt(f, i)));
    if (who === "apri") { w.setTea(teaAt(f)); upright(held.apriHp, pose.armL); }
    if (who === "dina") { upright(held.dinaHp, pose.armL); upright(held.pig, pose.armL); }
    if (who === "endang") upright(held.rantang, pose.armL);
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
  [0, "thud", 0.45], [6, "notif", 0.35], [K.APRI2, "whoosh", 0.2], [K.APRI2 + 14, "srooot", 0.4], [K.GAJI + 4, "kaching", 0.4], [K.CUMA + 6, "tetot", 0.28], [K.JAHAT, "dug", 0.4],
  [K.JAHAT + 6, "notif", 0.4], [K.JAHAT + 18, "pop", 0.22], [K.JAHAT + 30, "pop", 0.22], [K.ENDANG3 + 4, "whoosh", 0.25], [K.ENDANG3 + 40, "dug", 0.35], [K.ADIT4, "whoosh", 0.3],
  [K.MUKA + 6, "boing", 0.28], [K.BUKAN, "thud", 0.3],
  [K.GRUP, "whoosh", 0.25], [K.GRUP + 14, "notif", 0.45], [K.NGELAMAR + 4, "pop", 0.3], [K.DITERIMA + 6, "tit", 0.35], [K.DITERIMA + 30, "chime", 0.4],
  [K.SYARAT, "notif", 0.45], [K.TRANSFER, "pop", 0.3], [K.SEJUTA + 2, "thud", 0.45], [K.PALING, "tit", 0.4], [K.PALING + 14, "tit", 0.4], [K.PALING + 28, "tit", 0.4],
  [K.CELENG + 8, "kaching", 0.3], [K.CELENG + 50, "womp", 0.3], [K.NANYA + 6, "pop", 0.3], [K.KATA + 6, "whoosh", 0.2], [K.PADAHAL + 34, "tetot", 0.3],
  [K.ABIS, "whoosh", 0.2], [K.ABIS + 62, "creak", 0.35], [K.ABIS + 74, "thud", 0.5], [K.BESOK + 10, "srooot", 0.4],
  [K.KAMAR, "whoosh", 0.2], [K.KAMAR + 20, "tit", 0.3], [K.SATU, "pop", 0.35], [K.SATU + 40, "scratch", 0.3], [K.DUA, "pop", 0.35], [K.DUA + 50, "scratch", 0.3],
  [K.TIGA, "pop", 0.35], [K.DIBAYAR + 4, "thud", 0.5], [K.DIBAYAR + 50, "dug", 0.4], [K.PETA, "whoosh", 0.25], [K.PETA + 20, "ding", 0.3], [K.NOMOR + 30, "tit", 0.4],
  [K.TERAS, "riser", 0.35], [K.TERAS + 6, "tit", 0.4], [K.TERAS + 20, "tit", 0.4], [K.TAHAN + 2, "whoosh", 0.4], [K.TAHAN + 30, "dug", 0.35],
  [K.PANGGIL, "tit", 0.45], [K.PANGGIL + 14, "tit", 0.45], [K.HALO, "pop", 0.4], [K.MBAK, "whoosh", 0.2], [K.JAWAB, "whoosh", 0.2],
  [K.PENIPUAN + 4, "thud", 0.55], [K.HENING + 4, "tit", 0.35], [K.HENING + 20, "tit", 0.35], [K.CHAT21, "notif", 0.5], [K.KASIH + 6, "pop", 0.25],
  [K.BLOKIR + 30, "thud", 0.5], [K.BLOKIR + 32, "ding", 0.4], [K.ISTI23, "womp", 0.3], [K.NGAKU + 4, "tetot", 0.3], [K.NGAKU + 16, "ding", 0.35], [K.RALAT, "whoosh", 0.3],
  [K.MAAF, "chime", 0.25], [K.SAMA + 20, "boing", 0.25], [K.SUKA, "whoosh", 0.35], [K.NOLEH, "scratch", 0.4], [K.TAHU + 4, "chime", 0.35],
  [K.LUBER + 6, "splash", 0.4], [K.LUBER + 20, "boing", 0.3], [K.TERAS29 + 8, "whoosh", 0.25], [K.SEWA + 6, "ding", 0.35], [K.REZA30 + 4, "creak", 0.3], [K.REZA30 + 22, "kaching", 0.35],
  [K.MINGGU, "whoosh", 0.3], [K.MINGGU + 10, "chime", 0.4], [K.KEDAI31, "pop", 0.3], [K.PERTAMA + 20, "ding", 0.3], [K.SEPULUH + 16, "dug", 0.3],
  [K.BAYAR33, "tit", 0.4], [K.BENER, "ding", 0.4], [K.TING + 6, "notif", 0.6], [K.TING + 10, "kaching", 0.4], [K.TING + 48, "pop", 0.3], [K.TEPAT + 16, "srooot", 0.25], [K.TEPAT + 30, "chime", 0.45],
  [K.END, "sting", 0.4], [K.END + 10, "pop", 0.35], [K.END + 24, "ding", 0.4],
];
/** birds by day, crickets at night; the dark room and the full-screen inserts keep whatever came before */
const BEDS: { from: number; to: number; name: string }[] = [
  { from: 0, to: K.GRUP, name: "burung" }, { from: K.NGELAMAR, to: K.ABIS, name: "burung" },
  { from: K.ABIS, to: K.MINGGU, name: "jangkrik" }, { from: K.MINGGU, to: K.END, name: "burung" },
];
// Music follows the act (user note after Ep 8). Kept low under the voices so a trending sound can be laid over the upload.
//   the accusation: tension · this morning: the cheerful loop, quietly, until the fee · her door shuts: sad keys ·
//   the three flaws: sneaky pizzicato · the terrace and the call: tension, then silence for the answer ·
//   "ralat": the win loop · the apology and "udah tahu": warm pad · a week later: the cheerful loop
const MUSIC: [number, number, string, number][] = [
  [0, K.MUKA, "tegang", 0.18],
  [K.GRUP, K.SEJUTA, "bgm", 0.1],
  [K.CELENG, K.NANYA, "sedih", 0.16],
  [K.ABIS, K.KAMAR, "sedih", 0.2],
  [K.KAMAR, K.TERAS, "misteri", 0.28],
  [K.TERAS, K.JAWAB, "tegang", 0.2],
  [K.RALAT, K.MAAF, "menang", 0.14],
  [K.MAAF, K.TERAS29, "love", 0.2],
  [K.TERAS29, K.MINGGU, "menang", 0.12],
  [K.MINGGU, K.END, "bgm", 0.12],
];

export const KosEp11: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { s } = shotAt(frame);
  const L = LOOKS[s.look];
  const vol = (base: number, len: number, fadeIn = 15, fadeOut = 15) => (fr: number) => base * interpolate(fr, [0, fadeIn, len - fadeOut, len], [0, 1, 1, 0], CL);
  const in3d = frame < K.END;
  return (
    <AbsoluteFill style={{ background: "#10152f" }}>
      <AbsoluteFill>
        <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 38, near: 0.1, far: 220 }}>
          <Scene f={frame} />
        </ThreeCanvas>
      </AbsoluteFill>
      {in3d && L.vig && <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 60% at 50% 48%, rgba(${L.vig.replace(/,[^,]+$/, "")},0) 55%, rgba(${L.vig}) 100%)` }} />}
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
void E; void S; void W; void bump;
