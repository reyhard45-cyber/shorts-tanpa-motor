// "Warga Bantal" faces: painted onto a canvas that maps over the whole front of the pillow head.
// Features sit in the middle ~60% (the outer UV band wraps round the rounded edges).
import * as THREE from "three";

export type Expr = "netral" | "senyum" | "ketawa" | "kaget" | "sedih" | "kesal" | "malas" | "licik" | "panik" | "nangis" | "terpesona"
  // the loud ones (17 Des 2026, user: "ekspresi lucu gitu"): for one beat of a gag, not for whole scenes
  | "melotot" | "kosong" | "pusing" | "duit" | "ngamuk" | "mewek" | "sinis" | "ngakak" | "malu" | "cengo"
  // real fear (19 Des 2026, user about Season 2: "tambahin ekspresi takutnya"). The loud ones above read as a joke;
  // these are for the stretch of an episode where nobody knows yet what the thing is.
  //   ngeri = dread: pinpoint pupils, a shadow over the top of the face, a mouth that will not hold still
  //   lirik / lirikKiri = a wary glance to screen-right / screen-left, head not turning
  //   teriak = a scream with the eyes screwed shut
  | "ngeri" | "lirik" | "lirikKiri" | "teriak";
export const EXPRS: Expr[] = ["netral", "senyum", "ketawa", "kaget", "sedih", "kesal", "malas", "licik", "panik", "nangis"];
export const EXPRS_LUCU: Expr[] = ["melotot", "kosong", "pusing", "duit", "ngamuk", "mewek", "sinis", "ngakak", "malu", "cengo"];
export const EXPRS_TAKUT: Expr[] = ["ngeri", "lirik", "lirikKiri", "teriak"];
/** how much bigger than the authored size each fear face is drawn (they have to read in a dark wide shot) */
const BESAR_TAKUT: Partial<Record<Expr, number>> = { ngeri: 1.36, lirik: 1.28, lirikKiri: 1.28, teriak: 1.42 };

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

type EyeKind = "open" | "happy" | "shut" | "half" | "wide" | "dot" | "sideways" | "heart" | "huge" | "blank" | "spiral" | "coin" | "angry" | "watery" | "line" | "cross" | "tiny"
  | "takut" | "lirikKa" | "lirikKi";
type MouthKind = "smile" | "flat" | "open" | "o" | "frown" | "smirk" | "wavy" | "grin" | "wail" | "talk" | "gape" | "teeth" | "laugh" | "tiny" | "drool"
  | "gemetar" | "jerit";
/** marks drawn over the face: gloom = blue lines down the forehead, vein = the anger cross, pale = colour drained,
 *  hatch = embarrassed scribble on the cheeks, joy = tears of laughter flying off,
 *  bayang = the horror shade: a cold shadow from the hairline down to the eyes, drawn UNDER the eyes so the whites stay white */
type Mark = "gloom" | "vein" | "pale" | "hatch" | "joy" | "bayang";

const LOOK: Record<Expr, { eye: EyeKind; brow: number; browY: number; mouth: MouthKind; tears?: boolean; sweat?: boolean; blush?: number; marks?: Mark[] }> = {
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
  melotot: { eye: "huge", brow: 0.1, browY: 0.13, mouth: "gape", sweat: true },
  kosong: { eye: "blank", brow: 0.2, browY: 0.02, mouth: "tiny", blush: 0, marks: ["pale", "gloom"] },
  pusing: { eye: "spiral", brow: 0.4, browY: 0.04, mouth: "wavy", sweat: true },
  duit: { eye: "coin", brow: -0.1, browY: 0.07, mouth: "grin", blush: 1.5 },
  ngamuk: { eye: "angry", brow: -1.0, browY: -0.045, mouth: "teeth", blush: 1.8, marks: ["vein"] },
  mewek: { eye: "watery", brow: 0.75, browY: 0.07, mouth: "wavy", blush: 1.4 },
  sinis: { eye: "line", brow: -0.05, browY: -0.02, mouth: "tiny", blush: 0.6 },
  ngakak: { eye: "cross", brow: 0.2, browY: 0.06, mouth: "laugh", blush: 1.6, marks: ["joy"] },
  malu: { eye: "shut", brow: 0.5, browY: 0.02, mouth: "wavy", blush: 2.3, marks: ["hatch"] },
  cengo: { eye: "tiny", brow: 0.15, browY: 0.08, mouth: "drool", blush: 0.8 },
  ngeri: { eye: "takut", brow: 0.8, browY: 0.085, mouth: "gemetar", blush: 0, sweat: true, marks: ["bayang"] },
  lirik: { eye: "lirikKa", brow: 0.3, browY: 0.035, mouth: "tiny", blush: 0.5, sweat: true },
  lirikKiri: { eye: "lirikKi", brow: 0.3, browY: 0.035, mouth: "tiny", blush: 0.5, sweat: true },
  teriak: { eye: "cross", brow: 0.85, browY: 0.1, mouth: "jerit", blush: 0, marks: ["bayang", "joy"] },
};

function eye(g: CanvasRenderingContext2D, x: number, y: number, kind: EyeKind, side: number, blink: number, lashes: boolean, sparkle = false) {
  g.save();
  g.translate(x, y);
  g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = "round"; g.lineJoin = "round";
  if (blink > 0.5 && (kind === "open" || kind === "half" || kind === "sideways" || kind === "wide" || kind === "dot")) kind = "shut";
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
  } else if (kind === "huge") {
    // eyes out on stalks: far too big, pupils shrunk to pinpoints
    g.fillStyle = "#fff"; g.lineWidth = 8;
    g.beginPath(); g.ellipse(side * 6, -6, 46, 56, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(side * 2, -4, 6, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(220,60,70,0.7)"; g.lineWidth = 3;
    for (const a of [0.5, 2.2, 3.9]) { g.beginPath(); g.moveTo(side * 6 + Math.cos(a) * 40, -6 + Math.sin(a) * 50); g.lineTo(side * 6 + Math.cos(a + 0.2) * 22, -6 + Math.sin(a + 0.2) * 28); g.stroke(); }
  } else if (kind === "blank") {
    g.fillStyle = "#fff"; g.lineWidth = 7;
    g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.fill(); g.stroke();
  } else if (kind === "spiral") {
    g.fillStyle = "#fff"; g.lineWidth = 6;
    g.beginPath(); g.arc(0, 0, 32, 0, Math.PI * 2); g.fill(); g.stroke();
    g.lineWidth = 5; g.beginPath();
    for (let a = 0; a < Math.PI * 5; a += 0.2) { const r = 2 + a * 1.7; const px = Math.cos(a * side) * r, py = Math.sin(a * side) * r; if (a === 0) g.moveTo(px, py); else g.lineTo(px, py); }
    g.stroke();
  } else if (kind === "coin") {
    g.fillStyle = "#ffd23f"; g.lineWidth = 7;
    g.beginPath(); g.arc(0, 0, 33, 0, Math.PI * 2); g.fill(); g.stroke();
    g.strokeStyle = "#c98a12"; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 25, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#7a4a08"; g.font = "bold 30px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Rp", 0, 2);
  } else if (kind === "angry") {
    // a wedge, sharp end toward the nose, with a small hard pupil
    g.fillStyle = "#fff"; g.lineWidth = 8;
    g.beginPath(); g.moveTo(side * 34, -22); g.lineTo(side * -30, 4); g.quadraticCurveTo(side * -8, 34, side * 30, 22); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(side * 4, 8, 8, 0, Math.PI * 2); g.fill();
  } else if (kind === "watery") {
    // puppy eyes: big, dark, three highlights, a tear bead at the outer corner
    g.beginPath(); g.ellipse(0, 2, 34, 40, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fff";
    g.beginPath(); g.arc(11, -14, 13, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(-12, 14, 8, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(-14, -16, 4, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(110,185,245,0.95)"; g.beginPath(); g.ellipse(side * 36, 34, 10, 14, 0, 0, Math.PI * 2); g.fill();
  } else if (kind === "line") {
    g.lineWidth = 11; g.beginPath(); g.moveTo(-26, 0); g.lineTo(26, 0); g.stroke();
  } else if (kind === "cross") {
    // > <
    g.lineWidth = 11; g.beginPath(); g.moveTo(side * -24, -18); g.lineTo(side * 14, 0); g.lineTo(side * -24, 18); g.stroke();
  } else if (kind === "tiny") {
    g.beginPath(); g.arc(side * 8, 0, 7, 0, Math.PI * 2); g.fill();
  } else if (kind === "takut") {
    // wide and white, the iris shrunk to a ring round a pinpoint, the lower lid pulled tight
    g.fillStyle = "#fff"; g.lineWidth = 7;
    g.beginPath(); g.ellipse(0, 0, 31, 37, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.arc(side * -2, -2, 12, 0, Math.PI * 2); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(side * -2, -2, 6, 0, Math.PI * 2); g.fill();
    g.lineWidth = 4; g.beginPath(); g.arc(0, 30, 26, Math.PI * 0.28, Math.PI * 0.72); g.stroke();
  } else if (kind === "lirikKa" || kind === "lirikKi") {
    // both pupils hard over to one side, the lid a little down: watching something without turning the head
    const dir = kind === "lirikKa" ? 1 : -1;
    g.fillStyle = "#fff"; g.lineWidth = 7;
    g.beginPath(); g.ellipse(0, 0, 29, 33, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.ellipse(dir * 15, 3, 11, 13, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(dir * 15 + 4, -2, 3.5, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = "destination-out";
    g.beginPath(); g.rect(-36, -42, 72, 26); g.fill();
    g.globalCompositeOperation = "source-over";
    g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.moveTo(-31, -15); g.lineTo(31, -15); g.stroke();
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
    // the jaw on the floor
    case "gape": cave(() => { g.beginPath(); g.moveTo(x - 30, y - 14); g.quadraticCurveTo(x, y - 22, x + 30, y - 14); g.quadraticCurveTo(x + 40, y + 70, x, y + 78); g.quadraticCurveTo(x - 40, y + 70, x - 30, y - 14); g.closePath(); }); break;
    // clenched teeth
    case "teeth": {
      g.fillStyle = "#fff"; g.lineWidth = 7; g.strokeStyle = INK;
      g.beginPath(); g.roundRect(x - 46, y - 16, 92, 36, 10); g.fill(); g.stroke();
      g.lineWidth = 4; for (const dx of [-23, 0, 23]) { g.beginPath(); g.moveTo(x + dx, y - 16); g.lineTo(x + dx, y + 20); g.stroke(); }
      g.beginPath(); g.moveTo(x - 46, y + 2); g.lineTo(x + 46, y + 2); g.stroke();
      break;
    }
    // laughing with the whole head: a wide D with a row of top teeth
    case "laugh": {
      const path = () => { g.beginPath(); g.moveTo(x - 56, y - 16); g.lineTo(x + 56, y - 16); g.quadraticCurveTo(x + 50, y + 62, x, y + 64); g.quadraticCurveTo(x - 50, y + 62, x - 56, y - 16); g.closePath(); };
      cave(path);
      g.save(); path(); g.clip(); g.fillStyle = "#fff"; g.fillRect(x - 60, y - 18, 120, 18); g.restore();
      g.strokeStyle = INK; g.lineWidth = 7; path(); g.stroke();
      break;
    }
    case "tiny": g.beginPath(); g.moveTo(x - 7, y + 4); g.lineTo(x + 7, y + 4); g.stroke(); break;
    // a mouth that cannot hold its shape: both lips a ragged line, teeth just showing
    case "gemetar": {
      const path = () => {
        g.beginPath(); g.moveTo(x - 36, y + 4);
        for (let i = 1; i <= 8; i++) g.lineTo(x - 36 + i * 9, y - 4 + (i % 2 ? -6 : 3));
        for (let i = 7; i >= 0; i--) g.lineTo(x - 36 + i * 9, y + 22 + (i % 2 ? 7 : -2));
        g.closePath();
      };
      g.fillStyle = "#5a1f22"; path(); g.fill();
      g.save(); path(); g.clip(); g.fillStyle = "#fff"; g.fillRect(x - 40, y - 12, 80, 13); g.restore();
      g.strokeStyle = INK; g.lineWidth = 6; path(); g.stroke();
      break;
    }
    // a scream: tall, top teeth, the tongue far down
    case "jerit": {
      const path = () => { g.beginPath(); g.moveTo(x - 38, y - 22); g.quadraticCurveTo(x, y - 34, x + 38, y - 22); g.quadraticCurveTo(x + 44, y + 74, x, y + 82); g.quadraticCurveTo(x - 44, y + 74, x - 38, y - 22); g.closePath(); };
      g.fillStyle = "#4a161a"; path(); g.fill();
      g.save(); path(); g.clip();
      g.fillStyle = "#e46a72"; g.beginPath(); g.ellipse(x, y + 66, 26, 18, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#fff"; g.fillRect(x - 44, y - 36, 88, 24);
      g.restore();
      g.strokeStyle = INK; g.lineWidth = 7; path(); g.stroke();
      break;
    }
    case "drool": {
      cave(() => { g.beginPath(); g.ellipse(x, y + 6, 20, 15, 0, 0, Math.PI * 2); });
      g.fillStyle = "rgba(150,205,245,0.95)"; g.beginPath(); g.roundRect(x + 8, y + 14, 10, 44, 5); g.fill();
      break;
    }
  }
  g.restore();
}

function brow(g: CanvasRenderingContext2D, x: number, y: number, side: number, tilt: number, color: string, thick: number) {
  g.save(); g.translate(x, y);
  // (the sign was the other way round until 17 Des 2026: "sedih" came out with angry brows and "kesal" with sad ones)
  g.rotate(side * tilt * 0.6);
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
  // (the loud expressions are drawn a size bigger still: they have to read in a wide shot)
  const big = EXPRS_LUCU.includes(st.expr) ? 1.42 : BESAR_TAKUT[st.expr] ?? 1.2;
  g.translate(256, 280); g.scale(big, big); g.translate(-256, -255);
  // blush
  g.fillStyle = "rgba(240,110,120,0.32)";
  const bl = L.blush ?? 1;
  g.beginPath(); g.ellipse(160, 305, 34 * bl, 20 * bl, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(352, 305, 34 * bl, 20 * bl, 0, 0, Math.PI * 2); g.fill();
  if (ex.freckles) { g.fillStyle = "rgba(120,70,40,0.5)"; for (const [fx, fy] of [[150, 290], [168, 300], [140, 304], [362, 290], [344, 300], [372, 304]]) { g.beginPath(); g.arc(fx, fy, 4, 0, Math.PI * 2); g.fill(); } }
  if (L.marks?.includes("bayang")) {
    g.save(); g.resetTransform();
    const gr = g.createLinearGradient(0, S * 0.1, 0, S * 0.66);
    // (lighter under a scream: its eyes are only two ink strokes and must not drown, least of all on dark skin at night)
    const k = st.expr === "teriak" ? 0.55 : 1;
    gr.addColorStop(0, `rgba(34,42,104,${0.52 * k})`); gr.addColorStop(0.55, `rgba(40,50,116,${0.32 * k})`); gr.addColorStop(1, "rgba(40,50,116,0)");
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.restore();
  }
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
  // eye bags only under an eye that is actually open: under a shut, flat or blanked-out eye the two arcs read as a
  // second pair of eyes (user, 17 Des 2026: "ada yg dobel dobel mukanya")
  if (ex.bags && !blink && (L.eye === "open" || L.eye === "half" || L.eye === "sideways" || L.eye === "dot" || L.eye === "wide" || L.eye === "takut" || L.eye === "lirikKa" || L.eye === "lirikKi")) {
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
  const keep: MouthKind[] = ["open", "wail", "gape", "teeth", "laugh", "jerit"];
  mouth(g, st.talk ? (keep.includes(L.mouth) ? L.mouth : "talk") : L.mouth, ex.lipstick);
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
  for (const m of L.marks ?? []) {
    if (m === "pale") { g.save(); g.resetTransform(); const gr = g.createRadialGradient(S / 2, S * 0.52, 20, S / 2, S * 0.52, S * 0.5); gr.addColorStop(0, "rgba(232,238,248,0.55)"); gr.addColorStop(0.7, "rgba(232,238,248,0.3)"); gr.addColorStop(1, "rgba(232,238,248,0)"); g.fillStyle = gr; g.fillRect(0, 0, S, S); g.restore(); }
    if (m === "gloom") {
      g.strokeStyle = "rgba(70,90,160,0.75)"; g.lineWidth = 6; g.lineCap = "round";
      [150, 172, 194, 216, 300, 322, 344, 366].forEach((x, i) => { g.beginPath(); g.moveTo(x, 120); g.lineTo(x, 150 + (i % 3) * 16); g.stroke(); });
    }
    if (m === "vein") {
      g.strokeStyle = "#e5283c"; g.lineWidth = 9; g.lineCap = "round";
      const vx = 372, vy = 150;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.moveTo(vx + sx * 22, vy + sy * 6); g.quadraticCurveTo(vx + sx * 6, vy + sy * 6, vx + sx * 6, vy + sy * 22); g.stroke(); }
    }
    if (m === "hatch") {
      g.strokeStyle = "rgba(225,70,95,0.8)"; g.lineWidth = 5; g.lineCap = "round";
      for (const cx of [160, 352]) for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(cx + i * 13 - 6, 318); g.lineTo(cx + i * 13 + 6, 294); g.stroke(); }
    }
    if (m === "joy") {
      g.fillStyle = "rgba(110,185,245,0.95)";
      for (const [tx, ty, r] of [[140, 232, -0.7], [372, 232, 0.7]] as [number, number, number][]) { g.save(); g.translate(tx, ty); g.rotate(r); g.beginPath(); g.ellipse(0, 0, 9, 17, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  cache.set(key, t);
  return t;
}
