"""Kos Bu Endang ep.1: synthesized (royalty-free) music + SFX, numpy only.

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/sfx_kos.py
Writes public/sfx/kos/*.wav (pass names to write only those, e.g. `sfx_kos.py tektek`):
  bgm (cheerful pluck loop, 64 s), love (romantic pad + music-box, 20 s), creak (gate), chime (sparkle),
  scratch (record scratch), kick (plastic bucket knock), splash, thud (body lands), pop, poof, whoosh, ding,
  srooot (straw sucking an empty cup: es teh meter drains), sting (cliffhanger "dun dun DUN")
Pass names to (re)write only those, e.g. `tools/sfx_kos.py srooot sting`.
"""
import pathlib
import wave

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "sfx" / "kos"
SR = 32000
rng = np.random.default_rng(11)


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
    print(name, f"{len(x) / SR:.2f}s")


def t_(d):
    return np.arange(int(d * SR)) / SR


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def lowpass(x, a):
    """one-pole low-pass, a in (0,1): smaller = darker"""
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc)
        y[i] = acc
    return y


def pluck(f, d, bright=0.5):
    """Karplus-Strong string (ukulele-ish)"""
    n = int(d * SR)
    p = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, p)
    out = np.empty(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * (0.993 + 0.005 * bright)
    return out


def bell(f, d, decay=3.0):
    t = t_(d)
    return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) + 0.2 * np.sin(2 * np.pi * f * 5.4 * t)) * np.exp(-decay * t)


def place(dst, src, at):
    i = int(at * SR)
    j = min(len(dst), i + len(src))
    dst[i:j] += src[: j - i]


# ---------- bgm: bouncy C-Am-F-G pluck loop + soft bass + shaker, 112 bpm ----------
def bgm(total=64.0):
    bpm = 112
    beat = 60 / bpm
    out = np.zeros(int(total * SR) + SR)
    chords = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
    melody = [72, 74, 76, 79, 76, 74, 72, None, 69, 72, 74, 72, 69, None, 67, None,
              69, 72, 74, 77, 76, 74, 72, None, 71, 74, 72, 71, 67, None, None, None]
    bar = 4 * beat
    t = 0.0
    k = 0
    while t < total:
        ch = chords[k % 4]
        for b in range(4):  # strum on every beat, off-beat chuck
            for i, m in enumerate(ch):
                place(out, pluck(hz(m), 0.9, 0.3) * 0.22, t + b * beat + i * 0.012)
            place(out, pluck(hz(ch[0] + 12), 0.25, 0.2) * 0.12, t + b * beat + beat / 2)
        # bass: root on 1 and 3
        for b in (0, 2):
            tt = t_(beat * 1.6)
            place(out, np.sin(2 * np.pi * hz(ch[0] - 24) * tt) * np.exp(-2.5 * tt) * 0.35, t + b * beat)
        # melody every other loop of 8 bars (lighter under dialog)
        for s in range(8):
            m = melody[(k % 4) * 8 + s]
            if m is not None:
                place(out, bell(hz(m), 0.7, 5.0) * 0.12, t + s * beat / 2)
        # shaker
        for s in range(8):
            n = rng.normal(0, 1, int(0.05 * SR)) * np.exp(-np.linspace(0, 6, int(0.05 * SR)))
            place(out, n * (0.05 if s % 2 else 0.03), t + s * beat / 2)
        t += bar
        k += 1
    out = out[: int(total * SR)]
    fade = int(1.5 * SR)
    out[-fade:] *= np.linspace(1, 0, fade)
    return out


# ---------- love: warm pad + music box (Mode Glowing), 9 s ----------
def love(d=20.0):
    t = t_(d)
    out = np.zeros_like(t)
    prog = [[65, 69, 72, 76], [64, 67, 71, 74], [62, 65, 69, 72], [67, 71, 74, 77]] * 2
    seg = d / 8
    for i, ch in enumerate(prog):
        tt = t_(seg + 0.6)
        e = np.minimum(1, tt / 0.5) * np.minimum(1, (seg + 0.6 - tt) / 0.6)
        pad = sum(np.sin(2 * np.pi * hz(m) * tt + np.sin(2 * np.pi * 0.3 * tt) * 0.5) for m in ch) * e * 0.12
        place(out, pad, i * seg)
    box = [84, 81, 79, 77, 76, 79, 84, 86, 84, 81, 77, 79, 76, 74, 72, 76] * 2
    for i, m in enumerate(box):
        place(out, bell(hz(m), 1.5, 2.5) * 0.18, 0.15 + i * d / 32)
    out[-int(0.8 * SR):] *= np.linspace(1, 0, int(0.8 * SR))
    return out


def creak(d=1.1):
    t = t_(d)
    f = 180 + 120 * np.sin(2 * np.pi * 1.3 * t) + 60 * np.sin(2 * np.pi * 7 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = (ph / np.pi % 2) - 1
    grit = (rng.uniform(0, 1, len(t)) < 0.02) * rng.normal(0, 1, len(t))
    e = np.minimum(1, t / 0.08) * np.minimum(1, (d - t) / 0.3)
    return lowpass((saw * 0.6 + grit * 0.5) * e, 0.25)


def chime(d=1.6):
    out = np.zeros(int(d * SR))
    for i, m in enumerate([84, 88, 91, 96, 100]):
        place(out, bell(hz(m), 1.2, 4.0) * (0.9 - i * 0.1), i * 0.06)
    return out


def scratch(d=0.45):
    t = t_(d)
    f = 1400 * np.exp(-6 * t) + 200 + 600 * np.sin(2 * np.pi * 14 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    n = rng.normal(0, 1, len(t))
    return (np.sign(np.sin(ph)) * 0.4 + lowpass(n, 0.4) * 0.6) * np.exp(-2.5 * t) * np.minimum(1, t / 0.01)


def kick(d=0.35):
    t = t_(d)
    knock = np.sin(2 * np.pi * (320 * np.exp(-8 * t) + 140) * t) * np.exp(-14 * t)
    hollow = np.sin(2 * np.pi * 520 * t) * np.exp(-30 * t) * 0.5
    return knock + hollow + rng.normal(0, 1, len(t)) * np.exp(-60 * t) * 0.3


def splash(d=1.3):
    t = t_(d)
    n = rng.normal(0, 1, len(t))
    body = lowpass(n, 0.35) * np.exp(-3.2 * t) * np.minimum(1, t / 0.015)
    out = body
    for _ in range(26):  # bubbles / droplets
        at = rng.uniform(0.05, 0.9)
        f0 = rng.uniform(600, 1800)
        tt = t_(0.06)
        place(out, np.sin(2 * np.pi * (f0 + 4000 * tt) * tt) * np.exp(-50 * tt) * rng.uniform(0.15, 0.4), at)
    return out


def thud(d=0.5):
    t = t_(d)
    return np.sin(2 * np.pi * (110 * np.exp(-5 * t) + 45) * t) * np.exp(-7 * t) + lowpass(rng.normal(0, 1, len(t)), 0.1) * np.exp(-20 * t) * 2


def pop(d=0.18):
    t = t_(d)
    return np.sin(2 * np.pi * (500 + 1400 * t / d) * t) * np.exp(-22 * t)


def poof(d=0.6):
    t = t_(d)
    return lowpass(rng.normal(0, 1, len(t)), 0.18) * np.exp(-6 * t) * np.minimum(1, t / 0.02)


def whoosh(d=0.5):
    t = t_(d)
    n = rng.normal(0, 1, len(t))
    a = 0.05 + 0.5 * np.sin(np.pi * t / d) ** 2
    y = np.empty_like(n)
    acc = 0.0
    for i, v in enumerate(n):
        acc += a[i] * (v - acc)
        y[i] = acc
    return y * np.sin(np.pi * t / d) ** 2


def ding(d=1.2):
    return bell(hz(88), d, 3.0) + bell(hz(95), d, 3.5) * 0.5


def srooot(d=1.4):
    """straw slurping the last drops: gurgly bandpassed noise with a wobbling pitch, ends in an airy rattle"""
    t = t_(d)
    n = rng.normal(0, 1, len(t))
    f = 260 + 140 * np.sin(2 * np.pi * 9 * t) + 220 * t
    ph = 2 * np.pi * np.cumsum(f) / SR
    gurgle = np.sin(ph) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 13 * t)))
    air = lowpass(n, 0.3) - lowpass(n, 0.05)
    e = np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.15)
    mix = gurgle * 0.5 * np.clip(1.2 - t / d * 1.4, 0, 1) + air * (0.6 + 0.6 * t / d)
    return mix * e


def sting(d=2.6):
    """dramatic cliffhanger: two short low hits then a long one, with a minor chord on top"""
    out = np.zeros(int(d * SR))
    def hit(m, dur, at, g):
        tt = t_(dur)
        body = sum(np.sin(2 * np.pi * hz(x) * tt) for x in (m - 12, m, m + 3, m + 7)) * np.exp(-2.2 * tt / dur) * g
        boom = np.sin(2 * np.pi * (70 * np.exp(-4 * tt) + 38) * tt) * np.exp(-5 * tt) * g * 1.6
        place(out, (body + boom) * np.minimum(1, tt / 0.01), at)
    hit(50, 0.35, 0.0, 0.5)
    hit(49, 0.35, 0.32, 0.5)
    hit(46, 2.0, 0.64, 0.8)
    return out


def tektek(d=1.3):
    """nasi goreng keliling: spatula on the wok, "tek, tek, tek-tek" (own rng so the other sounds stay identical)"""
    r = np.random.default_rng(23)
    out = np.zeros(int(d * SR))
    for at, g in [(0.0, 1.0), (0.3, 0.8), (0.6, 1.0), (0.74, 0.7)]:
        tt = t_(0.22)
        ring = sum(np.sin(2 * np.pi * f * tt) * a for f, a in [(1180, 1.0), (2740, 0.6), (4150, 0.35), (6300, 0.15)]) * np.exp(-38 * tt)
        click = r.normal(0, 1, len(tt)) * np.exp(-260 * tt) * 0.8
        place(out, (ring + click) * g, at)
    return out


def mobil(d=2.4):
    """a small car starts and drives off: engine rumble rising in pitch, fading with distance (own rng)"""
    r = np.random.default_rng(31)
    t = t_(d)
    f = 55 + 70 * np.clip(t / 1.2, 0, 1) ** 1.5
    ph = 2 * np.pi * np.cumsum(f) / SR
    eng = sum(np.sin(ph * k) / k for k in (1, 2, 3, 4, 6)) * (0.75 + 0.25 * np.sin(ph * 0.5))
    tyre = lowpass(r.normal(0, 1, len(t)), 0.08) * 1.5 * np.clip((t - 0.5) / 0.6, 0, 1)
    env = np.minimum(1, t / 0.12) * np.clip(1.25 - t / d * 1.25, 0, 1) ** 1.4
    return lowpass((eng * 0.5 + tyre) * env, 0.25)


# ---------- Ep 4: aksen komedi + suasana (semua pakai rng sendiri supaya suara lama tidak berubah) ----------
def tetot(d=0.75):
    """wrong-answer buzzer: two flat nasal notes going down"""
    out = np.zeros(int(d * SR))
    for f, at, dur in [(233, 0.0, 0.28), (175, 0.3, 0.42)]:
        tt = t_(dur)
        saw = sum(np.sin(2 * np.pi * f * k * tt) / k for k in range(1, 9))
        e = np.minimum(1, tt / 0.01) * np.minimum(1, (dur - tt) / 0.04)
        place(out, np.tanh(saw * 1.5) * e, at)
    return out


def womp(d=2.05):
    """sad trombone: wah, wah, wah, waaah"""
    out = np.zeros(int(d * SR))
    for m, at, dur in [(58, 0.0, 0.36), (57, 0.38, 0.36), (56, 0.76, 0.36), (55, 1.14, 0.88)]:
        tt = t_(dur)
        f = hz(m) * (1 - 0.03 * (tt / dur) ** 2) * (1 + (0.012 * np.sin(2 * np.pi * 5.5 * tt) if dur > 0.5 else 0))
        ph = 2 * np.pi * np.cumsum(f) / SR
        saw = sum(np.sin(ph * k) / k for k in range(1, 10))
        wah = 0.35 + 0.65 * np.sin(np.pi * np.clip(tt / dur, 0, 1)) ** 0.6
        e = np.minimum(1, tt / 0.03) * np.minimum(1, (dur - tt) / 0.08)
        place(out, lowpass(saw, 0.22) * wah * e, at)
    return out


def boing(d=0.9):
    """cartoon spring"""
    t = t_(d)
    f = 220 * (1 + 0.9 * t / d) + 90 * np.sin(2 * np.pi * 22 * t) * np.exp(-3 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + 0.4 * np.sin(2 * ph)) * np.exp(-3.5 * t) * np.minimum(1, t / 0.005)


def kaching(d=1.0):
    """a coin drops into the piggy bank"""
    r = np.random.default_rng(41)
    out = np.zeros(int(d * SR))
    tt = t_(0.05)
    place(out, r.normal(0, 1, len(tt)) * np.exp(-90 * tt) * 0.6, 0)
    place(out, bell(2093, 0.5, 9) * 0.8, 0.02)
    place(out, bell(2637, 0.8, 6), 0.11)
    place(out, bell(3136, 0.8, 6) * 0.6, 0.13)
    return out


def notif(d=0.7):
    """chat notification: two quick high notes"""
    out = np.zeros(int(d * SR))
    place(out, bell(hz(88), 0.3, 9), 0)
    place(out, bell(hz(93), 0.55, 7), 0.11)
    return out


def riser(d=1.0):
    """tension riser that cuts off (right before a shout)"""
    r = np.random.default_rng(43)
    t = t_(d)
    f = 300 * (1400 / 300) ** (t / d)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR)
    n = r.normal(0, 1, len(t))
    air = lowpass(n, 0.5) - lowpass(n, 0.1)
    return (tone * 0.6 + air * 0.8) * (t / d) ** 2


def dug(d=1.0):
    """deep comedic boom (with harmonics so phone speakers still play it)"""
    r = np.random.default_rng(47)
    t = t_(d)
    ph = 2 * np.pi * np.cumsum(45 + 110 * np.exp(-9 * t)) / SR
    body = np.tanh(3 * np.sin(ph)) + 0.4 * np.sin(2 * ph)
    return body * np.exp(-4.5 * t) + r.normal(0, 1, len(t)) * np.exp(-200 * t) * 0.5


def jangkrik(d=8.0):
    """night crickets (loopable ambience)"""
    r = np.random.default_rng(53)
    t = t_(d)
    out = np.zeros_like(t)
    for f, period, rate, g, off in [(4300, 0.5, 55, 0.5, 0.0), (3700, 0.8, 48, 0.3, 0.27), (4750, 1.0, 60, 0.18, 0.61)]:
        tm = (t + off) % period
        chirp = (tm < 0.075) * np.maximum(0, np.sin(2 * np.pi * rate * tm)) ** 2
        out += np.sin(2 * np.pi * f * t) * chirp * g
    return out + lowpass(r.normal(0, 1, len(t)), 0.02) * 0.25


def burung(d=8.0):
    """morning birds: scattered little tweets"""
    r = np.random.default_rng(59)
    out = np.zeros(int(d * SR))
    at = 0.2
    while at < d - 0.8:
        f0, sweep = r.uniform(2800, 4600), r.uniform(-900, 900)
        g = r.uniform(0.4, 1.0)
        for k in range(int(r.integers(1, 4))):
            dur = r.uniform(0.07, 0.14)
            tt = t_(dur)
            f = f0 + sweep * tt / dur + 150 * np.sin(2 * np.pi * 40 * tt)
            place(out, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / dur) ** 2 * g, at + k * 0.16)
        at += r.uniform(0.5, 1.3)
    fade = int(1.2 * SR)
    out[-fade:] *= np.linspace(1, 0, fade)
    return out


def tegang(d=16.0):
    """tension drone with a slow heartbeat (under "Ibu serius")"""
    t = t_(d)
    drone = (np.sin(2 * np.pi * 110 * t) + np.sin(2 * np.pi * 116.54 * t) + 0.5 * np.sin(2 * np.pi * 220 * t + 0.6 * np.sin(2 * np.pi * 0.7 * t))
             + 0.25 * np.sin(2 * np.pi * 329.63 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * t))
    out = drone * 0.5
    for at in np.arange(0.6, d - 1.2, 1.1):
        for dt, g in ((0, 1.0), (0.22, 0.6)):
            tt = t_(0.3)
            ph = 2 * np.pi * np.cumsum(60 + 70 * np.exp(-14 * tt)) / SR
            place(out, np.tanh(2 * np.sin(ph)) * np.exp(-12 * tt) * g * 0.8, at + dt)
    return out * np.minimum(1, t / 1.5) * np.minimum(1, (d - t) / 1.0)


def tit(d=0.22):
    """meteran token yang hampir habis: satu bip pendek bernada tinggi (Ep 5)"""
    t = t_(0.11)
    x = np.sign(np.sin(2 * np.pi * 2050 * t)) * 0.6 + np.sin(2 * np.pi * 4100 * t) * 0.25
    x *= np.minimum(1, t / 0.004) * np.minimum(1, (0.11 - t) / 0.02)
    out = np.zeros(int(d * SR))
    place(out, x, 0)
    return out


def _lowpass(x, k):
    """one-pole low-pass, k in (0, 1]: smaller = darker"""
    y = np.empty_like(x)
    acc = 0.0
    for i, v_ in enumerate(x):
        acc += k * (v_ - acc)
        y[i] = acc
    return y


def hujan(d=8.0):
    """hujan deras yang bisa di-loop (Ep 6): desis lebar + tetes acak, ujungnya disambung halus"""
    r = np.random.default_rng(61)
    n = int(d * SR)
    w = r.normal(0, 1, n)
    hiss = w - _lowpass(w, 0.25)                    # buang bagian rendah: desis
    body = _lowpass(r.normal(0, 1, n), 0.06) * 2.5   # gemuruh atap
    x = hiss * 0.5 + body
    for _ in range(260):                             # tetes di genteng / lantai
        i = int(r.integers(0, n - 400))
        t = np.arange(400) / SR
        x[i:i + 400] += np.sin(2 * np.pi * r.uniform(1800, 5200) * t) * np.exp(-t * 90) * r.uniform(0.3, 1.0)
    x *= 1 + 0.12 * np.sin(2 * np.pi * np.arange(n) / n * 3)
    f = int(0.4 * SR)                                # sambungan loop
    ramp_ = np.linspace(0, 1, f)
    x[:f] = x[:f] * ramp_ + x[-f:] * (1 - ramp_)
    return x[:n - f]


def petir(d=2.6):
    """petir: retakan pendek lalu gemuruh rendah yang memudar (Ep 6)"""
    r = np.random.default_rng(67)
    t = t_(d)
    crack = r.normal(0, 1, len(t)) * np.exp(-t * 28) * 0.9
    rumble = _lowpass(r.normal(0, 1, len(t)), 0.012) * 14 * np.exp(-t * 1.5) * np.minimum(1, t / 0.05)
    rumble *= 1 + 0.5 * np.sin(2 * np.pi * 5 * t) * np.exp(-t * 2)
    return crack + rumble


def _loop(out, total):
    """fold whatever rings past the end back onto the start, so the bed loops without a click"""
    n = int(total * SR)
    head, tail = out[:n].copy(), out[n:]
    head[: len(tail)] += tail[:n]
    return head


def misteri(bars=8):
    """Ep 9, the mystery: tip-toe pizzicato in D minor, a woodblock on the off-beats, one marimba question every two bars"""
    beat = 60 / 100
    total = bars * 4 * beat
    out = np.zeros(int(total * SR) + 2 * SR)
    roots = [38, 38, 34, 33, 38, 41, 34, 33]                 # D D Bb A | D F Bb A
    walk = [(0, 0), (1, 7), (1.5, 12), (2, 7), (3, 3), (3.5, 5)]
    ask = [[74, 77, 76, None], [74, 72, 69, None], [77, 76, 74, 73], [74, None, None, None]]
    for b in range(bars):
        t0 = b * 4 * beat
        for at, iv in walk:
            n = pluck(hz(roots[b] + 12 + iv), 0.3, 0.1)
            n = lowpass(n, 0.25) * np.exp(-9 * t_(0.3)[: len(n)])
            place(out, n * 0.9, t0 + at * beat)
        for at in (0.5, 2.5):                                  # woodblock
            tt = t_(0.06)
            place(out, np.sin(2 * np.pi * 1250 * tt) * np.exp(-70 * tt) * 0.16, t0 + at * beat)
        if b % 2 == 1:
            for i, m in enumerate(ask[(b // 2) % 4]):
                if m is not None:
                    place(out, bell(hz(m), 0.5, 9.0) * 0.2, t0 + (2 + i * 0.5) * beat)
    return _loop(out, total)


def sedih(bars=4):
    """Ep 9, Dina goes quiet: a slow pad in A minor and a few falling notes. Nothing rhythmic"""
    beat = 60 / 66
    total = bars * 4 * beat
    out = np.zeros(int(total * SR) + 3 * SR)
    prog = [[57, 60, 64], [53, 57, 60], [48, 55, 64], [55, 59, 62]]      # Am F C G
    fall = [[76, None, 72, None], [72, None, 69, None], [67, None, 64, 67], [71, None, 74, None]]
    for b in range(bars):
        t0 = b * 4 * beat
        d = 4 * beat + 1.2
        tt = t_(d)
        e = np.minimum(1, tt / 1.1) * np.minimum(1, (d - tt) / 1.2)
        pad = sum(np.sin(2 * np.pi * hz(m) * tt + 0.4 * np.sin(2 * np.pi * 0.25 * tt)) for m in prog[b % 4])
        pad += 0.5 * np.sin(2 * np.pi * hz(prog[b % 4][0] - 12) * tt)
        place(out, pad * e * 0.13, t0)
        for i, m in enumerate(fall[b % 4]):
            if m is not None:
                place(out, bell(hz(m), 2.4, 1.8) * 0.2, t0 + i * beat + 0.05)
    return _loop(out, total)


def menang(bars=8):
    """Ep 9, the truth is out: a bright strum in C with claps on two and four and a tune that climbs"""
    beat = 60 / 120
    total = bars * 4 * beat
    out = np.zeros(int(total * SR) + 2 * SR)
    chords = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]     # C G Am F
    tune = [[72, 76, 79, 76, 84, None, 79, None], [74, 79, 83, 79, 86, None, 83, None],
            [72, 76, 81, 76, 84, None, 81, 84], [72, 77, 81, 84, 88, None, 86, None]]
    for b in range(bars):
        t0 = b * 4 * beat
        ch = chords[b % 4]
        for q in range(8):                                     # strum on every eighth, louder on the beat
            for i, m in enumerate(ch):
                place(out, pluck(hz(m + 12), 0.5, 0.5) * (0.2 if q % 2 == 0 else 0.1), t0 + q * beat / 2 + i * 0.01)
        for q in range(4):                                     # bouncing bass
            tt = t_(beat * 0.9)
            place(out, np.sin(2 * np.pi * hz(ch[0] - 24 + (12 if q % 2 else 0)) * tt) * np.exp(-5 * tt) * 0.34, t0 + q * beat)
        for q in (1, 3):                                       # claps
            for dt in (0, 0.012, 0.026):
                n = rng.normal(0, 1, int(0.07 * SR)) * np.exp(-np.linspace(0, 9, int(0.07 * SR)))
                place(out, n * 0.11, t0 + q * beat + dt)
        if b >= 0:
            for i, m in enumerate(tune[b % 4]):
                if m is not None:
                    place(out, bell(hz(m), 0.6, 6.0) * 0.14, t0 + i * beat / 2)
    return _loop(out, total)


if __name__ == "__main__":
    import sys
    only = set(sys.argv[1:])
    ALL = [("bgm", bgm, 0.8), ("love", love, 0.8)] + [(n, fn, 0.9) for n, fn in [
        ("creak", creak), ("chime", chime), ("scratch", scratch), ("kick", kick), ("splash", splash),
        ("thud", thud), ("pop", pop), ("poof", poof), ("whoosh", whoosh), ("ding", ding), ("srooot", srooot), ("sting", sting), ("tektek", tektek), ("mobil", mobil),
        ("tetot", tetot), ("womp", womp), ("boing", boing), ("kaching", kaching), ("notif", notif), ("riser", riser), ("dug", dug), ("tit", tit), ("petir", petir)]]
    ALL += [("jangkrik", jangkrik, 0.5), ("burung", burung, 0.5), ("tegang", tegang, 0.8), ("hujan", hujan, 0.5)]
    ALL += [("misteri", misteri, 0.8), ("sedih", sedih, 0.8), ("menang", menang, 0.8)]   # Ep 9: one bed per act
    for name, fn, gain in ALL:
        if not only or name in only:
            write(name, fn(), gain)
