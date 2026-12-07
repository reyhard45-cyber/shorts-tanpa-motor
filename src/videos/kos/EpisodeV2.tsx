// "Kos Bu Endang" Bagian 1 v2: "Penghuni Baru" (naskah final v2 di KOS-BU-ENDANG.md). 1080x1920, 30 fps.
// Timing comes from voice2.json (tools/voice_kos2.py). Blocking is global: each actor's state is a function of
// the frame. The cold open replays the ending (fx = frame + DRAIN), then "5 menit sebelumnya..." cuts to morning.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { BU_ENDANG, DINA, ADIT, APRI, REZA } from "../warga/cast";
import { Expr } from "../warga/face";
import { Pose, Warga, blinkAt, idlePose, walkPose, rbox, cyl, mesh, toon } from "../warga/rig";
import { buildKos } from "./set";
import voice from "./voice2.json";

const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });

export const KOS_EP1V2_FRAMES = voice.total;

type V3 = [number, number, number];
type Who = "apri" | "endang" | "dina" | "adit" | "reza";

// ---------- helpers ----------
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const seg = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
const ease = (x: number) => x * x * (3 - 2 * x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const line = (id: string) => voice.lines.find((l) => l.id === id)!;
const S = (id: string) => line(id).start;
const E = (id: string) => line(id).end;
/** yaw that makes an actor at `a` face `b` (turn 0 = facing +z / the camera side) */
const face = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]);
/** shortest-path angle lerp */
const lerpA = (a: number, b: number, t: number) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};

const talking = (who: Who, f: number) => {
  for (const l of voice.lines) {
    if (l.who !== who || f < l.start - 1 || f > l.end + 1) continue;
    for (const w of l.words) if (f >= w.f && f <= w.e) return (f - w.f) % 6 < 4;
  }
  return false;
};

// ---------- key frames ----------
const DRAIN = S("a28") - S("a00");     // ending: tea drains, then "Sering?" (the cold open replays from here)
const CARD = E("a00") + 6;             // "5 menit sebelumnya..."
const MORNING = CARD + 40;
const OUT1 = MORNING + 4;              // Apri slips out of his room
const FREEZE1 = S("a02") + 4;
const WHISPER = S("a03") - 8;
const OUT2 = E("a04b") + 4;
const FREEZE2 = S("a05") + 2;
const DOOR4 = E("a06") + 2;            // Bu Endang's door opens
const CAUGHT = S("a07") - 6;
const GATE = E("a10") + 8;             // gate creaks, Dina comes in
const DINA_STOP = GATE + 62;
const APPROACH = S("a13") - 6;
const PULL = S("a14") - 8;
const LIFT = S("a15") + 4;
const LOWER = E("a15") + 8;
const REZA_IN_F = S("a23") - 12;
const REZA_STOP = REZA_IN_F + 50;
const CUP = S("a25") + 42;
const END_CARD = E("a28") + 8;

// ---------- positions ----------
const DOOR2: V3 = [-1.55, 0, -3.65];
const STOP1: V3 = [0.4, 0, -1.6];
const STOP2: V3 = [2.6, 0, -0.5];
const APRI_KOPER: V3 = [2.28, 0, 2.2];
const APRI_AFTER: V3 = [1.9, 0, 1.3];
const ADIT_SEAT: V3 = [-2.75, 0.15, 0.3];
const DOOR4_AT: V3 = [4.6, 0, -3.65];
const ENDANG1: V3 = [3.7, 0, -1.9];
const W1: V3 = [1.4, 0, -1.5];          // Endang walks round behind Apri
const ENDANG2: V3 = [0.4, 0, 2.5];       // in front of the bucket
const W2: V3 = [2.4, 0, 2.25];
const ENDANG3: V3 = [4.4, 0, 1.2];
const ENDANG3B: V3 = [4.0, 0, 3.35];      // rushes round to the lens side of Reza for a coffee (he turns 3/4 to camera)
const ENDANG4: V3 = [3.95, 0, 2.25];     // behind Dina's right shoulder to whisper; both faces read from the front
const DINA_IN: V3 = [8.4, 0, 2.7];
const DINA_AT: V3 = [3.2, 0, 2.8];
const KOPER_AT: V3 = [2.9, 0, 2.25];
const REZA_IN: V3 = [8.6, 0, 3.1];
const REZA_AT: V3 = [5.2, 0, 3.1];
/** piecewise-linear walk through `pts`; returns position and heading at progress k (0..1) */
const path = (pts: V3[], k: number): { pos: V3; head: number } => {
  const L: number[] = [];
  let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); L.push(d); tot += d; }
  let r = k * tot;
  for (let i = 0; i < L.length; i++) {
    if (r <= L[i] || i === L.length - 1) return { pos: lerp3(pts[i], pts[i + 1], L[i] ? Math.min(1, r / L[i]) : 1), head: face(pts[i], pts[i + 1]) };
    r -= L[i];
  }
  return { pos: pts[pts.length - 1], head: 0 };
};

type State = { vis: boolean; pos: V3; pose: Pose; expr: Expr; talk: boolean; tea?: number };
const sit = (extra: Pose = {}): Pose => ({ bob: -0.05, legL: 1.45, legR: 1.45, ...extra });
const tiptoe = (ph: number, turn: number): Pose => {
  const w = walkPose(ph, 0.7);
  return { ...w, turn, bob: (w.bob ?? 0) + 0.05 + Math.abs(Math.sin(ph * Math.PI)) * 0.03, leanFwd: 0.14, headNod: 0.06,
    armL: { swing: 0.55, raise: 0.15, bend: 1.7 }, armR: { swing: 0.6, raise: 0.05, bend: 1.4 } };
};

// ---------- directors ----------
function apri(f: number): State {
  const t = f / 30;
  const talk = talking("apri", f);
  if (f < OUT1) return { vis: false, pos: DOOR2, pose: {}, expr: "netral", talk: false };
  const tAd1 = face(STOP1, ADIT_SEAT), tWalk1 = face(DOOR2, STOP1), tWalk2 = face(STOP1, STOP2);
  if (f < FREEZE1) {
    const k = seg(f, OUT1, FREEZE1);
    const look = Math.sin(t * 2.2) * 0.45; // glancing around
    return { vis: true, pos: lerp3(DOOR2, STOP1, k), pose: { ...tiptoe((f - OUT1) / 26, tWalk1), headTurn: look }, expr: "panik", talk: false, tea: 0.45 };
  }
  if (f < WHISPER) {
    const frozen = tiptoe((FREEZE1 - OUT1) / 26, tWalk1);
    return { vis: true, pos: STOP1, pose: { ...frozen, headTurn: lerp(0, -0.85, ease(seg(f, FREEZE1, FREEZE1 + 8))) }, expr: "kaget", talk: false, tea: 0.45 };
  }
  if (f < OUT2) {
    // turns to Adit, finger on the lips (sandals still in that hand)
    const k = ease(seg(f, WHISPER, WHISPER + 10));
    const shh = f < E("a03") + 6 ? seg(f, WHISPER + 4, WHISPER + 12) : 1 - seg(f, E("a03") + 6, E("a03") + 14);
    return { vis: true, pos: STOP1, pose: { ...idlePose(t), turn: lerpA(tWalk1, tAd1, k), leanFwd: 0.1, bob: 0.02,
      armL: { swing: 0.55 + shh * 0.85, raise: 0.15 + shh * 0.15, bend: 1.7 + shh * 0.6 }, armR: { swing: 0.6, raise: 0.05, bend: 1.4 },
      headNod: 0.05 }, expr: f < S("a04b") - 4 ? "panik" : "senyum", talk, tea: 0.45 };
  }
  if (f < FREEZE2) {
    const k = seg(f, OUT2, FREEZE2);
    return { vis: true, pos: lerp3(STOP1, STOP2, k), pose: tiptoe((f - OUT2) / 26, lerpA(tAd1, tWalk2, ease(seg(f, OUT2, OUT2 + 10)))), expr: "senyum", talk: false, tea: 0.45 };
  }
  const tEnd = face(STOP2, ENDANG1);
  if (f < CAUGHT) {
    // frozen mid-step by the shout; slowly looks back at Adit, deadpan
    const frozen = tiptoe((FREEZE2 - OUT2) / 26, tWalk2);
    const back = ease(seg(f, S("a06") - 14, S("a06") + 4));
    return { vis: true, pos: STOP2, pose: { ...frozen, headTurn: -1.0 * back, squash: f < FREEZE2 + 6 ? 0.04 : 0 }, expr: f < S("a06") - 14 ? "kaget" : "netral", talk, tea: 0.45 };
  }
  const tGate = face(STOP2, DINA_AT);
  if (f < GATE) {
    // caught: jolts round to Bu Endang, drops the sandals, pleads
    const k = ease(seg(f, CAUGHT, CAUGHT + 6));
    const pray = seg(f, S("a08") - 2, S("a08") + 6) * (1 - seg(f, E("a08") + 4, E("a08") + 12));
    const glare = f >= S("a10") - 2 ? ease(seg(f, S("a10") - 2, S("a10") + 6)) : 0;
    const expr: Expr = glare > 0 ? "kesal" : f < S("a08") ? "panik" : f < E("a08") ? "panik" : "sedih";
    const shake = f < CAUGHT + 14 ? Math.sin(t * 40) * 0.03 : 0;
    return { vis: true, pos: STOP2, pose: { ...idlePose(t), turn: lerpA(tWalk2, tEnd, k), lean: shake, headTurn: -0.9 * glare,
      armL: { swing: 0.3 + pray * 0.8, raise: 0.2 - 0.45 * pray, bend: 0.4 + pray * 1.2 }, armR: { swing: 0.6 + pray * 0.2, raise: -0.1 * pray, bend: 1.4 } },
      expr, talk, tea: 0.45 };
  }
  if (f < APPROACH) {
    // Dina walks in: turns to the gate, smitten; fixes his jambul near the end of Bu Endang's line
    const k = ease(seg(f, GATE + 4, GATE + 20));
    const hair = seg(f, S("a12") + 110, S("a12") + 118) * (1 - seg(f, S("a12") + 150, S("a12") + 160));
    const expr: Expr = f < GATE + 16 ? "kaget" : f < S("a11") + 10 ? "terpesona" : "senyum";
    return { vis: true, pos: STOP2, pose: { ...idlePose(t), turn: lerpA(tEnd, tGate, k), headTilt: 0.08,
      armL: { swing: 0.2 + hair * 0.5, raise: 0.3 + hair * 1.9, bend: 0.3 + hair * 1.6 }, armR: { swing: 0.6, raise: 0.05, bend: 1.4 } }, expr, talk, tea: 0.5 };
  }
  const tKoper = face(APRI_KOPER, KOPER_AT);
  if (f < PULL) {
    const k = seg(f, APPROACH, APPROACH + 40);
    const walking = k > 0 && k < 1;
    const base = walking ? walkPose((f - APPROACH) / 16) : idlePose(t);
    return { vis: true, pos: lerp3(STOP2, APRI_KOPER, ease(k)), pose: { ...base, turn: walking ? face(STOP2, APRI_KOPER) : lerpA(face(STOP2, APRI_KOPER), tKoper, seg(f, APPROACH + 40, APPROACH + 48)),
      armR: { swing: 0.6, raise: 0.05, bend: 1.4 } }, expr: "senyum", talk, tea: 0.5 };
  }
  const tDina = face(APRI_AFTER, DINA_AT);
  if (f < LIFT + 4) {
    // tugs the koper with his free hand; it won't budge
    const strain = Math.sin(t * 38) * 0.035 * seg(f, PULL + 6, PULL + 12);
    return { vis: true, pos: APRI_KOPER, pose: { turn: tKoper, leanFwd: -0.22, lean: strain, squash: 0.05 + strain, bob: -0.04, legL: 0.25, legR: -0.25,
      armL: { swing: 1.0, raise: -0.05, bend: 0.2 }, armR: { swing: 0.6, raise: 0.05, bend: 1.4 }, headNod: -0.1 }, expr: f < S("a14") ? "senyum" : "kesal", talk, tea: 0.5 };
  }
  if (f < S("a18") - 2) {
    // staggers back, hands on knees, out of breath
    const k = ease(seg(f, LIFT + 4, LIFT + 18));
    const pant = Math.sin(t * 9) * 0.02;
    return { vis: true, pos: lerp3(APRI_KOPER, APRI_AFTER, k), pose: { turn: lerpA(tKoper, tDina, k * 0.7 + 0.3 * ease(seg(f, S("a16") - 8, S("a16") + 4))), leanFwd: 0.28 * k * (1 - ease(seg(f, S("a16") - 8, S("a16") + 4))), bob: -0.05 * k + pant, headNod: -0.1,
      armL: { swing: 0.5, raise: 0.1, bend: 0.3 }, armR: { swing: 0.6, raise: 0.05, bend: 1.4 }, legL: 0.15, legR: 0.15 }, expr: f < S("a16") ? "kaget" : f < S("a17") ? "sedih" : "malas", talk, tea: 0.5 };
  }
  const tAd2 = face(APRI_AFTER, ADIT_SEAT);
  if (f < S("a19") - 4) {
    // "DIT."
    const k = ease(seg(f, S("a18") - 2, S("a18") + 4));
    return { vis: true, pos: APRI_AFTER, pose: { ...idlePose(t), turn: lerpA(tDina, tAd2, k), leanFwd: 0.12, armL: { swing: 0.2, raise: 0.4, bend: 0.6 }, armR: { swing: 0.6, raise: 0.05, bend: 1.4 } }, expr: "kesal", talk, tea: 0.5 };
  }
  // back to Dina; the tea meter climbs with every kind word
  const k = ease(seg(f, S("a19") - 4, S("a19") + 6));
  let tea = 0.5 + 0.2 * ease(seg(f, S("a19") + 20, S("a19") + 50)) + 0.3 * ease(seg(f, S("a22") - 6, S("a22") + 26));
  if (f >= DRAIN) tea = 1 - 0.98 * seg(f, DRAIN + 4, DRAIN + 30);
  const deflate = f >= DRAIN ? seg(f, DRAIN + 4, DRAIN + 30) : 0;
  const glow = f >= S("a22") - 6 && f < S("a23");
  const expr: Expr = f >= DRAIN ? "sedih" : f >= S("a23") ? (f < S("a24") ? "kaget" : "netral") : glow ? "terpesona" : f >= S("a19") + 10 ? "senyum" : "kaget";
  const turn = f >= S("a23") ? lerpA(tDina, face(APRI_AFTER, REZA_AT), ease(seg(f, S("a23") + 4, S("a23") + 18)) * 0.6) : lerpA(tAd2, tDina, k);
  const toLens = f >= S("a22") - 8 && f < S("a23") ? -0.45 : f >= DRAIN ? -0.45 : 0;
  return { vis: f < END_CARD, pos: APRI_AFTER, pose: { ...idlePose(t), turn, headTurn: toLens, headTilt: 0.1 - deflate * 0.2, headNod: deflate * 0.15, squash: -0.02 + deflate * 0.04,
    armL: { swing: 0.2, raise: 0.25 - deflate * 0.15, bend: 0.4 }, armR: { swing: 0.65, raise: 0.05, bend: 1.45 } }, expr, talk, tea };
}

function adit(f: number): State {
  const t = f / 30;
  const talk = talking("adit", f);
  if (f < MORNING || f >= END_CARD) return { vis: false, pos: ADIT_SEAT, pose: {}, expr: "netral", talk: false };
  const base = sit({ ...idlePose(t), turn: 0.55, armR: { swing: 0.5, raise: 0.1, bend: 1.0 }, armL: { swing: 0.3, raise: 0.1, bend: 0.6 } });
  // shout: inhale (squash up), lean in, hands cupped round the mouth
  if (f >= S("a05") - 22 && f < E("a05") + 6) {
    const inhale = seg(f, S("a05") - 22, S("a05") - 4) * (1 - seg(f, S("a05") - 4, S("a05")));
    const cup = seg(f, S("a05") - 10, S("a05") - 2);
    return { vis: true, pos: ADIT_SEAT, pose: { ...base, turn: 0.75, squash: -0.06 * inhale, leanFwd: f >= S("a05") ? 0.18 : -0.05 * inhale,
      armL: { swing: 1.2 * cup, raise: 0.4 * cup, bend: 2.2 * cup }, armR: { swing: 1.2 * cup, raise: 0.4 * cup, bend: 2.2 * cup } }, expr: f >= S("a05") ? "ketawa" : "licik", talk };
  }
  if (f >= S("a10") - 2 && f < E("a10") + 12) {
    const rock = Math.sin(t * 16) * 0.08;
    return { vis: true, pos: ADIT_SEAT, pose: { ...base, leanFwd: -0.12 + rock, headTilt: 0.15 }, expr: "ketawa", talk };
  }
  if (f >= S("a17") - 4 && f < E("a17") + 10) return { vis: true, pos: ADIT_SEAT, pose: { ...base, turn: 0.9, headTilt: 0.15, armL: { swing: 0.3, raise: 0.6, bend: 1.9 } }, expr: "licik", talk };
  const expr: Expr = f < S("a02") ? "licik" : f < E("a04a") + 10 ? "netral" : f >= S("a18") ? "kaget" : "licik";
  const look = f >= GATE ? 0.95 : 0.55;
  return { vis: true, pos: ADIT_SEAT, pose: { ...base, turn: look }, expr, talk };
}

function endang(f: number): State {
  const t = f / 30;
  const talk = talking("endang", f);
  if (f < DOOR4 + 4 || f >= END_CARD) return { vis: false, pos: DOOR4_AT, pose: {}, expr: "netral", talk: false };
  const tApri = face(ENDANG1, STOP2);
  if (f < GATE) {
    // steps out of her room, centong up
    const k = seg(f, DOOR4 + 4, DOOR4 + 22);
    const walking = k < 1;
    const point = f >= S("a09") - 4 && f < E("a09") + 4;
    const base: Pose = walking ? walkPose((f - DOOR4) / 16) : idlePose(t, 3);
    return { vis: true, pos: lerp3(DOOR4_AT, ENDANG1, ease(k)), pose: { ...base, turn: walking ? face(DOOR4_AT, ENDANG1) : tApri, leanFwd: point ? 0.12 : 0.04,
      armR: point ? { swing: 1.3, raise: 0.25, bend: 0.15 } : { swing: 0.3, raise: 2.0 + Math.sin(t * 8) * 0.1, bend: 0.5 }, armL: { swing: 0.2, raise: 0.6, bend: 1.7 } }, expr: "kesal", talk };
  }
  if (f < S("a24")) {
    // sweet for the new tenant: walks round to greet her, centong behind the back, side-eye at Apri on "anak baik";
    // then leads her toward the stairs when Dina asks which room
    const p1 = ease(seg(f, S("a12") + 24, S("a12") + 100));
    const p2 = ease(seg(f, S("a20") - 16, E("a20") + 12));
    const w = p2 > 0 ? path([ENDANG2, W2, ENDANG3], p2) : path([ENDANG1, W1, ENDANG2], p1);
    const walking = (p1 > 0 && p1 < 1) || (p2 > 0 && p2 < 1);
    const wave = f >= S("a12") + 30 && f < S("a12") + 100 ? Math.sin(t * 9) * 0.3 : 0;
    const side = f >= E("a12") - 24 && f < E("a12") + 10;
    const pointUp = f >= S("a21") - 2 && f < E("a21") + 6;
    const base: Pose = walking ? walkPose((f - S("a12")) / 16) : idlePose(t, 3);
    const turn = f < GATE + 14 ? lerpA(tApri, face(ENDANG1, DINA_AT), seg(f, GATE + 4, GATE + 14)) : walking ? w.head : face(w.pos, DINA_AT);
    return { vis: true, pos: w.pos, pose: { ...base, turn, headTurn: side ? -0.7 : 0, headTilt: side ? 0 : 0.12,
      armR: { swing: -0.8, raise: 0.1, bend: 0.9 }, armL: pointUp ? { swing: 0.3, raise: 2.6, bend: 0.1 } : wave ? { swing: 0.4, raise: 1.7 + wave, bend: 0.8 } : { swing: 0.2, raise: 0.2, bend: 0.4 } },
      expr: f < GATE + 20 ? "kaget" : side ? "licik" : "senyum", talk };
  }
  // Reza: steps up to him for a coffee, then back beside Dina to whisper
  const s1 = ease(seg(f, S("a25") + 6, S("a25") + 30));
  const s2 = ease(seg(f, S("a26") - 24, S("a26") - 4));
  const w1 = path([ENDANG3, ENDANG3B], s1);
  const pos = lerp3(w1.pos, ENDANG4, s2);
  const walking = (s1 > 0 && s1 < 1) || (s2 > 0 && s2 < 1);
  const base: Pose = walking ? walkPose((f - S("a25")) / 16) : idlePose(t, 3);
  const whisper = f >= S("a26") - 6 && f < E("a26") + 6;
  const turn = s2 > 0 ? (s2 < 1 ? face(ENDANG3B, ENDANG4) : face(ENDANG4, DINA_AT)) : s1 > 0 && s1 < 1 ? w1.head : lerpA(face(pos, REZA_AT), 0, 0.5);
  const cupHold = f >= CUP;
  return { vis: true, pos, pose: { ...base, turn, leanFwd: whisper ? 0.15 : 0, headTilt: whisper ? -0.15 : 0.16,
    armR: { swing: -0.8, raise: 0.1, bend: 0.9 }, armL: whisper ? { swing: 0.9, raise: 0.5, bend: 2.0 } : cupHold ? { swing: 0.6, raise: 0.1, bend: 1.5 } : { swing: 0.2, raise: 0.2, bend: 0.4 } },
    expr: f < S("a24") + 12 ? "kaget" : whisper ? "licik" : "senyum", talk };
}

function dina(f: number): State {
  const t = f / 30;
  const talk = talking("dina", f);
  if (f < GATE || f >= END_CARD) return { vis: false, pos: DINA_IN, pose: {}, expr: "senyum", talk: false };
  const hair = Math.sin(t * 2) * 0.1;
  if (f < DINA_STOP) {
    const k = seg(f, GATE, DINA_STOP);
    return { vis: true, pos: lerp3(DINA_IN, DINA_AT, ease(k) * 0.4 + k * 0.6), pose: { ...walkPose((f - GATE) / 40, 0.6), turn: -1.4, headTurn: 0.15, hair: 0.35 + Math.sin(t * 3) * 0.12,
      armR: { swing: -0.35, raise: 0.25, bend: 0.2 } }, expr: "senyum", talk: false };
  }
  const tLeft = face(DINA_AT, endang(f).pos), tApri = face(DINA_AT, APRI_AFTER), tReza = face(DINA_AT, REZA_AT), tEnd3 = face(DINA_AT, ENDANG4);
  const carry = f >= LIFT;
  const lifted = f >= LIFT && f < LOWER;
  const armR = lifted ? { swing: 0.25, raise: 0.55, bend: 0.25 } : carry ? { swing: 0.05, raise: 0.28, bend: 0.1 } : { swing: 0.5, raise: -0.3, bend: 1.2 };
  let turn = tLeft;
  let expr: Expr = "senyum";
  let extra: Pose = {};
  if (f >= S("a14") - 4 && f < S("a15") + 30) { turn = lerpA(tLeft, face(DINA_AT, APRI_KOPER), ease(seg(f, S("a14") - 4, S("a14") + 6))); expr = f < S("a15") - 6 ? "kaget" : "senyum"; }
  if (f >= S("a15") + 30 && f < S("a19") - 6) { turn = face(DINA_AT, APRI_AFTER); expr = f >= S("a17") ? "ketawa" : "senyum"; }
  if (f >= S("a19") - 6 && f < S("a20") - 4) { turn = tApri; expr = "senyum"; extra = { headTilt: 0.18, headNod: 0.05 }; }
  if (f >= S("a20") - 4 && f < S("a23") + 6) { turn = tLeft; expr = "senyum"; }
  if (f >= S("a23") + 6) {
    turn = lerpA(tLeft, tReza, ease(seg(f, S("a23") + 6, S("a23") + 18)));
    expr = f < S("a24") ? "kaget" : f < S("a24") + 30 ? "ketawa" : "senyum";
    if (f >= S("a26") - 4) { turn = lerpA(tReza, 0.45, ease(seg(f, S("a26") - 4, S("a26") + 6))); expr = "kaget"; }
    if (f >= S("a27") - 4) { turn = lerpA(0.45, 0.25, ease(seg(f, S("a27") - 4, S("a27") + 8))); expr = "senyum"; extra = { headNod: 0.12, headTilt: 0.2 }; }
  }
  const hop = f >= S("a24") && f < S("a24") + 10 ? Math.sin(seg(f, S("a24"), S("a24") + 10) * Math.PI) * 0.06 : 0;
  return { vis: true, pos: DINA_AT, pose: { ...idlePose(t, 5), turn, bob: hop, armL: { swing: 0.5, raise: -0.3, bend: 1.2 }, armR, headTilt: 0.1, hair, ...extra }, expr, talk };
}

function reza(f: number): State {
  const t = f / 30;
  const talk = talking("reza", f);
  if (f < REZA_IN_F || f >= END_CARD) return { vis: false, pos: REZA_IN, pose: {}, expr: "senyum", talk: false };
  const tray = { swing: 0.4, raise: 0.0, bend: 1.4 };
  const hair = 0.3 + Math.sin(t * 3) * 0.12;
  const phoneUp = seg(f, S("a23") - 2, S("a23") + 6) * (1 - seg(f, E("a23") + 10, E("a23") + 20));
  const armL = { swing: 0.3 + phoneUp * 0.9, raise: 0.2 + phoneUp * 0.6, bend: 0.3 + phoneUp * 0.6 };
  if (f < REZA_STOP) {
    const k = seg(f, REZA_IN_F, REZA_STOP);
    return { vis: true, pos: lerp3(REZA_IN, REZA_AT, ease(k) * 0.4 + k * 0.6), pose: { ...walkPose((f - REZA_IN_F) / 40, 0.6), turn: -1.5, armR: tray, armL, hair }, expr: "senyum", talk };
  }
  const offer = f >= S("a25") + 22 && f < CUP + 10;
  const turn = f >= S("a25") + 10 ? lerpA(face(REZA_AT, DINA_AT), lerpA(face(REZA_AT, endang(f).pos), 0.1, 0.5), ease(seg(f, S("a25") + 10, S("a25") + 26))) : face(REZA_AT, DINA_AT);
  return { vis: true, pos: REZA_AT, pose: { ...idlePose(t, 6), turn, armR: offer ? { swing: 0.75, raise: 0.0, bend: 1.0 } : tray, armL, headTilt: 0.1, hair, leanFwd: offer ? 0.08 : 0 }, expr: "senyum", talk };
}

const DIRECT: Record<Who, (f: number) => State> = { apri, adit, endang, dina, reza };

// ---------- shots ----------
type Cam = { pos: V3; look: V3; fov: number };
type Shot = { from: number; a: Cam; b?: Cam; glow?: number; who?: Who; follow?: Who; lock?: boolean };
/** camera `dist` away from `target` at yaw `ang` (same convention as `face`), lens at height `y` */
const around = (target: V3, ang: number, dist: number, y: number, lookY: number, fov: number): Cam => ({
  pos: [target[0] + Math.sin(ang) * dist, y, target[2] + Math.cos(ang) * dist], look: [target[0], lookY, target[2]], fov,
});
const push = (c: Cam, k = 0.88): Cam => ({ ...c, pos: lerp3(c.look, c.pos, k) as V3 });

const T_APRI_DINA = face(APRI_AFTER, DINA_AT);
const CU_APRI = around(APRI_AFTER, T_APRI_DINA - 1.0, 4.4, 1.6, 1.4, 30);
const ADIT_CU = around(ADIT_SEAT, 0.6, 4.2, 1.2, 0.95, 32);
const RAW_SHOTS: Shot[] = [
  { from: 0, who: "apri", a: CU_APRI, b: push(CU_APRI, 0.9) },
  { from: MORNING, a: { pos: [0.2, 2.5, 8.0], look: [-1.5, 1.15, -1.6], fov: 42 }, b: { pos: [0.1, 2.4, 7.4], look: [-1.3, 1.15, -1.6], fov: 42 } },
  { from: S("a02") - 4, who: "adit", a: ADIT_CU, b: push(ADIT_CU, 0.92) },
  { from: S("a03") - 6, who: "apri", a: around(STOP1, face(STOP1, ADIT_SEAT) + 0.45, 4.8, 1.65, 1.35, 30), b: around(STOP1, face(STOP1, ADIT_SEAT) + 0.45, 4.4, 1.65, 1.35, 30) },
  { from: S("a04a") - 3, who: "adit", a: push(ADIT_CU, 0.85) },
  { from: S("a04b") - 3, who: "apri", a: around(STOP1, face(STOP1, ADIT_SEAT) + 0.45, 4.3, 1.65, 1.35, 30) },
  { from: OUT2 + 2, a: { pos: [-0.8, 2.1, 7.0], look: [1.0, 1.1, -1.0], fov: 40 }, b: { pos: [-0.6, 2.0, 6.5], look: [1.2, 1.1, -1.0], fov: 40 } },
  { from: S("a05") - 3, who: "adit", a: push(ADIT_CU, 0.82), b: push(ADIT_CU, 0.76) },
  { from: S("a06") - 16, who: "apri", a: around(STOP2, 0.15, 4.8, 1.6, 1.4, 30), b: around(STOP2, 0.15, 4.4, 1.6, 1.4, 30) },
  { from: DOOR4, a: { pos: [0.4, 2.0, 5.8], look: [3.4, 1.3, -1.8], fov: 38 } },
  { from: S("a07") - 4, who: "endang", a: around(ENDANG1, face(ENDANG1, STOP2) - 0.7, 5.2, 1.75, 1.4, 30), b: around(ENDANG1, face(ENDANG1, STOP2) - 0.7, 4.8, 1.75, 1.4, 30) },
  { from: S("a08") - 4, who: "apri", a: around(STOP2, face(STOP2, ENDANG1) - 0.55, 3.6, 1.7, 1.35, 34), b: around(STOP2, face(STOP2, ENDANG1) - 0.55, 3.35, 1.7, 1.35, 34) },
  { from: S("a09") - 4, who: "endang", a: around(ENDANG1, face(ENDANG1, STOP2) - 0.7, 4.8, 1.75, 1.4, 30), b: around(ENDANG1, face(ENDANG1, STOP2) - 0.7, 4.4, 1.75, 1.4, 30) },
  { from: S("a10") - 3, who: "adit", a: push(ADIT_CU, 0.9) },
  { from: GATE - 8, a: { pos: [1.6, 1.5, 8.6], look: [7.4, 1.45, 2.7], fov: 36 }, b: { pos: [1.9, 1.5, 8.0], look: [6.6, 1.45, 2.6], fov: 34 }, glow: 0.8 },
  { from: GATE + 28, who: "apri", a: around(STOP2, face(STOP2, DINA_AT) - 0.75, 4.6, 1.6, 1.4, 30), glow: 0.8 },
  { from: S("a11") - 4, who: "dina", a: around(DINA_AT, face(DINA_AT, ENDANG2) - 0.35, 5.2, 1.6, 1.35, 32), b: around(DINA_AT, face(DINA_AT, ENDANG2) - 0.35, 4.8, 1.6, 1.35, 32), glow: 0.5 },
  { from: S("a12") - 4, who: "endang", a: around(ENDANG1, face(ENDANG1, DINA_AT) + 0.45, 4.8, 1.7, 1.35, 32) },
  { from: S("a12") + 26, follow: "endang", lock: true, a: { pos: [2.0, 5.2, 8.6], look: [1.4, 1.0, 0.6], fov: 44 } },
  { from: S("a12") + 100, who: "endang", a: around(ENDANG2, face(ENDANG2, DINA_AT) + 0.4, 4.8, 1.7, 1.35, 32) },
  { from: APPROACH - 4, a: { pos: [2.2, 2.0, 8.4], look: [2.5, 1.1, 1.6], fov: 38 } },
  { from: PULL, a: { pos: [2.0, 1.6, 8.6], look: [2.75, 1.1, 2.4], fov: 40 }, b: { pos: [2.1, 1.55, 8.0], look: [2.75, 1.1, 2.4], fov: 40 } },
  { from: S("a15") - 6, who: "dina", a: around(DINA_AT, face(DINA_AT, APRI_AFTER) + 0.9, 5.0, 1.6, 1.3, 32) },
  { from: S("a16") - 4, who: "apri", a: around(APRI_AFTER, T_APRI_DINA - 1.0, 5.0, 1.6, 1.3, 32) },
  { from: S("a17") - 3, who: "adit", a: ADIT_CU },
  { from: S("a18") - 3, who: "apri", a: around(APRI_AFTER, face(APRI_AFTER, ADIT_SEAT) + 0.3, 4.6, 1.6, 1.3, 30) },
  { from: S("a19") - 4, who: "dina", a: around(DINA_AT, face(DINA_AT, APRI_AFTER) + 0.5, 4.8, 1.6, 1.4, 30), b: around(DINA_AT, face(DINA_AT, APRI_AFTER) + 0.5, 4.4, 1.6, 1.4, 30) },
  { from: S("a20") - 4, a: { pos: [2.2, 2.2, 9.0], look: [2.2, 1.15, 1.4], fov: 40 } },
  { from: S("a21") - 4, who: "endang", a: around(ENDANG3, face(ENDANG3, DINA_AT) + 0.4, 5.0, 1.7, 1.4, 32) },
  { from: S("a22") - 8, who: "apri", a: CU_APRI, b: push(CU_APRI, 0.9), glow: 0.5 },
  { from: REZA_IN_F, follow: "reza", a: { pos: [2.4, 1.55, 8.6], look: [7.0, 1.5, 3.1], fov: 36 }, b: { pos: [2.6, 1.55, 7.8], look: [5.0, 1.5, 3.1], fov: 32 }, glow: 1 },
  { from: S("a24") - 4, who: "dina", a: around(DINA_AT, face(DINA_AT, REZA_AT) - 0.5, 4.8, 1.6, 1.4, 30), glow: 0.8 },
  { from: S("a25") - 4, who: "reza", lock: true, a: { pos: [4.65, 1.7, 8.8], look: [4.6, 1.4, 3.2], fov: 40 }, b: { pos: [4.65, 1.7, 8.3], look: [4.6, 1.4, 3.2], fov: 40 }, glow: 0.5 },
  { from: S("a26") - 4, a: { pos: [3.7, 1.75, 8.0], look: [3.58, 1.5, 2.5], fov: 36 }, b: { pos: [3.7, 1.75, 7.4], look: [3.58, 1.5, 2.5], fov: 34 }, glow: 0.3 },
  { from: S("a27") - 4, who: "dina", a: around(DINA_AT, -0.1, 4.8, 1.6, 1.4, 30), b: around(DINA_AT, -0.1, 4.4, 1.6, 1.4, 30), glow: 0.3 },
  { from: DRAIN, who: "apri", a: CU_APRI, b: push(CU_APRI, 0.9) },
];
/* ---- auto-dodge: keep every shot clear of walls and of other actors' heads, and in front of its subject ----
   Rotates a shot's camera around its look point (smallest yaw that works at three sample frames). */
const WHO_ALL: Who[] = ["apri", "adit", "endang", "dina", "reza"];
const camOk = (c: Cam, f: number, strict: boolean, who?: Who) => {
  const [cx, cy, cz] = c.pos;
  if (cx > 6.25 || cx < -6.9 || cz < -3.6) return false;            // behind the side walls / back wall
  const L = [c.look[0] - cx, c.look[1] - cy, c.look[2] - cz];
  const len2 = L[0] * L[0] + L[1] * L[1] + L[2] * L[2];
  let subject: State | null = who ? DIRECT[who](f) : null, best = who ? -1 : 0.7;
  for (const w of WHO_ALL) {
    const st = DIRECT[w](f);
    if (!st.vis) continue;
    const dxz = Math.hypot(st.pos[0] - c.look[0], st.pos[2] - c.look[2]);
    if (dxz < best) { best = dxz; subject = st; }
  }
  for (const w of WHO_ALL) {
    const st = DIRECT[w](f);
    if (!st.vis || st === subject) continue;
    const h = w === "adit" ? [0.7, 1.2] : [1.0, 1.75];
    for (const hy of h) {
      const P = [st.pos[0] - cx, st.pos[1] + hy - cy, st.pos[2] - cz];
      const t = (P[0] * L[0] + P[1] * L[1] + P[2] * L[2]) / len2;
      if (t < -0.02 || t > 0.9) continue;
      const d = Math.hypot(P[0] - L[0] * t, P[1] - L[1] * t, P[2] - L[2] * t);
      const D = Math.sqrt(len2) * t;   // farther occluders cover more of the (wider) frame
      if (d < (w === "adit" ? 0.55 : 0.62) + 0.11 * D) return false;
    }
  }
  if (strict && subject) {
    const facing = (subject.pose.turn ?? 0) + (subject.pose.headTurn ?? 0) * 0.5;
    let d = Math.atan2(cx - subject.pos[0], cz - subject.pos[2]) - facing;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    if (Math.abs(d) > 0.95) return false;
  }
  return true;
};
const yaw = (c: Cam, dA: number): Cam => {
  const rx = c.pos[0] - c.look[0], rz = c.pos[2] - c.look[2];
  const r = Math.hypot(rx, rz), a = Math.atan2(rx, rz) + dA;
  return { ...c, pos: [c.look[0] + Math.sin(a) * r, c.pos[1], c.look[2] + Math.cos(a) * r] };
};
const DODGE_LOG = false;
const DELTAS = [0];
for (let k = 1; k <= 14; k++) DELTAS.push(k * 0.12, -k * 0.12);
const SHOTS: Shot[] = RAW_SHOTS.map((sh, i) => {
  const end = i + 1 < RAW_SHOTS.length ? RAW_SHOTS[i + 1].from : KOS_EP1V2_FRAMES;
  if (end - sh.from < 6 || sh.lock) return sh;
  const off = i === 0 ? DRAIN : 0; // the cold open replays the ending, so test it at the ending frames
  const fs = [sh.from + 3, Math.round((sh.from + end) / 2), end - 3].map((f) => f + off);
  const lift = (c: Cam, h: number): Cam => ({ ...c, pos: [c.pos[0], c.pos[1] + h, c.pos[2]] });
  for (const [strict, h] of [[true, 0], [true, 0.7], [false, 0]] as [boolean, number][]) {
    for (const dA of DELTAS) {
      const a = lift(yaw(sh.a, dA), h), b = sh.b ? lift(yaw(sh.b, dA), h) : undefined;
      const ok = fs.every((f, j) => camOk(b ? (j === 0 ? a : j === 2 ? b : { ...a, pos: lerp3(a.pos, b.pos, 0.5) as V3 }) : a, f, strict, sh.who));
      if (ok) { if (DODGE_LOG) console.warn(`shot ${i} f${sh.from} dA=${dA.toFixed(2)} strict=${strict} h=${h}`); return { ...sh, a, b }; }
    }
  }
  if (DODGE_LOG) console.warn(`shot ${i} f${sh.from} FAIL`);
  return sh;
});
const shotAt = (f: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && f >= SHOTS[i + 1].from) i++;
  const s = SHOTS[i];
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].from : KOS_EP1V2_FRAMES;
  return { s, k: seg(f, s.from, end) };
};
const KICKS: [number, number][] = [[S("a05"), 0.5], [CAUGHT, 0.35], [S("a18"), 0.3]];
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

const NAME_CARDS: { at: number; name: string; sub: string; color: string }[] = [
  { at: OUT1 + 12, name: "APRI", sub: "nunggak kos 3 bulan", color: "#f08a3c" },
  { at: S("a05") + 10, name: "ADIT", sub: "mulut ember", color: "#e94b4b" },
  { at: S("a07") + 12, name: "BU ENDANG", sub: "hafal semua utang", color: "#7a4fa3" },
  { at: S("a11") + 16, name: "DINA", sub: "penghuni baru", color: "#e57aa0" },
  { at: REZA_IN_F + 30, name: "REZA", sub: "???", color: "#4f8fd6" },
];

// ---------- 3D scene ----------
const CamRig: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const { s, k } = shotAt(f);
  const b = s.b ?? s.a;
  const e = ease(k);
  const pos = lerp3(s.a.pos, b.pos, e);
  let look = lerp3(s.a.look, b.look, e);
  if (s.follow) { const p = DIRECT[s.follow](f).pos; look = [p[0], look[1], p[2]]; }
  const [sx, sy] = shake(f);
  const c = camera as THREE.PerspectiveCamera;
  c.position.set(pos[0] + sx, pos[1] + sy, pos[2]);
  c.fov = lerp(s.a.fov, b.fov, e);
  c.updateProjectionMatrix();
  c.lookAt(look[0] + sx * 0.5, look[1] + sy * 0.5, look[2]);
  return null;
};

const SPEC: Record<Who, typeof APRI> = { apri: APRI, adit: ADIT, endang: BU_ENDANG, dina: DINA, reza: REZA };

function buildKoper() {
  const g = new THREE.Group();
  const shell = toon("#7cc3b0"), dark = toon("#3c6f63"), metal = toon("#c9ccd1");
  g.add(mesh(rbox(0.55, 0.72, 0.3, 0.07), shell, 0, 0.42, 0));
  for (const x of [-0.14, 0.14]) g.add(mesh(rbox(0.04, 0.7, 0.32, 0.015), dark, x, 0.42, 0));
  g.add(mesh(rbox(0.2, 0.05, 0.06, 0.02), dark, 0, 0.8, 0)); // top grip
  for (const x of [-0.2, 0.2]) g.add(mesh(cyl(0.012, 0.012, 0.36, 8), metal, x * 0.6, 0.95, -0.11)); // telescoping rods
  g.add(mesh(rbox(0.3, 0.04, 0.05, 0.02), dark, 0, 1.13, -0.11));
  for (const x of [-0.22, 0.22]) for (const z of [-0.1, 0.1]) {
    const w = mesh(cyl(0.035, 0.035, 0.03, 12), toon("#2a2a2e"), x, 0.04, z);
    w.rotation.z = Math.PI / 2;
    g.add(w);
  }
  return g;
}
function buildSandals() {
  const g = new THREE.Group();
  for (const dx of [-0.05, 0.05]) {
    const s = mesh(rbox(0.12, 0.03, 0.26, 0.012), toon("#2f9bd6"), dx, 0, 0);
    s.rotation.x = Math.PI / 2;
    g.add(s);
  }
  return g;
}

const Scene: React.FC<{ f: number; glow: number }> = ({ f, glow }) => {
  const set = useMemo(() => buildKos(), []);
  const cast = useMemo(() => Object.fromEntries((Object.keys(SPEC) as Who[]).map((k) => [k, new Warga(SPEC[k])])) as Record<Who, Warga>, []);
  const props = useMemo(() => {
    const koper = buildKoper();
    const handSandals = buildSandals();
    handSandals.position.set(0, -0.36, 0.08);
    cast.apri.foreL.add(handSandals);
    const floorSandals = buildSandals();
    const phone = mesh(rbox(0.13, 0.25, 0.025, 0.02), [toon("#25222b"), toon("#25222b"), toon("#25222b"), toon("#25222b"), toon("#7fd0ff"), toon("#25222b")], 0, -0.36, 0.1);
    cast.reza.foreL.add(phone);
    const cup = new THREE.Group();
    cup.add(mesh(cyl(0.075, 0.06, 0.2, 18), toon("#fbf6ee"), 0, 0, 0));
    cup.add(mesh(cyl(0.08, 0.08, 0.03, 18), toon("#f2efe9"), 0, 0.115, 0));
    cup.position.set(0, -0.36, 0.1);
    cast.endang.foreL.add(cup);
    return { koper, handSandals, floorSandals, cup };
  }, [cast]);
  const sun = useMemo(() => {
    const l = new THREE.DirectionalLight("#fff0d6", 2.4);
    l.position.set(6, 11, 8);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera as THREE.OrthographicCamera;
    c.left = -10; c.right = 10; c.top = 10; c.bottom = -10; c.near = 0.5; c.far = 40;
    l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; l.shadow.radius = 4;
    return l;
  }, []);
  const fx = useMemo(() => ({
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.25, luminanceThreshold: 0.95, mipmapBlur: true }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
  }), []);
  fx.bloom.intensity = 0.25 + glow * 0.2;
  fx.bloom.luminanceMaterial.threshold = 0.95 - glow * 0.1;

  (Object.keys(cast) as Who[]).forEach((k, i) => {
    const w = cast[k];
    const st = DIRECT[k](f);
    w.root.visible = st.vis;
    if (!st.vis) return;
    w.root.rotation.set(0, 0, 0);
    w.setPose(st.pose);
    w.root.position.set(...st.pos);
    w.setFace(st.expr, st.talk, st.expr === "terpesona" || st.expr === "ketawa" ? 0 : blinkAt(f, i));
    if (st.tea !== undefined) w.setTea(st.tea);
    w.root.updateMatrixWorld(true);
  });

  // doors: Apri's (2) eases open and shut behind him, Bu Endang's (4) bangs open
  set.doors[1].rotation.y = -1.1 * ease(seg(f, MORNING, MORNING + 8)) * (1 - ease(seg(f, OUT1 + 26, OUT1 + 40)));
  set.doors[3].rotation.y = -1.5 * ease(seg(f, DOOR4, DOOR4 + 5));
  // gate opens for Dina and stays open
  const g = ease(seg(f, GATE - 4, GATE + 14));
  set.gateL.rotation.y = g * 1.2;
  set.gateR.rotation.y = -g * 1.2;

  // sandals: in Apri's hand until Bu Endang catches him, then they drop at his feet
  const drop = CAUGHT + 2;
  props.handSandals.visible = f < drop;
  props.floorSandals.visible = f >= drop && f < END_CARD;
  if (props.floorSandals.visible) {
    const k = seg(f, drop, drop + 7);
    props.floorSandals.position.set(STOP2[0] - 0.25, lerp(0.9, 0.02, k * k), STOP2[2] + 0.35);
    props.floorSandals.rotation.set(-Math.PI / 2 * k, 0.4, 0);
  }
  // koper: trails Dina, stands still, then hangs from her hand once she lifts it
  const kop = props.koper;
  kop.visible = f >= GATE && f < END_CARD;
  if (kop.visible) {
    if (f < DINA_STOP) {
      const d = dina(f).pos;
      kop.position.set(d[0] + 0.55, 0, d[2] - 0.45);
      kop.rotation.set(0, Math.PI / 2, -0.32);
    } else if (f < LIFT) {
      const k = ease(seg(f, DINA_STOP, DINA_STOP + 8));
      const wob = f >= PULL + 6 && f < LIFT ? Math.sin(f * 1.3) * 0.02 : 0;
      kop.position.set(lerp(DINA_AT[0] + 0.55, KOPER_AT[0], k), 0, lerp(DINA_AT[2] - 0.45, KOPER_AT[2], k));
      kop.rotation.set(0, Math.PI / 2, lerp(-0.32, 0, k) + wob);
    } else {
      const hand = new THREE.Vector3();
      cast.dina.handR.getWorldPosition(hand);
      const k = ease(seg(f, LIFT, LIFT + 8));
      const target = new THREE.Vector3(hand.x, Math.max(0, hand.y - 0.84), hand.z);
      kop.position.set(lerp(KOPER_AT[0], target.x, k), lerp(0, target.y, k), lerp(KOPER_AT[2], target.z, k));
      kop.rotation.set(0, cast.dina.root.rotation.y + Math.PI / 2, 0);
    }
  }
  props.cup.visible = f >= CUP;

  return (
    <>
      <CamRig f={f} />
      <hemisphereLight args={[glow > 0.5 ? "#fff0f5" : "#fff6ea", "#c9b0d6", 1.2 + glow * 0.05]} />
      <primitive object={sun} />
      <directionalLight args={[glow > 0.3 ? "#ffa8d6" : "#bcd4ff", 1.0 + glow * 0.5]} position={[-6, 5, -8]} />
      <primitive object={set.root} dispose={null} />
      <primitive object={props.koper} dispose={null} />
      <primitive object={props.floorSandals} dispose={null} />
      {(Object.keys(cast) as Who[]).map((k) => <primitive key={k} object={cast[k].root} dispose={null} />)}
      <EffectComposer multisampling={4}>
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
      </EffectComposer>
    </>
  );
};

// ---------- overlays ----------
const Spark: React.FC<{ x: number; y: number; s: number; o: number }> = ({ x, y, s, o }) => (
  <svg style={{ position: "absolute", left: x - s, top: y - s, width: s * 2, height: s * 2, opacity: o, filter: "drop-shadow(0 0 12px #fff)" }} viewBox="-10 -10 20 20">
    <path d="M0,-10 Q1.2,-1.2 10,0 Q1.2,1.2 0,10 Q-1.2,1.2 -10,0 Q-1.2,-1.2 0,-10Z" fill="#fff" />
  </svg>
);
const SPARKS: [number, number, number][] = [[180, 520, 30], [880, 420, 44], [760, 820, 22], [140, 1100, 26], [960, 1180, 34], [520, 300, 18], [300, 760, 16], [640, 1340, 24], [90, 1480, 20], [990, 900, 16], [420, 1000, 14], [820, 1500, 20]];
const Glow: React.FC<{ f: number; g: number }> = ({ f, g }) => {
  if (g <= 0.01) return null;
  return (
    <>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 55% 45%, rgba(255,255,255,0) 45%, rgba(255,150,200,${0.3 * g}) 100%)` }} />
      {SPARKS.map(([x, y, s], i) => {
        const tw = 0.5 + 0.5 * Math.sin(f * 0.18 + i * 1.7);
        return <Spark key={i} x={x + Math.sin(f * 0.02 + i) * 10} y={y - ((f * 0.6 + i * 40) % 60)} s={s * (0.7 + tw * 0.5)} o={g * (0.3 + tw * 0.55)} />;
      })}
    </>
  );
};

const NameCard: React.FC<{ f: number }> = ({ f }) => {
  const c = NAME_CARDS.find((n) => f >= n.at && f < n.at + 54);
  if (!c) return null;
  const k = f - c.at;
  const inS = interpolate(k, [0, 6, 9], [0, 1.12, 1], { extrapolateRight: "clamp" });
  const out = interpolate(k, [46, 54], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 210, left: 60, transform: `scale(${inS}) rotate(-3deg)`, transformOrigin: "left center", opacity: out, fontFamily }}>
      <div style={{ display: "inline-block", background: c.color, color: "#fff", fontWeight: 700, fontSize: 64, padding: "6px 26px", borderRadius: 18, boxShadow: "0 8px 0 rgba(0,0,0,0.18)" }}>{c.name}</div>
      <div style={{ marginTop: 10, display: "inline-block", background: "#fff", color: "#3a2333", fontWeight: 600, fontSize: 36, padding: "6px 20px", borderRadius: 14, boxShadow: "0 6px 0 rgba(0,0,0,0.12)" }}>{c.sub}</div>
    </div>
  );
};

const NAMES: Record<Who, string> = { apri: "APRI", endang: "BU ENDANG", dina: "DINA", adit: "ADIT", reza: "REZA" };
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

/** cold open -> "5 menit sebelumnya..." */
const Rewind: React.FC<{ f: number }> = ({ f }) => {
  if (f < CARD - 4 || f >= MORNING + 6) return null;
  const a = interpolate(f, [CARD - 4, CARD, MORNING, MORNING + 6], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const t = interpolate(f, [CARD, CARD + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: `rgba(13,10,18,${a})`, alignItems: "center", justifyContent: "center", fontFamily }}>
      <div style={{ opacity: t * a, fontWeight: 700, fontSize: 72, color: "#fff" }}>5 menit sebelumnya…</div>
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{ f: number }> = ({ f }) => {
  const k = f - END_CARD;
  if (k < 0) return null;
  const s1 = interpolate(k, [19, 24, 27], [0.4, 1.12, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const t1 = interpolate(k, [19, 21], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const q = interpolate(k, [40, 48], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fo = interpolate(k, [58, 66], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#0d0a12", fontFamily, alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      <div style={{ opacity: t1, transform: `scale(${s1})` }}>
        <div style={{ display: "inline-block", fontWeight: 700, fontSize: 44, color: "#3a2333", background: "#ffd85c", padding: "6px 24px", borderRadius: 14 }}>BAGIAN 2</div>
        <div style={{ marginTop: 22, fontWeight: 700, fontSize: 120, lineHeight: 1.05, color: "#fff" }}>Siapa Dia?</div>
      </div>
      <div style={{ marginTop: 70, opacity: q, transform: `translateY(${(1 - q) * 20}px)`, fontWeight: 700, fontSize: 50, lineHeight: 1.25, color: "#ffd1e3", padding: "0 80px" }}>
        Reza siapanya Dina?<br />Tebak di komen 👇
      </div>
      <div style={{ marginTop: 40, opacity: fo, fontWeight: 600, fontSize: 38, color: "rgba(255,255,255,0.75)" }}>follow biar nggak ketinggalan!</div>
    </AbsoluteFill>
  );
};

// ---------- audio ----------
const sfx = (name: string) => staticFile(`sfx/kos/${name}.wav`);
const SFX: [number, string, number][] = [
  [6, "srooot", 0.85], [CARD - 2, "whoosh", 0.35],
  [MORNING, "creak", 0.3], [S("a05") - 2, "pop", 0.3], [DOOR4, "kick", 0.5], [DOOR4 + 2, "creak", 0.45], [CAUGHT + 9, "thud", 0.35],
  [GATE - 8, "creak", 0.55], [GATE, "chime", 0.5], [GATE, "whoosh", 0.35], [LIFT, "whoosh", 0.4], [S("a22") - 8, "chime", 0.35],
  [REZA_IN_F, "chime", 0.55], [REZA_IN_F, "whoosh", 0.4], [DRAIN + 6, "srooot", 0.85], [END_CARD, "sting", 0.75],
  ...NAME_CARDS.map((n) => [n.at, "pop", 0.4] as [number, string, number]),
];

export const KosEp1V2: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const f = frame < CARD + 4 ? frame + DRAIN : frame; // the cold open replays the ending
  const { s } = shotAt(frame < CARD + 4 ? 0 : frame);
  const glow = frame < CARD + 4 ? 0 : s.glow ?? 0;
  const vol = (base: number, len: number, fadeIn = 20, fadeOut = 15) => (fr: number) => base * interpolate(fr, [0, fadeIn, len - fadeOut, len], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#bfe3ff" }}>
      <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 38, near: 0.1, far: 200 }}
        onCreated={({ scene }) => { scene.background = new THREE.Color("#bfe3ff"); scene.fog = new THREE.Fog("#d9eeff", 22, 45); }}>
        <Scene f={f} glow={glow} />
      </ThreeCanvas>
      <Glow f={frame} g={glow} />
      <div style={{ display: frame < MORNING || frame >= END_CARD ? "none" : "block", position: "absolute", top: 70, left: 50, fontFamily, fontWeight: 700, fontSize: 36, color: "#fff", background: "rgba(47,122,100,0.92)", padding: "10px 24px", borderRadius: 18 }}>
        Kos Bu Endang · Bagian 1
      </div>
      <NameCard f={frame} />
      <Subtitle f={frame} />
      <Rewind f={frame} />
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
      <Sequence from={MORNING} durationInFrames={GATE - MORNING}>
        <Audio src={sfx("bgm")} volume={vol(0.12, GATE - MORNING, 20, 12)} />
      </Sequence>
      <Sequence from={GATE} durationInFrames={APPROACH - GATE}>
        <Audio src={sfx("love")} volume={vol(0.26, APPROACH - GATE, 10, 20)} />
      </Sequence>
      <Sequence from={APPROACH} durationInFrames={REZA_IN_F - APPROACH}>
        <Audio src={sfx("bgm")} startFrom={Math.round(GATE - MORNING)} volume={vol(0.12, REZA_IN_F - APPROACH, 20, 12)} />
      </Sequence>
      {/* Mode Glowing for Reza; the music stops dead when Apri's tea drains */}
      <Sequence from={REZA_IN_F} durationInFrames={DRAIN - REZA_IN_F}>
        <Audio src={sfx("love")} volume={vol(0.28, DRAIN - REZA_IN_F, 10, 1)} />
      </Sequence>
    </AbsoluteFill>
  );
};
