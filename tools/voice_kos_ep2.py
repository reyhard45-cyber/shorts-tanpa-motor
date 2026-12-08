"""Dialog "Kos Bu Endang" Ep 2 "Siapa Dia?" (naskah di KOS-BU-ENDANG-S1.md)
-> src/videos/kos/voice_ep2.json + out/kos/dialog_preview_ep2.mp3. Klip suara di public/voice/kos2/ (id diawali "c").

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos_ep2.py [--dry-run] [--redo c06]

Memakai mesin voice_kos2.py (cache, percepatan, timeline). Tiap baris punya tag emosinya sendiri (lihat "Gaya bicara"
di KOS-BU-ENDANG-S1.md). "DIT." memakai ulang klip a18 dari Ep 1 v2.
Adit (c04) = rekaman web Tri Nugraha di public/voice/kos2/manual/adit_ep2.mp3 (hanya baris Ep 2, satu potongan).
Selama file itu belum ada, c04 jadi slot kosong dengan durasi perkiraan supaya timeline tetap bisa disusun.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

v.JSON_OUT = v.ROOT / "src" / "videos" / "kos" / "voice_ep2.json"
v.PREVIEW = v.ROOT / "out" / "kos" / "dialog_preview_ep2.mp3"
v.VOICES["isti"] = ("FGY2WhTYpPnrIDTdsKH5", 0.30)  # Laura
v.ADIT_ENGINE = "manual"
v.ADIT_SRC = v.OUT_DIR / "manual" / "adit_ep2.mp3"
v.ADIT_SEGS = []       # potong otomatis dari jeda hening (file ini cuma berisi satu baris)
v.TAIL_S = 3.4         # kartu hitam "BAGIAN 3"
v.LINE_SPEED = {}

# (id, tokoh, jeda_sebelum_detik, teks)
v.LINES = [
    # hook: layar live Isti
    ("c01", "isti", 0.25, "[excited] Guys! Kemarin ada cowok glowing bawa kopi ke kos kita. [curious] Siapa dia? [excited] Kita selidiki!"),
    # kamera live menyorot Apri yang lesu di bangku
    ("c02", "isti", 0.45, "[dramatic] Nah, ini Apri. Korban pertamanya."),
    ("c03", "apri", 0.35, "[tired] Aku bukan korban. Aku... lagi istirahat."),
    # Adit nongol sambil ngemil
    ("c04", "adit", 0.50, "Bang Apri semalam nggak tidur. Ngintip IG-nya Reza."),
    ("c05", "apri", 0.20, "=a18"),  # "DIT."
    ("c06", "isti", 0.30, "[eager] Terus, terus? Dia pacarnya Dina bukan?"),
    # layar HP Apri: foto Reza dan Dina
    ("c07", "apri", 0.70, "[gloomy] Ada fotonya berdua. Pakai hati."),
    ("c08a", "isti", 0.35, "[serious] Hati merah atau hati putih?"),
    ("c08b", "apri", 0.30, "[confused] ...Emang beda?"),
    ("c08c", "isti", 0.25, "[deadpan] Beda jauh, Pri."),
    # Apri berdiri, tekadnya bulat
    ("c09", "apri", 0.70, "[determined] Oke. Aku nggak boleh kalah. Aku ajak Dina makan."),
    # close-up dompet
    ("c10a", "isti", 0.50, "[skeptical] Pakai duit dua puluh ribu?"),
    ("c10b", "apri", 0.25, "[defensive] Cukup! Nasi goreng keliling kan murah."),
    # Dina keluar kamar
    ("c11", "apri", 2.20, "[nervous] Din! Ehm... nanti malam mau makan bareng?"),
    ("c12", "dina", 0.35, "[delighted] Boleh banget!"),
    ("c13", "isti", 0.40, "[excited] Chat-nya rame, guys!"),
    ("c14", "dina", 0.30, "[cheerfully] Aku ajak Reza juga, ya? Dia pasti mau."),
    # musik putus, es teh surut
    ("c15", "isti", 1.70, "[whispers] ...Guys."),
]

# Rekaman Adit tidak punya data waktu per kata. Take 8 Des 2026 (4,9 detik) punya jeda di 2,75-3,0 detik di antara dua
# kalimatnya, jadi kata disebar per kalimat: (awal, akhir, jumlah kata). Kosongkan kalau rekamannya diganti.
ADIT_SPLIT = {"c04": [(0.10, 2.35, 5), (3.05, 4.70, 3)]}
_adit_lines = v.adit_lines


def adit_lines(cache):
    _adit_lines(cache)
    text = {lid: t for lid, _, _, t in v.LINES}
    for lid, parts in ADIT_SPLIT.items():
        c = cache.get(lid)
        if not c or c.get("missing"):
            continue
        ws, out, i = v.words_plain(text[lid]), [], 0
        for a, b, n in parts:
            out += v.spread_words(" ".join(ws[i:i + n]), a, b)
            i += n
        if i == len(ws):
            c["words"] = out


v.adit_lines = adit_lines

if __name__ == "__main__":
    v.main()
