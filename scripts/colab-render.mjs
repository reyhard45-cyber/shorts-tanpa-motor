// Render satu komposisi di Google Colab (GPU), sekali jalan:
// nyalakan VM → upload isi proyek dari laptop → pasang Node + paket → render GPU
// → unduh MP4 ke out/ → matikan VM (selalu, juga kalau gagal atau dibatalkan).
//
//   node scripts/colab-render.mjs <Komposisi> [namaFile] [--gpu L4] [--crf 18] [--out kos/ep3.mp4] [--frames 150]
//
// --out: tujuan di dalam out/ (default out/kos/<namaFile>.mp4 untuk komposisi Kos…, selain itu out/<namaFile>.mp4).
//
// Yang dirender adalah isi folder proyek di laptop (tidak perlu commit/push).
// Butuh Colab CLI yang sudah login (`colab usage` jalan). GPU dicoba berurutan:
// pilihan --gpu dulu, lalu cadangan (L4 → T4). Batalkan dengan Ctrl+C, atau buat
// file BATAL_FILE (default: %TEMP%\shorts-colab-render.batal); VM tetap dimatikan.
//
// Baris yang diawali "@@" adalah status JSON untuk Studio Warga Bantal.
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import {execFile} from "node:child_process";
import {fileURLToPath} from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const COLAB = process.env.COLAB_BIN || "colab";
const SESSION = "shorts-render";
const BATAL_FILE = process.env.BATAL_FILE || path.join(os.tmpdir(), "shorts-colab-render.batal");
const BATAS_MENIT = Number(process.env.BATAS_MENIT || 90); // VM dimatikan paksa setelah ini
const ISI = ["src", "public", "scripts/cloud-render.mjs", "package.json", "package-lock.json", "tsconfig.json"];

// ---------- argumen ----------
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); if (i < 0) return d; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const gpuPilihan = String(opt("--gpu", "L4")).toUpperCase();
const crf = Number(opt("--crf", 18));
const outArg = opt("--out", "");
const frames = Math.max(0, Number(opt("--frames", 0)) || 0); // >0 = tes cepat, hanya N frame pertama
const [komposisi, namaArg] = argv;
if (!komposisi || !/^[\w-]+$/.test(komposisi)) {
  console.error("Pakai: node scripts/colab-render.mjs <Komposisi> [namaFile] [--gpu L4|T4|A100] [--crf 18]");
  process.exit(1);
}
const nama = namaArg || komposisi;
if (!/^[\w-]+$/.test(nama)) { console.error("Nama file hanya boleh huruf, angka, - dan _"); process.exit(1); }
const outFile = outArg ? path.resolve(ROOT, "out", outArg) : path.join(ROOT, "out", komposisi.startsWith("Kos") ? "kos" : "", `${nama}.mp4`);
if (!outFile.startsWith(path.join(ROOT, "out") + path.sep) || !outFile.endsWith(".mp4")) { console.error("--out harus file .mp4 di dalam out/"); process.exit(1); }
const outDir = path.dirname(outFile);
const urutanGpu = [...new Set([gpuPilihan, "L4", "T4"])];

// ---------- util ----------
const t0 = Date.now();
const lama = () => { const s = Math.round((Date.now() - t0) / 1000); return `${Math.floor(s / 60)}m${String(s % 60).padStart(2, "0")}s`; };
function lapor(fase, msg, extra = {}) {
  console.log(`[${lama()}] ${msg}`);
  console.log("@@" + JSON.stringify({fase, msg, ...extra}));
}
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));
const dibatalkan = () => fs.existsSync(BATAL_FILE);

function colab(args, timeout = 120000) {
  return new Promise((ok) => {
    execFile(COLAB, args, {windowsHide: true, timeout, maxBuffer: 16 << 20, env: {...process.env, PYTHONIOENCODING: "utf-8", NO_COLOR: "1", TERM: "dumb"}},
      (err, so, se) => ok({ok: !err, out: String(so || ""), err: String(se || (err && err.message) || "")}));
  });
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "colab-render-"));
async function jalankanDiVm(kode, timeout = 100000) {
  const f = path.join(tmp, "perintah.py");
  fs.writeFileSync(f, kode + "\n"); // tanpa BOM: kernel menolak U+FEFF
  return colab(["exec", "-s", SESSION, "-f", f], timeout);
}
async function saldo() {
  const r = await colab(["usage"], 60000);
  const m = r.out.match(/balance:\s*([\d.]+)/i), l = r.out.match(/rate:\s*([\d.]+)/i);
  if (l && Number(l[1]) > 0) laju = Number(l[1]);
  return m ? Number(m[1]) : null;
}

// ---------- skrip di VM ----------
const SETUP = `set -e
cd /content
T0=$(date +%s)
nvidia-smi --query-gpu=name,memory.total --format=csv,noheader || true
echo "CPU $(nproc)"
rm -rf proj && mkdir proj && tar -xzf proj.tgz -C proj
if ! command -v node >/dev/null || [ "$(node -v | cut -c2-3)" -lt 20 ]; then
  curl -fsSL https://nodejs.org/dist/v22.12.0/node-v22.12.0-linux-x64.tar.xz -o node.txz
  tar -xJf node.txz -C /opt && ln -sf /opt/node-v22.12.0-linux-x64/bin/* /usr/local/bin/
fi
echo "NODE $(node -v)"
apt-get update -qq >/dev/null 2>&1 || true
for p in libnss3 libdbus-1-3 libatk1.0-0 libgbm-dev libasound2 libasound2t64 libxrandr2 libxkbcommon-dev libxfixes3 libxcomposite1 libxdamage1 libatk-bridge2.0-0 libpango-1.0-0 libcairo2 libcups2 libcups2t64 libegl1 libgl1 libvulkan1; do apt-get install -y -qq $p >/dev/null 2>&1 || true; done
cd proj && npm ci --no-audit --no-fund
echo "SETUP_DONE $(( $(date +%s) - T0 ))s"
`;
const RENDER = `cd /content/proj
T0=$(date +%s)
rm -rf chunks
GL=angle-egl CHROME_MODE=chrome-for-testing CRF=$3 MAX_FRAMES=$4 CONCURRENCY=$(nproc) node scripts/cloud-render.mjs chunk "$1" 0 1 chunks \\
  && node scripts/cloud-render.mjs combine chunks "/content/$2.mp4"
echo "RENDER_DONE rc=$? $(( $(date +%s) - T0 ))s"
`;

// ---------- jalan ----------
let vmNyala = false;
let vmSejak = 0, laju = 0; // untuk perkiraan unit: saldo Colab baru turun beberapa menit setelah VM mati
let alasanBatal = null;
process.on("SIGINT", () => { alasanBatal = "dibatalkan (Ctrl+C)"; fs.writeFileSync(BATAL_FILE, "1"); });

async function matikanVm() {
  if (!vmNyala) return;
  lapor("stop", "Mematikan VM Colab…");
  for (let i = 0; i < 4; i++) {
    const r = await colab(["stop", "-s", SESSION], 120000);
    if (r.ok || /terminated|not found|no active/i.test(r.out + r.err)) { vmNyala = false; return; }
    await tidur(5000);
  }
  lapor("stop", "PERINGATAN: VM belum mati. Jalankan `colab stop --all` supaya unit tidak terus terpotong.", {peringatan: true});
}

async function utama() {
  try { fs.unlinkSync(BATAL_FILE); } catch {}
  lapor("cek", `Render ${komposisi} → ${path.relative(ROOT, outFile)} di Colab`, {komposisi, nama});

  const awal = await saldo();
  if (awal == null) throw new Error("Colab CLI belum login atau tidak bisa dipanggil. Jalankan `colab usage` sekali di terminal.");
  lapor("cek", `Saldo ${awal.toFixed(2)} unit`, {saldoAwal: awal});

  // sesi sisa dari render yang crash: matikan dulu supaya tidak terus makan unit
  const ses = await colab(["sessions"], 60000);
  if (ses.out.includes(SESSION)) { vmNyala = true; await matikanVm(); }

  lapor("kemas", "Mengemas isi proyek (tanpa node_modules, out, .env)…");
  const tgz = path.join(tmp, "proj.tgz");
  const tar = process.platform === "win32" ? path.join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe") : "tar";
  await new Promise((ok, no) => execFile(tar, ["-czf", tgz, "-C", ROOT, ...ISI], {windowsHide: true}, (e, so, se) => e ? no(new Error("tar gagal: " + (se || e.message))) : ok()));
  fs.writeFileSync(path.join(tmp, "setup.sh"), SETUP);
  fs.writeFileSync(path.join(tmp, "render.sh"), RENDER);
  lapor("kemas", `Paket ${(fs.statSync(tgz).size / 1048576).toFixed(1)} MB`);

  let gpu = null;
  for (const g of urutanGpu) {
    if (dibatalkan()) break;
    lapor("vm", `Meminta VM ${g}…`, {gpu: g});
    const r = await colab(["new", "-s", SESSION, "--gpu", g], 300000);
    if (r.ok && /READY/i.test(r.out + r.err)) { gpu = g; vmNyala = true; break; }
    lapor("vm", `${g} tidak tersedia (${(r.err || r.out).trim().split("\n").pop().slice(0, 140)})`);
  }
  if (!gpu) throw new Error(alasanBatal || (dibatalkan() ? "dibatalkan" : "Tidak ada GPU Colab yang tersedia sekarang. Coba lagi nanti, atau render di GitHub."));
  vmSejak = Date.now();
  lapor("vm", `VM ${gpu} siap`, {gpu});
  saldo(); // membaca tarif unit/jam VM ini

  for (const f of ["proj.tgz", "setup.sh", "render.sh"]) {
    lapor("upload", `Upload ${f}…`);
    let r;
    for (let i = 0; i < 3; i++) { r = await colab(["upload", "-s", SESSION, path.join(tmp, f), `/content/${f}`], 300000); if (r.ok) break; await tidur(5000); }
    if (!r.ok) throw new Error(`Upload ${f} gagal: ${r.err.trim().split("\n").pop()}`);
  }

  const mulai = await jalankanDiVm(`!nohup bash -c "bash /content/setup.sh && bash /content/render.sh ${komposisi} ${nama} ${crf} ${frames}; echo JOB_EXIT" > /content/job.log 2>&1 &`);
  if (!mulai.ok) throw new Error("Gagal memulai render di VM: " + mulai.err.trim().split("\n").pop());
  lapor("setup", "Memasang Node dan paket di VM (±2 menit)…", {pct: 0});

  // pantau log; koneksi exec kadang putus saat CPU VM penuh, jadi gagal sesekali dianggap biasa
  const batasWaktu = t0 + BATAS_MENIT * 60000;
  let gagalBeruntun = 0, pctTerakhir = -1, setupBeres = false, hasil = null;
  while (!hasil) {
    await tidur(20000);
    if (dibatalkan()) throw new Error(alasanBatal || "dibatalkan");
    if (Date.now() > batasWaktu) throw new Error(`lebih dari ${BATAS_MENIT} menit, dihentikan supaya unit tidak terbuang`);
    const r = await jalankanDiVm("!tail -c 4000 /content/job.log", 90000);
    if (!r.ok) {
      if (++gagalBeruntun >= 12) throw new Error("Koneksi ke VM putus terus: " + r.err.trim().split("\n").pop());
      continue;
    }
    gagalBeruntun = 0;
    const log = r.out;
    if (!setupBeres && /SETUP_DONE/.test(log)) { setupBeres = true; lapor("render", "Setup selesai, mulai render GPU…", {pct: 0}); }
    const ps = [...log.matchAll(/chunk 0: (\d+)%/g)];
    if (ps.length) {
      const p = Number(ps[ps.length - 1][1]);
      if (p !== pctTerakhir) { pctTerakhir = p; lapor("render", `Render ${p}%`, {pct: p}); }
    }
    const d = log.match(/RENDER_DONE rc=(\d+) (\d+)s/);
    if (d) hasil = {rc: Number(d[1]), detik: Number(d[2])};
    else if (/JOB_EXIT/.test(log)) hasil = {rc: -1, detik: 0}; // setup gagal sebelum render mulai
  }
  if (!hasil || hasil.rc !== 0) {
    const r = await jalankanDiVm("!tail -n 25 /content/job.log", 90000);
    throw new Error("Render di VM gagal. Akhir log:\n" + r.out.trim());
  }
  lapor("unduh", `Render selesai dalam ${Math.round(hasil.detik / 60)} menit, mengunduh MP4…`, {pct: 100});

  fs.mkdirSync(outDir, {recursive: true});
  const part = outFile + ".part"; // Dashboard Konten hanya melihat .mp4, jadi file setengah jadi tidak ikut terbaca
  let r;
  for (let i = 0; i < 3; i++) { r = await colab(["download", "-s", SESSION, `/content/${nama}.mp4`, part], 600000); if (r.ok && fs.existsSync(part) && fs.statSync(part).size > 0) break; await tidur(5000); }
  if (!fs.existsSync(part) || fs.statSync(part).size === 0) throw new Error("Unduh hasil gagal: " + r.err.trim().split("\n").pop());
  fs.renameSync(part, outFile);
  const mb = (fs.statSync(outFile).size / 1048576).toFixed(1);

  await matikanVm();
  const akhir = await saldo();
  const turun = awal != null && akhir != null ? awal - akhir : 0;
  const kira = laju * (Date.now() - vmSejak) / 3600e3;
  const pakai = turun >= 0.01 ? turun : kira > 0 ? kira : null;
  lapor("selesai", `Selesai: ${path.relative(ROOT, outFile)} (${mb} MB) · ${lama()} total${pakai != null ? ` · ±${pakai.toFixed(2)} unit` : ""}`,
    {file: path.relative(ROOT, outFile), mb: Number(mb), unit: pakai, saldoAkhir: akhir, gpu});
}

try {
  await utama();
  process.exitCode = 0;
} catch (e) {
  lapor("gagal", `Gagal: ${e.message}`, {error: e.message});
  process.exitCode = 1;
} finally {
  await matikanVm();
  try { fs.unlinkSync(BATAL_FILE); } catch {}
  try { fs.rmSync(tmp, {recursive: true, force: true}); } catch {}
}
