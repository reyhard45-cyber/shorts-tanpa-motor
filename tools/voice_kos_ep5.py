"""Dialog "Kos Bu Endang" Ep 5 "Token Listrik" (naskah revisi 11 Des 2026 di KOS-BU-ENDANG-S1.md: info + debat)
-> src/videos/kos/voice_ep5.json + out/kos/dialog_preview_ep5.mp3. Klip suara di public/voice/kos2/ (id diawali "f").

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos_ep5.py [--dry-run] [--redo f06]

Episode pertama dengan PEMERAN INDONESIA (v.pakai_pemeran_indo(), lihat voice_kos2.py): tiap baris bertag emosi,
kata serapan dieja biasa. Pengecualian: "magic com" ditulis "mejik kom" supaya tidak dibaca "ma-gik"; subtitle
dikembalikan lewat SUB_FIX. Nomor id = nomor baris di naskah (baris 3 dan 12 tanpa dialog).
Aturan format baru: dialog maksimal sekitar 480 huruf supaya episodenya di bawah 60 detik.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

v.JSON_OUT = v.ROOT / "src" / "videos" / "kos" / "voice_ep5.json"
v.PREVIEW = v.ROOT / "out" / "kos" / "dialog_preview_ep5.mp3"
v.pakai_pemeran_indo()
v.TAIL_S = 4.0         # kartu akhir "BAGI RATA atau SESUAI PEMAKAIAN?"
v.LINE_SPEED = {}
v.LINE_GAIN = {}
v.SUB_FIX = {"mejik": "magic", "kom": "com"}

# (id, tokoh, jeda_sebelum_detik, teks)
v.LINES = [
    # hook: gelap total, tit... tit... tit..., meteran "SISA 0,00 kWh", senter menyorot Bu Endang dari bawah
    ("f01", "endang", 1.60, "[annoyed] Token baru diisi seminggu lalu, lho! Siapa nih yang boros?!"),
    # senter pindah ke Apri yang memeluk laptop
    ("f02", "apri", 0.60, "[defensive] Kok semuanya ngeliatin aku, sih?"),
    # centong menunjuk laptop dan kipas, senter menyapu papan "USUL NAMA WIFI"; Dina datang membalik kipas
    ("f04", "dina", 2.60, "[calmly] Sabar, Bu. Kita hitung aja, ya. Watt-nya ada di stiker alatnya."),
    # papan hitung: cas HP, laptop, kipas
    ("f05", "dina", 1.00, "[matter-of-fact] Laptop sama kipasnya Apri, sebulan sekitar empat puluh ribu."),
    # senter ke magic com di dapur
    ("f06", "dina", 0.90, "[amused] Nah, mejik kom yang hangatnya nyala terus ini, sebulan lima puluh ribuan."),
    ("f07", "apri", 0.50, "[smug] Wah. Itu punya siapa, ya, Bu?"),
    ("f08", "endang", 0.60, "[sheepish] Nasi Ibu kan harus anget, atuh."),
    ("f09", "endang", 0.50, "[brisk] Ya udah! Mulai sekarang listrik dibagi rata aja!"),
    ("f10", "apri", 0.25, "[protesting] Lho, Bu! Yang paling boros kan Ibu!"),
    # Bu Endang menoleh ke kamera, centong menunjuk penonton
    ("f11", "endang", 0.70, "[curious] Menurut kalian? Bagi rata, atau sesuai pemakaian?"),
]

if __name__ == "__main__":
    v.main()
