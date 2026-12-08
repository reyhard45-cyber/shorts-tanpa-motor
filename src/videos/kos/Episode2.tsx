// "Kos Bu Endang" Bagian 2: "Siapa Dia?" (naskah di KOS-BU-ENDANG-S1.md). 1080x1920, 30 fps.
// Timing comes from voice_ep2.json (tools/voice_kos_ep2.py). Blocking is global: each actor's state is a function
// of the frame, shots only choose the camera. Same engine as EpisodeV3.tsx (auto-dodge cameras, name cards, tea meter).
// New here: Isti's live stream (2D overlay on top of the 3D feed: the 3D camera is her phone), the photo post of
// Reza and Dina (the 3D canvas shows a posed "photo" far outside the set, the overlay is the phone UI around it),
// and the wallet close-up (2D).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { DINA, ADIT, APRI, REZA, ISTI } from "../warga/cast";
import { Expr } from "../warga/face";
import { ArmPose, Pose, Warga, blinkAt, idlePose, walkPose, mesh, sphere, toon } from "../warga/rig";
import { buildKos } from "./set";
import { buildBoard } from "./EpisodeV3";
import voice from "./voice_ep2.json";

const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });

export const KOS_EP2_FRAMES = voice.total;

type V3 = [number, number, number];
type Who = "apri" | "isti" | "dina" | "adit" | "reza";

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

const talking = (who: Who, f: number) => {
  for (const l of voice.lines) {
    if (l.who !== who || f < l.start - 1 || f > l.end + 1) continue;
    for (const w of l.words) if (f >= w.f && f <= w.e) return (f - w.f) % 6 < 4;
  }
  return false;
};

// ---------- key frames ----------
const WHIP = S("c02") - 8;               // the live camera whips from Isti's face to Apri
const LIVE1_END = S("c03") - 6;          // back to the normal camera
const POP = S("c04") - 10;               // Adit pops up behind the bench
const SHOVE = S("c06") - 6;              // Isti shoves the phone at Apri
const PHOTO_IN = S("c07") - 8;           // Apri's phone: the photo of Reza and Dina
const PHOTO_OUT = E("c08a") + 4;
const STAND = S("c09") - 12;             // Apri gets up
const WALLET_IN = S("c10a") - 14;        // close-up of the wallet
const WALLET_OUT = S("c10b") - 5;
const DOOR = E("c10b") + 8;              // Dina's door opens
const DINA_STOP = DOOR + 70;
const SELFIE2 = S("c13") - 5;
const SELFIE2_END = E("c13") + 5;
const REZA_WORD = W("c14", "Reza");
const DRAIN = E("c14") + 6;              // music stops, the tea drains
const SELFIE3 = S("c15") - 18;
const END_CARD = E("c15") + 12;

// ---------- positions ----------
const APRI_SEAT: V3 = [-1.65, 0, 0.3];     // on the bench
const APRI_STAND: V3 = [-1.65, 0, 1.2];
const ADIT_AT: V3 = [-2.8, 0, -0.5];       // behind the bench
const ISTI_SELFIE: V3 = [-0.2, 0, 2.7];    // in front of everyone, talking to her phone
const ISTI_AT: V3 = [0.35, 0, 0.55];       // beside the bench, filming Apri
const DINA_DOOR: V3 = [1.55, 0, -3.75];    // room 3, next to Apri's
const DINA_AT: V3 = [2.2, 0, 0.9];
const PHOTO: V3 = [40, 0, 40];             // the "photo" of Reza and Dina is staged far outside the set

type State = { vis: boolean; pos: V3; pose: Pose; expr: Expr; talk: boolean; tea?: number };
const HIDDEN: State = { vis: false, pos: [0, -9, 0], pose: {}, expr: "netral", talk: false };
const inPhoto = (f: number) => f >= PHOTO_IN && f < PHOTO_OUT;

// ---------- directors ----------
function apri(f: number): State {
  const t = f / 30;
  const talk = talking("apri", f);
  if (f >= END_CARD || inPhoto(f)) return HIDDEN;
  const cup: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.4 };
  let tea = 0.03 + 0.47 * ease(seg(f, W("c09", "ajak") - 4, W("c09", "ajak") + 22)) + 0.5 * ease(seg(f, S("c12") + 10, S("c12") + 34));
  if (f >= DRAIN) tea = 1 - 0.98 * seg(f, DRAIN + 4, DRAIN + 30);
  if (f < STAND) {
    // slumped on the bench with an empty cup
    const perk = Math.max(ease(seg(f, S("c03") - 8, S("c03") + 4)) * (1 - ease(seg(f, E("c03") + 6, E("c03") + 18))), ease(seg(f, POP + 2, POP + 8)));
    const jolt = f >= POP && f < POP + 10 ? Math.sin(seg(f, POP, POP + 10) * Math.PI) * 0.05 : 0;
    const glare = pulse(f, S("c05") - 6, E("c05") + 4);
    const back = pulse(f, SHOVE, E("c06") + 8, 7);       // leans away from the phone in his face
    const puzzled = pulse(f, S("c08b") - 6, E("c08b") + 6);
    let expr: Expr = "sedih";
    if (f >= S("c03") - 8 && f < E("c03") + 8) expr = "malas";
    if (f >= POP + 3) expr = "panik";
    if (f >= S("c05") - 6) expr = "kesal";
    if (f >= SHOVE) expr = "kaget";
    if (f >= E("c06") + 10) expr = "sedih";
    if (f >= S("c08b") - 6) expr = "netral";
    if (f >= E("c08b") + 8) expr = "sedih";
    return { vis: true, pos: APRI_SEAT, pose: { ...idlePose(t), bob: -0.05 + jolt, legL: 1.45, legR: 1.45, turn: 0.2 + 0.25 * perk, leanFwd: 0.24 * (1 - perk) - 0.2 * back,
      headNod: 0.26 * (1 - perk), headTurn: -1.0 * glare + 0.3 * back, headTilt: 0.16 * puzzled, armR: cup, armL: { swing: 0.35, raise: 0.08, bend: 0.7 } }, expr, talk, tea };
  }
  // on his feet: "Aku nggak boleh kalah"
  const k = ease(seg(f, STAND, STAND + 12));
  const tDina = face(APRI_STAND, DINA_AT);
  const toDina = ease(seg(f, DOOR + 14, DOOR + 26));
  const fist = pulse(f, W("c09", "nggak") - 2, E("c09") + 6);
  const shrug = pulse(f, S("c10b") - 2, E("c10b") + 4);
  const fidget = f >= S("c11") && f < S("c12") ? Math.sin(t * 11) * 0.05 : 0;
  const deflate = f >= DRAIN ? seg(f, DRAIN + 4, DRAIN + 30) : 0;
  let expr: Expr = f < S("c09") + 18 ? "kesal" : "senyum";
  if (f >= S("c10b") - 4) expr = f < W("c10b", "Nasi") - 3 ? "panik" : "senyum";
  if (f >= DOOR + 8) expr = "kaget";
  if (f >= S("c11") - 2) expr = "panik";
  if (f >= S("c12") + 6) expr = "terpesona";
  if (f >= REZA_WORD + 4) expr = "kaget";
  if (f >= DRAIN) expr = "sedih";
  const hop = f >= S("c12") + 6 && f < S("c12") + 16 ? Math.sin(seg(f, S("c12") + 6, S("c12") + 16) * Math.PI) * 0.07 : 0;
  return { vis: true, pos: lerp3(APRI_SEAT, APRI_STAND, k), pose: { ...idlePose(t), bob: -0.05 * (1 - k) + hop, legL: 1.45 * (1 - k), legR: 1.45 * (1 - k),
    turn: lerpA(0.3, tDina, toDina), headTurn: -0.5 * toDina, lean: fidget, headTilt: 0.08 - deflate * 0.2, headNod: deflate * 0.16, squash: deflate * 0.04,
    armR: cup, armL: { swing: 0.3 + 0.5 * fist + 0.5 * shrug, raise: 0.15 + 1.9 * fist + 0.5 * shrug - deflate * 0.1, bend: 0.5 + 1.3 * fist + 0.3 * shrug } }, expr, talk, tea };
}

function adit(f: number): State {
  const t = f / 30;
  const talk = talking("adit", f);
  if (f < POP || f >= STAND - 4 || inPhoto(f)) return HIDDEN;
  // pops up from behind the bench, munching; ducks again before Apri gets up
  const up = ease(seg(f, POP, POP + 7)) * (1 - ease(seg(f, STAND - 14, STAND - 4)));
  const over = f < POP + 14 ? Math.sin(seg(f, POP + 5, POP + 14) * Math.PI) * 0.08 : 0;
  const munch = Math.max(0, Math.sin(t * 7)) * (talk ? 0.2 : 1);
  const expr: Expr = f < S("c04") - 2 ? "senyum" : f < E("c04") + 2 ? "licik" : f < E("c05") + 14 ? "ketawa" : "licik";
  return { vis: true, pos: [ADIT_AT[0], -1.25 * (1 - up) + over, ADIT_AT[2]], pose: { ...idlePose(t, 4), turn: 0.35, headTilt: 0.12,
    armL: { swing: 0.9 + munch * 0.5, raise: 0.25, bend: 1.5 + munch * 0.7 }, armR: { swing: 0.4, raise: 0.2, bend: 0.9 } }, expr, talk };
}

function isti(f: number): State {
  const t = f / 30;
  const talk = talking("isti", f);
  if (f >= END_CARD || inPhoto(f)) return HIDDEN;
  const selfieArm: ArmPose = { swing: 1.35, raise: 0.2, bend: 0.15 };
  const liveBob = Math.sin(t * 5.5) * 0.012;
  if (f < WHIP) {
    // hook: selfie view, straight into her own phone
    const hush = pulse(f, W("c01", "Siapa") - 5, W("c01", "Kita") - 4, 6);
    const go = pulse(f, W("c01", "Kita") - 2, WHIP, 5);
    const wave = Math.sin(t * 9) * 0.25;
    return { vis: true, pos: ISTI_SELFIE, pose: { ...idlePose(t, 2), turn: 0.08, bob: liveBob + go * 0.03, leanFwd: 0.06 + 0.2 * hush, headTilt: Math.sin(t * 2.6) * 0.07 + 0.1 * hush,
      armR: selfieArm, armL: { swing: 0.5 + 0.5 * go, raise: 0.9 + wave * (1 - hush) + 1.1 * go - 0.5 * hush, bend: 1.1 - 0.7 * go + 0.8 * hush } },
      expr: hush > 0.5 ? "licik" : "ketawa", talk };
  }
  if (f < LIVE1_END) return HIDDEN; // she is behind the camera: the feed is her rear camera
  const tApri = -1.05, tDina = 1.25;
  const phone: ArmPose = { swing: 1.2, raise: 0.1, bend: 0.3 };
  if (f < S("c12") - 10) {
    // beside the bench, filming Apri
    const shove = pulse(f, SHOVE, E("c06") + 8, 7);
    const serious = pulse(f, PHOTO_OUT - 4, E("c08c") + 6);
    const doubt = pulse(f, WALLET_OUT - 20, E("c10b") + 4);
    let expr: Expr = "senyum";
    if (f >= SHOVE) expr = "ketawa";
    if (f >= E("c06") + 10) expr = "netral";
    if (f >= S("c08c") - 4) expr = "malas";
    if (f >= E("c08c") + 10) expr = "senyum";
    if (f >= S("c10a") - 16 && f < E("c10b") + 6) expr = "licik";
    if (f >= DOOR + 10) expr = "kaget";
    const p = lerp3(ISTI_AT, [ISTI_AT[0] - 0.4, 0, ISTI_AT[2] - 0.05], shove);
    return { vis: true, pos: p, pose: { ...idlePose(t, 2), turn: tApri, leanFwd: 0.05 + 0.2 * shove, headTurn: 0.45 - 0.15 * shove, headTilt: 0.14 * doubt - 0.06 * serious,
      armR: { swing: phone.swing! + 0.15 * shove - 0.5 * serious, raise: phone.raise, bend: phone.bend! - 0.2 * shove + 0.8 * serious }, armL: { swing: 0.3 + 0.4 * doubt, raise: 0.1 + 0.3 * doubt, bend: 0.5 + 1.2 * doubt } }, expr, talk };
  }
  // swings the phone to Dina, steps out in front for a selfie, then keeps filming from there
  const step = ease(seg(f, S("c12") + 14, SELFIE2 - 2));
  const pos = lerp3(ISTI_AT, ISTI_SELFIE, step);
  const walking = step > 0 && step < 1;
  const selfie = (f >= SELFIE2 - 4 && f < SELFIE2_END) || f >= SELFIE3 - 6;
  const tD = face(pos, DINA_AT), tA = face(pos, APRI_STAND);
  let turn = lerpA(tApri, tDina, ease(seg(f, S("c12") - 10, S("c12") - 2)));
  if (walking) turn = face(ISTI_AT, ISTI_SELFIE);
  if (f >= SELFIE2 - 4) turn = 0.05;
  if (f >= SELFIE2_END) turn = lerpA(0.05, tD, ease(seg(f, SELFIE2_END, SELFIE2_END + 8)));
  if (f >= DRAIN - 4) turn = lerpA(tD, tA, ease(seg(f, DRAIN - 4, DRAIN + 8)));
  if (f >= SELFIE3 - 6) turn = lerpA(tA, 0.05, ease(seg(f, SELFIE3 - 6, SELFIE3 + 2)));
  const hop = f >= SELFIE2 && f < SELFIE2_END ? Math.abs(Math.sin((f - SELFIE2) / 7 * Math.PI)) * 0.05 : 0;
  const hush = f >= SELFIE3 ? ease(seg(f, SELFIE3, SELFIE3 + 8)) : 0;
  let expr: Expr = "ketawa";
  if (f >= SELFIE2_END) expr = "senyum";
  if (f >= REZA_WORD + 4) expr = "kaget";
  if (f >= SELFIE3 + 2) expr = "panik";
  const base = walking ? walkPose((f - S("c12")) / 14) : idlePose(t, 2);
  return { vis: true, pos, pose: { ...base, turn, bob: (walking ? base.bob ?? 0 : liveBob) + hop, leanFwd: selfie ? 0.06 + 0.16 * hush : 0.04, headTilt: selfie ? Math.sin(t * 2.6) * 0.06 : 0.05,
    armR: selfie ? selfieArm : f >= SELFIE2_END ? { swing: 0.5, raise: 0.05, bend: 1.0 } : phone, armL: selfie ? { swing: 0.6 + 0.5 * hush, raise: 1.2 - 0.6 * hush + (hush ? 0 : Math.sin(t * 10) * 0.25), bend: 0.9 + 1.2 * hush } : { swing: 0.3, raise: 0.1, bend: 0.5 } }, expr, talk };
}

function dina(f: number): State {
  const t = f / 30;
  const talk = talking("dina", f);
  if (inPhoto(f)) {
    // the photo: shoulder to shoulder with Reza, frozen
    return { vis: true, pos: [PHOTO[0] - 0.56, 0, PHOTO[2]], pose: { turn: 0.18, headTilt: -0.16, lean: -0.05, hair: 0.35, armR: { swing: 0.5, raise: 1.5, bend: 1.3 }, armL: { swing: 0.2, raise: 0.1, bend: 0.3 } }, expr: "ketawa", talk: false };
  }
  if (f < DOOR + 3 || f >= END_CARD) return HIDDEN;
  const hair = Math.sin(t * 2) * 0.1;
  if (f < DINA_STOP) {
    const k = seg(f, DOOR + 3, DINA_STOP);
    return { vis: true, pos: lerp3(DINA_DOOR, DINA_AT, ease(k) * 0.35 + k * 0.65), pose: { ...walkPose((f - DOOR) / 18, 0.8), turn: face(DINA_DOOR, DINA_AT), headTurn: 0.1, hair: 0.35 + Math.sin(t * 3) * 0.12 }, expr: "senyum", talk };
  }
  const tApri = face(DINA_AT, APRI_STAND);
  const hop = f >= S("c12") && f < S("c12") + 12 ? Math.sin(seg(f, S("c12"), S("c12") + 12) * Math.PI) * 0.07 : 0;
  const idea = pulse(f, REZA_WORD - 14, E("c14") + 4);   // finger up: "aku ajak Reza juga, ya?"
  let expr: Expr = "senyum";
  if (f >= S("c11") + 20 && f < S("c12")) expr = "kaget";
  if (f >= S("c12") && f < E("c12") + 8) expr = "ketawa";
  if (f >= REZA_WORD - 4 && f < E("c14") + 4) expr = "ketawa";
  return { vis: true, pos: DINA_AT, pose: { ...idlePose(t, 5), turn: tApri, headTurn: 0.4, bob: hop, headTilt: 0.1 + 0.08 * idea, hair,
    armL: { swing: 0.5, raise: -0.3, bend: 1.2 }, armR: { swing: 0.5 + 0.3 * idea, raise: -0.3 + 1.6 * idea, bend: 1.2 + 0.6 * idea } }, expr, talk };
}

function reza(f: number): State {
  if (!inPhoto(f)) return HIDDEN;
  return { vis: true, pos: [PHOTO[0] + 0.56, 0, PHOTO[2] - 0.12], pose: { turn: -0.18, headTilt: 0.16, lean: 0.05, hair: 0.3, armR: { swing: 0.4, raise: 0, bend: 1.4 }, armL: { swing: 0.5, raise: 1.5, bend: 1.3 } }, expr: "senyum", talk: false };
}

const DIRECT: Record<Who, (f: number) => State> = { apri, adit, isti, dina, reza };

// ---------- shots ----------
type Cam = { pos: V3; look: V3; fov: number };
type Shot = { from: number; a: Cam; b?: Cam; glow?: number; who?: Who; follow?: Who; lock?: boolean; live?: boolean };
/** camera `dist` away from `target` at yaw `ang` (same convention as `face`), lens at height `y` */
const around = (target: V3, ang: number, dist: number, y: number, lookY: number, fov: number): Cam => ({
  pos: [target[0] + Math.sin(ang) * dist, y, target[2] + Math.cos(ang) * dist], look: [target[0], lookY, target[2]], fov,
});
const push = (c: Cam, k = 0.9): Cam => ({ ...c, pos: lerp3(c.look, c.pos, k) as V3 });

// Isti's selfie view: she is right of centre, the bench (and Apri) show over her shoulder
const SELFIE_CAM: Cam = { pos: [-0.6, 2.05, 6.3], look: [-0.55, 1.8, 2.0], fov: 56 };
const REAR_CAM: Cam = { pos: [-0.1, 1.75, 4.0], look: [-1.65, 0.9, 0.3], fov: 56 };   // her rear camera, on Apri
// the photo fills the window the phone UI leaves open (see PhotoPost): its centre sits above the screen centre
const PHOTO_CAM: Cam = { pos: [PHOTO[0], 1.25, PHOTO[2] + 8.2], look: [PHOTO[0], 1.02, PHOTO[2]], fov: 40 };
const T_APRI_DINA = face(APRI_STAND, DINA_AT);
const RAW_SHOTS: Shot[] = [
  { from: 0, lock: true, live: true, a: SELFIE_CAM, b: push(SELFIE_CAM, 0.94) },
  { from: WHIP, lock: true, live: true, a: REAR_CAM, b: push(REAR_CAM, 0.93) },
  { from: LIVE1_END, who: "apri", a: around(APRI_SEAT, 0.35, 4.7, 1.7, 1.45, 30), b: around(APRI_SEAT, 0.35, 4.4, 1.7, 1.45, 30) },
  { from: POP - 2, lock: true, a: { pos: [-2.25, 1.8, 5.6], look: [-2.25, 1.3, 0], fov: 40 }, b: { pos: [-2.25, 1.75, 5.2], look: [-2.25, 1.3, 0], fov: 40 } },
  { from: S("c05") - 6, who: "apri", a: around(APRI_SEAT, 0.0, 4.3, 1.7, 1.5, 30) },
  { from: SHOVE - 2, lock: true, a: { pos: [-0.65, 1.8, 6.4], look: [-0.65, 1.4, 0.4], fov: 38 }, b: { pos: [-0.65, 1.75, 6.0], look: [-0.65, 1.4, 0.4], fov: 38 } },
  { from: PHOTO_IN, lock: true, a: PHOTO_CAM },
  { from: PHOTO_OUT, who: "apri", a: around(APRI_SEAT, 0.3, 4.3, 1.7, 1.5, 30) },
  { from: S("c08c") - 4, who: "isti", a: around(ISTI_AT, -0.55, 4.5, 1.75, 1.55, 30), b: around(ISTI_AT, -0.55, 4.2, 1.75, 1.55, 30) },
  { from: STAND, lock: true, a: { pos: [-1.0, 0.95, 6.0], look: [-1.6, 1.55, 1.2], fov: 36 }, b: { pos: [-1.05, 0.95, 5.5], look: [-1.6, 1.6, 1.2], fov: 36 } },
  { from: WALLET_OUT, who: "apri", a: around(APRI_STAND, 0.3, 4.5, 1.7, 1.5, 30), b: around(APRI_STAND, 0.3, 4.2, 1.7, 1.5, 30) },
  { from: DOOR - 2, lock: true, follow: "dina", a: { pos: [1.3, 1.7, 5.2], look: [1.6, 1.5, -3.0], fov: 36 }, glow: 0.8 },
  { from: S("c11") - 4, who: "apri", a: around(APRI_STAND, T_APRI_DINA - 0.9, 4.7, 1.7, 1.5, 30), b: around(APRI_STAND, T_APRI_DINA - 0.9, 4.4, 1.7, 1.5, 30), glow: 0.3 },
  { from: S("c12") - 4, who: "dina", a: around(DINA_AT, face(DINA_AT, APRI_STAND) + 0.85, 4.7, 1.7, 1.5, 30), glow: 0.7 },
  { from: S("c12") + 26, who: "apri", a: around(APRI_STAND, T_APRI_DINA - 0.9, 4.3, 1.7, 1.55, 30), b: around(APRI_STAND, T_APRI_DINA - 0.9, 4.0, 1.7, 1.55, 30), glow: 0.6 },
  { from: SELFIE2, lock: true, live: true, a: SELFIE_CAM },
  { from: SELFIE2_END, who: "dina", a: around(DINA_AT, face(DINA_AT, APRI_STAND) + 0.85, 4.6, 1.7, 1.5, 30), b: around(DINA_AT, face(DINA_AT, APRI_STAND) + 0.85, 4.3, 1.7, 1.5, 30), glow: 0.5 },
  { from: DRAIN - 2, who: "apri", a: around(APRI_STAND, T_APRI_DINA - 0.9, 4.4, 1.7, 1.5, 30), b: around(APRI_STAND, T_APRI_DINA - 0.9, 4.0, 1.7, 1.5, 30) },
  { from: SELFIE3, lock: true, live: true, a: SELFIE_CAM, b: push(SELFIE_CAM, 0.95) },
];
/* ---- auto-dodge: keep every shot clear of walls and of other actors' heads, and in front of its subject ----
   Rotates a shot's camera around its look point (smallest yaw that works at three sample frames). */
const WHO_ALL: Who[] = ["apri", "adit", "isti", "dina", "reza"];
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
const DELTAS = [0];
for (let k = 1; k <= 14; k++) DELTAS.push(k * 0.12, -k * 0.12);
const SHOTS: Shot[] = RAW_SHOTS.map((sh, i) => {
  const end = i + 1 < RAW_SHOTS.length ? RAW_SHOTS[i + 1].from : END_CARD;
  if (end - sh.from < 6 || sh.lock) return sh;
  const fs = [sh.from + 3, Math.round((sh.from + end) / 2), end - 3];
  const lift = (c: Cam, h: number): Cam => ({ ...c, pos: [c.pos[0], c.pos[1] + h, c.pos[2]] });
  for (const [strict, h] of [[true, 0], [true, 0.7], [false, 0]] as [boolean, number][]) {
    for (const dA of DELTAS) {
      const a = lift(yaw(sh.a, dA), h), b = sh.b ? lift(yaw(sh.b, dA), h) : undefined;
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
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].from : KOS_EP2_FRAMES;
  return { s, k: seg(f, s.from, end) };
};
const isLive = (f: number) => f < END_CARD && !!shotAt(f).s.live;
const KICKS: [number, number][] = [[WHIP, 0.6], [POP + 4, 0.3], [S("c05"), 0.4], [SHOVE + 4, 0.3], [REZA_WORD + 4, 0.25]];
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

const NAME_CARDS: { at: number; name: string; sub: string; color: string; dur?: number }[] = [
  { at: 26, name: "ISTI", sub: "semua dijadikan konten", color: "#2f9d78" },
  { at: S("c02") + 18, name: "APRI", sub: "nunggak kos 3 bulan", color: "#f08a3c" },
  { at: S("c04") + 6, name: "ADIT", sub: "mulut ember", color: "#e94b4b" },
  { at: DOOR + 6, name: "DINA", sub: "penghuni baru", color: "#e57aa0", dur: 46 },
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
  let [sx, sy] = shake(f);
  if (s.live) { sx += Math.sin(f * 0.21) * 0.018 + Math.sin(f * 0.083) * 0.03; sy += Math.cos(f * 0.17) * 0.014; } // handheld phone
  const c = camera as THREE.PerspectiveCamera;
  c.position.set(pos[0] + sx, pos[1] + sy, pos[2]);
  c.fov = lerp(s.a.fov, b.fov, e);
  c.updateProjectionMatrix();
  c.lookAt(look[0] + sx * 0.5, look[1] + sy * 0.5, look[2]);
  return null;
};

const SPEC: Record<Who, typeof APRI> = { apri: APRI, adit: ADIT, isti: ISTI, dina: DINA, reza: REZA };

/** warm wall + plants behind the posed "photo" */
function buildPhotoSet() {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), toon("#f6cfa6"));
  wall.position.set(PHOTO[0], 3, PHOTO[2] - 1.6);
  g.add(wall);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), toon("#e9b98c"));
  floor.rotation.x = -Math.PI / 2; floor.position.set(PHOTO[0], 0, PHOTO[2] + 1.5); floor.receiveShadow = true;
  g.add(floor);
  for (const [dx, r] of [[-1.9, 0.55], [-1.5, 0.4], [1.95, 0.6], [1.55, 0.42]] as [number, number][]) g.add(mesh(sphere(r), toon("#4fae5a"), PHOTO[0] + dx, 0.5 + r, PHOTO[2] - 1.1));
  for (let i = 0; i < 7; i++) g.add(mesh(sphere(0.07), toon("#fff3c4"), PHOTO[0] - 1.8 + i * 0.6, 3.05 - Math.sin(i / 6 * Math.PI) * 0.25, PHOTO[2] - 1.5)); // string lights
  return g;
}

const Scene: React.FC<{ f: number; glow: number }> = ({ f, glow }) => {
  const set = useMemo(() => buildKos(), []);
  const cast = useMemo(() => Object.fromEntries((Object.keys(SPEC) as Who[]).map((k) => [k, new Warga(SPEC[k])])) as Record<Who, Warga>, []);
  const props = useMemo(() => {
    const board = buildBoard();
    board.swing.rotation.y = Math.PI;   // still on its "SELAMAT DATANG" side, as Bu Endang left it in Bagian 1
    return { board, photo: buildPhotoSet() };
  }, []);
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

  const selfie = isLive(f) && !(f >= WHIP && f < LIVE1_END);
  (Object.keys(cast) as Who[]).forEach((k, i) => {
    const w = cast[k];
    const st = DIRECT[k](f);
    w.root.visible = st.vis;
    if (!st.vis) return;
    w.root.rotation.set(0, 0, 0);
    w.setPose(st.pose);
    w.root.position.set(...st.pos);
    w.setFace(st.expr, st.talk, st.expr === "terpesona" || st.expr === "ketawa" || inPhoto(f) ? 0 : blinkAt(f, i));
    if (st.tea !== undefined) w.setTea(st.tea);
    w.root.updateMatrixWorld(true);
  });
  cast.isti.handR.visible = !selfie;   // in the selfie view the phone IS the camera

  // Dina's door (room 3) opens and stays open
  set.doors[2].rotation.y = -1.25 * ease(seg(f, DOOR, DOOR + 8));

  return (
    <>
      <CamRig f={f} />
      <hemisphereLight args={[glow > 0.5 ? "#fff0f5" : "#fff6ea", "#c9b0d6", 1.2 + glow * 0.05]} />
      <primitive object={sun} />
      <directionalLight args={[glow > 0.3 ? "#ffa8d6" : "#bcd4ff", 1.0 + glow * 0.5]} position={[-6, 5, -8]} />
      <primitive object={set.root} dispose={null} />
      <primitive object={props.board.fixed} dispose={null} />
      <primitive object={props.board.swing} dispose={null} />
      <primitive object={props.photo} dispose={null} />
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

const Heart: React.FC<{ size: number; fill: string; stroke?: string; style?: React.CSSProperties }> = ({ size, fill, stroke, style }) => (
  <svg width={size} height={size} viewBox="-12 -12 24 24" style={style}>
    <path d="M0,9.5 C-17,-1.5 -8.5,-13.5 0,-4.5 C8.5,-13.5 17,-1.5 0,9.5Z" fill={fill} stroke={stroke ?? "none"} strokeWidth={stroke ? 1.6 : 0} strokeLinejoin="round" />
  </svg>
);

/* ---- Isti's live stream UI (drawn over the 3D feed) ---- */
const COMMENTS: [number, string, string][] = [
  [14, "nasgor.enak", "LIVE LAGI WKWK"], [44, "anak.kos99", "cowok glowing?? spill dong"], [74, "mbak.laundry", "yang bawa kopi kemarin ya"],
  [104, "tehmanis", "GAS SELIDIKI"], [132, "pak.rt07", "ini kos mana sih"], [158, "cilok.abang", "siapa dia woi"],
  [S("c02") + 10, "anak.kos99", "itu siapa lesu amat"], [S("c02") + 38, "tehmanis", "korban wkwkwk"], [S("c02") + 64, "mbak.laundry", "es tehnya kosong kasian"],
  [SELFIE2 - 2, "cilok.abang", "JADIAN JADIAN"], [SELFIE2 + 8, "tehmanis", "cieee apri"], [SELFIE2 + 20, "anak.kos99", "GAS PRI JANGAN KASIH KENDOR"], [SELFIE2 + 34, "nasgor.enak", "akhirnya 😭"],
  [REZA_WORD + 16, "anak.kos99", "REZA LAGI"], [DRAIN + 6, "tehmanis", "😭😭😭"], [DRAIN + 22, "mbak.laundry", "sabar ya pri"], [SELFIE3 + 4, "cilok.abang", "ditikung pas live"], [SELFIE3 + 24, "pak.rt07", "es tehnya habis lagi"],
];
const USER_COLORS = ["#ffd85c", "#8fe3c0", "#ffb3cf", "#9fd0ff", "#ffc48a", "#d6b8ff"];
const viewers = (f: number) => Math.round(132 + f * 2.9 + (f >= SELFIE2 ? 900 : 0) + (f >= SELFIE3 ? 1400 : 0));
const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(".", ",")} rb` : String(n));
const LiveUI: React.FC<{ f: number }> = ({ f }) => {
  if (!isLive(f)) return null;
  const shown = COMMENTS.filter(([at]) => f >= at).slice(-4);
  const blinkDot = (f % 30) < 20 ? 1 : 0.35;
  return (
    <AbsoluteFill style={{ fontFamily }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.3) 100%)" }} />
      {/* header: account, LIVE, viewers */}
      <div style={{ position: "absolute", top: 150, left: 50, right: 50, display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ width: 84, height: 84, borderRadius: 42, background: "#8fc4a5", border: "5px solid #fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 46, color: "#fff" }}>I</div>
        <div style={{ fontWeight: 700, fontSize: 40, color: "#fff", textShadow: "0 2px 6px rgba(0,0,0,0.5)" }}>isti.kepo</div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10, background: "#e5283c", color: "#fff", fontWeight: 700, fontSize: 36, padding: "6px 20px", borderRadius: 12 }}>
          <div style={{ width: 18, height: 18, borderRadius: 9, background: "#fff", opacity: blinkDot }} />LIVE
        </div>
        <div style={{ background: "rgba(0,0,0,0.5)", color: "#fff", fontWeight: 600, fontSize: 34, padding: "8px 18px", borderRadius: 12 }}>{fmt(viewers(f))} nonton</div>
      </div>
      <div style={{ position: "absolute", top: 262, left: 50, right: 120, fontWeight: 700, fontSize: 50, lineHeight: 1.15, color: "#fff", WebkitTextStroke: "9px #3a2333", paintOrder: "stroke fill" }}>
        Investigasi: cowok glowing masuk kos!
      </div>
      {/* comments (newest at the bottom) */}
      <div style={{ position: "absolute", left: 50, bottom: 770, width: 700, display: "flex", flexDirection: "column", gap: 12 }}>
        {shown.map(([at, user, text], i) => {
          const k = interpolate(f - at, [0, 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          const old = shown.length - 1 - i;
          return (
            <div key={at} style={{ alignSelf: "flex-start", opacity: k * (1 - old * 0.2), transform: `translateY(${(1 - k) * 30}px)`, background: "rgba(20,14,24,0.55)", borderRadius: 22, padding: "10px 22px", fontSize: 36, fontWeight: 600, color: "#fff" }}>
              <span style={{ color: USER_COLORS[COMMENTS.findIndex((c) => c[1] === user) % USER_COLORS.length], fontWeight: 700 }}>{user}</span>{"  "}{text}
            </div>
          );
        })}
      </div>
      {/* floating hearts */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const p = ((f + i * 17) % 60) / 60;
        return <Heart key={i} size={56 + (i % 3) * 14} fill={["#ff5c8a", "#ff8fb3", "#ffd85c"][i % 3]} style={{ position: "absolute", left: 930 + Math.sin(p * 6 + i) * 34, top: 1260 - p * 520, opacity: (1 - p) * 0.9 }} />;
      })}
    </AbsoluteFill>
  );
};

/* ---- Apri's phone: the post with the photo of Reza and Dina. The 3D canvas shows through the window. ---- */
const WIN = { x: 100, y: 330, s: 880 };
const PhotoPost: React.FC<{ f: number }> = ({ f }) => {
  if (!inPhoto(f)) return null;
  const k = interpolate(f, [PHOTO_IN, PHOTO_IN + 6], [1.12, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const dark = "#15131a";
  const red = interpolate(f, [W("c08a", "merah") - 3, W("c08a", "merah") + 5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const white = interpolate(f, [W("c08a", "putih") - 3, W("c08a", "putih") + 5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pop = (x: number) => (x <= 0 ? 0 : 1 + Math.sin(x * Math.PI) * 0.18);
  return (
    <AbsoluteFill style={{ fontFamily, transform: `scale(${k})` }}>
      {/* everything except the window is the phone screen */}
      <div style={{ position: "absolute", left: WIN.x, top: WIN.y, width: WIN.s, height: WIN.s, borderRadius: 26, boxShadow: `0 0 0 3000px ${dark}`, border: "6px solid #2a2630" }} />
      <div style={{ position: "absolute", top: 196, left: WIN.x, right: WIN.x, display: "flex", alignItems: "center", gap: 20 }}>
        <div style={{ width: 96, height: 96, borderRadius: 48, background: "#cfe3f5", border: "5px solid #ff8fb3", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 50, color: "#33231d" }}>R</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 46, color: "#fff" }}>reza.ngopi</div>
          <div style={{ fontWeight: 600, fontSize: 32, color: "rgba(255,255,255,0.6)" }}>2 jam lalu</div>
        </div>
        <div style={{ marginLeft: "auto", fontWeight: 700, fontSize: 60, color: "rgba(255,255,255,0.7)" }}>···</div>
      </div>
      <div style={{ position: "absolute", top: WIN.y + WIN.s + 26, left: WIN.x, right: WIN.x, display: "flex", alignItems: "center", gap: 22 }}>
        <Heart size={84} fill="#ff3b5c" />
        <div style={{ fontWeight: 600, fontSize: 38, color: "#fff" }}>Disukai <b>dina.kopi</b> dan <b>1.204 lainnya</b></div>
      </div>
      <div style={{ position: "absolute", top: WIN.y + WIN.s + 126, left: WIN.x, display: "flex", alignItems: "center", gap: 16, fontWeight: 700, fontSize: 44, color: "#fff" }}>
        reza.ngopi <Heart size={62} fill="#ff3b5c" />
      </div>
      {/* "hati merah atau hati putih?" */}
      <Heart size={330} fill="#ff3b5c" stroke="#fff" style={{ position: "absolute", left: 150, top: 560, transform: `scale(${pop(red)}) rotate(-8deg)`, opacity: Math.min(1, red * 2), filter: "drop-shadow(0 12px 0 rgba(0,0,0,0.25))" }} />
      <Heart size={330} fill="#ffffff" stroke="#ff3b5c" style={{ position: "absolute", left: 600, top: 600, transform: `scale(${pop(white)}) rotate(8deg)`, opacity: Math.min(1, white * 2), filter: "drop-shadow(0 12px 0 rgba(0,0,0,0.25))" }} />
    </AbsoluteFill>
  );
};

/* ---- wallet close-up: one 20-ribu note and two coins ---- */
const Wallet: React.FC<{ f: number }> = ({ f }) => {
  if (f < WALLET_IN || f >= WALLET_OUT) return null;
  const a = interpolate(f, [WALLET_IN, WALLET_IN + 5, WALLET_OUT - 4, WALLET_OUT], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const open = interpolate(f, [WALLET_IN, WALLET_IN + 7, WALLET_IN + 10], [0.5, 1.08, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const note = interpolate(f, [WALLET_IN + 8, WALLET_IN + 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x) => 1 - Math.pow(1 - x, 3) });
  const coin = (d: number) => interpolate(f, [WALLET_IN + 16 + d, WALLET_IN + 26 + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x) => 1 - Math.pow(1 - x, 2) });
  const fly = f - WALLET_IN;
  return (
    <AbsoluteFill style={{ background: `rgba(24,14,28,${0.78 * a})`, opacity: a }}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", transform: `scale(${open})`, transformOrigin: "540px 900px" }}>
        {/* wallet back */}
        <rect x={150} y={560} width={780} height={520} rx={60} fill="#7a4a2c" />
        <rect x={180} y={590} width={720} height={220} rx={36} fill="#3a2216" />
        {/* the note slides up out of the pocket */}
        <g transform={`translate(540 ${760 - note * 250}) rotate(${-5 + note * 2})`}>
          <rect x={-300} y={-140} width={600} height={280} rx={18} fill="#7fc98a" stroke="#2f7a4a" strokeWidth={10} />
          <rect x={-272} y={-112} width={544} height={224} rx={10} fill="none" stroke="#2f7a4a" strokeWidth={5} strokeDasharray="18 12" />
          <circle cx={-180} cy={0} r={62} fill="#a9e0b0" stroke="#2f7a4a" strokeWidth={6} />
          <text x={60} y={22} textAnchor="middle" fontFamily={fontFamily} fontWeight={700} fontSize={110} fill="#1f5a36">20.000</text>
          <text x={60} y={90} textAnchor="middle" fontFamily={fontFamily} fontWeight={600} fontSize={38} fill="#1f5a36">DUA PULUH RIBU</text>
        </g>
        {/* wallet front flap */}
        <path d="M150,780 h780 v240 a60,60 0 0 1 -60,60 h-660 a60,60 0 0 1 -60,-60 z" fill="#93603b" />
        <path d="M180,820 h720" stroke="#6b4124" strokeWidth={8} strokeDasharray="26 18" fill="none" />
        <rect x={470} y={900} width={140} height={90} rx={22} fill="#6b4124" />
        <circle cx={540} cy={945} r={20} fill="#e8c35a" />
        {/* two coins */}
        {[[360, 0, "500"], [700, 5, "200"]].map(([x, d, v], i) => {
          const c = coin(d as number);
          return (
            <g key={i} transform={`translate(${x} ${1010 + c * 240 - Math.sin(c * Math.PI) * 60})`} opacity={c > 0 ? 1 : 0}>
              <circle r={74} fill="#e9c15a" stroke="#a97f1f" strokeWidth={10} />
              <circle r={52} fill="none" stroke="#a97f1f" strokeWidth={4} />
              <text y={22} textAnchor="middle" fontFamily={fontFamily} fontWeight={700} fontSize={58} fill="#7a5a12">{v}</text>
            </g>
          );
        })}
        {/* a lonely fly */}
        <g transform={`translate(${780 + Math.sin(fly * 0.35) * 110} ${470 + Math.sin(fly * 0.5) * 60})`}>
          <ellipse cx={-12} cy={-10} rx={16} ry={9} fill="rgba(255,255,255,0.7)" transform="rotate(-30)" />
          <ellipse cx={12} cy={-10} rx={16} ry={9} fill="rgba(255,255,255,0.7)" transform="rotate(30)" />
          <ellipse rx={13} ry={10} fill="#2b2320" />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

const NameCard: React.FC<{ f: number }> = ({ f }) => {
  const c = NAME_CARDS.find((n) => f >= n.at && f < n.at + (n.dur ?? 54));
  if (!c) return null;
  const k = f - c.at, d = c.dur ?? 54;
  const inS = interpolate(k, [0, 6, 9], [0, 1.12, 1], { extrapolateRight: "clamp" });
  const out = interpolate(k, [d - 8, d], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: isLive(f) ? 420 : 210, left: 60, transform: `scale(${inS}) rotate(-3deg)`, transformOrigin: "left center", opacity: out, fontFamily }}>
      <div style={{ display: "inline-block", background: c.color, color: "#fff", fontWeight: 700, fontSize: 64, padding: "6px 26px", borderRadius: 18, boxShadow: "0 8px 0 rgba(0,0,0,0.18)" }}>{c.name}</div>
      <div style={{ marginTop: 10, display: "inline-block", background: "#fff", color: "#3a2333", fontWeight: 600, fontSize: 36, padding: "6px 20px", borderRadius: 14, boxShadow: "0 6px 0 rgba(0,0,0,0.12)" }}>{c.sub}</div>
    </div>
  );
};

const NAMES: Record<Who, string> = { apri: "APRI", isti: "ISTI", dina: "DINA", adit: "ADIT", reza: "REZA" };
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

const EndCard: React.FC<{ f: number }> = ({ f }) => {
  const k = f - END_CARD;
  if (k < 0) return null;
  const s1 = interpolate(k, [14, 19, 22], [0.4, 1.12, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const t1 = interpolate(k, [14, 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const q = interpolate(k, [34, 42], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fo = interpolate(k, [52, 60], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#0d0a12", fontFamily, alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      <div style={{ opacity: t1, transform: `scale(${s1})` }}>
        <div style={{ display: "inline-block", fontWeight: 700, fontSize: 44, color: "#3a2333", background: "#ffd85c", padding: "6px 24px", borderRadius: 14 }}>BAGIAN 3</div>
        <div style={{ marginTop: 22, fontWeight: 700, fontSize: 104, lineHeight: 1.08, color: "#fff", padding: "0 60px" }}>Traktiran<br />Dua Puluh Ribu</div>
      </div>
      <div style={{ marginTop: 70, opacity: q, transform: `translateY(${(1 - q) * 20}px)`, fontWeight: 700, fontSize: 50, lineHeight: 1.25, color: "#ffd1e3", padding: "0 80px" }}>
        Uang 20 ribu cukup buat bertiga?<br />Tebak di komen 👇
      </div>
      <div style={{ marginTop: 40, opacity: fo, fontWeight: 600, fontSize: 38, color: "rgba(255,255,255,0.75)" }}>follow biar nggak ketinggalan!</div>
    </AbsoluteFill>
  );
};

// ---------- audio ----------
const sfx = (name: string) => staticFile(`sfx/kos/${name}.wav`);
const SFX: [number, string, number][] = [
  [0, "ding", 0.5], [WHIP - 2, "whoosh", 0.5], [LIVE1_END, "pop", 0.25], [POP, "poof", 0.5], [S("c05") - 1, "kick", 0.45], [SHOVE, "whoosh", 0.4],
  [PHOTO_IN, "ding", 0.5], [W("c08a", "merah") - 3, "pop", 0.45], [W("c08a", "putih") - 3, "pop", 0.45],
  [STAND, "whoosh", 0.35], [W("c09", "ajak") - 4, "chime", 0.3], [WALLET_IN, "pop", 0.45], [WALLET_IN + 16, "ding", 0.3], [WALLET_IN + 24, "thud", 0.25],
  [DOOR, "creak", 0.5], [DOOR + 6, "chime", 0.5], [S("c12") + 10, "chime", 0.4], [SELFIE2, "whoosh", 0.35],
  [DRAIN - 4, "scratch", 0.6], [DRAIN + 6, "srooot", 0.85], [END_CARD, "sting", 0.75],
  ...COMMENTS.filter(([at]) => isLive(at)).map(([at]) => [at, "pop", 0.12] as [number, string, number]),
  ...NAME_CARDS.map((n) => [n.at, "pop", 0.4] as [number, string, number]),
];

export const KosEp2: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { s } = shotAt(frame);
  const glow = frame >= END_CARD ? 0 : s.glow ?? 0;
  const flash = interpolate(frame, [WHIP - 3, WHIP, WHIP + 5], [0, 0.85, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const vol = (base: number, len: number, fadeIn = 20, fadeOut = 15) => (fr: number) => base * interpolate(fr, [0, fadeIn, len - fadeOut, len], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#bfe3ff" }}>
      <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 38, near: 0.1, far: 200 }}
        onCreated={({ scene }) => { scene.background = new THREE.Color("#bfe3ff"); scene.fog = new THREE.Fog("#d9eeff", 22, 45); }}>
        <Scene f={frame} glow={glow} />
      </ThreeCanvas>
      <Glow f={frame} g={glow} />
      <LiveUI f={frame} />
      <PhotoPost f={frame} />
      <Wallet f={frame} />
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      <div style={{ display: frame >= END_CARD ? "none" : "block", position: "absolute", top: 70, left: 50, fontFamily, fontWeight: 700, fontSize: 36, color: "#fff", background: "rgba(47,122,100,0.92)", padding: "10px 24px", borderRadius: 18 }}>
        Kos Bu Endang · Bagian 2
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
      <Sequence from={0} durationInFrames={DOOR}>
        <Audio src={sfx("bgm")} volume={vol(0.12, DOOR, 10, 12)} />
      </Sequence>
      {/* Mode Glowing for Dina; the music stops dead when she mentions Reza's coming along */}
      <Sequence from={DOOR} durationInFrames={DRAIN - 4 - DOOR}>
        <Audio src={sfx("love")} volume={vol(0.26, DRAIN - 4 - DOOR, 10, 1)} />
      </Sequence>
    </AbsoluteFill>
  );
};
