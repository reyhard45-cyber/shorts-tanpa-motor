"""Bunyi toko untuk "Struk dari Besok" (sintesis numpy, bebas royalti, tanpa unduhan). Dibuat 20 Des 2026.

Masukan user: bunyi lama "terlalu ceria" dan episodenya "terlalu berisik". Jadi di sini bunyinya dari dunia tokonya
sendiri dan pendek-pendek; di antaranya hening.

Pakai:  D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I -X utf8 tools/sfx_toko.py [nama ...]
Menulis public/sfx/kos/<nama>.wav (folder yang sama dengan bunyi lain, 32 kHz mono).

  struk_cetak  printer kasir: gerigi cepat lalu kertas disobek
  struk_baris  satu baris tercetak (ketuk pendek)
  kerupuk      satu gigitan kerupuk
  neon         dengung lampu neon dan kulkas, bisa diulang
  pof          bantal ditepuk: dentum empuk + hembusan
  pof_kecil    versi pendek dan pelan
"""
import pathlib
import sys
import wave

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "sfx" / "kos"
SR = 32000
TAU = 2 * np.pi
rng = np.random.default_rng(2012)


def write(name, x, gain=0.9):
    OUT.mkdir(parents=True, exist_ok=True)
    x = np.asarray(x, dtype=float)
    x = np.clip(x / (np.max(np.abs(x)) or 1) * gain, -1, 1)
    with wave.open(str(OUT / f"{name}.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())
    print(f"{name:12s} {len(x) / SR:5.2f} s")


def t_(d):
    return np.arange(int(d * SR)) / SR


def pita(x, lo, hi):
    """saringan pita dengan tepi landai (FFT)"""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 6) / np.sqrt(1 + (f / hi) ** 6)
    return np.fft.irfft(np.fft.rfft(x) * g, len(x))


def desis(n):
    return rng.standard_normal(n)


def struk_cetak():
    t = t_(1.05)
    # gerigi: 42 ketukan per detik, tiap ketukan letupan desis pendek
    gerigi = (np.mod(t * 42, 1) < 0.35).astype(float) * np.exp(-np.mod(t * 42, 1) * 9)
    badan = pita(desis(len(t)), 900, 5200) * gerigi
    motor = 0.25 * np.sin(TAU * 410 * t + 0.4 * np.sin(TAU * 42 * t))
    cetak = (badan + motor) * np.minimum(1, t / 0.03) * (t < 0.78)
    # sobek: desis tinggi pendek yang turun
    s = t_(0.16)
    sobek = pita(desis(len(s)), 2200, 9000) * np.exp(-s * 26) * (1 + 0.6 * np.sin(TAU * 160 * s))
    x = cetak.copy()
    a = int(0.84 * SR)
    x[a:a + len(sobek)] += sobek * 1.3
    return x


def struk_baris():
    t = t_(0.09)
    return pita(desis(len(t)), 1200, 6000) * np.exp(-t * 70) + 0.4 * np.sin(TAU * 620 * t) * np.exp(-t * 90)


def kerupuk():
    t = t_(0.42)
    x = np.zeros(len(t))
    # tiga gugus retakan: letupan sangat pendek, acak, makin jarang
    for mulai, kuat in ((0.0, 1.0), (0.09, 0.7), (0.2, 0.45)):
        for _ in range(26):
            p = int((mulai + abs(rng.normal(0, 0.03))) * SR)
            n = int(rng.uniform(0.0015, 0.006) * SR)
            if p + n < len(x):
                x[p:p + n] += kuat * rng.uniform(0.3, 1) * desis(n) * np.hanning(n)
    x = pita(x, 1500, 11000)
    # rahang: ketuk rendah empuk di awal
    x[:int(0.05 * SR)] += 0.35 * np.sin(TAU * 190 * t[:int(0.05 * SR)]) * np.exp(-t[:int(0.05 * SR)] * 60)
    return x


def neon():
    t = t_(4.0)                      # 4 detik: 100 Hz dan kelipatannya genap siklus, jadi sambungannya mulus
    x = 0.5 * np.sin(TAU * 100 * t) + 0.3 * np.sin(TAU * 200 * t + 0.6) + 0.22 * np.sin(TAU * 300 * t + 1.1) + 0.12 * np.sin(TAU * 400 * t)
    x *= 1 + 0.05 * np.sin(TAU * 0.5 * t)
    kompresor = 0.35 * pita(desis(len(t)), 180, 620) * (1 + 0.2 * np.sin(TAU * 0.25 * t))
    desau = 0.07 * pita(desis(len(t)), 5000, 11000)
    y = x + kompresor + desau
    n = int(0.05 * SR)                # ujung dan pangkal disilang supaya tidak berbunyi klik
    y[:n] = y[:n] * np.linspace(0, 1, n) + y[-n:] * np.linspace(1, 0, n)
    return y[:-n]


def pof(panjang=0.5, kuat=1.0):
    t = t_(panjang)
    dentum = np.sin(TAU * (60 + 70 * np.exp(-t * 24)) * t) * np.exp(-t * 13)
    tubuh = 0.6 * np.sin(TAU * (210 + 120 * np.exp(-t * 30)) * t) * np.exp(-t * 20)      # terdengar juga di speaker HP
    hembus = 0.55 * pita(desis(len(t)), 500, 3200) * np.minimum(1, t / 0.012) * np.exp(-t * 15)
    return (dentum + tubuh + hembus) * kuat


SEMUA = {
    "struk_cetak": (struk_cetak, 0.8), "struk_baris": (struk_baris, 0.6), "kerupuk": (kerupuk, 0.85), "neon": (neon, 0.5),
    "pof": (lambda: pof(), 0.95), "pof_kecil": (lambda: pof(0.3, 0.7), 0.6),
}

if __name__ == "__main__":
    for nama in (sys.argv[1:] or SEMUA):
        fn, gain = SEMUA[nama]
        write(nama, fn(), gain)
