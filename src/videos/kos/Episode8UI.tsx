// "Kos Bu Endang" Ep 8 "Dituduh Maling": everything 2D. Phone screens (generic apps, made-up names), captions, the
// small name labels, subtitles and the two-second tip card. Frames come from Episode8Time.ts.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { CL, E, K, S, W, clamp01, ease, seg, voice } from "./Episode8Time";

export const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });

const INK = "#0d0f18";
const SENDER = "+62 8xx-xxxx-x912";
const BANK = "BankKu";
const chip = (bg: string, color: string, size: number): React.CSSProperties => ({ fontFamily, fontWeight: 700, fontSize: size, color, background: bg, padding: "6px 26px", borderRadius: 22, boxShadow: "0 8px 0 rgba(0,0,0,0.2)", whiteSpace: "nowrap", display: "inline-block" });
const popIn = (f: number, at: number) => interpolate(f, [at, at + 5, at + 8], [0, 1.12, 1], CL);
const fadeIn = (f: number, at: number, d = 6) => interpolate(f, [at, at + d], [0, 1], CL);
const between = (f: number, a: number, b: number) => f >= a && f < b;
type FC = React.FC<{ f: number }>;

// ---------- a phone, and the apps on it ----------
const Phone: React.FC<{ children: React.ReactNode; top?: number; tf?: string; bg?: string; clock?: string }> = ({ children, top = 300, tf, bg = "#f1ede4", clock = "20.14" }) => (
  <div style={{ position: "absolute", top, left: 120, width: 840, height: 1120, borderRadius: 74, background: bg, border: "12px solid #262a3a", overflow: "hidden", transform: tf, boxShadow: "0 40px 90px rgba(0,0,0,0.6)", fontFamily }}>
    <div style={{ height: 56, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 44px", fontWeight: 700, fontSize: 30, color: bg === "#f1ede4" ? "#5c6274" : "#cfd4e6" }}>
      <span>{clock}</span><span>▂▄▆ 🔋</span>
    </div>
    {children}
  </div>
);
const Bar: React.FC<{ title: string; sub?: string; color?: string }> = ({ title, sub, color = "#2b3046" }) => (
  <div style={{ background: color, padding: "20px 40px 22px" }}>
    <div style={{ fontWeight: 700, fontSize: 54, lineHeight: 1.1, color: "#fff" }}>{title}</div>
    {sub && <div style={{ fontWeight: 600, fontSize: 32, color: "#c5cbe0" }}>{sub}</div>}
  </div>
);
const Row: React.FC<{ icon: string; text: string; k?: number; hot?: boolean; warn?: number; right?: string }> = ({ icon, text, k = 1, hot, warn = 0, right }) => (
  <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 24, margin: "14px 30px 0", padding: "18px 26px", borderRadius: 26, background: hot ? "#dfe6ff" : "#fff", boxShadow: "0 4px 0 rgba(0,0,0,0.08)", opacity: clamp01(k), transform: `translateX(${(1 - clamp01(k)) * 40}px) scale(${hot ? 0.97 : 1})` }}>
    <div style={{ fontSize: 60, width: 76, textAlign: "center" }}>{icon}</div>
    <div style={{ flex: 1, fontWeight: 700, fontSize: 50, lineHeight: 1.1, color: warn > 0 ? "#c8283c" : "#23252f" }}>{text}</div>
    {right && <div style={{ fontWeight: 700, fontSize: 34, color: "#c8283c" }}>{right}</div>}
    {hot && <div style={{ position: "absolute", right: 60, top: 26, width: 78, height: 78, borderRadius: 39, background: "rgba(60,80,200,0.28)", border: "5px solid rgba(60,80,200,0.5)" }} />}
    {warn > 0 && <div style={{ position: "absolute", left: -8, right: -8, top: -8, bottom: -8, border: "10px solid #e5283c", borderRadius: 34, transform: `scale(${warn})`, opacity: clamp01(warn) }} />}
  </div>
);
const FileBubble: React.FC<{ day?: string }> = ({ day = "19.42" }) => (
  <div style={{ margin: "22px 0 0 30px", width: 660, background: "#fff", borderRadius: "8px 30px 30px 30px", padding: 22, boxShadow: "0 4px 0 rgba(0,0,0,0.08)" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 20, background: "#f1ede4", borderRadius: 18, padding: 18 }}>
      <div style={{ width: 96, height: 112, borderRadius: 14, background: "#d9c7a3", fontSize: 64, textAlign: "center", lineHeight: "112px" }}>📄</div>
      <div>
        <div style={{ fontWeight: 700, fontSize: 52, lineHeight: 1.1, color: "#23252f" }}>Undangan<br />Pernikahan.apk</div>
        <div style={{ marginTop: 6, fontWeight: 600, fontSize: 32, color: "#7c8194" }}>5,8 MB · APK</div>
      </div>
    </div>
    <div style={{ marginTop: 8, textAlign: "right", fontWeight: 600, fontSize: 28, color: "#9aa0b2" }}>{day}</div>
  </div>
);
const ChatHead: React.FC = () => (
  <div style={{ height: 140, background: "#1f6f5c", display: "flex", alignItems: "center", gap: 22, padding: "0 34px" }}>
    <div style={{ width: 88, height: 88, borderRadius: 44, background: "#b9c2c0", color: "#fff", fontWeight: 700, fontSize: 58, textAlign: "center", lineHeight: "88px" }}>?</div>
    <div>
      <div style={{ fontWeight: 700, fontSize: 44, lineHeight: 1.1, color: "#fff" }}>{SENDER}</div>
      <div style={{ fontWeight: 600, fontSize: 30, color: "#bfe6da" }}>nomor tidak dikenal</div>
    </div>
  </div>
);

/* ---- "cocok jadi tersangka": what is in his wallet ---- */
const Wallet: FC = ({ f }) => {
  if (!between(f, K.DOMPET, K.PIN)) return null;
  const open = ease(seg(f, K.DOMPET, K.DOMPET + 8));
  const slip = ease(seg(f, K.DOMPET + 6, K.DOMPET + 18));
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <div style={{ position: "absolute", top: 520, left: 140, width: 800, height: 520, transform: `scale(${0.85 + 0.15 * open}) rotate(-3deg)` }}>
        <div style={{ position: "absolute", left: 250, top: 90 - slip * 190, width: 300, height: 380, background: "#fffdf6", borderRadius: 8, boxShadow: "0 6px 0 rgba(0,0,0,0.2)", padding: "24px 26px", fontWeight: 600, fontSize: 34, lineHeight: 1.35, color: "#5c6274" }}>
          STRUK<br />es teh ×1<br /><b style={{ color: "#23252f", fontSize: 44 }}>Rp3.000</b>
        </div>
        <div style={{ position: "absolute", inset: 0, top: 130, background: "#8a5a3a", borderRadius: 44, border: "10px solid #5b3a26" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 70, background: "#5b3a26", borderRadius: "30px 30px 0 0" }} />
          <div style={{ position: "absolute", left: 60, top: 150, width: 300, height: 150, borderRadius: 20, border: "6px dashed #c79a78" }} />
          <div style={{ position: "absolute", right: 60, top: 150, width: 300, height: 150, borderRadius: 20, border: "6px dashed #c79a78" }} />
        </div>
      </div>
      <div style={{ position: "absolute", top: 1140, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, K.DOMPET + 14)}) rotate(2deg)` }}>
        <span style={chip("#ffd85c", "#3a2333", 62)}>isi dompet: 1 struk</span>
      </div>
    </AbsoluteFill>
  );
};

/* ---- Isti's live: the title is the joke, and later the correction ---- */
const COMMENTS = ["HAH maling??", "mas daster 😭", "usir aja bu", "kok tega", "screenshot dulu", "wkwk", "ibu kos galak", "viral nih"];
const Live: FC = ({ f }) => {
  const first = between(f, K.LIVE1, K.ADIT1);
  const second = between(f, K.GANTI, K.RALAT);
  if (!first && !second) return null;
  const at = first ? K.LIVE1 : K.GANTI;
  const swap = second ? W("j25", "ganti") - 2 : 1e9;
  const changed = f >= swap;
  const title = changed ? "IBU KOS KENA TIPU APK" : "MAS DASTER TERNYATA MALING?!";
  const viewers = Math.round((first ? 38 : 412) + (f - at) * (first ? 1.7 : 3.1));
  const list = second ? ["LAH??", "jadi ibunya 😭", "maaf mas daster", "plot twist", "judulnya ganti wkwk", "kasian bu"] : COMMENTS;
  return (
    <AbsoluteFill style={{ fontFamily }}>
      <div style={{ position: "absolute", inset: 0, border: "14px solid rgba(229,40,60,0.9)", borderRadius: 0 }} />
      <div style={{ position: "absolute", top: 60, left: 44, right: 44, display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ width: 84, height: 84, borderRadius: 42, background: "#8fc4a5", border: "5px solid #fff", fontSize: 50, textAlign: "center", lineHeight: "76px" }}>🧕</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 40, color: "#fff", textShadow: "0 3px 0 rgba(0,0,0,0.5)" }}>ISTI</div>
          <div style={{ fontWeight: 600, fontSize: 28, color: "#fff", textShadow: "0 2px 0 rgba(0,0,0,0.5)" }}>anak kos · tukang live</div>
        </div>
        <span style={{ ...chip("#e5283c", "#fff", 38), boxShadow: "none" }}>● LIVE</span>
        <span style={{ ...chip("rgba(13,15,24,0.75)", "#fff", 36), boxShadow: "none" }}>👁 {viewers}</span>
      </div>
      <div style={{ position: "absolute", top: 176, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, changed ? swap : at + 3)}) rotate(-1.5deg)` }}>
        <span style={{ ...chip(changed ? "#2f7a64" : "#e5283c", "#fff", changed ? 62 : 56), padding: "10px 30px" }}>🔴 {title}</span>
      </div>
      <div style={{ position: "absolute", left: 44, bottom: 640, width: 640 }}>
        {list.map((c, i) => {
          const a = at + 8 + i * 9;
          if (f < a) return null;
          const k = fadeIn(f, a, 5);
          return <div key={c} style={{ marginTop: 10, opacity: k * 0.96, transform: `translateY(${(1 - k) * 20}px)` }}><span style={{ ...chip("rgba(13,15,24,0.72)", "#fff", 36), boxShadow: "none", padding: "4px 20px" }}>{c}</span></div>;
        }).slice(-4)}
      </div>
    </AbsoluteFill>
  );
};

/* ---- 01.47: the phone lights up by itself ---- */
const LockScreen: FC = ({ f }) => {
  if (!between(f, K.OTP, K.SIAPA)) return null;
  const second = W("j16", "OTP") + 12;
  const note = (at: number, code: string, time: string) => {
    const k = interpolate(f, [at, at + 6], [0, 1], CL);
    return (
      <div style={{ margin: "18px 34px 0", background: "rgba(255,255,255,0.94)", borderRadius: 30, padding: "20px 28px", opacity: k, transform: `translateY(${(1 - k) * -40}px)` }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 34, color: "#5c6274" }}><span>💬 SMS · {BANK}</span><span>{time}</span></div>
        <div style={{ marginTop: 6, fontWeight: 700, fontSize: 50, lineHeight: 1.15, color: "#23252f" }}>Kode OTP Anda <span style={{ color: "#c8283c" }}>{code}</span></div>
        <div style={{ fontWeight: 600, fontSize: 36, color: "#5c6274" }}>Jangan berikan ke siapa pun.</div>
      </div>
    );
  };
  return (
    <AbsoluteFill style={{ background: "#05060c", fontFamily }}>
      <Phone bg="#1a1f3a" clock="" tf={`scale(${interpolate(f, [K.OTP, K.OTP + 6], [0.92, 1], CL)})`}>
        <div style={{ textAlign: "center", marginTop: 60, fontWeight: 600, fontSize: 40, color: "#aab4e6" }}>Kamis dini hari</div>
        <div style={{ textAlign: "center", fontWeight: 700, fontSize: 210, lineHeight: 1, color: "#fff" }}>{f >= second ? "01.52" : "01.47"}</div>
        <div style={{ height: 40 }} />
        {note(K.OTP + 4, "481***", "01.47")}
        {note(second, "907***", "01.52")}
      </Phone>
    </AbsoluteFill>
  );
};

/* ---- last week, in black and white: the file, and what she said about it ---- */
const ChatFlash: FC = ({ f }) => {
  if (!between(f, K.KATANYA, K.MALAM4)) return null;
  const say = popIn(f, W("j17", "dibuka") - 4);
  return (
    <AbsoluteFill style={{ background: "#0a0a0a", fontFamily, filter: "grayscale(1) contrast(1.08)" }}>
      <Phone tf={`scale(${interpolate(f, [K.KATANYA, K.KATANYA + 6], [0.92, 1], CL)})`} clock="10.21">
        <ChatHead />
        <div style={{ textAlign: "center", marginTop: 20 }}><span style={{ fontWeight: 600, fontSize: 28, color: "#5c6274", background: "#d6cfc2", padding: "4px 20px", borderRadius: 12 }}>Selasa</span></div>
        <FileBubble day="Selasa" />
        <div style={{ margin: "26px 30px 0 0", textAlign: "right" }}>
          <div style={{ display: "inline-block", maxWidth: 620, textAlign: "left", background: "#d8f5c8", borderRadius: "30px 8px 30px 30px", padding: "18px 26px", fontWeight: 700, fontSize: 50, lineHeight: 1.18, color: "#23252f", transform: `scale(${say})`, transformOrigin: "right top", boxShadow: "0 4px 0 rgba(0,0,0,0.08)" }}>Dibuka kok nggak muncul apa-apa? 🤔</div>
        </div>
      </Phone>
      <div style={{ position: "absolute", top: 170, left: 0, right: 0, textAlign: "center" }}><span style={chip("#fff", "#111", 52)}>MINGGU LALU</span></div>
    </AbsoluteFill>
  );
};

/* ---- the trick: Setelan -> Izin aplikasi -> SMS ---- */
const Settings: FC = ({ f }) => {
  if (!between(f, K.SETELAN, K.MAH) || between(f, K.ADA, K.LINGKAR)) return null;   // K.ADA: a look at the faces leaning in
  const page = f < K.IZIN + 12 ? 0 : f < K.DAFTAR ? 1 : f < K.PERSIS ? 2 : 3;
  const slide = page === 1 ? K.IZIN + 12 : page === 2 ? K.DAFTAR : page === 3 ? K.PERSIS : K.SETELAN;
  const tf = `translateX(${(1 - ease(seg(f, slide, slide + 6))) * (page === 0 ? 0 : 60)}px) scale(${page === 0 ? interpolate(f, [K.SETELAN, K.SETELAN + 6], [0.92, 1], CL) : 1})`;
  const crumb = ["Setelan", "Setelan  ›  Izin aplikasi", "Setelan  ›  Izin aplikasi  ›  SMS", ""][page];
  const ring = interpolate(f, [K.LINGKAR, K.LINGKAR + 6, K.LINGKAR + 9], [0, 1.08, 1], CL);
  if (page === 3) {
    const same = popIn(f, K.PERSIS + 14);
    return (
      <AbsoluteFill style={{ background: INK, fontFamily }}>
        <div style={{ position: "absolute", top: 270, left: 60, right: 60, opacity: fadeIn(f, K.PERSIS) }}>
          <div style={{ fontWeight: 700, fontSize: 40, color: "#aab0c8", marginBottom: 6 }}>BOLEH BACA SMS</div>
          <div style={{ background: "#f1ede4", borderRadius: 34, padding: "4px 0 18px" }}><Row icon="💌" text="Undangan Pernikahan" warn={1} /></div>
        </div>
        <div style={{ position: "absolute", top: 560, left: 0, right: 0, textAlign: "center", transform: `scale(${same}) rotate(-3deg)` }}><span style={chip("#e5283c", "#fff", 76)}>NAMANYA SAMA</span></div>
        <div style={{ position: "absolute", top: 720, left: 60, right: 60, opacity: fadeIn(f, K.PERSIS + 6) }}>
          <div style={{ fontWeight: 700, fontSize: 40, color: "#aab0c8", marginBottom: 6 }}>FILE DI CHAT · SELASA</div>
          <div style={{ background: "#e9e2d6", borderRadius: 34, padding: "2px 0 24px" }}><FileBubble day="Selasa" /></div>
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <div style={{ position: "absolute", top: 190, left: 0, right: 0, textAlign: "center" }}><span style={chip("#ffd85c", "#3a2333", 46)}>{crumb}</span></div>
      <Phone tf={tf}>
        {page === 0 && (
          <>
            <Bar title="Setelan" />
            <Row icon="📶" text="Wi-Fi" />
            <Row icon="🔔" text="Notifikasi" />
            <Row icon="🔒" text="Izin aplikasi" hot={f >= K.IZIN} />
            <Row icon="🔋" text="Baterai" />
            <Row icon="🖼️" text="Tampilan" />
          </>
        )}
        {page === 1 && (
          <>
            <Bar title="Izin aplikasi" sub="aplikasi mana boleh pakai apa" />
            <Row icon="📷" text="Kamera" />
            <Row icon="📍" text="Lokasi" />
            <Row icon="🎤" text="Mikrofon" />
            <Row icon="💬" text="SMS" hot={f >= K.SMS} />
          </>
        )}
        {page === 2 && (
          <>
            <Bar title="SMS" sub="aplikasi yang boleh membaca SMS" color="#2f7a64" />
            <Row icon="💬" text="Pesan" k={fadeIn(f, K.DAFTAR + 6)} />
            <Row icon="🟢" text="WhatsApp" k={fadeIn(f, K.DAFTAR + 16)} />
            <Row icon="💌" text="Undangan Pernikahan" k={fadeIn(f, W("j20", "boleh"))} warn={ring} />
          </>
        )}
      </Phone>
    </AbsoluteFill>
  );
};

/* ---- where the codes went ---- */
const Inbox: FC = ({ f }) => {
  if (!between(f, K.KOTAK, K.TERUS)) return null;
  const sms = (at: number, code: string, time: string) => {
    const k = fadeIn(f, at, 5);
    return (
      <div style={{ margin: "14px 30px 0", background: "#fff", borderRadius: 26, padding: "16px 26px", opacity: k, transform: `translateX(${(1 - k) * 40}px)`, boxShadow: "0 4px 0 rgba(0,0,0,0.08)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <span style={{ fontWeight: 700, fontSize: 40, color: "#5c6274" }}>{BANK}</span>
          <span style={{ ...chip("#e5283c", "#fff", 38), boxShadow: "none", padding: "2px 18px" }}>{time}</span>
        </div>
        <div style={{ fontWeight: 700, fontSize: 50, color: "#23252f" }}>Kode OTP Anda {code}</div>
      </div>
    );
  };
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <Phone tf={`scale(${interpolate(f, [K.KOTAK, K.KOTAK + 6], [0.92, 1], CL)})`}>
        <Bar title="Pesan" sub="kotak masuk SMS" />
        {sms(K.KOTAK + 6, "481***", "01.47")}
        {sms(K.KOTAK + 18, "907***", "01.52")}
        {sms(K.KOTAK + 30, "263***", "02.03")}
      </Phone>
    </AbsoluteFill>
  );
};
const Relay: FC = ({ f }) => {
  if (!between(f, K.TERUS, K.JEMPOL)) return null;
  const node = (at: number, icon: string, text: string, bg: string, color: string) => (
    <div style={{ display: "flex", alignItems: "center", gap: 26, margin: "0 90px", padding: "22px 34px", borderRadius: 34, background: bg, transform: `scale(${popIn(f, at)})`, boxShadow: "0 12px 0 rgba(0,0,0,0.3)" }}>
      <div style={{ fontSize: 96 }}>{icon}</div>
      <div style={{ fontWeight: 700, fontSize: 58, lineHeight: 1.1, color }}>{text}</div>
    </div>
  );
  const arrow = (at: number) => <div style={{ textAlign: "center", fontWeight: 700, fontSize: 110, lineHeight: 1.05, color: "#e5283c", opacity: fadeIn(f, at, 4), transform: `translateY(${(1 - fadeIn(f, at, 4)) * -20}px)` }}>↓</div>;
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <div style={{ position: "absolute", top: 330, left: 0, right: 0 }}>
        {node(K.TERUS + 2, "💬", "SMS kode bank", "#fffdf6", "#23252f")}
        {arrow(K.TERUS + 12)}
        {node(K.TERUS + 18, "💌", "\"Undangan Pernikahan\"", "#ffe3e3", "#c8283c")}
        {arrow(W("j24", "nerusin") - 2)}
        {node(W("j24", "malingnya") - 4, "🥷", "malingnya", "#2b3046", "#fff")}
      </div>
    </AbsoluteFill>
  );
};

/* ---- what to do once it is in ---- */
const Fix: FC = ({ f }) => {
  if (!between(f, K.PESAWAT, K.TELEPON)) return null;
  const first = f < K.HAPUS;
  const on = f >= K.PESAWAT + 10;
  const gone = f >= K.HAPUS + 16;
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <div style={{ position: "absolute", top: 250, left: 0, right: 0, textAlign: "center" }}><span style={chip("#ffd85c", "#3a2333", 58)}>{first ? "1 · putus internetnya" : "2 · buang aplikasinya"}</span></div>
      {first ? (
        <div style={{ position: "absolute", top: 560, left: 110, right: 110, background: "#f1ede4", borderRadius: 50, padding: "50px 50px", display: "flex", alignItems: "center", gap: 30, transform: `scale(${popIn(f, K.PESAWAT)})` }}>
          <div style={{ fontSize: 150 }}>✈️</div>
          <div style={{ flex: 1, fontWeight: 700, fontSize: 70, lineHeight: 1.05, color: "#23252f" }}>Mode<br />pesawat</div>
          <div style={{ width: 190, height: 104, borderRadius: 52, background: on ? "#2f7a64" : "#b9c2c0", position: "relative" }}>
            <div style={{ position: "absolute", top: 10, left: on ? 96 : 10, width: 84, height: 84, borderRadius: 42, background: "#fff" }} />
          </div>
        </div>
      ) : (
        <div style={{ position: "absolute", top: 500, left: 150, right: 150, background: "#f1ede4", borderRadius: 50, padding: "44px 40px 40px", textAlign: "center", transform: `scale(${popIn(f, K.HAPUS)})` }}>
          <div style={{ fontSize: 170, lineHeight: 1.1, opacity: gone ? 0.25 : 1 }}>💌</div>
          <div style={{ fontWeight: 700, fontSize: 58, lineHeight: 1.1, color: "#23252f", textDecoration: gone ? "line-through" : "none" }}>Undangan Pernikahan</div>
          <div style={{ marginTop: 26, fontWeight: 700, fontSize: 54, color: "#fff", background: gone ? "#2f7a64" : f >= K.HAPUS + 10 ? "#a81d2c" : "#e5283c", borderRadius: 24, padding: "14px 0" }}>{gone ? "✅ Sudah dihapus" : "🗑 Hapus instalan"}</div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------- captions over the 3D shots ----------
type Cap = { a: number; b: number; text: string; top?: number; left?: number; bg?: string; color?: string; size?: number; rot?: number };
const DARK = "rgba(13,15,24,0.9)";
const CAPS: Cap[] = [
  { a: K.APRI2 + 8, b: K.SEPAKAT, text: "rekening Bu Endang −Rp2.000.000", bg: "#e5283c", color: "#fff", size: 52, rot: -2 },
  { a: K.SEPAKAT + 6, b: K.KEMARIN, text: "tersangka: APRI", bg: "#ffd85c", size: 72, rot: 2 },
  { a: K.KEMARIN + 2, b: K.NUNGGAK, text: "KEMARIN SIANG", bg: DARK, color: "#fff", size: 50, top: 190, left: 50 },
  { a: W("j10", "Jaminan") - 2, b: K.CELENG, text: "Rp500.000 · jaminan · 3 hari", bg: "#ffd85c", size: 58, rot: -2 },
  { a: W("j11", "nalangin") - 2, b: K.HARI, text: "yang ditalangin: belum bisa bayar kos", bg: DARK, color: "#fff", size: 44, rot: 1 },
  { a: K.HARI + 2, b: K.HARI + 13, text: "HARI 1", bg: DARK, color: "#fff", size: 80, top: 1150 },
  { a: K.HARI + 13, b: K.HARI + 26, text: "HARI 2", bg: DARK, color: "#fff", size: 96, top: 1150 },
  { a: K.HARI + 26, b: K.SEMBUNYI, text: "HARI 3", bg: "#e5283c", color: "#fff", size: 116, top: 1150 },
  { a: W("j12", "pintu") - 2, b: K.SALDO, text: "KLIK!", bg: "#fff", size: 60, top: 560, left: 120, rot: -6 },
  { a: W("j12", "dobel") - 2, b: K.SALDO, text: "KLIK! KLIK!", bg: "#fff", size: 60, top: 500, left: 620, rot: 5 },
  { a: K.SENTUH + 6, b: K.KOMPLOT, text: "jarak ke HP: jauh", bg: "#ffd85c", size: 54, rot: -2 },
  { a: K.TENGAH + 4, b: K.OTP, text: "01.47", bg: DARK, color: "#fff", size: 84, top: 190, left: 50 },
  { a: K.TENGAH + 14, b: K.MELEK, text: "z z z", bg: "#fff", size: 54, top: 620, left: 640, rot: -8 },
  { a: K.LAYAR, b: K.OTP, text: "ting!", bg: "#bff0e0", size: 64, top: 720, left: 130, rot: -8 },
  { a: K.PAMER + 2, b: K.KATANYA, text: "MINGGU LALU", bg: "#fff", color: "#111", size: 52 },
  { a: K.ACARA + 6, b: K.BU19, text: "acara malam ini: angkat koper", bg: DARK, color: "#fff", size: 50, rot: -2 },
  { a: W("j24", "jempol") - 2, b: K.NOLEH, text: "yang masang: jempol sendiri 👍", bg: "#e5283c", color: "#fff", size: 54, rot: 2 },
  { a: K.TELEPON + 4, b: K.TELEPON + 30, text: "3 · telepon bank dari HP lain", bg: "#ffd85c", size: 54 },
  { a: K.TELEPON + 30, b: K.HILANG, text: "🏦 Rekening diblokir sementara", bg: "#2f7a64", color: "#fff", size: 54 },
  { a: K.HILANG + 6, b: K.SELAMAT, text: "yang hilang: nggak balik ✖", bg: "#e5283c", color: "#fff", size: 56, rot: -2 },
  { a: K.SELAMAT, b: K.TUNJUK, text: "sisanya: selamat ✔", bg: "#2f7a64", color: "#fff", size: 64, rot: 2 },
  { a: W("j30", "celengan") - 2, b: K.PAPAN, text: "+Rp500.000 balik ke celengan", bg: "#ffd85c", size: 54, rot: -2 },
  // what the neighbours say over the wall
  { a: K.ADIT1 + 16, b: K.LEMPAR, text: "HAH?!", bg: "#fff", size: 60, top: 420, left: 90, rot: -8 },
  { a: K.ADIT1 + 26, b: K.LEMPAR, text: "MALING?!", bg: "#fff", size: 60, top: 560, left: 690, rot: 7 },
  { a: K.RALAT + 30, b: K.PESAWAT, text: "LAH?!", bg: "#fff", size: 60, top: 420, left: 110, rot: -8 },
  { a: K.RALAT + 44, b: K.PESAWAT, text: "JADI IBUNYA?", bg: "#fff", size: 56, top: 560, left: 560, rot: 6 },
];
const Caps: FC = ({ f }) => (
  <>
    {CAPS.filter((c) => f >= c.a && f < c.b).map((c) => (
      <div key={c.text + c.a} style={{ position: "absolute", top: c.top ?? 300, left: c.left ?? 0, right: c.left === undefined ? 0 : undefined, textAlign: "center", transform: `scale(${popIn(f, c.a)}) rotate(${c.rot ?? 0}deg)` }}>
        <span style={chip(c.bg ?? "#ffd85c", c.color ?? "#3a2333", c.size ?? 56)}>{c.text}</span>
      </div>
    ))}
  </>
);

/** the bank's notification on the morning of day three */
const Notif: FC = ({ f }) => {
  if (!between(f, K.SALDO + 12, K.SENTUH)) return null;
  const k = ease(seg(f, K.SALDO + 12, K.SALDO + 20));
  return (
    <div style={{ position: "absolute", top: 190 - (1 - k) * 300, left: 50, right: 50, background: "rgba(255,255,255,0.97)", borderRadius: 34, padding: "20px 30px", fontFamily, boxShadow: "0 14px 0 rgba(0,0,0,0.25)" }}>
      <div style={{ fontWeight: 700, fontSize: 36, color: "#5c6274" }}>🏦 {BANK} · baru saja</div>
      <div style={{ fontWeight: 700, fontSize: 60, lineHeight: 1.12, color: "#23252f" }}>Saldo berkurang <span style={{ color: "#c8283c" }}>Rp500.000</span></div>
    </div>
  );
};

// small name labels, shown once per character (this pattern has no big name cards)
const LABELS: { at: number; name: string; sub: string; color: string }[] = [
  { at: K.MALING + 2, name: "BU ENDANG", sub: "ibu kos", color: "#7a4fa3" },
  { at: K.APRI2 + 4, name: "APRI", sub: "nunggak kos 3 bulan", color: "#f08a3c" },
  { at: K.ADIT1 + 2, name: "ADIT", sub: "mulut ember", color: "#e94b4b" },
  { at: K.TURUN + 4, name: "DINA", sub: "anak kos baru", color: "#e57aa0" },
];
const Labels: FC = ({ f }) => {
  const l = LABELS.find((x) => f >= x.at && f < x.at + 52);
  if (!l) return null;
  const k = f - l.at;
  const o = interpolate(k, [0, 5, 44, 52], [0, 1, 1, 0], CL);
  return (
    <div style={{ position: "absolute", bottom: 640, left: 50, opacity: o, transform: `translateX(${(1 - clamp01(k / 5)) * -30}px)`, fontFamily, display: "flex", alignItems: "center", gap: 10 }}>
      <span style={{ fontWeight: 700, fontSize: 40, color: "#fff", background: l.color, padding: "4px 20px", borderRadius: 14 }}>{l.name}</span>
      <span style={{ fontWeight: 600, fontSize: 32, color: "#3a2333", background: "#fff", padding: "4px 16px", borderRadius: 12 }}>{l.sub}</span>
    </div>
  );
};

const NAMES: Record<string, string> = { apri: "APRI", endang: "BU ENDANG", dina: "DINA", isti: "ISTI", adit: "ADIT" };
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
      {name && <div style={{ display: "inline-block", fontWeight: 700, fontSize: 34, color: "#3a2333", background: "#ffd85c", padding: "4px 18px", borderRadius: 12, marginBottom: 12 }}>{name}</div>}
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
  const head = fadeIn(f, K.END + 2);
  const step = (i: number, icon: string, txt: string) => {
    const s = interpolate(k, [8 + i * 7, 14 + i * 7, 17 + i * 7], [0, 1.08, 1], CL);
    return <div style={{ margin: "0 90px 18px", display: "flex", alignItems: "center", gap: 24, background: i === 2 ? "#2f7a64" : "#2b3046", borderRadius: 30, padding: "16px 34px", transform: `scale(${s})`, opacity: clamp01(s) }}><span style={{ fontSize: 76 }}>{icon}</span><span style={{ fontWeight: 700, fontSize: 70, color: "#fff" }}>{txt}</span></div>;
  };
  return (
    <AbsoluteFill style={{ background: "#101019", fontFamily }}>
      <div style={{ position: "absolute", top: 330, left: 0, right: 0, textAlign: "center", opacity: head }}>
        <div style={{ fontWeight: 600, fontSize: 60, color: "#aab0c8" }}>Cek HP</div>
        <div style={{ fontWeight: 700, fontSize: 124, lineHeight: 1.05, color: "#ffd85c" }}>orang tuamu</div>
      </div>
      <div style={{ position: "absolute", top: 700, left: 0, right: 0 }}>
        {step(0, "⚙️", "Setelan")}
        {step(1, "🔒", "Izin aplikasi")}
        {step(2, "💬", "SMS")}
      </div>
      <div style={{ position: "absolute", top: 1200, left: 80, right: 80, textAlign: "center", opacity: fadeIn(f, K.END + 30), fontWeight: 600, fontSize: 44, lineHeight: 1.25, color: "#aab0c8" }}>Ada aplikasi yang nggak kamu kenal<br />boleh baca SMS? Hapus.</div>
    </AbsoluteFill>
  );
};

/** every 2D layer, in drawing order. `in3d`: a 3D shot is on screen (not a full-screen insert, not the end card) */
export const Overlays: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Caps f={f} />
    <Notif f={f} />
    <Live f={f} />
    <Wallet f={f} />
    <LockScreen f={f} />
    <ChatFlash f={f} />
    <Settings f={f} />
    <Inbox f={f} />
    <Relay f={f} />
    <Fix f={f} />
    <Labels f={f} />
    <Subtitle f={f} />
    <EndCard f={f} />
  </>
);
// re-exported so the audio list can sit next to the picture
export { E, S };
