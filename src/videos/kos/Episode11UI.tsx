// "Kos Bu Endang" Ep 11 "Lowongan dari Bandung": everything 2D. The hook text of frame 0, the phone screens (a made-up
// chat app, map app and call screen; "Kopi Tanah Tinggi" and the address are invented, the mail address is masked and
// no phone number is ever shown), the clock that runs toward 21.00, Isti's live chrome, captions, name labels,
// subtitles and the two-second tip card. No emoji: the render machine may not have the font.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { CL, K, S, W, clamp01, ease, seg, voice } from "./Episode11Time";

export const { fontFamily } = loadFont("normal", { weights: ["600", "700"], subsets: ["latin"] });

const INK = "#0d0f18";
const RED = "#e5283c", GREEN = "#2f7a64", YELLOW = "#ffd85c", DARK = "rgba(13,15,24,0.9)";
const KEDAI = "Kopi Tanah Tinggi";
const chip = (bg: string, color: string, size: number): React.CSSProperties => ({ fontFamily, fontWeight: 700, fontSize: size, color, background: bg, padding: "6px 26px", borderRadius: 22, boxShadow: "0 8px 0 rgba(0,0,0,0.2)", whiteSpace: "nowrap", display: "inline-block" });
const popIn = (f: number, at: number) => interpolate(f, [at, at + 7, at + 11], [0, 1.08, 1], CL);
const fadeIn = (f: number, at: number, d = 8) => interpolate(f, [at, at + d], [0, 1], CL);
const between = (f: number, a: number, b: number) => f >= a && f < b;
type FC = React.FC<{ f: number }>;
const Dot: React.FC<{ size?: number; color?: string }> = ({ size = 26, color = "#fff" }) => (
  <i style={{ display: "inline-block", width: size, height: size, borderRadius: size / 2, background: color, marginRight: size * 0.4, verticalAlign: "middle" }} />
);
const Ring: React.FC<{ f: number; at: number; pad?: number }> = ({ f, at, pad = 12 }) => {
  const r = interpolate(f, [at, at + 8, at + 12], [0, 1.05, 1], CL);
  return r > 0 ? <div style={{ position: "absolute", inset: -pad, border: `12px solid ${RED}`, borderRadius: 30, transform: `scale(${r})`, opacity: clamp01(r), pointerEvents: "none" }} /> : null;
};

// ---------- building blocks ----------
const Phone: React.FC<{ children: React.ReactNode; f: number; at: number; top?: number; height?: number; bg?: string; clock: string }> = ({ children, f, at, top = 250, height = 1060, bg = "#e9e4d8", clock }) => (
  <div style={{ position: "absolute", top, left: 120, width: 840, height, borderRadius: 74, background: bg, border: "12px solid #262a3a", overflow: "hidden", transform: `scale(${interpolate(f, [at, at + 8], [0.92, 1], CL)})`, boxShadow: "0 40px 90px rgba(0,0,0,0.6)", fontFamily }}>
    <div style={{ position: "relative", zIndex: 2, background: bg, height: 56, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 44px", fontWeight: 700, fontSize: 30, color: "#5c6274" }}>
      <span>{clock}</span>
      <span style={{ display: "flex", alignItems: "flex-end", gap: 5 }}>
        {[12, 18, 24].map((h) => <i key={h} style={{ display: "block", width: 7, height: h, borderRadius: 2, background: "#5c6274" }} />)}
        <i style={{ display: "block", width: 44, height: 22, marginLeft: 10, borderRadius: 6, border: "3px solid #5c6274", boxSizing: "border-box", background: "linear-gradient(90deg, #5c6274 55%, transparent 55%)" }} />
      </span>
    </div>
    {children}
  </div>
);
const Bar: React.FC<{ title: string; sub?: string; color?: string }> = ({ title, sub, color = GREEN }) => (
  <div style={{ background: color, padding: "18px 40px 20px" }}>
    <div style={{ fontWeight: 700, fontSize: 52, lineHeight: 1.1, color: "#fff" }}>{title}</div>
    {sub && <div style={{ fontWeight: 600, fontSize: 30, color: "#dfe4f3" }}>{sub}</div>}
  </div>
);
const Bubble: React.FC<{ children: React.ReactNode; me?: boolean; time?: string; from?: string; k?: number; hot?: boolean }> = ({ children, me, time, from, k = 1, hot }) => (
  <div style={{ display: "flex", justifyContent: me ? "flex-end" : "flex-start", margin: "16px 26px 0", opacity: clamp01(k), transform: `translateY(${(1 - clamp01(k)) * 24}px)` }}>
    <div style={{ position: "relative", maxWidth: 660, background: me ? "#d6f5c9" : "#fff", borderRadius: 30, padding: "14px 24px 12px", boxShadow: "0 4px 0 rgba(0,0,0,0.08)", border: hot ? `6px solid ${RED}` : "6px solid transparent" }}>
      {from && <div style={{ fontWeight: 700, fontSize: 32, color: "#3f9750" }}>{from}</div>}
      <div style={{ fontWeight: 600, fontSize: 42, lineHeight: 1.22, color: "#23252f" }}>{children}</div>
      {time && <div style={{ fontWeight: 600, fontSize: 28, color: "#8a8f9f", textAlign: "right" }}>{time}</div>}
    </div>
  </div>
);
/** the job ad as it was shared. `email`: ring the mail address */
const Poster: React.FC<{ f: number; ringAt?: number; scale?: number }> = ({ f, ringAt, scale = 1 }) => (
  <div style={{ width: 600, background: "#2b3046", borderRadius: 26, padding: "20px 24px 22px", transform: `scale(${scale})`, transformOrigin: "0 0", fontFamily }}>
    <div style={{ fontWeight: 700, fontSize: 30, color: YELLOW, letterSpacing: 2 }}>DIBUTUHKAN</div>
    <div style={{ fontWeight: 700, fontSize: 84, lineHeight: 1, color: "#fff" }}>BARISTA</div>
    <div style={{ fontWeight: 600, fontSize: 34, color: "#dfe4f3", marginTop: 6 }}>{KEDAI}, Bandung</div>
    <div style={{ fontWeight: 700, fontSize: 58, color: YELLOW, marginTop: 8 }}>Gaji Rp6.500.000</div>
    <div style={{ fontWeight: 600, fontSize: 30, color: "#dfe4f3" }}>Tanpa pengalaman · Mess gratis</div>
    <div style={{ position: "relative", display: "inline-block", marginTop: 12, background: "#fff", borderRadius: 14, padding: "4px 14px", fontWeight: 700, fontSize: 28, color: "#23252f" }}>
      hrd.kopitan•••••<span style={{ color: ringAt !== undefined && f >= ringAt ? RED : "#23252f" }}>@gmail.com</span>
      {ringAt !== undefined && <Ring f={f} at={ringAt} pad={10} />}
    </div>
  </div>
);

// ---------- frame 0 ----------
/** the hook has to work before a word is heard: hired in ten minutes, if she pays first */
const Hook: FC = ({ f }) => {
  if (f >= K.APRI2) return null;
  const s1 = interpolate(f, [0, 8], [1.06, 1], CL);
  const s2 = interpolate(f, [0, 6, 12], [1.14, 0.98, 1], CL);
  return (
    <>
      <div style={{ position: "absolute", top: 176, left: 0, right: 0, textAlign: "center", transform: `scale(${s1}) rotate(-2deg)` }}><span style={chip(YELLOW, "#3a2333", 62)}>DITERIMA KERJA DALAM 10 MENIT</span></div>
      <div style={{ position: "absolute", top: 296, left: 0, right: 0, textAlign: "center", transform: `scale(${s2}) rotate(1.5deg)` }}><span style={chip(RED, "#fff", 64)}>SYARAT: TRANSFER Rp1.500.000</span></div>
      <div style={{ position: "absolute", top: 450, left: 70, width: 430, background: "#e3f6e6", borderRadius: 30, padding: "14px 22px 16px", fontFamily, boxShadow: "0 10px 0 rgba(0,0,0,0.2)", transform: "rotate(-3deg)" }}>
        <div style={{ fontWeight: 700, fontSize: 44, lineHeight: 1.1, color: "#1f8a4c" }}>SELAMAT, Anda DITERIMA</div>
        <div style={{ fontWeight: 600, fontSize: 32, color: "#23252f" }}>Barista · Bandung</div>
      </div>
    </>
  );
};

// ---------- this morning ----------
const Grup: FC = ({ f }) => {
  if (!between(f, K.GRUP, K.NGELAMAR)) return null;
  return (
    <AbsoluteFill style={{ background: INK }}>
      <Phone f={f} at={K.GRUP} clock="08.57">
        <Bar title="Kos Bu Endang" sub="grup · 6 anggota" />
        <Bubble from="Isti" time="08.57" k={fadeIn(f, K.GRUP + 12)}><Poster f={f} /></Bubble>
        <Bubble from="Isti" time="08.57" k={fadeIn(f, K.GRUP + 30)}>ada loker nih, siapa mau?</Bubble>
        <Bubble me time="08.58" k={fadeIn(f, K.GRUP + 60)}>mau!!</Bubble>
      </Phone>
      <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, K.GRUP + 4)}) rotate(-2deg)` }}><span style={chip(YELLOW, "#3a2333", 56)}>TADI PAGI · dibagiin Isti</span></div>
    </AbsoluteFill>
  );
};
const SYARAT = ["Untuk mengamankan posisi, ", "transfer biaya seragam & pelatihan Rp1.500.000", " sebelum pukul 21.00. Lewat dari itu, posisi diberikan ke kandidat lain."];
/** the chat with "HRD". mode: 1 accepted in ten minutes, 2 the fee, 3 the two timestamps ringed, 4 the fee ringed, 5 one minute left, 6 blocked */
const Chat: React.FC<{ f: number; mode: number; at: number; clock: string }> = ({ f, mode, at, clock }) => (
  <Phone f={f} at={at} clock={clock}>
    <Bar title="HRD Kopi Tanah Tinggi" sub="belum ada di kontak" color="#39455c" />
    {mode <= 4 && (
      <>
        <div style={{ position: "relative" }}>
          <Bubble me time="09.02" k={fadeIn(f, at + 4)} hot={mode === 3 && f >= at + 30}>Lamaran saya: Dina, barista.</Bubble>
        </div>
        <Bubble time="09.12" k={mode === 1 ? fadeIn(f, at + 26) : 1} hot={mode === 3 && f >= at + 50}><b style={{ color: "#1f8a4c" }}>SELAMAT, Anda DITERIMA</b> sebagai Barista.</Bubble>
      </>
    )}
    {(mode === 2 || mode === 4) && (
      <Bubble time="09.13" k={mode === 2 ? fadeIn(f, at + 6) : 1}>
        {SYARAT[0]}<span style={{ position: "relative", display: "inline", color: (mode === 2 && f >= K.TRANSFER) || mode === 4 ? RED : "#23252f", fontWeight: 700 }}>{SYARAT[1]}</span>{SYARAT[2]}
      </Bubble>
    )}
    {mode >= 5 && (
      <>
        <Bubble time="09.13">{SYARAT[0]}<b>{SYARAT[1]}</b>{SYARAT[2]}</Bubble>
        <Bubble time="20.59" k={fadeIn(f, mode === 5 ? at + 4 : 0)} hot={mode === 5}>1 menit lagi. Segera transfer atau posisi diberikan ke kandidat lain.</Bubble>
      </>
    )}
    {mode === 6 && <Bubble me time="20.59" k={fadeIn(f, at + 4)}>Kasih aja ke kandidat lain, Kak. Saya mau buka kedai sendiri.</Bubble>}
    {mode === 6 && f >= at + 30 && (
      <div style={{ margin: "26px 26px 0", background: RED, borderRadius: 30, padding: "18px 0", textAlign: "center", fontWeight: 700, fontSize: 60, color: "#fff", transform: `scale(${popIn(f, at + 30)})` }}>Kontak diblokir</div>
    )}
  </Phone>
);
const ChatShots: FC = ({ f }) => {
  const m = between(f, K.DITERIMA, K.SYARAT) ? 1 : between(f, K.SYARAT, K.SEJUTA) ? 2 : between(f, K.DUA, K.TIGA) ? 3 : between(f, K.TIGA, K.DIBAYAR) ? 4 : between(f, K.CHAT21, K.KASIH) ? 5 : between(f, K.BLOKIR, K.ISTI23) ? 6 : 0;
  if (!m) return null;
  const at = [0, K.DITERIMA, K.SYARAT, K.DUA, K.TIGA, K.CHAT21, K.BLOKIR][m];
  const clock = ["", "09.12", "09.13", "20.31", "20.39", "20.59", "20.59"][m];
  const title = [null, "10 menit: langsung diterima", "syaratnya satu", "2 · diterima 10 menit, tanpa tes", "3 · kerja kok disuruh bayar", "didesak: 1 menit lagi", null][m];
  const tAt = m === 1 ? at + 30 : at + 4;
  const warn = m >= 3 && m <= 5;
  return (
    <AbsoluteFill style={{ background: INK }}>
      <Chat f={f} mode={m} at={at} clock={clock} />
      {title && <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, tAt)}) rotate(-2deg)` }}><span style={chip(warn ? RED : YELLOW, warn ? "#fff" : "#3a2333", 56)}>{title}</span></div>}
    </AbsoluteFill>
  );
};
const Batas: FC = ({ f }) => {
  if (!between(f, K.PALING, K.CELENG)) return null;
  const tick = Math.floor((f - K.PALING) / 14) % 2;
  return (
    <AbsoluteFill style={{ background: INK, fontFamily, alignItems: "center", justifyContent: "center" }}>
      <div style={{ textAlign: "center", transform: `scale(${popIn(f, K.PALING)})` }}>
        <div style={{ fontWeight: 600, fontSize: 60, color: "#aab0c8" }}>batas transfer</div>
        <div style={{ fontWeight: 700, fontSize: 300, lineHeight: 1, color: RED }}>21<span style={{ opacity: tick ? 1 : 0.25 }}>.</span>00</div>
        <div style={{ fontWeight: 700, fontSize: 76, color: "#fff" }}>malam ini</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- the three flaws ----------
const Satu: FC = ({ f }) => {
  if (!between(f, K.SATU, K.DUA)) return null;
  const z = interpolate(f, [K.SATU + 20, K.SATU + 50], [1.25, 1.5], CL);
  return (
    <AbsoluteFill style={{ background: INK }}>
      <div style={{ position: "absolute", left: 160 - (z - 1.25) * 160, top: 470 - (z - 1.25) * 560, opacity: fadeIn(f, K.SATU, 5) }}><Poster f={f} ringAt={K.SATU + 40} scale={z} /></div>
      <div style={{ position: "absolute", top: 170, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, K.SATU + 4)}) rotate(-2deg)` }}><span style={chip(RED, "#fff", 60)}>1 · email gratisan</span></div>
    </AbsoluteFill>
  );
};
const Dibayar: FC = ({ f }) => {
  if (!between(f, K.DIBAYAR, K.PETA)) return null;
  const at2 = W("m14", "Bukan") - 3;
  return (
    <AbsoluteFill style={{ background: INK, fontFamily, alignItems: "center", justifyContent: "center" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontWeight: 700, fontSize: 150, lineHeight: 1.05, color: YELLOW, transform: `scale(${popIn(f, K.DIBAYAR + 2)})` }}>Kerja itu<br />dibayar.</div>
        <div style={{ fontWeight: 700, fontSize: 150, lineHeight: 1.2, color: RED, transform: `scale(${popIn(f, at2)})`, opacity: f >= at2 ? 1 : 0 }}>Bukan bayar.</div>
      </div>
    </AbsoluteFill>
  );
};
const Peta: FC = ({ f }) => {
  if (!between(f, K.PETA, K.TERAS)) return null;
  const typed = KEDAI.slice(0, Math.max(0, Math.floor((f - K.PETA - 4) / 1.6)));
  const found = f >= K.PETA + 36;
  return (
    <AbsoluteFill style={{ background: INK }}>
      <Phone f={f} at={K.PETA} clock="20.48" bg="#dfe8e0">
        <div style={{ margin: "14px 26px 0", background: "#fff", borderRadius: 40, padding: "14px 30px", fontWeight: 700, fontSize: 44, color: "#23252f", boxShadow: "0 5px 0 rgba(0,0,0,0.1)" }}>{typed || " "}<span style={{ opacity: found ? 0 : 0.5 }}>|</span></div>
        <div style={{ position: "relative", height: 430, margin: "16px 26px 0", borderRadius: 30, overflow: "hidden", background: "#cfe3c8" }}>
          {[[-10, 120, 900, 34, -8], [-10, 300, 900, 26, 6], [260, -10, 30, 460, 4], [560, -10, 38, 460, -6]].map(([x, y, w, h, r], i) => <div key={i} style={{ position: "absolute", left: x, top: y, width: w, height: h, background: "#fff", transform: `rotate(${r}deg)` }} />)}
          <div style={{ position: "absolute", left: 60, top: 190, width: 150, height: 90, borderRadius: 16, background: "#b7d7ee" }} />
          {found && (
            <div style={{ position: "absolute", left: 390, top: 110, transform: `scale(${popIn(f, K.PETA + 36)})`, transformOrigin: "50% 100%" }}>
              <div style={{ width: 80, height: 80, borderRadius: "40px 40px 40px 0", background: RED, transform: "rotate(-45deg)", border: "6px solid #fff", boxSizing: "border-box" }} />
            </div>
          )}
        </div>
        {found && (
          <div style={{ margin: "18px 26px 0", background: "#fff", borderRadius: 30, padding: "18px 28px 22px", boxShadow: "0 5px 0 rgba(0,0,0,0.1)", opacity: fadeIn(f, K.PETA + 40) }}>
            <div style={{ fontWeight: 700, fontSize: 56, color: "#23252f" }}>{KEDAI}</div>
            <div style={{ fontWeight: 600, fontSize: 36, color: "#5c6274" }}>Kedai kopi · Bandung · <b style={{ color: "#1f8a4c" }}>Buka sampai 22.00</b></div>
            <div style={{ position: "relative", marginTop: 16, background: GREEN, borderRadius: 26, padding: "14px 0", textAlign: "center", fontWeight: 700, fontSize: 56, color: "#fff", transform: `scale(${f >= K.NOMOR + 40 && f < K.NOMOR + 48 ? 0.95 : 1})` }}>
              Telepon
              <Ring f={f} at={K.NOMOR + 14} />
            </div>
          </div>
        )}
      </Phone>
      <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, f < K.NOMOR ? K.PETA + 44 : K.NOMOR + 4)}) rotate(-2deg)` }}>
        {f >= K.PETA + 44 && <span style={chip(f < K.NOMOR ? YELLOW : GREEN, f < K.NOMOR ? "#3a2333" : "#fff", 50)}>{f < K.NOMOR ? "kedainya beneran ada" : "nomornya cari sendiri, bukan dari lowongan"}</span>}
      </div>
    </AbsoluteFill>
  );
};

// ---------- tonight ----------
/** her thumb over the button; `away`: it lifts off */
const Kirim: FC = ({ f }) => {
  const a = between(f, K.TERAS, K.PANGGIL), b = between(f, K.HENING, K.CHAT21);
  if (!a && !b) return null;
  const at = a ? K.TERAS : K.HENING;
  const lift = b ? ease(seg(f, K.HENING + 8, K.HENING + 30)) : 0;
  const hover = a ? Math.sin((f - at) * 0.35) * 8 : 0;
  return (
    <div style={{ position: "absolute", top: 190, left: 150, width: 780, background: "#e9e4d8", borderRadius: 44, padding: "22px 26px 26px", fontFamily, boxShadow: "0 16px 0 rgba(0,0,0,0.25)", transform: `scale(${popIn(f, at)}) rotate(-1.5deg)` }}>
      <div style={{ fontWeight: 600, fontSize: 36, color: "#5c6274" }}>Transfer ke "HRD Kopi Tanah Tinggi"</div>
      <div style={{ position: "relative", marginTop: 12, background: lift > 0.6 ? "#8a8f9f" : RED, borderRadius: 30, padding: "18px 0", textAlign: "center", fontWeight: 700, fontSize: 66, color: "#fff" }}>
        Kirim Rp1.500.000
        <div style={{ position: "absolute", right: 70 - lift * 40, top: 30 + hover - lift * 150, width: 120, height: 150, borderRadius: "60px 60px 50px 50px", background: "#e9b48a", border: "6px solid #b9794f", boxSizing: "border-box", transform: "rotate(-18deg)", boxShadow: "0 10px 20px rgba(0,0,0,0.3)" }}>
          <div style={{ position: "absolute", left: 22, top: 12, width: 64, height: 50, borderRadius: "30px 30px 14px 14px", background: "#f6d3b8" }} />
        </div>
      </div>
    </div>
  );
};
const Panggil: FC = ({ f }) => {
  const a = between(f, K.PANGGIL, K.MBAK), b = between(f, K.NGGAK, K.PENIPUAN);
  if (!a && !b) return null;
  const on = f >= K.HALO;
  const sec = Math.max(0, Math.floor((f - K.HALO) / 30));
  const talk = voice.lines.some((l) => l.who === "pegawai" && f >= l.start && f <= l.end);
  const at = a ? K.PANGGIL : K.NGGAK;
  return (
    <AbsoluteFill style={{ background: "#141a2c", fontFamily, alignItems: "center" }}>
      <div style={{ marginTop: 330, width: 260, height: 260, borderRadius: 130, background: "#8a5a3c", border: "10px solid #fff", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${interpolate(f, [at, at + 8], [0.9, 1], CL) + (on ? 0 : Math.sin(f * 0.5) * 0.02)})` }}>
        <div style={{ fontWeight: 700, fontSize: 130, color: "#fbf3e4" }}>K</div>
      </div>
      <div style={{ fontWeight: 700, fontSize: 84, color: "#fff", marginTop: 30 }}>{KEDAI}</div>
      <div style={{ fontWeight: 600, fontSize: 48, color: on ? "#7fe0a0" : "#aab0c8" }}>{on ? `00:${String(sec).padStart(2, "0")} · dari peta` : "Memanggil…"}</div>
      <div style={{ display: "flex", gap: 12, alignItems: "center", height: 150, marginTop: 30 }}>
        {Array.from({ length: 17 }, (_, i) => <i key={i} style={{ display: "block", width: 16, borderRadius: 8, background: "#7fe0a0", height: on ? 14 + (talk ? Math.abs(Math.sin(f * 0.6 + i * 1.3)) * 110 * (0.5 + 0.5 * Math.sin(i * 0.9 + f * 0.13) ** 2) : 4) : 10, opacity: on ? 1 : 0.3 }} />)}
      </div>
      <div style={{ marginTop: 20 }}><span style={{ ...chip(on ? GREEN : "#39455c", "#fff", 44), boxShadow: "none" }}><Dot size={22} color={on ? "#7fe0a0" : "#8a8f9f"} />pengeras suara nyala</span></div>
    </AbsoluteFill>
  );
};
const Bayar: FC = ({ f }) => {
  if (!between(f, K.BAYAR33, K.BENER)) return null;
  return (
    <AbsoluteFill style={{ background: INK }}>
      <Phone f={f} at={K.BAYAR33} top={330} height={700} clock="07.05">
        <div style={{ padding: "22px 40px 6px", fontWeight: 700, fontSize: 44, color: "#5c6274" }}>Konfirmasi pembayaran</div>
        <div style={{ position: "relative", margin: "10px 34px 0", background: "#fff", borderRadius: 34, padding: "22px 30px 24px", boxShadow: "0 6px 0 rgba(0,0,0,0.08)" }}>
          <div style={{ fontWeight: 600, fontSize: 40, color: "#7c8194" }}>Bayar ke</div>
          <div style={{ fontWeight: 700, fontSize: 96, lineHeight: 1.1, color: "#1f8a4c" }}>KEDAI DINA</div>
          <Ring f={f} at={W("m33", "Kedai") - 2} />
        </div>
        <div style={{ margin: "18px 34px 0", background: "#fff", borderRadius: 34, padding: "16px 30px", display: "flex", justifyContent: "space-between", alignItems: "center", boxShadow: "0 6px 0 rgba(0,0,0,0.08)" }}>
          <span style={{ fontWeight: 600, fontSize: 40, color: "#7c8194" }}>Jumlah</span><span style={{ fontWeight: 700, fontSize: 64, color: "#23252f" }}>Rp10.000</span>
        </div>
      </Phone>
      <div style={{ position: "absolute", top: 170, left: 0, right: 0, textAlign: "center", transform: `scale(${popIn(f, K.BAYAR33 + 4)}) rotate(-2deg)` }}><span style={chip(YELLOW, "#3a2333", 58)}>namanya dibaca dulu. Keras-keras</span></div>
    </AbsoluteFill>
  );
};
const Notif: FC = ({ f }) => {
  if (!between(f, K.TING + 6, K.TEPAT)) return null;
  const k = ease(seg(f, K.TING + 6, K.TING + 15));
  return (
    <div style={{ position: "absolute", top: 190 - (1 - k) * 300, left: 50, right: 50, background: "rgba(255,255,255,0.97)", borderRadius: 34, padding: "20px 30px", fontFamily, boxShadow: "0 14px 0 rgba(0,0,0,0.25)" }}>
      <div style={{ fontWeight: 700, fontSize: 36, color: "#5c6274" }}>BankKu Bisnis · baru saja</div>
      <div style={{ fontWeight: 700, fontSize: 62, lineHeight: 1.12, color: "#23252f" }}>Uang masuk <span style={{ color: "#1f8a4c" }}>Rp10.000</span></div>
    </div>
  );
};
/** the price of a kedai, crossed out */
const Modal: FC = ({ f }) => {
  if (!between(f, K.REZA30 + 20, K.MINGGU)) return null;
  const at = K.REZA30 + 20;
  const cut = ease(seg(f, at + 14, at + 26));
  return (
    <div style={{ position: "absolute", top: 190, left: 0, right: 0, textAlign: "center", fontFamily }}>
      <div style={{ display: "inline-block", position: "relative", transform: `scale(${popIn(f, at)}) rotate(-2deg)` }}>
        <span style={chip("#fff", "#8a8f9f", 56)}>Modal kedai Rp10.000.000</span>
        <div style={{ position: "absolute", left: 16, top: "52%", height: 10, width: `${cut * 94}%`, background: RED, borderRadius: 5 }} />
      </div>
      <div style={{ marginTop: 22, transform: `scale(${popIn(f, at + 28)}) rotate(1.5deg)` }}><span style={chip(GREEN, "#fff", 48)}>sewa tempat: es kopi teh · mesin: pinjam</span></div>
    </div>
  );
};

// ---------- the clock ----------
const JAM: [number, number, string][] = [[K.ABIS, K.KAMAR, "19.40"], [K.KAMAR, K.SATU, "20.10"], [K.TERAS, K.PANGGIL, "20.55"], [K.MBAK, K.NGGAK, "20.56"], [K.PENIPUAN, K.HENING, "20.58"], [K.HENING, K.CHAT21, "20.59"], [K.KASIH, K.BLOKIR, "20.59"]];
const Jam: FC = ({ f }) => {
  const j = JAM.find(([a, b]) => f >= a && f < b);
  if (!j) return null;
  const late = j[2] >= "20.55";
  return (
    <div style={{ position: "absolute", top: 60, right: 44, fontFamily, transform: `scale(${popIn(f, j[0])})`, transformOrigin: "100% 0" }}>
      <span style={{ ...chip(late ? RED : DARK, "#fff", 66), borderRadius: 26 }}>{j[2]}</span>
      <div style={{ fontWeight: 700, fontSize: 30, color: "#fff", textAlign: "right", textShadow: "0 3px 0 rgba(0,0,0,0.5)", marginTop: 6 }}>batas: 21.00</div>
    </div>
  );
};

// ---------- Isti's live ----------
const LIVE_A = "COWOK INI NGELARANG GEBETANNYA KERJA?!";
const LIVE_B = "MAAF GUYS, LOKERNYA PALSU";
const Live: FC = ({ f }) => {
  const mode = between(f, K.JAHAT, K.ENDANG3) ? 1 : between(f, K.NGAKU, K.RALAT) ? 2 : 0;
  if (!mode) return null;
  const at = mode === 1 ? K.JAHAT : K.NGAKU;
  const viewers = Math.round((mode === 1 ? 64 : 1890) + (f - at) * (mode === 1 ? 1.8 : 7.4));
  const list = mode === 1 ? ["tega banget", "kok ngelarang sih", "posesif", "biarin dia maju bang"] : ["LAH PALSU", "untung belum transfer", "maaf ya bang apri", "yang nyebarin siapa wkwk"];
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
        <span style={{ ...chip(mode === 2 ? GREEN : RED, "#fff", mode === 2 ? 50 : 42), padding: "10px 24px" }}><Dot size={24} />{mode === 2 ? LIVE_B : LIVE_A}</span>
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
  { a: K.GAJI + 6, b: K.CUMA, text: "gaji Rp6.500.000", bg: YELLOW, size: 70, rot: -2 },
  { a: K.CUMA + 8, b: K.JAHAT, text: "\"jangan berangkat\"", bg: DARK, color: "#fff", size: 58 },
  { a: K.JAHAT + 40, b: K.ENDANG3, text: "tersangka: APRI", bg: YELLOW, size: 62, top: 500, rot: 2 },
  { a: K.ADIT4 + 26, b: K.MUKA, text: "NGGAK MAU DITINGGAL?!", bg: "#fff", size: 50, top: 520, left: 90, rot: -6 },
  { a: K.MUKA + 14, b: K.BUKAN, text: "yang itu, sih, bener", bg: YELLOW, size: 58, rot: -2 },
  { a: K.BUKAN + 6, b: K.GRUP, text: "tapi bukan itu alasannya", bg: DARK, color: "#fff", size: 54 },
  { a: K.SEJUTA + 2, b: K.PALING, text: "Rp1.500.000", bg: RED, color: "#fff", size: 84, rot: -2 },
  { a: K.CELENG + 8, b: K.NANYA, text: "Tabungan kedai: Rp3.050.000", bg: YELLOW, size: 54, top: 220, rot: -2 },
  { a: K.CELENG + 44, b: K.NANYA, text: "dari target Rp10.000.000", bg: DARK, color: "#fff", size: 46, top: 330 },
  { a: K.KERJA + 4, b: K.KATA, text: "kerja kok malah bayar?", bg: "#fff", size: 58, rot: -2 },
  { a: K.KATA + 10, b: K.PADAHAL, text: "\"seragam mah di mana-mana juga beli\"", bg: DARK, color: "#fff", size: 44 },
  { a: K.PADAHAL + 34, b: K.ABIS, text: "minggu lalu: ketipu undangan nikah", bg: RED, color: "#fff", size: 46, rot: 2 },
  { a: K.BESOK + 6, b: K.KAMAR, text: "besok pagi berangkat", bg: DARK, color: "#fff", size: 56 },
  { a: K.BUKA + 6, b: K.SATU, text: "buka lagi. Pelan-pelan", bg: YELLOW, size: 56, rot: -2 },
  { a: K.PENIPUAN + 4, b: K.HENING, text: "ITU PENIPUAN", bg: RED, color: "#fff", size: 84, rot: -2 },
  { a: K.RALAT + 34, b: K.MAAF, text: "NGGAK JADI KETIPU!", bg: "#fff", size: 54, top: 520, left: 110, rot: -6 },
  { a: K.SAMA + 34, b: K.SUKA, text: "nggak pengen ditinggal juga", bg: YELLOW, size: 52, rot: -2 },
  { a: K.SUKA + 20, b: K.NOLEH, text: "SUKA?!", bg: "#fff", size: 70, top: 520, left: 110, rot: -8 },
  { a: K.LUBER + 14, b: K.TERAS29, text: "ketahuan dari dulu", bg: YELLOW, size: 58, rot: 2 },
  { a: K.SEWA + 6, b: K.REZA30, text: "teras depan: nganggur", bg: YELLOW, size: 60, rot: -2 },
  { a: K.SEWA + 26, b: K.REZA30, text: "sewa: es kopi teh tiap pagi", bg: GREEN, color: "#fff", size: 50, top: 420, rot: 1.5 },
  { a: K.MINGGU + 6, b: K.KEDAI31, text: "SEMINGGU KEMUDIAN", bg: DARK, color: "#fff", size: 56, top: 190 },
  { a: K.PERTAMA + 20, b: K.SEPULUH, text: "pelanggan pertama", bg: YELLOW, size: 60, rot: -2 },
  { a: K.SEPULUH + 20, b: K.BAYAR33, text: "Rp10.000 · jangan nunggak", bg: "#fff", size: 54, rot: 2 },
  { a: K.TEPAT + 14, b: K.END, text: "tagihan pertama yang tepat waktu", bg: GREEN, color: "#fff", size: 48, rot: -2 },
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
  { at: 14, name: "DINA", sub: "calon pemilik kedai kopi", color: "#8a5a3c" },
  { at: K.APRI2 + 4, name: "APRI", sub: "yang bilang jangan", color: "#f08a3c" },
  { at: K.ENDANG3 + 4, name: "BU ENDANG", sub: "ibu kos", color: "#7a4fa3" },
  { at: K.ADIT4 + 4, name: "ADIT", sub: "mulut ember", color: "#e94b4b" },
  { at: K.ISTI23 + 4, name: "ISTI", sub: "yang nyebarin lowongannya", color: "#3f9750" },
  { at: K.REZA30 + 4, name: "REZA", sub: "sepupu Dina", color: "#5a86b8" },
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

const NAMES: Record<string, string> = { apri: "APRI", endang: "BU ENDANG", dina: "DINA", isti: "ISTI", adit: "ADIT", reza: "REZA", pegawai: "PEGAWAI KEDAI (telepon)" };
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
        <div style={{ fontWeight: 600, fontSize: 60, color: "#aab0c8" }}>Lowongan minta transfer?</div>
        <div style={{ fontWeight: 700, fontSize: 150, lineHeight: 1.06, color: YELLOW, marginTop: 10 }}>Itu<br />penipuan.</div>
      </div>
      <div style={{ position: "absolute", top: 930, left: 90, right: 90, background: GREEN, borderRadius: 40, padding: "22px 30px 26px", textAlign: "center", transform: `scale(${second})`, opacity: clamp01(second) }}>
        <div style={{ fontWeight: 700, fontSize: 52, lineHeight: 1.25, color: "#fff" }}>Cek ke nomor atau akun resmi<br />perusahaannya.</div>
      </div>
      {/* the last episode says so (user, 17 Des 2026) */}
      <div style={{ position: "absolute", top: 1290, left: 0, right: 0, textAlign: "center", opacity: fadeIn(f, K.END + 36, 10), transform: `scale(${interpolate(k, [36, 44, 48], [0.9, 1.04, 1], CL)})` }}>
        <div style={{ fontWeight: 600, fontSize: 44, color: "#aab0c8" }}>Kos Bu Endang</div>
        <div style={{ fontWeight: 700, fontSize: 92, lineHeight: 1.1, color: "#fff", letterSpacing: 2 }}>SEASON 1 SELESAI</div>
      </div>
    </AbsoluteFill>
  );
};

/** every 2D layer, in drawing order */
export const Overlays: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Hook f={f} />
    <Caps f={f} />
    <Kirim f={f} />
    <Modal f={f} />
    <Notif f={f} />
    <Live f={f} />
    <Grup f={f} />
    <ChatShots f={f} />
    <Batas f={f} />
    <Satu f={f} />
    <Dibayar f={f} />
    <Peta f={f} />
    <Panggil f={f} />
    <Bayar f={f} />
    <Jam f={f} />
    <Labels f={f} />
    <Subtitle f={f} />
    <EndCard f={f} />
  </>
);
void S;
