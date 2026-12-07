// The whole motor short as one three.js world: road with ruko rows, kampung gang with Darto's house, KRL platform,
// sky / fog / clouds / two-tone light rig from the template, and stage(): who and what stands where in each shot.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, V, boxGeo, quad } from "../bridge/build";
import { cloudHD, rep } from "../bridge/paint";
import { LIGHTS, LOOK } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { Pool, Actor, Fx, Stage, Place, CamInfo, person, blob, lidAt, cardGeo, LEADF } from "./cast";
import { M, flat, house, ruko, pole, wires, plant, tree, trainSide, signTex, WALLS } from "./kampung";
import {
  ANAK, DARTO, DARTO_HELM, LASTRI, PENUMPANG, warga, fxScooter, fxBill, fxPlate, fxMark, fxExhaust, fxPuff, fxStars, Expr, Pen, Outfit,
} from "./toon";
import {
  FPS, SHOTS, ShotDef, camAt, W, HOME, GANG, STATION, WALK, dartoWalkX, PICKUP, strollX, smooth, clamp01, V3, lineOf,
} from "./story";

const HX = HOME.x, SP = HOME.spot, BE = HOME.bench, TY = GANG.teras;
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const qn = (v: number, n = 30) => Math.round(v * n) / n;

// ---------------- sight lines: drop any house that blocks a camera ----------------
type Seg = { o: THREE.Vector3; d: THREE.Vector3; len: number };
const sightLines = (): Seg[] => {
  const out: Seg[] = [];
  for (const s of SHOTS) for (let f = s.a; f < s.b; f += 6) {
    const c = camAt(s.id, f), o = V(...c.pos), t = V(...c.look), d = t.clone().sub(o), len = d.length();
    out.push({ o, d: d.normalize(), len });
  }
  return out;
};
const blocks = (segs: Seg[], box: THREE.Box3) => {
  const ray = new THREE.Ray(), hit = new THREE.Vector3();
  for (const s of segs) {
    if (box.containsPoint(s.o)) return true;
    ray.set(s.o, s.d);
    if (ray.intersectBox(box, hit) && hit.distanceTo(s.o) < s.len - 0.3) return true;
  }
  return false;
};

// ---------------- the motor card ----------------
const MOTOR_W = 1.95, MOTOR_H = 1.22;
const motorTier = (d: number): [number, number, number] => (d < 5 ? [1400, 880, 2] : d < 14 ? [700, 440, 1] : [350, 220, 0.5]);

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private cards: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private clouds: THREE.Mesh[] = [];
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private sunCache = new Map<number, THREE.Vector3>();
  private table = new THREE.Group();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor() {
    const R = this.root;
    // ---- sky (5 stops by elevation), lights, clouds: as in the template ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048); // template uses 4096; halved for an integrated GPU
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }

    const segs = sightLines();
    const b = new Batch();
    // ---- ground everywhere (dirt / grass mix as a plain warm colour under everything) ----
    b.add(flat(-300, 1000, -200, 200, -0.02, 40), M.paint("#a9b27a"));

    // ================= ROAD (x around 0) =================
    b.add(flat(-160, 160, -7, 7, 0.0, 6), M.asphalt());
    for (const s of [-1, 1]) {
      b.add(boxGeo(V(-160, 0, s < 0 ? -10 : 7), V(160, 0.18, s < 0 ? -7 : 10)), M.concrete());
      b.add(boxGeo(V(-160, 0, s < 0 ? -7.2 : 7), V(160, 0.2, s < 0 ? -7 : 7.2)), M.paint("#d9d4c8"));
    }
    for (let x = -158; x < 158; x += 6) for (const z of [-3.5, 3.5]) b.add(boxGeo(V(x, 0.005, z - 0.08), V(x + 3, 0.012, z + 0.08)), M.paint("#f4f1e8"));
    b.add(boxGeo(V(-160, 0.005, -0.18), V(160, 0.012, -0.06)), M.paint("#f2c94c"));
    b.add(boxGeo(V(-160, 0.005, 0.06), V(160, 0.012, 0.18)), M.paint("#f2c94c"));
    let ri = 0;
    for (const s of [-1, 1]) {
      let x = -130;
      while (x < 130) {
        const w = 5 + Math.round(hh(ri, 2) * 2);
        const cx = x + w / 2, cz = s < 0 ? -10.4 : 10.4;
        const box = new THREE.Box3(V(cx - w / 2, 0, Math.min(cz, cz - s * 10)), V(cx + w / 2, 8, Math.max(cz, cz - s * 10)));
        if (!blocks(segs, box)) ruko(b, cx, cz, s < 0 ? 0 : Math.PI, w, ri);
        x += w + 0.1; ri++;
      }
    }
    for (let x = -120; x <= 120; x += 24) { pole(b, x, -8.6); tree(b, x + 12, 8.6, 1.1, 40 + x); }
    wires(b, Array.from({ length: 11 }, (_, i) => [-120 + i * 24, -8.6] as [number, number]));

    // ================= GANG (x around 400) =================
    b.add(flat(326, 474, -1.8, 1.8, 0.012, 3), M.concrete());
    for (const z of [-1.95, 1.95]) b.add(boxGeo(V(326, -0.05, z - 0.15), V(474, 0.03, z + 0.15)), M.paint("#5b5f66")); // got (gutter)
    b.add(flat(326, 474, -40, 40, -0.01, 8), M.paint("#b9ad8e"));
    // north row (fronts at z = -4, facing +z); Darto's house is the one centred on x = 400
    const north: [number, number][] = [];
    for (let x = HX - 3.8 - 7.3 * 8; x < HX + 60; ) { const w = Math.abs(x + 3.8 - HX) < 0.01 ? 7.6 : 6.6 + hh(north.length, 5) * 1.4; north.push([x + w / 2, w]); x += w + 0.35; }
    north.forEach(([cx, w], i) => {
      const darto = Math.abs(cx - HX) < 0.2;
      house(b, cx, GANG.front, 0, w, 7.5, 3.2, { wall: darto ? 0 : i, roof: i, awning: darto ? 0 : i % 3 === 0 ? null : i, doorLeft: darto ? true : i % 2 === 0, curtain: ["#f7c6c6", "#fbe39a", "#bfe3c8"][i % 3], fence: !darto && i % 2 === 1 }, `n${i}`);
      if (!darto) plant(b, cx + w / 2 - 0.5, -2.2, 1, i);
    });
    // Darto's teras extras: plants on the left edge (the spot on the right stays free for the motor)
    plant(b, HX - 3.4, -2.2, 1.15, 7); plant(b, HX - 3.4, -3.4, 0.9, 8);
    // south row (fronts at z = +4, facing -z), skipped where a camera looks through it
    let sx = HX - 62, si = 0;
    while (sx < HX + 62) {
      const w = 6.6 + hh(si, 9) * 1.4, cx = sx + w / 2;
      const box = new THREE.Box3(V(cx - w / 2 - 0.6, 0, 1.6), V(cx + w / 2 + 0.6, 6, 11.6));
      if (!blocks(segs, box)) {
        house(b, cx, -GANG.front, Math.PI, w, 7.5, 3.2, { wall: si + 3, roof: si + 2, awning: si % 2 ? si : null, doorLeft: si % 2 === 0, curtain: ["#bfe3c8", "#f7c6c6"][si % 2], fence: si % 3 === 0 }, `s${si}`);
        plant(b, cx - w / 2 + 0.5, 2.2, 1, 30 + si);
      }
      sx += w + 0.35; si++;
    }
    for (let x = HX - 55; x <= HX + 55; x += 22) pole(b, x, 1.95);
    wires(b, Array.from({ length: 6 }, (_, i) => [HX - 55 + i * 22, 1.95] as [number, number]));
    // background: trees + a second roofline behind each row (seen from the crane shot)
    for (let i = 0; i < 18; i++) tree(b, HX - 60 + i * 7 + hh(i, 3) * 3, -17 - hh(i, 4) * 6, 1.3, 70 + i);
    for (let i = 0; i < 16; i++) {
      const cx = HX - 56 + i * 7.4;
      const box = new THREE.Box3(V(cx - 3.6, 0, -26), V(cx + 3.6, 6, -18));
      if (!blocks(segs, box)) house(b, cx, -18.5, 0, 7, 7, 3.0, { wall: i + 5, roof: i + 1, teras: false }, `bn${i}`);
    }
    // the bench on Darto's teras (low wooden bangku)
    b.add(boxGeo(V(BE[0] - 0.85, TY + 0.42, BE[2] - 0.22), V(BE[0] + 0.85, TY + 0.48, BE[2] + 0.22)), M.paint("#8a5a3c"));
    for (const dx of [-0.75, 0.75]) b.add(boxGeo(V(BE[0] + dx - 0.05, TY, BE[2] - 0.18), V(BE[0] + dx + 0.05, TY + 0.42, BE[2] + 0.18)), M.paint("#6b4a32"));
    // oil stain where the motor stands (a dark flat decal)
    b.add(flat(SP[0] - 0.7, SP[0] + 0.7, SP[2] - 0.25, SP[2] + 0.25, TY + 0.004, 2), lamStain());

    // ================= STATION (x around 700) =================
    const X0 = STATION.x - 70, X1 = STATION.x + 70, top = STATION.top;
    b.add(flat(X0 - 20, X1 + 20, -7, -2, 0.01, 2), M.paint("#8d8375")); // ballast
    for (const z of [-4.75, -3.25]) b.add(boxGeo(V(X0 - 20, 0.01, z - 0.05), V(X1 + 20, 0.16, z + 0.05)), M.paint("#6e7178"));
    b.add(boxGeo(V(X0, 0, -2), V(X1, top, 7.5)), M.concrete());
    b.add(flat(X0, X1, -2, 7.5, top + 0.005, 1.5), M.tiles("#dcd6cb"));
    b.add(boxGeo(V(X0, top, -1.85), V(X1, top + 0.012, -1.55)), M.paint("#f2c94c"));
    for (let x = X0 + 4; x < X1; x += 8) b.add(boxGeo(V(x - 0.15, top, 5.6), V(x + 0.15, top + 4.4, 5.9)), M.paint("#5b6470"));
    b.add(boxGeo(V(X0, top + 4.4, -1.2), V(X1, top + 4.65, 7.6)), M.paint("#8a929c"));
    b.add(quad(V(X0, 0, 7.5), V(X1, 0, 7.5), V(X1, top + 4.4, 7.5), V(X0, top + 4.4, 7.5), 20, 1), M.wall("#e8e1d2"));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: signTex("STASIUN KAMPUNG"), color: 0xe8e8e8 }));
    sign.position.set(STATION.x + 2, top + 3.4, 7.45); sign.rotation.y = Math.PI; sign.layers.set(NOINK); R.add(sign);
    // train: three cars along the platform
    const tm = M.unlit("trainSide", () => { const t = trainSide(); return t; });
    const trainLam = new THREE.MeshLambertMaterial({ map: rep(trainSide(), 1, 1) });
    for (let k = 0; k < 4; k++) {
      const x0 = X0 + 6 + k * 21, x1 = x0 + 20;
      b.add(boxGeo(V(x0, 0.9, -5.4), V(x1, 4.3, -2.6)), M.paint("#f2f4f6"));
      b.add(quad(V(x0, 0.9, -2.58), V(x1, 0.9, -2.58), V(x1, 4.3, -2.58), V(x0, 4.3, -2.58), 1, 1), trainLam);
      b.add(boxGeo(V(x0 + 0.3, 4.3, -5.2), V(x1 - 0.3, 4.55, -2.8)), M.paint("#c9ced6"));
    }
    void tm;
    b.build(R);

    // ---- the teras table (shot 10 only) ----
    const tg = new Batch();
    tg.add(boxGeo(V(SP[0] - 0.65, TY + 0.72, SP[2] - 0.4), V(SP[0] + 0.65, TY + 0.78, SP[2] + 0.4)), M.paint("#a8724a"));
    for (const [dx, dz] of [[-0.58, -0.33], [0.58, -0.33], [-0.58, 0.33], [0.58, 0.33]]) tg.add(boxGeo(V(SP[0] + dx - 0.04, TY, SP[2] + dz - 0.04), V(SP[0] + dx + 0.04, TY + 0.72, SP[2] + dz + 0.04)), M.paint("#7a5236"));
    tg.build(this.table);
    this.table.visible = false;
    R.add(this.table);
  }

  /** camera-relative sun frozen per shot (template grammar): az from the shot's mean view direction, el */
  private shotSun(s: ShotDef) {
    let v = this.sunCache.get(s.id);
    if (v) return v;
    const L = LIGHTS[s.light];
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(s.id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.light === "golden" ? 35 : L.az), el = THREE.MathUtils.degToRad(s.light === "golden" ? 12 : L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(s.id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private card(i: number) { while (this.cards.length <= i) this.cards.push(new Actor(this.root, cardGeo(MOTOR_W, MOTOR_H))); return this.cards[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.1; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    // ---- light rig ----
    const sunDir = this.shotSun(s);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 70);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const fwd = V(c.look[0] - c.pos[0], 0, c.look[2] - c.pos[2]).normalize(), base = Math.atan2(fwd.z, fwd.x);
    this.clouds.forEach((m, i) => {
      const a = base + (i / this.clouds.length - 0.5) * 1.1 + hh(i, 1) * 0.12, d = 520 + (i % 3) * 60, w = 110 + (i % 4) * 30;
      m.position.set(cam.position.x + Math.cos(a) * d + f * 0.03, 90 + (i % 4) * 34 + hh(i, 2) * 40, cam.position.z + Math.sin(a) * d);
      m.scale.set(w, w / 2, 1); m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4];
    });
    this.table.visible = id === 10;
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const info: CamInfo = { pos: cam.position, right, sun: sunDir, light: s.light };
    const st = stage(id, f, info);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0, ci = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.0 * sc2, p.z), 3.0 * Math.max(1, sc2)))) continue;
      const a = p.geo === "card" ? this.card(ci++) : this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    for (let i = ci; i < this.cards.length; i++) this.cards[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const ef = this.fx(fi++);
      ef.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      ef.use(!!p.soft);
      ef.mesh.visible = true;
      ef.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) ef.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { ef.mesh.quaternion.copy(cam.quaternion); ef.mesh.rotateZ(p.rot ?? 0); }
      ef.mesh.scale.set(p.w, p.h, 1);
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ef of fused) ef.bind();
    return focus;
  }
}

const lamStain = () => {
  const m = new THREE.MeshBasicMaterial({ color: "#3a2a20", transparent: true, opacity: 0.28, depthWrite: false });
  return m;
};

// =====================================================================================================
// stage(): per-shot placement of characters, motor cards and effects
// =====================================================================================================
const okey = (o: Outfit) => JSON.stringify(o);
const P = (cam: CamInfo, out: Stage, i: number, o: Outfit, x: number, y: number, z: number, fo: Parameters<typeof person>[8],
  view: { side: boolean; mirror?: boolean } = { side: false }, so: Parameters<typeof person>[9] = {}, scale = 1, shadow = true) => {
  out.places.push(person(cam, i, o, okey(o), x, y, z, view, fo, so, scale));
  if (shadow) blob(cam, out, x, y, z, scale);
};
/** a motor card at (x, y, z) facing travel direction dir (+1 = +x) */
const motor = (cam: CamInfo, out: Stage, x: number, y: number, z: number, col: string, rider: string | null, dir: 1 | -1, scale = 1, jitter = 0, key = "") => {
  const d = cam.pos.distanceTo(V(x, y + 0.6, z));
  const [w, h, k] = motorTier(d / scale);
  const mirror = dir * Math.sign(cam.right.x || 1) < 0;
  out.places.push({ key: `motor|${col}|${rider}|${key}`, geo: "card", x, y: y + jitter, z, scale, mirror, size: [w, h, k],
    draw: (p) => { p.g.scale(1, 1); fxScooter(p, col, rider, "#d8a27a", ["#4f7fc2", "#d9534f", "#5aa06a", "#e9a23b"][(col.length + (rider?.length ?? 0)) % 4]); } });
  blob(cam, out, x, y, z, 1.9 * scale, 0.9);
};
const mark = (out: Stage, ch: string, x: number, y: number, z: number, f: number, f0: number, size = 0.55, col = "#f2c94c") => {
  if (f < f0) return;
  const u = clamp01((f - f0) / 6), sc = size * (u < 1 ? 0.4 + 0.75 * Math.sin(u * Math.PI * 0.62) / 0.93 : 1) , bob = 0.04 * Math.sin((f - f0) * 0.35);
  out.fx.push({ key: `mark|${ch}|${col}`, cw: 260, ch: 300, draw: (p) => fxMark(p, ch, col), x, y: y + bob, z, w: sc * 0.87, h: sc });
};
const puff = (out: Stage, x: number, y: number, z: number, f: number, f0: number, size = 1.6) => {
  const t = (f - f0) / 14;
  if (t < 0 || t >= 1) return;
  out.fx.push({ key: `puff${qn(t)}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, qn(t)), x, y, z, w: size, h: size, soft: true });
};
const expr = (f: number, steps: [number, Expr][]): Expr => { let e = steps[0][1]; for (const [f0, x] of steps) if (f >= f0 - LEADF) e = x; return e; };
const walkPhase = (x: number) => (((x / 1.6) % 1) + 1) % 1;

export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  switch (id) {
    case 1: { // ---- hook: rush hour, then every motor vanishes
      const lanes: [number, 1 | -1][] = [[-5.2, -1], [-1.9, -1], [1.9, 1], [5.2, 1]];
      const v0 = W("b01", "hilang") - 10;
      let n = 0;
      for (const [z, dir] of lanes) for (let k = 0; k < 20; k++, n++) {
        // rush hour: ~3.5 m between motors, everyone crawling at 3-5 m/s
        const speed = 3 + hh(n, 1) * 2, base = k * 3.6 + hh(n, 2) * 1.6;
        const x = -28 + ((((base + (dir * speed * f) / FPS) % 72) + 72) % 72);
        const vanish = v0 + Math.round(hh(n, 3) * 26);
        const cols = ["#d9534f", "#2f7fc2", "#26262c", "#f2f0e8", "#e9a23b", "#5aa06a", "#8a5cc2"];
        const helms = ["#26262c", "#d9534f", "#f2f0e8", "#1f8a7a", "#e9a23b"];
        if (f < vanish) motor(cam, out, x, 0, z, cols[n % 7], helms[n % 5], dir, 1, 0.015 * Math.sin(f * 1.7 + n), `${n % 7}`);
        puff(out, x, 0.7, z, f, vanish, 2.2);
      }
      // a few people on the pavement, staring
      for (let i = 0; i < 6; i++) P(cam, out, 10 + i, warga(i), -6 + i * 3.4, 0.18, -8.2 - (i % 2) * 0.6, { mode: "stand", expr: f > v0 + 10 ? "shock" : "neutral", blink: lidAt(f, i) });
      break;
    }
    case 2: { // ---- dawn, Darto at home puts his helmet on
      const helm = f >= W("b02", "helmnya") - LEADF;
      const e = expr(f, [[0, "whistle"], [W("b02", "baru"), "neutral"], [W("b02", "kepala"), "smile_closed"]]);
      P(cam, out, 1, helm ? DARTO_HELM : DARTO, HX - 0.8, TY, -2.9, { mode: "stand", expr: e, blink: lidAt(f, 1, [W("b02", "helmnya")]) });
      break;
    }
    case 3: { // ---- the spot is empty; he yells; the whole gang yells
      const shock = W("b03", "nggak"), yell = W("b03", "teriak", 0), nb = W("b03", "tetangganya"), all = W("b03", "satu");
      P(cam, out, 1, DARTO_HELM, HX - 0.6, TY, -2.9, { mode: "stand", expr: expr(f, [[0, "neutral"], [shock, "shock"], [yell, "shock"]]), blink: lidAt(f, 1, [shock]), tilt: f >= yell ? 0.04 : 0 });
      // the ghost of the motor that should be standing here (dashed-outline memory, fades away)
      const ghostA = Math.max(0, 0.45 - (f - (lineOf("b03").start)) * 0.008);
      if (ghostA > 0.02) out.fx.push({ key: `ghost${qn(ghostA, 20)}`, cw: 700, ch: 440, soft: true, x: SP[0], y: TY + 0.62, z: SP[2], w: 1.95, h: 1.22,
        draw: (p) => { p.g.globalAlpha = qn(ghostA, 20); p.g.setLineDash([26, 18]); fxScooter(p, "#cfd8dc", null); p.g.setLineDash([]); p.g.globalAlpha = 1; } });
      mark(out, "?", SP[0] + 0.1, TY + 1.55, SP[2], f, W("b03", "nggak") + 4, 0.5, "#ff8a65");
      mark(out, "!", HX - 0.6, TY + 2.45, -2.9, f, yell, 0.6, "#f2c94c");
      // first four sit in the "Tetangganya" frame (camera at HX-6.5 looking +x), the rest pop on "Satu gang"
      const spots: [number, number, number][] = [[HX + 7.4, -2.9, 0], [HX + 4.5, 2.8, 5], [HX + 11.2, 2.9, 7], [HX + 14.6, -2.9, 3], [HX - 7.6, -2.8, 2], [HX - 4, 2.9, 4], [HX - 15, -2.8, 1], [HX - 11.8, 2.9, 6], [HX - 22, -2.9, 8], [HX + 21.6, -2.8, 9], [HX - 19, 2.9, 10], [HX + 18.6, 2.8, 11]];
      spots.forEach(([x, z, v], i) => {
        const f0 = (i < 4 ? nb : all) + i * 2;
        if (f < f0 - 3) return;
        const o = i === 0 ? LASTRI : warga(v);
        const sc = Math.min(1, 0.6 + (f - f0 + 3) * 0.12);
        P(cam, out, 20 + i, o, x, TY, z, { mode: "stand", expr: "shock", blink: lidAt(f, 20 + i), wave: i % 3 === 0 ? 1 : undefined }, { side: false }, {}, sc);
        mark(out, "!", x, TY + 2.4, z, f, f0 + 4, 0.55, i % 2 ? "#f2c94c" : "#ff8a65");
      });
      break;
    }
    case 4: { // ---- the station platform, packed
      const top = STATION.top, lb = W("b04", "lebaran");
      let i = 0;
      for (let row = 0; row < 6; row++) for (let k = 0; k < 13; k++, i++) {
        const x = STATION.x - 13 + k * 2.05 + (row % 2) * 1.0 + (hh(i, 1) - 0.5) * 0.6, z = -0.9 + row * 0.95 + (hh(i, 2) - 0.5) * 0.3;
        const e: Expr = f >= lb - LEADF && hh(i, 5) > 0.5 ? "dazed" : (["neutral", "stern", "nervous", "pained"] as Expr[])[i % 4];
        P(cam, out, 40 + i, warga(i), x, top, z, { mode: "stand", expr: e, blink: lidAt(f, 40 + i), look: (hh(i, 7) - 0.5) * 0.6 }, { side: false }, {}, 1, row < 2);
      }
      break;
    }
    case 5: { // ---- walking to work on the empty road; the passenger follows on foot
      const x = dartoWalkX(f), order = W("b05", "order"), z = WALK.z;
      P(cam, out, 1, DARTO_HELM, x, 0, z, { expr: "neutral" }, { side: true, mirror: false },
        { mode: "march", phase: walkPhase(x), stride: 0.7, expr: f >= W("b05", "pantang") - 2 && f < order ? "grin" : f >= W("b05", "jalan") ? "stern" : "neutral", blink: lidAt(f, 1) });
      mark(out, "!", x + 0.15, 2.45, z, f, order - 2, 0.5, "#4fc3f7");
      if (f < PICKUP) P(cam, out, 2, PENUMPANG, WALK.pax, 0, z - 0.2, { mode: "stand", expr: "smile", wave: f > W("b05", "jemput") - 8 ? 1 : undefined, blink: lidAt(f, 2) });
      else {
        const px = x - 1.7;
        P(cam, out, 2, PENUMPANG, px, 0, z - 0.25, { expr: "neutral" }, { side: true, mirror: false }, { mode: "march", phase: walkPhase(px + 0.4), stride: 0.7, expr: "nervous", blink: lidAt(f, 2) });
      }
      break;
    }
    case 6: { // ---- legs give up on day three
      const pen = W("b06", "pensiun");
      P(cam, out, 1, DARTO, BE[0], TY + 0.02, BE[2] + 0.05, { mode: "sit", expr: expr(f, [[0, "pained"], [pen, "dazed"]]), blink: lidAt(f, 1, [pen]), tilt: f >= pen ? -0.05 : 0 }, { side: false }, {}, 1, false);
      if (f >= pen) out.fx.push({ key: `stars${qn(((f - pen) / 30) % 1)}`, cw: 420, ch: 210, draw: (p) => fxStars(p, qn(((f - pen) / 30) % 1)), x: BE[0], y: TY + 1.75, z: BE[2] + 0.05, w: 0.75, h: 0.375 });
      break;
    }
    case 7: { // ---- bluer sky (Darto content on his bench)
      P(cam, out, 1, DARTO, BE[0], TY + 0.02, BE[2] + 0.05, { mode: "sit", expr: "smile_closed", blink: lidAt(f, 1) }, { side: false }, {}, 1, false);
      break;
    }
    case 8: { // ---- the bill lands on his lap
      const c0 = W("b07", "cicilan") - 6, land = W("b07", "datang"), ten = W("b07", "sepuluh");
      P(cam, out, 1, DARTO, BE[0], TY + 0.02, BE[2] + 0.05, { mode: "sit", expr: expr(f, [[0, "neutral"], [land, "nervous"], [ten, "shock"]]), blink: lidAt(f, 1, [ten]) }, { side: false }, {}, 1, false);
      if (f >= c0) {
        const u = smooth((f - c0) / (land - c0)), sway = (1 - u) * 0.25 * Math.sin((f - c0) * 0.25);
        out.fx.push({ key: "bill", cw: 400, ch: 260, draw: (p) => fxBill(p), x: BE[0] + sway, y: TY + 0.75 + (1 - u) * 2.2, z: BE[2] + 0.35, w: 0.42, h: 0.27, rot: (1 - u) * 0.6 * Math.sin((f - c0) * 0.2) });
      }
      break;
    }
    case 9: { // ---- 8 of 10 terraces get their motor
      const a = W("b08", "delapan") - 2, bE = W("b08", "motor", 0);
      const xs = [HX - 29.5, HX - 22.2, HX - 14.9, HX - 7.6, HX + 0, HX + 7.4, HX + 14.6, HX + 21.8, HX + 29, HX + 36.2];
      xs.forEach((x, i) => {
        if (i === 3 || i === 7) { mark(out, "?", x + 1.5, TY + 1.4, -2.9, f, a + 40, 0.6, "#b0bec5"); return; }
        const f0 = a + Math.round(((bE - a) * (i - (i > 3 ? 1 : 0) - (i > 7 ? 1 : 0))) / 7);
        if (f < f0) return;
        const sc = Math.min(1, 0.3 + (f - f0) * 0.14);
        motor(cam, out, x + 1.6, TY, -2.75, ["#d9534f", "#2f7fc2", "#26262c", "#e9a23b", "#5aa06a"][i % 5], null, 1, sc, 0, "park");
        puff(out, x + 1.6, TY + 0.6, -2.75, f, f0, 1.8);
      });
      break;
    }
    case 10: { // ---- the spoon gag
      const sp = W("b08", "sendok"), gone = W("b08", "hilang"), laugh = W("b08", "dan") - 26, hand = W("b08", "tangan");
      const spoon = f < gone;
      out.fx.push({ key: `plate${spoon}`, cw: 420, ch: 260, draw: (p) => fxPlate(p, spoon), x: SP[0], y: TY + 0.92, z: SP[2] + 0.05, w: 0.62, h: 0.38 });
      puff(out, SP[0] + 0.2, TY + 1.0, SP[2] + 0.1, f, gone, 0.7);
      if (f >= sp && f < gone) mark(out, "✦", SP[0] + 0.32, TY + 1.15, SP[2] + 0.1, f, sp, 0.22, "#ffffff");
      P(cam, out, 1, DARTO, SP[0] - 0.1, TY, SP[2] - 0.75, { mode: "stand", expr: expr(f, [[0, "neutral"], [gone, "shock"], [laugh, "laugh"], [hand, "grin"]]), blink: lidAt(f, 1, [gone, laugh]), wave: f >= hand - 4 ? 1 : undefined });
      break;
    }
    case 11: { // ---- golden stroll with the kid; neighbours wave as they pass
      const x = strollX(f);
      P(cam, out, 1, DARTO, x, 0.01, -0.35, { mode: "stroll", phase: walkPhase(x), expr: f >= W("b09", "dan") ? "smile" : "grin", blink: lidAt(f, 1) });
      P(cam, out, 2, ANAK, x - 0.15, 0.01, 0.35, { mode: "stroll", phase: walkPhase(x + 0.5), expr: "smile", blink: lidAt(f, 2) });
      const nbs: [number, number, number][] = [[HX - 7.6, -2.8, 0], [HX - 4.5, 2.8, 1], [HX + 0.5, -2.8, 2], [HX - 11.2, 2.9, 3], [HX + 4.4, 2.8, 5], [HX - 15, -2.9, 6], [HX + 7.6, -2.9, 7]];
      nbs.forEach(([nx, nz, v], i) => {
        const near = Math.abs(nx - x) < 4.5;
        P(cam, out, 30 + i, i === 0 ? LASTRI : warga(v), nx, TY, nz, { mode: "stand", expr: near ? "grin" : "smile", wave: near ? 1 : undefined, blink: lidAt(f, 30 + i) });
      });
      break;
    }
    case 12: case 13: case 14: { // ---- day 31: the motor is back; the engine runs; the kid asks; he switches it off
      const back = W("b10", "balik"), on = W("b10", "mesin"), off = W("b12", "mesinnya");
      const running = f >= on && f < off;
      if (f >= back - 1) motor(cam, out, SP[0], TY, SP[2], "#d9534f", null, 1, Math.min(1, 0.4 + (f - back + 1) * 0.15), running ? 0.012 * Math.sin(f * 2.4) : 0, "home");
      puff(out, SP[0], TY + 0.6, SP[2] + 0.1, f, back - 1, 2.0);
      if (running) {
        const t = ((f - on) % 14) / 14;
        out.fx.push({ key: `exh${qn(t, 14)}`, cw: 220, ch: 160, draw: (p) => fxExhaust(p, qn(t, 14)), x: SP[0] - 1.05, y: TY + 0.35, z: SP[2] + 0.05, w: 0.55, h: 0.4, soft: true });
      }
      const kidLine = lineOf("b11");
      const kidWord = kidLine.words.findIndex((w, i) => f >= w.f && f < (kidLine.words[i + 1]?.f ?? kidLine.end));
      const kidExpr: Expr = f < kidLine.start ? "smile" : f < kidLine.end ? (kidWord % 2 === 0 ? "whistle" : "smile") : "smile";
      P(cam, out, 2, ANAK, SP[0] - 2.45, TY, SP[2] - 0.05, { mode: "stand", expr: kidExpr, blink: lidAt(f, 2), look: id === 13 ? 0.25 : 0 });
      const dExpr = expr(f, [[0, "neutral"], [back, "grin"], [on, "grin"], [kidLine.start, "neutral"], [W("b12", "matiin"), "smile_closed"]]);
      P(cam, out, 1, DARTO, SP[0] - 1.3, TY, SP[2] - 0.1, { mode: "stand", expr: dExpr, blink: lidAt(f, 1, [W("b12", "matiin")]), look: f >= kidLine.start ? -0.35 : 0 });
      break;
    }
  }
  return out;
};

export { WALLS };
export type { V3, Pen };
