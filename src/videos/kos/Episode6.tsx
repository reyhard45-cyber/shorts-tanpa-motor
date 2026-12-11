// "Kos Bu Endang" Bagian 6: "Saweran" (naskah revisi 11 Des 2026 di KOS-BU-ENDANG-S1.md). 1080x1920, 30 fps.
// Timing comes from voice_ep6.json (tools/voice_kos_ep6.py). Same engine as Episode5. A debate episode: Rp220.000 of live
// gifts, and who earned them, the one with the account (Isti) or the one who ran through the rain (Apri).
// Two times share one set: NOW on the covered terrace in the rain (Isti and Apri tugging at her phone, Dina with a towel)
// and ONE HOUR EARLIER in the open courtyard (Isti goes live, Apri hauls the laundry in, and grabs Bu Endang's daster
// instead of Dina's apron). New here: 2D rain (slowed down for the slow-motion reach), the live UI with its comments and
// the gift counter, a clothesline across the courtyard, and thunder.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { APRI, DINA, ISTI } from "../warga/cast";
import { Expr } from "../warga/face";
import { ArmPose, Pose, Warga, blinkAt, clothTex, cyl, flowers, idlePose, mesh, rbox, sphere, toon, walkPose } from "../warga/rig";
import { buildKos } from "./set";
import { buildBoard } from "./EpisodeV3";
import voice from "./voice_ep6.json";

const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });

export const KOS_EP6_FRAMES = voice.total;

type V3 = [number, number, number];
type Who = "apri" | "isti" | "dina";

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
const HOOK_END = S("g01") - 8;           // the phone screen -> the tug of war on the terrace
const TO_APRI = S("g02") - 5;
const TITLE = E("g02") + 6;              // "1 jam sebelumnya..."
const FB_IN = TITLE + 22;
const THUNDER = FB_IN + 3;
const MONT = E("g03") + 8;               // the rain comes down: the laundry run
const SLOW = S("g05") - 62;              // slow motion: the heroic reach
const REVEAL = S("g05") - 16;            // ...and it is Bu Endang's daster
const CUT_NOW = S("g06") - 18;           // back to now
const PULL = W("g06", "Penontonnya") - 4;
const DINA_IN = S("g08") - 14;
const TO_APRI9 = S("g09") - 5;
const G10 = S("g10") - 5;
const TEA = W("g10", "Mau") - 4;         // Apri's tea goes up
const POP = S("g11") - 14;               // Isti pops out from between them
const ASK = W("g11", "Menurut") - 6;     // ...and turns to the lens
const END_CARD = E("g11") + 12;
const isFlash = (f: number) => f >= TITLE && f < CUT_NOW;

// ---------- positions (building wall at z = -4.35, covered terrace to z = -2.75, posts at x = -3.1 / 0 / 3.1, z = -2.9) ----------
// now: under the balcony, between the posts at x = -3.1 and x = 0
const APRI_AT: V3 = [-2.05, 0, -3.25];
const ISTI_AT: V3 = [-0.75, 0, -3.25];
const ISTI_MID: V3 = [-0.75, 0, -2.45];     // a step out from between the two of them, for the question
const DINA_FROM: V3 = [1.55, 0, -3.6];      // her door
const DINA_AT: V3 = [0.75, 0, -3.25];       // right of the post at x = 0: Isti ends up standing between her and Apri
// one hour earlier: the open courtyard. The clothesline runs along x at z = LINE_Z, so the clothes face the lens.
const LINE_Z = -0.8, LINE_Y = 2.95;         // high enough that he has to hop for it, and that nothing hangs over a face
// Apri works from BEHIND the line, between it and the terrace, so he faces the lens the whole time.
const ISTI_FB: V3 = [1.6, 0, 1.3];
const APRI_FB: V3 = [2.95, 0, 1.1];
const VIA_I: V3 = [-0.4, 0, -0.8];          // Isti runs around the left pole
const ISTI_COVER: V3 = [1.0, 0, -3.3];      // ...and films the rest from the terrace, dry
const COVER_PT: V3 = [2.25, 0, -3.3];       // where he drops each armful
const GAP_X = 2.78;                         // the gap between the apron (left) and the daster (right)
const GAPP: V3 = [GAP_X, 0, LINE_Z];        // he ducks through it to get behind the line
const P1: V3 = [4.93, 0, -1.35];            // behind the line: the two on the right
const P2: V3 = [0.95, 0, -1.35];            // ...and the one on the left
const V1: V3 = [2.5, 0, -2.4];              // clear of the post at x = 3.1
const SLOW_FROM: V3 = [GAP_X, 0, -2.2];
const SLOW_TO: V3 = [GAP_X, 0, -1.25];
const REVEAL_POS: V3 = [GAP_X, 0, -1.45];

type State = { vis: boolean; pos: V3; pose: Pose; expr: Expr; talk: boolean; tea?: number };
const HIDDEN: State = { vis: false, pos: [0, -9, 0], pose: {}, expr: "netral", talk: false };

// Apri's route through the flashback: to the line, to the terrace with an armful, and back
const WAY: [number, V3][] = [
  [E("g03") - 4, APRI_FB], [MONT - 4, GAPP], [MONT + 6, P1], [MONT + 18, P1], [MONT + 32, V1], [MONT + 40, COVER_PT], [MONT + 48, COVER_PT],
  [MONT + 66, P2], [MONT + 78, P2], [MONT + 98, COVER_PT], [MONT + 106, COVER_PT], [MONT + 116, SLOW_FROM], [SLOW, SLOW_FROM],
];
const GONE = [MONT + 10, MONT + 15, MONT + 72];      // when each of the three ordinary clothes leaves the line
const route = (f: number) => {
  let i = 0;
  while (i + 2 < WAY.length && f >= WAY[i + 1][0]) i++;
  const [fa, a] = WAY[i], [fb, b] = WAY[i + 1];
  const moving = Math.hypot(b[0] - a[0], b[2] - a[2]) > 0.05 && f >= fa && f < fb;
  return { pos: lerp3(a, b, seg(f, fa, fb)), moving, turn: face(a, b) };
};
const carrying = (f: number) => (f >= GONE[0] && f < MONT + 44) || (f >= GONE[2] && f < MONT + 102);
/** flashback time, slowed to a quarter during the reach (the rain and the clothes use it too) */
const slowT = (f: number) => (f < SLOW ? f : f < REVEAL ? SLOW + (f - SLOW) * 0.25 : SLOW + (REVEAL - SLOW) * 0.25 + (f - REVEAL));

// ---------- directors ----------
function apri(f: number): State {
  const t = f / 30;
  const talk = talking("apri", f);
  if (f >= END_CARD) return HIDDEN;
  const cup: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.4 };
  const base = idlePose(t);
  if (isFlash(f)) {
    if (f < E("g03") - 4) {
      // the cardboard sign on his chest, a brave face
      const thumb = pulse(f, W("g03", "Apri") - 2, W("g03", "nih") + 6, 6);
      return { vis: true, pos: APRI_FB, pose: { ...base, turn: -0.12, headTurn: -0.25 * (1 - thumb), headTilt: (base.headTilt ?? 0) + 0.08 * thumb,
        armR: cup, armL: { swing: 0.3 + 0.5 * thumb, raise: 0.1 + 1.0 * thumb, bend: 0.3 + 0.9 * thumb } }, expr: f >= W("g03", "Apri") ? "senyum" : "malas", talk, tea: 0.4 };
    }
    if (f < SLOW) {
      const r = route(f);
      const wp = walkPose(f / 5, r.moving ? 1.3 : 0);
      const load = carrying(f);
      const atLine = !r.moving && r.pos[2] > -2 && f < MONT + 110;
      const spotted = f >= MONT + 112;       // he has seen the apron
      return { vis: true, pos: r.pos, pose: { ...wp, turn: r.moving ? r.turn : r.pos[2] > -2.5 ? 0 : Math.PI, leanFwd: r.moving ? 0.22 : 0.04, bob: (wp.bob ?? 0) + (atLine ? Math.abs(Math.sin(f * 1.1)) * 0.07 : 0),
        armR: cup, armL: atLine ? { swing: 2.45 + Math.sin(f * 1.1) * 0.2, raise: 0.2, bend: 0.2 } : load ? { swing: 0.9, raise: 0.15, bend: 1.1 } : wp.armL }, expr: spotted ? "terpesona" : "panik", talk, tea: 0.4 };
    }
    if (f < REVEAL) {
      // slow motion: one leap at the line, hand out for the apron. His back foot is still in the air when he grabs.
      const k = seg(f, SLOW, REVEAL);
      const p = lerp3(SLOW_FROM, SLOW_TO, k);
      return { vis: true, pos: [p[0], 0.4 * Math.sin(k * Math.PI * 0.85), p[2]], pose: { turn: 0, lean: 0.06, leanFwd: 0.14 + 0.1 * k, headNod: -0.12, headTilt: -0.06,
        legL: 0.7 + 0.2 * k, legR: -0.5 - 0.3 * k, armR: { swing: -0.4, raise: 0.5, bend: 0.5 }, armL: { swing: 1.5 + 0.4 * k, raise: 0.35 + 0.2 * k, bend: 0.3 * (1 - k) } }, expr: "senyum", talk, tea: 0.4 };
    }
    // the reveal: he holds it up, and it has flowers on it
    const seen = ease(seg(f, REVEAL + 12, REVEAL + 20));
    let expr: Expr = "senyum";
    if (f >= REVEAL + 14) expr = "kaget";
    if (f >= S("g05") - 2) expr = "malas";
    if (f >= E("g05") + 2) expr = "panik";
    return { vis: true, pos: REVEAL_POS, pose: { ...base, turn: 0.05, headTurn: 0.5 * seen, headTilt: (base.headTilt ?? 0) + 0.1 * seen, bob: (base.bob ?? 0) + bump(f, REVEAL, 10) * 0.06,
      armR: cup, armL: { swing: 1.0, raise: 0.8, bend: 0.2 } }, expr, talk, tea: 0.4 };
  }
  // now: soaked, tugging at Isti's phone
  const now2 = f >= CUT_NOW;
  const tugging = now2 ? 1 - ease(seg(f, PULL - 2, PULL + 6)) : 1;
  const tug = Math.sin(t * 7) * 0.5 + 0.5;
  const rant = Math.max(pulse(f, W("g02", "Yang") - 3, E("g02") + 2, 5), pulse(f, S("g07") - 2, E("g07") + 2, 5));
  const toDina = ease(seg(f, DINA_IN - 4, DINA_IN + 8)) * (1 - ease(seg(f, POP + 4, POP + 12)));
  const flail = pulse(f, S("g09") - 2, E("g09") + 2, 5);
  const gape = ease(seg(f, TEA, TEA + 10));
  const tea = now2 ? 0.3 + 0.62 * ease(seg(f, TEA + 4, TEA + 34)) : 0.3;
  let expr: Expr = "kesal";
  if (f >= PULL && now2) expr = "kaget";
  if (f >= S("g07") - 3) expr = "kesal";
  if (f >= DINA_IN + 2) expr = "terpesona";
  if (f >= W("g08", "video") + 4) expr = "panik";
  if (f >= E("g09") + 4) expr = "sedih";
  if (f >= W("g10", "Aku") - 2) expr = "kaget";
  if (f >= TEA + 12) expr = "terpesona";
  if (f >= POP + 6) expr = "kaget";
  if (f >= S("g11") + 20) expr = "malas";
  const REACH: ArmPose = { swing: 0.8 + 0.1 * tug, raise: 0.3, bend: 0.2 + 0.2 * tug };   // his left hand on her phone
  let armL = mixArm({ swing: 0.2, raise: 0.08, bend: 0.3 }, REACH, tugging);
  armL = mixArm(armL, { swing: 0.6, raise: 0.9 + Math.sin(t * 13) * 0.15, bend: 0.7 }, rant * (1 - tugging * 0.6));
  armL = mixArm(armL, { swing: 0.8, raise: 0.5 + Math.sin(t * 16) * 0.25, bend: 0.9 }, flail);
  return { vis: true, pos: APRI_AT, pose: { ...base, turn: lerpA(0.55, 0.85, toDina), lean: 0.05 * tugging * (tug - 0.5) * 2, leanFwd: 0.06 * rant + 0.08 * flail,
    bob: (base.bob ?? 0) + bump(f, W("g02", "aku") - 2, 8) * 0.05 + flail * Math.abs(Math.sin(t * 10)) * 0.02, squash: (base.squash ?? 0) + 0.03 * gape,
    headTurn: -0.25 + 0.3 * toDina, headTilt: (base.headTilt ?? 0) + 0.1 * gape, armR: cup, armL }, expr, talk, tea };
}

function isti(f: number): State {
  const t = f / 30;
  const talk = talking("isti", f);
  if (f >= END_CARD) return HIDDEN;
  const base = idlePose(t, 2);
  if (isFlash(f)) {
    const SELFIE: ArmPose = { swing: 1.1, raise: 0.25, bend: 0.85 };
    if (f < MONT - 14) {
      // live: talking to her phone, one hand presenting Apri
      const present = pulse(f, W("g03", "Apri") - 3, W("g03", "Sawer") - 4, 6);
      const beg = pulse(f, W("g03", "Sawer") - 3, E("g03") + 4, 5);
      return { vis: true, pos: ISTI_FB, pose: { ...base, turn: 0.08, bob: Math.abs(Math.sin(t * 5)) * 0.02 + beg * 0.03, headTilt: Math.sin(t * 2.6) * 0.07, lean: 0.06 * present,
        armR: SELFIE, armL: { swing: 0.3 + 0.2 * beg, raise: 0.1 + 1.2 * present + 0.5 * beg, bend: 0.3 + 0.8 * beg } }, expr: "ketawa", talk };
    }
    // the rain is Apri's problem: she films from the terrace
    const r1 = seg(f, MONT - 14, MONT - 2), r2 = seg(f, MONT - 2, MONT + 12);
    if (r2 < 1) {
      const [a, b, k] = r1 < 1 ? [ISTI_FB, VIA_I, r1] as const : [VIA_I, ISTI_COVER, r2] as const;
      return { vis: true, pos: lerp3(a, b, k), pose: { ...walkPose(f / 5, 1.2), turn: face(a, b), leanFwd: 0.2, armR: SELFIE }, expr: "panik", talk };
    }
    return { vis: true, pos: ISTI_COVER, pose: { ...base, turn: 0.55, bob: Math.abs(Math.sin(t * 6)) * 0.015, headTilt: 0.06, armR: { swing: 1.15, raise: 0.1, bend: 0.5 }, armL: { swing: 0.3, raise: 0.1, bend: 0.4 } }, expr: "ketawa", talk };
  }
  const now2 = f >= CUT_NOW;
  const tugging = now2 ? 1 - ease(seg(f, PULL - 2, PULL + 6)) : 1;
  const tug = Math.sin(t * 7) * 0.5 + 0.5;
  // she ends up between Apri and Dina, and follows whoever is talking like a tennis match
  const toD = Math.max(pulse(f, DINA_IN - 2, TO_APRI9, 8), pulse(f, G10, TEA, 8)) * (1 - ease(seg(f, POP, POP + 6)));
  const pop = ease(seg(f, POP, POP + 10));
  const ask = ease(seg(f, ASK - 6, ASK + 2));                   // turns to the lens for "Menurut kalian"
  const count = pulse(f, W("g01", "Dua") - 2, W("g01", "Adil") - 4, 5);
  const finger = pulse(f, W("g11", "Menurut") - 3, E("g11") + 6, 5);
  const pos = lerp3(ISTI_AT, ISTI_MID, pop);
  let expr: Expr = "senyum";
  if (f >= W("g01", "Adil") - 2) expr = "ketawa";
  if (f >= TO_APRI) expr = "senyum";
  if (now2) expr = "kesal";
  if (f >= PULL) expr = "licik";
  if (f >= S("g07")) expr = "malas";
  if (f >= DINA_IN) expr = "senyum";
  if (f >= W("g08", "video")) expr = "licik";
  if (f >= S("g10") + 10) expr = "netral";
  if (f >= W("g10", "Mau")) expr = "kaget";
  if (f >= ASK - 4) expr = "senyum";
  const HOLD: ArmPose = { swing: 0.8 - 0.1 * tug, raise: 0.3, bend: 0.25 + 0.2 * (1 - tug) };      // the phone, out between them
  const HUGP: ArmPose = { swing: 0.55, raise: -0.1, bend: 1.5 };                                  // the phone, safe at her chest
  const armR = mixArm(HUGP, HOLD, tugging);
  let armL: ArmPose = { swing: 0.3, raise: 0.08 + 0.5 * count, bend: 0.4 + 0.9 * count };
  armL = mixArm(armL, { swing: 0.6, raise: 0.5, bend: 1.5 }, finger);
  const turn = lerpA(lerpA(lerpA(-0.35, -0.6, tugging), 0.6, toD), 0, Math.max(pop * 0.5, ask));
  return { vis: true, pos, pose: { ...base, turn, lean: -0.05 * tugging * (tug - 0.5) * 2, leanFwd: 0.06 * pop * (1 - ask),
    bob: (base.bob ?? 0) + bump(f, POP + 2, 10) * 0.07 + count * Math.abs(Math.sin(t * 6)) * 0.015, headTurn: 0.3 * tugging - 0.2 * toD, headTilt: (base.headTilt ?? 0) + 0.08 * finger,
    armL, armR }, expr, talk };
}

function dina(f: number): State {
  const t = f / 30;
  const talk = talking("dina", f);
  if (f < DINA_IN - 20 || f >= END_CARD) return HIDDEN;
  const hair = 0.35 + Math.sin(t * 2) * 0.1;
  const TOWEL: ArmPose = { swing: 0.7, raise: 0.0, bend: 1.1 };
  const ARRIVE = S("g08") - 2;
  if (f < ARRIVE) {
    // the last two steps in: the lens finds her as she arrives
    const k = seg(f, DINA_IN - 20, ARRIVE);
    return { vis: true, pos: lerp3(DINA_FROM, DINA_AT, k), pose: { ...walkPose((f - DINA_IN) / 14, 0.7), turn: -0.9, headTurn: -0.1, hair: 0.35 + Math.sin(t * 3) * 0.12, armL: TOWEL }, expr: "senyum", talk };
  }
  const offer = pulse(f, S("g08") - 2, S("g09") - 4, 8);
  const invite = pulse(f, W("g10", "Mau") - 4, E("g10") + 8, 6);
  const pop = ease(seg(f, POP + 2, POP + 10));
  let expr: Expr = "senyum";
  if (f >= S("g09") + 6) expr = "netral";
  if (f >= S("g10") - 2) expr = "ketawa";
  if (f >= W("g10", "Aku") - 4) expr = "senyum";
  if (f >= POP + 6) expr = "kaget";
  if (f >= ASK) expr = "senyum";
  return { vis: true, pos: DINA_AT, pose: { ...idlePose(t, 5), turn: lerpA(-0.9, -0.35, pop), headTurn: -0.15 + 0.15 * pop, headTilt: 0.07 + 0.1 * invite, hair, bob: bump(f, ARRIVE, 10) * 0.05,
    armL: mixArm(TOWEL, { swing: 1.05, raise: 0.15, bend: 0.45 }, offer), armR: { swing: 0.3 + 0.5 * invite, raise: 0.05 + 0.5 * invite, bend: 0.5 + 0.7 * invite } }, expr, talk };
}

const DIRECT: Record<Who, (f: number) => State> = { apri, isti, dina };

// ---------- shots ----------
type Cam = { pos: V3; look: V3; fov: number };
type Shot = { from: number; a: Cam; b?: Cam; glow?: number; who?: Who; lock?: boolean; dyn?: (f: number) => Cam };
/** camera `dist` away from `target` at yaw `ang` (same convention as `face`), lens at height `y` */
const around = (target: V3, ang: number, dist: number, y: number, lookY: number, fov: number): Cam => ({
  pos: [target[0] + Math.sin(ang) * dist, y, target[2] + Math.cos(ang) * dist], look: [target[0], lookY, target[2]], fov,
});
const push = (c: Cam, k = 0.9): Cam => ({ ...c, pos: lerp3(c.look, c.pos, k) as V3 });

const TUG_AT: V3 = [(APRI_AT[0] + ISTI_AT[0]) / 2, 0, APRI_AT[2]];
const TUG_CAM = around(TUG_AT, 0.06, 10.2, 1.7, 1.4, 32);
const apriCU = (ang: number, d: number) => around(APRI_AT, ang, d, 1.7, 1.55, 30);
const istiCU = (ang: number, d: number) => around(ISTI_AT, ang, d, 1.7, 1.55, 30);
const dinaCU = (ang: number, d: number) => around(DINA_AT, ang, d, 1.72, 1.6, 30);
const FB_TWO = around([(ISTI_FB[0] + APRI_FB[0]) / 2, 0, 1.2], 0.05, 8.4, 1.7, 1.5, 32);
/** the laundry run: a wide lens that pans with him (smoothed, his route turns on a sixpence) */
const montCam = (f: number): Cam => {
  let x = 0, n = 0;
  for (let k = -8; k <= 8; k += 4) { x += route(f + k).pos[0]; n++; }
  return { pos: [2.9, 2.2, 4.6], look: [2.9 + 0.85 * (x / n - 2.9), 1.85, -2.0], fov: 44 };
};
const SLOW_CAM: Cam = { pos: [GAP_X, 1.9, 4.4], look: [GAP_X, 1.95, -1.5], fov: 40 };           // through the gap: the apron on the left, the daster on the right
const REVEAL_CAM = around([2.6, 0, REVEAL_POS[2]], 0, 9.2, 1.6, 1.4, 30);                       // the apron still on the line, Apri, the daster
const THREE_CAM = around([-0.65, 0, -3.1], 0, 12.6, 1.7, 1.3, 32);                              // Apri, Isti, the post, Dina
const askCU = (d: number) => around(ISTI_MID, 0, d, 1.7, 1.55, 30);
const RAW_SHOTS: Shot[] = [
  { from: 0, lock: true, a: TUG_CAM },                                                         // hidden behind the phone screen
  { from: HOOK_END, lock: true, a: TUG_CAM, b: push(TUG_CAM, 0.95) },
  { from: TO_APRI, who: "apri", a: apriCU(0.3, 5.5), b: apriCU(0.3, 5.1) },
  { from: TITLE, lock: true, a: FB_TWO, b: push(FB_TWO, 0.95) },
  { from: MONT, lock: true, a: montCam(MONT), dyn: montCam },
  { from: SLOW, lock: true, a: SLOW_CAM, b: push(SLOW_CAM, 0.93) },
  { from: REVEAL, lock: true, a: REVEAL_CAM, b: push(REVEAL_CAM, 0.94) },
  { from: CUT_NOW, lock: true, a: push(TUG_CAM, 0.95), b: push(TUG_CAM, 0.91) },
  { from: PULL, who: "isti", a: istiCU(-0.3, 5.4), b: istiCU(-0.3, 5.1) },
  { from: S("g07") - 4, who: "apri", a: apriCU(0.3, 5.4), b: apriCU(0.3, 5.1) },
  { from: DINA_IN, who: "dina", a: dinaCU(-0.3, 5.7), b: dinaCU(-0.3, 5.3), glow: 0.8 },
  { from: TO_APRI9, who: "apri", a: apriCU(0.4, 5.4), b: apriCU(0.4, 5.1) },
  { from: G10, who: "dina", a: dinaCU(-0.3, 5.4), b: dinaCU(-0.3, 5.1), glow: 0.5 },
  { from: TEA, who: "apri", a: apriCU(0.4, 5.3), b: apriCU(0.4, 4.9), glow: 0.6 },
  { from: POP, lock: true, a: THREE_CAM, b: push(THREE_CAM, 0.84) },
  { from: ASK, lock: true, a: askCU(5.8), b: askCU(5.2) },
];
/* ---- auto-dodge: keep every shot clear of walls and of other actors' heads, and in front of its subject ---- */
const WHO_ALL: Who[] = ["apri", "isti", "dina"];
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
const KICKS: [number, number][] = [[THUNDER, 0.5], [MONT - 6, 0.5], [REVEAL, 0.45], [POP + 2, 0.3]];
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
  if (s.dyn) { const c = s.dyn(f); return { s, pos: c.pos, look: c.look, fov: c.fov }; }
  const b = s.b ?? s.a;
  const e = ease(k);
  return { s, pos: lerp3(s.a.pos, b.pos, e), look: lerp3(s.a.look, b.look, e), fov: lerp(s.a.fov, b.fov, e) };
};

// every episode can be someone's first: the name cards come back each time
const NAME_CARDS: { at: number; name: string; sub: string; color: string; dur?: number }[] = [
  { at: HOOK_END + 6, name: "ISTI", sub: "semua dijadikan konten", color: "#3f9f7f" },
  { at: TO_APRI + 4, name: "APRI", sub: "nunggak kos 3 bulan", color: "#f08a3c" },
  { at: DINA_IN + 4, name: "DINA", sub: "calon pemilik kedai kopi", color: "#e57aa0", dur: 48 },
];

// ---------- props ----------
const signTex = () => clothTex("kos-ep6-jasa", (g, s) => {
  g.fillStyle = "#c9a06a"; g.fillRect(0, 0, s, s);
  g.strokeStyle = "#8a6a40"; g.lineWidth = s * 0.03; g.strokeRect(s * 0.03, s * 0.03, s * 0.94, s * 0.94);
  g.fillStyle = "#2b2233"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `bold ${Math.round(s * 0.17)}px sans-serif`; g.fillText("JASA", s / 2, s * 0.16);
  g.font = `bold ${Math.round(s * 0.15)}px sans-serif`; g.fillText("ANGKAT", s / 2, s * 0.35); g.fillText("JEMURAN", s / 2, s * 0.53);
  g.fillStyle = "#c8283c"; g.font = `bold ${Math.round(s * 0.24)}px sans-serif`; g.fillText("Rp2.000", s / 2, s * 0.79);
}, 512);
const CLOTHES: { x: number; w: number; h: number; color: string; gone: number; kind?: "celemek" | "daster" }[] = [
  { x: 0.95, w: 0.6, h: 0.7, color: "#5fa8e8", gone: GONE[2] },
  { x: 1.85, w: 0.56, h: 0.78, color: "#a8663c", gone: 1e9, kind: "celemek" },
  { x: 3.8, w: 0.74, h: 1.0, color: "#7a4fa3", gone: REVEAL, kind: "daster" },
  { x: 4.6, w: 0.55, h: 0.6, color: "#ffffff", gone: GONE[0] },
  { x: 5.25, w: 0.5, h: 0.6, color: "#ffd85c", gone: GONE[1] },
];
/** Bu Endang's daster, hanging from its top edge at the group's origin */
const mkDaster = (w: number, h: number) => {
  const g = new THREE.Group();
  const m = toon("#ffffff", { map: flowers("#7a4fa3", "#f5c2da", "#ffd85c"), side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, h), m); body.position.y = -h / 2; body.castShadow = true; g.add(body);
  for (const sx of [-1, 1]) { const sl = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.3, h * 0.26), m); sl.position.set(sx * w * 0.5, -h * 0.16, 0); sl.rotation.z = sx * 0.35; sl.castShadow = true; g.add(sl); }
  return g;
};
const buildLine = () => {
  const g = new THREE.Group();
  const pole = toon("#8a8f99");
  for (const x of [0.3, 5.75]) g.add(mesh(cyl(0.04, 0.04, LINE_Y + 0.05, 10), pole, x, (LINE_Y + 0.05) / 2, LINE_Z));
  const wire = mesh(cyl(0.008, 0.008, 5.45, 4), toon("#555"), 3.025, LINE_Y, LINE_Z); wire.rotation.z = Math.PI / 2; g.add(wire);
  const items = CLOTHES.map((c) => {
    const p = new THREE.Group(); p.position.set(c.x, LINE_Y - 0.01, LINE_Z);
    if (c.kind === "daster") p.add(mkDaster(c.w, c.h));
    else {
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(c.w, c.h), toon(c.color, { side: THREE.DoubleSide, key: `ep6cl|${c.color}` })); cloth.position.y = -c.h / 2; cloth.castShadow = true; p.add(cloth);
      if (c.kind === "celemek") {
        // cream pocket and trim, so it does not melt into the wooden doors behind it
        const cream = toon("#f8e6c8", { side: THREE.DoubleSide, key: "ep6cream" });
        for (const s of [-1, 1]) {
          const pk = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.24), cream); pk.position.set(0, -c.h * 0.62, s * 0.004); p.add(pk);
          const top = new THREE.Mesh(new THREE.PlaneGeometry(c.w, 0.09), cream); top.position.set(0, -0.045, s * 0.004); p.add(top);
          const hem = new THREE.Mesh(new THREE.PlaneGeometry(c.w, 0.06), cream); hem.position.set(0, -c.h + 0.03, s * 0.004); p.add(hem);
          for (const e of [-1, 1]) { const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.05, c.h), cream); edge.position.set(e * (c.w / 2 - 0.025), -c.h / 2, s * 0.004); p.add(edge); }
        }
      }
    }
    g.add(p);
    return p;
  });
  return { g, items };
};
const mkBundle = () => {
  const g = new THREE.Group(); g.position.set(0, -0.3, 0.05);
  ([["#ffffff", -0.08, 0.06], ["#ffd85c", 0.1, 0.1], ["#5fa8e8", 0.0, 0.2]] as [string, number, number][]).forEach(([c, x, y], i) => {
    const b = mesh(sphere(0.17), toon(c), x, y + 0.05, 0.18 + (i % 2) * 0.06); b.scale.set(1.2, 0.8, 1); g.add(b);
  });
  return g;
};
const mkPile = (colors: string[]) => {
  const g = new THREE.Group();
  colors.forEach((c, i) => { const b = mesh(sphere(0.2), toon(c), i * 0.24 - 0.12, 0.1, (i % 2) * 0.1); b.scale.set(1.3, 0.55, 1.1); g.add(b); });
  return g;
};
const mkTowel = () => {
  const g = new THREE.Group(); g.position.set(0, -0.3, 0.05);
  g.add(mesh(rbox(0.3, 0.13, 0.38, 0.04), toon("#bfe6f7"), 0, 0.02, 0.14));
  g.add(mesh(rbox(0.305, 0.135, 0.07, 0.03), toon("#ffffff"), 0, 0.02, 0.14));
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

const RAINY = "#8f9bb0", STORM = "#5d687f";
/** lightning: two flashes in the flashback */
const bolt = (f: number) => Math.max(...[THUNDER, MONT - 6].map((a) => (f >= a && f < a + 10 ? [1, 0.2, 0.9, 0.5, 0.3, 0.2, 0.12, 0.08, 0.04, 0.02][f - a] : 0)));
const PILE_AT: V3 = [2.45, 0, -3.95];
const Scene: React.FC<{ f: number; glow: number }> = ({ f, glow }) => {
  const { scene } = useThree();
  const kos = useMemo(() => {
    const set = buildKos();
    set.ember.visible = false;
    const board = buildBoard();
    board.swing.rotation.y = Math.PI;
    const line = buildLine();
    const pile1 = mkPile(["#ffffff", "#ffd85c"]); pile1.position.set(...PILE_AT);
    const pile2 = mkPile(["#5fa8e8"]); pile2.position.set(PILE_AT[0] + 0.05, 0.2, PILE_AT[2]);
    // the one in his hand at the reveal: held out low beside him, so his face stays clear
    const held = new THREE.Group();
    const heldD = mkDaster(0.74, 1.0); heldD.scale.setScalar(1.1); held.add(heldD);
    const drips = new THREE.Group();
    const water = toon("#9fd8ff", { transparent: true, opacity: 0.85, key: "ep6drip" });
    for (let i = 0; i < 6; i++) { const d = mesh(sphere(0.035), water); d.castShadow = false; d.scale.set(0.8, 1.5, 0.8); drips.add(d); }
    const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.55, 28), toon("#b9def2", { transparent: true, opacity: 0.6, key: "ep6puddle" }));
    puddle.rotation.x = -Math.PI / 2; puddle.position.set(APRI_AT[0], 0.012, APRI_AT[2] + 0.1); puddle.scale.set(1.2, 0.8, 1);
    const g = new THREE.Group(); g.add(set.root, board.fixed, board.swing, line.g, pile1, pile2, held, drips, puddle);
    return { g, line, pile1, pile2, held, drips, puddle };
  }, []);
  const cast = useMemo(() => ({ apri: new Warga(APRI), isti: new Warga(ISTI), dina: new Warga({ ...DINA, prop: null }) }) as Record<Who, Warga>, []);
  const extra = useMemo(() => {
    const bundle = mkBundle();
    cast.apri.foreL.add(bundle);
    cast.dina.foreL.add(mkTowel());
    // the cardboard sign on Apri's chest (on his root, so it stays upright whatever his arms do)
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), toon("#ffffff", { map: signTex(), key: "kos-ep6-jasa", side: THREE.DoubleSide })); sign.castShadow = true;
    sign.position.set(0, 0.95, 0.31); sign.rotation.x = -0.06;
    cast.apri.root.add(sign);
    return { bundle, sign };
  }, [cast]);
  const key = useMemo(() => {
    const l = new THREE.DirectionalLight("#eef2ff", 1.5);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera as THREE.OrthographicCamera;
    c.left = -10; c.right = 10; c.top = 10; c.bottom = -10; c.near = 0.5; c.far = 40;
    l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; l.shadow.radius = 4;
    l.position.set(5, 11, 8);
    return l;
  }, []);
  const fx = useMemo(() => ({
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.25, luminanceThreshold: 0.95, mipmapBlur: true }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
  }), []);

  const fb = isFlash(f);
  const z = bolt(f);
  if (!(scene.background instanceof THREE.Color)) scene.background = new THREE.Color(RAINY);
  if (!(scene.fog instanceof THREE.Fog)) scene.fog = new THREE.Fog(RAINY, 16, 42);
  const sky = new THREE.Color(fb ? STORM : RAINY).lerp(new THREE.Color("#ffffff"), z * 0.7);
  (scene.background as THREE.Color).copy(sky);
  (scene.fog as THREE.Fog).color.copy(sky);
  key.intensity = (fb ? 1.15 : 1.5) + z * 4;
  fx.bloom.intensity = 0.25 + glow * 0.2;
  fx.bloom.luminanceMaterial.threshold = 0.95 - glow * 0.1;

  const st = { apri: DIRECT.apri(f), isti: DIRECT.isti(f), dina: DIRECT.dina(f) };
  (Object.keys(cast) as Who[]).forEach((k, i) => {
    const w = cast[k];
    const s = st[k];
    w.root.visible = s.vis;
    if (!s.vis) return;
    w.root.rotation.set(0, 0, 0);
    w.setPose(s.pose);
    w.root.position.set(...s.pos);
    w.setFace(s.expr, s.talk, s.expr === "terpesona" || s.expr === "ketawa" ? 0 : blinkAt(f, i));
    if (s.tea !== undefined) w.setTea(s.tea);
    w.root.updateMatrixWorld(true);
  });
  extra.sign.visible = fb;
  extra.bundle.visible = fb && carrying(f);
  // the line empties as he runs; the wind takes what is left. (It is only up in the flashback: on the terrace it would
  // put a pole between the three of them in the last wide shot.)
  kos.line.g.visible = fb;
  const ts = slowT(f) / 30;
  kos.line.items.forEach((p, i) => {
    p.visible = f < CLOTHES[i].gone;
    p.rotation.x = Math.sin(ts * 3.1 + i * 1.3) * (fb && f >= MONT - 10 ? 0.14 : 0.04);
  });
  kos.pile1.visible = !fb || f >= MONT + 44;
  kos.pile2.visible = !fb || f >= MONT + 102;
  // the daster hangs from his raised left hand
  kos.held.visible = fb && f >= REVEAL;
  const hand = new THREE.Vector3(0, -0.3, 0.02);
  cast.apri.foreL.localToWorld(hand);
  kos.held.position.set(hand.x, hand.y + 0.1, hand.z + 0.05);
  kos.held.rotation.set(0, 0, Math.sin(f * 0.25) * 0.05);
  // soaked: he drips on the terrace floor
  kos.drips.visible = !fb; kos.puddle.visible = !fb;
  kos.drips.children.forEach((d, i) => {
    const ph = (f * 0.035 + i * 0.37) % 1;
    d.position.set(APRI_AT[0] + [-0.5, 0.48, -0.2, 0.3, -0.42, 0.12][i], 1.9 - ph * ph * 1.85 - (i % 2) * 0.5, APRI_AT[2] + [0.15, 0.2, 0.5, 0.48, 0.3, 0.52][i]);
  });

  return (
    <>
      <CamRig f={f} />
      <hemisphereLight args={[glow > 0.5 ? "#fff0f5" : "#e4eaf6", "#8d90a8", (fb ? 0.95 : 1.2) + z * 1.5]} />
      <primitive object={key} />
      <directionalLight args={[glow > 0.3 ? "#ffa8d6" : "#bcd4ff", 0.8 + glow * 0.5]} position={[-6, 5, -8]} />
      {/* the terrace lamp: it is dim under the balcony on a day like this */}
      <pointLight args={["#ffe2b0", fb ? 0 : 1.4, 8, 2]} position={[-1.0, 2.5, -2.3]} />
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

/* ---- rain, drawn over the render: heavier in the flashback, a quarter speed during the slow-motion reach ---- */
const DROPS = Array.from({ length: 110 }, (_, i) => ({ x: (i * 197.3) % 1180 - 50, o: (i * 613.7) % 2100, v: 46 + (i * 37) % 26, l: 60 + (i * 53) % 70, a: 0.25 + ((i * 29) % 10) / 22 }));
const Rain: React.FC<{ f: number }> = ({ f }) => {
  if (f < HOOK_END || f >= END_CARD) return null;
  const fb = isFlash(f);
  const k = fb ? interpolate(f, [MONT - 12, MONT + 8], [0, 1], CL) : 0.5;
  if (k <= 0.01) return null;
  const t = fb ? slowT(f) : f;
  const n = Math.round(DROPS.length * (0.35 + 0.65 * k));
  return (
    <AbsoluteFill style={{ opacity: 0.35 + 0.4 * k }}>
      <AbsoluteFill style={{ background: `rgba(150,165,190,${0.1 * k})` }} />
      {DROPS.slice(0, n).map((d, i) => (
        <div key={i} style={{ position: "absolute", left: d.x - ((t * d.v * 0.16 + d.o) % 2100) * 0.14 + 150, top: ((t * d.v + d.o) % 2100) - 120, width: 4, height: d.l, borderRadius: 2, background: `rgba(225,238,255,${d.a})`, transform: "rotate(8deg)" }} />
      ))}
    </AbsoluteFill>
  );
};

const rp = (n: number) => "Rp" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
/* ---- hook: her phone, the live just ended, two hands on it ---- */
const HookPhone: React.FC<{ f: number }> = ({ f }) => {
  if (f >= HOOK_END) return null;
  const tug = Math.sin(f * 1.1) * 5;
  const pop = interpolate(f, [0, 4, 7], [0.9, 1.05, 1], CL);
  const hand = (side: number, color: string, sleeve: string) => (
    <div style={{ position: "absolute", top: 1010, [side < 0 ? "left" : "right"]: -150 + tug * side * -6, width: 330, height: 170, borderRadius: 85, background: color, border: "8px solid #0d0f18" }}>
      <div style={{ position: "absolute", top: -8, [side < 0 ? "left" : "right"]: -60, width: 200, height: 170, borderRadius: 30, background: sleeve, border: "8px solid #0d0f18" }} />
    </div>
  );
  return (
    <AbsoluteFill style={{ background: "#0d0f18", fontFamily, alignItems: "center" }}>
      <div style={{ position: "absolute", top: 330, width: 800, height: 1120, borderRadius: 70, background: "#171a27", border: "10px solid #2b3046", transform: `translateX(${tug * 9}px) rotate(${tug * 0.7}deg) scale(${pop})`, boxShadow: "0 40px 90px rgba(0,0,0,0.6)" }}>
        <div style={{ position: "absolute", top: 90, left: 0, right: 0, textAlign: "center" }}>
          <span style={{ fontWeight: 700, fontSize: 44, color: "#fff", background: "#5b6078", padding: "6px 30px", borderRadius: 16 }}>LIVE SELESAI</span>
        </div>
        <div style={{ position: "absolute", top: 270, left: 0, right: 0, textAlign: "center", fontWeight: 600, fontSize: 68, color: "#aab0c8" }}>Saweran live</div>
        <div style={{ position: "absolute", top: 370, left: 0, right: 0, textAlign: "center", fontWeight: 700, fontSize: 168, color: "#ffd85c" }}>Rp220.000</div>
        <div style={{ position: "absolute", top: 860, left: 0, right: 0, textAlign: "center", fontWeight: 700, fontSize: 96, color: "#ff5a6a" }}>Punya siapa?</div>
      </div>
      {hand(-1, "#d9a273", "#f08a3c")}
      {hand(1, "#e2ad82", "#f3d36b")}
    </AbsoluteFill>
  );
};

/** the amount stays on screen while they argue */
const TotalChip: React.FC<{ f: number }> = ({ f }) => {
  if (f < HOOK_END || f >= END_CARD || isFlash(f)) return null;
  return (
    <div style={{ position: "absolute", top: 60, right: 44, fontFamily, textAlign: "right", background: "rgba(13,15,24,0.9)", borderRadius: 22, padding: "8px 24px 12px" }}>
      <div style={{ fontWeight: 600, fontSize: 30, color: "#aab0c8" }}>Saweran live</div>
      <div style={{ fontWeight: 700, fontSize: 56, lineHeight: 1, color: "#ffd85c" }}>Rp220.000</div>
    </div>
  );
};

/** now -> "1 jam sebelumnya..." -> and a white flash back to now */
const Title: React.FC<{ f: number }> = ({ f }) => {
  if (f < TITLE - 4 || f >= CUT_NOW + 8) return null;
  const a = interpolate(f, [TITLE - 4, TITLE, FB_IN - 6, FB_IN], [0, 1, 1, 0], CL);
  const out = interpolate(f, [CUT_NOW - 3, CUT_NOW, CUT_NOW + 6], [0, 0.8, 0], CL);
  return (
    <>
      <AbsoluteFill style={{ background: `rgba(13,10,18,${a})`, alignItems: "center", justifyContent: "center", fontFamily }}>
        <div style={{ opacity: a, fontWeight: 700, fontSize: 84, color: "#fff" }}>1 jam sebelumnya…</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "#fff", opacity: out }} />
    </>
  );
};

/* ---- the live: badge, gift counter, comments. Everything the viewers did while Apri ran. ---- */
const GIFTS: [number, number][] = [[MONT, 0], [MONT + 30, 15000], [MONT + 62, 40000], [MONT + 96, 75000], [SLOW + 20, 120000], [REVEAL + 14, 220000]];
const gifts = (f: number) => {
  let v = 0;
  for (let i = 1; i < GIFTS.length; i++) v = lerp(v, GIFTS[i][1], ease(seg(f, GIFTS[i][0], GIFTS[i][0] + 12)));
  return v;
};
const COMMENTS: { at: number; who: string; txt: string; gift?: boolean; color: string }[] = [
  { at: FB_IN + 10, who: "rara", txt: "live apa nih", color: "#ff9ec4" },
  { at: W("g03", "jemuran") + 12, who: "bimo", txt: "jasa apaan wkwk", color: "#8fd0ff" },
  { at: MONT + 6, who: "sinta", txt: "hujan woy!", color: "#b9f29a" },
  { at: MONT + 28, who: "dodi", txt: "nyawer Rp5.000", gift: true, color: "#ffd85c" },
  { at: MONT + 50, who: "rara", txt: "semangat mas!", color: "#ff9ec4" },
  { at: MONT + 72, who: "tante yuli", txt: "nyawer Rp10.000", gift: true, color: "#ffd85c" },
  { at: MONT + 94, who: "bimo", txt: "lari mas lari", color: "#8fd0ff" },
  { at: SLOW - 14, who: "sinta", txt: "gayanya pahlawan wkwk", color: "#b9f29a" },
  { at: REVEAL + 10, who: "rara", txt: "ITU DASTER WOY", color: "#ff9ec4" },
  { at: REVEAL + 20, who: "pak rt", txt: "nyawer Rp50.000", gift: true, color: "#ffd85c" },
];
// kept clear of his face (left of centre) and of the daster (right, lower half)
const BURST: [number, number, number, number, string][] = [[600, 330, 5, 0, "MAS DASTER 😭"], [380, 450, -4, 5, "MAS DASTER 😭"], [850, 640, -7, 11, "wkwkwk"], [860, 780, 8, 15, "ngakak"],
  [840, 920, -5, 20, "sawer!"], [640, 555, 3, 26, "MAS DASTER 😭"]];
const Live: React.FC<{ f: number }> = ({ f }) => {
  if (f < FB_IN || f >= CUT_NOW) return null;
  const total = gifts(f);
  const bumpG = GIFTS.some(([a]) => f >= a && f < a + 8 && a > MONT);
  const shown = f >= SLOW && f < REVEAL ? [] : COMMENTS.filter((c) => f >= c.at).slice(-4);   // the slow motion is his, not theirs
  const viewers = Math.round(lerp(38, 87, seg(f, FB_IN, REVEAL)) + (f >= REVEAL ? (f - REVEAL) * 3 : 0));
  return (
    <AbsoluteFill style={{ fontFamily }}>
      <div style={{ position: "absolute", top: 160, left: 50, display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ fontWeight: 700, fontSize: 40, color: "#fff", background: "#e5283c", padding: "4px 22px", borderRadius: 14 }}><span style={{ opacity: Math.floor(f / 12) % 2 ? 0.4 : 1 }}>●</span> LIVE</div>
        <div style={{ fontWeight: 700, fontSize: 36, color: "#fff", background: "rgba(13,15,24,0.75)", padding: "6px 20px", borderRadius: 14 }}>isti · {viewers} nonton</div>
      </div>
      <div style={{ position: "absolute", top: 60, right: 44, textAlign: "right", background: "rgba(13,15,24,0.9)", borderRadius: 22, padding: "8px 24px 12px", transform: `scale(${bumpG ? 1.1 : 1})`, transformOrigin: "right top" }}>
        <div style={{ fontWeight: 600, fontSize: 30, color: "#aab0c8" }}>Saweran</div>
        <div style={{ fontWeight: 700, fontSize: 56, lineHeight: 1, color: "#ffd85c" }}>{rp(Math.round(total / 1000) * 1000)}</div>
      </div>
      <div style={{ position: "absolute", top: 250, left: 50, opacity: interpolate(f, [FB_IN + 4, FB_IN + 10], [0, 1], CL), fontWeight: 700, fontSize: 34, color: "#10152f", background: "#ffe08a", padding: "6px 22px", borderRadius: 14, transform: "rotate(-2deg)" }}>1 JAM SEBELUMNYA</div>
      {/* what he was after is still on the line */}
      <div style={{ position: "absolute", left: 30, top: 680, opacity: interpolate(f, [REVEAL + 18, REVEAL + 24], [0, 1], CL), fontWeight: 700, fontSize: 42, color: "#fff", background: "#e57aa0", padding: "4px 20px", borderRadius: 18, transform: "rotate(-3deg)", boxShadow: "0 6px 0 rgba(0,0,0,0.2)" }}>↑ celemek Dina</div>
      <div style={{ position: "absolute", left: 44, bottom: f >= MONT && f < REVEAL ? 400 : 640, display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
        {shown.map((c) => {
          const k = interpolate(f, [c.at, c.at + 5], [0, 1], CL);
          return (
            <div key={c.at} style={{ opacity: k, transform: `translateY(${(1 - k) * 20}px)`, background: c.gift ? "rgba(255,216,92,0.95)" : "rgba(13,15,24,0.72)", borderRadius: 22, padding: "8px 22px", fontWeight: 700, fontSize: 38, color: c.gift ? "#3a2333" : "#fff" }}>
              <span style={{ color: c.gift ? "#a2561c" : c.color }}>{c.who}</span> {c.txt}
            </div>
          );
        })}
      </div>
      {f >= REVEAL + 6 && BURST.map(([x, y, rot, d, txt], i) => {
        const k = interpolate(f, [REVEAL + 6 + d, REVEAL + 11 + d, REVEAL + 14 + d], [0, 1.2, 1], CL);
        if (k <= 0) return null;
        const big = txt.startsWith("MAS");
        return <div key={i} style={{ position: "absolute", left: x, top: y - (f - REVEAL - d) * 0.3, transform: `scale(${k}) rotate(${rot}deg)`, fontWeight: 700, fontSize: big ? 58 : 46, color: "#fff", background: big ? "#e5283c" : "rgba(13,15,24,0.8)", padding: "4px 22px", borderRadius: 18, boxShadow: "0 8px 0 rgba(0,0,0,0.25)" }}>{txt}</div>;
      })}
    </AbsoluteFill>
  );
};

/** slow motion, seen through the gap in the line: what he is aiming for (left) and what his hand is heading for (right) */
const Target: React.FC<{ f: number }> = ({ f }) => {
  if (f < SLOW + 6 || f >= REVEAL) return null;
  const k = interpolate(f, [SLOW + 6, SLOW + 12, SLOW + 15], [0, 1.12, 1], CL);
  const k2 = interpolate(f, [SLOW + 22, SLOW + 28, SLOW + 31], [0, 1.12, 1], CL);
  return (
    <>
      <div style={{ position: "absolute", top: 860, left: 40, transform: `scale(${k}) rotate(-3deg)`, transformOrigin: "left center", fontFamily, fontWeight: 700, fontSize: 50, color: "#fff", background: "#e57aa0", padding: "6px 26px", borderRadius: 20, boxShadow: "0 8px 0 rgba(0,0,0,0.2)" }}>↑ celemek Dina</div>
      <div style={{ position: "absolute", top: 980, right: 40, transform: `scale(${k2}) rotate(3deg)`, transformOrigin: "right center", fontFamily, fontWeight: 700, fontSize: 46, color: "#fff", background: "#7a4fa3", padding: "6px 24px", borderRadius: 20, boxShadow: "0 8px 0 rgba(0,0,0,0.2)" }}>daster Bu Endang ↑</div>
    </>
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

const NAMES: Record<Who, string> = { apri: "APRI", isti: "ISTI", dina: "DINA" };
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

// The end card is the question Isti just asked: the amount, and the two sides.
const EndCard: React.FC<{ f: number }> = ({ f }) => {
  const k = f - END_CARD;
  if (k < 0) return null;
  const head = interpolate(k, [2, 8], [0, 1], CL);
  const a = interpolate(k, [10, 16, 20], [0, 1.08, 1], CL);
  const or = interpolate(k, [20, 26], [0, 1], CL);
  const b = interpolate(k, [24, 30, 34], [0, 1.08, 1], CL);
  const ask = interpolate(k, [38, 46], [0, 1], CL);
  const bob = Math.sin(k / 4) * 10;
  const side = (small: string, big: string, sub: string, color: string, s: number, rot: number) => (
    <div style={{ margin: "0 60px", textAlign: "center", background: color, borderRadius: 44, padding: "20px 20px 26px", color: "#fff", opacity: clamp01(s), transform: `scale(${s}) rotate(${rot}deg)`, boxShadow: "0 18px 0 rgba(0,0,0,0.35)" }}>
      <div style={{ fontWeight: 700, fontSize: 56 }}>{small}</div>
      <div style={{ fontWeight: 700, fontSize: 168, lineHeight: 0.98 }}>{big}</div>
      <div style={{ fontWeight: 600, fontSize: 40, opacity: 0.9 }}>{sub}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: "#101019", fontFamily }}>
      <div style={{ position: "absolute", top: 190, left: 0, right: 0, textAlign: "center", opacity: head }}>
        <div style={{ fontWeight: 600, fontSize: 56, color: "#aab0c8" }}>Saweran live</div>
        <div style={{ fontWeight: 700, fontSize: 130, lineHeight: 1.05, color: "#ffd85c" }}>Rp220.000</div>
      </div>
      <div style={{ position: "absolute", top: 470, left: 0, right: 0 }}>
        {side("yang punya", "AKUN", "Isti: akun dan penontonnya", "#3f9f7f", a, -2)}
        <div style={{ textAlign: "center", margin: "14px 0 10px", fontWeight: 700, fontSize: 64, color: "#8b90a6", opacity: or }}>atau</div>
        {side("yang", "KERJA", "Apri: hujan-hujanan angkat jemuran", "#f08a3c", b, 2)}
      </div>
      <div style={{ position: "absolute", top: 1300, left: 0, right: 0, textAlign: "center", opacity: ask, transform: `translateY(${(1 - ask) * 24}px)` }}>
        <div style={{ fontWeight: 700, fontSize: 74, lineHeight: 1.15, color: "#fff" }}>Tulis pembagian<br />yang adil di komen</div>
        <div style={{ fontSize: 100, lineHeight: 1.1, transform: `translateY(${bob}px)` }}>👇</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- audio ----------
const sfx = (name: string) => staticFile(`sfx/kos/${name}.wav`);
const SFX: [number, string, number][] = [
  [0, "kaching", 0.5], [2, "pop", 0.4], [HOOK_END, "whoosh", 0.35], [TO_APRI, "whoosh", 0.25], [W("g02", "aku") - 2, "kick", 0.35],
  [TITLE - 2, "whoosh", 0.4], [THUNDER, "petir", 0.7], [MONT - 6, "petir", 0.8], [MONT, "whoosh", 0.4],
  ...GIFTS.slice(1).map(([a]) => [a, "kaching", 0.4] as [number, string, number]),
  ...COMMENTS.map((c) => [c.at, c.gift ? "ding" : "pop", 0.28] as [number, string, number]),
  [MONT + 43, "thud", 0.3], [MONT + 101, "thud", 0.3], [SLOW - 2, "scratch", 0.45], [SLOW + 4, "riser", 0.3], [REVEAL, "dug", 0.6], [REVEAL + 14, "tetot", 0.45], [REVEAL + 20, "womp", 0.3],
  ...BURST.map(([, , , d]) => [REVEAL + 6 + d, "pop", 0.25] as [number, string, number]),
  [CUT_NOW - 2, "whoosh", 0.4], [PULL, "pop", 0.4], [DINA_IN, "chime", 0.5], [DINA_IN + 6, "chime", 0.35], [W("g08", "video") + 4, "dug", 0.4],
  [S("g09") - 2, "boing", 0.35], [S("g10") + 14, "ding", 0.3], [TEA + 6, "chime", 0.4], [TEA + 30, "ding", 0.35], [POP, "scratch", 0.45], [POP + 2, "pop", 0.4], [ASK, "whoosh", 0.3], [END_CARD, "sting", 0.5],
  [END_CARD + 10, "pop", 0.4], [END_CARD + 24, "pop", 0.4], [END_CARD + 38, "ding", 0.4],
  ...NAME_CARDS.map((n) => [n.at, "pop", 0.4] as [number, string, number]),
];

export const KosEp6: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { s } = shotAt(frame);
  const glow = frame >= END_CARD ? 0 : s.glow ?? 0;
  const vol = (base: number, len: number, fadeIn = 20, fadeOut = 15) => (fr: number) => base * interpolate(fr, [0, fadeIn, len - fadeOut, len], [0, 1, 1, 0], CL);
  const in3d = frame >= HOOK_END && frame < END_CARD;
  const flashZ = bolt(frame);
  const slowmo = frame >= SLOW && frame < REVEAL;
  return (
    <AbsoluteFill style={{ background: RAINY }}>
      <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 38, near: 0.1, far: 200 }}>
        <Scene f={frame} glow={glow} />
      </ThreeCanvas>
      <Rain f={frame} />
      <Glow f={frame} g={glow} />
      <AbsoluteFill style={{ background: "#fff", opacity: flashZ * 0.55, display: in3d ? "block" : "none" }} />
      {/* slow motion gets a letterbox, like the hero shot he thinks it is */}
      <AbsoluteFill style={{ display: slowmo ? "block" : "none" }}>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 150, background: "#0d0f18" }} />
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 150, background: "#0d0f18" }} />
      </AbsoluteFill>
      <Live f={frame} />
      <Target f={frame} />
      <Title f={frame} />
      <HookPhone f={frame} />
      <TotalChip f={frame} />
      <div style={{ display: in3d ? "block" : "none", position: "absolute", top: 70, left: 50, fontFamily, fontWeight: 700, fontSize: 36, color: "#fff", background: "rgba(47,122,100,0.92)", padding: "10px 24px", borderRadius: 18 }}>
        Kos Bu Endang · Bagian 6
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
      {/* beds: rain under everything that happens in the rain (lighter on the terrace), music through the argument and the
          laundry run, a held breath for the slow-motion reach, and music again once we are back */}
      <Sequence from={0} durationInFrames={TITLE}>
        <Audio src={sfx("hujan")} loop volume={vol(0.2, TITLE, 6, 10)} />
      </Sequence>
      <Sequence from={MONT - 12} durationInFrames={CUT_NOW - MONT + 12}>
        <Audio src={sfx("hujan")} loop volume={(fr) => vol(0.42, CUT_NOW - MONT + 12, 20, 8)(fr) * (fr + MONT - 12 >= SLOW && fr + MONT - 12 < REVEAL ? 0.45 : 1)} />
      </Sequence>
      <Sequence from={CUT_NOW} durationInFrames={END_CARD - CUT_NOW}>
        <Audio src={sfx("hujan")} loop volume={vol(0.2, END_CARD - CUT_NOW, 8, 10)} />
      </Sequence>
      <Sequence from={HOOK_END} durationInFrames={TITLE - HOOK_END}>
        <Audio src={sfx("bgm")} volume={vol(0.13, TITLE - HOOK_END, 10, 8)} />
      </Sequence>
      <Sequence from={FB_IN} durationInFrames={SLOW - FB_IN}>
        <Audio src={sfx("bgm")} volume={(fr) => vol(0.14, SLOW - FB_IN, 12, 2)(fr) * (fr + FB_IN >= MONT ? 1.5 : 1)} />
      </Sequence>
      <Sequence from={SLOW} durationInFrames={REVEAL - SLOW}>
        <Audio src={sfx("love")} volume={vol(0.32, REVEAL - SLOW, 6, 2)} />
      </Sequence>
      <Sequence from={CUT_NOW} durationInFrames={POP - CUT_NOW}>
        <Audio src={sfx("bgm")} volume={vol(0.13, POP - CUT_NOW, 12, 2)} />
      </Sequence>
      <Sequence from={ASK} durationInFrames={END_CARD - ASK}>
        <Audio src={sfx("bgm")} volume={vol(0.13, END_CARD - ASK, 10, 6)} />
      </Sequence>
    </AbsoluteFill>
  );
};
