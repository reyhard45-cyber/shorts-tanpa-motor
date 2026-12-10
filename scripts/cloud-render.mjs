// Render terpecah (dipakai GitHub Actions, bisa juga di laptop).
//
//   node scripts/cloud-render.mjs chunk   <Komposisi> <indeks> <jumlah> <folderChunk>
//   node scripts/cloud-render.mjs combine <folderChunk> <output.mp4>
//
// Tiap "chunk" merender satu potong frame (video + audio terpisah). "combine"
// menyambung semua potongan jadi satu MP4 tanpa jeda audio.
// Env opsional: GL (default swangle = render 3D lewat CPU), CONCURRENCY, CRF, MAX_FRAMES,
// CHROME_MODE (default headless-shell; "chrome-for-testing" + GL=angle-egl untuk GPU NVIDIA di Linux, mis. Colab).
import path from "node:path";
import fs from "node:fs";
import {bundle} from "@remotion/bundler";
import {selectComposition, renderMedia, combineChunks, ensureBrowser} from "@remotion/renderer";

const [mode, ...args] = process.argv.slice(2);
const GL = process.env.GL || "swangle";
const chromiumOptions = {gl: GL};
const chromeMode = process.env.CHROME_MODE || "headless-shell";

const fmt = (s) => `${Math.floor(s / 60)}m${String(Math.round(s % 60)).padStart(2, "0")}s`;

if (mode === "chunk") {
  const [compId, idxStr, countStr, dir] = args;
  const idx = Number(idxStr);
  const count = Number(countStr);
  fs.mkdirSync(dir, {recursive: true});

  await ensureBrowser({chromeMode});
  const serveUrl = await bundle({entryPoint: path.resolve("src/index.ts")});
  const composition = await selectComposition({serveUrl, id: compId, chromiumOptions, chromeMode});
  // MAX_FRAMES: hanya untuk tes cepat (render N frame pertama saja).
  const total = Math.min(composition.durationInFrames, Number(process.env.MAX_FRAMES) || Infinity);
  const per = Math.ceil(total / count);
  const start = idx * per;
  const end = Math.min(total, start + per) - 1;
  if (start > end) {
    console.log(`Chunk ${idx} kosong (total ${total} frame), dilewati.`);
    process.exit(0);
  }

  const id = String(idx).padStart(3, "0");
  const t0 = Date.now();
  let last = -1;
  await renderMedia({
    serveUrl,
    composition,
    codec: "h264-ts",
    crf: Number(process.env.CRF || 18),
    frameRange: [start, end],
    compositionStart: 0,
    forSeamlessAacConcatenation: true,
    separateAudioTo: path.join(dir, `audio-${id}.aac`),
    outputLocation: path.join(dir, `video-${id}.ts`),
    chromiumOptions,
    chromeMode,
    concurrency: process.env.CONCURRENCY ? Number(process.env.CONCURRENCY) : null,
    timeoutInMilliseconds: 120000,
    onProgress: ({progress}) => {
      const p = Math.floor(progress * 10);
      if (p !== last) {
        last = p;
        console.log(`chunk ${idx}: ${p * 10}% (${fmt((Date.now() - t0) / 1000)})`);
      }
    },
  });
  fs.writeFileSync(
    path.join(dir, `meta-${id}.json`),
    JSON.stringify({compId, total, fps: composition.fps, per, count, start, end}),
  );
  console.log(`Chunk ${idx} selesai: frame ${start}-${end} dalam ${fmt((Date.now() - t0) / 1000)}`);
} else if (mode === "combine") {
  const dir = path.resolve(args[0]);
  const output = path.resolve(args[1]);
  const files = fs.readdirSync(dir);
  const ids = files.filter((f) => f.startsWith("video-")).map((f) => f.slice(6, 9)).sort();
  const meta = JSON.parse(fs.readFileSync(path.join(dir, `meta-${ids[0]}.json`), "utf8"));
  const needed = Math.ceil(meta.total / meta.per);
  if (ids.length !== needed) {
    throw new Error(`Potongan kurang: ada ${ids.length}, butuh ${needed}`);
  }
  fs.mkdirSync(path.dirname(output), {recursive: true});
  await combineChunks({
    outputLocation: output,
    videoFiles: ids.map((i) => path.join(dir, `video-${i}.ts`)),
    audioFiles: ids.map((i) => path.join(dir, `audio-${i}.aac`)),
    codec: "h264",
    fps: meta.fps,
    framesPerChunk: meta.per,
    preferLossless: false,
    compositionDurationInFrames: meta.total,
  });
  console.log(`Selesai: ${output} (${meta.compId}, ${meta.total} frame)`);
} else {
  console.error("Pakai: chunk <Komposisi> <indeks> <jumlah> <folder>  |  combine <folder> <output.mp4>");
  process.exit(1);
}
