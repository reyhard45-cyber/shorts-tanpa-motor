// "Kos Bu Endang" Ep 10 "Udah Ada yang Bayar": everything 2D. The hook text of frame 0, the receipt (the proof, and at
// the end his own), Isti's live chrome, captions, the small name labels, subtitles and the two-second tip card.
// No emoji anywhere: the render machine may not have the font. Frames come from Episode10Time.ts.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { CL, K, W, clamp01, ease, seg, voice } from "./Episode10Time";

export const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });

const INK = "#0d0f18";
const RED = "#e5283c", GREEN = "#2f7a64", YELLOW = "#ffd85c", DARK = "rgba(13,15,24,0.9)";
const chip = (bg: string, color: string, size: number): React.CSSProperties => ({ fontFamily, fontWeight: 700, fontSize: size, color, background: bg, padding: "6px 26px", borderRadius: 22, boxShadow: "0 8px 0 rgba(0,0,0,0.2)", whiteSpace: "nowrap", display: "inline-block" });
const popIn = (f: number, at: number) => interpolate(f, [at, at + 7, at + 11], [0, 1.08, 1], CL);
const fadeIn = (f: number, at: number, d = 8) => interpolate(f, [at, at + d], [0, 1], CL);
const between = (f: number, a: number, b: number) => f >= a && f < b;
type FC = React.FC<{ f: number }>;
const Dot: React.FC<{ size?: number; color?: string }> = ({ size = 26, color = "#fff" }) => (
  <i style={{ display: "inline-block", width: size, height: size, borderRadius: size / 2, background: color, marginRight: size * 0.4, verticalAlign: "middle" }} />
);

// ---------- frame 0 ----------
/** the hook has to work before a word is heard: he wants to pay, and is refused */
const Hook: FC = ({ f }) => {
  if (f >= K.APRI2) return null;
  const s1 = interpolate(f, [0, 8], [1.06, 1], CL);
  const s2 = interpolate(f, [0, 6, 12], [1.16, 0.98, 1], CL);
  return (
    <>
      <div style={{ position: "absolute", top: 176, left: 0, right: 0, textAlign: "center", transform: `scale(${s1}) rotate(-2deg)` }}><span style={chip(YELLOW, "#3a2333", 70)}>MAU BAYAR KOS Rp750.000</span></div>
      <div style={{ position: "absolute", top: 306, left: 0, right: 0, textAlign: "center", transform: `scale(${s2}) rotate(1.5deg)` }}><span style={chip(RED, "#fff", 116)}>DITOLAK</span></div>
    </>
  );
};

// ---------- the receipt ----------
type Row = { label: string; value: string; at: number };
const Kuitansi: React.FC<{ f: number; at: number; rows: Row[]; ring?: number; ringAt?: number; no: string; tgl: string; ttd: string; lunas?: number }> = ({ f, at, rows, ring = -1, ringAt = 0, no, tgl, ttd, lunas }) => {
  const r = ring >= 0 ? interpolate(f, [ringAt, ringAt + 8, ringAt + 12], [0, 1.05, 1], CL) : 0;
  return (
    <div style={{ position: "absolute", left: 70, top: 330, width: 940, background: "#fff8e4", borderRadius: 26, padding: "26px 34px 34px", boxShadow: "0 30px 80px rgba(0,0,0,0.55)", fontFamily, transform: `scale(${interpolate(f, [at, at + 8], [0.92, 1], CL)}) rotate(-1deg)`, opacity: fadeIn(f, at, 5) }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", borderBottom: "6px solid #d9382e", paddingBottom: 10 }}>
        <span style={{ fontWeight: 700, fontSize: 84, color: "#d9382e", letterSpacing: 4 }}>KUITANSI</span>
        <span style={{ fontWeight: 600, fontSize: 38, color: "#8a8f9f" }}>No. {no}</span>
      </div>
      {rows.map((row, i) => {
        const on = f >= row.at;
        return (
          <div key={row.label} style={{ position: "relative", marginTop: 26, opacity: on ? 1 : 0.28 }}>
            <div style={{ fontWeight: 600, fontSize: 40, color: "#8a8f9f" }}>{row.label}</div>
            <div style={{ fontWeight: 700, fontSize: row.value.length > 26 ? 52 : 68, lineHeight: 1.12, color: i === ring && r > 0 ? RED : "#23252f", borderBottom: "4px dotted #c9bfa3", paddingBottom: 6, transform: `scale(${on ? interpolate(f, [row.at, row.at + 6, row.at + 10], [1.06, 0.99, 1], CL) : 1})`, transformOrigin: "0 50%" }}>{row.value}</div>
            {i === ring && r > 0 && <div style={{ position: "absolute", left: -18, right: -18, top: -8, bottom: -12, border: `12px solid ${RED}`, borderRadius: 30, transform: `scale(${r})`, opacity: clamp01(r) }} />}
          </div>
        );
      })}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 34 }}>
        <span style={{ fontWeight: 600, fontSize: 40, color: "#5c6274" }}>{tgl}</span>
        <span style={{ textAlign: "center" }}>
          <span style={{ display: "block", fontWeight: 700, fontSize: 56, color: "#3a6fb0", transform: "rotate(-6deg)", fontStyle: "italic" }}>{ttd}</span>
          <span style={{ display: "block", fontWeight: 600, fontSize: 32, color: "#8a8f9f", borderTop: "3px solid #8a8f9f", paddingTop: 2 }}>penerima uang</span>
        </span>
      </div>
      {lunas !== undefined && f >= lunas && (
        <div style={{ position: "absolute", right: 60, top: 150, border: `12px solid ${RED}`, borderRadius: 18, padding: "0 26px", fontWeight: 700, fontSize: 96, color: RED, transform: `rotate(-14deg) scale(${interpolate(f, [lunas, lunas + 5, lunas + 9], [1.6, 0.95, 1], CL)})`, background: "rgba(255,248,228,0.8)" }}>LUNAS</div>
      )}
    </div>
  );
};
/** the proof: three lines, and the third is the one he never asked about */
const Bukti: FC = ({ f }) => {
  if (!between(f, K.KUITANSI, K.TANYA)) return null;
  const hot = f >= K.KETIGA;
  const title = f < K.TIGA ? null : f < K.KETIGA ? "tiga baris" : "baris ketiga";
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <Kuitansi f={f} at={K.KUITANSI} no="014" tgl="Kemarin malam" ttd="Bu Endang" lunas={K.KUITANSI + 22} ring={hot ? 2 : -1} ringAt={K.KETIGA + 4}
        rows={[
          { label: "Sudah terima dari", value: "REZA", at: K.DARI },
          { label: "Uang sejumlah", value: "Rp1.500.000", at: K.BERAPA },
          { label: "Untuk pembayaran", value: "tunggakan kamar 3 a.n. APRI, 3 bulan", at: K.BUAT },
        ]} />
      {title && (
        <div style={{ position: "absolute", top: 170, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, hot ? K.KETIGA : K.TIGA)}) rotate(-2deg)` }}>
          <span style={chip(hot ? RED : YELLOW, hot ? "#fff" : "#3a2333", 66)}>{title}</span>
        </div>
      )}
    </AbsoluteFill>
  );
};
/** the last picture: this time there is a receipt, and it is his */
const Punyaku: FC = ({ f }) => {
  if (!between(f, K.KALI, K.END)) return null;
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <Kuitansi f={f} at={K.KALI} no="015" tgl="Hari ini" ttd="Reza" ring={-1}
        rows={[
          { label: "Sudah terima dari", value: "APRI", at: K.KALI + 8 },
          { label: "Uang sejumlah", value: "Rp750.000", at: K.KALI + 16 },
          { label: "Untuk pembayaran", value: "cicilan utang ke Reza (sisa Rp750.000)", at: K.KALI + 24 },
        ]} />
      <div style={{ position: "absolute", top: 170, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, K.KALI + 6)}) rotate(-2deg)` }}>
        <span style={chip(GREEN, "#fff", 60)}>kali ini ada kuitansinya</span>
      </div>
    </AbsoluteFill>
  );
};

// ---------- Isti's live ----------
const LIVE_A = "COWOK GLOWING NGUSIR ANAK KOS?!";
const LIVE_B = "SALAH NUDUH, MALU SENDIRI";
const Live: FC = ({ f }) => {
  const mode = between(f, K.LIVE, K.LIMA) ? 1 : between(f, K.NYANGKAL, K.CUKUP) ? 2 : between(f, K.GANTI, K.RALAT) ? 3 : 0;
  if (!mode) return null;
  const at = [0, K.LIVE, K.NYANGKAL, K.GANTI][mode];
  const changed = mode === 3 && f >= K.GANTI + 14;
  const viewers = Math.round([0, 52, 610, 1480][mode] + (f - at) * [0, 1.6, 5.2, 6.8][mode]);
  const list = mode === 1 ? ["HAH diusir??", "kasian bang apri", "yang glowing siapa", "tega banget"]
    : mode === 2 ? ["dia nggak nyangkal!!", "wah beneran", "screenshot dulu"]
    : ["LAH DIBAYARIN", "maaf ya bang reza", "judulnya ganti lagi wkwk", "malu nggak tuh"];
  return (
    <AbsoluteFill style={{ fontFamily }}>
      <div style={{ position: "absolute", inset: 0, border: "14px solid rgba(229,40,60,0.9)" }} />
      <div style={{ position: "absolute", top: 60, left: 44, right: 44, display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ position: "relative", width: 84, height: 84, borderRadius: 42, background: "#8fc4a5", border: "5px solid #fff", boxSizing: "border-box", overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 17, top: 22, width: 40, height: 36, borderRadius: 16, background: "#e9b48a" }} />
          <div style={{ position: "absolute", left: 24, top: 34, width: 8, height: 8, borderRadius: 4, background: "#23252f" }} />
          <div style={{ position: "absolute", left: 42, top: 34, width: 8, height: 8, borderRadius: 4, background: "#23252f" }} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 40, color: "#fff", textShadow: "0 3px 0 rgba(0,0,0,0.5)" }}>ISTI</div>
          <div style={{ fontWeight: 600, fontSize: 28, color: "#fff", textShadow: "0 2px 0 rgba(0,0,0,0.5)" }}>anak kos · tukang live</div>
        </div>
        <span style={{ ...chip(RED, "#fff", 38), boxShadow: "none" }}><Dot size={20} />LIVE</span>
        <span style={{ ...chip("rgba(13,15,24,0.75)", "#fff", 36), boxShadow: "none" }}>{viewers} nonton</span>
      </div>
      <div style={{ position: "absolute", top: 176, left: 30, right: 30, textAlign: "center", transform: `scale(${popIn(f, changed ? K.GANTI + 14 : at + 3)}) rotate(-1.5deg)` }}>
        <span style={{ ...chip(changed ? GREEN : RED, "#fff", 48), padding: "10px 24px" }}><Dot size={24} />{changed ? LIVE_B : LIVE_A}</span>
      </div>
      <div style={{ position: "absolute", left: 44, bottom: 640, width: 640 }}>
        {list.map((c, i) => ({ c, a: at + 10 + i * 11 })).filter((x) => f >= x.a).slice(-4).map(({ c, a }) => {
          const k = fadeIn(f, a, 6);
          return <div key={c} style={{ marginTop: 10, opacity: k * 0.96, transform: `translateY(${(1 - k) * 20}px)` }}><span style={{ ...chip("rgba(13,15,24,0.72)", "#fff", 36), boxShadow: "none", padding: "4px 20px" }}>{c}</span></div>;
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------- captions over the 3D shots ----------
type Cap = { a: number; b: number; text: string; top?: number; left?: number; bg?: string; color?: string; size?: number; rot?: number };
const CAPS: Cap[] = [
  { a: K.APRI2 + 8, b: K.NOLAK, text: "bawa Rp750.000 buat nyicil", bg: YELLOW, size: 56, rot: -2 },
  { a: K.NOLAK + 6, b: K.KATANYA, text: "ditolak", bg: RED, color: "#fff", size: 76, rot: 2 },
  { a: K.KATANYA + 6, b: K.SIAPA, text: "\"kamarmu udah ada yang bayar\"", bg: DARK, color: "#fff", size: 50 },
  { a: K.RAHASIA + 6, b: K.PASAR, text: "RAHASIA", bg: YELLOW, size: 76, rot: -3 },
  { a: K.PERNAH + 4, b: K.SEMALAM, text: "DULU", bg: DARK, color: "#fff", size: 52, top: 190, left: 50 },
  { a: K.PERNAH + 10, b: K.GANTENG, text: "\"kamarmu udah ada yang nanya\"", bg: "#fff", size: 48, top: 1080, rot: -2 },
  { a: K.GANTENG + 6, b: K.SEMALAM, text: "yang ganteng itu", bg: YELLOW, size: 64, rot: 2 },
  { a: K.SEMALAM + 4, b: K.REZA7, text: "SEMALAM", bg: DARK, color: "#fff", size: 52, top: 190, left: 50 },
  { a: K.SEMALAM + 34, b: K.NUNJUK, text: "amplop ke Bu Endang", bg: YELLOW, size: 56, rot: -2 },
  { a: K.NUNJUK + 10, b: K.REZA7, text: "nunjuk kamar nomor 3", bg: RED, color: "#fff", size: 58, rot: 2 },
  { a: K.REZA7 + 6, b: K.BARENG, text: "ganteng · wangi", bg: YELLOW, size: 64, rot: -2 },
  { a: K.BARENG + 6, b: K.AMBIL, text: "tiap hari bareng Dina", bg: DARK, color: "#fff", size: 54 },
  { a: K.AMBIL + 8, b: K.BERES, text: "sekarang kamarku juga", bg: RED, color: "#fff", size: 58, rot: -2 },
  { a: K.KOPER + 8, b: K.ADIT9, text: "isi hidup: satu koper", bg: DARK, color: "#fff", size: 56, top: 260 },
  { a: K.ADIT9 + 26, b: K.SEBAR, text: "DIUSIR?!", bg: "#fff", size: 60, top: 520, left: 90, rot: -8 },
  { a: K.ADIT9 + 44, b: K.SEBAR, text: "DIBELI?!", bg: "#fff", size: 60, top: 640, left: 640, rot: 7 },
  { a: K.LIMA + 8, b: K.REZA11, text: "lima menit kemudian", bg: DARK, color: "#fff", size: 54, top: 500 },
  { a: K.NIH + 6, b: K.LHO, text: "kunci kamar nomor 3", bg: YELLOW, size: 58, rot: -2 },
  { a: K.ADUH + 8, b: K.NYANGKAL, text: "\"udah minta dirahasiain\"", bg: RED, color: "#fff", size: 52, rot: 2 },
  { a: K.NGEREBUT + 8, b: K.PULANG, text: "tersangka: REZA", bg: YELLOW, size: 66, top: 500, rot: 2 },
  { a: K.KOPER16 + 6, b: K.KAN, text: "kok koper di luar?", bg: "#fff", size: 58, rot: -2 },
  { a: K.IYA + 12, b: K.BACA, text: "buku kuitansi", bg: YELLOW, size: 60, rot: -2 },
  { a: K.TANYA + 8, b: K.BISA, text: "yang dibayar: TUNGGAKANNYA", bg: RED, color: "#fff", size: 54, rot: -2 },
  { a: K.BISA + 8, b: K.STEMPEL, text: "\"udah ada yang bayar\" = bisa apa aja", bg: DARK, color: "#fff", size: 44, top: 1120 },
  { a: K.STEMPEL + 20, b: K.NOLEH, text: "kuitansi: jelas", bg: GREEN, color: "#fff", size: 62, top: 190, rot: -2 },
  { a: K.NOLEH + 8, b: K.GUYS, text: "yang salah nuduh: APRI", bg: YELLOW, size: 60, top: 500, rot: 2 },
  { a: K.RALAT + 34, b: K.KAKU, text: "LAH?!", bg: "#fff", size: 60, top: 520, left: 110, rot: -8 },
  { a: K.RALAT + 50, b: K.KAKU, text: "DIBAYARIN?!", bg: "#fff", size: 56, top: 640, left: 580, rot: 6 },
  { a: K.KAKU + 10, b: K.SEKARANG, text: "minggu lalu: dituduh", bg: DARK, color: "#fff", size: 54 },
  { a: K.SEKARANG + 6, b: K.DUA, text: "sekarang: nuduh", bg: RED, color: "#fff", size: 60, rot: -2 },
  { a: K.SEPUPU + 10, b: K.BEKU, text: "REZA = SEPUPU DINA", bg: YELLOW, size: 62, rot: -2 },
  { a: K.SELAMA + 6, b: K.NIH30, text: "foto \"pakai hati\" itu: di nikahan kakak Reza", bg: "#fff", size: 40, top: 300, rot: 2 },
  { a: K.NIH30 + 12, b: K.SISA, text: "Rp750.000 dulu", bg: YELLOW, size: 64, rot: -2 },
  { a: K.SISA + 6, b: K.MANA, text: "sisa utang: Rp750.000", bg: DARK, color: "#fff", size: 56 },
  { a: K.MANA + 14, b: K.IBU, text: "kuitansinya mana?", bg: "#fff", size: 60, rot: -2 },
  { a: W("l32", "Selembar") - 2, b: K.TULIS, text: "selembar: Rp1.000", bg: YELLOW, size: 64, rot: 2 },
  { a: K.TULIS + 10, b: K.NUNGGAK, text: "utang ke Bu Endang: LUNAS", bg: GREEN, color: "#fff", size: 54, top: 260, rot: -2 },
];
const Caps: FC = ({ f }) => (
  <>
    {CAPS.filter((c) => f >= c.a && f < c.b).map((c) => (
      <div key={c.text + c.a} style={{ position: "absolute", top: c.top ?? 300, left: c.left ?? 0, right: c.left === undefined ? 0 : undefined, textAlign: "center", transform: `scale(${popIn(f, c.a)}) rotate(${c.rot ?? 0}deg)` }}>
        <span style={chip(c.bg ?? YELLOW, c.color ?? "#3a2333", c.size ?? 56)}>{c.text}</span>
      </div>
    ))}
  </>
);

// small name labels, shown once per character
const LABELS: { at: number; name: string; sub: string; color: string }[] = [
  { at: 14, name: "BU ENDANG", sub: "ibu kos", color: "#7a4fa3" },
  { at: K.APRI2 + 4, name: "APRI", sub: "nunggak kos tiga bulan", color: "#f08a3c" },
  { at: K.GANTENG + 4, name: "REZA", sub: "anak kos baru", color: "#5a86b8" },
  { at: K.ADIT9 + 4, name: "ADIT", sub: "mulut ember", color: "#e94b4b" },
  { at: K.DINA28 + 20, name: "DINA", sub: "calon pemilik kedai kopi", color: "#8a5a3c" },
];
const Labels: FC = ({ f }) => {
  const l = LABELS.find((x) => f >= x.at && f < x.at + 56);
  if (!l) return null;
  const k = f - l.at;
  const o = interpolate(k, [0, 7, 47, 56], [0, 1, 1, 0], CL);
  return (
    <div style={{ position: "absolute", bottom: 640, left: 50, opacity: o, transform: `translateX(${(1 - clamp01(k / 7)) * -30}px)`, fontFamily, display: "flex", alignItems: "center", gap: 10 }}>
      <span style={{ fontWeight: 700, fontSize: 40, color: "#fff", background: l.color, padding: "4px 20px", borderRadius: 14 }}>{l.name}</span>
      <span style={{ fontWeight: 600, fontSize: 32, color: "#3a2333", background: "#fff", padding: "4px 16px", borderRadius: 12 }}>{l.sub}</span>
    </div>
  );
};

const NAMES: Record<string, string> = { apri: "APRI", endang: "BU ENDANG", dina: "DINA", isti: "ISTI", adit: "ADIT", reza: "REZA" };
const Subtitle: FC = ({ f }) => {
  const l = voice.lines.find((x) => f >= x.start - 2 && f <= x.end + 6);
  if (!l || f >= K.END) return null;
  const name = NAMES[l.who];
  // long narration lines are shown a sentence at a time, so the block never grows past three lines
  const cuts = [0, ...l.words.map((w, i) => (/[.?!]$/.test(w.w) && i < l.words.length - 1 ? i + 1 : -1)).filter((i) => i > 0)];
  let from = 0;
  for (const c of cuts) if (f >= l.words[c].f - 3) from = c;
  const to = cuts.find((c) => c > from) ?? l.words.length;
  return (
    <div style={{ position: "absolute", bottom: 360, left: 50, right: 50, textAlign: "center", fontFamily }}>
      {name && <div style={{ display: "inline-block", fontWeight: 700, fontSize: 34, color: "#3a2333", background: YELLOW, padding: "4px 18px", borderRadius: 12, marginBottom: 12 }}>{name}</div>}
      <div style={{ fontWeight: 700, fontSize: 60, lineHeight: 1.18 }}>
        {l.words.slice(from, to).map((w, i) => {
          const on = f >= w.f;
          return <span key={i} style={{ color: on ? (f <= w.e ? "#ffe066" : "#fff") : "rgba(255,255,255,0.55)", WebkitTextStroke: "10px #3a2333", paintOrder: "stroke fill", marginRight: 14, display: "inline-block" }}>{w.w}</span>;
        })}
      </div>
    </div>
  );
};

/** the tip, two seconds, no question */
const EndCard: FC = ({ f }) => {
  const k = f - K.END;
  if (k < 0) return null;
  const second = interpolate(k, [22, 30, 34], [0, 1.05, 1], CL);
  return (
    <AbsoluteFill style={{ background: "#101019", fontFamily }}>
      <div style={{ position: "absolute", top: 330, left: 60, right: 60, textAlign: "center", opacity: fadeIn(f, K.END + 2) }}>
        <div style={{ fontWeight: 600, fontSize: 60, color: "#aab0c8" }}>Bayar kos atau utang?</div>
        <div style={{ fontWeight: 700, fontSize: 132, lineHeight: 1.06, color: YELLOW, marginTop: 10 }}>Minta<br />kuitansi.</div>
      </div>
      <div style={{ position: "absolute", top: 900, left: 90, right: 90, background: GREEN, borderRadius: 40, padding: "22px 30px 26px", textAlign: "center", transform: `scale(${second})`, opacity: clamp01(second) }}>
        <div style={{ fontWeight: 700, fontSize: 54, lineHeight: 1.3, color: "#fff" }}>dari siapa · berapa · untuk apa<br />tanggal · tanda tangan</div>
      </div>
    </AbsoluteFill>
  );
};

/** every 2D layer, in drawing order */
export const Overlays: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Hook f={f} />
    <Caps f={f} />
    <Live f={f} />
    <Bukti f={f} />
    <Punyaku f={f} />
    <Labels f={f} />
    <Subtitle f={f} />
    <EndCard f={f} />
  </>
);
void ease; void seg;
