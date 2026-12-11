// "Kos Bu Endang" Bagian 8: "Undangan Nikah" (naskah revisi 11 Des 2026 di KOS-BU-ENDANG-S1.md). 1080x1920, 30 fps.
// Timing comes from voice_ep8.json (tools/voice_kos_ep8.py). Same engine as Episode5-7. Info + debate: the ".apk wedding
// invitation" scam. Bu Endang is about to open one, Apri stops her; she owes him now, but his arrears stay.
// In front of the terrace at night. New here: the chat screen (2D, generic chat app), the ".apk" insert, the three steps,
// the block dialog, and a phone in Bu Endang's left hand (her right keeps the centong).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { APRI, BU_ENDANG } from "../warga/cast";
import { Expr } from "../warga/face";
import { ArmPose, Pose, Warga, blinkAt, idlePose, mesh, rbox, toon, walkPose } from "../warga/rig";
import { buildKos } from "./set";
import { buildBoard } from "./EpisodeV3";
import voice from "./voice_ep8.json";

const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });

export const KOS_EP8_FRAMES = voice.total;

type V3 = [number, number, number];
type Who = "apri" | "endang";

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
const HOOK_END = W("i01", "Ibu") - 5;      // the chat screen -> Bu Endang, thumb on its way
const APRI_IN = S("i02") - 14;
const APRI_STOP = S("i02") + 6;
const ARRIVE = S("i02") - 4;               // wide: Apri barges in
const SWAT = W("i03", "Apa") + 3;          // the centong comes down on his hand
const TO_END3 = W("i03", "Bayar") - 4;
const TO_APRI4 = S("i04") - 5;
const APK = W("i04", "Titik") - 5;         // insert: the end of the file name
const CIRCLE = W("i04", "a-p") - 2;
const IS_APP = W("i04", "Itu") - 2;
const COMPARE = W("i04", "bukan") - 4;
const TO_APRI5 = S("i05") - 4;
const DRAIN = W("i05", "Tabungan") - 4;    // Bu Endang, and her savings going
const AWAY = W("i06", "uang") - 4;         // wide: the phone held as far away as her arm goes
const STEPS = S("i07") - 6;                // the three steps
const BLOCK = E("i07") + 2;                // insert: she blocks the number
const TO_END8 = S("i08") - 5;
const TO_APRI9 = S("i09") - 5;
const TO_END10 = S("i10") - 5;
const REACT = E("i10") - 8;                // Apri, and his tea going down
const ASK = S("i11") - 8;                  // Bu Endang to the lens
const END_CARD = E("i11") + 12;

// ---------- positions (the courtyard, right in front of the terrace) ----------
const APRI_FROM: V3 = [-3.4, 0, -1.3];
const APRI_AT: V3 = [-0.75, 0, -1.6];
const ENDANG_AT: V3 = [0.7, 0, -1.6];

type State = { vis: boolean; pos: V3; pose: Pose; expr: Expr; talk: boolean; tea?: number };
const HIDDEN: State = { vis: false, pos: [0, -9, 0], pose: {}, expr: "netral", talk: false };

// ---------- directors ----------
function endang(f: number): State {
  const t = f / 30;
  const talk = talking("endang", f);
  if (f >= END_CARD) return HIDDEN;
  const base = idlePose(t, 3);
  const PHONE: ArmPose = { swing: 0.75, raise: 0.0, bend: 1.45 };
  const REST: ArmPose = { swing: 0.25, raise: 0.08, bend: 0.55 };
  const lookPhone = Math.max(1 - ease(seg(f, ARRIVE, ARRIVE + 5)), pulse(f, TO_APRI4 + 20, DRAIN - 10, 8), pulse(f, BLOCK - 10, TO_END8 + 4, 6));
  const toApri = Math.max(pulse(f, ARRIVE + 4, TO_APRI4 + 16, 6), pulse(f, AWAY + 8, BLOCK - 12, 8), pulse(f, S("i08") + 2, ASK - 6, 8));
  const startle = bump(f, ARRIVE + 3, 10);
  const swat = Math.max(bump(f, SWAT - 4, 10), bump(f, SWAT + 8, 10));
  const shoo = pulse(f, W("i03", "Bayar") - 2, E("i03") + 4, 6);
  const away = pulse(f, AWAY, STEPS + 6, 7);
  const hug = pulse(f, W("i08", "Tabungan") - 4, TO_APRI9 + 10, 8);       // the phone, safe against her chest
  const wag = pulse(f, W("i10", "Utang") - 3, E("i10") + 4, 5);
  const ask = ease(seg(f, ASK - 2, ASK + 8));
  let expr: Expr = "senyum";
  if (f >= ARRIVE + 2) expr = "kaget";
  if (f >= S("i03") - 2) expr = "kesal";
  if (f >= TO_APRI4 + 10) expr = "malas";
  if (f >= IS_APP) expr = "kaget";
  if (f >= W("i05", "baca")) expr = "panik";
  if (f >= STEPS) expr = "sedih";
  if (f >= W("i07", "Kalau")) expr = "netral";
  if (f >= TO_END8 - 2) expr = "senyum";
  if (f >= W("i09", "tunggakan")) expr = "netral";
  if (f >= W("i09", "dipotong")) expr = "malas";
  if (f >= W("i10", "Utang") - 2) expr = "kesal";
  if (f >= ASK - 2) expr = "netral";
  if (f >= W("i11", "potong") + 8) expr = "senyum";
  let armL = mixArm(PHONE, { swing: 0.35, raise: 1.4, bend: 0.1 }, away);
  armL = mixArm(armL, { swing: 0.7, raise: -0.05, bend: 1.75 }, hug);
  armL = mixArm(armL, { swing: 0.45, raise: 0.05, bend: 0.9 }, ease(seg(f, TO_APRI9 + 10, TO_APRI9 + 24)));
  let armR = mixArm(REST, { swing: 1.5, raise: 0.35, bend: 0.2 }, swat);
  armR = mixArm(armR, { swing: 0.5, raise: 1.1, bend: 0.3 }, shoo);
  armR = mixArm(armR, { swing: 0.9, raise: 0.2, bend: 1.2 + Math.sin(t * 14) * 0.25 }, wag);
  return { vis: true, pos: ENDANG_AT, pose: { ...base, turn: lerpA(-0.22, 0, ask), lean: -0.1 * away,
    headTurn: -0.32 * toApri * (1 - ask) + 0.1 * lookPhone, headNod: 0.2 * lookPhone, headTilt: (base.headTilt ?? 0) + 0.1 * ask,
    bob: (base.bob ?? 0) + startle * 0.07 + bump(f, AWAY, 10) * 0.05, armL, armR }, expr, talk };
}

function apri(f: number): State {
  const t = f / 30;
  const talk = talking("apri", f);
  if (f < APRI_IN || f >= END_CARD) return HIDDEN;
  const CUP: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.4 };
  const REACH: ArmPose = { swing: 1.15, raise: 0.45, bend: 0.25 };
  if (f < APRI_STOP) {
    const k = ease(seg(f, APRI_IN, APRI_STOP));
    return { vis: true, pos: lerp3(APRI_FROM, APRI_AT, k), pose: { ...walkPose(f / 4, 1.3), turn: lerpA(face(APRI_FROM, APRI_AT), 0.3, ease(seg(f, APRI_STOP - 6, APRI_STOP))), leanFwd: 0.22, armR: CUP, armL: REACH }, expr: "panik", talk, tea: 0.5 };
  }
  const base = idlePose(t);
  const reach = 1 - ease(seg(f, SWAT, SWAT + 5));
  const recoil = bump(f, SWAT, 16);
  const point = pulse(f, S("i04") - 2, APK + 6, 6);
  const explain = pulse(f, TO_APRI5, DRAIN, 6);
  const count = pulse(f, STEPS, BLOCK, 6);
  const hope = pulse(f, TO_APRI9 - 4, S("i10") + 4, 8);
  const droop = ease(seg(f, REACT + 2, REACT + 20));
  const tea = 0.5 + 0.42 * ease(seg(f, TO_APRI9 + 4, TO_APRI9 + 36)) - 0.75 * ease(seg(f, REACT + 2, REACT + 22));
  let expr: Expr = "panik";
  if (f >= SWAT + 2) expr = "kaget";
  if (f >= W("i03", "Bayar")) expr = "malas";
  if (f >= S("i04") - 4) expr = "netral";
  if (f >= STEPS) expr = "senyum";
  if (f >= TO_APRI9 - 2) expr = "terpesona";
  if (f >= S("i10") + 6) expr = "kaget";
  if (f >= W("i10", "Utang")) expr = "sedih";
  if (f >= ASK + 10) expr = "malas";
  let armL: ArmPose = mixArm({ swing: 0.25, raise: 0.08, bend: 0.4 }, REACH, reach);
  armL = mixArm(armL, { swing: 0.3, raise: 0.9, bend: 1.2 }, recoil);                       // ow
  armL = mixArm(armL, { swing: 0.95, raise: 0.6, bend: 0.35 }, point);
  armL = mixArm(armL, { swing: 0.7, raise: 0.35, bend: 1.2 + Math.sin(t * 8) * 0.15 }, explain);
  armL = mixArm(armL, { swing: 0.7, raise: 0.3, bend: 1.3 + Math.sin(t * 9) * 0.12 }, count);
  const armR = mixArm(CUP, { swing: 0.8, raise: 0.1, bend: 1.6 }, hope);
  return { vis: true, pos: APRI_AT, pose: { ...base, turn: 0.25, lean: -0.14 * recoil, leanFwd: 0.1 * reach + 0.06 * hope,
    bob: (base.bob ?? 0) + recoil * 0.05 + bump(f, TO_APRI9 + 2, 10) * 0.05, squash: (base.squash ?? 0) + 0.05 * droop,
    headTurn: 0.3, headNod: 0.16 * droop, headTilt: (base.headTilt ?? 0) - 0.08 * hope, armL, armR }, expr, talk, tea };
}

const DIRECT: Record<Who, (f: number) => State> = { apri, endang };

// ---------- shots ----------
type Cam = { pos: V3; look: V3; fov: number };
type Shot = { from: number; a: Cam; b?: Cam; glow?: number; who?: Who; lock?: boolean };
/** camera `dist` away from `target` at yaw `ang` (same convention as `face`), lens at height `y` */
const around = (target: V3, ang: number, dist: number, y: number, lookY: number, fov: number): Cam => ({
  pos: [target[0] + Math.sin(ang) * dist, y, target[2] + Math.cos(ang) * dist], look: [target[0], lookY, target[2]], fov,
});
const push = (c: Cam, k = 0.9): Cam => ({ ...c, pos: lerp3(c.look, c.pos, k) as V3 });

/** `up` lifts the lens and its target together: the face sits lower, the top of the frame is free for a caption */
const endCU = (ang: number, d: number, up = 0) => around(ENDANG_AT, ang, d, 1.72 + up, 1.6 + up, 30);
const apriCU = (ang: number, d: number, up = 0) => around(APRI_AT, ang, d, 1.7 + up, 1.55 + up, 30);
const TWO = around([0, 0, -1.6], 0, 9.4, 1.7, 1.3, 32);
/** the two of them in the lower half, the top of the frame free for the list */
const LOW: Cam = { pos: [0, 2.0, 7.6], look: [0, 2.15, -1.6], fov: 34 };
/** a little to her side, so the arm she throws out stays in frame */
const AWAY_CAM = around([0.4, 0, -1.6], 0, 10.2, 1.7, 1.35, 32);
const RAW_SHOTS: Shot[] = [
  { from: 0, lock: true, a: endCU(-0.12, 5.6) },
  { from: HOOK_END, lock: true, a: endCU(-0.12, 5.6), b: endCU(-0.12, 5.3) },
  { from: ARRIVE, lock: true, a: TWO, b: push(TWO, 0.92) },
  { from: TO_END3, lock: true, a: endCU(-0.12, 5.4), b: endCU(-0.12, 5.2) },
  { from: TO_APRI4, lock: true, a: apriCU(0.12, 5.4), b: apriCU(0.12, 5.2) },
  { from: APK, lock: true, a: apriCU(0.12, 5.2) },
  { from: TO_APRI5, lock: true, a: apriCU(0.12, 5.5, 0.27), b: apriCU(0.12, 5.1, 0.27) },
  { from: DRAIN, lock: true, a: endCU(-0.12, 5.5, 0.28), b: endCU(-0.12, 5.0, 0.28) },
  { from: AWAY, lock: true, a: AWAY_CAM, b: push(AWAY_CAM, 0.94) },
  { from: STEPS, lock: true, a: LOW, b: push(LOW, 0.96) },
  { from: BLOCK, lock: true, a: endCU(-0.12, 5.4) },
  { from: TO_END8, lock: true, a: endCU(-0.12, 5.5), b: endCU(-0.12, 5.1), glow: 0.4 },
  { from: TO_APRI9, lock: true, a: apriCU(0.12, 5.4, 0.15), b: apriCU(0.12, 5.0, 0.15), glow: 0.5 },
  { from: TO_END10, lock: true, a: endCU(-0.12, 5.3), b: endCU(-0.12, 5.1) },
  { from: REACT, lock: true, a: apriCU(0.12, 5.2), b: apriCU(0.12, 5.4) },
  { from: ASK, lock: true, a: endCU(0, 5.5), b: endCU(0, 5.0) },
];
/* ---- auto-dodge: keep every shot clear of walls and of other actors' heads, and in front of its subject ---- */
const WHO_ALL: Who[] = ["apri", "endang"];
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
const KICKS: [number, number][] = [[ARRIVE + 3, 0.4], [SWAT, 0.35], [AWAY + 2, 0.3]];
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
  { at: 18, name: "BU ENDANG", sub: "ibu kos", color: "#7a4fa3", dur: HOOK_END - 18 },
  { at: ARRIVE + 8, name: "APRI", sub: "nunggak kos 3 bulan", color: "#f08a3c" },
];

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

const NIGHT = "#10152f";
const Scene: React.FC<{ f: number; glow: number }> = ({ f, glow }) => {
  const { scene } = useThree();
  const kos = useMemo(() => {
    const set = buildKos();
    set.ember.visible = false;
    const board = buildBoard();
    board.swing.rotation.y = Math.PI;
    const g = new THREE.Group(); g.add(set.root, board.fixed, board.swing);
    return { g };
  }, []);
  const cast = useMemo(() => ({ apri: new Warga(APRI), endang: new Warga(BU_ENDANG) }) as Record<Who, Warga>, []);
  const phone = useMemo(() => {
    // Bu Endang's phone sits in her left hand. The slot is turned back upright every frame (see below), so the lens
    // sees the pink case and she sees the screen, whatever her arm does.
    const pink = toon("#e5487a");
    const slot = new THREE.Group(); slot.position.set(0, -0.3, 0.05); slot.scale.setScalar(1.35);
    const ph = mesh(rbox(0.18, 0.34, 0.03, 0.03), [pink, pink, pink, pink, pink, toon("#a8ecd0")], 0, 0.1, 0.07);
    ph.rotation.x = -0.15; slot.add(ph);
    const lens = mesh(rbox(0.05, 0.05, 0.012, 0.01), toon("#25222b"), -0.045, 0.2, 0.088); slot.add(lens);
    cast.endang.foreL.add(slot);
    return slot;
  }, [cast]);
  const key = useMemo(() => {
    // the lamp over the yard: warm, low and frontal so the toon ramp does not split the faces
    const l = new THREE.DirectionalLight("#ffd9a8", 1.6);
    l.position.set(4, 5.5, 9);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera as THREE.OrthographicCamera;
    c.left = -10; c.right = 10; c.top = 10; c.bottom = -10; c.near = 0.5; c.far = 40;
    l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; l.shadow.radius = 4;
    return l;
  }, []);
  const fx = useMemo(() => ({
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 0.82, mipmapBlur: true }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
  }), []);

  if (!(scene.background instanceof THREE.Color)) scene.background = new THREE.Color(NIGHT);
  if (!(scene.fog instanceof THREE.Fog)) scene.fog = new THREE.Fog(NIGHT, 26, 62);
  fx.bloom.intensity = 0.5 + glow * 0.2;

  const st = { apri: DIRECT.apri(f), endang: DIRECT.endang(f) };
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
  // undo her arm's rotation (upper arm, then forearm) so the phone stays upright
  const el = st.endang.pose.armL ?? {};
  const qa = new THREE.Quaternion().setFromEuler(new THREE.Euler(-(el.swing ?? 0), 0, 0.12 + (el.raise ?? 0)));
  phone.quaternion.copy(qa.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-(el.bend ?? 0), 0, 0))).invert());
  // a little of the screen on her face while she holds it up
  const screen = 0.5 * (1 - ease(seg(f, AWAY, AWAY + 8))) + 0.4 * ease(seg(f, STEPS + 6, STEPS + 16)) * (1 - ease(seg(f, TO_APRI9 + 10, TO_APRI9 + 24)));

  return (
    <>
      <CamRig f={f} />
      <hemisphereLight args={["#8496f0", "#232040", 0.62]} />
      <primitive object={key} />
      <directionalLight args={[glow > 0.3 ? "#c9a2ff" : "#7f95ff", 1.3 + glow * 0.3]} position={[-7, 6, -8]} />
      <pointLight args={["#ffd9a0", 16, 13, 2]} position={[3.1, 4.3, -0.5]} />
      {/* the terrace lamp, under the balcony */}
      <pointLight args={["#ffe2b0", 7, 8, 2]} position={[0, 2.9, -3.3]} />
      <pointLight args={["#bff0e0", screen, 3, 2]} position={[ENDANG_AT[0] + 0.2, 1.5, ENDANG_AT[2] + 1.1]} />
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
const INK = "#0d0f18";
const SENDER = "+62 8xx-xxxx-x912";

/** a chat app, no particular one */
const PhoneFrame: React.FC<{ children: React.ReactNode; top?: number; tf?: string }> = ({ children, top = 400, tf }) => (
  <div style={{ position: "absolute", top, left: 140, width: 800, height: 1060, borderRadius: 70, background: "#e9e2d6", border: "12px solid #262a3a", overflow: "hidden", transform: tf, boxShadow: "0 40px 90px rgba(0,0,0,0.6)", fontFamily }}>
    <div style={{ height: 150, background: "#1f6f5c", display: "flex", alignItems: "center", gap: 22, padding: "0 34px" }}>
      <div style={{ width: 92, height: 92, borderRadius: 46, background: "#b9c2c0", color: "#fff", fontWeight: 700, fontSize: 60, textAlign: "center", lineHeight: "92px" }}>?</div>
      <div>
        <div style={{ fontWeight: 700, fontSize: 46, lineHeight: 1.1, color: "#fff" }}>{SENDER}</div>
        <div style={{ fontWeight: 600, fontSize: 30, color: "#bfe6da" }}>nomor tidak dikenal</div>
      </div>
    </div>
    {children}
  </div>
);
const FileBubble: React.FC<{ press?: number }> = ({ press = 0 }) => (
  <div style={{ margin: "26px 0 0 30px", width: 660, background: "#fff", borderRadius: "8px 30px 30px 30px", padding: 22, boxShadow: "0 4px 0 rgba(0,0,0,0.08)" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 20, background: "#f1ede4", borderRadius: 18, padding: 18 }}>
      <div style={{ width: 96, height: 112, borderRadius: 14, background: "#d9c7a3", fontSize: 64, textAlign: "center", lineHeight: "112px" }}>📄</div>
      <div>
        <div style={{ fontWeight: 700, fontSize: 54, lineHeight: 1.1, color: "#23252f" }}>Undangan<br />Pernikahan.apk</div>
        <div style={{ marginTop: 6, fontWeight: 600, fontSize: 34, color: "#7c8194" }}>5,8 MB · APK</div>
      </div>
    </div>
    <div style={{ marginTop: 16, textAlign: "center", fontWeight: 700, fontSize: 54, color: press > 0.5 ? "#fff" : "#1f6f5c", background: press > 0.5 ? "#1f6f5c" : "transparent", border: "5px solid #1f6f5c", borderRadius: 18, padding: "8px 0" }}>BUKA</div>
    <div style={{ marginTop: 6, textAlign: "right", fontWeight: 600, fontSize: 26, color: "#9aa0b2" }}>19.42</div>
  </div>
);

/* ---- hook: the chat, and her thumb on its way to "BUKA" ---- */
const Hook: React.FC<{ f: number }> = ({ f }) => {
  if (f >= HOOK_END) return null;
  const pop = interpolate(f, [0, 4, 7], [0.92, 1.04, 1], CL);
  const msg = popIn(f, 12);
  const up = ease(seg(f, 26, HOOK_END - 2));
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <div style={{ position: "absolute", top: 134, left: 0, right: 40, textAlign: "right", transform: `scale(${popIn(f, 2)})`, transformOrigin: "right center" }}>
        <span style={chip("#ffd85c", "#3a2333", 50)}>dari nomor asing… buka?</span>
      </div>
      <PhoneFrame tf={`scale(${pop})`}>
        <div style={{ textAlign: "center", marginTop: 22 }}><span style={{ fontWeight: 600, fontSize: 28, color: "#5c6274", background: "#d6cfc2", padding: "4px 20px", borderRadius: 12 }}>Hari ini</span></div>
        <FileBubble />
        <div style={{ margin: "18px 0 0 30px", display: "inline-block", background: "#fff", borderRadius: "8px 30px 30px 30px", padding: "16px 26px", fontWeight: 600, fontSize: 44, color: "#23252f", transform: `scale(${msg})`, transformOrigin: "left top", boxShadow: "0 4px 0 rgba(0,0,0,0.08)" }}>Kami harap kehadirannya 🙏</div>
      </PhoneFrame>
      {/* the thumb */}
      <div style={{ position: "absolute", left: 480 + Math.sin(f * 0.9) * 4, top: lerp(1950, 1000, up), width: 170, height: 1000, borderRadius: 85, background: "#c98f63", border: `8px solid ${INK}`, transform: "rotate(-14deg)", transformOrigin: "top center" }}>
        <div style={{ position: "absolute", top: 20, left: 32, width: 92, height: 78, borderRadius: "44px 44px 26px 26px", background: "#e9b9a0" }} />
      </div>
    </AbsoluteFill>
  );
};

/* ---- insert: look at the end of the name ---- */
const Apk: React.FC<{ f: number }> = ({ f }) => {
  if (f < APK || f >= TO_APRI5) return null;
  const zoom = interpolate(f, [APK, APK + 8], [0.8, 1], CL);
  const ring = interpolate(f, [CIRCLE, CIRCLE + 6, CIRCLE + 9], [0, 1.15, 1], CL);
  const stamp = popIn(f, IS_APP);
  const rowA = interpolate(f, [COMPARE, COMPARE + 6], [0, 1], CL);
  const rowB = interpolate(f, [COMPARE + 10, COMPARE + 16], [0, 1], CL);
  const row = (k: number, icon: string, what: string, verdict: string, good: boolean) => (
    <div style={{ display: "flex", alignItems: "center", gap: 20, margin: "0 50px 18px", padding: "14px 26px", borderRadius: 24, background: good ? "#e7f6ee" : "#ffe3e3", border: `6px solid ${good ? "#2f7a64" : "#e5283c"}`, opacity: k, transform: `translateX(${(1 - k) * 40}px)` }}>
      <div style={{ fontSize: 66 }}>{icon}</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 700, fontSize: 48, lineHeight: 1.1, color: "#23252f" }}>{what}</div>
        <div style={{ fontWeight: 700, fontSize: 40, color: good ? "#2f7a64" : "#e5283c" }}>{verdict}</div>
      </div>
      <div style={{ fontSize: 64 }}>{good ? "✅" : "⚠️"}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <div style={{ position: "absolute", top: 330, left: 50, right: 50, background: "#fff", borderRadius: 40, padding: "30px 40px 36px", transform: `scale(${zoom})`, boxShadow: "0 30px 70px rgba(0,0,0,0.5)" }}>
        <div style={{ fontWeight: 600, fontSize: 40, color: "#7c8194" }}>nama file</div>
        <div style={{ fontWeight: 700, fontSize: 96, lineHeight: 1.12, color: "#23252f" }}>
          Undangan<br />Pernikahan
          <span style={{ position: "relative", display: "inline-block", color: ring > 0 ? "#e5283c" : "#23252f", padding: "0 6px" }}>
            .apk
            <span style={{ position: "absolute", left: -22, right: -22, top: -4, bottom: -8, border: "10px solid #e5283c", borderRadius: "50%", transform: `scale(${ring}) rotate(-4deg)`, opacity: clamp01(ring) }} />
          </span>
        </div>
        <div style={{ marginTop: 26, display: "inline-block", ...chip("#e5283c", "#fff", 70), transform: `scale(${stamp}) rotate(-3deg)`, transformOrigin: "left center", opacity: clamp01(stamp) }}>.apk = APLIKASI</div>
      </div>
      <div style={{ position: "absolute", top: 890, left: 0, right: 0 }}>
        {row(rowA, "🖼️", "Gambar atau link", "undangan asli", true)}
        {row(rowB, "📦", "File .apk", "aplikasi, bukan undangan", false)}
      </div>
    </AbsoluteFill>
  );
};

/* ---- what the app does once it is in, then what that means for her ---- */
const Threat: React.FC<{ f: number }> = ({ f }) => {
  if (f < TO_APRI5 || f >= AWAY) return null;
  if (f < DRAIN) {
    const a = popIn(f, W("i05", "dipasang") - 2);
    const b = popIn(f, W("i05", "baca") - 2);
    return (
      <div style={{ position: "absolute", top: 290, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <div style={{ ...chip("#fffdf6", "#3a2333", 52), transform: `scale(${a}) rotate(-2deg)` }}>📦 aplikasinya terpasang</div>
        <div style={{ ...chip("#e5283c", "#fff", 56), transform: `scale(${b}) rotate(2deg)` }}>👀 baca SMS kode bank</div>
      </div>
    );
  }
  const left = 1 - ease(seg(f, DRAIN + 6, DRAIN + 46));
  const zero = popIn(f, DRAIN + 44);
  return (
    <div style={{ position: "absolute", top: 280, left: 140, right: 140, fontFamily, background: "rgba(13,15,24,0.92)", borderRadius: 30, padding: "18px 30px 26px", transform: `scale(${popIn(f, DRAIN)})` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={{ fontWeight: 700, fontSize: 48, color: "#fff" }}>💰 TABUNGAN</span>
        <span style={{ fontWeight: 700, fontSize: 60, color: "#ff5a6a", transform: `scale(${zero})`, opacity: clamp01(zero) }}>Rp0</span>
      </div>
      <div style={{ marginTop: 12, height: 44, borderRadius: 22, background: "#2b3046", overflow: "hidden" }}>
        <div style={{ width: `${left * 100}%`, height: "100%", borderRadius: 22, background: left > 0.4 ? "#3fae5a" : "#e5283c" }} />
      </div>
    </div>
  );
};

/* ---- the three steps (the first and "hapus aplikasinya" are on screen only) ---- */
const Steps: React.FC<{ f: number }> = ({ f }) => {
  if (f < STEPS || f >= BLOCK) return null;
  const head = interpolate(f, [STEPS + 1, STEPS + 7], [0, 1], CL);
  const at = [STEPS + 6, W("i07", "Blokir") + 10, W("i07", "Kalau") - 2];
  const sub: [string, number][] = [["✈️ mode pesawat", W("i07", "mode") - 2], ["🗑 hapus aplikasinya", W("i07", "terus") - 8], ["📞 telepon bank", W("i07", "telepon") - 2]];
  const step = (i: number, n: string, txt: string, color: string) => {
    const k = interpolate(f, [at[i], at[i] + 6], [0, 1], CL);
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 16, opacity: k, transform: `translateX(${(1 - k) * 40}px)` }}>
        <div style={{ width: 84, height: 84, borderRadius: 42, background: color, color: "#fff", fontWeight: 700, fontSize: 56, textAlign: "center", lineHeight: "84px", flexShrink: 0 }}>{n}</div>
        <div style={{ fontWeight: 700, fontSize: 54, lineHeight: 1.1, color: "#23252f" }}>{txt}</div>
      </div>
    );
  };
  return (
    <div style={{ position: "absolute", top: 250, left: 50, right: 50, fontFamily }}>
      <div style={{ opacity: head, fontWeight: 700, fontSize: 52, color: "#fff", background: "#e5283c", borderRadius: "28px 28px 0 0", padding: "12px 30px" }}>DAPAT FILE .APK?</div>
      <div style={{ opacity: head, background: "rgba(255,253,246,0.97)", borderRadius: "0 0 28px 28px", padding: "8px 30px 26px", boxShadow: "0 12px 0 rgba(0,0,0,0.25)" }}>
        {step(0, "1", "Jangan dibuka", "#e5283c")}
        {step(1, "2", "Blokir & laporkan nomornya", "#f08a3c")}
        {step(2, "3", "Terlanjur dipasang?", "#2f7a64")}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, margin: "14px 0 0 106px" }}>
          {sub.map(([txt, a]) => <div key={txt} style={{ ...chip("#2f7a64", "#fff", 42), boxShadow: "none", transform: `scale(${popIn(f, a)})` }}>{txt}</div>)}
        </div>
      </div>
    </div>
  );
};

/* ---- insert: blocked ---- */
const Block: React.FC<{ f: number }> = ({ f }) => {
  if (f < BLOCK || f >= TO_END8) return null;
  const k = f - BLOCK;
  const done = popIn(f, BLOCK + 12);
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <PhoneFrame top={330} tf={`scale(${interpolate(k, [0, 5], [0.92, 1], CL)})`}>
        <div style={{ opacity: 0.35 }}><FileBubble /></div>
        <div style={{ position: "absolute", left: 60, right: 60, top: 330, background: "#fff", borderRadius: 34, padding: "30px 34px", boxShadow: "0 20px 50px rgba(0,0,0,0.35)" }}>
          <div style={{ fontWeight: 700, fontSize: 52, lineHeight: 1.15, color: "#23252f" }}>Blokir nomor ini?</div>
          <div style={{ fontWeight: 600, fontSize: 38, color: "#7c8194" }}>{SENDER}</div>
          <div style={{ marginTop: 22, textAlign: "center", fontWeight: 700, fontSize: 46, color: "#fff", background: k >= 6 ? "#a81d2c" : "#e5283c", borderRadius: 20, padding: "12px 0", transform: `scale(${k >= 6 && k < 10 ? 0.95 : 1})` }}>BLOKIR & LAPORKAN</div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 700, textAlign: "center", transform: `scale(${done})`, opacity: clamp01(done) }}>
          <span style={chip("#2f7a64", "#fff", 60)}>✅ Nomor diblokir</span>
        </div>
      </PhoneFrame>
    </AbsoluteFill>
  );
};

/** captions for the turn at the end */
const Beat: React.FC<{ f: number }> = ({ f }) => {
  const hope = f >= W("i09", "tunggakan") - 2 && f < TO_END10;
  const no = f >= W("i10", "Utang") - 2 && f < REACT;
  if (!hope && !no) return null;
  const at = hope ? W("i09", "tunggakan") - 2 : W("i10", "Utang") - 2;
  return (
    <div style={{ position: "absolute", top: 300, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, at)}) rotate(${hope ? -2 : 2}deg)` }}>
      <span style={hope ? chip("#ffd85c", "#3a2333", 56) : chip("#7a4fa3", "#fff", 64)}>{hope ? "nunggak 3 bulan → dipotong? 🥺" : "UTANG TETAP UTANG"}</span>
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

const NAMES: Record<Who, string> = { apri: "APRI", endang: "BU ENDANG" };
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

// The end card is the question Bu Endang just asked, and who to send this to.
const EndCard: React.FC<{ f: number }> = ({ f }) => {
  const k = f - END_CARD;
  if (k < 0) return null;
  const head = interpolate(k, [2, 8], [0, 1], CL);
  const a = interpolate(k, [10, 16, 20], [0, 1.08, 1], CL);
  const b = interpolate(k, [22, 28, 32], [0, 1.08, 1], CL);
  const send = interpolate(k, [38, 46], [0, 1], CL);
  const box = (txt: string, s: number, rot: number, color: string, size: number) => (
    <div style={{ margin: "0 70px", textAlign: "center", background: color, borderRadius: 40, padding: "16px 20px 22px", color: "#fff", fontWeight: 700, fontSize: size, lineHeight: 1.05, opacity: clamp01(s), transform: `scale(${s}) rotate(${rot}deg)`, boxShadow: "0 16px 0 rgba(0,0,0,0.35)" }}>{txt}</div>
  );
  return (
    <AbsoluteFill style={{ background: "#101019", fontFamily }}>
      <div style={{ position: "absolute", top: 200, left: 60, right: 60, textAlign: "center", opacity: head }}>
        <div style={{ fontWeight: 600, fontSize: 54, lineHeight: 1.2, color: "#aab0c8" }}>Apri nyelametin<br />tabungan Bu Endang.</div>
        <div style={{ marginTop: 18, fontWeight: 700, fontSize: 92, color: "#ffd85c" }}>Tunggakannya…</div>
      </div>
      <div style={{ position: "absolute", top: 520, left: 0, right: 0 }}>
        {box("DIPOTONG", a, -2, "#2f7a64", 132)}
        <div style={{ textAlign: "center", fontWeight: 700, fontSize: 60, color: "#8b90a6", margin: "14px 0 10px", opacity: clamp01(b) }}>atau</div>
        {box("TETAP BAYAR PENUH", b, 2, "#7a4fa3", 104)}
      </div>
      <div style={{ position: "absolute", top: 1220, left: 60, right: 60, textAlign: "center", opacity: send, transform: `translateY(${(1 - send) * 24}px)` }}>
        <div style={{ fontWeight: 700, fontSize: 66, lineHeight: 1.18, color: "#fff" }}>Kirim video ini ke<br />orang tua kalian 🙏</div>
        <div style={{ marginTop: 16, fontWeight: 600, fontSize: 40, color: "#8b90a6" }}>undangan asli tidak pernah berakhiran .apk</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- audio ----------
const sfx = (name: string) => staticFile(`sfx/kos/${name}.wav`);
const SFX: [number, string, number][] = [
  [0, "notif", 0.5], [12, "pop", 0.35], [HOOK_END, "whoosh", 0.25], [ARRIVE - 2, "whoosh", 0.4], [ARRIVE + 2, "scratch", 0.4], [SWAT, "dug", 0.5], [SWAT + 12, "dug", 0.4],
  [W("i03", "Bayar") - 2, "tetot", 0.35], [APK, "whoosh", 0.35], [CIRCLE, "ding", 0.4], [IS_APP, "thud", 0.45], [COMPARE, "pop", 0.35], [COMPARE + 10, "pop", 0.35],
  [W("i05", "dipasang") - 2, "pop", 0.35], [W("i05", "baca") - 2, "tit", 0.4], [DRAIN, "whoosh", 0.3], [DRAIN + 44, "womp", 0.45], [AWAY + 2, "boing", 0.35],
  [STEPS, "whoosh", 0.3], [STEPS + 6, "ding", 0.3], [W("i07", "Blokir") + 10, "ding", 0.3], [W("i07", "Kalau") - 2, "ding", 0.3],
  [W("i07", "mode") - 2, "pop", 0.3], [W("i07", "terus") - 8, "pop", 0.3], [W("i07", "telepon") - 2, "pop", 0.3],
  [BLOCK + 6, "tit", 0.45], [BLOCK + 12, "chime", 0.5], [TO_APRI9 + 6, "chime", 0.35], [W("i10", "Utang") - 2, "thud", 0.4], [REACT + 4, "womp", 0.45],
  [ASK, "whoosh", 0.25], [END_CARD, "sting", 0.5], [END_CARD + 10, "pop", 0.4], [END_CARD + 22, "pop", 0.4], [END_CARD + 38, "ding", 0.4],
  ...NAME_CARDS.map((n) => [n.at, "pop", 0.4] as [number, string, number]),
];

export const KosEp8: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { s } = shotAt(frame);
  const glow = frame >= END_CARD ? 0 : s.glow ?? 0;
  const vol = (base: number, len: number, fadeIn = 20, fadeOut = 15) => (fr: number) => base * interpolate(fr, [0, fadeIn, len - fadeOut, len], [0, 1, 1, 0], CL);
  const in3d = frame < END_CARD;
  return (
    <AbsoluteFill style={{ background: NIGHT }}>
      <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 38, near: 0.1, far: 200 }}>
        <Scene f={frame} glow={glow} />
      </ThreeCanvas>
      {/* night: the corners fall away into blue */}
      <AbsoluteFill style={{ display: in3d ? "block" : "none", background: "radial-gradient(ellipse 75% 60% at 50% 48%, rgba(16,21,47,0) 55%, rgba(16,21,47,0.5) 100%)" }} />
      <Glow f={frame} g={glow} />
      <Hook f={frame} />
      <Apk f={frame} />
      <Threat f={frame} />
      <Steps f={frame} />
      <Block f={frame} />
      <Beat f={frame} />
      <div style={{ display: in3d ? "block" : "none", position: "absolute", top: 70, left: 50, fontFamily, fontWeight: 700, fontSize: 36, color: "#fff", background: "rgba(47,122,100,0.92)", padding: "10px 24px", borderRadius: 18 }}>
        Kos Bu Endang · Bagian 8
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
      {/* beds: crickets all night; music until Apri barges in, a low drone while the danger is explained, music again once the number is blocked */}
      <Sequence from={0} durationInFrames={END_CARD}>
        <Audio src={sfx("jangkrik")} loop volume={vol(0.28, END_CARD, 10, 10)} />
      </Sequence>
      <Sequence from={0} durationInFrames={ARRIVE + 2}>
        <Audio src={sfx("bgm")} volume={vol(0.13, ARRIVE + 2, 8, 2)} />
      </Sequence>
      <Sequence from={APK} durationInFrames={STEPS - APK}>
        <Audio src={sfx("tegang")} volume={vol(0.3, STEPS - APK, 20, 20)} />
      </Sequence>
      <Sequence from={BLOCK + 12} durationInFrames={END_CARD - BLOCK - 12}>
        <Audio src={sfx("bgm")} volume={vol(0.13, END_CARD - BLOCK - 12, 12, 6)} />
      </Sequence>
    </AbsoluteFill>
  );
};
