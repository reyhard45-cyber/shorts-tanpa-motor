"""Usul LINE_GAIN untuk satu episode: ukur keras tiap klip suara (bagian yang berbunyi saja) dan sarankan penyeimbangan.

Dibuat 19 Des 2026 supaya langkah "ukur lalu seimbangkan" tidak dikerjakan tangan tiap episode. Aturannya sama dengan
yang dipakai S1 Ep 9-11 dan S2 Ep 1: baris yang lebih dari 2,5 dB di bawah nilai tengah diangkat mendekatinya (paling
banyak +6 dB), dialog yang lebih dari 4 dB di atasnya diturunkan (paling banyak -4 dB). Teriakan Adit dibiarkan, dan
bisikannya diangkat tetapi tetap lebih pelan dari baris biasa.

Usage: python -I -X utf8 tools/ukur_gain.py src/videos/kos/voice_s2ep2.json
"""
import json
import pathlib
import sys

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v


def keras(path):
    x = np.asarray(v.load_pcm(path, 44100)[0], dtype=float)
    fr = x[: len(x) // 882 * 882].reshape(-1, 882)
    e = np.sqrt((fr ** 2).mean(axis=1))
    on = e > e.max() * 0.03
    return 20 * np.log10(np.sqrt((fr[on] ** 2).mean()) + 1e-9), float(np.abs(x).max())


def main(jpath):
    j = json.loads(pathlib.Path(jpath).read_text(encoding="utf-8"))
    rows = [(l["id"], l["who"], *keras(v.OUT_DIR / f'{l["id"]}.mp3'), " ".join(w["w"] for w in l["words"])) for l in j["lines"]]
    med = float(np.median([r[2] for r in rows]))
    usul = {}
    for lid, who, db, peak, teks in rows:
        teriak = who == "adit" and teks.upper() == teks
        if db < med - 2.5:
            usul[lid] = round(min(6.0, (med - 1.5) - db) * 2) / 2
        elif db > med + 4 and not teriak:
            usul[lid] = -round(min(4.0, db - (med + 2.5)) * 2) / 2
    print(f"nilai tengah {med:.1f} dB, total {j['total']} frame = {j['total'] / 30:.1f} s, kata {sum(len(l['words']) for l in j['lines'])}")
    print("  ".join(f"{lid[-2:]}:{who[:3]} {db:+.1f}" for lid, who, db, peak, teks in rows))
    print("v.LINE_GAIN =", json.dumps(usul))


if __name__ == "__main__":
    main(sys.argv[1])
