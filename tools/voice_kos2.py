"""Dialog "Kos Bu Endang" Bagian 1 v2 (naskah final v2 di KOS-BU-ENDANG.md)
-> public/voice/kos2/<id>.mp3 + src/videos/kos/voice2.json + out/kos/dialog_preview_v2.mp3

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos2.py [--dry-run] [--redo a12,a19]

- Key: ELEVENLABS_API_KEY dibaca dari ../video-tanpa-motor/.env (jangan dibuka/dicetak).
- Paket gratis -> suara premade lewat API. Baris yang tidak berubah tidak dibuat ulang (cache hash).
  `--redo id,id` membuat ulang baris tertentu (take baru) walau teksnya sama.
- Adit = rekaman manual (Voice Library "Tri Nugraha Ramadhani", di-generate user di web) di
  public/voice/kos2/manual/adit.mp3: kelima baris Adit berurutan dengan jeda. File itu dipotong otomatis
  berdasarkan jeda hening, lalu nadanya dinaikkan ADIT_PITCH. Selama file belum ada, baris Adit jadi slot
  kosong (durasi perkiraan) supaya timeline tetap bisa disusun.
voice2.json: {fps, total, lines: [{id, who, start, end, file|null, words: [{f, e, w}]}]}  (frame global, 30 fps)
"""
import base64
import hashlib
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "voice" / "kos2"
JSON_OUT = ROOT / "src" / "videos" / "kos" / "voice2.json"
PREVIEW = ROOT / "out" / "kos" / "dialog_preview_v2.mp3"
CACHE = ROOT / "tools" / "voice_kos2_cache.json"
FPS = 30
MODEL = "eleven_v4"

# premade voices; stability lebih rendah dari v1 supaya lebih ekspresif (v1 dinilai kaku)
VOICES = {
    "apri": ("bIHbv24MWmeRgasZH58o", 0.25),   # Will
    "endang": ("pFZP5JQG7iQjIQuC4Bku", 0.25),  # Lily
    "dina": ("EXAVITQu4vr4xnSDxMaL", 0.30),   # Sarah
    "reza": ("iP95p4xoKVk53GoZ742B", 0.30),   # Chris
}
# PEMERAN INDONESIA (dipilih user 11 Des 2026 dari klip audisi, berlaku MULAI EP 5; Ep 1-4 tetap premade di atas).
# Voice library ElevenLabs, penutur Indonesia, bisa lewat API sejak user berlangganan Starter (akun Pool "akuncreator").
# Karena penuturnya Indonesia, aturan logat untuk premade TIDAK berlaku: tag emosi berbahasa Inggris dipakai di tiap
# baris dan kata serapan dieja biasa, persis cara klip audisi dibuat. Stability 0.5 seperti audisi.
PEMERAN_INDO = {
    "apri": ("qqm4QGrQMDAtp2MK9OlV", 0.5),    # Ipin - Conversational
    "dina": ("8gyW5JRM2tmNZd69QqSq", 0.5),    # Citra - Lively and Relatable
    "endang": ("33CcLXrtC3da6JgG9rLB", 0.5),  # Sekar - Sassy and Dramatic
    "reza": ("ZCzIM36vXq7uJIio9s8g", 0.5),    # Rizky - Upbeat and Persuasive
    "isti": ("qXOoUJU1h7AiwSe4ltRA", 0.5),    # Zulfa - Upbeat (dipilih user 12 Des 2026 dari audisi_isti.mp3, kandidat 1)
    "dodi": ("YfJ5oZ4aBgYs5gWJva1W", 0.5),    # Budi - Punchy and Assertive; Bang Dodi, Ep 9 (dipilih user 12 Des 2026 dari audisi_dodi.mp3, kandidat 1)
    "pegawai": ("TrU3igk19A4aIUi2GAA2", 0.35),  # Velora - Warm, Youthful & Conversational; pegawai kedai di telepon, Ep 11 (dipilih user 17 Des 2026: kandidat 1, lalu "Versi B" yang lebih luwes)
    "kasir": ("JHaelifedLm9HxMzB9A5", 0.5),   # Haki - Friendly; kasir toko "Struk dari Besok" (dipilih user 21 Des 2026 dari audisi_kasir.mp3, kandidat 3)
}
ADIT_INDO = ("lFjzhZHq0NwTRiu2GQxy", 0.5)     # Tri Nugraha, +4 semitone; tidak perlu lagi ditempel manual di web
ADIT_SRC = OUT_DIR / "manual" / "adit.mp3"
# Titik potong manual (detik) untuk take web 3 Des 2026 (ElevenLabs v4, Tri Nugraha). Jeda di dalam teriakan
# a05 lebih panjang daripada jeda antar baris, jadi pemotong otomatis salah gabung. Kosongkan list ini kalau
# rekamannya diganti, supaya kembali memakai potongan otomatis dari jeda hening.
ADIT_SEGS = [(0.12, 2.54), (3.00, 3.62), (4.00, 6.15), (6.39, 8.49), (8.99, 11.70)]
ADIT_PITCH = 4
# Sumber suara Adit:
#   "manual" = rekaman web Tri Nugraha di ADIT_SRC, nada +ADIT_PITCH (yang dipakai render ep1 v2).
#   "api"    = premade Liam lewat API/Pool seperti tokoh lain, lalu nadanya dinaikkan ADIT_API_PITCH semitone.
# Jalur "api" dibuat 7 Des 2026: voice library (Tri Nugraha) dan Voice Design ditolak di paket gratis, user tidak mau
# repot membuat voice di web, dan dari contoh +4/+8/+12 (out/kos/_suara-coba/contoh_adit/) user memilih +8.
# Mengganti ke "api" membuat ulang 5 baris Adit (memotong kredit) dan menggeser timeline, jadi video harus dirender ulang.
ADIT_ENGINE = "manual"  # "api" (Liam +8) sempat dipakai untuk ep1 v2 pada 7 Des 2026, lalu ditolak user: "pake liam ga cocok"
ADIT_API = ("TX3LPaxmHKxFdv7VOQHJ", 0.30)  # Liam
ADIT_API_PITCH = 8
# Liam di stability 0.30 bicaranya pelan: di render pertama baris Adit 3-6 dB di bawah versi lama. Dikeraskan segini,
# tapi tiap klip dibatasi supaya puncaknya tidak lewat -1 dBFS (teriakan a05 sudah keras, jadi hampir tidak naik).
ADIT_API_GAIN_DB = 4.0

# Mesin suara. "elevenlabs" = premade lewat API + rekaman manual Adit (versi awal v2).
# "voicestudio" = OmniVoice di Google Colab, dibuat MIRIP suara ElevenLabs (pitch per tokoh dicocokkan, durasi tiap
# baris disamakan), tanpa meng-clone audionya. Sumber: public/voice/kos2/omnivoice_mirip/<id>.wav dari
# tools/colab_kos_voices_tetap.py. Hasil olahan ke public/voice/kos2/ov/, jadi file ElevenLabs tidak tersentuh.
# Dipilih user 5 Des 2026. Lisensi OmniVoice CC-BY-NC (non-komersial).
ENGINE = "elevenlabs"
OV_SRC = OUT_DIR / "omnivoice_mirip"
OV_OUT = OUT_DIR / "ov"
# Panjang slot tiap baris dikunci sama dengan timeline ElevenLabs (cadangan voice2_elevenlabs.json), supaya
# blocking/kamera v2 yang sudah dicek tidak bergeser; suara VoiceStudio yang lebih pendek cukup selesai lebih awal.
OV_SLOTS = JSON_OUT.parent / "voice2_elevenlabs.json"
# take pengganti per baris kalau take utama rusak. a23 take 5 Des hampir hening semua (cuma "Din!"), jadi diambil
# ulang 6 seed lewat tools/colab_kos_a23.py; s12 dipilih karena bentuk gelombangnya utuh (Din! / Hape kamu ... / di mobilku).
OV_TAKE = {"a23": "a23_takes/a23_s12.wav"}

# (id, tokoh, jeda_sebelum_detik, teks). Nomor id = nomor baris di naskah. "=a28" = pakai ulang audio baris lain.
LINES = [
    ("a00", "apri", 1.10, "=a28"),  # cold open: es teh surut dulu, baru "Sering?"
    # "5 menit sebelumnya..." + Apri mengendap-endap (kartu nama)
    ("a02", "adit", 3.40, "Bang Apri mau ke mana? Kok jinjit-jinjit?"),
    ("a03", "apri", 0.30, "[whispers] Sst! Jangan bilang Bu Endang, ya... Nanti Abang beliin es."),
    ("a04a", "adit", 0.25, "Es apa?"),
    ("a04b", "apri", 0.20, "[whispers] Es apa aja. Yang penting diem."),
    # Adit mengangguk, Apri lanjut jalan, Adit tarik napas
    ("a05", "adit", 1.40, "BU ENDANG! BANG APRI KABUR LAGI!"),
    ("a06", "apri", 0.70, "[sighs] ...Dit. Esnya batal."),
    # pintu terbuka, Bu Endang keluar bawa centong
    ("a07", "endang", 0.80, "[stern] Apri. Kos. Tiga bulan."),
    ("a08", "apri", 0.30, "[nervous] Bu... kiriman dari kampung lagi di jalan, Bu. Sumpah."),
    ("a09", "endang", 0.30, "[sarcastic] Dari Agustus di jalan terus. Dikirim pakai apa? Siput?"),
    ("a10", "adit", 0.15, "Siput! Hahaha!"),
    # pagar berderit, Dina masuk menarik koper
    ("a11", "dina", 1.80, "[softly] Permisi... Bu Endang? Saya Dina, yang kemarin telepon."),
    ("a12", "endang", 0.30, "[excited] Ya ampun, Neng Dina! Sini, sini atuh. Udah bayar tiga bulan di muka, lho... anak baik."),
    ("a13", "apri", 0.50, "[confident] Sini, biar aku bawain."),
    ("a14", "apri", 0.50, "[straining] Hngg... hnggh...!"),
    # Dina angkat koper satu tangan
    ("a15", "dina", 0.90, "[cheerfully] Nggak apa-apa. Aku udah biasa angkat karung kopi."),
    ("a16", "apri", 0.30, "[breathless] Oh... iya. Aku tadi cuma... ngecek rodanya."),
    ("a17", "adit", 0.20, "Bang Apri angkat galon aja minta tolong aku."),
    ("a18", "apri", 0.20, "[annoyed] DIT."),
    ("a19", "dina", 0.60, "[warmly] Tapi makasih, ya, udah mau bantu."),
    ("a20", "dina", 0.60, "Kamarku yang mana, Bu?"),
    ("a21", "endang", 0.30, "Atas. Sebelahan sama Apri."),
    ("a22", "apri", 0.60, "[whispers] [happy] Sebelahan..."),
    # suara dari pagar
    ("a23", "reza", 1.00, "[cheerful] Din! Hape kamu ketinggalan, nih... di mobilku."),
    # Reza masuk, glow lebih terang
    ("a24", "dina", 1.40, "[delighted] Ya ampun, Rezaa! Makasih!"),
    ("a25", "reza", 0.40, "[friendly] Sekalian, Bu. Kopi buat penghuni sini."),
    ("a26", "endang", 0.40, "[whispers] Neng... itu siapa? Kasep pisan."),
    ("a27", "dina", 0.40, "[shy] Itu Reza, Bu. Nanti dia bakal sering ke sini."),
    # musik putus, es teh surut (srooot)
    ("a28", "apri", 1.60, "[sad] [whispers] Sering?"),
]
TAIL_S = 3.2  # kartu hitam "BAGIAN 2"
# premade v4 bicara lambat untuk sitkom: klip asli (raw/) dipercepat SPEED tanpa mengubah nada, jeda depan dipangkas
SPEED = 1.12
LINE_SPEED = {"a23": 1.0}  # baris yang kata kuncinya harus jelas tidak dipercepat
WHO_SPEED = {}  # kecepatan per tokoh (kalah oleh LINE_SPEED); diisi pakai_pemeran_indo()
LINE_GAIN = {}  # dB per baris, untuk bisikan yang terlalu pelan (dibatasi supaya puncaknya tidak pecah)
# ejaan fonetik buat TTS -> ejaan yang tampil di subtitle
SUB_FIX = {"Hape": "HP"}
RAW = OUT_DIR / "raw"


FFMPEG_EXE = ROOT / "node_modules" / "@remotion" / "compositor-win32-x64-msvc" / "ffmpeg.exe"


def ffmpeg(*args):
    # ffmpeg bawaan Remotion dipanggil langsung kalau ada (lewat npx tiap panggilan butuh beberapa detik)
    if FFMPEG_EXE.exists():
        cmd = [str(FFMPEG_EXE), "-hide_banner", *args]
    else:
        cmd = ["npx.cmd" if sys.platform == "win32" else "npx", "remotion", "ffmpeg", "-hide_banner", *args]
    return subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, check=True)


def duration(path):
    info = ffmpeg("-i", str(path), "-f", "null", "-").stderr
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", info)
    return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))


def voiced_segments(path, noise="-35dB", d=0.25):
    info = ffmpeg("-i", str(path), "-af", f"silencedetect=noise={noise}:d={d}", "-f", "null", "-").stderr
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", info)
    dur = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", info)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", info)]
    segs, cur = [], 0.0
    for a, b in zip(starts, ends + [dur] * (len(starts) - len(ends))):
        if a - cur > 0.05:
            segs.append((cur, a))
        cur = b
    if dur - cur > 0.05:
        segs.append((cur, dur))
    return segs, dur


def words_plain(text):
    """teks tanpa [tag] -> daftar kata"""
    return [w for w in re.sub(r"\[[^\]]*\]", " ", text).split() if re.search(r"\w", w)]


def words_from_alignment(chars, starts, ends):
    """chars -> words, skipping everything inside [tags] (multi-word tags too) and punctuation-only tokens"""
    text = "".join(chars)
    inside = [False] * len(text)
    for m in re.finditer(r"\[[^\]]*\]", text):
        for i in range(m.start(), m.end()):
            inside[i] = True
    out = []
    for m in re.finditer(r"\S+", text):
        if any(inside[m.start():m.end()]):
            continue
        tok = m.group(0)
        if not re.search(r"\w", tok):
            continue
        out.append({"t": starts[m.start()], "e": ends[m.end() - 1], "w": tok.strip("\"â€œâ€")})
    return out


def spread_words(text, sa, sb):
    """kata disebar merata (bobot panjang kata) di dalam [sa, sb]"""
    ws = words_plain(text)
    wts = [len(re.sub(r"[^\w]", "", w)) + 1 for w in ws]
    out, pos = [], sa
    for w, k in zip(ws, wts):
        e = pos + (sb - sa) * k / sum(wts)
        out.append({"t": round(pos, 3), "e": round(e, 3), "w": w})
        pos = e
    return out


def pakai_pemeran_indo():
    """episode baru (mulai Ep 5): semua tokoh dari voice library Indonesia, Adit ikut lewat API"""
    global VOICES, ADIT_ENGINE, ADIT_API, ADIT_API_PITCH, ADIT_API_GAIN_DB, WHO_SPEED
    VOICES = dict(PEMERAN_INDO)
    # Apri (Ipin) dipakai pada kecepatan aslinya: permintaan user 11 Des 2026 sesudah mendengar dialog Ep 5
    # ("apri pake opsi 3 tapi yg ori" = tanpa dipercepat). Tokoh lain tetap SPEED.
    WHO_SPEED = {"apri": 1.0}
    ADIT_ENGINE, ADIT_API, ADIT_API_PITCH, ADIT_API_GAIN_DB = "api", ADIT_INDO, 4, 0.0


def api_voice(who):
    """(voice_id, stability) kalau tokoh ini dibuat lewat API, None kalau dari rekaman manual"""
    if who == "adit":
        return ADIT_API if ADIT_ENGINE == "api" else None
    return VOICES[who]


def adit_lines(cache):
    """potong rekaman manual Adit jadi baris-baris, atau slot kosong kalau belum ada"""
    ids = [(lid, text) for lid, who, _, text in LINES if who == "adit"]
    if not ADIT_SRC.exists():
        for lid, text in ids:
            est = 0.35 + 0.075 * len(text)
            cache[lid] = {"hash": "placeholder", "dur": est, "words": spread_words(text, 0.0, est), "missing": True}
        print(f"Adit: {ADIT_SRC.relative_to(ROOT)} belum ada -> {len(ids)} slot kosong")
        return
    h = hashlib.sha1(f"adit|{ADIT_SRC.stat().st_mtime}|{ADIT_PITCH}".encode()).hexdigest()[:12]
    if all(cache.get(lid, {}).get("hash") == h and (OUT_DIR / f"{lid}.mp3").exists() for lid, _ in ids):
        return
    segs = list(ADIT_SEGS) if ADIT_SEGS else voiced_segments(ADIT_SRC)[0]
    while len(segs) > len(ids):  # gabungkan potongan yang jedanya paling pendek
        k = min(range(len(segs) - 1), key=lambda i: segs[i + 1][0] - segs[i][1])
        segs[k:k + 2] = [(segs[k][0], segs[k + 1][1])]
    if len(segs) < len(ids):
        sys.exit(f"Adit: hanya ketemu {len(segs)} potongan suara, butuh {len(ids)}. Beri jeda lebih panjang antar baris.")
    r = 2 ** (ADIT_PITCH / 12)
    for (lid, text), (sa, sb) in zip(ids, segs):
        t0, t1 = max(0.0, sa - 0.06), sb + 0.12
        out = OUT_DIR / f"{lid}.mp3"
        ffmpeg("-loglevel", "error", "-y", "-ss", f"{t0}", "-to", f"{t1}", "-i", str(ADIT_SRC),
               "-af", f"asetrate=44100*{r},aresample=44100,atempo={1 / r}", "-b:a", "160k", str(out))
        dur = duration(out)
        cache[lid] = {"hash": h, "dur": dur, "words": spread_words(text, 0.04, dur - 0.08)}
        print(f"{lid} (manual Adit, +{ADIT_PITCH}): {dur:.2f}s  {text}")


def load_pcm(path, sr=44100):
    """audio -> numpy mono float (lewat ffmpeg remotion; build-nya tidak punya volumedetect/astats)"""
    import numpy as np

    tmp = ROOT / "out" / "_tmp_voice.wav"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    ffmpeg("-loglevel", "error", "-y", "-i", str(path), "-ac", "1", "-ar", str(sr), "-f", "wav", str(tmp))
    raw = tmp.read_bytes()
    i = raw.find(b"data") + 8
    return np.frombuffer(raw[i:i + (len(raw) - i) // 2 * 2], np.int16).astype(np.float32) / 32768, sr


def voiced_stats(x, sr):
    """(awal suara, akhir suara, RMS bagian bersuara dB, puncak) â€” frame 20 ms, bersuara = > -30 dB dari frame terkeras"""
    import numpy as np

    n = int(0.02 * sr)
    fr = np.sqrt(np.array([np.mean(x[i:i + n] ** 2) for i in range(0, len(x) - n, n)]) + 1e-12)
    on = np.where(fr > fr.max() * 10 ** (-30 / 20))[0]
    a, b = on[0] * n / sr, (on[-1] + 1) * n / sr
    rms = 20 * np.log10(np.sqrt(np.mean(fr[on] ** 2)))
    return a, b, rms, float(np.abs(x).max())


def ov_lines():
    """VoiceStudio: pangkas hening, samakan loudness dengan rata-rata klip ElevenLabs, kata disebar di bagian bersuara"""
    import statistics

    OV_OUT.mkdir(parents=True, exist_ok=True)
    ref = [voiced_stats(*load_pcm(OUT_DIR / f"{lid}.mp3"))[2] for lid, _, _, t in LINES
           if not t.startswith("=") and (OUT_DIR / f"{lid}.mp3").exists()]
    target = statistics.median(ref)
    print(f"target loudness (median ElevenLabs, bagian bersuara): {target:.1f} dB")
    slots = {l["id"]: (l["end"] - l["start"]) / FPS for l in json.loads(OV_SLOTS.read_text(encoding="utf-8"))["lines"]}
    out = {}
    for lid, who, _, text in LINES:
        if text.startswith("="):
            continue
        src = OV_SRC / OV_TAKE.get(lid, f"{lid}.wav")
        x, sr = load_pcm(src)
        a, b, rms, peak = voiced_stats(x, sr)
        gain = target - rms
        limit = 20 * __import__("math").log10(0.89 / peak)  # puncak maks -1 dBFS
        note = ""
        if gain > limit:
            gain, note = limit, "  (dibatasi puncak)"
        t0, t1 = max(0.0, a - 0.05), min(len(x) / sr, b + 0.12)
        ffmpeg("-loglevel", "error", "-y", "-ss", f"{t0:.3f}", "-to", f"{t1:.3f}", "-i", str(src),
               "-af", f"volume={gain:.2f}dB", "-ar", "44100", "-b:a", "160k", str(OV_OUT / f"{lid}.mp3"))
        voiced = b - a
        dur = max(t1 - t0, slots.get(lid, 0.0))
        if voiced < 0.35 * slots.get(lid, voiced):
            note += "  !! suara jauh lebih pendek dari slot, cek take"
        out[lid] = {"dur": dur, "words": spread_words(text, a - t0, b - t0)}
        print(f"{lid} {who:6} suara {voiced:5.2f}s slot {dur:5.2f}s  {rms:6.1f} dB -> {gain:+5.1f} dB{note}")
    return out


def write_timeline(get, file_of):
    t, lines = 0.0, []
    for lid, who, gap, text in LINES:
        src = text[1:] if text.startswith("=") else lid
        c = get(src)
        t += gap
        lines.append({
            "id": lid, "who": who, "start": round(t * FPS), "end": round((t + c["dur"]) * FPS),
            "file": file_of(src, c),
            "words": [{"f": round((t + w["t"]) * FPS), "e": round((t + w["e"]) * FPS), "w": SUB_FIX.get(w["w"], w["w"])} for w in c["words"]],
        })
        t += c["dur"]
    total = round((t + TAIL_S) * FPS)
    JSON_OUT.write_text(json.dumps({"fps": FPS, "total": total, "lines": lines}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"total {total} frame = {total / FPS:.1f}s")
    return lines, total


def write_preview(lines, total):
    """pratinjau: semua baris di posisi timeline-nya (slot Adit yang belum ada = hening)"""
    have = [l for l in lines if l["file"]]
    args = ["-loglevel", "error", "-y"]
    for l in have:
        args += ["-i", str(OUT_DIR / pathlib.Path(l["file"]).name)]   # klip dari OUT_DIR yang aktif (varian percobaan punya folder sendiri)
    parts = [f"[{i}:a]adelay=delays={round(l['start'] / FPS * 1000)}:all=1[d{i}]" for i, l in enumerate(have)]
    mix = "".join(f"[d{i}]" for i in range(len(have))) + f"amix=inputs={len(have)}:normalize=0,apad=whole_dur={total / FPS:.2f}[out]"
    PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    ffmpeg(*args, "-filter_complex", ";".join(parts) + ";" + mix, "-map", "[out]", "-b:a", "160k", str(PREVIEW))
    print(f"pratinjau: {PREVIEW.relative_to(ROOT)}")


def main():
    if ENGINE == "voicestudio":
        ov = ov_lines()
        lines, total = write_timeline(lambda src: ov[src], lambda src, c: f"voice/kos2/ov/{src}.mp3")
        # kunci start/end ke frame timeline ElevenLabs persis (pembulatan per baris bisa geser 1-2 frame)
        ref = json.loads(OV_SLOTS.read_text(encoding="utf-8"))
        slot = {l["id"]: l for l in ref["lines"]}
        for l in lines:
            d = slot[l["id"]]["start"] - l["start"]
            l["start"], l["end"] = slot[l["id"]]["start"], slot[l["id"]]["end"]
            l["words"] = [{**w, "f": w["f"] + d, "e": w["e"] + d} for w in l["words"]]
        total = ref["total"]
        JSON_OUT.write_text(json.dumps({"fps": FPS, "total": total, "lines": lines}, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"timeline dikunci ke ElevenLabs: total {total} frame = {total / FPS:.1f}s")
        write_preview(lines, total)
        return
    dry = "--dry-run" in sys.argv
    redo = set()
    if "--redo" in sys.argv:
        redo = set(sys.argv[sys.argv.index("--redo") + 1].split(","))
    cache = json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}
    RAW.mkdir(parents=True, exist_ok=True)
    for lid, who, _, text in LINES:  # migrasi sekali: klip lama di OUT_DIR -> raw/
        if who != "adit" and not text.startswith("=") and not (RAW / f"{lid}.mp3").exists() and (OUT_DIR / f"{lid}.mp3").exists():
            (OUT_DIR / f"{lid}.mp3").rename(RAW / f"{lid}.mp3")

    todo = []
    for lid, who, _, text in LINES:
        if api_voice(who) is None or text.startswith("="):
            continue
        vid, stab = api_voice(who)
        h = hashlib.sha1(f"{MODEL}|{vid}|{stab}|{text}".encode()).hexdigest()[:12]
        if lid in redo or cache.get(lid, {}).get("hash") != h or not (RAW / f"{lid}.mp3").exists():
            todo.append((lid, vid, stab, text, h))
    print(f"baris baru: {len(todo)}  karakter: {sum(len(t) for _, _, _, t, _ in todo)}")
    if dry:
        return
    if todo:
        from dotenv import load_dotenv

        load_dotenv(r"D:/PROJECT/video-tanpa-motor/.env")
        import runpy

        from elevenlabs import VoiceSettings

        # Lewat ElevenLabs Pool (gabungan semua akun) kalau jalan; kalau tidak, pakai key .env.
        client = runpy.run_path(r"D:/PROJECT/video-tanpa-motor/tools/el_pool.py")["make_client"]()
        for lid, vid, stab, text, h in todo:
            r = client.text_to_speech.convert_with_timestamps(
                voice_id=vid, text=text, model_id=MODEL, language_code="id", output_format="mp3_44100_128",
                voice_settings=VoiceSettings(stability=stab, similarity_boost=0.75),
            )
            audio = base64.b64decode(r.audio_base_64)
            (RAW / f"{lid}.mp3").write_bytes(audio)
            al = r.normalized_alignment or r.alignment
            words = words_from_alignment(al.characters, al.character_start_times_seconds, al.character_end_times_seconds)
            dur = max(len(audio) * 8 / 128000, al.character_end_times_seconds[-1] + 0.1)
            cache[lid] = {"hash": h, "dur": dur, "words": words}
            CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1), encoding="utf-8")
            print(f"{lid}: {dur:.2f}s  {' '.join(w['w'] for w in words)}", flush=True)

    # percepat + pangkas jeda depan -> OUT_DIR/<id>.mp3 (timing kata ikut diskalakan)
    for lid, who, _, text in LINES:
        if api_voice(who) is None or text.startswith("="):
            continue
        c = cache[lid]
        lead = max(0.0, (c["words"][0]["t"] if c["words"] else 0.0) - 0.05)
        sp = LINE_SPEED.get(lid, WHO_SPEED.get(who, SPEED))
        pitch = ADIT_API_PITCH if who == "adit" else 0
        naik = LINE_GAIN.get(lid, 0)
        key = f"{c['hash']}|{sp}|{lead:.3f}" + (f"|p{pitch}|g{ADIT_API_GAIN_DB}" if pitch else "") + (f"|v{naik}" if naik else "")
        if c.get("proc", {}).get("key") == key and (OUT_DIR / f"{lid}.mp3").exists():
            continue
        r = 2 ** (pitch / 12)  # nada naik lewat asetrate, lalu tempo dikembalikan (dan dipercepat sp) lewat atempo
        af = f"asetrate=44100*{r},aresample=44100,atempo={sp / r}" if pitch else f"atempo={sp}"
        if who == "adit":
            import math

            peak = float(abs(load_pcm(RAW / f"{lid}.mp3")[0]).max())
            gain = min(ADIT_API_GAIN_DB, 20 * math.log10(0.89 / max(peak, 1e-6)))
            af += f",volume={gain:.2f}dB"
            print(f"{lid} (Adit lewat API, +{pitch}): puncak {peak:.2f} -> {gain:+.1f} dB")
        if naik:
            import math

            puncak = float(abs(load_pcm(RAW / f"{lid}.mp3")[0]).max())
            naik = min(naik, 20 * math.log10(0.89 / max(puncak, 1e-6)))
            af += f",volume={naik:.2f}dB"
            print(f"{lid}: dikeraskan {naik:+.1f} dB (puncak asal {puncak:.2f})")
        ffmpeg("-loglevel", "error", "-y", "-ss", f"{lead}", "-i", str(RAW / f"{lid}.mp3"), "-af", af, "-b:a", "160k", str(OUT_DIR / f"{lid}.mp3"))
        words = [{"t": round((w["t"] - lead) / sp, 3), "e": round((w["e"] - lead) / sp, 3), "w": w["w"]} for w in c["words"]]
        end = (words[-1]["e"] if words else (c["dur"] - lead) / sp) + 0.12
        c["proc"] = {"key": key, "dur": end, "words": words}

    if ADIT_ENGINE != "api":
        adit_lines(cache)
    CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1), encoding="utf-8")

    lines, total = write_timeline(lambda src: cache[src].get("proc", cache[src]),
                                  lambda src, c: None if c.get("missing") else f"voice/kos2/{src}.mp3")
    write_preview(lines, total)


if __name__ == "__main__":
    main()
