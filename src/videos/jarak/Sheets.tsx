// Character design sheets for "Jarak Satu Meter" (anime cel-shaded 3D).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { loadFont } from "@remotion/google-fonts/Quicksand";
import { AnimeChar, ARGA, LARAS, APose, AnimeSpec } from "./model";
import { AEXPRS, AExpr } from "./face";

const { fontFamily } = loadFont("normal", { weights: ["500", "700"], subsets: ["latin"] });

export const Lights: React.FC<{ warm?: string; rim?: string; floor?: string | null; sun?: [number, number, number] }> = ({ warm = "#fff1de", rim = "#a9c8ff", floor = "#efe4f2", sun = [4, 9, 8] }) => {
  const key = useMemo(() => {
    const l = new THREE.DirectionalLight(warm, 2.4);
    l.position.set(...sun);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera as THREE.OrthographicCamera;
    c.left = -8; c.right = 8; c.top = 9; c.bottom = -2; c.near = 0.5; c.far = 40;
    l.shadow.bias = -0.0005; l.shadow.normalBias = 0.03; l.shadow.radius = 5;
    return l;
  }, [warm, sun]);
  return (
    <>
      <hemisphereLight args={["#fff8f0", "#d8c4e0", 1.35]} />
      <primitive object={key} />
      <directionalLight args={[rim, 1.6]} position={[-5, 6, -7]} />
      {floor ? (
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <circleGeometry args={[40, 64]} />
          <meshToonMaterial color={floor} />
        </mesh>
      ) : null}
    </>
  );
};

export const Post: React.FC = () => {
  const fx = useMemo(() => ({
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.3, luminanceThreshold: 0.92, mipmapBlur: true }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
  }), []);
  return (
    <EffectComposer multisampling={4}>
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
    </EffectComposer>
  );
};

type CamDef = { pos: [number, number, number]; look: [number, number, number]; fov: number };
export const Cam: React.FC<CamDef> = ({ pos, look, fov }) => {
  const { camera } = useThree();
  const c = camera as THREE.PerspectiveCamera;
  c.position.set(...pos); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(...look);
  return null;
};

export const Canvas3D: React.FC<{ bg: string; children: React.ReactNode; fog?: [number, number] }> = ({ bg, children, fog = [30, 60] }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 30, near: 0.1, far: 300 }}
      onCreated={({ scene }) => { scene.background = new THREE.Color(bg); scene.fog = new THREE.Fog(bg, fog[0], fog[1]); }}>
      {children}
    </ThreeCanvas>
  );
};

const toScreen = (p: THREE.Vector3, cam: CamDef, w: number, h: number) => {
  const c = new THREE.PerspectiveCamera(cam.fov, w / h, 0.1, 300);
  c.position.set(...cam.pos); c.lookAt(...cam.look); c.updateMatrixWorld(); c.updateProjectionMatrix();
  const v = p.clone().project(c);
  return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
};

const idle = (t: number, seed: number): APose => ({
  breathe: Math.sin(t * 2 + seed),
  headTilt: Math.sin(t * 0.8 + seed) * 0.03,
  armL: { raise: 0.12, bend: 0.3, swing: 0.05 }, armR: { raise: 0.12, bend: 0.3, swing: 0.05 },
});

// ---------- 1. design lineup ----------
type Fig = { spec: AnimeSpec; x: number; turn: number; expr: AExpr; pose?: APose };
const FIGS: Fig[] = [
  { spec: LARAS, x: -6.0, turn: 0, expr: "senyum" },
  { spec: LARAS, x: -3.4, turn: -0.6, expr: "netral", pose: { headTurn: 0.25, headTilt: 0.06 } },
  { spec: LARAS, x: -1.25, turn: Math.PI, expr: "netral" },
  { spec: ARGA, x: 1.35, turn: Math.PI, expr: "netral" },
  { spec: ARGA, x: 3.5, turn: 0.6, expr: "netral", pose: { headTurn: -0.2, armL: { swing: 0.15, raise: 0.05, bend: 0.4 } } },
  { spec: ARGA, x: 6.1, turn: 0, expr: "senyum" },
];
const DCAM: CamDef = { pos: [0, 3.6, 25], look: [0, 3.15, 0], fov: 25 };

const DesignScene: React.FC = () => {
  const f = useCurrentFrame();
  const chars = useMemo(() => FIGS.map((g) => { const c = new AnimeChar(g.spec); c.root.position.x = g.x; return c; }), []);
  chars.forEach((c, i) => {
    const g = FIGS[i];
    c.setPose({ ...idle(f / 30, i), ...g.pose, turn: g.turn });
    c.setFace(g.expr);
  });
  return (<><Cam {...DCAM} /><Lights />{chars.map((c, i) => <primitive key={i} object={c.root} dispose={null} />)}<Post /></>);
};

const Tag: React.FC<{ x: number; y: number; title: string; lines: string[]; color: string }> = ({ x, y, title, lines, color }) => (
  <div style={{ position: "absolute", left: x - 260, top: y, width: 520, textAlign: "center", fontFamily }}>
    <div style={{ fontWeight: 700, fontSize: 46, color }}>{title}</div>
    {lines.map((l) => <div key={l} style={{ fontWeight: 500, fontSize: 22, color: "#5d5068", marginTop: 4 }}>{l}</div>)}
  </div>
);

export const JarakDesign: React.FC = () => {
  const { width, height } = useVideoConfig();
  const lp = toScreen(new THREE.Vector3(-3.6, -0.2, 0), DCAM, width, height);
  const ap = toScreen(new THREE.Vector3(3.7, -0.2, 0), DCAM, width, height);
  return (
    <AbsoluteFill style={{ background: "#f6eef8" }}>
      <Canvas3D bg="#f6eef8"><DesignScene /></Canvas3D>
      <div style={{ position: "absolute", top: 34, width: "100%", textAlign: "center", fontFamily, fontWeight: 700, fontSize: 58, color: "#3b2c4a", letterSpacing: 1 }}>Jarak Satu Meter</div>
      <div style={{ position: "absolute", top: 106, width: "100%", textAlign: "center", fontFamily, fontWeight: 500, fontSize: 26, color: "#8a7896" }}>desain karakter: depan, 3/4, belakang</div>
      <Tag x={lp.x} y={lp.y} title="Laras, 23" color="#3f8d88" lines={["perawat shift malam", "jepit bunga kuning, cardigan krem", "pulang subuh, kalem tapi jahil"]} />
      <Tag x={ap.x} y={ap.y} title="Arga, 24" color="#2f5d50" lines={["ilustrator lepas, begadang tiap malam", "pensil di telinga, tahi lalat di bawah mata", "kelihatan cool, aslinya canggung"]} />
    </AbsoluteFill>
  );
};

// ---------- 2. bust expression sheet ----------
const bustPos = (i: number): [number, number] => [((i % 4) - 1.5) * 2.45, i < 4 ? 1.95 : -1.95];
const BCAM: CamDef = { pos: [0, 5.55, 16.5], look: [0, 5.45, 0], fov: 24 };

const BustScene: React.FC<{ who: number }> = ({ who }) => {
  const f = useCurrentFrame();
  const spec = who === 0 ? LARAS : ARGA;
  const chars = useMemo(() => AEXPRS.map((_, i) => { const c = new AnimeChar(spec); const [x, y] = bustPos(i); c.root.position.set(x, y, 0); c.bustOnly(); return c; }), [spec]);
  chars.forEach((c, i) => {
    const e = AEXPRS[i];
    const tilt: Record<AExpr, number> = { netral: 0, senyum: 0.06, ketawa: 0.1, malu: -0.12, kaget: 0.02, ngambek: 0.1, sedih: -0.06, terpesona: 0.08 };
    c.setPose({ ...idle(f / 30, i), turn: -0.22, headTilt: tilt[e], headNod: e === "malu" || e === "sedih" ? 0.14 : e === "ngambek" ? -0.06 : 0, headTurn: e === "ngambek" ? 0.35 : e === "malu" ? -0.25 : 0 });
    c.setFace(e);
  });
  return (<><Cam {...BCAM} /><Lights floor={null} />{chars.map((c, i) => <primitive key={i} object={c.root} dispose={null} />)}<Post /></>);
};

export const JarakFaces: React.FC<{ who?: number }> = ({ who = 0 }) => {
  const { width, height } = useVideoConfig();
  const bg = who === 0 ? "#e9f5f3" : "#edf0f6";
  return (
    <AbsoluteFill style={{ background: bg }}>
      <Canvas3D bg={bg}><BustScene who={who} /></Canvas3D>
      <div style={{ position: "absolute", top: 26, left: 44, fontFamily, fontWeight: 700, fontSize: 44, color: "#33303f" }}>{who === 0 ? "Laras" : "Arga"}: ekspresi</div>
      {AEXPRS.map((e, i) => {
        const [x, y] = bustPos(i);
        const p = toScreen(new THREE.Vector3(x, y + 4.62, 0.6), BCAM, width, height);
        return <div key={e} style={{ position: "absolute", left: p.x - 120, top: p.y, width: 240, textAlign: "center", fontFamily, fontWeight: 700, fontSize: 28, color: "#4a4058", background: "rgba(255,255,255,0.75)", borderRadius: 20, padding: "2px 0" }}>{e}</div>;
      })}
    </AbsoluteFill>
  );
};
