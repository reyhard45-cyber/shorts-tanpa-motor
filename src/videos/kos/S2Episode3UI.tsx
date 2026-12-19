// "Kos Bu Endang" Season 2 Ep 3 "Nenek di Belakang Isti": the 2D layers that belong to this episode only: her live
// (chrome, titles, comments), the replays, somebody's clip about her, the report, the receipt, the man's phone, the
// arrows and rings that point at things in the picture. The old woman herself is 3D (penampakan.ts), never drawn here.
// The live app, its notices, numbers, account names and the address on the plate are all made up.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { K, W, voice } from "./S2Episode3Time";
import { CL, Cap, Caps, DARK, GREEN, Hook, INK, Jam, Judul, LabelDef, Labels, Live, RED, Ring, Struk, Subtitle, TipCard, WARNA, YELLOW, between, chip, clamp01, fadeIn, fontFamily, popIn } from "./S2UI";

type FC = React.FC<{ f: number }>;
const rnd = (i: number, k: number) => ((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1 + 1) % 1;

// ---------- her live ----------
const Lives: FC = ({ f }) => {
  if (between(f, 0, K.LANGSUNG)) return <Live f={f} at={-40} title="" viewers={412} rate={0.5} comments={["malem kak isti", "KAK ITU SIAPA DI BELAKANG"]} />;
  if (between(f, K.KAMERA, K.NAIK3)) return <Live f={f} at={K.KAMERA} title="ADA NENEK DI BELAKANGKU?!" viewers={430} rate={1.2} size={44} comments={["ITU SIAPA", "di belakang kak!!", "dia senyum..."]} />;
  if (between(f, K.NAIK3, K.SEPAKAT)) return <Live f={f} at={K.NAIK3} title="ADA NENEK DI BELAKANGKU?!" viewers={640} rate={7.5} size={44} comments={["share ke grup", "SEREM BANGET", "neneknya diem aja", "kamarnya angker?"]} />;
  if (between(f, K.SEPAKAT, K.NIPU)) return <Live f={f} at={K.SEPAKAT} title="ADA NENEK DI BELAKANGKU?!" viewers={1290} rate={-3} size={44} comments={["SETTINGAN", "NENEK SEWAAN", "BALIKIN GIFT"]} />;
  if (between(f, K.TETEP, K.BERDIRI)) return <Live f={f} at={K.TETEP} title="TES: PAKAI HP LAIN" viewers={12} rate={0.1} size={44} green comments={["masih ada...", "kok dia nengok"]} />;
  if (between(f, K.MINGGU, K.NUNGGU)) return <Live f={f} at={K.MINGGU} title="NGOBROL MALAM MINGGU" viewers={4870} rate={2.2} size={48} comments={["neneknya mana", "nungguin jam 23.10", "settingan part 2"]} />;
  if (between(f, K.NUNJUK, K.NAIK20)) return <Live f={f} at={K.NUNJUK} title="NGOBROL MALAM MINGGU" viewers={5140} rate={6} size={48} comments={["ITU DIA", "DIA NUNJUK", "NUNJUK JENDELA KAK", "KAK JENDELA"]} />;
  if (between(f, K.TAHUNYA, K.GUYS)) return <Live f={f} at={K.TAHUNYA - 300} title="" viewers={388} rate={0.2} comments={["kak kosnya di mana", "share lokasi dong"]} />;
  if (between(f, K.GANTI23, K.RALAT)) return <Live f={f} at={K.GANTI23} title="YANG NGINTIP AKU KETANGKEP" viewers={5720} rate={4} size={42} green comments={["YA AMPUN", "untung ketahuan", "maaf ya kak isti", "neneknya mana?"]} />;
  if (between(f, K.PAPAN26, K.EKOR)) return <Live f={f} at={K.PAPAN26} title="NGOBROL MALAM (TIRAI DITUTUP)" viewers={2210} rate={1.5} size={40} green comments={["gift balik nih", "aman ya kak", "papannya ditutup, pinter"]} />;
  if (between(f, K.TAMU, K.BISIK)) return <Live f={f} at={K.TAMU} title="" viewers={2460} rate={0.8} comments={["malem kak isti", "...kak, itu di belakang"]} />;
  return null;
};
/** a replay of an old stream: marked, a little washed out; on the wet night streaked with rain at the window side */
const Ulang: FC = ({ f }) => {
  const m = between(f, K.SITU, K.RABU) ? 1 : between(f, K.RABU, K.DINA12) ? 2 : between(f, K.JENDELA12, K.LEWAT) ? 3 : between(f, K.ULANG27, K.EMAK) ? 4 : 0;
  if (!m) return null;
  const at = [0, K.SITU, K.RABU, K.JENDELA12, K.ULANG27][m];
  const hari = ["", "KAMIS", "RABU", "JUMAT", "JUMAT"][m];
  return (
    <AbsoluteFill style={{ fontFamily }}>
      <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0 4px, rgba(0,0,0,0) 4px 9px)" }} />
      <div style={{ position: "absolute", top: 60, left: 44, transform: `scale(${popIn(f, at)})`, transformOrigin: "0 0" }}>
        <span style={{ ...chip(DARK, "#fff", 46), borderRadius: 22 }}>TAYANGAN ULANG · {hari}</span>
      </div>
      <div style={{ position: "absolute", top: 60, right: 44 }}><span style={{ ...chip(DARK, m === 2 ? "#aab0c8" : "#7fd0ff", 46), borderRadius: 22 }}>23.10</span></div>
      {m === 2 && Array.from({ length: 22 }, (_, i) => <i key={i} style={{ position: "absolute", left: 6 + rnd(i, 7) * 260, top: ((rnd(i, 8) * 900 + f * 34) % 900) + 330, width: 4, height: 46, borderRadius: 2, background: "rgba(160,200,255,0.5)", transform: "rotate(8deg)" }} />)}
    </AbsoluteFill>
  );
};
/** an arrow drawn on the replay, from where she stands to where she looks */
const Panah: React.FC<{ f: number; at: number; from: [number, number]; to: [number, number] }> = ({ f, at, from, to }) => {
  const k = clamp01((f - at) / 14);
  if (k <= 0) return null;
  const x = from[0] + (to[0] - from[0]) * k, y = from[1] + (to[1] - from[1]) * k;
  const a = Math.atan2(to[1] - from[1], to[0] - from[0]);
  return (
    <svg width="1080" height="1920" style={{ position: "absolute", left: 0, top: 0 }}>
      <line x1={from[0]} y1={from[1]} x2={x} y2={y} stroke="#ffd85c" strokeWidth="14" strokeLinecap="round" strokeDasharray="4 26" />
      {k >= 1 && <polygon points={`${to[0] + Math.cos(a) * 34},${to[1] + Math.sin(a) * 34} ${to[0] + Math.cos(a + 2.5) * 34},${to[1] + Math.sin(a + 2.5) * 34} ${to[0] + Math.cos(a - 2.5) * 34},${to[1] + Math.sin(a - 2.5) * 34}`} fill="#ffd85c" />}
    </svg>
  );
};

// ---------- full-screen inserts ----------
const Klip: FC = ({ f }) => {
  if (!between(f, K.NIPU, K.ADIT4)) return null;
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <div style={{ position: "absolute", top: 380, left: 70, right: 70, background: "#1c2233", borderRadius: 40, overflow: "hidden", boxShadow: "0 30px 80px rgba(0,0,0,0.6)", transform: `scale(${interpolate(f, [K.NIPU, K.NIPU + 6, K.NIPU + 10], [1.3, 0.97, 1], CL)}) rotate(-2deg)` }}>
        <div style={{ height: 520, background: "linear-gradient(160deg, #2a2038, #120e1a)", position: "relative" }}>
          {/* the figure behind her: a pale block with a smile */}
          <div style={{ position: "absolute", left: 150, top: 70, width: 220, height: 190, borderRadius: 60, background: "#bdb4a8", opacity: 0.85 }} />
          <div style={{ position: "absolute", left: 150, top: 56, width: 220, height: 56, borderRadius: 30, background: "#e6e6ea", opacity: 0.85 }} />
          <div style={{ position: "absolute", left: 215, top: 196, width: 90, height: 34, borderRadius: "0 0 60px 60px", border: "8px solid #3a2a2a", borderTop: "none", opacity: 0.85 }} />
          <div style={{ position: "absolute", left: 420, top: 150, width: 280, height: 260, borderRadius: 80, background: "#8fc4a5" }} />
          <div style={{ position: "absolute", left: 465, top: 220, width: 190, height: 170, borderRadius: 50, background: "#e9b48a" }} />
          <div style={{ position: "absolute", left: 30, top: 30 }}><span style={chip(RED, "#fff", 44)}>TERBONGKAR</span></div>
        </div>
        <div style={{ padding: "26px 34px 34px" }}>
          <div style={{ fontWeight: 700, fontSize: 64, lineHeight: 1.12, color: "#fff" }}>STREAMER INI SEWA NENEK DEMI GIFT</div>
          <div style={{ fontWeight: 600, fontSize: 36, color: "#aab0c8", marginTop: 8 }}>ditonton 212 rb kali · 3 jam lalu</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
const Notis: React.FC<{ f: number; at: number; judul: string; isi: string; warna: string; top?: number }> = ({ f, at, judul, isi, warna, top = 190 }) => {
  const k = clamp01((f - at) / 9);
  return (
    <div style={{ position: "absolute", top: top - (1 - k * (2 - k)) * 320, left: 50, right: 50, background: "rgba(255,255,255,0.97)", borderRadius: 34, padding: "22px 30px 24px", fontFamily, boxShadow: "0 14px 0 rgba(0,0,0,0.25)", borderLeft: `18px solid ${warna}` }}>
      <div style={{ fontWeight: 700, fontSize: 36, color: "#5c6274" }}>{judul}</div>
      <div style={{ fontWeight: 700, fontSize: 58, lineHeight: 1.12, color: "#23252f" }}>{isi}</div>
    </div>
  );
};
const Lapor: FC = ({ f }) => {
  if (!between(f, K.LAPOR, K.UANGKOS)) return null;
  const u = clamp01((f - K.LAPOR - 30) / 50);
  const titik = [0, 0.03, 0.06, 0.05, 0.12, 0.3, 0.62, 0.86, 0.95, 1].map((y, i) => `${60 + i * 96},${120 + y * 380}`);
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <Notis f={f} at={K.LAPOR + 2} judul="Pusat Keamanan · baru saja" isi="Akun Anda dilaporkan 214 kali" warna={RED} />
      <Notis f={f} at={K.LAPOR + 20} judul="Fitur gift" isi="Ditangguhkan sementara" warna={RED} top={440} />
      <div style={{ position: "absolute", top: 720, left: 60, right: 60, height: 560, background: "#161b2c", borderRadius: 40, overflow: "hidden", opacity: fadeIn(f, K.LAPOR + 30) }}>
        <div style={{ position: "absolute", left: 40, top: 26, fontWeight: 700, fontSize: 44, color: "#aab0c8" }}>Pengikut</div>
        <svg width="960" height="560" style={{ position: "absolute", left: 0, top: 0 }}>
          <polyline points={titik.slice(0, 2 + Math.floor(u * 8)).join(" ")} fill="none" stroke={RED} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </AbsoluteFill>
  );
};
const Catatan: FC = ({ f }) => {
  if (!between(f, K.STRUK, K.SITU)) return null;
  return (
    <AbsoluteFill style={{ background: INK }}>
      <Struk f={f} at={K.STRUK} top={360} rows={[["Senin : 23.10", K.STRUK + 6], ["Selasa : 23.10", K.STRUK + 14], ["Rabu : —", K.STRUK + 22], ["Kamis : 23.10", K.STRUK + 30], ["Jumat : 23.10", K.STRUK + 38]]} />
      <Judul f={f} at={K.STRUK + 2} text="jam berapa dia muncul?" top={190} size={54} />
    </AbsoluteFill>
  );
};
/** what was on his phone: night after night of her, cut out of her own stream, and what he had learned from it */
const Galeri: FC = ({ f }) => {
  if (!between(f, K.HPNYA, K.TAHUNYA)) return null;
  const hafal = f >= K.HAFAL;
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <div style={{ position: "absolute", top: 150, left: 70, right: 70, bottom: 520, background: "#0f1220", borderRadius: 60, border: "14px solid #2a2f44", overflow: "hidden", transform: `scale(${interpolate(f, [K.HPNYA, K.HPNYA + 7, K.HPNYA + 11], [1.2, 0.98, 1], CL)})` }}>
        <div style={{ padding: "30px 36px 10px", fontWeight: 700, fontSize: 46, color: "#aab0c8" }}>Galeri · 61 video</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, padding: "10px 30px", opacity: hafal ? 0.3 : 1 }}>
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} style={{ position: "relative", width: 268, height: 220, borderRadius: 22, background: "linear-gradient(160deg, #3a2c48, #1b1626)", overflow: "hidden", transform: `scale(${popIn(f, K.HPNYA + 8 + i * 3)})` }}>
              <div style={{ position: "absolute", left: 84, top: 50, width: 110, height: 100, borderRadius: 32, background: "#8fc4a5" }} />
              <div style={{ position: "absolute", left: 102, top: 76, width: 74, height: 66, borderRadius: 20, background: "#e9b48a" }} />
              <div style={{ position: "absolute", left: 12, bottom: 10, fontWeight: 700, fontSize: 28, color: "#fff" }}>{["Sen", "Sel", "Kam", "Jum"][i % 4]} 23.{10 + (i % 3)}</div>
              <div style={{ position: "absolute", right: 12, top: 10, width: 22, height: 22, borderRadius: 11, background: RED }} />
            </div>
          ))}
        </div>
        {hafal && (
          <div style={{ position: "absolute", left: 60, right: 60, top: 330, background: "#fffdf2", borderRadius: 30, padding: "30px 40px", transform: `scale(${popIn(f, K.HAFAL)}) rotate(-2deg)`, boxShadow: "0 20px 0 rgba(0,0,0,0.35)" }}>
            <div style={{ fontWeight: 700, fontSize: 40, color: "#8a8272" }}>Catatan</div>
            {["23.10 tiap malam", "jendela kiri", "sendirian"].map((t, i) => (
              <div key={t} style={{ fontWeight: 700, fontSize: 72, lineHeight: 1.25, color: "#23252f", opacity: fadeIn(f, K.HAFAL + 8 + i * 16) }}>{t}</div>
            ))}
          </div>
        )}
      </div>
      <Judul f={f} at={K.HPNYA + 4} text={hafal ? "dia hafal semuanya" : "HP-nya: penuh rekaman Isti"} top={60} bg={RED} color="#fff" size={52} />
    </AbsoluteFill>
  );
};
const Aktif: FC = ({ f }) => {
  if (!between(f, K.DICABUT, K.PAPAN26)) return null;
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <Notis f={f} at={K.DICABUT + 2} judul="Pusat Keamanan · baru saja" isi="214 laporan dicabut" warna={GREEN} />
      <Notis f={f} at={K.DICABUT + 18} judul="Fitur gift" isi="Aktif kembali" warna={GREEN} top={440} />
      {Array.from({ length: 14 }, (_, i) => {
        const t = f - K.DICABUT - 26 - i * 4;
        if (t < 0) return null;
        return <div key={i} style={{ position: "absolute", left: 60 + rnd(i, 11) * 860, top: 640 + t * (9 + rnd(i, 12) * 6), width: 96, height: 96, borderRadius: 22, background: ["#ffd85c", "#ff8fb0", "#8fd0ff"][i % 3], border: "8px solid #fff", boxSizing: "border-box", transform: `rotate(${(rnd(i, 13) - 0.5) * 40}deg)` }}><div style={{ position: "absolute", left: 36, top: -8, width: 8, height: 96, background: "#fff" }} /></div>;
      })}
    </AbsoluteFill>
  );
};
/** rings and arrows that point at something in the 3D picture (positions fitted to the shot they sit on) */
const Tunjuk: FC = ({ f }) => (
  <>
    {between(f, K.JENDELA12 + 10, K.LEWAT) && <Panah f={f} at={K.JENDELA12 + 10} from={[330, 650]} to={[60, 610]} />}
    {between(f, K.TINGGI + 6, K.JAM17) && <Panah f={f} at={K.TINGGI + 6} from={[430, 1180]} to={[430, 800]} />}
    {between(f, K.TAHUNYA + 14, K.PAPAN) && (
      <div style={{ position: "absolute", left: 430, top: 205, width: 520, height: 250 }}><div style={{ position: "relative", width: "100%", height: "100%" }}><Ring f={f} at={K.TAHUNYA + 14} pad={6} /></div></div>
    )}
  </>
);

const CAPS: Cap[] = [
  { a: K.SELALU + 6, b: K.LANGSUNG, text: "selalu 23.10", bg: YELLOW, size: 62, top: 300, rot: -2 },
  { a: K.LANGSUNG + 16, b: K.KAMERA, text: "dilihat langsung: kosong", bg: DARK, color: "#fff", size: 56, top: 250 },
  { a: K.KAMERA + 6, b: K.SENYUM, text: "dari kamera: ada", bg: YELLOW, size: 58, top: 300, rot: 2 },
  { a: K.SENYUM + 4, b: K.NAIK3, text: "senyum terus", bg: DARK, color: "#fff", size: 60, top: 300, rot: -2 },
  { a: K.NAIK3 + 8, b: K.SEPAKAT, text: "penonton: naik 3x", bg: GREEN, color: "#fff", size: 58, top: 300, rot: -2 },
  { a: K.SEPAKAT + 30, b: K.NIPU, text: "malam ketiga: dituduh nipu", bg: RED, color: "#fff", size: 54, top: 300, rot: 2 },
  { a: K.ADIT4 + 26, b: K.SUMPAH, text: "NENEK-NENEK?!", bg: "#fff", size: 58, top: 520, left: 100, rot: -7 },
  { a: K.SUMPAH + 30, b: K.LAPOR, text: "\"nggak kenal nenek itu\"", bg: DARK, color: "#fff", size: 52, top: 380 },
  { a: K.UANGKOS + 6, b: K.BERHENTI, text: "uang kos Isti: dari gift", bg: YELLOW, size: 58, top: 250, rot: -2 },
  { a: W("s2c07", "Berhenti") + 4, b: K.KATA8, text: "LIVE: DILARANG", bg: RED, color: "#fff", size: 66, top: 250, rot: -2 },
  { a: K.KATA8 + 20, b: K.JADI, text: "kos nggak boleh dibilang angker", bg: DARK, color: "#fff", size: 46, top: 250 },
  { a: K.JADI + 8, b: K.DINA9, text: "live-nya berhenti", bg: RED, color: "#fff", size: 58, top: 300, rot: 2 },
  { a: K.DINA9 + 60, b: K.TONTON, text: "\"bantuin\"", bg: YELLOW, size: 62, rot: -2 },
  { a: K.TONTON + 10, b: K.STRUK, text: "tonton ulang semuanya", bg: DARK, color: "#fff", size: 54 },
  { a: K.SITU + 60, b: K.RABU, text: "berdirinya di situ-situ aja", bg: YELLOW, size: 50, top: 190, rot: -1 },
  { a: K.RABU + 8, b: K.HUJAN, text: "Rabu: dia nggak muncul", bg: "#fff", size: 54, top: 190, rot: -1 },
  { a: K.HUJAN + 4, b: K.DINA12, text: "Rabu itu hujan deras", bg: DARK, color: "#fff", size: 54, top: 300, rot: 1 },
  { a: K.JENDELA12 + 4, b: K.LEWAT, text: "dia ngeliatin jendela", bg: YELLOW, size: 56, top: 190, rot: -2 },
  { a: K.LEWAT + 8, b: K.LAP, text: "lewatin. Satu-satu dulu", bg: DARK, color: "#fff", size: 54 },
  { a: K.LAP + 16, b: K.GANTI14, text: "lensa: dilap", bg: "#fff", size: 56, top: 250, rot: -2 },
  { a: K.GANTI14 + 10, b: K.TETEP, text: "HP: diganti", bg: "#fff", size: 56, top: 250, rot: 2 },
  { a: K.TETEP + 6, b: K.KEKAMERA, text: "neneknya tetep ada", bg: RED, color: "#fff", size: 58, top: 300, rot: -2 },
  { a: K.ARAH + 10, b: K.JENDELA15, text: "ngadep ke arah yang sama", bg: DARK, color: "#fff", size: 50, top: 250 },
  { a: K.JENDELA15 + 4, b: K.LUAR16, text: "jendela", bg: YELLOW, size: 76, top: 300, rot: -2 },
  { a: K.BANGKU + 8, b: K.BUKAN, text: "bangku plastik", bg: "#fff", size: 58, top: 300, rot: -2 },
  { a: K.BUKAN + 6, b: K.TINGGI, text: "bukan punya kos", bg: RED, color: "#fff", size: 60, top: 300, rot: 2 },
  { a: K.TINGGI + 20, b: K.JAM17, text: "tingginya pas buat ngintip", bg: YELLOW, size: 50, top: 250, rot: -1 },
  { a: K.JAM17 + 20, b: K.ORANG, text: "bukan jamnya si nenek", bg: DARK, color: "#fff", size: 56, top: 300 },
  { a: K.ORANG + 20, b: K.MINGGU, text: "23.10 · ada orang di luar jendela", bg: RED, color: "#fff", size: 46, top: 300, rot: -1 },
  { a: K.NUNGGU + 10, b: K.NUNJUK, text: "nunggu di tempat gelap", bg: DARK, color: "#fff", size: 54, top: 250 },
  { a: K.NUNJUK + 40, b: K.NAIK20, text: "neneknya nunjuk jendela", bg: YELLOW, size: 54, top: 300, rot: -2 },
  { a: K.NAIK20 + 60, b: K.TEMPEL, text: "ada yang naik ke bangku", bg: RED, color: "#fff", size: 54, top: 250, rot: 1 },
  { a: K.TEMPEL + 20, b: K.KAMU, text: "HP di celah tirai", bg: "#fff", size: 58, top: 250, rot: -2 },
  { a: K.PAPAN + 10, b: K.GUYS, text: "papan nama kos: kelihatan", bg: RED, color: "#fff", size: 50, top: 300, rot: -1 },
  { a: K.RALAT + 30, b: K.LANJUT, text: "TUKANG NGINTIP?!", bg: "#fff", size: 58, top: 520, left: 100, rot: -8 },
  { a: W("s2c25", "Lanjut") + 4, b: K.TIRAI, text: "LIVE: BOLEH LAGI", bg: GREEN, color: "#fff", size: 62, top: 250, rot: -2 },
  { a: K.TIRAI + 20, b: K.PAKRT, text: "tirainya ditutup", bg: YELLOW, size: 60, top: 300, rot: 2 },
  { a: K.PAKRT + 10, b: K.DICABUT, text: "dibawa ke Pak RT", bg: DARK, color: "#fff", size: 58, top: 250 },
  { a: K.PAPAN26 + 30, b: K.EKOR, text: "papan nama: ditutup kain", bg: "#fff", size: 50, top: 300, rot: -1 },
  { a: K.ULANG27 + 20, b: K.EMAK, text: "terus nenek ini siapa?", bg: DARK, color: "#fff", size: 56, top: 190 },
  { a: K.GESER + 20, b: K.BISIK, text: "disisain tempat", bg: DARK, color: "#fff", size: 54, top: 300 },
];
const LABELS: LabelDef[] = [
  { at: 24, name: "ISTI", sub: "anak kos, hidup dari live", color: WARNA.isti },
  { at: K.ADIT4 + 4, name: "ADIT", sub: "mulut ember", color: WARNA.adit },
  { at: K.BERHENTI + 4, name: "BU ENDANG", sub: "ibu kos", color: WARNA.endang },
  { at: K.DINA9 + 4, name: "DINA", sub: "pemilik kedai", color: WARNA.dina },
  { at: K.TONTON + 4, name: "APRI", sub: "kamarnya di sebelah", color: WARNA.apri },
];
const JAM: [number, number, string][] = [[K.SELALU, K.LANGSUNG, "23.10"], [K.JAM17, K.MINGGU, "23.10"], [K.NUNJUK, K.KAMU, "23.10"]];

/** every 2D layer, in drawing order */
export const Overlays: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Ulang f={f} />
    <Lives f={f} />
    <Tunjuk f={f} />
    <Hook f={f} until={K.SELALU} a="LIVE JAM 11 MALAM" b="ADA NENEK BERDIRI DI BELAKANGNYA" sizeA={80} sizeB={48} />
    <Caps f={f} caps={CAPS} />
    {between(f, K.SUMPAH + 6, K.LAPOR) && <Notis f={f} at={K.SUMPAH + 6} judul="Pusat Keamanan · baru saja" isi="Akun Anda dilaporkan 214 kali" warna={RED} />}
    <Klip f={f} />
    <Lapor f={f} />
    <Catatan f={f} />
    <Galeri f={f} />
    <Aktif f={f} />
    <Jam f={f} jam={JAM} />
    <Labels f={f} labels={LABELS} />
    <Subtitle f={f} lines={voice.lines} end={K.END} />
    <TipCard f={f} at={K.END} tanya="Live dari kamar?" besar={<>Tutup<br />tirainya.</>} sizeBesar={140} sizeKotak={44}
      kotak={<>Jangan sampai alamat dan<br />jam rutinmu kelihatan di kamera.</>} />
  </>
);
