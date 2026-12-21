"""Suara "Struk dari Besok" Part 1 "Tiga Barang" (naskah di STRUK-DARI-BESOK.md, disetujui user 21 Des 2026)
-> src/videos/struk/voice_p1.json + out/struk/dialog_preview_p1.mp3. Klip di public/voice/kos2/ (id diawali "sa";
nomor id = nomor baris di naskah; baris 40 kartu akhir tanpa suara).

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I -X utf8 tools/voice_struk_p1.py [--dry-run] [--sketsa] [--redo sa16]
  --sketsa = tulis voice_p1.json dengan waktu perkiraan, tanpa ElevenLabs (lihat sketsa() di bawah).

- Narasi dan Apri = Ipin kecepatan asli. Dina = Citra. Kasir = pilihan user dari out/kos/_suara-coba/audisi_kasir.mp3
  (isi KASIR di bawah). Kasir tidak pernah terburu-buru: kecepatan 1,0.
- Baris 1-7 adalah adegan klip tes yang sudah disetujui user: klipnya dipakai ulang (st01-st07), tidak dibuat lagi.
  Baris kasir di antaranya (3, 5, 7) hanya dipakai ulang kalau suara kasirnya sama dengan klip tes (Reza).
- Tanpa teriakan dan tanpa huruf besar (masukan user 20 Des 2026). "Sekalian besoknya, Mas?" muncul dua kali dengan
  nada berbeda: baris 7 geli, baris 36 tahu sesuatu.
- Jeda panjang = adegan tanpa kata: lari menyeberang, terpeleset, kulkas kosong, printer mencetak sendiri.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

SUARA_KASIR = {
    "Reza": "2KPPJrKH5OCdxifqqdZe",    # Chill, Clear & Confident (dipakai di klip tes)
    "Angga": "6pV38JR5tJddUtfDjNQD",   # Casual
    "Haki": "JHaelifedLm9HxMzB9A5",    # Friendly
}
KASIR = "Haki"   # dipilih user 21 Des 2026 dari audisi_kasir.mp3 ("Kandidat 3 (Haki)")

v.JSON_OUT = v.ROOT / "src" / "videos" / "struk" / "voice_p1.json"
v.PREVIEW = v.ROOT / "out" / "struk" / "dialog_preview_p1.mp3"
v.JSON_OUT.parent.mkdir(parents=True, exist_ok=True)
v.pakai_pemeran_indo()
v.VOICES["narasi"] = v.VOICES["apri"]
v.VOICES["kasir"] = (SUARA_KASIR[KASIR], 0.5)
v.WHO_SPEED["narasi"] = 1.0
v.WHO_SPEED["kasir"] = 1.0
v.TAIL_S = 3.4         # kartu akhir tiga detik
v.LINE_SPEED = {}
# baris yang dipakai ulang dari klip tes membawa gain-nya sendiri; sisanya diisi sesudah campuran pertama diukur
v.LINE_GAIN = {"st03": 3.0, "st05": 1.5, "st06": 3.0, "st07": 1.5, "st08": 2.0}
v.SUB_FIX = {}

ulang = KASIR == "Reza"   # klip kasir dari tes hanya cocok kalau suaranya sama

# (id, tokoh, jeda_sebelum_detik, teks). "=stNN" = pakai klip tes itu.
v.LINES = [
    # Babak 1: struk (Jumat malam) = adegan klip tes
    ("sa01", "narasi", 0.50, "=st01"),
    ("sa02", "apri", 1.40, "=st02"),
    ("sa03", "kasir", 0.70, "=st03" if ulang else "[flat, bored, mouth half full] Punya situ."),
    ("sa04", "apri", 0.45, "=st04"),
    ("sa05", "kasir", 0.30, "=st05" if ulang else "[flat, deadpan] Belum."),
    ("sa06", "apri", 2.20, "=st06"),
    ("sa07", "kasir", 1.30, "=st07" if ulang else "[calm, faintly amused] Sekalian besoknya, Mas?"),
    ("sa08", "narasi", 2.60, "[shrugging it off, dry] Struknya kubuang. Orang iseng, pikirku."),
    # Babak 2: payung (Sabtu pagi, halte)
    ("sa09", "dina", 1.80, "[cheerful, hopeful] Besok kiosku buka, Pri. Doain rame, ya."),
    ("sa10", "apri", 0.40, "[easy, smiling] Rame. Asal jangan hujan."),
    ("sa11", "narasi", 2.30, "[flat, resigned] Sepuluh menit kemudian, hujan."),
    ("sa12", "dina", 1.00, "[worried] Pri, gulanya. Basah nanti."),
    ("sa13", "apri", 1.20, "[evasive] Kita tunggu reda aja."),
    ("sa14", "dina", 0.50, "[matter-of-fact] Itu di depan toko ada payung, lho."),
    ("sa15", "narasi", 0.70, "[tight, dry] Aku tahu. Justru itu masalahnya."),
    ("sa16", "kasir", 2.20, "[flat, bored] Payung. Satu."),
    ("sa17", "apri", 0.40, "[out of breath, defensive] Kebetulan."),
    ("sa18", "kasir", 0.50, "[flat, chewing] Iya."),
    # Babak 3: plester
    ("sa19", "dina", 2.40, "[a small yelp of pain, not loud] Aduh."),
    ("sa20", "narasi", 1.00, "[slow, dawning] Tinggal nyebrang sekali lagi, dan struk itu benar dua kali."),
    ("sa21", "dina", 0.60, "[wincing, puzzled] Pri? Kok diem?"),
    ("sa22", "apri", 0.50, "[decided, quiet] Tunggu sini."),
    ("sa23", "apri", 2.60, "[low, warning] Jangan ngomong apa-apa."),
    ("sa24", "kasir", 0.40, "[flat, innocent] Saya nggak ngomong."),
    # Babak 4: es teh
    ("sa25", "dina", 2.20, "[relieved, tired] Haus. Beli minum, yuk."),
    ("sa26", "apri", 0.40, "[wary] Boleh. Asal bukan es teh."),
    ("sa27", "dina", 0.40, "[confused] Kenapa?"),
    ("sa28", "apri", 0.30, "[stubborn] Pokoknya bukan es teh."),
    ("sa29", "apri", 2.20, "[firm] Air putih."),
    ("sa30", "kasir", 0.35, "[flat] Habis."),
    ("sa31", "apri", 0.30, "[less sure] Kopi."),
    ("sa32", "kasir", 0.30, "[flat] Habis."),
    ("sa33", "apri", 0.70, "[defeated, eyes closed] Adanya apa?"),
    ("sa34", "kasir", 0.60, "[flat, almost kind] Es teh. Dua."),
    ("sa35", "narasi", 1.40, "[hollow, counting them off] Payung. Plester. Es teh dua. Tiga-tiganya, aku sendiri yang beli."),
    # Babak 5: struk berikutnya
    ("sa36", "kasir", 0.90, "[soft, knowing] Sekalian besoknya, Mas?"),
    ("sa37", "apri", 0.35, "[quick, nervous] Nggak usah."),
    ("sa38", "kasir", 1.60, "[flat, a small shrug] Udah kecetak."),
    ("sa39", "narasi", 2.20, "[low, uneasy] Besok aku beli karangan bunga. Aku belum tahu buat siapa."),
]

def sketsa():
    """Timeline sementara TANPA memanggil ElevenLabs: baris yang klipnya sudah ada memakai durasi aslinya, sisanya
    diperkirakan dari panjang teks (0,0794 dtk per karakter, patokan Apri). Dipakai untuk menyusun animasi sebelum
    suara dibuat; begitu skrip ini dijalankan tanpa --sketsa, voice_p1.json ditimpa dengan waktu yang sebenarnya."""
    import json
    import re
    cache = json.loads(v.CACHE.read_text(encoding="utf-8")) if v.CACHE.exists() else {}

    def get(src):
        c = cache.get(src, {})
        if "proc" in c and (v.OUT_DIR / f"{src}.mp3").exists():
            return {"dur": c["proc"]["dur"], "words": c["proc"]["words"], "ada": True}
        text = next(t for i, _, _, t in v.LINES if i == src)
        polos = re.sub(r"\[[^\]]*\]", "", text).strip()
        dur = max(0.6, len(polos) * 0.0794 + 0.12)
        return {"dur": dur, "words": v.spread_words(text, 0.04, dur - 0.08), "ada": False}

    lines, total = v.write_timeline(get, lambda src, c: f"voice/kos2/{src}.mp3" if c["ada"] else None)
    data = json.loads(v.JSON_OUT.read_text(encoding="utf-8"))
    data["sketsa"] = True
    v.JSON_OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"SKETSA: {sum(1 for l in lines if l['file'])} baris memakai klip yang ada, {sum(1 for l in lines if not l['file'])} baris masih perkiraan")


if __name__ == "__main__":
    if "--sketsa" in sys.argv:
        sketsa()
    else:
        v.main()
