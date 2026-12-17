"""Efek suara telepon untuk satu klip: hanya 350-3200 Hz yang lewat, sedikit dipadatkan, seperti pengeras suara HP.
Dipakai untuk pegawai kedai di Ep 11 (suaranya terdengar dari HP Apri). ffmpeg bawaan Remotion tidak punya
highpass/lowpass, jadi saringannya dikerjakan numpy.

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/efek_telepon.py masuk.mp3 keluar.mp3
"""
import pathlib
import sys
import wave

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

SR = 44100


def telepon(src, dst, lo=350.0, hi=3200.0):
    x = np.asarray(v.load_pcm(src, SR)[0], dtype=float)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    # tepi saringan dibuat landai (bukan tembok) supaya tidak berdenging
    gain = 1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 8) / np.sqrt(1 + (f / hi) ** 8)
    y = np.fft.irfft(np.fft.rfft(x) * gain, len(x))
    y = np.tanh(y / (np.abs(y).max() or 1) * 2.2)          # dipadatkan: pengeras suara kecil
    y = y / (np.abs(y).max() or 1) * min(0.89, np.abs(x).max() * 1.15)
    tmp = v.ROOT / "out" / "_tmp_telepon.wav"
    with wave.open(str(tmp), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
    v.ffmpeg("-loglevel", "error", "-y", "-i", str(tmp), "-b:a", "160k", str(dst))
    tmp.unlink(missing_ok=True)


if __name__ == "__main__":
    telepon(sys.argv[1], sys.argv[2])
    print("telepon:", sys.argv[2])
