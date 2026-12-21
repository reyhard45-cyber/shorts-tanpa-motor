// "Struk dari Besok": bagian yang dipakai bersama ketiga part. Diangkat dari klip tes gaya (TesGaya.tsx) yang
// disetujui user 21 Des 2026: wajah digambar ulang tiap frame, kepala bantal yang penyok, dan waktu yang seluruhnya
// dibaca dari file suara, jadi animasi ikut bergeser sendiri kalau suaranya dibuat ulang.
import { Expr } from "../warga/face";
import { ArmPose, Pose, Warga, walkPose } from "../warga/rig";
import { Kata, Kunci, Muka, hidupkan, mukaPada, raut, sejakKunci } from "../warga/wajah";
import { V3, ease, hidup, lerp, lerp3, seg } from "../kos/S2Engine";

export type Baris = { id: string; who: string; start: number; end: number; file: string | null; words: Kata[] };
/** `sketsa` = waktu masih perkiraan (tools/voice_struk_p1.py --sketsa): suara belum dibuat */
export type Suara = { fps: number; total: number; sketsa?: boolean; lines: Baris[] };

export function waktu(voice: Suara) {
  const baris = (id: string) => { const l = voice.lines.find((x) => x.id === id); if (!l) throw new Error("baris suara tidak ada: " + id); return l; };
  const S = (id: string) => baris(id).start;
  const E = (id: string) => baris(id).end;
  /** frame mulai kata pertama yang berawalan `w` di baris itu */
  const W = (id: string, w: string, ke = 0) => { const k = baris(id).words.filter((x) => x.w.toLowerCase().replace(/^\W+/, "").startsWith(w))[ke]; return k ? k.f : baris(id).start; };
  const kata = (who: string): Kata[] => voice.lines.filter((l) => l.who === who).flatMap((l) => l.words);
  const bicara = (who: string, f: number) => voice.lines.some((l) => l.who === who && f >= l.start - 1 && f <= l.end + 1 && l.words.some((w) => f >= w.f && f <= w.e));
  return { S, E, W, kata, bicara };
}

/** naik cepat, tahan, lepas dengan lentingan balik (negatif = memanjang sebentar) */
export const pukul = (d: number, tahan: number) => {
  if (d < 0) return 0;
  if (d < 3) return ease(d / 3);
  if (d < 3 + tahan) return 1;
  const v = (d - 3 - tahan) / 9;
  return Math.exp(-2.4 * v) * Math.cos(5.2 * v);
};
export const mix = (a: ArmPose, b: ArmPose, t: number): ArmPose => ({ swing: lerp(a.swing ?? 0, b.swing ?? 0, t), raise: lerp(a.raise ?? 0, b.raise ?? 0, t), bend: lerp(a.bend ?? 0, b.bend ?? 0, t) });

/** arah pandang (x: + kanan layar, y: + bawah) dari daftar [frame, x, y]; mata pindah dalam 4 frame, seperti mata sungguhan */
export type Titik = [number, number, number];
export const jalur = (titik: Titik[], f: number): [number, number] => {
  let i = 0;
  for (let j = 0; j < titik.length; j++) if (f >= titik[j][0]) i = j;
  const a = titik[i], p = titik[Math.max(0, i - 1)];
  const k = ease(seg(f, a[0], a[0] + 4));
  return [lerp(p[1], a[1], k), lerp(p[2], a[2], k)];
};
/** frame yang wajib kedip: tiap kali raut berganti ke raut yang matanya tidak sedang terbelalak, dan tiap kali pandangan pindah */
export const kedipDari = (kunci: Kunci[], tatap: Titik[] = []): number[] => [
  ...kunci.filter((k) => (typeof k.muka === "string" ? raut(k.muka) : { ...raut("netral"), ...k.muka }).buka <= 1.1).map((k) => k.f + 1),
  ...tatap.map((t) => t[0] + 1),
];

/** berjalan lurus dari a ke b selama f0..f1: posisi, arah hadap, dan fase langkah (undefined = sedang diam) */
export const pindah = (f: number, f0: number, f1: number, a: V3, b: V3, langkahPerM = 1.05): { pos: V3; turn: number; jalan: number | undefined } => {
  const k = seg(f, f0, f1), dx = b[0] - a[0], dz = b[2] - a[2];
  return { pos: lerp3(a, b, k), turn: Math.atan2(dx, dz), jalan: k > 0 && k < 1 ? (k * Math.hypot(dx, dz) * langkahPerM) % 1 : undefined };
};

export type Blok = {
  pos: V3; turn?: number; pose?: Pose;
  /** fase langkah 0..1; `lari` memperbesar ayunan dan mencondongkan badan */
  jalan?: number; lari?: boolean;
  /** duduk dengan kaki lurus ke depan (di bangku, atau jatuh terduduk) */
  duduk?: boolean;
  /** raut badan untuk lonjakan dan gemetar (LONJAK/GEMETAR di S2Engine); wajahnya sendiri dari garis waktu raut */
  expr?: Expr;
  tatap?: [number, number];
};
export type Bantal = { tekan: number; penyok: number; sisi?: 1 | -1 };

export class Pemain {
  w: Warga;
  kedipDi: number[];
  constructor(spec: ConstructorParameters<typeof Warga>[0], public seed: number, public raut: Kunci[], public kata: Kata[], tatap: Titik[] = []) {
    this.w = new Warga(spec);
    this.kedipDi = kedipDari(raut, tatap);
  }
  /** `b` null = tidak ada di gambar. `bicara` 0..1. `ubah` boleh menyentuh wajah sebelum digambar (mengunyah, basah). */
  atur(f: number, b: Blok | null | undefined, bicara: number, bantal: Bantal = { tekan: 0, penyok: 0 }, ubah?: (m: Muka) => void) {
    const w = this.w;
    w.root.visible = !!b;
    if (!b) return;
    let dasar: Pose = b.pose ?? {};
    if (b.jalan !== undefined) {
      const wp = walkPose(b.jalan, b.lari ? 1.45 : 1);
      dasar = { ...wp, ...dasar, armL: dasar.armL ?? wp.armL, armR: dasar.armR ?? wp.armR, leanFwd: (dasar.leanFwd ?? 0) + (b.lari ? 0.2 : 0.04) };
    }
    if (b.duduk) dasar = { legL: 1.5, legR: 1.5, ...dasar };
    const { pose, dx } = hidup(dasar, {
      f, seed: this.seed, expr: b.expr ?? "netral", ganti: sejakKunci(this.raut, f), potong: false, bicara,
      jalan: b.jalan !== undefined, duduk: b.duduk, tanganL: !!(b.pose && b.pose.armL), tanganR: !!(b.pose && b.pose.armR),
    });
    w.root.rotation.set(0, 0, 0);
    w.setPose({ ...pose, turn: b.turn ?? 0 });
    w.root.position.set(b.pos[0] + dx, b.pos[1], b.pos[2]);
    w.setBantal(bantal.tekan, bantal.penyok, bantal.sisi ?? 1);
    const m = mukaPada(this.raut, f);
    m.kerut = bantal.penyok; m.kerutSisi = bantal.sisi ?? 1;
    if (ubah) ubah(m);
    w.setMuka(hidupkan(m, { f, seed: this.seed * 3 + 1, kata: this.kata, tatap: b.tatap ?? [0, 0], kedipDi: this.kedipDi, toleh: (pose.headTurn ?? 0) * 0.6, angguk: (pose.headNod ?? 0) * 0.5 }));
    w.root.updateMatrixWorld(true);
  }
}
