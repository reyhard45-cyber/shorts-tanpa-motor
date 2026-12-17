"""Dialog dan narasi "Kos Bu Endang" Ep 10 "Udah Ada yang Bayar" (naskah 12 Des 2026 di KOS-BU-ENDANG-S1.md:
cerita + info, pola cerita "tuduhan" yang dibalik) -> src/videos/kos/voice_ep10.json + out/kos/dialog_preview_ep10.mp3.
Klip suara di public/voice/kos2/ (id diawali "l"; nomor id = nomor baris di naskah, baris 34 kartu akhir tanpa suara).

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos_ep10.py [--dry-run] [--redo l06]

Pemeran Indonesia (v.pakai_pemeran_indo()); semua tokoh sudah punya suara. Tokoh "narasi" = suara latar Apri (Ipin,
kecepatan asli): di baris itu mulut Apri di layar tidak digerakkan.
Catatan user sesudah Ep 8: "dialog dibuat lebih dramatis tapi ga alay". Tag emosinya menahan (pelan, getir, malu),
teriak hanya untuk Adit, dan jeda sebelum baris berat dibuat lebih panjang.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

v.JSON_OUT = v.ROOT / "src" / "videos" / "kos" / "voice_ep10.json"
v.PREVIEW = v.ROOT / "out" / "kos" / "dialog_preview_ep10.mp3"
v.pakai_pemeran_indo()
v.VOICES["narasi"] = v.VOICES["apri"]
v.WHO_SPEED["narasi"] = 1.0
v.TAIL_S = 3.2         # kartu akhir tips dua detik
v.LINE_SPEED = {}
# Baris yang keluar 3-9 dB lebih pelan dari baris lain (diukur dari campuran akhir, 17 Des 2026). Dikeraskan di
# pengolahan lokal, tanpa panggilan API; "Maaf, Za." (l25) sengaja tetap sedikit lebih pelan.
v.LINE_GAIN = {"l05": 2.5, "l06": 5.0, "l10": 2.5, "l12": 1.5, "l14": 2.0, "l15": 2.0, "l17": 5.5, "l23": 5.5, "l24": 2.0, "l25": 4.0,
               "l29": 2.0, "l30": 2.5, "l31": 2.5, "l33": 2.0}
# kata Inggris dieja cara Indonesia supaya tidak dibaca huruf per huruf; subtitle dikembalikan
v.SUB_FIX = {"laif.": "live.", "Gais...": "Guys..."}

# (id, tokoh, jeda_sebelum_detik, teks). Jeda panjang = adegan tanpa kata (koper ditutup, kuitansi dibuka, Apri menunduk).
v.LINES = [
    # Babak 1: ditolak
    ("l01", "endang", 0.35, "[firm, unbothered] Nggak usah, Apri. Kamar kamu udah ada yang bayar."),
    ("l02", "narasi", 0.35, "[stunned, quiet] Pagi itu aku bawa tujuh ratus lima puluh ribu buat nyicil tunggakan. Bu Endang nolak. Katanya, kamarku udah ada yang bayar."),
    ("l03", "apri", 0.30, "[urgent, worried] Siapa yang bayar, Bu?"),
    ("l04", "endang", 0.25, "[breezy, teasing] Rahasia. Ibu udah janji. Ibu ke pasar dulu!"),
    ("l05", "narasi", 0.60, "[uneasy, remembering] Aku langsung inget. Bu Endang pernah bilang, kamarku udah ada yang nanya. Yang ganteng itu."),
    ("l06", "narasi", 0.30, "[suspicious, low] Semalam aku juga lihat dia ngasih amplop ke Bu Endang. Sambil nunjuk kamarku."),
    ("l07", "narasi", 0.30, "[bitter, jealous] Reza. Ganteng, wangi, tiap hari bareng Dina. Sekarang kamarku juga dia ambil."),
    # Babak 2: harga yang dibayar
    ("l08", "narasi", 0.90, "[defeated, quiet] Jadi aku beres-beres. Ternyata hidupku muat di satu koper."),
    ("l09", "adit", 0.70, "[shouting] BANG APRI DIUSIR! KAMARNYA DIBELI BANG REZA!"),
    ("l10", "narasi", 0.40, "[dry, tired] Adit nyebarin. Isti laif. Lima menit kemudian, satu kos udah di halaman."),
    # Babak 3: tuduhan
    ("l11", "reza", 0.60, "[cheerful, then puzzled] Pagi! Eh... kok rame?"),
    ("l12", "apri", 0.50, "[cold, hurt] Kamarku udah kamu bayar, kan? Nih, kuncinya sekalian."),
    ("l13", "reza", 0.40, "[flustered] Lho, kok tahu? Aduh... aku kan udah minta dirahasiain."),
    ("l14", "narasi", 0.40, "[grim, certain] Dia nggak nyangkal. Buatku itu udah cukup."),
    ("l15", "apri", 0.30, "[bitter, pointed] Ganteng doang. Ngerebut kamar orang diem-diem."),
    # Babak 4: pembuktian
    ("l16", "endang", 1.00, "[startled, loud] Aya naon ieu teh? Kok koper di luar?"),
    ("l17", "apri", 0.30, "[sullen] Kan kamar saya udah dibayar Reza, Bu."),
    ("l18", "endang", 0.30, "[exasperated] Iya, dibayar. Tunggakan kamu! Baca, tuh."),
    ("l19", "narasi", 1.30, "[slow, sinking realization] Kuitansi. Tiga baris. Dari siapa, berapa, buat apa. Baris ketiga itu yang nggak pernah aku tanya."),
    ("l20", "narasi", 0.40, "[clear, pointed] Udah ada yang bayar itu bisa berarti apa aja. Kuitansi nggak."),
    ("l21", "isti", 1.00, "[awkward] Gais... judulnya aku ganti lagi."),
    ("l22", "adit", 0.40, "[shouting] RALAT! BANG APRI NGGAK DIUSIR! DIBAYARIN!"),
    # Babak 5: balasan
    ("l23", "narasi", 0.80, "[ashamed, quiet] Minggu lalu aku yang dituduh. Sekarang aku yang nuduh. Ternyata dua-duanya nggak enak."),
    ("l24", "endang", 0.50, "[cold, three beats] Apri. Minta maaf. Sekarang."),   # 17 Des 2026: user menilai "Apri. Maaf. Satu kata." janggal
    ("l25", "apri", 1.30, "[small, ashamed] Maaf, Za."),
    ("l26", "apri", 0.50, "[defensive, proud] Tapi kenapa nggak bilang, sih? Aku bukan pengemis."),
    ("l27", "reza", 0.40, "[sincere, simple] Aku cuma nggak mau kamu diusir. Kata Dina, kamu orang baik."),
    ("l28", "dina", 0.60, "[gentle, amused] Udah, Pri. Reza emang gitu. Namanya juga sepupuku."),
    ("l29", "narasi", 1.30, "[flat, stunned] Sepupu. Selama ini aku cemburu sama sepupunya."),
    ("l30", "apri", 0.60, "[steady, earnest] Nih, tujuh ratus lima puluh dulu. Sisanya aku cicil. Utang ya utang."),
    ("l31", "apri", 0.60, "[deadpan] Terus, kuitansinya mana?"),
    ("l32", "endang", 0.30, "[businesslike] Pakai punya Ibu. Selembar seribu, ya."),
    ("l33", "narasi", 0.80, "[light, wry] Tunggakanku ke Bu Endang lunas. Sekarang nunggaknya ke sepupunya Dina. Tapi kali ini, ada kuitansinya."),
]

if __name__ == "__main__":
    v.main()
