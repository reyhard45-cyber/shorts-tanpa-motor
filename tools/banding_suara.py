"""Klip pembanding SUARA LAMA vs SUARA BARU: adegan yang sama diputar dua kali, gambarnya sama, audionya beda.

Dibuat 19 Des 2026 karena perubahan suara tidak kelihatan di gambar; pemilik channel perlu satu klip pendek yang
langsung memperdengarkan bedanya. Gambar diambil dari folder render (out/kos/_lokal/<kode>), audio dari dua file
campuran (lama dan baru). Tiap potongan diberi pita besar di atas: merah "SUARA LAMA", hijau "SUARA BARU".

Pakai:
  python -I -X utf8 tools/banding_suara.py <hasil.mp4> <kode>:<wav lama>:<wav baru>:<dari>-<sampai>[:judul] ...
Contoh:
  python -I -X utf8 tools/banding_suara.py out/kos/banding_suara_s2.mp4 \
      "s2ep1:out/kos/s2ep1_audio.wav:out/kos/s2ep1_audio_seram.wav:0-360:Ep 1 pembuka"
Nomor frame memakai hitungan komposisi (30 fps).
"""
import pathlib
import re
import subprocess
import sys
import wave
from io import BytesIO

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
FF = str(ROOT / "node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe")
FPS = 30
SKALA = 2 / 3                                   # 720x1280: cukup untuk mendengar, filenya kecil


def baca_wav(p):
    with wave.open(str(p), "rb") as w:
        assert w.getsampwidth() == 2, p
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).reshape(-1, w.getnchannels())
        return x, w.getframerate()


def peta_frame(folder):
    out = {}
    for f in pathlib.Path(folder).iterdir():
        m = re.search(r"(\d+)\.jpe?g$", f.name)
        if m:
            out[int(m.group(1))] = f
    return out


def pita(im, teks, sub, warna, font, kecil):
    d = ImageDraw.Draw(im)
    w = im.width
    d.rectangle([0, 0, w, 118], fill=warna)
    d.text((w / 2, 46), teks, font=font, fill="white", anchor="mm")
    d.text((w / 2, 94), sub, font=kecil, fill="white", anchor="mm")
    return im


def main(hasil, potongan):
    font = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 54)
    kecil = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 26)
    audio, sr0 = [], None
    tmp = pathlib.Path(hasil).with_suffix(".tmp.wav")
    rencana = []
    for p in potongan:
        b = p.split(":")
        kode, lama, baru, rentang = b[0], b[1], b[2], b[3]
        judul = b[4] if len(b) > 4 else kode
        a, z = (int(x) for x in rentang.split("-"))
        rencana.append((kode, lama, baru, a, z, judul))
    # audio first: old take then new take of every range, 8 ms fades at the joins
    for kode, lama, baru, a, z, judul in rencana:
        for path in (lama, baru):
            x, sr = baca_wav(ROOT / path)
            sr0 = sr0 or sr
            assert sr == sr0
            seg = x[a * sr // FPS: z * sr // FPS].astype(float)
            n = int(sr * 0.008)
            ramp = np.linspace(0, 1, n)[:, None]
            seg[:n] *= ramp
            seg[-n:] *= ramp[::-1]
            audio.append(seg)
    semua = np.concatenate(audio).astype(np.int16)
    with wave.open(str(tmp), "wb") as w:
        w.setnchannels(semua.shape[1]); w.setsampwidth(2); w.setframerate(sr0); w.writeframes(semua.tobytes())
    tulis = subprocess.Popen([FF, "-hide_banner", "-loglevel", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", str(FPS), "-i", "-",
                              "-i", str(tmp), "-map", "0:v:0", "-map", "1:a:0",
                              "-vf", "scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p",
                              "-color_range", "tv", "-colorspace", "bt709",
                              "-c:v", "libx264", "-crf", "22", "-preset", "medium", "-r", str(FPS),
                              "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", str(hasil)], stdin=subprocess.PIPE)
    total = 0
    for kode, lama, baru, a, z, judul in rencana:
        peta = peta_frame(ROOT / "out/kos/_lokal" / kode)
        for teks, warna in (("SUARA LAMA", (190, 40, 40)), ("SUARA BARU", (20, 130, 80))):
            for f in range(a, z):
                im = Image.open(peta[f]).convert("RGB")
                im = im.resize((int(im.width * SKALA), int(im.height * SKALA)), Image.BILINEAR)
                pita(im, teks, judul, warna, font, kecil)
                buf = BytesIO()
                im.save(buf, "JPEG", quality=90)
                tulis.stdin.write(buf.getvalue())
                total += 1
        print(f"{judul}: frame {a}-{z} dua kali")
    tulis.stdin.close()
    tulis.wait()
    tmp.unlink()
    print(f"selesai: {hasil} ({total} frame = {total / FPS:.1f} s)")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
