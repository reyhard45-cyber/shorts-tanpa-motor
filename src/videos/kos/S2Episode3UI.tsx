// "Kos Bu Endang" Season 2 Ep 3 "Arwah di Live Isti": the 2D layers that belong to this episode only. The orbs are
// drawn here, over the picture, because that is where they really are: specks next to the lens, not things in the
// room. Also: the clip about her, the report, her old titles, the receipt, the dust diagram, the replay marker.
// The live app, its notices, numbers and account names are all made up. Shared pieces come from S2UI.tsx.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { K, W, voice } from "./S2Episode3Time";
import { CL, Cap, Caps, DARK, GREEN, Hook, INK, Jam, Judul, LabelDef, Labels, Live, RED, Ring, Struk, Subtitle, TipCard, WARNA, YELLOW, between, chip, clamp01, fadeIn, fontFamily, popIn } from "./S2UI";

type FC = React.FC<{ f: number }>;
const rnd = (i: number, k: number) => ((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1 + 1) % 1;

// ---------- the orbs ----------
/** `n` soft discs drifting left to right. banjir: they pour in from the left edge one after another instead of
 *  already being there. pelan: slow-motion replay. */
const Orbs: React.FC<{ f: number; at: number; n: number; speed?: number; banjir?: boolean; redup?: number }> = ({ f, at, n, speed = 1, banjir, redup = 1 }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    {Array.from({ length: n }, (_, i) => {
      const size = 70 + rnd(i, 1) * 130;
      const v = (2.2 + rnd(i, 2) * 2.6) * speed;
      const t = f - at - (banjir ? rnd(i, 3) * 46 : 0);
      if (t < 0) return null;
      const x = banjir ? -160 + t * v * 2.4 : ((rnd(i, 4) * 1300 + t * v) % 1300) - 110;
      if (x > 1180) return null;
      const y = 380 + rnd(i, 5) * 900 + Math.sin(f * 0.035 + i) * 26;
      return <i key={i} style={{ position: "absolute", left: x, top: y, width: size, height: size, borderRadius: "50%", opacity: (0.72 + rnd(i, 6) * 0.26) * redup, background: ORB, boxShadow: "inset 0 0 0 5px rgba(255,255,255,0.5), 0 0 26px rgba(255,255,255,0.35)" }} />;
    })}
  </AbsoluteFill>
);
const ORB = "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.72) 34%, rgba(255,255,255,0.4) 58%, rgba(255,255,255,0) 71%)";
/** the first ones the viewer sees: placed, not random, so frame 0 is sure to have them */
const OrbAwal: FC = ({ f }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    {([[90, 620, 190, 1.0], [700, 500, 150, 0.7], [560, 1120, 230, 1.3], [-260, 900, 170, 1.1]] as [number, number, number, number][]).map(([x, y, s, v], i) => (
      <i key={i} style={{ position: "absolute", left: x + f * v, top: y + Math.sin(f * 0.035 + i * 2) * 24, width: s, height: s, borderRadius: "50%", opacity: 0.9, background: ORB, boxShadow: "inset 0 0 0 5px rgba(255,255,255,0.5), 0 0 26px rgba(255,255,255,0.35)" }} />
    ))}
  </AbsoluteFill>
);
const SemuaOrb: FC = ({ f }) => (
  <>
    {between(f, 0, K.LANGSUNG) && <OrbAwal f={f} />}
    {between(f, K.KAMERA, K.NIPU) && <Orbs f={f + 200} at={0} n={4} speed={0.9} />}
    {between(f, K.MALAMLAIN, K.NEMPEL) && <Orbs f={f + 500} at={0} n={5} speed={0.45} />}
    {between(f, K.PENUH, K.DEBU) && <Orbs f={f} at={K.PENUH} n={38} speed={1.1} banjir />}
    {between(f, K.SATURT, K.GUYS) && <Orbs f={f} at={K.SATURT + 6} n={54} speed={1.0} banjir />}
    {between(f, K.GANTI21, K.RALAT) && <Orbs f={f + 900} at={0} n={9} speed={0.6} redup={0.7} />}
  </>
);

// ---------- her live ----------
const Lives: FC = ({ f }) => {
  if (between(f, 0, K.LANGSUNG)) return <Live f={f} at={-40} title="" viewers={412} rate={0.5} comments={["malem kak isti", "KAK ITU APA DI BELAKANG"]} />;
  if (between(f, K.KAMERA, K.NAIK3)) return <Live f={f} at={K.KAMERA} title="ADA YANG MELAYANG?!" viewers={430} rate={1.2} comments={["ITU APAAN", "di belakang kak!!", "serem woy"]} />;
  if (between(f, K.NAIK3, K.SEPAKAT)) return <Live f={f} at={K.NAIK3} title="ADA YANG MELAYANG?!" viewers={640} rate={7.5} comments={["share ke grup", "SEREM BANGET", "gift dulu ah", "rumahnya angker?"]} />;
  if (between(f, K.SEPAKAT, K.NIPU)) return <Live f={f} at={K.SEPAKAT} title="ADA YANG MELAYANG?!" viewers={1290} rate={-3} comments={["SETTINGAN", "EFEK MURAHAN", "BALIKIN GIFT"]} />;
  if (between(f, K.BEDAK, K.DEBU)) return <Live f={f} at={K.BEDAK} title="TES: TEPUK TANGAN BERBEDAK" viewers={96} rate={0.4} size={44} green comments={["ini ngapain", "LAH BOLANYA"]} />;
  if (between(f, K.KLARIF, K.MASAPRI)) return <Live f={f} at={K.KLARIF} title="KLARIFIKASI" viewers={4870} rate={2.2} size={64} comments={["halah", "ngaku aja", "BALIKIN GIFT", "unfollow"]} />;
  if (between(f, K.SATURT, K.GUYS)) return <Live f={f} at={K.SATURT} title="KLARIFIKASI" viewers={5140} rate={5} size={64} comments={["LAH", "ARWAHNYA SATU RT", "ITU DEBU WOY", "CUCI BANTALNYA MAS"]} />;
  if (between(f, K.GANTI21, K.RALAT)) return <Live f={f} at={K.GANTI21} title="ARWAHNYA DEBU BANTAL MAS APRI" viewers={5720} rate={4} size={40} green comments={["wkwkwk", "maaf ya kak isti", "gift balik nih"]} />;
  return null;
};
/** a replay of an old stream: marked, a little washed out, and on the wet night streaked with rain at the window side */
const Ulang: FC = ({ f }) => {
  const m = between(f, K.HUJAN, K.MALAMLAIN) ? 1 : between(f, K.MALAMLAIN, K.NEMPEL) ? 2 : between(f, K.PUNDAK, K.EMAK) ? 3 : 0;
  if (!m) return null;
  const at = [0, K.HUJAN, K.MALAMLAIN, K.PUNDAK][m];
  return (
    <AbsoluteFill style={{ fontFamily }}>
      <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0 4px, rgba(0,0,0,0) 4px 9px)" }} />
      <div style={{ position: "absolute", top: 60, left: 44, transform: `scale(${popIn(f, at)})`, transformOrigin: "0 0" }}>
        <span style={{ ...chip(DARK, "#fff", 46), borderRadius: 22 }}>TAYANGAN ULANG · {m === 2 ? "KAMIS" : "RABU"}</span>
      </div>
      <div style={{ position: "absolute", top: 60, right: 44 }}><span style={{ ...chip(DARK, "#aab0c8", 46), borderRadius: 22 }}>{m === 2 ? "0,25x" : "23.10"}</span></div>
      {m !== 2 && Array.from({ length: 16 }, (_, i) => <i key={i} style={{ position: "absolute", left: 6 + rnd(i, 7) * 150, top: ((rnd(i, 8) * 900 + f * 34) % 900) + 330, width: 4, height: 46, borderRadius: 2, background: "rgba(160,200,255,0.5)", transform: "rotate(8deg)" }} />)}
    </AbsoluteFill>
  );
};

// ---------- full-screen inserts ----------
const Klip: FC = ({ f }) => {
  if (!between(f, K.NIPU, K.ADIT4)) return null;
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <div style={{ position: "absolute", top: 380, left: 70, right: 70, background: "#1c2233", borderRadius: 40, overflow: "hidden", boxShadow: "0 30px 80px rgba(0,0,0,0.6)", transform: `scale(${interpolate(f, [K.NIPU, K.NIPU + 6, K.NIPU + 10], [1.3, 0.97, 1], CL)}) rotate(-2deg)` }}>
        <div style={{ height: 520, background: "linear-gradient(160deg, #3a2c48, #1b1626)", position: "relative" }}>
          <div style={{ position: "absolute", left: 330, top: 120, width: 280, height: 260, borderRadius: 80, background: "#8fc4a5" }} />
          <div style={{ position: "absolute", left: 375, top: 190, width: 190, height: 170, borderRadius: 50, background: "#e9b48a" }} />
          {[[150, 90, 110], [700, 210, 150], [220, 330, 90]].map(([x, y, s]) => <i key={x} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,255,255,0.85), rgba(255,255,255,0.2) 60%, rgba(255,255,255,0) 72%)" }} />)}
          <div style={{ position: "absolute", left: 30, top: 30 }}><span style={chip(RED, "#fff", 44)}>TERBONGKAR</span></div>
        </div>
        <div style={{ padding: "26px 34px 34px" }}>
          <div style={{ fontWeight: 700, fontSize: 64, lineHeight: 1.12, color: "#fff" }}>STREAMER INI JUAL HANTU DEMI GIFT</div>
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
const JUDUL_LAMA = ["COWOK GLOWING NGUSIR ANAK KOS?!", "KEDAI KOPI BERHANTU?!", "KAMAR COWOK INI ADA WAJAHNYA"];
const Judul2: FC = ({ f }) => {
  if (!between(f, K.BIASANYA, K.SEWA)) return null;
  const baru = f >= K.SEKARANG;
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <Judul f={f} at={K.BIASANYA + 2} text={baru ? "sekarang: judul soal Isti" : "biasanya: judul buatan Isti"} bg={baru ? RED : YELLOW} color={baru ? "#fff" : "#3a2333"} size={54} />
      <div style={{ position: "absolute", top: 400, left: 60, right: 60, opacity: baru ? 0.22 : 1 }}>
        {JUDUL_LAMA.map((t, i) => (
          <div key={t} style={{ marginBottom: 30, transform: `scale(${popIn(f, K.BIASANYA + 8 + i * 14)}) rotate(${[-2, 1.5, -1][i]}deg)` }}>
            <span style={{ ...chip(RED, "#fff", 44), whiteSpace: "normal", padding: "12px 26px" }}>{t}</span>
            <div style={{ fontWeight: 600, fontSize: 34, color: "#aab0c8", marginTop: 6, marginLeft: 20 }}>live oleh ISTI</div>
          </div>
        ))}
      </div>
      {baru && (
        <div style={{ position: "absolute", top: 640, left: 50, right: 50, textAlign: "center", transform: `scale(${interpolate(f, [K.SEKARANG + 2, K.SEKARANG + 8, K.SEKARANG + 12], [1.5, 0.96, 1], CL)}) rotate(-3deg)` }}>
          <span style={{ ...chip("#fff", "#23252f", 60), whiteSpace: "normal", padding: "22px 30px", lineHeight: 1.12, border: `12px solid ${RED}` }}>STREAMER INI JUAL HANTU DEMI GIFT</span>
        </div>
      )}
    </AbsoluteFill>
  );
};
const Catatan: FC = ({ f }) => {
  if (!between(f, K.STRUK, K.HUJAN)) return null;
  const rab = f >= K.RABU;
  return (
    <AbsoluteFill style={{ background: INK }}>
      <Struk f={f} at={K.STRUK} top={360} rows={[["Senin : 23.10", K.STRUK + 10], ["Selasa : 23.12", K.STRUK + 22], ["Rabu : sepi", K.STRUK + 34], ["Kamis : 23.09", K.STRUK + 46], ["Jumat : 23.11", K.STRUK + 58]]} />
      <Judul f={f} at={K.STRUK + 4} text="jam berapa bolanya dateng?" top={190} size={54} />
      {rab && <div style={{ position: "absolute", left: 200, top: 628, width: 560, height: 108, transform: "rotate(-3deg)" }}><div style={{ position: "relative", width: "100%", height: "100%" }}><Ring f={f} at={K.RABU + 2} pad={4} /></div></div>}
      <Judul f={f} at={K.RABU + 6} text="cuma Rabu yang sepi" top={1210} bg={RED} color="#fff" size={62} rot={2} />
    </AbsoluteFill>
  );
};
/** why a speck becomes an orb: it is right by the lens, far out of focus, and the light sits round the lens */
const Debu: FC = ({ f }) => {
  if (!between(f, K.DEBU, K.RING)) return null;
  const a2 = W("s2c15", "kalau") - 3, a3 = W("s2c15", "jadinya") - 3;
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <Judul f={f} at={K.DEBU + 2} text="kenapa jadi bola putih?" size={58} />
      {/* the phone, seen from the side, inside its ring light */}
      <div style={{ position: "absolute", left: 120, top: 520, width: 60, height: 420, borderRadius: 30, background: "#fff6d8", boxShadow: f >= a2 ? "0 0 70px 20px rgba(255,246,216,0.75)" : "none" }} />
      <div style={{ position: "absolute", left: 96, top: 640, width: 108, height: 180, borderRadius: 22, background: "#2b2b33" }} />
      <div style={{ position: "absolute", left: 190, top: 706, width: 46, height: 46, borderRadius: 23, background: "#4fb8ff", border: "6px solid #fff" }} />
      <div style={{ position: "absolute", left: 70, top: 960, fontWeight: 700, fontSize: 38, color: "#aab0c8" }}>ring light + lensa</div>
      {/* dust, a hand's width from the lens */}
      {[[300, 640, 20], [350, 730, 26], [318, 800, 16]].map(([x, y, s], i) => <i key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: "50%", background: "#f4efe2", boxShadow: f >= a2 ? "0 0 26px 10px rgba(255,255,255,0.8)" : "none", transform: `scale(${popIn(f, K.DEBU + 20 + i * 6)})` }} />)}
      <div style={{ position: "absolute", left: 260, top: 860, transform: `scale(${popIn(f, K.DEBU + 30)})`, transformOrigin: "0 50%" }}><span style={chip("#fff", "#3a2333", 40)}>debu, deket banget</span></div>
      {/* Isti, far off and in focus */}
      <div style={{ position: "absolute", left: 800, top: 600, width: 190, height: 180, borderRadius: 54, background: "#8fc4a5" }} />
      <div style={{ position: "absolute", left: 830, top: 650, width: 130, height: 116, borderRadius: 36, background: "#e9b48a" }} />
      <div style={{ position: "absolute", left: 820, top: 800, fontWeight: 700, fontSize: 38, color: "#aab0c8" }}>Isti, fokus</div>
      <div style={{ position: "absolute", left: 250, top: 726, width: 540, height: 0, borderTop: "6px dashed rgba(170,176,200,0.5)" }} />
      {/* what the screen shows */}
      <div style={{ position: "absolute", left: 250, top: 1060, width: 580, height: 330, borderRadius: 40, background: "#1b1626", border: "10px solid #262a3a", overflow: "hidden", transform: `scale(${popIn(f, a3)})` }}>
        <div style={{ position: "absolute", left: 220, top: 70, width: 150, height: 150, borderRadius: 44, background: "#8fc4a5" }} />
        {[[40, 40, 150], [380, 130, 180], [120, 170, 110]].map(([x, y, s]) => <i key={x} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,255,255,0.85), rgba(255,255,255,0.3) 58%, rgba(255,255,255,0) 72%)" }} />)}
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 14, textAlign: "center", fontWeight: 700, fontSize: 40, color: "#fff" }}>di layar: bola putih buram</div>
      </div>
    </AbsoluteFill>
  );
};
/** five thousand people, all typing at once */
const MARAH = ["HALAH", "SETTINGAN", "ngaku aja kak", "BALIKIN GIFT", "udah ketahuan", "unfollow", "malu-maluin", "NIPU", "lapor lagi ah"];
const Marah: FC = ({ f }) => {
  if (!between(f, K.MARAH, K.LIAT)) return null;
  return (
    <AbsoluteFill style={{ fontFamily }}>
      {MARAH.map((t, i) => {
        const at = K.MARAH + 4 + i * 9;
        if (f < at) return null;
        return <div key={t} style={{ position: "absolute", left: 40 + rnd(i, 9) * 520, top: 420 + i * 92, transform: `scale(${popIn(f, at)}) rotate(${(rnd(i, 10) - 0.5) * 10}deg)` }}><span style={chip(i % 3 === 0 ? RED : "rgba(13,15,24,0.82)", "#fff", 46)}>{t}</span></div>;
      })}
    </AbsoluteFill>
  );
};
const Aktif: FC = ({ f }) => {
  if (!between(f, K.DICABUT, K.SARUNG)) return null;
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

const CAPS: Cap[] = [
  { a: K.JAM11 + 6, b: K.LANGSUNG, text: "selalu sekitar jam 11", bg: YELLOW, size: 58, top: 300, rot: -2 },
  { a: K.LANGSUNG + 16, b: K.KAMERA, text: "dilihat langsung: kosong", bg: DARK, color: "#fff", size: 56, top: 250 },
  { a: K.KAMERA + 6, b: K.NAIK3, text: "dari kamera: ada", bg: YELLOW, size: 58, top: 300, rot: 2 },
  { a: K.NAIK3 + 8, b: K.SEPAKAT, text: "penonton: naik 3x", bg: GREEN, color: "#fff", size: 58, top: 300, rot: -2 },
  { a: K.SEPAKAT + 30, b: K.NIPU, text: "malam ketiga: dituduh nipu", bg: RED, color: "#fff", size: 54, top: 300, rot: 2 },
  { a: K.ADIT4 + 26, b: K.SUMPAH, text: "HANTU PALSU?!", bg: "#fff", size: 58, top: 520, left: 100, rot: -7 },
  { a: K.SUMPAH + 30, b: K.LAPOR, text: "\"nggak pake efek apa-apa\"", bg: DARK, color: "#fff", size: 50, top: 380 },
  { a: K.UANGKOS + 6, b: K.JUJUR, text: "uang kos Isti: dari gift", bg: YELLOW, size: 58, top: 250, rot: -2 },
  { a: K.JUJUR + 30, b: K.BIASANYA, text: "agak menikmati", bg: YELLOW, size: 62, rot: 2 },
  { a: K.SEWA + 16, b: K.DINA9, text: "kemarin hantu bikin kedai rame", bg: DARK, color: "#fff", size: 46, top: 250 },
  { a: K.SEWA + 50, b: K.DINA9, text: "sekarang giliran kosnya", bg: YELLOW, size: 54, top: 360, rot: -2 },
  { a: K.DINA9 + 20, b: K.TONTON, text: "sewa Apri ikut naik", bg: RED, color: "#fff", size: 60, rot: -2 },
  { a: K.TONTON + 10, b: K.STRUK, text: "tonton ulang semuanya", bg: DARK, color: "#fff", size: 54 },
  { a: K.HUJAN + 10, b: K.MALAMLAIN, text: "hujan · jendela ditutup · bolanya nggak ada", bg: YELLOW, size: 40, top: 190, rot: -1 },
  { a: K.MALAMLAIN + 20, b: K.DINA12, text: "malam lain: dateng dari arah jendela", bg: YELLOW, size: 44, top: 190, rot: -1 },
  { a: K.MALAMLAIN + 80, b: K.DINA12, text: "hanyut, kayak kebawa angin", bg: DARK, color: "#fff", size: 48, top: 300, rot: 1 },
  { a: K.DINA12 + 16, b: K.NEMPEL, text: "yang ini nggak ikut hanyut", bg: "#fff", size: 52, top: 190, rot: -2 },
  { a: K.NEMPEL + 6, b: K.LEWAT, text: "nempel terus di pundak Isti", bg: YELLOW, size: 54, rot: 2 },
  { a: K.LEWAT + 8, b: K.BEDAK, text: "lewatin. Satu-satu dulu", bg: DARK, color: "#fff", size: 54 },
  { a: K.PENUH + 10, b: K.DEBU, text: "layarnya penuh arwah", bg: YELLOW, size: 62, top: 300, rot: -2 },
  { a: K.RING + 6, b: K.SIAPA, text: "ring light: baru seminggu", bg: YELLOW, size: 56, top: 250, rot: -2 },
  { a: K.SIAPA + 8, b: K.JENDELA, text: "tinggal cari: debu siapa?", bg: RED, color: "#fff", size: 58, rot: 2 },
  { a: K.JENDELA + 8, b: K.NEPUK, text: "jendela Isti", bg: "#fff", size: 46, top: 560, left: 90 },
  { a: K.JENDELA + 40, b: K.NEPUK, text: "jendelaku", bg: YELLOW, size: 46, top: 560, left: 640 },
  { a: K.SEBELUM + 4, b: K.KLARIF, text: "23.10 · jam nepuk bantal sebelum tidur", bg: RED, color: "#fff", size: 44, top: 300, rot: -1 },
  { a: K.KLARIF + 30, b: K.MARAH, text: "yang nonton: 5.000", bg: YELLOW, size: 60, top: 300, rot: -2 },
  { a: K.MASAPRI + 4, b: K.TEPUK, text: "MAS APRI, SEKARANG!", bg: RED, color: "#fff", size: 64, top: 250, rot: -2 },
  { a: K.TEPUK + 8, b: K.SATURT, text: "jendela Isti", bg: "#fff", size: 46, top: 560, left: 90 },
  { a: K.TEPUK + 8, b: K.SATURT, text: "jendelaku", bg: YELLOW, size: 46, top: 560, left: 640 },
  { a: W("s2c19", "Sekali") + 6, b: K.SATURT, text: "sekali", bg: RED, color: "#fff", size: 76, top: 300, rot: -2 },
  { a: K.RALAT + 30, b: K.CUCI, text: "BANTAL?!", bg: "#fff", size: 62, top: 520, left: 110, rot: -8 },
  { a: K.PERTAMA + 60, b: K.DICABUT, text: "belum pernah kena air", bg: YELLOW, size: 58, rot: -2 },
  { a: K.SARUNG + 26, b: K.MASBANTAL, text: "sarung bantal baru", bg: GREEN, color: "#fff", size: 58, rot: -2 },
  { a: K.MASBANTAL + 2, b: K.SEWA26, text: "julukan baru: MAS BANTAL", bg: YELLOW, size: 56, rot: 2 },
  { a: K.SEWA26 + 22, b: K.ANGKER, text: "sewa nggak jadi naik", bg: GREEN, color: "#fff", size: 58, top: 250, rot: -2 },
  { a: K.ANGKER + 4, b: K.BANTALKU, text: "kosnya nggak angker", bg: DARK, color: "#fff", size: 56, top: 190 },
  { a: K.BANTALKU + 8, b: K.EKOR, text: "yang angker: bantalku", bg: YELLOW, size: 62, top: 250, rot: -2 },
  { a: K.PUNDAK + 14, b: K.EMAK, text: "jendela ditutup. Yang ini tetep ada", bg: "#fff", size: 46, top: 190, rot: -1 },
  { a: K.GESER + 26, b: K.BISIK, text: "disisain tempat", bg: DARK, color: "#fff", size: 54, top: 300 },
];
const LABELS: LabelDef[] = [
  { at: 24, name: "ISTI", sub: "anak kos, hidup dari live", color: WARNA.isti },
  { at: K.ADIT4 + 4, name: "ADIT", sub: "mulut ember", color: WARNA.adit },
  { at: K.JUJUR + 4, name: "APRI", sub: "kamarnya di sebelah", color: WARNA.apri },
  { at: K.SEWA + 4, name: "BU ENDANG", sub: "ibu kos", color: WARNA.endang },
  { at: K.DINA9 + 30, name: "DINA", sub: "pemilik kedai", color: WARNA.dina },
];
const JAM: [number, number, string][] = [[K.JAM11, K.LANGSUNG, "23.10"], [K.NEPUK, K.KLARIF, "23.10"], [K.TEPUK, K.SATURT, "23.10"]];

/** every 2D layer, in drawing order */
export const Overlays: React.FC<{ f: number }> = ({ f }) => (
  <>
    <SemuaOrb f={f} />
    <Ulang f={f} />
    <Lives f={f} />
    <Hook f={f} until={K.JAM11} a="LIVE JAM 11 MALAM" b="ADA YANG MELAYANG DI BELAKANGNYA" sizeA={80} sizeB={50} />
    <Marah f={f} />
    <Caps f={f} caps={CAPS} />
    {between(f, K.SUMPAH + 6, K.LAPOR) && <Notis f={f} at={K.SUMPAH + 6} judul="Pusat Keamanan · baru saja" isi="Akun Anda dilaporkan 214 kali" warna={RED} />}
    <Klip f={f} />
    <Lapor f={f} />
    <Judul2 f={f} />
    <Catatan f={f} />
    <Debu f={f} />
    <Aktif f={f} />
    <Jam f={f} jam={JAM} />
    <Labels f={f} labels={LABELS} />
    <Subtitle f={f} lines={voice.lines} end={K.END} />
    <TipCard f={f} at={K.END} tanya="Bola putih di foto malam?" besar={<>Itu<br />debu.</>} sizeBesar={170} sizeKotak={46}
      kotak={<>Debu dekat lensa yang kena lampu.<br />Lap lensanya, dan cuci bantalmu.</>} />
  </>
);
