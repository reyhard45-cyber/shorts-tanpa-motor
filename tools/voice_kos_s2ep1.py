"""Dialog dan narasi "Kos Bu Endang" Season 2 Ep 1 "Speaker Ketawa Jam Dua" (naskah 18 Des 2026 di KOS-BU-ENDANG-S2.md:
keanehan + info, pola cerita "keanehan") -> src/videos/kos/voice_s2ep1.json + out/kos/dialog_preview_s2ep1.mp3.
Klip suara di public/voice/kos2/ (id diawali "s2a"; nomor id = nomor baris di naskah; baris 33 kartu akhir tanpa suara).

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos_s2ep1.py [--dry-run] [--redo s2a06]

Ditulis tangan seperti Ep 8-11 (tanpa penanda dashboard), jadi Dashboard Konten hanya menjalankannya dan tidak menimpanya.
Tokoh "narasi" = suara latar Apri (Ipin, kecepatan asli, pilihan user 11 Des 2026). Tidak ada pemeran baru.
Suara bayi tertawa (dan tawa nenek samar di sekitar baris 13) BUKAN baris suara: itu efek suara yang dipasang di animasi.
Jeda sebelum baris 12, 19, 20, 21, 22, dan 27 sengaja panjang supaya tawa bayi sempat terdengar sendirian.
Baris 19 (Bu Endang dari balik pintu) diredam sesudah klipnya dibuat, tanpa panggilan API.
Catatan user untuk episode sesudah Ep 8: dialog lebih dramatis tapi tidak alay. Narasi dibuat tenang dan kering;
leluconnya ada di kata-katanya, bukan di nada.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

v.JSON_OUT = v.ROOT / "src" / "videos" / "kos" / "voice_s2ep1.json"
v.PREVIEW = v.ROOT / "out" / "kos" / "dialog_preview_s2ep1.mp3"
v.pakai_pemeran_indo()
v.VOICES["narasi"] = v.VOICES["apri"]
v.WHO_SPEED["narasi"] = 1.0
v.TAIL_S = 3.2         # foto Emak ditahan sebentar, lalu kartu akhir tips dua detik
v.LINE_SPEED = {}
# Diukur per klip (18 Des 2026): kalimat pembuka dan beberapa narasi yang dibisikkan keluar 3-6 dB di bawah nilai tengah,
# beberapa dialog 4-6 dB di atasnya. Diseimbangkan di pengolahan lokal, tanpa panggilan API. Teriakan Adit dibiarkan.
v.LINE_GAIN = {"s2a01": 6.0, "s2a02": 1.5, "s2a04": 1.5, "s2a07": 1.5, "s2a10": 5.0, "s2a11": 5.0, "s2a14": 3.0, "s2a15": 2.5,
               "s2a18": 3.5, "s2a23": 3.0, "s2a30": 3.0, "s2a03": -3.0, "s2a08": -2.0, "s2a12": -3.0, "s2a20": -2.0, "s2a24": -3.5}
# kata Inggris dieja cara Indonesia supaya tidak dibaca huruf per huruf; subtitle dikembalikan
v.SUB_FIX = {"spiker": "speaker", "Spiker": "Speaker", "spikernya": "speakernya", "Spikernya": "Speakernya",
             "Blutut": "Bluetooth", "Blututnya": "Bluetooth-nya", "Gais...": "Guys...", "Ciluuuk...": "Ciluk"}

# (id, tokoh, jeda_sebelum_detik, teks). Jeda antarbaris narasi dibuat rapat (0,25-0,4 detik) kecuali ada adegan di antaranya.
v.LINES = [
    # Babak 1: keanehan (frame pertama: speaker menyala sendiri dan tertawa)
    ("s2a01", "narasi", 0.50, "[hushed, uneasy] Udah tiga malam, spiker di kedai Dina ketawa sendiri. Selalu jam dua pagi."),
    ("s2a02", "narasi", 0.25, "[flat, disbelieving] Kabelnya udah dicabut. Masih ketawa. Suaranya suara bayi."),
    ("s2a03", "endang", 0.70, "[stern, final, three beats] Dina. Kedai. Tutup."),
    ("s2a04", "narasi", 0.30, "[dry, resigned] Kata Bu Endang, kos ini adem ayem sampai ada kedai. Jadi kedainya yang harus pergi."),
    ("s2a05", "adit", 0.60, "[shouting] KEDAI MBAK DINA ADA KUNTILANAKNYA!"),
    # Babak 2: harga yang dibayar
    ("s2a06", "narasi", 0.70, "[matter-of-fact, wry] Sehari tutup, langganannya pindah semua. Yang mampir tinggal orang mau foto sama hantu."),
    ("s2a07", "dina", 0.50, "[deflated, quiet] Baru dua minggu buka, Pri."),
    ("s2a08", "endang", 0.80, "[bossy, complaining] Apri, benerin HP Ibu. Tiap malem suaranya ilang."),
    ("s2a09", "apri", 0.35, "[distracted, flat] Nanti ya, Bu. Lagi ngurus hantu."),
    # Babak 3: menyelidiki
    ("s2a10", "narasi", 0.80, "[thinking aloud, dry] Aku catat di balik struk. Tiga malam, jamnya sama. Hantu kok tepat waktu, kayak punya janji."),
    ("s2a11", "narasi", 0.60, "[tense, hushed] Malam keempat kami jagain. Jam dua pas, dia ketawa."),
    ("s2a12", "narasi", 0.70, "[alarmed, picking up pace] Adit teriak, ketawanya makin kenceng. Adit teriak lagi, makin kenceng lagi."),
    ("s2a13", "adit", 0.50, "[panicked, urgent] Bang, ketawanya dua! Satu bayi, satu nenek-nenek!"),
    ("s2a14", "narasi", 0.30, "[deadpan] Nggak ada yang nanggepin. Adit langganan salah denger."),
    ("s2a15", "apri", 0.70, "[realizing, slow] Bentar. Dia ketawa tiap kita teriak. Berarti dia denger kita."),
    ("s2a16", "narasi", 0.30, "[figuring it out, firm] Spiker begini ada mikrofonnya, bisa buat nelepon. Ini bukan rekaman. Ada yang lagi teleponan, suaranya nyasar ke sini."),
    # Babak 4: pembuktian
    ("s2a17", "narasi", 0.60, "[focused] Blutut cuma kuat sepuluh meteran. Aku bawa spikernya ke pagar. Suaranya putus-putus."),
    ("s2a18", "narasi", 0.40, "[certain, low] Balik ke arah kamar, jernih lagi. HP-nya ada di dalam kos."),
    ("s2a19", "endang", 1.00, "[playful, sing-song, cooing at a baby] Ciluuuk... ba!"),
    ("s2a20", "endang", 1.50, "[flustered, complaining] Ibu teh lagi nelepon cucu. Tapi suaranya nggak keluar-keluar!"),
    ("s2a21", "apri", 0.60, "[gentle, amused] Keluar, Bu. Dari sini."),
    ("s2a22", "narasi", 0.90, "[explaining, calm] Waktu kedai buka, Bu Endang nyetel dangdut dari HP-nya. Sejak itu, begitu Dina naik ke kamar, gantian HP Bu Endang yang nyambung."),
    ("s2a23", "narasi", 0.35, "[soft, tender, slowing down] Anaknya kerja di luar negeri. Di sana sore, di sini jam dua pagi. Tiga malam Bu Endang cuma lihat cucunya ketawa. Tanpa suara."),
    ("s2a24", "isti", 0.70, "[sniffling, touched] Gais... judulnya aku ganti, ya."),
    ("s2a25", "adit", 0.40, "[shouting] RALAT! ITU CUCUNYA BU ENDANG!"),
    # Babak 5: balasan
    ("s2a26", "narasi", 0.70, "[warm, quiet] Blututnya aku matiin. Malam itu Bu Endang akhirnya denger cucunya ketawa."),
    ("s2a27", "dina", 0.80, "[gentle but firm, three beats] Bu Endang. Kedai. Buka."),
    ("s2a28", "endang", 0.60, "[sniffling, then bargaining] Buka, Neng. Tapi jatah Ibu jadi dua gelas, ya."),
    ("s2a29", "narasi", 0.60, "[light, wry] Spikernya sekarang dimatiin tombolnya, bukan cuma dicabut kabelnya."),
    # Ekor
    ("s2a30", "apri", 0.80, "[curious, careful] Bu, yang ketawa nenek-nenek itu Ibu, kan?"),
    ("s2a31", "endang", 0.60, "[sniffling, then fond] Ibu mah nggak ketawa, Ibu nangis. Yang ketawanya ngakak mah almarhum Emak. Kos ini dulu punya Emak."),
    ("s2a32", "adit", 1.30, "[tiny scared whisper] ...Ralatnya diralat."),
]

DARI_DALAM = ["s2a19"]   # Bu Endang di balik pintu kamarnya


def efek_balik_pintu():
    """sekali per klip (pola efek telepon Ep 11): nada tinggi diredam dan suaranya dipelankan, seperti dari balik pintu.
    ffmpeg bawaan Remotion tidak punya lowpass, jadi saringannya dikerjakan numpy."""
    import json
    import wave

    import numpy as np

    cache = json.loads((v.ROOT / "tools" / "voice_kos2_cache.json").read_text(encoding="utf-8"))
    baru = False
    for lid in DARI_DALAM:
        f, tanda = v.OUT_DIR / f"{lid}.mp3", v.RAW / f"{lid}.pintu"
        # tandanya = waktu ubah klip yang SUDAH diredam. Kalau klipnya belum ditulis ulang oleh v.main() sejak itu,
        # berarti masih klip yang sama: jangan diredam dua kali.
        if tanda.exists() and tanda.read_text(encoding="utf-8") == str(f.stat().st_mtime_ns):
            continue
        x = np.asarray(v.load_pcm(f, 44100)[0], dtype=float)
        frek = np.fft.rfftfreq(len(x), 1 / 44100)
        y = np.fft.irfft(np.fft.rfft(x) / np.sqrt(1 + (frek / 900.0) ** 6), len(x))   # landai, supaya tidak berdenging
        y = y / (np.abs(y).max() or 1) * min(0.89, np.abs(x).max()) * 0.6
        tmp = v.ROOT / "out" / "_tmp_pintu.wav"
        with wave.open(str(tmp), "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(44100)
            w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
        v.ffmpeg("-loglevel", "error", "-y", "-i", str(tmp), "-b:a", "160k", str(f))
        tmp.unlink(missing_ok=True)
        tanda.write_text(str(f.stat().st_mtime_ns), encoding="utf-8")
        baru = True
        print(f"{lid}: efek balik pintu dipasang")
    if baru:   # pratinjau dibuat ulang supaya klip yang sudah diredam ikut terdengar
        j = json.loads(v.JSON_OUT.read_text(encoding="utf-8"))
        v.write_preview(j["lines"], j["total"])


if __name__ == "__main__":
    v.main()
    if "--dry-run" not in sys.argv:
        efek_balik_pintu()
