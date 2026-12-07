// "Warga Bantal" faces: painted onto a canvas that maps over the whole front of the pillow head.
// Features sit in the middle ~60% (the outer UV band wraps round the rounded edges).
import * as THREE from "three";

export type Expr = "netral" | "senyum" | "ketawa" | "kaget" | "sedih" | "kesal" | "malas" | "licik" | "panik" | "nangis" | "terpesona";
export const EXPRS: Expr[] = ["netral", "senyum", "ketawa", "kaget", "sedih", "kesal", "malas", "licik", "panik", "nangis"];

export type FaceExtras = {
  bags?: boolean;      // kantong mata (begadang)
  kumis?: boolean;     // kumis tebal
  plester?: boolean;   // plester di pipi
  freckles?: boolean;
  lashes?: boolean;
  lipstick?: string;
  sparkle?: boolean;   // star glints in the eyes (Dina/Reza "glowing")
};

export type FaceSpec = { skin: string; brow: string; extras?: FaceExtras };

const S = 512;
const INK = "#2b1b17";

type EyeKind = "open" | "happy" | "shut" | "half" | "wide" | "dot" | "sideways" | "heart";
type MouthKind = "smile" | "flat" | "open" | "o" | "frown" | "smirk" | "wavy" | "grin" | "wail" | "talk";

const LOOK: Record<Expr, { eye: EyeKind; brow: number; browY: number; mouth: MouthKind; tears?: boolean; sweat?: boolean; blush?: number }> = {
  //            brow: + = inner end raised (sad/worried), - = inner end lowered (angry)
  netral: { eye: "open", brow: 0, browY: 0, mouth: "flat" },
  senyum: { eye: "open", brow: 0.05, browY: 0.01, mouth: "smile", blush: 1.2 },
  ketawa: { eye: "happy", brow: 0.12, browY: 0.03, mouth: "open", blush: 1.4 },
  kaget: { eye: "wide", brow: 0.05, browY: 0.07, mouth: "o" },
  sedih: { eye: "open", brow: 0.45, browY: 0.0, mouth: "frown" },
  kesal: { eye: "half", brow: -0.55, browY: -0.02, mouth: "frown" },
  malas: { eye: "half", brow: 0.0, browY: -0.03, mouth: "flat" },
  licik: { eye: "half", brow: -0.3, browY: 0.01, mouth: "smirk" },
  panik: { eye: "dot", brow: 0.5, browY: 0.05, mouth: "wavy", sweat: true },
  nangis: { eye: "shut", brow: 0.55, browY: 0.0, mouth: "wail", tears: true },
  terpesona: { eye: "heart", brow: 0.3, browY: 0.05, mouth: "open", blush: 1.7 },
};

function eye(g: CanvasRenderingContext2D, x: number, y: number, kind: EyeKind, side: number, blink: number, lashes: boolean, sparkle = false) {
  g.save();
  g.translate(x, y);
  g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = "round"; g.lineJoin = "round";
  if (blink > 0.5 && kind !== "happy" && kind !== "shut" && kind !== "heart") kind = "shut";
  if (kind === "open" || kind === "half" || kind === "sideways") {
    const rx = 21, ry = 31;
    g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fff";
    g.beginPath(); g.arc(7, -11, 8, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(-6, 12, 3.5, 0, Math.PI * 2); g.fill();
    if (kind === "half") {
      // heavy lid: skin-coloured cover over the top half + lid line
      g.globalCompositeOperation = "destination-out";
      g.beginPath(); g.rect(-rx - 4, -ry - 6, rx * 2 + 8, ry + 2); g.fill();
      g.globalCompositeOperation = "source-over";
      g.lineWidth = 8; g.beginPath(); g.moveTo(-rx - 4, -3); g.lineTo(rx + 4, -5 * side * 0); g.stroke();
    }
    if (sparkle && kind !== "half") {
      g.fillStyle = "#fff";
      g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, r = k % 2 ? 3 : 9; g.lineTo(-7 + Math.cos(a) * r, 6 + Math.sin(a) * r); } g.closePath(); g.fill();
    }
    if (lashes) { g.lineWidth = 6; g.beginPath(); g.moveTo(side * (rx - 2), -ry * 0.55); g.lineTo(side * (rx + 12), -ry * 0.85); g.stroke(); }
  } else if (kind === "wide") {
    g.fillStyle = "#fff"; g.lineWidth = 7;
    g.beginPath(); g.ellipse(0, 0, 30, 36, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(0, 2, 11, 0, Math.PI * 2); g.fill();
  } else if (kind === "dot") {
    g.fillStyle = "#fff"; g.lineWidth = 7;
    g.beginPath(); g.ellipse(0, 0, 28, 33, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(side * -3, 0, 6, 0, Math.PI * 2); g.fill();
  } else if (kind === "heart") {
    g.fillStyle = "#e8344e"; g.lineWidth = 5;
    g.beginPath(); g.moveTo(0, 30);
    g.bezierCurveTo(-46, 2, -30, -36, 0, -14);
    g.bezierCurveTo(30, -36, 46, 2, 0, 30); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#fff"; g.beginPath(); g.ellipse(-14, -10, 7, 5, -0.5, 0, Math.PI * 2); g.fill();
  } else if (kind === "happy") {
    g.lineWidth = 11; g.beginPath(); g.arc(0, 10, 20, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  } else if (kind === "shut") {
    g.lineWidth = 10; g.beginPath(); g.arc(0, -14, 20, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
  }
  g.restore();
}

function mouth(g: CanvasRenderingContext2D, kind: MouthKind, lip: string | undefined) {
  const x = S / 2, y = 330;
  g.save();
  g.strokeStyle = lip ?? INK; g.fillStyle = INK; g.lineWidth = 9; g.lineCap = "round"; g.lineJoin = "round";
  const cave = (path: () => void) => {
    g.fillStyle = "#5a1f22"; path(); g.fill();
    g.save(); path(); g.clip();
    g.fillStyle = "#e46a72"; g.beginPath(); g.ellipse(x, y + 26, 26, 14, 0, 0, Math.PI * 2); g.fill();
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 7; path(); g.stroke();
  };
  switch (kind) {
    case "smile": g.beginPath(); g.arc(x, y - 18, 26, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); break;
    case "flat": g.beginPath(); g.moveTo(x - 16, y); g.lineTo(x + 16, y); g.stroke(); break;
    case "frown": g.beginPath(); g.arc(x, y + 22, 22, Math.PI * 1.22, Math.PI * 1.78); g.stroke(); break;
    case "smirk": g.beginPath(); g.moveTo(x - 20, y + 2); g.quadraticCurveTo(x + 6, y + 8, x + 24, y - 10); g.stroke(); break;
    case "o": cave(() => { g.beginPath(); g.ellipse(x, y + 4, 14, 19, 0, 0, Math.PI * 2); }); break;
    case "talk": cave(() => { g.beginPath(); g.ellipse(x, y + 2, 18, 13, 0, 0, Math.PI * 2); }); break;
    case "open": cave(() => { g.beginPath(); g.moveTo(x - 34, y - 8); g.quadraticCurveTo(x, y - 2, x + 34, y - 8); g.quadraticCurveTo(x + 30, y + 40, x, y + 42); g.quadraticCurveTo(x - 30, y + 40, x - 34, y - 8); g.closePath(); }); break;
    case "wail": cave(() => { g.beginPath(); g.moveTo(x - 30, y + 26); g.quadraticCurveTo(x, y - 30, x + 30, y + 26); g.quadraticCurveTo(x, y + 18, x - 30, y + 26); g.closePath(); }); break;
    case "wavy": g.beginPath(); g.moveTo(x - 30, y + 4); for (let i = 1; i <= 6; i++) g.lineTo(x - 30 + i * 10, y + (i % 2 ? -5 : 5)); g.stroke(); break;
    case "grin": g.fillStyle = "#fff"; g.beginPath(); g.roundRect(x - 32, y - 12, 64, 26, 12); g.fill(); g.stroke(); break;
  }
  g.restore();
}

function brow(g: CanvasRenderingContext2D, x: number, y: number, side: number, tilt: number, color: string, thick: number) {
  g.save(); g.translate(x, y);
  g.rotate(side * -tilt * 0.6);
  g.strokeStyle = color; g.lineWidth = thick; g.lineCap = "round";
  g.beginPath(); g.moveTo(-22, 3); g.quadraticCurveTo(0, -6, 22, 3); g.stroke();
  g.restore();
}

export type FaceState = { expr: Expr; talk?: boolean; blink?: number };

const cache = new Map<string, THREE.CanvasTexture>();

export function faceTexture(spec: FaceSpec, st: FaceState): THREE.CanvasTexture {
  const blink = (st.blink ?? 0) > 0.5 ? 1 : 0;
  const key = `${spec.skin}|${spec.brow}|${JSON.stringify(spec.extras ?? {})}|${st.expr}|${st.talk ? 1 : 0}|${blink}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = S; c.height = S;
  const g = c.getContext("2d")!;
  const L = LOOK[st.expr];
  const ex = spec.extras ?? {};
  g.fillStyle = spec.skin; g.fillRect(0, 0, S, S);
  // features are authored around (256,255); enlarge 1.2x and sit them a little lower on the pillow
  g.translate(256, 280); g.scale(1.2, 1.2); g.translate(-256, -255);
  // blush
  g.fillStyle = "rgba(240,110,120,0.32)";
  const bl = L.blush ?? 1;
  g.beginPath(); g.ellipse(160, 305, 34 * bl, 20 * bl, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(352, 305, 34 * bl, 20 * bl, 0, 0, Math.PI * 2); g.fill();
  if (ex.freckles) { g.fillStyle = "rgba(120,70,40,0.5)"; for (const [fx, fy] of [[150, 290], [168, 300], [140, 304], [362, 290], [344, 300], [372, 304]]) { g.beginPath(); g.arc(fx, fy, 4, 0, Math.PI * 2); g.fill(); } }
  // eyes on a transparent layer so the "half" lid cut doesn't punch through the skin
  const ey = 250, exL = 196, exR = 316;
  const layer = document.createElement("canvas"); layer.width = S; layer.height = S;
  const lg = layer.getContext("2d")!;
  lg.setTransform(g.getTransform());
  eye(lg, exL, ey, L.eye, -1, blink, !!ex.lashes, !!ex.sparkle);
  eye(lg, exR, ey, L.eye, 1, blink, !!ex.lashes, !!ex.sparkle);
  g.save(); g.resetTransform(); g.drawImage(layer, 0, 0); g.restore();
  if (L.eye === "half" && !blink) {
    g.strokeStyle = INK; g.lineWidth = 8; g.lineCap = "round";
    for (const x of [exL, exR]) { g.beginPath(); g.moveTo(x - 25, ey - 2); g.lineTo(x + 25, ey - 2); g.stroke(); }
  }
  if (ex.bags) {
    g.strokeStyle = "rgba(90,60,80,0.55)"; g.lineWidth = 5; g.lineCap = "round";
    for (const x of [exL, exR]) { g.beginPath(); g.arc(x, ey + 22, 20, Math.PI * 0.25, Math.PI * 0.75); g.stroke(); }
  }
  // brows
  const by = 192 - L.browY * 400;
  brow(g, exL, by, -1, L.brow, spec.brow, 13);
  brow(g, exR, by, 1, L.brow, spec.brow, 13);
  // nose: tiny hint
  g.strokeStyle = "rgba(60,30,20,0.35)"; g.lineWidth = 5; g.lineCap = "round";
  g.beginPath(); g.arc(S / 2, 292, 8, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
  if (ex.kumis) {
    g.fillStyle = "#1d1512";
    g.beginPath();
    g.moveTo(S / 2, 302);
    g.bezierCurveTo(S / 2 - 30, 290, S / 2 - 70, 300, S / 2 - 76, 326);
    g.bezierCurveTo(S / 2 - 50, 314, S / 2 - 24, 318, S / 2, 314);
    g.bezierCurveTo(S / 2 + 24, 318, S / 2 + 50, 314, S / 2 + 76, 326);
    g.bezierCurveTo(S / 2 + 70, 300, S / 2 + 30, 290, S / 2, 302);
    g.fill();
  }
  mouth(g, st.talk ? (L.mouth === "open" || L.mouth === "wail" ? L.mouth : "talk") : L.mouth, ex.lipstick);
  if (ex.plester) {
    g.save(); g.translate(355, 280); g.rotate(-0.5);
    g.fillStyle = "#f2c38e"; g.strokeStyle = "rgba(120,80,40,0.6)"; g.lineWidth = 3;
    g.beginPath(); g.roundRect(-32, -11, 64, 22, 10); g.fill(); g.stroke();
    g.fillStyle = "#e3a96d"; g.fillRect(-10, -9, 20, 18);
    g.restore();
  }
  if (L.tears) {
    g.fillStyle = "rgba(90,170,240,0.9)";
    for (const x of [exL, exR]) { g.beginPath(); g.roundRect(x - 9, ey - 4, 18, 120, 9); g.fill(); }
  }
  if (L.sweat) {
    g.fillStyle = "rgba(120,190,245,0.95)";
    g.beginPath(); g.moveTo(392, 150); g.quadraticCurveTo(410, 185, 400, 198); g.quadraticCurveTo(380, 205, 378, 185); g.closePath(); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  cache.set(key, t);
  return t;
}
