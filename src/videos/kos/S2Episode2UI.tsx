// "Kos Bu Endang" Season 2 Ep 2 "Wajah di Tembok": the 2D layers that belong to this episode only (three photos, what
// the plastic test tells you, the receipt, where the water goes). Shared pieces come from S2UI.tsx.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { K, W, voice } from "./S2Episode2Time";
import { BLUE, CL, Cap, Caps, DARK, GREEN, Hook, INK, Jam, Judul, LabelDef, Labels, Live, RED, Struk, Subtitle, TipCard, WARNA, YELLOW, between, chip, clamp01, fadeIn, fontFamily, popIn } from "./S2UI";

type FC = React.FC<{ f: number }>;
const TEMBOK = "#e9dcc8", BATA = "#b9785a";

/** the stain, drawn flat: `a` is how dark it has become */
const Wajah: React.FC<{ size: number; a: number; tetes?: boolean }> = ({ size, a, tetes }) => (
  <div style={{ position: "relative", width: size, height: size * 1.15, background: TEMBOK, borderRadius: 14, overflow: "hidden" }}>
    <div style={{ position: "absolute", left: "8%", top: "6%", width: "84%", height: "88%", borderRadius: "50%", background: `rgba(110,98,82,${a * 0.35})`, filter: `blur(${size * 0.06}px)` }} />
    {[0.22, 0.6].map((x) => <div key={x} style={{ position: "absolute", left: `${x * 100}%`, top: "30%", width: "18%", height: "13%", borderRadius: "50%", background: `rgba(84,72,60,${a})`, filter: `blur(${size * 0.02}px)` }} />)}
    <div style={{ position: "absolute", left: "28%", top: "64%", width: "44%", height: "16%", borderTop: `${size * 0.05}px solid rgba(84,72,60,${a})`, borderRadius: "50% 50% 0 0", filter: `blur(${size * 0.015}px)` }} />
    {tetes && <div style={{ position: "absolute", left: "30%", top: "42%", width: size * 0.03, height: "22%", borderRadius: 6, background: "rgba(120,180,230,0.9)" }} />}
  </div>
);
const Foto3: FC = ({ f }) => {
  if (!between(f, K.SENIN, K.ADIT3)) return null;
  const hari: [string, number, number][] = [["SENIN", 0.22, K.SENIN + 6], ["RABU", 0.5, K.SENIN + 26], ["JUMAT", 0.92, K.JUMAT]];
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <Judul f={f} at={K.SENIN + 2} text="difoto tiap hari" />
      {hari.map(([nama, a, at], i) => (
        <div key={nama} style={{ position: "absolute", left: [50, 320, 590][i], top: [330, 560, 790][i], width: 440, background: "#fffdf6", padding: "20px 20px 12px", borderRadius: 12, boxShadow: "0 22px 50px rgba(0,0,0,0.6)", transform: `rotate(${[-5, 2, 5][i]}deg) scale(${interpolate(f, [at, at + 6, at + 10], [0, 1.08, 1], CL)})` }}>
          <div style={{ fontWeight: 700, fontSize: 52, lineHeight: 1.1, color: "#3a2333", marginBottom: 8 }}>{nama}</div>
          <Wajah size={400} a={a} tetes={i === 2} />
        </div>
      ))}
      <div style={{ position: "absolute", top: 1180, left: 40, transform: `scale(${popIn(f, K.JUMAT + 10)}) rotate(-3deg)`, transformOrigin: "0 50%" }}><span style={chip(RED, "#fff", 54)}>makin jelas</span></div>
    </AbsoluteFill>
  );
};

/** the plastic test, seen from the side: wall, plastic, and on which side the drops form */
const Sisi: React.FC<{ luar: boolean; on: boolean }> = ({ luar, on }) => (
  <div style={{ position: "relative", width: 300, height: 300, opacity: on ? 1 : 0.22 }}>
    <div style={{ position: "absolute", left: 40, top: 0, width: 110, height: 300, background: BATA, borderRadius: 8 }} />
    <div style={{ position: "absolute", left: 40, top: 120, width: 110, textAlign: "center", fontFamily, fontWeight: 700, fontSize: 30, color: "#fff8e4" }}>tembok</div>
    <div style={{ position: "absolute", left: luar ? 152 : 172, top: 40, width: 10, height: 220, background: "#bfe8ff", borderRadius: 5, boxShadow: "0 0 14px rgba(191,232,255,0.8)" }} />
    {[60, 100, 150, 200, 230].map((y, i) => <i key={y} style={{ position: "absolute", left: luar ? 170 + (i % 2) * 14 : 153 + (i % 2) * 6, top: y, width: 14, height: 18, borderRadius: "50% 50% 50% 50% / 40% 40% 60% 60%", background: BLUE }} />)}
  </div>
);
const TesPlastik: FC = ({ f }) => {
  if (!between(f, K.KALAU, K.SALAHKU)) return null;
  const baris = (luar: boolean, on: boolean, a: string, b: string, warna: string, at: number) => (
    <div style={{ display: "flex", alignItems: "center", gap: 30, background: "rgba(255,255,255,0.06)", borderRadius: 40, padding: "24px 34px", transform: `scale(${interpolate(f, [at, at + 8], [0.94, 1], CL)})`, opacity: fadeIn(f, at, 6) }}>
      <Sisi luar={luar} on={on} />
      <div style={{ flex: 1, opacity: on ? 1 : 0.25 }}>
        <div style={{ fontWeight: 600, fontSize: 44, color: "#aab0c8", fontFamily }}>{a}</div>
        <div style={{ fontWeight: 700, fontSize: 62, lineHeight: 1.1, color: warna, fontFamily }}>{b}</div>
      </div>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: INK }}>
      <Judul f={f} at={K.KALAU - 2} text="TES PLASTIK · tunggu sehari" size={56} />
      <div style={{ position: "absolute", top: 330, left: 50, right: 50, display: "flex", flexDirection: "column", gap: 34 }}>
        {baris(true, true, "basah di LUAR plastik", "embun dari kamar", YELLOW, K.KALAU + 4)}
        {baris(false, false, "basah di BALIK plastik", "?", "#fff", K.KALAU + 14)}
      </div>
    </AbsoluteFill>
  );
};
const Catatan: FC = ({ f }) => {
  if (!between(f, K.CATAT, K.ADIT12)) return null;
  return (
    <AbsoluteFill style={{ background: INK }}>
      <Struk f={f} at={K.CATAT} rows={[["Sabtu : 17.05", K.CATAT + 10], ["Minggu : 17.10", K.CATAT + 24], ["Senin : 17.03", K.CATAT + 38]]} />
      <Judul f={f} at={K.CATAT + 4} text="jam berapa dia nangis?" top={190} size={58} />
      <Judul f={f} at={K.SELALU + 4} text="selalu jam 5 lewat dikit" top={1150} bg={RED} color="#fff" size={62} rot={2} />
    </AbsoluteFill>
  );
};

/** where the water goes: pot, crack, down inside the wall, out at the eye */
const JALAN: [number, number][] = [[470, 640], [560, 690], [596, 760], [596, 860], [596, 960], [596, 1040], [650, 1046], [660, 1120], [660, 1190]];
const Jalur: FC = ({ f }) => {
  if (!between(f, K.JALUR, K.GUYS)) return null;
  const u = clamp01((f - K.JALUR - 16) / 120);
  const n = Math.floor(u * JALAN.length * 4);
  const titik: [number, number][] = [];
  for (let i = 0; i < JALAN.length - 1; i++) for (let j = 0; j < 4; j++) titik.push([JALAN[i][0] + (JALAN[i + 1][0] - JALAN[i][0]) * j / 4, JALAN[i][1] + (JALAN[i + 1][1] - JALAN[i][1]) * j / 4]);
  const label = (text: string, left: number, top: number, at: number, bg = "#fff", color = "#3a2333") => (
    <div style={{ position: "absolute", left, top, transform: `scale(${popIn(f, at)})`, transformOrigin: "0 50%" }}><span style={chip(bg, color, 40)}>{text}</span></div>
  );
  return (
    <AbsoluteFill style={{ background: INK, fontFamily }}>
      <Judul f={f} at={K.JALUR + 2} text="jalan airnya" size={62} />
      <div style={{ position: "absolute", inset: 0, transform: "translateY(-70px) scale(1.12)", transformOrigin: "50% 30%" }}>
      {/* outside, the slab, the wall, the room */}
      <div style={{ position: "absolute", left: 100, top: 690, width: 460, height: 620, background: "#22304a", borderRadius: "0 0 0 30px" }} />
      <div style={{ position: "absolute", left: 636, top: 690, width: 360, height: 620, background: TEMBOK, borderRadius: "0 0 30px 0" }} />
      <div style={{ position: "absolute", left: 100, top: 640, width: 896, height: 50, background: "#d4c8b5", borderRadius: 8 }} />
      <div style={{ position: "absolute", left: 556, top: 690, width: 80, height: 620, background: BATA }} />
      <div style={{ position: "absolute", left: 548, top: 640, width: 26, height: 50, background: "#2b2b33", transform: "skewX(-24deg)" }} />
      {/* the pot */}
      <div style={{ position: "absolute", left: 380, top: 520, width: 170, height: 120, background: "#c1673f", borderRadius: "10px 10px 40px 40px" }} />
      <div style={{ position: "absolute", left: 455, top: 400, width: 10, height: 130, background: "#4fae5a" }} />
      {[[430, 390], [470, 420], [444, 450]].map(([x, y]) => <i key={x} style={{ position: "absolute", left: x, top: y, width: 50, height: 40, borderRadius: "50%", background: "#c47ad8" }} />)}
      {/* the face on the room side of the wall */}
      <div style={{ position: "absolute", left: 640, top: 950, transform: "scale(0.42)", transformOrigin: "0 0" }}><Wajah size={278} a={0.9} /></div>
      {titik.slice(0, n).map(([x, y], i) => <i key={i} style={{ position: "absolute", left: x - 9, top: y - 9, width: 18, height: 18, borderRadius: 9, background: "#ff4055", boxShadow: "0 0 10px rgba(255,64,85,0.8)" }} />)}
      {label("pot anggrek", 160, 470, K.JALUR + 20)}
      {label("retakan", 270, 590, K.JALUR + 50, RED, "#fff")}
      {label("dalam tembok", 250, 860, K.JALUR + 80)}
      {label("kamar Apri", 700, 760, K.JALUR + 110, YELLOW)}
      </div>
      <Judul f={f} at={K.TIAPSORE + 2} text="jam 5 sore = jam nyiram" top={1350} bg={GREEN} color="#fff" size={56} rot={1.5} />
    </AbsoluteFill>
  );
};

const Lives: FC = ({ f }) => {
  if (between(f, K.LIVE7, K.NOL)) return <Live f={f} at={K.LIVE7} title="KAMAR COWOK INI ADA WAJAHNYA" viewers={2890} rate={2.6} size={44} comments={["itu nangis??", "serem woy", "kak geser dikit", "share lokasi dong"]} />;
  if (between(f, K.GANTI22, K.RALAT)) return <Live f={f} at={K.GANTI22} title="HANTUNYA AIR SIRAMAN BU ENDANG" viewers={4120} rate={6.2} size={42} green comments={["LAH AIR POT", "ibu kosnya malu tuh", "ganti rugi dong bu"]} />;
  return null;
};

const SORE = "#ffb347";
const JAM: [number, number, string][] = [[K.JAM5, K.SENIN, "17.00"], [K.KELUAR + 70, K.MANA, "17.00"], [K.DUA, K.TIGA, "17.04"], [K.TIGA, K.MERAH, "17.06"], [K.MERAH, K.DARAH, "17.07"]];
const CAPS: Cap[] = [
  { a: K.JAM5 + 6, b: K.SENIN, text: "matanya netes", bg: YELLOW, size: 66, top: 300, rot: -2 },
  { a: K.ADIT3 + 26, b: K.GANTI4, text: "ADA PENUNGGUNYA?!", bg: "#fff", size: 54, top: 520, left: 90, rot: -7 },
  { a: K.KATANYA + 8, b: K.SEBULAN, text: "\"gara-gara jemur baju di kamar\"", bg: DARK, color: "#fff", size: 46 },
  { a: K.SEBULAN + 10, b: K.EMPAT, text: "baru sebulan lunas", bg: YELLOW, size: 60, top: 250, rot: -2 },
  { a: K.EMPAT + 4, b: K.TIDUR, text: "utang baru: Rp400.000", bg: RED, color: "#fff", size: 60, top: 250, rot: 2 },
  { a: K.TIDUR + 14, b: K.MUNGGUNG, text: "ngadep tembok: takut", bg: DARK, color: "#fff", size: 56, top: 250 },
  { a: K.MUNGGUNG + 10, b: K.LIVE7, text: "munggungin tembok: lebih takut", bg: YELLOW, size: 50, top: 250, rot: -2 },
  { a: K.NOL + 6, b: K.DINA8, text: "yang bantuin: 0", bg: RED, color: "#fff", size: 66, rot: -2 },
  { a: K.BASAH8 + 10, b: K.TEMPEL, text: "plastik bening + lakban", bg: YELLOW, size: 56, rot: 2 },
  { a: K.TEMPEL + 30, b: K.KALAU, text: "tempel rapat keempat sisinya", bg: DARK, color: "#fff", size: 48, top: 250 },
  { a: K.SALAHKU + 4, b: K.BESOK, text: "kalau begitu: salahku", bg: RED, color: "#fff", size: 58, rot: -2 },
  { a: K.BESOK + 4, b: K.BALIKNYA, text: "BESOKNYA", bg: DARK, color: "#fff", size: 54, top: 190, left: 50 },
  { a: K.BESOK + 16, b: K.BALIKNYA, text: "plastiknya basah", bg: YELLOW, size: 60, top: 300, rot: -2 },
  { a: K.BALIKNYA + 6, b: K.DALEM, text: "luarnya kering. Basahnya di BALIK plastik", bg: GREEN, color: "#fff", size: 42, top: 250 },
  { a: K.DALEM + 8, b: K.STRUK, text: "airnya dari dalam tembok", bg: YELLOW, size: 58, top: 250, rot: -2 },
  { a: K.DALEM + 50, b: K.STRUK, text: "bukan dari jemuran", bg: GREEN, color: "#fff", size: 54, top: 360, rot: 2 },
  { a: K.ADIT12 + 40, b: K.PULANG, text: "matanya ngeliatin colokan?", bg: "#fff", size: 52, top: 250, rot: -2 },
  { a: K.SUMBER + 6, b: K.KELUAR, text: "yang dicari: sumber air", bg: DARK, color: "#fff", size: 54 },
  { a: K.ATAS + 10, b: K.GAYUNG, text: "tepat di atas tembokku", bg: YELLOW, size: 58, top: 250, rot: -2 },
  { a: K.GAYUNG + 4, b: K.MANA, text: "segayung penuh", bg: RED, color: "#fff", size: 66, top: 250, rot: 2 },
  { a: K.MANA + 16, b: K.BENTAR, text: "mana Rp400.000-nya?", bg: "#fff", size: 56, top: 250, rot: -2 },
  { a: K.BENTAR + 8, b: K.NAIK, text: "sirup merah", bg: RED, color: "#fff", size: 64, rot: -2 },
  { a: K.SIRUP + 20, b: K.SIRAM, text: "sirup masuk pot", bg: RED, color: "#fff", size: 58, top: 250, rot: -2 },
  { a: K.SIRAM + 8, b: K.DUA, text: "siram segayung", bg: YELLOW, size: 58, top: 250, rot: 2 },
  { a: K.DUA + 6, b: K.TIGA, text: "2 menit…", bg: DARK, color: "#fff", size: 60, top: 250 },
  { a: K.TIGA + 2, b: K.MERAH, text: "3 menit…", bg: DARK, color: "#fff", size: 60, top: 250 },
  { a: K.MERAH + 30, b: K.DARAH, text: "NANGIS MERAH", bg: RED, color: "#fff", size: 80, top: 250, rot: -2 },
  { a: W("s2b20", "Ini") - 2, b: K.POTIBU, text: "manis. Ini sirup", bg: YELLOW, size: 64, rot: -2 },
  { a: K.POTIBU + 26, b: K.JALUR, text: "dari pot Ibu", bg: RED, color: "#fff", size: 62, rot: 2 },
  { a: K.RALAT + 30, b: K.BALAS, text: "AIR POT?!", bg: "#fff", size: 60, top: 520, left: 110, rot: -8 },
  { a: K.UTANG + 34, b: K.TAMBAL, text: "sirupnya: utang Apri", bg: YELLOW, size: 58, rot: 2 },
  { a: K.TAMBAL + 6, b: K.DIGESER, text: "retakan ditambal", bg: GREEN, color: "#fff", size: 56, top: 250 },
  { a: K.DIGESER + 4, b: K.DICAT, text: "pot digeser", bg: GREEN, color: "#fff", size: 56, top: 250 },
  { a: K.DICAT + 4, b: K.BAYAR, text: "tembok dicat", bg: GREEN, color: "#fff", size: 56, top: 250 },
  { a: K.BAYAR + 30, b: K.TUKANG, text: "yang bayar: Bu Endang", bg: YELLOW, size: 58, top: 250, rot: -2 },
  { a: K.TUKANG + 20, b: K.COLOKAN, text: "airnya turun terus di dalam tembok", bg: DARK, color: "#fff", size: 44, top: 250 },
  { a: K.TUKANG + 70, b: K.COLOKAN, text: "berhenti 2 jari di atas colokan", bg: RED, color: "#fff", size: 50, top: 360, rot: -2 },
  { a: K.COLOKAN + 10, b: K.NOLEH, text: "tempat ngecas tiap malem", bg: YELLOW, size: 54, rot: 2 },
  { a: K.NOLEH + 10, b: K.EMAK, text: "…tadi siapa yang bilang colokan?", bg: DARK, color: "#fff", size: 48, top: 250 },
];
const LABELS: LabelDef[] = [
  { at: K.ADIT3 + 4, name: "ADIT", sub: "mulut ember", color: WARNA.adit },
  { at: K.GANTI4 + 4, name: "BU ENDANG", sub: "ibu kos", color: WARNA.endang },
  { at: K.KATANYA + 4, name: "APRI", sub: "penghuni kamar 3", color: WARNA.apri },
  { at: K.DINA8 + 36, name: "DINA", sub: "pemilik kedai", color: WARNA.dina },
  { at: K.GUYS + 4, name: "ISTI", sub: "tukang live", color: WARNA.isti },
];

/** every 2D layer, in drawing order */
export const Overlays: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Hook f={f} until={K.JAM5} a="TEMBOK KAMARKU NANGIS" b="TIAP JAM 5 SORE" sizeA={70} sizeB={92} />
    <Caps f={f} caps={CAPS} />
    <Lives f={f} />
    <Foto3 f={f} />
    <TesPlastik f={f} />
    <Catatan f={f} />
    <Jalur f={f} />
    <Jam f={f} jam={JAM} color={SORE} />
    <Labels f={f} labels={LABELS} />
    <Subtitle f={f} lines={voice.lines} end={K.END} />
    <TipCard f={f} at={K.END} tanya="Tembok lembap?" besar={<>Tempel plastik,<br />tunggu sehari.</>} sizeBesar={104} sizeKotak={44}
      kotak={<>Basah di balik plastik:<br />bocor dari dalam tembok.<br />Basah di luarnya: embun dari kamar.</>} />
  </>
);
