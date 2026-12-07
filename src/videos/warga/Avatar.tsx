// Profile picture (avatar) for the channel's social accounts. Square 1080x1080, no text
// (it is shown as a small circle), subject kept inside the centre ~75% so the circle crop is safe.
// Variants: "apri" (mascot solo), "endang" (series icon solo), "trio" (Apri + Bu Endang + Adit).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { APRI, BU_ENDANG, ADIT } from "./cast";
import { Warga, idlePose } from "./rig";
import { Studio, Post, Cam } from "./Sheets";

export type AvatarVariant = "apri" | "endang" | "trio" | "ikonApri" | "ikonEndang" | "ikonApriV2";

const BG: Record<AvatarVariant, string> = {
  ikonApriV2: "#2a7fc4",
  ikonApri: "#5fb8e8",
  ikonEndang: "#ffcf5c",
  apri: "#5fb8e8",   // sky blue against the orange hoodie
  endang: "#ffcf5c", // warm yellow against the purple daster
  trio: "#ff9f8a",   // coral
};

// unlit backdrop plane: radial sky-blue gradient + soft sunburst + halo behind the head
const Backdrop: React.FC<{ y: number }> = ({ y }) => {
  const tex = useMemo(() => {
    const S = 1024, c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d")!;
    const cx = S / 2, cy = S / 2;
    const rg = g.createRadialGradient(cx, cy, 40, cx, cy, S * 0.72);
    rg.addColorStop(0, "#86cdf2");
    rg.addColorStop(0.55, "#46a6dc");
    rg.addColorStop(1, "#2a7fc4");
    g.fillStyle = rg; g.fillRect(0, 0, S, S);
    const N = 18;
    g.fillStyle = "rgba(255,255,255,0.09)";
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = a0 + Math.PI / N;
      g.beginPath(); g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a0) * S, cy + Math.sin(a0) * S);
      g.lineTo(cx + Math.cos(a1) * S, cy + Math.sin(a1) * S);
      g.closePath(); g.fill();
    }
    const halo = g.createRadialGradient(cx, cy, 0, cx, cy, S * 0.34);
    halo.addColorStop(0, "rgba(255,250,230,0.32)");
    halo.addColorStop(1, "rgba(255,250,230,0)");
    g.fillStyle = halo; g.fillRect(0, 0, S, S);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return (
    <mesh position={[0, y, -3]}>
      <planeGeometry args={[5.2, 5.2]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
};

const Scene: React.FC<{ v: AvatarVariant }> = ({ v }) => {
  const apri = useMemo(() => new Warga(APRI), []);
  const endang = useMemo(() => new Warga(BU_ENDANG), []);
  const adit = useMemo(() => new Warga(ADIT), []);
  const iconW = useMemo(() => [new Warga({ ...APRI, prop: null }), new Warga({ ...BU_ENDANG, prop: null })], []);
  const base = idlePose(0.4, 1);
  apri.setTea(0.85);

  // polished icon: sunburst backdrop + small wave (extra lights wash out the toon ramp, so none)
  if (v === "ikonApriV2") {
    const w = iconW[0];
    w.root.position.set(0, 0, 0);
    w.setPose({ ...base, turn: -0.14, headTurn: 0.06, headNod: 0.03, headTilt: 0.11, lean: -0.02,
      armL: { swing: 0.35, raise: 2.05, bend: 1.0 }, armR: { swing: 0.05, raise: 0.12, bend: 0.25 } });
    w.setFace("ketawa", false, false);
    const lookY = 1.9;
    return (
      <>
        <Cam pos={[0.05, lookY + 0.05, 4.4]} look={[0, lookY, 0]} fov={30} />
        <Studio floor={null} sunFrom={[2.8, 7, 8.5]} />
        <Backdrop y={lookY + 0.15} />
        <primitive object={w.root} dispose={null} />
        <Post />
      </>
    );
  }

  // icon variants: head-only, front-facing, centred and filling the circle
  if (v === "ikonApri" || v === "ikonEndang") {
    const w = iconW[v === "ikonApri" ? 0 : 1];
    w.root.position.set(0, 0, 0);
    w.setPose({ ...base, turn: 0, headTurn: 0, headNod: 0.04, headTilt: v === "ikonApri" ? 0.07 : -0.06, armL: { swing: 0, raise: 0.1, bend: 0.2 }, armR: { swing: 0, raise: 0.1, bend: 0.2 } });
    w.setFace(v === "ikonApri" ? "ketawa" : "kesal", false, false);
    const topY = v === "ikonApri" ? 1.86 : 1.8;
    return (
      <>
        <Cam pos={[0, topY + 0.06, 4.3]} look={[0, topY, 0]} fov={30} />
        <Studio floor={null} sunFrom={[2.5, 7, 9]} />
        <primitive object={w.root} dispose={null} />
        <Post />
      </>
    );
  }

  if (v === "apri") {
    apri.root.position.set(0, 0, 0);
    apri.setPose({ ...base, turn: -0.18, headTilt: 0.1, headTurn: 0.05, armR: { swing: 0.55, raise: 0.15, bend: 1.25 }, armL: { swing: 0.1, raise: 0.25, bend: 0.4 } });
    apri.setFace("ketawa", false, false);
    return (
      <>
        <Cam pos={[0.15, 2.0, 4.6]} look={[0.05, 1.72, 0]} fov={30} />
        <Studio floor={null} sunFrom={[4, 8, 8]} />
        <primitive object={apri.root} dispose={null} />
        <Post />
      </>
    );
  }

  if (v === "endang") {
    endang.root.position.set(0, 0, 0);
    endang.setPose({ ...base, turn: 0.15, headTilt: -0.08, headNod: -0.04, armR: { swing: 0.2, raise: 1.95, bend: 0.7 }, armL: { swing: 0.35, raise: 0.5, bend: 1.7 } });
    endang.setFace("kesal", false, false);
    return (
      <>
        <Cam pos={[-0.1, 2.0, 4.9]} look={[0.05, 1.75, 0]} fov={30} />
        <Studio floor={null} sunFrom={[4, 8, 8]} />
        <primitive object={endang.root} dispose={null} />
        <Post />
      </>
    );
  }

  // trio: Apri front-centre, Bu Endang behind-left glaring, Adit right laughing
  apri.root.position.set(0.1, 0, 0.4);
  apri.setPose({ ...base, turn: -0.1, headTilt: 0.06, armR: { swing: 0.55, raise: 0.15, bend: 1.25 } });
  apri.setFace("ketawa", false, false);
  endang.root.position.set(-1.4, 0, -0.35);
  endang.setPose({ ...idlePose(0.4, 3), turn: 0.35, headTurn: 0.1, armR: { swing: 0.2, raise: 1.9, bend: 0.6 }, armL: { swing: 0.3, raise: 0.5, bend: 1.6 } });
  endang.setFace("kesal", false, false);
  adit.root.position.set(1.3, 0.15, 0.3);
  adit.setPose({ ...idlePose(0.4, 4), turn: -0.45, bob: 0.08, armR: { raise: 2.4, bend: 0.2 }, armL: { raise: 0.8 } });
  adit.setFace("ketawa", false, false);
  return (
    <>
      <Cam pos={[0, 2.0, 8.0]} look={[0, 1.45, 0]} fov={30} />
      <Studio floor={null} sunFrom={[0.5, 9, 9]} />
      <primitive object={endang.root} dispose={null} />
      <primitive object={apri.root} dispose={null} />
      <primitive object={adit.root} dispose={null} />
      <Post />
    </>
  );
};

export const WargaAvatar: React.FC<{ variant?: AvatarVariant }> = ({ variant = "apri" }) => {
  const { width, height } = useVideoConfig();
  const bg = BG[variant];
  return (
    <AbsoluteFill style={{ background: bg }}>
      <ThreeCanvas width={width} height={height} shadows="soft" flat gl={{ antialias: false, stencil: false }} camera={{ fov: 30, near: 0.1, far: 200 }}
        onCreated={({ scene }) => { scene.background = new THREE.Color(bg); }}>
        <Scene v={variant} />
      </ThreeCanvas>
      {/* soft light behind the head + gentle edge falloff */}
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 42%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 45%, rgba(0,0,0,0.10) 100%)", mixBlendMode: "soft-light" }} />
    </AbsoluteFill>
  );
};
