// "Kos Bu Endang" Bagian 5: "Token Listrik" (naskah revisi 11 Des 2026 di KOS-BU-ENDANG-S1.md). 1080x1920, 30 fps.
// Timing comes from voice_ep5.json (tools/voice_kos_ep5.py). Same engine as Episode4 (global blocking per actor, shots only
// choose the camera, auto-dodge, name cards). First episode in the new format: one topic (which appliance eats the most
// electricity), a hook that reads without context (the prepaid meter at 0,00 kWh), and a last line asked to the viewer.
// New here: the courtyard at night with the power out (one torch that follows the camera, Bu Endang lit from below by her
// phone), the prepaid meter, the "hitung listrik" board, the magic com card, and the "A atau B" end card.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { APRI, BU_ENDANG, DINA } from "../warga/cast";
import { Expr } from "../warga/face";
import { ArmPose, Pose, Warga, blinkAt, clothTex, cyl, idlePose, mesh, rbox, sphere, toon, walkPose } from "../warga/rig";
import { buildKos } from "./set";
import { buildBoard } from "./EpisodeV3";
import voice from "./voice_ep5.json";

const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });

export const KOS_EP5_FRAMES = voice.total;

type V3 = [number, number, number];
type Who = "apri" | "dina" | "endang";

// ---------- helpers ----------
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const seg = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
const ease = (x: number) => x * x * (3 - 2 * x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const line = (id: string) => voice.lines.find((l) => l.id === id)!;
const S = (id: string) => line(id).start;
const E = (id: string) => line(id).end;
/** frame at which the n-th word starting with `w` begins in line `id` */
const W = (id: string, w: string, n = 0) => line(id).words.filter((x) => x.w.toLowerCase().replace(/^\W+/, "").startsWith(w.toLowerCase()))[n].f;
/** yaw that makes an actor at `a` face `b` (turn 0 = facing +z / the camera side) */
const face = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const lerpA = (a: number, b: number, t: number) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};
/** 0 -> 1 -> 0 pulse: rises over [a, a+r], falls over [b, b+r] */
const pulse = (f: number, a: number, b: number, r = 8) => ease(seg(f, a, a + r)) * (1 - ease(seg(f, b, b + r)));
/** one sine bump over [a, a+len] */
const bump = (f: number, a: number, len: number) => (f >= a && f < a + len ? Math.sin(seg(f, a, a + len) * Math.PI) : 0);
const mixArm = (a: ArmPose, b: ArmPose, t: number): ArmPose => ({ swing: lerp(a.swing ?? 0, b.swing ?? 0, t), raise: lerp(a.raise ?? 0, b.raise ?? 0, t), bend: lerp(a.bend ?? 0, b.bend ?? 0, t) });
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const talking = (who: Who, f: number) => {
  for (const l of voice.lines) {
    if (l.who !== who || f < l.start - 1 || f > l.end + 1) continue;
    for (const w of l.words) if (f >= w.f && f <= w.e) return (f - w.f) % 6 < 4;
  }
  return false;
};

// ---------- key frames ----------
const HOOK_END = S("f01") - 10;          // the meter -> Bu Endang, lit from below
const TO_APRI = S("f02") - 8;            // the torch finds Apri
const POINT = E("f02") + 5;              // centong: the laptop, the fan
const BOARD = POINT + 28;                // the torch sweeps the "USUL NAMA WIFI" board
const DINA_WALK = POINT;                 // Dina comes over (unseen)
const DINA_IN = S("f04") - 12;
const FAN = W("f04", "Watt") - 8;        // she tips the fan over to read its sticker
const TILT = W("f04", "Watt") - 3;
const CALC_IN = S("f05") - 6;            // the "hitung listrik" board, full screen
const CALC_OUT = E("f05") + 8;
const MAGIC = W("f06", "ini") - 3;       // the torch lands on the magic com
const MC_CARD = W("f06", "sebulan") - 2;
const TO_APRI2 = S("f07") - 6;
const HUG = S("f08") - 8;                // Bu Endang hugs her magic com
const UP = S("f09") - 4;                 // and straightens up again
const TO_APRI3 = S("f10") - 5;
const ASK = S("f11") - 10;               // she turns to the lens
const END_CARD = E("f11") + 12;

// ---------- positions (courtyard: building at z = -4.5, bench at x = -2.1, gate on the right) ----------
const APRI_SIT: V3 = [-2.3, 0, 0.3];
const FAN_AT: V3 = [-1.2, 0.51, 0.3];       // on the bench, beside Apri
const LAPTOP_AT: V3 = [-2.3, 0.66, 0.68];   // on his lap
const DINA_FROM: V3 = [1.2, 0, -2.6];
const DINA_AT: V3 = [-0.55, 0, 0.95];
const ENDANG_AT: V3 = [1.45, 0, 0.75];
const ENDANG_MC: V3 = [2.02, 0, 0.6];
const TABLE: V3 = [2.85, 0, 0.5];           // her little table with the magic com
const MC_Y = 0.82;
const WB: V3 = [4.4, 0, -1.6];              // whiteboard on an easel

type State = { vis: boolean; pos: V3; pose: Pose; expr: Expr; talk: boolean };
const HIDDEN: State = { vis: false, pos: [0, -9, 0], pose: {}, expr: "netral", talk: false };
const SIT = { bob: -0.05, legL: 1.2, legR: 1.2 };

// ---------- directors ----------
// Left to right: Apri on the bench with his laptop, the fan, Dina, Bu Endang, her table with the magic com.
function endang(f: number): State {
  const t = f / 30;
  const talk = talking("endang", f);
  if (f >= END_CARD) return HIDDEN;
  const toMc = ease(seg(f, TO_APRI2 + 4, TO_APRI2 + 30));        // she edges over to her magic com while the lens is on Apri
  const pos = lerp3(ENDANG_AT, ENDANG_MC, toMc);
  const wag = pulse(f, W("f01", "Siapa") - 3, E("f01"), 5);
  const pointing = pulse(f, POINT, BOARD + 6, 6);
  const jab = Math.max(bump(f, POINT + 3, 12), bump(f, POINT + 15, 12));
  const toDina = pulse(f, DINA_IN, MAGIC - 6, 10);
  const toMagic = pulse(f, MAGIC - 6, HUG - 8, 8);
  const hug = pulse(f, HUG, UP - 3, 7);
  const up = pulse(f, UP, TO_APRI3 + 4, 6);
  const toApri = pulse(f, TO_APRI3 + 4, ASK - 4, 8);
  const ask = ease(seg(f, ASK - 2, ASK + 9));
  const optA = pulse(f, W("f11", "Bagi") - 3, W("f11", "atau") - 2, 5);
  const optB = pulse(f, W("f11", "sesuai") - 3, E("f11") + 6, 5);
  let expr: Expr = "kesal";
  if (f >= DINA_IN + 8) expr = "malas";
  if (f >= S("f05")) expr = "netral";
  if (f >= MC_CARD + 4) expr = "kaget";
  if (f >= S("f07") + 20) expr = "panik";
  if (f >= HUG) expr = "sedih";
  if (f >= UP) expr = "kesal";
  if (f >= W("f09", "dibagi")) expr = "licik";
  if (f >= TO_APRI3 + 12) expr = "kaget";
  if (f >= ASK) expr = "senyum";
  if (f >= W("f11", "Bagi") - 2) expr = "licik";
  let turn = -0.45;                                   // toward the bench, cheated to the lens
  turn = lerpA(turn, -0.8, pointing);
  turn = lerpA(turn, -0.6, toDina);
  turn = lerpA(turn, 0.7, toMagic);
  turn = lerpA(turn, 0.95, hug);
  turn = lerpA(turn, 0.15, up);
  turn = lerpA(turn, -0.55, toApri);
  turn = lerpA(turn, 0, ask);
  const PHONE: ArmPose = { swing: 0.45, raise: 0.15, bend: 1.45 };   // her phone torch, below her chin
  const HUGA: ArmPose = { swing: 1.0, raise: 0.2, bend: 0.6 };
  let armL = mixArm(PHONE, HUGA, hug);
  armL = mixArm(armL, { swing: 0.85, raise: 0.55, bend: 0.9 }, optA * ask);                                   // "bagi rata": left palm up
  let armR: ArmPose = { swing: 0.4 + 0.5 * wag, raise: 0.1 + 0.5 * wag + wag * Math.sin(t * 14) * 0.2, bend: 0.9 };
  armR = mixArm(armR, { swing: 0.45 + 0.3 * jab, raise: 1.15, bend: 0.15 }, pointing);                        // centong at Apri's things
  armR = mixArm(armR, HUGA, hug);
  armR = mixArm(armR, { swing: 0.3, raise: 2.0 + Math.sin(t * 12) * 0.12, bend: 0.3 }, up);                   // "Ya udah!": centong in the air
  armR = mixArm(armR, { swing: 1.3 + 0.12 * optB, raise: 0.12, bend: 0.1 }, ask);                             // centong at the viewer
  const base = idlePose(t, 6);
  return { vis: true, pos, pose: { ...base, turn, bob: (base.bob ?? 0) + bump(f, UP, 10) * 0.06 + bump(f, ASK + 2, 10) * 0.04,
    leanFwd: 0.3 * hug + 0.08 * pointing + 0.06 * ask, headTurn: -0.15 * pointing + 0.2 * toMagic, headNod: 0.25 * hug, headTilt: (base.headTilt ?? 0) + 0.1 * hug - 0.06 * ask,
    armL, armR }, expr, talk };
}

function apri(f: number): State {
  const t = f / 30;
  const talk = talking("apri", f);
  if (f >= END_CARD) return HIDDEN;
  const seen = ease(seg(f, TO_APRI - 4, TO_APRI + 6));          // looks up from the screen when the torch hits him
  const clutch = pulse(f, TO_APRI + 2, DINA_IN + 20, 6);        // hugs the laptop
  const smug = pulse(f, TO_APRI2, HUG + 10, 8);
  const protest = pulse(f, TO_APRI3, ASK - 6, 5);
  const jab = Math.max(bump(f, W("f10", "Bu") - 3, 10), bump(f, W("f10", "Ibu") - 3, 12));
  let expr: Expr = "netral";
  if (f >= TO_APRI) expr = "kaget";
  if (f >= S("f02") + 10) expr = "kesal";
  if (f >= POINT) expr = "panik";
  if (f >= DINA_IN + 4) expr = "terpesona";
  if (f >= S("f04") + 40) expr = "netral";
  if (f >= W("f05", "empat")) expr = "panik";
  if (f >= MC_CARD + 4) expr = "kaget";
  if (f >= TO_APRI2 - 12) expr = "licik";
  if (f >= HUG) expr = "ketawa";
  if (f >= W("f09", "dibagi")) expr = "kaget";
  if (f >= TO_APRI3) expr = "kesal";
  if (f >= ASK) expr = "malas";
  const LAP: ArmPose = { swing: 0.75, raise: 0.1, bend: 0.75 };      // hands on the keyboard
  const HOLD: ArmPose = { swing: 0.95, raise: -0.15, bend: 1.2 };
  let armL = mixArm(LAP, HOLD, clutch), armR = mixArm(LAP, HOLD, clutch);
  armR = mixArm(armR, { swing: 0.9, raise: 0.1, bend: 1.9 }, smug * 0.8);                 // hand at his chin
  armL = mixArm(armL, { swing: 0.5 + 0.2 * jab, raise: 1.15 + 0.1 * jab, bend: 0.1 }, protest);   // points at Bu Endang
  const base = idlePose(t);
  return { vis: true, pos: APRI_SIT, pose: { ...base, ...SIT, bob: SIT.bob + bump(f, TO_APRI, 8) * 0.05 + bump(f, TO_APRI3, 8) * 0.05,
    turn: 0.25 + 0.2 * protest, lean: 0.06 * smug, leanFwd: 0.12 * clutch - 0.08 * smug + 0.1 * protest,
    headTurn: 0.35 * seen + 0.15 * protest, headNod: 0.25 * (1 - seen), headTilt: (base.headTilt ?? 0) + 0.14 * smug, armL, armR }, expr, talk };
}

function dina(f: number): State {
  const t = f / 30;
  const talk = talking("dina", f);
  if (f < DINA_WALK + 3 || f >= END_CARD) return HIDDEN;
  const hair = 0.35 + Math.sin(t * 2) * 0.1;
  const ARRIVE = S("f04") - 6;
  if (f < ARRIVE) {
    const k = seg(f, DINA_WALK + 3, ARRIVE);
    return { vis: true, pos: lerp3(DINA_FROM, DINA_AT, ease(k) * 0.3 + k * 0.7), pose: { ...walkPose((f - DINA_WALK) / 18, 0.8), turn: face(DINA_FROM, DINA_AT), headTurn: 0.1, hair: 0.35 + Math.sin(t * 3) * 0.12,
      armR: { swing: 0.8, raise: 0.05, bend: 0.5 } }, expr: "senyum", talk };
  }
  const calm = pulse(f, S("f04") - 4, W("f04", "Kita") - 4, 6);      // "Sabar, Bu": a palm toward Bu Endang
  const read = pulse(f, FAN - 4, CALC_OUT - 10, 8);                  // bends to the fan
  const toMagic = ease(seg(f, CALC_OUT - 8, CALC_OUT + 2));          // turns her torch on the magic com
  const giggle = pulse(f, MC_CARD + 8, ASK, 8);
  let expr: Expr = "senyum";
  if (f >= FAN) expr = "netral";
  if (f >= CALC_OUT - 8) expr = "senyum";
  if (f >= MC_CARD) expr = "kaget";
  if (f >= E("f06") - 10) expr = "ketawa";
  if (f >= W("f09", "dibagi") + 6) expr = "kaget";
  if (f >= ASK) expr = "senyum";
  const TORCH: ArmPose = { swing: 0.75, raise: 0.05, bend: 0.55 };
  const armR = mixArm(TORCH, { swing: 1.05, raise: 0.2, bend: 0.2 }, toMagic * (1 - seg(f, HUG, HUG + 10) * 0.5));
  let armL: ArmPose = { swing: 0.3, raise: 0.05, bend: 0.5 };
  armL = mixArm(armL, { swing: 0.7, raise: 0.9, bend: 0.5 }, calm);
  armL = mixArm(armL, { swing: 1.0, raise: 0.35, bend: 0.15 }, read);
  return { vis: true, pos: DINA_AT, pose: { ...idlePose(t, 5), turn: lerpA(-0.7, 0.75, toMagic), bob: bump(f, ARRIVE, 10) * 0.05 + giggle * Math.abs(Math.sin(t * 9)) * 0.015,
    lean: -0.2 * read, leanFwd: 0.14 * read, headTurn: 0.55 * calm - 0.1 * read, headNod: 0.25 * read, headTilt: 0.06 + 0.08 * giggle, hair, armL, armR }, expr, talk };
}

const DIRECT: Record<Who, (f: number) => State> = { apri, dina, endang };

// ---------- shots ----------
type Cam = { pos: V3; look: V3; fov: number };
/** torch: "cam" = a torch held beside the lens, aimed at the shot's target (or at `at`); "under" = only Bu Endang's phone below her chin */
type Shot = { from: number; a: Cam; b?: Cam; who?: Who; lock?: boolean; torch?: "cam" | "under" | "off"; at?: (f: number) => V3; angle?: number };
/** camera `dist` away from `target` at yaw `ang` (same convention as `face`), lens at height `y` */
const around = (target: V3, ang: number, dist: number, y: number, lookY: number, fov: number): Cam => ({
  pos: [target[0] + Math.sin(ang) * dist, y, target[2] + Math.cos(ang) * dist], look: [target[0], lookY, target[2]], fov,
});
const push = (c: Cam, k = 0.9): Cam => ({ ...c, pos: lerp3(c.look, c.pos, k) as V3 });

const ENDANG_LOW = around(ENDANG_AT, -0.3, 5.3, 1.15, 1.55, 30);                               // from below, like her torch
const ENDANG_MED = around(ENDANG_AT, -0.5, 6.4, 1.5, 1.3, 32);
const apriCU = (ang: number, d: number) => around([APRI_SIT[0], 0, APRI_SIT[2] + 0.15], ang, d, 1.6, 1.22, 30);
const dinaCU = (ang: number, d: number) => around(DINA_AT, ang, d, 1.7, 1.5, 30);
const BOARD_CAM: Cam = { pos: [4.1, 1.5, 2.7], look: [WB[0], 1.48, WB[2]], fov: 40 };
const FAN_CAM: Cam = { pos: [-1.75, 1.2, 3.5], look: [-1.12, 0.92, 0.3], fov: 30 };
const MC_CAM: Cam = { pos: [2.55, 1.45, 3.9], look: [TABLE[0], 1.12, TABLE[2]], fov: 28 };    // magic com in the middle band, the card above it
const HUG_CAM: Cam = { pos: [2.2, 1.5, 6.4], look: [2.42, 1.25, 0.55], fov: 30 };
const askCam = (d: number) => around(ENDANG_MC, 0, d, 1.6, 1.4, 30);
const MC_TOP: V3 = [TABLE[0], MC_Y + 0.3, TABLE[2]];
const RAW_SHOTS: Shot[] = [
  { from: 0, lock: true, a: ENDANG_LOW, torch: "under" },                                                     // hidden behind the meter
  { from: HOOK_END, lock: true, a: ENDANG_LOW, b: push(ENDANG_LOW, 0.9), torch: "under" },
  { from: TO_APRI, who: "apri", a: apriCU(0.3, 5.7), b: apriCU(0.3, 5.3) },
  { from: POINT, lock: true, a: ENDANG_MED, b: push(ENDANG_MED, 0.94), angle: 0.3 },
  { from: BOARD, lock: true, a: BOARD_CAM, b: push(BOARD_CAM, 0.94), at: (f) => [lerp(3.3, WB[0], ease(seg(f, BOARD, BOARD + 14))), 1.5, WB[2]], angle: 0.2 },
  { from: DINA_IN, who: "dina", a: dinaCU(-0.3, 5.7), b: dinaCU(-0.3, 5.3) },
  { from: FAN, lock: true, a: FAN_CAM, b: push(FAN_CAM, 0.92), angle: 0.3 },
  { from: CALC_IN, lock: true, a: FAN_CAM },                                                                  // hidden behind the board
  { from: CALC_OUT, who: "dina", a: dinaCU(0.35, 5.6), b: dinaCU(0.35, 5.3) },
  { from: MAGIC, lock: true, a: MC_CAM, b: push(MC_CAM, 0.92), at: () => MC_TOP, angle: 0.17 },
  { from: TO_APRI2, who: "apri", a: apriCU(0.3, 5.4), b: apriCU(0.3, 5.0) },
  { from: HUG - 4, lock: true, a: HUG_CAM, b: push(HUG_CAM, 0.9), angle: 0.26 },
  { from: TO_APRI3, who: "apri", a: apriCU(0.35, 5.6), b: apriCU(0.35, 5.2) },
  { from: ASK, lock: true, a: askCam(5.9), b: askCam(5.3), angle: 0.26 },
];
/* ---- auto-dodge: keep every shot clear of walls and of other actors' heads, and in front of its subject ---- */
const WHO_ALL: Who[] = ["apri", "dina", "endang"];
const camOk = (c: Cam, f: number, strict: boolean, who?: Who) => {
  const [cx, cy, cz] = c.pos;
  if (cx > 6.25 || cx < -6.9 || cz < -3.6) return false;                                // side walls, building
  const L = [c.look[0] - cx, c.look[1] - cy, c.look[2] - cz];
  const len2 = L[0] * L[0] + L[1] * L[1] + L[2] * L[2];
  const subject: State | null = who ? DIRECT[who](f) : null;
  for (const w of WHO_ALL) {
    const st = DIRECT[w](f);
    if (!st.vis || w === who) continue;
    for (const hy of [1.0, 1.75]) {
      const P = [st.pos[0] - cx, st.pos[1] + hy - cy, st.pos[2] - cz];
      const t = (P[0] * L[0] + P[1] * L[1] + P[2] * L[2]) / len2;
      if (t < -0.02 || t > 0.9) continue;
      const d = Math.hypot(P[0] - L[0] * t, P[1] - L[1] * t, P[2] - L[2] * t);
      const D = Math.sqrt(len2) * t;   // farther occluders cover more of the (wider) frame
      if (d < 0.62 + 0.11 * D) return false;
    }
  }
  if (strict && subject) {
    const facing = (subject.pose.turn ?? 0) + (subject.pose.headTurn ?? 0) * 0.5;
    let d = Math.atan2(cx - subject.pos[0], cz - subject.pos[2]) - facing;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    if (Math.abs(d) > 0.8) return false;
  }
  return true;
};
const yaw = (c: Cam, dA: number): Cam => {
  const rx = c.pos[0] - c.look[0], rz = c.pos[2] - c.look[2];
  const r = Math.hypot(rx, rz), a = Math.atan2(rx, rz) + dA;
  return { ...c, pos: [c.look[0] + Math.sin(a) * r, c.pos[1], c.look[2] + Math.cos(a) * r] };
};
const DELTAS = [0];
for (let k = 1; k <= 10; k++) DELTAS.push(k * 0.1, -k * 0.1);
const SHOTS: Shot[] = RAW_SHOTS.map((sh, i) => {
  const end = i + 1 < RAW_SHOTS.length ? RAW_SHOTS[i + 1].from : END_CARD;
  if (end - sh.from < 6 || sh.lock) return sh;
  const fs = [sh.from + 3, Math.round((sh.from + end) / 2), end - 3];
  for (const strict of [true, false]) {
    for (const dA of DELTAS) {
      const a = yaw(sh.a, dA), b = sh.b ? yaw(sh.b, dA) : undefined;
      const ok = fs.every((f, j) => camOk(b ? (j === 0 ? a : j === 2 ? b : { ...a, pos: lerp3(a.pos, b.pos, 0.5) as V3 }) : a, f, strict, sh.who));
      if (ok) return { ...sh, a, b };
    }
  }
  return sh;
});
const shotAt = (f: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && f >= SHOTS[i + 1].from) i++;
  const s = SHOTS[i];
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].from : END_CARD;
  return { s, k: seg(f, s.from, end) };
};
const KICKS: [number, number][] = [[HOOK_END, 0.4], [MC_CARD + 2, 0.4], [TO_APRI3 + 4, 0.3]];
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
const camAt = (f: number) => {
  const { s, k } = shotAt(f);
  const b = s.b ?? s.a;
  const e = ease(k);
  return { s, pos: lerp3(s.a.pos, b.pos, e), look: lerp3(s.a.look, b.look, e), fov: lerp(s.a.fov, b.fov, e) };
};

// every episode can be someone's first: the name cards come back each time
const NAME_CARDS: { at: number; name: string; sub: string; color: string; dur?: number }[] = [
  { at: HOOK_END + 4, name: "BU ENDANG", sub: "ibu kos", color: "#7a4fa3" },
  { at: TO_APRI + 4, name: "APRI", sub: "nunggak kos 3 bulan", color: "#f08a3c" },
  { at: DINA_IN + 4, name: "DINA", sub: "calon pemilik kedai kopi", color: "#e57aa0" },
];

// ---------- props ----------
const stickerTex = (key: string, lines: [string, number][], bg: string, fg: string) => clothTex(key, (g, s) => {
  g.fillStyle = bg; g.fillRect(0, 0, s, s);
  g.strokeStyle = fg; g.lineWidth = s * 0.04; g.strokeRect(s * 0.04, s * 0.04, s * 0.92, s * 0.92);
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  lines.forEach(([txt, size], i) => { g.font = `bold ${Math.round(s * size)}px sans-serif`; g.fillText(txt, s / 2, s * (i + 1) / (lines.length + 1) + s * 0.02); });
}, 256);
const boardTex = () => clothTex("kos-ep5-usul", (g, s) => {
  g.fillStyle = "#fbfaf5"; g.fillRect(0, 0, s, s);
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#1f5fb0"; g.font = `bold ${Math.round(s * 0.115)}px sans-serif`;
  g.fillText("USUL NAMA", s / 2, s * 0.15); g.fillText("WIFI KOS", s / 2, s * 0.28);
  g.strokeStyle = "#1f5fb0"; g.lineWidth = s * 0.012; g.beginPath(); g.moveTo(s * 0.14, s * 0.37); g.lineTo(s * 0.86, s * 0.37); g.stroke();
  g.fillStyle = "#d8283c"; g.font = `bold ${Math.round(s * 0.2)}px sans-serif`; g.fillText("masih 0", s / 2, s * 0.55);
  // a sad face, drawn by hand (no emoji font needed)
  g.strokeStyle = "#3a2333"; g.lineWidth = s * 0.016;
  g.beginPath(); g.arc(s / 2, s * 0.8, s * 0.11, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(s / 2, s * 0.87, s * 0.05, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
  g.fillStyle = "#3a2333";
  for (const dx of [-0.04, 0.04]) { g.beginPath(); g.arc(s * (0.5 + dx), s * 0.775, s * 0.012, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#4aa3e8"; g.beginPath(); g.ellipse(s * 0.565, s * 0.815, s * 0.012, s * 0.022, 0, 0, Math.PI * 2); g.fill();
}, 512);

const buildFan = () => {
  const g = new THREE.Group();
  const w = toon("#f4f1ea"), blue = toon("#5fa8e8"), d = toon("#3b4252");
  g.add(mesh(cyl(0.17, 0.19, 0.05, 24), w, 0, 0.025, 0));
  g.add(mesh(cyl(0.028, 0.028, 0.28, 10), w, 0, 0.19, 0));
  const head = new THREE.Group(); head.position.set(0, 0.45, 0.03);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.016, 8, 28), w); ring.castShadow = true; head.add(ring);
  const disc = mesh(cyl(0.2, 0.2, 0.02, 28), toon("#dfeaf5", { transparent: true, opacity: 0.3 })); disc.rotation.x = Math.PI / 2; disc.castShadow = false; head.add(disc);
  for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.rotation.z = i * 2.094 + 0.4; p.add(mesh(rbox(0.08, 0.17, 0.012, 0.005), blue, 0, 0.1, 0)); head.add(p); }   // the power is out: the blades stand still
  head.add(mesh(sphere(0.05), d, 0, 0, 0.02));
  const motor = mesh(cyl(0.07, 0.08, 0.12, 14), w, 0, 0, -0.08); motor.rotation.x = Math.PI / 2; head.add(motor);
  g.add(head);
  // the sticker under the base: it faces the lens once the fan is tipped over backwards
  const st = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), toon("#ffffff", { map: stickerTex("kos-ep5-fan", [["KIPAS", 0.2], ["45 W", 0.34]], "#ffe066", "#2b2233") }));
  st.rotation.x = Math.PI / 2; st.position.y = -0.002;
  g.add(st);
  return g;
};
const buildLaptop = () => {
  const g = new THREE.Group();
  const body = toon("#aeb4c0");
  g.add(mesh(rbox(0.52, 0.03, 0.36, 0.012), body, 0, 0.015, 0));
  const lid = new THREE.Group(); lid.position.set(0, 0.03, 0.17); lid.rotation.x = 0.28;     // opens toward Apri; the lens sees its back
  lid.add(mesh(rbox(0.52, 0.36, 0.024, 0.008), body, 0, 0.18, 0));
  const dot = mesh(cyl(0.05, 0.05, 0.004, 20), toon("#f08a3c"), 0, 0.18, 0.014); dot.rotation.x = Math.PI / 2;   // (Object3D.add returns the parent, so no chaining)
  lid.add(dot);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.3), new THREE.MeshBasicMaterial({ color: "#bfe1ff" }));
  screen.rotation.y = Math.PI; screen.position.set(0, 0.18, -0.014);
  lid.add(screen);
  g.add(lid);
  return g;
};
const buildTable = () => {
  const g = new THREE.Group();
  const wood = toon("#b98352"), leg = toon("#7a5230");
  g.add(mesh(rbox(0.95, 0.06, 0.7, 0.02), wood, 0, MC_Y - 0.03, 0));
  for (const x of [-0.4, 0.4]) for (const z of [-0.28, 0.28]) g.add(mesh(new THREE.BoxGeometry(0.07, MC_Y - 0.06, 0.07), leg, x, (MC_Y - 0.06) / 2, z));
  // the magic com: big, white, and warm around the clock
  const mc = new THREE.Group(); mc.position.y = MC_Y;
  const white = toon("#fbf6ee");
  mc.add(mesh(cyl(0.3, 0.27, 0.36, 28), white, 0, 0.18, 0));
  mc.add(mesh(cyl(0.305, 0.305, 0.045, 28), toon("#e86a6a"), 0, 0.345, 0));
  const lidTop = mesh(sphere(0.3), toon("#f2efe9"), 0, 0.365, 0); lidTop.scale.set(1, 0.42, 1); mc.add(lidTop);
  mc.add(mesh(rbox(0.16, 0.035, 0.07, 0.015), toon("#3b4252"), 0, 0.5, 0));
  mc.add(mesh(rbox(0.2, 0.09, 0.02, 0.01), toon("#3b4252"), 0, 0.27, 0.285));
  mc.add(mesh(sphere(0.016), new THREE.MeshBasicMaterial({ color: "#6b4a2a" }), 0.05, 0.27, 0.297));   // the WARM lamp, dark like everything else
  const st = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), toon("#ffffff", { map: stickerTex("kos-ep5-mc", [["WARM", 0.24], ["50 W", 0.34]], "#ffe066", "#2b2233") }));
  st.position.set(0, 0.12, 0.3); st.rotation.x = -0.08;
  mc.add(st);
  g.add(mc);
  return g;
};
const buildWhiteboard = () => {
  const g = new THREE.Group();
  const frame = toon("#c9ccd1"), leg = toon("#8a8f99");
  g.add(mesh(new THREE.BoxGeometry(1.42, 1.42, 0.04), frame, 0, 1.5, 0));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), toon("#ffffff", { map: boardTex(), key: "kos-ep5-usul" }));
  p.position.set(0, 1.5, 0.022);
  g.add(p);
  for (const x of [-0.55, 0.55]) g.add(mesh(new THREE.BoxGeometry(0.05, 0.82, 0.05), leg, x, 0.41, -0.03));
  g.add(mesh(new THREE.BoxGeometry(1.3, 0.04, 0.1), frame, 0, 0.78, 0.05));
  return g;
};
/** a phone for a left hand (the rig only has a prop slot on the right) */
const mkPhone = () => {
  const g = new THREE.Group(); g.position.set(0, -0.3, 0.05);
  const d = toon("#25222b");
  const ph = mesh(rbox(0.22, 0.42, 0.04, 0.03), [d, d, d, d, new THREE.MeshBasicMaterial({ color: "#fff6dc" }), d], 0, 0.1, 0.16);
  ph.rotation.x = -0.25;
  g.add(ph);
  return g;
};

// ---------- 3D scene ----------
const CamRig: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const { pos, look, fov } = camAt(f);
  const [sx, sy] = shake(f);
  const c = camera as THREE.PerspectiveCamera;
  c.position.set(pos[0] + sx, pos[1] + sy, pos[2]);
  c.fov = fov;
  c.updateProjectionMatrix();
  c.lookAt(look[0] + sx * 0.5, look[1] + sy * 0.5, look[2]);
  return null;
};

const DARK = "#080c1f";
const Scene: React.FC<{ f: number }> = ({ f }) => {
  const { scene } = useThree();
  const kos = useMemo(() => {
    const set = buildKos();
    const board = buildBoard();
    board.swing.rotation.y = Math.PI;   // still on its "SELAMAT DATANG" side
    const fan = buildFan(); fan.position.set(...FAN_AT);
    const laptop = buildLaptop(); laptop.position.set(...LAPTOP_AT);
    const table = buildTable(); table.position.set(...TABLE);
    const wb = buildWhiteboard(); wb.position.set(...WB); wb.rotation.y = -0.1;
    set.ember.visible = false;          // the bucket would sit in front of the lens in the low shots
    const g = new THREE.Group(); g.add(set.root, board.fixed, board.swing, fan, laptop, table, wb);
    return { g, fan };
  }, []);
  const cast = useMemo(() => ({
    apri: new Warga({ ...APRI, prop: null }), dina: new Warga({ ...DINA, prop: "hp" }), endang: new Warga(BU_ENDANG),
  }) as Record<Who, Warga>, []);
  useMemo(() => { cast.endang.foreL.add(mkPhone()); }, [cast]);
  const torch = useMemo(() => {
    const l = new THREE.SpotLight("#fff1cf", 0, 30, 0.22, 0.55, 1.6);
    l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.shadow.radius = 4;
    return l;
  }, []);
  const fx = useMemo(() => ({
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.3, luminanceThreshold: 0.92, mipmapBlur: true }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
  }), []);

  if (!(scene.background instanceof THREE.Color)) scene.background = new THREE.Color(DARK);
  if (!(scene.fog instanceof THREE.Fog)) scene.fog = new THREE.Fog(DARK, 14, 40);

  const { s, pos, look } = camAt(f);
  const mode = s.torch ?? "cam";
  const at = s.at ? s.at(f) : look;
  // the torch is held a little to the right of the lens and below it, and it trembles like a hand
  torch.position.set(pos[0] + 0.55, pos[1] - 0.3, pos[2] - 0.2);
  torch.target.position.set(at[0] + Math.sin(f * 0.21) * 0.025, at[1] + Math.cos(f * 0.17) * 0.02, at[2]);
  torch.target.updateMatrixWorld();
  torch.angle = s.angle ?? 0.22;
  const click = interpolate(f - s.from, [0, 2, 4], [0.3, 1.25, 1], CL);     // every cut is the torch finding a new target
  torch.intensity = mode === "cam" ? 42 * click : 0;
  const under = mode === "under" ? (f < HOOK_END ? 0 : 2.4 * interpolate(f - HOOK_END, [0, 2, 5], [0, 1.3, 1], CL)) : 0.5;
  const eg = DIRECT.endang(f).pos;

  (Object.keys(cast) as Who[]).forEach((k, i) => {
    const w = cast[k];
    const st = DIRECT[k](f);
    w.root.visible = st.vis;
    if (!st.vis) return;
    w.root.rotation.set(0, 0, 0);
    w.setPose(st.pose);
    w.root.position.set(...st.pos);
    w.setFace(st.expr, st.talk, st.expr === "terpesona" || st.expr === "ketawa" ? 0 : blinkAt(f, i));
    w.root.updateMatrixWorld(true);
  });
  // Dina tips the fan over to read the sticker under it, and sets it down again once the numbers are up
  kos.fan.rotation.x = -1.25 * ease(seg(f, TILT, TILT + 10)) * (1 - ease(seg(f, CALC_OUT - 12, CALC_OUT - 2)));
  kos.fan.position.y = FAN_AT[1] + 0.12 * ease(seg(f, TILT, TILT + 10)) * (1 - ease(seg(f, CALC_OUT - 12, CALC_OUT - 2)));

  return (
    <>
      <CamRig f={f} />
      <hemisphereLight args={["#6f80d8", "#1a1838", 0.55]} />
      <directionalLight args={["#8fa2ff", 0.75]} position={[-7, 9, -6]} />
      <primitive object={torch} />
      <primitive object={torch.target} />
      {/* Bu Endang's phone below her chin, and Apri's laptop, still running on its battery */}
      <pointLight args={["#fff1cf", under, 4.5, 2]} position={[eg[0] - 0.12, 1.0, eg[2] + 0.62]} />
      <pointLight args={["#9fd0ff", 0.5, 2.6, 2]} position={[LAPTOP_AT[0], LAPTOP_AT[1] + 0.42, LAPTOP_AT[2] + 0.02]} />
      <primitive object={kos.g} dispose={null} />
      {(Object.keys(cast) as Who[]).map((k) => <primitive key={k} object={cast[k].root} dispose={null} />)}
      <EffectComposer multisampling={4}>
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
      </EffectComposer>
    </>
  );
};

// ---------- overlays ----------
/* ---- hook: the prepaid meter, beeping at 0,00 kWh ---- */
const BEEPS = [3, 17, 31];
const Meter: React.FC<{ f: number }> = ({ f }) => {
  if (f >= HOOK_END) return null;
  const beep = BEEPS.some((b) => f >= b && f < b + 7);
  const zoom = interpolate(f, [0, HOOK_END], [1, 1.07], CL);
  const lit = f >= 1;
  return (
    <AbsoluteFill style={{ background: "#04050b", fontFamily, alignItems: "center" }}>
      <div style={{ position: "absolute", top: 250, fontWeight: 700, fontSize: 76, color: "#fff", background: "#e5283c", padding: "10px 44px", borderRadius: 26, transform: `rotate(-2deg) scale(${beep ? 1.06 : 1})`, boxShadow: "0 12px 0 rgba(0,0,0,0.4)" }}>TOKEN LISTRIK HABIS</div>
      <div style={{ position: "absolute", top: 470, width: 800, height: 1000, borderRadius: 60, background: "#e6e3db", boxShadow: "inset 0 -18px 0 #c4c0b6, 0 0 90px rgba(183,217,76,0.25)", transform: `scale(${zoom})` }}>
        <div style={{ position: "absolute", top: 46, left: 60, right: 60, display: "flex", alignItems: "center", fontWeight: 700, fontSize: 36, letterSpacing: 3, color: "#77736b" }}>
          <div>kWh METER PRABAYAR</div>
          <div style={{ marginLeft: "auto", width: 44, height: 44, borderRadius: 22, background: beep ? "#ff2d3f" : "#5a1c22", boxShadow: beep ? "0 0 40px 12px rgba(255,45,63,0.8)" : "none" }} />
        </div>
        <div style={{ position: "absolute", top: 130, left: 50, right: 50, height: 400, borderRadius: 30, background: lit ? "#b9dc4e" : "#3a4420", boxShadow: "inset 0 10px 26px rgba(0,0,0,0.35)", padding: "22px 40px" }}>
          <div style={{ fontWeight: 700, fontSize: 54, color: "#2a3512" }}>SISA</div>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "flex-end", gap: 20, marginTop: -10 }}>
            <div style={{ fontWeight: 700, fontSize: 250, lineHeight: 1, color: "#1d260c", letterSpacing: 4, opacity: beep ? 1 : 0.82 }}>0,00</div>
            <div style={{ fontWeight: 700, fontSize: 80, color: "#2a3512" }}>kWh</div>
          </div>
        </div>
        <div style={{ position: "absolute", top: 580, left: 110, right: 110, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 26 }}>
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "←", "0", "↵"].map((k) => (
            <div key={k} style={{ height: 76, borderRadius: 18, background: "#cfcbc1", boxShadow: "0 8px 0 #aaa69c", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 44, color: "#6c685f" }}>{k}</div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---- "hitung listrik sebulan": the numbers Dina reads off the stickers ---- */
const ROWS: { name: string; sub: string; rp: string; at: number; color: string; apri?: boolean }[] = [
  { name: "Cas HP", sub: "15 W · 3 jam sehari", rp: "Rp2.000", at: CALC_IN + 6, color: "#7fd0ff" },
  { name: "Laptop", sub: "50 W · 8 jam sehari", rp: "Rp17.000", at: W("f05", "Laptop") + 4, color: "#f08a3c", apri: true },
  { name: "Kipas angin", sub: "45 W · 12 jam sehari", rp: "Rp23.000", at: W("f05", "kipasnya") + 6, color: "#f08a3c", apri: true },
];
const Calc: React.FC<{ f: number }> = ({ f }) => {
  if (f < CALC_IN || f >= CALC_OUT) return null;
  const zoom = interpolate(f, [CALC_IN, CALC_IN + 6], [1.08, 1], CL);
  const SUM = W("f05", "empat") - 3;
  const sum = interpolate(f, [SUM, SUM + 6, SUM + 10], [0, 1.08, 1], CL);
  return (
    <AbsoluteFill style={{ background: "#12151f", fontFamily, transform: `scale(${zoom})` }}>
      <div style={{ position: "absolute", top: 230, left: 60, right: 60, textAlign: "center" }}>
        <div style={{ display: "inline-block", fontWeight: 700, fontSize: 66, color: "#12151f", background: "#ffd85c", padding: "8px 36px", borderRadius: 22, transform: "rotate(-1.5deg)" }}>LISTRIK SEBULAN</div>
        <div style={{ marginTop: 18, fontWeight: 600, fontSize: 36, color: "#8b90a6" }}>watt × jam pakai × 30 hari × Rp1.444,70 per kWh</div>
      </div>
      <div style={{ position: "absolute", top: 480, left: 60, right: 60, display: "flex", flexDirection: "column", gap: 20 }}>
        {ROWS.map((r) => {
          const k = interpolate(f, [r.at, r.at + 6], [0, 1], CL);
          const on = r.apri && f >= SUM;
          return (
            <div key={r.name} style={{ display: "flex", alignItems: "center", gap: 28, padding: "18px 34px", borderRadius: 34, background: on ? "#3a2a1c" : "#1c2030", border: `6px solid ${on ? "#f08a3c" : "#262b3e"}`, opacity: k, transform: `translateX(${(1 - k) * 60}px)` }}>
              <div style={{ width: 30, height: 100, borderRadius: 15, background: r.color }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: 66, lineHeight: 1.05, color: "#fff" }}>{r.name}</div>
                <div style={{ fontWeight: 600, fontSize: 36, color: "#8b90a6" }}>{r.sub}</div>
              </div>
              <div style={{ marginLeft: "auto", fontWeight: 700, fontSize: 76, color: r.apri ? "#ffb066" : "#cfd4e6" }}>{r.rp}</div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", top: 1075, left: 60, right: 60, textAlign: "center", opacity: clamp01(sum), transform: `scale(${sum})`, background: "#f08a3c", borderRadius: 40, padding: "22px 30px 30px", boxShadow: "0 16px 0 rgba(0,0,0,0.3)" }}>
        <div style={{ fontWeight: 700, fontSize: 48, color: "#3a2333" }}>Laptop + kipas Apri</div>
        <div style={{ fontWeight: 700, fontSize: 124, lineHeight: 1.05, color: "#fff" }}>± Rp40.000</div>
      </div>
    </AbsoluteFill>
  );
};

/** the fan's sticker, called out while Dina reads it */
const StickerChip: React.FC<{ f: number }> = ({ f }) => {
  const a = TILT + 8;
  if (f < a || f >= CALC_IN) return null;
  const k = interpolate(f, [a, a + 5, a + 8], [0, 1.12, 1], CL);
  return (
    <div style={{ position: "absolute", top: 330, right: 60, transform: `scale(${k}) rotate(3deg)`, transformOrigin: "right center", fontFamily, textAlign: "right" }}>
      <div style={{ display: "inline-block", background: "#ffe066", color: "#2b2233", fontWeight: 700, fontSize: 84, padding: "6px 34px", borderRadius: 22, boxShadow: "0 10px 0 rgba(0,0,0,0.3)" }}>45 WATT</div>
      <br />
      <div style={{ marginTop: 12, display: "inline-block", background: "#fff", color: "#3a2333", fontWeight: 600, fontSize: 38, padding: "6px 22px", borderRadius: 14 }}>stiker di bawah kipas</div>
    </div>
  );
};

/* ---- the magic com: the label first, then what it costs next to Apri's two things ---- */
const MagicCard: React.FC<{ f: number }> = ({ f }) => {
  if (f < MAGIC + 3 || f >= TO_APRI2) return null;
  const inn = interpolate(f, [MAGIC + 3, MAGIC + 9], [0, 1], CL);
  const pop = interpolate(f, [MC_CARD, MC_CARD + 5, MC_CARD + 9], [0, 1.1, 1], CL);
  const bars = interpolate(f, [MC_CARD + 10, MC_CARD + 26], [0, 1], CL);
  const bar = (label: string, rp: string, w: number, color: string) => (
    <div style={{ marginTop: 14 }}>
      <div style={{ display: "flex", fontWeight: 700, fontSize: 36, color: "#cfd4e6" }}><div>{label}</div><div style={{ marginLeft: "auto", color }}>{rp}</div></div>
      <div style={{ marginTop: 6, height: 30, borderRadius: 15, background: "#262b3e" }}><div style={{ width: `${w * ease(bars) * 100}%`, height: 30, borderRadius: 15, background: color }} /></div>
    </div>
  );
  return (
    <div style={{ position: "absolute", top: 215, left: 50, right: 50, fontFamily, opacity: inn, transform: `translateY(${(1 - inn) * -30}px)`, background: "rgba(18,21,31,0.94)", border: "6px solid #262b3e", borderRadius: 40, padding: "26px 36px 32px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div style={{ fontWeight: 700, fontSize: 46, color: "#12151f", background: "#ffd85c", padding: "4px 24px", borderRadius: 16 }}>MAGIC COM</div>
        <div style={{ fontWeight: 600, fontSize: 38, color: "#8b90a6" }}>hangat 50 W · 24 jam</div>
      </div>
      <div style={{ height: 150, display: "flex", alignItems: "baseline", gap: 16, transform: `scale(${pop})`, transformOrigin: "left center", opacity: clamp01(pop) }}>
        <div style={{ fontWeight: 700, fontSize: 136, lineHeight: 1.1, color: "#ff5a6a" }}>Rp52.000</div>
        <div style={{ fontWeight: 700, fontSize: 48, color: "#cfd4e6" }}>sebulan</div>
      </div>
      <div style={{ opacity: clamp01(bars * 3) }}>
        {bar("Laptop + kipas Apri", "Rp40.000", 40 / 52, "#f08a3c")}
        {bar("Magic com Bu Endang", "Rp52.000", 1, "#ff5a6a")}
      </div>
    </div>
  );
};

const NameCard: React.FC<{ f: number }> = ({ f }) => {
  const c = NAME_CARDS.find((n) => f >= n.at && f < n.at + (n.dur ?? 54));
  if (!c) return null;
  const k = f - c.at, d = c.dur ?? 54;
  const inS = interpolate(k, [0, 6, 9], [0, 1.12, 1], { extrapolateRight: "clamp" });
  const out = interpolate(k, [d - 8, d], [1, 0], CL);
  return (
    <div style={{ position: "absolute", top: 210, left: 60, transform: `scale(${inS}) rotate(-3deg)`, transformOrigin: "left center", opacity: out, fontFamily }}>
      <div style={{ display: "inline-block", background: c.color, color: "#fff", fontWeight: 700, fontSize: 64, padding: "6px 26px", borderRadius: 18, boxShadow: "0 8px 0 rgba(0,0,0,0.18)" }}>{c.name}</div>
      <br />
      <div style={{ marginTop: 10, display: "inline-block", background: "#fff", color: "#3a2333", fontWeight: 600, fontSize: 36, padding: "6px 20px", borderRadius: 14, boxShadow: "0 6px 0 rgba(0,0,0,0.12)" }}>{c.sub}</div>
    </div>
  );
};

const NAMES: Record<Who, string> = { apri: "APRI", dina: "DINA", endang: "BU ENDANG" };
const Subtitle: React.FC<{ f: number }> = ({ f }) => {
  const l = voice.lines.find((x) => f >= x.start - 2 && f <= x.end + 8);
  if (!l || f >= END_CARD) return null;
  return (
    <div style={{ position: "absolute", bottom: 360, left: 50, right: 50, textAlign: "center", fontFamily }}>
      <div style={{ display: "inline-block", fontWeight: 700, fontSize: 34, color: "#3a2333", background: "#ffd85c", padding: "4px 18px", borderRadius: 12, marginBottom: 12 }}>{NAMES[l.who as Who]}</div>
      <div style={{ fontWeight: 700, fontSize: 60, lineHeight: 1.18 }}>
        {l.words.map((w, i) => {
          const on = f >= w.f;
          return <span key={i} style={{ color: on ? (f <= w.e ? "#ffe066" : "#fff") : "rgba(255,255,255,0.55)", WebkitTextStroke: "10px #3a2333", paintOrder: "stroke fill", marginRight: 14, display: "inline-block" }}>{w.w}</span>;
        })}
      </div>
    </div>
  );
};

// New format: the end card IS the question Bu Endang just asked, with two clear sides. No teaser for the next part.
const EndCard: React.FC<{ f: number }> = ({ f }) => {
  const k = f - END_CARD;
  if (k < 0) return null;
  const head = interpolate(k, [2, 8], [0, 1], CL);
  const a = interpolate(k, [8, 14, 18], [0, 1.08, 1], CL);
  const or = interpolate(k, [18, 24], [0, 1], CL);
  const b = interpolate(k, [22, 28, 32], [0, 1.08, 1], CL);
  const ask = interpolate(k, [36, 44], [0, 1], CL);
  const days = interpolate(k, [52, 60], [0, 1], CL);
  const bob = Math.sin(k / 4) * 10;
  const side = (txt: React.ReactNode, color: string, s: number, rot: number, size: number) => (
    <div style={{ margin: "0 60px", textAlign: "center", background: color, borderRadius: 44, padding: "30px 20px 36px", fontWeight: 700, fontSize: size, lineHeight: 1.02, color: "#fff", opacity: clamp01(s), transform: `scale(${s}) rotate(${rot}deg)`, boxShadow: "0 18px 0 rgba(0,0,0,0.35)" }}>{txt}</div>
  );
  return (
    <AbsoluteFill style={{ background: "#101019", fontFamily }}>
      <div style={{ position: "absolute", top: 250, left: 0, right: 0, textAlign: "center", opacity: head, fontWeight: 700, fontSize: 84, color: "#fff" }}>Listrik kos:</div>
      <div style={{ position: "absolute", top: 400, left: 0, right: 0 }}>
        {side("BAGI RATA", "#f08a3c", a, -2, 150)}
        <div style={{ textAlign: "center", margin: "22px 0 18px", fontWeight: 700, fontSize: 72, color: "#8b90a6", opacity: or }}>atau</div>
        {side(<>SESUAI<br />PEMAKAIAN</>, "#7a4fa3", b, 2, 128)}
      </div>
      <div style={{ position: "absolute", top: 1190, left: 0, right: 0, textAlign: "center", opacity: ask, transform: `translateY(${(1 - ask) * 24}px)` }}>
        <div style={{ fontWeight: 700, fontSize: 92, color: "#ffd85c" }}>Jawab di komen</div>
        <div style={{ fontSize: 110, lineHeight: 1.1, transform: `translateY(${bob}px)` }}>👇</div>
      </div>
      <div style={{ position: "absolute", top: 1500, left: 0, right: 0, textAlign: "center", opacity: days * 0.95 }}>
        <span style={{ display: "inline-block", fontWeight: 700, fontSize: 40, color: "#ffd1e3", background: "#262231", padding: "8px 28px", borderRadius: 18 }}>Sisa waktu Apri: <span style={{ color: "#ff5a6a" }}>9 hari</span></span>
      </div>
    </AbsoluteFill>
  );
};

// ---------- audio ----------
const sfx = (name: string) => staticFile(`sfx/kos/${name}.wav`);
const SFX: [number, string, number][] = [
  ...BEEPS.map((b) => [b, "tit", 0.6] as [number, string, number]),
  [HOOK_END, "dug", 0.6], [HOOK_END + 1, "pop", 0.4], [TO_APRI, "whoosh", 0.35], [TO_APRI + 2, "pop", 0.35],
  [POINT + 3, "pop", 0.3], [POINT + 15, "pop", 0.3], [BOARD, "whoosh", 0.3], [BOARD + 14, "womp", 0.3],
  [DINA_IN, "chime", 0.4], [TILT, "creak", 0.3], [TILT + 8, "ding", 0.4], [CALC_IN, "whoosh", 0.35],
  ...ROWS.map((r) => [r.at, "pop", 0.35] as [number, string, number]),
  [W("f05", "empat") - 3, "kaching", 0.45], [CALC_OUT, "whoosh", 0.3], [MAGIC, "pop", 0.4], [MC_CARD - 24, "riser", 0.3], [MC_CARD, "dug", 0.6], [MC_CARD + 2, "tetot", 0.4],
  [TO_APRI2, "boing", 0.35], [HUG, "thud", 0.35], [E("f08") + 2, "womp", 0.3], [UP, "scratch", 0.45], [W("f09", "dibagi"), "ding", 0.35],
  [TO_APRI3 + 4, "kick", 0.4], [ASK, "whoosh", 0.3], [W("f11", "Bagi") - 2, "pop", 0.35], [W("f11", "sesuai") - 2, "pop", 0.35], [END_CARD, "sting", 0.5],
  [END_CARD + 8, "pop", 0.4], [END_CARD + 22, "pop", 0.4], [END_CARD + 36, "ding", 0.4],
  ...NAME_CARDS.map((n) => [n.at, "pop", 0.4] as [number, string, number]),
];

export const KosEp5: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const vol = (base: number, len: number, fadeIn = 20, fadeOut = 15) => (fr: number) => base * interpolate(fr, [0, fadeIn, len - fadeOut, len], [0, 1, 1, 0], CL);
  const in3d = frame >= HOOK_END && frame < END_CARD;
  return (
    <AbsoluteFill style={{ background: DARK }}>
      <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 38, near: 0.1, far: 200 }}>
        <Scene f={frame} />
      </ThreeCanvas>
      {/* the dark closes in around the torch's circle */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(4,6,20,0) 42%, rgba(4,6,20,0.62) 100%)", display: in3d ? "block" : "none" }} />
      <StickerChip f={frame} />
      <MagicCard f={frame} />
      <Calc f={frame} />
      <Meter f={frame} />
      <div style={{ display: in3d ? "block" : "none", position: "absolute", top: 70, left: 50, fontFamily, fontWeight: 700, fontSize: 36, color: "#fff", background: "rgba(47,122,100,0.92)", padding: "10px 24px", borderRadius: 18 }}>
        Kos Bu Endang · Bagian 5
      </div>
      <NameCard f={frame} />
      <Subtitle f={frame} />
      <EndCard f={frame} />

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
      {/* a bed under every scene so the voices never sit alone: a tension drone from the meter to the accusation, crickets all
          night, and the music once Dina starts counting (it stops dead on "Ya udah!") */}
      <Sequence from={0} durationInFrames={DINA_IN}>
        <Audio src={sfx("tegang")} volume={vol(0.32, DINA_IN, 4, 30)} />
      </Sequence>
      <Sequence from={HOOK_END} durationInFrames={END_CARD - HOOK_END}>
        <Audio src={sfx("jangkrik")} loop volume={vol(0.22, END_CARD - HOOK_END, 10, 10)} />
      </Sequence>
      <Sequence from={DINA_IN} durationInFrames={UP - DINA_IN}>
        <Audio src={sfx("bgm")} loop volume={vol(0.14, UP - DINA_IN, 20, 2)} />
      </Sequence>
      <Sequence from={ASK} durationInFrames={END_CARD - ASK}>
        <Audio src={sfx("bgm")} volume={vol(0.14, END_CARD - ASK, 10, 6)} />
      </Sequence>
    </AbsoluteFill>
  );
};
