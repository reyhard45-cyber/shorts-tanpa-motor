"""Dialog dan narasi "Kos Bu Endang" Ep 9 "Seratus Gelas, Nol Rupiah" (naskah 12 Des 2026 di KOS-BU-ENDANG-S1.md:
cerita + info, pola cerita "tuduhan") -> src/videos/kos/voice_ep9.json + out/kos/dialog_preview_ep9.mp3.
Klip suara di public/voice/kos2/ (id diawali "k"; nomor id = nomor baris di naskah, baris 30 kartu akhir tanpa suara).

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos_ep9.py [--dry-run] [--redo k06]

Pemeran Indonesia (v.pakai_pemeran_indo()), Bang Dodi = Budi (dipilih user 13 Des 2026 dari klip audisi). Tokoh "narasi"
= suara latar Apri (Ipin, kecepatan asli): di baris itu mulut Apri di layar tidak digerakkan.
Catatan user sesudah Ep 8: "dialog dibuat lebih dramatis tapi ga alay". Jadi tag emosinya menahan (dingin, pelan,
berbisik), teriak hanya untuk Adit dan Dodi yang pamer, dan jeda sebelum baris berat dibuat lebih panjang.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

v.JSON_OUT = v.ROOT / "src" / "videos" / "kos" / "voice_ep9.json"
v.PREVIEW = v.ROOT / "out" / "kos" / "dialog_preview_ep9.mp3"
v.pakai_pemeran_indo()
v.VOICES["narasi"] = v.VOICES["apri"]
v.WHO_SPEED["narasi"] = 1.0
v.TAIL_S = 3.2         # kartu akhir tips dua detik
v.LINE_SPEED = {}
# Baris narasi yang dibisikkan keluar 4-7 dB lebih pelan dari baris lain (diukur dari campuran akhir, 13 Des 2026).
# Dikeraskan di pengolahan lokal (tanpa panggilan API), masih sedikit di bawah baris biasa supaya tetap terasa pelan.
v.LINE_GAIN = {"k07": 3.0, "k10": 1.5, "k12": 4.5, "k14": 7.0, "k15": 1.0, "k27": 2.0, "k28": 2.5, "k29": 1.0}
# kata Inggris dan singkatan dieja cara Indonesia supaya tidak dibaca huruf per huruf; subtitle dikembalikan
v.SUB_FIX = {"kris.": "QRIS.", "kris,": "QRIS,", "sken": "scan", "laif.": "live.", "Gais...": "Guys..."}

# (id, tokoh, jeda_sebelum_detik, teks). Jeda panjang = adegan tanpa kata (layar live, kode dipindai, rekaman diputar ulang).
v.LINES = [
    # Babak 1: tuduhan
    ("k01", "endang", 0.35, "[cold, measured] Dina sama Apri. Uang masuk... nol."),
    ("k02", "narasi", 0.35, "[quiet disbelief] Hari itu kami jual seratus gelas. Uang yang masuk, nol rupiah. Dan malah kami yang dibilang curang."),
    ("k03", "dodi", 0.30, "[smug, loud] Nol! Berarti tadi gratisan biar keliatan rame. Curang itu, Bu!"),
    ("k04", "endang", 0.35, "[hesitant, then firm] Aturannya uang masuk. Nol mah nol. Coret."),
    ("k05", "adit", 1.90, "[shouting] BANG APRI CURAAANG!"),
    # Babak 2: harga yang dibayar
    ("k06", "narasi", 0.50, "[heavy, low] Padahal hadiahnya sejuta setengah. Pas sama tunggakan kosku, yang batasnya tinggal dua hari."),
    ("k07", "narasi", 0.25, "[guilty] Modalnya tujuh ratus ribu. Diambil dari celengan kedainya Dina."),
    ("k08", "narasi", 0.25, "[matter-of-fact] Aturannya gampang. Bayar cuma boleh pakai kris. Yang uang masuknya paling banyak, menang."),
    ("k09", "narasi", 0.25, "[regretful] Kasirnya aku. Tiap pembeli nunjukin layar berhasil, aku angguk. HP Dina di dalam tas."),
    ("k10", "narasi", 0.80, "[hushed] Dina nggak marah. Dia cuma diam. Itu lebih serem."),
    # Babak 3: misteri
    ("k11", "dodi", 0.40, "[gloating] Sejuta tiga ratus dua puluh! Empat tahun berturut-turut, nih!"),
    ("k12", "narasi", 0.30, "[suspicious, slow] Sejuta tiga ratus. Padahal stannya sepi dari pagi. Bobanya masih setermos."),
    ("k13", "reza", 0.30, "[earnest] Aku tadi beli dua gelas, lho. Nih, buktinya. Berhasil."),
    ("k14", "narasi", 0.30, "[realizing, quietly] Semua orang lihat tulisan berhasil. Aku lihat baris di bawahnya. Nama penerimanya bukan kami."),
    ("k15", "narasi", 0.30, "[tense] Aku cek kode di meja kami. Sudutnya ngelupas. Stikernya dobel."),
    # Babak 4: pembuktian
    ("k16", "apri", 0.80, "[steady, firm] Bu, jangan dicoret dulu. Isti, sken kode ini. Sambil laif."),
    ("k17", "isti", 0.90, "[reading slowly, confused] Bayar ke... Es Boba Bang Dodi?"),
    ("k18", "narasi", 0.30, "[clear, pointed] Tiap bayar pakai kris, nama penerimanya selalu muncul sebelum kita masukin PIN. Hampir nggak ada yang baca."),
    ("k19", "apri", 0.30, "[calm, deliberate] Yang atas punya Bang Dodi. Yang bawah, baru punya kami."),
    ("k20", "dodi", 1.60, "[nervous, defensive] Itu... pembeli gue juga, kali!"),
    ("k21", "endang", 0.40, "[slow, dangerous] Boba kamu delapan ribu, Dodi. Ini kok ada seratus yang sepuluh ribu?"),
    ("k22", "isti", 3.20, "[awkward] Gais... judulnya aku ganti lagi, ya."),
    ("k23", "adit", 0.40, "[shouting] RALAT! BANG DODI YANG CURANG!"),
    # Babak 5: balasan
    ("k24", "endang", 0.50, "[cold, three beats] Dodi. Sejuta. Balikin sekarang."),
    ("k25", "narasi", 0.40, "[relieved, wry] Sejutanya balik saat itu juga. Kali ini aku tunggu HP Dina bunyi dulu, baru aku angguk."),
    ("k26", "endang", 0.40, "[flat, final] Curang itu, Dodi. Coret."),
    ("k27", "dina", 1.30, "[soft, sincere] Ambil semua aja, Pri. Buat bayar kos kamu."),
    ("k28", "narasi", 0.50, "[warm, quiet] Aku ambil separuh. Kamarku bisa dicicil. Kedainya Dina jangan."),
    ("k29", "narasi", 1.50, "[light, wry] Sejak hari itu, tiap bayar pakai kris, namanya aku baca dulu. Keras-keras. Biarin dibilang norak."),
]

if __name__ == "__main__":
    v.main()
