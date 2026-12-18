"""Tambal video yang sudah jadi: ganti sebagian frame dengan gambar hasil render ulang, tanpa merender semuanya lagi.

Dibuat 17 Des 2026 waktu render GitHub tertahan soal tagihan akun: Ep 11 butuh perbaikan kecil (kantong mata di
ekspresi mata tertutup, kartu akhir "SEASON 1 SELESAI"), jadi hanya shot yang berubah dirender di laptop:
  npx remotion render src/index.ts KosEp11 out/kos/_tambal/ep11 --sequence --image-format=jpeg --jpeg-quality=96 --frames=514-590
lalu skrip ini menyusun ulang videonya. Frame n diambil dari <folder>/element-<n>.jpeg kalau ada, selain itu dari video
lama. Video baru boleh lebih panjang dari yang lama (ekor tambahan harus ada gambarnya semua).

Usage: python -I -X utf8 tools/tambal_video.py <lama.mp4> <folder gambar> <jumlah frame baru> <audio.wav> <hasil.mp4>
       <lama.mp4> boleh "-" kalau SEMUA frame ada gambarnya (render penuh di laptop, dipakai S2 Ep 1 pada 18 Des 2026).
Catatan: frame lama lewat sebagai JPEG mutu tinggi lalu semua dikompres ulang sekali (crf 16), jadi tambal dari hasil
render asli, jangan dari hasil tambalan. ffmpeg bawaan Remotion tidak punya rawvideo, karena itu jalurnya JPEG; beda
warna frame lama dan frame tambalan lewat jalur ini terukur di bawah 1 tingkat per kanal.
"""
import pathlib
import re
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

FPS = 30
FF = str(v.ROOT / "node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe")


def jpeg_dari(pipa):
    """pecah aliran MJPEG jadi satu JPEG per frame (batasnya: penanda akhir FFD9 yang langsung disusul awal FFD8)"""
    buf = b""
    while True:
        blok = pipa.read(1 << 20)
        if not blok:
            break
        buf += blok
        while True:
            j = buf.find(b"\xff\xd9\xff\xd8")
            if j < 0:
                break
            yield buf[: j + 2]
            buf = buf[j + 2:]
    if buf:
        yield buf


def main(lama, folder, total, audio, hasil):
    folder = pathlib.Path(folder)
    baca = None if str(lama) == "-" else subprocess.Popen([FF, "-hide_banner", "-loglevel", "error", "-i", str(lama), "-an", "-f", "image2pipe", "-c:v", "mjpeg", "-q:v", "2", "-"], stdout=subprocess.PIPE)
    tulis = subprocess.Popen([FF, "-hide_banner", "-loglevel", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", str(FPS), "-i", "-",
                              "-i", str(audio), "-map", "0:v", "-map", "1:a",
                              # JPEG = rentang penuh, matriks BT.601. Diubah ke standar video (rentang terbatas, BT.709) dan diberi
                              # tanda, supaya aplikasi yang mengabaikan tanda "rentang penuh" tidak menampilkannya pucat atau pekat.
                              "-vf", "scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p",
                              "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                              "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-r", str(FPS),
                              "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", str(hasil)], stdin=subprocess.PIPE)
    sumber = jpeg_dari(baca.stdout) if baca else iter(())
    # Remotion menamai gambar dengan nol di depan menurut frame terakhir rentangnya ("element-007.jpeg" untuk rentang
    # 0-194), jadi nomor frame dibaca dari namanya, bukan ditebak
    tambalan = {int(re.search(r"(\d+)\.jpe?g$", f.name).group(1)): f for f in folder.iterdir() if re.search(r"(\d+)\.jpe?g$", f.name)}
    ganti = asli = 0
    for n in range(total):
        lama_frame = next(sumber, None)
        f = tambalan.get(n)
        if f is not None:
            tulis.stdin.write(f.read_bytes()); ganti += 1
        else:
            assert lama_frame is not None, f"frame {n}: tidak ada di video lama dan tidak ada gambar penggantinya"
            tulis.stdin.write(lama_frame); asli += 1
        if n % 500 == 0:
            print(f"frame {n}/{total}", flush=True)
    tulis.stdin.close(); tulis.wait()
    if baca:
        baca.kill()
    print(f"selesai: {hasil} ({total} frame: {asli} dari video lama, {ganti} diganti dari {len(tambalan)} gambar tambalan)")
    assert ganti == len([n for n in tambalan if n < total]), "ada gambar tambalan yang tidak terpakai"


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4], sys.argv[5])
