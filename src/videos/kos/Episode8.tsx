// "Kos Bu Endang" Ep 8 "Dituduh Maling" (pola cerita tuduhan): Apri is accused of emptying Bu Endang's bank account, and
// clears himself with one useful trick: Setelan -> Izin aplikasi -> SMS. Told by Apri in voice-over ("narasi" lines: his
// mouth stays shut) with a handful of spoken lines. Short shots, one per sentence; each shot states who is on stage and how.
// Timing: Episode8Time.ts. 2D layers: Episode8UI.tsx. Voices: tools/voice_kos_ep8.py.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { ADIT, APRI, BU_ENDANG, DINA, ISTI } from "../warga/cast";
import { Expr } from "../warga/face";
import { ArmPose, Pose, Warga, blinkAt, clothTex, cyl, idlePose, mesh, rbox, sphere, toon, walkPose } from "../warga/rig";
import { buildKos } from "./set";
import { buildBoard } from "./EpisodeV3";
import { CL, E, K, S, TOTAL, V3, W, bump, ease, lerp, lerp3, mixArm, pulse, seg, talking, voice } from "./Episode8Time";
import { Overlays } from "./Episode8UI";

export const KOS_EP8_FRAMES = TOTAL;

type Who = "apri" | "endang" | "dina" | "isti" | "adit";
const WHO: Who[] = ["apri", "endang", "dina", "isti", "adit"];

// ---------- places ----------
const A2: V3 = [-0.75, 0, -1.2];           // Apri and Bu Endang face to face (Dina borrows Apri's mark when he is out of shot)
const E2: V3 = [0.75, 0, -1.2];
const AG: V3 = [-0.3, 0, 0.6];             // the whole kos in one tall frame: the accused in front, the rest behind
const IG: V3 = [-1.7, 0, -1.9];
const DG: V3 = [0.55, 0, -2.2];
const EG: V3 = [1.75, 0, -1.9];
const KG: V3 = [-1.3, 0, 2.0];           // Adit, front left: short enough to hide nobody's face
const EB: V3 = [1.9, 0, -1.9];             // Bu Endang under the board
const BOARD_AT: V3 = [2.6, 2.76, -2.25];
const TABLE: V3 = [-0.55, 0, -3.45];       // terrace table (router, and at night her phone) and her chair
const CHAIR: V3 = [0.6, 0, -3.45];
const FLOOR: V3 = [-1.45, -0.42, -2.95];   // Apri on the terrace floor, by the router
const STAIR: V3 = [-6.35, 0.53, 0.2];      // Apri on the third step
const KOPER_LAND: V3 = [-0.1, 0, 0.9];
const KOPER_G: V3 = [0.6, 0, 1.2];
const GATE: V3 = [5.9, 0, 2.55];
const ROOM: V3 = [40, 0, 0];               // Apri's room, built far off to the side
const stair = (u: number): V3 => [-6.35, 0.31 * (u + 1) + 0.06, 1.0 - u * 0.37];

// ---------- arms ----------
const CUP: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.4 };
const SIP: ArmPose = { swing: 0.95, raise: 0.05, bend: 1.9 };
const PHONE: ArmPose = { swing: 0.75, raise: 0, bend: 1.45 };
const REST: ArmPose = { swing: 0.25, raise: 0.08, bend: 0.55 };
const POINT: ArmPose = { swing: 1.42, raise: 0.05, bend: 0.12 };
const HUG: ArmPose = { swing: 0.7, raise: -0.05, bend: 1.75 };
const FILM: ArmPose = { swing: 0.95, raise: 0.1, bend: 1.25 };
const UP: ArmPose = { swing: 0.3, raise: 2.2, bend: 0.6 };
const PALM: ArmPose = { swing: 0.35, raise: 1.1, bend: 1.0 };
const EAR: ArmPose = { swing: 0.9, raise: 0.05, bend: 2.15 };
const PIG_L: ArmPose = { swing: 0.75, raise: 0, bend: 1.25 };
const PIG_R: ArmPose = { swing: 0.7, raise: -0.05, bend: 1.3 };
const GIVE: ArmPose = { swing: 1.0, raise: 0.2, bend: 0.5 };
const wag = (t: number): ArmPose => ({ swing: 0.9, raise: 0.2, bend: 1.2 + Math.sin(t * 14) * 0.25 });

// ---------- shots ----------
type Act = { pos: V3; turn?: number; expr: Expr; pose?: Pose; sit?: number; walk?: number; lie?: number; blink?: number; noProp?: boolean };
type Stage = Partial<Record<Who, Act>>;
/** phone: whose hand Bu Endang's phone is in ("dina" = she is on Dina's phone instead). board: 0 plain, 1 "MALING", 2 thicker, 3 cleared */
type Props = { board?: number; boardPop?: number; koper?: { pos: V3; rot?: V3 }; phone?: "endang" | "dina" | "apri" | "meja" | "none"; glow?: number; pig?: boolean; uang?: V3; doors?: [number, number]; gate?: boolean; tangga?: boolean };
type Cam = { pos: V3; look: V3; fov: number };
type LookName = "malam" | "siang" | "pagi" | "gelap" | "kamar";
type Shot = { from: number; look: LookName; a: Cam; b?: Cam; bw?: boolean; wob?: boolean; cast: (f: number, d: number, k: number) => Stage; props?: (f: number, d: number, k: number) => Props };

const around = (target: V3, ang: number, dist: number, y: number, lookY: number, fov: number): Cam => ({
  pos: [target[0] + Math.sin(ang) * dist, y, target[2] + Math.cos(ang) * dist], look: [target[0], lookY, target[2]], fov,
});
const push = (c: Cam, k = 0.92): Cam => ({ ...c, pos: lerp3(c.look, c.pos, k) });
/** close-up of someone standing at `p`. `up` lowers the face in the frame (room for a caption), `h` is for short or seated people */
const cu = (p: V3, ang: number, d = 5.3, up = 0, h = 0): Cam => around(p, ang, d, p[1] + 1.7 + up + h, p[1] + 1.55 + up + h, 30);
const TWO = around([0, 0, -1.2], 0, 9.4, 1.7, 1.3, 32);
const TWO_WIDE = around([0, 0, -0.6], 0, 10.6, 1.8, 1.2, 32);
const GROUP: Cam = { pos: [0, 2.3, 12.2], look: [0, 1.5, -0.6], fov: 36 };
const BOARD_CAM: Cam = { pos: [1.8, 2.0, 3.7], look: [2.3, 2.02, -2.2], fov: 30 };
const BOARD_CU: Cam = { pos: [2.3, 2.7, 1.2], look: [2.6, 2.74, -2.25], fov: 30 };
/** from the street, through the open gate */
const GATE_CAM: Cam = { pos: [10.6, 1.25, 2.9], look: [5.6, 1.0, 2.55], fov: 30 };
const TERRACE = around([0.05, 0, -3.4], 0.3, 7.6, 1.6, 1.0, 32);
const TERRACE_FAR = around([0.05, 0, -3.4], -0.2, 9.5, 2.2, 1.2, 32);
const TABLE_CU = around([TABLE[0] + 0.1, 0.75, TABLE[2] + 0.05], -0.35, 3.0, 1.5, 0.8, 30);
const STAIR_CAM = around([-6.35, 1.5, -0.3], 0.45, 6.8, 2.4, 2.0, 32);
const PIG_CAM: Cam = { pos: [A2[0] + 0.9, 1.55, A2[2] + 3.8], look: [A2[0] + 0.5, 1.15, A2[2] + 0.4], fov: 30 };
const KOPER_CAM = around([0.15, 0, 0.9], 0.2, 5.2, 1.0, 0.95, 34);
const LOOK_IN = around([0, 0, -1.3], 0, 9.8, 2.0, 1.45, 32);
const day = (ang: number) => around([0, 0, -1.2], ang, 10.2, 1.8, 1.3, 32);
const DOOR_CAM = around([0, 0, -2.4], 0, 10.4, 1.8, 1.35, 32);
const ROOM_CAM: Cam = { pos: [ROOM[0], 7.6, 2.4], look: [ROOM[0], 0.4, -0.3], fov: 30 };
const ROOM_NEAR: Cam = { pos: [ROOM[0], 5.4, 1.5], look: [ROOM[0], 0.4, -0.6], fov: 30 };

const P = (pos: V3, turn: number, expr: Expr, pose: Pose = {}, extra: Partial<Act> = {}): Act => ({ pos, turn, expr, pose, ...extra });
const NONE = (): Stage => ({});
const koperLie = { pos: KOPER_LAND, rot: [0, 0.5, 1.5] as V3 };
const koperUp = { pos: KOPER_G, rot: [0, 0.3, 0] as V3 };
const aditGate = (expr: Expr) => (f: number, d: number): Stage => {
  const pos = lerp3([3.3, 0, 2.3], GATE, ease(seg(d, 0, 12)));
  const hop = d > 10 ? Math.abs(Math.sin(d * 0.45)) * 0.12 : 0;
  return { adit: P([pos[0], hop, pos[2]], Math.PI / 2, expr, d < 12 ? {} : { armL: { swing: 1.2, raise: 0.25, bend: 1.9 }, armR: { swing: 0.5, raise: 1.7, bend: 0.3 }, leanFwd: 0.12 }, d < 12 ? { walk: d / 5 } : {}) };
};
/** the kos lined up against one person. `front`: who stands accused */
const group = (front: "apri" | "endang", dina: boolean) => (f: number): Stage => {
  const t = f / 30;
  const acc: Stage = front === "apri"
    ? { apri: P(AG, 0, "sedih", { headNod: 0.22 }), endang: P(EG, -0.45, "kesal", { armR: POINT, headTurn: -0.2 }) }
    : { endang: P(AG, 0, "panik", { headNod: 0.2, armL: HUG }), apri: P(EG, -0.4, "netral", { headTurn: -0.25 }) };
  return {
    ...acc,
    isti: P(IG, 0.4, front === "apri" ? "kaget" : "terpesona", { headTurn: 0.25 }),
    adit: P(KG, 0.5, front === "apri" ? "licik" : "kaget", { headTurn: 0.4, armR: POINT, bob: Math.abs(Math.sin(t * 6)) * 0.04 }),
    ...(dina ? { dina: P(DG, -0.15, front === "apri" ? "sedih" : "kaget", { headTurn: -0.2 }) } : {}),
  };
};

const SHOTS: Shot[] = [
  // ===== Babak 1: the accusation =====
  { from: 0, look: "malam", a: cu(E2, -0.1, 5.4), b: cu(E2, -0.1, 5.1),
    cast: () => ({ endang: P(E2, 0, "kesal", { armR: POINT, leanFwd: 0.06 }) }), props: () => ({ board: 0 }) },
  { from: K.MALING, look: "malam", a: BOARD_CAM, b: push(BOARD_CAM, 0.95),
    cast: (f) => ({ endang: P(EB, 0.85, "kesal", { armR: { swing: 2.25 + bump(f, K.MALING + 1, 8) * 0.25, raise: 0.05, bend: 0.25 }, headNod: -0.25, headTurn: 0.3 }) }),
    props: (f) => ({ board: f < K.MALING + 4 ? 0 : 1, boardPop: K.MALING + 4 }) },
  { from: K.KOPER1, look: "malam", a: TWO, b: push(TWO),
    cast: () => ({ apri: P(A2, 0.3, "kaget", { leanFwd: -0.1, headTurn: 0.25 }), endang: P(E2, -1.0, "kesal", { armR: POINT, headTurn: -0.3, leanFwd: 0.08 }) }) },
  { from: K.APRI2, look: "malam", a: cu(A2, 0.12, 5.4, 0.25), b: cu(A2, 0.12, 5.1, 0.25),
    cast: (f) => ({ apri: P(A2, 0.1, f < W("j02", "Dan") - 6 ? "kaget" : "sedih", { squash: 0.04 * ease(seg(f, K.APRI2 + 20, K.APRI2 + 50)) }) }) },
  { from: K.SEPAKAT, look: "malam", a: GROUP, b: push(GROUP, 0.95), cast: group("apri", false) },
  { from: K.KEMARIN, look: "siang", a: around([-1.05, 0, -3.1], -0.1, 8.4, 1.6, 0.85, 32), b: around([-1.05, 0, -3.1], -0.1, 7.9, 1.6, 0.85, 32),
    cast: () => ({ apri: P(FLOOR, 1.35, "malas", { armL: PHONE, headNod: 0.2 }, { sit: 1.45 }) }), props: () => ({ board: 0, phone: "apri" }) },
  { from: W("j03", "Disuruh") - 3, look: "siang", a: around([FLOOR[0] + 0.1, 0, FLOOR[2]], 0.8, 4.4, 1.45, 1.2, 30), b: around([FLOOR[0] + 0.1, 0, FLOOR[2]], 0.8, 4.1, 1.45, 1.2, 30),
    cast: (f) => ({ apri: P(FLOOR, 1.35, "senyum", { armL: { swing: 0.75, raise: 0, bend: 1.45 + Math.sin(f * 0.5) * 0.06 }, headNod: 0.22 }, { sit: 1.45 }) }), props: () => ({ board: 0, phone: "apri" }) },
  { from: K.NUNGGAK, look: "malam", a: BOARD_CU, b: push(BOARD_CU, 0.9), cast: NONE },
  { from: K.DOMPET, look: "malam", a: BOARD_CU, cast: NONE },
  { from: K.PIN, look: "malam", a: TWO, b: push(TWO),
    cast: (f) => ({ apri: P(A2, 0.3, "panik", { armL: UP, armR: { swing: 0.8, raise: 0.9, bend: 1.2 }, leanFwd: -0.08, headTurn: 0.25 }), endang: P(E2, -0.5, "kesal", { armL: HUG, armR: wag(f / 30), headTurn: -0.25 }) }) },
  { from: K.LIVE1, look: "malam", wob: true, a: cu(A2, 0.3, 5.9, 0.3), b: cu(A2, 0.3, 5.6, 0.3),
    cast: () => ({ apri: P(A2, 0.3, "panik", { armL: UP, armR: { swing: 0.8, raise: 0.9, bend: 1.2 } }) }) },
  { from: K.ADIT1, look: "malam", a: GATE_CAM, cast: aditGate("licik"), props: () => ({ gate: true }) },
  // ===== Babak 2: what it costs =====
  { from: K.LEMPAR, look: "malam", a: TWO_WIDE, b: push(TWO_WIDE, 0.95),
    cast: (f, d) => ({ apri: P(A2, 0.3, "kaget", { leanFwd: -0.12 * bump(d, 14, 14), headTurn: 0.1, headNod: 0.25 * ease(seg(d, 22, 30)) }), endang: P(E2, -0.4, "kesal", { armR: mixArm({ swing: 2.4, raise: 0.4, bend: 0.3 }, { swing: 0.9, raise: 0.3, bend: 0.3 }, ease(seg(d, 2, 10))), armL: HUG, leanFwd: 0.14 * bump(d, 2, 14) }) }),
    props: (f, d) => {
      const u = seg(d, 4, 24);
      const hop = bump(d, 24, 10) * 0.18;
      return { koper: { pos: [lerp(1.7, KOPER_LAND[0], u), lerp(1.3, 0, u) + Math.sin(u * Math.PI) * 1.5 + hop, lerp(-2.3, KOPER_LAND[2], u)], rot: [u * 5, 0.5, lerp(0, 1.5, ease(u))] } };
    } },
  { from: K.KELUAR, look: "malam", a: cu(E2, -0.12, 5.3), b: cu(E2, -0.12, 5.1),
    cast: () => ({ endang: P(E2, 0.55, "kesal", { armR: { swing: 1.3, raise: 0.5, bend: 0.1 }, armL: HUG, headTurn: -0.5 }) }) },
  { from: K.SEPI, look: "malam", a: around([-0.4, 0, -0.2], -0.12, 8.4, 2.0, 0.95, 32), b: around([-0.4, 0, -0.2], -0.12, 8.0, 2.0, 0.95, 32),
    cast: () => ({ apri: P(A2, 0.2, "sedih", { headNod: 0.32, squash: 0.03 }) }), props: () => ({ koper: koperLie }) },
  { from: K.TURUN, look: "malam", a: STAIR_CAM, b: push(STAIR_CAM, 0.94),
    cast: (f, d, k) => ({ dina: P(stair(lerp(6.6, 1.0, k)), 0.15, "netral", {}, { walk: d / 13 }) }), props: () => ({ tangga: true }) },
  { from: K.DINA10, look: "malam", a: cu(A2, 0.12, 5.3, 0.1), b: cu(A2, 0.12, 5.1, 0.1),
    cast: () => ({ dina: P(A2, 0.3, "netral", { headTurn: 0.25 }) }) },
  { from: K.JAMIN, look: "malam", a: TWO, b: push(TWO),
    cast: (f, d) => ({ dina: P(A2, 0.4, "netral", { armR: mixArm(PIG_R, GIVE, pulse(d, 0, 34, 8)), headTurn: 0.25 }), endang: P(E2, -0.4, "malas", { armR: mixArm(REST, { swing: 1.0, raise: 0.1, bend: 0.6 }, pulse(d, 16, 60, 8)), headTurn: -0.25, headNod: 0.15 }) }),
    props: (f, d) => ({ uang: lerp3([-0.4, 1.2, -0.6], [0.42, 1.18, -0.62], ease(seg(d, 20, 34))) }) },
  { from: K.CELENG, look: "malam", a: PIG_CAM, b: push(PIG_CAM, 0.9), cast: () => ({ dina: P(A2, 0.3, "netral") }) },
  { from: K.HABIS, look: "malam", a: cu(A2, 0.12, 5.4, 0.25), b: cu(A2, 0.12, 5.0, 0.25),
    cast: (f) => ({ apri: P(A2, 0.1, "sedih", { armR: mixArm(CUP, SIP, pulse(f, K.HABIS + 6, K.HABIS + 44, 8)), headNod: 0.1 }) }) },
  // three days as the kos thief
  { from: K.HARI, look: "siang", a: day(-0.25),
    cast: (f, d) => ({ apri: P([-1.4 + d * 0.035, 0, -1.2], 1.3, "sedih", {}, { walk: d / 14 }), isti: P([0.95, 0, -1.7], 2.5, "kesal", { armR: HUG, headTurn: -0.5 }) }), props: () => ({ koper: { pos: [-4.4, 0, -3.2], rot: [0, 0.4, 0] } }) },
  { from: K.HARI + 13, look: "siang", a: day(0.22),
    cast: (f, d) => ({ apri: P([-0.5 + d * 0.035, 0, -1.2], 1.3, "sedih", {}, { walk: d / 14 }), adit: P([1.0 + d * 0.06, 0, -0.5], 1.5, "kaget", { headTurn: -0.7 }, { walk: d / 5 }) }) },
  { from: K.HARI + 26, look: "siang", a: day(-0.08),
    cast: (f, d) => ({ apri: P([0.2 + d * 0.035, 0, -1.2], 1.3, "sedih", {}, { walk: d / 14 }), endang: P([-1.1, 0, -1.9], -2.5, "kesal", { armL: HUG, headTurn: 0.6 }) }) },
  { from: K.SEMBUNYI, look: "siang", a: cu(E2, -0.15, 5.4), b: cu(E2, -0.15, 5.2),
    cast: (f) => ({ endang: P(E2, 0.55, "kesal", { armL: HUG, armR: { swing: 0.75, raise: -0.05, bend: 1.5 }, headTurn: -0.65 + 0.1 * Math.sin(f * 0.2) }) }) },
  { from: K.PINTU, look: "siang", a: DOOR_CAM, b: push(DOOR_CAM, 0.96),
    cast: (f, d, k) => ({ apri: P([lerp(-1.5, 1.5, k), 0, -2.35], 1.45, "sedih", { headNod: 0.2 }, { walk: d / 14 }) }),
    props: (f) => ({ doors: [1 - ease(seg(f, W("j12", "pintu") - 4, W("j12", "pintu") + 1)), 1 - ease(seg(f, W("j12", "dobel") - 4, W("j12", "dobel") + 1))] }) },
  // ===== Babak 3: the mystery =====
  { from: K.SALDO, look: "pagi", a: cu(E2, -0.1, 5.5, 0.3), b: cu(E2, -0.1, 5.0, 0.3),
    cast: (f, d) => ({ endang: P(E2, -0.1, d < 12 ? "malas" : "panik", { armL: { swing: 0.95, raise: 0.05, bend: 1.5 }, headNod: 0.2 * (1 - ease(seg(d, 12, 20))), bob: bump(d, 12, 10) * 0.08 + (d > 20 ? Math.sin(d * 1.3) * 0.012 : 0) }) }) },
  { from: K.SENTUH, look: "pagi", a: GROUP, b: push(GROUP, 0.96),
    cast: (f) => ({ apri: P([-1.4, 0, 1.2], 0.3, "netral", { armR: mixArm(CUP, SIP, pulse(f, K.SENTUH + 10, K.SENTUH + 60, 8)) }), endang: P([1.5, 0, -2.2], -0.4, "panik", { headNod: 0.2 }) }) },
  { from: K.KOMPLOT, look: "pagi", a: cu(E2, -0.12, 5.3), b: cu(E2, -0.12, 5.1),
    cast: (f) => ({ endang: P(E2, -0.6, "kesal", { armR: { ...POINT, raise: 0.05 + Math.sin(f * 0.6) * 0.04 }, armL: HUG, leanFwd: 0.08 }) }) },
  { from: K.TENGAH, look: "gelap", a: TERRACE, b: push(TERRACE, 0.94),
    cast: (f) => ({ endang: P(CHAIR, 0.15, "malas", { headNod: 0.34 + Math.sin(f * 0.07) * 0.03, headTilt: 0.22, armR: { swing: 0.3, raise: 0.05, bend: 0.9 }, armL: { swing: 0.3, raise: 0.05, bend: 0.9 } }, { sit: 1.45, blink: 1 }) }), props: () => ({ phone: "meja" }) },
  { from: K.MELEK, look: "gelap", a: cu(STAIR, 0.4, 5.6, 0.15), b: cu(STAIR, 0.4, 5.2, 0.15),
    cast: (f) => ({ apri: P(STAIR, 0.1, "sedih", { headNod: -0.12, headTilt: 0.08 + Math.sin(f * 0.05) * 0.03 }, { sit: 1.1 }) }), props: () => ({ phone: "meja", tangga: true }) },
  { from: K.NYALA, look: "gelap", a: TERRACE_FAR, b: push(TERRACE_FAR, 0.95),
    cast: () => ({ endang: P(CHAIR, 0.15, "malas", { headNod: 0.36, headTilt: 0.22, armR: { swing: 0.3, raise: 0.05, bend: 0.9 }, armL: { swing: 0.3, raise: 0.05, bend: 0.9 } }, { sit: 1.45, blink: 1 }) }), props: () => ({ phone: "meja" }) },
  { from: K.LAYAR, look: "gelap", a: TABLE_CU, b: push(TABLE_CU, 0.9),
    cast: () => ({ endang: P(CHAIR, 0.15, "malas", { headNod: 0.36, headTilt: 0.22 }, { sit: 1.45, blink: 1 }) }), props: (f, d) => ({ phone: "meja", glow: ease(seg(d, 2, 6)) }) },
  { from: K.OTP, look: "gelap", a: TABLE_CU, cast: NONE, props: () => ({ phone: "meja", glow: 1 }) },
  { from: K.SIAPA, look: "gelap", a: cu(STAIR, 0.55, 5.0, 0.1), b: cu(STAIR, 0.55, 4.7, 0.1),
    cast: () => ({ apri: P(STAIR, 0.1, "kaget", { headTurn: 0.5, leanFwd: 0.1 }, { sit: 1.1 }) }), props: () => ({ phone: "meja", glow: 1, tangga: true }) },
  { from: K.INGET, look: "gelap", a: cu(STAIR, 0.25, 4.4, 0.05), b: cu(STAIR, 0.25, 4.0, 0.05),
    cast: (f) => ({ apri: P(STAIR, 0.1, f < W("j17", "inget") - 2 ? "netral" : "kaget", { headTurn: 0.5 * (1 - ease(seg(f, K.INGET, K.INGET + 12))), bob: bump(f, W("j17", "inget") - 2, 8) * 0.05 }, { sit: 1.1 }) }), props: () => ({ phone: "meja", tangga: true }) },
  { from: K.PAMER, look: "siang", bw: true, a: TWO, b: push(TWO),
    cast: (f) => ({ endang: P(E2, -0.5, "ketawa", { armL: { swing: 1.15, raise: 0.4, bend: 0.45 + Math.sin(f * 0.4) * 0.06 }, headTurn: -0.25 }), dina: P(A2, 0.45, "senyum", { leanFwd: 0.1, headTurn: 0.25, headNod: 0.1 }) }), props: () => ({ board: 0, pig: false }) },
  { from: K.KATANYA, look: "siang", bw: true, a: TWO, cast: NONE },
  // ===== Babak 4: the proof =====
  { from: K.MALAM4, look: "malam", a: GROUP, b: push(GROUP, 0.95), cast: group("apri", true), props: () => ({ koper: koperUp, pig: false }) },
  { from: K.ACARA, look: "malam", a: KOPER_CAM, b: push(KOPER_CAM, 0.93),
    cast: () => ({ apri: P(AG, 0.35, "sedih", { headNod: 0.3, headTurn: 0.3 }) }), props: () => ({ koper: koperUp }) },
  { from: K.BU19, look: "malam", a: cu(A2, 0.12, 5.4), b: cu(A2, 0.12, 5.1),
    cast: (f) => ({ apri: P(A2, 0.25, "netral", { armL: mixArm({ raise: 0.05, bend: 0.2 }, PALM, pulse(f, W("j19", "sebelum") - 2, K.PEGANG, 8)), headTurn: 0.2 }) }) },
  { from: W("j19", "buka") - 4, look: "malam", a: TWO, b: push(TWO),
    cast: () => ({ apri: P([A2[0] - 0.15, 0, A2[2]], 0.3, "netral", { armL: UP, armR: { swing: 0.8, raise: 0.9, bend: 1.2 }, headTurn: 0.25 }), endang: P(E2, -0.45, "kesal", { armL: HUG, headTurn: -0.25 }) }) },
  { from: K.PEGANG, look: "malam", a: cu(E2, -0.12, 5.3, 0.1), b: cu(E2, -0.12, 5.1, 0.1),
    cast: (f) => ({ endang: P(E2, -0.15, "malas", { headNod: 0.24, armL: { swing: 0.8, raise: 0, bend: 1.5 + Math.sin(f * 0.45) * 0.04 }, armR: { swing: 0.8, raise: -0.1, bend: 1.5 } }) }) },
  { from: K.SETELAN, look: "malam", a: cu(E2, -0.12, 5.1, 0.1), cast: NONE },
  { from: K.ADA, look: "malam", a: LOOK_IN, b: push(LOOK_IN, 0.93),
    cast: (f, d) => ({ endang: P([0, 0, -1.0], 0, "kaget", { headNod: 0.28, armL: { swing: 0.85, raise: 0, bend: 1.45 } }), isti: P([-1.2, 0, -2.0], 0.5, "kaget", { lean: -0.12, headTurn: 0.3, headNod: 0.15 }), dina: P([1.2, 0, -2.0], -0.5, "kaget", { lean: 0.12, headTurn: -0.3, headNod: 0.15 }), adit: P([-0.7, Math.abs(Math.sin(d * 0.4)) * 0.22, 0.5], 0.6, "kaget", { headNod: -0.2 }) }), props: () => ({ pig: false }) },
  { from: K.LINGKAR, look: "malam", a: LOOK_IN, cast: NONE },
  { from: K.MAH, look: "malam", a: cu(E2, -0.12, 5.3), b: cu(E2, -0.12, 5.1),
    cast: (f) => ({ endang: P(E2, -0.3, "kesal", { armL: HUG, armR: wag(f / 30), headTurn: -0.2 }) }) },
  { from: K.TENANG, look: "malam", a: cu(A2, 0.12, 5.3), b: cu(A2, 0.12, 5.0),
    cast: (f) => ({ apri: P(A2, 0.25, f < W("j23", "Bu") - 4 ? "netral" : "senyum", { headTurn: 0.2, headTilt: 0.06 }) }) },
  { from: K.KOTAK, look: "malam", a: cu(A2, 0.12, 5.0), cast: NONE },
  { from: K.JEMPOL, look: "malam", a: cu(E2, -0.1, 5.4, 0.25), b: cu(E2, -0.1, 5.0, 0.25),
    cast: (f) => ({ endang: P(E2, -0.1, f < W("j24", "sendiri") - 4 ? "kaget" : "sedih", { headNod: 0.26, armL: { swing: 0.85, raise: 0, bend: 1.5 }, squash: 0.04 * ease(seg(f, W("j24", "sendiri"), W("j24", "sendiri") + 16)) }) }) },
  { from: K.NOLEH, look: "malam", a: GROUP, b: push(GROUP, 0.96), cast: group("endang", true), props: () => ({ pig: false }) },
  { from: S("j25") - 3, look: "malam", a: cu(IG, 0.15, 5.3, 0.1), b: cu(IG, 0.15, 5.1, 0.1),
    cast: (f) => ({ isti: P(IG, 0.15, f < W("j25", "judulnya") - 12 ? "kaget" : "senyum", { armR: mixArm(FILM, { swing: 0.7, raise: 0.05, bend: 1.5 }, ease(seg(f, S("j25"), S("j25") + 14))), headNod: 0.12 }) }) },
  { from: K.GANTI, look: "malam", wob: true, a: cu(AG, -0.2, 5.9, 0.3), b: cu(AG, -0.2, 5.6, 0.3),
    cast: (f) => ({ endang: P(AG, 0, "sedih", { armL: HUG, armR: { swing: 0.9, raise: 0.1, bend: 1.9 }, headNod: 0.22, headTurn: 0.25 * Math.sin(f * 0.12) }) }) },
  { from: K.RALAT, look: "malam", a: GATE_CAM, cast: aditGate("kaget"), props: () => ({ gate: true }) },
  // ===== Babak 5: the answer =====
  { from: K.PESAWAT, look: "malam", a: TWO, cast: NONE },
  { from: K.TELEPON, look: "malam", a: TWO, b: push(TWO),
    cast: (f) => ({ endang: P(E2, -0.2, "panik", { armL: EAR, headTilt: 0.12, headNod: 0.05 + Math.sin(f * 0.5) * 0.04 }), dina: P(A2, 0.45, "netral", { headTurn: 0.25, armR: { swing: 0.6, raise: 0.1, bend: 0.9 } }) }), props: () => ({ phone: "dina", pig: false }) },
  { from: K.HILANG, look: "malam", a: cu(E2, -0.12, 5.4, 0.25), b: cu(E2, -0.12, 5.1, 0.25),
    cast: () => ({ endang: P(E2, -0.1, "sedih", { headNod: 0.22, armL: { swing: 0.5, raise: 0.05, bend: 1.0 }, squash: 0.03 }) }), props: () => ({ phone: "dina" }) },
  { from: K.SELAMAT, look: "malam", a: TWO, b: push(TWO),
    cast: (f) => ({ endang: P(E2, -0.25, "netral", { squash: 0.05 * bump(f, K.SELAMAT + 4, 24), headNod: 0.1 }), dina: P(A2, 0.45, "senyum", { armR: { swing: 0.9, raise: 0.3, bend: 0.5 + Math.sin(f * 0.5) * 0.12 }, headTurn: 0.25 }) }), props: () => ({ pig: false }) },
  { from: K.TUNJUK, look: "malam", a: TWO, b: push(TWO),
    cast: (f) => ({ apri: P(A2, 0.75, "malas", { armR: mixArm(CUP, { swing: 1.4, raise: 0.05, bend: 0.2 }, ease(seg(f, K.TUNJUK + 2, K.TUNJUK + 10))), headTurn: 0.2, leanFwd: 0.06 }), endang: P(E2, -0.6, "kaget", { leanFwd: -0.08, headTurn: -0.25 }) }) },
  { from: K.MAAF, look: "malam", a: cu(A2, 0.12, 5.3), b: cu(A2, 0.12, 5.0),
    cast: (f) => ({ apri: P(A2, 0.25, f < K.KATA ? "netral" : "licik", { headTurn: 0.2, armL: mixArm({ raise: 0.05, bend: 0.2 }, { swing: 1.1, raise: 0.25, bend: 1.5 }, pulse(f, K.KATA, E("j28") + 4, 6)) }) }) },
  { from: K.TUNDUK, look: "malam", a: cu(E2, -0.12, 5.4), b: cu(E2, -0.12, 5.1),
    cast: (f) => ({ endang: P(E2, -0.2, "sedih", { headNod: 0.36 * ease(seg(f, K.TUNDUK, K.TUNDUK + 14)), armR: { swing: 0.1, raise: 0.05, bend: 0.2 }, squash: 0.03 }) }) },
  { from: K.BALIK, look: "malam", a: TWO, b: push(TWO),
    cast: (f, d) => ({ endang: P(E2, -0.4, "netral", { armR: mixArm(REST, { swing: 1.0, raise: 0.1, bend: 0.6 }, pulse(d, 2, 40, 8)), headTurn: -0.25, headNod: 0.12 }), dina: P(A2, 0.4, "terpesona", { headTurn: 0.25 }) }),
    props: (f, d) => ({ uang: lerp3([0.42, 1.18, -0.62], [-0.38, 1.22, -0.62], ease(seg(d, 16, 34))) }) },
  { from: K.SENYUM, look: "malam", a: PIG_CAM, b: push(PIG_CAM, 0.9), cast: () => ({ dina: P(A2, 0.3, "senyum") }),
    props: (f, d) => ({ uang: [A2[0] + 0.3, lerp(1.5, 1.2, ease(seg(d, 0, 14))), A2[2] + 0.42] }) },
  { from: K.NAIK, look: "malam", a: cu(A2, 0.12, 5.4, 0.2), b: cu(A2, 0.12, 5.1, 0.2),
    cast: (f) => ({ apri: P(A2, 0.1, f < K.NAIK + 14 ? "terpesona" : "senyum", { bob: bump(f, K.NAIK + 2, 10) * 0.05 }) }) },
  { from: K.PAPAN, look: "malam", a: BOARD_CAM, b: push(BOARD_CAM, 0.95),
    cast: (f) => {
      const back = ease(seg(f, S("j31") - 2, S("j31") + 8));
      return { endang: P(EB, lerp(0.85, 0.05, back), f < S("j31") - 2 ? "malas" : "kesal", { armR: mixArm({ swing: 2.25 + Math.sin(f * 0.9) * 0.12, raise: 0.05, bend: 0.25 }, wag(f / 30), back), headNod: -0.25 * (1 - back), headTurn: 0.3 * (1 - back) }) };
    },
    props: (f) => ({ board: f < S("j31") - 6 ? 2 : 3, boardPop: S("j31") - 6 }) },
  { from: K.KAMAR, look: "kamar", a: ROOM_CAM, b: push(ROOM_CAM, 0.95),
    cast: () => ({ apri: P([ROOM[0], 0.62, 1.05], 0, "senyum", { armL: { raise: 0.5, bend: 0.3 }, armR: { raise: 0.4, bend: 1.2 } }, { lie: 0, noProp: true }) }) },
  { from: K.DEKAT, look: "kamar", a: ROOM_NEAR, b: push(ROOM_NEAR, 0.93),
    cast: (f) => ({ apri: P([ROOM[0], 0.62, 1.05], 0, "senyum", { armL: { raise: 0.5, bend: 0.3 }, armR: { raise: 0.4, bend: 1.2 } }, { lie: 0, noProp: true, blink: f >= W("j32", "Tapi") ? 1 : undefined }) }) },
];
const shotAt = (f: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && f >= SHOTS[i + 1].from) i++;
  const s = SHOTS[i];
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].from : K.END;
  return { s, d: f - s.from, k: seg(f, s.from, end) };
};
const boardAt = (f: number) => (f < K.HARI ? 1 : f < S("j31") - 6 ? 2 : 3);
const teaAt = (f: number) => {
  if (f < K.HABIS) return lerp(0.6, 0.3, ease(seg(f, K.APRI2 + 10, K.APRI2 + 50)));
  if (f < K.NAIK) return 0.3 * (1 - ease(seg(f, K.HABIS + 10, K.HABIS + 40)));
  if (f < K.KAMAR) return 0.9 * ease(seg(f, K.NAIK + 4, K.NAIK + 34));
  return 1;
};
const KICKS: [number, number][] = [[K.MALING + 4, 0.5], [K.LEMPAR + 24, 0.5], [K.SALDO + 12, 0.35], [K.LINGKAR, 0.3], [W("j12", "pintu") - 1, 0.25], [W("j12", "dobel") - 1, 0.25]];
const shake = (f: number) => {
  let x = 0, y = 0;
  for (const [at, s] of KICKS) {
    const d = f - at;
    if (d < 0 || d > 12) continue;
    const a = s * (1 - d / 12) * 0.06;
    x += Math.sin(d * 2.7) * a; y += Math.cos(d * 3.3) * a;
  }
  return [x, y];
};

// ---------- looks ----------
type Look = { bg: string; fog: [number, number]; key: [string, number, V3]; hemi: [string, string, number]; rim: [string, number]; lamp: number; teras: number; bloom: [number, number]; vig: string | null };
const LOOKS: Record<LookName, Look> = {
  malam: { bg: "#10152f", fog: [26, 62], key: ["#ffd9a8", 1.6, [4, 5.5, 9]], hemi: ["#8496f0", "#232040", 0.62], rim: ["#7f95ff", 1.3], lamp: 16, teras: 7, bloom: [0.5, 0.82], vig: "16,21,47,0.5" },
  siang: { bg: "#bfe3ff", fog: [22, 45], key: ["#fff0d6", 2.4, [5, 11, 8]], hemi: ["#fff6ea", "#c9b0d6", 1.2], rim: ["#bcd4ff", 1.0], lamp: 0, teras: 0, bloom: [0.25, 0.95], vig: null },
  pagi: { bg: "#ffe3c4", fog: [22, 45], key: ["#ffd9a0", 2.2, [-6, 6, 8]], hemi: ["#fff0dc", "#d9b8c0", 1.05], rim: ["#ffd0b0", 0.9], lamp: 0, teras: 0, bloom: [0.3, 0.92], vig: null },
  gelap: { bg: "#080b1e", fog: [20, 55], key: ["#a9b8ff", 0.75, [-3, 8, 7]], hemi: ["#5d70d8", "#14142c", 0.52], rim: ["#7f95ff", 0.9], lamp: 0, teras: 2.2, bloom: [0.6, 0.8], vig: "6,8,24,0.72" },
  kamar: { bg: "#1b1626", fog: [30, 70], key: ["#ffd3a0", 1.5, [2, 8, 5]], hemi: ["#b9a0d8", "#2a2030", 0.6], rim: ["#7f95ff", 0.5], lamp: 0, teras: 0, bloom: [0.4, 0.85], vig: "16,12,30,0.55" },
};
const lightsOut = (f: number) => ease(seg(f, K.PADAM, K.PADAM + 10));

// ---------- props ----------
const boardTex = (state: number) => clothTex(`kos-ep8-papan-${state}`, (g, s) => {
  g.fillStyle = "#2f4a3c"; g.fillRect(0, 0, s, s);
  g.strokeStyle = "#8a5a3a"; g.lineWidth = s * 0.03; g.strokeRect(0, 0, s, s);
  g.textAlign = "center"; g.textBaseline = "middle";
  const text = (t: string, y: number, size: number, color: string, rot = 0) => { g.save(); g.translate(s / 2, s * y); g.rotate(rot); g.fillStyle = color; g.font = `bold ${Math.round(s * size)}px sans-serif`; g.fillText(t, 0, 0); g.restore(); };
  if (state === 3) {
    text("APRI", 0.26, 0.2, "#fffdf6");
    text("BUKAN", 0.5, 0.15, "#9be8b0");
    text("MALING", 0.67, 0.15, "#9be8b0");
    text("masih nunggak 3 bulan", 0.87, 0.072, "#ffd85c");
    return;
  }
  text("DAFTAR NUNGGAK", state === 0 ? 0.16 : 0.13, 0.085, "#fffdf6");
  if (state > 0) {
    g.strokeStyle = "#ff4055"; g.lineWidth = s * 0.022; g.lineCap = "round";
    g.beginPath(); g.moveTo(s * 0.08, s * 0.15); g.lineTo(s * 0.92, s * 0.11); g.stroke();
    if (state === 2) { g.lineWidth = s * 0.05; g.strokeStyle = "#ff4055"; g.strokeRect(s * 0.07, s * 0.22, s * 0.86, s * 0.26); }
    text(state === 2 ? "MALING!!" : "MALING", 0.35, state === 2 ? 0.185 : 0.2, "#ff4055", -0.07);
  }
  text("APRI", state === 0 ? 0.5 : 0.63, state === 0 ? 0.26 : 0.2, "#fffdf6");
  text("3 BULAN", state === 0 ? 0.78 : 0.84, 0.11, "#ffd85c");
}, 512);
const flat = (w: number, h: number, map: THREE.Texture, key: string) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon("#ffffff", { map, key }));
  m.castShadow = false; m.receiveShadow = false;
  return m;
};
function buildKoper() {
  const g = new THREE.Group();
  const shell = toon("#7cc3b0"), dark = toon("#3c6f63"), metal = toon("#c9ccd1");
  g.add(mesh(rbox(0.55, 0.72, 0.3, 0.07), shell, 0, 0.42, 0));
  for (const x of [-0.14, 0.14]) g.add(mesh(rbox(0.04, 0.7, 0.32, 0.015), dark, x, 0.42, 0));
  g.add(mesh(rbox(0.2, 0.05, 0.06, 0.02), dark, 0, 0.8, 0));
  for (const x of [-0.2, 0.2]) g.add(mesh(cyl(0.012, 0.012, 0.36, 8), metal, x * 0.6, 0.95, -0.11));
  g.add(mesh(rbox(0.3, 0.04, 0.05, 0.02), dark, 0, 1.13, -0.11));
  for (const x of [-0.22, 0.22]) for (const z of [-0.1, 0.1]) { const w = mesh(cyl(0.035, 0.035, 0.03, 12), toon("#2a2a2e"), x, 0.04, z); w.rotation.z = Math.PI / 2; g.add(w); }
  return g;
}
const mkPiggy = () => {
  const g = new THREE.Group();
  const pink = toon("#f29bb5"), dark = toon("#d9799a");
  const body = mesh(sphere(0.19), pink, 0, 0.21, 0); body.scale.set(1.25, 1, 1.05); g.add(body);
  const snout = mesh(cyl(0.065, 0.065, 0.07, 16), dark, 0.25, 0.21, 0); snout.rotation.z = Math.PI / 2; g.add(snout);
  for (const z of [-0.08, 0.08]) { const ear = mesh(sphere(0.05), dark, 0.13, 0.39, z); ear.scale.set(0.7, 1.2, 0.8); g.add(ear); }
  for (const x of [-0.11, 0.11]) for (const z of [-0.09, 0.09]) g.add(mesh(cyl(0.035, 0.035, 0.07, 10), dark, x, 0.035, z));
  g.add(mesh(sphere(0.016), toon("#2b2233"), 0.2, 0.28, 0.08));
  g.add(mesh(rbox(0.1, 0.012, 0.025, 0.005), toon("#3a2333"), -0.02, 0.402, 0));
  const tag = flat(0.24, 0.11, clothTex("kos-ep8-kedai", (c, s) => {
    c.fillStyle = "#fffdf6"; c.fillRect(0, 0, s, s); c.strokeStyle = "#e57aa0"; c.lineWidth = s * 0.06; c.strokeRect(s * 0.03, s * 0.03, s * 0.94, s * 0.94);
    c.save(); c.translate(s / 2, s * 0.54); c.scale(0.11 / 0.24, 1); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#3a2333"; c.font = `bold ${Math.round(s * 0.5)}px sans-serif`; c.fillText("KEDAI", 0, 0); c.restore();
  }, 256), "kos-ep8-kedai");
  tag.position.set(-0.02, 0.2, 0.202); g.add(tag);
  return g;
};
/** a phone that rides on a forearm; `upright` turns it back so the screen faces its owner whatever the arm does */
const mkPhone = (caseColor: string) => {
  const c = toon(caseColor);
  const slot = new THREE.Group(); slot.position.set(0, -0.3, 0.05); slot.scale.setScalar(1.35);
  const ph = mesh(rbox(0.18, 0.34, 0.03, 0.03), [c, c, c, c, c, toon("#a8ecd0")], 0, 0.1, 0.07);
  ph.rotation.x = -0.15; slot.add(ph);
  slot.add(mesh(rbox(0.05, 0.05, 0.012, 0.01), toon("#25222b"), -0.045, 0.2, 0.088));
  return slot;
};
const upright = (slot: THREE.Object3D, arm: ArmPose | undefined) => {
  const a = arm ?? {};
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-(a.swing ?? 0), 0, 0.12 + (a.raise ?? 0)));
  slot.quaternion.copy(q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-(a.bend ?? 0), 0, 0))).invert());
};
const buildTerrace = () => {
  const g = new THREE.Group();
  const wood = toon("#b98352"), leg = toon("#7a5230");
  const table = new THREE.Group(); table.position.set(...TABLE);
  table.add(mesh(rbox(1.0, 0.06, 0.6, 0.02), wood, 0, 0.72, 0));
  for (const x of [-0.42, 0.42]) for (const z of [-0.22, 0.22]) table.add(mesh(rbox(0.07, 0.7, 0.07, 0.01), leg, x, 0.35, z));
  // the kos router
  const white = toon("#f1f1ee");
  table.add(mesh(rbox(0.36, 0.07, 0.22, 0.02), white, -0.2, 0.79, -0.08));
  for (const x of [-0.33, -0.07]) { const a = mesh(cyl(0.012, 0.012, 0.3, 8), toon("#2b2233"), x, 0.96, -0.16); a.rotation.z = x < -0.2 ? 0.2 : -0.2; table.add(a); }
  for (const x of [-0.3, -0.24, -0.18]) { const d = mesh(sphere(0.012), toon("#5ee08a", { key: "ep8led" }), x, 0.8, 0.035); d.castShadow = false; table.add(d); }
  // her phone, face up; the lit screen is a second plate that is only shown while it glows
  const phone = new THREE.Group(); phone.position.set(0.22, 0.76, 0.05); phone.rotation.y = -0.3;
  phone.add(mesh(rbox(0.2, 0.024, 0.38, 0.01), toon("#e5487a"), 0, 0, 0));
  const dark = mesh(rbox(0.17, 0.004, 0.34, 0.001), toon("#1a1f3a"), 0, 0.014, 0);
  const lit = mesh(rbox(0.17, 0.004, 0.34, 0.001), new THREE.MeshBasicMaterial({ color: "#d8fff2" }), 0, 0.016, 0);
  dark.castShadow = false; lit.castShadow = false;
  phone.add(dark, lit);
  table.add(phone);
  const chair = new THREE.Group(); chair.position.set(...CHAIR); chair.rotation.y = 0.15;
  chair.add(mesh(rbox(0.66, 0.07, 0.6, 0.02), wood, 0, 0.44, 0));
  chair.add(mesh(rbox(0.66, 0.75, 0.07, 0.02), wood, 0, 0.85, -0.3));
  for (const x of [-0.28, 0.28]) for (const z of [-0.24, 0.24]) chair.add(mesh(rbox(0.06, 0.42, 0.06, 0.01), leg, x, 0.21, z));
  g.add(table, chair);
  return { g, phone, lit };
};
const buildUang = () => {
  const g = new THREE.Group();
  ["#e0667c", "#d9586f", "#e8748a", "#5b8fd6"].forEach((c, i) => {
    const b = mesh(rbox(0.3, 0.008, 0.14, 0.003), toon(c), 0, i * 0.01, 0);
    b.rotation.y = (i - 1.5) * 0.16; b.castShadow = false; g.add(b);
  });
  g.rotation.x = 0.9;
  return g;
};
const buildRoom = () => {
  const g = new THREE.Group(); g.position.set(...ROOM);
  const floor = mesh(new THREE.BoxGeometry(5.4, 0.1, 6.4), toon("#c79a6b"), 0, -0.05, 0); floor.receiveShadow = true; g.add(floor);
  g.add(mesh(new THREE.BoxGeometry(5.4, 3, 0.2), toon("#e9dcc8"), 0, 1.5, -3.0));
  g.add(mesh(rbox(1.7, 0.24, 3.1, 0.08), toon("#f3ede2"), 0, 0.12, -0.15));
  g.add(mesh(rbox(1.72, 0.06, 1.0, 0.03), toon("#8fc4a5"), 0, 0.25, 1.0));
  g.add(mesh(rbox(1.0, 0.16, 0.5, 0.07), toon("#bcd4ff"), 0, 0.32, -1.3));
  g.add(mesh(rbox(1.9, 0.02, 1.2, 0.01), toon("#e57aa0"), 1.75, 0.01, 0.9));
  // the glass on the floor: full
  const cup = new THREE.Group(); cup.position.set(-1.0, 0, -0.25);
  const tea = mesh(cyl(0.11, 0.085, 0.3, 24), toon("#c8742c"), 0, 0.16, 0); tea.castShadow = false; cup.add(tea);
  cup.add(mesh(cyl(0.125, 0.095, 0.36, 24), toon("#f4efe8", { transparent: true, opacity: 0.35 }), 0, 0.18, 0));
  const straw = mesh(cyl(0.013, 0.013, 0.5, 8), toon("#3fae5a"), 0.03, 0.42, 0); straw.rotation.z = -0.2; cup.add(straw);
  g.add(cup);
  const koper = buildKoper(); koper.position.set(-1.35, 0, 1.4); koper.rotation.y = 0.5; g.add(koper);
  return g;
};

// ---------- 3D scene ----------
const Scene: React.FC<{ f: number }> = ({ f }) => {
  const { scene, camera } = useThree();
  const world = useMemo(() => {
    const set = buildKos();
    set.ember.visible = false;
    const board = buildBoard();
    const faces = [0, 1, 2, 3].map((i) => { const m = flat(0.8, 0.8, boardTex(i), `kos-ep8-papan-${i}`); m.position.set(BOARD_AT[0], BOARD_AT[1], BOARD_AT[2] + 0.03); return m; });
    const terrace = buildTerrace();
    const koper = buildKoper();
    const uang = buildUang();
    const g = new THREE.Group();
    g.add(set.root, board.fixed, board.swing, ...faces, terrace.g, koper, uang, buildRoom());
    const post = set.root.children.filter((o) => Math.abs(o.position.x + 5.78) < 0.01 && Math.abs(o.position.z - 0.9) < 0.01);
    return { g, post, doors: set.doors, gateL: set.gateL, gateR: set.gateR, faces, terrace, koper, uang };
  }, []);
  const cast = useMemo(() => ({ apri: new Warga(APRI), endang: new Warga(BU_ENDANG), dina: new Warga({ ...DINA, prop: null }), isti: new Warga(ISTI), adit: new Warga(ADIT) }) as Record<Who, Warga>, []);
  const held = useMemo(() => {
    const pink = mkPhone("#e5487a"), teal = mkPhone("#4fb8c9"), apriPhone = mkPhone("#e5487a");
    cast.endang.foreL.add(pink, teal);
    cast.apri.foreL.add(apriPhone);
    // the piggy bank sits in the crook of Dina's left arm, kept level the same way as the phones
    const pig = new THREE.Group(); pig.position.set(0, -0.34, 0.08);
    const body = mkPiggy(); body.scale.setScalar(0.9); body.position.set(-0.14, -0.2, 0.16); pig.add(body);
    cast.dina.foreL.add(pig);
    return { pink, teal, apriPhone, pig };
  }, [cast]);
  const lights = useMemo(() => {
    const hemi = new THREE.HemisphereLight();
    const key = new THREE.DirectionalLight();
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    const c = key.shadow.camera as THREE.OrthographicCamera;
    c.left = -10; c.right = 10; c.top = 10; c.bottom = -10; c.near = 0.5; c.far = 40;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
    const rim = new THREE.DirectionalLight();
    const lamp = new THREE.PointLight("#ffd9a0", 0, 13, 2); lamp.position.set(3.1, 4.3, -0.5);
    const teras = new THREE.PointLight("#ffe2b0", 0, 8, 2); teras.position.set(0, 2.9, -3.3);
    const glow = new THREE.PointLight("#bff0e0", 0, 5, 2); glow.position.set(TABLE[0] + 0.25, 1.25, TABLE[2] + 0.2);
    const fill = new THREE.PointLight("#ffe2b0", 0, 9, 2); fill.position.set(8.2, 2.4, 3.4);   // a street lamp, for the shots at the gate
    const g = new THREE.Group(); g.add(hemi, key, key.target, rim, rim.target, lamp, teras, glow, fill);
    return { g, hemi, key, rim, lamp, teras, glow, fill };
  }, []);
  const fx = useMemo(() => ({
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 0.82, mipmapBlur: true }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
  }), []);

  const { s, d, k } = shotAt(f);
  const t = f / 30;
  const stage = s.cast(f, d, k);
  const pr: Props = s.props ? s.props(f, d, k) : {};

  // ---- look ----
  const L = LOOKS[s.look];
  const dim = s.look === "kamar" ? 1 - 0.85 * lightsOut(f) : 1;
  if (!(scene.background instanceof THREE.Color)) scene.background = new THREE.Color();
  (scene.background as THREE.Color).set(L.bg);
  if (!(scene.fog instanceof THREE.Fog)) scene.fog = new THREE.Fog(L.bg, L.fog[0], L.fog[1]);
  const fog = scene.fog as THREE.Fog; fog.color.set(L.bg); fog.near = L.fog[0]; fog.far = L.fog[1];
  const c0: V3 = s.look === "kamar" ? ROOM : [0, 0, 0];
  lights.hemi.color.set(L.hemi[0]); lights.hemi.groundColor.set(L.hemi[1]); lights.hemi.intensity = L.hemi[2] * dim;
  lights.key.color.set(L.key[0]); lights.key.intensity = L.key[1] * dim;
  lights.key.position.set(c0[0] + L.key[2][0], L.key[2][1], c0[2] + L.key[2][2]);
  lights.key.target.position.set(...c0); lights.key.target.updateMatrixWorld();
  lights.rim.color.set(L.rim[0]); lights.rim.intensity = L.rim[1] * dim;
  lights.rim.position.set(c0[0] - 7, 6, c0[2] - 8);
  lights.rim.target.position.set(...c0); lights.rim.target.updateMatrixWorld();
  lights.lamp.intensity = L.lamp; lights.teras.intensity = L.teras;
  const glow = pr.glow ?? 0;
  lights.glow.intensity = glow * 2.4;
  fx.bloom.intensity = L.bloom[0];
  (fx.bloom as unknown as { luminanceMaterial: { threshold: number } }).luminanceMaterial.threshold = L.bloom[1];

  // ---- camera ----
  const b = s.b ?? s.a, e = ease(k);
  const pos = lerp3(s.a.pos, b.pos, e), look = lerp3(s.a.look, b.look, e);
  const [sx, sy] = shake(f);
  const wx = s.wob ? Math.sin(f * 0.21) * 0.035 + Math.sin(f * 0.47) * 0.015 : 0, wy = s.wob ? Math.cos(f * 0.17) * 0.03 : 0;
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(pos[0] + sx + wx, pos[1] + sy + wy, pos[2]);
  cam.fov = lerp(s.a.fov, b.fov, e);
  cam.updateProjectionMatrix();
  cam.lookAt(look[0] + sx * 0.5, look[1] + sy * 0.5, look[2]);

  // ---- props ----
  const phone = pr.phone ?? "endang";
  const pig = pr.pig ?? true;
  held.pink.visible = phone === "endang";
  held.teal.visible = phone === "dina";
  held.apriPhone.visible = phone === "apri";
  held.pig.visible = pig;
  world.terrace.phone.visible = phone === "meja";
  world.terrace.lit.visible = glow > 0.5;
  const bs = pr.board ?? boardAt(f);
  world.faces.forEach((m, i) => { m.visible = i === bs; m.scale.setScalar(i === bs && pr.boardPop !== undefined ? interpolate(f, [pr.boardPop, pr.boardPop + 4, pr.boardPop + 8], [1.25, 0.97, 1], CL) : 1); });
  world.koper.visible = !!pr.koper;
  if (pr.koper) { world.koper.position.set(...pr.koper.pos); world.koper.rotation.set(...(pr.koper.rot ?? [0, 0, 0])); }
  world.uang.visible = !!pr.uang;
  if (pr.uang) world.uang.position.set(...pr.uang);
  world.doors.forEach((leaf, i) => { leaf.rotation.y = pr.doors && (i === 1 || i === 2) ? -1.15 * pr.doors[i - 1] : 0; });
  world.post.forEach((o) => { o.visible = !pr.tangga; });
  world.gateL.rotation.y = pr.gate ? 1.3 : 0;
  world.gateR.rotation.y = pr.gate ? -1.3 : 0;
  lights.fill.intensity = pr.gate ? 9 : 0;

  // ---- cast ----
  WHO.forEach((who, i) => {
    const w = cast[who];
    const a = stage[who];
    w.root.visible = !!a;
    if (!a) return;
    const base = a.walk !== undefined ? walkPose(a.walk, 1.1) : idlePose(t, i * 1.7);
    const def: Pose = {};
    if (who === "apri") def.armR = CUP;
    if (who === "endang") { def.armR = REST; if (phone === "endang" || phone === "dina") def.armL = PHONE; }
    if (who === "isti") def.armR = FILM;
    if (who === "dina" && pig) { def.armL = PIG_L; def.armR = PIG_R; }
    const pose: Pose = { ...base, ...def, ...a.pose, turn: a.turn ?? 0 };
    if (a.sit !== undefined) { pose.bob = -0.05; pose.legL = a.sit; pose.legR = a.sit; }
    w.root.rotation.set(0, 0, 0);
    w.setPose(pose);
    if (a.lie !== undefined) w.root.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a.lie).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2));
    w.root.position.set(...a.pos);
    w.handR.visible = !a.noProp;
    w.setFace(a.expr, talking(who, f), a.blink ?? (a.expr === "terpesona" || a.expr === "ketawa" ? 0 : blinkAt(f, i)));
    if (who === "apri") { w.setTea(teaAt(f)); upright(held.apriPhone, pose.armL); }
    if (who === "endang") { upright(held.pink, pose.armL); upright(held.teal, pose.armL); }
    if (who === "dina") upright(held.pig, pose.armL);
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
  [K.MALING + 4, "thud", 0.55], [K.MALING + 4, "scratch", 0.35], [K.KOPER1, "whoosh", 0.3], [K.APRI2 + 2, "womp", 0.4], [K.SEPAKAT, "whoosh", 0.25],
  [K.KEMARIN, "whoosh", 0.3], [K.NUNGGAK, "thud", 0.35], [K.DOMPET, "pop", 0.35], [K.DOMPET + 14, "tetot", 0.35], [K.PIN, "whoosh", 0.25],
  [K.LIVE1, "notif", 0.45], [K.LIVE1 + 8, "pop", 0.25], [K.LIVE1 + 17, "pop", 0.25], [K.LIVE1 + 26, "pop", 0.25], [K.LIVE1 + 35, "pop", 0.25],
  [K.ADIT1, "whoosh", 0.35], [K.ADIT1 + 16, "pop", 0.4], [K.ADIT1 + 26, "pop", 0.4],
  [K.LEMPAR + 3, "whoosh", 0.45], [K.LEMPAR + 24, "thud", 0.6], [K.LEMPAR + 30, "dug", 0.4], [K.KELUAR, "dug", 0.35],
  [K.TURUN, "chime", 0.3], [K.JAMIN + 2, "kaching", 0.4], [K.CELENG, "whoosh", 0.2], [K.HABIS + 12, "srooot", 0.5],
  [K.HARI + 2, "pop", 0.4], [K.HARI + 13, "pop", 0.4], [K.HARI + 26, "pop", 0.4], [K.SEMBUNYI, "whoosh", 0.25],
  [W("j12", "pintu") - 3, "tektek", 0.5], [W("j12", "dobel") - 3, "tektek", 0.55],
  [K.SALDO + 12, "notif", 0.5], [K.SALDO + 14, "thud", 0.4], [K.SENTUH, "whoosh", 0.25], [K.KOMPLOT, "dug", 0.35],
  [K.LAYAR + 2, "notif", 0.5], [K.OTP + 4, "tit", 0.5], [W("j16", "OTP") + 12, "notif", 0.5], [W("j17", "inget") - 2, "ding", 0.4],
  [K.PAMER, "whoosh", 0.3], [K.KATANYA, "pop", 0.35], [W("j17", "dibuka") - 4, "pop", 0.35],
  [K.MALAM4, "whoosh", 0.3], [K.ACARA, "thud", 0.3],
  [K.SETELAN, "pop", 0.35], [K.IZIN, "tit", 0.45], [K.IZIN + 12, "whoosh", 0.2], [K.SMS, "tit", 0.45], [K.DAFTAR, "whoosh", 0.2], [K.DAFTAR + 6, "pop", 0.3], [K.DAFTAR + 16, "pop", 0.3], [W("j20", "boleh"), "pop", 0.3],
  [K.ADA, "whoosh", 0.25], [K.LINGKAR, "thud", 0.5], [K.LINGKAR, "scratch", 0.3], [K.PERSIS, "whoosh", 0.25], [K.PERSIS + 14, "thud", 0.45],
  [K.KOTAK + 6, "notif", 0.4], [K.KOTAK + 18, "notif", 0.4], [K.KOTAK + 30, "notif", 0.4],
  [K.TERUS + 2, "pop", 0.35], [K.TERUS + 18, "pop", 0.35], [W("j24", "malingnya") - 4, "thud", 0.4], [K.JEMPOL + 4, "womp", 0.45],
  [K.NOLEH, "whoosh", 0.3], [W("j25", "ganti") - 2, "ding", 0.45], [K.RALAT, "whoosh", 0.35], [K.RALAT + 30, "pop", 0.4], [K.RALAT + 44, "pop", 0.4],
  [K.PESAWAT + 10, "tit", 0.45], [K.HAPUS + 10, "tit", 0.45], [K.HAPUS + 16, "poof", 0.5], [K.TELEPON + 2, "tit", 0.4], [K.TELEPON + 30, "chime", 0.4],
  [K.SELAMAT, "ding", 0.35], [K.TUNJUK + 2, "whoosh", 0.3], [K.MAAF, "thud", 0.3], [K.TUNDUK + 4, "womp", 0.35],
  [K.BALIK + 16, "kaching", 0.4], [K.SENYUM + 10, "kaching", 0.35], [K.NAIK + 4, "chime", 0.45],
  [S("j31") - 6, "poof", 0.5], [W("j31", "tunggakan") - 2, "tetot", 0.3], [K.PADAM, "tit", 0.45],
  [K.END, "sting", 0.5], [K.END + 8, "pop", 0.4], [K.END + 15, "pop", 0.4], [K.END + 22, "ding", 0.4],
];
/** crickets at night, birds by day: one stretch per run of shots with the same sky */
const BEDS = (() => {
  const out: { from: number; to: number; name: string }[] = [];
  SHOTS.forEach((sh, i) => {
    const to = i + 1 < SHOTS.length ? SHOTS[i + 1].from : K.END;
    const name = sh.look === "siang" || sh.look === "pagi" ? "burung" : "jangkrik";
    const last = out[out.length - 1];
    if (last && last.name === name) last.to = to; else out.push({ from: sh.from, to, name });
  });
  return out;
})();
// Music stays low on purpose: a trending sound can be laid over the upload without the two fighting.
// The accusation gets the drone, not the cheerful loop; the three-day montage has no music at all. The cheerful loop only
// comes in once the truth is out (Adit's "RALAT!").
const MUSIC: [number, number, string, number][] = [
  [0, K.SEPI, "tegang", 0.2], [K.TENGAH, K.MALAM4, "tegang", 0.26], [K.SETELAN, K.NOLEH, "tegang", 0.22], [K.RALAT, K.END, "bgm", 0.1],
];

export const KosEp8: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { s } = shotAt(frame);
  const L = LOOKS[s.look];
  const vol = (base: number, len: number, fadeIn = 12, fadeOut = 12) => (fr: number) => base * interpolate(fr, [0, fadeIn, len - fadeOut, len], [0, 1, 1, 0], CL);
  const in3d = frame < K.END;
  return (
    <AbsoluteFill style={{ background: "#10152f" }}>
      <AbsoluteFill style={{ filter: s.bw ? "grayscale(1) contrast(1.1)" : undefined }}>
        <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 38, near: 0.1, far: 200 }}>
          <Scene f={frame} />
        </ThreeCanvas>
      </AbsoluteFill>
      {in3d && L.vig && <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 60% at 50% 48%, rgba(${L.vig.replace(/,[^,]+$/, "")},0) 55%, rgba(${L.vig}) 100%)` }} />}
      {s.look === "kamar" && <AbsoluteFill style={{ background: "#070814", opacity: 0.5 * lightsOut(frame) }} />}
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
          <Audio src={sfx(b.name)} loop volume={vol(b.name === "burung" ? 0.26 : 0.24, b.to - b.from, 8, 8)} />
        </Sequence>
      ))}
      {MUSIC.map(([from, to, name, v]) => (
        <Sequence key={from} from={from} durationInFrames={to - from}>
          <Audio src={sfx(name)} loop volume={vol(v, to - from, 15, 15)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
