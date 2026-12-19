// Shared stage for "Kos Bu Endang" Season 2 from Ep 2 on: the part of an episode file that never changes. An episode
// supplies its shots, looks, cast, a world (props + how they follow a shot's `props`) and its audio tables, and gets a
// Remotion component back. Written 19 Des 2026 from S2Episode1.tsx, which keeps its own copy (it was mid-render).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { Expr } from "../warga/face";
import { ArmPose, Pose, Warga, blinkAt, idlePose, walkPose } from "../warga/rig";

export type V3 = [number, number, number];
export type Spec = ConstructorParameters<typeof Warga>[0];
/** sit: on the floor, legs out (the value is the leg angle; put `pos` about 0.42 below the floor) */
export type Act = { pos: V3; turn?: number; expr: Expr; pose?: Pose; walk?: number; sit?: number; blink?: number; noProp?: boolean };
export type Stage<W extends string> = Partial<Record<W, Act>>;
export type Cam = { pos: V3; look: V3; fov: number };
export type Look = { bg: string; fog: [number, number]; key: [string, number, V3]; hemi: [string, string, number]; rim: [string, number]; lamp: number; teras: number; bloom: [number, number]; vig: string | null;
  /** hand-held amount of the camera (default 0.3; 1 for the scary looks) */
  goyang?: number;
  /** one lamp with fall-off: [colour, intensity, offset from the look's centre, reach]. A directional key lights the
   *  far wall as hard as the face, so a room can only go dark behind someone if the light that reaches them fades */
  sorot?: [string, number, V3, number] };
export type Shot<W extends string, L extends string, P> = { from: number; look: L; a: Cam; b?: Cam; wob?: boolean; bw?: boolean; cast: (f: number, d: number, k: number) => Stage<W>; props?: (f: number, d: number, k: number) => P };
export type World<W extends string, P> = {
  g: THREE.Group;
  /** move, show and hide props for this frame */
  update: (x: { f: number; d: number; pr: P; stage: Stage<W>; look: string }) => void;
  /** arms a character holds by default, given what the shot says is in their hands */
  defPose?: (who: W, pr: P) => Pose;
  /** after a character is posed: keep held things level, fill the tea */
  after?: (who: W, w: Warga, pose: Pose, pr: P, f: number) => void;
};
export type Config<W extends string, L extends string, P> = {
  end: number;
  shots: Shot<W, L, P>[];
  looks: Record<L, Look>;
  /** where the lights aim for a look (rooms are built far off to the side) */
  center: (look: L) => V3;
  cast: Record<W, Spec>;
  build: (cast: Record<W, Warga>) => World<W, P>;
  talking: (who: string, f: number) => boolean;
  voice: { lines: { id: string; file?: string | null; start: number; end: number }[] };
  voiceVol?: Record<string, number>;
  sfx: [number, string, number][];
  /** longer effects with their own length: [frame, file, volume, frames] */
  extra?: [number, string, number, number][];
  bed: (look: L) => string;
  music: [number, number, string, number][];
  Overlays: React.FC<{ f: number }>;
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const seg = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
export const ease = (x: number) => x * x * (3 - 2 * x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const pulse = (f: number, a: number, b: number, r = 10) => ease(seg(f, a, a + r)) * (1 - ease(seg(f, b, b + r)));
export const mixArm = (a: ArmPose, b: ArmPose, t: number): ArmPose => ({ swing: lerp(a.swing ?? 0, b.swing ?? 0, t), raise: lerp(a.raise ?? 0, b.raise ?? 0, t), bend: lerp(a.bend ?? 0, b.bend ?? 0, t) });
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const around = (target: V3, ang: number, dist: number, y: number, lookY: number, fov: number): Cam => ({
  pos: [target[0] + Math.sin(ang) * dist, y, target[2] + Math.cos(ang) * dist], look: [target[0], lookY, target[2]], fov,
});
export const push = (c: Cam, k = 0.955): Cam => ({ ...c, pos: lerp3(c.look, c.pos, k) });
/** close-up of someone standing at `p`. `up` lowers the face in the frame (room for a caption), `h` is for tall or short people */
export const cu = (p: V3, ang: number, d = 5.3, up = 0, h = 0): Cam => around(p, ang, d, p[1] + 1.7 + up + h, p[1] + 1.55 + up + h, 30);
export const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
export const two = (a: V3, b: V3, d = 9.4): Cam => { const m = mid(a, b); return around(m, 0, d, m[1] + 1.7, m[1] + 1.3, 32); };
export const P = (pos: V3, turn: number, expr: Expr, pose: Pose = {}, extra: Partial<Act> = {}): Act => ({ pos, turn, expr, pose, ...extra });

// ---------- life ----------
// User, 19 Des 2026: "kayanya animasi skrng terllu kaku". A shot used to hold one pose: the idle breath was 8 mm, and any
// pose a shot authored replaced it outright, so nobody moved while talking, nobody flinched when their face changed and
// nobody shook when afraid. This layer is ADDED on top of whatever pose a shot gives, for every character, every frame:
//   breath and weight shift · the head and arms of someone who is talking · a jolt when a face changes (a small settle
//   after a cut) · a shiver for the fear faces · a bounce for laughter · a hitch for crying
// Amounts are small on purpose: it has to read as alive, not as dancing.
const GEMETAR: Partial<Record<Expr, number>> = { ngeri: 1, teriak: 1.3, melotot: 0.8, panik: 0.6, ngamuk: 0.6, nangis: 0.45, mewek: 0.3, kosong: 0.22, lirik: 0.12, lirikKiri: 0.12 };
const LONJAK: Partial<Record<Expr, number>> = { kaget: 1, melotot: 1.3, ngeri: 1.1, teriak: 1.4, ngamuk: 1.1, panik: 0.8, ngakak: 0.9, duit: 0.8, kosong: 0.7, ketawa: 0.6, terpesona: 0.6, mewek: 0.5, cengo: 0.5, malu: 0.5, lirik: 0.5, lirikKiri: 0.5 };
const TAWA: Partial<Record<Expr, number>> = { ketawa: 0.7, ngakak: 1 };
export type Hidup = {
  f: number; seed: number; expr: Expr;
  /** frames since this face changed or the shot began, and whether that was a cut */
  ganti: number; potong: boolean;
  /** 0..1: how much this character is talking around this frame */
  bicara: number;
  jalan?: boolean; duduk?: boolean;
  /** the shot (or a held prop) decides this arm: only breathe on it, do not gesture with it */
  tanganL?: boolean; tanganR?: boolean;
};
export const bicaraAt = (talking: (who: string, f: number) => boolean, who: string, f: number) => {
  let n = 0;
  for (let j = -8; j <= 3; j++) if (talking(who, f + j)) n++;
  return Math.min(1, n / 6);
};
/** how long ago (in frames) this character's face changed; `prev(j)` is the face j frames back, undefined if absent */
export const sejakGanti = (prev: (j: number) => Expr | undefined, d: number, expr: Expr): { ganti: number; potong: boolean } => {
  for (let j = 1; j <= 16; j++) {
    if (d - j < 0) return { ganti: d, potong: true };
    const e = prev(j);
    if (e !== expr) return { ganti: j - 1, potong: e === undefined };
  }
  return { ganti: 99, potong: false };
};
export function hidup(pose: Pose, x: Hidup): { pose: Pose; dx: number } {
  const p: Pose = { ...pose, armL: { ...(pose.armL ?? {}) }, armR: { ...(pose.armR ?? {}) } };
  const { f, seed: s } = x;
  const t = f / 30;
  type N = "bob" | "lean" | "leanFwd" | "headNod" | "headTurn" | "headTilt" | "squash" | "hair";
  const add = (k: N, v: number) => { if (x.duduk && k === "bob") return; p[k] = (p[k] ?? 0) + v; };
  const arm = (a: ArmPose, k: keyof ArmPose, v: number) => { a[k] = (a[k] ?? 0) + v; };
  const kL = x.tanganL ? 0.3 : 1, kR = x.tanganR ? 0.3 : 1;
  let dx = 0;
  if (!x.jalan) {
    const br = Math.sin(t * 2.1 + s);
    add("bob", br * 0.012); add("squash", br * 0.01);
    add("lean", Math.sin(t * 0.72 + s * 1.3) * 0.02);
    add("leanFwd", Math.sin(t * 0.53 + s * 0.9) * 0.012);
    add("headTurn", Math.sin(t * 0.61 + s * 2.1) * 0.05 + Math.sin(t * 1.73 + s) * 0.018);
    add("headNod", Math.sin(t * 0.83 + s * 0.7) * 0.025);
    add("headTilt", Math.sin(t * 0.47 + s * 1.9) * 0.025);
    add("hair", Math.sin(t * 1.6 + s) * 0.12);
    const sw = Math.sin(t * 1.05 + s * 1.7);
    arm(p.armL!, "swing", sw * 0.05 * kL); arm(p.armR!, "swing", -sw * 0.05 * kR);
    arm(p.armL!, "bend", Math.sin(t * 1.3 + s) * 0.03 * kL); arm(p.armR!, "bend", Math.sin(t * 1.3 + s + 1.4) * 0.03 * kR);
  }
  const b = x.bicara;
  if (b > 0) {
    add("headNod", b * (Math.sin(f * 0.82 + s) * 0.045 + 0.02));
    add("headTurn", b * Math.sin(f * 0.31 + s * 2) * 0.05);
    add("headTilt", b * Math.sin(f * 0.23 + s) * 0.03);
    add("bob", b * Math.abs(Math.sin(f * 0.41 + s)) * 0.014);
    add("leanFwd", b * 0.035);
    // talk with the free hand; a hand that holds something only nods along
    const g = Math.abs(Math.sin(f * 0.21 + s));
    arm(p.armL!, "raise", b * (0.05 + 0.05 * Math.sin(f * 0.36 + s)) * kL); arm(p.armL!, "swing", b * 0.14 * g * kL); arm(p.armL!, "bend", b * 0.3 * g * kL);
    arm(p.armR!, "bend", b * 0.07 * Math.sin(f * 0.5 + s) * (x.tanganR ? 1 : 2));
  }
  if (x.ganti < 18) {
    const j = x.ganti, env = Math.exp(-j / 4.2);
    // a changed face snaps (cos: full at once); after a cut the body only settles (sin: starts from nothing)
    const A = (LONJAK[x.expr] ?? 0.3) * (x.potong ? 0.35 : 1), o = x.potong ? Math.sin(j * 0.8) : Math.cos(j * 0.85);
    add("bob", A * 0.05 * env * o); add("squash", -A * 0.06 * env * o); add("headNod", -A * 0.09 * env * o);
    arm(p.armL!, "raise", A * 0.1 * env * Math.max(0, o) * kL); arm(p.armR!, "raise", A * 0.1 * env * Math.max(0, o) * kR);
  }
  const g = GEMETAR[x.expr] ?? 0;
  if (g) {
    add("lean", Math.sin(f * 1.9 + s) * 0.013 * g); add("headTilt", Math.sin(f * 2.1 + s * 1.3) * 0.016 * g); add("headTurn", Math.sin(f * 1.7 + s) * 0.012 * g);
    arm(p.armL!, "bend", Math.sin(f * 2.0 + s) * 0.04 * g); arm(p.armR!, "bend", Math.sin(f * 2.0 + s + 1) * 0.04 * g);
    dx = Math.sin(f * 1.8 + s) * 0.007 * g;
    if (x.expr === "teriak") add("leanFwd", -0.07);
    if (x.expr === "ngeri") { add("leanFwd", -0.03); add("headNod", -0.03); }
  }
  const w = TAWA[x.expr] ?? 0;
  if (w) { add("bob", Math.abs(Math.sin(f * 0.55 + s)) * 0.03 * w); add("squash", Math.sin(f * 1.1 + s) * 0.02 * w); add("headNod", -0.05 * w); }
  if (x.expr === "nangis" || x.expr === "mewek") add("bob", Math.abs(Math.sin(f * 0.5 + s)) * 0.01);
  return { pose: p, dx };
}
/** the camera breathes too: `g` is 1 for a nervous hand-held, about 0.3 for a camera that is merely not bolted down */
export const goyangKamera = (f: number, g: number): [number, number] => [
  (Math.sin(f * 0.071) * 0.02 + Math.sin(f * 0.173 + 1) * 0.008) * g,
  (Math.cos(f * 0.059) * 0.014 + Math.sin(f * 0.137) * 0.005) * g,
];

export const shotAt = <W extends string, L extends string, Pr>(shots: Shot<W, L, Pr>[], end: number, f: number) => {
  let i = 0;
  while (i + 1 < shots.length && f >= shots[i + 1].from) i++;
  const s = shots[i];
  const to = i + 1 < shots.length ? shots[i + 1].from : end;
  return { s, d: f - s.from, k: seg(f, s.from, to) };
};

export function makeEpisode<W extends string, L extends string, Pr>(cfg: Config<W, L, Pr>): React.FC {
  const WHO = Object.keys(cfg.cast) as W[];

  const Scene: React.FC<{ f: number }> = ({ f }) => {
    const { scene, camera } = useThree();
    const cast = useMemo(() => Object.fromEntries(WHO.map((w) => [w, new Warga(cfg.cast[w])])) as Record<W, Warga>, []);
    const world = useMemo(() => cfg.build(cast), [cast]);
    const lights = useMemo(() => {
      const hemi = new THREE.HemisphereLight();
      const key = new THREE.DirectionalLight();
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      const c = key.shadow.camera as THREE.OrthographicCamera;
      c.left = -11; c.right = 11; c.top = 11; c.bottom = -11; c.near = 0.5; c.far = 44;
      key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
      const rim = new THREE.DirectionalLight();
      const lamp = new THREE.PointLight("#ffd9a0", 0, 13, 2); lamp.position.set(3.1, 4.3, -0.5);
      const teras = new THREE.PointLight("#ffe2b0", 0, 9, 2); teras.position.set(0, 2.9, -2.6);
      const sorot = new THREE.PointLight("#ffffff", 0, 9, 2);
      const g = new THREE.Group(); g.add(hemi, key, key.target, rim, rim.target, lamp, teras, sorot);
      return { g, hemi, key, rim, lamp, teras, sorot };
    }, []);
    const fx = useMemo(() => ({
      bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.3, luminanceThreshold: 0.92, mipmapBlur: true }),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    }), []);

    const { s, d, k } = shotAt(cfg.shots, cfg.end, f);
    const t = f / 30;
    const stage = s.cast(f, d, k);
    const pr = (s.props ? s.props(f, d, k) : {}) as Pr;

    // ---- look ----
    const L = cfg.looks[s.look];
    if (!(scene.background instanceof THREE.Color)) scene.background = new THREE.Color();
    (scene.background as THREE.Color).set(L.bg);
    if (!(scene.fog instanceof THREE.Fog)) scene.fog = new THREE.Fog(L.bg, L.fog[0], L.fog[1]);
    const fog = scene.fog as THREE.Fog; fog.color.set(L.bg); fog.near = L.fog[0]; fog.far = L.fog[1];
    const c0 = cfg.center(s.look);
    lights.hemi.color.set(L.hemi[0]); lights.hemi.groundColor.set(L.hemi[1]); lights.hemi.intensity = L.hemi[2];
    lights.key.color.set(L.key[0]); lights.key.intensity = L.key[1];
    lights.key.position.set(c0[0] + L.key[2][0], L.key[2][1], c0[2] + L.key[2][2]);
    lights.key.target.position.set(...c0); lights.key.target.updateMatrixWorld();
    lights.rim.color.set(L.rim[0]); lights.rim.intensity = L.rim[1];
    lights.rim.position.set(c0[0] - 7, 6, c0[2] - 8);
    lights.rim.target.position.set(...c0); lights.rim.target.updateMatrixWorld();
    lights.lamp.intensity = L.lamp; lights.teras.intensity = L.teras;
    lights.sorot.intensity = L.sorot ? L.sorot[1] : 0;
    if (L.sorot) { lights.sorot.color.set(L.sorot[0]); lights.sorot.position.set(c0[0] + L.sorot[2][0], L.sorot[2][1], c0[2] + L.sorot[2][2]); lights.sorot.distance = L.sorot[3]; }
    fx.bloom.intensity = L.bloom[0];
    (fx.bloom as unknown as { luminanceMaterial: { threshold: number } }).luminanceMaterial.threshold = L.bloom[1];

    // ---- camera ----
    const b = s.b ?? s.a, e = ease(k);
    const pos = lerp3(s.a.pos, b.pos, e), look = lerp3(s.a.look, b.look, e);
    const [gx, gy] = goyangKamera(f, L.goyang ?? 0.3);
    const wx = gx + (s.wob ? Math.sin(f * 0.13) * 0.03 + Math.sin(f * 0.29) * 0.012 : 0), wy = gy + (s.wob ? Math.cos(f * 0.11) * 0.025 : 0);
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(pos[0] + wx, pos[1] + wy, pos[2]);
    cam.fov = lerp(s.a.fov, b.fov, e);
    cam.updateProjectionMatrix();
    cam.lookAt(look[0], look[1], look[2]);

    // ---- props, then cast ----
    world.update({ f, d, pr, stage, look: s.look });
    const lalu: (Stage<W> | undefined)[] = [];
    const dulu = (j: number) => (lalu[j] ??= s.cast(f - j, d - j, seg(f - j, s.from, s.from + d / Math.max(k, 1e-6))));
    WHO.forEach((who, i) => {
      const w = cast[who];
      const a = stage[who];
      w.root.visible = !!a;
      if (!a) return;
      const base = a.walk !== undefined ? walkPose(a.walk, 1.1) : idlePose(t * 0.8, i * 1.7);
      const def = world.defPose ? world.defPose(who, pr) : {};
      const diam: Pose = { ...base, ...def, ...a.pose, turn: a.turn ?? 0 };
      if (a.sit !== undefined) { diam.bob = -0.05; diam.legL = a.sit; diam.legR = a.sit; }
      const { pose, dx } = hidup(diam, {
        f, seed: i * 1.7, expr: a.expr, ...sejakGanti((j) => dulu(j)[who]?.expr, d, a.expr), bicara: bicaraAt(cfg.talking, who, f),
        jalan: a.walk !== undefined, duduk: a.sit !== undefined, tanganL: !!(a.pose?.armL ?? def.armL), tanganR: !!(a.pose?.armR ?? def.armR) || !a.noProp,
      });
      w.root.rotation.set(0, 0, 0);
      w.setPose(pose);
      w.root.position.set(a.pos[0] + dx, a.pos[1], a.pos[2]);
      w.handR.visible = !a.noProp;
      w.setFace(a.expr, cfg.talking(who, f), a.blink ?? (a.expr === "terpesona" || a.expr === "ketawa" ? 0 : blinkAt(f, i)));
      if (world.after) world.after(who, w, pose, pr, f);
      w.root.updateMatrixWorld(true);
    });

    return (
      <>
        <primitive object={lights.g} dispose={null} />
        <primitive object={world.g} dispose={null} />
        {WHO.map((who) => <primitive key={who} object={cast[who].root} dispose={null} />)}
        <EffectComposer multisampling={4}>
          <primitive object={fx.bloom} dispose={null} />
          <primitive object={fx.tone} dispose={null} />
        </EffectComposer>
      </>
    );
  };

  const sfx = (name: string) => staticFile(`sfx/kos/${name}.wav`);
  const BEDS = (() => {
    const out: { from: number; to: number; name: string }[] = [];
    cfg.shots.forEach((sh, i) => {
      const to = i + 1 < cfg.shots.length ? cfg.shots[i + 1].from : cfg.end;
      const name = cfg.bed(sh.look);
      const last = out[out.length - 1];
      if (last && last.name === name) last.to = to; else out.push({ from: sh.from, to, name });
    });
    return out.filter((x) => x.name);
  })();

  return () => {
    const frame = useCurrentFrame();
    const { width, height } = useVideoConfig();
    const { s } = shotAt(cfg.shots, cfg.end, frame);
    const L = cfg.looks[s.look];
    const vol = (base: number, len: number, fadeIn = 15, fadeOut = 15) => (fr: number) => base * interpolate(fr, [0, fadeIn, len - fadeOut, len], [0, 1, 1, 0], CL);
    const in3d = frame < cfg.end;
    return (
      <AbsoluteFill style={{ background: "#0a0e22" }}>
        <AbsoluteFill style={{ filter: s.bw ? "grayscale(1) contrast(1.08) brightness(1.04)" : undefined }}>
          <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 38, near: 0.1, far: 220 }}>
            <Scene f={frame} />
          </ThreeCanvas>
        </AbsoluteFill>
        {in3d && L.vig && <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 60% at 50% 48%, rgba(${L.vig.replace(/,[^,]+$/, "")},0) 55%, rgba(${L.vig}) 100%)` }} />}
        <cfg.Overlays f={frame} />

        {cfg.voice.lines.filter((l) => l.file).map((l) => (
          <Sequence key={l.id} from={l.start} durationInFrames={l.end - l.start + 20}>
            <Audio src={staticFile(l.file!)} volume={(cfg.voiceVol ?? {})[l.id] ?? 1} />
          </Sequence>
        ))}
        {(cfg.extra ?? []).map(([at, name, v, len], i) => (
          <Sequence key={`x${i}`} from={Math.max(0, at)} durationInFrames={len}>
            <Audio src={sfx(name)} volume={vol(v, len, 2, Math.min(10, len / 3))} />
          </Sequence>
        ))}
        {cfg.sfx.map(([at, name, v], i) => (
          <Sequence key={i} from={Math.max(0, at)} durationInFrames={150}>
            <Audio src={sfx(name)} volume={v} />
          </Sequence>
        ))}
        {BEDS.map((b) => (
          <Sequence key={b.from} from={b.from} durationInFrames={b.to - b.from}>
            <Audio src={sfx(b.name)} loop volume={vol(b.name === "burung" ? 0.2 : 0.22, b.to - b.from, 8, 8)} />
          </Sequence>
        ))}
        {cfg.music.map(([from, to, name, v], i) => (
          <Sequence key={`m${i}`} from={from} durationInFrames={to - from}>
            <Audio src={sfx(name)} loop volume={vol(v, to - from)} />
          </Sequence>
        ))}
      </AbsoluteFill>
    );
  };
}
