// "Kos Bu Endang" Bagian 7: "Modal Segelas Kopi" (naskah revisi 11 Des 2026 di KOS-BU-ENDANG-S1.md). 1080x1920, 30 fps.
// Timing comes from voice_ep7.json (tools/voice_kos_ep7.py). Same engine as Episode5/6. An info episode: what one glass
// of es kopi susu costs to make (about Rp7.000 against a Rp12.000 price), and why the Rp5.000 gap is not profit yet.
// Dina and Apri practise for the gang's drink contest at a table in the courtyard, daytime. New here: the glass (label,
// layers, a top layer that changes colour when Apri's tea lands in it), the contest poster on the gate, Dina's "KEDAI"
// piggy bank, and the spill.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { APRI, DINA } from "../warga/cast";
import { Expr } from "../warga/face";
import { ArmPose, Pose, Warga, blinkAt, clothTex, cyl, idlePose, mesh, rbox, sphere, toon } from "../warga/rig";
import { buildKos } from "./set";
import { buildBoard } from "./EpisodeV3";
import voice from "./voice_ep7.json";

const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });

export const KOS_EP7_FRAMES = voice.total;

type V3 = [number, number, number];
type Who = "apri" | "dina";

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
const TO_DINA = W("h01", "Coba") - 6;     // the glass -> Dina
const TO_APRI = S("h02") - 5;
const TO_DINA3 = S("h03") - 5;
const POSTER = W("h03", "aku") - 4;       // the contest poster on the gate
const LIST = S("h04") - 14;               // the glass, and what is in it
const ROWS = [W("h04", "Kopi"), W("h04", "susu"), W("h04", "gula"), W("h04", "es,"), W("h04", "tujuh")];
const TO_APRI5 = S("h05") - 6;
const TO_DINA6 = S("h06") - 5;
const COSTS = W("h06", "Itu") - 4;        // wide: what the Rp5.000 still has to pay for
const PIGGY = S("h07") - 14;              // Dina and her piggy bank
const TO_APRI8 = S("h08") - 6;
const GAG = E("h08") + 6;                 // wide: Apri fidgets...
const SPILL = GAG + 14;                   // ...and his tea goes into the coffee
const SIP = GAG + 52;                     // Dina tries it
const TASTE = W("h09", "Ini") - 6;
const SMUG = E("h09") + 6;                // Apri: that was the plan all along
const ASK = S("h10") - 10;                // Dina to the lens, glass up
const END_CARD = E("h10") + 12;

// ---------- positions (courtyard; the practice table stands between them and the lens) ----------
const DINA_AT: V3 = [-0.85, 0, 0.15];
const APRI_AT: V3 = [0.85, 0, 0.2];
const TABLE: V3 = [0, 0, 0.9];
const TOP_Y = 0.98;
const GLASS: V3 = [0, TOP_Y, 0.98];
const PIG: V3 = [-1.12, TOP_Y, 0.76];
const POSTER_AT: V3 = [6.5, 1.5, 1.85];

type State = { vis: boolean; pos: V3; pose: Pose; expr: Expr; talk: boolean; tea?: number };
const HIDDEN: State = { vis: false, pos: [0, -9, 0], pose: {}, expr: "netral", talk: false };
const pour = (f: number) => pulse(f, SPILL, SPILL + 24, 5);

// ---------- directors ----------
function dina(f: number): State {
  const t = f / 30;
  const talk = talking("dina", f);
  if (f >= END_CARD) return HIDDEN;
  const base = idlePose(t, 5);
  const hair = 0.35 + Math.sin(t * 2) * 0.1;
  const toGlass = pulse(f, W("h01", "Coba") - 3, E("h01") + 4, 6);
  const toApri = Math.max(pulse(f, TO_APRI - 4, TO_DINA3, 8), pulse(f, TO_APRI5 - 4, TO_DINA6 + 30, 8), pulse(f, W("h07", "Nggak") - 4, GAG, 8), pulse(f, SMUG - 4, ASK - 4, 6));
  const no = Math.max(pulse(f, S("h03") - 2, S("h03") + 26, 4), pulse(f, S("h06") - 2, S("h06") + 30, 4));
  const point = pulse(f, W("h03", "Sini") - 2, E("h03") + 6, 7);              // her left arm, out at the gate
  const count = pulse(f, S("h04") - 4, W("h04", "Totalnya") - 4, 6);
  const total = pulse(f, W("h04", "Totalnya") - 3, E("h04") + 4, 6);
  const list6 = pulse(f, COSTS, E("h06") + 4, 6);
  const hug = pulse(f, PIGGY, TO_APRI8 + 4, 7);                               // the piggy bank against her chest
  const startle = bump(f, SPILL + 4, 12);
  const lift = ease(seg(f, SIP, SIP + 12));                                    // the glass comes up to her mouth
  const ask = ease(seg(f, ASK - 2, ASK + 8));
  let expr: Expr = "senyum";
  if (f >= S("h03") - 2) expr = "ketawa";
  if (f >= W("h03", "Sini") - 2) expr = "senyum";
  if (f >= LIST) expr = "netral";
  if (f >= W("h04", "Totalnya") - 2) expr = "senyum";
  if (f >= S("h06") - 4) expr = "malas";
  if (f >= COSTS + 20) expr = "netral";
  if (f >= PIGGY) expr = "senyum";
  if (f >= W("h07", "Nggak") - 2) expr = "licik";
  if (f >= TO_APRI8) expr = "ketawa";
  if (f >= SPILL + 4) expr = "kaget";
  if (f >= SIP) expr = "netral";
  if (f >= SIP + 22) expr = "kaget";
  if (f >= W("h09", "kok") - 2) expr = "terpesona";
  if (f >= SMUG) expr = "senyum";
  const REST: ArmPose = { swing: 0.25, raise: 0.05, bend: 0.5 };
  let armL = mixArm(REST, { swing: 0.95, raise: 0.25, bend: 0.3 }, toGlass);
  armL = mixArm(armL, { swing: 0.3, raise: 1.35, bend: 0.15 }, point);
  armL = mixArm(armL, { swing: 0.7, raise: 0.3, bend: 1.3 + Math.sin(t * 9) * 0.12 }, count);
  armL = mixArm(armL, { swing: 0.9, raise: 0.2, bend: 0.5 }, total);
  armL = mixArm(armL, { swing: 0.75, raise: 0.0, bend: 1.25 }, hug);
  armL = mixArm(armL, { swing: 1.05 + 0.2 * ask, raise: 0.1 - 0.15 * ask, bend: 1.55 - 0.8 * ask }, lift);   // up to her mouth, then out at the lens
  let armR: ArmPose = { swing: 0.3 + 0.3 * count, raise: 0.05 + 0.2 * list6, bend: 0.5 + 0.7 * count + 0.9 * list6 };
  armR = mixArm(armR, { swing: 0.7, raise: -0.05, bend: 1.3 }, hug);
  return { vis: true, pos: DINA_AT, pose: { ...base, turn: lerpA(0.2, 0, ask) + 0.25 * point, hair,
    headTurn: 0.3 * toApri + Math.sin(t * 11) * 0.22 * no - 0.1 * toGlass, headNod: 0.18 * Math.max(toGlass, count * 0.7, hug * (1 - toApri)) + 0.1 * lift * (1 - ask),
    headTilt: (base.headTilt ?? 0) + 0.08 * ask, bob: (base.bob ?? 0) + startle * 0.06 + bump(f, ASK + 2, 10) * 0.04, armL, armR }, expr, talk };
}

function apri(f: number): State {
  const t = f / 30;
  const talk = talking("apri", f);
  if (f >= END_CARD) return HIDDEN;
  const base = idlePose(t);
  const CUP: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.4 };
  const sip = pulse(f, TO_DINA + 20, TO_APRI - 2, 8);                          // a confident sip while she asks
  const two = pulse(f, W("h02", "dua") - 3, E("h02") + 6, 5);
  const brag = pulse(f, W("h05", "Seratus") - 3, E("h05") + 4, 5);
  const fidget = pulse(f, GAG + 2, SPILL + 2, 4);
  const p = pour(f);
  const toDina = Math.max(pulse(f, TO_DINA3 - 4, POSTER, 8), pulse(f, LIST - 6, TO_APRI5 - 4, 8), pulse(f, TO_DINA6 - 4, TO_APRI8 - 4, 8), pulse(f, SPILL + 26, SMUG - 2, 8));
  const smug = pulse(f, SMUG, ASK + 6, 6);
  let tea = 0.55 + 0.4 * ease(seg(f, TO_APRI5 + 6, TO_APRI5 + 34));
  tea -= 0.25 * ease(seg(f, COSTS, COSTS + 40));
  tea -= 0.4 * ease(seg(f, S("h08") - 2, S("h08") + 30));
  tea -= 0.24 * ease(seg(f, SPILL + 2, SPILL + 24));
  let expr: Expr = "senyum";
  if (f >= S("h02") - 2) expr = "licik";
  if (f >= S("h03") + 4) expr = "kaget";
  if (f >= W("h03", "Sini")) expr = "netral";
  if (f >= W("h04", "tujuh") - 2) expr = "kaget";
  if (f >= TO_APRI5) expr = "terpesona";
  if (f >= S("h06") + 6) expr = "sedih";
  if (f >= PIGGY) expr = "netral";
  if (f >= W("h07", "nunggak")) expr = "kaget";
  if (f >= TO_APRI8) expr = "malas";
  if (f >= GAG + 2) expr = "panik";
  if (f >= SIP + 22) expr = "kaget";
  if (f >= SMUG) expr = "licik";
  if (f >= ASK + 30) expr = "senyum";
  let armR = mixArm(CUP, { swing: 0.75, raise: 0.0, bend: 1.75 }, sip);
  armR = mixArm(armR, { swing: 0.9 + Math.sin(t * 17) * 0.25, raise: 0.5, bend: 1.0 }, fidget * (1 - p));
  armR = mixArm(armR, { swing: 1.55, raise: 0.5, bend: 0.45 }, p);                // out over the glass
  let armL: ArmPose = { swing: 0.25, raise: 0.08, bend: 0.4 };
  armL = mixArm(armL, { swing: 0.6, raise: 0.5, bend: 1.5 }, two);
  armL = mixArm(armL, { swing: 0.7, raise: 0.8 + Math.sin(t * 12) * 0.15, bend: 0.9 }, brag);
  armL = mixArm(armL, { swing: 0.5, raise: 0.9 + Math.sin(t * 17 + 1) * 0.3, bend: 0.8 }, fidget);
  armL = mixArm(armL, { swing: 0.5, raise: 0.25, bend: 1.9 }, smug);               // hand on his chest: obviously on purpose
  return { vis: true, pos: APRI_AT, pose: { ...base, turn: -0.2 - 0.15 * p, lean: -0.08 * p, leanFwd: 0.05 * brag + 0.12 * p,
    bob: (base.bob ?? 0) + fidget * Math.abs(Math.sin(t * 11)) * 0.03 + bump(f, TO_APRI5 + 2, 10) * 0.05, squash: (base.squash ?? 0) + 0.04 * pulse(f, S("h08") - 2, GAG, 8),
    headTurn: -0.3 * toDina, headNod: 0.12 * p + Math.sin(t * 6) * 0.08 * smug, headTilt: (base.headTilt ?? 0) + 0.08 * smug - 0.06 * sip, armL, armR }, expr, talk, tea };
}

const DIRECT: Record<Who, (f: number) => State> = { apri, dina };

// ---------- shots ----------
type Cam = { pos: V3; look: V3; fov: number };
type Shot = { from: number; a: Cam; b?: Cam; glow?: number; who?: Who; lock?: boolean };
/** camera `dist` away from `target` at yaw `ang` (same convention as `face`), lens at height `y` */
const around = (target: V3, ang: number, dist: number, y: number, lookY: number, fov: number): Cam => ({
  pos: [target[0] + Math.sin(ang) * dist, y, target[2] + Math.cos(ang) * dist], look: [target[0], lookY, target[2]], fov,
});
const push = (c: Cam, k = 0.9): Cam => ({ ...c, pos: lerp3(c.look, c.pos, k) as V3 });

const glassCam = (dx: number, fov: number): Cam => ({ pos: [GLASS[0] + dx, TOP_Y + 0.26, GLASS[2] + 2.45], look: [GLASS[0] + dx, TOP_Y + 0.22, GLASS[2]], fov });
/** the glass from a little above: the table behind it, not two giant faces */
const downCam = (dx: number, fov: number): Cam => ({ pos: [GLASS[0] + dx, TOP_Y + 0.95, GLASS[2] + 2.25], look: [GLASS[0] + dx, TOP_Y + 0.2, GLASS[2]], fov });
const dinaCU = (ang: number, d: number) => around(DINA_AT, ang, d, 1.72, 1.6, 30);
const apriCU = (ang: number, d: number) => around(APRI_AT, ang, d, 1.7, 1.55, 30);
const TWO = around([0, 0, 0.3], 0, 9.6, 1.7, 1.3, 32);
const POSTER_CAM: Cam = { pos: [1.75, 1.5, POSTER_AT[2]], look: [POSTER_AT[0], 1.12, POSTER_AT[2]], fov: 30 };   // poster in the upper half, clear of the subtitle
const RAW_SHOTS: Shot[] = [
  { from: 0, lock: true, a: glassCam(0, 19), b: push(glassCam(0, 19), 0.93) },
  { from: TO_DINA, lock: true, a: dinaCU(0.12, 5.5), b: dinaCU(0.12, 5.2) },
  { from: TO_APRI, lock: true, a: apriCU(-0.12, 5.5), b: apriCU(-0.12, 5.2) },
  { from: TO_DINA3, lock: true, a: dinaCU(0.12, 5.4), b: dinaCU(0.12, 5.2) },
  { from: POSTER, lock: true, a: POSTER_CAM, b: push(POSTER_CAM, 0.94) },
  { from: LIST, lock: true, a: downCam(0.17, 27), b: push(downCam(0.17, 27), 0.96) },
  { from: TO_APRI5, lock: true, a: apriCU(-0.12, 5.4), b: apriCU(-0.12, 5.0), glow: 0.5 },
  { from: TO_DINA6, lock: true, a: dinaCU(0.12, 5.4), b: dinaCU(0.12, 5.2) },
  { from: COSTS, lock: true, a: TWO, b: push(TWO, 0.95) },
  { from: PIGGY, lock: true, a: dinaCU(0.12, 5.5), b: dinaCU(0.12, 5.1), glow: 0.4 },
  { from: TO_APRI8, lock: true, a: apriCU(-0.12, 5.3), b: apriCU(-0.12, 5.1) },
  { from: GAG, lock: true, a: push(TWO, 0.95), b: push(TWO, 0.9) },
  { from: SPILL + 2, lock: true, a: downCam(0, 23), b: push(downCam(0, 23), 0.94) },      // insert: the tea goes in
  { from: SPILL + 28, lock: true, a: push(TWO, 0.9), b: push(TWO, 0.84) },
  { from: TASTE, lock: true, a: dinaCU(0.12, 5.4), b: dinaCU(0.12, 5.0), glow: 0.6 },
  { from: SMUG, lock: true, a: apriCU(-0.12, 5.3), b: apriCU(-0.12, 5.1) },
  { from: ASK, lock: true, a: dinaCU(0, 5.5), b: dinaCU(0, 5.0) },
];
/* ---- auto-dodge: keep every shot clear of walls and of other actors' heads, and in front of its subject ---- */
const WHO_ALL: Who[] = ["apri", "dina"];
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
const KICKS: [number, number][] = [[SPILL + 4, 0.4], [W("h04", "tujuh"), 0.25]];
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
  { at: TO_DINA + 4, name: "DINA", sub: "calon pemilik kedai kopi", color: "#e57aa0" },
  { at: TO_APRI + 4, name: "APRI", sub: "partner lomba dadakan", color: "#f08a3c" },
];

// ---------- props ----------
/** text on a w x h plane: the texture is square, so the lettering is squeezed by h/w to come out undistorted */
const labelTex = (key: string, aspect: number, bg: string, lines: [string, number, number, string][], border?: string) => clothTex(key, (g, s) => {
  g.fillStyle = bg; g.fillRect(0, 0, s, s);
  if (border) { g.strokeStyle = border; g.lineWidth = s * 0.05; g.strokeRect(s * 0.025, s * 0.025, s * 0.95, s * 0.95); }
  g.textAlign = "center"; g.textBaseline = "middle";
  for (const [txt, size, y, color] of lines) {
    g.save(); g.translate(s / 2, s * y); g.scale(1 / aspect, 1);
    g.fillStyle = color; g.font = `bold ${Math.round(s * size)}px sans-serif`; g.fillText(txt, 0, 0);
    g.restore();
  }
}, 512);
const posterTex = () => clothTex("kos-ep7-poster", (g, s) => {
  g.fillStyle = "#ffd85c"; g.fillRect(0, 0, s, s);
  g.fillStyle = "#e5283c"; g.fillRect(0, 0, s, s * 0.24);
  g.fillStyle = "#2f7a64"; g.fillRect(0, s * 0.74, s, s * 0.26);
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#fff"; g.font = `bold ${Math.round(s * 0.15)}px sans-serif`; g.fillText("LOMBA", s / 2, s * 0.125);
  g.fillStyle = "#2b2233"; g.font = `bold ${Math.round(s * 0.105)}px sans-serif`; g.fillText("RACIK MINUMAN", s / 2, s * 0.335);
  g.font = `bold ${Math.round(s * 0.13)}px sans-serif`; g.fillText("GANG", s / 2, s * 0.47);
  g.fillStyle = "#a2561c"; g.font = `bold ${Math.round(s * 0.066)}px sans-serif`; g.fillText("Minggu ini · di halaman kos", s / 2, s * 0.63);
  g.fillStyle = "#fff"; g.font = `bold ${Math.round(s * 0.07)}px sans-serif`; g.fillText("HADIAH", s / 2, s * 0.8);
  g.fillStyle = "#ffe066"; g.font = `bold ${Math.round(s * 0.115)}px sans-serif`; g.fillText("Rp1.500.000", s / 2, s * 0.905);
}, 512);

const COFFEE = "#5a3520", TEA = "#c8742c";
/** es kopi susu in a clear cup: milk at the bottom, coffee on top (the top layer's material is shared and recoloured) */
const mkGlass = (top: THREE.Material) => {
  const g = new THREE.Group();
  const lay = (rt: number, rb: number, h: number, m: THREE.Material, y: number) => { const l = mesh(cyl(rt, rb, h, 28), m, 0, y, 0); l.castShadow = false; g.add(l); };
  lay(0.094, 0.084, 0.1, toon("#e2c79a"), 0.06);
  lay(0.104, 0.094, 0.1, toon("#a8743f"), 0.16);
  lay(0.111, 0.104, 0.07, top, 0.245);
  for (const [x, z, r] of [[-0.04, 0.03, 0.4], [0.045, -0.02, 1.1], [0.0, -0.05, 0.2]]) { const ice = mesh(rbox(0.06, 0.06, 0.06, 0.012), toon("#f3fbff", { transparent: true, opacity: 0.85, key: "ep7ice" }), x, 0.29, z); ice.rotation.set(r, r * 2, 0.3); ice.castShadow = false; g.add(ice); }
  const clear = toon("#ffffff", { transparent: true, opacity: 0.13, key: "ep7cup" });
  g.add(mesh(cyl(0.12, 0.088, 0.34, 28), clear, 0, 0.17, 0));
  const dome = mesh(sphere(0.12), clear, 0, 0.34, 0); dome.scale.set(1, 0.5, 1); dome.castShadow = false; g.add(dome);
  const straw = mesh(cyl(0.013, 0.013, 0.44, 8), toon("#3fae5a"), 0.035, 0.36, 0); straw.rotation.z = -0.2; g.add(straw);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.08), toon("#ffffff", { map: labelTex("kos-ep7-harga", 0.15 / 0.08, "#fffdf6", [["Rp12.000", 0.36, 0.52, "#c8283c"]], "#2b2233"), key: "kos-ep7-harga" }));
  label.position.set(0, 0.105, 0.104); label.rotation.x = -0.09; g.add(label);
  return g;
};
const mkPiggy = () => {
  const g = new THREE.Group();
  const pink = toon("#f29bb5"), dark = toon("#d9799a");
  const body = mesh(sphere(0.19), pink, 0, 0.21, 0); body.scale.set(1.25, 1, 1.05); g.add(body);
  const snout = mesh(cyl(0.065, 0.065, 0.07, 16), dark, 0.25, 0.21, 0); snout.rotation.z = Math.PI / 2; g.add(snout);
  for (const z of [-0.08, 0.08]) { const ear = mesh(sphere(0.05), dark, 0.13, 0.39, z); ear.scale.set(0.7, 1.2, 0.8); g.add(ear); }
  for (const x of [-0.11, 0.11]) for (const z of [-0.09, 0.09]) g.add(mesh(cyl(0.035, 0.035, 0.07, 10), dark, x, 0.035, z));
  g.add(mesh(sphere(0.016), toon("#2b2233"), 0.2, 0.28, 0.08));
  g.add(mesh(rbox(0.1, 0.012, 0.025, 0.005), toon("#3a2333"), -0.02, 0.402, 0));
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.11), toon("#ffffff", { map: labelTex("kos-ep7-kedai", 0.24 / 0.11, "#fffdf6", [["KEDAI", 0.5, 0.52, "#3a2333"]], "#e57aa0"), key: "kos-ep7-kedai" }));
  tag.position.set(-0.02, 0.2, 0.202); g.add(tag);
  return g;
};
const buildTable = () => {
  const g = new THREE.Group();
  const wood = toon("#b98352"), leg = toon("#7a5230");
  g.add(mesh(rbox(2.5, 0.07, 0.8, 0.02), wood, 0, TOP_Y - 0.035, 0));
  g.add(mesh(rbox(1.1, 0.012, 0.82, 0.005), toon("#f4e3c8"), 0, TOP_Y + 0.004, 0));        // a runner under the glass
  for (const x of [-1.15, 1.15]) for (const z of [-0.32, 0.32]) g.add(mesh(new THREE.BoxGeometry(0.08, TOP_Y - 0.07, 0.08), leg, x, (TOP_Y - 0.07) / 2, z));
  // what goes into the glass: milk, coffee, gula aren, a stack of cups
  const milk = new THREE.Group(); milk.position.set(-0.45, TOP_Y, -0.08);
  milk.add(mesh(rbox(0.15, 0.3, 0.15, 0.02), toon("#fbfbfb"), 0, 0.15, 0));
  milk.add(mesh(rbox(0.152, 0.1, 0.152, 0.02), toon("#5fa8e8"), 0, 0.12, 0));
  g.add(milk);
  const jar = new THREE.Group(); jar.position.set(0.5, TOP_Y, -0.1);
  jar.add(mesh(cyl(0.085, 0.085, 0.19, 20), toon("#4a2c1a"), 0, 0.095, 0));
  jar.add(mesh(cyl(0.09, 0.09, 0.04, 20), toon("#e94b4b"), 0, 0.21, 0));
  g.add(jar);
  const aren = new THREE.Group(); aren.position.set(-0.24, TOP_Y, 0.02);
  aren.add(mesh(cyl(0.055, 0.06, 0.2, 16), toon("#7a4a1e"), 0, 0.1, 0));
  aren.add(mesh(cyl(0.025, 0.04, 0.08, 12), toon("#7a4a1e"), 0, 0.24, 0));
  aren.add(mesh(cyl(0.028, 0.028, 0.03, 12), toon("#f4e3c8"), 0, 0.29, 0));
  g.add(aren);
  const cups = toon("#ffffff", { transparent: true, opacity: 0.45, key: "ep7cups" });
  for (let i = 0; i < 4; i++) g.add(mesh(cyl(0.1, 0.075, 0.22, 20), cups, 0.82, TOP_Y + 0.11 + i * 0.045, 0.05));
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

const DAY = "#bfe3ff", DAY_FOG = "#d9eeff";
const N_DROP = 12, N_SPLASH = 6;
const Scene: React.FC<{ f: number; glow: number }> = ({ f, glow }) => {
  const { scene } = useThree();
  const kos = useMemo(() => {
    const set = buildKos();
    set.ember.visible = false;
    const board = buildBoard();
    board.swing.rotation.y = Math.PI;
    const table = buildTable(); table.position.set(...TABLE);
    const top = toon(COFFEE, { key: "ep7-top" }) as THREE.MeshToonMaterial;
    const glass = mkGlass(top); glass.position.set(...GLASS);
    const pig = mkPiggy(); pig.position.set(...PIG); pig.scale.setScalar(0.78);
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), toon("#ffffff", { map: posterTex(), key: "kos-ep7-poster" }));
    poster.position.set(...POSTER_AT); poster.rotation.y = -Math.PI / 2; poster.castShadow = true;
    const drops = new THREE.Group();
    const tea = toon("#d9822b", { key: "ep7drop" });
    for (let i = 0; i < N_DROP + N_SPLASH; i++) { const d = mesh(sphere(i < N_DROP ? 0.03 : 0.018), tea); d.castShadow = false; drops.add(d); }
    const g = new THREE.Group(); g.add(set.root, board.fixed, board.swing, table, glass, pig, poster, drops);
    return { g, glass, pig, drops, top };
  }, []);
  const cast = useMemo(() => ({ apri: new Warga(APRI), dina: new Warga({ ...DINA, prop: null }) }) as Record<Who, Warga>, []);
  const held = useMemo(() => {
    // what Dina picks up: her piggy bank, and later the glass (both ride on her left forearm)
    const pig = mkPiggy(); pig.scale.setScalar(0.9); pig.position.set(0, -0.42, 0.2);
    const glass = mkGlass(kos.top);
    const grip = new THREE.Group(); grip.position.set(0, -0.3, 0.06); grip.add(glass); glass.position.set(0, -0.12, 0.1);
    cast.dina.foreL.add(pig, grip);
    return { pig, glass, grip };
  }, [cast, kos]);
  const key = useMemo(() => {
    const l = new THREE.DirectionalLight("#fff0d6", 2.4);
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

  if (!(scene.background instanceof THREE.Color)) scene.background = new THREE.Color(DAY);
  if (!(scene.fog instanceof THREE.Fog)) scene.fog = new THREE.Fog(DAY_FOG, 22, 45);
  fx.bloom.intensity = 0.25 + glow * 0.2;
  fx.bloom.luminanceMaterial.threshold = 0.95 - glow * 0.1;

  const st = { apri: DIRECT.apri(f), dina: DIRECT.dina(f) };
  const p = pour(f);
  (Object.keys(cast) as Who[]).forEach((k, i) => {
    const w = cast[k];
    const s = st[k];
    // the price list is an insert on the glass alone: with the two of them behind it, the frame fills with chins
    w.root.visible = s.vis && !(f >= LIST && f < TO_APRI5);
    if (!s.vis) return;
    w.root.rotation.set(0, 0, 0);
    w.setPose(s.pose);
    w.root.position.set(...s.pos);
    w.setFace(s.expr, s.talk, s.expr === "terpesona" || s.expr === "ketawa" ? 0 : blinkAt(f, i));
    if (s.tea !== undefined) w.setTea(s.tea);
    w.root.updateMatrixWorld(true);
  });
  // Apri's cup: the rig carries it in line with his forearm; for the pour it is set upright and then tipped over the glass
  const ar = st.apri.pose.armR ?? {};
  cast.apri.handR.rotation.set(p * ((ar.swing ?? 0) + (ar.bend ?? 0) - 1.9), 0, p * 0.9);
  cast.apri.root.updateMatrixWorld(true);
  // what is on the table, and what is in Dina's hands
  const pigHeld = f >= PIGGY + 3 && f < TO_APRI8 + 8;
  const glassHeld = f >= SIP + 3;
  kos.pig.visible = !pigHeld; held.pig.visible = pigHeld;
  kos.glass.visible = !glassHeld; held.grip.visible = glassHeld;
  // the held glass stays upright whatever her forearm does
  const al = st.dina.pose.armL ?? {};
  held.grip.rotation.set((al.swing ?? 0) + (al.bend ?? 0), 0, -(0.12 + (al.raise ?? 0)));
  held.pig.rotation.set((al.swing ?? 0) + (al.bend ?? 0), 0, 0);
  // tea in the coffee: the top layer turns, drop by drop
  kos.top.color.set(COFFEE).lerp(new THREE.Color(TEA), 0.75 * ease(seg(f, SPILL + 6, SPILL + 26)));
  const rim = new THREE.Vector3(0, 0.2, 0.1); cast.apri.handR.localToWorld(rim);
  kos.drops.visible = f >= SPILL + 3 && f < SPILL + 27;
  kos.drops.children.forEach((d, i) => {
    if (i < N_DROP) {
      // the stream: from the rim of his cup, falling faster as it goes
      const ph = ((f - SPILL) / 9 + i / N_DROP) % 1;
      d.position.set(lerp(rim.x, GLASS[0], ph), lerp(rim.y, GLASS[1] + 0.36, ph * ph) + Math.sin(ph * Math.PI) * 0.03, lerp(rim.z, GLASS[2], ph));
    } else {
      // and what jumps back out of the glass
      const ph = ((f - SPILL) / 7 + (i - N_DROP) / N_SPLASH) % 1, a = (i - N_DROP) * 1.05 + 0.4;
      d.position.set(GLASS[0] + Math.cos(a) * 0.16 * ph, GLASS[1] + 0.38 + Math.sin(ph * Math.PI) * 0.14, GLASS[2] + Math.sin(a) * 0.1 * ph + 0.04);
    }
  });

  return (
    <>
      <CamRig f={f} />
      <hemisphereLight args={[glow > 0.5 ? "#fff0f5" : "#fff6ea", "#c9b0d6", 1.2]} />
      <primitive object={key} />
      <directionalLight args={[glow > 0.3 ? "#ffa8d6" : "#bcd4ff", 1.0 + glow * 0.5]} position={[-6, 5, -8]} />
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

const chip = (bg: string, color: string, size: number): React.CSSProperties => ({ fontFamily, fontWeight: 700, fontSize: size, color, background: bg, padding: "6px 26px", borderRadius: 22, boxShadow: "0 8px 0 rgba(0,0,0,0.2)", whiteSpace: "nowrap" });
const popIn = (f: number, at: number) => interpolate(f, [at, at + 5, at + 8], [0, 1.12, 1], CL);

/* ---- hook: the question, over the glass ---- */
const Hook: React.FC<{ f: number }> = ({ f }) => {
  if (f >= TO_DINA) return null;
  const k = popIn(f, 2);
  const k2 = popIn(f, 10);
  return (
    <>
      <div style={{ position: "absolute", top: 250, left: 0, right: 0, textAlign: "center", transform: `scale(${k}) rotate(-2deg)` }}>
        <span style={{ ...chip("#ffd85c", "#3a2333", 104), padding: "10px 40px", borderRadius: 34 }}>Modalnya berapa?</span>
      </div>
      <div style={{ position: "absolute", top: 440, left: 0, right: 0, textAlign: "center", transform: `scale(${k2}) rotate(2deg)` }}>
        <span style={chip("#3a2333", "#fff", 52)}>es kopi susu · dijual Rp12.000</span>
      </div>
    </>
  );
};

/* ---- what is in the glass, one row at a time (the split per ingredient is an illustration that adds up to the total) ---- */
const ITEMS: [string, string][] = [["Kopi", "Rp2.000"], ["Susu", "Rp2.500"], ["Gula aren", "Rp1.000"], ["Es, gelas, sedotan", "Rp1.500"]];
const List: React.FC<{ f: number }> = ({ f }) => {
  if (f < LIST || f >= TO_APRI5) return null;
  const head = interpolate(f, [LIST + 2, LIST + 8], [0, 1], CL);
  const sum = popIn(f, ROWS[4] - 2);
  return (
    <div style={{ position: "absolute", top: 420, right: 30, width: 600, fontFamily }}>
      <div style={{ opacity: head, fontWeight: 700, fontSize: 50, color: "#fff", background: "#3a2333", borderRadius: "24px 24px 0 0", padding: "12px 26px" }}>MODAL SEGELAS</div>
      <div style={{ opacity: head, background: "rgba(255,253,246,0.96)", borderRadius: "0 0 24px 24px", padding: "10px 26px 18px", boxShadow: "0 12px 0 rgba(0,0,0,0.18)" }}>
        {ITEMS.map(([name, price], i) => {
          const k = interpolate(f, [ROWS[i] - 2, ROWS[i] + 5], [0, 1], CL);
          return (
            <div key={name} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "13px 0", borderBottom: "3px dashed #d9cdb6", opacity: k, transform: `translateX(${(1 - k) * 30}px)` }}>
              <span style={{ fontWeight: 600, fontSize: 42, color: "#3a2333" }}>{name}</span>
              <span style={{ fontWeight: 700, fontSize: 48, color: "#3a2333" }}>{price}</span>
            </div>
          );
        })}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 16, padding: "10px 18px", borderRadius: 16, background: "#ffd85c", transform: `scale(${sum})`, opacity: clamp01(sum) }}>
          <span style={{ fontWeight: 700, fontSize: 46, color: "#3a2333" }}>TOTAL</span>
          <span style={{ fontWeight: 700, fontSize: 64, color: "#c8283c" }}>± Rp7.000</span>
        </div>
      </div>
    </div>
  );
};

/* ---- Apri's sum, and what it leaves out ---- */
const Profit: React.FC<{ f: number }> = ({ f }) => {
  if (f < W("h05", "lima") - 2 || f >= PIGGY) return null;
  const a = popIn(f, W("h05", "lima") - 2);
  const b = popIn(f, W("h05", "Seratus") - 2);
  const c = popIn(f, W("h05", "lima", 1) - 2);
  const wide = f >= COSTS;
  const doubt = f >= TO_DINA6;
  const costs: [string, number][] = [["sewa tempat", W("h06", "sewa")], ["listrik", W("h06", "listrik")], ["gaji", W("h06", "gaji")], ["gelas yang nggak laku", E("h06") + 8]];
  if (f >= TO_DINA6 && !wide) return null;       // her "Belum, Pri." gets a clean close-up
  return (
    <div style={{ position: "absolute", top: wide ? 300 : 290, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      {!wide && <div style={{ ...chip("#fffdf6", "#3a2333", 46), transform: `scale(${a}) rotate(-2deg)` }}>untung Rp5.000 <span style={{ opacity: clamp01(b) }}>× 100 gelas</span></div>}
      <div style={{ ...chip(doubt ? "#5b6078" : "#2f7a64", "#fff", wide ? 60 : 72), transform: `scale(${wide ? 1 : c}) rotate(${wide ? 0 : 2}deg)`, opacity: wide ? 1 : clamp01(c) }}>
        <span style={{ textDecoration: doubt ? "line-through" : "none", textDecorationColor: "#ff5a6a" }}>= Rp500.000</span>{doubt ? " ?" : " ✨"}
      </div>
      {wide && (
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12, width: 1000 }}>
          {costs.map(([txt, at]) => <div key={txt} style={{ ...chip("#e5283c", "#fff", 44), transform: `scale(${popIn(f, at - 2)})` }}>− {txt}</div>)}
        </div>
      )}
    </div>
  );
};

/** small captions for the two silent beats */
const Beat: React.FC<{ f: number }> = ({ f }) => {
  const taste = f >= W("h09", "enak") && f < SMUG;
  const smug = f >= SMUG + 4 && f < ASK;
  if (!taste && !smug) return null;
  const at = taste ? W("h09", "enak") : SMUG + 4;
  return (
    <div style={{ position: "absolute", top: 300, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, at)}) rotate(${taste ? -2 : 2}deg)` }}>
      <span style={taste ? chip("#ffd85c", "#3a2333", 64) : chip("#3a2333", "#fff", 52)}>{taste ? "ES KOPI TEH ✨" : "“sengaja, kok”"}</span>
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

const NAMES: Record<Who, string> = { apri: "APRI", dina: "DINA" };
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

// The end card is the question Dina just asked. No two sides this time: a price and a city.
const EndCard: React.FC<{ f: number }> = ({ f }) => {
  const k = f - END_CARD;
  if (k < 0) return null;
  const head = interpolate(k, [2, 8], [0, 1], CL);
  const a = interpolate(k, [10, 16, 20], [0, 1.08, 1], CL);
  const b = interpolate(k, [22, 28, 32], [0, 1.08, 1], CL);
  const ask = interpolate(k, [36, 44], [0, 1], CL);
  const bob = Math.sin(k / 4) * 10;
  const blank = (label: string, hint: string, s: number, rot: number, color: string) => (
    <div style={{ margin: "0 70px 30px", background: color, borderRadius: 40, padding: "18px 40px 24px", color: "#fff", opacity: clamp01(s), transform: `scale(${s}) rotate(${rot}deg)`, boxShadow: "0 16px 0 rgba(0,0,0,0.35)" }}>
      <div style={{ fontWeight: 600, fontSize: 46, opacity: 0.9 }}>{label}</div>
      <div style={{ fontWeight: 700, fontSize: 110, lineHeight: 1.05 }}>{hint}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: "#101019", fontFamily }}>
      <div style={{ position: "absolute", top: 210, left: 0, right: 0, textAlign: "center", opacity: head }}>
        <div style={{ fontWeight: 600, fontSize: 60, color: "#aab0c8" }}>Es kopi susu</div>
        <div style={{ fontWeight: 700, fontSize: 112, lineHeight: 1.1, color: "#ffd85c" }}>di kotamu<br />berapa?</div>
      </div>
      <div style={{ position: "absolute", top: 640, left: 0, right: 0 }}>
        {blank("harganya", "Rp ___.___", a, -2, "#a8663c")}
        {blank("kotanya", "_______", b, 2, "#2f7a64")}
      </div>
      <div style={{ position: "absolute", top: 1250, left: 0, right: 0, textAlign: "center", opacity: ask, transform: `translateY(${(1 - ask) * 24}px)` }}>
        <div style={{ fontWeight: 700, fontSize: 74, lineHeight: 1.15, color: "#fff" }}>Tulis harga +<br />nama kotanya</div>
        <div style={{ fontSize: 100, lineHeight: 1.1, transform: `translateY(${bob}px)` }}>👇</div>
        <div style={{ marginTop: 10, fontWeight: 600, fontSize: 38, color: "#8b90a6" }}>modal di video: kira-kira, tiap kota beda</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- audio ----------
const sfx = (name: string) => staticFile(`sfx/kos/${name}.wav`);
const SFX: [number, string, number][] = [
  [2, "pop", 0.45], [10, "pop", 0.35], [TO_DINA, "whoosh", 0.3], [TO_APRI, "whoosh", 0.25], [S("h03") + 2, "tetot", 0.4], [POSTER, "whoosh", 0.35], [POSTER + 6, "ding", 0.3],
  [LIST, "whoosh", 0.3], ...ROWS.slice(0, 4).map((a) => [a - 2, "ding", 0.3] as [number, string, number]), [ROWS[4] - 2, "kaching", 0.5],
  [TO_APRI5 + 2, "chime", 0.4], [W("h05", "lima", 1) - 2, "kaching", 0.5], [S("h06") - 2, "womp", 0.4],
  [W("h06", "sewa") - 2, "dug", 0.4], [W("h06", "listrik") - 2, "dug", 0.4], [W("h06", "gaji") - 2, "dug", 0.4], [E("h06") + 6, "dug", 0.4],
  [PIGGY, "whoosh", 0.25], [PIGGY + 8, "kaching", 0.3], [W("h07", "nunggak"), "kick", 0.3], [S("h08") - 4, "womp", 0.35],
  [GAG + 2, "boing", 0.35], [SPILL + 3, "splash", 0.5], [SPILL + 6, "scratch", 0.35], [SIP + 10, "srooot", 0.45], [SIP + 22, "ding", 0.3],
  [W("h09", "enak"), "chime", 0.5], [SMUG + 4, "pop", 0.4], [ASK, "whoosh", 0.3], [END_CARD, "sting", 0.5], [END_CARD + 10, "pop", 0.4], [END_CARD + 22, "pop", 0.4], [END_CARD + 36, "ding", 0.4],
  ...NAME_CARDS.map((n) => [n.at, "pop", 0.4] as [number, string, number]),
];

export const KosEp7: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { s } = shotAt(frame);
  const glow = frame >= END_CARD ? 0 : s.glow ?? 0;
  const vol = (base: number, len: number, fadeIn = 20, fadeOut = 15) => (fr: number) => base * interpolate(fr, [0, fadeIn, len - fadeOut, len], [0, 1, 1, 0], CL);
  const in3d = frame < END_CARD;
  return (
    <AbsoluteFill style={{ background: DAY }}>
      <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 38, near: 0.1, far: 200 }}>
        <Scene f={frame} glow={glow} />
      </ThreeCanvas>
      <Glow f={frame} g={glow} />
      <Hook f={frame} />
      <List f={frame} />
      <Profit f={frame} />
      <Beat f={frame} />
      <div style={{ display: in3d ? "block" : "none", position: "absolute", top: 70, left: 50, fontFamily, fontWeight: 700, fontSize: 36, color: "#fff", background: "rgba(47,122,100,0.92)", padding: "10px 24px", borderRadius: 18 }}>
        Kos Bu Endang · Bagian 7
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
      {/* beds: birds all day; music up to the spill, nothing while the tea goes in and Dina tries it, music again for the question */}
      <Sequence from={0} durationInFrames={END_CARD}>
        <Audio src={sfx("burung")} loop volume={vol(0.3, END_CARD, 10, 10)} />
      </Sequence>
      <Sequence from={0} durationInFrames={SPILL + 4}>
        <Audio src={sfx("bgm")} volume={vol(0.13, SPILL + 4, 8, 3)} />
      </Sequence>
      <Sequence from={W("h09", "enak")} durationInFrames={END_CARD - W("h09", "enak")}>
        <Audio src={sfx("bgm")} volume={vol(0.13, END_CARD - W("h09", "enak"), 12, 6)} />
      </Sequence>
    </AbsoluteFill>
  );
};
