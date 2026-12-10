// "Kos Bu Endang" Bagian 4: "Password WiFi" (naskah di KOS-BU-ENDANG-S1.md). 1080x1920, 30 fps.
// Timing comes from voice_ep4.json (tools/voice_kos_ep4.py). Same engine as Episode2/3 (global blocking per actor,
// shots only choose the camera, auto-dodge, name cards, tea meter).
// Two worlds share the origin and are switched by visibility: the night street of Bagian 3 (flashback, "Semalam...")
// and the courtyard by day. New here: the phone's WiFi list (hook and the second rename), the password panel that
// sits beside Apri while he types, and Bu Endang's chat on Dina's phone.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { ADIT, APRI, BU_ENDANG, DINA, REZA } from "../warga/cast";
import { Expr } from "../warga/face";
import { ArmPose, Pose, Warga, blinkAt, cyl, idlePose, mesh, rbox, toon, walkPose } from "../warga/rig";
import { buildKos } from "./set";
import { buildBoard } from "./EpisodeV3";
import { NIGHT, buildStreet } from "./Episode3";
import voice from "./voice_ep4.json";

const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });

export const KOS_EP4_FRAMES = voice.total;

type V3 = [number, number, number];
type Who = "apri" | "adit" | "dina" | "reza" | "endang";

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

const talking = (who: Who, f: number) => {
  for (const l of voice.lines) {
    if (l.who !== who || f < l.start - 1 || f > l.end + 1) continue;
    for (const w of l.words) if (f >= w.f && f <= w.e) return (f - w.f) % 6 < 4;
  }
  return false;
};
const said = (f: number, id: string) => pulse(f, S(id) - 6, E(id) + 4, 7);

// ---------- key frames ----------
const CUT_FB = E("e01") + 10;            // WiFi list -> "Semalam..." (the bench in front of the gate, last night)
const FB_CU = W("e02", "Nggak") - 4;
const REZA_UP = E("e03") + 8;            // Reza gets up and walks to his car
const REZA_GONE = REZA_UP + 46;
const CAR = REZA_UP + 30;                // headlights sweep past
const CUT_AM = E("e04") + 12;            // morning in the courtyard
const TYPE1 = S("e05b");
const WRONG1 = E("e05b") + 5;
const TYPE2 = W("e06", "Endang");
const WRONG2 = E("e06") + 5;
const PANEL_OUT = S("e08") - 8;
const TO_ADIT = S("e08") - 4;            // cut to Adit on the bench; Apri turns to him
const COIN = W("e09", "Nih") - 3;
const GRAB = S("e10") - 10;              // the coin changes hands
const DOOR3 = S("e12") - 84;             // Dina comes out (unseen) and arrives as she speaks
const DINA_IN = S("e12") - 10;
const CHAT_IN = S("e13") - 8;            // her phone: Bu Endang's chat
const CHAT_OUT = E("e13") + 3;
const SROOT = E("e15") + 2;              // the tea is gone
const JOIN = E("e15") + 18;              // "Tersambung"
const DOOR4 = S("e16") - 18;             // Bu Endang's door
const TAPF = W("e16", "ganti");          // she taps her phone
const DROP = E("e16") + 5;               // WiFi list again: "Terputus", then the new name
const DROP_OUT = S("e17") - 3;
const STOP_BGM = S("e18") - 6;           // "Ibu serius": the music stops
const REACT = W("e18", "kamarmu") - 3;   // Apri and Dina listening
const BACK = W("e18", "Udah") - 4;
const END_CARD = E("e20") + 18;
const isFlash = (f: number) => f >= CUT_FB && f < CUT_AM;

// ---------- positions ----------
// flashback: street coordinates of Episode3 (the kos wall along z = -2, bench at z = -1.1)
const APRI_BENCH: V3 = [-0.72, 0, -1.1];
const REZA_BENCH: V3 = [0.62, 0, -1.1];
const REZA_STAND: V3 = [0.9, 0, -0.1];
const REZA_EXIT: V3 = [6.6, 0, 1.0];
// morning: courtyard coordinates (building at z = -4.5, bench at x = -2.1, gate on the right)
const APRI_AT: V3 = [-0.3, 0, 0.5];
const ADIT_SIT: V3 = [-2.75, 0.15, 0.48];   // on the bench; his legs dangle
const DINA_DOOR: V3 = [1.55, 0, -3.75];
const DINA_AT: V3 = [1.7, 0, 1.0];
const ENDANG_IN: V3 = [4.6, 0, -4.1];
const ENDANG_OUT: V3 = [4.3, 0, -2.6];

type State = { vis: boolean; pos: V3; pose: Pose; expr: Expr; talk: boolean; tea?: number };
const HIDDEN: State = { vis: false, pos: [0, -9, 0], pose: {}, expr: "netral", talk: false };
const SIT = { bob: -0.05, legL: 1.2, legR: 1.2 };

// ---------- directors ----------
// In the courtyard, left to right: Adit (bench), Apri, Dina, and Bu Endang's door far right at the back.
// Partners are cheated half toward the lens: Apri turns -0.9 to Adit, +0.85 to Dina.
function apri(f: number): State {
  const t = f / 30;
  const talk = talking("apri", f);
  if (f < CUT_FB || f >= END_CARD) return HIDDEN;
  const cup: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.4 };
  if (f < CUT_AM) {
    // last night on the bench: too proud to admit it
    const scoff = pulse(f, S("e02") - 4, E("e02") + 2, 6);
    const wave = pulse(f, W("e02", "Nggak") - 3, E("e02"), 5);
    const after = ease(seg(f, REZA_UP + 6, REZA_UP + 20));      // watches Reza go
    let expr: Expr = "panik";
    if (f >= S("e02") - 6) expr = "malas";
    if (f >= W("e02", "Gila") - 2) expr = "senyum";
    if (f >= S("e03") + 6) expr = "netral";
    if (f >= REZA_UP + 4) expr = "kaget";
    if (f >= E("e04") + 2) expr = "panik";
    return { vis: true, pos: APRI_BENCH, pose: { ...idlePose(t), ...SIT, lean: 0.1 * (1 - after), turn: 0.1 * after,
      headTurn: 0.55 * (1 - scoff) * (1 - after) - 0.35 * scoff + 0.8 * after, headTilt: -0.1 * scoff + 0.08 * after, leanFwd: 0.12 * after,
      armR: cup, armL: { swing: 0.35 + 0.5 * wave, raise: 0.08 + 0.7 * wave + wave * Math.sin(t * 13) * 0.2, bend: 0.7 + 0.5 * wave } }, expr, talk, tea: 0.45 };
  }
  // es teh meter: up when Dina arrives, down a notch with every word of the password, gone at "Semangat, ya"
  let tea = 0.35 + 0.5 * ease(seg(f, DINA_IN + 4, DINA_IN + 26));
  for (const w of ["Apri", "bayar", "kos", "tiga", "bulan"]) tea -= 0.12 * ease(seg(f, W("e13", w) + 3, W("e13", w) + 10));
  tea -= 0.1 * ease(seg(f, S("e14"), E("e14")));
  tea *= 1 - ease(seg(f, SROOT, SROOT + 20));

  // phone arm (left): high for signal -> typing at his chest -> hanging; in his pocket while he deals with Adit
  const HIGH: ArmPose = { swing: 0.3, raise: 2.3, bend: 0.2 }, TYPE: ArmPose = { swing: 0.75, raise: 0.25, bend: 0.95 }, LOW: ArmPose = { swing: 0.15, raise: 0.08, bend: 0.25 };
  const typing = ease(seg(f, TYPE1 - 14, TYPE1 - 5));
  const retry = pulse(f, WRONG1 + 3, S("e06") - 8, 6);           // back up in the air between the two tries
  const giveUp = ease(seg(f, WRONG2 + 6, WRONG2 + 16));
  let armL = mixArm(mixArm(mixArm(HIGH, TYPE, typing), HIGH, retry), LOW, giveUp);
  const coin = pulse(f, COIN, GRAB + 3, 6);                       // holds out a coin
  const palm = pulse(f, S("e11a") - 4, E("e11b") - 6, 6);         // "balikin": hand out, palm up
  armL = mixArm(armL, { swing: 1.15, raise: 0.25, bend: 0.3 }, Math.max(coin, palm));
  const shrug = pulse(f, W("e14", "password") - 3, E("e14") + 2, 6);
  armL = mixArm(armL, { swing: 0.5, raise: 0.6, bend: 1.3 }, shrug);
  const joined = ease(seg(f, JOIN - 6, JOIN + 2));                // phone out again: it connects
  armL = mixArm(armL, TYPE, joined);
  const yell = pulse(f, S("e17") - 4, E("e17") + 8, 4);
  armL = mixArm(armL, { swing: 0.4, raise: 1.9, bend: 0.5 }, yell);

  const toAdit = ease(seg(f, TO_ADIT, TO_ADIT + 10)) * (1 - ease(seg(f, DINA_IN - 2, DINA_IN + 8)));
  const toDina = ease(seg(f, DINA_IN - 2, DINA_IN + 8)) * (1 - ease(seg(f, DOOR4 + 8, DOOR4 + 18)));
  const toIbu = ease(seg(f, DOOR4 + 8, DOOR4 + 18));
  const tiptoe = (1 - typing) * (f < TYPE1 ? 1 : 0) + retry;
  const slump = Math.max(bump(f, WRONG1, 14), giveUp * (1 - toAdit) * (f < DINA_IN ? 1 : 0), ease(seg(f, SROOT, SROOT + 12)) * (1 - joined));

  let expr: Expr = "kesal";
  if (f >= S("e05") - 4) expr = "netral";
  if (f >= WRONG1) expr = "kaget";
  if (f >= WRONG1 + 12) expr = "licik";                         // idea: flatter her harder
  if (f >= S("e06") - 2) expr = "senyum";
  if (f >= WRONG2) expr = "kaget";
  if (f >= WRONG2 + 10) expr = "malas";
  if (f >= TO_ADIT + 6) expr = "netral";
  if (f >= S("e09") - 4) expr = "licik";
  if (f >= W("e10", "tahu") + 4) expr = "kaget";
  if (f >= W("e10", "Katanya")) expr = "malas";
  if (f >= E("e11b") - 14) expr = "kesal";
  if (f >= DINA_IN + 2) expr = "terpesona";
  if (f >= S("e13") - 4) expr = "senyum";
  if (f >= W("e13", "bayar")) expr = "panik";
  if (f >= W("e14", "password") - 3) expr = "senyum";             // sells it
  if (f >= S("e15") - 2) expr = "sedih";
  if (f >= SROOT + 10) expr = "nangis";
  if (f >= JOIN + 14) expr = "senyum";
  if (f >= DOOR4 + 10) expr = "kaget";
  if (f >= TAPF) expr = "panik";
  if (f >= S("e17") - 4) expr = "kaget";
  if (f >= E("e17") + 8) expr = "kesal";
  if (f >= S("e18") + 10) expr = "kaget";
  if (f >= REACT) expr = "panik";
  if (f >= W("e20", "ganteng") + 4) expr = "kaget";

  const base = idlePose(t);
  return { vis: true, pos: APRI_AT, pose: {
    ...base, bob: (base.bob ?? 0) + tiptoe * 0.06 + bump(f, WRONG1, 8) * 0.05 + bump(f, WRONG2, 8) * 0.05 + yell * 0.07, squash: (base.squash ?? 0) + slump * 0.04,
    turn: 0.05 - 0.9 * toAdit + 0.85 * toDina * (1 - 0.75 * joined * (1 - toIbu)) + 0.6 * toIbu, lean: -0.12 * coin,
    leanFwd: 0.14 * typing * (1 - retry) * (1 - giveUp) + 0.16 * slump + 0.12 * coin,
    headTurn: -0.35 * toAdit + 0.3 * toDina * (1 - joined * (1 - toIbu)) + 0.3 * toIbu, headNod: -0.22 * tiptoe + 0.2 * typing * (1 - retry) * (1 - giveUp) + 0.16 * slump + 0.14 * joined * (1 - toIbu),
    headTilt: (base.headTilt ?? 0) + 0.1 * shrug,
    armR: cup, armL,
  }, expr, talk, tea };
}

function adit(f: number): State {
  const t = f / 30;
  const talk = talking("adit", f);
  if (f < CUT_AM || f >= END_CARD) return HIDDEN;
  // on the bench with a bag of snacks, legs swinging
  const munch = Math.max(0, Math.sin(t * 7)) * (talk ? 0.15 : 1) * (f >= GRAB - 4 && f < GRAB + 20 ? 0 : 1);
  const grab = pulse(f, GRAB - 3, GRAB + 5, 4);                  // takes the coin
  const pocket = pulse(f, GRAB + 8, GRAB + 18, 4);
  const shrug = pulse(f, S("e10") + 2, W("e10", "Aku") - 2, 5);
  let expr: Expr = "senyum";
  if (f >= S("e08") - 4) expr = "licik";
  if (f >= GRAB) expr = "ketawa";
  if (f >= S("e10") - 2) expr = "netral";
  if (f >= W("e10", "Katanya") - 2) expr = "malas";
  if (f >= S("e11b") - 4) expr = "licik";
  if (f >= E("e11b") + 4) expr = "ketawa";
  if (f >= DINA_IN) expr = "senyum";
  const lookApri = ease(seg(f, S("e08") - 10, S("e08"))) * (1 - ease(seg(f, DINA_IN, DINA_IN + 10)));
  return { vis: true, pos: ADIT_SIT, pose: { ...idlePose(t, 4), bob: -0.05, legL: 0.6 + Math.sin(t * 4) * 0.3, legR: 0.6 - Math.sin(t * 4) * 0.3,
    turn: 0.2, headTurn: 0.55 * lookApri, headTilt: 0.1 + 0.12 * shrug, lean: -0.08 * grab,
    armL: { swing: 0.3 + 0.9 * grab + 0.1 * pocket, raise: 0.1 + 0.9 * grab + 0.5 * shrug, bend: 0.6 - 0.3 * grab + 1.2 * pocket + 0.8 * shrug },
    armR: { swing: 0.9 + munch * 0.5, raise: 0.2 + 0.4 * shrug, bend: 1.5 + munch * 0.7 } }, expr, talk };
}

function dina(f: number): State {
  const t = f / 30;
  const talk = talking("dina", f);
  if (f < DOOR3 + 3 || f >= END_CARD) return HIDDEN;
  const hair = 0.35 + Math.sin(t * 2) * 0.1;
  const ARRIVE = S("e12") - 4;
  if (f < ARRIVE) {
    const k = seg(f, DOOR3 + 3, ARRIVE);
    return { vis: true, pos: lerp3(DINA_DOOR, DINA_AT, ease(k) * 0.3 + k * 0.7), pose: { ...walkPose((f - DOOR3) / 18, 0.8), turn: face(DINA_DOOR, DINA_AT), headTurn: 0.1, hair: 0.35 + Math.sin(t * 3) * 0.12 }, expr: "senyum", talk };
  }
  const show = pulse(f, S("e12b") - 8, S("e14") - 4, 8);     // holds her phone up, then reads from it
  const read = pulse(f, S("e13") - 6, E("e13") + 2, 6);
  const toIbu = ease(seg(f, DOOR4 + 10, DOOR4 + 20));
  const pity = pulse(f, S("e15") - 6, SROOT + 16, 8);
  let expr: Expr = "ketawa";
  if (f >= E("e12b") + 4) expr = "senyum";
  if (f >= W("e13", "bayar") + 6) expr = "netral";
  if (f >= W("e13", "tiga")) expr = "kaget";
  if (f >= S("e13b") + 8) expr = "panik";
  if (f >= S("e14") + 6) expr = "netral";
  if (f >= S("e15") - 6) expr = "senyum";
  if (f >= DOOR4 + 10) expr = "kaget";
  if (f >= S("e17") + 6) expr = "netral";
  if (f >= REACT) expr = "kaget";
  return { vis: true, pos: DINA_AT, pose: { ...idlePose(t, 5), turn: lerpA(-0.8, 0.5, toIbu), headTurn: -0.2 * (1 - toIbu) + 0.3 * toIbu, headNod: 0.2 * read, headTilt: 0.08 + 0.16 * pity, hair,
    bob: bump(f, ARRIVE, 10) * 0.05,
    armL: { swing: 0.5 - 0.2 * pity, raise: -0.3 + 0.3 * pity, bend: 1.2 - 0.6 * pity },
    armR: { swing: 0.5 + 0.6 * show, raise: -0.3 + 0.4 * show, bend: 1.2 - 0.2 * show + 0.5 * read } }, expr, talk };
}

function reza(f: number): State {
  const t = f / 30;
  const talk = talking("reza", f);
  if (f < CUT_FB || f >= REZA_GONE || f >= CUT_AM) return HIDDEN;
  const hair = 0.3 + Math.sin(t * 1.8) * 0.06;
  if (f < REZA_UP) {
    const let_down = ease(seg(f, W("e02", "Nggak") + 6, S("e03")));
    let expr: Expr = "netral";
    if (f >= W("e02", "Nggak") + 8) expr = "kaget";
    if (f >= S("e03") - 4) expr = "sedih";
    return { vis: true, pos: REZA_BENCH, pose: { ...idlePose(t, 3), ...SIT, bob: -0.08, turn: -0.32 + 0.2 * let_down, lean: 0.08 * (1 - let_down), leanFwd: 0.12 * (1 - let_down),
      headTurn: -0.45 + 0.25 * let_down, headNod: 0.14 * let_down, headTilt: 0.1, hair }, expr, talk };
  }
  // gets up, a last look back, and off to his car
  const k = ease(seg(f, REZA_UP, REZA_UP + 12));
  const w = seg(f, REZA_UP + 10, REZA_GONE);
  const pos = lerp3(lerp3(REZA_BENCH, REZA_STAND, k), REZA_EXIT, ease(w) * 0.3 + w * 0.7);
  const wp = walkPose((f - REZA_UP) / 16, 0.8 * Math.min(1, k * 1.2));
  return { vis: true, pos, pose: { ...wp, legL: lerp(SIT.legL, wp.legL ?? 0, k), legR: lerp(SIT.legR, wp.legR ?? 0, k), bob: (wp.bob ?? 0) - 0.08 * (1 - k),
    turn: lerpA(-0.1, face(REZA_STAND, REZA_EXIT), ease(seg(f, REZA_UP + 8, REZA_UP + 20))), headNod: 0.12, hair }, expr: "sedih", talk };
}

function endang(f: number): State {
  const t = f / 30;
  const talk = talking("endang", f);
  if (f < DOOR4 + 2 || f >= END_CARD) return HIDDEN;
  const out = ease(seg(f, DOOR4 + 2, DOOR4 + 18));
  const pos = lerp3(ENDANG_IN, ENDANG_OUT, out);
  const tThem = face(ENDANG_OUT, APRI_AT);
  const away = pulse(f, DROP + 2, S("e18") - 14, 8);              // already on her way back in...
  const tap = bump(f, TAPF - 3, 12);                              // centong on the phone: changed
  const wag = pulse(f, W("e16", "Bagus") - 2, W("e16", "Ibu") - 2, 4);
  const point = pulse(f, W("e18", "kamarmu") - 4, W("e18", "Udah") - 4, 6);
  const glance = ease(seg(f, W("e20", "ganteng") - 2, W("e20", "ganteng") + 8));   // toward the gate
  let expr: Expr = "licik";
  if (f >= S("e18") - 12) expr = "kesal";
  if (f >= E("e18") + 6) expr = "netral";
  if (f >= S("e20") - 6) expr = "licik";
  const walking = out > 0 && out < 1;
  const base = walking ? walkPose((f - DOOR4) / 14, 0.7) : idlePose(t, 6);
  return { vis: true, pos, pose: { ...base, turn: lerpA(tThem, tThem - 2.0, away), headTurn: 0.5 * away + 0.75 * glance, headTilt: 0.08 * glance, leanFwd: 0.06 * point,
    armL: { swing: 0.45, raise: 0.15, bend: 1.45 },                // her phone, below her chin
    armR: { swing: 0.4 + 0.5 * tap + 0.5 * wag + 0.7 * point, raise: 0.1 + 0.2 * tap + 0.5 * wag + wag * Math.sin(t * 14) * 0.2 + 0.3 * point, bend: 0.9 + 0.5 * tap - 0.5 * point } }, expr, talk };
}

const DIRECT: Record<Who, (f: number) => State> = { apri, adit, dina, reza, endang };

// ---------- shots ----------
type Cam = { pos: V3; look: V3; fov: number };
type Shot = { from: number; a: Cam; b?: Cam; glow?: number; who?: Who; lock?: boolean };
/** camera `dist` away from `target` at yaw `ang` (same convention as `face`), lens at height `y` */
const around = (target: V3, ang: number, dist: number, y: number, lookY: number, fov: number): Cam => ({
  pos: [target[0] + Math.sin(ang) * dist, y, target[2] + Math.cos(ang) * dist], look: [target[0], lookY, target[2]], fov,
});
const push = (c: Cam, k = 0.9): Cam => ({ ...c, pos: lerp3(c.look, c.pos, k) as V3 });

// flashback (street)
const FB_TWO: Cam = { pos: [-0.2, 1.7, 7.0], look: [-0.2, 1.45, -1.1], fov: 36 };
const FB_WIDE: Cam = { pos: [0.5, 1.75, 10.4], look: [0.5, 1.4, -1.1], fov: 40 };
const APRI_FB: V3 = [APRI_BENCH[0] - 0.2, 0, APRI_BENCH[2]];
// morning (courtyard)
const PHONE_CAM: Cam = { pos: [0.4, 1.55, 8.6], look: [0.4, 1.7, 0.5], fov: 36 };          // Apri left of centre, the password panel on the right
const DOOR_CAM: Cam = { pos: [2.5, 1.7, 3.2], look: [4.35, 1.5, -2.8], fov: 34 };          // Bu Endang's door
const JOIN_CAM: Cam = { pos: [0.15, 1.62, 6.6], look: [0.15, 1.55, 0.5], fov: 32 };                // Apri left, the panel on the right
const REACT_CAM: Cam = { pos: [0.7, 1.7, 9.4], look: [0.7, 1.5, 0.75], fov: 40 };          // Apri and Dina
const apriCU = (ang: number, d: number) => around(APRI_AT, ang, d, 1.7, 1.55, 30);
const APRI_HAND: V3 = [APRI_AT[0] - 0.4, 0, APRI_AT[2] + 0.25];
const apriHandCU = (d: number) => around(APRI_HAND, -0.75, d, 1.65, 1.45, 30);
const dinaCU = (ang: number, d: number) => around(DINA_AT, ang, d, 1.72, 1.6, 30);
const ADIT_CAM = around([ADIT_SIT[0], 0, ADIT_SIT[2]], 0.35, 5.8, 1.35, 1.0, 30);
const RAW_SHOTS: Shot[] = [
  { from: 0, lock: true, a: PHONE_CAM },                                                    // hidden behind the WiFi list
  { from: CUT_FB, lock: true, a: FB_TWO, b: push(FB_TWO, 0.95) },
  { from: FB_CU, who: "apri", a: around(APRI_FB, 0.1, 4.7, 1.7, 1.5, 30), b: around(APRI_FB, 0.1, 4.4, 1.7, 1.5, 30) },
  { from: S("e03") - 4, who: "reza", a: around([REZA_BENCH[0] - 0.1, 0, REZA_BENCH[2]], -0.25, 5.3, 1.85, 1.62, 30) },
  { from: REZA_UP - 2, lock: true, a: FB_WIDE },
  { from: S("e04") - 8, lock: true, a: around(APRI_BENCH, 0.4, 5.6, 1.7, 1.5, 30), b: around(APRI_BENCH, 0.4, 5.2, 1.7, 1.5, 30) },
  { from: CUT_AM, lock: true, a: PHONE_CAM, b: push(PHONE_CAM, 0.9) },
  { from: TO_ADIT, lock: true, a: ADIT_CAM, b: push(ADIT_CAM, 0.94) },
  { from: S("e09") - 4, lock: true, a: apriHandCU(5.9), b: apriHandCU(5.6) },
  { from: S("e10") - 12, lock: true, a: ADIT_CAM, b: push(ADIT_CAM, 0.92) },
  { from: S("e11a") - 4, lock: true, a: apriHandCU(5.6) },
  { from: S("e11b") - 3, lock: true, a: push(ADIT_CAM, 0.92) },
  { from: DINA_IN, who: "dina", a: dinaCU(-0.3, 5.0), b: dinaCU(-0.3, 4.6), glow: 0.8 },
  { from: S("e12b") - 20, who: "apri", a: apriCU(0.45, 4.5), glow: 0.5 },
  { from: S("e12b") + 8, who: "dina", a: dinaCU(-0.3, 4.6), glow: 0.5 },
  { from: CHAT_IN, lock: true, a: dinaCU(-0.3, 4.6) },                                      // hidden behind the chat
  { from: CHAT_OUT, who: "dina", a: dinaCU(-0.3, 4.6), b: dinaCU(-0.3, 4.3) },
  { from: S("e14") - 5, who: "apri", a: apriCU(0.45, 4.6), b: apriCU(0.45, 4.3) },
  { from: S("e15") - 5, who: "dina", a: dinaCU(-0.3, 4.5), glow: 0.3 },
  { from: SROOT, who: "apri", a: apriCU(0.45, 4.9), b: apriCU(0.45, 4.6) },
  { from: JOIN - 4, lock: true, a: JOIN_CAM, b: push(JOIN_CAM, 0.94) },
  { from: DOOR4 - 2, lock: true, a: DOOR_CAM, b: push(DOOR_CAM, 0.88) },
  { from: DROP, lock: true, a: DOOR_CAM },                                                  // hidden behind the WiFi list
  { from: DROP_OUT, who: "apri", a: apriCU(0.75, 5.2) },
  { from: S("e18") - 8, lock: true, a: push(DOOR_CAM, 0.88), b: push(DOOR_CAM, 0.8) },
  { from: REACT, lock: true, a: REACT_CAM, b: push(REACT_CAM, 0.95) },
  { from: BACK, lock: true, a: push(DOOR_CAM, 0.8), b: push(DOOR_CAM, 0.76) },
  { from: S("e19") - 4, who: "apri", a: apriCU(0.75, 5.0), b: apriCU(0.75, 4.7) },
  { from: S("e20") - 6, lock: true, a: push(DOOR_CAM, 0.8), b: push(DOOR_CAM, 0.66) },
];
/* ---- auto-dodge: keep every shot clear of walls and of other actors' heads, and in front of its subject ---- */
const WHO_ALL: Who[] = ["apri", "adit", "dina", "reza", "endang"];
const camOk = (c: Cam, f: number, strict: boolean, who?: Who) => {
  const [cx, cy, cz] = c.pos;
  if (isFlash(f)) { if (cz < -1.4 || (cx > -4.0 && cx < -1.2 && cz < 1.6)) return false; }   // kos wall, cart
  else if (cx > 6.25 || cx < -6.9 || cz < -3.6) return false;                                // side walls, building
  const L = [c.look[0] - cx, c.look[1] - cy, c.look[2] - cz];
  const len2 = L[0] * L[0] + L[1] * L[1] + L[2] * L[2];
  const subject: State | null = who ? DIRECT[who](f) : null;
  for (const w of WHO_ALL) {
    const st = DIRECT[w](f);
    if (!st.vis || w === who) continue;
    const h = w === "adit" ? [0.8, 1.3] : [1.0, 1.75];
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
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].from : KOS_EP4_FRAMES;
  return { s, k: seg(f, s.from, end) };
};
const KICKS: [number, number][] = [[WRONG1, 0.35], [WRONG2, 0.35], [S("e17"), 0.5], [REACT + 2, 0.25]];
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
  { at: S("e05") - 10, name: "APRI", sub: "nunggak kos 3 bulan", color: "#f08a3c" },
  { at: S("e08") + 4, name: "ADIT", sub: "mulut ember", color: "#e94b4b" },
  { at: DINA_IN + 6, name: "DINA", sub: "penghuni baru", color: "#e57aa0", dur: 44 },
  { at: S("e16") + 2, name: "BU ENDANG", sub: "hafal semua utang", color: "#7a4fa3" },
];

// ---------- 3D scene ----------
const CamRig: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const { s, k } = shotAt(f);
  const b = s.b ?? s.a;
  const e = ease(k);
  const pos = lerp3(s.a.pos, b.pos, e);
  const look = lerp3(s.a.look, b.look, e);
  const [sx, sy] = shake(f);
  const c = camera as THREE.PerspectiveCamera;
  c.position.set(pos[0] + sx, pos[1] + sy, pos[2]);
  c.fov = lerp(s.a.fov, b.fov, e);
  c.updateProjectionMatrix();
  c.lookAt(look[0] + sx * 0.5, look[1] + sy * 0.5, look[2]);
  return null;
};

/** a phone for a left hand (the rig only has a prop slot on the right) */
const mkPhone = () => {
  const g = new THREE.Group(); g.position.set(0, -0.3, 0.05);
  const d = toon("#25222b");
  const ph = mesh(rbox(0.22, 0.42, 0.04, 0.03), [d, d, d, d, toon("#7fd0ff"), d], 0, 0.1, 0.16);
  ph.rotation.x = -0.25;
  g.add(ph);
  return g;
};
const mkCoin = () => {
  const g = new THREE.Group(); g.position.set(0, -0.3, 0.05);
  const c = mesh(cyl(0.09, 0.09, 0.02, 24), toon("#e9c15a"), 0, -0.06, 0.16); c.rotation.x = Math.PI / 2;
  g.add(c);
  return g;
};

const DAY = "#bfe3ff", DAY_FOG = "#d9eeff";
const Scene: React.FC<{ f: number; glow: number }> = ({ f, glow }) => {
  const { scene } = useThree();
  const kos = useMemo(() => {
    const set = buildKos();
    const board = buildBoard();
    board.swing.rotation.y = Math.PI;   // still on its "SELAMAT DATANG" side
    const g = new THREE.Group(); g.add(set.root, board.fixed, board.swing);
    return { g, set };
  }, []);
  const street = useMemo(() => { const s = buildStreet(); s.plates.forEach((p) => { p.visible = false; }); return s; }, []);
  const cast = useMemo(() => ({
    apri: new Warga(APRI), adit: new Warga({ ...ADIT, prop: null }), dina: new Warga({ ...DINA, prop: "hp" }),
    reza: new Warga({ ...REZA, prop: null }), endang: new Warga(BU_ENDANG),
  }) as Record<Who, Warga>, []);
  const extra = useMemo(() => {
    const phone = mkPhone(), coin = mkCoin(), coin2 = mkCoin(), ibuPhone = mkPhone();
    cast.apri.foreL.add(phone, coin);
    cast.adit.foreL.add(coin2);
    cast.endang.foreL.add(ibuPhone);
    // Adit's snack bag
    const o = toon("#ff9f1c");
    const bag = mesh(rbox(0.2, 0.26, 0.1, 0.03), o, 0, 0.1, 0.1);
    bag.add(mesh(rbox(0.205, 0.07, 0.105, 0.02), toon("#ffe08a"), 0, 0.02, 0));
    cast.adit.handR.add(bag);
    return { phone, coin, coin2 };
  }, [cast]);
  const key = useMemo(() => {
    const l = new THREE.DirectionalLight("#fff0d6", 2.4);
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

  const night = isFlash(f);
  kos.g.visible = !night;
  street.root.visible = night;
  if (!(scene.background instanceof THREE.Color)) scene.background = new THREE.Color(DAY);
  if (!(scene.fog instanceof THREE.Fog)) scene.fog = new THREE.Fog(DAY_FOG, 22, 45);
  (scene.background as THREE.Color).set(night ? NIGHT : DAY);
  const fog = scene.fog as THREE.Fog;
  fog.color.set(night ? NIGHT : DAY_FOG); fog.near = night ? 26 : 22; fog.far = night ? 62 : 45;
  key.color.set(night ? "#ffd9a8" : "#fff0d6"); key.intensity = night ? 2.0 : 2.4;
  key.position.set(...((night ? [4, 5.5, 9] : [6, 11, 8]) as V3));
  fx.bloom.intensity = night ? 0.55 : 0.25 + glow * 0.2;
  fx.bloom.luminanceMaterial.threshold = night ? 0.82 : 0.95 - glow * 0.1;
  const sweep = night ? bump(f, CAR, 26) : 0;   // Reza's headlights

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
  // Apri's phone: out in the morning, pocketed while he bargains with Adit and while Dina reads, back for "Tersambung"
  extra.phone.visible = f >= CUT_AM && (f < TO_ADIT + 8 || f >= JOIN - 6);
  extra.coin.visible = f >= COIN - 4 && f < GRAB + 2;
  extra.coin2.visible = f >= GRAB + 2 && f < GRAB + 14;
  cast.dina.handR.visible = f >= S("e12b") - 10;
  // doors: Dina's (room 3) and Bu Endang's (room 4)
  kos.set.doors[2].rotation.y = -1.25 * ease(seg(f, DOOR3, DOOR3 + 8));
  kos.set.doors[3].rotation.y = -1.25 * ease(seg(f, DOOR4, DOOR4 + 8));

  return (
    <>
      <CamRig f={f} />
      <hemisphereLight args={night ? ["#93a4f0", "#2b2745", 1.15] : [glow > 0.5 ? "#fff0f5" : "#fff6ea", "#c9b0d6", 1.2 + glow * 0.05]} />
      <primitive object={key} />
      <directionalLight args={[night ? "#7f95ff" : glow > 0.3 ? "#ffa8d6" : "#bcd4ff", night ? 1.3 : 1.0 + glow * 0.5]} position={night ? [-7, 6, -8] : [-6, 5, -8]} />
      <pointLight args={["#ffc778", night ? 9 : 0, 9, 2]} position={[-2.45, 2.05, 1.1]} />
      <pointLight args={["#ffd9a0", night ? 26 : 0, 13, 2]} position={[3.1, 4.3, -0.5]} />
      <pointLight args={["#fff4d0", sweep * 60, 16, 2]} position={[7 - seg(f, CAR, CAR + 26) * 9, 0.9, 4.5]} />
      <primitive object={kos.g} dispose={null} />
      <primitive object={street.root} dispose={null} />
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

const WifiIcon: React.FC<{ size: number; color: string; bars?: number }> = ({ size, color, bars = 3 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48">
    {[0, 1, 2].map((i) => <path key={i} d={`M${6 + i * 7},${20 + i * 7} Q24,${4 + i * 9} ${42 - i * 7},${20 + i * 7}`} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" opacity={2 - i < bars ? 1 : 0.25} />)}
    <circle cx={24} cy={40} r={4} fill={color} />
  </svg>
);
const Lock: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M7,11 V8 a5,5 0 0 1 10,0 V11" fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" />
    <rect x={4.5} y={11} width={15} height={10.5} rx={2.5} fill={color} />
  </svg>
);

/* ---- the phone's WiFi list, full screen: the hook, and again when Bu Endang renames it a second time ---- */
const OTHERS: [string, number][] = [["Pak RT Online", 2], ["Laundry Mbak Sri", 2], ["jangan nebeng ya", 1], ["HP Pak Hendar", 1]];
const WifiList: React.FC<{ f: number }> = ({ f }) => {
  const hook = f < CUT_FB;
  if (!hook && !(f >= DROP && f < DROP_OUT)) return null;
  const k = hook ? f : f - DROP;
  const FLIP = 16;                                   // second time: "Terputus" first, then the new name
  const renamed = !hook && k >= FLIP;
  const name = hook || !renamed ? "APRI BAYAR KOS WOY" : "HARI INI ATAU PINDAH";
  const popAt = hook ? 0 : FLIP;
  const d = k - popAt;
  const pop = d >= 0 && d < 9 ? 1 + Math.sin((d / 9) * Math.PI) * 0.1 : 1;
  const wob = d >= 0 && d < 14 ? Math.sin(d * 1.9) * (1 - d / 14) * 2.2 : 0;
  const cut = !hook && !renamed;
  const flash = !hook ? interpolate(k, [FLIP - 2, FLIP, FLIP + 6], [0, 0.5, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const ring = 1 + ((k % 30) / 30) * 0.5;
  return (
    <AbsoluteFill style={{ background: "#101019", fontFamily }}>
      <div style={{ position: "absolute", top: 180, left: 70, right: 70, display: "flex", alignItems: "center" }}>
        <div style={{ fontWeight: 700, fontSize: 84, color: "#fff" }}>Wi-Fi</div>
        <div style={{ marginLeft: "auto", width: 150, height: 80, borderRadius: 40, background: "#39c26d", position: "relative" }}>
          <div style={{ position: "absolute", right: 8, top: 8, width: 64, height: 64, borderRadius: 32, background: "#fff" }} />
        </div>
      </div>
      <div style={{ position: "absolute", top: 330, left: 70, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: "#77738c" }}>{hook ? "NAMA JARINGAN BERUBAH" : cut ? "TERPUTUS" : "NAMA JARINGAN BERUBAH LAGI"}</div>
      {/* the network that matters */}
      <div style={{ position: "absolute", top: 400, left: 50, right: 50, padding: "44px 40px 40px", borderRadius: 44, background: cut ? "#26232f" : "#fff3d6", transform: `scale(${pop}) rotate(${wob}deg)`, boxShadow: cut ? "none" : "0 0 0 8px #f08a3c, 0 24px 60px rgba(240,138,60,0.35)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <div style={{ position: "relative", width: 96, height: 96 }}>
            {!cut && <div style={{ position: "absolute", inset: 0, borderRadius: 48, border: "6px solid #f08a3c", transform: `scale(${ring})`, opacity: 1.5 - ring }} />}
            <WifiIcon size={96} color={cut ? "#6d6880" : "#f08a3c"} bars={cut ? 0 : 3} />
          </div>
          <div style={{ fontWeight: 700, fontSize: 40, color: cut ? "#ff6b7a" : "#a2561c" }}>{cut ? "Terputus" : "Sinyal penuh · terkunci"}</div>
          <div style={{ marginLeft: "auto" }}><Lock size={64} color={cut ? "#6d6880" : "#3a2333"} /></div>
        </div>
        <div style={{ marginTop: 26, fontWeight: 700, fontSize: 112, lineHeight: 1.02, color: cut ? "#6d6880" : "#3a2333", textDecoration: cut ? "line-through" : "none" }}>{name}</div>
      </div>
      {/* the old name, and the neighbours */}
      <div style={{ position: "absolute", top: 890, left: 70, right: 70, display: "flex", flexDirection: "column" }}>
        {[["KOS BU ENDANG", 0] as [string, number], ...(hook ? [] : [["APRI BAYAR KOS WOY", 0] as [string, number]]), ...OTHERS].slice(0, hook ? 4 : 5).map(([n, bars], i) => {
          const gone = bars === 0;
          return (
            <div key={n} style={{ display: "flex", alignItems: "center", gap: 26, padding: "26px 0", borderBottom: "3px solid #1f1d2b", opacity: gone ? 0.5 : 0.8 - i * 0.08 }}>
              <WifiIcon size={62} color="#8e89a3" bars={bars} />
              <div style={{ fontWeight: 600, fontSize: 52, color: "#d5d1e6", textDecoration: gone ? "line-through" : "none" }}>{n}</div>
              <div style={{ marginLeft: "auto", fontWeight: 600, fontSize: 34, color: "#77738c" }}>{gone ? "tidak tersedia" : ""}</div>
              {!gone && <Lock size={44} color="#8e89a3" />}
            </div>
          );
        })}
      </div>
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
    </AbsoluteFill>
  );
};

/* ---- the password panel: floats beside Apri while he types; comes back once for "Tersambung" ---- */
const Panel: React.FC<{ f: number }> = ({ f }) => {
  const first = f >= CUT_AM + 8 && f < PANEL_OUT + 8;
  const second = f >= JOIN && f < DOOR4 + 4;
  if (!first && !second) return null;
  const a = first ? CUT_AM + 8 : JOIN, b = first ? PANEL_OUT : DOOR4 - 4;
  const slide = interpolate(f, [a, a + 7, b, b + 8], [1, 0, 0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  let typed = "", state: "idle" | "wrong" | "ok" = "idle", at = 0;
  if (first) {
    const t1 = "endangcantik", t2 = "endangcantikpisan";
    if (f >= TYPE1) typed = t1.slice(0, Math.round(t1.length * seg(f, TYPE1, E("e05b") - 4)));
    if (f >= WRONG1) { state = "wrong"; at = WRONG1; }
    if (f >= S("e06") - 8) { typed = ""; state = "idle"; }
    if (f >= TYPE2) typed = t2.slice(0, Math.round(t2.length * seg(f, TYPE2, E("e06") - 4)));
    if (f >= WRONG2) { state = "wrong"; at = WRONG2; }
  } else {
    const t3 = "ApriBayarKos3Bulan";
    typed = t3.slice(0, Math.round(t3.length * seg(f, JOIN + 4, JOIN + 12)));
    if (f >= JOIN + 15) { state = "ok"; at = JOIN + 15; }
  }
  const d = f - at;
  const shakeX = state === "wrong" && d < 12 ? Math.sin(d * 2.6) * (1 - d / 12) * 22 : 0;
  const pop = state !== "idle" && d < 8 ? 1 + Math.sin((d / 8) * Math.PI) * 0.08 : 1;
  const caret = Math.floor(f / 8) % 2 === 0;
  const col = state === "wrong" ? "#ff4d5e" : state === "ok" ? "#39c26d" : "#3a3548";
  return (
    <div style={{ position: "absolute", right: 44, top: 430, width: 520, transform: `translateX(${slide * 640 + shakeX}px) rotate(3deg) scale(${pop})`, transformOrigin: "right center", fontFamily,
      background: "#14121c", borderRadius: 44, border: `8px solid ${col}`, padding: "34px 34px 38px", boxShadow: "0 26px 0 rgba(0,0,0,0.2)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <WifiIcon size={54} color="#f08a3c" />
        <div style={{ fontWeight: 600, fontSize: 30, color: "#9a94b0" }}>Masukkan kata sandi</div>
      </div>
      <div style={{ marginTop: 10, fontWeight: 700, fontSize: 42, lineHeight: 1.1, color: "#fff" }}>APRI BAYAR KOS WOY</div>
      <div style={{ marginTop: 22, minHeight: 124, borderRadius: 22, background: "#231f30", padding: "16px 20px", fontWeight: 700, fontSize: typed.length > 13 ? 38 : 44, lineHeight: 1.05, color: "#ffe08a", wordBreak: "break-all" }}>
        {typed}<span style={{ opacity: caret && state === "idle" ? 1 : 0, color: "#fff" }}>|</span>
      </div>
      <div style={{ marginTop: 20, height: 62, display: "flex", alignItems: "center", gap: 14, fontWeight: 700, fontSize: 44, color: col, opacity: state === "idle" ? 0 : 1 }}>
        <svg width={56} height={56} viewBox="0 0 24 24">
          <circle cx={12} cy={12} r={11} fill={col} />
          {state === "ok" ? <path d="M6.5,12.5 L10.5,16.5 L17.5,8.5" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            : <path d="M7.5,7.5 L16.5,16.5 M16.5,7.5 L7.5,16.5" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />}
        </svg>
        {state === "ok" ? "Tersambung" : "Kata sandi salah"}
      </div>
    </div>
  );
};

/* ---- Dina's phone: Bu Endang's chat. The password lights up word by word as she reads it out. ---- */
const PARTS: [string, string][] = [["Apri", "Apri"], ["Bayar", "bayar"], ["Kos", "kos"], ["3", "tiga"], ["Bulan", "bulan"]];
const Chat: React.FC<{ f: number }> = ({ f }) => {
  if (f < CHAT_IN || f >= CHAT_OUT) return null;
  const k = f - CHAT_IN;
  const inn = (at: number) => interpolate(k, [at, at + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const zoom = interpolate(f, [CHAT_IN, CHAT_IN + 6], [1.08, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const bubble: React.CSSProperties = { alignSelf: "flex-start", maxWidth: 860, background: "#262231", color: "#fff", borderRadius: "14px 44px 44px 44px", padding: "26px 34px", fontWeight: 600, fontSize: 50, lineHeight: 1.2 };
  return (
    <AbsoluteFill style={{ background: "#15131c", fontFamily, transform: `scale(${zoom})` }}>
      <div style={{ position: "absolute", top: 170, left: 0, right: 0, height: 170, background: "#1e1b29", display: "flex", alignItems: "center", gap: 26, padding: "0 60px" }}>
        <div style={{ width: 112, height: 112, borderRadius: 56, background: "#7a4fa3", border: "6px solid #f5c2da", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 60, color: "#fff" }}>E</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 54, color: "#fff" }}>Bu Endang (Ibu Kos)</div>
          <div style={{ fontWeight: 600, fontSize: 34, color: "#39c26d" }}>online</div>
        </div>
      </div>
      <div style={{ position: "absolute", top: 400, left: 60, right: 60, display: "flex", flexDirection: "column", gap: 26 }}>
        <div style={{ alignSelf: "center", fontWeight: 600, fontSize: 32, color: "#77738c", background: "#1e1b29", padding: "8px 26px", borderRadius: 20 }}>Semalam 21.47</div>
        <div style={{ ...bubble, opacity: inn(0), transform: `translateY(${(1 - inn(0)) * 30}px)` }}>Din, password WiFi ganti ya.</div>
        <div style={{ ...bubble, opacity: inn(2), transform: `translateY(${(1 - inn(2)) * 30}px)`, background: "#fff3d6", padding: "34px 38px" }}>
          <div style={{ fontWeight: 600, fontSize: 34, color: "#a2561c", marginBottom: 8 }}>kata sandi baru</div>
          <div style={{ fontWeight: 700, fontSize: 94, lineHeight: 1.06, wordBreak: "break-all" }}>
            {PARTS.map(([txt, word]) => {
              const at = W("e13", word);
              const on = f >= at - 1;
              const p = on && f < at + 9 ? 1 + Math.sin(((f - at + 1) / 10) * Math.PI) * 0.14 : 1;
              return <span key={txt} style={{ display: "inline-block", color: on ? "#e5283c" : "rgba(58,35,51,0.28)", transform: `scale(${p})`, transformOrigin: "left bottom" }}>{txt}</span>;
            })}
          </div>
        </div>
        <div style={{ ...bubble, opacity: inn(4), transform: `translateY(${(1 - inn(4)) * 30}px)` }}>Jangan kasih tahu Apri.</div>
        <div style={{ ...bubble, alignSelf: "flex-end", background: "#2f7a64", borderRadius: "44px 14px 44px 44px", opacity: inn(6), transform: `translateY(${(1 - inn(6)) * 30}px)` }}>Siap, Bu. Rahasia aman 🙏</div>
        <div style={{ alignSelf: "flex-end", marginTop: -14, fontWeight: 600, fontSize: 30, color: "#77738c", opacity: inn(6) }}>dibaca 21.48</div>
      </div>
    </AbsoluteFill>
  );
};

/** hook -> "Semalam..." */
const Semalam: React.FC<{ f: number }> = ({ f }) => {
  if (f < CUT_FB - 4 || f >= CUT_AM + 6) return null;
  const a = interpolate(f, [CUT_FB - 4, CUT_FB, CUT_FB + 16, CUT_FB + 24], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const t = interpolate(f, [CUT_FB, CUT_FB + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const chip = interpolate(f, [CUT_FB + 20, CUT_FB + 26, CUT_AM - 3, CUT_AM], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const sweep = bump(f, CAR, 26);
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 46%, rgba(8,10,35,0) 50%, rgba(8,10,35,0.5) 100%)", opacity: chip }} />
      <AbsoluteFill style={{ background: `linear-gradient(100deg, rgba(255,244,208,0) ${90 - seg(f, CAR, CAR + 26) * 120}%, rgba(255,244,208,${0.4 * sweep}) ${110 - seg(f, CAR, CAR + 26) * 120}%, rgba(255,244,208,0) ${140 - seg(f, CAR, CAR + 26) * 120}%)` }} />
      <div style={{ position: "absolute", top: 150, right: 50, opacity: chip, fontFamily, fontWeight: 700, fontSize: 40, color: "#10152f", background: "#ffe08a", padding: "8px 26px", borderRadius: 16, transform: "rotate(2deg)" }}>SEMALAM</div>
      <AbsoluteFill style={{ background: `rgba(13,10,18,${a})`, alignItems: "center", justifyContent: "center", fontFamily }}>
        <div style={{ opacity: t * a, fontWeight: 700, fontSize: 84, color: "#fff" }}>Semalam…</div>
      </AbsoluteFill>
    </>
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

const NAMES: Record<Who, string> = { apri: "APRI", adit: "ADIT", dina: "DINA", reza: "REZA", endang: "BU ENDANG" };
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

// The end card asks for ONE thing that is easy to answer: name the next WiFi. Ep 1-3 ended on a teaser question plus a small
// "bonus" line and got no comments, so the ask is now the headline (in the episode's own WiFi-card look) and the teaser is the footnote.
const EndCard: React.FC<{ f: number }> = ({ f }) => {
  const k = f - END_CARD;
  if (k < 0) return null;
  const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const cardO = interpolate(k, [8, 11], [0, 1], cl);
  const card = interpolate(k, [8, 14, 18], [0.5, 1.06, 1], cl);
  const ask = interpolate(k, [22, 30], [0, 1], cl);
  const prize = interpolate(k, [42, 50], [0, 1], cl);
  const next = interpolate(k, [60, 68], [0, 1], cl);
  const cursor = Math.floor(k / 9) % 2 === 0;
  const ring = 1 + ((k % 30) / 30) * 0.5;
  const bob = Math.sin(k / 4) * 10;
  return (
    <AbsoluteFill style={{ background: "#101019", fontFamily }}>
      <div style={{ position: "absolute", top: 230, left: 70, opacity: cardO, fontWeight: 700, fontSize: 38, letterSpacing: 3, color: "#77738c" }}>NAMA WIFI BERIKUTNYA</div>
      <div style={{ position: "absolute", top: 300, left: 50, right: 50, padding: "44px 40px 46px", borderRadius: 44, background: "#fff3d6", opacity: cardO, transform: `scale(${card})`, boxShadow: "0 0 0 8px #f08a3c, 0 24px 60px rgba(240,138,60,0.35)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <div style={{ position: "relative", width: 96, height: 96 }}>
            <div style={{ position: "absolute", inset: 0, borderRadius: 48, border: "6px solid #f08a3c", transform: `scale(${ring})`, opacity: 1.5 - ring }} />
            <WifiIcon size={96} color="#f08a3c" bars={3} />
          </div>
          <div style={{ fontWeight: 700, fontSize: 40, color: "#a2561c" }}>Bu Endang lagi mikir nama baru…</div>
        </div>
        <div style={{ marginTop: 26, fontWeight: 700, fontSize: 112, lineHeight: 1.02, color: "#c9b896" }}>
          ? ? ? ? ?<span style={{ color: "#f08a3c", opacity: cursor ? 1 : 0 }}> |</span>
        </div>
      </div>
      <div style={{ position: "absolute", top: 700, left: 50, right: 50, textAlign: "center", opacity: ask, transform: `translateY(${(1 - ask) * 24}px)` }}>
        <div style={{ fontWeight: 700, fontSize: 100, lineHeight: 1.08, color: "#fff" }}>Kamu yang<br />kasih nama!</div>
        <div style={{ marginTop: 28, fontWeight: 700, fontSize: 58, lineHeight: 1.2, color: "#ffd85c" }}>Tulis nama WiFi buat<br />nyindir Apri di komen</div>
        <div style={{ marginTop: 6, fontSize: 100, lineHeight: 1.1, transform: `translateY(${bob}px)` }}>👇</div>
      </div>
      <div style={{ position: "absolute", top: 1270, left: 90, right: 90, textAlign: "center", opacity: prize, transform: `scale(${0.9 + prize * 0.1})`, background: "#fff3d6", borderRadius: 34, padding: "24px 30px", fontWeight: 700, fontSize: 42, lineHeight: 1.25, color: "#3a2333" }}>
        Yang paling lucu <span style={{ color: "#e5283c" }}>dipasang Bu Endang</span> di Bagian 5
      </div>
      <div style={{ position: "absolute", top: 1480, left: 60, right: 60, textAlign: "center", opacity: next * 0.9 }}>
        <span style={{ display: "inline-block", fontWeight: 700, fontSize: 32, color: "#3a2333", background: "#ffd85c", padding: "4px 18px", borderRadius: 12, marginRight: 16 }}>BAGIAN 5</span>
        <span style={{ fontWeight: 700, fontSize: 40, color: "#ffd1e3" }}>Reza mau ambil kamar Apri?!</span>
      </div>
    </AbsoluteFill>
  );
};

// ---------- audio ----------
const sfx = (name: string) => staticFile(`sfx/kos/${name}.wav`);
const SFX: [number, string, number][] = [
  [0, "ding", 0.55], [2, "pop", 0.4], [CUT_FB - 2, "whoosh", 0.4], [REZA_UP, "whoosh", 0.2], [CAR - 8, "mobil", 0.6],
  [CUT_AM, "whoosh", 0.4], [CUT_AM + 8, "pop", 0.35],
  ...[0, 5, 10, 15, 20].flatMap((d) => [[TYPE1 + d, "pop", 0.12], [TYPE2 + d, "pop", 0.12]] as [number, string, number][]),
  [WRONG1, "tetot", 0.5], [WRONG2, "tetot", 0.55], [WRONG2 + 6, "srooot", 0.25], [WRONG2 + 12, "womp", 0.28],
  [COIN, "ding", 0.3], [GRAB, "pop", 0.45], [GRAB + 10, "ding", 0.25], [E("e11b") - 10, "kaching", 0.45], [DOOR3, "creak", 0.3],
  [DINA_IN, "chime", 0.5], [DINA_IN + 6, "chime", 0.35], [CHAT_IN, "pop", 0.45], [CHAT_IN + 3, "notif", 0.45],
  ...PARTS.map(([, w]) => [W("e13", w) - 1, "pop", 0.3] as [number, string, number]),
  [S("e13b") - 2, "thud", 0.35], [E("e13b") + 1, "boing", 0.4], [SROOT + 4, "srooot", 0.85], [JOIN + 15, "chime", 0.45],
  [DOOR4, "creak", 0.5], [TAPF, "pop", 0.45], [DROP, "thud", 0.5], [DROP + 16, "ding", 0.55], [DROP + 16, "dug", 0.6], [S("e17") - 28, "riser", 0.4], [S("e17") - 1, "kick", 0.45],
  [STOP_BGM, "scratch", 0.55], [REACT, "dug", 0.45], [W("e20", "ganteng"), "chime", 0.35], [END_CARD, "sting", 0.75],
  ...NAME_CARDS.map((n) => [n.at, "pop", 0.4] as [number, string, number]),
];

export const KosEp4: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { s } = shotAt(frame);
  const glow = frame >= END_CARD ? 0 : s.glow ?? 0;
  const flash = interpolate(frame, [CUT_AM - 2, CUT_AM, CUT_AM + 6], [0, 0.8, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const vol = (base: number, len: number, fadeIn = 20, fadeOut = 15) => (fr: number) => base * interpolate(fr, [0, fadeIn, len - fadeOut, len], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const grim = interpolate(frame, [STOP_BGM, STOP_BGM + 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: DAY }}>
      <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 38, near: 0.1, far: 200 }}>
        <Scene f={frame} glow={glow} />
      </ThreeCanvas>
      <Glow f={frame} g={glow} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 44%, rgba(20,10,30,0) 48%, rgba(20,10,30,${0.4 * grim}) 100%)`, display: frame >= END_CARD ? "none" : "block" }} />
      <Semalam f={frame} />
      <Panel f={frame} />
      <Chat f={frame} />
      <WifiList f={frame} />
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      <div style={{ display: frame >= END_CARD ? "none" : "block", position: "absolute", top: 70, left: 50, fontFamily, fontWeight: 700, fontSize: 36, color: "#fff", background: "rgba(47,122,100,0.92)", padding: "10px 24px", borderRadius: 18 }}>
        Kos Bu Endang · Bagian 4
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
      {/* a bed of sound under every scene, so the voices never sit alone: music on the hook and through the morning (until
          Bu Endang turns serious), crickets over the night flashback, birds as the morning starts, a tension drone to the end */}
      <Sequence from={0} durationInFrames={CUT_FB}>
        <Audio src={sfx("bgm")} volume={vol(0.15, CUT_FB, 8, 8)} />
      </Sequence>
      <Sequence from={CUT_FB} durationInFrames={CUT_AM - CUT_FB}>
        <Audio src={sfx("jangkrik")} loop volume={vol(0.3, CUT_AM - CUT_FB, 10, 6)} />
      </Sequence>
      <Sequence from={CUT_AM + 4} durationInFrames={210}>
        <Audio src={sfx("burung")} volume={vol(0.3, 210, 6, 40)} />
      </Sequence>
      <Sequence from={CUT_AM} durationInFrames={STOP_BGM - CUT_AM}>
        <Audio src={sfx("bgm")} volume={vol(0.17, STOP_BGM - CUT_AM, 12, 2)} />
      </Sequence>
      <Sequence from={STOP_BGM + 12} durationInFrames={END_CARD - STOP_BGM - 12}>
        <Audio src={sfx("tegang")} volume={vol(0.3, END_CARD - STOP_BGM - 12, 20, 6)} />
      </Sequence>
    </AbsoluteFill>
  );
};
