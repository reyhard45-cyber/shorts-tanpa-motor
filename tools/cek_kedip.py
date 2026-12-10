"""Cari frame rusak (kedip 1 frame) di video hasil render.

Pakai:  python -I -X utf8 tools/cek_kedip.py out/kos/ep4.mp4 [--lembar out/kos/_cek/ep4/kedip.jpg]

Frame dianggap kedip kalau berbeda jauh dari frame sebelum DAN sesudahnya, padahal kedua tetangganya mirip satu sama
lain (pola A-B-A). Dibuat 10 Des 2026: render Ep 4 di Colab GPU (chrome-for-testing + angle-egl) menghasilkan 39 frame
bergambar strip berulang; render GitHub Actions (swangle) tidak. Jalankan ini pada setiap hasil render sebelum dikirim.
Yang dilaporkan dibagi dua: BERAT (beda > 25, gambar benar-benar lain selama 1 frame = frame rusak) dan ringan (beda kecil,
biasanya guncangan kamera yang memang disengaja, mis. saat "BU!"). Keluar dengan kode 1 hanya kalau ada yang berat.
"""
import pathlib
import shutil
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v  # noqa: E402  (hanya untuk lokasi ffmpeg)


def frames(video, tmp):
    # ffmpeg bawaan Remotion tidak punya keluaran rawvideo, jadi lewat JPG kecil
    subprocess.run([str(v.FFMPEG_EXE), "-hide_banner", "-loglevel", "error", "-i", str(video), "-an", "-vf", "scale=135:240", "-q:v", "3",
                    str(tmp / "f%05d.jpg")], check=True)
    files = sorted(tmp.glob("f*.jpg"))
    return files, np.stack([np.asarray(Image.open(p).convert("RGB"), dtype=np.int16) for p in files])


def kedip(f, ambang=3.0, berat=25.0):
    d1 = np.abs(f[1:] - f[:-1]).mean(axis=(1, 2, 3))   # frame n vs n+1
    d2 = np.abs(f[2:] - f[:-2]).mean(axis=(1, 2, 3))   # frame n vs n+2
    semua = [i for i in range(1, len(f) - 1) if min(d1[i - 1], d1[i]) > ambang and d2[i - 1] < 0.5 * min(d1[i - 1], d1[i])]
    return [i for i in semua if min(d1[i - 1], d1[i]) > berat], [i for i in semua if min(d1[i - 1], d1[i]) <= berat]


if __name__ == "__main__":
    video = pathlib.Path(sys.argv[1])
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="cek_kedip_"))
    try:
        files, f = frames(video, tmp)
        bad, ringan = kedip(f)
        print(f"{video.name}: {len(f)} frame, {len(bad)} frame rusak" + (f": {bad}" if bad else "")
              + (f"; {len(ringan)} kedip ringan (cek apakah guncangan kamera): {ringan}" if ringan else ""))
        if bad and "--lembar" in sys.argv:
            out = pathlib.Path(sys.argv[sys.argv.index("--lembar") + 1])
            out.parent.mkdir(parents=True, exist_ok=True)
            pick = [n for b in bad[:8] for n in (b - 1, b, b + 1)]
            w, h = Image.open(files[0]).size
            sheet = Image.new("RGB", (w * 6, h * ((len(pick) + 5) // 6)))
            for k, n in enumerate(pick):
                im = Image.open(files[n]).convert("RGB")
                ImageDraw.Draw(im).text((3, 3), str(n), fill=(255, 255, 0))
                sheet.paste(im, ((k % 6) * w, (k // 6) * h))
            sheet.save(out, quality=88)
            print("lembar:", out)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    sys.exit(1 if bad else 0)
