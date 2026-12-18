// "Kos Bu Endang" Season 2 Ep 1 "Speaker Ketawa Jam Dua": everything 2D. The hook text of frame 0, the "HIHIHI" that
// grows and stutters, the back of the receipt, the muted video call, the clock, Isti's live chrome, captions, name
// labels, subtitles and the two-second tip card. No emoji (the render machine may not have the font), no "Part",
// no series name: Season 2 titles carry neither.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { CL, E, K, S, W, clamp01, ease, seg, voice } from "./S2Episode1Time";

export const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });

const INK = "#0d0f18";
const RED = "#e5283c", GREEN = "#2f7a64", YELLOW = "#ffd85c", BLUE = "#4fb8ff", DARK = "rgba(13,15,24,0.9)";
const chip = (bg: string, color: string, size: number): React.CSSProperties => ({ fontFamily, fontWeight: 700, fontSize: size, color, background: bg, padding: "6px 26px", borderRadius: 22, boxShadow: "0 8px 0 rgba(0,0,0,0.2)", whiteSpace: "nowrap", display: "inline-block" });
const popIn = (f: number, at: number) => interpolate(f, [at, at + 7, at + 11], [0, 1.08, 1], CL);
const fadeIn = (f: number, at: number, d = 8) => interpolate(f, [at, at + d], [0, 1], CL);
const between = (f: number, a: number, b: number) => f >= a && f < b;
type FC = React.FC<{ f: number }>;
const Dot: React.FC<{ size?: number; color?: string }> = ({ size = 26, color = "#fff" }) => (
  <i style={{ display: "inline-block", width: size, height: size, borderRadius: size / 2, background: color, marginRight: size * 0.4, verticalAlign: "middle" }} />
);

// ---------- frame 0 ----------
/** the hook has to work before a word is heard: the hour, and a speaker laughing by itself */
const Hook: FC = ({ f }) => {
  if (f >= K.JAM2) return null;
  const s1 = interpolate(f, [0, 8], [1.06, 1], CL);
  const s2 = interpolate(f, [0, 6, 12], [1.14, 0.98, 1], CL);
  return (
    <>
      <div style={{ position: "absolute", top: 176, left: 0, right: 0, textAlign: "center", transform: `scale(${s1}) rotate(-2deg)` }}><span style={chip(YELLOW, "#3a2333", 84)}>JAM 02.00 PAGI</span></div>
      <div style={{ position: "absolute", top: 318, left: 0, right: 0, textAlign: "center", transform: `scale(${s2}) rotate(1.5deg)` }}><span style={chip(RED, "#fff", 62)}>SPEAKERNYA KETAWA SENDIRI</span></div>
    </>
  );
};

// ---------- the laugh, written out ----------
/** [from, to, size, where (top px), stutter] : the laugh as lettering, bigger when they scream, broken at the gate */
const HIHI: [number, number, number, number, boolean?][] = [
  [0, K.JAM2, 150, 470], [K.JAM2, K.DICABUT, 190, 520], [K.MASIH + 4, K.BAYI, 190, 520], [W("s2a11", "dia") - 8, K.TERIAK, 190, 520],
  [K.TERIAK + 30, K.LAGI, 210, 330], [K.LAGI + 34, K.DUA13, 300, 420], [K.BERARTI + 6, K.MIC, 170, 520],
  [K.PAGAR + 20, K.PUTUS, 120, 430], [K.PUTUS, K.BALIK, 150, 430, true], [K.BALIK + 50, K.DALAM, 150, 430],
  [E("s2a19") + 2, K.BUKA, 200, 430], [K.KELUAR + 36, K.KILAS, 170, 300],
];
const Hihihi: FC = ({ f }) => {
  const h = HIHI.find(([a, b]) => f >= a && f < b);
  if (!h) return null;
  const [a, , size, top, putus] = h;
  const n = putus ? 3 : 3 + (Math.floor((f - a) / 9) % 3);
  const parts = Array.from({ length: n }, (_, i) => "HI");
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center", fontFamily, fontWeight: 700, fontSize: size, lineHeight: 1, color: BLUE, WebkitTextStroke: `${Math.round(size * 0.09)}px #10152f`, paintOrder: "stroke fill", transform: `scale(${a === 0 ? 1 : popIn(f, a)}) rotate(${Math.sin(f * 0.7) * 2.5}deg)`, textShadow: "0 0 40px rgba(79,184,255,0.7)" }}>
      {parts.map((p, i) => {
        const on = !putus || Math.floor((f - a) / 6 + i * 1.7) % 3 === 0;
        return <span key={i} style={{ display: "inline-block", opacity: on ? 1 : 0.12, transform: `translateY(${Math.sin(f * 0.9 + i * 1.3) * size * 0.06}px)`, marginRight: putus ? size * 0.35 : 0 }}>{p}{putus ? "…" : ""}</span>;
      })}
    </div>
  );
};

// ---------- the back of the receipt ----------
const Struk: React.FC<{ f: number; at: number; rows: [string, number][]; top?: number; small?: boolean }> = ({ f, at, rows, top = 420, small }) => (
  <div style={{ position: "absolute", left: small ? 250 : 170, top, width: small ? 580 : 740, background: "#fffdf2", padding: small ? "26px 34px 34px" : "40px 50px 60px", fontFamily, transform: `rotate(-3deg) scale(${interpolate(f, [at, at + 8], [0.9, 1], CL)})`, opacity: fadeIn(f, at, 5), boxShadow: "0 26px 60px rgba(0,0,0,0.5)", clipPath: "polygon(0 0, 100% 0, 100% 96%, 92% 100%, 84% 96%, 76% 100%, 68% 96%, 60% 100%, 52% 96%, 44% 100%, 36% 96%, 28% 100%, 20% 96%, 12% 100%, 4% 96%, 0 100%)" }}>
    <div style={{ fontWeight: 600, fontSize: small ? 26 : 32, color: "#b9b4a0", letterSpacing: 3, transform: "scaleX(-1)", textAlign: "right" }}>WARUNG · TOTAL Rp4.000</div>
    {rows.map(([t, a], i) => (
      <div key={t} style={{ fontWeight: 700, fontSize: small ? 52 : 78, lineHeight: 1.3, color: "#2a4fb0", fontStyle: "italic", opacity: f >= a ? 1 : 0, transform: `rotate(${[-1, 0.8, -0.6, 0.5][i % 4]}deg) translateX(${f >= a ? 0 : -20}px)` }}>{t}</div>
    ))}
  </div>
);
const Catatan: FC = ({ f }) => {
  if (!between(f, K.CATAT, K.HANTU)) return null;
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <Struk f={f} at={K.CATAT} rows={[["Malam 1 : 02.00", K.CATAT + 12], ["Malam 2 : 02.00", K.CATAT + 26], ["Malam 3 : 02.00", K.CATAT + 40]]} />
      <div style={{ position: "absolute", top: 190, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, K.CATAT + 4)}) rotate(-2deg)` }}><span style={chip(YELLOW, "#3a2333", 60)}>dicatat di balik struk</span></div>
      <div style={{ position: "absolute", top: 1150, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, K.CATAT + 50)}) rotate(2deg)` }}><span style={chip(RED, "#fff", 64)}>jamnya selalu sama</span></div>
    </AbsoluteFill>
  );
};

// ---------- phone screens (made-up apps) ----------
const Wajah: React.FC<{ size: number; ketawa?: boolean }> = ({ size, ketawa = true }) => (
  <div style={{ position: "relative", width: size, height: size * 0.92, borderRadius: size * 0.3, background: "#f1c6a2", margin: "0 auto" }}>
    <div style={{ position: "absolute", left: size * 0.36, top: -size * 0.08, width: size * 0.28, height: size * 0.16, borderRadius: "50%", background: "#3b2420" }} />
    {[0.26, 0.6].map((x) => <div key={x} style={{ position: "absolute", left: size * x, top: size * 0.3, width: size * 0.14, height: size * 0.09, borderTop: `${size * 0.04}px solid #2b1b17`, borderRadius: "50% 50% 0 0" }} />)}
    <div style={{ position: "absolute", left: size * 0.3, top: size * 0.5, width: size * 0.4, height: ketawa ? size * 0.24 : size * 0.05, borderRadius: `0 0 ${size * 0.2}px ${size * 0.2}px`, background: "#7a2b30" }} />
    {[0.1, 0.72].map((x) => <div key={x} style={{ position: "absolute", left: size * x, top: size * 0.46, width: size * 0.18, height: size * 0.11, borderRadius: "50%", background: "rgba(240,110,120,0.45)" }} />)}
  </div>
);
/** her video call: the baby laughs, and nothing comes out */
const Panggilan: React.FC<{ f: number; at: number; bisu: boolean; top?: number; scale?: number }> = ({ f, at, bisu, top = 300, scale = 1 }) => (
  <div style={{ position: "absolute", top, left: 190, width: 700, height: 1000, borderRadius: 70, background: "#1c2233", border: "12px solid #262a3a", overflow: "hidden", fontFamily, transform: `scale(${scale * interpolate(f, [at, at + 8], [0.92, 1], CL)})`, boxShadow: "0 40px 90px rgba(0,0,0,0.6)" }}>
    <div style={{ padding: "26px 36px 0", fontWeight: 700, fontSize: 44, color: "#fff" }}>Panggilan video</div>
    <div style={{ padding: "0 36px", fontWeight: 600, fontSize: 32, color: "#aab0c8" }}>Cucu · 02.0{Math.min(9, Math.floor((f - at) / 60) + 1)}</div>
    <div style={{ marginTop: 70, transform: `rotate(${Math.sin(f * 0.5) * 4}deg) translateY(${Math.abs(Math.sin(f * 0.45)) * -18}px)` }}><Wajah size={360} /></div>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 60, textAlign: "center" }}>
      <span style={{ ...chip(bisu ? RED : GREEN, "#fff", 46), boxShadow: "none" }}>{bisu ? "suara: tidak keluar" : "suara: keluar dari HP"}</span>
    </div>
  </div>
);
const Tanpa: FC = ({ f }) => {
  if (!between(f, K.TANPA, K.GUYS)) return null;
  return (
    <AbsoluteFill style={{ background: INK }}>
      <Panggilan f={f} at={K.TANPA} bisu />
      <div style={{ position: "absolute", top: 160, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, K.TANPA + 4)}) rotate(-2deg)` }}><span style={chip(DARK, "#fff", 60)}>tiga malam, tanpa suara</span></div>
    </AbsoluteFill>
  );
};
/** the call that went astray: phone in the room, sound on the terrace, and the terrace answers back */
const Nyasar: FC = ({ f }) => {
  if (!between(f, K.BUKAN16, K.ADA16)) return null;
  const k = ((f - K.BUKAN16) % 30) / 30;
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <div style={{ position: "absolute", top: 190, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, K.BUKAN16 + 2)}) rotate(-2deg)` }}><span style={chip(YELLOW, "#3a2333", 62)}>bukan rekaman. Ini telepon</span></div>
      <div style={{ position: "absolute", top: 560, left: 110, width: 250, height: 440, borderRadius: 40, background: "#e5487a", border: "10px solid #262a3a", boxSizing: "border-box" }}>
        <div style={{ position: "absolute", inset: 16, borderRadius: 22, background: "#1c2233", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 44 }}>HP</div>
      </div>
      <div style={{ position: "absolute", top: 1010, left: 110, width: 250, textAlign: "center", fontWeight: 700, fontSize: 40, color: "#aab0c8" }}>di dalam kos</div>
      {[0, 1, 2].map((i) => <div key={i} style={{ position: "absolute", top: 700 + (i - 1) * 6, left: 400 + ((k + i / 3) % 1) * 250, width: 34, height: 34 + i * 0, borderRadius: 17, background: BLUE, opacity: 1 - ((k + i / 3) % 1) * 0.6 }} />)}
      {[0, 1, 2].map((i) => <div key={i} style={{ position: "absolute", top: 860, left: 650 - ((k + i / 3) % 1) * 250, width: 26, height: 26, borderRadius: 13, background: YELLOW, opacity: 1 - ((k + i / 3) % 1) * 0.6 }} />)}
      <div style={{ position: "absolute", top: 640, left: 720, width: 270, height: 170, borderRadius: 85, background: "#2b3046", border: "10px solid #c9ccd1", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <i style={{ display: "block", width: 54, height: 54, borderRadius: 27, background: BLUE, boxShadow: `0 0 30px ${BLUE}` }} />
      </div>
      <div style={{ position: "absolute", top: 830, left: 700, width: 310, textAlign: "center", fontWeight: 700, fontSize: 40, color: "#aab0c8" }}>speaker + mikrofon</div>
      <div style={{ position: "absolute", top: 1150, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, K.BUKAN16 + 16)}) rotate(2deg)` }}><span style={chip(RED, "#fff", 54)}>suaranya nyasar ke sini</span></div>
    </AbsoluteFill>
  );
};
const DuaJam: FC = ({ f }) => {
  if (!between(f, K.SORE, K.TIGA23)) return null;
  const at2 = W("s2a23", "di", 2) - 3;
  const jam = (judul: string, angka: string, warna: string, at: number) => (
    <div style={{ flex: 1, textAlign: "center", opacity: f >= at ? 1 : 0.15, transform: `scale(${f >= at ? interpolate(f, [at, at + 6, at + 10], [1.12, 0.98, 1], CL) : 1})` }}>
      <div style={{ fontWeight: 600, fontSize: 54, color: "#aab0c8" }}>{judul}</div>
      <div style={{ fontWeight: 700, fontSize: 190, lineHeight: 1.05, color: warna }}>{angka}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: INK, fontFamily, justifyContent: "center" }}>
      <div style={{ position: "absolute", top: 190, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, K.SORE + 2)}) rotate(-2deg)` }}><span style={chip(YELLOW, "#3a2333", 58)}>anaknya kerja di luar negeri</span></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 40, marginTop: 40 }}>
        {jam("di sana", "16.00", YELLOW, K.SORE + 8)}
        {jam("di sini", "02.00", BLUE, at2)}
      </div>
    </AbsoluteFill>
  );
};
const Matiin: FC = ({ f }) => {
  if (!between(f, K.MATIIN, K.DENGER)) return null;
  const off = f >= K.MATIIN + 34;
  const x = interpolate(f, [K.MATIIN + 30, K.MATIIN + 38], [1, 0], CL);
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <div style={{ position: "absolute", top: 190, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, K.MATIIN + 4)}) rotate(-2deg)` }}><span style={chip(YELLOW, "#3a2333", 60)}>di HP Bu Endang</span></div>
      <div style={{ position: "absolute", top: 520, left: 110, right: 110, background: "#e9e4d8", borderRadius: 50, padding: "40px 50px", display: "flex", alignItems: "center", justifyContent: "space-between", transform: `scale(${interpolate(f, [K.MATIIN, K.MATIIN + 8], [0.92, 1], CL)})` }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 84, color: "#23252f" }}>Bluetooth</div>
          <div style={{ fontWeight: 600, fontSize: 40, color: off ? "#8a8f9f" : "#2a6fd0" }}>{off ? "mati" : "tersambung: SPEAKER KEDAI"}</div>
        </div>
        <div style={{ width: 190, height: 100, borderRadius: 50, background: off ? "#b9bcc8" : "#2a6fd0", position: "relative" }}>
          <div style={{ position: "absolute", top: 10, left: 10 + x * 90, width: 80, height: 80, borderRadius: 40, background: "#fff" }} />
        </div>
      </div>
      <div style={{ position: "absolute", top: 900, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, K.MATIIN + 38)}) rotate(2deg)`, opacity: off ? 1 : 0 }}><span style={chip(GREEN, "#fff", 62)}>suaranya balik ke HP</span></div>
    </AbsoluteFill>
  );
};

// ---------- the clock ----------
const JAM: [number, number, string][] = [[K.JAM2, K.DICABUT, "02.00"], [K.MALAM4, K.JAM2PAS, "01.59"], [K.JAM2PAS, K.TERIAK, "02.00"], [K.PAGAR, K.BALIK, "02.07"], [K.PINTU, K.BUKA, "02.09"]];
const Jam: FC = ({ f }) => {
  const j = JAM.find(([a, b]) => f >= a && f < b);
  if (!j) return null;
  return (
    <div style={{ position: "absolute", top: 60, right: 44, fontFamily, transform: `scale(${popIn(f, j[0])})`, transformOrigin: "100% 0" }}>
      <span style={{ ...chip(DARK, BLUE, 70), borderRadius: 26 }}>{j[2]}</span>
    </div>
  );
};

// ---------- Isti's live ----------
const LIVE_A = "KEDAI KOPI BERHANTU?!";
const LIVE_B = "HANTUNYA CUCU BU ENDANG";
const Live: FC = ({ f }) => {
  const mode = between(f, K.SEHARI, K.FOTO) ? 1 : between(f, K.GANTI, K.RALAT) ? 2 : 0;
  if (!mode) return null;
  const at = mode === 1 ? K.SEHARI : K.GANTI;
  const viewers = Math.round((mode === 1 ? 88 : 2140) + (f - at) * (mode === 1 ? 2.1 : 7.4));
  const list = mode === 1 ? ["serem banget", "kopinya rasa apa tuh", "pindah ah", "foto dulu sama hantu"] : ["LAH CUCUNYA", "kasian neneknya", "buka lagi dong kedainya"];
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
      <div style={{ position: "absolute", top: 176, left: 30, right: 30, textAlign: "center", transform: `scale(${popIn(f, at + 3)}) rotate(-1.5deg)` }}>
        <span style={{ ...chip(mode === 2 ? GREEN : RED, "#fff", 54), padding: "10px 24px" }}><Dot size={24} />{mode === 2 ? LIVE_B : LIVE_A}</span>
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
  { a: K.JAM2 + 6, b: K.DICABUT, text: "malam ke-3", bg: YELLOW, size: 66, top: 300, rot: -2 },
  { a: K.DICABUT + 20, b: K.MASIH, text: "kabelnya dicabut", bg: DARK, color: "#fff", size: 58, top: 250 },
  { a: K.MASIH + 4, b: K.BAYI, text: "masih ketawa", bg: RED, color: "#fff", size: 66, top: 300, rot: -2 },
  { a: K.BAYI + 6, b: K.TUTUP, text: "suara bayi", bg: YELLOW, size: 70, rot: 2 },
  { a: K.KATA4 + 10, b: K.JADI, text: "\"kos ini adem ayem sampai ada kedai\"", bg: DARK, color: "#fff", size: 44 },
  { a: K.ADIT5 + 26, b: K.SEHARI, text: "KUNTILANAK?!", bg: "#fff", size: 60, top: 520, left: 110, rot: -8 },
  { a: K.FOTO + 10, b: K.BARU, text: "yang mampir: mau foto sama hantu", bg: DARK, color: "#fff", size: 46 },
  { a: K.BARU + 14, b: K.BENERIN, text: "baru 2 minggu buka", bg: YELLOW, size: 60, rot: -2 },
  { a: K.BENERIN + 40, b: K.NANTI, text: "\"tiap malem suaranya ilang\"", bg: "#fff", size: 50, rot: 2 },
  { a: K.NANTI + 30, b: K.STRUK, text: "lagi ngurus hantu", bg: DARK, color: "#fff", size: 56 },
  { a: K.HANTU + 10, b: K.MALAM4, text: "hantu kok tepat waktu", bg: YELLOW, size: 60, rot: -2 },
  { a: K.MALAM4 + 6, b: K.JAM2PAS, text: "MALAM KE-4", bg: DARK, color: "#fff", size: 56, top: 190, left: 50 },
  { a: K.DUA13 + 30, b: K.NGGAK14, text: "ketawanya DUA?", bg: "#fff", size: 62, rot: -3 },
  { a: K.NGGAK14 + 44, b: K.BENTAR, text: "Adit: langganan salah denger", bg: DARK, color: "#fff", size: 48 },
  { a: K.BERARTI - 2, b: K.MIC, text: "dia denger kita", bg: RED, color: "#fff", size: 66, top: 300, rot: -2 },
  { a: K.MIC + 8, b: K.BUKAN16, text: "ada mikrofonnya", bg: YELLOW, size: 62, top: 250, rot: 2 },
  { a: K.PAGAR + 10, b: K.PUTUS, text: "Bluetooth: kuat ±10 meter", bg: DARK, color: "#fff", size: 52, top: 250 },
  { a: K.PUTUS + 4, b: K.BALIK, text: "di pagar: putus-putus", bg: RED, color: "#fff", size: 56, top: 250, rot: -2 },
  { a: K.BALIK + 50, b: K.DALAM, text: "ke arah kamar: jernih lagi", bg: GREEN, color: "#fff", size: 52, top: 250, rot: 2 },
  { a: K.DALAM + 6, b: K.PINTU, text: "HP-nya ada di dalam kos", bg: YELLOW, size: 58, top: 250, rot: -2 },
  { a: K.KELUAR + 40, b: K.KILAS, text: "suaranya keluar dari sini", bg: GREEN, color: "#fff", size: 54, top: 1010, rot: -2 },
  { a: K.KILAS + 6, b: K.SEJAK, text: "HARI KEDAI BUKA", bg: DARK, color: "#fff", size: 54, top: 190, left: 50 },
  { a: K.KILAS + 30, b: K.SEJAK, text: "HP Bu Endang disambung ke speaker", bg: YELLOW, size: 46, top: 300, rot: -2 },
  { a: K.SEJAK + 50, b: K.JAUH, text: "Dina naik: HP-nya lepas", bg: DARK, color: "#fff", size: 52, top: 250 },
  { a: K.SEJAK + 100, b: K.JAUH, text: "HP Bu Endang nyambung sendiri", bg: BLUE, color: "#10152f", size: 50, top: 360, rot: -2 },
  { a: K.TIGA23 + 10, b: K.TANPA, text: "cuma lihat. Nggak denger", bg: DARK, color: "#fff", size: 56 },
  { a: K.RALAT + 34, b: K.MATIIN, text: "CUCUNYA?!", bg: "#fff", size: 60, top: 520, left: 110, rot: -8 },
  { a: K.DENGER + 34, b: K.DINA27, text: "akhirnya kedengeran", bg: GREEN, color: "#fff", size: 60, rot: -2 },
  { a: K.JATAH + 44, b: K.PAGI29, text: "jatah Ibu: 2 gelas", bg: YELLOW, size: 64, rot: 2 },
  { a: K.PAGI29 + 8, b: K.TOMBOL, text: "kedai buka lagi", bg: GREEN, color: "#fff", size: 62, top: 190 },
  { a: K.TOMBOL + 10, b: K.EKOR, text: "matiin tombolnya, bukan cuma cabut kabel", bg: YELLOW, size: 42, top: 300, rot: -2 },
  { a: K.KOSINI + 8, b: K.BISIK, text: "…jadi yang satu lagi siapa?", bg: DARK, color: "#fff", size: 54, top: 250 },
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
/** the note on the receipt that nobody followed up */
const CatatanAdit: FC = ({ f }) => {
  if (!between(f, K.EKOR + 6, K.IBU31)) return null;
  return <Struk f={f} at={K.EKOR + 6} small top={190} rows={[["ketawanya dua?", K.EKOR + 12], ["(kata Adit)", K.EKOR + 22]]} />;
};

// small name labels, shown once per character
const LABELS: { at: number; name: string; sub: string; color: string }[] = [
  { at: K.DICABUT + 6, name: "DINA", sub: "pemilik kedai", color: "#8a5a3c" },
  { at: K.TUTUP + 4, name: "BU ENDANG", sub: "ibu kos", color: "#7a4fa3" },
  { at: K.ADIT5 + 4, name: "ADIT", sub: "mulut ember", color: "#e94b4b" },
  { at: K.NANTI + 4, name: "APRI", sub: "yang mencatat", color: "#f08a3c" },
  { at: K.GUYS + 4, name: "ISTI", sub: "tukang live", color: "#3f9750" },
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

const NAMES: Record<string, string> = { apri: "APRI", endang: "BU ENDANG", dina: "DINA", isti: "ISTI", adit: "ADIT" };
const Subtitle: FC = ({ f }) => {
  const l = voice.lines.find((x) => f >= x.start - 2 && f <= x.end + 6);
  if (!l || f >= K.END) return null;
  const name = l.id === "s2a19" ? "DARI DALAM KAMAR" : NAMES[l.who];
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
        <div style={{ fontWeight: 600, fontSize: 60, color: "#aab0c8" }}>Suara HP tiba-tiba hilang?</div>
        <div style={{ fontWeight: 700, fontSize: 150, lineHeight: 1.06, color: YELLOW, marginTop: 10 }}>Cek<br />Bluetooth.</div>
      </div>
      <div style={{ position: "absolute", top: 930, left: 90, right: 90, background: GREEN, borderRadius: 40, padding: "22px 30px 26px", textAlign: "center", transform: `scale(${second})`, opacity: clamp01(second) }}>
        <div style={{ fontWeight: 700, fontSize: 50, lineHeight: 1.25, color: "#fff" }}>Bisa jadi nyambung sendiri<br />ke speaker lama.</div>
      </div>
    </AbsoluteFill>
  );
};

/** every 2D layer, in drawing order */
export const Overlays: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Hook f={f} />
    <Hihihi f={f} />
    <Caps f={f} />
    <CatatanAdit f={f} />
    <Live f={f} />
    <Catatan f={f} />
    <Nyasar f={f} />
    <DuaJam f={f} />
    <Tanpa f={f} />
    <Matiin f={f} />
    <Jam f={f} />
    <Labels f={f} />
    <Subtitle f={f} />
    <EndCard f={f} />
  </>
);
void S; void ease; void seg;
