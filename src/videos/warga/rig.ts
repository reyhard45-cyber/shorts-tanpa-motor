// "Warga Bantal" character rig: chunky toy people built from rounded boxes and capsules.
// House style: wide pillow head (~45% of height) with a painted face, stubby body, mitten hands,
// everyone in sandal jepit. Toon-ramp shading, soft shadows, no outlines.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Expr, FaceSpec, faceTexture } from "./face";
import { KanvasMuka, Muka } from "./wajah";

// ---------- materials ----------
let RAMP: THREE.DataTexture | null = null;
const ramp = () => {
  if (RAMP) return RAMP;
  const d = new Uint8Array([120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]);
  RAMP = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  RAMP.minFilter = RAMP.magFilter = THREE.NearestFilter;
  RAMP.needsUpdate = true;
  return RAMP;
};
const MATS = new Map<string, THREE.MeshToonMaterial>();
export const toon = (color: string, opts: { map?: THREE.Texture; side?: THREE.Side; key?: string; transparent?: boolean; opacity?: number } = {}) => {
  const key = opts.key ?? `${color}|${opts.side ?? 0}|${opts.opacity ?? 1}`;
  if (!opts.map && MATS.has(key)) return MATS.get(key)!;
  const m = new THREE.MeshToonMaterial({ color, gradientMap: ramp(), map: opts.map ?? null, side: opts.side ?? THREE.FrontSide, transparent: !!opts.transparent, opacity: opts.opacity ?? 1 });
  if (!opts.map) MATS.set(key, m);
  return m;
};

const GEO = new Map<string, THREE.BufferGeometry>();
export const rbox = (w: number, h: number, d: number, r: number, seg = 5) => {
  const k = `rb|${w}|${h}|${d}|${r}|${seg}`;
  if (!GEO.has(k)) GEO.set(k, new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2) - 1e-4));
  return GEO.get(k)!;
};
/** rounded box whose UVs are a straight front projection (x,y), so a face texture keeps its proportions */
const faceBox = (w: number, h: number, d: number, r: number) => {
  const k = `fb|${w}|${h}|${d}|${r}`;
  if (!GEO.has(k)) {
    const g = new RoundedBoxGeometry(w, h, d, 7, r);
    const pos = g.getAttribute("position");
    const uv = g.getAttribute("uv");
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
    uv.needsUpdate = true;
    GEO.set(k, g);
  }
  return GEO.get(k)!;
};
const capsule = (r: number, len: number) => {
  const k = `cap|${r}|${len}`;
  if (!GEO.has(k)) GEO.set(k, new THREE.CapsuleGeometry(r, len, 6, 16));
  return GEO.get(k)!;
};
export const sphere = (r: number) => {
  const k = `sph|${r}`;
  if (!GEO.has(k)) GEO.set(k, new THREE.SphereGeometry(r, 24, 16));
  return GEO.get(k)!;
};
export const cyl = (rt: number, rb_: number, h: number, seg = 28, open = false) => {
  const k = `cyl|${rt}|${rb_}|${h}|${seg}|${open}`;
  if (!GEO.has(k)) GEO.set(k, new THREE.CylinderGeometry(rt, rb_, h, seg, 1, open));
  return GEO.get(k)!;
};

export const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
};

// ---------- cloth textures ----------
const TEX = new Map<string, THREE.CanvasTexture>();
export const clothTex = (key: string, draw: (g: CanvasRenderingContext2D, s: number) => void, size = 256) => {
  if (TEX.has(key)) return TEX.get(key)!;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d")!, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  TEX.set(key, t);
  return t;
};

export const stripes = (a: string, b: string, n = 4) => clothTex(`str|${a}|${b}|${n}`, (g, s) => {
  g.fillStyle = a; g.fillRect(0, 0, s, s);
  g.fillStyle = b; for (let i = 0; i < n; i++) g.fillRect(0, (i + 0.5) * (s / n), s, s / n / 2.4);
});
export const flowers = (base: string, petal: string, dot: string) => clothTex(`flw|${base}|${petal}|${dot}`, (g, s) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  const pts = [[0.2, 0.2], [0.7, 0.3], [0.4, 0.65], [0.88, 0.8], [0.1, 0.85], [0.6, 0.95]];
  for (const [u, v] of pts) {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      g.fillStyle = petal; g.beginPath(); g.ellipse(u * s + Math.cos(a) * 11, v * s + Math.sin(a) * 11, 8, 6, a, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = dot; g.beginPath(); g.arc(u * s, v * s, 6, 0, Math.PI * 2); g.fill();
  }
});
export const tartan = (base: string, a: string, b: string) => clothTex(`tar|${base}|${a}|${b}`, (g, s) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  g.globalAlpha = 0.55; g.fillStyle = a;
  for (let i = 0; i < 4; i++) { g.fillRect(i * s / 4, 0, s / 10, s); g.fillRect(0, i * s / 4, s, s / 10); }
  g.globalAlpha = 0.7; g.fillStyle = b;
  for (let i = 0; i < 4; i++) { g.fillRect(i * s / 4 + s / 7, 0, s / 40, s); g.fillRect(0, i * s / 4 + s / 7, s, s / 40); }
  g.globalAlpha = 1;
});

// ---------- spec ----------
export type Hair = "jambul" | "rol" | "peci" | "hijab" | "cepak" | "cepol" | "belah";
export type Prop = "esteh" | "centong" | "kopi" | "kopi4" | "hp" | "layangan" | "kerupuk" | null;
export type Spec = {
  name: string;
  scale?: number;          // overall size (kids ~0.72)
  headScale?: number;      // extra head size on top of scale
  skin: string;
  hair: Hair;
  hairColor: string;
  hijab?: string;
  top: { color: string; tex?: THREE.Texture; sleeve: "short" | "long"; front?: "hoodie" | "koko" | "kerah" | "celemek" | "none"; accent?: string };
  bottom: { kind: "pants" | "shorts" | "sarung" | "daster"; color: string; tex?: THREE.Texture };
  sandal: string;
  glasses?: string;
  prop?: Prop;
  face: FaceSpec;
};

export type ArmPose = { swing?: number; raise?: number; bend?: number };
export type Pose = {
  bob?: number; lean?: number; leanFwd?: number; turn?: number;
  headNod?: number; headTurn?: number; headTilt?: number;
  armL?: ArmPose; armR?: ArmPose; legL?: number; legR?: number;
  squash?: number;
  hair?: number;   // sway of loose strands (cepol) / curtain fringe (belah), radians
};

// body dimensions (unscaled)
const D = {
  footY: 0.61,
  torso: { w: 0.78, h: 0.72, d: 0.52, r: 0.22 },
  head: { w: 1.18, h: 0.98, d: 0.92, r: 0.36 },
  neckY: 0.68,
  shoulder: { x: 0.43, y: 0.58 },
  hip: { x: 0.19, y: 0.06 },
};
export const HEIGHT = D.footY + D.neckY + D.head.h + 0.02;

export class Warga {
  root = new THREE.Group();
  body = new THREE.Group();
  head = new THREE.Group();
  armL = new THREE.Group();
  armR = new THREE.Group();
  foreL = new THREE.Group();
  foreR = new THREE.Group();
  legL = new THREE.Group();
  legR = new THREE.Group();
  handR = new THREE.Group();
  strands: THREE.Group[] = [];
  tea: THREE.Group | null = null;
  faceMat: THREE.MeshToonMaterial;
  spec: Spec;
  private headY = 0;
  private hs = 1;
  private headMesh: THREE.Mesh | null = null;
  private headAsal: Float32Array | null = null;
  private kuping: { m: THREE.Mesh; x: number; sisi: number }[] = [];
  private kanvas: KanvasMuka | null = null;

  constructor(spec: Spec) {
    this.spec = spec;
    const s = spec.scale ?? 1;
    this.root.scale.setScalar(s);
    this.root.add(this.body);
    this.body.position.y = D.footY;

    const skin = toon(spec.skin);
    const top = spec.top.tex ? toon("#ffffff", { map: spec.top.tex }) : toon(spec.top.color);
    const T = D.torso;

    // ---- torso (front face may carry a detail texture) ----
    const front = spec.top.front && spec.top.front !== "none" ? toon("#ffffff", { map: torsoFront(spec) }) : top;
    const torso = mesh(rbox(T.w, T.h, T.d, T.r), [top, top, top, top, front, top], 0, T.h / 2, 0);
    this.body.add(torso);
    if (spec.top.front === "hoodie") {
      const hood = mesh(rbox(0.62, 0.22, 0.3, 0.1), top, 0, T.h - 0.02, -0.2);
      hood.rotation.x = -0.3;
      this.body.add(hood);
    }

    if (spec.top.front === "celemek") {
      // apron that wraps the front: curved bib on the chest + flared skirt from waist to thigh
      const ac = spec.top.accent ?? "#7a4b32";
      const apron = toon(ac, { side: THREE.DoubleSide, key: `apron|${ac}` });
      const bib = mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.34, 20, 1, true, -0.62, 1.24), apron, 0, 0.5, 0);
      bib.scale.z = 0.7; this.body.add(bib);
      const skirt = mesh(new THREE.CylinderGeometry(0.41, 0.47, 0.5, 28, 1, true, -1.15, 2.3), apron, 0, 0.08, 0);
      skirt.scale.z = 0.72; this.body.add(skirt);
      const band = mesh(new THREE.CylinderGeometry(0.415, 0.415, 0.06, 28, 1, true, -1.25, 2.5), toon("#5e3a26", { side: THREE.DoubleSide, key: "apron-band" }), 0, 0.33, 0);
      band.scale.z = 0.72; this.body.add(band);
      this.body.add(mesh(rbox(0.26, 0.14, 0.03, 0.015), toon("#946042"), 0, 0.02, 0.33));
      const bean = mesh(sphere(0.05), toon("#f3e2c6"), 0, 0.5, 0.295);
      bean.scale.set(0.8, 1.1, 0.3); bean.rotation.z = 0.4;
      this.body.add(bean);
      for (const side of [1, -1]) {
        const strap = mesh(rbox(0.05, 0.12, 0.03, 0.012), apron, side * 0.15, 0.71, 0.24);
        strap.rotation.x = -0.5; this.body.add(strap);
        const tie = mesh(rbox(0.05, 0.22, 0.04, 0.02), apron, side * 0.08, 0.2, -T.d / 2 - 0.01);
        tie.rotation.z = side * 0.35; this.body.add(tie);
      }
    }

    // ---- bottoms ----
    const bt = spec.bottom;
    const bottomMat = bt.tex ? toon("#ffffff", { map: bt.tex }) : toon(bt.color);
    if (bt.kind === "sarung" || bt.kind === "daster") {
      const len = bt.kind === "sarung" ? 0.5 : 0.46;
      const skirt = mesh(cyl(0.4, bt.kind === "sarung" ? 0.33 : 0.4, len, 32), bottomMat, 0, 0.08 - len / 2, 0);
      skirt.scale.z = 0.72;
      this.body.add(skirt);
    }

    // ---- arms (shoulder pivot -> upper arm, elbow pivot -> forearm + hand) ----
    const sleeve = spec.top.sleeve === "long" ? top : skin;
    for (const [pivot, fore, side] of [[this.armL, this.foreL, 1], [this.armR, this.foreR, -1]] as const) {
      pivot.position.set(side * D.shoulder.x, D.shoulder.y, 0);
      this.body.add(pivot);
      pivot.add(mesh(capsule(0.115, 0.16), sleeve, 0, -0.12, 0));
      if (spec.top.sleeve === "short") pivot.add(mesh(cyl(0.135, 0.15, 0.17, 20), top, 0, -0.05, 0));
      fore.position.y = -0.24;
      pivot.add(fore);
      fore.add(mesh(capsule(0.11, 0.12), sleeve, 0, -0.1, 0));
      fore.add(mesh(sphere(0.145), skin, 0, -0.27, 0.01));
    }
    this.handR.position.set(0, -0.3, 0.05);
    this.handR.scale.setScalar(1.35);
    this.foreR.add(this.handR);

    // ---- legs + sandal jepit ----
    const legMat = bt.kind === "pants" ? bottomMat : skin;
    const sandal = toon(spec.sandal);
    const sole = toon("#f4efe6");
    for (const [pivot, side] of [[this.legL, 1], [this.legR, -1]] as const) {
      pivot.position.set(side * D.hip.x, D.hip.y, 0);
      this.body.add(pivot);
      pivot.add(mesh(capsule(0.13, 0.22), legMat, 0, -0.2, 0));
      if (bt.kind === "shorts") pivot.add(mesh(cyl(0.16, 0.165, 0.2, 20), bottomMat, 0, -0.08, 0));
      pivot.add(mesh(rbox(0.25, 0.13, 0.34, 0.06), skin, 0, -0.5, 0.05));
      pivot.add(mesh(rbox(0.3, 0.05, 0.42, 0.025), sole, 0, -0.585, 0.05));
      pivot.add(mesh(rbox(0.3, 0.025, 0.42, 0.012), sandal, 0, -0.56, 0.05));
      pivot.add(mesh(rbox(0.27, 0.045, 0.07, 0.02), sandal, 0, -0.46, 0.1));
    }

    // ---- head ----
    const H = D.head;
    const hs = spec.headScale ?? 1;
    this.head.position.y = D.neckY;
    this.head.scale.setScalar(hs);
    this.hs = hs;
    this.body.add(this.head);
    this.headY = H.h / 2 - 0.03;
    this.faceMat = toon("#ffffff", { map: faceTexture(spec.face, { expr: "netral" }) });
    const headMesh = mesh(faceBox(H.w, H.h, H.d, H.r), [skin, skin, skin, skin, this.faceMat, skin], 0, this.headY, 0);
    this.head.add(headMesh);
    this.headMesh = headMesh;
    // ears
    if (spec.hair !== "hijab") for (const side of [1, -1]) {
      const k = mesh(sphere(0.1), skin, side * (H.w / 2 + 0.01), this.headY - 0.02, 0);
      this.head.add(k);
      this.kuping.push({ m: k, x: k.position.x, sisi: side });
    }
    this.buildHair();
    if (spec.glasses) this.buildGlasses(spec.glasses);
    if (spec.prop) this.buildProp(spec.prop);
  }

  private buildHair() {
    const { spec } = this;
    const H = D.head, y0 = this.headY;
    const hair = toon(spec.hairColor);
    const add = (o: THREE.Object3D) => { this.head.add(o); return o; };
    if (spec.hair === "cepol") {
      // smooth cap, side-swept fringe, bun on top with a scrunchie, two loose face-framing strands
      add(mesh(rbox(H.w + 0.06, H.h * 0.4, H.d + 0.06, 0.22), hair, 0, y0 + H.h * 0.3 + 0.06, -0.02));
      add(mesh(rbox(H.w + 0.05, H.h * 0.72, 0.36, 0.16), hair, 0, y0 + 0.06, -H.d / 2 + 0.16));
      for (const side of [1, -1]) add(mesh(rbox(0.16, H.h * 0.62, H.d * 0.7, 0.07), hair, side * (H.w / 2 + 0.01), y0 + 0.08, -0.1));
      const fringe = add(mesh(rbox(0.82, 0.2, 0.2, 0.09), hair, -0.12, y0 + H.h * 0.38, H.d / 2 - 0.02));
      fringe.rotation.set(-0.2, 0, 0.22);
      const fringe2 = add(mesh(rbox(0.42, 0.16, 0.18, 0.07), hair, 0.3, y0 + H.h * 0.44, H.d / 2 - 0.05));
      fringe2.rotation.set(-0.2, 0, -0.12);
      add(mesh(sphere(0.27), hair, 0.0, y0 + H.h * 0.62, -H.d * 0.18));
      const scr = add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 10, 28), toon(spec.hijab ?? "#f2a7b8")));
      scr.position.set(0, y0 + H.h * 0.5, -H.d * 0.18); scr.rotation.x = Math.PI / 2; scr.castShadow = true;
      for (const side of [1, -1]) {
        const g = new THREE.Group();
        g.position.set(side * (H.w / 2 - 0.03), y0 + H.h * 0.28, H.d / 2 - 0.12);
        const st = mesh(rbox(0.1, 0.44, 0.14, 0.05), hair, 0, -0.2, 0);
        g.add(st);
        const tip = mesh(sphere(0.06), hair, side * 0.01, -0.42, 0.0);
        g.add(tip);
        this.head.add(g);
        this.strands.push(g);
      }
    }
    if (spec.hair === "belah") {
      // middle-part "curtain" hair: fluffy cap, short sides, two swooping fringe panels (they sway like cepol strands)
      add(mesh(rbox(H.w + 0.08, H.h * 0.4, H.d + 0.08, 0.24), hair, 0, y0 + H.h * 0.3 + 0.08, -0.02));
      add(mesh(rbox(H.w + 0.04, H.h * 0.62, 0.34, 0.15), hair, 0, y0 + 0.12, -H.d / 2 + 0.15));
      for (const side of [1, -1]) add(mesh(rbox(0.1, H.h * 0.36, H.d * 0.62, 0.05), hair, side * (H.w / 2 + 0.01), y0 + H.h * 0.16, -0.12));
      for (const side of [1, -1]) {
        const g = new THREE.Group();
        g.position.set(side * 0.04, y0 + H.h * 0.5, H.d / 2 - 0.04);
        const panel = mesh(rbox(0.52, 0.22, 0.2, 0.1), hair, side * 0.24, -0.08, 0.0);
        panel.rotation.set(-0.18, 0, side * -0.42);
        g.add(panel);
        const tip = mesh(rbox(0.2, 0.26, 0.15, 0.07), hair, side * 0.47, -0.25, -0.03);
        tip.rotation.set(-0.1, 0, side * -0.18);
        g.add(tip);
        this.head.add(g);
        this.strands.push(g);
      }
    }
    if (spec.hair === "jambul" || spec.hair === "cepak" || spec.hair === "rol") {
      const capH = spec.hair === "cepak" ? 0.28 : 0.36;
      add(mesh(rbox(H.w + 0.05, H.h * capH, H.d + 0.05, 0.2), hair, 0, y0 + H.h * (0.5 - capH / 2) + 0.06, -0.02));
      // back of the head hair
      add(mesh(rbox(H.w + 0.04, H.h * 0.66, 0.34, 0.15), hair, 0, y0 + 0.1, -H.d / 2 + 0.15));
    }
    if (spec.hair === "jambul") {
      const t1 = add(mesh(rbox(0.62, 0.2, 0.36, 0.09), hair, 0.06, y0 + H.h * 0.55, H.d * 0.28));
      t1.rotation.set(-0.55, 0, -0.12);
      const t2 = add(mesh(rbox(0.36, 0.16, 0.26, 0.07), hair, 0.2, y0 + H.h * 0.66, H.d * 0.3));
      t2.rotation.set(-0.85, 0, -0.3);
    }
    if (spec.hair === "cepak") add(mesh(sphere(0.07), hair, -0.12, y0 + H.h * 0.5 + 0.09, -0.1));
    if (spec.hair === "rol") {
      add(mesh(sphere(0.25), hair, 0, y0 + H.h * 0.28, -H.d * 0.55));
      const cols = ["#f28cb6", "#7cc3f0", "#f6d35b"];
      cols.forEach((c, i) => {
        const r = add(mesh(cyl(0.085, 0.085, 0.34, 18), toon(c), (i - 1) * 0.3, y0 + H.h * 0.47 + 0.08, 0.22 - Math.abs(i - 1) * 0.06));
        r.rotation.z = Math.PI / 2;
        r.rotation.y = (i - 1) * 0.25;
      });
    }
    if (spec.hair === "peci") {
      const p = add(mesh(cyl(0.45, 0.47, 0.24, 36), toon("#1c1a22"), 0, y0 + H.h * 0.5 + 0.05, -0.02));
      p.scale.z = 0.78;
      // grey temples
      for (const side of [1, -1]) add(mesh(rbox(0.1, 0.26, 0.4, 0.04), hair, side * (H.w / 2 - 0.0), y0 + 0.1, -0.1));
    }
    if (spec.hair === "hijab") {
      const c = spec.hijab ?? "#9cc5a1";
      const outer = toon(c, { side: THREE.DoubleSide, key: `hij|${c}` });
      const hidden = new THREE.MeshBasicMaterial({ visible: false });
      add(mesh(rbox(H.w * 1.1, H.h * 1.1, H.d * 1.08, H.r * 1.15, 7), [outer, outer, outer, outer, hidden, outer], 0, y0 + 0.02, -0.03));
      // chin band + drape over shoulders and chest
      const band = add(mesh(rbox(H.w * 0.98, 0.18, H.d * 0.9, 0.09), toon(c), 0, y0 - H.h / 2 - 0.02, 0.0));
      void band;
      const drape = mesh(cyl(0.48, 0.56, 0.34, 32), toon(c), 0, -0.1, 0.02);
      drape.scale.z = 0.78;
      this.body.add(drape);
      drape.position.y = D.neckY - 0.1;
    }
  }

  private buildGlasses(color: string) {
    const H = D.head, m = toon(color);
    const z = H.d / 2 + 0.015, y = this.headY - 0.034;
    const g = new THREE.Group();
    for (const side of [1, -1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.02, 10, 32), m);
      ring.position.set(side * 0.166, y, z);
      g.add(ring);
    }
    const bridge = new THREE.Mesh(cyl(0.013, 0.013, 0.1, 8), m);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, y + 0.03, z + 0.005);
    g.add(bridge);
    this.head.add(g);
  }

  private buildProp(p: Prop) {
    const h = this.handR;
    const add = (o: THREE.Object3D) => { h.add(o); return o; };
    if (p === "esteh") {
      // clear plastic cup + tea "meter" inside (setTea scales it from the bottom)
      add(mesh(cyl(0.11, 0.08, 0.28, 24), toon("#f4efe8", { transparent: true, opacity: 0.4 }), 0, 0.02, 0.1));
      this.tea = new THREE.Group();
      this.tea.position.set(0, -0.11, 0.1);
      const liquid = mesh(cyl(0.1, 0.073, 0.25, 24), toon("#c8742c"), 0, 0.125, 0);
      liquid.castShadow = false;
      this.tea.add(liquid);
      add(this.tea);
      add(mesh(cyl(0.115, 0.115, 0.03, 24), toon("#e9e4dc"), 0, 0.17, 0.1));
      const straw = add(mesh(cyl(0.015, 0.015, 0.26, 8), toon("#3fae5a"), 0.03, 0.29, 0.1));
      straw.rotation.z = -0.25;
    } else if (p === "kopi") {
      add(mesh(cyl(0.09, 0.08, 0.17, 24), toon("#f2efe9"), 0, 0.03, 0.12));
      add(mesh(cyl(0.08, 0.08, 0.01, 24), toon("#5b3a26"), 0, 0.115, 0.12));
      const handle = add(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 8, 16), toon("#f2efe9")));
      handle.position.set(0.1, 0.03, 0.12);
    } else if (p === "kopi4") {
      // cardboard carrier with four lidded takeaway cups (coffee for the whole kos). Carried on a forearm held
      // forward (swing + bend ~ 1.75), so the group is counter-rotated to sit level in that pose.
      const g = new THREE.Group();
      g.rotation.x = 1.75;
      g.position.set(0, -0.06, 0.02);
      g.add(mesh(rbox(0.42, 0.05, 0.42, 0.02), toon("#c9a77a"), 0, 0.0, 0.08));
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => {
        g.add(mesh(cyl(0.075, 0.06, 0.2, 18), toon("#fbf6ee"), a * 0.1, 0.11, 0.08 + b * 0.1));
        g.add(mesh(cyl(0.077, 0.077, 0.06, 18), toon("#8a5a3c"), a * 0.1, 0.09, 0.08 + b * 0.1));
        g.add(mesh(cyl(0.08, 0.08, 0.03, 18), toon("#f2efe9"), a * 0.1, 0.225, 0.08 + b * 0.1));
      });
      add(g);
    } else if (p === "centong") {
      const stick = add(mesh(cyl(0.02, 0.025, 0.42, 10), toon("#d9b27c"), 0, 0.12, 0.08));
      void stick;
      const head = add(mesh(sphere(0.1), toon("#f7f3ea"), 0, 0.36, 0.08));
      head.scale.set(1, 1.15, 0.3);
    } else if (p === "hp") {
      const ph = add(mesh(rbox(0.17, 0.32, 0.03, 0.03), [toon("#25222b"), toon("#25222b"), toon("#25222b"), toon("#25222b"), toon("#25222b"), toon("#7fd0ff")], 0, 0.06, 0.14));
      ph.rotation.x = -0.35;
    } else if (p === "kerupuk") {
      // kerupuk putih bergelombang, sudah digigit sedikit
      const k = add(mesh(cyl(0.13, 0.13, 0.025, 20), toon("#f6ecd2"), 0, 0.1, 0.12));
      k.rotation.x = Math.PI / 2 - 0.3;
      const gigit = add(mesh(sphere(0.055), toon(this.spec.skin), 0.1, 0.17, 0.13));
      gigit.scale.set(1, 1, 0.5);
    } else if (p === "layangan") {
      const tex = clothTex("kite", (g, s) => {
        g.fillStyle = "#ef4b4b"; g.fillRect(0, 0, s, s);
        g.fillStyle = "#ffd447"; g.fillRect(0, 0, s / 2, s / 2); g.fillRect(s / 2, s / 2, s / 2, s / 2);
      });
      const kite = add(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), toon("#ffffff", { map: tex, side: THREE.DoubleSide })));
      kite.position.set(0, 0.42, 0.12);
      kite.rotation.z = Math.PI / 4;
      kite.castShadow = true;
      const stick = add(mesh(cyl(0.008, 0.008, 0.6, 6), toon("#8a6a40"), 0, 0.42, 0.13));
      void stick;
    }
  }

  /** es teh meter: 0 = empty, 1 = full (the cup itself stays) */
  setTea(level: number) {
    if (!this.tea) return;
    const l = Math.max(0.02, Math.min(1, level));
    this.tea.scale.set(1, l, 1);
  }

  setFace(expr: Expr, talk = false, blink = 0) {
    const t = faceTexture(this.spec.face, { expr, talk, blink });
    if (this.faceMat.map !== t) { this.faceMat.map = t; this.faceMat.needsUpdate = true; }
  }

  /** wajah yang digambar ulang tiap frame (lihat wajah.ts). Sekali dipakai, tokoh ini tidak lagi memakai gambar jadi setFace */
  setMuka(m: Muka) {
    if (!this.kanvas) this.kanvas = new KanvasMuka();
    this.kanvas.gambar(this.spec.face, m);
    if (this.faceMat.map !== this.kanvas.tex) { this.faceMat.map = this.kanvas.tex; this.faceMat.needsUpdate = true; }
  }

  /** kepala yang benar-benar bantal. tekan: dipipihkan dari atas 0..1 (negatif = memanjang, untuk lentingan balik);
   *  penyok: lekuk di pipi 0..1 pada sisi +1 (x positif tokoh; kanan layar kalau ia menghadap kamera) atau -1.
   *  Rambut, kacamata dan kuping ikut karena semuanya anak grup kepala. */
  setBantal(tekan = 0, penyok = 0, sisi: 1 | -1 = 1) {
    const hs = this.hs;
    this.head.scale.set(hs * (1 + 0.26 * tekan), hs * (1 - 0.34 * tekan), hs * (1 + 0.12 * tekan));
    const hm = this.headMesh;
    if (!hm) return;
    if (!this.headAsal) {
      if (penyok <= 0) return;
      hm.geometry = hm.geometry.clone();                       // geometri kepala dipakai bersama: yang dilekukkan harus salinan
      this.headAsal = new Float32Array((hm.geometry.getAttribute("position") as THREE.BufferAttribute).array);
    }
    const pos = hm.geometry.getAttribute("position") as THREE.BufferAttribute, a = this.headAsal;
    const H = D.head, dalam = 0.3 * penyok, cy = -0.14, cz = 0.06, s2 = 2 * 0.27 * 0.27;
    for (let i = 0; i < pos.count; i++) {
      const x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2];
      const w = Math.exp(-((y - cy) * (y - cy) + (z - cz) * (z - cz)) / s2);
      const tepi = x * sisi / (H.w / 2);                        // 1 di sisi yang dilekuk, -1 di seberangnya
      const masuk = tepi > 0 ? dalam * w * tepi * tepi : -0.07 * penyok * w * tepi * tepi;   // seberangnya menggembung sedikit
      pos.setXYZ(i, x - sisi * masuk, y + (tepi > 0 ? 0.05 * penyok * w * Math.sign(y - cy) * tepi : 0), z);
    }
    pos.needsUpdate = true;
    for (const k of this.kuping) k.m.position.x = k.x - (k.sisi === sisi ? sisi * dalam * 0.85 : -sisi * 0.06 * penyok);
  }

  setPose(p: Pose) {
    const b = this.body;
    b.position.y = D.footY + (p.bob ?? 0);
    b.rotation.set(p.leanFwd ?? 0, 0, p.lean ?? 0);
    const sq = p.squash ?? 0;
    b.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
    this.root.rotation.y = p.turn ?? 0;
    this.head.rotation.set(p.headNod ?? 0, p.headTurn ?? 0, p.headTilt ?? 0);
    const arm = (g: THREE.Group, f: THREE.Group, a: ArmPose | undefined, side: number) => {
      g.rotation.set(-(a?.swing ?? 0), 0, side * (0.12 + (a?.raise ?? 0)));
      f.rotation.set(-(a?.bend ?? 0), 0, 0);
    };
    arm(this.armL, this.foreL, p.armL, 1);
    arm(this.armR, this.foreR, p.armR, -1);
    const hw = p.hair ?? 0;
    this.strands.forEach((g, i) => { const side = i === 0 ? 1 : -1; g.rotation.set(-Math.abs(hw) * 0.25, 0, side * (-0.04 + hw * 0.3)); });
    this.legL.rotation.x = -(p.legL ?? 0);
    this.legR.rotation.x = -(p.legR ?? 0);
  }
}

function torsoFront(spec: Spec): THREE.CanvasTexture {
  const { color, front, accent, tex } = spec.top;
  return clothTex(`front|${spec.name}|${color}|${front}`, (g, s) => {
    if (tex && tex.image) g.drawImage(tex.image as CanvasImageSource, 0, 0, s, s);
    else { g.fillStyle = color; g.fillRect(0, 0, s, s); }
    const a = accent ?? "#00000033";
    if (front === "hoodie") {
      g.fillStyle = "rgba(0,0,0,0.12)";
      g.beginPath(); g.roundRect(s * 0.2, s * 0.55, s * 0.6, s * 0.3, 18); g.fill();
      g.strokeStyle = a; g.lineWidth = 7; g.lineCap = "round";
      g.beginPath(); g.moveTo(s * 0.42, s * 0.08); g.lineTo(s * 0.4, s * 0.38); g.moveTo(s * 0.58, s * 0.08); g.lineTo(s * 0.6, s * 0.38); g.stroke();
      g.fillStyle = a; g.beginPath(); g.arc(s * 0.4, s * 0.4, 7, 0, 7); g.arc(s * 0.6, s * 0.4, 7, 0, 7); g.fill();
    } else if (front === "koko") {
      g.fillStyle = a; g.fillRect(s * 0.47, s * 0.05, s * 0.06, s * 0.8);
      g.strokeStyle = a; g.lineWidth = 4;
      for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(s * 0.4, s * (0.12 + i * 0.12)); g.lineTo(s * 0.44, s * (0.16 + i * 0.12)); g.moveTo(s * 0.6, s * (0.12 + i * 0.12)); g.lineTo(s * 0.56, s * (0.16 + i * 0.12)); g.stroke(); }
      g.fillStyle = "#c9b27a"; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(s * 0.5, s * (0.18 + i * 0.17), 5, 0, 7); g.fill(); }
    } else if (front === "celemek") {
      g.fillStyle = a;
      g.fillRect(s * 0.3, 0, s * 0.07, s * 0.4); g.fillRect(s * 0.63, 0, s * 0.07, s * 0.4);
    } else if (front === "kerah") {
      g.fillStyle = a;
      g.beginPath(); g.moveTo(s * 0.3, 0); g.lineTo(s * 0.5, s * 0.22); g.lineTo(s * 0.7, 0); g.closePath(); g.fill();
    }
  });
}

// ---------- motion helpers ----------
export const walkPose = (phase: number, amt = 1): Pose => {
  const a = Math.sin(phase * Math.PI * 2);
  return {
    bob: Math.abs(Math.cos(phase * Math.PI * 2)) * 0.05 * amt,
    legL: a * 0.55 * amt, legR: -a * 0.55 * amt,
    armL: { swing: -a * 0.5 * amt, bend: 0.25 }, armR: { swing: a * 0.5 * amt, bend: 0.25 },
    lean: a * 0.03 * amt,
    headTilt: -a * 0.03 * amt,
  };
};
export const idlePose = (t: number, seed = 0): Pose => {
  const b = Math.sin(t * 2.2 + seed);
  return { bob: b * 0.008, squash: b * 0.012, headTilt: Math.sin(t * 0.9 + seed * 2) * 0.04, armL: { raise: 0.02 + b * 0.02, bend: 0.12 }, armR: { raise: 0.02 - b * 0.02, bend: 0.12 } };
};
/** blink: returns 1 during a short blink roughly every 3.5s */
export const blinkAt = (frame: number, seed = 0) => {
  const p = (frame + seed * 37) % 105;
  return p < 4 ? 1 : 0;
};
