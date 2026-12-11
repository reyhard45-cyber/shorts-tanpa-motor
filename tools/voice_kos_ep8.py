"""Dialog "Kos Bu Endang" Ep 8 "Undangan Nikah" (naskah revisi 11 Des 2026 di KOS-BU-ENDANG-S1.md: info + debat)
-> src/videos/kos/voice_ep8.json + out/kos/dialog_preview_ep8.mp3. Klip suara di public/voice/kos2/ (id diawali "i").

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos_ep8.py [--dry-run] [--redo i06]

Pemeran Indonesia (v.pakai_pemeran_indo()): tiap baris bertag emosi, kata serapan dieja biasa.
Nomor id = nomor baris di naskah (baris 12 kartu akhir).
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

v.JSON_OUT = v.ROOT / "src" / "videos" / "kos" / "voice_ep8.json"
v.PREVIEW = v.ROOT / "out" / "kos" / "dialog_preview_ep8.mp3"
v.pakai_pemeran_indo()
v.TAIL_S = 4.5         # kartu akhir "DIPOTONG atau TETAP BAYAR PENUH?"
v.LINE_SPEED = {}
v.LINE_GAIN = {}
# ".apk" dieja cara Indonesia supaya hurufnya tidak dibaca cara Inggris; subtitle dikembalikan
v.SUB_FIX = {"a-pe-ka.": "A-P-K."}

# (id, tokoh, jeda_sebelum_detik, teks)
v.LINES = [
    # hook: layar HP, WhatsApp dari nomor tak dikenal, file "Undangan Pernikahan.apk", jempol mendekat
    ("i01", "endang", 0.50, "[delighted] Wah, ada undangan nikah. Ibu buka, ah."),
    ("i02", "apri", 0.15, "[shouting, alarmed] BU! Jangan dipencet!"),
    ("i03", "endang", 0.30, "[annoyed] Apa sih, Apri? Bayar kos dulu sana."),
    # zoom ke ujung nama file, ".apk" dilingkari merah
    ("i04", "apri", 0.40, "[urgent] Lihat belakangnya, Bu. Titik a-pe-ka. Itu aplikasi, bukan undangan."),
    ("i05", "apri", 0.40, "[serious] Kalau dipasang, dia bisa baca kode bank Ibu. Tabungan bisa habis."),
    ("i06", "endang", 0.40, "[horrified] Astaga... uang kos setahun Ibu di situ!"),
    # overlay 3 langkah
    ("i07", "apri", 0.50, "[reassuring] Blokir aja nomornya. Kalau terlanjur dipasang, mode pesawat, terus telepon bank."),
    # Bu Endang memblokir nomor itu, lega
    ("i08", "endang", 1.20, "[relieved, warmly] Makasih ya, Apri. Tabungan Ibu selamat."),
    ("i09", "apri", 0.50, "[hopeful] Jadi... tunggakan saya dipotong, Bu?"),
    ("i10", "endang", 0.40, "[flatly] Enak aja. Utang ya tetap utang."),
    # Bu Endang menoleh ke kamera, agak ragu
    ("i11", "endang", 0.90, "[hesitant] Tapi menurut kalian, pantes nggak Ibu potong?"),
]

if __name__ == "__main__":
    v.main()
