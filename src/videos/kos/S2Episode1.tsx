// "Kos Bu Endang" Season 2 Ep 1 "Speaker Ketawa Jam Dua" (pola cerita keanehan): the little speaker on Dina's kedai
// laughs like a baby at two in the morning, three nights running, and the kedai is shut for being haunted. Apri notes
// the hour on the back of a receipt, finds the laugh answers when they scream, and walks the speaker around until the
// sound clears up in front of Bu Endang's door: her phone has been connecting to it by itself every night, while she
// video-calls a grandchild she cannot hear. Told by Apri in voice-over ("narasi" lines: his mouth stays shut).
// Frame 0 has to explain itself with the sound off. The laugh is a sound effect (public/sfx/kos/tawa_bayi*.wav).
// Timing: S2Episode1Time.ts. Props: S2Episode1Set.ts (+ Episode9/10/11Set). 2D layers: S2Episode1UI.tsx.
// Voices: tools/voice_kos_s2ep1.py.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { ADIT, APRI, BU_ENDANG, DINA, ISTI, WARGA_GANG } from "../warga/cast";
import { Expr } from "../warga/face";
import { Penampakan } from "../warga/penampakan";
import { ArmPose, Pose, Warga, blinkAt, idlePose, walkPose } from "../warga/rig";
import { bicaraAt, goyangKamera, hidup, sejakGanti } from "./S2Engine";
import { buildKos } from "./set";
import { buildBoard } from "./EpisodeV3";
import { CL, E, K, S, TOTAL, V3, W, bump, ease, lerp, lerp3, mixArm, pulse, seg, talking, voice } from "./S2Episode1Time";
import { flat, mkPhone, upright } from "./Episode9Set";
import { boardTex } from "./Episode10Set";
import { buildKedai } from "./Episode11Set";
import { KAMAR, buildKamarEndang, buildSpeaker, buildTerpal } from "./S2Episode1Set";
import { Overlays } from "./S2Episode1UI";

export const KOS_S2EP1_FRAMES = TOTAL;

type Who = "apri" | "dina" | "endang" | "isti" | "adit" | "x1" | "x2";
const WHO: Who[] = ["apri", "dina", "endang", "isti", "adit", "x1", "x2"];

// ---------- places (the kos courtyard; the kedai stands on the terrace since S1 Ep 11) ----------
const A2: V3 = [-0.75, 0, -0.4];
const E2: V3 = [0.75, 0, -0.4];
const BOARD_AT: V3 = [2.6, 2.76, -2.25];
const GATE: V3 = [5.9, 0, 2.55];
const KEDAI: V3 = [-0.9, 0, -1.6];
const SP_MEJA: V3 = [-0.85, 0.86, -1.4];   // the speaker, on the kedai table
const KD: V3 = [-1.15, 0, -2.35];          // behind the table
const JAGA: V3[] = [[-1.95, 0, -2.3], [-1.25, 0, -2.75], [-0.5, 0, -2.3], [0.2, 0, -2.75]];   // four people keeping watch
const PINTU: V3 = [4.6, 0, -3.8];          // Bu Endang's doorway: door 4, as in every episode since S1 Ep 1 (door 3 is Apri's)
const DP: V3[] = [[3.95, 0, -2.4], [5.15, 0, -2.3], [3.25, 0, -1.6], [5.75, 0, -1.5]];             // the four of them outside it
const TANGGA: V3 = [-4.9, 0, 0.9];

// ---------- arms ----------
const CUP: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.4 };
const PHONE: ArmPose = { swing: 0.75, raise: 0, bend: 1.45 };
const NEAR: ArmPose = { swing: 1.0, raise: 0.02, bend: 1.95 };
const SHOW: ArmPose = { swing: 1.05, raise: 0.12, bend: 0.7 };
const REST: ArmPose = { swing: 0.25, raise: 0.08, bend: 0.55 };
const POINT: ArmPose = { swing: 1.42, raise: 0.05, bend: 0.12 };
const HUG: ArmPose = { swing: 0.7, raise: -0.05, bend: 1.75 };
const FILM: ArmPose = { swing: 0.95, raise: 0.1, bend: 1.25 };
const HOLD: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.3 };
const CARRY: ArmPose = { swing: 0.85, raise: 0.0, bend: 1.1 };      // the speaker carried in front of the chest
const DOWN: ArmPose = { swing: 0.1, raise: 0.05, bend: 0.2 };
const SIDE: ArmPose = { swing: 0.1, raise: 1.35, bend: 0.1 };
const UP: ArmPose = { swing: 0.3, raise: 2.2, bend: 0.6 };
const WRITE: ArmPose = { swing: 0.8, raise: -0.1, bend: 1.6 };
const WAVE = (t: number): ArmPose => ({ swing: 0.4, raise: 1.9 + Math.sin(t * 7) * 0.25, bend: 0.5 });

// ---------- shots ----------
type Act = { pos: V3; turn?: number; expr: Expr; pose?: Pose; walk?: number; blink?: number; noProp?: boolean };
type Stage = Partial<Record<Who, Act>>;
/** speaker: where it is (default: on the kedai table) and whether its light is on. bag: wrapped in a plastic bag.
 *  terpal: the kedai is shut. hp: Bu Endang holds her phone. */
/** emak: the old woman of the tail, standing somewhere behind the living. Nobody in the scene ever looks at her
 *  (user, 19 Des 2026: "remake ep 1-2 juga", after choosing a real apparition for Ep 3). */
type Props = { speaker?: V3 | null; nyala?: boolean; bag?: boolean; terpal?: boolean; hp?: boolean; gate?: boolean; door?: number; emak?: { at: V3; turn?: number; toleh?: number } };
type Cam = { pos: V3; look: V3; fov: number };
type LookName = "dini" | "pagi" | "malam" | "kamar" | "seram" | "ekor";
type Shot = { from: number; look: LookName; a: Cam; b?: Cam; wob?: boolean; cast: (f: number, d: number, k: number) => Stage; props?: (f: number, d: number, k: number) => Props };

const around = (target: V3, ang: number, dist: number, y: number, lookY: number, fov: number): Cam => ({
  pos: [target[0] + Math.sin(ang) * dist, y, target[2] + Math.cos(ang) * dist], look: [target[0], lookY, target[2]], fov,
});
const push = (c: Cam, k = 0.955): Cam => ({ ...c, pos: lerp3(c.look, c.pos, k) });
/** close-up of someone standing at `p`. `up` lowers the face in the frame (room for a caption), `h` is for tall or short people */
const cu = (p: V3, ang: number, d = 5.3, up = 0, h = 0): Cam => around(p, ang, d, p[1] + 1.7 + up + h, p[1] + 1.55 + up + h, 30);
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2];
const two = (a: V3, b: V3, d = 9.4): Cam => around(mid(a, b), 0, d, 1.7, 1.3, 32);

// the opening frame, top to bottom: the two hook lines, a boy frozen mid-step, the speaker lit blue on the table
const HOOK: Cam = { pos: [-0.3, 1.7, 5.0], look: [-0.3, 1.25, -1.8], fov: 32 };
const SP_CU: Cam = { pos: [-0.7, 1.25, 0.6], look: [-0.85, 0.98, -1.4], fov: 30 };
const KEDAI_MID = around([-0.9, 0, -2.0], 0.06, 10.0, 2.0, 1.55, 32);
const KEDAI_FAR: Cam = { pos: [0.1, 2.5, 11.0], look: [0.0, 1.7, -1.8], fov: 36 };
const JAGA_CAM = around([-0.85, 0, -2.4], 0, 10.6, 1.9, 1.35, 34);
const TWO = two(A2, E2);
const GATE_CAM: Cam = { pos: [10.6, 1.45, 2.9], look: [5.6, 1.2, 2.55], fov: 32 };
const GATE_IN = around([4.7, 0, 2.5], -1.0, 7.8, 1.75, 1.35, 32);
const DOOR_CAM = around([4.55, 0, -2.4], -0.06, 12.8, 2.0, 1.3, 34);
const KAMAR_CAM: Cam = { pos: [KAMAR[0] + 0.3, 2.2, 7.4], look: [KAMAR[0] + 0.2, 1.2, 0], fov: 34 };
const FOTO_CAM: Cam = { pos: [KAMAR[0] + 0.75, 1.9, 1.6], look: [KAMAR[0] + 0.75, 1.9, -2.9], fov: 30 };
const TRAIN: Cam = { pos: [1.2, 2.6, 9.5], look: [2.2, 1.2, -0.2], fov: 38 };
const TRAIN2: Cam = { pos: [2.6, 2.8, 9.6], look: [4.4, 1.2, 0.2], fov: 38 };

const P = (pos: V3, turn: number, expr: Expr, pose: Pose = {}, extra: Partial<Act> = {}): Act => ({ pos, turn, expr, pose, ...extra });
const aditGate = (expr: Expr) => (f: number, d: number): Stage => {
  const pos = lerp3([3.3, 0, 2.3], GATE, ease(seg(d, 0, 16)));
  const hop = d > 14 ? Math.abs(Math.sin(d * 0.3)) * 0.1 : 0;
  return { adit: P([pos[0], hop, pos[2]], Math.PI / 2, expr, d < 16 ? {} : { armL: { swing: 1.2, raise: 0.25, bend: 1.9 }, armR: { swing: 0.5, raise: 1.7, bend: 0.3 }, leanFwd: 0.12 }, d < 16 ? { walk: d / 6 } : {}) };
};
/** the fourth night: four people behind the kedai table */
const jaga = (apri: Expr, dina: Expr, isti: Expr, adit: Expr, more: Stage = {}): Stage => ({
  dina: P(JAGA[0], 0.25, dina, { leanFwd: 0.12 }),
  isti: P(JAGA[1], 0.1, isti, { leanFwd: 0.1 }),
  apri: P(JAGA[2], -0.1, apri, { leanFwd: 0.12 }),
  adit: P(JAGA[3], -0.25, adit, {}),
  ...more,
});
/** the speaker in someone's hands: in front of the chest, wherever they stand and face */
const bawa = (p: V3, turn: number, y = 1.12): V3 => [p[0] + Math.sin(turn) * 0.55, y, p[2] + Math.cos(turn) * 0.55];
/** Apri walking the speaker from the kedai to the gate, and back toward the rooms */
const KE_PAGAR = (u: number): V3 => lerp3([0.4, 0, 0.6], [4.9, 0, 2.5], u);
const KE_PINTU = (u: number): V3 => lerp3([4.9, 0, 2.5], [4.3, 0, -1.5], u);

/** where the old woman stands: on the terrace behind the four who keep watch, and behind them again in the tail */
const EMAK_TERAS = { at: [0.95, 0, -3.5] as V3, toleh: -0.3 };
// (not in the doorway itself: the four of them stand in front of it and hide it. Behind Adit, the short one, her face
// comes up over his head)
const EMAK_PINTU = { at: [DP[3][0] + 0.1, 0, DP[3][2] - 1.0] as V3, toleh: 0 };
const SHOTS: Shot[] = [
  // ===== Babak 1: the oddity =====
  // the hook: readable with the sound off
  { from: 0, look: "seram", a: HOOK, b: push(HOOK, 0.97),
    cast: () => ({ adit: P([0.32, 0, -2.45], -0.3, "ngeri", { armL: { swing: 0.8, raise: 0.1, bend: 1.3 }, armR: { swing: 0.8, raise: -0.1, bend: 1.3 }, leanFwd: -0.08 }, { noProp: true, blink: 0 }) }),
    props: () => ({ nyala: true }) },
  { from: K.JAM2, look: "seram", a: SP_CU, b: push(SP_CU, 0.93), cast: () => ({}), props: () => ({ nyala: true }) },
  { from: K.DICABUT, look: "seram", a: KEDAI_MID, b: push(KEDAI_MID, 0.965),
    cast: (f, d) => ({ dina: P(KD, 0.5, "kesal", { armL: mixArm(DOWN, { swing: 1.2, raise: 0, bend: 0.4 }, pulse(d, 4, 30, 10)), leanFwd: 0.2 * pulse(d, 4, 30, 10) }) }),
    props: (f, d) => ({ nyala: d > 44 }) },
  { from: K.MASIH, look: "seram", a: SP_CU, b: push(SP_CU, 0.93), cast: () => ({}), props: () => ({ nyala: true }) },
  { from: K.BAYI, look: "seram", a: cu(KD, 0.3, 5.4, 0.15), b: cu(KD, 0.3, 5.1, 0.15),
    cast: () => ({ dina: P(KD, 0.4, "ngeri", {}, { blink: 0 }) }), props: () => ({ nyala: true }) },
  { from: K.TUTUP, look: "pagi", a: cu([0.9, 0, -0.2], -0.25, 5.4, 0.1), b: cu([0.9, 0, -0.2], -0.25, 5.15, 0.1),
    cast: (f, d) => ({ endang: P([0.9, 0, -0.2], -0.5, f < W("s2a03", "Tutup") - 4 ? "kesal" : "ngamuk", { armR: mixArm(REST, { swing: 1.35, raise: 0.1, bend: 0.2 }, ease(seg(d, 2, 16))), headTurn: -0.15, leanFwd: 0.05 }) }),
    props: () => ({ speaker: null }) },
  { from: K.KATA4, look: "pagi", a: two([-1.0, 0, -0.5], [0.5, 0, -0.5], 9.2), b: push(two([-1.0, 0, -0.5], [0.5, 0, -0.5], 9.2), 0.965),
    cast: () => ({ dina: P([-1.0, 0, -0.5], 0.55, "sedih", { headNod: 0.2, headTurn: 0.2 }), endang: P([0.5, 0, -0.5], -0.55, "kesal", { armR: { swing: 1.35, raise: 0.1, bend: 0.2 }, headTurn: -0.2 }) }),
    props: () => ({ speaker: null }) },
  { from: K.JADI, look: "pagi", a: KEDAI_FAR, b: push(KEDAI_FAR, 0.965),
    cast: () => ({ dina: P([-2.7, 0, -1.0], 0.9, "mewek", { headNod: 0.2 }) }), props: () => ({ terpal: true, speaker: null }) },
  { from: K.ADIT5, look: "pagi", a: GATE_CAM, cast: aditGate("melotot"), props: () => ({ gate: true, terpal: true, speaker: null }) },

  // ===== Babak 2: what it costs =====
  { from: K.SEHARI, look: "pagi", wob: true, a: KEDAI_FAR, b: push(KEDAI_FAR, 0.97),
    cast: (f, d) => ({ x1: P([lerp(-4.2, 3.6, seg(d, 0, 100)), 0, 0.9], Math.PI / 2, "netral", { headTurn: 0.5 }, { walk: d / 9 }), x2: P([lerp(-5.6, 2.2, seg(d, 0, 100)), 0, 1.5], Math.PI / 2, "senyum", { headTurn: 0.5 }, { walk: d / 9 + 1 }) }),
    props: () => ({ terpal: true, speaker: null }) },
  { from: K.FOTO, look: "pagi", a: around([-0.9, 0, -0.9], 0.1, 8.6, 1.8, 1.3, 32), b: around([-0.9, 0, -0.9], 0.1, 8.2, 1.8, 1.3, 32),
    cast: (f) => ({ x1: P([-1.55, 0, -0.75], 0.15, "ngakak", { armL: { swing: 1.2, raise: 0.3, bend: 0.6 } }), x2: P([-0.25, 0, -0.75], -0.15, "ketawa", { armR: WAVE(f / 30) }) }),
    props: () => ({ terpal: true, speaker: null }) },
  { from: K.BARU, look: "pagi", a: two([TANGGA[0], 0, 0.9], [TANGGA[0] + 1.5, 0, 0.9]), b: push(two([TANGGA[0], 0, 0.9], [TANGGA[0] + 1.5, 0, 0.9]), 0.965),
    cast: () => ({ dina: P(TANGGA, 0.4, "sedih", { armL: HUG, armR: HUG, headNod: 0.26 }), apri: P([TANGGA[0] + 1.5, 0, 0.9], -0.5, "sedih", { headTurn: -0.25 }) }),
    props: () => ({ terpal: true, speaker: bawa(TANGGA, 0.4, 1.05), bag: true }) },
  { from: K.BENERIN, look: "pagi", a: two([TANGGA[0] + 1.5, 0, 0.9], [TANGGA[0] + 3.0, 0, 0.9]), b: push(two([TANGGA[0] + 1.5, 0, 0.9], [TANGGA[0] + 3.0, 0, 0.9]), 0.965),
    cast: (f, d) => {
      const u = ease(seg(d, 0, 22));
      return { apri: P([TANGGA[0] + 1.5, 0, 0.9], -0.5, "malas", { headTurn: -0.9 }), endang: P([TANGGA[0] + 3.0 + (1 - u) * 1.4, 0, 0.9], -0.9, "kesal", { armL: mixArm(PHONE, SHOW, ease(seg(d, 16, 34))), headTurn: -0.2 }, u < 1 ? { walk: d / 7 } : {}) };
    }, props: () => ({ terpal: true, speaker: null, hp: true }) },
  { from: K.NANTI, look: "pagi", a: cu([TANGGA[0] + 1.5, 0, 0.9], -0.3, 5.4, 0.15), b: cu([TANGGA[0] + 1.5, 0, 0.9], -0.3, 5.15, 0.15),
    cast: () => ({ apri: P([TANGGA[0] + 1.5, 0, 0.9], -0.5, "sinis", { headTurn: -0.5 }) }) },

  // ===== Babak 3: looking into it =====
  { from: K.STRUK, look: "pagi", a: cu(A2, 0.15, 5.4, 0.15), b: cu(A2, 0.15, 5.15, 0.15),
    cast: (f) => ({ apri: P(A2, 0.2, "malas", { armL: { swing: 0.85, raise: 0, bend: 1.6 }, armR: { ...WRITE, bend: 1.6 + Math.sin(f * 0.5) * 0.06 }, headNod: 0.26 }, { noProp: true }) }),
    props: () => ({ terpal: true, speaker: null }) },
  // (K.CATAT .. K.HANTU: the back of the receipt, full screen)
  { from: K.HANTU, look: "pagi", a: cu(A2, 0.15, 5.3, 0.15), b: cu(A2, 0.15, 5.0, 0.15),
    cast: (f, d) => ({ apri: P(A2, 0.2, d < 50 ? "malas" : "sinis", { headTilt: 0.1 }) }), props: () => ({ terpal: true, speaker: null }) },
  { from: K.MALAM4, look: "seram", a: JAGA_CAM, b: push(JAGA_CAM, 0.965),
    cast: () => jaga("lirikKiri", "lirik", "senyum", "ngeri"), props: () => ({ nyala: false }) },
  { from: K.JAM2PAS, look: "seram", a: SP_CU, b: push(SP_CU, 0.93), cast: () => ({}), props: (f) => ({ nyala: f >= W("s2a11", "dia") - 8 }) },
  { from: K.TERIAK, look: "seram", a: cu(JAGA[3], 0.35, 5.6, 0.1, -0.35), b: cu(JAGA[3], 0.35, 5.3, 0.1, -0.35),
    cast: (f) => ({ adit: P([JAGA[3][0], Math.abs(Math.sin(f * 0.5)) * 0.06, JAGA[3][2]], 0.3, "teriak", { armL: UP, armR: UP }, { noProp: true, blink: 0 }) }), props: () => ({ nyala: true }) },
  { from: K.LAGI, look: "seram", a: JAGA_CAM, b: push(JAGA_CAM, 0.95),
    cast: (f) => jaga("ngeri", "ngeri", "kosong", "teriak", { adit: P([JAGA[3][0], Math.abs(Math.sin(f * 0.5)) * 0.06, JAGA[3][2]], -0.25, "teriak", { armL: UP, armR: UP }, { noProp: true, blink: 0 }) }),
    props: () => ({ nyala: true }) },
  { from: K.DUA13, look: "seram", a: around([-0.15, 0, -2.5], 0.22, 9.6, 2.5, 1.55, 32), b: around([-0.15, 0, -2.5], 0.22, 9.2, 2.5, 1.55, 32),
    cast: (f) => ({ apri: P(JAGA[2], -0.2, "lirik", { headTurn: -0.1 }), adit: P(JAGA[3], -0.9, "ngeri", { armL: { swing: 1.1, raise: 0.2, bend: 0.5 + Math.sin(f * 0.5) * 0.15 }, headTurn: -0.2 }, { noProp: true }) }),
    props: () => ({ nyala: true, emak: EMAK_TERAS }) },
  { from: K.NGGAK14, look: "seram", a: JAGA_CAM, b: push(JAGA_CAM, 0.97),
    cast: (f, d) => { const u = pulse(d, 4, 34, 10); return jaga("sinis", "malas", "malas", "mewek", { apri: P(JAGA[2], -0.1, "sinis", { headTurn: -0.5 * u }), dina: P(JAGA[0], 0.25, "malas", { headTurn: -0.5 * u }), isti: P(JAGA[1], 0.1, "malas", { headTurn: -0.4 * u }) }); },
    props: () => ({ nyala: true, emak: EMAK_TERAS }) },
  { from: K.BENTAR, look: "seram", a: cu(JAGA[2], -0.1, 5.4, 0.15), b: cu(JAGA[2], -0.1, 5.05, 0.15),
    cast: (f, d) => ({ apri: P(JAGA[2], -0.1, d < 60 ? "malas" : "kaget", { headTurn: 0.35 * Math.sin(d * 0.07), headNod: 0.2 }) }), props: () => ({ nyala: true }) },
  { from: K.BERARTI, look: "seram", a: SP_CU, b: push(SP_CU, 0.93), cast: () => ({}), props: () => ({ nyala: true }) },
  { from: K.MIC, look: "seram", a: { pos: [-0.9, 1.08, 0.55], look: [-0.92, 0.95, -1.4], fov: 28 }, b: { pos: [-0.9, 1.05, 0.2], look: [-0.92, 0.95, -1.4], fov: 28 },
    cast: () => ({}), props: () => ({ nyala: true }) },
  // (K.BUKAN16 .. K.ADA16: the call that went astray, full screen)
  { from: K.ADA16, look: "seram", a: JAGA_CAM, b: push(JAGA_CAM, 0.965),
    cast: () => jaga("kaget", "kaget", "kaget", "cengo"), props: () => ({ nyala: true }) },

  // ===== Babak 4: the proof =====
  { from: K.PAGAR, look: "seram", a: TRAIN, b: push(TRAIN, 0.97),
    cast: (f, d) => { const p = KE_PAGAR(ease(seg(d, 0, 110))); return { apri: P(p, 1.15, "malas", { armL: CARRY, armR: CARRY }, { walk: d / 9, noProp: true }) }; },
    props: (f, d) => ({ nyala: true, speaker: bawa(KE_PAGAR(ease(seg(d, 0, 110))), 1.15) }) },
  { from: K.PUTUS, look: "seram", a: GATE_IN, b: push(GATE_IN, 0.965),
    cast: () => ({ apri: P([4.9, 0, 2.5], 0.9, "kaget", { armL: CARRY, armR: CARRY, headNod: 0.2 }, { noProp: true }) }),
    props: (f) => ({ nyala: Math.floor(f / 5) % 2 === 0, speaker: bawa([4.9, 0, 2.5], 0.9), gate: true }) },
  { from: K.BALIK, look: "seram", a: TRAIN2, b: push(TRAIN2, 0.97),
    cast: (f, d) => {
      const at = (lag: number) => KE_PINTU(ease(seg(d - lag, 0, 84)));
      return {
        apri: P(at(0), 3.0, "malas", { armL: CARRY, armR: CARRY }, { walk: d / 9, noProp: true }),
        dina: P(at(10), 3.0, "panik", { armL: { swing: 1.0, raise: 0.1, bend: 0.4 } }, { walk: d / 9 + 1 }),
        isti: P(at(20), 3.0, "senyum", {}, { walk: d / 9 + 2 }),
        adit: P(at(30), 3.0, "panik", { armL: { swing: 1.0, raise: 0.1, bend: 0.4 } }, { walk: d / 9 + 3, noProp: true }),
      };
    }, props: (f, d) => ({ nyala: true, speaker: bawa(KE_PINTU(ease(seg(d, 0, 84))), 3.0) }) },
  { from: K.DALAM, look: "seram", a: DOOR_CAM, b: push(DOOR_CAM, 0.965),
    cast: () => ({ apri: P(DP[0], 2.6, "kaget", { armL: CARRY, armR: CARRY }, { noProp: true }), dina: P(DP[1], -2.6, "kaget"), isti: P(DP[2], 2.9, "senyum"), adit: P(DP[3], -2.9, "panik", {}, { noProp: true }) }),
    props: () => ({ nyala: true, speaker: bawa(DP[0], 2.6) }) },
  { from: K.PINTU, look: "seram", a: around([4.55, 0, -2.6], -0.06, 9.6, 1.9, 1.4, 34), b: around([4.55, 0, -2.6], -0.06, 9.2, 1.9, 1.4, 34),
    cast: (f, d) => { const t: Expr = d > 62 ? "ngeri" : "kaget", ti: Expr = d > 62 ? "melotot" : "kaget"; return { apri: P(DP[0], 0.5, t, { armL: CARRY, armR: CARRY, headTurn: 0.3 }, { noProp: true }), dina: P(DP[1], -0.5, t, { headTurn: -0.3 }), isti: P(DP[2], 0.3, ti), adit: P(DP[3], -0.3, t, {}, { noProp: true }) }; },
    props: () => ({ nyala: true, speaker: bawa(DP[0], 0.5) }) },
  { from: K.BUKA, look: "seram", a: DOOR_CAM, b: push(DOOR_CAM, 0.965),
    cast: (f, d) => ({
      apri: P(DP[0], 2.6, "kaget", { armL: CARRY, armR: CARRY }, { noProp: true }), dina: P(DP[1], -2.6, "kaget"), isti: P(DP[2], 2.9, "kaget"), adit: P(DP[3], -2.9, "kaget", {}, { noProp: true }),
      ...(d > 24 ? { endang: P(PINTU, 0, "kaget", { armL: NEAR }, { noProp: true }) } : {}),
    }), props: (f, d) => ({ nyala: true, speaker: bawa(DP[0], 2.6), door: ease(seg(d, 14, 30)), hp: true }) },
  { from: S("s2a20") - 6, look: "dini", a: cu(PINTU, 0.05, 5.6, 0.15), b: cu(PINTU, 0.05, 5.3, 0.15),
    cast: (f) => ({ endang: P(PINTU, 0, f < W("s2a20", "Tapi") - 4 ? "kesal" : "mewek", { armL: NEAR }, { noProp: true }) }), props: () => ({ door: 1, hp: true, speaker: null }) },
  { from: K.KELUAR, look: "dini", a: two([3.9, 0, -3.0], [5.25, 0, -3.0], 8.8), b: push(two([3.9, 0, -3.0], [5.25, 0, -3.0], 8.8), 0.965),
    cast: (f, d) => ({ apri: P([3.9, 0, -3.0], 0.75, "senyum", { armL: CARRY, armR: CARRY, headTurn: 0.2 }, { noProp: true }), endang: P([5.25, 0, -3.0], -0.75, d < 40 ? "kaget" : "melotot", { armL: SHOW, headTurn: -0.2 }, { noProp: true }) }),
    props: () => ({ nyala: true, speaker: [4.5, 1.15, -2.75], door: 1, hp: true }) },
  // how it happened: opening day, dangdut from her phone
  { from: K.KILAS, look: "pagi", a: KEDAI_MID, b: push(KEDAI_MID, 0.965),
    cast: (f) => ({ dina: P(KD, 0.3, "ketawa", { bob: Math.abs(Math.sin(f * 0.2)) * 0.04 }), endang: P([0.75, 0, -2.2], -0.7, "ketawa", { armL: SHOW, armR: WAVE(f / 30), bob: Math.abs(Math.sin(f * 0.2 + 1)) * 0.05 }, { noProp: true }) }),
    props: () => ({ nyala: true, hp: true }) },
  { from: K.SEJAK, look: "dini", a: KEDAI_FAR, b: push(KEDAI_FAR, 0.97),
    cast: (f, d) => ({ dina: P([lerp(-2.0, -6.0, ease(seg(d, 0, 90))), 0, lerp(-0.6, 0.6, ease(seg(d, 0, 90)))], -Math.PI / 2, "malas", {}, { walk: d / 9 }) }),
    props: (f, d) => ({ nyala: d > 96 }) },
  { from: K.JAUH, look: "kamar", a: KAMAR_CAM, b: push(KAMAR_CAM, 0.965),
    cast: (f) => ({ endang: P([KAMAR[0] + 0.3, 0, 0.3], 0.2, "senyum", { armL: NEAR, armR: WAVE(f / 30) }, { noProp: true }) }), props: () => ({ hp: true, speaker: null }) },
  // (K.SORE .. K.TIGA23: two clocks, full screen)
  { from: K.TIGA23, look: "kamar", a: cu([KAMAR[0] + 0.3, 0, 0.3], 0.15, 5.4, 0.15), b: cu([KAMAR[0] + 0.3, 0, 0.3], 0.15, 5.0, 0.15),
    cast: () => ({ endang: P([KAMAR[0] + 0.3, 0, 0.3], 0.2, "mewek", { armL: NEAR, headNod: 0.14 }, { noProp: true }) }), props: () => ({ hp: true, speaker: null }) },
  // (K.TANPA .. K.GUYS: the muted call, full screen)
  { from: K.GUYS, look: "dini", a: cu(DP[2], 0.2, 5.4, 0.1), b: cu(DP[2], 0.2, 5.15, 0.1),
    cast: (f) => ({ isti: P(DP[2], 0.2, f < K.GANTI ? "mewek" : "senyum", { armR: mixArm(FILM, { swing: 0.7, raise: 0.05, bend: 1.5 }, ease(seg(f, K.GUYS, K.GUYS + 18))), headNod: 0.12 }) }), props: () => ({ speaker: null }) },
  { from: K.RALAT, look: "dini", a: GATE_CAM, cast: aditGate("ngakak"), props: () => ({ gate: true, speaker: null }) },

  // ===== Babak 5: the answer =====
  // (K.MATIIN .. K.DENGER: Bluetooth switched off, full screen)
  { from: K.DENGER, look: "kamar", a: cu([KAMAR[0] + 0.3, 0, 0.3], 0.15, 5.4, 0.15), b: cu([KAMAR[0] + 0.3, 0, 0.3], 0.15, 5.05, 0.15),
    cast: (f, d) => ({ endang: P([KAMAR[0] + 0.3, 0, 0.3], 0.2, d < 30 ? "kaget" : d < 80 ? "mewek" : "ketawa", { armL: NEAR, bob: d > 80 ? Math.abs(Math.sin(f * 0.2)) * 0.03 : 0 }, { noProp: true }) }), props: () => ({ hp: true, speaker: null }) },
  { from: K.DINA27, look: "pagi", a: TWO, b: push(TWO, 0.965),
    cast: (f, d) => ({ dina: P(A2, 0.6, "kesal", { armR: mixArm(DOWN, POINT, ease(seg(d, 2, 16))), headTurn: 0.25, leanFwd: 0.05 }), endang: P(E2, -0.6, "mewek", { headTurn: -0.25, headNod: 0.14 }) }),
    props: () => ({ terpal: true, speaker: null }) },
  { from: K.BUKA28, look: "pagi", a: cu(E2, -0.14, 5.5, 0.1), b: cu(E2, -0.14, 5.3, 0.1),
    cast: (f, d) => ({ endang: P(E2, -0.2, "mewek", { armL: mixArm(DOWN, { swing: 1.0, raise: 0.0, bend: 2.0 }, pulse(d, 2, 26, 8)) }) }), props: () => ({ terpal: true, speaker: null }) },
  { from: K.JATAH, look: "pagi", a: cu(E2, -0.14, 5.3, 0.1), b: cu(E2, -0.14, 5.0, 0.1),
    cast: (f, d) => ({ endang: P(E2, -0.2, d < 40 ? "licik" : "duit", { armR: { swing: 1.2, raise: 0.5, bend: 1.2 }, headTilt: 0.06 }) }), props: () => ({ terpal: true, speaker: null }) },
  { from: K.PAGI29, look: "pagi", a: KEDAI_FAR, b: push(KEDAI_FAR, 0.965),
    cast: (f) => ({ dina: P(KD, 0.2, "ketawa", { bob: Math.abs(Math.sin(f * 0.2)) * 0.03 }), apri: P([0.55, 0, -2.0], -0.85, "terpesona", {}), x1: P([2.0, 0, -1.7], -1.2, "senyum"), x2: P([3.2, 0, -1.5], -1.2, "senyum") }),
    props: () => ({ nyala: true }) },
  { from: K.TOMBOL, look: "pagi", a: SP_CU, b: push(SP_CU, 0.93), cast: () => ({}), props: (f) => ({ nyala: f < W("s2a29", "cuma") - 6 }) },

  // ===== the tail =====
  { from: K.EKOR, look: "ekor", a: two([3.9, 0, -3.0], [5.25, 0, -3.0], 8.8), b: push(two([3.9, 0, -3.0], [5.25, 0, -3.0], 8.8), 0.965),
    cast: () => ({ apri: P([3.9, 0, -3.0], 0.75, "malas", { armL: { swing: 0.85, raise: 0, bend: 1.6 }, headTurn: 0.2 }), endang: P([5.25, 0, -3.0], -0.75, "senyum", { headTurn: -0.2 }) }),
    props: () => ({ speaker: null, door: 1 }) },
  { from: K.IBU31, look: "ekor", a: cu([5.25, 0, -3.0], -0.2, 5.5, 0.1), b: cu([5.25, 0, -3.0], -0.2, 5.25, 0.1),
    cast: (f) => ({ endang: P([5.25, 0, -3.0], -0.4, f < W("s2a31", "Ibu", 1) - 4 ? "malas" : "mewek", { headTilt: 0.05 }) }), props: () => ({ speaker: null, door: 1 }) },
  { from: K.NGAKAK, look: "kamar", a: FOTO_CAM, b: push(FOTO_CAM, 0.9), cast: () => ({}), props: () => ({ speaker: null }) },
  { from: K.KOSINI, look: "ekor", a: DOOR_CAM, b: push(DOOR_CAM, 0.97),
    cast: () => ({ apri: P(DP[0], 0.3, "ngeri", {}, { blink: 0 }), dina: P(DP[1], -0.3, "ngeri", {}, { blink: 0 }), isti: P(DP[2], 0.2, "kosong", { armR: DOWN }, { blink: 0 }), adit: P(DP[3], -0.2, "melotot", {}, { blink: 0, noProp: true }) }),
    props: () => ({ speaker: null, door: 1, emak: EMAK_PINTU }) },
  { from: K.BISIK, look: "ekor", a: cu(DP[3], -0.2, 5.4, 0.1, -0.35), b: cu(DP[3], -0.2, 5.0, 0.1, -0.35),
    cast: () => ({ adit: P(DP[3], -0.2, "mewek", { armL: { swing: 1.0, raise: 0.1, bend: 2.0 } }, { noProp: true }) }), props: () => ({ speaker: null, door: 1, emak: EMAK_PINTU }) },
];
const shotAt = (f: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && f >= SHOTS[i + 1].from) i++;
  const s = SHOTS[i];
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].from : K.END;
  return { s, d: f - s.from, k: seg(f, s.from, end) };
};
/** Apri's es teh: sinks while the kedai is shut, comes back when it opens, sinks a little at the photo */
const teaAt = (f: number) => {
  if (f < K.BARU) return 0.8;
  if (f < K.PAGI29) return lerp(0.8, 0.25, ease(seg(f, K.BARU + 10, K.BARU + 60)));
  if (f < K.EKOR) return lerp(0.25, 1, ease(seg(f, K.PAGI29 + 6, K.PAGI29 + 40)));
  return lerp(1, 0.6, ease(seg(f, K.KOSINI + 10, K.KOSINI + 60)));
};

// ---------- looks ----------
type Look = { bg: string; fog: [number, number]; key: [string, number, V3]; hemi: [string, string, number]; rim: [string, number]; lamp: number; teras: number; bloom: [number, number]; vig: string | null; goyang?: number };
const LOOKS: Record<LookName, Look> = {
  // two in the morning: nearly dark, and whatever light there is comes from the speaker
  dini: { bg: "#0a0e22", fog: [24, 60], key: ["#9fb0ff", 0.75, [-4, 7, 8]], hemi: ["#6f82e0", "#16182e", 0.62], rim: ["#7f95ff", 0.9], lamp: 4, teras: 1.6, bloom: [0.55, 0.8], vig: "6,8,24,0.62" },
  pagi: { bg: "#ffe3c4", fog: [24, 50], key: ["#ffe6c4", 2.2, [-6, 7, 8]], hemi: ["#fff4e6", "#d9b8c0", 1.15], rim: ["#ffd0b0", 0.9], lamp: 0, teras: 0, bloom: [0.28, 0.93], vig: null },
  malam: { bg: "#10152f", fog: [26, 62], key: ["#ffd9a8", 1.6, [4, 5.5, 9]], hemi: ["#8496f0", "#232040", 0.66], rim: ["#7f95ff", 1.2], lamp: 12, teras: 5, bloom: [0.4, 0.86], vig: "16,21,47,0.5" },
  kamar: { bg: "#2a1f2c", fog: [30, 70], key: ["#ffd9b0", 1.5, [3, 7, 8]], hemi: ["#e8c8d8", "#3a2c38", 0.75], rim: ["#7f95ff", 0.5], lamp: 0, teras: 0, bloom: [0.3, 0.9], vig: "30,16,30,0.45" },
  // User, 19 Des 2026: "gelapin adegan seramnya". Until Bu Endang's door opens the night is this: the yard lamps nearly
  // out, the fog close, the corners gone, the camera hand-held. "dini" is what is left once everybody knows what it was.
  seram: { bg: "#05070f", fog: [15, 42], key: ["#8fa2ff", 0.46, [-4, 7, 8]], hemi: ["#5466c8", "#0b0c1a", 0.34], rim: ["#7f95ff", 1.15], lamp: 2.2, teras: 0.7, bloom: [0.7, 0.72], vig: "2,3,12,0.8", goyang: 1 },
  // the tail: the porch at night, colder and dimmer than "malam"
  ekor: { bg: "#0b0f24", fog: [22, 52], key: ["#ffd9a8", 1.05, [4, 5.5, 9]], hemi: ["#7384e0", "#161630", 0.5], rim: ["#7f95ff", 1.2], lamp: 7, teras: 2.6, bloom: [0.45, 0.82], vig: "8,10,30,0.66", goyang: 0.7 },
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
    const kedai = buildKedai(); kedai.position.set(...KEDAI);
    const terpal = buildTerpal(); terpal.position.set(KEDAI[0], 0, KEDAI[2]);
    const sp = buildSpeaker();
    const kamar = buildKamarEndang();
    const g = new THREE.Group();
    g.add(set.root, board.fixed, board.swing, face, kedai, terpal, sp.g, kamar.g);
    return { g, doors: set.doors, gateL: set.gateL, gateR: set.gateR, kedai, terpal, sp, kamar };
  }, []);
  const cast = useMemo(() => ({
    apri: new Warga(APRI), dina: new Warga({ ...DINA, prop: null }), endang: new Warga(BU_ENDANG), isti: new Warga(ISTI), adit: new Warga(ADIT),
    x1: new Warga(WARGA_GANG[1]), x2: new Warga(WARGA_GANG[0]),
  }) as Record<Who, Warga>, []);
  const emak = useMemo(() => new Penampakan("emak"), []);
  const held = useMemo(() => {
    const hp = mkPhone("#e5487a");
    cast.endang.foreL.add(hp);
    return { hp };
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
    const biru = new THREE.PointLight("#4fb8ff", 0, 5, 2);                                       // the speaker's own light
    const layar = new THREE.PointLight("#bfe0ff", 0, 4, 2);                                      // a phone screen at a doorway
    const g = new THREE.Group(); g.add(hemi, key, key.target, rim, rim.target, lamp, teras, biru, layar);
    return { g, hemi, key, rim, lamp, teras, biru, layar };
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
  const c0: V3 = s.look === "kamar" ? KAMAR : [0, 0, 0];
  lights.hemi.color.set(L.hemi[0]); lights.hemi.groundColor.set(L.hemi[1]); lights.hemi.intensity = L.hemi[2];
  lights.key.color.set(L.key[0]); lights.key.intensity = L.key[1];
  lights.key.position.set(c0[0] + L.key[2][0], L.key[2][1], c0[2] + L.key[2][2]);
  lights.key.target.position.set(...c0); lights.key.target.updateMatrixWorld();
  lights.rim.color.set(L.rim[0]); lights.rim.intensity = L.rim[1];
  lights.rim.position.set(c0[0] - 7, 6, c0[2] - 8);
  lights.rim.target.position.set(...c0); lights.rim.target.updateMatrixWorld();
  lights.lamp.intensity = L.lamp; lights.teras.intensity = L.teras;
  fx.bloom.intensity = L.bloom[0];
  (fx.bloom as unknown as { luminanceMaterial: { threshold: number } }).luminanceMaterial.threshold = L.bloom[1];

  // ---- camera ----
  const b = s.b ?? s.a, e = ease(k);
  const pos = lerp3(s.a.pos, b.pos, e), look = lerp3(s.a.look, b.look, e);
  const [gx, gy] = goyangKamera(f, L.goyang ?? 0.3);
  const wx = gx + (s.wob ? Math.sin(f * 0.13) * 0.03 + Math.sin(f * 0.29) * 0.012 : 0), wy = gy + (s.wob ? Math.cos(f * 0.11) * 0.025 : 0);
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(pos[0] + wx, pos[1] + wy, pos[2]);
  cam.fov = lerp(s.a.fov, b.fov, e);
  cam.updateProjectionMatrix();
  cam.lookAt(look[0], look[1], look[2]);

  // ---- props ----
  const sp = pr.speaker === undefined ? SP_MEJA : pr.speaker;
  world.sp.g.visible = !!sp;
  if (sp) { world.sp.g.position.set(sp[0], sp[1], sp[2]); world.sp.g.rotation.y = pr.speaker ? 0.3 : 0.15; }
  const nyala = !!pr.nyala && !!sp;
  world.sp.nyala.visible = nyala;
  world.sp.kresek.visible = !!pr.bag;
  // while it laughs, the speaker shivers
  world.sp.g.rotation.z = nyala && (s.look === "dini" || s.look === "seram") ? Math.sin(f * 1.9) * 0.05 : 0;
  // (in the dark look the speaker is the light on their faces, from below)
  lights.biru.intensity = nyala && s.look !== "pagi" ? (s.look === "seram" ? 5.2 : 2.6) + Math.sin(f * 0.8) * 0.5 : 0;
  if (sp) lights.biru.position.set(sp[0], sp[1] + 0.35, sp[2] + 0.5);
  world.terpal.visible = !!pr.terpal;
  world.gateL.rotation.y = pr.gate ? 1.3 : 0;
  world.gateR.rotation.y = pr.gate ? -1.3 : 0;
  world.doors.forEach((leaf, i) => { leaf.rotation.y = i === 3 ? -1.15 * (pr.door ?? 0) : 0; });
  held.hp.visible = !!pr.hp;
  const en = stage.endang;
  lights.layar.intensity = pr.hp && en && s.look !== "pagi" ? 1.1 : 0;
  if (en) lights.layar.position.set(en.pos[0] + 0.2, 1.5, en.pos[2] + 0.9);
  world.kamar.baling.rotation.z = f * 0.9;
  emak.root.visible = !!pr.emak;
  if (pr.emak) { emak.root.position.set(...pr.emak.at); emak.root.rotation.y = pr.emak.turn ?? 0; emak.setRaut("senyum"); emak.setPose(f / 30, { toleh: pr.emak.toleh ?? 0, melayang: 0.2 }); }

  // ---- cast ----
  const lalu: (Stage | undefined)[] = [];
  const dulu = (j: number) => (lalu[j] ??= s.cast(f - j, d - j, seg(f - j, s.from, s.from + d / Math.max(k, 1e-6))));
  WHO.forEach((who, i) => {
    const w = cast[who];
    const a = stage[who];
    w.root.visible = !!a;
    if (!a) return;
    const base = a.walk !== undefined ? walkPose(a.walk, 1.1) : idlePose(t * 0.8, i * 1.7);
    const def: Pose = {};
    if (who === "apri") def.armR = CUP;
    if (who === "endang") { def.armR = REST; if (pr.hp) def.armL = PHONE; }
    if (who === "isti") def.armR = FILM;
    const { pose, dx } = hidup({ ...base, ...def, ...a.pose, turn: a.turn ?? 0 }, {
      f, seed: i * 1.7, expr: a.expr, ...sejakGanti((j) => dulu(j)[who]?.expr, d, a.expr), bicara: bicaraAt(talking, who, f),
      jalan: a.walk !== undefined, tanganL: !!(a.pose?.armL ?? def.armL), tanganR: !!(a.pose?.armR ?? def.armR) || !a.noProp,
    });
    w.root.rotation.set(0, 0, 0);
    w.setPose(pose);
    w.root.position.set(a.pos[0] + dx, a.pos[1], a.pos[2]);
    w.handR.visible = !a.noProp;
    w.setFace(a.expr, talking(who, f), a.blink ?? (a.expr === "terpesona" || a.expr === "ketawa" ? 0 : blinkAt(f, i)));
    if (who === "apri") w.setTea(teaAt(f));
    if (who === "endang") upright(held.hp, pose.armL);
    w.root.updateMatrixWorld(true);
  });

  return (
    <>
      <primitive object={lights.g} dispose={null} />
      <primitive object={world.g} dispose={null} />
      <primitive object={emak.root} dispose={null} />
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
/** the laugh: [frame, file, volume, how many frames of it]. Chosen by the user from an audition clip (18 Des 2026).
 *  While nobody knows what it is, it rings in an empty yard ("_gema": same laugh, same pitch, a room around it). */
const TAWA: [number, string, number, number][] = [
  [0, "tawa_bayi_gema", 0.55, 140], [K.MASIH + 4, "tawa_bayi_gema", 0.6, 80], [W("s2a11", "dia") - 8, "tawa_bayi_gema", 0.6, 100],
  [K.TERIAK + 30, "tawa_bayi_gema", 0.8, 76], [K.LAGI + 34, "tawa_bayi_gema", 1.0, 90], [K.DUA13 - 2, "tawa_bayi_gema", 0.5, 110], [K.DUA13 + 6, "tawa_nenek_gema", 0.24, 110],
  [K.BERARTI + 6, "tawa_bayi_speaker", 0.5, 56], [K.PAGAR + 20, "tawa_bayi_speaker", 0.4, 80],
  // at the gate it breaks up
  [K.PUTUS + 4, "tawa_bayi_speaker", 0.45, 8], [K.PUTUS + 20, "tawa_bayi_speaker", 0.4, 6], [K.PUTUS + 38, "tawa_bayi_speaker", 0.4, 7],
  [K.BALIK + 50, "tawa_bayi_speaker", 0.6, 70], [E("s2a19") + 2, "tawa_bayi_speaker", 0.85, 36], [K.KELUAR + 36, "tawa_bayi_speaker", 0.8, 60],
  // Bluetooth off: now it comes out of her phone
  [K.DENGER + 28, "tawa_bayi", 0.6, 110],
  // the photo
  [K.NGAKAK + 30, "tawa_nenek_gema", 0.2, 110],
];
// User, 19 Des 2026: "kurang mencekam suasananya. sound effectnya terlalu ceria buat cerita horror."
// So until the door opens nothing here is funny: no pop, ding, boing, womp or buzzer. The dark set comes from
// tools/sfx_seram.py. The old comedy sounds return only after the oddity is explained, and sparingly.
const SFX: [number, string, number][] = [
  // the oddity
  [0, "jreng", 0.45], [K.JAM2, "tit", 0.3], [K.DICABUT + 8, "tik", 0.45], [K.MASIH, "dentum", 0.45], [K.BAYI, "lonceng", 0.3],
  [K.TUTUP + 4, "hembus", 0.3], [W("s2a03", "Kedai") - 2, "gedor", 0.45], [W("s2a03", "Tutup") - 2, "gedor", 0.6], [K.JADI + 10, "hembus", 0.4], [K.JADI + 24, "dentum", 0.4], [K.ADIT5, "gesek", 0.2],
  [K.SEHARI + 4, "notif", 0.35], [K.SEHARI + 16, "tik", 0.25], [K.SEHARI + 28, "tik", 0.25], [K.FOTO + 20, "tit", 0.3], [K.FOTO + 26, "tik", 0.35], [K.BARU + 20, "srooot", 0.3],
  // the receipt and the watch
  [K.STRUK + 6, "scratch", 0.2], [K.CATAT, "hembus", 0.2], [K.CATAT + 12, "tik", 0.35], [K.CATAT + 26, "tik", 0.35], [K.CATAT + 40, "tik", 0.35], [K.HANTU + 50, "denting", 0.25],
  [K.MALAM4, "balik", 0.3], [K.MALAM4 + 30, "tit", 0.3], [K.MALAM4 + 50, "tit", 0.3], [W("s2a11", "dia") - 10, "jreng", 0.4],
  [K.TERIAK + 6, "gesek", 0.25], [K.LAGI + 6, "dentum", 0.45], [K.DUA13 + 40, "bisik", 0.22], [K.NGGAK14 + 40, "lonceng", 0.22],
  [K.BENTAR + 60, "denting", 0.35], [K.MIC + 6, "tik", 0.45], [K.BUKAN16, "hembus", 0.25], [K.BUKAN16 + 20, "tit", 0.3],
  // the walk
  [K.PAGAR, "balik", 0.3], [K.PUTUS + 2, "statik", 0.3], [K.PUTUS + 18, "statik", 0.25], [K.BALIK + 46, "denting", 0.3], [K.DALAM, "dentum", 0.4], [K.PINTU + 4, "hembus", 0.2],
  [K.BUKA + 14, "creak", 0.45],
  // explained: the old sounds may come back
  [K.KELUAR + 30, "ding", 0.3], [K.KILAS, "whoosh", 0.25], [K.SEJAK + 96, "tit", 0.4], [K.SEJAK + 100, "ding", 0.25],
  [K.SORE, "hembus", 0.2], [K.SORE + 10, "tik", 0.3], [K.SORE + 40, "tik", 0.3], [K.GANTI, "ding", 0.35], [K.RALAT, "whoosh", 0.25],
  [K.MATIIN, "whoosh", 0.2], [K.MATIIN + 34, "tit", 0.4], [K.DENGER + 24, "chime", 0.3], [K.DINA27 + 4, "whoosh", 0.2], [W("s2a27", "Kedai") - 2, "dug", 0.3], [W("s2a27", "Buka") - 2, "dug", 0.4],
  [K.JATAH + 40, "kaching", 0.3], [K.PAGI29, "whoosh", 0.25], [K.PAGI29 + 10, "chime", 0.3], [W("s2a29", "cuma") - 6, "tit", 0.4], [W("s2a29", "cuma") - 2, "tik", 0.35],
  // the tail: the one thing nobody explains
  [K.EKOR, "hembus", 0.25], [K.NGAKAK, "lonceng", 0.4], [K.NGAKAK + 4, "dentum", 0.3], [K.KOSINI + 6, "srooot", 0.22],
  [K.END, "dentum", 0.45], [K.END + 24, "denting", 0.3],
];
/** crickets at night, birds by day */
const BEDS = (() => {
  const out: { from: number; to: number; name: string }[] = [];
  SHOTS.forEach((sh, i) => {
    const to = i + 1 < SHOTS.length ? SHOTS[i + 1].from : K.END;
    const name = sh.look === "pagi" ? "burung" : sh.look === "kamar" ? "" : "jangkrik";
    const last = out[out.length - 1];
    if (last && last.name === name) last.to = to; else out.push({ from: sh.from, to, name });
  });
  return out.filter((b) => b.name);
})();
// Music follows the act (user note after S1 Ep 8), and since 19 Des 2026 it is dark until the door opens.
//   the oddity: a low drone and a music box out of tune · the kedai shut: heartbeat · the receipt: a clock and a slow bass ·
//   the fourth night: drone and wind · the walk: heartbeat, cut when the door creaks · her room: warm pad ·
//   after the truth: a calm pad (the cheerful pluck loop is gone) · the tail: the drone, then the music box alone
const MUSIC: [number, number, string, number][] = [
  [0, K.TUTUP, "seram", 0.2], [0, K.TUTUP, "kotakmusik", 0.1],
  [K.TUTUP, K.ADIT5, "cekam", 0.22],
  [K.ADIT5, K.SEHARI, "seram", 0.16],
  [K.SEHARI, K.BENERIN, "sedih", 0.16],
  [K.STRUK, K.MALAM4, "selidik", 0.24],
  [K.MALAM4, K.BENTAR, "seram", 0.22], [K.MALAM4, K.BENTAR, "angin", 0.16],
  [K.BENTAR, K.PAGAR, "selidik", 0.24],
  [K.PAGAR, K.BUKA + 14, "cekam", 0.26],
  [K.KILAS, K.SEJAK, "lega", 0.11],
  [K.JAUH, K.GUYS, "love", 0.2],
  [K.RALAT, K.MATIIN, "lega", 0.13],
  [K.DENGER, K.DINA27, "love", 0.18],
  [K.DINA27, K.EKOR, "lega", 0.13],
  [K.EKOR, K.NGAKAK, "seram", 0.14],
  [K.NGAKAK, K.END, "kotakmusik", 0.16],
];

export const KosS2Ep1: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { s } = shotAt(frame);
  const L = LOOKS[s.look];
  const vol = (base: number, len: number, fadeIn = 15, fadeOut = 15) => (fr: number) => base * interpolate(fr, [0, fadeIn, len - fadeOut, len], [0, 1, 1, 0], CL);
  const in3d = frame < K.END;
  return (
    <AbsoluteFill style={{ background: "#0a0e22" }}>
      <AbsoluteFill>
        <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 38, near: 0.1, far: 220 }}>
          <Scene f={frame} />
        </ThreeCanvas>
      </AbsoluteFill>
      {in3d && L.vig && <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 60% at 50% 48%, rgba(${L.vig.replace(/,[^,]+$/, "")},0) 55%, rgba(${L.vig}) 100%)` }} />}
      <Overlays f={frame} />

      {voice.lines.filter((l) => l.file).map((l) => (
        <Sequence key={l.id} from={l.start} durationInFrames={l.end - l.start + 20}>
          {/* "Ciluk ba!" comes through a door: muffled by the voice script, lifted here so it is still heard */}
          <Audio src={staticFile(l.file!)} volume={l.id === "s2a19" ? 1.7 : 1} />
        </Sequence>
      ))}
      {TAWA.map(([at, name, v, len], i) => (
        <Sequence key={`t${i}`} from={Math.max(0, at)} durationInFrames={len}>
          <Audio src={sfx(name)} volume={vol(v, len, 2, Math.min(10, len / 3))} />
        </Sequence>
      ))}
      {SFX.map(([at, name, v], i) => (
        <Sequence key={i} from={Math.max(0, at)} durationInFrames={150}>
          <Audio src={sfx(name)} volume={v} />
        </Sequence>
      ))}
      {BEDS.map((b) => (
        <Sequence key={b.from} from={b.from} durationInFrames={b.to - b.from}>
          <Audio src={sfx(b.name)} loop volume={vol(b.name === "burung" ? 0.2 : 0.22, b.to - b.from, 8, 8)} />
        </Sequence>
      ))}
      {MUSIC.map(([from, to, name, v], i) => (
        <Sequence key={`m${i}`} from={from} durationInFrames={to - from}>
          <Audio src={sfx(name)} loop volume={vol(v, to - from)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
void bump; void HOLD; void SIDE; void GATE;
