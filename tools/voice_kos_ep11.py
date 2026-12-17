"""Dialog dan narasi "Kos Bu Endang" Ep 11 "Lowongan dari Bandung" (naskah 12 Des 2026 di KOS-BU-ENDANG-S1.md:
cerita + info, pola cerita "tuduhan", FINAL Season 1) -> src/videos/kos/voice_ep11.json + out/kos/dialog_preview_ep11.mp3.
Klip suara di public/voice/kos2/ (id diawali "m"; nomor id = nomor baris di naskah; baris 21 adegan hening, baris 35
kartu akhir tanpa suara).

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos_ep11.py [--dry-run] [--redo m06]

Satu episode utuh (keputusan 16-17 Des 2026: tidak dipecah). Hitungan 17 Des 2026: 1.918 huruf ucapan akan jatuh di
sekitar 2:57, terlalu mepet batas 3 menit Shorts, jadi narasi baris 16 tidak dibuat (gambar teras dan jam 20.55 sudah
bercerita). Kalau masih lewat 2:55 setelah diukur, kalimat terakhir baris 9 dijadikan teks di layar.
Tokoh "narasi" = suara latar Apri (Ipin, kecepatan asli). Tokoh baru "pegawai" (2 baris, di telepon) = Velora, dipilih
user 17 Des 2026 dari klip audisi. User: "1 cocok tapi masih kaku nada bicaranya", lalu memilih "Versi B": kata-katanya
dibuat seperti orang ngobrol dan stability 0.35. Dua klipnya diberi efek telepon (tools/efek_telepon.py) sesudah dibuat.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

v.JSON_OUT = v.ROOT / "src" / "videos" / "kos" / "voice_ep11.json"
v.PREVIEW = v.ROOT / "out" / "kos" / "dialog_preview_ep11.mp3"
v.pakai_pemeran_indo()
v.VOICES["narasi"] = v.VOICES["apri"]
v.WHO_SPEED["narasi"] = 1.0
v.TAIL_S = 4.4         # kartu akhir tips dua detik, lalu "SEASON 1 SELESAI"
v.LINE_SPEED = {}
# Diukur dari campuran akhir (17 Des 2026): baris yang dibisikkan keluar 3-8 dB lebih pelan dari baris lain, dan suara
# telepon pegawai 5 dB lebih keras. Diseimbangkan di pengolahan lokal, tanpa panggilan API.
v.LINE_GAIN = {"m01": 4.0, "m05": 5.0, "m07": 1.5, "m11": 4.5, "m12": 2.5, "m13": 5.0, "m19": 1.5, "m25": 1.5, "m26": 3.0,
               "m31": 2.0, "m34": 2.0, "m18": -4.5, "m20": -4.5}
# kata Inggris dieja cara Indonesia supaya tidak dibaca huruf per huruf; subtitle dikembalikan
v.SUB_FIX = {"imelnya": "emailnya", "Gais...": "Guys..."}

# (id, tokoh, jeda_sebelum_detik, teks). Jeda panjang = adegan tanpa kata (pintu tertutup, nada sambung, teras hening).
v.LINES = [
    # Babak 1: tuduhan
    ("m01", "dina", 0.35, "[hurt, quiet] Kamu nggak pengen aku maju, ya, Pri?"),
    ("m02", "narasi", 0.40, "[heavy, restrained] Dina diterima kerja di Bandung. Gajinya enam setengah juta. Cuma aku yang bilang jangan berangkat, dan aku langsung jadi orang jahatnya."),
    ("m03", "endang", 0.35, "[scolding] Kamu mah nggak rela ditinggal, Apri!"),
    ("m04", "adit", 0.50, "[shouting] BANG APRI NGGAK MAU DITINGGAL MBAK DINA!"),
    ("m05", "narasi", 0.50, "[sheepish, low] Yang itu, sih, bener. Tapi bukan itu alasannya."),
    # Babak 2: harga yang dibayar
    ("m06", "narasi", 0.70, "[matter-of-fact] Lowongannya dibagiin Isti di grup kos tadi pagi. Dina ngelamar. Sepuluh menit kemudian, diterima."),
    ("m07", "narasi", 0.30, "[wary, slowing down] Syaratnya satu. Transfer biaya seragam sama pelatihan. Sejuta setengah. Paling lambat jam sembilan malam ini."),
    ("m08", "narasi", 0.35, "[worried] Sejuta setengah itu separuh tabungan kedainya."),
    ("m09", "narasi", 0.35, "[frustrated, dry] Aku cuma nanya. Kerja kok malah bayar? Kata Bu Endang, seragam mah di mana-mana juga beli. Padahal dia sendiri baru ketipu undangan nikah."),
    ("m10", "narasi", 0.60, "[hurt, quiet] Abis itu Dina nggak mau ngomong sama aku. Padahal besok pagi dia berangkat."),
    # Babak 3: menyelidiki
    ("m11", "narasi", 0.90, "[tense, hushed] Waktuku kurang dari sejam. Aku buka lagi lowongannya. Pelan-pelan."),
    ("m12", "narasi", 0.35, "[noticing] Satu. Perusahaannya gede, tapi imelnya gratisan."),
    ("m13", "narasi", 0.30, "[suspicious] Dua. Diterima dalam sepuluh menit, tanpa dites bikin kopi."),
    ("m14", "narasi", 0.30, "[pointed, firm] Tiga. Yang paling aneh. Kerja itu dibayar. Bukan bayar."),
    ("m15", "narasi", 0.40, "[urgent, focused] Kedainya beneran ada. Jadi nomornya aku cari sendiri di peta, bukan dari lowongan."),
    # Babak 4: pembuktian (baris 16 tanpa narasi: teras, jam 20.55, jempol di atas tombol kirim)
    ("m17", "apri", 1.60, "[breathless, urgent] Din, tahan! Satu menit aja. Dengerin."),
    ("m18", "pegawai", 1.20, "[casual, friendly, smiling] Halo, Kopi Tanah Tinggi, selamat malam!"),
    ("m19", "apri", 0.40, "[careful, clear] Mbak, di sana lagi buka lowongan barista?"),
    ("m20", "pegawai", 0.90, "[surprised, chatty] Hah, lowongan? Nggak ada, Kak. Kami juga nggak pernah minta biaya ke pelamar, lho. Itu mah penipuan."),
    ("m22", "dina", 3.00, "[calm, decided] Kasih aja ke kandidat lain, Kak. Saya mau buka kedai sendiri."),
    ("m23", "isti", 0.80, "[pale, guilty] Gais... yang nyebarin lowongannya... aku."),
    ("m24", "adit", 0.40, "[shouting] RALAT! MBAK DINA NGGAK JADI KETIPU!"),
    # Babak 5: balasan
    ("m25", "dina", 0.90, "[soft, sorry] Maaf, Pri. Kamu bukan nggak pengen aku maju, ya. Kamu nggak pengen aku ketipu."),
    ("m26", "apri", 0.60, "[shy, mumbling] Sama... nggak pengen ditinggal juga, sih."),
    ("m27", "adit", 0.50, "[shouting, gleeful] BANG APRI SUKA MBAK DINA!"),
    ("m28", "dina", 1.20, "[warm, amused] Udah tahu, Dit."),
    ("m29", "endang", 1.90, "[practical, kind] Neng, teras depan nganggur, tuh. Sewanya es kopi teh tiap pagi."),
    ("m30", "reza", 0.40, "[cheerful] Mesin kopiku juga nganggur, Dek!"),
    ("m31", "narasi", 1.20, "[content, warm] Dina nggak jadi ke Bandung. Kedainya buka di teras kos. Pelanggan pertamanya aku."),
    ("m32", "dina", 0.40, "[teasing, firm] Sepuluh ribu. Jangan nunggak."),
    ("m33", "apri", 0.50, "[reading aloud, proud] Bayar ke... Kedai Dina. Bener."),
    ("m34", "narasi", 0.90, "[light, wry] Akhirnya ada satu tagihan yang aku bayar tepat waktu."),
]

TELEPON = ["m18", "m20"]   # terdengar dari pengeras suara HP Apri


def efek_telepon():
    """sekali per klip: tanda di raw/<id>.telepon menyimpan kunci olahan klip yang sudah diberi efek"""
    import json
    from efek_telepon import telepon

    cache = json.loads((v.ROOT / "tools" / "voice_kos2_cache.json").read_text(encoding="utf-8"))
    for lid in TELEPON:
        f, tanda = v.OUT_DIR / f"{lid}.mp3", v.RAW / f"{lid}.telepon"
        kunci = f'{cache[lid]["proc"]["key"]}|{(v.RAW / f"{lid}.mp3").stat().st_mtime_ns}'
        if tanda.exists() and tanda.read_text(encoding="utf-8") == kunci:
            continue
        telepon(f, f)
        tanda.write_text(kunci, encoding="utf-8")
        print(f"{lid}: efek telepon dipasang")


if __name__ == "__main__":
    v.main()
    if "--dry-run" not in sys.argv:
        efek_telepon()
