// "Penampakan": the apparition for Kos Bu Endang Season 2, in the Warga Bantal house style (wide pillow head, a face
// painted on the front) but built on its own: no legs, no sandals, a gown that fades out above the floor.
//
// User, 19 Des 2026, about S2 Ep 3: "bolanya ganti penampakan beneran aja. bikin dulu karakternya". The same day the
// user sent three reference reels ("Pemeriksaan Mata Terakhir", an original 2D series by another creator). What those
// do well is taken as a principle, not copied: the frightening figure is drawn like everybody else, stands perfectly
// still, and smiles. So none of these is a monster. Three candidates, for the user to choose from:
//   putih    a woman in a long white gown, black hair down over half her face (the folk "sosok putih")
//   emak     an old woman in kebaya and jarik, hair in a bun: the late Emak from the photo in Bu Endang's room
//   bayangan only a black shape with two pale eyes
// Each has three faces: kosong (nothing behind the eyes), senyum (the still smile), jerit (mouth open).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Varian = "putih" | "emak" | "bayangan";
export type Raut = "kosong" | "senyum" | "jerit";
export const VARIAN: Varian[] = ["putih", "emak", "bayangan"];

const HD = { w: 1.18, h: 0.98, d: 0.92, r: 0.36 };
const FOOT = 0.61, NECK = 0.68, SHOULDER = { x: 0.41, y: 0.58 };
const KULIT: Record<Varian, string> = { putih: "#dcdfe8", emak: "#d2c7b8", bayangan: "#0b0d18" };

let RAMP: THREE.DataTexture | null = null;
const ramp = () => {
  if (RAMP) return RAMP;
  RAMP = new THREE.DataTexture(new Uint8Array([110, 110, 110, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  RAMP.minFilter = RAMP.magFilter = THREE.NearestFilter;
  RAMP.needsUpdate = true;
  return RAMP;
};
type MatOpt = { map?: THREE.Texture; alphaMap?: THREE.Texture; emissive?: string; ei?: number; side?: THREE.Side };
const toon = (color: string, o: MatOpt = {}) => new THREE.MeshToonMaterial({
  color, gradientMap: ramp(), map: o.map ?? null, alphaMap: o.alphaMap ?? null, transparent: !!o.alphaMap,
  emissive: new THREE.Color(o.emissive ?? "#000000"), emissiveIntensity: o.ei ?? 0, side: o.side ?? THREE.FrontSide,
});
const rbox = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2, h / 2, d / 2) - 1e-4);
const put = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  return o;
};
const canvasTex = (size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, color = true) => {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d")!, size);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

// ---------- the face ----------
const WAJAH = new Map<string, THREE.CanvasTexture>();
const wajah = (v: Varian, raut: Raut) => {
  const key = `${v}|${raut}`;
  if (WAJAH.has(key)) return WAJAH.get(key)!;
  const t = canvasTex(512, (g, S) => {
    const xL = 184, xR = 328, ey = 270, my = 372;
    g.fillStyle = KULIT[v]; g.fillRect(0, 0, S, S);
    g.lineCap = "round"; g.lineJoin = "round";
    if (v === "bayangan") {
      // nothing but the eyes: pale, round, a little too far apart
      for (const x of [xL - 8, xR + 8]) {
        const gr = g.createRadialGradient(x, ey, 4, x, ey, 60);
        gr.addColorStop(0, "rgba(225,235,255,0.55)"); gr.addColorStop(1, "rgba(225,235,255,0)");
        g.fillStyle = gr; g.fillRect(x - 70, ey - 70, 140, 140);
        g.fillStyle = "#f2f6ff"; g.beginPath(); g.ellipse(x, ey, raut === "jerit" ? 30 : 24, raut === "jerit" ? 34 : 24, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#08090f"; g.beginPath(); g.arc(x, ey, 5, 0, Math.PI * 2); g.fill();
      }
      if (raut !== "kosong") {
        g.strokeStyle = "#f2f6ff"; g.fillStyle = "#f2f6ff"; g.lineWidth = 7;
        if (raut === "senyum") { g.beginPath(); g.arc(S / 2, my - 46, 78, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
        else { g.beginPath(); g.ellipse(S / 2, my + 14, 34, 62, 0, 0, Math.PI * 2); g.fill(); }
      }
      return;
    }
    const INK = v === "putih" ? "#14131c" : "#2a211c";
    // sunken sockets: the skin goes dark round the eyes
    for (const x of [xL, xR]) {
      const gr = g.createRadialGradient(x, ey, 10, x, ey, v === "putih" ? 92 : 70);
      gr.addColorStop(0, v === "putih" ? "rgba(28,26,52,0.78)" : "rgba(60,44,52,0.5)"); gr.addColorStop(1, "rgba(28,26,52,0)");
      g.fillStyle = gr; g.fillRect(x - 100, ey - 100, 200, 200);
    }
    if (v === "emak") {
      // an old face: lines on the forehead, crow's feet, soft cheeks
      g.strokeStyle = "rgba(90,70,60,0.45)"; g.lineWidth = 4;
      for (const y of [168, 188]) { g.beginPath(); g.moveTo(190, y); g.quadraticCurveTo(256, y - 8, 322, y); g.stroke(); }
      for (const side of [-1, 1]) for (const a of [-0.35, 0, 0.35]) {
        const x0 = (side < 0 ? xL : xR) + side * 44;
        g.beginPath(); g.moveTo(x0, ey); g.lineTo(x0 + side * 22, ey + Math.sin(a) * 30); g.stroke();
      }
      g.fillStyle = "rgba(190,120,120,0.22)";
      for (const x of [150, 362]) { g.beginPath(); g.ellipse(x, 330, 40, 24, 0, 0, Math.PI * 2); g.fill(); }
    }
    g.fillStyle = INK; g.strokeStyle = INK;
    if (raut === "senyum" && v === "emak") {
      // the smile from the photo, eyes shut in two arcs. It never changes: that is the point
      g.lineWidth = 12;
      for (const x of [xL, xR]) { g.beginPath(); g.arc(x, ey + 12, 26, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
    } else {
      for (const x of [xL, xR]) {
        const wide = raut === "jerit" ? 1.25 : 1;
        g.beginPath(); g.ellipse(x, ey, 27 * wide, 36 * wide, 0, 0, Math.PI * 2); g.fill();
        // one small dead glint, low in the eye
        g.fillStyle = "rgba(235,240,255,0.9)"; g.beginPath(); g.arc(x + 6, ey + 10, raut === "kosong" ? 3.5 : 5, 0, Math.PI * 2); g.fill();
        g.fillStyle = INK;
      }
    }
    if (v === "putih") {
      // dark tracks down from the eyes
      g.strokeStyle = "rgba(24,22,44,0.5)"; g.lineWidth = 7;
      for (const [x, len] of [[xL - 6, 96], [xL + 10, 60], [xR + 4, 110], [xR - 12, 54]]) { g.beginPath(); g.moveTo(x, ey + 34); g.lineTo(x, ey + 34 + len); g.stroke(); }
      g.strokeStyle = INK;
    }
    // mouth
    g.lineWidth = 9;
    if (raut === "kosong") { g.beginPath(); g.moveTo(S / 2 - 30, my); g.quadraticCurveTo(S / 2, my + 6, S / 2 + 30, my - 2); g.stroke(); }
    if (raut === "senyum") {
      // too wide, and it does not reach the eyes
      g.beginPath(); g.arc(S / 2, my - 62, 92, Math.PI * 0.22, Math.PI * 0.78); g.stroke();
      if (v === "emak") {
        g.fillStyle = "#3a1d22"; g.beginPath(); g.moveTo(S / 2 - 62, my - 6); g.quadraticCurveTo(S / 2, my + 44, S / 2 + 62, my - 6); g.quadraticCurveTo(S / 2, my + 14, S / 2 - 62, my - 6); g.fill();
      }
    }
    if (raut === "jerit") {
      g.fillStyle = "#0d0b14"; g.beginPath(); g.ellipse(S / 2, my + 22, 40, 76, 0, 0, Math.PI * 2); g.fill();
    }
  });
  WAJAH.set(key, t);
  return t;
};

/** opaque down to about the knees, then gone, with a torn hem */
const hemAlpha = () => canvasTex(256, (g, s) => {
  const gr = g.createLinearGradient(0, 0, 0, s);
  gr.addColorStop(0, "#fff"); gr.addColorStop(0.52, "#fff"); gr.addColorStop(0.86, "#3a3a3a"); gr.addColorStop(1, "#000");
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
  g.fillStyle = "#000";
  for (let i = 0; i < 16; i++) { const x = (i / 16) * s; g.beginPath(); g.moveTo(x, s); g.lineTo(x + s / 32, s * (0.78 + (i % 3) * 0.05)); g.lineTo(x + s / 16, s); g.fill(); }
}, false);
const batik = () => canvasTex(256, (g, s) => {
  g.fillStyle = "#4a3324"; g.fillRect(0, 0, s, s);
  g.strokeStyle = "#c9a56a"; g.lineWidth = 3;
  for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * 40, 0); g.lineTo(i * 40 + s, s); g.stroke(); }
  g.fillStyle = "#c9a56a";
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { g.beginPath(); g.arc(x * 44 + (y % 2) * 22 + 10, y * 44 + 16, 5, 0, Math.PI * 2); g.fill(); }
});

export class Penampakan {
  root = new THREE.Group();
  body = new THREE.Group();
  head = new THREE.Group();
  arms: { pivot: THREE.Group; fore: THREE.Group; side: number }[] = [];
  private sway: THREE.Object3D[] = [];
  private locks: THREE.Object3D[] = [];
  private faceMat: THREE.Material & { map: THREE.Texture | null };
  varian: Varian;

  constructor(varian: Varian = "putih", scale = 1) {
    this.varian = varian;
    this.root.scale.setScalar(scale);
    this.root.add(this.body);
    this.body.position.y = FOOT;
    const hitam = varian === "bayangan";
    const glow = hitam ? { } : { emissive: varian === "putih" ? "#8088a4" : "#6a5a52", ei: varian === "putih" ? 0.24 : 0.16 };
    // her skin carries more of its own light than her clothes: in a dark room the face is what has to be found
    const wajahGlow = hitam ? { } : varian === "emak" ? { emissive: "#8a7f76", ei: 0.42 } : glow;
    const skin = toon(KULIT[varian], wajahGlow);
    const kain = toon(hitam ? "#0b0d18" : varian === "putih" ? "#ecedf2" : "#6b4a3c", glow);

    // ---- gown / kebaya ----
    const alpha = hemAlpha();
    const gownMat = varian === "emak"
      ? toon("#ffffff", { map: batik(), alphaMap: alpha, side: THREE.DoubleSide, emissive: "#6a5a52", ei: 0.12 })
      : toon(hitam ? "#0b0d18" : "#ecedf2", { alphaMap: alpha, side: THREE.DoubleSide, ...glow });
    if (varian === "emak") {
      this.body.add(put(rbox(0.8, 0.74, 0.54, 0.22), kain, 0, 0.36, 0));
      // the kebaya's front edge and a small brooch
      this.body.add(put(rbox(0.06, 0.6, 0.02, 0.01), toon("#4a3024"), 0, 0.36, 0.275));
      this.body.add(put(new THREE.SphereGeometry(0.045, 12, 10), toon("#d9b25a", { emissive: "#d9b25a", ei: 0.25 }), 0, 0.5, 0.29));
      const kainJarik = put(new THREE.CylinderGeometry(0.4, 0.36, 1.3, 30, 1, true), gownMat, 0, -0.55, 0);
      kainJarik.scale.z = 0.72; this.body.add(kainJarik); this.sway.push(kainJarik);
      // selendang over one shoulder
      const sel = put(rbox(0.2, 0.95, 0.06, 0.03), toon("#8c2f3a", { emissive: "#8c2f3a", ei: 0.1 }), -0.24, 0.3, 0.27);
      sel.rotation.z = -0.32; this.body.add(sel);
    } else {
      const gown = put(new THREE.CylinderGeometry(0.34, 0.56, 1.62, 30, 1, true), gownMat, 0, -0.1, 0);
      gown.scale.z = 0.72; this.body.add(gown); this.sway.push(gown);
      this.body.add(put(rbox(0.74, 0.3, 0.5, 0.14), kain, 0, 0.56, 0));        // shoulders
    }

    // ---- arms: long sleeves, hands that hang too low ----
    for (const side of [1, -1]) {
      const pivot = new THREE.Group(), fore = new THREE.Group();
      pivot.position.set(side * SHOULDER.x, SHOULDER.y, 0);
      this.body.add(pivot);
      pivot.add(put(new THREE.CapsuleGeometry(0.115, 0.2, 6, 14), kain, 0, -0.14, 0));
      fore.position.y = -0.3;
      pivot.add(fore);
      fore.add(put(new THREE.CapsuleGeometry(0.105, 0.2, 6, 14), kain, 0, -0.12, 0));
      if (varian !== "emak") {
        const cuff = put(new THREE.CylinderGeometry(0.11, 0.21, 0.34, 18, 1, true), toon(hitam ? "#0b0d18" : "#ecedf2", { side: THREE.DoubleSide, ...glow }), 0, -0.36, 0);
        fore.add(cuff);
      }
      const hand = put(new THREE.SphereGeometry(0.11, 16, 12), skin, 0, varian === "emak" ? -0.32 : -0.5, 0.01);
      hand.scale.set(0.8, 1.45, 0.62);
      fore.add(hand);
      this.arms.push({ pivot, fore, side });
    }

    // ---- head ----
    this.head.position.y = NECK;
    this.body.add(this.head);
    const y0 = HD.h / 2 - 0.03;
    const geo = new RoundedBoxGeometry(HD.w, HD.h, HD.d, 7, HD.r);
    const pos = geo.getAttribute("position"), uv = geo.getAttribute("uv");
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / HD.w + 0.5, pos.getY(i) / HD.h + 0.5);
    uv.needsUpdate = true;
    // the shadow's eyes are a light of their own; the others are lit like any face, plus their faint glow
    this.faceMat = hitam ? new THREE.MeshBasicMaterial({ map: wajah(varian, "kosong") }) : toon("#ffffff", { map: wajah(varian, "kosong"), ...wajahGlow });
    this.head.add(put(geo, [skin, skin, skin, skin, this.faceMat, skin], 0, y0, 0));
    this.buildHair(y0);
  }

  private buildHair(y0: number) {
    const add = (o: THREE.Object3D) => { this.head.add(o); return o; };
    if (this.varian === "bayangan") return;
    if (this.varian === "emak") {
      const hair = toon("#e6e6ea", { emissive: "#77777f", ei: 0.18 });
      add(put(rbox(HD.w + 0.05, HD.h * 0.3, HD.d + 0.05, 0.2), hair, 0, y0 + HD.h * 0.36 + 0.06, -0.02));
      add(put(rbox(HD.w + 0.04, HD.h * 0.66, 0.34, 0.15), hair, 0, y0 + 0.1, -HD.d / 2 + 0.15));
      add(put(new THREE.SphereGeometry(0.24, 20, 14), hair, 0, y0 + HD.h * 0.2, -HD.d * 0.56));        // the konde
      const tusuk = add(put(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 8), toon("#d9b25a", { emissive: "#d9b25a", ei: 0.2 }), 0, y0 + HD.h * 0.2, -HD.d * 0.56));
      tusuk.rotation.z = Math.PI / 2 - 0.3;
      return;
    }
    const hair = toon("#0b0a10");
    add(put(rbox(HD.w + 0.08, HD.h * 0.44, HD.d + 0.08, 0.24), hair, 0, y0 + HD.h * 0.3 + 0.07, -0.02));
    // down the back to the knees, and down both sides
    add(put(rbox(HD.w + 0.12, 1.9, 0.24, 0.1), hair, 0, y0 - 0.5, -HD.d / 2 + 0.05));
    for (const side of [1, -1]) add(put(rbox(0.2, 1.55, HD.d * 0.82, 0.09), hair, side * (HD.w / 2 + 0.03), y0 - 0.36, -0.06));
    // over the face: one heavy lock that hides an eye, one thin one on the other side
    const lock = (w: number, h: number, x: number, tilt: number) => {
      const g = new THREE.Group();
      g.position.set(x, y0 + HD.h * 0.5, HD.d / 2 + 0.03);
      g.add(put(rbox(w, h, 0.1, 0.045), hair, 0, -h / 2, 0));
      g.rotation.z = tilt;
      this.head.add(g); this.locks.push(g);
      (g.userData as { tilt: number }).tilt = tilt;
    };
    // (the heavy one ends just past the left eye; the right eye and the mouth stay in the open)
    lock(0.42, 1.45, -0.3, 0.04);
    lock(0.16, 1.3, 0.52, -0.04);
  }

  /** for a face sheet: everything below the neck hidden */
  hanyaKepala() { for (const c of this.body.children) c.visible = c === this.head; }

  setRaut(raut: Raut) {
    const t = wajah(this.varian, raut);
    if (this.faceMat.map !== t) { this.faceMat.map = t; this.faceMat.needsUpdate = true; }
  }

  /** t in seconds. angkat: 0 arms hanging .. 1 reaching forward. tunduk / miring: the head, radians. melayang: metres off the floor */
  setPose(t: number, o: { angkat?: number; tunjuk?: number; tunduk?: number; miring?: number; toleh?: number; melayang?: number } = {}) {
    this.body.position.y = FOOT + (o.melayang ?? 0.24) + Math.sin(t * 1.1) * 0.03;
    this.body.rotation.z = Math.sin(t * 0.6) * 0.012;
    this.head.rotation.set(o.tunduk ?? 0, o.toleh ?? 0, (o.miring ?? 0) + Math.sin(t * 0.5) * 0.01);
    for (const a of this.arms) {
      // tunjuk: the arm on her right (screen-left when she faces the lens) lifts straight out to the side
      const tunjuk = a.side < 0 ? o.tunjuk ?? 0 : 0;
      a.pivot.rotation.set(-(o.angkat ?? 0) * 1.35 + Math.sin(t * 0.8 + a.side) * 0.03, 0, a.side * (0.1 + 1.38 * tunjuk));
      a.fore.rotation.set(-(o.angkat ?? 0) * 0.25, 0, 0);
    }
    this.sway.forEach((g, i) => { g.rotation.z = Math.sin(t * 0.9 + i) * 0.02; g.rotation.x = Math.sin(t * 0.7 + i) * 0.015; });
    this.locks.forEach((g, i) => { g.rotation.z = (g.userData as { tilt: number }).tilt + Math.sin(t * 1.3 + i * 1.7) * 0.03; g.rotation.x = Math.sin(t * 1.1 + i) * 0.02; });
  }
}
