"""Dialog "Kos Bu Endang" Ep 1 remake v3 (naskah di KOS-BU-ENDANG-S1.md)
-> src/videos/kos/voice3.json + out/kos/dialog_preview_v3.mp3. Klip suara tetap di public/voice/kos2/.

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos3.py [--dry-run] [--redo b14]

Memakai mesin voice_kos2.py (cache, percepatan, timeline). Baris "aNN" dipakai ulang persis dari v2 (teks diambil
dari voice_kos2.LINES supaya hash cache-nya sama dan tidak dibuat ulang). Baris baru cuma tiga: b02, b14, b15.
Adit (a02, a05) memakai klip Tri Nugraha +4 yang sudah ada, jadi rekaman manualnya tidak dipotong ulang.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

V2 = {lid: (who, text) for lid, who, _, text in v.LINES}


def old(lid, gap):
    who, text = V2[lid]
    return (lid, who, gap, text)


v.JSON_OUT = v.ROOT / "src" / "videos" / "kos" / "voice3.json"
v.PREVIEW = v.ROOT / "out" / "kos" / "dialog_preview_v3.mp3"
v.ADIT_ENGINE = "manual"
v.adit_lines = lambda cache: None  # klip Adit v2 dipakai apa adanya

# (id, tokoh, jeda_sebelum_detik, teks)
v.LINES = [
    # hook: Apri menarik koper yang tidak bergerak (audio a14), lalu kartu "10 menit sebelumnya..."
    ("h00", "apri", 0.27, "=a14"),
    # pagi: Apri mengendap-endap, berhenti di depan papan "DAFTAR NUNGGAK"
    ("b02", "apri", 4.15, "[whispers] [offended] ...Hidungku nggak segede itu."),
    old("a02", 0.55),
    old("a03", 0.30),
    # Adit mengangguk, Apri lanjut jalan, Adit tarik napas
    old("a05", 1.50),
    old("a06", 0.70),
    # pintu terbuka, Bu Endang keluar bawa centong
    old("a07", 0.80),
    old("a08", 0.30),
    old("a09", 0.30),
    # pagar berderit, Dina masuk menarik koper
    old("a11", 1.90),
    old("a12", 0.30),
    old("a13", 0.50),
    old("a14", 0.50),
    ("b14", "apri", 0.45, "[breathless] Isinya apa sih, Din? Batu?"),
    # Dina angkat koper satu tangan
    ("b15", "dina", 0.80, "[cheerfully] Alat kopi semua. Aku lagi nabung buat buka kedai."),
    old("a16", 0.35),
    old("a19", 0.60),
    old("a20", 0.60),
    old("a21", 0.30),
    old("a22", 0.60),
    # suara dari pagar
    old("a23", 1.00),
    old("a24", 1.40),
    old("a25", 0.40),
    old("a26", 0.40),
    old("a27", 0.40),
    # musik putus, es teh surut (srooot)
    old("a28", 1.60),
]

if __name__ == "__main__":
    v.main()
