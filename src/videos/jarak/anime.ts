// Anime cel-shaded 3D toolkit (procedural): sculpted head, painted anime face, ribbon hair locks,
// lathe torsos/clothes, inverted-hull outlines, two-tone ramps. Used by the "Jarak Satu Meter" cast.
import * as THREE from "three";

// ---------- ramps / materials ----------
const ramps = new Map<string, THREE.DataTexture>();
export const ramp = (levels: number[]) => {
  const k = levels.join(",");
  if (ramps.has(k)) return ramps.get(k)!;
  const d = new Uint8Array(levels.length * 4);
  levels.forEach((v, i) => { const c = Math.round(v * 255); d.set([c, c, c, 255], i * 4); });
  const t = new THREE.DataTexture(d, levels.length, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  ramps.set(k, t);
  return t;
};
export const RAMP_SKIN = [0.78, 1.0];
export const RAMP_CLOTH = [0.62, 0.86, 1.0];
export const RAMP_HAIR = [0.55, 0.85, 1.0];

export const cel = (color: THREE.ColorRepresentation, levels = RAMP_CLOTH, o: { map?: THREE.Texture | null; side?: THREE.Side } = {}) =>
  new THREE.MeshToonMaterial({ color, gradientMap: ramp(levels), map: o.map ?? null, side: o.side ?? THREE.FrontSide });

// ---------- outlines (inverted hull) ----------
const outlineMats = new Map<string, THREE.MeshBasicMaterial>();
const outlineMat = (th: number, color: string) => {
  const k = `${th}|${color}`;
  if (outlineMats.has(k)) return outlineMats.get(k)!;
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", `vec3 transformed = vec3(position) + normalize(normal) * ${th.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => `outline${k}`;
  outlineMats.set(k, m);
  return m;
};
/** mesh + its outline shell, grouped */
export const inked = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], th = 0.012, color = "#2a1a1a", shadow = true) => {
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = shadow;
  m.receiveShadow = false;
  g.add(m);
  if (th > 0) {
    const o = new THREE.Mesh(geo, outlineMat(th, color));
    o.castShadow = false;
    g.add(o);
  }
  return g;
};

// ---------- canvas textures ----------
export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

// ---------- head ----------
export const HEAD = { r: 0.5, w: 0.92, yMin: -0.64, yMax: 0.5 };
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** sculpted anime head: round cranium, tapering jaw, small pointed chin; UVs = front projection for the face paint */
export const headGeo = (jaw = 0.34, chin = 0.26) => {
  const g = new THREE.SphereGeometry(HEAD.r, 72, 56);
  const p = g.getAttribute("position");
  const uv = g.getAttribute("uv");
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let { x, y, z } = v;
    x *= 0.92;
    if (y < 0) {
      const t = smooth(0, -HEAD.r, y);
      x *= 1 - jaw * t;
      z *= 1 - 0.16 * t;
      y *= 1 + chin * t;
      if (z > 0) z += 0.03 * t;
    }
    if (z > 0.28) z = 0.28 + (z - 0.28) * 0.82;
    p.setXYZ(i, x, y, z);
    if (z > -0.04) uv.setXY(i, x / HEAD.w + 0.5, (y - HEAD.yMin) / (HEAD.yMax - HEAD.yMin));
    else uv.setXY(i, 0.01, 0.99);
  }
  g.computeVertexNormals();
  return g;
};

// ---------- hair locks ----------
export type LockOpts = { width: number; thick?: number; sides?: number; segs?: number; center?: THREE.Vector3; flat?: number };
/** tapered ribbon lock along a smooth curve; cross-section is a flattened lens that hugs the head */
export const lockGeo = (pts: THREE.Vector3[], o: LockOpts) => {
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const segs = o.segs ?? 28, sides = o.sides ?? 10;
  const center = o.center ?? new THREE.Vector3();
  const pos: number[] = [], uvs: number[] = [], idx: number[] = [];
  const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), out = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    curve.getTangentAt(t, T);
    out.copy(p).sub(center).normalize();
    B.crossVectors(T, out).normalize();
    N.crossVectors(B, T).normalize();
    const w = o.width * (t < 0.12 ? 0.55 + 0.45 * (t / 0.12) : Math.pow(Math.max(0, 1 - (t - 0.12) / 0.88), 0.85));
    const th = (o.thick ?? o.width * 0.32) * (t < 0.12 ? 0.6 + 0.4 * (t / 0.12) : Math.pow(Math.max(0, 1 - (t - 0.12) / 0.88), 0.6));
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      const cx = Math.cos(a) * w, cy = Math.sin(a) * th * (Math.sin(a) > 0 ? 1 : 0.55);
      pos.push(p.x + B.x * cx + N.x * cy, p.y + B.y * cx + N.y * cy, p.z + B.z * cx + N.z * cy);
      uvs.push(t, k / sides);
    }
  }
  for (let i = 0; i < segs; i++) for (let k = 0; k < sides; k++) {
    const a = i * sides + k, b = i * sides + ((k + 1) % sides), c = (i + 1) * sides + k, d = (i + 1) * sides + ((k + 1) % sides);
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** point on (slightly inflated) skull: polar angle from the crown, azimuth 0 = face front */
export const skull = (theta: number, phi: number, r = 0.53, c = new THREE.Vector3(0, 0.02, -0.02)) =>
  new THREE.Vector3(c.x + r * Math.sin(theta) * Math.sin(phi) * 0.96, c.y + r * Math.cos(theta), c.z + r * Math.sin(theta) * Math.cos(phi));

/** hair texture along the lock (u = root->tip): darker roots, anime "angel ring" highlight band */
export const hairTex = (base: string, dark: string, shine: string, ringAt = 0.22) => canvasTex(512, 32, (g) => {
  const grd = g.createLinearGradient(0, 0, 512, 0);
  grd.addColorStop(0, dark); grd.addColorStop(0.18, base); grd.addColorStop(1, base);
  g.fillStyle = grd; g.fillRect(0, 0, 512, 32);
  g.fillStyle = shine;
  g.beginPath();
  const x0 = ringAt * 512;
  g.moveTo(x0 - 18, 0);
  for (let k = 0; k <= 8; k++) g.lineTo(x0 + (k % 2 ? 26 : 8) - 18 + 0, (k / 8) * 32);
  for (let k = 8; k >= 0; k--) g.lineTo(x0 + (k % 2 ? -4 : 10) - 34, (k / 8) * 32);
  g.closePath(); g.fill();
});

// ---------- lathe helpers ----------
/** revolve a (radius, y) profile; seam at the back; z squashed; optional front opening (for open shirts) */
export const latheGeo = (profile: [number, number][], zScale = 0.62, gap = 0) => {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const g = gap > 0 ? new THREE.LatheGeometry(pts, 48, gap / 2, Math.PI * 2 - gap) : new THREE.LatheGeometry(pts, 48, Math.PI, Math.PI * 2);
  g.scale(1, 1, zScale);
  g.computeVertexNormals();
  return g;
};

export const capsuleGeo = (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 8, 20);
