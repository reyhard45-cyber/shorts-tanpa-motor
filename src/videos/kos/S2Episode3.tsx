// "Kos Bu Endang" Season 2 Ep 3 "Nenek di Belakang Isti" (rewritten 19 Des 2026). Whenever Isti goes live at night an
// old woman stands behind her, at ten past eleven sharp, smiling; nobody sees her except through the camera. Her viewers
// decide it is staged, the account is reported, Bu Endang bans the live. Apri notes the hour, finds the one night she
// did not come was the wet one, is told she never looks at Isti but at the window, and finds a stool under that window
// outside. Ten past eleven is the hour a man comes to film through the curtain. The old woman is real: Emak, whose room
// it was, standing between her and the window. Told by Apri in voice-over.
// (The first version, "Arwah di Live Isti", explained white orbs as dust from Apri's pillow. The user asked for a real
// apparition instead and chose the Emak design: git e5f336d has the old files.)
// Frame 0 has to explain itself with the sound off. Stage: S2Engine.tsx. Timing: S2Episode3Time.ts.
// Props: S2Episode3Set.ts. 2D layers: S2Episode3UI.tsx. The apparition: ../warga/penampakan.ts. Voices: tools/voice_kos_s2ep3.py.
import * as THREE from "three";
import { ADIT, APRI, BU_ENDANG, DINA, ISTI } from "../warga/cast";
import { Expr } from "../warga/face";
import { Penampakan, Raut } from "../warga/penampakan";
import { ArmPose, Pose, Warga } from "../warga/rig";
import { buildKos } from "./set";
import { buildBoard } from "./EpisodeV3";
import { E, K, S, TOTAL, W, talking, voice } from "./S2Episode3Time";
import { flat, mkPhone, upright } from "./Episode9Set";
import { boardTex } from "./Episode10Set";
import { buildKedai } from "./Episode11Set";
import { KAMAR, buildKamarEndang } from "./S2Episode1Set";
import { FS, JENDELA, JX, KI, PENGINTIP, buildFasad, buildKamarIsti } from "./S2Episode3Set";
import { Cam, Look, P, Shot, Stage, V3, World, around, cu, ease, lerp, lerp3, makeEpisode, mixArm, pulse, push, seg, two } from "./S2Engine";
import { Overlays } from "./S2Episode3UI";

export const KOS_S2EP3_FRAMES = TOTAL;

type Who = "apri" | "dina" | "endang" | "isti" | "adit" | "orang";
type LookName = "live" | "kamarI" | "pagi" | "malam" | "luarSeram" | "emak" | "liveSeram" | "kamarISeram";
/** how the old woman stands in a shot: toleh = her head (negative: toward the window), tunjuk = the arm on the window
 *  side lifted to point, 0..1 */
type Em = { toleh?: number; tunjuk?: number; raut?: Raut };
/** live: seen through the phone on the stand (so the ring light itself is behind the lens and hidden).
 *  emak: she is there. ONLY ever set on a `live` shot: nobody sees her with their own eyes.
 *  ring: the stand is in the picture, lit or dead. tirai: 0 the usual slit .. 1 drawn tight. kain: the name plate is covered.
 *  bangku: the stool outside, 0 standing .. 1 tipped over. intip: the man holds his phone up. */
type Pr = {
  live?: boolean; emak?: Em | null; ring?: "nyala" | "mati"; tirai?: number; kain?: boolean; gate?: boolean;
  apri?: "hp"; istiHp?: boolean; film?: boolean; intip?: boolean; bangku?: number;
};

// ---------- places ----------
const ki = (x: number, y: number, z: number): V3 => [KI[0] + x, y, KI[2] + z];
const fs = (x: number, y: number, z: number): V3 => [FS[0] + x, y, FS[2] + z];
const IS = ki(0.55, 0, -1.3);              // Isti, in front of her ring light
const EM = ki(-0.35, 0, -2.4);             // where the old woman always stands: between Isti and the window
// (in the live frame Isti covers everything right of about a third of the way across. Checked on stills: at -0.78
// half her face was off the left edge, and at -0.6 still a third of it. Her head and Isti's are together wider than the
// frame, so she has to be partly hidden by one or the other: at -0.35 it is Isti's shoulder that hides her, and both
// eyes and the smile show beside Isti's head)
const TAMU = { endang: ki(-0.65, 0, -2.0), dina: ki(1.55, 0, -2.0), adit: ki(-0.45, 0, 0.1) };
const BK = fs(-JX, 0.49, 0.62);            // on the stool
const SERGAP = { apri: fs(2.3, 0, 1.3), dina: fs(3.1, 0, 1.8), endang: fs(3.8, 0, 1.2), adit: fs(2.8, 0, 2.4) };
const BOARD_AT: V3 = [2.6, 2.76, -2.25];
const GATE: V3 = [5.9, 0, 2.55];
const KEDAI: V3 = [-0.9, 0, -1.6];
const TANGGA: V3 = [-4.9, 0, 0.9];

// ---------- arms ----------
const CUP: ArmPose = { swing: 0.6, raise: 0.05, bend: 1.4 };
const PHONE: ArmPose = { swing: 0.75, raise: 0, bend: 1.45 };
const NEAR: ArmPose = { swing: 1.0, raise: 0.02, bend: 1.95 };
const REST: ArmPose = { swing: 0.25, raise: 0.08, bend: 0.55 };
const POINT: ArmPose = { swing: 1.42, raise: 0.05, bend: 0.12 };
const FILM: ArmPose = { swing: 0.95, raise: 0.1, bend: 1.25 };
const GIVE: ArmPose = { swing: 1.0, raise: 0.2, bend: 0.5 };
const DOWN: ArmPose = { swing: 0.1, raise: 0.05, bend: 0.2 };
const UP: ArmPose = { swing: 0.3, raise: 2.2, bend: 0.6 };
const REACH: ArmPose = { swing: 1.25, raise: 0.1, bend: 0.5 };
const WRITE: ArmPose = { swing: 0.8, raise: -0.1, bend: 1.6 };
const INTIP: ArmPose = { swing: 1.7, raise: 0.05, bend: 0.9 };      // a phone held up to a gap
const WAVE = (t: number): ArmPose => ({ swing: 0.4, raise: 1.9 + Math.sin(t * 7) * 0.25, bend: 0.5 });

// ---------- cameras ----------
// the opening frame, top to bottom: the two hook lines, the live chrome, Isti talking, and behind her shoulder the old woman
const LIVE_CAM: Cam = { pos: ki(0.1, 1.62, 3.3), look: ki(0.1, 1.5, -3), fov: 40 };
const EMAK_CU: Cam = { pos: ki(-0.3, 1.78, 0.9), look: [EM[0], 1.72, EM[2]], fov: 40 };          // past Isti's shoulder, onto that face
const ROOM_MID: Cam = { pos: ki(0.3, 1.7, 4.8), look: ki(0.3, 1.5, -3), fov: 38 };
const RING_CAM: Cam = { pos: ki(0.1, 1.7, 6.0), look: ki(0.1, 1.45, 0.0), fov: 34 };
const WINDOW_CAM: Cam = { pos: ki(0.25, 1.8, 0.4), look: ki(JENDELA.x, JENDELA.y, -3.0), fov: 30 };
const PAPAN_CU: Cam = { pos: ki(0.2, 1.9, 3.1), look: ki(0.45, 2.98, -2.9), fov: 15 };
const FAS = around(fs(-0.4, 0, 0), -0.45, 9.6, 2.0, 1.75, 38);                                    // her window, and the dark ground in front of it
const STOOL_CAM: Cam = { pos: fs(-JX + 1.7, 1.25, 5.0), look: fs(-JX, 0.95, 0.3), fov: 30 };
const STOOL_CU: Cam = { pos: fs(-JX + 1.0, 0.85, 2.9), look: fs(-JX, 0.36, 0.62), fov: 30 };
const TINGGI_CAM: Cam = { pos: fs(-JX, 1.45, 6.6), look: fs(-JX, 1.3, 0), fov: 30 };
const ORANG_CAM: Cam = { pos: fs(-JX - 0.7, 1.7, 5.4), look: fs(-JX, 1.75, 0), fov: 30 };
const SERGAP_CAM: Cam = { pos: fs(-1.2, 1.6, 6.4), look: fs(3.0, 1.3, 1.7), fov: 40 };
const MAN_CAM = around(fs(-JX, 0, 0.3), 0.22, 8.8, 1.9, 1.85, 30);                               // from behind and far enough back: a shape against the lit curtain
const KAMU_CAM: Cam = { pos: fs(-JX - 3.4, 2.3, 2.3), look: fs(-JX + 0.5, 1.55, 0.8), fov: 36 };
const LIVE_LEBAR: Cam = { pos: ki(-0.15, 1.62, 3.3), look: ki(-0.55, 1.5, -3), fov: 52 };           // wide enough for an arm held out
const GATE_CAM: Cam = { pos: [10.6, 1.45, 2.9], look: [5.6, 1.2, 2.55], fov: 32 };
const FOTO_CAM: Cam = { pos: [KAMAR[0] + 0.75, 1.9, 1.6], look: [KAMAR[0] + 0.75, 1.9, -2.9], fov: 30 };

type Sh = Shot<Who, LookName, Pr>;
type St = Stage<Who>;
const aditGate = (expr: Expr) => (f: number, d: number): St => {
  const pos = lerp3([3.3, 0, 2.3], GATE, ease(seg(d, 0, 16)));
  const hop = d > 14 ? Math.abs(Math.sin(d * 0.3)) * 0.1 : 0;
  return { adit: P([pos[0], hop, pos[2]], Math.PI / 2, expr, d < 16 ? {} : { armL: { swing: 1.2, raise: 0.25, bend: 1.9 }, armR: { swing: 0.5, raise: 1.7, bend: 0.3 }, leanFwd: 0.12 }, d < 16 ? { walk: d / 6 } : {}) };
};
/** Isti in front of her phone */
const isti = (expr: Expr, f: number, pose: Pose = {}): St => ({ isti: P([IS[0], Math.abs(Math.sin(f * 0.09)) * 0.015, IS[2]], 0, expr, pose) });
const tamu = (e: Expr): St => ({ endang: P(TAMU.endang, 0, e), dina: P(TAMU.dina, 0, e), adit: P(TAMU.adit, 0, e, {}, { noProp: true }) });
/** she is turned a little toward the window, smiling. It is the same in every stream. (At -0.7 the face itself was
 *  turned out of the frame: all the first frame showed was white hair.) */
const DIAM: Em = { toleh: -0.28, raut: "senyum" };
const LIVE: Pr = { live: true };
const ADA: Pr = { live: true, emak: DIAM };
const TURUN = W("s2c21", "Turun") - 3, JATUH = W("s2c21", "Sekarang") + 12;
const lerpCam = (a: Cam, b: Cam, t: number): Cam => ({ pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t) });
const tangga = (a: V3, b: V3) => two([a[0], 0, a[2]], [b[0], 0, b[2]]);
const DI_TANGGA: V3 = [TANGGA[0] + 1.5, 0, 0.9];
const DI_RING = ki(-0.5, 0, 1.25);         // beside the stand, facing it: in profile to RING_CAM

const SHOTS: Sh[] = [
  // ===== Babak 1: the oddity =====
  { from: 0, look: "liveSeram", a: LIVE_CAM, b: push(LIVE_CAM, 0.97), cast: (f) => isti("senyum", f, { armR: WAVE(f / 30) }), props: () => ADA },
  { from: K.SELALU, look: "liveSeram", a: push(LIVE_CAM, 0.97), b: push(LIVE_CAM, 0.94), cast: (f) => isti("ketawa", f), props: () => ADA },
  // she turns round: the room is empty
  { from: K.LANGSUNG, look: "kamarISeram", a: ROOM_MID, b: push(ROOM_MID, 0.96),
    cast: (f, d) => ({ isti: P(IS, 2.7 * ease(seg(d, 0, 18)), "ngeri", { headTurn: 0.3 * Math.sin(d * 0.12) }) }) },
  { from: K.KAMERA, look: "liveSeram", a: LIVE_CAM, b: push(LIVE_CAM, 0.96), cast: (f) => isti("ngeri", f), props: () => ADA },
  { from: K.SENYUM, look: "liveSeram", a: lerpCam(LIVE_CAM, EMAK_CU, 0.55), b: EMAK_CU, cast: (f) => isti("ngeri", f), props: () => ADA },
  { from: K.NAIK3, look: "liveSeram", a: LIVE_CAM, b: push(LIVE_CAM, 0.97), cast: (f) => isti("lirikKiri", f), props: () => ADA },
  { from: K.SEPAKAT, look: "liveSeram", a: push(LIVE_CAM, 0.97), b: push(LIVE_CAM, 0.94), cast: (f) => isti("kaget", f), props: () => ADA },
  // (K.NIPU .. K.ADIT4: somebody else's clip about her, full screen)
  { from: K.ADIT4, look: "pagi", a: GATE_CAM, cast: aditGate("teriak"), props: () => ({ gate: true }) },
  { from: K.SUMPAH, look: "kamarISeram", a: cu(IS, 0.1, 5.2, 0.2), b: cu(IS, 0.1, 4.9, 0.2),
    cast: (f) => ({ isti: P(IS, 0.1, "mewek", { armL: mixArm(DOWN, UP, pulse(f, K.SUMPAH + 30, K.SUMPAH + 80, 10)) }) }) },

  // ===== Babak 2: what it costs =====
  // (K.LAPOR .. K.UANGKOS: the report, full screen)
  { from: K.UANGKOS, look: "kamarISeram", a: ROOM_MID, b: push(ROOM_MID, 0.95),
    cast: () => ({ isti: P(IS, 0.2, "sedih", { headNod: 0.26 }) }) },
  { from: K.BERHENTI, look: "kamarISeram", a: two(ki(-1.0, 0, -0.5), ki(0.7, 0, -0.5), 9.0), b: push(two(ki(-1.0, 0, -0.5), ki(0.7, 0, -0.5), 9.0), 0.965),
    cast: (f, d) => ({
      endang: P(ki(-1.0, 0, -0.5), 0.7, f < W("s2c07", "Berhenti") - 4 ? "kesal" : "ngamuk", { armR: mixArm(REST, { swing: 1.35, raise: 0.1, bend: 0.2 }, ease(seg(d, 2, 16))), headTurn: 0.2, leanFwd: 0.05 }),
      isti: P(ki(0.7, 0, -0.5), -0.7, f < W("s2c07", "Berhenti") - 4 ? "sedih" : "mewek", { headTurn: -0.2, headNod: 0.14 }),
    }) },
  // the plug comes out
  { from: K.KATA8, look: "kamarI", a: RING_CAM, b: push(RING_CAM, 0.97),
    cast: (f, d) => ({ endang: P(DI_RING, 1.35, "kesal", { armL: mixArm(DOWN, REACH, ease(seg(d, 60, 100))), leanFwd: 0.18 * ease(seg(d, 60, 100)) }), isti: P(IS, 0.5, "sedih", { headNod: 0.2 }) }),
    props: () => ({ ring: "nyala" }) },
  { from: K.JADI, look: "kamarISeram", a: push(RING_CAM, 0.97), b: push(RING_CAM, 0.94),
    cast: () => ({ endang: P(DI_RING, 1.35, "kesal", { armL: REACH, leanFwd: 0.18 }), isti: P(IS, 0.5, "mewek", { headNod: 0.26 }) }),
    props: () => ({ ring: "mati" }) },
  { from: K.DINA9, look: "pagi", a: tangga(TANGGA, DI_TANGGA), b: push(tangga(TANGGA, DI_TANGGA), 0.965),
    cast: (f, d) => ({ apri: P(TANGGA, 0.5, d < 70 ? "malas" : "sedih", { headTurn: 0.25 }), dina: P(DI_TANGGA, -0.6, "sedih", { headTurn: -0.25, leanFwd: 0.06 }) }) },

  // ===== Babak 3: looking into it =====
  { from: K.TONTON, look: "pagi", a: cu(TANGGA, 0.3, 5.4, 0.15), b: cu(TANGGA, 0.3, 5.15, 0.15),
    cast: (f) => ({ apri: P(TANGGA, 0.4, "malas", { armR: { ...WRITE, bend: 1.6 + Math.sin(f * 0.5) * 0.06 }, headNod: 0.24 }, { noProp: true }) }), props: () => ({ apri: "hp" }) },
  // (K.STRUK .. K.SITU: the back of the receipt, full screen)
  // the replays, seen as she streamed them
  { from: K.SITU, look: "liveSeram", a: LIVE_CAM, b: push(LIVE_CAM, 0.96), cast: (f) => isti("ketawa", f * 0.4), props: () => ADA },
  { from: K.RABU, look: "liveSeram", a: LIVE_CAM, b: push(LIVE_CAM, 0.985), cast: (f) => isti("senyum", f * 0.4), props: () => ({ live: true, tirai: 1 }) },
  { from: K.HUJAN, look: "liveSeram", a: push(LIVE_CAM, 0.985), b: push(LIVE_CAM, 0.96), cast: (f) => isti("senyum", f * 0.4), props: () => ({ live: true, tirai: 1 }) },
  { from: K.DINA12, look: "pagi", a: tangga(TANGGA, DI_TANGGA), b: push(tangga(TANGGA, DI_TANGGA), 0.965),
    cast: () => ({ apri: P(TANGGA, 0.5, "malas", { headTurn: 0.1, headNod: 0.2 }), dina: P(DI_TANGGA, -0.7, "lirikKiri", { armL: { swing: 1.1, raise: 0.3, bend: 0.3 }, headTurn: -0.3, leanFwd: 0.1 }) }),
    props: () => ({ apri: "hp" }) },
  { from: K.JENDELA12, look: "liveSeram", a: LIVE_CAM, b: lerpCam(LIVE_CAM, EMAK_CU, 0.7), cast: (f) => isti("ketawa", f * 0.4), props: () => ({ live: true, emak: { toleh: -0.95, raut: "senyum" } }) },
  { from: K.LEWAT, look: "pagi", a: cu(TANGGA, 0.3, 5.4, 0.15), b: cu(TANGGA, 0.3, 5.2, 0.15),
    cast: () => ({ apri: P(TANGGA, 0.4, "sinis", {}) }), props: () => ({ apri: "hp" }) },
  // he rules out the camera
  { from: K.LAP, look: "kamarISeram", a: RING_CAM, b: push(RING_CAM, 0.97),
    cast: (f, d) => ({ apri: P(DI_RING, 1.35, "malas", { armL: { swing: 1.3, raise: 0.1, bend: 0.6 + Math.sin(d * 0.6) * 0.25 }, leanFwd: 0.1 }, { noProp: true }), isti: P(IS, 0.5, "lirik", {}) }),
    props: () => ({ ring: "nyala" }) },
  { from: K.GANTI14, look: "kamarISeram", a: push(RING_CAM, 0.97), b: push(RING_CAM, 0.94),
    cast: (f, d) => ({ apri: P(DI_RING, 1.35, "malas", { armL: mixArm(PHONE, REACH, ease(seg(d, 10, 40))), leanFwd: 0.1 }, { noProp: true }), isti: P(IS, 0.5, "lirik", {}) }),
    props: () => ({ ring: "nyala", apri: "hp" }) },
  { from: K.TETEP, look: "liveSeram", a: LIVE_CAM, b: push(LIVE_CAM, 0.97), cast: (f) => isti("ngeri", f), props: () => ADA },
  // and this once her head comes round to the lens
  { from: K.KEKAMERA, look: "liveSeram", a: push(LIVE_CAM, 0.97), b: EMAK_CU, cast: (f) => isti("ngeri", f),
    props: (f, d) => ({ live: true, emak: { toleh: lerp(-0.28, 0.16, ease(seg(d, 16, 58))), raut: "senyum" } }) },
  // he goes and stands where she stands
  { from: K.BERDIRI, look: "kamarISeram", a: ROOM_MID, b: push(ROOM_MID, 0.95),
    cast: () => ({ apri: P(EM, 0, "lirikKiri", {}, { noProp: true }) }) },
  { from: K.ARAH, look: "kamarISeram", a: push(ROOM_MID, 0.95), b: push(ROOM_MID, 0.9),
    cast: (f, d) => ({ apri: P(EM, lerp(0, -2.45, ease(seg(d, 0, 44))), "ngeri", {}, { noProp: true }) }) },
  { from: K.JENDELA15, look: "kamarISeram", a: WINDOW_CAM, b: push(WINDOW_CAM, 0.9), cast: () => ({}) },
  // outside, under that window
  { from: K.LUAR16, look: "luarSeram", a: STOOL_CAM, b: push(STOOL_CAM, 0.95), cast: () => ({}) },
  { from: K.BANGKU, look: "luarSeram", a: STOOL_CU, b: push(STOOL_CU, 0.93), cast: () => ({}) },
  { from: K.TINGGI, look: "luarSeram", a: TINGGI_CAM, b: push(TINGGI_CAM, 0.95), cast: () => ({}) },
  { from: K.JAM17, look: "luarSeram", a: cu(fs(-JX + 1.3, 0, 1.9), -0.3, 5.2, 0.15), b: cu(fs(-JX + 1.3, 0, 1.9), -0.3, 4.8, 0.15),
    cast: (f, d) => ({ apri: P(fs(-JX + 1.3, 0, 1.9), -0.5, d < 40 ? "kaget" : "ngeri", { headTurn: -0.3 }, { noProp: true, blink: 0 }) }) },
  // what that hour looks like: imagined, so drained of colour
  { from: K.ORANG, look: "luarSeram", bw: true, a: ORANG_CAM, b: push(ORANG_CAM, 0.9),
    cast: () => ({ orang: P(BK, Math.PI, "netral", { armL: INTIP, leanFwd: 0.12 }) }), props: () => ({ intip: true }) },

  // ===== Babak 4: the proof =====
  { from: K.MINGGU, look: "liveSeram", a: LIVE_CAM, b: push(LIVE_CAM, 0.97), cast: (f) => isti("senyum", f, { armR: WAVE(f / 30) }), props: () => LIVE },
  { from: K.NUNGGU, look: "luarSeram", a: SERGAP_CAM, b: push(SERGAP_CAM, 0.96),
    cast: () => ({
      apri: P(SERGAP.apri, -1.5, "lirikKiri", { leanFwd: 0.12 }, { noProp: true }), dina: P(SERGAP.dina, -1.4, "ngeri", { leanFwd: 0.1 }),
      endang: P(SERGAP.endang, -1.5, "kesal", { leanFwd: 0.1 }), adit: P(SERGAP.adit, -1.3, "ngeri", { armL: { swing: 1.0, raise: 0.1, bend: 2.0 } }, { noProp: true }),
    }) },
  { from: K.NUNJUK, look: "liveSeram", a: lerpCam(LIVE_CAM, LIVE_LEBAR, 0.5), b: LIVE_LEBAR, cast: (f) => isti("ngeri", f),
    props: (f, d) => ({ live: true, emak: { toleh: -0.95, tunjuk: ease(seg(d, 4, 26)), raut: "kosong" } }) },
  // someone comes along the wall and gets up on the stool
  { from: K.NAIK20, look: "luarSeram", a: FAS, b: push(FAS, 0.96),
    cast: (f, d) => {
      const u = ease(seg(d, 0, 78)), naik = ease(seg(d, 80, 100));
      return { orang: P([lerp(FS[0] - 5.6, BK[0], u), BK[1] * naik, lerp(1.5, BK[2], u)], u < 1 ? Math.PI / 2 : lerp(Math.PI / 2, Math.PI, naik), "netral", { leanFwd: 0.1 }, u < 1 ? { walk: d / 9 } : {}) };
    } },
  { from: K.TEMPEL, look: "luarSeram", a: MAN_CAM, b: push(MAN_CAM, 0.94),
    cast: (f, d) => ({ orang: P(BK, Math.PI, "licik", { armL: mixArm(DOWN, INTIP, ease(seg(d, 4, 26))), leanFwd: 0.14 }) }), props: () => ({ intip: true }) },
  // the centong comes down on his shoulder
  { from: K.KAMU, look: "luarSeram", a: KAMU_CAM, b: push(KAMU_CAM, 0.95),
    cast: (f, d) => {
      const j = ease(seg(f, JATUH, JATUH + 12));
      return {
        orang: P([BK[0] - 0.5 * j, BK[1] * (1 - j), BK[2] + 0.35 * j], Math.PI, f < TURUN ? "licik" : f < JATUH ? "ngeri" : "pusing", { armL: f < TURUN ? INTIP : UP, armR: f < TURUN ? DOWN : UP, headTurn: f < TURUN ? 0 : -1.0 * (1 - j), lean: 1.25 * j }, { blink: 0 }),
        endang: P(fs(-JX + 1.05, 0, 0.95), -1.7, f < W("s2c21", "Sekarang") - 4 ? "kesal" : "ngamuk", { armR: mixArm(REST, { swing: 1.5, raise: 0.25, bend: 0.25 }, ease(seg(d, 0, 9))), leanFwd: 0.06 }),
        ...(f >= TURUN ? { apri: P(fs(-JX + 2.4, 0, 1.6), -1.6, "kesal", {}, { noProp: true }), adit: P(fs(-JX + 2.0, Math.abs(Math.sin(f * 0.5)) * 0.06, 2.4), -1.5, "teriak", { armL: UP, armR: UP }, { noProp: true }) } : {}),
      };
    },
    props: (f) => ({ intip: f < TURUN, bangku: ease(seg(f, JATUH, JATUH + 12)) }) },
  // (K.HPNYA .. K.TAHUNYA: what was on his phone, full screen)
  // an old stream of hers: the kos's own name plate on the wall behind her, every night
  { from: K.TAHUNYA, look: "live", a: LIVE_CAM, b: push(LIVE_CAM, 0.99), cast: (f) => isti("ketawa", f * 0.4), props: () => LIVE },
  { from: K.PAPAN, look: "live", a: push(LIVE_CAM, 0.99), b: PAPAN_CU, cast: (f) => isti("ketawa", f * 0.4), props: () => LIVE },
  { from: K.GUYS, look: "kamarI", a: cu(IS, 0.1, 5.2, 0.15), b: cu(IS, 0.1, 5.0, 0.15),
    cast: () => ({ isti: P(IS, 0.1, "mewek", { armL: NEAR, headNod: 0.14 }) }) },
  { from: K.GANTI23, look: "live", a: LIVE_CAM, b: push(LIVE_CAM, 0.97), cast: (f) => ({ ...isti("senyum", f), ...tamu("senyum") }), props: () => ({ live: true, bangku: 1 }) },
  { from: K.RALAT, look: "malam", a: GATE_CAM, cast: aditGate("ngakak"), props: () => ({ gate: true }) },

  // ===== Babak 5: the answer =====
  { from: K.LANJUT, look: "kamarI", a: two(ki(-1.0, 0, -0.5), ki(0.7, 0, -0.5), 9.0), b: push(two(ki(-1.0, 0, -0.5), ki(0.7, 0, -0.5), 9.0), 0.965),
    cast: (f, d) => ({
      endang: P(ki(-1.0, 0, -0.5), 0.7, f < W("s2c25", "Lanjut") - 4 ? "kesal" : "senyum", { armR: mixArm(REST, { swing: 1.35, raise: 0.1, bend: 0.2 }, ease(seg(d, 2, 16))), headTurn: 0.2 }),
      isti: P(ki(0.7, 0, -0.5), -0.7, f < W("s2c25", "Lanjut") - 4 ? "kaget" : "terpesona", { headTurn: -0.2 }),
    }) },
  { from: K.TIRAI, look: "kamarI", a: WINDOW_CAM, b: push(WINDOW_CAM, 0.94),
    cast: (f, d) => ({ endang: P(ki(JENDELA.x + 1.2, 0, -2.45), -2.0, "kesal", { armL: mixArm(DOWN, { swing: 1.9, raise: 0.4, bend: 0.2 }, ease(seg(d, 4, 20))) }, { noProp: true }) }),
    props: (f, d) => ({ tirai: ease(seg(d, 16, 44)) }) },
  { from: K.PAKRT, look: "malam", a: GATE_CAM,
    cast: (f, d) => ({
      orang: P([lerp(3.4, 7.4, seg(d, 0, 70)), 0, 2.5], Math.PI / 2, "sedih", { headNod: 0.3 }, { walk: d / 9 }),
      apri: P([lerp(2.3, 6.3, seg(d, 0, 70)), 0, 2.2], Math.PI / 2, "kesal", { armL: { swing: 1.1, raise: 0.05, bend: 0.3 } }, { walk: d / 9 + 0.5, noProp: true }),
    }), props: () => ({ gate: true, bangku: 1 }) },
  // (K.DICABUT .. K.PAPAN26: the reports withdrawn, full screen)
  { from: K.PAPAN26, look: "live", a: LIVE_CAM, b: push(LIVE_CAM, 0.97), cast: (f) => isti("ketawa", f, { armR: WAVE(f / 30) }), props: () => ({ live: true, tirai: 1, kain: true, bangku: 1 }) },

  // ===== the tail =====
  { from: K.EKOR, look: "kamarISeram", a: two(ki(-0.3, 0, -0.6), ki(1.2, 0, -0.6), 9.0), b: push(two(ki(-0.3, 0, -0.6), ki(1.2, 0, -0.6), 9.0), 0.965),
    cast: () => ({ isti: P(ki(-0.3, 0, -0.6), 0.55, "lirik", { armR: GIVE, headTurn: 0.2 }), endang: P(ki(1.2, 0, -0.6), -0.55, "malas", { headTurn: -0.2, headNod: 0.16 }) }),
    props: () => ({ tirai: 1, kain: true, istiHp: true }) },
  { from: K.ULANG27, look: "liveSeram", a: LIVE_CAM, b: lerpCam(LIVE_CAM, EMAK_CU, 0.6), cast: (f) => isti("senyum", f * 0.4), props: () => ADA },
  { from: K.EMAK, look: "kamarISeram", a: cu(ki(1.2, 0, -0.6), -0.2, 5.5, 0.1), b: cu(ki(1.2, 0, -0.6), -0.2, 5.1, 0.1),
    cast: (f, d) => ({ endang: P(ki(1.2, 0, -0.6), -0.3, d < 34 ? "kaget" : "mewek", { headTilt: 0.06, headNod: 0.1 }) }), props: () => ({ tirai: 1, kain: true }) },
  { from: K.FOTO, look: "emak", a: FOTO_CAM, b: push(FOTO_CAM, 0.9), cast: () => ({}) },
  // live again, the curtain shut, and she is there all the same: looking at the lens this time
  { from: K.TAMU, look: "liveSeram", a: LIVE_CAM, b: push(LIVE_CAM, 0.97), cast: (f) => isti("senyum", f),
    props: () => ({ live: true, tirai: 1, kain: true, emak: { toleh: 0.12, raut: "senyum" } }) },
  // she moves over, and leaves the place beside her
  { from: K.GESER, look: "liveSeram", a: push(LIVE_CAM, 0.97), b: push(LIVE_CAM, 0.95),
    cast: (f, d) => { const u = ease(seg(d, 8, 40)); return { isti: P([IS[0] + 0.26 * u, 0, IS[2]], 0, d < 34 ? "lirikKiri" : "senyum", { headTurn: 0.3 * ease(seg(d, 26, 50)) }) }; },
    props: () => ({ live: true, tirai: 1, kain: true, emak: { toleh: 0.12, raut: "senyum" } }) },
  { from: K.BISIK, look: "kamarISeram", a: cu(ki(1.9, 0, -0.2), -0.2, 5.4, 0.1, -0.35), b: cu(ki(1.9, 0, -0.2), -0.2, 5.0, 0.1, -0.35),
    cast: () => ({ adit: P(ki(1.9, 0, -0.2), -0.2, "ngeri", { armL: { swing: 1.0, raise: 0.1, bend: 2.0 } }, { noProp: true }) }), props: () => ({ tirai: 1, kain: true }) },
];

/** Apri's es teh: down when Dina asks him to help, back up when the man is walked out of the gate */
const teaAt = (f: number) => {
  if (f < K.DINA9 + 60) return 0.9;
  if (f < K.PAKRT) return lerp(0.9, 0.2, ease(seg(f, K.DINA9 + 60, K.DINA9 + 96)));
  return lerp(0.2, 1, ease(seg(f, K.PAKRT + 6, K.PAKRT + 40)));
};

// ---------- looks ----------
// User, 19 Des 2026: "kurang mencekam suasananya", "gelapin adegan seramnya", and for this rewrite "ingat juga suasananya".
// Everything before the man is caught is dark; the three bright looks are for daylight and for after.
const LOOKS: Record<LookName, Look> = {
  live: { bg: "#1b1626", fog: [40, 90], key: ["#fff2dc", 2.3, [0.2, 2.4, 9]], hemi: ["#ffe0e6", "#3a2c38", 0.62], rim: ["#7f95ff", 0.5], lamp: 0, teras: 0, bloom: [0.5, 0.82], vig: "20,12,30,0.4" },
  kamarI: { bg: "#2a1f2c", fog: [40, 90], key: ["#ffe0c0", 1.7, [1.2, 6, 9]], hemi: ["#f6d8e0", "#3a2c38", 0.85], rim: ["#7f95ff", 0.5], lamp: 0, teras: 0, bloom: [0.4, 0.86], vig: "30,16,30,0.35" },
  // through her phone at night: the ring light reaches her and barely reaches the wall (a lamp with fall-off at its
  // place on the stand: a directional key would light the far wall as hard as her face)
  liveSeram: { bg: "#0b0813", fog: [40, 90], key: ["#fff0dc", 0.42, [0.2, 2.4, 9]], hemi: ["#b8a6d0", "#120c1a", 0.3], rim: ["#7f95ff", 0.75], lamp: 0, teras: 0, bloom: [0.6, 0.78], vig: "6,3,14,0.7", goyang: 1,
    sorot: ["#fff0dc", 6.8, [0.45, 1.6, 1.25], 9] },
  // her room seen from inside: one weak bulb over the middle, the corners gone
  kamarISeram: { bg: "#100b16", fog: [40, 90], key: ["#ffdcb8", 0.5, [1.2, 6, 9]], hemi: ["#b49cc4", "#181020", 0.36], rim: ["#7f95ff", 0.7], lamp: 0, teras: 0, bloom: [0.5, 0.82], vig: "10,5,16,0.66", goyang: 1,
    sorot: ["#ffd2a0", 4.2, [0.5, 3.6, 0.4], 9] },
  pagi: { bg: "#ffe3c4", fog: [24, 50], key: ["#ffe6c4", 2.2, [-6, 7, 8]], hemi: ["#fff4e6", "#d9b8c0", 1.15], rim: ["#ffd0b0", 0.9], lamp: 0, teras: 0, bloom: [0.28, 0.93], vig: null },
  malam: { bg: "#10152f", fog: [26, 62], key: ["#ffd9a8", 1.6, [4, 5.5, 9]], hemi: ["#8496f0", "#232040", 0.66], rim: ["#7f95ff", 1.2], lamp: 12, teras: 5, bloom: [0.4, 0.86], vig: "16,21,47,0.5" },
  // behind the kos at night: no lamp, a little moon, and the one warm slit in her curtain
  luarSeram: { bg: "#05070f", fog: [16, 44], key: ["#93a6ff", 0.9, [-4, 7, 10]], hemi: ["#6878d0", "#0a0b16", 0.55], rim: ["#7f95ff", 0.9], lamp: 0, teras: 0, bloom: [0.7, 0.74], vig: "2,3,12,0.78", goyang: 1,
    sorot: ["#ffe2b0", 3.0, [-JX + 1.6, 2.5, 1.9], 7] },
  emak: { bg: "#2a1f2c", fog: [30, 70], key: ["#ffd9b0", 1.5, [3, 7, 8]], hemi: ["#e8c8d8", "#3a2c38", 0.75], rim: ["#7f95ff", 0.5], lamp: 0, teras: 0, bloom: [0.3, 0.9], vig: "30,16,30,0.45" },
};

// ---------- world ----------
const build = (cast: Record<Who, Warga>): World<Who, Pr> => {
  const set = buildKos();
  set.ember.visible = false;
  const board = buildBoard();
  const lunas = flat(0.8, 0.8, boardTex(2), "ep10-papan-2"); lunas.position.set(BOARD_AT[0], BOARD_AT[1], BOARD_AT[2] + 0.03);
  const kedai = buildKedai(); kedai.position.set(...KEDAI);
  const kamar = buildKamarIsti();
  const fasad = buildFasad();
  const fotoEmak = buildKamarEndang();
  const emak = new Penampakan("emak");
  emak.root.position.set(...EM);
  const g = new THREE.Group();
  g.add(set.root, board.fixed, board.swing, lunas, kedai, kamar.g, fasad.g, fotoEmak.g, emak.root);
  const hpApri = mkPhone("#f08a3c"), hpOrang = mkPhone("#23262e", false, "#ff5a5a"), hpIsti = mkPhone("#8fc4a5");
  cast.apri.foreL.add(hpApri); cast.orang.foreL.add(hpOrang); cast.isti.foreR.add(hpIsti);
  return {
    g,
    update: ({ pr, f }) => {
      kamar.ring.visible = !!pr.ring;
      kamar.setRing(pr.ring === "nyala");
      kamar.tutup.visible = false;
      kamar.setTirai(pr.tirai ?? 0);
      kamar.tutupPapan.visible = !!pr.kain;
      emak.root.visible = !!pr.emak;
      if (pr.emak) { emak.setRaut(pr.emak.raut ?? "senyum"); emak.setPose(f / 30, { toleh: pr.emak.toleh ?? 0, tunjuk: pr.emak.tunjuk ?? 0, melayang: 0.2 }); }
      set.gateL.rotation.y = pr.gate ? 1.3 : 0; set.gateR.rotation.y = pr.gate ? -1.3 : 0;
      const j = pr.bangku ?? 0;
      fasad.bangku.rotation.z = j * 1.45; fasad.bangku.position.y = j * 0.2; fasad.bangku.position.x = -JX - j * 0.55;
      hpApri.visible = pr.apri === "hp"; hpOrang.visible = !!pr.intip; hpIsti.visible = !!pr.istiHp;
    },
    defPose: (who, pr): Pose => {
      if (who === "apri") return { armR: CUP, ...(pr.apri === "hp" ? { armL: PHONE } : {}) };
      if (who === "endang") return { armR: REST };
      if (who === "isti") return pr.film ? { armR: FILM } : {};
      return {};
    },
    after: (who, w, pose, pr, f) => {
      if (who === "apri") { w.setTea(teaAt(f)); upright(hpApri, pose.armL); }
      if (who === "orang") upright(hpOrang, pose.armL);
      if (who === "isti") upright(hpIsti, pose.armR);
    },
  };
};

// ---------- audio ----------
// The dark set (tools/sfx_seram.py) until the man is caught; the old comedy sounds only afterwards, and few.
const SFX: [number, string, number][] = [
  // the oddity
  [0, "notif", 0.35], [2, "jreng", 0.4], [20, "lonceng", 0.3], [K.SELALU, "tit", 0.3], [K.LANGSUNG + 6, "hembus", 0.25], [K.KAMERA, "jreng", 0.35], [K.SENYUM + 6, "bisik", 0.28],
  [K.NAIK3 + 6, "tik", 0.35], [K.NAIK3 + 30, "tik", 0.35], [K.SEPAKAT, "turun", 0.15], [K.SEPAKAT + 14, "tik", 0.3], [K.SEPAKAT + 28, "tik", 0.3], [K.NIPU, "dentum", 0.45], [K.ADIT4, "gesek", 0.2], [K.SUMPAH + 6, "notif", 0.45],
  // what it costs
  [K.LAPOR, "hembus", 0.25], [K.LAPOR + 14, "turun", 0.16], [W("s2c07", "Live") - 2, "gedor", 0.45], [W("s2c07", "Berhenti") - 2, "gedor", 0.6],
  [K.JADI, "tik", 0.5], [K.JADI + 2, "turun", 0.15], [K.DINA9 + 62, "srooot", 0.3],
  // looking into it
  [K.TONTON + 6, "scratch", 0.2], [K.STRUK, "hembus", 0.2], [K.STRUK + 6, "tik", 0.3], [K.STRUK + 14, "tik", 0.3], [K.STRUK + 22, "tik", 0.3], [K.STRUK + 30, "tik", 0.3], [K.STRUK + 38, "tik", 0.3],
  [K.SITU, "balik", 0.25], [K.RABU, "hembus", 0.2], [K.HUJAN, "denting", 0.3], [K.DINA12 + 10, "denting", 0.25], [K.JENDELA12 + 6, "bisik", 0.28], [K.JENDELA12 + 30, "lonceng", 0.25], [K.LEWAT + 6, "hembus", 0.2],
  [K.LAP + 16, "scratch", 0.25], [K.GANTI14 + 10, "tik", 0.4], [K.TETEP, "dentum", 0.4], [K.KEKAMERA + 10, "gesek", 0.25], [W("s2c14", "kamera") - 2, "jreng", 0.5],
  [K.BERDIRI, "hembus", 0.2], [K.ARAH + 10, "balik", 0.3], [K.JENDELA15, "dentum", 0.4], [K.LUAR16, "hembus", 0.25], [K.BANGKU + 4, "denting", 0.35], [K.BUKAN + 4, "gedor", 0.4], [K.TINGGI + 6, "tik", 0.35],
  [K.JAM17, "tit", 0.3], [K.ORANG, "jreng", 0.45], [K.ORANG + 40, "detak", 0.5], [K.ORANG + 70, "detak", 0.5],
  // the proof: a heartbeat that speeds up, then the centong
  [K.MINGGU, "notif", 0.35], [K.NUNGGU, "hembus", 0.25], [K.NUNJUK, "tit", 0.3], [K.NUNJUK + 8, "jreng", 0.4],
  [K.NAIK20, "detak", 0.55], [K.NAIK20 + 30, "detak", 0.55], [K.NAIK20 + 58, "detak", 0.6], [K.NAIK20 + 84, "detak", 0.65], [K.NAIK20 + 92, "creak", 0.3],
  [K.TEMPEL, "detak", 0.65], [K.TEMPEL + 22, "detak", 0.7], [K.TEMPEL + 42, "detak", 0.7], [K.TEMPEL + 60, "detak", 0.75],
  [K.KAMU + 6, "dentum", 0.5], [W("s2c21", "Turun") - 2, "gedor", 0.45], [W("s2c21", "Sekarang") - 2, "gedor", 0.6], [JATUH + 8, "thud", 0.6],
  [K.HPNYA, "hembus", 0.25], [K.HPNYA + 10, "tik", 0.3], [K.HPNYA + 20, "tik", 0.3], [K.HPNYA + 30, "tik", 0.3], [K.HAFAL, "dentum", 0.4], [K.HAFAL + 24, "tik", 0.35], [K.HAFAL + 40, "tik", 0.35],
  [K.TAHUNYA, "balik", 0.25], [K.TAHUNYA + 14, "denting", 0.3], [K.PAPAN + 6, "dentum", 0.4],
  // caught: the old sounds may come back
  [K.GANTI23, "ding", 0.3], [K.RALAT, "whoosh", 0.25],
  [W("s2c25", "Live") - 2, "dug", 0.3], [W("s2c25", "Lanjut") - 2, "dug", 0.4], [W("s2c25", "Lanjut") + 12, "chime", 0.3], [K.TIRAI + 16, "scratch", 0.3],
  [K.PAKRT, "whoosh", 0.2], [K.DICABUT, "whoosh", 0.2], [K.DICABUT + 10, "ding", 0.3], [K.DICABUT + 26, "kaching", 0.3], [K.PAPAN26 + 10, "chime", 0.3],
  // the tail: the one thing nobody explains
  [K.EKOR, "hembus", 0.25], [K.ULANG27 + 10, "dentum", 0.3], [K.EMAK + 20, "lonceng", 0.3], [K.FOTO, "lonceng", 0.4], [K.TAMU + 10, "bisik", 0.2], [K.GESER + 30, "denting", 0.25],
  [K.END, "dentum", 0.45], [K.END + 24, "denting", 0.3],
];
// Music follows the act, kept low under the voices, dark until the man is caught.
//   her live: a low drone, and the music box that is hers · accused and banned: heartbeat, sad keys ·
//   the replays: a clock and a slow bass · through his phone: the drone · the window and the stool: heartbeat ·
//   the wait: wind, then heartbeat, cut for Bu Endang's three words · his phone: the clock · after: a calm pad ·
//   the tail: the drone, then the music box alone
const MUSIC: [number, number, string, number][] = [
  [0, K.NIPU, "seram", 0.2], [0, K.LANGSUNG, "kotakmusik", 0.09],
  [K.SUMPAH, K.UANGKOS, "cekam", 0.18],
  [K.UANGKOS, K.BERHENTI, "sedih", 0.15],
  [K.BERHENTI, K.DINA9, "cekam", 0.18],
  [K.TONTON, K.TETEP, "selidik", 0.24],
  [K.TETEP, K.BERDIRI, "seram", 0.24], [K.KEKAMERA, K.BERDIRI, "kotakmusik", 0.1],
  [K.BERDIRI, K.JAM17, "cekam", 0.2],
  [K.JAM17, K.MINGGU, "seram", 0.24],
  [K.MINGGU, K.NUNJUK, "seram", 0.18], [K.NUNGGU, K.KAMU, "angin", 0.16],
  [K.NUNJUK, K.KAMU, "cekam", 0.26],
  [K.HPNYA, K.GUYS, "selidik", 0.2],
  [K.GANTI23, K.RALAT, "lega", 0.12],
  [K.LANJUT, K.EKOR, "lega", 0.13],
  [K.EKOR, K.FOTO, "seram", 0.16],
  [K.FOTO, K.END, "kotakmusik", 0.16],
];

export const KosS2Ep3 = makeEpisode<Who, LookName, Pr>({
  end: K.END,
  shots: SHOTS,
  looks: LOOKS,
  center: (look) => (look === "emak" ? KAMAR : look === "luarSeram" ? FS : look === "live" || look === "kamarI" || look === "liveSeram" || look === "kamarISeram" ? KI : [0, 0, 0]),
  cast: { apri: APRI, dina: { ...DINA, prop: null }, endang: BU_ENDANG, isti: { ...ISTI, prop: null }, adit: ADIT, orang: PENGINTIP },
  build,
  talking,
  voice,
  sfx: SFX,
  bed: (look) => (look === "pagi" ? "burung" : look === "malam" || look === "luarSeram" ? "jangkrik" : ""),
  music: MUSIC,
  Overlays,
});
void E; void S; void POINT; void FILM;
