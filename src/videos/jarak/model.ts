// Anime cel-shaded characters for "Jarak Satu Meter": Laras and Arga.
import * as THREE from "three";
import { AnimeFace, AExpr, animeFaceTex } from "./face";
import { RAMP_CLOTH, RAMP_HAIR, RAMP_SKIN, canvasTex, capsuleGeo, cel, hairTex, headGeo, inked, latheGeo, lockGeo, skull } from "./anime";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp;

export type ArmPose = { swing?: number; raise?: number; bend?: number; twist?: number };
export type APose = { turn?: number; lean?: number; bow?: number; headTurn?: number; headNod?: number; headTilt?: number; armL?: ArmPose; armR?: ArmPose; breathe?: number };

type HairSet = { color: string; dark: string; shine: string; build: (h: HairKit) => void };
type HairKit = { lock: (pts: THREE.Vector3[], width: number, thick?: number) => void; group: THREE.Group };

export type AnimeSpec = {
  name: string;
  girl: boolean;
  skin: string;
  face: AnimeFace;
  hair: HairSet;
  outfit: (o: Outfit) => void;
  accessory?: (head: THREE.Group, kit: { ink: typeof inked }) => void;
};

type Outfit = { body: THREE.Group; torso: (mat: THREE.Material) => void; overlay: (mat: THREE.Material, gap: number, grow?: number, top?: number) => void; arms: (upper: THREE.Material, fore: THREE.Material, cuff?: THREE.Material) => void; legs: (mat: THREE.Material) => void; shoes: (mat: THREE.Material, sole: THREE.Material) => void; girl: boolean };

const LINE = "#2b1a1c";

/** sample points of a lock: over the skull from th0 to th1 (radius r0 -> r1, azimuth drifting by sweep), then a fall */
export const lockPath = (phi: number, th0: number, th1: number, o: { r0?: number; r1?: number; sweep?: number; drop?: number; flare?: number; fwd?: number; curl?: number; n?: number } = {}) => {
  const n = o.n ?? 6, pts: THREE.Vector3[] = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    pts.push(skull(lerp(th0, th1, t), phi + (o.sweep ?? 0) * t * t, lerp(o.r0 ?? 0.545, o.r1 ?? 0.545, t)));
  }
  const drop = o.drop ?? 0;
  if (drop > 0) {
    const last = pts[pts.length - 1];
    const out = V(Math.sin(phi), 0, Math.cos(phi)).normalize();
    for (const s of [0.3, 0.62, 1]) {
      const p = last.clone().addScaledVector(out, (o.flare ?? 0.04) * s + (o.curl ?? 0) * s * s).add(V(0, -drop * s, (o.fwd ?? 0) * s));
      pts.push(p);
    }
  }
  return pts;
};

export class AnimeChar {
  root = new THREE.Group();
  body = new THREE.Group();
  head = new THREE.Group();
  headMesh = new THREE.Group();
  armL = new THREE.Group(); armR = new THREE.Group();
  foreL = new THREE.Group(); foreR = new THREE.Group();
  faceMat: THREE.MeshToonMaterial;
  spec: AnimeSpec;
  shoulderY: number;

  constructor(spec: AnimeSpec) {
    this.spec = spec;
    const girl = spec.girl;
    this.root.add(this.body);
    const skin = cel(spec.skin, RAMP_SKIN);
    this.shoulderY = girl ? 4.72 : 4.78;

    // ---- head ----
    const neckTop = girl ? 5.22 : 5.28;
    this.head.position.set(0, neckTop, 0.02);
    this.body.add(this.head);
    this.head.add(this.headMesh);
    this.headMesh.position.set(0, girl ? 0.42 : 0.44, 0.06);
    this.faceMat = cel("#ffffff", RAMP_SKIN, { map: animeFaceTex(spec.face, { expr: "netral" }) });
    const hg = headGeo(girl ? 0.38 : 0.32, girl ? 0.1 : 0.16);
    this.headMesh.add(inked(hg, this.faceMat, 0.011, LINE));
    for (const side of [1, -1]) {
      const ear = inked(new THREE.SphereGeometry(0.075, 16, 12), skin, 0.008, LINE);
      ear.position.set(side * 0.425, -0.11, -0.04);
      ear.scale.set(0.55, 1, 0.8);
      this.headMesh.add(ear);
    }
    // neck
    const neck = inked(new THREE.CylinderGeometry(girl ? 0.105 : 0.125, girl ? 0.12 : 0.145, 0.55, 20), skin, 0.008, LINE);
    neck.position.set(0, neckTop - 0.12, 0);
    this.body.add(neck);

    // ---- hair ----
    const hairMat = cel("#ffffff", RAMP_HAIR, { map: hairTex(spec.hair.color, spec.hair.dark, spec.hair.shine) });
    const capMat = cel(spec.hair.color, RAMP_HAIR);
    const hair = new THREE.Group();
    this.headMesh.add(hair);
    const center = V(0, 0.02, -0.02);
    spec.hair.build({
      group: hair,
      lock: (pts, width, thick) => hair.add(inked(lockGeo(pts, { width, thick, center }), hairMat, 0.0065, LINE)),
    });
    // cap (crown + sides/back) so no scalp shows between locks
    const cap1 = inked(new THREE.SphereGeometry(0.535, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.3), capMat, 0.007, LINE);
    const cap2 = inked(new THREE.SphereGeometry(0.535, 48, 24, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, Math.PI * 0.22, Math.PI * (girl ? 0.42 : 0.36)), capMat, 0.007, LINE);
    for (const c of [cap1, cap2]) { c.position.copy(center); c.scale.set(0.95, 1, 1); hair.add(c); }
    spec.accessory?.(this.headMesh, { ink: inked });

    // ---- body / outfit ----
    const B = this.body;
    const sx = girl ? 0.56 : 0.69;
    const torsoProfile: [number, number][] = girl
      ? [[0.001, 2.86], [0.5, 2.9], [0.57, 3.15], [0.43, 3.78], [0.49, 4.22], [0.5, 4.52], [0.49, 4.76], [0.32, 4.93], [0.14, 5.02], [0.001, 5.04]]
      : [[0.001, 2.86], [0.5, 2.9], [0.54, 3.12], [0.5, 3.72], [0.58, 4.2], [0.68, 4.58], [0.67, 4.82], [0.38, 4.99], [0.16, 5.07], [0.001, 5.09]];
    const outfit: Outfit = {
      body: B, girl,
      torso: (mat) => B.add(inked(latheGeo(torsoProfile, 0.62), mat, 0.012, LINE)),
      overlay: (mat, gap, grow = 0.045, top = 4.9) => {
        const prof = torsoProfile.filter(([, y]) => y <= top + 0.001).map(([r, y]) => [Math.max(0.001, r + grow), y] as [number, number]);
        prof[0] = [0.001, prof[0][1]];
        prof.shift();
        B.add(inked(latheGeo(prof, 0.66, gap), mat, 0.011, LINE));
      },
      arms: (upper, fore, cuff) => {
        for (const [pivot, f, side] of [[this.armL, this.foreL, 1], [this.armR, this.foreR, -1]] as const) {
          pivot.position.set(side * sx, this.shoulderY, 0);
          B.add(pivot);
          const up = inked(capsuleGeo(girl ? 0.13 : 0.16, 0.8), upper, 0.011, LINE);
          up.position.y = -0.48;
          pivot.add(up);
          f.position.y = -0.98;
          pivot.add(f);
          const fo = inked(capsuleGeo(girl ? 0.11 : 0.135, 0.72), fore, 0.01, LINE);
          fo.position.y = -0.42;
          f.add(fo);
          if (cuff) { const c = inked(new THREE.CylinderGeometry(0.15, 0.15, 0.14, 20), cuff, 0.01, LINE); c.position.y = -0.08; f.add(c); }
          const hand = inked(new THREE.SphereGeometry(girl ? 0.13 : 0.15, 20, 14), skin, 0.009, LINE);
          hand.position.set(0, -0.9, 0.01);
          hand.scale.set(0.78, 1.25, 0.55);
          f.add(hand);
          const thumb = inked(capsuleGeo(0.035, 0.08), skin, 0.006, LINE);
          thumb.position.set(side * -0.06, -0.86, 0.06);
          thumb.rotation.z = side * 0.5;
          f.add(thumb);
        }
      },
      legs: (mat) => {
        const prof: [number, number][] = girl
          ? [[0.001, 0.2], [0.12, 0.24], [0.14, 0.9], [0.18, 1.55], [0.25, 2.3], [0.28, 2.95], [0.001, 3.05]]
          : [[0.001, 0.2], [0.14, 0.24], [0.16, 0.95], [0.2, 1.6], [0.27, 2.35], [0.3, 2.95], [0.001, 3.05]];
        for (const side of [1, -1]) {
          const l = inked(latheGeo(prof, 1), mat, 0.012, LINE);
          l.position.x = side * (girl ? 0.24 : 0.27);
          B.add(l);
        }
      },
      shoes: (mat, sole) => {
        for (const side of [1, -1]) {
          const s = inked(new THREE.SphereGeometry(0.23, 24, 16), mat, 0.01, LINE);
          s.position.set(side * (girl ? 0.25 : 0.28), 0.14, 0.08);
          s.scale.set(girl ? 0.82 : 0.9, 0.62, 1.55);
          B.add(s);
          const so = inked(new THREE.CylinderGeometry(0.23, 0.23, 0.06, 24), sole, 0.008, LINE);
          so.position.set(side * (girl ? 0.25 : 0.28), 0.04, 0.08);
          so.scale.set(girl ? 0.85 : 0.92, 1, 1.6);
          B.add(so);
        }
      },
    };
    spec.outfit(outfit);
  }

  /** hide everything below the hips (for bust shots stacked in a grid) */
  bustOnly() {
    this.root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    for (const c of [...this.body.children]) {
      box.setFromObject(c);
      if (box.max.y - this.root.position.y < 3.12) c.visible = false;
    }
  }

  setFace(expr: AExpr, talk = false, blink = false) {
    const t = animeFaceTex(this.spec.face, { expr, talk, blink });
    if (this.faceMat.map !== t) { this.faceMat.map = t; this.faceMat.needsUpdate = true; }
  }

  setPose(p: APose) {
    this.root.rotation.y = p.turn ?? 0;
    // bow pivots at the hips (y 2.9), not the feet
    const bw = p.bow ?? 0;
    this.body.rotation.set(bw, 0, p.lean ?? 0);
    this.body.position.set(0, 2.9 * (1 - Math.cos(bw)), -2.9 * Math.sin(bw));
    this.body.scale.set(1, 1 + (p.breathe ?? 0) * 0.006, 1);
    this.head.rotation.set(p.headNod ?? 0, p.headTurn ?? 0, p.headTilt ?? 0, "YXZ");
    const arm = (g: THREE.Group, f: THREE.Group, a: ArmPose | undefined, side: number) => {
      g.rotation.set(-(a?.swing ?? 0), side * (a?.twist ?? 0), side * (0.1 + (a?.raise ?? 0)));
      f.rotation.set(-(a?.bend ?? 0.08), 0, 0);
    };
    arm(this.armL, this.foreL, p.armL, 1);
    arm(this.armR, this.foreR, p.armR, -1);
  }
}

// ---------- cloth textures ----------
export const knit = (base: string, rib: string) => canvasTex(256, 256, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = rib; g.lineWidth = 2;
  for (let x = 0; x < 256; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
}, true);
export const plaid = (base: string, a: string, b: string) => canvasTex(256, 256, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.globalAlpha = 0.5; g.fillStyle = a;
  for (let i = 0; i < 4; i++) { g.fillRect(i * 64, 0, 22, 256); g.fillRect(0, i * 64, 256, 22); }
  g.globalAlpha = 0.8; g.fillStyle = b;
  for (let i = 0; i < 4; i++) { g.fillRect(i * 64 + 40, 0, 4, 256); g.fillRect(0, i * 64 + 40, 256, 4); }
  g.globalAlpha = 1;
}, true);
/** torso texture with a neckline painted at the front (lathe u = 0.5 is the front) */
export const topTex = (base: string, neck: "v" | "crew", trim: string, extra?: (g: CanvasRenderingContext2D) => void) => canvasTex(1024, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = trim; g.strokeStyle = trim;
  // lathe v: 0 at the hem (bottom), 1 at the neck; canvas y = (1 - v) * 512
  if (neck === "v") {
    g.lineWidth = 10;
    g.beginPath(); g.moveTo(512 - 70, 0); g.lineTo(512, 120); g.lineTo(512 + 70, 0); g.stroke();
    g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(512 - 150, 230, 90, 70);
  } else {
    g.lineWidth = 9; g.beginPath(); g.ellipse(512, 0, 90, 34, 0, 0, Math.PI); g.stroke();
  }
  extra?.(g);
});

// ---------- cast ----------
const SKIN_LARAS = "#f1c9a5";
const SKIN_ARGA = "#dcab84";

export const LARAS: AnimeSpec = {
  name: "Laras",
  girl: true,
  skin: SKIN_LARAS,
  face: { skin: SKIN_LARAS, iris: ["#3a2116", "#c88a4e"], lash: "#2a1612", brow: "#4a2c22", lip: "#d9707a", style: "cewek" },
  hair: {
    color: "#4a2c24", dark: "#2c1814", shine: "#8a5a46",
    build: ({ lock }) => {
      // side-swept bangs (parting on her right)
      const bangs = 9;
      for (let i = 0; i < bangs; i++) {
        const t = i / (bangs - 1);
        const phi = lerp(-0.85, 0.8, t);
        const end = 1.38 + Math.sin(t * Math.PI) * 0.1 + (i % 2) * 0.05;
        lock(lockPath(phi - 0.15, 0.1, end, { r0: 0.55, r1: 0.5, sweep: 0.32 }), 0.13 + (i % 3) * 0.015, 0.045);
      }
      // face-framing locks
      for (const side of [1, -1]) {
        lock(lockPath(side * 0.92, 0.45, 1.62, { r0: 0.55, r1: 0.53, drop: 0.85, flare: 0.03, fwd: 0.1, curl: -0.02 }), 0.12, 0.05);
        lock(lockPath(side * 1.12, 0.4, 1.65, { r0: 0.55, r1: 0.56, drop: 1.0, flare: 0.05, fwd: 0.04 }), 0.15, 0.05);
      }
      // long back hair
      const back = 15;
      for (let i = 0; i < back; i++) {
        const t = i / (back - 1);
        const phi = lerp(1.32, Math.PI * 2 - 1.32, t);
        const len = 1.45 + Math.sin(t * Math.PI) * 0.25 + (i % 2) * 0.08;
        lock(lockPath(phi, 0.25, 1.75, { r0: 0.55, r1: 0.585, drop: len, flare: 0.07, curl: -0.06 }), 0.19, 0.06);
      }
      // crown volume
      for (let i = 0; i < 5; i++) lock(lockPath(-0.5 + i * 0.6 + Math.PI, 0.05, 1.2, { r0: 0.55, r1: 0.575 }), 0.2, 0.06);
    },
  },
  outfit: (o) => {
    const scrub = cel("#ffffff", RAMP_CLOTH, { map: topTex("#79c3bd", "v", "#5aa7a1") });
    o.torso(scrub);
    const cardi = cel("#ffffff", RAMP_CLOTH, { map: knit("#f2e3c8", "#e2cfae"), side: THREE.DoubleSide });
    o.overlay(cardi, 0.85, 0.05, 4.95);
    const sleeve = cel("#ffffff", RAMP_CLOTH, { map: knit("#f2e3c8", "#e2cfae") });
    o.arms(sleeve, sleeve);
    o.legs(cel("#6fb5af", RAMP_CLOTH));
    o.shoes(cel("#fbfaf7", RAMP_CLOTH), cel("#d9d6cf", RAMP_CLOTH));
    // ID card on a lanyard (no logo)
    const card = inked(new THREE.BoxGeometry(0.2, 0.28, 0.015), cel("#ffffff", RAMP_CLOTH, { map: canvasTex(128, 180, (g) => {
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 180);
      g.fillStyle = "#79c3bd"; g.fillRect(0, 0, 128, 34);
      g.fillStyle = "#e9d8c8"; g.fillRect(34, 46, 60, 70);
      g.fillStyle = "#9aa"; g.fillRect(20, 128, 88, 10); g.fillRect(30, 146, 68, 8);
    }) }), 0.006, LINE);
    card.position.set(0.16, 4.12, 0.33);
    card.rotation.set(-0.12, 0.05, 0.05);
    o.body.add(card);
    const strap = inked(new THREE.TorusGeometry(0.36, 0.014, 6, 40, Math.PI * 0.9), cel("#3f7f9c", RAMP_CLOTH), 0.004, LINE);
    strap.position.set(0.05, 4.62, 0.12);
    strap.rotation.set(Math.PI / 2 + 0.55, 0, Math.PI * 1.05);
    o.body.add(strap);
  },
  accessory: (head, { ink }) => {
    // little yellow flower clip above her left ear
    const clip = new THREE.Group();
    const petal = cel("#f6c945", RAMP_CLOTH);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const p = ink(new THREE.SphereGeometry(0.045, 12, 10), petal, 0.005, LINE);
      p.position.set(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0);
      p.scale.set(1, 1, 0.5);
      clip.add(p);
    }
    clip.add(ink(new THREE.SphereGeometry(0.03, 10, 8), cel("#f08a5d", RAMP_CLOTH), 0.004, LINE));
    const at = skull(0.95, 1.05, 0.6);
    clip.position.copy(at);
    clip.lookAt(at.clone().multiplyScalar(2));
    head.add(clip);
  },
};

export const ARGA: AnimeSpec = {
  name: "Arga",
  girl: false,
  skin: SKIN_ARGA,
  face: { skin: SKIN_ARGA, iris: ["#24140f", "#7a4a2c"], lash: "#1f1210", brow: "#22140f", lip: "#b8605a", style: "cowok", mole: [-0.235, -0.2] },
  hair: {
    color: "#1f1a20", dark: "#100c10", shine: "#4a4258",
    build: ({ lock }) => {
      // messy bangs falling over the forehead
      const bangs = 8;
      for (let i = 0; i < bangs; i++) {
        const t = i / (bangs - 1);
        const phi = lerp(-0.78, 0.78, t);
        const end = 1.32 + (i % 3) * 0.09 + Math.sin(t * 7) * 0.04;
        lock(lockPath(phi * 0.9, 0.12, end, { r0: 0.56, r1: 0.51, sweep: (t - 0.5) * 0.3 + 0.08 }), 0.14, 0.05);
      }
      // side spikes (stop above the ears)
      for (const side of [1, -1]) for (let k = 0; k < 3; k++) {
        const phi = side * (1.0 + k * 0.28);
        lock(lockPath(phi, 0.35, 1.5 + k * 0.06, { r0: 0.56, r1: 0.575, drop: 0.12, flare: 0.08 }), 0.15, 0.05);
      }
      // back + nape flicks
      for (let i = 0; i < 9; i++) {
        const phi = lerp(1.85, Math.PI * 2 - 1.85, i / 8);
        lock(lockPath(phi, 0.25, 1.95, { r0: 0.56, r1: 0.55, drop: 0.12, flare: 0.1 }), 0.2, 0.06);
      }
      // crown volume, swept back
      for (let i = 0; i < 6; i++) lock(lockPath(-0.9 + i * 0.36, 0.02, 0.9, { r0: 0.57, r1: 0.6, sweep: 0.0 }), 0.2, 0.07);
      for (let i = 0; i < 4; i++) lock(lockPath(Math.PI - 0.6 + i * 0.4, 0.05, 1.3, { r0: 0.57, r1: 0.6 }), 0.22, 0.07);
    },
  },
  outfit: (o) => {
    const tee = cel("#ffffff", RAMP_CLOTH, { map: topTex("#f7f5f0", "crew", "#dedad0") });
    o.torso(tee);
    const fl = plaid("#2f5d50", "#1d3b33", "#c9b26a");
    const flannel = cel("#ffffff", RAMP_CLOTH, { map: fl, side: THREE.DoubleSide });
    o.overlay(flannel, 0.62, 0.05, 5.0);
    o.arms(cel("#ffffff", RAMP_CLOTH, { map: fl }), cel(SKIN_ARGA, RAMP_SKIN), cel("#ffffff", RAMP_CLOTH, { map: fl }));
    o.legs(cel("#2d3550", RAMP_CLOTH));
    o.shoes(cel("#f4f2ee", RAMP_CLOTH), cel("#2a2a2e", RAMP_CLOTH));
  },
  accessory: (head, { ink }) => {
    // pencil tucked behind his right ear (he draws)
    const pencil = new THREE.Group();
    const body = ink(new THREE.CylinderGeometry(0.018, 0.018, 0.32, 6), cel("#f2c23a", RAMP_CLOTH), 0.004, LINE);
    pencil.add(body);
    const tip = ink(new THREE.ConeGeometry(0.018, 0.05, 6), cel("#e8c9a0", RAMP_CLOTH), 0.003, LINE);
    tip.position.y = 0.185;
    pencil.add(tip);
    const eraser = ink(new THREE.CylinderGeometry(0.019, 0.019, 0.04, 8), cel("#e88a9a", RAMP_CLOTH), 0.003, LINE);
    eraser.position.y = -0.18;
    pencil.add(eraser);
    pencil.position.set(-0.43, 0.0, -0.05);
    pencil.rotation.set(0.0, 0, 1.25);
    head.add(pencil);
  },
};

export const JCAST = [LARAS, ARGA];
