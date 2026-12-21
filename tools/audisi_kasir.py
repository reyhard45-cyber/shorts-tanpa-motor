"""Klip audisi suara KASIR ("Struk dari Besok"): tiga kandidat pria muda membaca tiga baris yang sama.
-> out/kos/_suara-coba/audisi_kasir.mp3 (urutan: kandidat 1, 2, 3; tiap kandidat tiga baris).

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I -X utf8 tools/audisi_kasir.py
Kandidat 1 memakai klip yang sudah dibuat tools/voice_struk_tes.py (tidak dibuat ulang, tidak memotong kredit lagi).
"""
import pathlib
import shutil
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

KANDIDAT = [
    ("Reza", "2KPPJrKH5OCdxifqqdZe"),    # Chill, Clear & Confident
    ("Angga", "6pV38JR5tJddUtfDjNQD"),   # Casual
    ("Haki", "JHaelifedLm9HxMzB9A5"),    # Friendly
]
BARIS = [("st03", "[flat, bored, mouth half full] Punya situ."), ("st05", "[flat, deadpan] Belum."), ("st07", "[calm, faintly amused] Sekalian besoknya, Mas?")]
DIR = v.ROOT / "out" / "kos" / "_suara-coba" / "audisi"
HASIL = v.ROOT / "out" / "kos" / "_suara-coba" / "audisi_kasir.mp3"

if __name__ == "__main__":
    DIR.mkdir(parents=True, exist_ok=True)
    client = None
    klip = []
    for nama, vid in KANDIDAT:
        for i, (lid, teks) in enumerate(BARIS):
            f = DIR / f"kasir_{nama}_{i}_raw.mp3"
            if not f.exists():
                asal = v.RAW / f"{lid}.mp3"
                if nama == KANDIDAT[0][0] and asal.exists():
                    shutil.copyfile(asal, f)
                else:
                    if client is None:
                        import runpy

                        from dotenv import load_dotenv

                        load_dotenv(r"D:/PROJECT/video-tanpa-motor/.env")
                        client = runpy.run_path(r"D:/PROJECT/video-tanpa-motor/tools/el_pool.py")["make_client"]()
                    from elevenlabs import VoiceSettings

                    audio = b"".join(client.text_to_speech.convert(
                        voice_id=vid, text=teks, model_id=v.MODEL, language_code="id", output_format="mp3_44100_128",
                        voice_settings=VoiceSettings(stability=0.5, similarity_boost=0.75)))
                    f.write_bytes(audio)
                    print(f"{nama} baris {i + 1}: dibuat ({len(teks)} karakter)")
            klip.append((nama, f))
    # susun: jeda 0,5 detik antarbaris, 1,4 detik antarkandidat
    t, args, parts = 0.4, ["-loglevel", "error", "-y"], []
    for k, (nama, f) in enumerate(klip):
        if k and klip[k - 1][0] != nama:
            t += 0.9
        args += ["-i", str(f)]
        parts.append(f"[{k}:a]adelay=delays={round(t * 1000)}:all=1[d{k}]")
        print(f"{nama:6s} {f.name:24s} mulai {t:5.2f} s")
        t += v.duration(f) + 0.5
    mix = "".join(f"[d{k}]" for k in range(len(klip))) + f"amix=inputs={len(klip)}:normalize=0,apad=whole_dur={t:.2f}[out]"
    v.ffmpeg(*args, "-filter_complex", ";".join(parts) + ";" + mix, "-map", "[out]", "-b:a", "160k", str(HASIL))
    print("audisi:", HASIL.relative_to(v.ROOT), f"{t:.1f} s")
