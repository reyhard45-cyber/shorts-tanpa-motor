"""Dialog "Kos Bu Endang" Ep 3 "Traktiran Dua Puluh Ribu" (naskah di KOS-BU-ENDANG-S1.md)
-> src/videos/kos/voice_ep3.json + out/kos/dialog_preview_ep3.mp3. Klip suara di public/voice/kos2/ (id diawali "d").

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos_ep3.py [--dry-run] [--redo d06]

Memakai mesin voice_kos2.py (cache, percepatan, timeline). Tiap baris punya tag emosinya sendiri (lihat "Gaya bicara"
di KOS-BU-ENDANG-S1.md). Episode ini tanpa Adit, jadi semua baris dibuat lewat API/Pool (Apri, Dina, Reza).
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

v.JSON_OUT = v.ROOT / "src" / "videos" / "kos" / "voice_ep3.json"
v.PREVIEW = v.ROOT / "out" / "kos" / "dialog_preview_ep3.mp3"
v.ADIT_ENGINE = "manual"
v.TAIL_S = 3.4         # kartu hitam "BAGIAN 4"
v.LINE_SPEED = {"d15": 1.0}   # pertanyaan penutup harus jelas, tidak dipercepat

# (id, tokoh, jeda_sebelum_detik, teks)
v.LINES = [
    # hook: layar kalkulator HP, angka merah
    ("d01", "apri", 0.90, "[whispers] [horrified] Minus dua puluh lima ribu..."),
    # tek-tek: bertiga di bangku depan pagar, malam
    ("d02", "reza", 1.30, "[warmly] Pri, makasih ya udah ngajak. Aku jarang makan bareng teman."),
    ("d03", "apri", 0.35, "[forced cheerfulness] Sama-sama... Mas."),
    # Apri ke penjual, pelan
    ("d04", "apri", 0.80, "[whispers] Bang, punyaku nasi putih aja. Lagi diet."),
    ("d05", "dina", 0.30, "[surprised] Lho, kamu diet?"),
    ("d06", "apri", 0.25, "[flustered] Iya, Din. Diet... ekonomi. Eh, ekonomis! Hemat kalori."),
    ("d07", "reza", 0.40, "[cheerfully] [shouting] Bang, telurnya tambah tiga, ya! Buat Apri juga!"),
    # layar kalkulator: angka merah makin panjang, lalu selesai makan
    ("d09", "reza", 4.30, "[casual] Udah, Pri. Tadi udah aku bayar semua."),
    ("d10", "apri", 0.25, "[indignant] Lho, jangan! Aku kan yang ngajak!"),
    ("d11", "reza", 0.30, "[innocently] Ya udah, kamu bayar es teh aja. Tiga ribu."),
    # Apri bayar, terima kembalian koin; Dina angkat telepon
    ("d12", "dina", 3.00, "[cheerfully] Bentar, ya."),
    # Reza bergeser mendekat
    ("d13", "reza", 1.70, "[whispers] Pri... boleh nanya?"),
    ("d14", "apri", 0.30, "[nervous] A-apa?"),
    # musik putus
    ("d15", "reza", 1.20, "[serious] Kamu suka Dina, ya?"),
]

if __name__ == "__main__":
    v.main()
