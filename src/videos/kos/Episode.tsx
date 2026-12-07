// "Kos Bu Endang" Bagian 1: "Penghuni Baru". Full vertical episode (1080x1920, 30 fps).
// Timing comes from voice.json (tools/voice_kos.py). Blocking is global (each actor's state is a function of
// the frame); shots only pick cameras, glow amount and overlays.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { BU_ENDANG, DINA, ADIT, ISTI, APRI, REZA } from "../warga/cast";
import { Expr } from "../warga/face";
import { Pose, Warga, blinkAt, idlePose, walkPose } from "../warga/rig";
import { buildKos } from "./set";
import voice from "./voice.json";

const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });

export const KOS_EP1_FRAMES = voice.total;

type V3 = [number, number, number];
type Who = "apri" | "endang" | "dina" | "isti" | "adit" | "reza";

// ---------- helpers ----------
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const seg = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
const ease = (x: number) => x * x * (3 - 2 * x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const line = (id: string) => voice.lines.find((l) => l.id === id)!;
const S = (id: string) => line(id).start;
const E = (id: string) => line(id).end;

/** mouth open/close while one of this character's words is being spoken */
const talking = (who: Who, f: number) => {
  for (const l of voice.lines) {
    if (l.who !== who || f < l.start - 1 || f > l.end + 1) continue;
    for (const w of l.words) if (f >= w.f && f <= w.e) return (f - w.f) % 6 < 4;
  }
  return false;
};

// ---------- key frames ----------
const ENDANG_IN = S("k02") - 6;      // poof
const GATE = E("k04") + 2;          // gate creaks, Mode Glowing begins
const DINA_STOP = GATE + 72;
const STAND = S("k08");             // Apri stands up
const WALK = S("k08") + 70;
const KICK = E("k08") + 12;
const LAND = KICK + 28;
const ADIT_POP = S("k11") - 8;
const REZA_GATE = E("k12") + 6;    // Mode Glowing again... but it's Reza
const REZA_STOP = REZA_GATE + 46;
const DINA_SMILE = E("k13") + 3;    // Dina lights up at him
const DRAIN = DINA_SMILE + 32;       // music cuts, Apri's tea meter drains (srooot)
const END_CARD = E("k14") + 8;      // hard cut to black: "BAGIAN 2"

const SEAT: V3 = [-2.35, 0, 0.3];
const STAND_AT: V3 = [-2.25, 0, 0.8];
const KICK_AT: V3 = [0.35, 0, 1.4];
const LAND_AT: V3 = [1.15, 0.42, 1.8];
const DINA_IN: V3 = [7.9, 0, 2.6];
const DINA_AT: V3 = [4.5, 0, 2.3];
const DINA_HELP: V3 = [4.25, 0, 1.15];
const ENDANG_AT: V3 = [-0.55, 0, 0.0];
const ISTI_AT: V3 = [-4.5, 0, -2.4];
const EMBER_AT: V3 = [0.7, 0, 1.55];
const EMBER_LAND: V3 = [2.7, 0, 0.6];
const REZA_IN: V3 = [8.6, 0, 2.7];
const REZA_AT: V3 = [7.0, 0, 2.2];

type State = { vis: boolean; pos: V3; pose: Pose; expr: Expr; talk: boolean; pop?: number; quat?: THREE.Quaternion; tea?: number };

const sit = (extra: Pose = {}): Pose => ({ bob: -0.05, legL: 1.45, legR: 1.45, ...extra });
const qUp = (turn: number) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn);
const qLie = (dir: number) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dir).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2));

function apri(f: number): State {
  const t = f / 30;
  const talk = talking("apri", f);
  if (f >= KICK) {
    // flight: tumble from upright to flat on the back, landing with the head towards Dina
    const k = seg(f, KICK, LAND);
    if (k < 1) {
      const p = lerp3(KICK_AT, LAND_AT, ease(k));
      p[1] += Math.sin(Math.PI * k) * 1.7;
      const q = qUp(1.3).slerp(qLie(-Math.PI / 2), ease(k));
      return { vis: true, pos: p, pose: { armL: { raise: 2.4, bend: 0.3 }, armR: { raise: 2.6, bend: 0.2 }, legL: 0.6, legR: -0.4 }, expr: "panik", talk: false, quat: q, tea: 0.5 };
    }
    const b = seg(f, LAND, LAND + 8);
    const bounce = Math.sin(Math.PI * b) * 0.12 * (1 - b);
    const expr: Expr = f >= DRAIN ? "sedih" : f >= REZA_GATE ? "kaget" : f < LAND + 25 ? "kaget" : f < S("k10") - 10 ? "netral" : "terpesona";
    // tea meter: half spilled -> refills while he falls in love -> drains to nothing when Dina smiles at Reza
    const tea = f >= DRAIN ? 1 - 0.98 * seg(f, DRAIN + 4, DRAIN + 34) : 0.5 + 0.5 * ease(seg(f, S("k10") + 10, S("k10") + 50));
    const deflate = f >= DRAIN ? seg(f, DRAIN + 4, DRAIN + 34) : 0;
    return { vis: true, pos: [LAND_AT[0], LAND_AT[1] + bounce, LAND_AT[2]], pose: { armL: { raise: 1.3 - deflate * 0.5, bend: 0.4 }, armR: { raise: 0.9 + Math.sin(t * 2) * 0.05, bend: 0.6 }, headTilt: 0.1 - deflate * 0.15 }, expr, talk, quat: qLie(-Math.PI / 2), tea };
  }
  if (f >= WALK) {
    const k = seg(f, WALK, KICK);
    const p = lerp3(STAND_AT, KICK_AT, k);
    const kickLift = seg(f, KICK - 6, KICK);
    const pose = { ...walkPose((f - WALK) / 18), turn: 1.3 };
    if (kickLift > 0) pose.legR = 0.3 + kickLift * 0.9;
    return { vis: true, pos: p, pose, expr: "senyum", talk, tea: 1 };
  }
  if (f >= STAND) {
    // stand up, then fix the jambul while introducing himself
    const k = ease(seg(f, STAND, STAND + 16));
    const p = lerp3(SEAT, STAND_AT, k);
    const hair = seg(f, STAND + 16, STAND + 24) * (1 - seg(f, WALK - 10, WALK));
    const pose: Pose = { ...idlePose(t), bob: lerp(-0.05, 0, k), legL: lerp(1.45, 0, k), legR: lerp(1.45, 0, k), turn: lerp(0.8, 1.2, k),
      armL: { swing: 0.2 + hair * 0.5, raise: 0.3 + hair * 1.9, bend: 0.3 + hair * 1.6 }, armR: { swing: 0.6, bend: 1.3 }, headTilt: -0.08 * hair };
    return { vis: true, pos: p, pose, expr: "senyum", talk, tea: 1 };
  }
  if (f >= GATE) {
    // Mode Glowing: turns to the gate, love-struck; tea meter fills to the brim
    const fill = 0.45 + 0.55 * ease(seg(f, GATE + 40, GATE + 90));
    const expr: Expr = f < GATE + 22 ? "kaget" : "terpesona";
    const sway = Math.sin(t * 2.4) * 0.05;
    return { vis: true, pos: SEAT, pose: sit({ turn: 0.8, headTurn: 0.25, headTilt: 0.15 + sway, armR: { swing: 0.9, bend: 1.4 }, armL: { swing: 0.6, raise: 0.3, bend: 1.8 }, squash: -0.02 }), expr, talk: false, tea: fill };
  }
  if (f >= S("k02") - 4) {
    // caught by Bu Endang: panic, then "sumpah" hands
    const pray = seg(f, S("k03"), S("k03") + 6) * (1 - seg(f, E("k03"), E("k03") + 6));
    const shake = f < S("k03") ? Math.sin(t * 40) * 0.025 : 0;
    const expr: Expr = f < S("k03") ? "panik" : f < E("k03") ? "panik" : "sedih";
    return { vis: true, pos: SEAT, pose: sit({ turn: 0.55, lean: shake, armR: { swing: 0.75 + pray * 0.3, raise: -0.25 * pray, bend: 1.5 }, armL: { swing: 0.3 + pray * 0.7, raise: 0.2 - 0.45 * pray, bend: 0.4 + pray * 1.1 }, headTilt: -0.08 }), expr, talk, tea: 0.45 };
  }
  // hook: lazing with the tea, sipping now and then
  const sip = Math.max(0, Math.sin(t * 1.3)) ** 6;
  return { vis: true, pos: SEAT, pose: sit({ ...idlePose(t), turn: 0.35, armR: { swing: 0.7 + sip * 0.35, bend: 1.5 + sip * 0.4 }, headTilt: -0.1, headNod: -0.05 * sip }), expr: "malas", talk: false, tea: 0.6 };
}

function endang(f: number): State {
  const t = f / 30;
  const talk = talking("endang", f);
  if (f < ENDANG_IN || f >= END_CARD) return { vis: false, pos: ENDANG_AT, pose: {}, expr: "netral", talk: false };
  const pop = seg(f, ENDANG_IN, ENDANG_IN + 7);
  if (f >= REZA_GATE) {
    const turn = lerp(0.95, 1.3, ease(seg(f, REZA_GATE + 4, REZA_GATE + 16)));
    return { vis: true, pos: ENDANG_AT, pose: { ...idlePose(t, 3), turn, armR: { swing: 0.2, raise: 0.4, bend: 0.4 }, armL: { swing: 0.5, raise: 0.2, bend: 1.9 }, headTilt: 0.16 + Math.sin(t * 2.4) * 0.04 }, expr: f < REZA_GATE + 14 ? "kaget" : "terpesona", talk: false };
  }
  if (f >= S("k12") - 6) {
    const sh = Math.sin(t * 34) * 0.03;
    return { vis: true, pos: ENDANG_AT, pose: { turn: 0.95, lean: sh, armR: { swing: 0.3, raise: 2.3 + Math.sin(t * 12) * 0.15, bend: 0.4 }, armL: { swing: 0.2, raise: 0.6, bend: 1.7 } }, expr: "kesal", talk };
  }
  if (f >= KICK) return { vis: true, pos: ENDANG_AT, pose: { ...idlePose(t, 3), turn: 0.95, armR: { swing: 0.4, raise: 1.2, bend: 0.5 }, armL: { swing: 0.6, raise: 0.3, bend: 1.9 } }, expr: "kaget", talk: false };
  if (f >= GATE) {
    // turns to the gate; centong hides behind the back, the other hand waves Dina in
    const sweet = f >= S("k07") - 4 && f < E("k07") + 30;
    const turn = lerp(-1.3, 0.85, ease(seg(f, GATE + 4, GATE + 16)));
    const wave = sweet ? Math.sin(t * 9) * 0.3 : 0;
    const expr: Expr = f < GATE + 30 ? "kaget" : sweet ? "senyum" : f > STAND ? "licik" : "netral";
    return { vis: true, pos: ENDANG_AT, pose: { ...idlePose(t, 3), turn, armR: { swing: -0.8, raise: 0.1, bend: 0.9 }, armL: sweet ? { swing: 0.4, raise: 1.7 + wave, bend: 0.8 } : { swing: 0.1, raise: 0.2, bend: 0.3 }, headTilt: sweet ? 0.14 : 0 }, expr, talk };
  }
  if (f >= S("k04") - 4) {
    // pointing the centong at Apri
    return { vis: true, pos: ENDANG_AT, pose: { turn: -1.3, leanFwd: 0.14, armR: { swing: 1.3, raise: 0.25, bend: 0.15 }, armL: { swing: 0.2, raise: 0.6, bend: 1.7 }, headTurn: 0.25 }, expr: "kesal", talk };
  }
  const sh = f < ENDANG_IN + 30 ? Math.sin(t * 30) * 0.02 : 0;
  return { vis: true, pos: ENDANG_AT, pose: { ...idlePose(t, 3), turn: -1.3, lean: sh, armR: { swing: 0.3, raise: 2.0 + Math.sin(t * 8) * 0.12, bend: 0.5 }, armL: { swing: 0.2, raise: 0.6, bend: 1.7 }, leanFwd: 0.08, headTurn: 0.3 }, expr: "kesal", talk, pop };
}

function dina(f: number): State {
  const t = f / 30;
  const talk = talking("dina", f);
  if (f < GATE || f >= END_CARD) return { vis: false, pos: DINA_IN, pose: {}, expr: "senyum", talk: false };
  if (f < DINA_STOP) {
    // slow-motion entrance
    const k = seg(f, GATE, DINA_STOP);
    return { vis: true, pos: lerp3(DINA_IN, DINA_AT, ease(k) * 0.4 + k * 0.6), pose: { ...walkPose((f - GATE) / 44, 0.6), turn: -1.35, headTurn: 0.15, headTilt: 0.08, hair: 0.35 + Math.sin(t * 3) * 0.12 }, expr: "senyum", talk: false };
  }
  if (f >= REZA_GATE) {
    const k = ease(seg(f, REZA_GATE + 6, REZA_GATE + 22));
    const expr: Expr = f < DINA_SMILE ? "kaget" : f < DINA_SMILE + 22 ? "ketawa" : "senyum";
    const hop = f >= DINA_SMILE && f < DINA_SMILE + 10 ? Math.sin(seg(f, DINA_SMILE, DINA_SMILE + 10) * Math.PI) * 0.06 : 0;
    const happy = f >= DINA_SMILE;
    return { vis: true, pos: DINA_HELP, pose: { ...idlePose(t, 5), bob: hop, turn: lerp(-1.25, 0.45, k), headTurn: 0.3 * k, leanFwd: 0.24 * (1 - k), headTilt: 0.12,
      armL: happy ? { swing: 0.7, raise: 0.1, bend: 1.9 } : { swing: 0.1, raise: 0.2, bend: 0.4 },
      armR: happy ? { swing: 0.7, raise: 0.1, bend: 1.9 } : { swing: 0.1 + (1 - k) * 1.1, raise: 0.1, bend: 0.3 },
      hair: 0.25 + Math.sin(t * 3) * 0.12 }, expr, talk: false };
  }
  if (f >= LAND) {
    // steps to Apri's head, bends down, offers a hand
    const k = ease(seg(f, LAND + 4, S("k09") - 4));
    const bend = ease(seg(f, S("k09") - 10, S("k09") + 4));
    const pos = lerp3(DINA_AT, DINA_HELP, k);
    const walking = k > 0 && k < 1;
    const base: Pose = walking ? walkPose((f - LAND) / 16, 0.6) : idlePose(t, 5);
    const expr: Expr = f < S("k09") + 20 ? "kaget" : f < E("k10") - 12 ? "senyum" : f < S("k12") ? "kaget" : "kaget";
    return { vis: true, pos, pose: { ...base, turn: lerp(-0.9, -1.25, k), leanFwd: bend * 0.24, headNod: -0.15 * bend, headTilt: 0.1, armR: { swing: 0.1 + bend * 1.1, raise: 0.1, bend: 0.3 }, armL: { swing: 0.1, raise: 0.2, bend: 0.4 }, hair: Math.sin(t * 2) * 0.08 }, expr, talk };
  }
  // standing just inside the gate: polite clasped hands, turns to whoever matters
  const turn = f < STAND ? -1.0 : lerp(-1.0, -1.45, ease(seg(f, STAND, STAND + 30)));
  const expr: Expr = f >= KICK - 4 ? "kaget" : "senyum";
  return { vis: true, pos: DINA_AT, pose: { ...idlePose(t, 5), turn, armL: { swing: 0.5, raise: -0.3, bend: 1.2 }, armR: { swing: 0.5, raise: -0.3, bend: 1.2 }, headTilt: 0.1, hair: Math.sin(t * 2) * 0.1 }, expr, talk };
}

function isti(f: number): State {
  const t = f / 30;
  if (f >= REZA_GATE) return { vis: f < END_CARD, pos: ISTI_AT, pose: { ...idlePose(t, 1), turn: 1.05, armR: { swing: 1.35, raise: 0.25, bend: 1.0 } }, expr: f < REZA_GATE + 20 ? "kaget" : "ketawa", talk: false };
  const live = f >= GATE + 30;
  const expr: Expr = f >= S("k05") - 4 && f < E("k05") + 10 ? "ketawa" : live ? "licik" : "netral";
  return { vis: f < END_CARD, pos: ISTI_AT, pose: { ...idlePose(t, 1), turn: live ? 0.75 : 0.4, armR: live ? { swing: 1.35, raise: 0.1, bend: 1.1 } : { swing: 0.6, bend: 1.5 } }, expr, talk: talking("isti", f) };
}

function adit(f: number): State {
  const t = f / 30;
  const talk = talking("adit", f);
  if (f < S("k02") - 6) return { vis: true, pos: [-1.05, 0, 3.0], pose: { ...idlePose(t), turn: -0.1, armR: { swing: 0.6, raise: 0.3, bend: 1.9 }, headTilt: 0.12 + Math.sin(t * 3) * 0.03 }, expr: f < 120 ? "licik" : "ketawa", talk };
  if (f >= REZA_GATE && f < END_CARD) return { vis: f < DRAIN, pos: [1.0, 0, 3.4], pose: { ...idlePose(t), turn: 0.7, armR: { swing: 0.2, raise: 0.3, bend: 1.9 }, armL: { swing: 0.2, raise: 0.3, bend: 1.9 } }, expr: "kaget", talk: false };
  if (f >= ADIT_POP && f < END_CARD) {
    const pop = seg(f, ADIT_POP, ADIT_POP + 7);
    return { vis: true, pos: [1.0, 0, 3.4], pose: { ...idlePose(t), turn: -0.2, armR: { swing: 0.3, raise: 1.3, bend: 0.6 }, armL: { swing: 0.6, bend: 1.9 }, bob: Math.abs(Math.sin(t * 6)) * 0.05 }, expr: f < S("k11") + 20 ? "ketawa" : "licik", talk, pop };
  }
  if (f >= END_CARD) return { vis: true, pos: [-1.0, 0, 1.5], pose: { ...idlePose(t), turn: -0.25, armL: { swing: 0.3, raise: 0.4, bend: 1.9 }, armR: { swing: 0.6, raise: 0.2, bend: 1.8 }, headTilt: 0.12 }, expr: "licik", talk };
  return { vis: false, pos: [0, 0, 0], pose: {}, expr: "netral", talk: false };
}

function reza(f: number): State {
  const t = f / 30;
  const talk = talking("reza", f);
  if (f < REZA_GATE || f >= END_CARD) return { vis: false, pos: REZA_IN, pose: {}, expr: "senyum", talk: false };
  const tray = { swing: 0.4, raise: 0.0, bend: 1.4 };
  const hair = 0.3 + Math.sin(t * 3) * 0.12;
  if (f < REZA_STOP) {
    // slow-motion entrance, exactly like Dina's
    const k = seg(f, REZA_GATE, REZA_STOP);
    return { vis: true, pos: lerp3(REZA_IN, REZA_AT, ease(k) * 0.4 + k * 0.6), pose: { ...walkPose((f - REZA_GATE) / 44, 0.6), turn: -1.35, armR: tray, headTilt: 0.06, hair }, expr: "senyum", talk: false };
  }
  // "Din!": waves with the free hand
  const wave = seg(f, S("k13") - 4, S("k13") + 4) * (1 - seg(f, S("k13") + 26, S("k13") + 34));
  return { vis: true, pos: REZA_AT, pose: { ...idlePose(t, 6), turn: -1.1, armR: tray, armL: { swing: 0.3, raise: 0.3 + wave * (2.2 + Math.sin(t * 14) * 0.2), bend: 0.3 + wave * 0.2 }, headTilt: 0.1, hair }, expr: "senyum", talk };
}

const DIRECT: Record<Who, (f: number) => State> = { apri, endang, dina, isti, adit, reza };

// ---------- shots ----------
type Cam = { pos: V3; look: V3; fov: number };
type Shot = { from: number; a: Cam; b?: Cam; glow?: number };
const SHOTS: Shot[] = [
  { from: 0, a: { pos: [-1.5, 1.3, 7.2], look: [-1.75, 1.15, 0.6], fov: 38 }, b: { pos: [-1.45, 1.28, 6.3], look: [-1.7, 1.15, 0.6], fov: 38 } },
  { from: ENDANG_IN, a: { pos: [0.0, 3.1, 12.5], look: [-1.3, 1.45, 0], fov: 42 }, b: { pos: [-0.2, 2.9, 11.6], look: [-1.3, 1.45, 0], fov: 42 } },
  { from: S("k03") - 4, a: { pos: [-1.0, 1.7, 5.6], look: [-1.6, 1.2, 0.6], fov: 38 }, b: { pos: [-1.1, 1.65, 5.0], look: [-1.7, 1.2, 0.6], fov: 38 } },
  { from: S("k04") - 4, a: { pos: [-3.1, 1.9, 5.0], look: [-0.6, 1.55, 0.0], fov: 36 }, b: { pos: [-2.9, 1.85, 4.5], look: [-0.6, 1.6, 0.0], fov: 36 } },
  { from: GATE, a: { pos: [1.0, 1.45, 8.2], look: [5.4, 1.45, 2.5], fov: 36 }, b: { pos: [1.4, 1.45, 7.4], look: [4.9, 1.45, 2.4], fov: 34 }, glow: 1 },
  { from: GATE + 62, a: { pos: [-1.2, 1.9, 4.6], look: [-2.15, 1.5, 0.3], fov: 32 }, b: { pos: [-1.3, 1.85, 4.0], look: [-2.15, 1.5, 0.3], fov: 32 }, glow: 1 },
  { from: S("k05") - 4, a: { pos: [-3.8, 1.7, 2.9], look: [-4.45, 1.2, -2.4], fov: 36 }, b: { pos: [-3.85, 1.65, 2.3], look: [-4.45, 1.2, -2.4], fov: 36 }, glow: 0.25 },
  { from: S("k06") - 4, a: { pos: [1.6, 1.6, 5.8], look: [4.4, 1.45, 2.2], fov: 32 }, b: { pos: [1.9, 1.55, 5.2], look: [4.4, 1.45, 2.2], fov: 32 }, glow: 0.7 },
  { from: S("k07") - 4, a: { pos: [1.5, 1.9, 4.6], look: [-0.55, 1.5, 0.0], fov: 34 } },
  { from: STAND - 4, a: { pos: [0.4, 2.3, 10.8], look: [-0.4, 1.3, 1.2], fov: 46 }, b: { pos: [0.6, 2.1, 9.8], look: [-0.2, 1.3, 1.2], fov: 46 }, glow: 0.8 },
  { from: KICK - 10, a: { pos: [1.7, 1.9, 9.8], look: [1.7, 1.2, 1.6], fov: 46 }, glow: 0 },
  { from: S("k09") - 8, a: { pos: [2.3, 2.6, 5.6], look: [3.4, 0.9, 1.6], fov: 38 } },
  { from: S("k10") - 4, a: { pos: [2.5, 5.4, 6.9], look: [2.6, 0.7, 1.5], fov: 40 }, b: { pos: [2.5, 5.0, 6.2], look: [2.6, 0.7, 1.5], fov: 38 } },
  { from: ADIT_POP, a: { pos: [1.2, 1.25, 7.2], look: [1.5, 1.0, 2.4], fov: 36 } },
  { from: S("k12") - 6, a: { pos: [0.9, 3.0, 11.2], look: [1.0, 1.2, 1.0], fov: 44 } },
  { from: REZA_GATE, a: { pos: [1.0, 1.5, 8.4], look: [6.4, 1.5, 2.5], fov: 36 }, b: { pos: [1.4, 1.5, 7.6], look: [6.4, 1.5, 2.4], fov: 34 }, glow: 1 },
  { from: S("k13") - 4, a: { pos: [3.3, 1.9, 6.6], look: [7.0, 1.5, 2.2], fov: 34 }, b: { pos: [3.55, 1.9, 6.2], look: [7.0, 1.5, 2.2], fov: 34 }, glow: 0.8 },
  { from: DINA_SMILE, a: { pos: [5.8, 1.8, 5.6], look: [4.25, 1.4, 1.15], fov: 30 }, b: { pos: [5.7, 1.78, 5.2], look: [4.25, 1.4, 1.15], fov: 30 }, glow: 0.9 },
  { from: DRAIN, a: { pos: [2.6, 3.6, 4.7], look: [2.45, 0.55, 1.7], fov: 34 }, b: { pos: [2.55, 3.2, 4.2], look: [2.45, 0.55, 1.7], fov: 34 } },
  { from: END_CARD, a: { pos: [2.55, 3.2, 4.2], look: [2.45, 0.55, 1.7], fov: 34 } },
];
const shotAt = (f: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && f >= SHOTS[i + 1].from) i++;
  const s = SHOTS[i];
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].from : KOS_EP1_FRAMES;
  return { s, k: seg(f, s.from, end) };
};
// camera shake moments: [frame, strength]
const KICKS: [number, number][] = [[ENDANG_IN, 0.6], [S("k02") + 4, 0.35], [KICK, 0.5], [LAND, 0.9], [S("k12"), 0.7], [ADIT_POP, 0.25]];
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
  { at: 24, name: "ADIT", sub: "bocil, mulut ember", color: "#e94b4b" },
  { at: ENDANG_IN + 22, name: "APRI", sub: "mahasiswa rantau, saldo Rp20.000", color: "#f08a3c" },
  { at: S("k03") + 40, name: "BU ENDANG", sub: "ibu kos, centong selalu siap", color: "#7a4fa3" },
  { at: GATE + 26, name: "DINA", sub: "penghuni baru ✨", color: "#e57aa0" },
  { at: S("k05") + 6, name: "ISTI", sub: "apa-apa dijadikan konten", color: "#3f9d7a" },
  { at: REZA_GATE + 26, name: "REZA", sub: "???", color: "#4f8fd6" },
];

// ---------- 3D scene ----------
const CamRig: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const { s, k } = shotAt(f);
  const b = s.b ?? s.a;
  const e = ease(k);
  const pos = lerp3(s.a.pos, b.pos, e), look = lerp3(s.a.look, b.look, e);
  const [sx, sy] = shake(f);
  const c = camera as THREE.PerspectiveCamera;
  c.position.set(pos[0] + sx, pos[1] + sy, pos[2]);
  c.fov = lerp(s.a.fov, b.fov, e);
  c.updateProjectionMatrix();
  c.lookAt(look[0] + sx * 0.5, look[1] + sy * 0.5, look[2]);
  return null;
};

const SPEC: Record<Who, typeof APRI> = { apri: APRI, endang: BU_ENDANG, dina: DINA, isti: ISTI, adit: ADIT, reza: REZA };

const Scene: React.FC<{ f: number; glow: number }> = ({ f, glow }) => {
  const set = useMemo(() => buildKos(), []);
  const cast = useMemo(() => Object.fromEntries((Object.keys(SPEC) as Who[]).map((k) => [k, new Warga(SPEC[k])])) as Record<Who, Warga>, []);
  const drops = useMemo(() => set.splash.children.slice(0, -1).map((c) => c.position.clone()), [set]);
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
    if (st.quat) w.root.quaternion.copy(st.quat);
    const base = SPEC[k].scale ?? 1;
    const p = st.pop ?? 1;
    w.root.scale.setScalar(base * (p < 1 ? 0.5 + 0.5 * p + Math.sin(p * Math.PI) * 0.25 : 1));
    w.setFace(st.expr, st.talk, st.expr === "terpesona" || st.expr === "ketawa" ? 0 : blinkAt(f, i));
    if (st.tea !== undefined) w.setTea(st.tea);
  });

  // ember: kicked forward, tumbles, lands tipped; splash + puddle
  const ek = seg(f, KICK, KICK + 16);
  const ep = lerp3(EMBER_AT, EMBER_LAND, ek);
  set.ember.position.set(ep[0], ek > 0 && ek < 1 ? Math.sin(Math.PI * ek) * 0.9 : ek >= 1 ? 0.25 : 0, ep[2]);
  // tumbles one and a bit turns, settles on its side
  set.ember.rotation.set(0, 0, ek >= 1 ? -1.25 : -ek * (Math.PI * 2 + 1.25));
  const sp = f - (KICK + 14);
  set.splash.visible = sp >= 0 && f < END_CARD;
  if (set.splash.visible) {
    set.splash.position.set(EMBER_LAND[0] - 0.4, 0, EMBER_LAND[2] + 0.5);
    const tau = sp / 30;
    set.splash.children.forEach((c, i, all) => {
      if (i === all.length - 1) { c.scale.setScalar(Math.min(1, tau * 3) * 1.25); return; }
      const d0 = drops[i];
      const up = 1.6 + (i % 5) * 0.35;
      const y = d0.y * 0.3 + up * tau - 4.9 * tau * tau;
      c.visible = tau < 0.75 && y > 0;
      c.position.set(d0.x * (1 + tau * 3), Math.max(0, y), d0.z * (1 + tau * 3));
    });
  }
  // gate swings open for Dina
  const g = ease(seg(f, GATE - 4, GATE + 14));
  set.gateL.rotation.y = g * 1.2; // both leaves swing outwards so they never hide Dina
  set.gateR.rotation.y = -g * 1.2;

  return (
    <>
      <CamRig f={f} />
      <hemisphereLight args={[glow > 0.5 ? "#fff0f5" : "#fff6ea", "#c9b0d6", 1.2 + glow * 0.05]} />
      <primitive object={sun} />
      <directionalLight args={[glow > 0.3 ? "#ffa8d6" : "#bcd4ff", 1.0 + glow * 0.5]} position={[-6, 5, -8]} />
      <primitive object={set.root} dispose={null} />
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
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 55% 45%, rgba(255,255,255,0) 45%, rgba(255,150,200,${0.34 * g}) 100%)` }} />
      {SPARKS.map(([x, y, s], i) => {
        const tw = 0.5 + 0.5 * Math.sin(f * 0.18 + i * 1.7);
        return <Spark key={i} x={x + Math.sin(f * 0.02 + i) * 10} y={y - ((f * 0.6 + i * 40) % 60)} s={s * (0.7 + tw * 0.5)} o={g * (0.35 + tw * 0.6)} />;
      })}
    </>
  );
};

const Hearts: React.FC<{ f: number }> = ({ f }) => {
  const k = f - (GATE + 62);
  if (k < 0 || f >= S("k05") - 4) return null;
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => {
        const p = ((k + i * 9) % 45) / 45;
        return <div key={i} style={{ position: "absolute", left: 300 + i * 110 + Math.sin(p * 6 + i) * 30, top: 820 - p * 520, fontSize: 70 - i * 6, opacity: 1 - p, transform: `scale(${0.6 + p * 0.6})` }}>💗</div>;
      })}
    </>
  );
};

const NameCard: React.FC<{ f: number }> = ({ f }) => {
  const c = NAME_CARDS.find((n) => f >= n.at && f < n.at + 50);
  if (!c) return null;
  const k = f - c.at;
  const inS = interpolate(k, [0, 6, 9], [0, 1.12, 1], { extrapolateRight: "clamp" });
  const out = interpolate(k, [42, 50], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 210, left: 60, transform: `scale(${inS}) rotate(-3deg)`, transformOrigin: "left center", opacity: out, fontFamily }}>
      <div style={{ display: "inline-block", background: c.color, color: "#fff", fontWeight: 700, fontSize: 64, padding: "6px 26px", borderRadius: 18, boxShadow: "0 8px 0 rgba(0,0,0,0.18)" }}>{c.name}</div>
      <div style={{ marginTop: 10, display: "inline-block", background: "#fff", color: "#3a2333", fontWeight: 600, fontSize: 36, padding: "6px 20px", borderRadius: 14, boxShadow: "0 6px 0 rgba(0,0,0,0.12)" }}>{c.sub}</div>
    </div>
  );
};

const NAMES: Record<Who, string> = { apri: "APRI", endang: "BU ENDANG", dina: "DINA", isti: "ISTI", adit: "ADIT", reza: "REZA" };
const Subtitle: React.FC<{ f: number }> = ({ f }) => {
  const l = voice.lines.find((x) => f >= x.start - 2 && f <= x.end + 8);
  if (!l || f >= END_CARD + 6) return null;
  return (
    <div style={{ position: "absolute", bottom: 360, left: 50, right: 50, textAlign: "center", fontFamily }}>
      <div style={{ display: "inline-block", fontWeight: 700, fontSize: 34, color: "#3a2333", background: "#ffd85c", padding: "4px 18px", borderRadius: 12, marginBottom: 12 }}>{NAMES[l.who as Who]}</div>
      <div style={{ fontWeight: 700, fontSize: 60, lineHeight: 1.18 }}>
        {l.words.map((w, i) => {
          const on = f >= w.f;
          return (
            <span key={i} style={{ color: on ? (f <= w.e ? "#ffe066" : "#fff") : "rgba(255,255,255,0.55)", WebkitTextStroke: "10px #3a2333", paintOrder: "stroke fill", marginRight: 14, display: "inline-block" }}>{w.w}</span>
          );
        })}
      </div>
    </div>
  );
};

const EndCard: React.FC<{ f: number }> = ({ f }) => {
  const k = f - END_CARD;
  if (k < 0) return null;
  // title lands on the last (long) sting hit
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
  [ENDANG_IN - 2, "poof", 0.7], [GATE - 8, "creak", 0.55], [GATE, "chime", 0.55], [GATE, "whoosh", 0.4],
  [S("k06") - 6, "chime", 0.35], [STAND - 4, "chime", 0.3], [KICK, "kick", 0.9], [KICK, "scratch", 0.7],
  [KICK + 14, "splash", 0.8], [LAND, "thud", 0.9], [ADIT_POP, "poof", 0.5],
  [REZA_GATE, "chime", 0.55], [REZA_GATE, "whoosh", 0.4], [S("k13") - 6, "chime", 0.3], [DRAIN + 2, "srooot", 0.85], [END_CARD, "sting", 0.75],
  ...NAME_CARDS.map((n) => [n.at, "pop", 0.45] as [number, string, number]),
];

export const KosEp1: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { s } = shotAt(f);
  // glow is per shot: it hard-cuts at the kick (record scratch) and when the tea drains (music stops)
  const glow = s.glow ?? 0;
  return (
    <AbsoluteFill style={{ background: "#bfe3ff" }}>
      <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 38, near: 0.1, far: 200 }}
        onCreated={({ scene }) => { scene.background = new THREE.Color("#bfe3ff"); scene.fog = new THREE.Fog("#d9eeff", 22, 45); }}>
        <Scene f={f} glow={glow} />
      </ThreeCanvas>
      <Glow f={f} g={glow} />
      <Hearts f={f} />
      <div style={{ display: f >= END_CARD ? "none" : "block", position: "absolute", top: 70, left: 50, fontFamily, fontWeight: 700, fontSize: 36, color: "#fff", background: "rgba(47,122,100,0.92)", padding: "10px 24px", borderRadius: 18 }}>
        Kos Bu Endang · Bagian 1
      </div>
      <NameCard f={f} />
      <Subtitle f={f} />
      <EndCard f={f} />

      {voice.lines.map((l) => (
        <Sequence key={l.id} from={l.start} durationInFrames={l.end - l.start + 20}>
          <Audio src={staticFile(l.file)} volume={1} />
        </Sequence>
      ))}
      {SFX.map(([at, name, vol], i) => (
        <Sequence key={i} from={Math.max(0, at)} durationInFrames={90}>
          <Audio src={sfx(name)} volume={vol} />
        </Sequence>
      ))}
      <Sequence from={0} durationInFrames={GATE}>
        <Audio src={sfx("bgm")} volume={(fr) => 0.14 * interpolate(fr, [GATE - 14, GATE], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      </Sequence>
      <Sequence from={GATE} durationInFrames={KICK - GATE}>
        <Audio src={sfx("love")} volume={(fr) => 0.3 * interpolate(fr, [0, 10], [0, 1], { extrapolateRight: "clamp" })} />
      </Sequence>
      <Sequence from={LAND + 10} durationInFrames={REZA_GATE - LAND - 10}>
        <Audio src={sfx("bgm")} startFrom={Math.round(GATE)} volume={(fr) => 0.14 * interpolate(fr, [0, 20, REZA_GATE - LAND - 22, REZA_GATE - LAND - 10], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      </Sequence>
      {/* Mode Glowing again for Reza; the music stops dead when Apri's tea drains */}
      <Sequence from={REZA_GATE} durationInFrames={DRAIN - REZA_GATE}>
        <Audio src={sfx("love")} volume={(fr) => 0.3 * interpolate(fr, [0, 10], [0, 1], { extrapolateRight: "clamp" })} />
      </Sequence>
    </AbsoluteFill>
  );
};
