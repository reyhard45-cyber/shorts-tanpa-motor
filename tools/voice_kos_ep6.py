"""Dialog "Kos Bu Endang" Ep 6 "Saweran" (naskah revisi 11 Des 2026 di KOS-BU-ENDANG-S1.md: debat)
-> src/videos/kos/voice_ep6.json + out/kos/dialog_preview_ep6.mp3. Klip suara di public/voice/kos2/ (id diawali "g").

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos_ep6.py [--dry-run] [--redo g06]

Pemeran Indonesia (v.pakai_pemeran_indo()): tiap baris bertag emosi, kata serapan dieja biasa. Pengecualian yang dieja
cara Indonesia supaya tidak dibaca huruf per huruf: "Gais" (Guys) dan "laif-in" (live-in); subtitle dikembalikan
lewat SUB_FIX. Nomor id = nomor baris di naskah (baris 4 montase tanpa dialog, baris 12 kartu akhir).
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

v.JSON_OUT = v.ROOT / "src" / "videos" / "kos" / "voice_ep6.json"
v.PREVIEW = v.ROOT / "out" / "kos" / "dialog_preview_ep6.mp3"
v.pakai_pemeran_indo()
# Isti: suara SEMENTARA (kandidat 1 dari out/kos/_suara-coba/audisi_isti.mp3: Zulfa, Aita, Zulsyifah) sampai pemilik
# channel memilih. Sesudah dipilih, pindahkan ke PEMERAN_INDO di voice_kos2.py.
v.VOICES["isti"] = ("qXOoUJU1h7AiwSe4ltRA", 0.5)   # Zulfa - Upbeat
v.TAIL_S = 4.0         # kartu akhir "Yang punya AKUN atau yang KERJA?"
v.LINE_SPEED = {}
v.LINE_GAIN = {}
v.SUB_FIX = {"Gais,": "Guys,", "laif-in": "live-in"}

# (id, tokoh, jeda_sebelum_detik, teks)
v.LINES = [
    # hook: layar HP "Saweran live: Rp220.000", lalu Isti dan Apri rebutan HP di teras, Apri basah kuyup
    ("g01", "isti", 1.00, "[cheerfully] Dua ratus buat aku, dua puluh buat kamu. Adil, kan?"),
    ("g02", "apri", 0.30, "[indignant] Adil dari mana, Is? Yang hujan-hujanan kan aku!"),
    # "1 jam sebelumnya...": langit gelap, petir. Isti live, Apri memegang kardus jasa
    ("g03", "isti", 1.50, "[excited] Gais, Apri buka jasa angkat jemuran, nih! Sawer dong!"),
    # montase hujan tanpa dialog, lalu gerak lambat: yang terambil daster Bu Endang
    ("g05", "apri", 6.40, "[confused] Ini bukan celemeknya Dina, ya?"),
    # kembali ke sekarang
    ("g06", "isti", 1.30, "[matter-of-fact] Akunnya punyaku, Pri. Penontonnya juga penontonku."),
    ("g07", "apri", 0.30, "[protesting] Lha, kalau nggak ada aku, kamu mau laif-in apa?"),
    # Dina datang membawa handuk
    ("g08", "dina", 1.60, "[warmly] Apri, aku udah lihat video kamu."),
    ("g09", "apri", 0.30, "[panicked] Yang daster itu? Bisa aku jelasin, Din!"),
    ("g10", "dina", 0.40, "[amused] Bukan itu. Aku butuh partner yang nggak gengsian. Mau ikut lomba kopi, nggak?"),
    # Isti menyelip di antara mereka, menoleh ke kamera
    ("g11", "isti", 0.90, "[curious] Eh, bentar. Menurut kalian, yang adil bagi berapa-berapa?"),
]

if __name__ == "__main__":
    v.main()
