// Key visual (1080x1920): two facing windows across a one-metre gang at dawn, Laras and Arga leaning out.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadSerif } from "@remotion/google-fonts/Fraunces";
import { loadFont as loadHand } from "@remotion/google-fonts/Caveat";
import { AnimeChar, ARGA, LARAS } from "./model";
import { RAMP_CLOTH, canvasTex, cel, inked } from "./anime";
import { Canvas3D, Cam, Post } from "./Sheets";

const serif = loadSerif("normal", { weights: ["600"], subsets: ["latin"] }).fontFamily;
const hand = loadHand("normal", { weights: ["600"], subsets: ["latin"] }).fontFamily;

const GAP = 1.85;           // half the gang width (1 m ~ 3.7 units at this character scale)
const SILL = 9.0, WIN_TOP = 12.5, WIN_HALF = 1.35, WALL_H = 16.5, FLOOR = SILL - 3.75;
const LINE = "#2b1a1c";

const plaster = (base: string, stain: string, seed: number) => canvasTex(512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  let r = seed;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.035})`; g.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 6, 2 + rnd() * 6); }
  const grd = g.createLinearGradient(0, 380, 0, 512);
  grd.addColorStop(0, "rgba(0,0,0,0)"); grd.addColorStop(1, stain);
  g.fillStyle = grd; g.fillRect(0, 380, 512, 132);
  for (let i = 0; i < 5; i++) { g.fillStyle = stain; g.globalAlpha = 0.25; g.fillRect(rnd() * 512, 0, 3 + rnd() * 5, 120 + rnd() * 200); }
  g.globalAlpha = 1;
}, true);

const slats = (paint: string, line: string) => canvasTex(128, 256, (g) => {
  g.fillStyle = paint; g.fillRect(0, 0, 128, 256);
  g.strokeStyle = line; g.lineWidth = 3;
  g.strokeRect(8, 8, 112, 240);
  for (let y = 24; y < 240; y += 14) { g.beginPath(); g.moveTo(14, y); g.lineTo(114, y + 4); g.stroke(); }
});

const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, th = 0.012) => {
  const o = inked(new THREE.BoxGeometry(w, h, d), m, th, LINE);
  o.position.set(x, y, z);
  return o;
};

/** one side of the gang: wall with a window opening, frame, sill, opened shutters, dark room behind */
function buildSide(side: 1 | -1, o: { wall: string; stain: string; shutter: string; room: string; seed: number }) {
  const g = new THREE.Group();
  const wallTex = plaster(o.wall, o.stain, o.seed);
  wallTex.repeat.set(4, 2);
  const wall = cel("#ffffff", RAMP_CLOTH, { map: wallTex });
  const x = side * (GAP + 0.18);
  const T = 0.36;
  // wall pieces around the opening (z runs along the gang, +z toward the camera)
  g.add(box(T, WALL_H, 46, wall, x, WALL_H / 2, -WIN_HALF - 23, 0));
  g.add(box(T, WALL_H, 40, wall, x, WALL_H / 2, WIN_HALF + 20, 0));
  g.add(box(T, SILL, WIN_HALF * 2, wall, x, SILL / 2, 0, 0));
  g.add(box(T, WALL_H - WIN_TOP, WIN_HALF * 2, wall, x, (WALL_H + WIN_TOP) / 2, 0, 0));
  // ground-floor door + small window, a ledge between floors
  g.add(box(0.06, 4.2, 1.8, cel(o.shutter, RAMP_CLOTH), side * GAP, 2.1, 4.2));
  g.add(box(0.06, 1.6, 2.0, cel("#3a3f52", [0.8, 1]), side * GAP, 3.4, -4.5));
  g.add(box(0.3, 0.2, 46, cel("#e6dccd", RAMP_CLOTH), side * (GAP - 0.1), FLOOR - 0.3, -10));
  // eave
  g.add(box(0.55, 0.16, 90, cel("#6e3d34", RAMP_CLOTH), side * (GAP + 0.05), WALL_H + 0.08, -5));
  // frame + sill
  const wood = cel("#d8c3a0", RAMP_CLOTH);
  g.add(box(0.5, 0.16, WIN_HALF * 2 + 0.5, cel("#e9dfcf", RAMP_CLOTH), side * (GAP - 0.05), SILL + 0.02, 0));
  g.add(box(T + 0.06, 0.14, WIN_HALF * 2 + 0.2, wood, x, WIN_TOP + 0.05, 0));
  for (const z of [-WIN_HALF - 0.05, WIN_HALF + 0.05]) g.add(box(T + 0.06, WIN_TOP - SILL, 0.14, wood, x, (SILL + WIN_TOP) / 2, z));
  // shutters swung open against the wall
  const sh = cel("#ffffff", RAMP_CLOTH, { map: slats(o.shutter, "rgba(0,0,0,0.25)") });
  for (const zs of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * GAP, (SILL + WIN_TOP) / 2, zs * (WIN_HALF + 0.1));
    pivot.rotation.y = side * zs * 0.22;
    const p = box(0.08, WIN_TOP - SILL - 0.1, WIN_HALF, sh, 0, 0, zs * WIN_HALF / 2);
    pivot.add(p);
    g.add(pivot);
  }
  // room behind
  const room = cel(o.room, [0.75, 1.0]);
  const ry = FLOOR + 4.2;
  g.add(box(0.2, 8.4, 6, room, side * (GAP + 3.6), ry, 0, 0));
  g.add(box(3.6, 0.2, 6, room, side * (GAP + 1.9), WIN_TOP + 0.9, 0, 0));
  g.add(box(3.6, 8.4, 0.2, room, side * (GAP + 1.9), ry, -3, 0));
  g.add(box(3.6, 8.4, 0.2, room, side * (GAP + 1.9), ry, 3, 0));
  return g;
}

function plant(x: number, z: number) {
  const g = new THREE.Group();
  g.add(inked(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 16), cel("#c56b45", RAMP_CLOTH), 0.008, LINE));
  const leaf = cel("#5fa25a", RAMP_CLOTH);
  for (let k = 0; k < 6; k++) {
    const l = inked(new THREE.SphereGeometry(0.13, 12, 8), leaf, 0.006, LINE);
    const a = (k / 6) * Math.PI * 2;
    l.position.set(Math.cos(a) * 0.12, 0.28 + (k % 2) * 0.1, Math.sin(a) * 0.12);
    l.scale.set(0.6, 1.4, 0.35);
    l.rotation.set(Math.sin(a) * 0.5, a, Math.cos(a) * 0.5);
    g.add(l);
  }
  g.position.set(x, SILL + 0.25, z);
  return g;
}

function clothesline() {
  const g = new THREE.Group();
  const y = 14.6, z = 2.4;
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-GAP, y, z), new THREE.Vector3(0, y - 0.45, z), new THREE.Vector3(GAP, y, z)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.018, 6), new THREE.MeshBasicMaterial({ color: "#3a3036" })));
  const items: [number, string, number, number, "kaos" | "handuk" | "sarung"][] = [
    [-1.25, "#f28c8c", 0.9, 0.85, "kaos"], [-0.35, "#ffffff", 0.75, 1.15, "handuk"], [0.55, "#6fa8dc", 0.9, 0.85, "kaos"], [1.35, "#f6d365", 0.55, 1.3, "sarung"],
  ];
  for (const [t, color, w, h, kind] of items) {
    const p = curve.getPoint((t + GAP) / (GAP * 2));
    const tex = canvasTex(128, 160, (c) => {
      c.fillStyle = color;
      if (kind === "kaos") {
        c.beginPath(); c.moveTo(30, 0); c.lineTo(98, 0); c.lineTo(128, 30); c.lineTo(108, 52); c.lineTo(98, 40); c.lineTo(98, 160); c.lineTo(30, 160); c.lineTo(30, 40); c.lineTo(20, 52); c.lineTo(0, 30); c.closePath(); c.fill();
      } else if (kind === "handuk") {
        c.fillRect(0, 0, 128, 160); c.fillStyle = "#9ed0c6"; c.fillRect(0, 120, 128, 16); c.fillRect(0, 142, 128, 6);
      } else {
        c.fillRect(0, 0, 128, 160); c.fillStyle = "rgba(180,60,40,0.7)"; for (let i = 0; i < 6; i++) { c.fillRect(i * 24, 0, 8, 160); c.fillRect(0, i * 28, 128, 6); }
      }
    });
    const m = new THREE.MeshToonMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    cloth.position.set(p.x, p.y - h / 2 + 0.03, p.z);
    cloth.rotation.y = 0.15 * Math.sin(t * 3);
    cloth.castShadow = true;
    g.add(cloth);
    for (const dx of [-w * 0.35, w * 0.35]) { const pin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.04), new THREE.MeshBasicMaterial({ color: "#e86a6a" })); pin.position.set(p.x + dx, p.y, p.z + 0.02); g.add(pin); }
  }
  // stray cables
  for (const [a, b, yy] of [[-1, 0.6, 15.4], [1, -0.4, 15.9]] as const) {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(-GAP, yy, a * 3 - 1), new THREE.Vector3(0, yy - 0.5, b), new THREE.Vector3(GAP, yy + 0.2, -a * 2 - 2)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 30, 0.025, 6), new THREE.MeshBasicMaterial({ color: "#22202a" })));
  }
  return g;
}

function sky() {
  const tex = canvasTex(256, 1024, (g) => {
    const grd = g.createLinearGradient(0, 0, 0, 1024);
    grd.addColorStop(0, "#26346a"); grd.addColorStop(0.35, "#5d5fa0"); grd.addColorStop(0.62, "#e9a0a8"); grd.addColorStop(0.82, "#ffc98e"); grd.addColorStop(1, "#ffe6b8");
    g.fillStyle = grd; g.fillRect(0, 0, 256, 1024);
    const sun = g.createRadialGradient(128, 990, 4, 128, 990, 200);
    sun.addColorStop(0, "rgba(255,250,225,1)"); sun.addColorStop(0.25, "rgba(255,226,170,0.8)"); sun.addColorStop(1, "rgba(255,200,150,0)");
    g.fillStyle = sun; g.fillRect(0, 600, 256, 424);
    g.fillStyle = "rgba(255,255,255,0.9)"; for (const [x, y] of [[40, 80], [200, 140], [150, 40], [90, 220]]) { g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); }
  });
  const m = new THREE.MeshBasicMaterial({ map: tex, fog: false, side: THREE.BackSide });
  // dome: canvas top = zenith, bottom = horizon (lower hemisphere stays horizon-coloured)
  const p = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2), m);
  p.position.set(0, -2, -10);
  return p;
}

function sketchCard() {
  const tex = canvasTex(512, 380, (g) => {
    g.fillStyle = "#fbf8f1"; g.fillRect(0, 0, 512, 380);
    g.strokeStyle = "#c9c2b4"; g.lineWidth = 3; for (let y = 60; y < 380; y += 46) { g.beginPath(); g.moveTo(20, y); g.lineTo(492, y); g.stroke(); }
    g.fillStyle = "#2a2a3a"; g.font = `600 108px ${hand}`; g.textAlign = "center"; g.fillText("pagi :)", 256, 205);
    // flower doodle like her hair clip
    g.strokeStyle = "#e0a91f"; g.lineWidth = 7;
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.beginPath(); g.arc(420 + Math.cos(a) * 22, 300 + Math.sin(a) * 22, 16, 0, 7); g.stroke(); }
    g.fillStyle = "#f08a5d"; g.beginPath(); g.arc(420, 300, 10, 0, 7); g.fill();
  });
  const g = new THREE.Group();
  g.add(inked(new THREE.BoxGeometry(1.25, 0.95, 0.03), [cel("#e8e0d0"), cel("#e8e0d0"), cel("#e8e0d0"), cel("#e8e0d0"), cel("#ffffff", [0.9, 1], { map: tex }), cel("#3a4a6a")], 0.008, LINE));
  return g;
}

const KCAM = { pos: [0, 5.0, 19] as [number, number, number], look: [0, 11.0, 0] as [number, number, number], fov: 28 };

const KeyScene: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const set = useMemo(() => {
    const root = new THREE.Group();
    root.add(buildSide(-1, { wall: "#f1d7c0", stain: "rgba(120,80,60,0.5)", shutter: "#5aa59a", room: "#5b6a8a", seed: 7 }));
    root.add(buildSide(1, { wall: "#cfdce6", stain: "rgba(70,80,100,0.5)", shutter: "#e0915a", room: "#a8794e", seed: 3 }));
    root.add(plant(-GAP + 0.05, -0.9));
    root.add(plant(-GAP + 0.05, 1.0));
    root.add(clothesline());
    root.add(sky());
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(GAP * 2, 80), cel("#a99a8e", RAMP_CLOTH));
    ground.rotation.x = -Math.PI / 2; ground.position.z = -20; ground.receiveShadow = true;
    root.add(ground);
    return root;
  }, []);
  const laras = useMemo(() => { const c = new AnimeChar(LARAS); c.bustOnly(); return c; }, []);
  const arga = useMemo(() => { const a = new AnimeChar(ARGA); a.bustOnly(); const card = sketchCard(); card.position.set(0, 4.62, 1.82); card.rotation.x = -0.1; card.scale.setScalar(1.15); a.body.add(card); return a; }, []);
  // Laras leans out of the left window toward Arga, chin on her hand
  laras.root.position.set(-GAP - 0.5, FLOOR + 0.55, 0.15);
  laras.setPose({ turn: Math.PI / 2 - 0.3, bow: 0.34, headTurn: -0.5, headTilt: 0.16 + Math.sin(t) * 0.01, headNod: -0.12, armR: { swing: 0.62, raise: -0.08, bend: 2.35 }, armL: { swing: -0.5, raise: 0.02, bend: 0.3 }, breathe: Math.sin(t * 2) });
  laras.setFace("senyum", false, false);
  // Arga holds his sketchbook up across the gap
  arga.root.position.set(GAP + 0.55, FLOOR + 0.3, -0.05);
  arga.setPose({ turn: -Math.PI / 2 + 0.72, bow: 0.28, headTurn: -0.12, headTilt: -0.07, headNod: -0.08, armL: { swing: 1.48, raise: -0.04, bend: 0.12 }, armR: { swing: 1.48, raise: -0.04, bend: 0.12 }, breathe: Math.sin(t * 2 + 1) });
  arga.setFace("malu", false, false);
  const sun = useMemo(() => {
    const l = new THREE.DirectionalLight("#ffd8a8", 2.0);
    l.position.set(0.6, 16, -22);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera as THREE.OrthographicCamera;
    c.left = -8; c.right = 8; c.top = 20; c.bottom = -2; c.near = 1; c.far = 50;
    l.shadow.bias = -0.0005; l.shadow.normalBias = 0.03;
    return l;
  }, []);
  return (
    <>
      <Cam {...KCAM} />
      <hemisphereLight args={["#c9d2ff", "#f3c3a8", 1.25]} />
      <primitive object={sun} />
      <directionalLight args={["#ffe9d6", 1.5]} position={[2, 7, 12]} />
      <pointLight args={["#ffb763", 6, 9, 1.5]} position={[GAP + 2.4, FLOOR + 7.2, 0.8]} />
      <primitive object={set} dispose={null} />
      <primitive object={laras.root} dispose={null} />
      <primitive object={arga.root} dispose={null} />
      <Post />
    </>
  );
};

const proj = (p: THREE.Vector3, w: number, h: number) => {
  const c = new THREE.PerspectiveCamera(KCAM.fov, w / h, 0.1, 300);
  c.position.set(...KCAM.pos); c.lookAt(...KCAM.look); c.updateMatrixWorld(); c.updateProjectionMatrix();
  const v = p.clone().project(c);
  return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
};

export const JarakKey: React.FC = () => {
  const { width, height } = useVideoConfig();
  const a = proj(new THREE.Vector3(-GAP + 0.02, SILL - 0.25, 1.5), width, height);
  const b = proj(new THREE.Vector3(GAP - 0.02, SILL - 0.25, 1.5), width, height);
  return (
    <AbsoluteFill style={{ background: "#26346a" }}>
      <Canvas3D bg="#f2b9a0" fog={[22, 70]}><KeyScene /></Canvas3D>
      {/* the one-metre measure between the sills */}
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#fff6e8" strokeWidth={5} strokeDasharray="16 12" strokeLinecap="round" opacity={0.95} />
        <line x1={a.x} y1={a.y - 18} x2={a.x} y2={a.y + 18} stroke="#fff6e8" strokeWidth={5} />
        <line x1={b.x} y1={b.y - 18} x2={b.x} y2={b.y + 18} stroke="#fff6e8" strokeWidth={5} />
      </svg>
      <div style={{ position: "absolute", left: (a.x + b.x) / 2 - 100, top: (a.y + b.y) / 2 + 14, width: 200, textAlign: "center", fontFamily: hand, fontSize: 52, color: "#fff6e8", textShadow: "0 3px 10px rgba(40,20,40,0.6)" }}>1 meter</div>
      <div style={{ position: "absolute", bottom: 210, width: "100%", textAlign: "center", fontFamily: serif, fontWeight: 600, fontSize: 104, color: "#fffaf2", letterSpacing: 1, textShadow: "0 6px 24px rgba(40,20,50,0.55)" }}>Jarak Satu Meter</div>
      <div style={{ position: "absolute", bottom: 140, width: "100%", textAlign: "center", fontFamily: hand, fontSize: 50, color: "#ffe9d0", textShadow: "0 3px 12px rgba(40,20,50,0.6)" }}>jendela kami cuma sejauh satu meter. namanya? belum tahu.</div>
    </AbsoluteFill>
  );
};
