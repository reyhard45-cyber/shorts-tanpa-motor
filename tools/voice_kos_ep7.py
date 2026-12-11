"""Dialog "Kos Bu Endang" Ep 7 "Modal Segelas Kopi" (naskah revisi 11 Des 2026 di KOS-BU-ENDANG-S1.md: info)
-> src/videos/kos/voice_ep7.json + out/kos/dialog_preview_ep7.mp3. Klip suara di public/voice/kos2/ (id diawali "h").

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos_ep7.py [--dry-run] [--redo h06]

Pemeran Indonesia (v.pakai_pemeran_indo()): tiap baris bertag emosi, kata serapan dieja biasa.
Nomor id = nomor baris di naskah (baris 11 kartu akhir).
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

v.JSON_OUT = v.ROOT / "src" / "videos" / "kos" / "voice_ep7.json"
v.PREVIEW = v.ROOT / "out" / "kos" / "dialog_preview_ep7.mp3"
v.pakai_pemeran_indo()
v.TAIL_S = 4.0         # kartu akhir "Es kopi susu di kotamu berapa?"
v.LINE_SPEED = {}
v.LINE_GAIN = {}
v.SUB_FIX = {}

# (id, tokoh, jeda_sebelum_detik, teks)
v.LINES = [
    # hook: close-up segelas es kopi susu berlabel "Rp12.000", teks "Modalnya berapa?"
    ("h01", "dina", 0.50, "[playfully] Es kopi susu dijual dua belas ribu. Coba tebak, modalnya berapa?"),
    ("h02", "apri", 0.30, "[confident] Sepuluh ribu, lah. Untungnya dua ribu."),
    # Dina menunjuk poster lomba di pagar
    ("h03", "dina", 0.40, "[amused] Salah. Sini, aku ajarin hitungannya buat lomba."),
    # rincian modal muncul satu-satu di samping gelas
    ("h04", "dina", 0.90, "[explaining] Kopi, susu, gula aren, es, sama gelasnya. Totalnya sekitar tujuh ribu."),
    ("h05", "apri", 0.50, "[excited] Untung lima ribu segelas? Seratus gelas, lima ratus ribu, dong!"),
    ("h06", "dina", 0.40, "[gently] Belum, Pri. Itu belum sewa tempat, listrik, sama gaji."),
    # Dina menatap celengan "KEDAI"
    ("h07", "dina", 0.80, "[teasing] Makanya aku nabung dulu. Nggak mau nunggak kayak kamu."),
    ("h08", "apri", 0.60, "[deadpan] Kok aku yang kena."),
    # Apri salah tingkah, es tehnya tumpah ke gelas kopi. Dina mencicip.
    ("h09", "dina", 2.60, "[surprised] Eh, bentar. Ini, kok enak, ya?"),
    # Apri pura-pura sengaja; Dina menoleh ke kamera sambil mengangkat gelas
    ("h10", "dina", 1.60, "[cheerfully] Di tempat kalian, es kopi susu segelas berapa?"),
]

if __name__ == "__main__":
    v.main()
