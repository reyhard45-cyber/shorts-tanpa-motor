// "Kos Bu Endang" Season 2 Ep 3 "Arwah di Live Isti" (pola cerita keanehan): white orbs drift behind Isti whenever she
// goes live at eleven at night; her viewers decide she is faking it, report the account, and her gifts are frozen.
// Apri notes when the orbs come, finds the one dry night was the night her window was shut, and works out that they are
// dust lit by her new ring light: his own pillow, beaten out of the window next to hers. Told by Apri in voice-over.
// Frame 0 has to explain itself with the sound off. Stage: S2Engine.tsx. Timing: S2Episode3Time.ts.
// Props: S2Episode3Set.ts. 2D layers: S2Episode3UI.tsx (the orbs themselves are 2D: they are near the lens).
// Voices: tools/voice_kos_s2ep3.py.
import * as THREE from "three";
import { ADIT, APRI, BU_ENDANG, DINA, ISTI } from "../warga/cast";
import { Expr } from "../warga/face";
import { ArmPose, Pose, Warga } from "../warga/rig";
import { buildKos } from "./set";
import { buildBoard } from "./EpisodeV3";
import { E, K, S, TOTAL, W, talking, voice } from "./S2Episode3Time";
import { flat, mkPhone, upright } from "./Episode9Set";
import { boardTex } from "./Episode10Set";
import { buildKedai } from "./Episode11Set";
import { KAMAR, buildKamarEndang } from "./S2Episode1Set";
import { FS, JX, KI, buildFasad, buildJemurBantal, buildKamarIsti, mkBantal, mkSarung, papanSewaTex } from "./S2Episode3Set";
import { Cam, Look, P, Shot, Stage, V3, World, around, cu, ease, lerp, lerp3, makeEpisode, mixArm, pulse, push, seg, two } from "./S2Engine";
import { Overlays } from "./S2Episode3UI";

export const KOS_S2EP3_FRAMES = TOTAL;

type Who = "apri" | "dina" | "endang" | "isti" | "adit";
type LookName = "live" | "kamarI" | "pagi" | "malam" | "luar" | "emak";
/** live: seen through her phone (the ring light is behind the lens, so it is hidden, and the one orb that stays shows).
 *  emak: where that orb is (default: on Isti's shoulder; null hides it). tutup: her window shut. ring: show the ring light.
 *  bantal: where Apri's pillow is. pukul: how hard it is squashed, 0..1. debu: how far the cloud has gone (0 = none). */
type Pr = {
  live?: boolean; emak?: V3 | null; besar?: number; tutup?: boolean; ring?: boolean; papan?: "naik" | "batal"; gate?: boolean;
  bantal?: "sill" | "jemur"; pukul?: number; debu?: number; apri?: "bantal" | "hp"; isti?: "sarung"; film?: boolean;
};

// ---------- places ----------
const ki = (x: number, y: number, z: number): V3 => [KI[0] + x, y, KI[2] + z];
const fs = (x: number, y: number, z: number): V3 => [FS[0] + x, y, FS[2] + z];
const IS = ki(0.45, 0, -0.9);              // Isti, in front of her ring light
const PUNDAK = (p: V3): V3 => [p[0] - 0.56, p[1] + 1.12, p[2] + 0.42];   // the shoulder nearer the middle of the frame
const TAMU = { endang: ki(-0.65, 0, -2.0), dina: ki(1.55, 0, -2.0), adit: ki(-0.45, 0, 0.1) };
const WL = fs(-JX, 0, -0.6), WR = fs(JX, 0, -0.6);    // standing inside Isti's window, and inside Apri's
const A2: V3 = [-0.75, 0, -0.4];
const E2: V3 = [0.75, 0, -0.4];
const BOARD_AT: V3 = [2.6, 2.76, -2.25];
const EB: V3 = [1.75, 0, -1.9];
const GATE: V3 = [5.9, 0, 2.55];
const KEDAI: V3 = [-0.9, 0, -1.6];
const KD: V3 = [-1.15, 0, -2.35];
const TANGGA: V3 = [-4.9, 0, 0.9];
const JEMUR: V3 = [2.4, 0, 0.6];

// ---------- arms ----------
const CUP: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.4 };
const SIP: ArmPose = { swing: 0.95, raise: 0.05, bend: 1.9 };
const PHONE: ArmPose = { swing: 0.75, raise: 0, bend: 1.45 };
const NEAR: ArmPose = { swing: 1.0, raise: 0.02, bend: 1.95 };
const REST: ArmPose = { swing: 0.25, raise: 0.08, bend: 0.55 };
const POINT: ArmPose = { swing: 1.42, raise: 0.05, bend: 0.12 };
const HUG: ArmPose = { swing: 0.7, raise: -0.05, bend: 1.75 };
const FILM: ArmPose = { swing: 0.95, raise: 0.1, bend: 1.25 };
const HOLD: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.3 };
const GIVE: ArmPose = { swing: 1.0, raise: 0.2, bend: 0.5 };
const DOWN: ArmPose = { swing: 0.1, raise: 0.05, bend: 0.2 };
const UP: ArmPose = { swing: 0.3, raise: 2.2, bend: 0.6 };
const TEPUK: ArmPose = { swing: 1.15, raise: -0.35, bend: 0.5 };    // hands together in front
const BUKA: ArmPose = { swing: 1.15, raise: 0.35, bend: 0.5 };
const WRITE: ArmPose = { swing: 0.8, raise: -0.1, bend: 1.6 };
const BOARD: ArmPose = { swing: 1.75, raise: 0.1, bend: 0.2 };
const HIDUNG: ArmPose = { swing: 1.0, raise: -0.1, bend: 2.2 };      // pinching her nose
const WAVE = (t: number): ArmPose => ({ swing: 0.4, raise: 1.9 + Math.sin(t * 7) * 0.25, bend: 0.5 });

// ---------- cameras ----------
// the opening frame, top to bottom: the two hook lines, the live chrome, Isti talking, orbs drifting across behind her
const LIVE_CAM: Cam = { pos: ki(0.1, 1.62, 3.3), look: ki(0.1, 1.5, -3), fov: 40 };
const ROOM_MID: Cam = { pos: ki(0.3, 1.7, 4.8), look: ki(0.3, 1.5, -3), fov: 38 };
const ROOM = around(ki(0.45, 0, -1.2), 0, 9.6, 1.8, 1.4, 34);
const RING_CAM: Cam = { pos: ki(2.7, 1.8, 4.4), look: ki(0.5, 1.45, 0.0), fov: 36 };
const FAS = around(fs(0.1, 0, 0), -0.5, 9.4, 2.05, 1.95, 38);   // from a little to the left: hers near, his beyond
const FAS_L: Cam = { pos: fs(-JX, 1.9, 6.2), look: fs(-JX, 1.85, 0), fov: 30 };
const BOARD_CAM: Cam = { pos: [1.8, 2.0, 3.7], look: [2.3, 2.02, -2.2], fov: 30 };
const BOARD_CU: Cam = { pos: [2.3, 2.7, 1.2], look: [2.6, 2.74, -2.25], fov: 30 };
const GATE_CAM: Cam = { pos: [10.6, 1.45, 2.9], look: [5.6, 1.2, 2.55], fov: 32 };
const TWO = two(A2, E2);
const KEDAI_FAR: Cam = { pos: [0.1, 2.5, 11.0], look: [0.0, 1.7, -1.8], fov: 36 };
const FOTO_CAM: Cam = { pos: [KAMAR[0] + 0.75, 1.9, 1.6], look: [KAMAR[0] + 0.75, 1.9, -2.9], fov: 30 };

type Sh = Shot<Who, LookName, Pr>;
type St = Stage<Who>;
const aditGate = (expr: Expr) => (f: number, d: number): St => {
  const pos = lerp3([3.3, 0, 2.3], GATE, ease(seg(d, 0, 16)));
  const hop = d > 14 ? Math.abs(Math.sin(d * 0.3)) * 0.1 : 0;
  return { adit: P([pos[0], hop, pos[2]], Math.PI / 2, expr, d < 16 ? {} : { armL: { swing: 1.2, raise: 0.25, bend: 1.9 }, armR: { swing: 0.5, raise: 1.7, bend: 0.3 }, leanFwd: 0.12 }, d < 16 ? { walk: d / 6 } : {}) };
};
const LIVE = { live: true } as const;
/** Isti in front of her phone, chatting: a little bob so she never stands dead still */
const isti = (expr: Expr, f: number, pose: Pose = {}): St => ({ isti: P([IS[0], Math.abs(Math.sin(f * 0.09)) * 0.015, IS[2]], 0, expr, pose) });
/** the clarification live: three more faces behind and beside her */
const tamu = (e: Expr): St => ({ endang: P(TAMU.endang, 0, e), dina: P(TAMU.dina, 0, e), adit: P(TAMU.adit, 0, e, {}, { noProp: true }) });
/** the moment the pillow is hit, and the cloud since */
const PUKUL = W("s2c19", "Sekali") - 2;

const SHOTS: Sh[] = [
  // ===== Babak 1: the oddity =====
  { from: 0, look: "live", a: LIVE_CAM, b: push(LIVE_CAM, 0.97), cast: (f) => isti("senyum", f, { armR: WAVE(f / 30) }), props: () => LIVE },
  { from: K.JAM11, look: "live", a: push(LIVE_CAM, 0.97), b: push(LIVE_CAM, 0.94), cast: (f) => isti("ketawa", f), props: () => LIVE },
  { from: K.LANGSUNG, look: "kamarI", a: ROOM_MID, b: push(ROOM_MID, 0.96),
    cast: (f, d) => ({ isti: P(IS, 2.7 * ease(seg(d, 0, 18)), "panik", { headTurn: 0.3 * Math.sin(d * 0.12) }) }), props: () => ({ ring: false }) },
  { from: K.KAMERA, look: "live", a: LIVE_CAM, b: push(LIVE_CAM, 0.96), cast: (f) => isti("panik", f), props: () => LIVE },
  { from: K.NAIK3, look: "live", a: LIVE_CAM, b: push(LIVE_CAM, 0.97), cast: (f) => isti("terpesona", f, { armL: UP, armR: UP }), props: () => LIVE },
  { from: K.SEPAKAT, look: "live", a: push(LIVE_CAM, 0.97), b: push(LIVE_CAM, 0.94), cast: (f) => isti("kaget", f), props: () => LIVE },
  // (K.NIPU .. K.ADIT4: somebody else's clip about her, full screen)
  { from: K.ADIT4, look: "pagi", a: GATE_CAM, cast: aditGate("melotot"), props: () => ({ gate: true }) },
  { from: K.SUMPAH, look: "kamarI", a: cu(IS, 0.1, 5.2, 0.2), b: cu(IS, 0.1, 4.9, 0.2),
    cast: (f) => ({ isti: P(IS, 0.1, "mewek", { armL: mixArm(DOWN, UP, pulse(f, K.SUMPAH + 30, K.SUMPAH + 80, 10)) }) }), props: () => ({ ring: false }) },
  // ===== Babak 2: what it costs =====
  // (K.LAPOR .. K.UANGKOS: the report, full screen)
  { from: K.UANGKOS, look: "kamarI", a: ROOM_MID, b: push(ROOM_MID, 0.95),
    cast: () => ({ isti: P(IS, 0.2, "sedih", { headNod: 0.26 }) }), props: () => ({ ring: false }) },
  { from: K.JUJUR, look: "pagi", a: cu(TANGGA, 0.3, 5.4, 0.15), b: cu(TANGGA, 0.3, 5.15, 0.15),
    cast: (f, d) => ({ apri: P(TANGGA, 0.4, d < 30 ? "malas" : "licik", { armR: mixArm(CUP, SIP, pulse(d, 6, 40, 10)) }) }), props: () => ({ apri: "hp" }) },
  // (K.BIASANYA .. K.SEWA: her old titles, and the new one about her, full screen)
  { from: K.SEWA, look: "pagi", a: BOARD_CAM, b: push(BOARD_CAM, 0.965),
    cast: (f) => ({ endang: P(EB, 0.85, f < W("s2c08", "Sewa") - 4 ? "licik" : "duit", { armL: { ...BOARD, bend: 0.2 + Math.sin(f * 0.5) * 0.06 }, headNod: -0.12, headTurn: 0.3 }) }),
    props: () => ({ papan: "naik" }) },
  { from: K.DINA9, look: "pagi", a: two([TANGGA[0], 0, 0.9], [TANGGA[0] + 1.5, 0, 0.9]), b: push(two([TANGGA[0], 0, 0.9], [TANGGA[0] + 1.5, 0, 0.9]), 0.965),
    cast: (f, d) => ({ apri: P(TANGGA, 0.5, d < 20 ? "melotot" : "mewek", { headTurn: 0.25 }), dina: P([TANGGA[0] + 1.5, 0, 0.9], -0.6, "sinis", { armL: mixArm(DOWN, { swing: 1.2, raise: 0.4, bend: 0.3 }, pulse(d, 8, 60, 10)), headTurn: -0.25 }) }),
    props: () => ({ papan: "naik" }) },

  // ===== Babak 3: looking into it =====
  { from: K.TONTON, look: "pagi", a: cu(TANGGA, 0.3, 5.4, 0.15), b: cu(TANGGA, 0.3, 5.15, 0.15),
    cast: (f) => ({ apri: P(TANGGA, 0.4, "malas", { armR: { ...WRITE, bend: 1.6 + Math.sin(f * 0.5) * 0.06 }, headNod: 0.24 }, { noProp: true }) }), props: () => ({ apri: "hp" }) },
  // (K.STRUK .. K.HUJAN: the back of the receipt, full screen)
  // the replays, seen as she streamed them
  { from: K.HUJAN, look: "live", a: LIVE_CAM, cast: (f) => isti("senyum", f), props: () => ({ live: true, tutup: true }) },
  { from: K.MALAMLAIN, look: "live", a: LIVE_CAM, b: push(LIVE_CAM, 0.97), cast: (f) => isti("ketawa", f * 0.4), props: () => LIVE },
  { from: K.DINA12, look: "live", a: push(LIVE_CAM, 0.97), b: { pos: ki(-0.05, 1.5, 1.9), look: ki(-0.15, 1.2, -3), fov: 40 },
    cast: (f) => isti("ketawa", f * 0.4), props: (f, d) => ({ live: true, besar: 1 + 0.5 * pulse(d, 10, 60, 10) }) },
  { from: K.NEMPEL, look: "pagi", a: two([TANGGA[0], 0, 0.9], [TANGGA[0] + 1.5, 0, 0.9]), b: push(two([TANGGA[0], 0, 0.9], [TANGGA[0] + 1.5, 0, 0.9]), 0.965),
    cast: () => ({ apri: P(TANGGA, 0.5, "malas", { headTurn: 0.1, headNod: 0.2 }), dina: P([TANGGA[0] + 1.5, 0, 0.9], -0.7, "kaget", { armL: { swing: 1.1, raise: 0.3, bend: 0.3 }, headTurn: -0.3, leanFwd: 0.1 }) }),
    props: () => ({ apri: "hp" }) },
  { from: K.LEWAT, look: "pagi", a: cu(TANGGA, 0.3, 5.4, 0.15), b: cu(TANGGA, 0.3, 5.2, 0.15),
    cast: () => ({ apri: P(TANGGA, 0.4, "sinis", {}) }), props: () => ({ apri: "hp" }) },
  { from: K.BEDAK, look: "live", a: LIVE_CAM, b: push(LIVE_CAM, 0.98),
    cast: (f, d) => {
      const buka = d < 60 ? Math.abs(Math.sin(d * 0.26)) : 0;
      return { ...isti("kaget", f), apri: P(ki(-0.35, 0, 0.9), 0.15, "malas", { armL: mixArm(TEPUK, BUKA, buka), armR: mixArm(TEPUK, BUKA, buka) }, { noProp: true }) };
    }, props: () => LIVE },
  { from: K.PENUH, look: "live", a: push(LIVE_CAM, 0.98), b: push(LIVE_CAM, 0.96),
    cast: (f) => ({ ...isti("melotot", f), apri: P(ki(-0.35, 0, 0.9), 0.15, "sinis", { armL: TEPUK, armR: TEPUK }, { noProp: true }) }), props: () => LIVE },
  // (K.DEBU .. K.RING: why dust near a lens turns into an orb, full screen)
  { from: K.RING, look: "kamarI", a: RING_CAM, b: push(RING_CAM, 0.96),
    cast: (f) => isti("senyum", f), props: () => ({ ring: true }) },
  { from: K.SIAPA, look: "kamarI", a: cu(ki(-0.9, 0, 0.2), 0.2, 5.2, 0.15), b: cu(ki(-0.9, 0, 0.2), 0.2, 4.9, 0.15),
    cast: () => ({ apri: P(ki(-0.9, 0, 0.2), 0.3, "sinis", { headTilt: 0.08 }) }), props: () => ({ ring: false }) },
  { from: K.JENDELA, look: "luar", a: FAS, b: push(FAS, 0.97),
    cast: (f, d) => ({ apri: P(WL, 0.2, d < 60 ? "malas" : "kaget", { headTurn: 0.75 * ease(seg(d, 30, 56)), leanFwd: 0.12 }, { noProp: true }) }), props: () => ({ bantal: "sill" }) },
  { from: K.NEPUK, look: "luar", a: FAS_L, b: push(FAS_L, 0.94),
    cast: () => ({ apri: P(WL, 0.2, "kosong", { headTurn: 0.6, leanFwd: 0.12 }, { noProp: true, blink: 0 }) }), props: () => ({ bantal: "sill" }) },
  // every night at ten past eleven: him, at his own window
  { from: K.SEBELUM, look: "luar", a: FAS, b: push(FAS, 0.97),
    cast: (f, d) => ({ apri: P(WR, 0, "malas", { armR: { swing: 1.0 + Math.abs(Math.sin(d * 0.22)) * 0.9, raise: 0.1, bend: 0.4 }, armL: HOLD }, { noProp: true }) }),
    props: (f, d) => ({ bantal: "sill", pukul: Math.abs(Math.cos(d * 0.22)) > 0.8 ? 1 : 0, debu: 0.25 + (d / 78) * 1.1 }) },

  // ===== Babak 4: the proof =====
  { from: K.KLARIF, look: "live", a: LIVE_CAM, b: push(LIVE_CAM, 0.97), cast: (f) => ({ ...isti("panik", f), ...tamu("kesal") }), props: () => LIVE },
  { from: K.MARAH, look: "live", a: push(LIVE_CAM, 0.97), b: push(LIVE_CAM, 0.95), cast: (f) => ({ ...isti("mewek", f), ...tamu("panik") }), props: () => LIVE },
  { from: K.LIAT, look: "live", a: LIVE_CAM, b: push(LIVE_CAM, 0.98),
    cast: (f, d) => ({ ...isti("kesal", f, { armR: mixArm(DOWN, POINT, ease(seg(d, 2, 14))) }), ...tamu("kaget") }), props: () => LIVE },
  { from: K.MASAPRI, look: "kamarI", a: ROOM_MID, b: push(ROOM_MID, 0.96),
    cast: (f, d) => ({ isti: P(IS, 0.9 * ease(seg(d, 0, 10)), "kesal", { armR: UP, headTurn: 0.5 }), ...tamu("kaget") }), props: () => ({ ring: false }) },
  { from: K.TEPUK, look: "luar", a: FAS, b: push(FAS, 0.96),
    cast: (f) => ({ apri: P(WR, 0, f < PUKUL ? "malas" : "sinis", { armR: f < PUKUL ? mixArm(HOLD, UP, ease(seg(f, K.TEPUK + 10, PUKUL - 10))) : { swing: 1.2, raise: 0.1, bend: 0.3 }, armL: HOLD }, { noProp: true }) }),
    props: (f) => ({ bantal: "sill", pukul: pulse(f, PUKUL, PUKUL + 8, 4), debu: f < PUKUL ? 0 : (f - PUKUL) / 42 }) },
  { from: K.SATURT, look: "live", a: LIVE_CAM, b: push(LIVE_CAM, 0.96),
    cast: (f, d) => ({ ...isti(d < 50 ? "melotot" : "ngakak", f), ...tamu(d < 50 ? "melotot" : "cengo") }), props: () => LIVE },
  { from: K.GUYS, look: "kamarI", a: cu(IS, 0.1, 5.2, 0.15), b: cu(IS, 0.1, 5.0, 0.15),
    cast: () => ({ isti: P(IS, 0.1, "senyum", { armL: NEAR, headNod: 0.14 }) }), props: () => ({ ring: false }) },
  { from: K.GANTI21, look: "live", a: LIVE_CAM, b: push(LIVE_CAM, 0.97), cast: (f) => ({ ...isti("ngakak", f), ...tamu("ketawa") }), props: () => LIVE },
  { from: K.RALAT, look: "malam", a: GATE_CAM, cast: aditGate("ngakak"), props: () => ({ gate: true }) },

  // ===== Babak 5: the answer =====
  { from: K.CUCI, look: "pagi", a: TWO, b: push(TWO, 0.965),
    cast: (f, d) => ({ apri: P(A2, 0.6, "mewek", { armL: HUG, armR: HUG, headTurn: 0.25 }, { noProp: true }), endang: P(E2, -0.6, f < W("s2c23", "Cuci") - 4 ? "kesal" : "ngamuk", { armL: HIDUNG, armR: mixArm(REST, { swing: 1.35, raise: 0.1, bend: 0.2 }, ease(seg(d, 2, 16))), headTurn: -0.25, leanFwd: -0.06 }) }),
    props: () => ({ apri: "bantal" }) },
  { from: K.PERTAMA, look: "pagi", a: cu(A2, 0.2, 5.4, 0.15), b: cu(A2, 0.2, 5.1, 0.15),
    cast: (f, d) => ({ apri: P(A2, 0.3, d < 70 ? "sedih" : "mewek", { armL: HUG, armR: HUG, headTilt: 0.1 }, { noProp: true }) }), props: () => ({ apri: "bantal" }) },
  // (K.DICABUT .. K.SARUNG: the gifts are back, full screen)
  { from: K.SARUNG, look: "pagi", a: TWO, b: push(TWO, 0.965),
    cast: (f, d) => ({ isti: P(A2, 0.6, "senyum", { armL: mixArm(HOLD, GIVE, ease(seg(d, 4, 22))), headTurn: 0.25 }), apri: P(E2, -0.6, "kaget", { headTurn: -0.25, armL: mixArm(DOWN, HOLD, ease(seg(d, 20, 36))) }) }),
    props: () => ({ isti: "sarung" }) },
  { from: K.MASBANTAL, look: "pagi", a: cu(E2, -0.2, 5.4, 0.15), b: cu(E2, -0.2, 5.2, 0.15),
    cast: () => ({ apri: P(E2, -0.3, "malu", { headNod: 0.14 }) }) },
  { from: K.SEWA26, look: "pagi", a: BOARD_CAM, b: push(BOARD_CAM, 0.965),
    cast: (f) => ({ endang: P(EB, 0.85, "mewek", { armL: { ...BOARD, swing: 1.75 + Math.sin(f * 0.5) * 0.12 }, headNod: -0.12, headTurn: 0.3 }) }),
    props: (f) => ({ papan: f < K.SEWA26 + 16 ? "naik" : "batal" }) },
  { from: K.ANGKER, look: "pagi", a: KEDAI_FAR, b: push(KEDAI_FAR, 0.97),
    cast: (f) => ({ dina: P(KD, 0.2, "ketawa", { armR: WAVE(f / 30) }), isti: P([0.55, 0, -2.0], -0.85, "senyum", {}) }), props: () => ({ papan: "batal", film: true }) },
  { from: K.BANTALKU, look: "pagi", a: around([JEMUR[0] - 0.75, 0, JEMUR[2]], 0.1, 9.6, 2.0, 1.6, 34), b: around([JEMUR[0] - 0.75, 0, JEMUR[2]], 0.1, 9.1, 2.0, 1.6, 34),
    cast: () => ({ apri: P([JEMUR[0] - 1.75, 0, JEMUR[2] + 0.2], 0.5, "senyum", { headTurn: 0.4 }) }), props: () => ({ bantal: "jemur", papan: "batal" }) },

  // ===== the tail =====
  { from: K.EKOR, look: "kamarI", a: two(ki(-0.3, 0, -0.6), ki(1.2, 0, -0.6), 9.0), b: push(two(ki(-0.3, 0, -0.6), ki(1.2, 0, -0.6), 9.0), 0.965),
    cast: () => ({ isti: P(ki(-0.3, 0, -0.6), 0.55, "panik", { armL: NEAR, headTurn: 0.2 }), apri: P(ki(1.2, 0, -0.6), -0.55, "malas", { headTurn: -0.2 }) }), props: () => ({ ring: false }) },
  { from: K.PUNDAK, look: "live", a: LIVE_CAM, b: { pos: ki(-0.05, 1.5, 1.9), look: ki(-0.15, 1.2, -3), fov: 40 },
    cast: (f) => isti("senyum", f * 0.4), props: (f, d) => ({ live: true, tutup: true, besar: 1 + 0.4 * pulse(d, 20, 80, 12) }) },
  { from: K.EMAK, look: "kamarI", a: cu(ki(-1.4, 0, -0.9), 0.2, 5.5, 0.1), b: cu(ki(-1.4, 0, -0.9), 0.2, 5.25, 0.1),
    cast: () => ({ endang: P(ki(-1.4, 0, -0.9), 0.3, "senyum", { headTilt: 0.06 }) }), props: () => ({ ring: false }) },
  { from: K.FOTO, look: "emak", a: FOTO_CAM, b: push(FOTO_CAM, 0.9), cast: () => ({}) },
  // she moves over, and leaves the place beside her
  { from: K.GESER, look: "live", a: { ...LIVE_CAM, pos: ki(0.3, 1.62, 3.3), look: ki(0.3, 1.5, -3) }, b: { ...LIVE_CAM, pos: ki(0.3, 1.62, 3.15), look: ki(0.3, 1.5, -3) },
    cast: (f, d) => { const u = ease(seg(d, 8, 40)); return { isti: P([IS[0] + 0.42 * u, 0, IS[2]], 0, d < 40 ? "kaget" : "senyum", { headTurn: 0.45 * ease(seg(d, 30, 52)) }) }; },
    props: () => ({ live: true, tutup: true, emak: PUNDAK(IS), besar: 1.25 }) },
  { from: K.BISIK, look: "kamarI", a: cu(ki(1.9, 0, -0.2), -0.2, 5.4, 0.1, -0.35), b: cu(ki(1.9, 0, -0.2), -0.2, 5.0, 0.1, -0.35),
    cast: () => ({ adit: P(ki(1.9, 0, -0.2), -0.2, "mewek", { armL: { swing: 1.0, raise: 0.1, bend: 2.0 } }, { noProp: true }) }), props: () => ({ ring: false }) },
];

/** Apri's es teh: full while he enjoys the show, gone when his own rent goes up, back when the pillow hangs in the yard */
const teaAt = (f: number) => {
  if (f < K.DINA9) return 0.9;
  if (f < K.BANTALKU) return lerp(0.9, 0.2, ease(seg(f, K.DINA9 + 6, K.DINA9 + 40)));
  return lerp(0.2, 1, ease(seg(f, K.BANTALKU + 6, K.BANTALKU + 40)));
};

// ---------- looks ----------
const LOOKS: Record<LookName, Look> = {
  // through her phone: the ring light is the only real light, flat and warm, the room behind falls away
  live: { bg: "#1b1626", fog: [40, 90], key: ["#fff2dc", 2.3, [0.2, 2.4, 9]], hemi: ["#ffe0e6", "#3a2c38", 0.62], rim: ["#7f95ff", 0.5], lamp: 0, teras: 0, bloom: [0.5, 0.82], vig: "20,12,30,0.4" },
  kamarI: { bg: "#2a1f2c", fog: [40, 90], key: ["#ffe0c0", 1.7, [1.2, 6, 9]], hemi: ["#f6d8e0", "#3a2c38", 0.85], rim: ["#7f95ff", 0.5], lamp: 0, teras: 0, bloom: [0.4, 0.86], vig: "30,16,30,0.35" },
  pagi: { bg: "#ffe3c4", fog: [24, 50], key: ["#ffe6c4", 2.2, [-6, 7, 8]], hemi: ["#fff4e6", "#d9b8c0", 1.15], rim: ["#ffd0b0", 0.9], lamp: 0, teras: 0, bloom: [0.28, 0.93], vig: null },
  malam: { bg: "#10152f", fog: [26, 62], key: ["#ffd9a8", 1.6, [4, 5.5, 9]], hemi: ["#8496f0", "#232040", 0.66], rim: ["#7f95ff", 1.2], lamp: 12, teras: 5, bloom: [0.4, 0.86], vig: "16,21,47,0.5" },
  luar: { bg: "#0c1128", fog: [30, 70], key: ["#b9c6ff", 1.9, [-4, 7, 10]], hemi: ["#8f9ee6", "#1c2040", 1.0], rim: ["#7f95ff", 0.6], lamp: 0, teras: 0, bloom: [0.5, 0.8], vig: "6,8,24,0.55" },
  emak: { bg: "#2a1f2c", fog: [30, 70], key: ["#ffd9b0", 1.5, [3, 7, 8]], hemi: ["#e8c8d8", "#3a2c38", 0.75], rim: ["#7f95ff", 0.5], lamp: 0, teras: 0, bloom: [0.3, 0.9], vig: "30,16,30,0.45" },
};

// ---------- world ----------
const build = (cast: Record<Who, Warga>): World<Who, Pr> => {
  const set = buildKos();
  set.ember.visible = false;
  const board = buildBoard();
  const mkFace = (map: THREE.Texture, key: string) => { const m = flat(0.8, 0.8, map, key); m.position.set(BOARD_AT[0], BOARD_AT[1], BOARD_AT[2] + 0.03); return m; };
  const papan = { naik: mkFace(papanSewaTex(false), "s2ep3-papan-naik"), batal: mkFace(papanSewaTex(true), "s2ep3-papan-batal"), lunas: mkFace(boardTex(2), "ep10-papan-2") };
  const kedai = buildKedai(); kedai.position.set(...KEDAI);
  const kamar = buildKamarIsti();
  const fasad = buildFasad();
  const jemur = buildJemurBantal(); jemur.position.set(...JEMUR);
  const emak = buildKamarEndang();
  // the one that stays: a soft ball of light and its halo
  const orb = new THREE.Group();
  orb.add(new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.95, depthTest: false })), new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: "#fff6e0", transparent: true, opacity: 0.32, depthTest: false })));
  orb.renderOrder = 10; orb.children.forEach((c) => { c.renderOrder = 10; });
  const g = new THREE.Group();
  g.add(set.root, board.fixed, board.swing, papan.naik, papan.batal, papan.lunas, kedai, kamar.g, fasad.g, jemur, emak.g, orb);
  const bantalApri = mkBantal(), hpApri = mkPhone("#f08a3c"), sarung = mkSarung();
  cast.apri.foreL.add(bantalApri, hpApri); cast.isti.foreL.add(sarung);
  const sillY = fasad.bantal.position.y;
  return {
    g,
    update: ({ pr, stage, f }) => {
      const live = !!pr.live;
      kamar.ring.visible = pr.ring ?? false;
      kamar.tutup.visible = !!pr.tutup;
      const ist = stage.isti;
      const at = pr.emak === undefined ? (live && ist ? PUNDAK(ist.pos) : null) : pr.emak;
      orb.visible = !!at;
      if (at) { orb.position.set(at[0], at[1] + Math.sin(f * 0.07) * 0.015, at[2]); orb.scale.setScalar(pr.besar ?? 1); }
      papan.naik.visible = pr.papan === "naik"; papan.batal.visible = pr.papan === "batal"; papan.lunas.visible = !pr.papan;
      set.gateL.rotation.y = pr.gate ? 1.3 : 0; set.gateR.rotation.y = pr.gate ? -1.3 : 0;
      fasad.bantal.visible = pr.bantal === "sill";
      const p = pr.pukul ?? 0;
      fasad.bantal.scale.set(1 + 0.12 * p, 1 - 0.4 * p, 1 + 0.1 * p); fasad.bantal.position.y = sillY - 0.05 * p;
      const u = pr.debu ?? 0;
      fasad.debu.forEach(({ b, v, y, z, w }) => {
        const t = u * v;
        b.visible = u > 0 && t < 1.25;
        // out of his window, a little up, then along the wall and in at hers
        b.position.set(JX - t * 2 * JX * 1.05, fasad.wy - 0.35 + y * 0.55 + Math.sin(t * 3 + w) * 0.16 + t * 0.25, 0.4 + z + Math.sin(t * 3.1) * 0.25 - Math.max(0, t - 0.85) * 2.2);
        b.scale.setScalar(0.7 + t * 0.9);
      });
      jemur.visible = pr.bantal === "jemur";
      bantalApri.visible = pr.apri === "bantal"; hpApri.visible = pr.apri === "hp"; sarung.visible = pr.isti === "sarung";
    },
    defPose: (who, pr): Pose => {
      if (who === "apri") return { armR: CUP, ...(pr.apri === "hp" ? { armL: PHONE } : pr.apri === "bantal" ? { armL: HUG } : {}) };
      if (who === "endang") return { armR: REST };
      if (who === "isti") return pr.film ? { armR: FILM } : pr.isti ? { armL: HOLD } : {};
      return {};
    },
    after: (who, w, pose, pr, f) => {
      if (who === "apri") { w.setTea(teaAt(f)); upright(bantalApri, pose.armL); upright(hpApri, pose.armL); }
      if (who === "isti") { upright(sarung, pose.armL); w.handR.visible = !!pr.film; }
    },
  };
};

// ---------- audio ----------
const SFX: [number, string, number][] = [
  [0, "notif", 0.4], [20, "chime", 0.3], [K.JAM11, "tit", 0.35], [K.LANGSUNG + 6, "whoosh", 0.25], [K.KAMERA, "sting", 0.3], [K.NAIK3 + 6, "kaching", 0.35], [K.NAIK3 + 30, "kaching", 0.3],
  [K.SEPAKAT, "tetot", 0.3], [K.SEPAKAT + 14, "pop", 0.25], [K.SEPAKAT + 28, "pop", 0.25], [K.NIPU, "thud", 0.5], [K.ADIT4, "whoosh", 0.3], [K.SUMPAH + 6, "notif", 0.5],
  [K.LAPOR, "whoosh", 0.25], [K.LAPOR + 14, "womp", 0.35], [K.LAPOR + 50, "tetot", 0.3], [K.UANGKOS + 8, "srooot", 0.3],
  [K.JUJUR + 8, "srooot", 0.4], [K.BIASANYA, "whoosh", 0.25], [K.BIASANYA + 8, "pop", 0.3], [K.BIASANYA + 22, "pop", 0.3], [K.BIASANYA + 36, "pop", 0.3], [K.SEKARANG + 4, "thud", 0.5],
  [K.SEWA + 6, "scratch", 0.35], [W("s2c08", "Viral") - 2, "dug", 0.3], [W("s2c08", "Sewa") - 2, "kaching", 0.45], [K.DINA9 + 4, "sting", 0.3], [K.DINA9 + 20, "srooot", 0.4],
  [K.TONTON + 6, "scratch", 0.2], [K.STRUK, "whoosh", 0.25], [K.STRUK + 10, "pop", 0.25], [K.STRUK + 22, "pop", 0.25], [K.STRUK + 34, "pop", 0.25], [K.STRUK + 46, "pop", 0.25], [K.STRUK + 58, "pop", 0.25], [K.RABU + 4, "dug", 0.4],
  [K.HUJAN, "whoosh", 0.25], [K.HUJAN + 10, "tit", 0.3], [K.MALAMLAIN, "whoosh", 0.25], [K.MALAMLAIN + 60, "ding", 0.3], [K.DINA12 + 10, "boing", 0.25], [K.LEWAT + 6, "whoosh", 0.3],
  [K.BEDAK + 12, "pop", 0.4], [K.BEDAK + 24, "pop", 0.4], [K.BEDAK + 36, "pop", 0.4], [K.PENUH, "sting", 0.4], [K.DEBU, "whoosh", 0.25], [K.DEBU + 30, "pop", 0.3], [K.DEBU + 70, "ding", 0.35],
  [K.RING + 4, "chime", 0.3], [K.SIAPA + 30, "tit", 0.3], [K.JENDELA, "whoosh", 0.2], [K.JENDELA + 56, "dug", 0.4], [K.NEPUK, "womp", 0.35], [K.SEBELUM, "whoosh", 0.25], [K.SEBELUM + 14, "thud", 0.35], [K.SEBELUM + 42, "thud", 0.35],
  [K.KLARIF, "notif", 0.45], [K.MARAH + 4, "pop", 0.25], [K.MARAH + 16, "pop", 0.25], [K.MARAH + 28, "pop", 0.25], [K.MARAH + 40, "pop", 0.25], [K.MARAH + 60, "tetot", 0.3],
  [K.LIAT + 4, "whoosh", 0.25], [K.TEPUK, "riser", 0.35], [PUKUL, "thud", 0.7], [PUKUL + 4, "whoosh", 0.45], [K.SATURT, "sting", 0.4], [K.SATURT + 50, "boing", 0.3], [K.SATURT + 70, "kaching", 0.3],
  [K.GANTI21, "ding", 0.45], [K.RALAT, "whoosh", 0.3],
  [K.CUCI + 4, "whoosh", 0.25], [W("s2c23", "Bantal") - 2, "dug", 0.3], [W("s2c23", "Cuci") - 2, "dug", 0.4], [K.PERTAMA + 70, "womp", 0.25],
  [K.DICABUT, "whoosh", 0.25], [K.DICABUT + 10, "ding", 0.4], [K.DICABUT + 26, "kaching", 0.4], [K.DICABUT + 44, "kaching", 0.35], [K.SARUNG + 22, "pop", 0.3], [K.MASBANTAL + 4, "boing", 0.3],
  [K.SEWA26 + 16, "scratch", 0.4], [K.ANGKER, "chime", 0.35], [K.BANTALKU + 6, "thud", 0.35], [K.BANTALKU + 30, "ding", 0.35],
  [K.EKOR, "whoosh", 0.2], [K.PUNDAK + 20, "dug", 0.35], [K.FOTO, "dug", 0.4], [K.GESER + 30, "chime", 0.25], [K.BISIK + 2, "tetot", 0.2],
  [K.END, "sting", 0.4], [K.END + 10, "pop", 0.35], [K.END + 24, "ding", 0.4],
];
// Music follows the act (user note after S1 Ep 8), kept low under the voices.
//   the orbs: sneaky pizzicato · the pile-on: tension · the report: sad keys · Apri enjoying it: the cheerful loop ·
//   the replays and the powder: sneaky · the windows: tension · the clarification: tension, cut at the blow ·
//   the cloud arrives: the win loop · the tail: nothing
const MUSIC: [number, number, string, number][] = [
  [0, K.SEPAKAT, "misteri", 0.2],
  [K.SEPAKAT, K.ADIT4, "tegang", 0.16],
  [K.LAPOR, K.JUJUR, "sedih", 0.16],
  [K.JUJUR, K.DINA9, "bgm", 0.1],
  [K.TONTON, K.DEBU, "misteri", 0.26],
  [K.JENDELA, K.KLARIF, "tegang", 0.17],
  [K.KLARIF, K.TEPUK, "tegang", 0.2],
  [K.SATURT + 40, K.CUCI, "menang", 0.13],
  [K.CUCI, K.EKOR, "bgm", 0.12],
];

export const KosS2Ep3 = makeEpisode<Who, LookName, Pr>({
  end: K.END,
  shots: SHOTS,
  looks: LOOKS,
  center: (look) => (look === "emak" ? KAMAR : look === "luar" ? FS : look === "live" || look === "kamarI" ? KI : [0, 0, 0]),
  cast: { apri: APRI, dina: { ...DINA, prop: null }, endang: BU_ENDANG, isti: ISTI, adit: ADIT },
  build,
  talking,
  voice,
  sfx: SFX,
  bed: (look) => (look === "pagi" ? "burung" : look === "malam" || look === "luar" ? "jangkrik" : ""),
  music: MUSIC,
  Overlays,
});
void E; void S; void lerp; void GIVE;
