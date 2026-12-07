// Storyboard stills for "Kos Bu Endang" ep.1. Frame N = shot N (see KOS-BU-ENDANG.md).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { BU_ENDANG, DINA, ADIT, ISTI, APRI } from "../warga/cast";
import { Expr } from "../warga/face";
import { Pose, Warga, idlePose, walkPose } from "../warga/rig";
import { Cam } from "../warga/Sheets";
import { buildKos } from "./set";

const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });

type V3 = [number, number, number];
type Actor = { who: "apri" | "endang" | "dina" | "isti" | "adit"; pos: V3; pose: Pose; expr: Expr; talk?: boolean; rot?: V3; lie?: number };
type Shot = { cam: { pos: V3; look: V3; fov: number }; actors: Actor[]; line?: [string, string]; glow?: boolean; splash?: [number, number, number]; drops?: boolean; emberTip?: number; gate?: number; card?: string };

const sit: Pose = { bob: -0.05, legL: 1.45, legR: 1.45 };
const SEAT: V3 = [-2.35, 0, 0.3];

export const SHOTS: Shot[] = [
  // 0. hook: Adit talks to camera, Apri lazing on the bench behind him
  {
    cam: { pos: [-1.5, 1.3, 7.0], look: [-1.75, 1.15, 0.6], fov: 38 },
    actors: [
      { who: "adit", pos: [-1.05, 0, 3.0], pose: { ...idlePose(1), turn: -0.1, armR: { swing: 0.6, raise: 0.3, bend: 1.9 }, headTilt: 0.12 }, expr: "licik", talk: true },
      { who: "apri", pos: SEAT, pose: { ...sit, turn: 0.35, armR: { swing: 0.7, bend: 1.5 }, headTilt: -0.1 }, expr: "malas" },
    ],
    line: ["ADIT", "Hari ini Bang Apri jatuh cinta. Dan jatuhnya... beneran."],
  },
  // 1. wide: Bu Endang demands the rent
  {
    cam: { pos: [0.0, 3.1, 12.5], look: [-1.3, 1.45, 0], fov: 42 },
    actors: [
      { who: "apri", pos: SEAT, pose: { ...sit, turn: 0.55, armR: { swing: 0.75, bend: 1.5 }, armL: { swing: 0.3, raise: 0.2, bend: 0.4 }, headTilt: -0.08 }, expr: "panik" },
      { who: "endang", pos: [-0.75, 0, 1.1], pose: { turn: -1.15, armR: { swing: 0.3, raise: 2.0, bend: 0.5 }, armL: { swing: 0.2, raise: 0.6, bend: 1.7 }, leanFwd: 0.08, headTurn: 0.3 }, expr: "kesal", talk: true },
      { who: "isti", pos: [-4.5, 0, -2.4], pose: { ...idlePose(2, 1), turn: 0.4, armR: { swing: 0.6, bend: 1.5 } }, expr: "licik" },
    ],
    line: ["BU ENDANG", "Cup! Uang kos bulan ini mana?"],
  },
  // 2. Glowing mode: Dina walks in through the gate
  {
    cam: { pos: [1.0, 1.45, 7.8], look: [5.0, 1.45, 2.5], fov: 36 },
    actors: [
      { who: "dina", pos: [5.1, 0, 2.6], pose: { ...walkPose(0.15, 0.55), turn: -1.15, headTurn: -0.25, headTilt: 0.08, hair: 0.45 }, expr: "senyum" },
    ],
    glow: true, gate: 1,
  },
  // 3. Apri love-struck close-up
  {
    cam: { pos: [-1.1, 1.9, 4.3], look: [-2.15, 1.5, 0.3], fov: 32 },
    actors: [
      { who: "apri", pos: SEAT, pose: { ...sit, turn: 0.9, armR: { swing: 0.9, bend: 1.4 }, armL: { swing: 0.6, raise: 0.3, bend: 1.8 }, headTilt: 0.18, squash: -0.03 }, expr: "terpesona" },
    ],
    glow: true,
  },
  // 4. trip over the ember
  {
    cam: { pos: [0.5, 1.8, 8.8], look: [0.5, 1.25, 1.4], fov: 42 },
    actors: [
      { who: "apri", pos: [1.25, 0.75, 1.7], rot: [0, 0, 0.9], pose: { armL: { raise: 2.3, bend: 0.3 }, armR: { raise: 2.6, bend: 0.2 }, legL: 0.6, legR: -0.3, turn: 0.2 }, expr: "panik" },
      { who: "dina", pos: [2.3, 0, -0.9], pose: { turn: -0.6, armL: { swing: 0.7, raise: 0.2, bend: 1.9 }, armR: { swing: 0.7, raise: 0.2, bend: 1.9 } }, expr: "kaget" },
      { who: "endang", pos: [-1.4, 0, -1.3], pose: { turn: 0.5, armR: { swing: 0.2, raise: 1.2, bend: 0.4 } }, expr: "kaget" },
    ],
    splash: [0.7, 1.55, 1], emberTip: 1.25,
  },
  // 5. Dina offers a hand, Apri flat on his back in love
  {
    cam: { pos: [0.6, 5.0, 6.4], look: [0.6, 0.7, 0.3], fov: 40 },
    actors: [
      { who: "apri", pos: [-0.75, 0.42, 0.9], lie: -Math.PI / 2, pose: { armL: { raise: 1.4, bend: 0.4 }, armR: { raise: 1.0, bend: 0.6 } }, expr: "terpesona", talk: true },
      { who: "dina", pos: [1.95, 0, -0.6], pose: { turn: -0.55, leanFwd: 0.22, armR: { swing: 1.2, raise: 0.1, bend: 0.3 }, armL: { swing: 0.1, raise: 0.2, bend: 0.4 }, headNod: -0.2, headTilt: 0.12 }, expr: "senyum" },
    ],
    line: ["APRI", "Nggak apa-apa... kayaknya aku jatuh cinta."],
    splash: [0.3, 0.9, 1.6], drops: false, emberTip: 1.45,
  },
];

const SPEC = { apri: APRI, endang: BU_ENDANG, dina: DINA, isti: ISTI, adit: ADIT };

const Scene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const set = useMemo(() => buildKos(), []);
  const cast = useMemo(() => Object.fromEntries(Object.entries(SPEC).map(([k, s]) => [k, new Warga(s)])) as Record<Actor["who"], Warga>, []);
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
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: shot.glow ? 0.45 : 0.25, luminanceThreshold: shot.glow ? 0.85 : 0.95, mipmapBlur: true }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
  }), [shot.glow]);

  Object.values(cast).forEach((w) => { w.root.visible = false; });
  for (const a of shot.actors) {
    const w = cast[a.who];
    w.root.visible = true;
    w.setPose(a.pose);
    w.root.position.set(...a.pos);
    const r = a.rot ?? [0, 0, 0];
    w.root.rotation.x = r[0]; w.root.rotation.z = r[2];
    if (a.lie !== undefined) {
      // flat on the back, face up, head pointing along the floor at angle `lie`
      w.root.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a.lie).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2));
    }
    w.setFace(a.expr, !!a.talk, 0);
  }
  set.splash.visible = !!shot.splash;
  set.splash.children.forEach((c, i, all) => { c.visible = i === all.length - 1 || shot.drops !== false; });
  if (shot.splash) { set.splash.position.set(shot.splash[0], 0, shot.splash[1]); set.splash.scale.setScalar(shot.splash[2]); }
  set.ember.rotation.z = shot.emberTip ?? 0;
  set.ember.position.y = shot.emberTip ? 0.25 : 0;
  set.gateL.rotation.y = -(shot.gate ?? 0) * 1.2;
  set.gateR.rotation.y = (shot.gate ?? 0) * 1.2;

  return (
    <>
      <Cam {...shot.cam} />
      <hemisphereLight args={[shot.glow ? "#fff0f5" : "#fff6ea", "#c9b0d6", shot.glow ? 1.25 : 1.2]} />
      <primitive object={sun} />
      <directionalLight args={[shot.glow ? "#ffa8d6" : "#bcd4ff", shot.glow ? 1.5 : 1.0]} position={[-6, 5, -8]} />
      <primitive object={set.root} dispose={null} />
      {Object.values(cast).map((w) => <primitive key={w.spec.name} object={w.root} dispose={null} />)}
      <EffectComposer multisampling={4}>
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
      </EffectComposer>
    </>
  );
};

// four-point sparkle
const Spark: React.FC<{ x: number; y: number; s: number; o?: number }> = ({ x, y, s, o = 1 }) => (
  <svg style={{ position: "absolute", left: x - s, top: y - s, width: s * 2, height: s * 2, opacity: o, filter: "drop-shadow(0 0 12px #fff)" }} viewBox="-10 -10 20 20">
    <path d="M0,-10 Q1.2,-1.2 10,0 Q1.2,1.2 0,10 Q-1.2,1.2 -10,0 Q-1.2,-1.2 0,-10Z" fill="#fff" />
  </svg>
);

const SPARKS: [number, number, number][] = [[180, 520, 30], [880, 420, 44], [760, 820, 22], [140, 1100, 26], [960, 1180, 34], [520, 300, 18], [300, 760, 16], [640, 1340, 24], [90, 1480, 20], [990, 900, 16]];

export const KosBoard: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const shot = SHOTS[Math.min(f, SHOTS.length - 1)];
  return (
    <AbsoluteFill style={{ background: "#bfe3ff" }}>
      <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 34, near: 0.1, far: 200 }}
        onCreated={({ scene }) => { scene.background = new THREE.Color("#bfe3ff"); scene.fog = new THREE.Fog("#d9eeff", 22, 45); }}>
        <Scene shot={shot} />
      </ThreeCanvas>
      {shot.glow ? (
        <>
          <AbsoluteFill style={{ background: "radial-gradient(ellipse at 60% 45%, rgba(255,255,255,0) 45%, rgba(255,150,200,0.32) 100%)" }} />
          {SPARKS.map(([x, y, s], i) => <Spark key={i} x={x} y={y} s={s} o={0.65 + (i % 3) * 0.12} />)}
        </>
      ) : null}
      <div style={{ position: "absolute", top: 70, left: 50, fontFamily, fontWeight: 700, fontSize: 38, color: "#fff", background: "rgba(47,122,100,0.92)", padding: "10px 24px", borderRadius: 18 }}>
        Kos Bu Endang · Bagian 1
      </div>
      {shot.line ? (
        <div style={{ position: "absolute", bottom: 330, left: 60, right: 60, textAlign: "center", fontFamily }}>
          <div style={{ display: "inline-block", fontWeight: 700, fontSize: 34, color: "#3a2333", background: "#ffd85c", padding: "4px 18px", borderRadius: 12, marginBottom: 12 }}>{shot.line[0]}</div>
          <div style={{ fontWeight: 700, fontSize: 62, lineHeight: 1.15, color: "#fff", WebkitTextStroke: "10px #3a2333", paintOrder: "stroke fill" }}>{shot.line[1]}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
