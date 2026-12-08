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


if __name__ == "__main__":
    import sys
    only = set(sys.argv[1:])
    ALL = [("bgm", bgm, 0.8), ("love", love, 0.8)] + [(n, fn, 0.9) for n, fn in [
        ("creak", creak), ("chime", chime), ("scratch", scratch), ("kick", kick), ("splash", splash),
        ("thud", thud), ("pop", pop), ("poof", poof), ("whoosh", whoosh), ("ding", ding), ("srooot", srooot), ("sting", sting), ("tektek", tektek)]]
    for name, fn, gain in ALL:
        if not only or name in only:
            write(name, fn(), gain)
