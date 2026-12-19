// Character sheets for the apparition candidates (penampakan.ts), for the user to choose from:
//   PenampakanSheet  mode "badan": the three candidates full length · mode "wajah": 3 candidates x 3 faces, close
//   PenampakanLive   how one of them looks standing behind Isti on her night live (portrait, as in S2 Ep 3)
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { ISTI } from "./cast";
import { Warga, idlePose } from "./rig";
import { Cam, Post } from "./Sheets";
import { Penampakan, Raut, VARIAN, Varian } from "./penampakan";

const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });
const NAMA: Record<Varian, [string, string]> = {
  putih: ["A · Sosok Putih", "gaun panjang, rambut menutup separuh wajah"],
  emak: ["B · Emak", "nenek berkebaya dari foto di kamar Bu Endang"],
  bayangan: ["C · Bayangan", "hanya bentuk hitam dan dua mata"],
};
const RAUT: Raut[] = ["kosong", "senyum", "jerit"];
const BG = "#080a14";

const Gelap: React.FC<{ kuat?: number; lantai?: boolean }> = ({ kuat = 1, lantai = true }) => (
  <>
    <hemisphereLight args={["#aab2e0", "#10121c", 0.8 * kuat]} />
    <directionalLight args={["#e6e8ff", 1.2 * kuat]} position={[-5, 7, 9]} />
    <directionalLight args={["#7f95ff", 1.3 * kuat]} position={[6, 5, -8]} />
    {lantai ? (
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[30, 48]} />
        <meshToonMaterial color="#1a2038" />
      </mesh>
    ) : null}
  </>
);

const SheetScene: React.FC<{ mode: "badan" | "wajah" }> = ({ mode }) => {
  const f = useCurrentFrame();
  const t = f / 30;
  const list = useMemo(() => {
    const out: { p: Penampakan; x: number; y: number; raut: Raut }[] = [];
    VARIAN.forEach((v, i) => {
      if (mode === "badan") out.push({ p: new Penampakan(v), x: (i - 1) * 2.7, y: 0, raut: v === "emak" ? "senyum" : "kosong" });
      else RAUT.forEach((r, j) => { const p = new Penampakan(v); p.hanyaKepala(); out.push({ p, x: (i - 1) * 2.5, y: (1 - j) * 1.5 - 1.75, raut: r }); });
    });
    return out;
  }, [mode]);
  list.forEach(({ p, x, y, raut }, i) => { p.root.position.set(x, y, 0); p.setRaut(raut); p.setPose(t + i * 0.7, { melayang: mode === "badan" ? 0.24 : 0 }); });
  return (
    <>
      {mode === "badan" ? <Cam pos={[0, 1.75, 10.6]} look={[0, 1.55, 0]} fov={30} /> : <Cam pos={[0, 0.1, 10.4]} look={[0, 0.1, 0]} fov={30} />}
      <Gelap kuat={mode === "badan" ? 1 : 1.15} lantai={mode === "badan"} />
      {list.map(({ p }, i) => <primitive key={i} object={p.root} dispose={null} />)}
      <Post />
    </>
  );
};

export const PenampakanSheet: React.FC<{ mode?: "badan" | "wajah" }> = ({ mode = "badan" }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: BG }}>
      <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 30, near: 0.1, far: 200 }}
        onCreated={({ scene }) => { scene.background = new THREE.Color(BG); scene.fog = new THREE.Fog(BG, 16, 36); }}>
        <SheetScene mode={mode} />
      </ThreeCanvas>
      <div style={{ position: "absolute", top: 26, left: 50, fontFamily, fontWeight: 700, fontSize: 44, color: "#e8ecff" }}>
        Penampakan: tiga rancangan {mode === "wajah" ? "· wajah kosong, senyum, jerit" : ""}
      </div>
      {VARIAN.map((v, i) => (
        <div key={v} style={{ position: "absolute", left: (i + 0.5) * (width / 3) - 300, top: height - 104, width: 600, textAlign: "center", fontFamily }}>
          <div style={{ fontWeight: 700, fontSize: 38, color: "#ffe08a" }}>{NAMA[v][0]}</div>
          <div style={{ fontWeight: 600, fontSize: 22, color: "#aab4e0", marginTop: 2 }}>{NAMA[v][1]}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

// ---------- behind Isti, on her live ----------
const LiveScene: React.FC<{ varian: Varian; raut: Raut }> = ({ varian, raut }) => {
  const f = useCurrentFrame();
  const t = f / 30;
  const isti = useMemo(() => new Warga(ISTI), []);
  const hantu = useMemo(() => new Penampakan(varian), [varian]);
  isti.root.position.set(0.45, 0, -0.9);
  isti.setPose({ ...idlePose(t, 1), turn: 0 });
  isti.setFace("senyum", false, 0);
  // close behind her left shoulder, a head taller, looking at the lens over her
  hantu.root.position.set(-0.62, 0, -2.45);
  hantu.setRaut(raut);
  hantu.setPose(t, { miring: 0.1, melayang: 0.3 });
  return (
    <>
      <Cam pos={[0.1, 1.62, 3.3]} look={[0.1, 1.5, -3]} fov={40} />
      <hemisphereLight args={["#b8a6d0", "#120c1a", 0.3]} />
      <directionalLight args={["#fff0dc", 0.42]} position={[0.2, 2.4, 9]} />
      <directionalLight args={["#7f95ff", 0.75]} position={[-7, 6, -8]} />
      {/* her ring light: reaches her, barely reaches the wall */}
      <pointLight args={["#fff0dc", 6.8, 9, 2]} position={[0.45, 1.6, 1.25]} />
      <mesh position={[0, 1.6, -3.4]} receiveShadow><planeGeometry args={[9, 5]} /><meshToonMaterial color="#6a5560" /></mesh>
      <mesh rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[12, 40]} /><meshToonMaterial color="#3a2c30" /></mesh>
      <primitive object={isti.root} dispose={null} />
      <primitive object={hantu.root} dispose={null} />
      <Post />
    </>
  );
};

export const PenampakanLive: React.FC<{ varian?: Varian; raut?: Raut }> = ({ varian = "putih", raut = "kosong" }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#0b0813" }}>
      <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 40, near: 0.1, far: 200 }}
        onCreated={({ scene }) => { scene.background = new THREE.Color("#0b0813"); scene.fog = new THREE.Fog("#0b0813", 9, 26); }}>
        <LiveScene varian={varian} raut={raut} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 60% at 50% 48%, rgba(6,3,14,0) 55%, rgba(6,3,14,0.7) 100%)" }} />
      <div style={{ position: "absolute", top: 40, left: 0, right: 0, textAlign: "center", fontFamily, fontWeight: 700, fontSize: 44, color: "#ffe08a" }}>{NAMA[varian][0]}</div>
    </AbsoluteFill>
  );
};
