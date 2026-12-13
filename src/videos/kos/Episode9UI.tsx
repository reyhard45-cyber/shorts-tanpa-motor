// "Kos Bu Endang" Ep 9 "Seratus Gelas, Nol Rupiah": everything 2D. The hook text of frame 0, phone screens (a made-up
// bank app, made-up codes that decode to nothing), the sticker coming off, captions, the small name labels, subtitles
// and the two-second tip card. Frames come from Episode9Time.ts.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { CL, E, K, S, W, clamp01, ease, qrBits, seg, voice } from "./Episode9Time";

export const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });

const INK = "#0d0f18";
const BANK = "BankKu";
const DODI = "ES BOBA BANG DODI";
const KEDAI = "KEDAI DINA";
const RED = "#e5283c", GREEN = "#2f7a64", YELLOW = "#ffd85c";
const chip = (bg: string, color: string, size: number): React.CSSProperties => ({ fontFamily, fontWeight: 700, fontSize: size, color, background: bg, padding: "6px 26px", borderRadius: 22, boxShadow: "0 8px 0 rgba(0,0,0,0.2)", whiteSpace: "nowrap", display: "inline-block" });
const popIn = (f: number, at: number) => interpolate(f, [at, at + 7, at + 11], [0, 1.08, 1], CL);
const fadeIn = (f: number, at: number, d = 8) => interpolate(f, [at, at + d], [0, 1], CL);
const between = (f: number, a: number, b: number) => f >= a && f < b;
type FC = React.FC<{ f: number }>;

// ---------- building blocks ----------
const Phone: React.FC<{ children: React.ReactNode; top?: number; height?: number; tf?: string; bg?: string; clock?: string }> = ({ children, top = 250, height = 1060, tf, bg = "#f1ede4", clock = "16.48" }) => (
  <div style={{ position: "absolute", top, left: 120, width: 840, height, borderRadius: 74, background: bg, border: "12px solid #262a3a", overflow: "hidden", transform: tf, boxShadow: "0 40px 90px rgba(0,0,0,0.6)", fontFamily }}>
    <div style={{ position: "relative", zIndex: 2, background: bg, height: 56, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 44px", fontWeight: 700, fontSize: 30, color: "#5c6274" }}>
      <span>{clock}</span>
      <span style={{ display: "flex", alignItems: "flex-end", gap: 5 }}>
        {[12, 18, 24].map((h) => <i key={h} style={{ display: "block", width: 7, height: h, borderRadius: 2, background: "#5c6274" }} />)}
        <i style={{ display: "block", width: 44, height: 22, marginLeft: 10, borderRadius: 6, border: "3px solid #5c6274", boxSizing: "border-box", background: "linear-gradient(90deg, #5c6274 70%, transparent 70%)" }} />
      </span>
    </div>
    {children}
  </div>
);
const Bar: React.FC<{ title: string; sub?: string; color?: string }> = ({ title, sub, color = "#2b3046" }) => (
  <div style={{ background: color, padding: "20px 40px 22px" }}>
    <div style={{ fontWeight: 700, fontSize: 54, lineHeight: 1.1, color: "#fff" }}>{title}</div>
    {sub && <div style={{ fontWeight: 600, fontSize: 32, color: "#dfe4f3" }}>{sub}</div>}
  </div>
);
const Qr: React.FC<{ seed: number; size: number }> = ({ seed, size }) => {
  const bits = qrBits(seed);
  const n = bits.length, u = size / (n + 2);
  return (
    <svg width={size} height={size} style={{ display: "block", background: "#fff" }}>
      {bits.flatMap((row, r) => row.map((on, c) => (on ? <rect key={r * n + c} x={(c + 1) * u} y={(r + 1) * u} width={u + 0.6} height={u + 0.6} fill="#16181f" /> : null)))}
    </svg>
  );
};
/** the code stand, drawn flat. `peel`: 0 untouched, 0.5 the top sticker half lifted, 1 gone. `ring`: circle the code underneath */
const Stand: React.FC<{ peel: number; ring?: number; scale?: number }> = ({ peel, ring = 0, scale = 1 }) => {
  const Q = 480;
  const T = Math.min(0.5, peel) * 2 * Q * 0.56;
  const off = ease(clamp01((peel - 0.5) * 2));
  return (
    <div style={{ width: 640, height: 900, background: "#fff", borderRadius: 30, overflow: "visible", boxShadow: "0 24px 0 rgba(0,0,0,0.25)", transform: `scale(${scale})`, transformOrigin: "50% 45%", fontFamily, position: "relative" }}>
      <div style={{ height: 140, background: "#d9382e", borderRadius: "30px 30px 0 0", textAlign: "center", fontWeight: 700, fontSize: 100, lineHeight: "140px", color: "#fff", letterSpacing: 6 }}>QRIS</div>
      <div style={{ textAlign: "center", fontWeight: 700, fontSize: 56, color: "#23252f", marginTop: 14 }}>{KEDAI}</div>
      <div style={{ position: "absolute", left: 80, top: 300, width: Q, height: Q }}>
        <Qr seed={3} size={Q} />
        {ring > 0 && <div style={{ position: "absolute", inset: -16, border: `12px solid ${GREEN}`, borderRadius: 26, transform: `scale(${ring})`, opacity: clamp01(ring) }} />}
        {peel < 1 && (
          <div style={{ position: "absolute", left: -8, top: -6, width: Q, height: Q, transform: `translate(${off * 330}px, ${off * -470}px) rotate(${2.5 + off * 22}deg)`, opacity: 1 - clamp01((off - 0.75) * 4), filter: "drop-shadow(0 6px 8px rgba(0,0,0,0.35))" }}>
            <div style={{ clipPath: `polygon(0 0, ${Q - T}px 0, ${Q}px ${T}px, ${Q}px ${Q}px, 0 ${Q}px)` }}><Qr seed={7} size={Q} /></div>
            <div style={{ position: "absolute", inset: 0, clipPath: `polygon(${Q - T}px 0, ${Q}px ${T}px, ${Q - T}px ${T}px)`, background: "linear-gradient(225deg, #f4f6fa 0%, #c3c9d6 100%)" }} />
          </div>
        )}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 34, textAlign: "center", fontWeight: 600, fontSize: 40, color: "#7c8194" }}>scan di sini</div>
    </div>
  );
};
/** "money in today", as the seller's app shows it */
const Saldo: React.FC<{ name: string; amount: string; n: string; bad?: boolean }> = ({ name, amount, n, bad }) => (
  <>
    <Bar title={`${BANK} Bisnis`} sub={name} color={GREEN} />
    <div style={{ margin: "34px 34px 0", background: "#fff", borderRadius: 40, padding: "34px 20px 30px", textAlign: "center", boxShadow: "0 6px 0 rgba(0,0,0,0.08)" }}>
      <div style={{ fontWeight: 600, fontSize: 46, color: "#5c6274" }}>Uang masuk hari ini</div>
      <div style={{ fontWeight: 700, fontSize: amount.length > 4 ? 132 : 250, lineHeight: 1.1, color: bad ? RED : "#1f8a4c" }}>{amount}</div>
      <div style={{ fontWeight: 700, fontSize: 50, color: "#23252f" }}>{n}</div>
    </div>
  </>
);
/** the screen a buyer sees before the PIN: this is where the receiver's name is */
const Bayar: React.FC<{ name: string; amount?: string; ring?: number; ok?: boolean; pin?: number; dimPin?: boolean }> = ({ name, amount = "Rp10.000", ring = 0, ok, pin = 0, dimPin }) => (
  <>
    <div style={{ padding: "22px 40px 6px", fontWeight: 700, fontSize: 44, color: "#5c6274" }}>Konfirmasi pembayaran</div>
    <div style={{ position: "relative", margin: "10px 34px 0", background: "#fff", borderRadius: 34, padding: "22px 30px 24px", boxShadow: "0 6px 0 rgba(0,0,0,0.08)" }}>
      <div style={{ fontWeight: 600, fontSize: 40, color: "#7c8194" }}>Bayar ke</div>
      <div style={{ fontWeight: 700, fontSize: name.length > 12 ? 62 : 84, lineHeight: 1.1, color: ok ? "#1f8a4c" : "#23252f" }}>{name}</div>
      {ring > 0 && <div style={{ position: "absolute", inset: -10, border: `12px solid ${RED}`, borderRadius: 42, transform: `scale(${ring})`, opacity: clamp01(ring) }} />}
    </div>
    <div style={{ margin: "18px 34px 0", background: "#fff", borderRadius: 34, padding: "16px 30px", display: "flex", justifyContent: "space-between", alignItems: "center", boxShadow: "0 6px 0 rgba(0,0,0,0.08)" }}>
      <span style={{ fontWeight: 600, fontSize: 40, color: "#7c8194" }}>Jumlah</span>
      <span style={{ fontWeight: 700, fontSize: 64, color: "#23252f" }}>{amount}</span>
    </div>
    <div style={{ margin: "18px 34px 0", background: "#2b3046", borderRadius: 34, padding: "18px 30px 22px", textAlign: "center", opacity: dimPin ? 0.3 : 1 }}>
      <div style={{ fontWeight: 600, fontSize: 38, color: "#c5cbe0" }}>Masukkan PIN</div>
      <div style={{ display: "flex", justifyContent: "center", gap: 20, margin: "14px 0 6px" }}>
        {[0, 1, 2, 3, 4, 5].map((i) => <i key={i} style={{ display: "block", width: 36, height: 36, borderRadius: 18, boxSizing: "border-box", border: "5px solid #fff", background: i < pin ? "#fff" : "transparent" }} />)}
      </div>
    </div>
  </>
);
const Check: React.FC<{ size: number; color?: string }> = ({ size, color = "#1f8a4c" }) => (
  <div style={{ width: size, height: size, borderRadius: size / 2, background: color, display: "inline-block", position: "relative", verticalAlign: "middle" }}>
    <div style={{ position: "absolute", left: size * 0.37, top: size * 0.17, width: size * 0.27, height: size * 0.5, boxSizing: "border-box", borderRight: `${size * 0.13}px solid #fff`, borderBottom: `${size * 0.13}px solid #fff`, transform: "rotate(42deg)" }} />
  </div>
);
const Dot: React.FC<{ size?: number; color?: string }> = ({ size = 26, color = "#fff" }) => (
  <i style={{ display: "inline-block", width: size, height: size, borderRadius: size / 2, background: color, marginRight: size * 0.4, verticalAlign: "middle" }} />
);
const Berhasil: React.FC<{ amount: string; small?: boolean }> = ({ amount, small }) => (
  <div style={{ background: "#e3f6e6", borderRadius: small ? 30 : 40, padding: small ? "16px 26px" : "30px 20px 26px", textAlign: "center", fontFamily }}>
    <Check size={small ? 70 : 150} />
    <div style={{ fontWeight: 700, fontSize: small ? 40 : 66, color: "#1f8a4c", lineHeight: 1.15 }}>Pembayaran berhasil</div>
    <div style={{ fontWeight: 700, fontSize: small ? 54 : 110, color: "#23252f", lineHeight: 1.1 }}>{amount}</div>
  </div>
);

// ---------- frame 0 ----------
/** the hook has to work before a word is heard: what was sold, what came in */
const Hook: FC = ({ f }) => {
  if (f >= K.BACA) return null;
  const s1 = interpolate(f, [0, 8], [1.06, 1], CL);
  const s2 = interpolate(f, [0, 6, 12], [1.14, 0.98, 1], CL);
  return (
    <>
      <div style={{ position: "absolute", top: 176, left: 0, right: 0, textAlign: "center", transform: `scale(${s1}) rotate(-2deg)` }}><span style={chip(YELLOW, "#3a2333", 80)}>100 GELAS TERJUAL</span></div>
      <div style={{ position: "absolute", top: 318, left: 0, right: 0, textAlign: "center", transform: `scale(${s2}) rotate(1.5deg)` }}><span style={chip(RED, "#fff", 98)}>UANG MASUK: Rp0</span></div>
    </>
  );
};
const LayarNol: FC = ({ f }) => {
  if (!between(f, K.NOL, K.APRI2)) return null;
  return (
    <AbsoluteFill style={{ background: "rgba(13,15,24,0.66)", fontFamily }}>
      <Phone top={330} height={820} tf={`scale(${interpolate(f, [K.NOL, K.NOL + 7], [0.9, 1], CL)})`}><Saldo name={KEDAI} amount="Rp0" n="0 transaksi" bad /></Phone>
    </AbsoluteFill>
  );
};

// ---------- Isti's live ----------
const LIVE_A = "STAN PALING RAME TERNYATA SETTINGAN?!";
const LIVE_B = "JUARA 3 TAHUN KETAHUAN NEMPEL QRIS";
const Live: FC = ({ f }) => {
  const mode = between(f, K.LIVE1, K.ADIT1) ? 1 : between(f, K.SCAN, K.EH17) ? 2 : between(f, K.REPLAY, K.GUYS) ? 3 : between(f, K.GANTI, K.RALAT) ? 4 : 0;
  if (!mode) return null;
  const at = [0, K.LIVE1, K.SCAN, K.REPLAY, K.GANTI][mode];
  const swap = mode === 4 ? W("k22", "ganti") - 2 : 1e9;
  const changed = f >= swap;
  const base = [0, 46, 380, 1240, 1310][mode];
  const viewers = Math.round(base + (f - at) * [0, 1.4, 4.2, 6.5, 7.1][mode]);
  const list = mode === 1 ? ["HAH settingan??", "pantes rame", "gratisan ya", "coret aja bu", "kasian sih", "viral nih"]
    : mode === 2 ? ["LAH??", "kok ke Dodi?", "wkwk ketahuan", "screenshot dulu"]
    : mode === 4 ? ["PLOT TWIST", "maaf ya kedai dina", "juara nempel stiker", "judulnya ganti lagi wkwk", "balikin duitnya bang"] : [];
  const listAt = mode === 2 ? K.BAYAR17 + 12 : at + 10;
  const sheet = ease(seg(f, K.BAYAR17, K.BAYAR17 + 9));
  return (
    <AbsoluteFill style={{ fontFamily }}>
      {mode === 2 && (
        <AbsoluteFill style={{ background: "#14161f" }}>
          {/* the phone's camera, pointed at the code */}
          <div style={{ position: "absolute", left: 170, top: 300, width: 740, height: 760, borderRadius: 40, overflow: "hidden", background: "#3a3f52" }}>
            <div style={{ position: "absolute", left: 50, top: -40, transform: `rotate(${Math.sin(f * 0.11) * 1.2}deg)` }}><Stand peel={0.3} scale={1} /></div>
            <div style={{ position: "absolute", left: 60, right: 60, top: 240 + ((f - at) * 9) % 480, height: 8, background: "#5ee08a", boxShadow: "0 0 24px #5ee08a", opacity: f < K.BAYAR17 ? 1 : 0 }} />
          </div>
          {([[150, 280, "Left", "Top"], [840, 280, "Right", "Top"], [150, 990, "Left", "Bottom"], [840, 990, "Right", "Bottom"]] as [number, number, string, string][]).map(([x, y, h, v]) => (
            <div key={h + v} style={{ position: "absolute", left: x, top: y, width: 90, height: 90, [`border${h}`]: "12px solid #fff", [`border${v}`]: "12px solid #fff" }} />
          ))}
          <div style={{ position: "absolute", left: 60, right: 60, top: 1920 - 1220 * sheet, background: "#f1ede4", borderRadius: 50, paddingBottom: 30, boxShadow: "0 -20px 60px rgba(0,0,0,0.5)" }}>
            <Bayar name={DODI} />
          </div>
        </AbsoluteFill>
      )}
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
      {(mode === 1 || mode === 4) && (
        <div style={{ position: "absolute", top: 176, left: 30, right: 30, textAlign: "center", transform: `scale(${popIn(f, changed ? swap : at + 3)}) rotate(-1.5deg)` }}>
          <span style={{ ...chip(changed ? GREEN : RED, "#fff", 44), padding: "10px 24px" }}><Dot size={24} />{changed ? LIVE_B : LIVE_A}</span>
        </div>
      )}
      {mode === 3 && (
        <>
          <div style={{ position: "absolute", top: 176, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, at + 2)})` }}><span style={chip("#fff", "#111", 52)}>REKAMAN PAGI · 06.12</span></div>
          <div style={{ position: "absolute", left: 500, top: 760, width: 400, height: 400, boxSizing: "border-box", borderRadius: 200, border: `14px solid ${RED}`, transform: `scale(${interpolate(f, [at + 24, at + 31, at + 35], [0, 1.1, 1], CL)})` }} />
          <div style={{ position: "absolute", top: 1270, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, at + 30)}) rotate(-2deg)` }}><span style={chip(RED, "#fff", 56)}>tangan siapa itu?</span></div>
        </>
      )}
      <div style={{ position: "absolute", left: 44, bottom: mode === 2 ? 1240 : 640, width: 640 }}>
        {list.map((c, i) => ({ c, a: listAt + i * 11 })).filter((x) => f >= x.a).slice(-4).map(({ c, a }) => {
          const k = fadeIn(f, a, 6);
          return <div key={c} style={{ marginTop: 10, opacity: k * 0.96, transform: `translateY(${(1 - k) * 20}px)` }}><span style={{ ...chip("rgba(13,15,24,0.72)", "#fff", 36), boxShadow: "none", padding: "4px 20px" }}>{c}</span></div>;
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------- this morning: every buyer shows "berhasil", the cashier nods ----------
const KasirCards: FC = ({ f }) => {
  if (!between(f, K.TIAP, K.TAS)) return null;
  const per = (K.TAS - K.TIAP) / 3;
  return (
    <>
      {[0, 1, 2].map((i) => {
        const at = K.TIAP + 12 + i * per;
        if (f < at) return null;
        return (
          <div key={i} style={{ position: "absolute", top: 190 + i * 112, left: [70, 520, 250][i], width: 470, transform: `scale(${popIn(f, at)}) rotate(${[-4, 3, -2][i]}deg)`, boxShadow: "0 10px 0 rgba(0,0,0,0.2)", borderRadius: 30 }}>
            <Berhasil amount="Rp10.000" small />
          </div>
        );
      })}
    </>
  );
};
const KartuDodi: FC = ({ f }) => {
  if (!between(f, K.DODI11 + 8, K.EMPAT)) return null;
  const k = ease(seg(f, K.DODI11 + 8, K.DODI11 + 18));
  return (
    <div style={{ position: "absolute", top: 186 - (1 - k) * 60, left: 110, right: 110, opacity: k, background: "#f1ede4", borderRadius: 40, padding: "18px 24px 22px", textAlign: "center", fontFamily, boxShadow: "0 14px 0 rgba(0,0,0,0.25)", transform: "rotate(-1.5deg)" }}>
      <div style={{ fontWeight: 600, fontSize: 36, color: "#5c6274" }}>{DODI} · uang masuk hari ini</div>
      <div style={{ fontWeight: 700, fontSize: 118, lineHeight: 1.05, color: "#1f8a4c" }}>Rp1.320.000</div>
      <div style={{ fontWeight: 700, fontSize: 40, color: "#23252f" }}>140 transaksi</div>
    </div>
  );
};
const StrukKecil: FC = ({ f }) => {
  const at = W("k13", "Berhasil") - 3;
  if (!between(f, at, K.STRUK)) return null;
  return <div style={{ position: "absolute", top: 196, left: 250, width: 580, transform: `scale(${popIn(f, at)}) rotate(-2deg)`, boxShadow: "0 12px 0 rgba(0,0,0,0.22)", borderRadius: 30 }}><Berhasil amount="Rp20.000" small /></div>;
};

// ---------- the receipt: everyone reads the first line, he reads the next ----------
const Struk: FC = ({ f }) => {
  if (!between(f, K.STRUK, K.CEK)) return null;
  const down = ease(seg(f, K.BARIS, K.BARIS + 20));
  const reveal = f >= K.BUKAN;
  const ring = interpolate(f, [K.BUKAN + 6, K.BUKAN + 14, K.BUKAN + 18], [0, 1.06, 1], CL);
  const row = (label: string, value: React.ReactNode, hot = false) => (
    <div style={{ position: "relative", margin: "16px 34px 0", background: "#fff", borderRadius: 30, padding: "16px 28px 18px", boxShadow: "0 5px 0 rgba(0,0,0,0.08)" }}>
      <div style={{ fontWeight: 600, fontSize: 42, color: "#7c8194" }}>{label}</div>
      <div style={{ fontWeight: 700, fontSize: hot ? 68 : 56, lineHeight: 1.12, color: hot && reveal ? RED : "#23252f" }}>{value}</div>
      {hot && ring > 0 && <div style={{ position: "absolute", inset: -10, border: `12px solid ${RED}`, borderRadius: 38, transform: `scale(${ring})`, opacity: clamp01(ring) }} />}
    </div>
  );
  const title = f < K.BARIS ? "yang dilihat semua orang" : f < K.BUKAN ? "baris di bawahnya" : "bukan KEDAI DINA";
  const tAt = f < K.BARIS ? K.STRUK + 4 : f < K.BUKAN ? K.BARIS + 4 : K.BUKAN + 12;
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <Phone tf={`scale(${interpolate(f, [K.STRUK, K.STRUK + 8], [0.92, 1], CL)})`} clock="10.42">
        <div style={{ transform: `translateY(${-190 * down}px)` }}>
          <div style={{ margin: "24px 34px 0", opacity: 1 - 0.6 * down }}><Berhasil amount="Rp20.000" /></div>
          <div style={{ opacity: 0.22 + 0.78 * down, filter: `blur(${(1 - down) * 7}px)` }}>
            {row("Penerima", reveal ? DODI : <span style={{ display: "inline-block", width: 520, height: 50, borderRadius: 14, background: "#d6d9e2", verticalAlign: "middle" }} />, true)}
            {row("Metode", "QRIS")}
            {row("Waktu", "Hari ini · 10.42")}
          </div>
        </div>
      </Phone>
      <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, tAt)}) rotate(${reveal ? -2 : 0}deg)` }}>
        <span style={chip(reveal ? RED : YELLOW, reveal ? "#fff" : "#3a2333", reveal ? 68 : 54)}>{title}</span>
      </div>
    </AbsoluteFill>
  );
};

// ---------- the sticker ----------
const Stiker: FC = ({ f }) => {
  const first = between(f, K.SUDUT, K.ANGKAT), second = between(f, K.ATAS, K.KEDAI);
  if (!first && !second) return null;
  let peel: number, scale = 1, label: React.ReactNode = null;
  if (first) {
    peel = lerpN(0.05, 0.17, ease(seg(f, K.SUDUT + 4, K.SUDUT + 30))) + 0.17 * ease(seg(f, K.DOBEL, K.DOBEL + 28));
    scale = lerpN(1.0, 1.22, ease(seg(f, K.SUDUT, K.SUDUT + 40)));
    label = f < K.DOBEL
      ? <span style={chip(YELLOW, "#3a2333", 60)}>sudutnya ngelupas</span>
      : <span style={{ ...chip(RED, "#fff", 78), transform: `scale(${popIn(f, K.DOBEL + 6)})` }}>STIKERNYA DOBEL</span>;
  } else {
    peel = lerpN(0.34, 0.5, ease(seg(f, K.ATAS + 4, K.ATAS + 34))) + 0.5 * ease(seg(f, K.BAWAH - 10, K.BAWAH + 14));
    label = f < K.BAWAH
      ? <span style={chip(RED, "#fff", 62)}>yang atas: {DODI}</span>
      : <span style={{ ...chip(GREEN, "#fff", 66), transform: `scale(${popIn(f, K.BAWAH + 8)})` }}>yang bawah: {KEDAI}</span>;
  }
  const ring = second ? interpolate(f, [K.BAWAH + 12, K.BAWAH + 20, K.BAWAH + 24], [0, 1.06, 1], CL) : 0;
  const at = first ? K.SUDUT : K.ATAS;
  return (
    <AbsoluteFill style={{ background: "#1b1f2e", fontFamily }}>
      <div style={{ position: "absolute", left: 220, top: 380, opacity: fadeIn(f, at, 5) }}><Stand peel={peel} ring={ring} scale={scale} /></div>
      <div style={{ position: "absolute", top: first ? 110 : 170, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, at + 4)}) rotate(-2deg)` }}>{label}</div>
    </AbsoluteFill>
  );
};
const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------- the trick: read the name before the PIN ----------
const Tips: FC = ({ f }) => {
  if (!between(f, K.TIPS, K.HAMPIR)) return null;
  const ring = interpolate(f, [K.NAMA18 + 2, K.NAMA18 + 10, K.NAMA18 + 14], [0, 1.06, 1], CL);
  const pin = f < K.PIN18 + 6 ? 0 : Math.min(6, Math.floor((f - K.PIN18 - 6) / 4));
  const step = f < K.NAMA18 ? 0 : f < K.PIN18 ? 1 : 2;
  const steps = ["1 · scan", "2 · BACA NAMANYA", "3 · baru PIN"];
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <div style={{ position: "absolute", top: 160, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 14 }}>
        {steps.map((s, i) => <span key={s} style={{ ...chip(i === step ? YELLOW : "#2b3046", i === step ? "#3a2333" : "#8d93aa", i === 1 ? 44 : 38), boxShadow: "none", transform: `scale(${i === step ? 1.06 : 1})` }}>{s}</span>)}
      </div>
      <Phone top={300} height={790} tf={`scale(${interpolate(f, [K.TIPS, K.TIPS + 8], [0.92, 1], CL)})`}>
        <Bayar name={DODI} ring={ring} pin={pin} dimPin={step < 2} />
      </Phone>
      <div style={{ position: "absolute", top: 1130, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, K.NAMA18 + 16)}) rotate(-2deg)` }}>
        <span style={chip(RED, "#fff", 54)}>lagi beli di {KEDAI}. Kok ke sini?</span>
      </div>
    </AbsoluteFill>
  );
};
const KartuKedai: FC = ({ f }) => {
  if (!between(f, K.KEDAI, K.MUNDUR)) return null;
  return (
    <div style={{ position: "absolute", top: 190, left: 150, right: 150, background: "#e3f6e6", borderRadius: 40, padding: "16px 24px 20px", textAlign: "center", fontFamily, boxShadow: "0 14px 0 rgba(0,0,0,0.25)", transform: `scale(${popIn(f, K.KEDAI)}) rotate(-1.5deg)` }}>
      <div style={{ fontWeight: 600, fontSize: 40, color: "#5c6274" }}>Bayar ke</div>
      <div style={{ fontWeight: 700, fontSize: 96, lineHeight: 1.05, color: "#1f8a4c" }}>{KEDAI} <Check size={84} /></div>
    </div>
  );
};

// ---------- his mutations: a hundred times ten thousand, at a stall that sells for eight ----------
const Mutasi: FC = ({ f }) => {
  if (!between(f, K.MUTASI, K.NOLEH)) return null;
  const hot = f >= W("k21", "sepuluh") - 2;
  const count = Math.min(100, Math.round(seg(f, K.MUTASI + 6, W("k21", "seratus") + 16) * 100));
  const scroll = (f - K.MUTASI) * 5;
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <Phone tf={`scale(${interpolate(f, [K.MUTASI, K.MUTASI + 8], [0.92, 1], CL)})`}>
        <Bar title="Mutasi hari ini" sub={DODI} color={GREEN} />
        <div style={{ height: 760, overflow: "hidden" }}>
          <div style={{ transform: `translateY(${-scroll}px)` }}>
            {Array.from({ length: 22 }, (_, i) => (
              <div key={i} style={{ margin: "12px 30px 0", background: hot ? "#ffe3e3" : "#fff", borderRadius: 24, padding: "12px 26px", display: "flex", justifyContent: "space-between", alignItems: "center", boxShadow: "0 4px 0 rgba(0,0,0,0.08)" }}>
                <span style={{ fontWeight: 600, fontSize: 36, color: "#7c8194" }}>QRIS · {String(8 + Math.floor(i / 6)).padStart(2, "0")}.{String((i * 7) % 60).padStart(2, "0")}</span>
                <span style={{ fontWeight: 700, fontSize: 56, color: hot ? RED : "#1f8a4c" }}>+Rp10.000</span>
              </div>
            ))}
          </div>
        </div>
      </Phone>
      <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, K.MUTASI + 6)}) rotate(-2deg)` }}>
        <span style={chip(hot ? RED : YELLOW, hot ? "#fff" : "#3a2333", 62)}>{count} × Rp10.000</span>
      </div>
      <div style={{ position: "absolute", top: 1210, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, K.MUTASI + 14)}) rotate(2deg)` }}>
        <span style={chip("#fff", "#23252f", 54)}>harga boba dia: <b style={{ color: RED }}>Rp8.000</b></span>
      </div>
    </AbsoluteFill>
  );
};
const Transfer: FC = ({ f }) => {
  if (!between(f, K.TRANSFER, K.TUNGGU)) return null;
  const sent = f >= K.TRANSFER + 34;
  const pressed = f >= K.TRANSFER + 26;
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <Phone top={300} height={880} tf={`scale(${interpolate(f, [K.TRANSFER, K.TRANSFER + 8], [0.92, 1], CL)})`}>
        <Bar title="Transfer" sub={`dari ${DODI}`} />
        <div style={{ margin: "26px 34px 0", background: "#fff", borderRadius: 34, padding: "20px 30px 24px", boxShadow: "0 6px 0 rgba(0,0,0,0.08)" }}>
          <div style={{ fontWeight: 600, fontSize: 40, color: "#7c8194" }}>Ke</div>
          <div style={{ fontWeight: 700, fontSize: 84, lineHeight: 1.1, color: "#23252f" }}>{KEDAI}</div>
          <div style={{ fontWeight: 700, fontSize: 112, lineHeight: 1.15, color: "#1f8a4c" }}>Rp1.000.000</div>
        </div>
        <div style={{ margin: "26px 34px 0", borderRadius: 34, padding: "22px 0", textAlign: "center", fontWeight: 700, fontSize: 66, color: "#fff", background: sent ? "#1f8a4c" : pressed ? "#1d2238" : "#2b3046", transform: `scale(${pressed && !sent ? 0.96 : 1})` }}>{sent ? "Terkirim" : "Kirim"}</div>
      </Phone>
    </AbsoluteFill>
  );
};
/** this time he waits for it */
const Notif: FC = ({ f }) => {
  if (!between(f, K.BUNYI, K.CORET2)) return null;
  const k = ease(seg(f, K.BUNYI, K.BUNYI + 9));
  return (
    <div style={{ position: "absolute", top: 190 - (1 - k) * 300, left: 50, right: 50, background: "rgba(255,255,255,0.97)", borderRadius: 34, padding: "20px 30px", fontFamily, boxShadow: "0 14px 0 rgba(0,0,0,0.25)" }}>
      <div style={{ fontWeight: 700, fontSize: 36, color: "#5c6274" }}>{BANK} Bisnis · baru saja</div>
      <div style={{ fontWeight: 700, fontSize: 62, lineHeight: 1.12, color: "#23252f" }}>Uang masuk <span style={{ color: "#1f8a4c" }}>Rp1.000.000</span></div>
    </div>
  );
};
/** the last gag: he reads the receiver's name, syllable by syllable, out loud */
const Baca: FC = ({ f }) => {
  if (!between(f, K.BACA29 + 6, K.END)) return null;
  const parts: [number, string][] = [[K.BACA29 + 6, "WA-RUNG…"], [K.BACA29 + 26, "PAK…"], [K.KERAS - 4, "HEN-DAR!"]];
  const big = f >= K.KERAS - 4;
  return (
    <div style={{ position: "absolute", top: 210, left: 80, right: 80, textAlign: "center", fontFamily }}>
      <div style={{ display: "inline-block", background: "#fff", borderRadius: 44, padding: "16px 34px 20px", boxShadow: "0 12px 0 rgba(0,0,0,0.25)", transform: `rotate(-2deg) scale(${big ? 1.06 : 1})` }}>
        <div style={{ fontWeight: 600, fontSize: 34, color: "#7c8194" }}>Bayar ke</div>
        <div style={{ fontWeight: 700, fontSize: 72, lineHeight: 1.1, color: "#23252f" }}>
          {parts.filter(([at]) => f >= at).map(([at, t]) => <span key={t} style={{ display: "inline-block", marginRight: 16, transform: `scale(${popIn(f, at)})`, color: t.endsWith("!") ? RED : "#23252f" }}>{t}</span>)}
        </div>
      </div>
    </div>
  );
};

// ---------- captions over the 3D shots ----------
type Cap = { a: number; b: number; text: string; top?: number; left?: number; bg?: string; color?: string; size?: number; rot?: number };
const DARK = "rgba(13,15,24,0.9)";
const CAPS: Cap[] = [
  { a: K.APRI2 + 6, b: K.RP0, text: "100 gelas × Rp10.000", bg: YELLOW, size: 64, top: 230, rot: -2 },
  { a: K.RP0 + 6, b: K.DIBILANG, text: "harusnya: Rp1.000.000", bg: DARK, color: "#fff", size: 56, top: 190 },
  { a: W("k02", "nol") - 2, b: K.DIBILANG, text: "yang masuk: Rp0", bg: RED, color: "#fff", size: 72, top: 310, rot: -2 },
  { a: K.DIBILANG + 8, b: K.DODI3, text: "tersangka: DINA & APRI", bg: YELLOW, size: 62, top: 500, rot: 2 },
  { a: K.ADIT1 + 24, b: K.POSTER, text: "HAH?!", bg: "#fff", size: 60, top: 520, left: 90, rot: -8 },
  { a: K.ADIT1 + 38, b: K.POSTER, text: "CURANG?!", bg: "#fff", size: 60, top: 640, left: 640, rot: 7 },
  // this morning
  { a: K.POSTER + 4, b: K.TUNGGAK, text: "PAGI TADI", bg: DARK, color: "#fff", size: 52, top: 190, left: 50 },
  { a: W("k06", "sejuta") - 2, b: K.TUNGGAK, text: "hadiah: Rp1.500.000", bg: YELLOW, size: 64, top: 1010, rot: -2 },
  { a: K.TUNGGAK + 8, b: K.BATAS, text: "tunggakan 3 bulan = Rp1.500.000", bg: YELLOW, size: 48, rot: -2 },
  { a: K.BATAS + 6, b: K.MODAL, text: "batas bayar: 2 hari lagi", bg: RED, color: "#fff", size: 60, rot: 2 },
  { a: K.MODAL + 8, b: K.CELENG, text: "modal: Rp700.000", bg: YELLOW, size: 66, rot: -2 },
  { a: K.CELENG + 10, b: K.ATURAN8, text: "dari celengan kedainya Dina", bg: DARK, color: "#fff", size: 50, top: 190 },
  { a: K.CELENG + 40, b: K.ATURAN8, text: "kopi · susu · 100 gelas", bg: "#fff", size: 50, top: 300, rot: 2 },
  { a: K.ATURAN8 + 8, b: K.QRIS8, text: "aturan lomba", bg: DARK, color: "#fff", size: 52 },
  { a: K.QRIS8 + 4, b: K.MENANG8, text: "1 · bayar HANYA pakai QRIS", bg: "#fff", size: 54, top: 220, rot: -2 },
  { a: K.MENANG8 + 4, b: K.KASIR, text: "2 · uang masuk terbanyak = JUARA", bg: YELLOW, size: 48, top: 480, rot: 2 },
  { a: K.KASIR + 8, b: K.TIAP, text: "kasir: APRI", bg: YELLOW, size: 70, rot: -2 },
  { a: K.TAS + 8, b: K.DIAM, text: "HP Dina: di dalam tas", bg: DARK, color: "#fff", size: 54, top: 190 },
  { a: K.TAS + 36, b: K.DIAM, text: "yang ngecek uang masuk: nggak ada", bg: RED, color: "#fff", size: 46, top: 300, rot: -2 },
  // this afternoon
  { a: K.DIAM + 8, b: K.SEREM, text: "SORE INI", bg: DARK, color: "#fff", size: 52, top: 190, left: 50 },
  { a: K.EMPAT + 10, b: K.SKOR12, text: "juara 3 tahun berturut-turut", bg: YELLOW, size: 62, rot: -2 },
  { a: K.SEPI12 + 8, b: K.TERMOS, text: "antrean: 0 orang", bg: DARK, color: "#fff", size: 60, rot: 2 },
  { a: K.TERMOS + 8, b: K.REZA13, text: "termos: masih penuh", bg: YELLOW, size: 60, rot: -2 },
  { a: K.HAMPIR + 8, b: K.ATAS, text: "yang baca nama penerima: 0 dari 100", bg: RED, color: "#fff", size: 46, rot: -2 },
  { a: K.NOLEH + 8, b: K.REPLAY, text: "tersangka: BANG DODI", bg: YELLOW, size: 66, top: 500, rot: 2 },
  { a: K.RALAT + 34, b: K.CENTONG, text: "LAH?!", bg: "#fff", size: 60, top: 520, left: 110, rot: -8 },
  { a: K.RALAT + 50, b: K.CENTONG, text: "JADI DIA?!", bg: "#fff", size: 58, top: 640, left: 600, rot: 6 },
  { a: W("k24", "Sejuta") - 2, b: K.TRANSFER, text: "Rp1.000.000 · punya Kedai Dina", bg: RED, color: "#fff", size: 50, rot: -2 },
  { a: K.TUNGGU + 8, b: K.BUNYI, text: "tunggu HP-nya bunyi…", bg: DARK, color: "#fff", size: 54 },
  { a: K.ANGGUK + 10, b: K.CORET2, text: "notifikasi masuk dulu, baru angguk", bg: GREEN, color: "#fff", size: 46, top: 420, rot: -2 },
  { a: K.AMPLOP + 12, b: K.AMBIL, text: "JUARA 1 · Rp1.500.000", bg: YELLOW, size: 62, rot: -2 },
  { a: K.SEPARUH + 10, b: K.CICIL, text: "Rp750.000 buat Apri", bg: YELLOW, size: 62, rot: 2 },
  { a: K.CICIL + 6, b: K.KEDAI28, text: "tunggakan kos: tinggal separuh", bg: DARK, color: "#fff", size: 50, rot: -2 },
  { a: K.KEDAI28 + 10, b: K.NAIK, text: "+Rp750.000 ke celengan KEDAI", bg: YELLOW, size: 52, rot: -2 },
  { a: K.WARUNG + 6, b: K.BACA29, text: "MALAMNYA", bg: DARK, color: "#fff", size: 52, top: 190, left: 50 },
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

// small name labels, shown once per character (this pattern has no big name cards)
const LABELS: { at: number; name: string; sub: string; color: string }[] = [
  { at: K.BACA + 3, name: "BU ENDANG", sub: "bendahara lomba", color: "#7a4fa3" },
  { at: K.RP0 + 4, name: "DINA & APRI", sub: "stan paling rame", color: "#f08a3c" },
  { at: K.DODI3 + 4, name: "BANG DODI", sub: "juara tiga tahun", color: "#e8452e" },
  { at: K.ADIT1 + 4, name: "ADIT", sub: "mulut ember", color: "#e94b4b" },
  { at: K.REZA13 + 6, name: "REZA", sub: "saingan yang kelewat baik", color: "#5a86b8" },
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

const NAMES: Record<string, string> = { apri: "APRI", endang: "BU ENDANG", dina: "DINA", isti: "ISTI", adit: "ADIT", reza: "REZA", dodi: "BANG DODI" };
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
  const head = fadeIn(f, K.END + 2);
  const second = interpolate(k, [22, 30, 34], [0, 1.05, 1], CL);
  return (
    <AbsoluteFill style={{ background: "#101019", fontFamily }}>
      <div style={{ position: "absolute", top: 330, left: 60, right: 60, textAlign: "center", opacity: head }}>
        <div style={{ fontWeight: 600, fontSize: 60, color: "#aab0c8" }}>Bayar pakai QRIS?</div>
        <div style={{ fontWeight: 700, fontSize: 112, lineHeight: 1.06, color: YELLOW, marginTop: 10 }}>Baca nama<br />penerimanya<br />dulu.</div>
      </div>
      <div style={{ position: "absolute", top: 1000, left: 90, right: 90, background: GREEN, borderRadius: 40, padding: "22px 30px 26px", textAlign: "center", transform: `scale(${second})`, opacity: clamp01(second) }}>
        <div style={{ fontWeight: 600, fontSize: 48, color: "#dff3ea" }}>Yang jualan:</div>
        <div style={{ fontWeight: 700, fontSize: 70, lineHeight: 1.1, color: "#fff" }}>tunggu notifikasi masuk.</div>
      </div>
    </AbsoluteFill>
  );
};

/** every 2D layer, in drawing order */
export const Overlays: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Hook f={f} />
    <Caps f={f} />
    <KasirCards f={f} />
    <KartuDodi f={f} />
    <StrukKecil f={f} />
    <KartuKedai f={f} />
    <Notif f={f} />
    <Baca f={f} />
    <LayarNol f={f} />
    <Live f={f} />
    <Struk f={f} />
    <Stiker f={f} />
    <Tips f={f} />
    <Mutasi f={f} />
    <Transfer f={f} />
    <Labels f={f} />
    <Subtitle f={f} />
    <EndCard f={f} />
  </>
);
// re-exported so the audio list can sit next to the picture
export { E, S };
