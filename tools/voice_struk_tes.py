"""Suara TES GAYA "Struk dari Besok" (20 Des 2026): adegan pembuka di toko, sekitar 22 detik.
-> src/videos/struk/voice_tes.json + out/struk/dialog_preview_tes.mp3. Klip di public/voice/kos2/ (id diawali "st").

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I -X utf8 tools/voice_struk_tes.py [--dry-run] [--redo st03]

Ini klip untuk menilai gaya baru (wajah yang bergerak, kepala bantal, dialog pendek saling potong), bukan episode.
Narasi dan Apri = Ipin kecepatan asli, seperti Ep 8 ke atas. Kasir tokoh baru: suaranya di sini SEMENTARA
("Reza - Chill, Clear & Confident", kandidat 1 dari out/kos/_suara-coba/audisi_kasir.mp3) sampai user memilih.
Tanpa teriakan dan tanpa huruf besar: masukan user 20 Des 2026 ("terlalu berisik").
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

v.JSON_OUT = v.ROOT / "src" / "videos" / "struk" / "voice_tes.json"
v.PREVIEW = v.ROOT / "out" / "struk" / "dialog_preview_tes.mp3"
v.JSON_OUT.parent.mkdir(parents=True, exist_ok=True)
v.pakai_pemeran_indo()
v.VOICES["narasi"] = v.VOICES["apri"]
v.VOICES["kasir"] = ("2KPPJrKH5OCdxifqqdZe", 0.5)   # Reza - Chill, Clear & Confident (sementara)
v.WHO_SPEED["narasi"] = 1.0
v.WHO_SPEED["kasir"] = 1.0                           # kasir tidak pernah terburu-buru
v.TAIL_S = 1.8
v.LINE_SPEED = {}
# diukur dari campuran pertama (20 Des 2026): baris kasir dan bisikan Apri 3-6 dB lebih pelan dari baris lain
v.LINE_GAIN = {"st03": 3.0, "st05": 1.5, "st06": 3.0, "st07": 1.5, "st08": 2.0}
v.SUB_FIX = {}

# (id, tokoh, jeda_sebelum_detik, teks)
v.LINES = [
    ("st01", "narasi", 0.50, "[dry, matter-of-fact] Aku cuma beli mi instan."),
    ("st02", "apri", 1.40, "[confused, polite] Mas, ini struk siapa?"),
    ("st03", "kasir", 0.70, "[flat, bored, mouth half full] Punya situ."),
    ("st04", "apri", 0.45, "[puzzled, protesting] Saya nggak beli payung."),
    ("st05", "kasir", 0.30, "[flat, deadpan] Belum."),
    ("st06", "apri", 2.20, "[hushed, slowly realizing] ...Ini tanggalnya besok."),
    ("st07", "kasir", 1.30, "[calm, faintly amused] Sekalian besoknya, Mas?"),
    ("st08", "narasi", 2.40, "[quiet, wry] Besoknya, hujan."),
]

if __name__ == "__main__":
    v.main()
