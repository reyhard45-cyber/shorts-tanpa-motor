"""Dialog dan narasi "Kos Bu Endang" Season 2 Ep 2 "Wajah di Tembok" (naskah 18 Des 2026 di KOS-BU-ENDANG-S2.md:
keanehan + info, pola cerita "keanehan") -> src/videos/kos/voice_s2ep2.json + out/kos/dialog_preview_s2ep2.mp3.
Klip suara di public/voice/kos2/ (id diawali "s2b"; nomor id = nomor baris di naskah; baris 30 kartu akhir tanpa suara).

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos_s2ep2.py [--dry-run] [--redo s2b06]

Ditulis tangan seperti S2 Ep 1. Dikerjakan 19 Des 2026 atas perintah user "lanjut sampe ep 3 tanpa nanya dulu"; naskahnya
belum dinilai user baris per baris. Dua perubahan dari naskah awal (masukanku sendiri): Adit menyiram pot sesudah menuang
sirup (baris 16), dan kalimat Isti divariasikan (baris 22). Tokoh "narasi" = suara latar Apri, kecepatan asli (pilihan user).
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

v.JSON_OUT = v.ROOT / "src" / "videos" / "kos" / "voice_s2ep2.json"
v.PREVIEW = v.ROOT / "out" / "kos" / "dialog_preview_s2ep2.mp3"
v.pakai_pemeran_indo()
v.VOICES["narasi"] = v.VOICES["apri"]
v.WHO_SPEED["narasi"] = 1.0
v.TAIL_S = 3.4         # kartu akhir tips dua detik (dua baris penjelasan)
v.LINE_SPEED = {}
# Diukur tools/ukur_gain.py (19 Des 2026), diseimbangkan lokal tanpa panggilan API.
v.LINE_GAIN = {"s2b01": 5.5, "s2b04": -3.0, "s2b11": 4.0, "s2b15": -1.5, "s2b18": 3.5, "s2b19": -3.5, "s2b22": -2.5, "s2b27": 4.5, "s2b29": 2.0}
# kata Inggris dieja cara Indonesia supaya tidak dibaca huruf per huruf; subtitle dikembalikan
v.SUB_FIX = {"laif": "live", "Gais...": "Guys..."}

# (id, tokoh, jeda_sebelum_detik, teks). Jeda antarbaris narasi dibuat rapat (0,25-0,4 detik) kecuali ada adegan di antaranya.
v.LINES = [
    # Babak 1: keanehan (frame pertama: wajah di tembok, setetes air turun dari matanya)
    ("s2b01", "narasi", 0.50, "[hushed, uneasy] Di tembok kamarku muncul wajah. Tiap jam lima sore, matanya netes."),
    ("s2b02", "narasi", 0.25, "[dry] Senin masih samar. Jumat udah kayak pas foto."),
    ("s2b03", "adit", 0.60, "[shouting] KAMAR BANG APRI ADA PENUNGGUNYA!"),
    ("s2b04", "endang", 0.70, "[stern, final, three beats] Apri. Tembok. Ganti."),
    ("s2b05", "narasi", 0.30, "[resigned, bitter] Katanya tembok lembap gara-gara aku jemur baju di kamar. Baru sebulan lunas, aku udah punya utang baru. Empat ratus ribu."),
    # Babak 2: harga yang dibayar
    ("s2b06", "narasi", 0.70, "[tired, wry] Tidur ngadep tembok, takut. Tidur munggungin tembok, lebih takut."),
    ("s2b07", "narasi", 0.30, "[dry, annoyed] Isti laif dari pintu kamarku. Yang nonton tiga ribu. Yang bantuin, nol."),
    ("s2b08", "dina", 0.60, "[calm, practical] Aku nggak ngerti hantu, Pri. Tapi tembok basah, aku ngerti."),
    # Babak 3: menyelidiki
    ("s2b09", "narasi", 0.60, "[explaining, focused] Kata Dina, tempel plastik rapat-rapat, tunggu sehari. Kalau basahnya di luar plastik, itu embun dari kamar. Berarti salahku."),
    ("s2b10", "narasi", 0.50, "[realizing, firm] Besoknya plastiknya basah. Tapi di baliknya. Airnya dateng dari dalem tembok, bukan dari jemuranku."),
    ("s2b11", "narasi", 0.35, "[thinking aloud] Terus aku catat di balik struk, jam berapa dia nangis. Selalu jam lima lewat dikit."),
    ("s2b12", "adit", 0.50, "[spooked, loud whisper] Bang, matanya ngeliatin colokan terus, lho."),
    ("s2b13", "narasi", 0.30, "[deadpan] Aku suruh dia pulang. Yang aku cari sumber air, bukan arah mata."),
    ("s2b14", "narasi", 0.70, "[slow, dawning] Jam lima sore aku keluar, terus nengok ke atas. Tepat di atas tembokku, Bu Endang lagi nyiram anggrek barunya. Segayung penuh."),
    # Babak 4: pembuktian
    ("s2b15", "endang", 0.90, "[demanding] Mana empat ratus ribunya?"),
    ("s2b16", "apri", 0.40, "[calm, confident] Bentar, Bu. Dit, naik. Tuang ini ke pot anggrek Ibu, terus siram segayung."),
    ("s2b17", "narasi", 0.60, "[tense, low] Kalau airnya emang dari pot itu, warnanya ikut turun."),
    ("s2b18", "narasi", 0.80, "[suspenseful, slow] Dua menit. Tiga menit. Terus wajahnya nangis merah."),
    ("s2b19", "endang", 0.50, "[shrieking, terrified] Ya ampun, nangis darah!"),
    ("s2b20", "apri", 0.90, "[deadpan, amused] Manis, Bu. Ini sirup. Dari pot Ibu."),
    ("s2b21", "narasi", 0.60, "[explaining, calm] Airnya masuk dari retakan di bawah pot, turun lewat dalem tembok, keluarnya di kamarku. Tiap sore, pas jam nyiram."),
    ("s2b22", "isti", 0.70, "[awkward] Gais... judulnya aku ganti lagi, ya."),
    ("s2b23", "adit", 0.40, "[shouting] RALAT! ITU AIR POTNYA BU ENDANG!"),
    # Babak 5: balasan
    ("s2b24", "apri", 0.80, "[firm, three beats] Bu Endang. Tembok. Ganti."),
    ("s2b25", "endang", 0.60, "[grudging, then bargaining] Iya, Ibu yang ganti. Tapi sirupnya utang kamu, ya."),
    ("s2b26", "narasi", 0.60, "[light, satisfied] Retakannya ditambal, potnya digeser, temboknya dicat. Yang bayar Bu Endang."),
    # Ekor
    ("s2b27", "narasi", 0.90, "[quiet, uneasy] Kata tukangnya, airnya udah turun sampai dua jari di atas colokan. Colokan tempat aku ngecas tiap malem."),
    ("s2b28", "endang", 1.50, "[matter-of-fact, fond] Almarhum Emak mah gitu. Dulu kalau ada yang bocor di kos ini, dia yang tahu duluan."),
    ("s2b29", "adit", 1.30, "[tiny scared whisper] ...Ralatnya diralat."),
]

if __name__ == "__main__":
    v.main()
