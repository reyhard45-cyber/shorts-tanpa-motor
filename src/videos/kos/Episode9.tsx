// "Kos Bu Endang" Ep 9 "Seratus Gelas, Nol Rupiah" (pola cerita tuduhan): Dina and Apri sell a hundred cups at the gang's
// drink contest, the money that came in is Rp0, and the one who calls them cheats is the one who stuck his own payment
// code over theirs. Told by Apri in voice-over ("narasi" lines: his mouth stays shut) with a handful of spoken lines.
// Frame 0 has to explain itself with the sound off: the two sellers, a hundred empty cups, "UANG MASUK: Rp0".
// Motion is kept slower than Ep 8 on purpose (user note: "gerakan gaperlu terlalu cepat"): gentle pushes, long eases.
// Timing: Episode9Time.ts. Set and props: Episode9Set.ts. 2D layers: Episode9UI.tsx. Voices: tools/voice_kos_ep9.py.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { ADIT, APRI, BANG_DODI, BU_ENDANG, DINA, ISTI, PAK_HENDAR, REZA, WARGA_GANG } from "../warga/cast";
import { Expr } from "../warga/face";
import { ArmPose, Pose, Warga, blinkAt, idlePose, walkPose } from "../warga/rig";
import { buildKos } from "./set";
import { buildBoard } from "./EpisodeV3";
import { CL, E, K, S, TOTAL, V3, W, bump, ease, lerp, lerp3, mixArm, pulse, seg, talking, voice } from "./Episode9Time";
import { buildAmplop, buildGang, buildUang, buildWarung, flat, kosBoardTex, mkPhone, mkPiggy, mkStandee, upright } from "./Episode9Set";
import { Overlays } from "./Episode9UI";

export const KOS_EP9_FRAMES = TOTAL;

type Who = "apri" | "endang" | "dina" | "isti" | "adit" | "reza" | "dodi" | "hendar" | "x1" | "x2" | "x3" | "x4" | "x5";
const WHO: Who[] = ["apri", "endang", "dina", "isti", "adit", "reza", "dodi", "hendar", "x1", "x2", "x3", "x4", "x5"];
const BUYERS: Who[] = ["x1", "x2", "x3", "x4", "x5", "hendar"];

// ---------- places ----------
const GX = 80;                              // the gang is built here; the kos courtyard stays at the origin
const WX = 160;                             // the night warung
const gp = (x: number, y: number, z: number): V3 => [GX + x, y, z];
const wp = (x: number, y: number, z: number): V3 => [WX + x, y, z];
// Dina's stall (x = -4.2): the sellers stand behind the table, talkers in front of it
const DS = gp(-4.94, 0, -3.35);
const AS = gp(-3.46, 0, -3.35);
const MID = gp(-4.2, 0, -3.35);
const KA = gp(-3.95, 0, -3.3);              // the cashier, and whoever stands at the end of the table
const KB = gp(-2.5, 0, -3.0);
const FA = gp(-4.95, 0, -1.3);
const FB = gp(-3.45, 0, -1.3);
// the committee, in the middle
const BE = gp(0.25, 0, -2.4);               // Bu Endang, the score board over her shoulder
const EBS = gp(0.1, 0, -2.75);              // at the board, to strike a name out (left of it: the names stay readable)
const CA = gp(-0.75, 0, -1.3);
const CB = gp(0.75, 0, -1.3);
const AG = gp(0, 0, 0.5);                   // the whole gang in one tall frame: the accused in front, the rest behind
const IG = gp(-1.7, 0, -1.8);
const DG = gp(1.2, 0, 2.2);                 // front right, half turned to the accused
const EG = gp(1.7, 0, -1.8);
const KG = gp(-1.4, 0, 2.3);                // Adit, front left: short enough to hide nobody's face
// Bang Dodi's stall (x = 5)
const DD = gp(5.0, 0, -3.35);
const TA = gp(4.25, 0, -1.3);
const TB = gp(5.75, 0, -1.3);
// the kos courtyard (this morning)
const A2: V3 = [-0.75, 0, -1.2];
const E2: V3 = [0.75, 0, -1.2];
const BOARD_AT: V3 = [2.6, 2.76, -2.25];
// the warung
const WA = wp(-0.75, 0, -1.2);
const WH = wp(0.95, 0, -1.2);

// ---------- arms ----------
const CUP: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.4 };
const SIP: ArmPose = { swing: 0.95, raise: 0.05, bend: 1.9 };
const PHONE: ArmPose = { swing: 0.75, raise: 0, bend: 1.45 };
const NEAR: ArmPose = { swing: 1.0, raise: 0.02, bend: 1.95 };      // the phone right in front of the face
const SHOW: ArmPose = { swing: 1.05, raise: 0.12, bend: 0.7 };      // holding a screen out for someone to see
const REST: ArmPose = { swing: 0.25, raise: 0.08, bend: 0.55 };
const POINT: ArmPose = { swing: 1.42, raise: 0.05, bend: 0.12 };
const HUG: ArmPose = { swing: 0.7, raise: -0.05, bend: 1.75 };
const FILM: ArmPose = { swing: 0.95, raise: 0.1, bend: 1.25 };
const UP: ArmPose = { swing: 0.3, raise: 2.2, bend: 0.6 };
const KOPI: ArmPose = { swing: 0.4, raise: 0, bend: 1.4 };
const HOLD: ArmPose = { swing: 0.5, raise: 0.05, bend: 1.2 };       // Bang Dodi, phone at his chest
const PIG_L: ArmPose = { swing: 0.75, raise: 0, bend: 1.25 };
const PIG_R: ArmPose = { swing: 0.7, raise: -0.05, bend: 1.3 };
const GIVE: ArmPose = { swing: 1.0, raise: 0.2, bend: 0.5 };
const DOWN: ArmPose = { swing: 0.1, raise: 0.05, bend: 0.2 };
const SIDE: ArmPose = { swing: 0.1, raise: 1.35, bend: 0.1 };       // straight out to the side: "that one!"
const BOARD: ArmPose = { swing: 1.75, raise: 0.1, bend: 0.2 };      // a hand up at the score board
const wag = (t: number): ArmPose => ({ swing: 0.9, raise: 0.2, bend: 1.2 + Math.sin(t * 9) * 0.2 });

// ---------- shots ----------
type Act = { pos: V3; turn?: number; expr: Expr; pose?: Pose; sit?: number; walk?: number; blink?: number; noProp?: boolean };
type Stage = Partial<Record<Who, Act>>;
/** skor: 0 as announced, 1 Dina & Apri struck out, 2 Dodi struck out too, 3 the corrected ranking.
 *  phone: Bu Endang holds Dina's phone ("dina") or Bang Dodi's ("dodi"). show: who holds a screen out.
 *  standee: where the payment code stand is: "meja" on the table, "cek" in Apri's hands facing him, "angkat" held out,
 *  "lepas" held out with the sticker off, "bersih" back on the table with the sticker off. */
type Standee = "meja" | "cek" | "angkat" | "lepas" | "bersih";
type Props = { skor?: number; skorPop?: number; phone?: "dina" | "dodi"; show?: Who[]; pig?: boolean; uang?: V3; amplop?: { pos: V3; rot?: V3 }; standee?: Standee; glow?: number; trofi?: number; apriPhone?: boolean };
type Cam = { pos: V3; look: V3; fov: number };
type LookName = "sore" | "pagi" | "malam";
type Shot = { from: number; look: LookName; a: Cam; b?: Cam; wob?: boolean; cast: (f: number, d: number, k: number) => Stage; props?: (f: number, d: number, k: number) => Props };

const around = (target: V3, ang: number, dist: number, y: number, lookY: number, fov: number): Cam => ({
  pos: [target[0] + Math.sin(ang) * dist, y, target[2] + Math.cos(ang) * dist], look: [target[0], lookY, target[2]], fov,
});
const push = (c: Cam, k = 0.955): Cam => ({ ...c, pos: lerp3(c.look, c.pos, k) });
/** close-up of someone standing at `p`. `up` lowers the face in the frame (room for a caption), `h` is for tall or short people */
const cu = (p: V3, ang: number, d = 5.3, up = 0, h = 0): Cam => around(p, ang, d, p[1] + 1.7 + up + h, p[1] + 1.55 + up + h, 30);
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2];
const two = (a: V3, b: V3, d = 9.4): Cam => around(mid(a, b), 0, d, 1.7, 1.3, 32);

// the opening frame, top to bottom: the two hook lines, the stall's name, two faces, a hundred empty cups, the price
const HOOK: Cam = { pos: gp(-4.2, 2.25, 6.7), look: gp(-4.2, 1.92, -2.6), fov: 32 };
const TWO_S = two(DS, AS, 9.2);
const KASIR2 = around(gp(-3.25, 0, -3.15), 0, 9.0, 1.7, 1.3, 32);
const TWO_D = two(FA, FB);
const TWO_C = two(CA, CB);
const TWO_B = two(TA, TB);
const TWO_K = two(A2, E2);
const TWO_W = two(WA, WH);
const MEJA: Cam = { pos: gp(-4.2, 3.6, 2.7), look: gp(-4.2, 1.4, -2.9), fov: 44 };   // down at the table: sold out
const SCORE: Cam = { pos: gp(0.95, 1.95, 4.6), look: gp(0.95, 1.9, -3.2), fov: 36 };
const SCORE_CU: Cam = { pos: gp(1.45, 2.05, 2.7), look: gp(1.45, 2.0, -3.3), fov: 30 };
const GROUP: Cam = { pos: gp(0, 3.3, 11.0), look: gp(0, 1.15, -0.4), fov: 40 };
const SPANDUK: Cam = { pos: gp(0, 2.2, 11.5), look: gp(0, 2.65, -4), fov: 34 };
const STALL_B = around(gp(5.0, 0, -3.0), -0.1, 8.8, 1.9, 1.62, 32);
const STALL_B_FAR = around(gp(5.0, 0, -2.4), 0.22, 10.8, 2.1, 1.25, 34);
const TERMOS: Cam = { pos: gp(6.2, 1.75, 0.6), look: gp(5.45, 1.0, -2.6), fov: 30 };
const ARCH: Cam = { pos: gp(-21.2, 1.35, 0.5), look: gp(-14.5, 1.3, 0.2), fov: 44 };
const QR_CAM: Cam = { pos: gp(-4.05, 1.45, -0.55), look: gp(-4.2, 1.12, -2.4), fov: 30 };
const TABLE_D: Cam = { pos: gp(-3.4, 2.15, -0.1), look: gp(-3.85, 1.12, -2.75), fov: 30 };
const CEK_CAM: Cam = { pos: gp(-4.12, 1.62, 0.6), look: gp(-4.2, 1.26, -2.6), fov: 30 };
const TAS_CAM: Cam = { pos: gp(-5.1, 1.7, -0.5), look: gp(-5.52, 1.3, -3.5), fov: 32 };   // the bag on the pole
const REPLAY: Cam = { pos: gp(1.5, 1.7, -1.2), look: gp(-4.2, 1.15, -2.15), fov: 34 };   // from the side: the table, and who leans over it
const BOARD_CU: Cam = { pos: [2.3, 2.7, 1.2], look: [2.6, 2.74, -2.25], fov: 30 };
const PIG_K: Cam = { pos: [A2[0] + 0.9, 1.55, A2[2] + 3.8], look: [A2[0] + 0.5, 1.15, A2[2] + 0.4], fov: 30 };
const PIG_G: Cam = { pos: [FA[0] + 0.9, 1.55, FA[2] + 3.8], look: [FA[0] + 0.5, 1.15, FA[2] + 0.4], fov: 30 };

const P = (pos: V3, turn: number, expr: Expr, pose: Pose = {}, extra: Partial<Act> = {}): Act => ({ pos, turn, expr, pose, ...extra });
const NONE = (): Stage => ({});
const aditArch = (expr: Expr) => (f: number, d: number): Stage => {
  const pos = lerp3(gp(-11.4, 0, 0.2), gp(-15.0, 0, 0.2), ease(seg(d, 0, 16)));
  const hop = d > 14 ? Math.abs(Math.sin(d * 0.3)) * 0.1 : 0;
  return { adit: P([pos[0], hop, pos[2]], -Math.PI / 2 + 0.15, expr, d < 16 ? {} : { armL: { swing: 1.2, raise: 0.25, bend: 1.9 }, armR: { swing: 0.5, raise: 1.7, bend: 0.3 }, leanFwd: 0.12 }, d < 16 ? { walk: d / 6 } : {}) };
};
/** the gang lined up against whoever stands accused */
const tuduh = (f: number): Stage => ({
  apri: P(gp(-0.64, 0, 0.5), 0.1, "sedih", { headNod: 0.2 }),
  dina: P(gp(0.64, 0, 0.4), -0.1, "sedih", { headNod: 0.14, headTurn: -0.1 }),
  isti: P(IG, 0.4, "kaget", { headTurn: 0.25 }),
  dodi: P(EG, -0.45, "licik", { armL: POINT, headTurn: -0.2, leanFwd: 0.06 }),
  adit: P(KG, 0.9, "licik", { headTurn: -0.5, armL: SIDE, bob: Math.abs(Math.sin(f / 30 * 4)) * 0.03 }),
});
const balik = (f: number): Stage => ({
  dodi: P(AG, 0, "panik", { headNod: 0.16, armR: HUG, headTurn: 0.16 * Math.sin(f * 0.08) }),
  isti: P(IG, 0.4, "kaget", { headTurn: 0.25 }),
  apri: P(DG, -1.05, "netral", { headTurn: -0.15 }),
  endang: P(EG, -0.45, "kesal", { headTurn: -0.25, armR: REST }),
  adit: P(KG, 0.9, "kaget", { headTurn: -0.5, armL: SIDE }),
});
const sellers = (dina: Expr, apri: Expr, f: number): Stage => ({
  dina: P(DS, 0.15, dina, { armL: { swing: 0.7, raise: 0, bend: 1.2 + Math.sin(f * 0.22) * 0.18 }, armR: { swing: 0.7, raise: 0, bend: 1.2 - Math.sin(f * 0.22) * 0.18 }, headNod: 0.2 }),
  apri: P(AS, -0.1, apri, {}),
});

const SHOTS: Shot[] = [
  // ===== Babak 1: the accusation =====
  // the hook: readable with the sound off
  { from: 0, look: "sore", a: HOOK, b: push(HOOK, 0.97),
    cast: () => ({ dina: P(DS, 0.12, "kaget", { headTurn: 0.08 }, { blink: 0 }), apri: P(AS, -0.12, "kaget", { headTurn: -0.08, leanFwd: -0.05 }, { blink: 0 }) }) },
  { from: K.BACA, look: "sore", a: cu(BE, 0.14, 5.5, 0.1), b: cu(BE, 0.14, 5.25, 0.1),
    cast: (f) => ({ endang: P(BE, 0.05, f < W("k01", "nol") - 5 ? "malas" : "kesal", { headNod: 0.22 * (1 - ease(seg(f, W("k01", "nol") - 12, W("k01", "nol")))), armL: PHONE }) }), props: () => ({ phone: "dina" }) },
  { from: K.APRI2, look: "sore", a: MEJA, b: push(MEJA, 0.95),
    cast: () => ({ dina: P(DS, 0.15, "sedih", { headNod: 0.3 }), apri: P(AS, -0.15, "panik", { headNod: 0.26 }) }) },
  { from: K.RP0, look: "sore", a: TWO_S, b: push(TWO_S, 0.965),
    cast: (f) => ({ dina: P(DS, 0.15, "sedih", { headNod: 0.18, headTurn: 0.1 }), apri: P(AS, -0.15, f < W("k02", "nol") - 3 ? "kaget" : "panik", { headTurn: -0.1 }) }) },
  { from: K.DIBILANG, look: "sore", a: GROUP, b: push(GROUP, 0.965), cast: tuduh },
  { from: K.DODI3, look: "sore", a: STALL_B, b: push(STALL_B, 0.965),
    cast: (f, d) => ({ dodi: P(DD, -0.4, "licik", { armL: mixArm(DOWN, POINT, ease(seg(d, 2, 14))), leanFwd: 0.1 * bump(d, 2, 24), headTurn: -0.2 }) }) },
  { from: K.CURANG3, look: "sore", a: cu(DD, -0.2, 5.3, 0.1, 0.12), b: cu(DD, -0.2, 5.05, 0.1, 0.12),
    cast: (f) => ({ dodi: P(DD, 0.25, "kesal", { armL: { ...POINT, raise: 0.05 + Math.sin(f * 0.3) * 0.03 }, headTurn: 0.3, leanFwd: 0.06 }) }) },
  { from: K.ATURAN4, look: "sore", a: cu(BE, 0.14, 5.5, 0.1), b: cu(BE, 0.14, 5.2, 0.1),
    cast: (f) => {
      const firm = ease(seg(f, W("k04", "Nol") - 8, W("k04", "Nol") + 4));
      return { endang: P(BE, 0.05, firm < 0.5 ? "netral" : "kesal", { headTurn: 0.22 * Math.sin((f - K.ATURAN4) * 0.09) * (1 - firm), headNod: 0.12 * (1 - firm), armL: PHONE }) };
    }, props: () => ({ phone: "dina" }) },
  { from: K.CORET, look: "sore", a: SCORE, b: push(SCORE, 0.97),
    cast: (f) => ({ endang: P(EBS, 0.85, "kesal", { armL: { ...BOARD, swing: 1.75 + bump(f, W("k04", "Coret") + 1, 14) * 0.25 }, headNod: -0.12, headTurn: 0.3 }) }),
    props: () => ({ skorPop: W("k04", "Coret") + 4 }) },
  { from: K.LIVE1, look: "sore", wob: true, a: TWO_S, b: push(TWO_S, 0.97),
    cast: () => ({ dina: P(DS, 0.15, "sedih", { headNod: 0.24 }), apri: P(AS, -0.15, "panik", { armL: UP, headTurn: -0.1 }) }) },
  { from: K.ADIT1, look: "sore", a: ARCH, cast: aditArch("ketawa") },

  // ===== Babak 2: what it costs (this morning) =====
  { from: K.POSTER, look: "pagi", a: SPANDUK, b: push(SPANDUK, 0.97),
    cast: (f, d) => ({ endang: P(BE, 0.1, "senyum", { armR: wag(f / 30) }), adit: P(gp(-2.4 + d * 0.022, 0, -1.4), 1.3, "senyum", {}, { walk: d / 9 }) }) },
  { from: K.TUNGGAK, look: "pagi", a: BOARD_CU, b: push(BOARD_CU, 0.95), cast: NONE },
  { from: K.BATAS, look: "pagi", a: cu(A2, 0.12, 5.4, 0.25), b: cu(A2, 0.12, 5.15, 0.25),
    cast: (f) => ({ apri: P(A2, 0.1, "panik", { headNod: -0.1, squash: 0.03 * ease(seg(f, K.BATAS + 6, K.BATAS + 30)) }) }) },
  { from: K.MODAL, look: "pagi", a: TWO_K, b: push(TWO_K, 0.965),
    cast: () => ({ dina: P(A2, 0.4, "senyum", { headTurn: 0.25 }), apri: P(E2, -0.4, "kaget", { headTurn: -0.25, leanFwd: -0.06 }) }), props: () => ({ pig: true }) },
  { from: K.CELENG, look: "pagi", a: PIG_K, b: push(PIG_K, 0.93), cast: () => ({ dina: P(A2, 0.3, "netral") }),
    props: (f, d) => ({ pig: true, uang: [A2[0] + 0.3, lerp(1.22, 1.66, ease(seg(d, 8, 34))), A2[2] + 0.42] }) },
  { from: K.ATURAN8, look: "pagi", a: cu(BE, 0.14, 5.5, 0.1), b: cu(BE, 0.14, 5.25, 0.1),
    cast: (f) => ({ endang: P(BE, 0.05, "senyum", { armR: wag(f / 30), headTilt: 0.06 }) }) },
  { from: K.QRIS8, look: "pagi", a: QR_CAM, b: push(QR_CAM, 0.93), cast: (f) => sellers("senyum", "senyum", f) },
  { from: K.MENANG8, look: "pagi", a: SCORE, b: push(SCORE, 0.97),
    cast: (f, d) => ({ endang: P(EBS, 0.5, "senyum", { armL: mixArm(REST, BOARD, ease(seg(d, 4, 18))), headTurn: -0.3, headTilt: 0.06 }) }) },
  { from: K.KASIR, look: "pagi", a: cu(AS, -0.1, 5.4, 0.1), b: cu(AS, -0.1, 5.15, 0.1),
    cast: (f) => ({ apri: P(AS, -0.05, "senyum", { headTilt: 0.06, bob: bump(f, K.KASIR + 6, 16) * 0.04 }) }) },
  // one buyer after another holds a screen out; he nods at each
  { from: K.TIAP, look: "pagi", a: KASIR2, b: push(KASIR2, 0.97),
    cast: (f, d) => {
      const per = (K.TAS - K.TIAP) / 3;
      const n = Math.min(2, Math.floor(d / per)), u = d - n * per;
      const who = BUYERS[n];
      const slide = ease(seg(u, 0, 10)) - ease(seg(u, per - 8, per));
      const out: Stage = { apri: P(KA, 0.75, "senyum", { headTurn: 0.2, headNod: 0.26 * bump(u, 14, 14) }) };
      out[who] = P([KB[0] + (1 - slide) * 1.6, 0, KB[2]], -0.85, "senyum", { armL: SHOW, headTurn: -0.2 }, slide < 1 ? { walk: u / 6 } : {});
      return out;
    } },
  { from: K.TAS, look: "pagi", a: TAS_CAM, b: push(TAS_CAM, 0.93),
    cast: (f) => ({ dina: { ...sellers("senyum", "senyum", f).dina!, pos: gp(-4.45, 0, -3.35), turn: 0.5 } }) },
  // back to this afternoon
  { from: K.DIAM, look: "sore", a: around(gp(-4.3, 0, -3.2), 0.16, 8.8, 1.8, 1.3, 32), b: around(gp(-4.3, 0, -3.2), 0.16, 8.3, 1.8, 1.3, 32),
    cast: () => ({ dina: P(DS, 0.2, "sedih", { headNod: 0.3 }) }) },
  { from: W("k10", "Dia") - 4, look: "sore", a: cu(DS, 0.12, 5.3, 0.12), b: cu(DS, 0.12, 5.0, 0.12),
    cast: () => ({ dina: P(DS, 0.12, "sedih", { headNod: 0.26 }, { blink: 0 }) }) },
  { from: K.SEREM, look: "sore", a: cu(AS, -0.12, 5.4, 0.2), b: cu(AS, -0.12, 5.1, 0.2),
    cast: (f) => ({ apri: P(AS, -0.1, "sedih", { headTurn: 0.35, armR: mixArm(CUP, SIP, pulse(f, K.SEREM + 6, K.SEREM + 44, 10)), headNod: 0.08 }) }) },

  // ===== Babak 3: the mystery =====
  { from: K.DODI11, look: "sore", a: cu(DD, -0.08, 5.5, 0.2, 0.12), b: cu(DD, -0.08, 5.25, 0.2, 0.12),
    cast: (f, d) => ({ dodi: P(DD, 0, "ketawa", { armR: mixArm(HOLD, { swing: 1.2, raise: 0.4, bend: 0.5 }, ease(seg(d, 2, 16))), bob: Math.abs(Math.sin(f * 0.16)) * 0.025 }) }) },
  { from: K.EMPAT, look: "sore", a: STALL_B, b: push(STALL_B, 0.965),
    cast: (f, d) => ({ dodi: P(DD, 0.3, "licik", { armL: mixArm(DOWN, { swing: 0.9, raise: 0.5, bend: 0.4 }, ease(seg(d, 4, 18))), headTurn: 0.25, headTilt: -0.06 }) }),
    props: (f, d) => ({ trofi: 0.5 * bump(d, 14, 40) }) },
  { from: K.SKOR12, look: "sore", a: SCORE_CU, b: push(SCORE_CU, 0.95), cast: NONE },
  { from: K.SEPI12, look: "sore", a: STALL_B_FAR, b: push(STALL_B_FAR, 0.965),
    cast: (f) => ({ dodi: P(DD, 0.1, "malas", { armR: HOLD, headNod: 0.24, headTilt: 0.05 * Math.sin(f * 0.05) }) }) },
  { from: K.TERMOS, look: "sore", a: TERMOS, b: push(TERMOS, 0.93), cast: NONE },
  { from: K.REZA13, look: "sore", a: TWO_D, b: push(TWO_D, 0.965),
    cast: (f, d) => {
      const u = ease(seg(d, 0, 18));
      return { apri: P(FA, 0.45, "sedih", { headTurn: 0.25, headNod: 0.14 * (1 - u) }), reza: P([lerp(FB[0] + 1.5, FB[0], u), 0, FB[2]], -0.5, "senyum", { headTurn: -0.25, armL: mixArm(DOWN, SHOW, ease(seg(f, K.BUKTI - 8, K.BUKTI + 6))) }, u < 1 ? { walk: d / 8 } : {}) };
    }, props: (f) => ({ show: f >= K.BUKTI - 8 ? ["reza"] : [] }) },
  { from: K.BUKTI, look: "sore", a: cu(FB, -0.1, 5.7, 0.25, 0.2), b: cu(FB, -0.1, 5.45, 0.25, 0.2),
    cast: (f) => ({ reza: P(FB, -0.15, f < W("k13", "Berhasil") - 3 ? "senyum" : "ketawa", { armL: SHOW, headTilt: 0.06 }) }), props: () => ({ show: ["reza"] }) },
  // (K.STRUK .. K.CEK: the receipt, full screen)
  { from: K.CEK, look: "sore", a: CEK_CAM, b: push(CEK_CAM, 0.93),
    cast: (f, d) => ({ apri: P(gp(-4.2, 0, -3.25), 0, "malas", { leanFwd: 0.42 * ease(seg(d, 0, 22)), headNod: 0.2, headTilt: 0.1 * Math.sin(d * 0.06), armL: DOWN, armR: DOWN }, { noProp: true }) }) },
  // (K.SUDUT .. K.ANGKAT: the sticker, full screen)

  // ===== Babak 4: the proof =====
  { from: K.ANGKAT, look: "sore", a: around(MID, 0.05, 7.8, 1.95, 1.75, 34), b: around(MID, 0.05, 7.4, 1.95, 1.75, 34),
    cast: (f, d) => ({ apri: P(MID, 0, "kesal", { armL: mixArm({ swing: 0.85, raise: 0, bend: 1.6 }, UP, ease(seg(d, 2, 18))), headNod: -0.08 }, { noProp: true }) }), props: () => ({ standee: "angkat" }) },
  { from: K.ISTI16, look: "sore", a: KASIR2, b: push(KASIR2, 0.965),
    cast: (f, d) => {
      const u = ease(seg(d, 0, 16));
      return { apri: P(KA, 0.75, "netral", { armL: SHOW, headTurn: 0.2 }, { noProp: true }), isti: P([KB[0] + (1 - u) * 1.5, 0, KB[2]], -0.85, "kaget", { headTurn: -0.2, armR: FILM }, u < 1 ? { walk: d / 7 } : {}) };
    }, props: () => ({ standee: "angkat" }) },
  // (K.SCAN .. K.EH17: Isti's screen)
  { from: K.EH17, look: "sore", a: cu(KB, -0.3, 5.3, 0.15), b: cu(KB, -0.3, 5.05, 0.15),
    cast: (f) => ({ isti: P(KB, -0.3, "kaget", { armR: { swing: 0.8, raise: 0.05, bend: 1.5 }, headNod: 0.2 * (1 - ease(seg(f, W("k17", "Bang") - 4, W("k17", "Bang") + 10))), headTurn: 0.4 * ease(seg(f, W("k17", "Bang") - 4, W("k17", "Bang") + 12)) }) }) },
  // (K.TIPS .. K.HAMPIR: the pay screen, full screen)
  { from: K.HAMPIR, look: "pagi", a: KASIR2, b: push(KASIR2, 0.97),
    cast: (f, d) => ({ apri: P(KA, 0.75, "senyum", { headTurn: 0.2, headNod: 0.26 * bump(d, 24, 14) }), x2: P(KB, -0.85, "ketawa", { armL: SHOW, headTurn: -0.2 }) }) },
  // (K.ATAS .. K.KEDAI: the sticker comes off, full screen)
  { from: K.KEDAI, look: "sore", a: KASIR2, b: push(KASIR2, 0.97),
    cast: () => ({ apri: P(KA, 0.75, "senyum", { armL: SHOW, headTurn: 0.2 }, { noProp: true }), isti: P(KB, -0.85, "terpesona", { headTurn: -0.2, armR: FILM }) }), props: () => ({ standee: "lepas" }) },
  { from: K.MUNDUR, look: "sore", a: STALL_B, b: push(STALL_B, 0.965),
    cast: (f, d) => ({ dodi: P([DD[0] + 0.25 * ease(seg(d, 2, 16)), 0, DD[2] - 0.12 * ease(seg(d, 2, 16))], -0.3, "panik", { armL: { swing: 0.8, raise: 0.6, bend: 1.3 }, armR: HUG, leanFwd: -0.1 * ease(seg(d, 2, 16)), headTurn: -0.2 }) }),
    props: (f, d) => ({ trofi: bump(d, 6, 50) }) },
  { from: K.REBUT, look: "sore", a: TWO_B, b: push(TWO_B, 0.965),
    cast: (f, d) => ({ endang: P(TA, 0.5, "kesal", { armL: PHONE, headNod: 0.2 * ease(seg(d, 14, 26)), headTurn: 0.2 * (1 - ease(seg(d, 14, 26))) }), dodi: P(TB, -0.6, "panik", { armR: mixArm(HOLD, { swing: 0.9, raise: 0.5, bend: 0.8 }, ease(seg(d, 6, 16))), headTurn: -0.25, leanFwd: -0.06 }, { noProp: d >= 8 }) }),
    props: (f, d) => ({ phone: d >= 8 ? "dodi" : undefined }) },
  // (K.MUTASI .. K.NOLEH: his mutations, full screen)
  { from: K.NOLEH, look: "sore", a: GROUP, b: push(GROUP, 0.965), cast: balik },
  // the morning's recording, played back: a hand on Dina's table
  { from: K.REPLAY, look: "pagi", wob: true, a: REPLAY, b: push(REPLAY, 0.96),
    cast: (f, d) => ({ dodi: P(gp(-4.2, 0, -1.5), Math.PI, "licik", { leanFwd: 0.3, armR: mixArm({ swing: 0.6, raise: 0, bend: 0.9 }, { swing: 1.2, raise: -0.05, bend: 0.3 }, ease(seg(d, 6, 24))), headTurn: -0.7 * pulse(d, 26, 50, 8), headNod: 0.1 }, { noProp: true, blink: 0 }) }), props: () => ({ standee: "meja" }) },
  { from: K.GUYS, look: "sore", a: cu(IG, 0.15, 5.4, 0.1), b: cu(IG, 0.15, 5.15, 0.1),
    cast: (f) => ({ isti: P(IG, 0.15, f < W("k22", "judulnya") - 14 ? "kaget" : "senyum", { armR: mixArm(FILM, { swing: 0.7, raise: 0.05, bend: 1.5 }, ease(seg(f, S("k22"), S("k22") + 18))), headNod: 0.12 }) }) },
  { from: K.GANTI, look: "sore", wob: true, a: cu(AG, -0.2, 6.0, -0.12, 0.12), b: cu(AG, -0.2, 5.7, -0.12, 0.12),
    cast: (f) => ({ dodi: P(AG, 0, "panik", { armR: HUG, armL: { swing: 0.9, raise: 0.1, bend: 1.9 }, headNod: 0.18, headTurn: 0.22 * Math.sin(f * 0.07) }) }) },
  { from: K.RALAT, look: "sore", a: ARCH, cast: aditArch("kaget") },

  // ===== Babak 5: the answer =====
  { from: K.CENTONG, look: "sore", a: TWO_B, b: push(TWO_B, 0.965),
    cast: (f, d) => ({ endang: P(TA, 0.6, "kesal", { armR: mixArm(REST, { swing: 1.35, raise: 0.1, bend: 0.2 }, ease(seg(d, 2, 16))), headTurn: 0.25, leanFwd: 0.06 }), dodi: P(TB, -0.6, "sedih", { headNod: 0.2, leanFwd: -0.08, squash: 0.04 * ease(seg(d, 8, 30)), headTurn: -0.2 }) }) },
  { from: K.BALIKIN, look: "sore", a: cu(TA, 0.14, 5.4, 0.1), b: cu(TA, 0.14, 5.15, 0.1),
    cast: () => ({ endang: P(TA, 0.3, "kesal", { armR: { swing: 1.35, raise: 0.1, bend: 0.2 }, headTurn: 0.15 }) }) },
  // (K.TRANSFER .. K.TUNGGU: the transfer, full screen)
  { from: K.TUNGGU, look: "sore", a: TABLE_D, b: push(TABLE_D, 0.93),
    cast: () => ({ apri: P(AS, -0.3, "netral", { headNod: 0.36, headTurn: -0.25, leanFwd: 0.12 }) }), props: (f) => ({ glow: ease(seg(f, K.BUNYI, K.BUNYI + 6)) }) },
  { from: K.ANGGUK, look: "sore", a: cu(AS, -0.1, 5.4, 0.15), b: cu(AS, -0.1, 5.15, 0.15),
    cast: (f) => ({ apri: P(AS, -0.05, "senyum", { headNod: 0.3 * bump(f, K.ANGGUK + 8, 18) }) }), props: () => ({ glow: 1 }) },
  { from: K.CORET2, look: "sore", a: SCORE, b: push(SCORE, 0.97),
    cast: (f) => ({ endang: P(EBS, 0.85, "kesal", { armL: { ...BOARD, swing: 1.75 + bump(f, W("k26", "Dodi") - 2, 14) * 0.25 + bump(f, W("k26", "Coret") - 3, 14) * 0.25 }, headNod: -0.12, headTurn: 0.3 }) }),
    props: (f) => ({ skorPop: f < W("k26", "Coret") + 3 ? W("k26", "Dodi") + 2 : W("k26", "Coret") + 3 }) },
  { from: K.AMPLOP, look: "sore", a: TWO_C, b: push(TWO_C, 0.965),
    cast: (f, d) => ({ endang: P(CB, -0.45, "senyum", { armL: mixArm(HUG, GIVE, pulse(d, 4, 40, 10)), headTurn: -0.25 }), dina: P(CA, 0.45, "ketawa", { headTurn: 0.25, armR: mixArm(DOWN, GIVE, ease(seg(d, 10, 24))) }) }),
    props: (f, d) => ({ amplop: { pos: lerp3(gp(0.3, 1.2, -0.75), gp(-0.32, 1.2, -0.75), ease(seg(d, 10, 26))), rot: [0, 0, 0.08] } }) },
  { from: K.AMBIL, look: "sore", a: TWO_D, b: push(TWO_D, 0.965),
    cast: (f, d) => ({ dina: P(FA, 0.45, "senyum", { headTurn: 0.25, armR: mixArm(HUG, GIVE, ease(seg(d, 4, 20))) }), apri: P(FB, -0.45, "kaget", { headTurn: -0.25, leanFwd: -0.06 * ease(seg(d, 8, 22)) }) }),
    props: (f, d) => ({ amplop: { pos: lerp3(gp(-4.58, 1.2, -0.75), gp(-3.95, 1.22, -0.75), ease(seg(d, 6, 24))), rot: [0, 0, -0.08] } }) },
  { from: K.BUAT, look: "sore", a: cu(FA, 0.12, 5.3, 0.1), b: cu(FA, 0.12, 5.05, 0.1),
    cast: () => ({ dina: P(FA, 0.3, "senyum", { headTilt: 0.07 }) }) },
  { from: K.SEPARUH, look: "sore", a: TWO_D, b: push(TWO_D, 0.965),
    cast: (f, d) => ({ dina: P(FA, 0.45, "kaget", { headTurn: 0.25 }), apri: P(FB, -0.45, "senyum", { headTurn: -0.25, armL: mixArm(HUG, GIVE, ease(seg(d, 14, 30))) }) }),
    props: (f, d) => ({ amplop: { pos: lerp3(gp(-3.95, 1.22, -0.75), gp(-4.58, 1.2, -0.75), ease(seg(d, 14, 32))), rot: [0, 0, 0.08] }, uang: gp(-3.25, lerp(1.2, 1.42, ease(seg(d, 2, 14))), -0.72) }) },
  { from: K.CICIL, look: "sore", a: cu(FB, -0.12, 5.4, 0.15), b: cu(FB, -0.12, 5.15, 0.15),
    cast: () => ({ apri: P(FB, -0.1, "senyum", { headTilt: -0.06, headNod: 0.06 }) }) },
  { from: K.KEDAI28, look: "sore", a: PIG_G, b: push(PIG_G, 0.93), cast: () => ({ dina: P(FA, 0.3, "senyum") }),
    props: (f, d) => ({ pig: true, uang: [FA[0] + 0.3, lerp(1.66, 1.2, ease(seg(d, 4, 26))), FA[2] + 0.42] }) },
  { from: K.NAIK, look: "sore", a: cu(FB, -0.12, 5.5, 0.2), b: cu(FB, -0.12, 5.2, 0.2),
    cast: (f) => ({ apri: P(FB, -0.1, f < K.NAIK + 18 ? "terpesona" : "senyum", { bob: bump(f, K.NAIK + 4, 14) * 0.04 }) }) },
  // that night, at the warung: he reads the name first. Out loud
  { from: K.WARUNG, look: "malam", a: TWO_W, b: push(TWO_W, 0.965),
    cast: (f, d) => ({ apri: P(WA, 0.8, "netral", { armL: mixArm(PHONE, NEAR, ease(seg(f, K.BACA29 - 30, K.BACA29 - 8))), headTurn: 0.1, leanFwd: 0.1 * ease(seg(f, K.BACA29 - 30, K.BACA29 - 8)) }), hendar: P(WH, -0.8, "senyum", { headTurn: -0.2 }) }), props: () => ({ apriPhone: true, show: [] }) },
  { from: K.BACA29, look: "malam", a: cu(WA, 0.5, 4.5, 0.02), b: cu(WA, 0.5, 4.2, 0.02),
    cast: (f) => ({ apri: P(WA, 0.8, "malas", { armL: NEAR, leanFwd: 0.12, headNod: 0.12 + Math.sin(f * 0.25) * 0.02 }) }), props: () => ({ apriPhone: true, show: [] }) },
  { from: K.KERAS, look: "malam", a: cu(WH, -0.3, 5.3, 0.1), b: cu(WH, -0.3, 5.1, 0.1),
    cast: () => ({ hendar: P(WH, -0.5, "kaget", { headTilt: 0.12, leanFwd: -0.06 }) }), props: () => ({ show: [] }) },
  { from: K.NORAK, look: "malam", a: TWO_W, b: push(TWO_W, 0.965),
    cast: (f, d) => ({ apri: P(WA, 0.8, "senyum", { armL: PHONE, headTurn: 0.25 }), hendar: P(WH, -0.8, "malas", { headTurn: -0.2, headNod: 0.2 * bump(d, 26, 18) }) }), props: () => ({ apriPhone: true, show: [] }) },
];
const shotAt = (f: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && f >= SHOTS[i + 1].from) i++;
  const s = SHOTS[i];
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].from : K.END;
  return { s, d: f - s.from, k: seg(f, s.from, end) };
};
/** Apri's es teh: half full when the number is read, empty by the time Dina goes quiet, back up at the end */
const teaAt = (f: number) => {
  if (f < K.POSTER) return lerp(0.6, 0.35, ease(seg(f, K.RP0 + 10, K.RP0 + 60)));
  if (f < K.DIAM) return 1;
  if (f < K.ANGGUK) return 0.35 * (1 - ease(seg(f, K.SEREM + 12, K.SEREM + 46)));
  if (f < K.NAIK) return 0.3 * ease(seg(f, K.ANGGUK + 8, K.ANGGUK + 34));
  if (f < K.WARUNG) return lerp(0.3, 1, ease(seg(f, K.NAIK + 6, K.NAIK + 40)));
  return 1;
};
/** 4 = this morning (names, no numbers yet), 0 as announced, 1 Dina & Apri struck out, 2 Dodi too, 3 the corrected ranking */
const skorAt = (f: number) => {
  if (f < W("k04", "Coret") + 4) return 0;
  if (f < K.POSTER) return 1;
  if (f < K.DIAM) return 4;
  if (f < W("k26", "Dodi") + 2) return 1;
  return f < W("k26", "Coret") + 3 ? 2 : 3;
};
const standeeAt = (f: number): Standee => (f < K.KEDAI ? "meja" : "bersih");
const KICKS: [number, number][] = [[W("k04", "Coret") + 4, 0.4], [W("k26", "Dodi") + 2, 0.4], [W("k03", "Nol"), 0.3]];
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
type Look = { bg: string; fog: [number, number]; key: [string, number, V3]; hemi: [string, string, number]; rim: [string, number]; bulb: number; bloom: [number, number]; vig: string | null };
const LOOKS: Record<LookName, Look> = {
  sore: { bg: "#ffdcb8", fog: [26, 60], key: ["#ffe2c2", 2.2, [-6, 7, 9]], hemi: ["#fff4e8", "#d2b6c4", 1.18], rim: ["#ffc9a0", 0.85], bulb: 0, bloom: [0.28, 0.93], vig: "120,60,30,0.12" },
  pagi: { bg: "#bfe3ff", fog: [26, 60], key: ["#fff0d6", 2.4, [5, 11, 8]], hemi: ["#fff6ea", "#c9b0d6", 1.2], rim: ["#bcd4ff", 1.0], bulb: 0, bloom: [0.25, 0.95], vig: null },
  malam: { bg: "#10152f", fog: [30, 70], key: ["#b9c4ff", 0.9, [4, 6, 9]], hemi: ["#9aa8f0", "#2b2848", 0.7], rim: ["#7f95ff", 0.9], bulb: 7, bloom: [0.3, 0.9], vig: "16,21,47,0.45" },
};

// ---------- 3D scene ----------
const Scene: React.FC<{ f: number }> = ({ f }) => {
  const { scene, camera } = useThree();
  const world = useMemo(() => {
    const kos = buildKos();
    kos.ember.visible = false;
    const board = buildBoard();
    const kosFace = flat(0.8, 0.8, kosBoardTex(), "ep9-papan-kos");
    kosFace.position.set(BOARD_AT[0], BOARD_AT[1], BOARD_AT[2] + 0.03);
    const gang = buildGang();
    gang.root.position.set(GX, 0, 0);
    const warung = buildWarung();
    warung.root.position.set(WX, 0, 0);
    const uang = buildUang();
    const amplop = buildAmplop();
    const g = new THREE.Group();
    g.add(kos.root, board.fixed, board.swing, kosFace, gang.root, warung.root, uang, amplop);
    return { g, gang, uang, amplop };
  }, []);
  const cast = useMemo(() => {
    const x = WARGA_GANG.map((s) => new Warga(s));
    return { apri: new Warga(APRI), endang: new Warga(BU_ENDANG), dina: new Warga({ ...DINA, prop: null }), isti: new Warga(ISTI), adit: new Warga(ADIT), reza: new Warga(REZA), dodi: new Warga(BANG_DODI), hendar: new Warga({ ...PAK_HENDAR, prop: null }), x1: x[0], x2: x[1], x3: x[2], x4: x[3], x5: x[4] } as Record<Who, Warga>;
  }, []);
  const held = useMemo(() => {
    // Bu Endang reads Dina's phone, and later Bang Dodi's
    const dinaPhone = mkPhone("#f2a7b8"), dodiPhone = mkPhone("#2b3046");
    cast.endang.foreL.add(dinaPhone, dodiPhone);
    // screens held out for someone else to see
    const show = {} as Record<Who, THREE.Group>;
    ([["reza", "#fffdf6"], ["x1", "#c7a3e0"], ["x2", "#3f9750"], ["x3", "#ff9d5c"], ["x4", "#39455c"], ["x5", "#4fb8c9"], ["hendar", "#7a5230"]] as [Who, string][]).forEach(([who, c]) => {
      const p = mkPhone(c, true, "#b9f2c8");
      cast[who].foreL.add(p); show[who] = p;
    });
    const apriPhone = mkPhone("#f08a3c");
    cast.apri.foreL.add(apriPhone);
    // the code stand in Apri's hand: looked at (its back to us), then held up for everyone
    const stand = new THREE.Group(); stand.position.set(0, -0.36, 0.1);
    const stA = mkStandee("dina", "KEDAI DINA", 3, 7), stB = mkStandee("dina-asli", "KEDAI DINA", 3);
    for (const o of [stA, stB]) { o.scale.setScalar(1.5); o.position.set(0, -0.12, 0.06); stand.add(o); }
    cast.apri.foreL.add(stand);
    // the piggy bank sits in the crook of Dina's left arm
    const pig = new THREE.Group(); pig.position.set(0, -0.34, 0.08);
    const body = mkPiggy(); body.scale.setScalar(0.9); body.position.set(-0.14, -0.2, 0.16); pig.add(body);
    cast.dina.foreL.add(pig);
    return { dinaPhone, dodiPhone, show, apriPhone, stand, stA, stB, pig };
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
    const bulb = new THREE.PointLight("#ffdca0", 0, 11, 2); bulb.position.set(WX + 0.1, 2.75, -0.9);
    const glow = new THREE.PointLight("#bff0e0", 0, 4, 2); glow.position.set(GX - 3.85, 1.3, -2.4);
    const g = new THREE.Group(); g.add(hemi, key, key.target, rim, rim.target, bulb, glow);
    return { g, hemi, key, rim, bulb, glow };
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
  const c0: V3 = [s.a.look[0], 0, s.a.look[2]];   // the sun follows the shot, so the shadow map always covers the actors
  lights.hemi.color.set(L.hemi[0]); lights.hemi.groundColor.set(L.hemi[1]); lights.hemi.intensity = L.hemi[2];
  lights.key.color.set(L.key[0]); lights.key.intensity = L.key[1];
  lights.key.position.set(c0[0] + L.key[2][0], L.key[2][1], c0[2] + L.key[2][2]);
  lights.key.target.position.set(...c0); lights.key.target.updateMatrixWorld();
  lights.rim.color.set(L.rim[0]); lights.rim.intensity = L.rim[1];
  lights.rim.position.set(c0[0] - 7, 6, c0[2] - 8);
  lights.rim.target.position.set(...c0); lights.rim.target.updateMatrixWorld();
  lights.bulb.intensity = L.bulb;
  const glow = pr.glow ?? 0;
  lights.glow.intensity = glow * 2.2;
  fx.bloom.intensity = L.bloom[0];
  (fx.bloom as unknown as { luminanceMaterial: { threshold: number } }).luminanceMaterial.threshold = L.bloom[1];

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
  const G = world.gang;
  const bs = pr.skor ?? skorAt(f);
  G.skor.forEach((m, i) => { m.visible = i === bs; m.scale.setScalar(i === bs && pr.skorPop !== undefined ? interpolate(f, [pr.skorPop, pr.skorPop + 5, pr.skorPop + 10], [1.14, 0.98, 1], CL) : 1); });
  const st = pr.standee ?? standeeAt(f);
  G.standee.visible = st === "meja";
  G.standeeClean.visible = st === "bersih";
  held.stand.visible = st === "cek" || st === "angkat" || st === "lepas";
  held.stA.visible = st !== "lepas";
  held.stB.visible = st === "lepas";
  held.stA.rotation.y = st === "cek" ? Math.PI : 0;
  const pagi = s.look === "pagi";
  G.cups.visible = pagi; G.isi.visible = pagi; G.tasPhone.visible = pagi;
  G.habis.visible = !pagi; G.phone.visible = !pagi;
  G.lit.visible = glow > 0.5;
  G.trophies.forEach((tr, i) => { tr.rotation.z = (pr.trofi ?? 0) * 0.22 * Math.sin(f * 0.55 + i * 1.7); });
  held.dinaPhone.visible = pr.phone === "dina";
  held.dodiPhone.visible = pr.phone === "dodi";
  held.apriPhone.visible = !!pr.apriPhone;
  held.pig.visible = !!pr.pig;
  const showing = pr.show ?? BUYERS;
  (Object.keys(held.show) as Who[]).forEach((who) => { held.show[who].visible = showing.includes(who); });
  world.uang.visible = !!pr.uang;
  if (pr.uang) world.uang.position.set(...pr.uang);
  world.amplop.visible = !!pr.amplop;
  if (pr.amplop) { world.amplop.position.set(...pr.amplop.pos); world.amplop.rotation.set(...(pr.amplop.rot ?? [0, 0, 0])); }

  // ---- cast ----
  WHO.forEach((who, i) => {
    const w = cast[who];
    const a = stage[who];
    w.root.visible = !!a;
    if (!a) return;
    const base = a.walk !== undefined ? walkPose(a.walk, 1.1) : idlePose(t * 0.8, i * 1.7);
    const def: Pose = {};
    if (who === "apri") def.armR = CUP;
    if (who === "endang") { def.armR = REST; if (pr.phone) def.armL = PHONE; }
    if (who === "isti") def.armR = FILM;
    if (who === "reza") def.armR = KOPI;
    if (who === "dodi") def.armR = HOLD;
    if (who === "dina" && pr.pig) { def.armL = PIG_L; def.armR = PIG_R; }
    const pose: Pose = { ...base, ...def, ...a.pose, turn: a.turn ?? 0 };
    if (a.sit !== undefined) { pose.bob = -0.05; pose.legL = a.sit; pose.legR = a.sit; }
    w.root.rotation.set(0, 0, 0);
    w.setPose(pose);
    w.root.position.set(...a.pos);
    w.handR.visible = !a.noProp;
    w.setFace(a.expr, talking(who, f), a.blink ?? (a.expr === "terpesona" || a.expr === "ketawa" ? 0 : blinkAt(f, i)));
    if (who === "apri") { w.setTea(teaAt(f)); upright(held.apriPhone, pose.armL); upright(held.stand, pose.armL); }
    if (who === "endang") { upright(held.dinaPhone, pose.armL); upright(held.dodiPhone, pose.armL); }
    if (who === "dina") upright(held.pig, pose.armL);
    if (held.show[who]) upright(held.show[who], pose.armL);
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
  [0, "thud", 0.5], [6, "tetot", 0.3], [K.BACA, "whoosh", 0.2], [K.NOL, "thud", 0.45], [K.APRI2, "whoosh", 0.2], [K.RP0 + 2, "womp", 0.35], [K.DIBILANG, "whoosh", 0.25],
  [K.DODI3 + 2, "dug", 0.35], [K.CURANG3, "whoosh", 0.2], [W("k04", "Coret") + 4, "scratch", 0.4], [W("k04", "Coret") + 4, "thud", 0.5],
  [K.LIVE1, "notif", 0.45], [K.LIVE1 + 10, "pop", 0.22], [K.LIVE1 + 20, "pop", 0.22], [K.LIVE1 + 30, "pop", 0.22], [K.LIVE1 + 40, "pop", 0.22],
  [K.ADIT1, "whoosh", 0.3], [K.ADIT1 + 24, "pop", 0.35], [K.ADIT1 + 38, "pop", 0.35],
  [K.POSTER, "whoosh", 0.3], [W("k06", "sejuta") - 2, "kaching", 0.35], [K.TUNGGAK, "thud", 0.3], [K.BATAS + 6, "tetot", 0.3],
  [K.MODAL + 6, "pop", 0.3], [K.CELENG + 10, "kaching", 0.35], [K.CELENG + 40, "pop", 0.25], [K.ATURAN8, "whoosh", 0.2], [K.QRIS8 + 4, "pop", 0.3], [K.MENANG8 + 4, "pop", 0.3],
  [K.KASIR + 6, "ding", 0.3], ...[0, 1, 2].map((i): [number, string, number] => [Math.round(K.TIAP + 14 + i * (K.TAS - K.TIAP) / 3), "tit", 0.4]), [K.TAS + 6, "pop", 0.3], [K.TAS + 36, "tetot", 0.28],
  [K.DIAM, "whoosh", 0.2], [K.SEREM + 14, "srooot", 0.5],
  [K.DODI11 + 4, "kaching", 0.4], [K.EMPAT + 10, "ding", 0.3], [K.SKOR12, "whoosh", 0.2], [K.SEPI12, "whoosh", 0.2], [K.TERMOS + 6, "pop", 0.3],
  [K.REZA13, "chime", 0.25], [W("k13", "Berhasil") - 2, "tit", 0.4], [K.STRUK, "whoosh", 0.25], [K.BARIS, "whoosh", 0.2], [K.BUKAN + 6, "thud", 0.5], [K.BUKAN + 6, "scratch", 0.3],
  [K.CEK, "whoosh", 0.2], [K.SUDUT + 4, "creak", 0.3], [K.DOBEL + 6, "thud", 0.5], [K.DOBEL + 8, "ding", 0.3],
  [K.ANGKAT + 6, "whoosh", 0.35], [K.ISTI16, "whoosh", 0.2], [K.SCAN, "notif", 0.4], [K.SCAN + 12, "tit", 0.45], [K.BAYAR17, "pop", 0.35], [W("k17", "Es") - 2, "thud", 0.4],
  [K.TIPS, "whoosh", 0.2], [K.NAMA18, "pop", 0.35], [K.NAMA18 + 10, "scratch", 0.25], [K.PIN18, "tit", 0.35], [K.HAMPIR, "whoosh", 0.2], [K.HAMPIR + 10, "tetot", 0.3],
  [K.ATAS + 6, "creak", 0.35], [K.BAWAH, "poof", 0.4], [K.BAWAH + 12, "ding", 0.35], [K.KEDAI, "tit", 0.45], [K.KEDAI + 6, "chime", 0.4],
  [K.MUNDUR + 4, "dug", 0.35], [K.MUNDUR + 12, "boing", 0.3], [K.REBUT + 8, "whoosh", 0.35], [K.MUTASI, "whoosh", 0.2],
  [K.MUTASI + 8, "pop", 0.2], [K.MUTASI + 16, "pop", 0.2], [K.MUTASI + 24, "pop", 0.2], [K.MUTASI + 32, "pop", 0.2], [W("k21", "seratus") - 2, "thud", 0.45],
  [K.NOLEH, "whoosh", 0.3], [K.REPLAY, "scratch", 0.35], [K.REPLAY + 24, "thud", 0.4], [W("k22", "ganti") - 2, "ding", 0.45],
  [K.RALAT, "whoosh", 0.3], [K.RALAT + 34, "pop", 0.35], [K.RALAT + 50, "pop", 0.35],
  [K.CENTONG + 4, "whoosh", 0.3], [W("k24", "Sejuta") - 2, "dug", 0.35], [K.BALIKIN, "dug", 0.4],
  [K.TRANSFER + 8, "tit", 0.4], [K.TRANSFER + 34, "whoosh", 0.3], [K.BUNYI, "notif", 0.6], [K.BUNYI + 6, "kaching", 0.4], [K.ANGGUK + 10, "ding", 0.35],
  [W("k26", "Dodi") + 2, "scratch", 0.4], [W("k26", "Dodi") + 2, "thud", 0.45], [W("k26", "Coret") + 3, "poof", 0.45], [W("k26", "Coret") + 8, "chime", 0.4],
  [K.AMPLOP + 12, "kaching", 0.4], [K.AMBIL + 8, "whoosh", 0.2], [K.SEPARUH + 4, "pop", 0.3], [K.KEDAI28 + 16, "kaching", 0.4], [K.NAIK + 8, "chime", 0.45],
  [K.WARUNG, "whoosh", 0.25], [K.BACA29 + 4, "tit", 0.35], [K.KERAS + 2, "boing", 0.3], [K.NORAK + 14, "tit", 0.4], [K.NORAK + 20, "ding", 0.35],
  [K.END, "sting", 0.4], [K.END + 10, "pop", 0.35], [K.END + 24, "ding", 0.4],
];
/** birds by day, crickets at the night warung */
const BEDS = (() => {
  const out: { from: number; to: number; name: string }[] = [];
  SHOTS.forEach((sh, i) => {
    const to = i + 1 < SHOTS.length ? SHOTS[i + 1].from : K.END;
    const name = sh.look === "malam" ? "jangkrik" : "burung";
    const last = out[out.length - 1];
    if (last && last.name === name) last.to = to; else out.push({ from: sh.from, to, name });
  });
  return out;
})();
// Music follows the act, not the episode (user note after Ep 8: "backsoundnya sesuaikan lagi"). Kept low under the
// voices so a trending sound can still be laid over the upload.
//   accusation: tension drone · this morning: the cheerful loop, cut dead when the phone stays in the bag ·
//   Dina's silence: sad keys · Bang Dodi's boast: the win loop, quietly · mystery and proof: sneaky pizzicato, silent on the reveal ·
//   once the name is read: the win loop · the envelope: the warm pad · the warung gag: the cheerful loop again
const MUSIC: [number, number, string, number][] = [
  [0, K.ADIT1 + 30, "tegang", 0.2],
  [K.POSTER, K.TAS + 36, "bgm", 0.12],
  [K.DIAM, K.DODI11, "sedih", 0.2],
  [K.DODI11, K.SKOR12, "menang", 0.11],      // the cheat gets the winner's tune first
  [K.SKOR12, K.SCAN, "misteri", 0.3],
  [K.TIPS, K.NOLEH, "misteri", 0.28],
  [K.GANTI, K.AMPLOP, "menang", 0.16],
  [K.AMPLOP, K.NAIK + 30, "love", 0.2],
  [K.WARUNG, K.END, "bgm", 0.1],
];

export const KosEp9: React.FC = () => {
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
          <Audio src={sfx(name)} loop volume={vol(v, to - from, 15, name === "bgm" && from === K.POSTER ? 4 : 15)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
// keeps the unused-import check quiet for helpers that only some shots use
void E; void S;
