"""Dialog dan narasi "Kos Bu Endang" Season 2 Ep 3 "Nenek di Belakang Isti" (naskah versi baru 19 Des 2026 di
KOS-BU-ENDANG-S2.md: penampakan sungguhan, pola "keanehan yang tidak dibongkar") -> src/videos/kos/voice_s2ep3.json +
out/kos/dialog_preview_s2ep3.mp3. Klip suara di public/voice/kos2/ (id diawali "s2c"; nomor id = nomor baris di naskah;
baris 30 kartu akhir tanpa suara).

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos_s2ep3.py [--dry-run] [--redo s2c06]

Riwayat: versi pertama ("Arwah di Live Isti", bola putih = debu bantal) dibuat 19 Des dini hari dan sudah dirender. Malam
harinya user meminta "bolanya ganti penampakan beneran aja", memilih rancangan Emak, dan menyetujui cerita barunya ("oke
gas"). Id klipnya dipakai ulang: baris 3, 6, 13, dan 29 teksnya sama persis, jadi tidak dibuat ulang; 25 baris lain
ditimpa. Tokoh "narasi" = suara latar Apri, kecepatan asli (pilihan user).
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

# `--json nama.json`: tulis linimasa ke file lain dulu (dipakai selagi ada render yang masih membundel voice_s2ep3.json lama)
_json = sys.argv[sys.argv.index("--json") + 1] if "--json" in sys.argv else "voice_s2ep3.json"
v.JSON_OUT = v.ROOT / "src" / "videos" / "kos" / _json
v.PREVIEW = v.ROOT / "out" / "kos" / "dialog_preview_s2ep3.mp3"
v.pakai_pemeran_indo()
v.VOICES["narasi"] = v.VOICES["apri"]
v.WHO_SPEED["narasi"] = 1.0
v.TAIL_S = 3.2         # kartu akhir tips dua detik
v.LINE_SPEED = {}
# Diukur tools/ukur_gain.py (19 Des 2026), diseimbangkan lokal tanpa panggilan API.
# Diukur tools/ukur_gain.py (19 Des 2026, versi baru), diseimbangkan lokal tanpa panggilan API. Bisikan s2c29 diangkat sedikit.
v.LINE_GAIN = {"s2c01": 5.0, "s2c02": 4.0, "s2c05": -4.0, "s2c15": 3.0, "s2c16": 2.0, "s2c18": 1.5, "s2c20": 4.0, "s2c21": -3.0, "s2c29": 1.5}
# kata Inggris dieja cara Indonesia supaya tidak dibaca huruf per huruf; subtitle dikembalikan
v.SUB_FIX = {"laif": "live", "Laif.": "Live.", "laifnya": "live-nya", "Gais...": "Guys...", "gifnya": "gift-nya", "erte.": "RT.", "Hapenya": "HP-nya"}

# (id, tokoh, jeda_sebelum_detik, teks). Jeda antarbaris narasi dibuat rapat (0,25-0,4 detik) kecuali ada adegan di antaranya.
v.LINES = [
    # Babak 1: keanehan (frame pertama: layar live Isti, seorang nenek berdiri diam di belakangnya)
    ("s2c01", "narasi", 0.50, "[hushed, uneasy] Seminggu ini, tiap Isti laif malam, ada nenek-nenek berdiri di belakangnya. Selalu jam sebelas lewat sepuluh."),
    ("s2c02", "narasi", 0.30, "[low, unsettled] Dilihat langsung, nggak ada. Dilihat dari kamera, ada. Senyum terus."),
    ("s2c03", "narasi", 0.30, "[dry, matter-of-fact] Malam pertama, penontonnya naik tiga kali lipat. Malam ketiga, mereka sepakat. Isti nipu."),
    ("s2c04", "adit", 0.60, "[shouting, scared] KAMAR MBAK ISTI ADA NENEK-NENEKNYA!"),
    ("s2c05", "isti", 0.50, "[desperate, pleading] Aku nggak kenal nenek itu, sumpah!"),
    # Babak 2: yang dirugikan
    ("s2c06", "narasi", 0.60, "[matter-of-fact, a bit grim] Akunnya dilaporin rame-rame, gifnya ditahan. Padahal uang kos Isti dari situ."),
    ("s2c07", "endang", 0.70, "[stern, final, three beats] Isti. Laif. Berhenti."),
    ("s2c08", "narasi", 0.40, "[flat, resigned] Kata Bu Endang, kos ini nggak boleh dibilang angker. Jadi laifnya yang harus berhenti."),
    ("s2c09", "dina", 0.60, "[quiet, serious] Isti nggak pernah bohong soal beginian, Pri. Bantuin."),
    # Babak 3: menyelidik
    ("s2c10", "narasi", 0.70, "[thinking aloud, focused] Aku tonton ulang semuanya, aku catat di balik struk. Dia muncul jam sebelas lewat sepuluh, berdirinya di situ-situ aja."),
    ("s2c11", "narasi", 0.35, "[piecing it together] Cuma Rabu dia nggak muncul. Rabu itu hujan deras."),
    ("s2c12", "dina", 0.50, "[uneasy, slow] Dia nggak pernah ngeliatin Isti, lho. Dia ngeliatin jendela terus."),
    ("s2c13", "narasi", 0.30, "[deadpan, brisk] Aku lewatin. Satu-satu dulu."),
    ("s2c14", "narasi", 0.60, "[tense, slowing down] Lensanya aku lap. Hapenya aku ganti pakai punyaku. Neneknya tetep ada. Sekali ini, dia ngeliat ke kamera."),
    ("s2c15", "narasi", 0.80, "[hushed, careful] Aku berdiri di tempat dia berdiri, ngadep ke arah dia ngadep. Jendela."),
    ("s2c16", "narasi", 0.50, "[low, uneasy] Di luar, di bawah jendela itu, ada bangku plastik. Bukan punya kos. Tingginya pas buat ngintip."),
    ("s2c17", "narasi", 0.70, "[slow, chilling realization] Jam sebelas lewat sepuluh itu bukan jamnya si nenek. Itu jam ada orang berdiri di luar jendela Isti."),
    # Babak 4: pembuktian
    ("s2c18", "narasi", 0.90, "[tense, low] Malam Minggu, Isti laif kayak biasa. Kami nunggu di luar, di tempat gelap."),
    ("s2c19", "isti", 0.80, "[whispering, frightened] Gais... neneknya nunjuk jendela."),
    ("s2c20", "narasi", 0.60, "[whispered, tense] Jam sebelas lewat sepuluh, ada yang naik ke bangku itu. Hapenya ditempel ke celah tirai."),
    ("s2c21", "endang", 0.90, "[cold, furious, three beats] Kamu. Turun. Sekarang."),
    ("s2c22", "narasi", 0.90, "[grim, steady] Hapenya penuh rekaman Isti. Dia hafal jamnya, hafal jendelanya. Tahunya dari laif Isti sendiri. Papan nama kos kelihatan di belakangnya."),
    ("s2c23", "isti", 0.80, "[shaken, relieved] Gais... judulnya aku ganti, ya."),
    ("s2c24", "adit", 0.40, "[shouting] RALAT! NENEKNYA NGGAK ADA! YANG ADA TUKANG NGINTIP!"),
    # Babak 5: balasan
    ("s2c25", "endang", 0.80, "[firm, softer at the end] Isti. Laif. Lanjut. Tapi tirainya ditutup, ya."),
    ("s2c26", "narasi", 0.60, "[calm, relieved] Orangnya dibawa ke Pak erte. Laporannya dicabut, gifnya balik. Papan nama kos sekarang nggak kelihatan lagi di kamera."),
    # Ekor
    ("s2c27", "isti", 1.00, "[uneasy, quiet] Bu, terus nenek yang di laif aku itu siapa?"),
    ("s2c28", "endang", 1.40, "[quiet, fond, after a long silence] ...Itu Emak. Itu kamar Emak dulu. Emak mah paling nggak suka ada tamu yang nggak diundang."),
    ("s2c29", "adit", 2.40, "[tiny scared whisper] ...Ralatnya diralat."),
]

if __name__ == "__main__":
    v.main()
