"""Kos Bu Endang Season 2: palet suara SERAM (sintesis numpy, bebas royalti, tanpa unduhan).

Dibuat 19 Des 2026 sesudah masukan user: "kurang mencekam suasananya. sound effectnya terlalu ceria buat cerita horror".
Pustaka lama (tools/sfx_kos.py) isinya bunyi komedi Season 1 (pop, ding, boing, petikan ceria). File ini menambah bunyi
untuk babak seram; bunyi lama tetap ada dan masih dipakai sesudah keanehannya terbongkar.

Pakai:  D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I -X utf8 tools/sfx_seram.py [nama ...]
Menulis public/sfx/kos/<nama>.wav. Tanpa nama: semuanya.

Alas (bisa di-loop):
  seram       dengung gelap: D rendah berlapis, gesekan setengah nada di tengah, desis, denting logam jauh
  cekam       ketegangan: dengung D + tritonus, detak jantung tiap detik, gesekan tinggi bergetar
  selidik     penyelidikan: bas pelan, tik-tok jam, nada piano jarang yang menggantung (pengganti pizzicato jinjit)
  kotakmusik  kotak musik tua agak sumbang (tawa bayi, ekor Emak)
  angin       angin malam yang melolong pelan
  lega        hangat dan tenang sesudah terbongkar (pengganti petikan ceria)
Sekali bunyi:
  jreng (hentakan gesek sumbang), dentum (hantaman rendah bergaung), gedor (hantaman pendek kering), gesek (jerit naik
  lalu putus), hembus (desau gelap), balik (gaung terbalik), tik (ketuk kayu kecil), lonceng (lonceng rendah),
  denting (satu nada piano dingin), bisik (bisikan), tetes (tetesan air bergaung), detak (satu detak jantung),
  statik (suara putus-putus), turun (nada melorot)
Turunan: tawa_bayi_gema, tawa_nenek_gema (tawa pilihan user + gaung ruangan; nadanya tidak diubah)
"""
import pathlib
import sys
import wave

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "sfx" / "kos"
SR = 32000
TAU = 2 * np.pi


def write(name, x, gain=0.9):
    OUT.mkdir(parents=True, exist_ok=True)
    x = np.asarray(x, dtype=float)
    peak = np.max(np.abs(x)) or 1
    x = np.clip(x / peak * gain, -1, 1)
    with wave.open(str(OUT / f"{name}.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())
    print(f"{name:16s} {len(x) / SR:6.2f} s")


def read(name):
    with wave.open(str(OUT / f"{name}.wav"), "rb") as w:
        assert w.getframerate() == SR and w.getnchannels() == 1 and w.getsampwidth() == 2, name
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768


def t_(d):
    return np.arange(int(d * SR)) / SR


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def filt(x, lo=0.0, hi=0.0, n=2):
    """zero-phase band filter in the frequency domain (circular, so a looped noise bed stays seamless)"""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    f[0] = 1e-9
    g = np.ones_like(f)
    if lo:
        g /= np.sqrt(1 + (lo / f) ** (2 * n))
    if hi:
        g /= np.sqrt(1 + (f / hi) ** (2 * n))
    return np.fft.irfft(X * g, len(x))


def noise(r, n, lo, hi, order=2):
    x = filt(r.normal(0, 1, n), lo, hi, order)
    return x / (np.std(x) or 1)


def rev(x, d=2.0, decay=3.0, lo=150.0, hi=3500.0, mix=0.4, seed=1, pre=0.02):
    """a room: convolve with decaying band-limited noise. Returns len(x) + d seconds"""
    r = np.random.default_rng(seed)
    tt = t_(d)
    ir = filt(r.normal(0, 1, len(tt)), lo, hi) * np.exp(-decay * tt)
    ir /= np.sqrt(np.sum(ir ** 2))
    n = len(x) + len(ir) + int(pre * SR)
    m = 1 << int(np.ceil(np.log2(n)))
    wet = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[: len(x) + len(ir)]
    out = np.zeros(n)
    out[: len(x)] += x * (1 - mix)
    out[int(pre * SR): int(pre * SR) + len(wet)] += wet * mix
    return out


def place(dst, src, at, wrap=False):
    i = int(at * SR)
    if wrap:
        idx = (i + np.arange(len(src))) % len(dst)
        np.add.at(dst, idx, src)
        return
    j = min(len(dst), i + len(src))
    if j > i:
        dst[i:j] += src[: j - i]


def fold(out, total):
    """fold whatever rings past the end back onto the start, so the bed loops without a click"""
    n = int(total * SR)
    head = out[:n].copy()
    tail = out[n:]
    while len(tail):
        head[: min(n, len(tail))] += tail[:n]
        tail = tail[n:]
    return head


def saw(ph, k=10):
    """additive saw: no aliasing"""
    return sum(np.sin(i * ph) / i for i in range(1, k + 1))


def bell(f, d, decay=3.0):
    t = t_(d)
    return (np.sin(TAU * f * t) + 0.4 * np.sin(TAU * f * 2.76 * t) + 0.2 * np.sin(TAU * f * 5.4 * t)) * np.exp(-decay * t)


def tine(f, d, r, decay=1.8):
    """one comb of an old music box: a little wow on the pitch"""
    t = t_(d)
    ph = TAU * np.cumsum(f * (1 + 0.004 * np.sin(TAU * 0.35 * t + r.uniform(0, 6)))) / SR
    return (np.sin(ph) * np.exp(-decay * t) + 0.35 * np.sin(2 * ph) * np.exp(-decay * 1.7 * t)
            + 0.2 * np.sin(5.43 * ph) * np.exp(-12 * t)) * np.minimum(1, t / 0.002)


def lubdub(g=1.0):
    t = t_(0.5)

    def th(f0, f1, dec):
        ph = TAU * np.cumsum(f1 + (f0 - f1) * np.exp(-18 * t)) / SR
        return np.tanh(2.5 * np.sin(ph)) * np.exp(-dec * t) * np.minimum(1, t / 0.003)
    x = np.zeros(int(0.95 * SR))
    place(x, th(120, 50, 11), 0.0)
    place(x, th(100, 46, 13) * 0.7, 0.26)
    return x * g


# ---------- beds ----------
def seram(d=24.0):
    r = np.random.default_rng(101)
    t = t_(d)
    n = len(t)
    q = lambda f: round(f * d) / d                                  # whole cycles in the loop
    lfo = lambda f, ph=0.0: 0.5 + 0.5 * np.sin(TAU * q(f) * t + ph)
    out = np.zeros(n)
    for f, g, lf, ph in [(73.42, 0.45, 1 / 12, 0.0), (73.95, 0.35, 1 / 8, 1.3), (110.0, 0.35, 1 / 24, 2.1),
                         (146.83, 0.5, 1 / 6, 0.4), (155.56, 0.3, 1 / 12, 3.0), (220.0, 0.45, 1 / 8, 5.0)]:
        out += np.sin(TAU * q(f) * t + ph) * g * (0.35 + 0.65 * lfo(lf, ph))
    mid = np.zeros(n)                                                # a rubbing half-step small speakers can play
    for f, g, lf, ph in [(293.66, 0.5, 1 / 12, 1.0), (311.13, 0.42, 1 / 8, 2.5), (440.0, 0.22, 1 / 24, 4.0), (466.16, 0.17, 1 / 6, 0.7)]:
        mid += saw(TAU * q(f) * t + ph, 5) * g * lfo(lf, ph) ** 2
    out += filt(mid, 0, 1400) * 1.3
    out += noise(r, n, 260, 900) * 0.3 * (0.3 + 0.7 * lfo(1 / 12, 2.0))
    out += noise(r, n, 35, 130) * 0.12
    out += (np.sin(TAU * q(1174.66) * t) + np.sin(TAU * q(1244.51) * t)) * 0.03 * lfo(1 / 8, 1.0) ** 2   # a thin ringing far up
    groan = np.zeros(n)                                              # something low sagging in the dark
    for at, f0, f1 in ((3.0, 196.0, 164.0), (14.5, 185.0, 150.0)):
        tt = t_(4.5)
        ph = TAU * np.cumsum(f0 + (f1 - f0) * (tt / 4.5) ** 1.5 + 2.0 * np.sin(TAU * 4.2 * tt)) / SR
        place(groan, filt(saw(ph, 6), 0, 900) * np.sin(np.pi * tt / 4.5) ** 2, at, wrap=True)
    out += groan * 0.9
    wet = np.zeros(n)
    for at, f, g in ((6.5, 622.25, 0.3), (17.0, 587.33, 0.25), (11.2, 1244.5, 0.1)):
        place(wet, bell(f, 5.0, 1.2) * g, at, wrap=True)
    out += fold(rev(wet, d=3.0, decay=1.6, mix=0.7, seed=5), d) * 0.8
    return out


def cekam(d=16.0):
    r = np.random.default_rng(103)
    t = t_(d)
    n = len(t)
    q = lambda f: round(f * d) / d
    lfo = lambda f, ph=0.0: 0.5 + 0.5 * np.sin(TAU * q(f) * t + ph)
    out = np.zeros(n)
    for f, g, lf, ph in [(73.42, 0.45, 1 / 8, 0.0), (103.83, 0.4, 1 / 16, 1.1), (146.83, 0.5, 1 / 4, 2.3), (207.65, 0.5, 1 / 8, 4.0), (293.66, 0.4, 1 / 16, 0.5)]:
        out += saw(TAU * q(f) * t + ph, 5) * g * (0.4 + 0.6 * lfo(lf, ph))
    hi = np.zeros(n)                                                 # tremolo strings far up
    for f, g, ph in [(987.77, 1.0, 0.0), (1046.5, 0.9, 1.0), (1479.98, 0.5, 2.0)]:
        hi += saw(TAU * q(f) * t + ph, 6) * g
    hi *= (0.6 + 0.4 * np.sin(TAU * 7 * t)) * lfo(1 / 8, -np.pi / 2) ** 2
    out += filt(hi, 500, 3500) * 0.36
    out += noise(r, n, 260, 900) * 0.16 * (0.4 + 0.6 * lfo(1 / 16, 1.0))
    beat = np.zeros(n)
    for at in np.arange(0.5, d, 1.0):
        place(beat, lubdub(), at, wrap=True)
    knock = filt(beat, 140, 500)                                     # the part of the beat a phone speaker keeps
    out += beat * 0.9 + knock * 3.2
    return out


def selidik(bars=8):
    r = np.random.default_rng(107)
    beat = 60 / 72
    total = bars * 4 * beat
    n = int(total * SR)
    out = np.zeros(n + 5 * SR)
    roots = [38, 38, 39, 38, 38, 38, 34, 33]                          # D D Eb D | D D Bb A
    for b in range(bars):
        t0 = b * 4 * beat
        for at, g in ((0, 1.0), (2, 0.8), (3.5, 0.45)):
            tt = t_(0.9)
            f = hz(roots[b])
            note = sum(np.sin(TAU * f * k * tt) / k ** 1.2 for k in (1, 2, 3, 4, 5, 6)) * np.exp(-4.5 * tt) * np.minimum(1, tt / 0.004)
            place(out, note * g * 0.5, t0 + at * beat)
        for i in range(4):                                             # the clock
            tt = t_(0.05)
            f = 1900 if i % 2 == 0 else 1350
            place(out, (np.sin(TAU * f * tt) + 0.5 * r.normal(0, 1, len(tt))) * np.exp(-110 * tt) * 0.11, t0 + i * beat)
    wet = np.zeros(n + 5 * SR)
    ask = [(0, 2, 69), (1, 0, 70), (2, 2, 74), (3, 0, 73), (4, 2, 65), (5, 0, 64), (6, 2, 69), (7, 1, 70), (7, 3, 73)]
    for b, at, m in ask:
        place(wet, bell(hz(m), 3.0, 1.6) * 0.24, (b * 4 + at) * beat)
    out += rev(wet, d=2.5, decay=2.0, mix=0.45, seed=7)[: len(out)]
    out = fold(out, total)
    t = t_(total)[:n]
    q = lambda f: round(f * total) / total
    out += (np.sin(TAU * q(880) * t) + np.sin(TAU * q(883.4) * t)) * 0.018 * (0.5 + 0.5 * np.sin(TAU * q(0.075) * t))
    out += noise(r, n, 300, 800) * 0.035
    return out


def kotakmusik():
    r = np.random.default_rng(109)
    e = 0.6
    tune = [81, 77, 74, 81, 77, 74, 82, 79, 74, 81, None, None, 79, 76, 73, 79, 76, 73, 77, 76, 74, 74, None, None]
    total = len(tune) * e
    dry = np.zeros(int(total * SR) + 4 * SR)
    for i, m in enumerate(tune):
        if m is None:
            continue
        cents = r.uniform(-11, 11)
        place(dry, tine(hz(m) * 2 ** (cents / 1200), 2.8, r) * (0.9 if i % 3 == 0 else 0.7), i * e + r.uniform(0, 0.02))
        if i % 6 == 0:
            place(dry, tine(hz(50 if i < 12 else 49 if i < 18 else 50), 3.2, r, 1.2) * 0.4, i * e)
    return fold(rev(dry, d=2.6, decay=2.0, lo=250, hi=5000, mix=0.42, seed=9), total)


def angin(d=12.0):
    r = np.random.default_rng(113)
    t = t_(d)
    n = len(t)
    q = lambda f: round(f * d) / d
    out = np.zeros(n)
    for lo, hi, lf, ph, g in [(170, 420, 1 / 12, 0.0, 1.0), (380, 760, 1 / 6, 1.7, 0.7), (700, 1300, 1 / 4, 3.1, 0.35), (470, 560, 1 / 6, 4.4, 0.8)]:
        env = (0.5 + 0.5 * np.sin(TAU * q(lf) * t + ph)) ** 2 * (0.6 + 0.4 * np.sin(TAU * q(lf * 3) * t + 2 * ph))
        out += noise(r, n, lo, hi, 3) * env * g
    return out


def lega(d=19.2):
    r = np.random.default_rng(127)
    t = t_(d)
    n = len(t)
    q = lambda f: round(f * d) / d
    out = np.zeros(n)
    for f, g, lf, ph in [(146.83, 1.0, 1 / 9.6, 0.0), (220.0, 0.8, 1 / 6.4, 1.0), (293.66, 0.6, 1 / 19.2, 2.0), (369.99, 0.45, 1 / 9.6, 3.0), (329.63, 0.25, 1 / 6.4, 4.0)]:
        out += (np.sin(TAU * q(f) * t + ph) + 0.25 * np.sin(2 * TAU * q(f) * t)) * g * (0.55 + 0.45 * np.sin(TAU * q(lf) * t + ph))
    dry = np.zeros(n + 4 * SR)
    for i, m in enumerate([69, 66, 62, 64, 66, 69, 74, 69, 67, 66, 62, 64, 66, 62, 57, None]):
        if m is not None:
            place(dry, tine(hz(m), 2.4, r, 2.2) * 0.9, i * 1.2)
    out += fold(rev(dry, d=2.2, decay=2.4, mix=0.35, seed=11), d) * 1.3
    return out


# ---------- one-shots ----------
def dentum(d=3.2):
    r = np.random.default_rng(131)
    t = t_(1.6)
    ph = TAU * np.cumsum(40 + 95 * np.exp(-7 * t)) / SR
    sub = np.tanh(2.5 * np.sin(ph)) * np.exp(-2.4 * t)
    clus = sum(np.sin(TAU * hz(m) * t) + 0.5 * np.sin(2 * TAU * hz(m) * t) + 0.3 * np.sin(4 * TAU * hz(m) * t) for m in (38, 39, 45)) * np.exp(-2.0 * t) * 0.9
    burst = noise(r, len(t), 100, 2500) * np.exp(-28 * t) * 0.8
    x = (sub + clus + burst) * np.minimum(1, t / 0.003)
    return rev(x, d=d - 1.6, decay=2.6, lo=110, hi=1800, mix=0.5, seed=13)


def gedor(d=0.8):
    r = np.random.default_rng(137)
    t = t_(d)
    ph = TAU * np.cumsum(52 + 110 * np.exp(-12 * t)) / SR
    x = np.tanh(3 * np.sin(ph)) * np.exp(-6 * t) * 0.7 + sum(np.sin(TAU * hz(m) * k * t) for m in (38, 39) for k in (2, 4)) * np.exp(-5 * t) * 0.4
    return (x + noise(r, len(t), 150, 1800) * np.exp(-40 * t) * 1.0) * np.minimum(1, t / 0.002)


def jreng(d=3.8):
    t = t_(2.4)
    x = np.zeros(len(t))
    for i, m in enumerate((62, 63, 68, 69, 74, 75)):
        ph = TAU * hz(m) * t * (1 + 0.003 * np.sin(TAU * (5.5 + i) * t))
        x += saw(ph, 8) * (0.7 + 0.3 * np.sin(TAU * (8 + i * 0.7) * t))
    x = filt(x, 180, 3600) * np.exp(-1.5 * t) * np.minimum(1, t / 0.004) * 0.55
    x += np.sin(TAU * 1864.66 * t) * np.exp(-9 * t) * 0.12
    hit = dentum()
    out = rev(x, d=d - 2.4, decay=2.4, lo=200, hi=3800, mix=0.35, seed=17)
    m = max(len(out), len(hit))
    y = np.zeros(m)
    y[: len(out)] += out
    y[: len(hit)] += hit / np.max(np.abs(hit)) * np.max(np.abs(out)) * 0.9
    return y


def gesek(d=1.6):
    r = np.random.default_rng(139)
    t = t_(d)
    f = 480 * (2300 / 480) ** (t / d)
    trem = 0.65 + 0.35 * np.sin(TAU * np.cumsum(6 + 11 * t / d) / SR)
    x = saw(TAU * np.cumsum(f) / SR, 6) * trem * (t / d) ** 1.8 + saw(TAU * np.cumsum(f * 1.06) / SR, 6) * trem * (t / d) ** 2.4 * 0.7
    x = filt(x, 300, 5000) + noise(r, len(t), 2000, 6000) * (t / d) ** 3 * 0.25
    return x * np.minimum(1, (d - t) / 0.006)


def hembus(d=1.5):
    r = np.random.default_rng(149)
    t = t_(d)
    env = np.sin(np.pi * (t / d) ** 0.7) ** 2
    x = noise(r, len(t), 130, 700) * env + noise(r, len(t), 500, 1400) * env ** 2 * 0.4
    return x + np.sin(TAU * np.cumsum(230 - 130 * t / d) / SR) * env * 0.25


def balik(d=2.2):
    t = t_(1.4)
    x = sum(bell(hz(m), 1.4, 2.2) for m in (74, 75, 81)) + np.sin(TAU * hz(50) * t) * np.exp(-2 * t) * 1.5
    y = rev(x, d=d - 1.4, decay=2.2, lo=200, hi=4000, mix=0.6, seed=19)[::-1].copy()
    tt = np.arange(len(y)) / SR
    return y * np.minimum(1, tt / 0.15) * np.minimum(1, (len(y) / SR - tt) / 0.004)


def tik(d=0.16):
    r = np.random.default_rng(151)
    t = t_(d)
    return (np.sin(TAU * 820 * t) * np.exp(-55 * t) + np.sin(TAU * 1630 * t) * np.exp(-90 * t) * 0.4
            + noise(r, len(t), 1500, 4500) * np.exp(-220 * t) * 0.5) * np.minimum(1, t / 0.001)


def lonceng(d=4.2):
    t = t_(3.0)
    f = 293.66
    x = np.zeros(len(t))
    for ratio, g, dec in [(0.5, 0.5, 0.9), (1.0, 1.0, 1.2), (1.19, 0.7, 1.5), (1.5, 0.35, 1.9), (2.0, 0.6, 2.2), (2.51, 0.25, 3.0), (2.67, 0.2, 3.4), (3.01, 0.15, 4.0)]:
        x += np.sin(TAU * f * ratio * t) * g * np.exp(-dec * t)
    return rev(x * np.minimum(1, t / 0.003), d=d - 3.0, decay=2.0, lo=150, hi=3000, mix=0.4, seed=23)


def denting(d=3.0):
    x = bell(hz(69), 2.0, 2.2) + bell(hz(70), 2.0, 2.8) * 0.35 + bell(hz(57), 2.0, 1.8) * 0.5
    return rev(x, d=d - 2.0, decay=2.6, lo=200, hi=4000, mix=0.45, seed=29)


def bisik(d=2.6):
    """a breathy almost-voice: noise through shifting mouth shapes, one syllable at a time"""
    r = np.random.default_rng(157)
    x = np.zeros(int(1.9 * SR))
    shapes = [((500, 900), (1500, 2300), 0.26), ((2600, 5200), (3800, 6000), 0.22), ((650, 1100), (1100, 1700), 0.34),
              ((2400, 4800), (4200, 6400), 0.2), ((400, 800), (2000, 2800), 0.4)]
    at = 0.05
    for (a0, a1), (b0, b1), ln in shapes:
        n = int(ln * SR)
        seg = (noise(r, n, a0, a1, 3) + noise(r, n, b0, b1, 3) * 0.6) * np.sin(np.pi * np.arange(n) / n) ** 1.5
        place(x, seg, at)
        at += ln * 0.82
    return rev(x, d=d - 1.9, decay=3.2, lo=400, hi=5000, mix=0.35, seed=31)


def tetes(d=1.4):
    x = np.zeros(int(0.4 * SR))
    for at, g, base in ((0.0, 1.0, 950), (0.085, 0.45, 1250)):
        t = t_(0.2)
        f = base + 1500 * (1 - np.exp(-t / 0.012))
        place(x, np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / 0.045) * g * np.minimum(1, t / 0.001), at)
    return rev(x, d=d - 0.4, decay=4.0, lo=300, hi=5000, mix=0.45, seed=37)


def detak(d=0.95):
    b = lubdub()
    return b * 0.6 + filt(b, 140, 600) * 4


def statik(d=0.7):
    r = np.random.default_rng(163)
    t = t_(d)
    gate = np.repeat(r.random(int(d * 70) + 1) > 0.45, SR // 70 + 1)[: len(t)].astype(float)
    x = noise(r, len(t), 700, 5500) * gate + saw(TAU * 100 * t, 9) * 0.25 * gate
    return x * np.minimum(1, t / 0.003) * np.minimum(1, (d - t) / 0.02)


def turun(d=1.6):
    t = t_(d)
    f = 320 * (140 / 320) ** (t / d)
    x = saw(TAU * np.cumsum(f) / SR, 8) + saw(TAU * np.cumsum(f * 1.017) / SR, 8) * 0.8
    return filt(x, 0, 1500) * np.minimum(1, t / 0.03) * np.exp(-1.6 * t) * np.minimum(1, (d - t) / 0.2)


def gema(name):
    """the laugh the user chose, in a bigger emptier room: same pitch, an echo and a tail"""
    x = read(name)
    n = len(x)
    y = np.zeros(n + int(0.6 * SR))
    y[:n] += x
    for dt, g in ((0.27, 0.22), (0.54, 0.08)):
        y[int(dt * SR): int(dt * SR) + n] += filt(x, 300, 3000) * g
    return rev(y, d=1.4, decay=4.5, lo=300, hi=4500, mix=0.28, seed=41, pre=0.03)


ALL = [
    ("seram", seram, 0.8), ("cekam", cekam, 0.8), ("selidik", selidik, 0.8), ("kotakmusik", kotakmusik, 0.8), ("angin", angin, 0.6), ("lega", lega, 0.8),
    ("jreng", jreng, 0.9), ("dentum", dentum, 0.9), ("gedor", gedor, 0.9), ("gesek", gesek, 0.9), ("hembus", hembus, 0.9), ("balik", balik, 0.9),
    ("tik", tik, 0.9), ("lonceng", lonceng, 0.9), ("denting", denting, 0.9), ("bisik", bisik, 0.9), ("tetes", tetes, 0.9), ("detak", detak, 0.9),
    ("statik", statik, 0.9), ("turun", turun, 0.9),
    ("tawa_bayi_gema", lambda: gema("tawa_bayi_speaker"), 0.9), ("tawa_nenek_gema", lambda: gema("tawa_nenek_speaker"), 0.9),
]

if __name__ == "__main__":
    only = set(sys.argv[1:])
    for name, fn, gain in ALL:
        if not only or name in only:
            write(name, fn(), gain)
