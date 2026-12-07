// "Sebulan Tanpa Motor": vertical 1080x1920 short in the template's flat-characters-in-a-3D-toon-world look.
// Same post chain as the bridge short (ink -> lens blur pre + main -> bloom -> NEUTRAL tone map -> grade, MSAA),
// plus Shorts-style burned-in captions (one big word at a time),
// the ElevenLabs narration, a synthesized music bed and SFX.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Sequence, getInputProps, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { loadFont } from "@remotion/google-fonts/Poppins";
import { World } from "./world";
import { InkPass, noInkFallback } from "../bridge/ink";
import { LensBlur } from "../bridge/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../bridge/grade";
import { TOTAL, FLASH_AT, SHOTS, LINES, layersAt, dofAt, W } from "./story";

export const MOTOR_FRAMES = TOTAL;
const { fontFamily } = loadFont("normal", { weights: ["800", "900"], subsets: ["latin"] });

type PostToggles = { ink: boolean; lens: boolean; bloom: boolean; grade: boolean; msaa: number };
const toggles = (): PostToggles => ({ ink: true, lens: true, bloom: true, grade: true, msaa: 4, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3();
let WORLD: World | null = null; // one world per tab (both crossfade canvases pose it in turn)

const Inner: React.FC<{ id: number }> = ({ id }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const passes = [
    on.ink ? <primitive key="ink" object={fx.ink} dispose={null} /> : null,
    on.lens ? <primitive key="pre" object={fx.lens.pre} dispose={null} /> : null,
    on.lens ? <primitive key="main" object={fx.lens.main} dispose={null} /> : null,
    on.bloom ? <primitive key="bloom" object={fx.bloom} dispose={null} /> : null,
    <primitive key="tone" object={fx.tone} dispose={null} />,
    on.grade ? <primitive key="grade" object={fx.grade} dispose={null} /> : null,
  ].filter(Boolean) as React.ReactElement[];
  const cam = camera as THREE.PerspectiveCamera;
  const target = world.update(id, f, cam, scene);
  noInkFallback(world.root);
  cam.getWorldDirection(fwd);
  fx.lens.focus = Math.max(0.3, target.clone().sub(cam.position).dot(fwd));
  fx.lens.cInf = dofAt(f).cInf;
  gradeFor(fx.grade, SHOTS[id - 1].light);
  void WORLD;
  return (
    <>
      <primitive object={world.root} dispose={null} />
      <EffectComposer multisampling={on.msaa}>{passes}</EffectComposer>
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; alpha: number }> = ({ id, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows
      gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }} camera={{ fov: 38, near: 0.1, far: 1500 }}>
      <Inner id={id} />
    </ThreeCanvas>
  </AbsoluteFill>
);

// ---------------- captions ----------------
type Word = { f: number; e: number; w: string };
const ALL: (Word & { line: string })[] = LINES.flatMap((l) => l.words.map((w) => ({ ...w, line: l.id })));
/** chunks of 1-2 words: short words (<= 3 letters) ride with the next one */
const CHUNKS = (() => {
  const out: { f: number; text: string; line: string }[] = [];
  for (let i = 0; i < ALL.length; i++) {
    const w = ALL[i], clean = w.w.replace(/[^\p{L}\p{N}]/gu, "");
    const nxt = ALL[i + 1];
    if (clean.length <= 3 && nxt && nxt.line === w.line && nxt.f - w.f < 12) {
      out.push({ f: w.f, text: `${w.w} ${nxt.w}`, line: w.line }); i++;
    } else out.push({ f: w.f, text: w.w, line: w.line });
  }
  return out;
})();
const EMPH = new Set(["hilang", "barengan", "teriak", "lebaran", "jalan", "kaki", "pensiun", "biru", "sepuluh", "delapan", "sendok", "tangan", "balik", "boleh", "mesinnya"]);
const Captions: React.FC = () => {
  const f = useCurrentFrame();
  let k = -1;
  for (let i = 0; i < CHUNKS.length; i++) if (f >= CHUNKS[i].f - 1) k = i;
  if (k < 0) return null;
  const c = CHUNKS[k], line = LINES.find((l) => l.id === c.line)!;
  if (f > line.end + 10) return null;
  const age = f - c.f + 1, pop = interpolate(age, [0, 3, 6], [0.82, 1.08, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const hot = c.text.toLowerCase().split(/\s+/).some((t) => EMPH.has(t.replace(/[^a-z]/g, "")));
  const clean = c.text.replace(/[.,!?:…]+$/g, "").replace(/\.\.\./g, "");
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 1150, left: 40, right: 40, textAlign: "center" }}>
        <span style={{ display: "inline-block", scale: String(pop), fontFamily, fontWeight: 900, fontSize: 104, lineHeight: 1.05, letterSpacing: 1,
          color: hot ? "#ffd23f" : "#ffffff", WebkitTextStroke: "16px #1b1420", paintOrder: "stroke fill", textShadow: "0 8px 0 rgba(0,0,0,0.25)" }}>{clean}</span>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- "8 dari 10" infographic (shot 9) ----------------
const S9A = SHOTS[8].a, S9B = SHOTS[8].b;
const HouseIcon: React.FC<{ on: number; i: number }> = ({ on, i }) => (
  <svg width={150} height={150} viewBox="0 0 150 150">
    <path d="M14 70 L75 22 L136 70 Z" fill={["#c8553d", "#b84a32", "#d06a3f"][i % 3]} stroke="#1b1420" strokeWidth={7} strokeLinejoin="round" />
    <rect x={26} y={68} width={98} height={62} fill={["#eed9b0", "#b9d7b3", "#f0c3a6", "#a9cbe0", "#f2e2a0"][i % 5]} stroke="#1b1420" strokeWidth={7} />
    <rect x={42} y={88} width={24} height={42} fill="#9a6a44" stroke="#1b1420" strokeWidth={5} />
    <rect x={80} y={86} width={30} height={24} fill="#9fd0e8" stroke="#1b1420" strokeWidth={5} />
    {on > 0 && (
      <g transform={`translate(100 128) scale(${on}) translate(-100 -128)`}>
        <path d="M62 128 L70 108 L96 106 L102 118 L122 118 L128 100 L138 100 L146 128 Z" fill="#d9534f" stroke="#1b1420" strokeWidth={5} strokeLinejoin="round" />
        <circle cx={76} cy={130} r={11} fill="#26262c" stroke="#1b1420" strokeWidth={4} />
        <circle cx={136} cy={130} r={11} fill="#26262c" stroke="#1b1420" strokeWidth={4} />
      </g>
    )}
  </svg>
);
const Infographic: React.FC = () => {
  const f = useCurrentFrame();
  if (f < S9A || f >= S9B + 4) return null;
  const a = W("b08", "delapan") - 2, b = W("b08", "motor", 0);
  const appear = interpolate(f, [S9A, S9A + 8, S9B - 4, S9B + 4], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const owners = [0, 1, 2, 4, 5, 6, 8, 9];
  const count = owners.filter((_, k) => f >= a + ((b - a) * k) / 7).length;
  return (
    <AbsoluteFill style={{ alignItems: "center", pointerEvents: "none" }}>
      <div style={{ marginTop: 440, opacity: appear, scale: String(0.9 + 0.1 * appear), background: "rgba(255,250,240,0.94)", border: "8px solid #1b1420", borderRadius: 44,
        padding: "26px 26px 10px", width: 900, boxShadow: "0 14px 0 rgba(0,0,0,0.25)" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 14 }}>
          {Array.from({ length: 10 }).map((_, i) => {
            const k = owners.indexOf(i), f0 = k < 0 ? Infinity : a + ((b - a) * k) / 7;
            const on = f < f0 ? 0 : interpolate(f - f0, [0, 4, 7], [0.4, 1.15, 1], { extrapolateRight: "clamp" });
            return <HouseIcon key={i} i={i} on={on} />;
          })}
        </div>
        <div style={{ textAlign: "center", fontFamily, fontWeight: 900, fontSize: 84, color: "#1b1420", lineHeight: 1.1 }}>
          <span style={{ color: "#d9534f" }}>{count}</span> dari 10
        </div>
        <div style={{ textAlign: "center", fontFamily, fontWeight: 800, fontSize: 34, color: "#5b5560", marginBottom: 8 }}>rumah tangga punya motor (BPS 2026)</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- sound ----------------
const Sound: React.FC = () => {
  const cuts = SHOTS.slice(1).map((s) => s.a);
  const pops = [W("b03", "teriak"), W("b04", "lebaran"), W("b08", "hilang"), W("b10", "balik")];
  return (
    <>
      {LINES.map((l) => (
        <Sequence key={l.id} from={l.start} durationInFrames={l.end - l.start + 20} name={l.id}>
          <Audio src={staticFile(l.file)} volume={1} />
        </Sequence>
      ))}
      <Audio src={staticFile("sfx/bed.wav")} volume={(f) => interpolate(f, [0, 20, TOTAL - 50, TOTAL], [0, 0.11, 0.11, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      {cuts.map((a, i) => (
        <Sequence key={`w${i}`} from={Math.max(0, a - 6)} durationInFrames={24}><Audio src={staticFile("sfx/whoosh.wav")} volume={0.18} /></Sequence>
      ))}
      <Sequence from={W("b01", "hilang") - 10} durationInFrames={60}><Audio src={staticFile("sfx/poofs.wav")} volume={0.35} /></Sequence>
      {pops.map((a, i) => (
        <Sequence key={`p${i}`} from={a} durationInFrames={20}><Audio src={staticFile("sfx/pop.wav")} volume={0.3} /></Sequence>
      ))}
      <Sequence from={W("b10", "mesin")} durationInFrames={W("b12", "mesinnya") - W("b10", "mesin") + 6}>
        <Audio src={staticFile("sfx/engine.wav")} volume={0.16} loop />
      </Sequence>
    </>
  );
};

export const MotorShort: React.FC = () => {
  const f = useCurrentFrame();
  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
  const fadeOut = interpolate(f, [TOTAL - 24, TOTAL - 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      <Infographic />
      <Captions />
      {fadeOut > 0 && <AbsoluteFill style={{ background: "#000", opacity: fadeOut }} />}
      <Sound />
    </AbsoluteFill>
  );
};
