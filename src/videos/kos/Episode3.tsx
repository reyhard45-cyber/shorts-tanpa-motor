// "Kos Bu Endang" Bagian 3: "Traktiran Dua Puluh Ribu" (naskah di KOS-BU-ENDANG-S1.md). 1080x1920, 30 fps.
// Timing comes from voice_ep3.json (tools/voice_kos_ep3.py). Same engine as Episode2.tsx (global blocking per actor,
// shots only choose the camera, auto-dodge, name cards, tea meter).
// New here: the street in front of the kos gate at night (the courtyard set turned 90 degrees and seen from outside,
// see buildStreet), the nasi goreng cart with a faceless seller, and the phone calculator (2D) that opens the episode
// and comes back twice.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { DINA, APRI, REZA } from "../warga/cast";
import { Expr } from "../warga/face";
import { ArmPose, Pose, Warga, blinkAt, clothTex, cyl, idlePose, mesh, rbox, sphere, toon, walkPose } from "../warga/rig";
import { buildKos } from "./set";
import voice from "./voice_ep3.json";

const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });

export const KOS_EP3_FRAMES = voice.total;

type V3 = [number, number, number];
type Who = "apri" | "dina" | "reza";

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

const talking = (who: Who, f: number) => {
  for (const l of voice.lines) {
    if (l.who !== who || f < l.start - 1 || f > l.end + 1) continue;
    for (const w of l.words) if (f >= w.f && f <= w.e) return (f - w.f) % 6 < 4;
  }
  return false;
};
/** 0..1 while `who` is speaking (with a little lead-in), so the others can turn their heads */
const hears = (f: number, who: Who) => {
  let m = 0;
  for (const l of voice.lines) if (l.who === who) m = Math.max(m, pulse(f, l.start - 8, l.end + 2, 8));
  return m;
};
const said = (f: number, id: string) => pulse(f, S(id) - 6, E(id) + 4, 7);

// ---------- key frames ----------
const CUT1 = E("d01") + 12;              // calculator -> the street (tek-tek)
const REZA_CU = W("d02", "Aku") - 3;     // the pan has landed on the three of them; cut to Reza
const LEAN = S("d04") - 10;              // Apri leans over to the seller
const EGGS = W("d07", "Buat") - 3;       // "Buat Apri juga!"
const CALC2_IN = E("d07") + 12;          // the bill keeps growing
const CALC2_OUT = S("d09") - 30;         // done eating
const NOTE_UP = CALC2_OUT + 4;           // Apri slowly takes out his 20 ribu
const PAID = W("d09", "bayar");          // "...udah aku bayar semua": the tea shoots up
const ESTEH = W("d11", "es");
const PAY = E("d11") + 6;                // he hands the note over
const CALC3_IN = E("d11") + 16;          // 20.000 - 3.000
const CALC3_OUT = S("d12") - 14;
const RING = CALC3_OUT + 2;              // Dina's phone
const DINA_UP = E("d12") - 4;            // she gets up and walks off with the phone
const DINA_GONE = DINA_UP + 78;
const SLIDE = S("d13") - 26;             // Reza slides over into her spot
const HUSH = E("d14") + 4;               // music stops
const FREEZE = E("d15") + 3;             // Apri, frozen; the tea stops halfway
const END_CARD = E("d15") + 22;

// ---------- positions (street coordinates: the kos wall runs along z = -2, the camera side is +z) ----------
const APRI_SEAT: V3 = [-0.72, 0, -1.1];
const DINA_SEAT: V3 = [0.6, 0, -1.1];
const REZA_SEAT: V3 = [1.92, 0, -1.1];
const REZA_NEAR: V3 = [0.62, 0, -1.1];
const DINA_STAND: V3 = [0.6, 0, 0.0];
const DINA_OFF: V3 = [6.6, 0, 0.7];
const CART: V3 = [-2.6, 0, 0.35];
const SELLER: V3 = [-2.1, 0, -0.5];

type State = { vis: boolean; pos: V3; pose: Pose; expr: Expr; talk: boolean; tea?: number };
const HIDDEN: State = { vis: false, pos: [0, -9, 0], pose: {}, expr: "netral", talk: false };
const SIT = { bob: -0.05, legL: 1.2, legR: 1.2 };

// ---------- directors ----------
// Head turns: positive = toward +x. On the bench, left to right: Apri, Dina, Reza. The cart is to Apri's left (-x).
function apri(f: number): State {
  const t = f / 30;
  const talk = talking("apri", f);
  if (f >= END_CARD) return HIDDEN;
  const cup: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.4 };
  // es teh meter: hopeful after the "diet" trick, crushed by the eggs, saved by Reza, then stuck halfway
  let tea = 0.3 + 0.15 * ease(seg(f, E("d04") - 6, E("d04") + 14)) - 0.3 * ease(seg(f, EGGS + 4, EGGS + 22)) - 0.11 * seg(f, CALC2_IN, CALC2_OUT)
    + 0.81 * ease(seg(f, PAID, PAID + 20)) - 0.15 * ease(seg(f, ESTEH + 6, ESTEH + 20)) - 0.1 * ease(seg(f, SLIDE, SLIDE + 14)) - 0.16 * seg(f, W("d15", "suka"), FREEZE);
  if (f >= FREEZE) tea += Math.sin(f * 0.8) * 0.012;

  const toReza = Math.max(hears(f, "reza"), said(f, "d03"), said(f, "d10"), said(f, "d14"), f >= SLIDE + 4 ? ease(seg(f, SLIDE + 4, SLIDE + 14)) : 0);
  const toDina = Math.max(hears(f, "dina"), said(f, "d06"), pulse(f, DINA_UP + 4, SLIDE - 2, 8)) * (1 - toReza);
  const whisper = pulse(f, LEAN, E("d04") + 2, 9);           // leans over to the seller, hand at his mouth
  const snap = bump(f, S("d05") - 2, 10);                    // caught: sits bolt upright
  const fluster = f >= S("d06") && f < E("d06") ? 1 : 0;
  const eureka = pulse(f, W("d06", "ekonomis") - 3, W("d06", "Hemat") - 4, 5);
  const pat = pulse(f, W("d06", "Hemat") - 2, E("d06") + 6, 6);
  const jolt = bump(f, EGGS, 10);
  const slump = f >= EGGS + 26 && f < PAID ? 1 : 0;
  const noteK = ease(seg(f, NOTE_UP, S("d09") + 4));
  const offer = pulse(f, S("d10") - 2, E("d10") + 4, 6);     // thrusts the note at Reza
  const give = f < CALC3_IN ? ease(seg(f, PAY, PAY + 8)) : 0; // holds it out to the seller (the calculator cuts in)
  const shy = f >= SLIDE ? ease(seg(f, SLIDE + 4, SLIDE + 14)) : 0;
  const frozen = f >= W("d15", "Dina") + 4;
  const stare = ease(seg(f, W("d15", "Dina") + 2, W("d15", "Dina") + 9));   // stops looking at Reza: eyes front, not moving

  let expr: Expr = "sedih";
  if (f >= S("d02") + 14) expr = "netral";
  if (f >= S("d03") - 4) expr = "senyum";                    // forced
  if (f >= E("d03") + 6) expr = "malas";
  if (f >= LEAN) expr = "licik";
  if (f >= S("d05") - 2) expr = "kaget";
  if (f >= S("d06") - 2) expr = "panik";
  if (f >= W("d06", "ekonomis") - 3) expr = "kaget";
  if (f >= W("d06", "Hemat") - 3) expr = "senyum";
  if (f >= E("d06") + 8) expr = "netral";
  if (f >= EGGS) expr = "kaget";
  if (f >= EGGS + 26) expr = "nangis";
  if (f >= CALC2_OUT) expr = "sedih";
  if (f >= W("d09", "Pri")) expr = "kaget";
  if (f >= PAID + 4) expr = "ketawa";                        // saved
  if (f >= S("d10") - 5) expr = "kesal";                     // ...and now he has to look offended
  if (f >= W("d11", "kamu") - 2) expr = "kaget";
  if (f >= E("d11") + 2) expr = "malas";
  if (f >= CALC3_OUT) expr = "netral";
  if (f >= SLIDE + 4) expr = "kaget";
  if (f >= S("d13") - 2) expr = "panik";
  if (f >= HUSH + 6) expr = "netral";
  if (f >= W("d15", "suka")) expr = "kaget";

  const base = idlePose(t);
  const sh = frozen ? 0 : 1;
  return { vis: true, pos: APRI_SEAT, pose: {
    ...base, ...SIT, bob: SIT.bob + snap * 0.05 + jolt * 0.06 - slump * 0.02, squash: (base.squash ?? 0) * sh + slump * 0.03,
    turn: -0.3 * whisper - 0.35 * give + 0.12 * toReza * (1 - stare), lean: 0.3 * whisper + fluster * Math.sin(t * 14) * 0.03 + 0.14 * shy + 0.1 * give,
    leanFwd: 0.1 * whisper + 0.18 * slump * (1 - noteK * 0.5) - 0.08 * snap - 0.1 * shy,
    headTurn: (0.72 * toReza * (1 - 0.85 * stare) + 0.55 * toDina) * (1 - whisper) * (1 - give) - 0.6 * whisper - 0.5 * give,
    headNod: 0.2 * slump + 0.14 * bump(f, S("d06"), 12) - 0.05 * snap, headTilt: (base.headTilt ?? 0) * sh + 0.1 * pat - 0.1 * shy,
    // his cup arm goes limp at the question: hanging at his side the cup is upright, so the tea level reads in the last shot
    armR: { swing: lerp(cup.swing!, 0.15, stare), raise: lerp(cup.raise!, 0.32, stare), bend: lerp(cup.bend!, 0.25, stare) },
    armL: { swing: 0.35 + 0.95 * whisper + 0.5 * eureka + 0.3 * pat + 0.45 * noteK + 0.45 * offer + 0.5 * give,
      raise: 0.08 + 0.2 * whisper + 1.5 * eureka + 0.1 * noteK + 0.8 * offer + 0.3 * give,
      bend: 0.7 + 1.4 * whisper + 0.9 * eureka + 0.9 * pat + 0.6 * noteK - 0.9 * offer - 0.8 * give },
  }, expr, talk, tea };
}

function dina(f: number): State {
  const t = f / 30;
  const talk = talking("dina", f);
  if (f >= DINA_GONE || f >= END_CARD) return HIDDEN;
  const hair = 0.35 + Math.sin(t * 2) * 0.1;
  const phoneK = ease(seg(f, RING + 3, RING + 11));
  // stubby arms: the hand only reaches her ear with the arm almost straight up
  const ear: ArmPose = { swing: 0.4 - 0.2 * phoneK, raise: 0.05 + 1.95 * phoneK, bend: 0.8 - 0.35 * phoneK };
  if (f < DINA_UP) {
    const toApri = Math.max(hears(f, "apri"), said(f, "d05"), pulse(f, LEAN + 6, S("d05"), 8) * 0.6);
    const toReza = hears(f, "reza") * (1 - toApri);
    let expr: Expr = "senyum";
    if (f >= S("d05") - 6) expr = "kaget";
    if (f >= E("d05") + 6) expr = "netral";
    if (f >= W("d06", "Hemat") + 4) expr = "ketawa";
    if (f >= E("d06") + 12) expr = "senyum";
    if (f >= W("d07", "tiga")) expr = "ketawa";
    if (f >= CALC2_IN) expr = "senyum";
    if (f >= W("d10", "jangan") && f < E("d10") + 6) expr = "kaget";
    if (f >= RING && f < RING + 12) expr = "kaget";
    const ring = bump(f, RING, 8);
    return { vis: true, pos: DINA_SEAT, pose: { ...idlePose(t, 5), ...SIT, bob: SIT.bob + ring * 0.04 + bump(f, S("d05") - 4, 8) * 0.03,
      headTurn: -0.6 * toApri + 0.6 * toReza, headTilt: 0.08 + 0.1 * said(f, "d05") - 0.14 * phoneK, hair,
      armL: { swing: 0.4, raise: 0.05, bend: 0.8 }, armR: f >= RING ? ear : { swing: 0.4, raise: 0.05, bend: 0.8 } }, expr, talk };
  }
  // up and away, phone at her ear
  const k = ease(seg(f, DINA_UP, DINA_UP + 12));
  const w = seg(f, DINA_UP + 10, DINA_GONE);
  const pos = lerp3(lerp3(DINA_SEAT, DINA_STAND, k), DINA_OFF, ease(w) * 0.3 + w * 0.7);
  const wp = walkPose((f - DINA_UP) / 16, 0.8 * Math.min(1, k * 1.2));
  return { vis: true, pos, pose: { ...wp, legL: lerp(SIT.legL, wp.legL ?? 0, k), legR: lerp(SIT.legR, wp.legR ?? 0, k), bob: (wp.bob ?? 0) - 0.05 * (1 - k),
    turn: lerpA(0, face(DINA_STAND, DINA_OFF), ease(seg(f, DINA_UP + 8, DINA_UP + 20))), headTilt: -0.12, hair: 0.4 + Math.sin(t * 3) * 0.12, armR: ear }, expr: "senyum", talk };
}

function reza(f: number): State {
  const t = f / 30;
  const talk = talking("reza", f);
  if (f >= END_CARD) return HIDDEN;
  const near = ease(seg(f, SLIDE, SLIDE + 14));
  const pos = lerp3(REZA_SEAT, REZA_NEAR, near);
  const toApri = Math.max(hears(f, "apri"), said(f, "d02"), said(f, "d09"), said(f, "d11"), near);
  const toDina = Math.max(hears(f, "dina"), pulse(f, RING, DINA_UP + 4, 8)) * (1 - toApri);
  const follow = pulse(f, DINA_UP + 14, SLIDE - 4, 8);        // watches her go, then turns
  const call = pulse(f, S("d07") - 4, EGGS + 14, 6);          // hails the seller, arm high
  const waveOff = pulse(f, S("d09") - 2, W("d09", "Tadi"), 6);
  const nod = bump(f, S("d11"), 12) + bump(f, W("d11", "Tiga"), 12);
  let expr: Expr = "senyum";
  if (f >= W("d07", "telurnya") - 4 && f < E("d07") + 8) expr = "ketawa";
  if (f >= W("d10", "jangan") && f < E("d10") + 4) expr = "kaget";
  if (f >= S("d11") - 4 && f < W("d11", "Tiga")) expr = "netral";
  if (f >= SLIDE - 2) expr = "netral";
  return { vis: true, pos: [pos[0], bump(f, SLIDE, 14) * 0.05, pos[2]], pose: {
    ...idlePose(t, 3), ...SIT, bob: -0.08 + bump(f, S("d07"), 10) * 0.04,
    turn: -0.22 * toApri * (1 - near) - 0.32 * near - 0.2 * call, lean: 0.08 * near, leanFwd: 0.16 * said(f, "d02") + 0.12 * near + 0.1 * call,
    headTurn: -((0.6 - 0.15 * near) * toApri + 0.5 * toDina) * (1 - follow) * (1 - call) + 0.6 * follow - 0.45 * call,
    headNod: 0.12 * nod, headTilt: 0.1 * said(f, "d02") + 0.12 * ease(seg(f, S("d15") - 8, S("d15"))), hair: 0.3 + Math.sin(t * 1.8) * 0.06,
    armL: { swing: 0.4 + 0.1 * call, raise: 0.05 + 2.3 * call + call * Math.sin(t * 12) * 0.18, bend: 0.8 - 0.55 * call },
    armR: { swing: 0.4 + 0.5 * waveOff, raise: 0.05 + 0.55 * waveOff + waveOff * Math.sin(t * 14) * 0.25, bend: 0.8 + 0.2 * waveOff },
  }, expr, talk };
}

const DIRECT: Record<Who, (f: number) => State> = { apri, dina, reza };

// ---------- shots ----------
type Cam = { pos: V3; look: V3; fov: number };
type Shot = { from: number; a: Cam; b?: Cam; who?: Who; follow?: Who; lock?: boolean };
/** camera `dist` away from `target` at yaw `ang` (same convention as `face`), lens at height `y` */
const around = (target: V3, ang: number, dist: number, y: number, lookY: number, fov: number): Cam => ({
  pos: [target[0] + Math.sin(ang) * dist, y, target[2] + Math.cos(ang) * dist], look: [target[0], lookY, target[2]], fov,
});
const push = (c: Cam, k = 0.9): Cam => ({ ...c, pos: lerp3(c.look, c.pos, k) as V3 });

const CART_CAM: Cam = { pos: [-2.5, 1.75, 6.6], look: [-2.5, 1.5, 0.3], fov: 38 };     // the cart and its seller
const TRIO: Cam = { pos: [0.6, 1.75, 9.1], look: [0.6, 1.4, -1.1], fov: 40 };          // all three on the bench
const WHISPER: Cam = { pos: [-1.5, 1.7, 5.7], look: [-1.5, 1.5, -0.7], fov: 40 };      // Apri and the seller
const TWO: Cam = { pos: [-0.2, 1.7, 7.0], look: [-0.2, 1.45, -1.1], fov: 36 };                // Apri and Reza, once Dina has left
const apriCU = (ang: number, d: number) => around(APRI_SEAT, ang, d, 1.7, 1.5, 30);
const rezaCU = (at: V3, ang: number, d: number, lookY = 1.62) => around(at, ang, d, 1.85, lookY, 30);
// once Reza has slid over, both lean: aim a little to the outside of each so the other one stays out of the close-up
const APRI_LATE: V3 = [APRI_SEAT[0] - 0.22, 0, APRI_SEAT[2]];
const REZA_LATE: V3 = [REZA_NEAR[0] - 0.1, 0, REZA_NEAR[2]];
const RAW_SHOTS: Shot[] = [
  { from: 0, lock: true, a: CART_CAM },                                               // hidden behind the calculator
  { from: CUT1, lock: true, a: CART_CAM, b: TRIO },                                   // tek-tek, then pan to the bench
  { from: REZA_CU, who: "reza", a: rezaCU(REZA_SEAT, -0.3, 5.3), b: rezaCU(REZA_SEAT, -0.3, 5.0) },
  { from: S("d03") - 4, who: "apri", a: apriCU(0.25, 4.5), b: apriCU(0.25, 4.2) },
  { from: LEAN - 2, lock: true, a: WHISPER, b: push(WHISPER, 0.93) },
  { from: S("d05") - 4, who: "dina", a: around(DINA_SEAT, -0.25, 4.5, 1.72, 1.55, 30) },
  { from: S("d06") - 4, who: "apri", a: apriCU(0.2, 4.6), b: apriCU(0.2, 4.1) },
  { from: S("d07") - 6, who: "reza", a: rezaCU(REZA_SEAT, -0.2, 5.9, 1.8), b: rezaCU(REZA_SEAT, -0.2, 5.6, 1.8) },
  { from: EGGS, who: "apri", a: apriCU(0.1, 5.3), b: apriCU(0.1, 4.8) },
  { from: CALC2_IN, lock: true, a: TRIO },
  { from: CALC2_OUT, lock: true, a: TRIO, b: push(TRIO, 0.94) },
  { from: S("d09") - 2, who: "reza", a: rezaCU(REZA_SEAT, -0.3, 5.2) },
  { from: PAID + 2, who: "apri", a: apriCU(0.25, 4.5), b: apriCU(0.25, 4.1) },
  { from: S("d11") - 4, who: "reza", a: rezaCU(REZA_SEAT, -0.3, 5.2), b: rezaCU(REZA_SEAT, -0.3, 4.9) },
  { from: E("d11") + 2, who: "apri", a: apriCU(0.0, 4.4) },
  { from: CALC3_IN, lock: true, a: TRIO },
  { from: CALC3_OUT, who: "dina", a: around([DINA_SEAT[0] - 0.16, 0, DINA_SEAT[2]], 0.0, 5.1, 1.75, 1.6, 30) },   // room for the phone at her ear
  { from: DINA_UP - 2, lock: true, a: TRIO },
  { from: SLIDE - 2, lock: true, a: TWO, b: push(TWO, 0.93) },
  { from: S("d14") - 3, who: "apri", a: around(APRI_LATE, 0.15, 4.7, 1.7, 1.5, 30), b: around(APRI_LATE, 0.15, 4.4, 1.7, 1.5, 30) },
  { from: HUSH + 2, who: "reza", a: rezaCU(REZA_LATE, -0.25, 5.4), b: rezaCU(REZA_LATE, -0.25, 4.5) },
  { from: FREEZE, lock: true, a: around(APRI_LATE, 0.05, 4.9, 1.65, 1.42, 30), b: around(APRI_LATE, 0.05, 4.2, 1.65, 1.42, 30) },   // straight on: clear of the cart on one side and of Reza on the other
];
/* ---- auto-dodge: keep every shot clear of the wall and of other actors' heads, and in front of its subject ----
   Rotates a shot's camera around its look point (smallest yaw that works at three sample frames). */
const WHO_ALL: Who[] = ["apri", "dina", "reza"];
const camOk = (c: Cam, f: number, strict: boolean, who?: Who) => {
  const [cx, cy, cz] = c.pos;
  if (cz < -1.4) return false;                                        // behind the kos wall
  if (cx > -4.0 && cx < -1.2 && cz < 1.6) return false;               // inside the cart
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
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].from : KOS_EP3_FRAMES;
  return { s, k: seg(f, s.from, end) };
};
const KICKS: [number, number][] = [[S("d05") - 2, 0.3], [EGGS + 2, 0.5], [SLIDE + 12, 0.3], [W("d15", "Dina") + 4, 0.25]];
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
  { at: REZA_CU + 4, name: "REZA", sub: "saingan (katanya)", color: "#4f9fe0" },
  { at: S("d03") + 2, name: "APRI", sub: "nunggak kos 3 bulan", color: "#f08a3c", dur: 50 },
  { at: S("d05") + 1, name: "DINA", sub: "penghuni baru", color: "#e57aa0", dur: 46 },
];

// ---------- 3D set ----------
const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
const glowMat = (color: string) => new THREE.MeshBasicMaterial({ color, fog: false });
/** canvas texture for a plane `ratio` times wider than tall: `draw` works in a (512 * ratio) x 512 space */
const wideTex = (key: string, ratio: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) =>
  clothTex(key, (g, s) => { g.save(); g.scale(1 / ratio, 1); draw(g, s * ratio, s); g.restore(); }, 512);

const KX = -1.1, KZ = -8.6;   // courtyard (x, z) -> street (KX - z, KZ + x): the gate ends up at x = -5.45..-1.9, z = -2
export function buildStreet() {
  const root = new THREE.Group();
  const add = <T extends THREE.Object3D>(o: T) => { root.add(o); return o; };

  // ---- the kos, seen from outside its gate ----
  const kos = buildKos();
  for (const c of [...kos.root.children]) if (Math.abs(c.position.x - 10) < 0.01) kos.root.remove(c);   // neighbours that would stand in the road
  // the courtyard set only has a facade: give the building a body and a back roof, so its end wall can face the street
  kos.root.add(box(14, 6.6, 3, toon("#a6dccb"), 0, 3.3, -6.17));
  const backRoof = box(15, 0.16, 3.6, toon("#c9643c"), 0, 6.88, -6.9); backRoof.rotation.x = -0.32; kos.root.add(backRoof);
  const lit = glowMat("#ffd98a");
  for (const [x, y] of [[-4.6, 4.9], [1.55, 4.9], [4.6, 1.75], [-1.55, 1.75]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.8), lit); p.position.set(x + 1.05, y, -4.27); kos.root.add(p);
  }
  const endWin = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.0), lit); endWin.position.set(7.02, 4.7, -6.2); endWin.rotation.y = Math.PI / 2; kos.root.add(endWin);
  const holder = new THREE.Group();
  holder.rotation.y = -Math.PI / 2; holder.position.set(KX, -0.03, KZ); holder.add(kos.root);
  add(holder);

  // ---- road, fence beyond the kos ----
  const road = add(new THREE.Mesh(new THREE.PlaneGeometry(70, 17), toon("#4b4d68")));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 6.66); road.receiveShadow = true;
  add(box(40, 0.05, 0.28, toon("#6c6a80"), 0, 0.025, -1.7));                               // gutter along the wall
  for (let x = -14; x <= 14; x += 3.4) add(box(1.5, 0.012, 0.14, toon("#8b8da6"), x, 0.006, 5.2));   // lane marks
  const fence = toon("#e8dccb");
  add(box(13.4, 2.3, 0.3, fence, 13.3, 1.12, -2.0));
  add(box(12, 2.3, 0.3, fence, -15.7, 1.12, -2.0));

  // ---- signboard over the gate ----
  const gx = KX - 2.575;
  const board = wideTex("ep3-kos-sign", 4.2, (g, w, h) => {
    g.fillStyle = "#fdf6e6"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#2f7a64"; g.fillRect(0, 0, w, h * 0.16); g.fillRect(0, h * 0.84, w, h * 0.16);
    g.fillStyle = "#2f7a64"; g.font = `bold ${h * 0.5}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("KOS BU ENDANG", w / 2, h * 0.52);
  });
  add(box(2.7, 0.7, 0.08, toon("#2f7a64"), gx, 3.0, -2.0));
  const bp = add(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.62), toon("#ffffff", { map: board }))); bp.position.set(gx, 3.0, -1.955);
  for (const dx of [-1.25, 1.25]) add(box(0.08, 0.5, 0.08, toon("#2f7a64"), gx + dx, 2.5, -2.0));

  // ---- hand-painted warning on the wall behind the bench ----
  const warn = wideTex("ep3-warn", 8, (g, w, h) => {
    g.fillStyle = "#e8dccb"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#c8493e"; g.font = `bold ${h * 0.62}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("DILARANG PARKIR", w / 2, h * 0.4);
    g.fillStyle = "#4a3a32"; g.font = `bold ${h * 0.24}px sans-serif`; g.fillText("DI DEPAN PAGAR  ·  KECUALI NASI GORENG", w / 2, h * 0.85);
  });
  const wp = add(new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.525), toon("#ffffff", { map: warn }))); wp.position.set(0.95, 1.88, -1.845);

  // ---- long bench against the wall ----
  const bench = new THREE.Group(); bench.position.set(0.6, 0, -1.15);
  bench.add(mesh(rbox(4.3, 0.1, 0.55, 0.03), toon("#b98352"), 0, 0.46, 0));
  for (const x of [-1.95, 0, 1.95]) for (const z of [-0.2, 0.2]) bench.add(box(0.08, 0.44, 0.08, toon("#7a5230"), x, 0.22, z));
  add(bench);

  // ---- street lamp ----
  const steel = toon("#3d4258");
  add(mesh(cyl(0.06, 0.09, 4.7, 12), steel, 3.1, 2.35, -1.72));
  add(box(0.07, 0.07, 1.2, steel, 3.1, 4.66, -1.2));
  add(box(0.34, 0.1, 0.5, steel, 3.1, 4.6, -0.7));
  add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.4), glowMat("#fff0c0"))).position.set(3.1, 4.53, -0.7);

  // ---- sky ----
  const moon = add(new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), glowMat("#fff3cf"))); moon.position.set(-6.5, 15.5, -44);
  const starG = new THREE.CircleGeometry(1, 8), starM = glowMat("#cfd8ff");
  for (let i = 0; i < 70; i++) {
    const r = (n: number) => { const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
    const s = add(new THREE.Mesh(starG, starM)); s.position.set(-34 + r(1) * 68, 7 + r(2) * 26, -46); s.scale.setScalar(0.05 + r(3) * 0.09);
  }

  // ---- nasi goreng cart (wok at its +x end, toward the bench) ----
  const cart = new THREE.Group(); cart.position.set(...CART);
  const blue = toon("#2e86c1"), trim = toon("#f4c542"), wood = toon("#9b6a43"), dark = toon("#25252b");
  cart.add(box(2.0, 0.7, 0.85, blue, 0, 0.95, 0));
  cart.add(box(2.1, 0.06, 0.95, wood, 0, 1.33, 0));
  const sign = wideTex("ep3-cart-sign2", 3.2, (g, w, h) => {
    g.fillStyle = "#2e86c1"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#f4c542"; g.lineWidth = h * 0.06; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1);
    g.fillStyle = "#fff"; g.font = `bold ${h * 0.27}px sans-serif`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("NASI GORENG", h * 0.2, h * 0.36);
    g.fillStyle = "#ffe08a"; g.font = `bold ${h * 0.17}px sans-serif`; g.fillText("keliling · pedas boleh", h * 0.2, h * 0.72);
    // price burst
    const cx = w - h * 0.52, cy = h * 0.5;
    g.fillStyle = "#e5283c"; g.beginPath();
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = h * (i % 2 ? 0.34 : 0.44); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    g.closePath(); g.fill();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.font = `bold ${h * 0.3}px sans-serif`; g.fillText("15rb", cx, cy + h * 0.02);
  });
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 0.6), toon("#ffffff", { map: sign })); sp.position.set(0, 0.95, 0.43); cart.add(sp);
  for (const z of [-0.47, 0.47]) {
    const wh = mesh(cyl(0.4, 0.4, 0.07, 24), dark, -0.35, 0.4, z); wh.rotation.x = Math.PI / 2; cart.add(wh);
    const hub = mesh(cyl(0.12, 0.12, 0.09, 16), toon("#b9bcc6"), -0.35, 0.4, z); hub.rotation.x = Math.PI / 2; cart.add(hub);
  }
  for (const z of [-0.3, 0.3]) cart.add(box(0.07, 0.6, 0.07, wood, 0.85, 0.3, z));
  for (const z of [-0.38, 0.38]) cart.add(box(0.6, 0.05, 0.05, wood, -1.3, 1.1, z));
  // glass case with eggs, greens and plates
  cart.add(box(1.0, 0.55, 0.8, toon("#cfe9f5", { transparent: true, opacity: 0.28, key: "ep3-glass" }), -0.5, 1.64, 0));
  cart.add(box(1.06, 0.05, 0.86, trim, -0.5, 1.93, 0));
  for (let i = 0; i < 6; i++) { const e = mesh(sphere(0.065), toon("#fbf6ea"), -0.85 + (i % 3) * 0.15, 1.44 + Math.floor(i / 3) * 0.1, 0.18 - Math.floor(i / 3) * 0.04); e.scale.set(1, 1.25, 1); cart.add(e); }
  cart.add(mesh(sphere(0.16), toon("#4fae5a"), -0.3, 1.5, 0.1));
  for (let i = 0; i < 4; i++) cart.add(mesh(cyl(0.16, 0.12, 0.025, 20), toon("#f7f3ea"), -0.6, 1.38 + i * 0.03, -0.2));
  // roof on four posts
  for (const x of [-0.98, 0.98]) for (const z of [-0.4, 0.4]) cart.add(box(0.05, 1.05, 0.05, wood, x, 1.88, z));
  cart.add(box(2.3, 0.07, 1.1, toon("#e94b4b"), 0, 2.44, 0));
  cart.add(box(2.3, 0.12, 0.03, trim, 0, 2.36, 0.55));
  // burner, wok, rice
  cart.add(mesh(cyl(0.2, 0.24, 0.12, 20), dark, 0.55, 1.42, -0.05));
  const wok = mesh(sphere(0.36), dark, 0.55, 1.56, -0.05); wok.scale.set(1, 0.32, 1); cart.add(wok);
  const rice = mesh(sphere(0.24), toon("#e0a04a"), 0.55, 1.62, -0.05); rice.scale.set(1, 0.3, 1); cart.add(rice);
  // bulb under the roof
  cart.add(box(0.012, 0.22, 0.012, dark, 0.15, 2.3, 0.3));
  const bulb = new THREE.Mesh(sphere(0.075), glowMat("#fff3c2")); bulb.position.set(0.15, 2.16, 0.3); cart.add(bulb);
  add(cart);

  // ---- the seller: a faceless silhouette behind the wok ----
  const seller = new THREE.Group(); seller.position.set(...SELLER);
  const sil = toon("#2a2d47"), sil2 = toon("#1c1e33");
  for (const x of [-0.14, 0.14]) seller.add(mesh(cyl(0.12, 0.12, 0.95, 12), sil2, x, 0.48, 0));
  const upper = new THREE.Group(); upper.position.y = 0.95; seller.add(upper);
  upper.add(mesh(rbox(0.64, 0.78, 0.44, 0.18), sil, 0, 0.36, 0));
  upper.add(mesh(rbox(0.5, 0.1, 0.36, 0.04), toon("#8d93b5"), 0, 0.76, 0.03));        // towel round his neck
  const head = mesh(sphere(0.3), toon("#3a3550"), 0, 1.08, 0); head.scale.set(1.08, 1, 1); upper.add(head);
  upper.add(mesh(cyl(0.3, 0.32, 0.15, 20), sil2, 0, 1.3, 0));
  upper.add(box(0.36, 0.04, 0.24, sil2, 0, 1.24, 0.3));                               // cap brim
  const arm = new THREE.Group(); arm.position.set(0.34, 0.66, 0.05); upper.add(arm);
  arm.add(mesh(cyl(0.09, 0.08, 0.55, 12), sil, 0, -0.26, 0));
  const spat = box(0.035, 0.035, 0.5, toon("#b9bcc6"), 0, -0.52, 0.2); arm.add(spat);
  arm.add(box(0.12, 0.02, 0.14, toon("#b9bcc6"), 0, -0.52, 0.5));
  const arm2 = mesh(cyl(0.09, 0.08, 0.55, 12), sil, -0.36, 0.42, 0.1); arm2.rotation.x = -0.5; upper.add(arm2);
  add(seller);

  // ---- empty plates on their laps after the meal ----
  const mkPlate = (at: V3) => {
    const g = new THREE.Group(); g.position.set(at[0], 0.74, at[2] + 0.44);
    g.add(mesh(cyl(0.2, 0.13, 0.035, 24), toon("#f7f3ea")));
    g.add(mesh(cyl(0.15, 0.12, 0.012, 24), toon("#e9e2d2"), 0, 0.016, 0));
    const spoon = mesh(rbox(0.035, 0.012, 0.22, 0.005), toon("#b9bcc6"), 0.04, 0.03, 0); spoon.rotation.y = 0.5; g.add(spoon);
    for (const [x, z] of [[-0.06, 0.04], [0.02, -0.07], [-0.02, 0.08]]) g.add(mesh(sphere(0.014), toon("#e0a04a"), x, 0.028, z));
    g.rotation.x = 0.12;
    return add(g);
  };
  const plates = [mkPlate(APRI_SEAT), mkPlate(DINA_SEAT), mkPlate(REZA_SEAT)];

  return { root, cart, seller, upper, arm, plates };
}

/** Apri's 20 ribu, held in his left hand */
function buildNote() {
  const tex = wideTex("ep3-note", 2.1, (g, w, h) => {
    g.fillStyle = "#7fc98a"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#2f7a4a"; g.lineWidth = h * 0.08; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12);
    g.fillStyle = "#a9e0b0"; g.beginPath(); g.arc(h * 0.45, h * 0.5, h * 0.24, 0, 7); g.fill();
    g.fillStyle = "#1f5a36"; g.font = `bold ${h * 0.46}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("20000", w * 0.62, h * 0.52);
  });
  const g = new THREE.Group();
  g.position.set(0, -0.3, 0.05);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.22), toon("#ffffff", { map: tex, side: THREE.DoubleSide }));
  p.position.set(0, 0.12, 0.12); p.rotation.x = 1.15; p.castShadow = true;
  g.add(p);
  return g;
}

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

export const NIGHT = "#10152f";
const Scene: React.FC<{ f: number }> = ({ f }) => {
  const world = useMemo(() => buildStreet(), []);
  const cast = useMemo(() => ({ apri: new Warga(APRI), dina: new Warga({ ...DINA, prop: "hp" }), reza: new Warga({ ...REZA, prop: null }) }) as Record<Who, Warga>, []);
  const note = useMemo(() => { const n = buildNote(); cast.apri.foreL.add(n); return n; }, [cast]);
  const key = useMemo(() => {
    // the street lamp: warm, low and frontal so the toon ramp does not split the faces
    const l = new THREE.DirectionalLight("#ffd9a8", 2.0);
    l.position.set(4, 5.5, 9);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera as THREE.OrthographicCamera;
    c.left = -10; c.right = 10; c.top = 10; c.bottom = -10; c.near = 0.5; c.far = 40;
    l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; l.shadow.radius = 4;
    return l;
  }, []);
  const fx = useMemo(() => ({
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.55, luminanceThreshold: 0.82, mipmapBlur: true }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
  }), []);

  (Object.keys(cast) as Who[]).forEach((k, i) => {
    const w = cast[k];
    const st = DIRECT[k](f);
    w.root.visible = st.vis;
    if (!st.vis) return;
    w.root.rotation.set(0, 0, 0);
    w.setPose(st.pose);
    w.root.position.set(...st.pos);
    const stare = k === "apri" && f >= W("d15", "suka");
    w.setFace(st.expr, st.talk, st.expr === "ketawa" || stare ? 0 : blinkAt(f, i));
    if (st.tea !== undefined) w.setTea(st.tea);
    w.root.updateMatrixWorld(true);
  });
  cast.dina.handR.visible = f >= RING;
  note.visible = f >= NOTE_UP && f < CALC3_IN;
  world.plates.forEach((p) => { p.visible = f >= CALC2_OUT && f < CALC3_IN; });

  // the seller: tek-tek on the wok when the scene opens and when the extra eggs are ordered, otherwise a slow stir
  const tek = (at: number) => [0, 9, 18, 22].reduce((m, d) => Math.max(m, bump(f, at + d, 6)), 0);
  const tap = Math.max(tek(CUT1 + 1), tek(E("d07") + 5));
  const listen = pulse(f, LEAN + 6, E("d04") + 4, 8);
  world.arm.rotation.set(-0.95 + Math.sin(f * 0.16) * 0.1 * (1 - listen) - tap * 0.3, 0, -0.1 + Math.cos(f * 0.16) * 0.12 * (1 - listen));
  world.upper.rotation.set(0.12 - 0.08 * listen, 0.25 * listen, -0.14 * listen);

  return (
    <>
      <CamRig f={f} />
      <hemisphereLight args={["#93a4f0", "#2b2745", 1.15]} />
      <primitive object={key} />
      <directionalLight args={["#7f95ff", 1.3]} position={[-7, 6, -8]} />
      <pointLight args={["#ffc778", 9, 9, 2]} position={[CART[0] + 0.15, 2.05, CART[2] + 0.75]} />
      <pointLight args={["#ffd9a0", 26, 13, 2]} position={[3.1, 4.3, -0.5]} />
      <primitive object={world.root} dispose={null} />
      {(Object.keys(cast) as Who[]).map((k) => <primitive key={k} object={cast[k].root} dispose={null} />)}
      <EffectComposer multisampling={4}>
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
      </EffectComposer>
    </>
  );
};

// ---------- overlays ----------
/* ---- the phone calculator: opens the episode, then comes back twice ---- */
type Row = { label: string; amount: number; at: number; strike?: number; text?: string };
const rupiah = (n: number) => (n < 0 ? "− " : "") + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const NASGOR: Row[] = [
  { label: "uang di dompet", amount: 20000, at: -99 },
  { label: "nasgor Dina", amount: -15000, at: 0 },
  { label: "nasgor Reza", amount: -15000, at: 6 },
];
const CALCS: { from: number; to: number; rows: Row[] }[] = [
  { from: 0, to: CUT1, rows: [...NASGOR, { label: "nasgor aku", amount: -15000, at: 12 }] },
  { from: CALC2_IN, to: CALC2_OUT, rows: [
    ...NASGOR.map((r) => ({ ...r, at: -99 })),
    { label: "nasgor aku", amount: -15000, at: -99, strike: 10 },
    { label: "nasi putih aja", amount: -5000, at: 10 },
    { label: "telur ×3 (kata Reza)", amount: -15000, at: 34 },
    { label: "es teh ×3", amount: -9000, at: 56 },
  ] },
  { from: CALC3_IN, to: CALC3_OUT, rows: [
    { label: "uang di dompet", amount: 20000, at: -99 },
    { label: "es teh ×3", amount: -3000, at: 2 },
    { label: "harga diri", amount: 0, at: 22, text: "− 100%" },
  ] },
];
const KEYS = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", "000", "=", "+"];
const Calc: React.FC<{ f: number }> = ({ f }) => {
  const c = CALCS.find((x) => f >= x.from && f < x.to);
  if (!c) return null;
  const k = f - c.from;
  const on = (r: Row) => clamp01((k - r.at) / 5);
  const off = (r: Row) => (r.strike === undefined ? 0 : clamp01((k - r.strike) / 5));
  const total = Math.round(c.rows.reduce((s, r) => s + r.amount * on(r) * (1 - off(r)), 0) / 500) * 500;
  const events = c.rows.flatMap((r) => (r.at >= 0 ? [r.at] : []));
  const last = events.filter((e) => k >= e).pop();
  const d = last === undefined ? 99 : k - last;
  const neg = total < 0;
  const shakeX = neg && d < 12 ? Math.sin(d * 2.4) * (1 - d / 12) * 18 : 0;
  const pop = d < 8 ? 1 + Math.sin((d / 8) * Math.PI) * 0.12 : 1;
  const level = clamp01((total + 45000) / 65000);
  const pressed = d < 5 ? (total > 0 && c.from === CALC3_IN ? "=" : "−") : "";
  const fade = interpolate(f, [c.to - 3, c.to], [1, 0.6], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#12101a", fontFamily, opacity: fade }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 42%, ${neg ? "rgba(255,60,80,0.16)" : "rgba(80,220,140,0.14)"} 0%, rgba(0,0,0,0) 60%)` }} />
      <div style={{ position: "absolute", top: 170, left: 70, right: 70, display: "flex", alignItems: "baseline", gap: 20 }}>
        <div style={{ fontWeight: 700, fontSize: 48, color: "#fff" }}>Kalkulator</div>
        <div style={{ fontWeight: 600, fontSize: 34, color: "#8e879f" }}>mode: akhir bulan</div>
      </div>
      {/* the sum, one row per item */}
      <div style={{ position: "absolute", top: 270, left: 70, right: 70, display: "flex", flexDirection: "column", gap: 10 }}>
        {c.rows.map((r, i) => {
          const a = on(r), x = off(r);
          if (a <= 0) return null;
          return (
            <div key={i} style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", opacity: a * (1 - x * 0.62), transform: `translateX(${(1 - a) * 60}px)` }}>
              <div style={{ fontWeight: 600, fontSize: 46, color: "#a9a3b8", textDecoration: x > 0.5 ? "line-through" : "none" }}>{r.label}</div>
              <div style={{ fontWeight: 700, fontSize: 84, color: r.text ? "#ff8fb3" : r.amount > 0 ? "#fff" : "#ffd0d0", textDecoration: x > 0.5 ? "line-through" : "none" }}>{r.text ?? rupiah(r.amount)}</div>
            </div>
          );
        })}
      </div>
      {/* what is left, with the es teh meter */}
      <div style={{ position: "absolute", top: 1062, left: 70, right: 70, height: 6, borderRadius: 3, background: "#3a3548" }} />
      <div style={{ position: "absolute", top: 1084, left: 70, right: 70, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width={110} height={170} viewBox="0 0 110 170">
            <defs><clipPath id="ep3cup"><path d="M14,30 L96,30 L84,160 L26,160 Z" /></clipPath></defs>
            <rect x={0} y={30 + 130 * (1 - level)} width={110} height={140} fill="#c4722e" clipPath="url(#ep3cup)" />
            <path d="M14,30 L96,30 L84,160 L26,160 Z" fill="rgba(255,255,255,0.08)" stroke="#e9e4f2" strokeWidth={6} strokeLinejoin="round" />
            <path d="M66,4 L58,150" stroke="#f08a3c" strokeWidth={8} strokeLinecap="round" />
          </svg>
          <div style={{ fontWeight: 700, fontSize: 46, color: "#a9a3b8" }}>SISA</div>
        </div>
        <div style={{ fontWeight: 700, fontSize: 168, lineHeight: 1, color: neg ? "#ff4d5e" : "#5fe08a", transform: `translateX(${shakeX}px) scale(${pop})`, transformOrigin: "right center", textShadow: neg ? "0 0 40px rgba(255,60,80,0.5)" : "0 0 40px rgba(80,220,140,0.4)" }}>{rupiah(total)}</div>
      </div>
      {/* keypad */}
      <div style={{ position: "absolute", top: 1330, left: 70, right: 70, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 18, opacity: 0.55 }}>
        {KEYS.map((key) => (
          <div key={key} style={{ height: 96, borderRadius: 30, background: key === pressed ? "#f08a3c" : "#231f30", color: key === pressed ? "#fff" : "#7b7590", fontWeight: 700, fontSize: 50, display: "flex", alignItems: "center", justifyContent: "center" }}>{key}</div>
        ))}
      </div>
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
    <div style={{ position: "absolute", top: 210, left: 60, transform: `scale(${inS}) rotate(-3deg)`, transformOrigin: "left center", opacity: out, fontFamily }}>
      <div style={{ display: "inline-block", background: c.color, color: "#fff", fontWeight: 700, fontSize: 64, padding: "6px 26px", borderRadius: 18, boxShadow: "0 8px 0 rgba(0,0,0,0.18)" }}>{c.name}</div>
      <div style={{ marginTop: 10, display: "inline-block", background: "#fff", color: "#3a2333", fontWeight: 600, fontSize: 36, padding: "6px 20px", borderRadius: 14, boxShadow: "0 6px 0 rgba(0,0,0,0.12)" }}>{c.sub}</div>
    </div>
  );
};

const NAMES: Record<Who, string> = { apri: "APRI", dina: "DINA", reza: "REZA" };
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
        <div style={{ display: "inline-block", fontWeight: 700, fontSize: 44, color: "#3a2333", background: "#ffd85c", padding: "6px 24px", borderRadius: 14 }}>BAGIAN 4</div>
        <div style={{ marginTop: 22, fontWeight: 700, fontSize: 112, lineHeight: 1.08, color: "#fff", padding: "0 60px" }}>Password<br />WiFi</div>
      </div>
      <div style={{ marginTop: 70, opacity: q, transform: `translateY(${(1 - q) * 20}px)`, fontWeight: 700, fontSize: 50, lineHeight: 1.25, color: "#ffd1e3", padding: "0 80px" }}>
        Apri harus jujur atau gengsi?<br />Komen 👇
      </div>
      <div style={{ marginTop: 40, opacity: fo, fontWeight: 600, fontSize: 38, color: "rgba(255,255,255,0.75)" }}>follow biar nggak ketinggalan!</div>
    </AbsoluteFill>
  );
};

// ---------- audio ----------
const sfx = (name: string) => staticFile(`sfx/kos/${name}.wav`);
const SFX: [number, string, number][] = [
  [0, "pop", 0.4], [6, "pop", 0.4], [12, "pop", 0.4], [14, "thud", 0.6],
  [CUT1, "tektek", 0.6], [LEAN, "whoosh", 0.3], [S("d05") - 3, "pop", 0.4], [W("d06", "ekonomis") - 3, "ding", 0.3],
  [EGGS, "kick", 0.45], [E("d07") + 4, "tektek", 0.5],
  [CALC2_IN + 10, "chime", 0.3], [CALC2_IN + 34, "thud", 0.55], [CALC2_IN + 56, "thud", 0.6], [CALC2_IN + 58, "srooot", 0.45],
  [PAID, "chime", 0.45], [ESTEH + 8, "pop", 0.35], [PAY, "whoosh", 0.35], [CALC3_IN + 2, "ding", 0.5], [CALC3_IN + 22, "thud", 0.4],
  [RING, "ding", 0.4], [RING + 8, "ding", 0.4], [DINA_UP, "whoosh", 0.25], [SLIDE, "creak", 0.5], [SLIDE + 2, "whoosh", 0.35],
  [HUSH, "scratch", 0.6], [END_CARD, "sting", 0.75],
  ...NAME_CARDS.map((n) => [n.at, "pop", 0.4] as [number, string, number]),
];

export const KosEp3: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const vol = (base: number, len: number, fadeIn = 20, fadeOut = 15) => (fr: number) => base * interpolate(fr, [0, fadeIn, len - fadeOut, len], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  // the last two shots close in: a darker vignette around Reza's question and Apri's frozen face
  const tense = interpolate(frame, [HUSH, HUSH + 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: NIGHT }}>
      <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 38, near: 0.1, far: 200 }}
        onCreated={({ scene }) => { scene.background = new THREE.Color(NIGHT); scene.fog = new THREE.Fog(NIGHT, 26, 62); }}>
        <Scene f={frame} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 46%, rgba(8,10,35,0) ${52 - tense * 14}%, rgba(8,10,35,${0.42 + tense * 0.3}) 100%)` }} />
      <Calc f={frame} />
      <div style={{ display: frame >= END_CARD ? "none" : "block", position: "absolute", top: 70, left: 50, fontFamily, fontWeight: 700, fontSize: 36, color: "#fff", background: "rgba(47,122,100,0.92)", padding: "10px 24px", borderRadius: 18 }}>
        Kos Bu Endang · Bagian 3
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
      {/* music from the first tek-tek until Reza leans in; then nothing */}
      <Sequence from={CUT1} durationInFrames={HUSH - CUT1}>
        <Audio src={sfx("bgm")} volume={vol(0.12, HUSH - CUT1, 12, 2)} />
      </Sequence>
    </AbsoluteFill>
  );
};
