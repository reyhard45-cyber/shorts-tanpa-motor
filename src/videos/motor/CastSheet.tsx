// Test sheet: every motor-short character + effect card drawn flat with the Pen API (look check only).
import React, { useEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { ANAK, DARTO, DARTO_HELM, LASTRI, PENUMPANG, Pen, bodyFront, bodySide, fxBill, fxPlate, fxScooter, warga, Expr } from "./toon";

const Card: React.FC<{ draw: (p: Pen) => void; w?: number; h?: number; label: string }> = ({ draw, w = 300, h = 500, label }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    g.setTransform(w / 600, 0, 0, w / 600, 0, 0);
    draw(new Pen(g));
  }, [draw, w]);
  return (
    <div style={{ textAlign: "center", fontFamily: "Arial", fontSize: 22 }}>
      <canvas ref={ref} width={w} height={h} style={{ background: "#e9eef4", borderRadius: 12 }} />
      <div>{label}</div>
    </div>
  );
};

const F = (o: Parameters<typeof bodyFront>[1], expr: Expr = "neutral", extra = {}) => (p: Pen) => bodyFront(p, o, { mode: "stand", expr, seed: 3, ...extra });

export const CastSheet: React.FC = () => (
  <AbsoluteFill style={{ background: "#fff", padding: 30, display: "flex", flexWrap: "wrap", gap: 16, alignContent: "flex-start" }}>
    <Card label="Darto" draw={F(DARTO, "grin")} />
    <Card label="Darto helm" draw={F(DARTO_HELM, "shock")} />
    <Card label="Darto samping" draw={(p) => bodySide(p, DARTO_HELM, { mode: "march", phase: 0.25, stride: 0.6, expr: "stern", seed: 3 })} />
    <Card label="Anak" draw={F(ANAK, "smile")} />
    <Card label="Bu Lastri" draw={F(LASTRI, "shock")} />
    <Card label="Lastri samping" draw={(p) => bodySide(p, LASTRI, { mode: "stand", expr: "neutral", seed: 4 })} />
    <Card label="Penumpang" draw={F(PENUMPANG, "nervous")} />
    {[0, 1, 2, 3, 4, 5].map((v) => (
      <Card key={v} label={`warga ${v}`} draw={F(warga(v), (["neutral", "grin", "shock", "stern", "dazed", "smile"] as Expr[])[v])} />
    ))}
    <Card label="Darto duduk" draw={(p) => bodyFront(p, DARTO, { mode: "sit", expr: "pained", seed: 3 })} />
    <Card label="motor" w={350} h={220} draw={(p) => fxScooter(p, "#d9534f", "#1f8a7a")} />
    <Card label="tagihan" w={300} h={200} draw={(p) => fxBill(p)} />
    <Card label="piring" w={300} h={200} draw={(p) => fxPlate(p, true)} />
  </AbsoluteFill>
);
