"""Dialog dan narasi "Kos Bu Endang" Ep 8 "Dituduh Maling" (naskah 12 Des 2026 di KOS-BU-ENDANG-S1.md: cerita + info,
pola cerita "tuduhan") -> src/videos/kos/voice_ep8.json + out/kos/dialog_preview_ep8.mp3.
Klip suara di public/voice/kos2/ (id diawali "j"; klip "i" milik Ep 8 versi lama "Undangan Nikah", commit abe8765).

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos_ep8.py [--dry-run] [--redo j06]

Pemeran Indonesia (v.pakai_pemeran_indo()): tiap baris bertag emosi. Tokoh "narasi" = suara latar Apri (Ipin, kecepatan
asli): di baris itu mulut Apri di layar tidak digerakkan. Nomor id = nomor baris di naskah (15 dan 33 tanpa suara).
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

v.JSON_OUT = v.ROOT / "src" / "videos" / "kos" / "voice_ep8.json"
v.PREVIEW = v.ROOT / "out" / "kos" / "dialog_preview_ep8.mp3"
v.pakai_pemeran_indo()
v.VOICES["narasi"] = v.VOICES["apri"]
v.WHO_SPEED["narasi"] = 1.0
v.TAIL_S = 3.4         # lampu kamar padam, lalu kartu akhir tips dua detik
v.LINE_SPEED = {}
v.LINE_GAIN = {}
# kata Inggris dieja cara Indonesia supaya tidak dibaca huruf per huruf; subtitle dikembalikan
v.SUB_FIX = {"laif.": "live.", "fail": "file", "Gais...": "Guys..."}

# (id, tokoh, jeda_sebelum_detik, teks)
v.LINES = [
    # Babak 1: tuduhan
    ("j01", "endang", 0.35, "[cold, sharp] Apri. Maling. Angkat koper."),
    ("j02", "narasi", 0.35, "[wry] Rekening Bu Endang kebobolan dua juta. Dan satu kos sepakat, malingnya aku."),
    ("j03", "narasi", 0.20, "[matter-of-fact] Kemarin aku memang megang HP-nya. Disuruh benerin WiFi."),
    ("j04", "narasi", 0.20, "[dry] Dan aku nunggak kos tiga bulan. Cocok jadi tersangka."),
    ("j05", "endang", 0.30, "[accusing] Kamu pasti ngintip PIN Ibu!"),
    ("j06", "narasi", 0.25, "[deadpan] Isti langsung laif."),
    ("j07", "adit", 0.30, "[shouting] BANG APRI MALIIING!"),
    # Babak 2: harga yang dibayar
    ("j08", "endang", 0.50, "[stern] Ganti dua juta malam ini. Atau keluar."),
    ("j09", "narasi", 0.60, "[softly] Yang belain aku cuma Dina. Dia turun bawa celengan kedainya."),
    ("j10", "dina", 0.40, "[firm, calm] Ini lima ratus ribu, Bu. Jaminan. Kasih dia tiga hari."),
    ("j11", "narasi", 0.40, "[moved, quietly] Tabungan kedainya. Buat nalangin orang yang bayar kos aja belum sanggup."),
    ("j12", "narasi", 0.30, "[weary] Tiga hari aku jadi maling satu kos. Tiap aku lewat, pintu dikunci dobel."),
    # Babak 3: misteri
    ("j13", "narasi", 0.50, "[puzzled] Hari ketiga, saldonya berkurang lagi. Padahal HP-nya nggak pernah aku sentuh."),
    ("j14", "endang", 0.30, "[shouting] Pasti dia punya komplotan!"),
    ("j16", "narasi", 2.20, "[hushed, suspenseful] Malam itu aku nggak bisa tidur. Jam dua pagi, HP Bu Endang nyala sendiri. Kode OTP. Siapa yang minta kode bank jam segini?"),
    ("j17", "narasi", 0.30, "[realizing] Aku jadi inget. Minggu lalu dia pamer undangan nikah di WA. Katanya, dibuka kok nggak muncul apa-apa."),
    # Babak 4: pembuktian
    ("j18", "narasi", 0.50, "[grim] Malam keempat, semua dikumpulin lagi. Acaranya, aku angkat koper."),
    ("j19", "apri", 0.40, "[calm, steady] Bu, sebelum saya pergi, buka Setelan di HP Ibu. Ibu sendiri yang pegang."),
    ("j20", "narasi", 0.30, "[explaining] Setelan. Izin aplikasi. SMS. Di situ kelihatan aplikasi apa aja yang boleh baca SMS."),
    ("j21", "narasi", 0.25, "[pointed] Ada satu yang namanya Undangan Pernikahan. Persis fail yang dia buka minggu lalu."),
    ("j22", "endang", 0.30, "[defensive] Itu mah undangan, bukan aplikasi!"),
    ("j23", "apri", 0.30, "[calm] Undangan nggak minta izin baca SMS, Bu."),
    ("j24", "narasi", 0.30, "[explaining, serious] Kode bank masuk lewat SMS. Aplikasi itu yang nerusin ke malingnya. Yang masang, jempol Bu Endang sendiri."),
    ("j25", "isti", 0.80, "[awkward] Gais... judulnya aku ganti, ya."),
    ("j26", "adit", 0.40, "[shouting] RALAT! BU ENDANG YANG MASANG SENDIRI!"),
    # Babak 5: balasan
    ("j27", "narasi", 0.40, "[brisk] Mode pesawat. Hapus aplikasinya. Telepon bank dari HP Dina. Uang yang hilang nggak balik, tapi sisanya selamat."),
    ("j28", "apri", 0.50, "[firm] Bu Endang. Maaf. Satu kata."),
    ("j29", "endang", 0.70, "[small voice, reluctant] ...Maaf, Apri."),
    ("j30", "narasi", 0.40, "[warmly] Lima ratus ribunya Dina balik ke celengan malam itu juga."),
    ("j31", "endang", 0.50, "[matter-of-fact] Tapi tunggakan tetap, ya."),
    ("j32", "narasi", 0.60, "[content, sleepy] Malam itu aku tidur nyenyak. Masih nunggak. Tapi bukan maling."),
]

if __name__ == "__main__":
    v.main()
