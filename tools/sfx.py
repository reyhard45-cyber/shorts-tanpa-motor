"""Synthesize royalty-free background music + SFX (numpy only).

Usage:  .venv/Scripts/python -I tools/music.py [seconds]
Writes public/music/bed.wav and public/sfx/{pop,whoosh,ding}.wav
"""
import pathlib
import sys
import wave

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
SR = 32000
rng = np.random.default_rng(7)


def write(path: pathlib.Path, x: np.ndarray):
    path.parent.mkdir(parents=True, exist_ok=True)
    x = np.clip(x, -1, 1)
    data = (x * 32767).astype(np.int16)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


def note(m):  # midi -> Hz
    return 440.0 * 2 ** ((m - 69) / 12)


def env(n, a, r):
    e = np.ones(n)
    ai, ri = int(a * SR), int(r * SR)
    e[:ai] = np.linspace(0, 1, ai) if ai else 1
    if ri:
        e[-ri:] *= np.linspace(1, 0, ri)
    return e


def lowpass(x, k=0.08):
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc += k * (v - acc)
        y[i] = acc
    return y


def music(seconds: float):
    bpm = 104
    beat = 60 / bpm
    bar = beat * 4
    n = int(seconds * SR)
    out = np.zeros(n + SR * 4)
    t_all = np.arange(n + SR * 4) / SR
    # C - G - Am - F  (2 bars each), voiced around middle C
    prog = [
        ([48], [60, 64, 67, 72]),
        ([43], [59, 62, 67, 71]),
        ([45], [60, 64, 69, 72]),
        ([41], [60, 65, 69, 72]),
    ]
    arp_pat = [0, 2, 1, 3, 2, 1, 3, 2]
    t = 0.0
    k = 0
    while t < seconds:
        bass, chord = prog[k % 4]
        dur = bar * 2
        i0 = int(t * SR)
        m = int(dur * SR) + int(0.6 * SR)
        tt = np.arange(m) / SR
        seg = np.zeros(m)
        # pad: soft detuned triangle-ish (sum of odd harmonics)
        for nn in chord:
            f = note(nn)
            for det in (-0.6, 0.6):
                ph = 2 * np.pi * (f + det) * tt
                seg += 0.05 * (np.sin(ph) + np.sin(3 * ph) / 9 + np.sin(5 * ph) / 25)
        seg *= env(m, 0.5, 0.8)
        # bass: root on beats 1 and 3
        for b in range(8):
            if b % 2 == 0:
                bi = int(b * beat * SR)
                L = int(beat * 1.6 * SR)
                bt = np.arange(L) / SR
                f = note(bass[0])
                tone = 0.22 * np.sin(2 * np.pi * f * bt) * np.exp(-bt * 2.2)
                seg[bi:bi + L] += tone[: max(0, min(L, m - bi))]
        # pluck arpeggio (eighth notes), enters after 8 bars
        if t >= bar * 8:
            for e8 in range(16):
                ni = chord[arp_pat[e8 % 8]] + 12
                bi = int(e8 * beat / 2 * SR)
                L = int(0.45 * SR)
                bt = np.arange(L) / SR
                f = note(ni)
                tone = (np.sin(2 * np.pi * f * bt) + 0.3 * np.sin(4 * np.pi * f * bt)) * np.exp(-bt * 9)
                vel = 0.07 if e8 % 2 == 0 else 0.05
                seg[bi:bi + L] += vel * tone[: max(0, min(L, m - bi))]
        # soft shaker on offbeats after 16 bars
        if t >= bar * 16:
            for e8 in range(16):
                if e8 % 2 == 1:
                    bi = int(e8 * beat / 2 * SR)
                    L = int(0.07 * SR)
                    nz = rng.standard_normal(L) * np.exp(-np.arange(L) / SR * 60)
                    nz = nz - lowpass(nz, 0.3)  # crude high-pass
                    seg[bi:bi + L] += 0.03 * nz[: max(0, min(L, m - bi))]
        end = min(len(out), i0 + m)
        out[i0:end] += seg[: end - i0]
        t += dur
        k += 1
    out = out[:n]
    # gentle overall fade
    out *= env(n, 2.0, 4.0)
    out /= np.max(np.abs(out)) + 1e-9
    out *= 0.85
    write(ROOT / "public" / "sfx" / "bed.wav", out)


def sfx():
    # pop: quick pitch drop blip
    L = int(0.14 * SR)
    tt = np.arange(L) / SR
    f = 900 * np.exp(-tt * 18) + 300
    ph = 2 * np.pi * np.cumsum(f) / SR
    pop = np.sin(ph) * np.exp(-tt * 28)
    write(ROOT / "public" / "sfx" / "pop.wav", 0.8 * pop)
    # whoosh: band-limited noise with swelling envelope
    L = int(0.55 * SR)
    tt = np.arange(L) / SR
    nz = rng.standard_normal(L)
    lp = lowpass(nz, 0.05)
    hp = lp - lowpass(lp, 0.01)
    e = np.sin(np.pi * tt / tt[-1]) ** 2
    wh = hp * e
    wh /= np.max(np.abs(wh))
    write(ROOT / "public" / "sfx" / "whoosh.wav", 0.6 * wh)
    # ding: bell-ish for stats
    L = int(0.9 * SR)
    tt = np.arange(L) / SR
    d = (np.sin(2 * np.pi * 1318 * tt) + 0.5 * np.sin(2 * np.pi * 2637 * tt) + 0.25 * np.sin(2 * np.pi * 3951 * tt)) * np.exp(-tt * 5)
    write(ROOT / "public" / "sfx" / "ding.wav", 0.4 * d / np.max(np.abs(d)))



def extras():
    # rapid-fire poofs for the vanishing motors (~1.2 s of staggered pops)
    L = int(1.6 * SR); out = np.zeros(L)
    for k in range(14):
        t0 = int((0.05 + 0.08 * k + rng.uniform(0, 0.04)) * SR); n = int(0.18 * SR); tt = np.arange(n) / SR
        nz = rng.standard_normal(n); lp = lowpass(nz, 0.12)
        out[t0:t0 + n] += 0.6 * lp * np.exp(-tt * 22) * rng.uniform(0.6, 1.0)
    write(ROOT / "public" / "sfx" / "poofs.wav", 0.9 * out / np.max(np.abs(out)))
    # scooter engine idle loop (2 s, seamless-ish): 4-stroke putter at ~28 Hz + buzzy harmonics + noise
    L = int(2.0 * SR); tt = np.arange(L) / SR
    f0 = 28.0
    saw = 2 * ((tt * f0) % 1) - 1
    put = np.sin(2 * np.pi * f0 * tt) ** 8
    buzz = np.sin(2 * np.pi * f0 * 4 * tt) * 0.4 + np.sin(2 * np.pi * f0 * 6 * tt) * 0.2
    nz = lowpass(rng.standard_normal(L), 0.2) * 0.4
    eng = (0.5 * saw + buzz) * (0.4 + 0.6 * put) + nz * put
    eng = lowpass(eng, 0.25)
    eng /= np.max(np.abs(eng))
    write(ROOT / "public" / "sfx" / "engine.wav", 0.8 * eng)

if __name__ == "__main__":
    secs = float(sys.argv[1]) if len(sys.argv) > 1 else 240
    sfx()
    extras()
    music(secs)
    print("ok")
