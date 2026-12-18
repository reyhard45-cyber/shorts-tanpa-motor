"""Dialog dan narasi "Kos Bu Endang" Season 2 Ep 3 "Arwah di Live Isti" (naskah 18 Des 2026 di KOS-BU-ENDANG-S2.md:
keanehan + info, pola cerita "keanehan") -> src/videos/kos/voice_s2ep3.json + out/kos/dialog_preview_s2ep3.mp3.
Klip suara di public/voice/kos2/ (id diawali "s2c"; nomor id = nomor baris di naskah; baris 30 kartu akhir tanpa suara).

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos_s2ep3.py [--dry-run] [--redo s2c06]

Ditulis tangan seperti S2 Ep 1-2. Dikerjakan 19 Des 2026 atas perintah user "lanjut sampe ep 3 tanpa nanya dulu"; naskahnya
belum dinilai user baris per baris. Satu perubahan dari naskah awal (masukanku sendiri): kalimat Isti di baris 21
divariasikan. Tokoh "narasi" = suara latar Apri, kecepatan asli (pilihan user).
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

v.JSON_OUT = v.ROOT / "src" / "videos" / "kos" / "voice_s2ep3.json"
v.PREVIEW = v.ROOT / "out" / "kos" / "dialog_preview_s2ep3.mp3"
v.pakai_pemeran_indo()
v.VOICES["narasi"] = v.VOICES["apri"]
v.WHO_SPEED["narasi"] = 1.0
v.TAIL_S = 3.2         # kartu akhir tips dua detik
v.LINE_SPEED = {}
# Diukur tools/ukur_gain.py (19 Des 2026), diseimbangkan lokal tanpa panggilan API.
v.LINE_GAIN = {"s2c01": 5.5, "s2c05": -3.0, "s2c17": 1.5, "s2c18": -2.5, "s2c20": 3.5, "s2c21": -3.0, "s2c29": 1.5}
# kata Inggris dieja cara Indonesia supaya tidak dibaca huruf per huruf; subtitle dikembalikan
v.SUB_FIX = {"laif": "live", "Gais,": "Guys,", "Gais...": "Guys...", "gifnya": "gift-nya", "lait.": "light.", "erte.": "RT."}

# (id, tokoh, jeda_sebelum_detik, teks). Jeda antarbaris narasi dibuat rapat (0,25-0,4 detik) kecuali ada adegan di antaranya.
v.LINES = [
    # Babak 1: keanehan (frame pertama: layar live Isti, bola putih melayang di belakangnya)
    ("s2c01", "narasi", 0.50, "[hushed, uneasy] Seminggu ini, tiap Isti laif malam, ada bola putih melayang di belakangnya. Selalu sekitar jam sebelas."),
    ("s2c02", "narasi", 0.25, "[flat, puzzled] Dilihat langsung, nggak ada. Dilihat dari kamera, ada."),
    ("s2c03", "narasi", 0.30, "[dry, matter-of-fact] Malam pertama, penontonnya naik tiga kali lipat. Malam ketiga, mereka sepakat. Isti nipu."),
    ("s2c04", "adit", 0.60, "[shouting] MBAK ISTI JUALAN HANTU PALSU!"),
    ("s2c05", "isti", 0.50, "[desperate, pleading] Aku nggak pake efek apa-apa, sumpah!"),
    # Babak 2: harga yang dibayar
    ("s2c06", "narasi", 0.60, "[matter-of-fact, a bit grim] Akunnya dilaporin rame-rame, gifnya ditahan. Padahal uang kos Isti dari situ."),
    ("s2c07", "narasi", 0.35, "[confiding, smug] Jujur, aku agak menikmati. Biasanya Isti yang bikin judul soal orang. Sekarang orang yang bikin judul soal Isti."),
    ("s2c08", "endang", 0.70, "[gleeful, businesslike, three beats] Kos angker. Viral. Sewa naik."),
    ("s2c09", "dina", 0.60, "[dry, nudging] Sewamu ikut naik, lho, Pri. Bantuin."),
    # Babak 3: menyelidiki
    ("s2c10", "narasi", 0.70, "[thinking aloud, focused] Aku tonton ulang semuanya, aku catat di balik struk. Bolanya rame-rame dateng jam sebelas lewat sepuluhan. Cuma Rabu yang sepi."),
    ("s2c11", "narasi", 0.35, "[piecing it together] Rabu itu hujan, jendelanya ditutup. Malam lain, bolanya selalu dateng dari arah jendela, hanyut kayak kebawa angin."),
    ("s2c12", "dina", 0.50, "[curious, slow] Yang satu ini kok nggak ikut hanyut, ya? Nempel terus di pundak Isti."),
    ("s2c13", "narasi", 0.30, "[deadpan, brisk] Aku lewatin. Satu-satu dulu."),
    ("s2c14", "narasi", 0.60, "[amused, dry] Aku tepuk tangan berbedak di depan kameranya. Layarnya langsung penuh arwah."),
    ("s2c15", "narasi", 0.40, "[explaining, calm] Debu yang deket banget sama lensa, kalau kena lampu, jadinya bola putih. Isti baru seminggu pake ring lait. Tinggal cari, debu siapa."),
    ("s2c16", "narasi", 0.70, "[slow, sinking realization] Jendela Isti sebelahan sama jendelaku. Dan jam sebelas lewat sepuluh itu jam aku nepuk bantal sebelum tidur."),
    # Babak 4: pembuktian
    ("s2c17", "narasi", 0.90, "[tense, low] Malam Minggu Isti laif klarifikasi. Yang nonton lima ribu, dan semuanya udah siap marah."),
    ("s2c18", "isti", 0.50, "[nervous, then commanding] Gais, liat layarnya. Mas Apri, sekarang!"),
    ("s2c19", "narasi", 0.70, "[deadpan] Aku tepuk bantalku. Sekali."),
    ("s2c20", "narasi", 1.10, "[dry, awed] Arwahnya dateng satu erte."),
    ("s2c21", "isti", 0.80, "[relieved, laughing a little] Gais... judulnya aku ganti sendiri, ya."),
    ("s2c22", "adit", 0.40, "[shouting] RALAT! HANTUNYA BANTAL BANG APRI!"),
    # Babak 5: balasan
    ("s2c23", "endang", 0.80, "[stern, disgusted, three beats] Apri. Bantal. Cuci."),
    ("s2c24", "apri", 0.50, "[defensive, fond] Ini bantal dari pertama ngekos, Bu. Belum pernah kena air."),
    ("s2c25", "narasi", 0.70, "[light, wry] Laporannya dicabut, gifnya balik. Aku dapet sarung bantal baru, sama julukan baru. Mas Bantal."),
    ("s2c26", "narasi", 0.40, "[satisfied, dry] Sewa nggak jadi naik. Kosnya nggak angker. Yang angker bantalku."),
    # Ekor
    ("s2c27", "isti", 1.00, "[uneasy, quiet] Mas, Rabu kan jendelanya ditutup. Tapi yang di pundak ini tetep ada."),
    ("s2c28", "endang", 1.40, "[matter-of-fact, fond] Itu kamar almarhum Emak dulu. Emak mah seneng ditemenin ngobrol sampe malem."),
    ("s2c29", "adit", 2.40, "[tiny scared whisper] ...Ralatnya diralat."),
]

if __name__ == "__main__":
    v.main()
