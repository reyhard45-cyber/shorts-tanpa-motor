// Shared 2D pieces for "Kos Bu Endang" Season 2 from Ep 2 on: the hook lines of frame 0, captions, name labels,
// subtitles, Isti's live chrome, the back of Apri's receipt, the clock chip and the two-second tip card.
// No emoji (the render machine may not have the font), no "Part", no series name.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { loadFont } from "@remotion/google-fonts/Fredoka";

export const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });

export const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const INK = "#0d0f18";
export const RED = "#e5283c", GREEN = "#2f7a64", YELLOW = "#ffd85c", BLUE = "#4fb8ff", DARK = "rgba(13,15,24,0.9)";
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const chip = (bg: string, color: string, size: number): React.CSSProperties => ({ fontFamily, fontWeight: 700, fontSize: size, color, background: bg, padding: "6px 26px", borderRadius: 22, boxShadow: "0 8px 0 rgba(0,0,0,0.2)", whiteSpace: "nowrap", display: "inline-block" });
export const popIn = (f: number, at: number) => interpolate(f, [at, at + 7, at + 11], [0, 1.08, 1], CL);
export const fadeIn = (f: number, at: number, d = 8) => interpolate(f, [at, at + d], [0, 1], CL);
export const between = (f: number, a: number, b: number) => f >= a && f < b;
export const Dot: React.FC<{ size?: number; color?: string }> = ({ size = 26, color = "#fff" }) => (
  <i style={{ display: "inline-block", width: size, height: size, borderRadius: size / 2, background: color, marginRight: size * 0.4, verticalAlign: "middle" }} />
);
export const Ring: React.FC<{ f: number; at: number; pad?: number }> = ({ f, at, pad = 12 }) => {
  const r = interpolate(f, [at, at + 8, at + 12], [0, 1.05, 1], CL);
  return r > 0 ? <div style={{ position: "absolute", inset: -pad, border: `12px solid ${RED}`, borderRadius: 30, transform: `scale(${r})`, opacity: clamp01(r), pointerEvents: "none" }} /> : null;
};
/** a centred chip that pops in: the usual title over a full-screen insert */
export const Judul: React.FC<{ f: number; at: number; text: string; top?: number; bg?: string; color?: string; size?: number; rot?: number }> = ({ f, at, text, top = 170, bg = YELLOW, color = "#3a2333", size = 58, rot = -2 }) => (
  <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, at)}) rotate(${rot}deg)` }}><span style={chip(bg, color, size)}>{text}</span></div>
);

/** frame 0: two lines that have to read before a word is heard. Shown from frame 0 at full size (no fade) */
export const Hook: React.FC<{ f: number; until: number; a: string; b: string; sizeA?: number; sizeB?: number }> = ({ f, until, a, b, sizeA = 70, sizeB = 70 }) => {
  if (f >= until) return null;
  const s1 = interpolate(f, [0, 8], [1.06, 1], CL);
  const s2 = interpolate(f, [0, 6, 12], [1.14, 0.98, 1], CL);
  return (
    <>
      <div style={{ position: "absolute", top: 176, left: 0, right: 0, textAlign: "center", transform: `scale(${s1}) rotate(-2deg)` }}><span style={chip(YELLOW, "#3a2333", sizeA)}>{a}</span></div>
      <div style={{ position: "absolute", top: 312, left: 0, right: 0, textAlign: "center", transform: `scale(${s2}) rotate(1.5deg)` }}><span style={chip(RED, "#fff", sizeB)}>{b}</span></div>
    </>
  );
};

/** the back of a shop receipt, in Apri's handwriting */
export const Struk: React.FC<{ f: number; at: number; rows: [string, number][]; top?: number; small?: boolean }> = ({ f, at, rows, top = 420, small }) => (
  <div style={{ position: "absolute", left: small ? 250 : 170, top, width: small ? 580 : 740, background: "#fffdf2", padding: small ? "26px 34px 34px" : "40px 50px 60px", fontFamily, transform: `rotate(-3deg) scale(${interpolate(f, [at, at + 8], [0.9, 1], CL)})`, opacity: fadeIn(f, at, 5), boxShadow: "0 26px 60px rgba(0,0,0,0.5)", clipPath: "polygon(0 0, 100% 0, 100% 96%, 92% 100%, 84% 96%, 76% 100%, 68% 96%, 60% 100%, 52% 96%, 44% 100%, 36% 96%, 28% 100%, 20% 96%, 12% 100%, 4% 96%, 0 100%)" }}>
    <div style={{ fontWeight: 600, fontSize: small ? 26 : 32, color: "#b9b4a0", letterSpacing: 3, transform: "scaleX(-1)", textAlign: "right" }}>WARUNG · TOTAL Rp4.000</div>
    {rows.map(([t, a], i) => (
      <div key={t} style={{ fontWeight: 700, fontSize: small ? 52 : 76, lineHeight: 1.3, color: "#2a4fb0", fontStyle: "italic", opacity: f >= a ? 1 : 0, transform: `rotate(${[-1, 0.8, -0.6, 0.5, -0.4][i % 5]}deg) translateX(${f >= a ? 0 : -20}px)` }}>{t}</div>
    ))}
  </div>
);

/** Isti's live, drawn over whatever the 3D shot shows. `title` may change at `swapAt` to `title2` (green) */
export const Live: React.FC<{ f: number; at: number; title: string; viewers: number; rate: number; comments: string[]; green?: boolean; size?: number; frame?: boolean }> = ({ f, at, title, viewers, rate, comments, green, size = 48, frame = true }) => (
  <AbsoluteFill style={{ fontFamily }}>
    {frame && <div style={{ position: "absolute", inset: 0, border: "14px solid rgba(229,40,60,0.9)" }} />}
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
      <span style={{ ...chip("rgba(13,15,24,0.75)", "#fff", 36), boxShadow: "none" }}>{Math.round(viewers + (f - at) * rate).toLocaleString("id-ID")} nonton</span>
    </div>
    {title && (
      <div style={{ position: "absolute", top: 176, left: 30, right: 30, textAlign: "center", transform: `scale(${popIn(f, at + 3)}) rotate(-1.5deg)` }}>
        <span style={{ ...chip(green ? GREEN : RED, "#fff", size), padding: "10px 24px" }}><Dot size={24} />{title}</span>
      </div>
    )}
    <div style={{ position: "absolute", left: 44, bottom: 640, width: 700 }}>
      {comments.map((c, i) => ({ c, a: at + 10 + i * 11 })).filter((x) => f >= x.a).slice(-4).map(({ c, a }) => {
        const k = fadeIn(f, a, 6);
        return <div key={c} style={{ marginTop: 10, opacity: k * 0.96, transform: `translateY(${(1 - k) * 20}px)` }}><span style={{ ...chip("rgba(13,15,24,0.72)", "#fff", 36), boxShadow: "none", padding: "4px 20px" }}>{c}</span></div>;
      })}
    </div>
  </AbsoluteFill>
);

export type Cap = { a: number; b: number; text: string; top?: number; left?: number; bg?: string; color?: string; size?: number; rot?: number };
export const Caps: React.FC<{ f: number; caps: Cap[] }> = ({ f, caps }) => (
  <>
    {caps.filter((c) => f >= c.a && f < c.b).map((c) => (
      <div key={c.text + c.a} style={{ position: "absolute", top: c.top ?? 300, left: c.left ?? 0, right: c.left === undefined ? 0 : undefined, textAlign: "center", transform: `scale(${popIn(f, c.a)}) rotate(${c.rot ?? 0}deg)` }}>
        <span style={chip(c.bg ?? YELLOW, c.color ?? "#3a2333", c.size ?? 56)}>{c.text}</span>
      </div>
    ))}
  </>
);

/** the clock in the corner: [from, to, text] */
export const Jam: React.FC<{ f: number; jam: [number, number, string][]; color?: string }> = ({ f, jam, color = BLUE }) => {
  const j = jam.find(([a, b]) => f >= a && f < b);
  if (!j) return null;
  return (
    <div style={{ position: "absolute", top: 60, right: 44, fontFamily, transform: `scale(${popIn(f, j[0])})`, transformOrigin: "100% 0" }}>
      <span style={{ ...chip(DARK, color, 70), borderRadius: 26 }}>{j[2]}</span>
    </div>
  );
};

export type LabelDef = { at: number; name: string; sub: string; color: string };
export const Labels: React.FC<{ f: number; labels: LabelDef[] }> = ({ f, labels }) => {
  const l = labels.find((x) => f >= x.at && f < x.at + 56);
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
export const WARNA = { apri: "#f08a3c", dina: "#8a5a3c", endang: "#7a4fa3", adit: "#e94b4b", isti: "#3f9750" };

type Line = { id: string; who: string; start: number; end: number; words: { w: string; f: number; e: number }[] };
const NAMES: Record<string, string> = { apri: "APRI", endang: "BU ENDANG", dina: "DINA", isti: "ISTI", adit: "ADIT" };
/** word-by-word subtitles. Narration ("narasi") carries no name tag; long lines show a sentence at a time */
export const Subtitle: React.FC<{ f: number; lines: Line[]; end: number; names?: Record<string, string> }> = ({ f, lines, end, names = {} }) => {
  const l = lines.find((x) => f >= x.start - 2 && f <= x.end + 6);
  if (!l || f >= end) return null;
  const name = names[l.id] ?? NAMES[l.who];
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
export const TipCard: React.FC<{ f: number; at: number; tanya: string; besar: React.ReactNode; kotak: React.ReactNode; sizeBesar?: number; sizeKotak?: number }> = ({ f, at, tanya, besar, kotak, sizeBesar = 132, sizeKotak = 48 }) => {
  const k = f - at;
  if (k < 0) return null;
  const second = interpolate(k, [22, 30, 34], [0, 1.05, 1], CL);
  return (
    <AbsoluteFill style={{ background: "#101019", fontFamily }}>
      <div style={{ position: "absolute", top: 320, left: 60, right: 60, textAlign: "center", opacity: fadeIn(f, at + 2) }}>
        <div style={{ fontWeight: 600, fontSize: 60, color: "#aab0c8" }}>{tanya}</div>
        <div style={{ fontWeight: 700, fontSize: sizeBesar, lineHeight: 1.08, color: YELLOW, marginTop: 10 }}>{besar}</div>
      </div>
      <div style={{ position: "absolute", top: 930, left: 80, right: 80, background: GREEN, borderRadius: 40, padding: "22px 30px 26px", textAlign: "center", transform: `scale(${second})`, opacity: clamp01(second) }}>
        <div style={{ fontWeight: 700, fontSize: sizeKotak, lineHeight: 1.28, color: "#fff" }}>{kotak}</div>
      </div>
    </AbsoluteFill>
  );
};
