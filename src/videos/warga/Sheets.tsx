// Preview compositions for the "Warga Bantal" cast: lineup, expression sheet, turnaround, short demo.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { CAST, APRI } from "./cast";
import { EXPRS, EXPRS_LUCU, EXPRS_TAKUT, Expr } from "./face";
import { Warga, blinkAt, idlePose, walkPose, Pose } from "./rig";

const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });

// ---------- shared studio ----------
export const Studio: React.FC<{ floor?: string | null; sunFrom?: [number, number, number] }> = ({ floor = "#f4d9b8", sunFrom = [5, 9, 7] }) => {
  const sun = useMemo(() => {
    const l = new THREE.DirectionalLight("#fff0d8", 2.3);
    l.position.set(...sunFrom);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera as THREE.OrthographicCamera;
    c.left = -9; c.right = 9; c.top = 9; c.bottom = -4; c.near = 0.5; c.far = 40;
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.02;
    l.shadow.radius = 4;
    return l;
  }, [sunFrom]);
  return (
    <>
      <hemisphereLight args={["#fff6ea", "#c9b0d6", 1.25]} />
      <primitive object={sun} />
      <directionalLight args={["#bcd4ff", 1.1]} position={[-6, 5, -8]} />
      {floor ? (
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <circleGeometry args={[30, 64]} />
          <meshToonMaterial color={floor} />
        </mesh>
      ) : null}
    </>
  );
};

export const Post: React.FC = () => {
  const fx = useMemo(() => ({
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.25, luminanceThreshold: 0.95, mipmapBlur: true }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
  }), []);
  return (
    <EffectComposer multisampling={4}>
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
    </EffectComposer>
  );
};

export const Cam: React.FC<{ pos: [number, number, number]; look: [number, number, number]; fov: number }> = ({ pos, look, fov }) => {
  const { camera } = useThree();
  const c = camera as THREE.PerspectiveCamera;
  c.position.set(...pos);
  c.fov = fov;
  c.updateProjectionMatrix();
  c.lookAt(...look);
  return null;
};

const Canvas: React.FC<{ bg: string; children: React.ReactNode }> = ({ bg, children }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 30, near: 0.1, far: 200 }}
      onCreated={({ scene }) => { scene.background = new THREE.Color(bg); scene.fog = new THREE.Fog(bg, 16, 34); }}>
      {children}
    </ThreeCanvas>
  );
};

// project a world point to screen pixels for DOM labels
const toScreen = (p: THREE.Vector3, pos: [number, number, number], look: [number, number, number], fov: number, w: number, h: number) => {
  const c = new THREE.PerspectiveCamera(fov, w / h, 0.1, 200);
  c.position.set(...pos); c.lookAt(...look); c.updateMatrixWorld(); c.updateProjectionMatrix();
  const v = p.clone().project(c);
  return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
};

const Label: React.FC<{ x: number; y: number; title: string; sub?: string; size?: number }> = ({ x, y, title, sub, size = 40 }) => (
  <div style={{ position: "absolute", left: x - 200, top: y, width: 400, textAlign: "center", fontFamily }}>
    <div style={{ fontWeight: 700, fontSize: size, color: "#3a2333" }}>{title}</div>
    {sub ? <div style={{ fontWeight: 600, fontSize: size * 0.52, color: "#7a5b6b", marginTop: 2 }}>{sub}</div> : null}
  </div>
);

// ---------- 1. lineup ----------
const ROLES: Record<string, { expr: Expr; sub: string }> = {
  Apri: { expr: "senyum", sub: "mahasiswa rantau, bokek" },
  Isti: { expr: "licik", sub: "bos jualan online" },
  "Pak Hendar": { expr: "netral", sub: "Pak RT, kumis wibawa" },
  "Bu Endang": { expr: "kesal", sub: "ibu kos galak-baik" },
  Adit: { expr: "ketawa", sub: "bocil gang" },
};
const LINE_X = [-4.6, -2.3, 0, 2.3, 4.4];
const LCAM = { pos: [0, 2.2, 15] as [number, number, number], look: [0, 1.25, 0] as [number, number, number], fov: 28 };

const LineupScene: React.FC = () => {
  const f = useCurrentFrame();
  const ws = useMemo(() => CAST.map((s, i) => { const w = new Warga(s); w.root.position.x = LINE_X[i]; w.root.rotation.y = -LINE_X[i] * 0.05; return w; }), []);
  ws.forEach((w, i) => {
    const pose: Pose = { ...idlePose(f / 30, i * 1.7), turn: -LINE_X[i] * 0.06 };
    const s = w.spec.name;
    if (s === "Apri") pose.armR = { swing: 0.5, raise: 0.1, bend: 1.2 };
    if (s === "Isti") pose.armR = { swing: 0.55, raise: 0.0, bend: 1.4 };
    if (s === "Pak Hendar") pose.armR = { swing: 0.35, raise: 0.05, bend: 1.3 };
    if (s === "Bu Endang") { pose.armR = { swing: 0.2, raise: 1.9, bend: 0.6 }; pose.armL = { swing: 0.3, raise: 0.5, bend: 1.6 }; }
    if (s === "Adit") { pose.armR = { swing: 0.3, raise: 2.4, bend: 0.2 }; pose.bob = 0.03; }
    w.setPose(pose);
    w.setFace(ROLES[s].expr, false, blinkAt(f, i));
  });
  return (
    <>
      <Cam {...LCAM} />
      <Studio />
      {ws.map((w) => <primitive key={w.spec.name} object={w.root} dispose={null} />)}
      <Post />
    </>
  );
};

export const WargaLineup: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#ffe9d2" }}>
      <Canvas bg="#ffe9d2"><LineupScene /></Canvas>
      <div style={{ position: "absolute", top: 46, width: "100%", textAlign: "center", fontFamily, fontWeight: 700, fontSize: 64, color: "#3a2333" }}>Warga Bantal</div>
      <div style={{ position: "absolute", top: 126, width: "100%", textAlign: "center", fontFamily, fontWeight: 600, fontSize: 28, color: "#8a6a7a" }}>satu kos, satu gang, banyak drama</div>
      {CAST.map((s, i) => {
        const p = toScreen(new THREE.Vector3(LINE_X[i], -0.15, 0), LCAM.pos, LCAM.look, LCAM.fov, width, height);
        return <Label key={s.name} x={p.x} y={p.y} title={s.name} sub={ROLES[s.name].sub} size={38} />;
      })}
    </AbsoluteFill>
  );
};

// ---------- 2. expression sheet (heads) ----------
const FCAM = { pos: [0, 2.35, 13.5] as [number, number, number], look: [0, 1.75, 0] as [number, number, number], fov: 30 };
const gridPos = (i: number): [number, number] => [((i % 5) - 2) * 2.05, i < 5 ? 1.55 : -1.25];

const FacesScene: React.FC<{ who: number; list: Expr[] }> = ({ who, list }) => {
  const f = useCurrentFrame();
  const ws = useMemo(() => list.map((_, i) => { const w = new Warga(CAST[who]); const [x, y] = gridPos(i); w.root.position.set(x, y, 0); return w; }), [who]);
  ws.forEach((w, i) => {
    w.setPose({ ...idlePose(f / 30, i), headTilt: [0, 0.06, 0.1, -0.05, 0.1, -0.06, 0.12, -0.1, 0.05, 0.08][i], headNod: list[i] === "sedih" || list[i] === "nangis" ? 0.12 : 0 });
    w.setFace(list[i]);
  });
  return (
    <>
      <Cam {...FCAM} />
      <Studio floor={null} />
      {ws.map((w, i) => <primitive key={i} object={w.root} dispose={null} />)}
      <Post />
    </>
  );
};

/** `lucu`: the ten loud expressions (EXPRS_LUCU) instead of the ten everyday ones.
 *  `takut`: the four fear faces (EXPRS_TAKUT) next to the loud ones they replace in a scary scene */
export const WargaFaces: React.FC<{ who?: number; lucu?: boolean; takut?: boolean }> = ({ who = 0, lucu = false, takut = false }) => {
  const { width, height } = useVideoConfig();
  const list: Expr[] = takut ? [...EXPRS_TAKUT, "kaget", "panik", "melotot", "kosong", "mewek", "netral"] : lucu ? EXPRS_LUCU : EXPRS;
  return (
    <AbsoluteFill style={{ background: "#e7f0ff" }}>
      <Canvas bg="#e7f0ff"><FacesScene who={who} list={list} /></Canvas>
      <div style={{ position: "absolute", top: 30, left: 50, fontFamily, fontWeight: 700, fontSize: 46, color: "#2d2a4a" }}>{CAST[who].name}: {takut ? "4 ekspresi takut (baris atas kiri) dan pembandingnya" : lucu ? "10 ekspresi lucu" : "10 ekspresi"}</div>
      {list.map((e, i) => {
        const [x, y] = gridPos(i);
        const p = toScreen(new THREE.Vector3(x, y - 0.05, 0.3), FCAM.pos, FCAM.look, FCAM.fov, width, height);
        return <Label key={e} x={p.x} y={p.y} title={e} size={30} />;
      })}
    </AbsoluteFill>
  );
};

// ---------- 3. turnaround ----------
const TCAM = { pos: [0, 2.0, 13] as [number, number, number], look: [0, 1.2, 0] as [number, number, number], fov: 28 };
const TURN = [0, -Math.PI / 4, -Math.PI / 2, -Math.PI * 0.8, Math.PI];
const TurnScene: React.FC<{ who: number }> = ({ who }) => {
  const f = useCurrentFrame();
  const ws = useMemo(() => TURN.map((_, i) => { const w = new Warga(CAST[who]); w.root.position.x = (i - 2) * 2.3; return w; }), [who]);
  ws.forEach((w, i) => { w.setPose({ ...idlePose(f / 30, i), turn: TURN[i] }); w.setFace("netral"); });
  return (<><Cam {...TCAM} /><Studio floor="#d9ecd9" />{ws.map((w, i) => <primitive key={i} object={w.root} dispose={null} />)}<Post /></>);
};
export const WargaTurn: React.FC<{ who?: number }> = ({ who = 0 }) => (
  <AbsoluteFill style={{ background: "#eef8ee" }}>
    <Canvas bg="#eef8ee"><TurnScene who={who} /></Canvas>
    <div style={{ position: "absolute", top: 30, left: 50, fontFamily, fontWeight: 700, fontSize: 46, color: "#24402a" }}>{CAST[who].name}: depan, 3/4, samping, belakang</div>
  </AbsoluteFill>
);

// ---------- 4. vertical demo (walk-in, wave, react) ----------
export const DEMO_FRAMES = 210;
const DemoScene: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const apri = useMemo(() => new Warga(APRI), []);
  const adit = useMemo(() => new Warga(CAST[4]), []);
  const endang = useMemo(() => new Warga(CAST[3]), []);
  // Apri walks in from the left (0-2.2s), waves (2.2-3.6s), Bu Endang appears angry, Apri panics
  const walkT = Math.min(t / 2.2, 1);
  const ux = THREE.MathUtils.lerp(-3.2, -0.5, 1 - Math.pow(1 - walkT, 2));
  apri.root.position.set(ux, 0, 0.6);
  let up: Pose;
  let ue: Expr = "senyum";
  let talk = false;
  if (t < 2.2) { up = { ...walkPose(t * 1.6), turn: Math.PI / 2 * (1 - Math.min(1, Math.max(0, (t - 1.8) / 0.4))) * 0.9 }; }
  else if (t < 3.8) { const w = Math.sin((t - 2.2) * 12); up = { ...idlePose(t), armR: { swing: 0.2, raise: 2.5 + w * 0.25, bend: 0.5 }, headTilt: 0.08 }; ue = "ketawa"; talk = Math.floor(f / 4) % 2 === 0; }
  else if (t < 4.4) { up = { ...idlePose(t), headTurn: 0.6, squash: 0.06 }; ue = "kaget"; }
  else { const sh = Math.sin(t * 40) * 0.03; up = { ...idlePose(t), headTurn: 0.5, lean: sh, armL: { swing: 0.6, raise: 0.4, bend: 1.9 }, armR: { swing: 0.6, raise: 0.4, bend: 1.9 } }; ue = "panik"; }
  apri.setPose(up);
  apri.setFace(ue, talk, blinkAt(f));
  // Adit hops in the back
  adit.root.position.set(1.6, 0, -1.4);
  const hop = Math.abs(Math.sin(t * 5));
  adit.setPose({ bob: hop * 0.25, squash: hop < 0.2 ? 0.08 : -0.03, armR: { raise: 2.5, bend: 0.2 }, armL: { raise: 0.9 }, turn: -0.4 });
  adit.setFace("ketawa", false, blinkAt(f, 2));
  // Bu Endang slides in from right at 3.8s
  const dIn = Math.min(1, Math.max(0, (t - 3.6) / 0.5));
  endang.root.position.set(THREE.MathUtils.lerp(4.5, 1.05, 1 - Math.pow(1 - dIn, 3)), 0, 0.9);
  endang.setPose({ ...idlePose(t, 3), turn: -0.7, armR: { swing: 0.2, raise: 1.9 + Math.sin(t * 10) * 0.15, bend: 0.6 }, armL: { swing: 0.3, raise: 0.5, bend: 1.6 } });
  endang.setFace(t > 3.8 ? "kesal" : "netral", t > 4.4 && Math.floor(f / 4) % 2 === 0, blinkAt(f, 4));
  const push = Math.min(1, t / 7);
  return (
    <>
      <Cam pos={[0.3, 2.1, 11 - push * 1.5]} look={[0.2, 1.3, 0]} fov={34} />
      <Studio floor="#f6cfa8" sunFrom={[4, 9, 6]} />
      <primitive object={apri.root} dispose={null} />
      <primitive object={adit.root} dispose={null} />
      <primitive object={endang.root} dispose={null} />
      <Post />
    </>
  );
};
export const WargaDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "#ffdcb8" }}>
    <Canvas bg="#ffdcb8"><DemoScene /></Canvas>
  </AbsoluteFill>
);
