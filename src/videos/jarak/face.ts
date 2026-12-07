// Painted anime faces (1024 canvas) projected on the front of the sculpted head.
// Face space: x in [-0.46, 0.46] (left/right of the head), y from chin (-0.64) to crown (0.5).
import * as THREE from "three";
import { HEAD } from "./anime";

export type AExpr = "netral" | "senyum" | "ketawa" | "malu" | "kaget" | "ngambek" | "sedih" | "terpesona";
export const AEXPRS: AExpr[] = ["netral", "senyum", "ketawa", "malu", "kaget", "ngambek", "sedih", "terpesona"];

export type AnimeFace = {
  skin: string;
  iris: [string, string];   // top (dark), bottom (light)
  lash: string;
  brow: string;
  lip: string;
  style: "cewek" | "cowok";
  mole?: [number, number];  // beauty mark position in face space
};

const S = 1024;
const P = (x: number, y: number): [number, number] => [(x / HEAD.w + 0.5) * S, (1 - (y - HEAD.yMin) / (HEAD.yMax - HEAD.yMin)) * S];
const U = S / HEAD.w; // pixels per face unit (x)

type Look = { open: number; happy?: boolean; brow: number; browUp: number; mouth: "line" | "smile" | "grin" | "o" | "pout" | "frown" | "soft"; blush: number; gaze?: [number, number]; sparkle?: boolean; tears?: boolean; sweat?: boolean };
const LOOKS: Record<AExpr, Look> = {
  netral: { open: 1, brow: 0, browUp: 0, mouth: "line", blush: 0.35 },
  senyum: { open: 0.9, brow: 0.05, browUp: 0.005, mouth: "smile", blush: 0.55 },
  ketawa: { open: 0, happy: true, brow: 0.12, browUp: 0.02, mouth: "grin", blush: 0.7 },
  malu: { open: 0.75, brow: 0.3, browUp: 0.01, mouth: "soft", blush: 1.3, gaze: [-0.022, -0.012], sweat: true },
  kaget: { open: 1.18, brow: 0.12, browUp: 0.04, mouth: "o", blush: 0.3 },
  ngambek: { open: 0.62, brow: -0.42, browUp: -0.01, mouth: "pout", blush: 0.8, gaze: [0.02, 0] },
  sedih: { open: 0.85, brow: 0.5, browUp: 0.012, mouth: "frown", blush: 0.4, tears: true },
  terpesona: { open: 1.08, brow: 0.15, browUp: 0.025, mouth: "soft", blush: 1.0, sparkle: true },
};

function eye(g: CanvasRenderingContext2D, f: AnimeFace, side: number, L: Look, blink: boolean) {
  const girl = f.style === "cewek";
  const cx = side * (girl ? 0.18 : 0.172), cy = girl ? -0.085 : -0.075;
  const ew = girl ? 0.185 : 0.165;                  // half... full width in face units
  const eh = (girl ? 0.2 : 0.13) * Math.max(0.05, blink ? 0 : L.open);
  const [px, py] = P(cx, cy);
  const W = ew * U, H = eh * U;
  g.save();
  g.translate(px, py);
  g.scale(side, 1); // draw as the RIGHT eye (outer corner at +x), mirror for the left
  const lash = f.lash;
  if (blink || L.happy || L.open < 0.08) {
    g.strokeStyle = lash; g.lineCap = "round"; g.lineWidth = girl ? 13 : 12;
    g.beginPath();
    if (L.happy) { g.moveTo(-W * 0.5, H * 0 + 8); g.quadraticCurveTo(0, -W * 0.42, W * 0.52, 6); }
    else { g.moveTo(-W * 0.5, 0); g.quadraticCurveTo(0, W * 0.2, W * 0.52, -4); }
    g.stroke();
    if (girl) { g.lineWidth = 6; g.beginPath(); g.moveTo(W * 0.48, -2); g.lineTo(W * 0.66, -16); g.stroke(); }
    g.restore();
    return;
  }
  // eye opening (almond): flatter top for the boy, round top for the girl
  const tilt = girl ? -0.04 : -0.1; // outer corner slightly up
  const shape = () => {
    g.beginPath();
    g.moveTo(-W * 0.5, H * 0.08);
    g.bezierCurveTo(-W * 0.36, -H * (girl ? 0.72 : 0.62), W * 0.34, -H * (girl ? 0.76 : 0.6), W * 0.52, -H * 0.12 + tilt * W);
    g.bezierCurveTo(W * 0.4, H * 0.5, -W * 0.3, H * 0.58, -W * 0.5, H * 0.08);
    g.closePath();
  };
  g.fillStyle = "#fffaf6"; shape(); g.fill();
  // iris + pupil (clipped to the opening)
  g.save(); shape(); g.clip();
  const gx = (L.gaze?.[0] ?? 0) * U * side, gy = -(L.gaze?.[1] ?? 0) * U;
  const ir = (girl ? 0.062 : 0.05) * U, irY = (girl ? 0.084 : 0.064) * U;
  const grd = g.createLinearGradient(0, -irY, 0, irY);
  grd.addColorStop(0, f.iris[0]); grd.addColorStop(0.45, f.iris[0]); grd.addColorStop(1, f.iris[1]);
  g.fillStyle = grd;
  g.beginPath(); g.ellipse(gx + W * 0.02, gy + H * 0.04, ir, irY, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(20,8,6,0.85)";
  g.beginPath(); g.ellipse(gx + W * 0.02, gy + H * 0.0, ir * 0.42, irY * 0.5, 0, 0, Math.PI * 2); g.fill();
  // lid shadow across the top of the eyeball
  g.fillStyle = "rgba(90,40,40,0.18)"; g.fillRect(-W, -H, W * 2, H * 0.45);
  // highlights
  g.fillStyle = "#ffffff";
  g.beginPath(); g.ellipse(gx - ir * 0.35, gy - irY * 0.38, ir * 0.36, irY * 0.27, -0.4, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(gx + ir * 0.45, gy + irY * 0.45, ir * 0.14, 0, Math.PI * 2); g.fill();
  if (L.sparkle) {
    for (const [sx, sy, sr] of [[0.25, -0.1, 0.32], [-0.4, 0.35, 0.18]]) {
      const x = gx + ir * sx, y = gy + irY * sy, r = ir * sr;
      g.beginPath(); g.moveTo(x, y - r * 1.8); g.lineTo(x + r * 0.35, y - r * 0.35); g.lineTo(x + r * 1.8, y); g.lineTo(x + r * 0.35, y + r * 0.35);
      g.lineTo(x, y + r * 1.8); g.lineTo(x - r * 0.35, y + r * 0.35); g.lineTo(x - r * 1.8, y); g.lineTo(x - r * 0.35, y - r * 0.35); g.closePath(); g.fill();
    }
  }
  g.restore();
  // upper lash line: thick, heavier toward the outer corner, small wing for the girl
  g.fillStyle = lash;
  g.beginPath();
  g.moveTo(-W * 0.54, H * 0.1);
  g.bezierCurveTo(-W * 0.38, -H * (girl ? 0.78 : 0.68), W * 0.34, -H * (girl ? 0.84 : 0.68), W * 0.56, -H * 0.14 + tilt * W);
  if (girl) { g.lineTo(W * 0.7, -H * 0.36 + tilt * W); g.lineTo(W * 0.56, -H * 0.02 + tilt * W); }
  else g.lineTo(W * 0.54, -H * 0.02 + tilt * W);
  g.bezierCurveTo(W * 0.3, -H * (girl ? 0.6 : 0.5), -W * 0.34, -H * (girl ? 0.56 : 0.48), -W * 0.5, H * 0.14);
  g.closePath(); g.fill();
  // crease (double lid)
  g.strokeStyle = "rgba(70,35,30,0.55)"; g.lineWidth = 3.2; g.lineCap = "round";
  g.beginPath(); g.moveTo(-W * 0.22, -H * 0.86 - 6); g.quadraticCurveTo(W * 0.15, -H * 1.0 - 9, W * 0.46, -H * 0.5 - 4); g.stroke();
  // lower lash (outer half)
  g.strokeStyle = lash; g.lineWidth = girl ? 4 : 3.5;
  g.beginPath(); g.moveTo(W * 0.05, H * 0.52); g.quadraticCurveTo(W * 0.36, H * 0.44, W * 0.5, H * 0.08); g.stroke();
  if (girl) {
    g.lineWidth = 4.5;
    for (const [a, b] of [[0.5, -0.12], [0.36, -0.42]]) { g.beginPath(); g.moveTo(W * a, H * b); g.lineTo(W * (a + 0.12), H * (b - 0.26)); g.stroke(); }
  }
  g.restore();
}

function brow(g: CanvasRenderingContext2D, f: AnimeFace, side: number, L: Look) {
  const girl = f.style === "cewek";
  const [px, py] = P(side * 0.18, (girl ? 0.075 : 0.045) + L.browUp);
  g.save(); g.translate(px, py); g.scale(side, 1);
  g.rotate(L.brow * 0.5);
  g.fillStyle = f.brow;
  const w = (girl ? 0.15 : 0.16) * U, t = girl ? 7 : 13;
  g.beginPath();
  g.moveTo(-w * 0.5, t * 0.3);
  g.quadraticCurveTo(-w * 0.05, -t * (girl ? 1.6 : 1.0), w * 0.5, t * (girl ? 0.6 : 0.2));
  g.quadraticCurveTo(0, -t * (girl ? 0.5 : 0.1) + t * 0.9, -w * 0.5, t * 1.2);
  g.closePath(); g.fill();
  g.restore();
}

function mouth(g: CanvasRenderingContext2D, f: AnimeFace, L: Look, talk: boolean) {
  const girl = f.style === "cewek";
  const [px, py] = P(0, girl ? -0.345 : -0.355);
  g.save(); g.translate(px, py);
  g.strokeStyle = "#5a2a28"; g.lineCap = "round"; g.lineWidth = 5.5;
  let m = L.mouth;
  if (talk) m = m === "grin" ? "grin" : "o";
  const cave = (path: () => void, tongue = true) => {
    g.fillStyle = "#7a2c32"; path(); g.fill();
    if (tongue) { g.save(); path(); g.clip(); g.fillStyle = "#e07a80"; g.beginPath(); g.ellipse(0, 16, 26, 12, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    g.lineWidth = 4.5; path(); g.stroke();
  };
  switch (m) {
    case "line": g.beginPath(); g.moveTo(-20, 0); g.quadraticCurveTo(0, 3, 20, -1); g.stroke(); break;
    case "soft": g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(0, 6, 14, 0); g.stroke(); break;
    case "smile": g.beginPath(); g.moveTo(-30, -6); g.quadraticCurveTo(0, 16, 30, -6); g.stroke(); break;
    case "frown": g.beginPath(); g.moveTo(-20, 6); g.quadraticCurveTo(0, -6, 20, 6); g.stroke(); break;
    case "pout": g.beginPath(); g.moveTo(-14, 2); g.quadraticCurveTo(-6, -6, 0, 0); g.quadraticCurveTo(6, -6, 14, 2); g.stroke(); break;
    case "o": cave(() => { g.beginPath(); g.ellipse(0, 6, 13, talk ? 12 : 17, 0, 0, Math.PI * 2); }, false); break;
    case "grin": cave(() => { g.beginPath(); g.moveTo(-36, -6); g.quadraticCurveTo(0, 0, 36, -6); g.quadraticCurveTo(26, 34, 0, 36); g.quadraticCurveTo(-26, 34, -36, -6); g.closePath(); }); break;
  }
  // lower-lip hint for the girl
  if (girl && (m === "line" || m === "soft" || m === "smile")) { g.strokeStyle = f.lip; g.lineWidth = 4; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(-9, 14); g.quadraticCurveTo(0, 18, 9, 14); g.stroke(); g.globalAlpha = 1; }
  g.restore();
}

export type AFaceState = { expr: AExpr; talk?: boolean; blink?: boolean };
const cache = new Map<string, THREE.CanvasTexture>();

export function animeFaceTex(f: AnimeFace, st: AFaceState) {
  const key = `${JSON.stringify(f)}|${st.expr}|${!!st.talk}|${!!st.blink}`;
  if (cache.has(key)) return cache.get(key)!;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const L = LOOKS[st.expr];
  g.fillStyle = f.skin; g.fillRect(0, 0, S, S);
  // blush: soft glow + hatch lines
  for (const side of [-1, 1]) {
    const [bx, by] = P(side * 0.225, -0.2);
    const rg = g.createRadialGradient(bx, by, 4, bx, by, 0.085 * U);
    rg.addColorStop(0, `rgba(245,120,130,${0.42 * L.blush})`); rg.addColorStop(1, "rgba(245,120,130,0)");
    g.fillStyle = rg; g.beginPath(); g.ellipse(bx, by, 0.1 * U, 0.06 * U, 0, 0, Math.PI * 2); g.fill();
    if (L.blush > 0.5) {
      g.strokeStyle = `rgba(220,80,95,${Math.min(0.8, 0.5 * L.blush)})`; g.lineWidth = 3.5; g.lineCap = "round";
      for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(bx + k * 16 - 6, by + 8); g.lineTo(bx + k * 16 + 6, by - 8); g.stroke(); }
    }
  }
  for (const side of [-1, 1]) { eye(g, f, side, L, !!st.blink); brow(g, f, side, L); }
  // nose: small shadow tick
  const [nx, ny] = P(0.01, -0.235);
  g.strokeStyle = "rgba(170,95,75,0.45)"; g.lineWidth = 4; g.lineCap = "round";
  g.beginPath(); g.moveTo(nx + 2, ny - 6); g.lineTo(nx + 5, ny + 3); g.lineTo(nx - 2, ny + 5); g.stroke();
  mouth(g, f, L, !!st.talk);
  if (f.mole) { const [mx, my] = P(f.mole[0], f.mole[1]); g.fillStyle = "#4a2a22"; g.beginPath(); g.arc(mx, my, 4.5, 0, Math.PI * 2); g.fill(); }
  if (L.tears) {
    for (const side of [-1, 1]) {
      const [tx, ty] = P(side * 0.2, -0.15);
      g.fillStyle = "rgba(150,210,255,0.85)";
      g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + 10 * side, ty + 40, tx, ty + 60); g.quadraticCurveTo(tx - 10 * side, ty + 40, tx, ty); g.fill();
    }
  }
  if (L.sweat) {
    const [sx, sy] = P(0.3, 0.12);
    g.fillStyle = "rgba(160,215,255,0.95)";
    g.beginPath(); g.moveTo(sx, sy - 26); g.quadraticCurveTo(sx + 18, sy + 6, sx, sy + 14); g.quadraticCurveTo(sx - 18, sy + 6, sx, sy - 26); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
}
